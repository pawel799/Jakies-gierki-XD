// Fizyka platformówki. Bez DOM, stały krok 1/60 s, jednostką jest piksel (kratka = 24).
import type { Stery } from "../gra.ts";

export const T = 24;
export const SZER = 512;
const DT = 1 / 60;
const GRAW = 1150, SKOK = 420, BIEG = 145;
const SZAMPAN = 7, BIEG_SZAMPAN = 175; // sekundy nietykalności i szybszy bieg
const LOT = 6, WZNOSI = -185; // sekundy latania i prędkość w górę, gdy trzymasz skok
const SPREZYNA = 610, PETARD = 5;
export const ZYC = 5; // na poziom; jak wszyscy stracą wszystkie, poziom przegrany

// Kratki z rzeczami: P szampan, L latanie, K kebab (dodatkowe uderzenie), B petardy. „?” to skrzynka: walnij głową od dołu.
const RZECZY: Record<string, Rzecz> = { P: "szampan", L: "lot", K: "kebab", B: "petardy" };
export type Rzecz = "szampan" | "lot" | "kebab" | "petardy";
export const W = 16, H = 20;

export interface Ludzik { x: number; y: number; vx: number; vy: number; ziemia: boolean; wPrawo: boolean; martwy: number; meta: number; monety: number; zgony: number; skok: boolean; tarcza: number; szampan: number; lot: number; kebab: boolean; petardy: number; rzut: boolean; wybity: boolean; oszolom: number; zycia: number }
export interface Wrog { x: number; y: number; v: number; zyje: boolean; ptak: boolean; y0: number }
export interface Petarda { x: number; y: number; vx: number; vy: number; kto: number; czas: number }
export type Zdarzenie = "skok" | "moneta" | "szampan" | "wrog" | "zgon" | "meta" | "lot" | "kebab" | "rzut" | "bum" | "sprezyna" | "skrzynka";
/** `zdarzenia` zbiera to, co ma zabrzmieć; gra opróżnia listę co klatkę. */
export interface Swiat { mapa: string[][]; ludziki: Ludzik[]; wrogowie: Wrog[]; petardy: Petarda[]; odrastaja: { x: number; y: number; c: string; czas: number }[]; los: () => number; przegrany: boolean; kamera: number; czas: number; odMety: number; koniec: boolean; zdarzenia: Zdarzenie[] }

const twarde = (c: string | undefined) => c === "#" || c === "?" || c === "!";
const przejscie = (c: string | undefined) => c === "." || c === "o" || (c !== undefined && c in RZECZY);
export const kratka = (s: Swiat, x: number, y: number) => s.mapa[Math.floor(y / T)]?.[Math.floor(x / T)];

export function nowySwiat(mapa: string[], ilu: number, los: () => number = Math.random): Swiat {
  const m = mapa.map((r) => [...r]);
  const wrogowie: Wrog[] = [];
  let sx = T, sy = 0;
  m.forEach((r, y) => r.forEach((c, x) => {
    if (c === "E" || c === "G") { wrogowie.push({ x: x * T, y: y * T + 6, v: c === "G" ? -55 : -40, zyje: true, ptak: c === "G", y0: y * T + 6 }); r[x] = "."; }
    if (c === "S") { sx = x * T; sy = y * T; r[x] = "."; }
  }));
  const ludziki = Array.from({ length: ilu }, (_, i): Ludzik => ({ x: sx + i * 20, y: sy, vx: 0, vy: 0, ziemia: false, wPrawo: true, martwy: 0, meta: 0, monety: 0, zgony: 0, skok: false, tarcza: 0, szampan: 0, lot: 0, kebab: false, petardy: 0, rzut: false, wybity: false, oszolom: 0, zycia: ZYC }));
  return { mapa: m, ludziki, wrogowie, petardy: [], odrastaja: [], los, przegrany: false, kamera: 0, czas: 0, odMety: 0, koniec: false, zdarzenia: [] };
}

const zgin = (s: Swiat, l: Ludzik) => { l.martwy = 1.2; l.zgony++; l.zycia--; Object.assign(l, { szampan: 0, lot: 0, kebab: false, petardy: 0 }); s.zdarzenia.push("zgon"); };
/** Kolce i wrogowie: kebab przyjmuje jedno uderzenie za ciebie. */
const oberwij = (s: Swiat, l: Ludzik) => { if (!l.kebab) return zgin(s, l); l.kebab = false; l.tarcza = 1.5; s.zdarzenia.push("wrog"); };
const odpadl = (l: Ludzik) => l.zycia <= 0;

function daj(s: Swiat, l: Ludzik, r: Rzecz) {
  if (r === "szampan") l.szampan = SZAMPAN;
  else if (r === "lot") l.lot = LOT;
  else if (r === "kebab") l.kebab = true;
  else l.petardy = PETARD;
  s.zdarzenia.push(r === "petardy" ? "skrzynka" : r);
}

