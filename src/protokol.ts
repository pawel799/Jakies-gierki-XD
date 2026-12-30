// Wszystko, co lata między telewizorem a telefonami.

export type Przycisk = "lewo" | "prawo" | "a" | "b" | "c";
export interface Opcja { id: string; tekst: string }

/** Co ma pokazać telefon. `id` odróżnia kolejne pytania, żeby spóźniona odpowiedź nie trafiła w następne. */
export type Widok =
  | { w: "czekaj"; tytul: string; tekst?: string }
  | { w: "wybor"; id: string; tytul: string; opcje: Opcja[]; sekundy?: number }
  | { w: "pad"; a: string; b: string; c?: string } // pusty napis = nie ma guzika
  | { w: "karta"; id: string; tytul: string; dzial: string; haslo: string; tekst: string; guzik?: string; drugi?: string; sekundy?: number } // tajne hasło: widać je tylko pod palcem
  | { w: "poker"; id: string; karty: string[]; wspolne: string[]; uklad: string; kasa: number; wstawil: number; pula: number; info: string; ruch: RuchPokera | null; sekundy?: number };

/** Co wolno zrobić w tej chwili. `min` i `max` to kwoty, do których się podbija. */
export interface RuchPokera { doplata: number; min: number; max: number; podbic: boolean; stawka: number }

export type OdPada =
  | { t: "wchodze"; imie: string; awatar: string }
  | { t: "btn"; b: Przycisk; wcisniety: boolean }
  | { t: "wybor"; id: string; opcja: string }
  | { t: "menu" };

export type DoPada =
  | { t: "tv"; jest: boolean }
  | { t: "widok"; widok: Widok; kolor: string; szef: boolean; wGrze: boolean }
  | { t: "guzik"; b: Przycisk; tekst: string } // zmiana napisu bez przerysowania pada, żeby nie zabrać guzika spod palca
  | { t: "pelno" }
  | { t: "nowyPokoj" }; // telewizor przeniósł się do innego pokoju, trzeba wejść od nowa

export type DoTv = { t: "pad"; pid: string; m: OdPada } | { t: "wyszedl"; pid: string };

export interface Gracz { pid: string; imie: string; awatar: string; kolor: string; online: boolean; punkty: number }

export const KOLORY = ["#ff4d6d", "#38bdf8", "#facc15", "#4ade80"];
export const AWATARY = ["🦊", "🐸", "🐷", "🦖", "🤠", "👽", "🤡", "💀", "🥴", "😈", "🦝", "🍺"];

const PRZYCISKI = new Set(["lewo", "prawo", "a", "b", "c"]);
const tekst = (x: unknown, max: number) => (typeof x === "string" ? x.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** Telefon może przysłać cokolwiek (pokój jest publiczny), więc TV czyta tylko to, co przejdzie tutaj. */
export function sprawdz(x: any): OdPada | null {
  switch (x?.t) {
    case "wchodze": return { t: "wchodze", imie: tekst(x.imie, 12) || "Ktoś", awatar: AWATARY.includes(x.awatar) ? x.awatar : AWATARY[0] };
    case "btn": return PRZYCISKI.has(x.b) ? { t: "btn", b: x.b, wcisniety: !!x.wcisniety } : null;
    case "wybor": return { t: "wybor", id: tekst(x.id, 40), opcja: tekst(x.opcja, 40) };
    case "menu": return { t: "menu" };
    default: return null;
  }
}
