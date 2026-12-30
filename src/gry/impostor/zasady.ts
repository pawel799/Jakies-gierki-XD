// Zasady Impostora bez DOM, żeby dało się je przetestować.
import { tasuj } from "../../wspolne.ts";
import { HASLA } from "./hasla.ts";

export interface Haslo { dzial: string; haslo: string; podpowiedz: string }
export const WSZYSTKIE: Haslo[] = Object.entries(HASLA).flatMap(([dzial, l]) => l.map(([haslo, podpowiedz]) => ({ dzial, haslo, podpowiedz })));

/** Najpierw hasła, których jeszcze nie było; przy okazji inny dział niż przed chwilą. */
export function losujHaslo(byly: ReadonlySet<string>, poprzedniDzial = ""): Haslo {
  const swieze = WSZYSTKIE.filter((h) => !byly.has(h.haslo)), pula = swieze.length ? swieze : WSZYSTKIE;
  const dzialy = tasuj([...new Set(pula.map((h) => h.dzial))]);
  const dzial = dzialy.find((d) => d !== poprzedniDzial) ?? dzialy[0];
  return tasuj(pula.filter((h) => h.dzial === dzial))[0];
}

/** Kto już był impostorem, ma mniejszą szansę, ale nigdy zerową, bo inaczej byłby poza podejrzeniem. */
export function losujImpostora(ileRazy: number[], los = Math.random): number {
  const wagi = ileRazy.map((r) => 1 / (1 + r * 2));
  let x = los() * wagi.reduce((a, b) => a + b, 0);
  for (let i = 0; i < wagi.length; i++) if ((x -= wagi[i]) < 0) return i;
  return wagi.length - 1;
}

/** Impostor rzadko zaczyna, bo nie ma czego słuchać. Rzadko, a nie nigdy: inaczej pierwszy gracz byłby zawsze czysty. */
export function kolejnosc(n: number, impostor: number, los = Math.random): number[] {
  let start = Math.floor(los() * n);
  if (start === impostor && los() < 0.7) start = (start + 1 + Math.floor(los() * (n - 1))) % n;
  return Array.from({ length: n }, (_, i) => (start + i) % n);
}

/** Najczęściej wskazany albo null przy remisie i braku głosów. */
export function wskazany(n: number, glosy: ReadonlyMap<number, number>): number | null {
  const ile = Array.from({ length: n }, (_, i) => [...glosy.values()].filter((g) => g === i).length), max = Math.max(...ile);
  return max && ile.filter((x) => x === max).length === 1 ? ile.indexOf(max) : null;
}

export const PKT = { ucieczka: 15, zgadl: 10, zlapany: 5, dobryGlos: 5 };
/** Punkty za rundę. `zgadl` liczy się tylko, gdy impostor wpadł. */
export function punktyRundy(n: number, impostor: number, zlapany: boolean, zgadl: boolean, glosy: ReadonlyMap<number, number>): number[] {
  return Array.from({ length: n }, (_, i) => {
    if (i === impostor) return !zlapany ? PKT.ucieczka : zgadl ? PKT.zgadl : 0;
    return (zlapany && !zgadl ? PKT.zlapany : 0) + (zlapany && glosy.get(i) === impostor ? PKT.dobryGlos : 0);
  });
}

/** Ostatnia szansa impostora: prawdziwe hasło i pięć innych z tego samego działu. */
export const opcjeZgadywania = (h: Haslo) => tasuj([h.haslo, ...tasuj(WSZYSTKIE.filter((x) => x.dzial === h.dzial && x.haslo !== h.haslo)).slice(0, 5).map((x) => x.haslo)]);