function wybuch(s: Swiat, x: number, y: number, kto: number) {
  s.zdarzenia.push("bum");
  for (const w of s.wrogowie) if (w.zyje && Math.hypot(w.x + 9 - x, w.y + 9 - y) < 34) { w.zyje = false; s.ludziki[kto].monety += 2; }
  s.ludziki.forEach((l, i) => { // kumpla nie zabija, ale nim pierdolnie
    if (i === kto || l.martwy || l.meta || l.szampan || l.tarcza || Math.hypot(l.x + W / 2 - x, l.y + H / 2 - y) > 34) return;
    l.vx = l.x + W / 2 < x ? -260 : 260; l.vy = -260; l.oszolom = 0.6;
  });
}

/** Czy zaraz przed kratką `k` zaczyna się dziura, której nie da się przeskoczyć. */
function przepascPrzed(s: Swiat, k: number) {
  let pusto = 0;
  for (let x = k + 1; x < k + 13; x++) {
    pusto = [5, 6, 7, 8, 9, 10].some((y) => twarde(s.mapa[y][x]) || s.mapa[y][x] === "=") ? 0 : pusto + 1;
    if (pusto > 4) return true;
  }
  return false;
}

/** Wraca na najbliższą bezpieczną ziemię w kadrze, przy tym, kto prowadzi. */
function odrodz(s: Swiat, l: Ludzik) {
  const zywi = s.ludziki.filter((x) => x !== l && !x.martwy && !x.meta && !odpadl(x));
  const cel = Math.max(s.kamera + 40, ...(zywi.length ? zywi.map((x) => x.x) : [Math.min(l.x, s.kamera + SZER / 2)]));
  let grunt = false;
  for (let k = Math.floor(cel / T); k >= 0; k--) {
    const wolna = [7, 8, 9].every((y) => przejscie(s.mapa[y][k]));
    if (wolna && twarde(s.mapa[10][k]) && k * T >= s.kamera) { l.x = k * T + 4; grunt = true; break; }
    if (k * T < s.kamera) { l.x = s.kamera + 60; break; }
  }
  Object.assign(l, { y: T, vx: 0, vy: 0, martwy: 0, tarcza: 2, oszolom: 0, lot: grunt && !przepascPrzed(s, Math.floor(l.x / T)) ? 0 : LOT }); // skrzydła zostały za kadrem, więc przed przepaścią dostaje się nowe
}

