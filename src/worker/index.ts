// Pokoje. Jeden Durable Object na 4-literowy kod.
// Gra liczy się w przeglądarce na telewizorze; ten serwer tylko przekazuje wiadomości TV <-> telefony.
//   POST /api/nowy                          -> { kod, klucz }
//   GET  /api/pokoj/KOD                     -> { otwarty }
//   GET  /api/pokoj/KOD/ws?rola=tv&klucz=…  -> gniazdo telewizora
//   GET  /api/pokoj/KOD/ws?rola=pad&pid=…   -> gniazdo telefonu
import { DurableObject } from "cloudflare:workers";
import { kluczLimitu } from "./limit.ts";

interface Env { POKOJ: DurableObjectNamespace<Pokoj>; LIMIT_POKOI: RateLimit; LIMIT_WEJSC: RateLimit }

const LITERY = "BCDFGHJKLMNPRSTWXZ"; // bez samogłosek, żeby nie wychodziły słowa
const PID = /^[a-z0-9]{6,24}$/;
const WYGASA_MS = 12 * 60 * 60 * 1000; // cała noc
const MAX_WIADOMOSC = 16_000; // widok z pytaniem i opcjami to najwyżej parę kB
const MAX_TELEFONOW = 8; // 4 graczy + zapas na ponowne wejścia

const losowe = (n: number) => crypto.getRandomValues(new Uint8Array(n));

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === "/api/nowy" && req.method === "POST") {
      const { success } = await env.LIMIT_POKOI.limit({ key: kluczLimitu(req.headers.get("cf-connecting-ip")) });
      if (!success) return Response.json({ blad: "Za dużo nowych pokoi naraz. Odczekaj minutę." }, { status: 429, headers: { "retry-after": "60" } });
      for (let i = 0; i < 10; i++) {
        const kod = Array.from(losowe(4), (x) => LITERY[x % LITERY.length]).join("");
        const klucz = Array.from(losowe(16), (x) => x.toString(16).padStart(2, "0")).join("");
        if (await env.POKOJ.get(env.POKOJ.idFromName(kod)).zajmij(klucz)) return Response.json({ kod, klucz });
      }
      return Response.json({ blad: "Brak wolnych kodów, spróbuj jeszcze raz." }, { status: 503 });
    }
    const m = url.pathname.match(/^\/api\/pokoj\/([A-Z]{4})(\/ws)?$/);
    if (!m) return Response.json({ blad: "Nie ma takiego adresu." }, { status: 404 });
    // Kodów jest tylko 18^4, więc bez limitu obcy mógłby je wszystkie przeklikać.
    if (!(await env.LIMIT_WEJSC.limit({ key: kluczLimitu(req.headers.get("cf-connecting-ip")) })).success) return Response.json({ blad: "Za dużo prób naraz. Odczekaj minutę." }, { status: 429, headers: { "retry-after": "60" } });
    const pokoj = env.POKOJ.get(env.POKOJ.idFromName(m[1]));
    if (!m[2]) return Response.json({ otwarty: await pokoj.otwarty() });
    if (req.headers.get("upgrade")?.toLowerCase() !== "websocket") return new Response("Potrzebny websocket", { status: 426 });
    return pokoj.fetch(req);
  },
};

export class Pokoj extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Na "ping" odpowiada sam Cloudflare, bez budzenia pokoju. Inaczej pusty pokój nabijałby zużycie całą noc.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  /** Telefon, który zniknął bez pożegnania, zostawia gniazdo w stanie CLOSING. Cloudflare dalej je zwraca, a send() na nim rzuca wyjątek. */
  private otwarte(tag?: string): WebSocket[] {
    return this.ctx.getWebSockets(tag).filter((ws) => ws.readyState === WebSocket.OPEN);
  }

  async zajmij(klucz: string): Promise<boolean> {
    if (await this.ctx.storage.get("klucz")) return false;
    await this.ctx.storage.put("klucz", klucz);
    await this.ctx.storage.setAlarm(Date.now() + WYGASA_MS);
    return true;
  }

  async otwarty(): Promise<boolean> {
    return !!(await this.ctx.storage.get("klucz"));
  }

  async fetch(req: Request): Promise<Response> {
    const q = new URL(req.url).searchParams;
    const klucz = await this.ctx.storage.get<string>("klucz");
    const { 0: klient, 1: serwer } = new WebSocketPair();
    const odmow = (powod: string) => {
      serwer.accept();
      serwer.close(4000, powod);
      return new Response(null, { status: 101, webSocket: klient });
    };
    if (!klucz) return odmow("Nie ma pokoju z takim kodem");

    if (q.get("rola") === "tv") {
      if (q.get("klucz") !== klucz) return odmow("Ten pokój należy do innego ekranu");
      for (const stare of this.otwarte("tv")) stare.close(4001, "Otwarto na innej karcie");
      this.ctx.acceptWebSocket(serwer, ["tv"]);
      this.doTelefonow({ t: "tv", jest: true });
      return new Response(null, { status: 101, webSocket: klient });
    }

    const pid = q.get("pid") ?? "";
    if (!PID.test(pid)) return odmow("Zły link");
    for (const stare of this.otwarte(pid)) stare.close(4001, "Otwarto na innej karcie");
    if (this.otwarte("pad").length >= MAX_TELEFONOW) return odmow("Pokój jest pełny");
    this.ctx.acceptWebSocket(serwer, ["pad", pid]);
    serwer.send(JSON.stringify({ t: "tv", jest: this.otwarte("tv").length > 0 }));
    return new Response(null, { status: 101, webSocket: klient });
  }

  async webSocketMessage(ws: WebSocket, dane: string | ArrayBuffer): Promise<void> {
    if (typeof dane !== "string" || dane.length > MAX_WIADOMOSC) return;
    let m: { do?: unknown; [k: string]: unknown };
    try { m = JSON.parse(dane); } catch { return; }
    if (!m || typeof m !== "object") return;
    const tagi = this.ctx.getTags(ws);
    if (tagi[0] === "tv") {
      if (typeof m.do === "string") for (const p of this.otwarte(m.do)) p.send(JSON.stringify(m.m));
    } else {
      this.doTv({ t: "pad", pid: tagi[1], m });
    }
  }

  async webSocketClose(ws: WebSocket): Promise<void> {
    const [rola, pid] = this.ctx.getTags(ws);
    if (this.otwarte(rola === "tv" ? "tv" : pid).some((s) => s !== ws)) return;
    if (rola === "tv") this.doTelefonow({ t: "tv", jest: false });
    else this.doTv({ t: "wyszedl", pid });
  }

  async webSocketError(ws: WebSocket): Promise<void> { await this.webSocketClose(ws); }

  async alarm(): Promise<void> {
    for (const ws of this.otwarte()) ws.close(4000, "Pokój wygasł");
    await this.ctx.storage.deleteAll();
  }

  private doTv(m: unknown) { for (const ws of this.otwarte("tv")) ws.send(JSON.stringify(m)); }
  private doTelefonow(m: unknown) { for (const ws of this.otwarte("pad")) ws.send(JSON.stringify(m)); }
}
