// Wszystko, co lata między telewizorem a telefonami.

export type Przycisk = "lewo" | "prawo" | "a" | "b";
export interface Kreska { k: string; g: number; p: number[] } // kolor, grubość, punkty x0,y0,x1,y1… na planszy 1000x1000
export type Rysunek = Kreska[];
export interface Opcja { id: string; tekst: string }

/** Co ma pokazać telefon. `id` odróżnia kolejne pytania, żeby spóźniona odpowiedź nie trafiła w następne. */
export type Widok =
  | { w: "czekaj"; tytul: string; tekst?: string }
  | { w: "wybor"; id: string; tytul: string; opcje: Opcja[]; sekundy?: number }
  | { w: "pad"; a: string; b: string }
  | { w: "tekst"; id: string; tytul: string; sekundy: number }
  | { w: "zgadnij"; id: string; tytul: string; sekundy: number; rysunek: Rysunek }
  | { w: "rysuj"; id: string; tytul: string; sekundy: number };

export type OdPada =
  | { t: "wchodze"; imie: string; awatar: string }
  | { t: "btn"; b: Przycisk; wcisniety: boolean }
  | { t: "wybor"; id: string; opcja: string }
  | { t: "tekst"; id: string; tekst: string }
  | { t: "rysunek"; id: string; rysunek: Rysunek }
  | { t: "menu" };

export type DoPada =
  | { t: "tv"; jest: boolean }
  | { t: "widok"; widok: Widok; kolor: string; szef: boolean; wGrze: boolean }
  | { t: "pelno" };

export type DoTv = { t: "pad"; pid: string; m: OdPada } | { t: "wyszedl"; pid: string };

export interface Gracz { pid: string; imie: string; awatar: string; kolor: string; online: boolean; punkty: number }

export const KOLORY = ["#ff4d6d", "#38bdf8", "#facc15", "#4ade80"];
export const AWATARY = ["🦊", "🐸", "🐷", "🦖", "🤠", "👽", "🤡", "💀", "🥴", "😈", "🦝", "🍺"];
export const TUSZE = ["#111111", "#e11d48", "#2563eb", "#16a34a", "#f59e0b", "#8b5a2b", "#ffffff"];

const PRZYCISKI = new Set(["lewo", "prawo", "a", "b"]);
const tekst = (x: unknown, max: number) => (typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Telefon może przysłać cokolwiek (pokój jest publiczny), więc TV czyta tylko to, co przejdzie tutaj. */
export function sprawdz(x: any): OdPada | null {
  switch (x?.t) {
    case "wchodze": return { t: "wchodze", imie: tekst(x.imie, 12) || "Ktoś", awatar: AWATARY.includes(x.awatar) ? x.awatar : AWATARY[0] };
    case "btn": return PRZYCISKI.has(x.b) ? { t: "btn", b: x.b, wcisniety: !!x.wcisniety } : null;
    case "wybor": return { t: "wybor", id: tekst(x.id, 40), opcja: tekst(x.opcja, 40) };
    case "tekst": return { t: "tekst", id: tekst(x.id, 40), tekst: tekst(x.tekst, 120) };
    case "rysunek": return { t: "rysunek", id: tekst(x.id, 40), rysunek: rysunek(x.rysunek) };
    case "menu": return { t: "menu" };
    default: return null;
  }
}

function rysunek(x: unknown): Rysunek {
  if (!Array.isArray(x)) return [];
  return x.slice(0, 1500).flatMap((s: any) =>
    TUSZE.includes(s?.k) && Array.isArray(s.p) && s.p.every((n: unknown) => typeof n === "number" && Number.isFinite(n))
      ? [{ k: s.k, g: Math.min(80, Math.max(2, Number(s.g) || 8)), p: s.p }] : []);
}
