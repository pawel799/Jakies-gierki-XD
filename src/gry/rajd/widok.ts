// Rysowanie rajdu: podłoga z tekstury z lotu ptaka (jak w Mario Karcie na SNES-ie), na niej bryły i obrazki.
import type { Auto, Przeszkoda, Typ3, Wyscig } from "./sim.ts";
import { daleko, ITEMY, VMAX } from "./sim.ts";
import type { Tor, Trasa } from "./trasy.ts";
import { naTorze } from "./trasy.ts";

type G = CanvasRenderingContext2D;
const ZA_AUTEM = 66, WYSOKO = 29, ZASIEG = 1000, BLISKO = 7;

export interface Tekstura { w: number; h: number; dane: Uint32Array; tlo: number }
export interface Okno { x: number; y: number; w: number; h: number }

const nowe = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c.getContext("2d", { willReadFrequently: true })!; };

function droga(g: G, t: Tor) { g.beginPath(); t.x.forEach((x, i) => (i ? g.lineTo(x, t.y[i]) : g.moveTo(x, t.y[i]))); g.closePath(); }

/** Cała trasa jako jeden obrazek, 1 piksel = 1 jednostka świata. */
export function zrobTeksture(w: Wyscig, t: Trasa): Tekstura {
  const { tor } = w, szer = Math.ceil(Math.max(...tor.x)) + 260, wys = Math.ceil(Math.max(...tor.y)) + 260;
  const g = nowe(szer, wys);
  g.fillStyle = t.ziemia[0]; g.fillRect(0, 0, szer, wys);
  g.fillStyle = t.ziemia[1];
  for (let y = 0; y < wys; y += 48) for (let x = (y / 48) % 2 * 48; x < szer; x += 96) g.fillRect(x, y, 48, 48);
  g.fillStyle = "#0000001c";
  for (let i = 0; i < 5000; i++) g.fillRect((i * 7919) % szer, (i * 104729) % wys, 3, 2);
  if (t.teren === "dzialki") for (let i = 0; i < 260; i++) { // grządki
    const x = (i * 1301) % szer, y = (i * 2377) % wys;
    if (daleko(tor, x + 25, y + 12, t.szer + 45)) { g.fillStyle = "#5b3d22"; g.fillRect(x, y, 50, 24); g.fillStyle = i % 2 ? "#b8e06a" : "#e0503a"; for (let k = 0; k < 8; k++) g.fillRect(x + 5 + (k % 4) * 12, y + 4 + (k >> 2) * 11, 6, 6); }
  }
  g.lineJoin = "round";
  const pas = (szerokosc: number, kolor: string, kreski: number[] = []) => { g.lineWidth = szerokosc; g.strokeStyle = kolor; g.setLineDash(kreski); droga(g, tor); g.stroke(); };
  pas(t.szer * 2 + 34, t.pobocze);
  if (t.teren !== "dzialki") { pas(t.szer * 2 + 10, "#f4f4f4"); pas(t.szer * 2 + 10, "#d7263d", [18, 18]); }
  pas(t.szer * 2, t.asfalt);
  if (t.teren === "dzialki") { pas(t.szer * 0.95, "#00000022"); pas(t.szer * 0.5, t.asfalt); } // koleiny
  else pas(3, "#f0f0f0aa", [26, 30]);
  g.setLineDash([]);
  const m = naTorze(tor, 0);
  g.save(); g.translate(m.x, m.y); g.rotate(m.kat);
  for (let a = 0; a < 3; a++) for (let b = 0; b < 12; b++) { g.fillStyle = (a + b) % 2 ? "#111" : "#fff"; g.fillRect(a * 8, -t.szer + b * t.szer / 6, 8, t.szer / 6 + 0.5); }
  g.restore();
  for (const k of w.kaluze) {
    const kolo = (r: number, kolor: string) => { g.fillStyle = kolor; g.beginPath(); g.arc(k.x, k.y, r, 0, Math.PI * 2); g.fill(); };
    if (k.typ === "lod") { kolo(k.r, "#d9f4ff"); kolo(k.r * 0.8, "#aee3fa"); g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.moveTo(k.x - 9, k.y - 5); g.lineTo(k.x + 7, k.y + 6); g.stroke(); }
    else { kolo(k.r, "#8a8578"); kolo(k.r * 0.75, "#15120f"); }
  }
  const dane = new Uint32Array(g.getImageData(0, 0, szer, wys).data.buffer);
  return { w: szer, h: wys, dane, tlo: dane[0] };
}

