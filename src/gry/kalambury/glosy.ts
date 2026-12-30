// Głosowanie na najlepszy rysunek. Bez DOM, żeby dało się to przetestować.
import type { Kartka } from "./lancuch.ts";

export type Obraz = Extract<Kartka, { typ: "rysunek" }>;

/** Puste kartki nie startują w konkursie. */
export const obrazy = (kartki: Kartka[]): Obraz[] => kartki.filter((k): k is Obraz => k?.typ === "rysunek" && k.rysunek.length > 0);

/**
 * Które rysunki idą pod głosowanie po historii `nr`.
 * Gdy w historii są co najmniej dwa, głosujemy od razu. Gdy jest po jednym (2–3 graczy), raz na końcu, na wszystkie.
 */
export function doGlosowania(historie: Kartka[][], nr: number): Obraz[] {
  const wHistorii = historie[nr].filter((k) => k.typ === "rysunek").length;
  if (wHistorii >= 2) return obrazy(historie[nr]);
  return nr === historie.length - 1 ? obrazy(historie.flat()) : [];
}

/** Na co może głosować gracz: nie na siebie. Jedna opcja to żaden wybór, więc wtedy nie głosuje. */
export function opcjeGracza(gracz: number, kandydaci: Obraz[]): number[] {
  const o = kandydaci.flatMap((k, i) => (k.kto === gracz ? [] : [i]));
  return o.length > 1 ? o : [];
}

export function policz(kandydaci: Obraz[], glosy: Iterable<number>): number[] {
  const ile = kandydaci.map(() => 0);
  for (const g of glosy) ile[g]++;
  return ile;
}
