// Fizyka platformówki. Bez DOM, stały krok 1/60 s, jednostką jest piksel (kratka = 24).
import type { Stery } from "../gra.ts";

export const T = 24;
export const SZER = 512;
const DT = 1 / 60;
const GRAW = 1150, SKOK = 420, BIEG = 145;
const SZAMPAN = 7, BIEG_SZAMPAN = 175; // sekundy nietykalności i szybszy bieg
export const W = 16, H = 20;

export interface Ludzik { x: number; y: number; vx: number; vy: number; ziemia: boolean; wPrawo: boolean; martwy: number; meta: number; monety: number; zgony: number; skok: boolean; tarcza: number; szampan: number }
export interface Wrog { x: number; y: number; v: number; zyje: boolean }
export type Zdarzenie = "skok" | "moneta" | "szampan" | "wrog" | "zgon" | "meta";
/** `zdarzenia` zbiera to, co ma zabrzmieć; gra opróżnia listę co klatkę. */
export interface Swiat { mapa: string[][]; ludziki: Ludzik[]; wrogowie: Wrog[]; kamera: number; czas: number; odMety: number; koniec: boolean; zdarzenia: Zdarzenie[] }

const twarde = (c: string | undefined) => c === "#";
const przejscie = (c: string | undefined) => c === "." || c === "o" || c === "P";
export const kratka = (s: Swiat, x: number, y: number) => s.mapa[Math.floor(y / T)]?.[Math.floor(x / T)];

export function nowySwiat(mapa: string[], ilu: number): Swiat {
  const m = mapa.map((r) => [...r]);
  const wrogowie: Wrog[] = [];
  let sx = T, sy = 0;
  m.forEach((r, y) => r.forEach((c, x) => {
    if (c === "E") { wrogowie.push({ x: x * T, y: y * T + 6, v: -40, zyje: true }); r[x] = "."; }
    if (c === "S") { sx = x * T; sy = y * T; r[x] = "."; }
  }));
  const ludziki = Array.from({ length: ilu }, (_, i): Ludzik => ({ x: sx + i * 20, y: sy, vx: 0, vy: 0, ziemia: false, wPrawo: true, martwy: 0, meta: 0, monety: 0, zgony: 0, skok: false, tarcza: 0, szampan: 0 }));
  return { mapa: m, ludziki, wrogowie, kamera: 0, czas: 0, odMety: 0, koniec: false, zdarzenia: [] };
}

const zgin = (s: Swiat, l: Ludzik) => { l.martwy = 1.2; l.zgony++; l.szampan = 0; s.zdarzenia.push("zgon"); };

/** Wraca na najbliższą bezpieczną ziemię w kadrze, przy tym, kto prowadzi. */
function odrodz(s: Swiat, l: Ludzik) {
  const zywi = s.ludziki.filter((x) => x !== l && !x.martwy && !x.meta);
  const cel = Math.max(s.kamera + 40, ...(zywi.length ? zywi.map((x) => x.x) : [Math.min(l.x, s.kamera + SZER / 2)]));
  for (let k = Math.floor(cel / T); k >= 0; k--) {
    const wolna = [7, 8, 9].every((y) => przejscie(s.mapa[y][k]));
    if (wolna && twarde(s.mapa[10][k]) && k * T >= s.kamera) { l.x = k * T + 4; break; }
    if (k * T < s.kamera) { l.x = s.kamera + 60; break; }
  }
  Object.assign(l, { y: T, vx: 0, vy: 0, martwy: 0, tarcza: 2 });
}

