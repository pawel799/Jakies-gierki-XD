// Wyścig: droga z odcinków z zakrętem i wysokością, auta jadą po (z, x). Bez DOM, krok 1/60 s.
import type { Stery } from "../gra.ts";

const DT = 1 / 60;
export const ODC = 200; // długość odcinka
export const OKRAZENIA = 3;
export const VMAX = 9000;

export interface Odcinek { zakret: number; y: number }
export interface Auto { z: number; x: number; v: number; okr: number; meta: number; skret: number }
export interface Wyscig { trasa: Odcinek[]; auta: Auto[]; czas: number; odMety: number; koniec: boolean }

/** [ile odcinków, zakręt, wzniesienie na końcu]. Dodatni zakręt idzie w prawo. Ostatnia wysokość musi wrócić do 0. */
const PLAN: [number, number, number][] = [
  [60, 0, 0], [70, 2.5, 600], [40, 0, 600], [60, -4, 0], [50, 0, 900], [45, 4.5, 900], [45, -4.5, 300],
  [60, 0, 300], [80, 2, 1200], [50, -5, 600], [40, 0, 0], [70, -2.5, 500], [50, 3.5, 0], [50, 0, 0],
];

export function zbudujTrase(): Odcinek[] {
  const t: Odcinek[] = [];
  let y = 0;
  for (const [n, zakret, doY] of PLAN) {
    for (let i = 0; i < n; i++) {
      const f = i / n;
      t.push({ zakret: zakret * Math.sin(f * Math.PI), y: y + (doY - y) * (1 - Math.cos(f * Math.PI)) / 2 });
    }
    y = doY;
  }
  return t;
}

export function nowyWyscig(ilu: number): Wyscig {
  return { trasa: zbudujTrase(), auta: Array.from({ length: ilu }, (_, i) => ({ z: 600 - Math.floor(i / 2) * 300, x: i % 2 ? 0.45 : -0.45, v: 0, okr: 0, meta: 0, skret: 0 })), czas: 0, odMety: 0, koniec: false };
}

export const dystans = (w: Wyscig, a: Auto) => a.okr * w.trasa.length * ODC + a.z;

/** Miejsce 1..n: najpierw kolejność na mecie, potem przejechany dystans. */
export function miejsca(w: Wyscig): number[] {
  const kol = w.auta.map((_, i) => i).sort((a, b) => (w.auta[a].meta || 99) - (w.auta[b].meta || 99) || dystans(w, w.auta[b]) - dystans(w, w.auta[a]));
  return w.auta.map((_, i) => kol.indexOf(i) + 1);
}

export function krokWyscigu(w: Wyscig, stery: Stery[]) {
  if (w.koniec) return;
  w.czas += DT;
  const dlugosc = w.trasa.length * ODC;
  w.auta.forEach((a, i) => {
    const s = a.meta ? { lewo: false, prawo: false, a: false, b: true } : stery[i];
    const p = a.v / VMAX;
    a.skret = Number(s.prawo) - Number(s.lewo);
    a.v += (s.b ? -9000 : s.a ? 4200 * (1 - p * 0.85) : -1800) * DT;
    if (Math.abs(a.x) > 1 && a.v > VMAX * 0.35) a.v -= 9500 * DT; // pobocze
    a.v = Math.max(0, Math.min(VMAX, a.v));
    const o = w.trasa[Math.floor(a.z / ODC) % w.trasa.length];
    a.x += (a.skret * 2.1 * Math.min(1, p * 2) - o.zakret * p * p * 0.36) * DT;
    a.x = Math.max(-2, Math.min(2, a.x));
    a.z += a.v * DT;
    if (a.z >= dlugosc) {
      a.z -= dlugosc;
      if (++a.okr >= OKRAZENIA && !a.meta) a.meta = 1 + w.auta.filter((b) => b.meta).length;
    }
  });
  // Stłuczka: ten z tyłu hamuje, ten z przodu dostaje kopa, obaj rozjeżdżają się na boki.
  for (const a of w.auta) for (const b of w.auta) {
    const dz = dystans(w, b) - dystans(w, a);
    if (a === b || a.meta || b.meta || dz < 0 || dz > 220 || Math.abs(a.x - b.x) > 0.24) continue;
    if (a.v > b.v) { const v = a.v; a.v = b.v * 0.85; b.v = Math.min(VMAX, Math.max(b.v, v * 0.9)); }
    const bok = a.x <= b.x ? 0.02 : -0.02;
    a.x -= bok; b.x += bok;
  }
  if (w.auta.some((a) => a.meta)) w.odMety += DT;
  if (w.auta.every((a) => a.meta) || w.odMety > 25) w.koniec = true;
}