/** Małe obrazki rysowane raz. Stopy na dole, środek w połowie. */
function obrazek(typ: Typ3): HTMLCanvasElement {
  const g = nowe(32, 48);
  const p = (x: number, y: number, w: number, h: number, k: string) => { g.fillStyle = k; g.fillRect(x, y, w, h); };
  const kolo = (x: number, y: number, r: number, k: string) => { g.fillStyle = k; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
  if (typ === "drzewo") { p(13, 30, 6, 18, "#5a3a1e"); kolo(16, 18, 14, "#1f6b35"); kolo(12, 14, 8, "#2f8d49"); }
  else if (typ === "choinka") { p(14, 40, 4, 8, "#5a3a1e"); for (let k = 0; k < 3; k++) { g.fillStyle = k % 2 ? "#2f7a68" : "#23604f"; g.beginPath(); g.moveTo(2 + k * 3, 42 - k * 12); g.lineTo(16, 20 - k * 10); g.lineTo(30 - k * 3, 42 - k * 12); g.fill(); } p(9, 28, 7, 2, "#fff"); p(16, 16, 6, 2, "#fff"); }
  else if (typ === "balwan") { kolo(16, 38, 10, "#fff"); kolo(16, 23, 7.5, "#fff"); kolo(16, 12, 5.5, "#fff"); p(11, 2, 10, 5, "#222"); p(13, 10, 2, 2, "#111"); p(18, 10, 2, 2, "#111"); p(16, 13, 7, 2, "#ff7a1a"); }
  else if (typ === "smietnik") { p(4, 20, 24, 26, "#2f8f4e"); p(3, 16, 26, 5, "#1f6b38"); p(8, 28, 16, 3, "#e8e8e8"); p(6, 45, 5, 3, "#111"); p(21, 45, 5, 3, "#111"); }
  else if (typ === "krasnal") { g.fillStyle = "#d7263d"; g.beginPath(); g.moveTo(16, 2); g.lineTo(26, 20); g.lineTo(6, 20); g.fill(); p(9, 20, 14, 8, "#f3c9a5"); p(12, 22, 2, 2, "#111"); p(18, 22, 2, 2, "#111"); p(8, 27, 16, 8, "#fff"); p(7, 34, 18, 10, "#2563eb"); p(8, 44, 7, 4, "#3a2412"); p(17, 44, 7, 4, "#3a2412"); }
  else { p(14, 6, 4, 42, "#555b66"); p(14, 4, 14, 4, "#555b66"); p(22, 7, 8, 4, "#ffe9a0"); }
  return g.canvas;
}
const obrazki = new Map<Typ3, HTMLCanvasElement>();
const WYS_OBRAZKA: Partial<Record<Typ3, number>> = { drzewo: 52, choinka: 56, balwan: 30, smietnik: 26, krasnal: 24, latarnia: 62 };

/** Kamera za autem. Zwraca rzut punktu świata na okno: x w bok, z w głąb. */
class Kamera {
  x: number; y: number; c: number; s: number; f: number; yh: number;
  o: Okno;
  constructor(ax: number, ay: number, kat: number, o: Okno) {
    this.o = o; this.c = Math.cos(kat); this.s = Math.sin(kat);
    this.x = ax - this.c * ZA_AUTEM; this.y = ay - this.s * ZA_AUTEM;
    this.f = o.w * 0.62; this.yh = o.h * 0.34;
  }
  bok(x: number, y: number) { return -(x - this.x) * this.s + (y - this.y) * this.c; }
  wglab(x: number, y: number) { return (x - this.x) * this.c + (y - this.y) * this.s; }
  ekranX(bok: number, z: number) { return this.o.w / 2 + bok * this.f / z; }
  ekranY(h: number, z: number) { return this.yh + (WYSOKO - h) * this.f / z; }
}

/** `co` = 2 liczy co drugi piksel w poziomie: połowa roboty dla słabego telewizora. */
function podloga(buf: Uint32Array, szerBuf: number, k: Kamera, t: Tekstura, co: number) {
  const { o } = k;
  for (let y = Math.floor(k.yh) + 1; y < o.h; y++) {
    const z = WYSOKO * k.f / (y - k.yh), krok = z / k.f, start = -o.w / 2 * krok;
    let wx = k.x + k.c * z - k.s * start, wy = k.y + k.s * z + k.c * start;
    const dx = -k.s * krok * co, dy = k.c * krok * co;
    let i = (o.y + y) * szerBuf + o.x;
    for (const do_ = i + o.w; i < do_; i += co) {
      const tx = wx | 0, ty = wy | 0;
      buf[i] = tx >= 0 && ty >= 0 && tx < t.w && ty < t.h ? t.dane[ty * t.w + tx] : t.tlo;
      if (co === 2) buf[i + 1] = buf[i];
      wx += dx; wy += dy;
    }
  }
}

type P3 = [number, number, number]; // bok, głąb, wysokość
function sciana(g: G, k: Kamera, p: P3[], kolor: string) {
  const c: P3[] = [];
  for (let i = 0; i < p.length; i++) { // przycięcie do płaszczyzny przed kamerą
    const a = p[i], b = p[(i + 1) % p.length];
    if (a[1] >= BLISKO) c.push(a);
    if ((a[1] >= BLISKO) !== (b[1] >= BLISKO)) { const f = (BLISKO - a[1]) / (b[1] - a[1]); c.push([a[0] + (b[0] - a[0]) * f, BLISKO, a[2] + (b[2] - a[2]) * f]); }
  }
  if (c.length < 3) return;
  g.fillStyle = kolor;
  g.beginPath();
  c.forEach(([x, z, h], i) => { const X = k.ekranX(x, z), Y = k.ekranY(h, z); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); });
  g.fill();
}