export function krok(s: Swiat, stery: Stery[]) {
  if (s.koniec) return;
  s.czas += DT;
  const maxX = s.mapa[0].length * T;
  s.ludziki.forEach((l, i) => {
    const st = stery[i];
    if (l.meta) return;
    if (l.martwy) { l.martwy = Math.max(0, l.martwy - DT); if (!l.martwy) odrodz(s, l); return; }
    l.tarcza = Math.max(0, l.tarcza - DT);
    l.szampan = Math.max(0, l.szampan - DT);
    const cel = (Number(st.prawo) - Number(st.lewo)) * (l.szampan ? BIEG_SZAMPAN : BIEG);
    l.vx += Math.max(-14, Math.min(14, cel - l.vx));
    if (cel) l.wPrawo = cel > 0;
    if (st.a && !l.skok && l.ziemia) { l.vy = -SKOK; s.zdarzenia.push("skok"); }
    if (!st.a && l.vy < -160) l.vy = -160; // krótkie stuknięcie = niski skok
    l.skok = st.a;
    l.vy = Math.min(480, l.vy + GRAW * DT);

    // Lewa krawędź kadru trzyma maruderów w grze.
    l.x = Math.max(s.kamera, Math.min(maxX - W, l.x + l.vx * DT));
    for (const y of [l.y + 1, l.y + H / 2, l.y + H - 1]) {
      if (l.vx > 0 && twarde(kratka(s, l.x + W, y))) { l.x = Math.floor((l.x + W) / T) * T - W - 0.01; l.vx = 0; }
      if (l.vx < 0 && twarde(kratka(s, l.x, y))) { l.x = (Math.floor(l.x / T) + 1) * T; l.vx = 0; }
    }
    const przed = l.y + H;
    l.y += l.vy * DT;
    l.ziemia = false;
    for (const x of [l.x + 2, l.x + W - 2]) {
      const c = kratka(s, x, l.y + H);
      const gora = Math.floor((l.y + H) / T) * T;
      if (l.vy >= 0 && (twarde(c) || (c === "=" && przed <= gora + 0.1))) { l.y = gora - H; l.vy = 0; l.ziemia = true; }
      if (l.vy < 0 && twarde(kratka(s, x, l.y))) { l.y = (Math.floor(l.y / T) + 1) * T; l.vy = 0; }
    }

    const kx = Math.floor((l.x + W / 2) / T);
    for (const ky of [Math.floor((l.y + 4) / T), Math.floor((l.y + H - 4) / T)]) {
      const c = s.mapa[ky]?.[kx];
      if (c === "o") { s.mapa[ky][kx] = "."; l.monety++; s.zdarzenia.push("moneta"); }
      if (c === "P") { s.mapa[ky][kx] = "."; l.szampan = SZAMPAN; s.zdarzenia.push("szampan"); }
      if (c === "^" && !l.tarcza && !l.szampan) return zgin(s, l);
      if (c === "F") { l.meta = 1 + s.ludziki.filter((x) => x.meta).length; s.zdarzenia.push("meta"); return; }
    }
    if (l.y > 13 * T) return zgin(s, l);

    for (const w of s.wrogowie) {
      if (!w.zyje || Math.abs(w.x + 9 - l.x - W / 2) > 16 || l.y + H < w.y || l.y > w.y + 18) continue;
      if (l.vy > 0 && przed <= w.y + 8) { w.zyje = false; l.vy = -300; l.monety += 2; s.zdarzenia.push("wrog"); }
      else if (l.szampan) { w.zyje = false; l.monety += 2; s.zdarzenia.push("wrog"); }
      else if (!l.tarcza) return zgin(s, l);
    }
  });

  for (const w of s.wrogowie) {
    if (!w.zyje || w.x > s.kamera + SZER + 60) continue;
    const nx = w.x + w.v * DT;
    const przod = w.v > 0 ? nx + 18 : nx;
    if (!przejscie(kratka(s, przod, w.y + 10)) || !twarde(kratka(s, przod, w.y + 20))) w.v = -w.v;
    else w.x = nx;
  }

  const wGrze = s.ludziki.filter((l) => !l.meta && !l.martwy);
  if (wGrze.length) {
    const cel = Math.max(...wGrze.map((l) => l.x)) - SZER * 0.55;
    s.kamera = Math.max(s.kamera, Math.min(maxX - SZER, s.kamera + (cel - s.kamera) * 0.08));
  }
  if (s.ludziki.some((l) => l.meta)) s.odMety += DT;
  if (s.ludziki.every((l) => l.meta) || s.odMety > 15) s.koniec = true;
}

export const punktyPoziomu = (s: Swiat) => s.ludziki.map((l) => l.monety + (l.meta ? [0, 20, 14, 10, 7][l.meta] : 0));
