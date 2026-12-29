import type { Rysunek } from "./protokol.ts";

/** Mały helper do DOM. Tekst zawsze idzie jako tekst, więc imię gracza nie wstrzyknie HTML-a. */
export function h(znacznik: string, klasa = "", ...dzieci: (Node | string | null)[]): HTMLElement {
  const e = document.createElement(znacznik);
  if (klasa) e.className = klasa;
  for (const d of dzieci) if (d !== null) e.append(d);
  return e;
}

export function przycisk(tekst: string, klasa: string, klik: () => void): HTMLButtonElement {
  const b = h("button", klasa, tekst) as HTMLButtonElement;
  b.onclick = klik;
  return b;
}

/** Websocket, który sam wraca po zerwaniu. Kody 4000 i 4001 to odmowa serwera: wtedy nie próbuje dalej. */
export function polacz(sciezka: string, na: { wiadomosc: (m: any) => void; stan: (ok: boolean) => void; koniec: (powod: string) => void }) {
  let ws: WebSocket;
  let proby = 0;
  const otworz = () => {
    ws = new WebSocket(location.origin.replace(/^http/, "ws") + sciezka);
    let ping: ReturnType<typeof setInterval>;
    ws.onopen = () => { proby = 0; na.stan(true); ping = setInterval(() => ws.readyState === 1 && ws.send("ping"), 25_000); };
    ws.onmessage = (e) => { if (e.data !== "pong") na.wiadomosc(JSON.parse(e.data)); };
    ws.onclose = (e) => {
      clearInterval(ping);
      if (e.code === 4000 || e.code === 4001) return na.koniec(e.reason);
      na.stan(false);
      setTimeout(otworz, Math.min(4000, 300 * 2 ** proby++));
    };
  };
  otworz();
  return (m: unknown) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };
}

export function namaluj(g: CanvasRenderingContext2D, bok: number, r: Rysunek) {
  g.fillStyle = "#fff";
  g.fillRect(0, 0, bok, bok);
  g.lineCap = g.lineJoin = "round";
  const s = bok / 1000;
  for (const { k, g: grubosc, p } of r) {
    g.strokeStyle = k;
    g.lineWidth = grubosc * s;
    g.beginPath();
    g.moveTo(p[0] * s, p[1] * s);
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i] * s, p[i + 1] * s + 0.01);
    g.stroke();
  }
}

export function tasuj<T>(t: readonly T[]): T[] {
  const k = [...t];
  for (let i = k.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [k[i], k[j]] = [k[j], k[i]]; }
  return k;
}
