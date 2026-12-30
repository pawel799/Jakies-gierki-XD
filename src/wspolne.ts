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

const NA_ODPOWIEDZ_MS = 4000;
const NA_POLACZENIE_MS = 10_000; // bez tego próba zaczęta w martwej sieci potrafi wisieć minutami

/**
 * Websocket, który sam wraca po zerwaniu. Kody 4000 i 4001 to odmowa serwera: wtedy nie próbuje dalej.
 * Po odblokowaniu telefonu gniazdo potrafi udawać otwarte, więc wtedy (i co 25 s) sprawdzamy, czy serwer odpowiada.
 */
export function polacz(sciezka: string, na: { wiadomosc: (m: any) => void; stan: (ok: boolean) => void; koniec: (powod: string) => void }) {
  let ws: WebSocket;
  let proby = 0;
  let czekaNaOdpowiedz: ReturnType<typeof setTimeout> | undefined;
  let ponow: ReturnType<typeof setTimeout> | undefined;

  const otworz = () => {
    clearTimeout(ponow);
    ponow = undefined;
    ws = new WebSocket(location.origin.replace(/^http/, "ws") + sciezka);
    zyje();
    czekaNaOdpowiedz = setTimeout(odNowa, NA_POLACZENIE_MS);
    ws.onopen = () => { zyje(); proby = 0; na.stan(true); };
    ws.onmessage = (e) => { zyje(); if (e.data !== "pong") na.wiadomosc(JSON.parse(e.data)); };
    ws.onclose = (e) => {
      zyje();
      if (e.code === 4000 || e.code === 4001) { sprzatnij(); return na.koniec(e.reason); }
      na.stan(false);
      ponow = setTimeout(otworz, Math.min(4000, 300 * 2 ** proby++));
    };
  };
  const zyje = () => { clearTimeout(czekaNaOdpowiedz); czekaNaOdpowiedz = undefined; };
  const sprawdzPolaczenie = () => {
    if (ponow) return otworz(); // i tak czekaliśmy na kolejną próbę, więc od razu
    if (ws.readyState !== WebSocket.OPEN || czekaNaOdpowiedz) return;
    ws.send("ping");
    czekaNaOdpowiedz = setTimeout(odNowa, NA_ODPOWIEDZ_MS);
  };
  // Martwe gniazdo zamyka się długo, a serwer pożegna je kodem 4001. Nie słuchamy go już, tylko łączymy się od nowa.
  const odNowa = () => {
    ws.onopen = ws.onmessage = ws.onclose = null;
    ws.close();
    na.stan(false);
    otworz();
  };
  const poPowrocie = () => { if (!document.hidden) sprawdzPolaczenie(); };
  const co25s = setInterval(() => { if (!ponow) sprawdzPolaczenie(); }, 25_000);
  document.addEventListener("visibilitychange", poPowrocie);
  addEventListener("online", poPowrocie);
  const sprzatnij = () => { clearInterval(co25s); document.removeEventListener("visibilitychange", poPowrocie); removeEventListener("online", poPowrocie); };

  otworz();
  return (m: unknown) => { if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m)); };
}

/** Ekran nie gaśnie w trakcie gry (tam, gdzie przeglądarka to umie i strona idzie po https). */
export function nieGasnij() {
  const popros = () => { if (!document.hidden) navigator.wakeLock?.request("screen").catch(() => {}); };
  document.addEventListener("visibilitychange", popros);
  document.addEventListener("pointerdown", popros, { once: true });
  popros();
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