interface Bryla { x: number; y: number; kat: number; dl: number; szer: number; h0: number; h1: number; boki: [string, string]; gora: string; zwez?: number; okna?: string }
/** Prostopadłościan z odsłoniętymi ścianami. Zwraca funkcję do doklejania prostokątów na ścianie: 0 przód, 1 prawa, 2 tył, 3 lewa. */
function bryla(g: G, k: Kamera, b: Bryla) {
  const c = Math.cos(b.kat), s = Math.sin(b.kat), z = b.zwez ?? 1;
  const rog = (a: number, d: number, m = 1): [number, number] => { const x = b.x + (a * c * b.dl - d * s * b.szer) / 2 * m, y = b.y + (a * s * b.dl + d * c * b.szer) / 2 * m; return [k.bok(x, y), k.wglab(x, y)]; };
  const dol = [rog(1, -1), rog(1, 1), rog(-1, 1), rog(-1, -1)], gorne = [rog(1, -1, z), rog(1, 1, z), rog(-1, 1, z), rog(-1, -1, z)];
  const widac: boolean[] = [];
  const kolejne = [0, 1, 2, 3].map((i) => ({ i, a: dol[i], d: dol[(i + 1) % 4] }));
  for (const { i, a, d } of kolejne) {
    widac[i] = a[0] * d[1] - a[1] * d[0] > 0; // ściana zwrócona do kamery
    if (!widac[i]) continue;
    const e = gorne[i], f = gorne[(i + 1) % 4];
    sciana(g, k, [[a[0], a[1], b.h0], [d[0], d[1], b.h0], [f[0], f[1], b.h1], [e[0], e[1], b.h1]], b.boki[i % 2]);
  }
  if (b.h1 < WYSOKO) sciana(g, k, gorne.map(([x, y]): P3 => [x, y, b.h1]), b.gora);
  return (i: number, u0: number, u1: number, v0: number, v1: number, kolor: string) => {
    if (!widac[i]) return;
    const a = dol[i], d = dol[(i + 1) % 4], h = b.h1 - b.h0;
    const p = (u: number, v: number): P3 => [a[0] + (d[0] - a[0]) * u, a[1] + (d[1] - a[1]) * u, b.h0 + h * v];
    sciana(g, k, [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)], kolor);
  };
}