export function krok(s: Swiat, stery: Stery[]) {
  if (s.koniec) return;
  s.czas += DT;
  const maxX = s.mapa[0].length * T;
  s.ludziki.forEach((l, i) => {
    const st = stery[i];
    if (l.meta || (odpadl(l) && !l.martwy)) return;
    if (l.martwy) { l.martwy = Math.max(0, l.martwy - DT); if (!l.martwy && !odpadl(l)) odrodz(s, l); return; }
    l.tarcza = Math.max(0, l.tarcza - DT);
    l.szampan = Math.max(0, l.szampan - DT);
    const cel = (Number(st.prawo) - Number(st.lewo)) * (l.szampan ? BIEG_SZAMPAN : BIEG);
    l.lot = Math.max(0, l.lot - DT);
    l.oszolom = Math.max(0, l.oszolom - DT);
    if (!l.oszolom) l.vx += Math.max(-14, Math.min(14, cel - l.vx));
    if (st.b && !l.rzut && l.petardy && !l.oszolom) { l.petardy--; s.petardy.push({ x: l.x + W / 2, y: l.y + 4, vx: (l.wPrawo ? 250 : -250) + l.vx * 0.5, vy: -90, kto: i, czas: 1.3 }); s.zdarzenia.push("rzut"); }
    l.rzut = st.b;
    if (cel) l.wPrawo = cel > 0;
    if (st.a && !l.skok && l.ziemia) { l.vy = -SKOK; s.zdarzenia.push("skok"); }
    if (!st.a && l.vy < -160 && !l.wybity) l.vy = -160; // krótkie stuknięcie = niski skok
    l.skok = st.a;
    if (l.lot && st.a) l.vy = Math.max(WZNOSI, l.vy - GRAW * DT);
    else l.vy = Math.min(l.lot ? 120 : 480, l.vy + GRAW * DT);
    if (l.vy >= 0) l.wybity = false;

    // Lewa krawędź kadru trzyma maruderów w grze.
    l.x = Math.max(s.kamera, Math.min(maxX - W, l.x + l.vx * DT));
    for (const y of [l.y + 1, l.y + H / 2, l.y + H - 1]) {
      if (l.vx > 0 && twarde(kratka(s, l.x + W, y))) { l.x = Math.floor((l.x + W) / T) * T - W - 0.01; l.vx = 0; }
      if (l.vx < 0 && twarde(kratka(s, l.x, y))) { l.x = (Math.floor(l.x / T) + 1) * T; l.vx = 0; }
    }
    const przed = l.y + H;
    l.y += l.vy * DT;
    if (l.lot && l.y < 0) { l.y = 0; l.vy = 0; }
    l.ziemia = false;
    for (const x of [l.x + 2, l.x + W - 2]) {
      const c = kratka(s, x, l.y + H);
      const gora = Math.floor((l.y + H) / T) * T;
      if (l.vy >= 0 && (twarde(c) || (c === "=" && przed <= gora + 0.1))) { l.y = gora - H; l.vy = 0; l.ziemia = true; }
      const nad = kratka(s, x, l.y);
      if (l.vy < 0 && nad === "?") { // skrzynka wypluwa coś dobrego i robi się pusta
        s.mapa[Math.floor(l.y / T)][Math.floor(x / T)] = "!";
        const r = Math.floor(s.los() * 5);
        if (r === 4) { l.monety += 5; s.zdarzenia.push("moneta"); } else daj(s, l, (["szampan", "lot", "kebab", "petardy"] as const)[r]);
      }
      if (l.vy < 0 && twarde(nad)) { l.y = (Math.floor(l.y / T) + 1) * T; l.vy = 0; }
    }

    const kx = Math.floor((l.x + W / 2) / T);
    for (const ky of [Math.floor((l.y + 4) / T), Math.floor((l.y + H - 4) / T)]) {
      const c = s.mapa[ky]?.[kx];
      if (c === "o") { s.mapa[ky][kx] = "."; l.monety++; s.zdarzenia.push("moneta"); }
      if (c && c in RZECZY) { s.mapa[ky][kx] = "."; s.odrastaja.push({ x: kx, y: ky, c, czas: c === "L" ? 0.7 : 6 }); daj(s, l, RZECZY[c]); } // odrasta, żeby starczyło dla wszystkich
      if (c === "T" && l.vy >= 0) { l.vy = -SPREZYNA; l.wybity = true; l.ziemia = false; s.zdarzenia.push("sprezyna"); }
      if (c === "^" && !l.tarcza && !l.szampan) return oberwij(s, l);
      if (c === "F") { l.meta = 1 + s.ludziki.filter((x) => x.meta).length; s.zdarzenia.push("meta"); return; }
    }
    if (l.y > 13 * T) return zgin(s, l);

    for (const w of s.wrogowie) {
      if (!w.zyje || Math.abs(w.x + 9 - l.x - W / 2) > 16 || l.y + H < w.y || l.y > w.y + 18) continue;
      if (l.vy > 0 && przed <= w.y + 8) { w.zyje = false; l.vy = -300; l.monety += 2; s.zdarzenia.push("wrog"); }
      else if (l.szampan) { w.zyje = false; l.monety += 2; s.zdarzenia.push("wrog"); }
      else if (!l.tarcza) return oberwij(s, l);
    }
  });

  for (const w of s.wrogowie) {
    if (!w.zyje || w.x > s.kamera + SZER + 60) continue;
    if (w.ptak) { w.x += w.v * DT; w.y = w.y0 + Math.sin(w.x / 38) * 26; if (w.x < s.kamera - 40) w.zyje = false; continue; }
    const nx = w.x + w.v * DT;
    const przod = w.v > 0 ? nx + 18 : nx;
    if (!przejscie(kratka(s, przod, w.y + 10)) || !twarde(kratka(s, przod, w.y + 20))) w.v = -w.v;
    else w.x = nx;
  }

  for (const p of s.petardy) {
    p.czas -= DT;
    p.vy += 700 * DT;
    p.x += p.vx * DT;
    if (twarde(kratka(s, p.x, p.y))) { p.x -= p.vx * DT; p.vx *= -0.5; }
    p.y += p.vy * DT;
    const c = kratka(s, p.x, p.y + 4);
    if (p.vy > 0 && (twarde(c) || c === "=")) { p.y = Math.floor((p.y + 4) / T) * T - 4; p.vy *= -0.45; p.vx *= 0.8; }
    const trafia = s.wrogowie.some((w) => w.zyje && Math.hypot(w.x + 9 - p.x, w.y + 9 - p.y) < 16) || s.ludziki.some((l, i) => i !== p.kto && !l.martwy && !l.meta && !odpadl(l) && Math.hypot(l.x + W / 2 - p.x, l.y + H / 2 - p.y) < 18);
    if (trafia || p.czas <= 0) { p.czas = 0; wybuch(s, p.x, p.y, p.kto); }
  }
  s.petardy = s.petardy.filter((p) => p.czas > 0 && p.y < 14 * T);
  for (const o of s.odrastaja) if ((o.czas -= DT) <= 0) s.mapa[o.y][o.x] = o.c;
  s.odrastaja = s.odrastaja.filter((o) => o.czas > 0);

  const graja = s.ludziki.filter((l) => !odpadl(l) || l.martwy), wGrze = graja.filter((l) => !l.meta && !l.martwy);
  if (wGrze.length) {
    const cel = Math.max(...wGrze.map((l) => l.x)) - SZER * 0.55;
    s.kamera = Math.max(s.kamera, Math.min(maxX - SZER, s.kamera + (cel - s.kamera) * 0.08));
  }
  if (s.ludziki.some((l) => l.meta)) s.odMety += DT;
  if (graja.every((l) => l.meta) || s.odMety > 20) s.koniec = true;
  s.przegrany = s.koniec && !s.ludziki.some((l) => l.meta);
}

export const punktyPoziomu = (s: Swiat) => s.ludziki.map((l) => l.monety + (l.meta ? [0, 20, 14, 10, 7][l.meta] : 0));