function budynek(g: G, k: Kamera, p: Przeszkoda, z: number) {
  const nr = Math.floor(p.x * 7 + p.y * 3) % 97;
  if (p.typ === "blok" || p.typ === "wiezowiec") {
    const wys = p.typ === "blok" ? 95 + (nr % 3) * 30 : 150 + (nr % 5) * 45;
    const kolory: [string, string][] = p.typ === "blok" ? [["#d9b98c", "#bd9a70"], ["#a9c0b5", "#8aa398"], ["#d79a8a", "#b87d6e"]] : [["#2d2a55", "#211f42"], ["#3b2a5c", "#2b1f45"], ["#1f3a5c", "#172c47"]];
    const okno = bryla(g, k, { x: p.x, y: p.y, kat: p.kat, dl: 74, szer: 58, h0: 0, h1: wys, boki: kolory[nr % 3], gora: "#555" });
    if (z > 520) return;
    const pieter = Math.round(wys / 24), kol = z < 260 ? 4 : 2;
    for (let s = 0; s < 4; s++) for (let y = 0; y < pieter; y++) for (let x = 0; x < kol; x++) {
      const swieci = (nr + s * 5 + y * 7 + x * 11) % 3;
      okno(s, (x + 0.25) / kol, (x + 0.75) / kol, (y + 0.3) / pieter, (y + 0.75) / pieter, swieci ? "#ffe08a" : "#26304a");
    }
  } else {
    const chata = p.typ === "chata", b = chata ? 46 : 32, h = chata ? 26 : 18;
    const okno = bryla(g, k, { x: p.x, y: p.y, kat: p.kat, dl: b, szer: b * 0.8, h0: 0, h1: h, boki: chata ? ["#8a5a33", "#6e4526"] : ["#c9a66b", "#a98850"], gora: "#333" });
    for (let s = 0; s < 4; s++) okno(s, 0.35, 0.65, 0.35, 0.8, "#ffe08a");
    bryla(g, k, { x: p.x, y: p.y, kat: p.kat, dl: b * 1.2, szer: b, h0: h, h1: h + (chata ? 30 : 14), zwez: 0.12, boki: chata ? ["#eef4fa", "#cfdce8"] : ["#a33b2e", "#842e23"], gora: "#eee" });
  }
}

const ciemniej = (hex: string, f: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, "0")).join("")}`;

function auto(g: G, k: Kamera, x: number, y: number, kat: number, kolor: string, a: Auto | null, czas: number) {
  const z = k.wglab(x, y), X = k.ekranX(k.bok(x, y), z), f = k.f / z;
  g.fillStyle = "#0005"; g.beginPath(); g.ellipse(X, k.ekranY(0, z), 13 * f, 4 * f, 0, 0, Math.PI * 2); g.fill();
  if (a?.turbo) for (let i = 0; i < 3; i++) { const d = 15 + i * 6 + Math.random() * 4, px = x - Math.cos(kat) * d, py = y - Math.sin(kat) * d, pz = k.wglab(px, py); if (pz < BLISKO) continue; g.fillStyle = ["#fff3a0", "#ffb020", "#ff5a1f"][i]; const r = (5 - i) * k.f / pz; g.fillRect(k.ekranX(k.bok(px, py), pz) - r / 2, k.ekranY(5, pz) - r / 2, r, r); }
  const w = { x, y, kat };
  bryla(g, k, { ...w, dl: 21, szer: 15.5, h0: 0, h1: 4, boki: ["#16161c", "#0d0d12"], gora: "#111" });
  const buda = bryla(g, k, { ...w, dl: 25, szer: 14, h0: 2.5, h1: 8, boki: [kolor, ciemniej(kolor, 0.75)], gora: ciemniej(kolor, 1) });
  buda(2, 0.05, 0.25, 0.4, 0.8, "#ff2b2b"); buda(2, 0.75, 0.95, 0.4, 0.8, "#ff2b2b"); buda(2, 0.36, 0.64, 0.25, 0.6, "#f5f5f5");
  buda(0, 0.05, 0.25, 0.4, 0.8, "#fff6b0"); buda(0, 0.75, 0.95, 0.4, 0.8, "#fff6b0");
  const tyl = { x: x - Math.cos(kat) * 2, y: y - Math.sin(kat) * 2, kat };
  const kabina = bryla(g, k, { ...tyl, dl: 14, szer: 12, h0: 8, h1: 13.5, zwez: 0.8, boki: [ciemniej(kolor, 0.9), ciemniej(kolor, 0.65)], gora: kolor });
  for (let i = 0; i < 4; i++) kabina(i, 0.12, 0.88, 0.2, 0.8, "#17263d");
  if (!a) { const kogut = Math.floor(czas * 6) % 2; bryla(g, k, { ...tyl, dl: 3, szer: 9, h0: 13.5, h1: 16, boki: kogut ? ["#2f6bff", "#9cc0ff"] : ["#ff2b2b", "#ff9c9c"], gora: "#fff" }); }
  if (a?.pancerz && (a.pancerz > 1.2 || Math.floor(czas * 10) % 2)) { g.strokeStyle = `hsl(${czas * 400 % 360} 100% 65%)`; g.lineWidth = Math.max(1, f); g.beginPath(); g.ellipse(X, k.ekranY(8, z), 17 * f, 12 * f, 0, 0, Math.PI * 2); g.stroke(); }
}

// Emoji rysowane czcionką w coraz to innym rozmiarze przycina grę, więc każde rysujemy raz i potem tylko skalujemy.
const ikony = new Map<string, HTMLCanvasElement>();
export function ikona(g: G, znak: string, x: number, y: number, px: number) {
  if (px < 4) return;
  let c = ikony.get(znak);
  if (!c) {
    const n = nowe(80, 80);
    n.font = "60px sans-serif"; n.textAlign = "center"; n.fillStyle = "#fff"; n.fillText(znak, 40, 62);
    ikony.set(znak, c = n.canvas);
  }
  const s = Math.min(120, px) / 60;
  g.drawImage(c, x - 40 * s, y - 62 * s, 80 * s, 80 * s);
}

export interface Gracz3 { kolor: string; awatar: string; imie: string }

/** Podłoga wszystkich okien naraz, bo putImageData nie zna przycinania. */
export function rysujPodlogi(g: G, obraz: ImageData, buf: Uint32Array, kamery: Kamera[], t: Tekstura, co: number) {
  for (const k of kamery) podloga(buf, obraz.width, k, t, co);
  g.putImageData(obraz, 0, 0);
}
export const kamera = (a: { x: number; y: number }, kat: number, o: Okno) => new Kamera(a.x, a.y, kat, o);

/** Niebo i wszystko, co stoi na ziemi. Rysuje w układzie okna. */
export function rysujSwiat(g: G, k: Kamera, w: Wyscig, t: Trasa, gracze: Gracz3[], ja: number) {
  const { o } = k, niebo = g.createLinearGradient(0, 0, 0, k.yh + 2);
  niebo.addColorStop(0, t.niebo[0]); niebo.addColorStop(1, t.niebo[1]);
  g.fillStyle = niebo; g.fillRect(0, 0, o.w, Math.floor(k.yh) + 1);
  const kat = Math.atan2(k.s, k.c), pelny = k.f * Math.PI * 2;
  for (let i = 0; i < 26; i++) { // horyzont przesuwa się z obrotem kamery
    const x = ((i / 26 * pelny - kat * k.f) % pelny + pelny) % pelny - 60, h = k.yh * (0.16 + ((i * 37) % 11) / 30);
    if (x > o.w) continue;
    if (t.teren === "gory") { g.fillStyle = i % 2 ? "#5b7a99" : "#6f8dab"; g.beginPath(); g.moveTo(x - 30, k.yh + 1); g.lineTo(x + 25, k.yh - h * 1.5); g.lineTo(x + 80, k.yh + 1); g.fill(); g.fillStyle = "#eef5fb"; g.beginPath(); g.moveTo(x + 15, k.yh - h * 1.2); g.lineTo(x + 25, k.yh - h * 1.5); g.lineTo(x + 35, k.yh - h * 1.2); g.fill(); }
    else if (t.teren === "dzialki") { g.fillStyle = "#4d8a4a"; g.beginPath(); g.ellipse(x + 25, k.yh + 2, 42, h * 0.7, 0, Math.PI, 0); g.fill(); }
    else { g.fillStyle = t.teren === "miasto" ? "#15102e" : "#2c1c42"; g.fillRect(x, k.yh - h, 34, h + 1); g.fillStyle = "#ffe08a88"; for (let q = 0; q < 5; q++) if ((i + q) % 3) g.fillRect(x + 5 + (q % 3) * 9, k.yh - h + 5 + Math.floor(q / 3) * 8, 3, 3); }
  }
  if (t.teren === "miasto") for (let i = 0; i < 4; i++) { // fajerwerki
    const f = (w.czas * 0.5 + i * 0.27) % 1, x = ((i * 0.31 + Math.floor(w.czas * 0.5 + i * 0.27) * 0.37) % 1) * o.w, y = k.yh * (0.25 + (i % 3) * 0.12);
    g.fillStyle = `hsla(${i * 90 + 20} 100% 65% / ${1 - f})`;
    for (let q = 0; q < 10; q++) g.fillRect(x + Math.cos(q * 0.63) * f * 28, y + Math.sin(q * 0.63) * f * 20, 2, 2);
  }
  const mgla = g.createLinearGradient(0, k.yh, 0, k.yh + o.h * 0.09);
  mgla.addColorStop(0, t.niebo[1]); mgla.addColorStop(1, `${t.niebo[1]}00`);
  g.fillStyle = mgla; g.fillRect(0, k.yh, o.w, o.h * 0.09);

  const rzeczy: { z: number; maluj: () => void }[] = [];
  const dodaj = (x: number, y: number, zapas: number, maluj: (X: number, Y: number, f: number, z: number) => void) => {
    const z = k.wglab(x, y);
    if (z < BLISKO - zapas || z > ZASIEG) return;
    const b = k.bok(x, y);
    if (Math.abs(b) - zapas > z * 0.85 + 20) return;
    const zz = Math.max(z, BLISKO);
    rzeczy.push({ z, maluj: () => maluj(k.ekranX(b, zz), k.ekranY(0, zz), k.f / zz, z) });
  };
  for (const p of w.przeszkody) {
    if (p.bryla) dodaj(p.x, p.y, 50, (_, __, ___, z) => budynek(g, k, p, z));
    else dodaj(p.x, p.y, 0, (X, Y, f, z) => {
      if (z < 16) return;
      if (!obrazki.has(p.typ)) obrazki.set(p.typ, obrazek(p.typ));
      const h = WYS_OBRAZKA[p.typ]! * f;
      g.drawImage(obrazki.get(p.typ)!, X - h / 3, Y - h, h * 2 / 3, h);
    });
  }
  for (const s of w.skrzynki) if (!s.nieMa) dodaj(s.x, s.y, 0, (X, Y, f, z) => { if (z > 14) ikona(g, "🎁", X, Y - (4 + Math.sin(w.czas * 4 + s.x) * 2) * f, 20 * f); });
  for (const s of w.kaluze) if (s.typ === "bigos") dodaj(s.x, s.y, 0, (X, Y, f, z) => {
    if (z < 14) return;
    g.fillStyle = "#7a4a17"; g.beginPath(); g.ellipse(X, Y, s.r * f, s.r * f * WYSOKO / z, 0, 0, Math.PI * 2); g.fill();
    ikona(g, "🥘", X, Y, 13 * f);
  });
  for (const p of w.pociski) { const m = naTorze(w.tor, p.droga, p.bok); dodaj(m.x, m.y, 0, (X, Y, f, z) => { if (z > 14) ikona(g, ITEMY[p.typ].ikona, X, Y - 3 * f, 17 * f); }); }
  w.auta.forEach((a, i) => {
    if (a.zgarniety && w.czas - a.odpada > 2.5) return;
    if (a.tarcza && !a.laweta && Math.floor(w.czas * 12) % 2) return;
    const obrot = a.kat + (a.bryk ? (1.1 - a.bryk) / 1.1 * Math.PI * 4 : a.skret * 0.13);
    dodaj(a.x, a.y, 14, (X, Y, f, z) => {
      if (z < 20) return;
      auto(g, k, a.x, a.y, obrot, gracze[i].kolor, a, w.czas);
      if (i !== ja) { g.font = `bold ${7 * f > 12 ? 14 : 10}px monospace`; g.textAlign = "center"; g.fillStyle = "#000"; g.fillText(gracze[i].imie, X + 1, Y - 20 * f + 1); g.fillStyle = gracze[i].kolor; g.fillText(gracze[i].imie, X, Y - 20 * f); }
      if (a.laweta) ikona(g, "🛻", X, Y - 20 * f, 22 * f);
      if (a.flesz) ikona(g, "📸", X + 12 * f, Y - 16 * f, 9 * f);
    });
  });
  const r = naTorze(w.tor, w.psy.droga);
  dodaj(r.x, r.y, 14, (X, Y, f, z) => { if (z < 20) return; auto(g, k, r.x, r.y, r.kat, "#e8ecf4", null, w.czas); ikona(g, "🚨", X, Y - 17 * f, 9 * f); });
  rzeczy.sort((a, b) => b.z - a.z);
  for (const x of rzeczy) x.maluj();
}

/** Kształt trasy z autami, wpisany w prostokąt. */
export function mapka(g: G, t: Tor, o: Okno, kropki: { droga: number; bok: number; kolor: string }[] = [], grubo = 6) {
  const x0 = Math.min(...t.x), y0 = Math.min(...t.y), s = Math.min(o.w / (Math.max(...t.x) - x0), o.h / (Math.max(...t.y) - y0));
  const px = o.x + (o.w - (Math.max(...t.x) - x0) * s) / 2, py = o.y + (o.h - (Math.max(...t.y) - y0) * s) / 2;
  g.save(); g.lineJoin = "round";
  for (const [kolor, w] of [["#000a", grubo + 3], ["#f6f0ff", grubo]] as const) { g.strokeStyle = kolor; g.lineWidth = w; g.beginPath(); for (let i = 0; i < t.n; i += 3) g.lineTo(px + (t.x[i] - x0) * s, py + (t.y[i] - y0) * s); g.closePath(); g.stroke(); }
  g.fillStyle = "#d7263d"; g.fillRect(px + (t.x[0] - x0) * s - 1.5, py + (t.y[0] - y0) * s - grubo, 3, grubo * 2);
  for (const k of kropki) { const m = naTorze(t, k.droga, k.bok); g.fillStyle = "#000"; g.beginPath(); g.arc(px + (m.x - x0) * s, py + (m.y - y0) * s, grubo * 0.8 + 1, 0, Math.PI * 2); g.fill(); g.fillStyle = k.kolor; g.beginPath(); g.arc(px + (m.x - x0) * s, py + (m.y - y0) * s, grubo * 0.8, 0, Math.PI * 2); g.fill(); }
  g.restore();
}

export const kmh = (a: Auto) => Math.round(Math.hypot(a.vx, a.vy) / VMAX * 160);

