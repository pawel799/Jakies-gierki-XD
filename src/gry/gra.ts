import type { Gracz, OdPada, Przycisk, Widok } from "../protokol.ts";

/** To, co telewizor daje każdej grze. */
export interface Scena {
  gracze: Gracz[]; // skład na start gry, indeks = kolor gracza
  ekran: HTMLElement; // pusty, pełnoekranowy; gra robi w nim, co chce
  widok(pid: string, w: Widok): void; // co widzi telefon tego gracza
  wszyscy(w: Widok): void;
  guzik(pid: string, b: Przycisk, tekst: string): void; // podmienia napis na guziku pada, np. trzymany item
  koniec(punkty: number[]): void; // punkty w kolejności graczy; pokazuje wyniki i wraca do menu
}

/** Uruchomiona gra. Zegary sprzątaj w `stop`, bo szef może wyjść do menu w każdej chwili. */
export interface Gra {
  wejscie(gracz: number, m: OdPada): void;
  klatka?(dt: number): void; // co klatkę, dt w sekundach
  stop(): void;
}

export interface OpisGry { id: string; nazwa: string; ikona: string; opis: string; start(s: Scena): Gra }

export type Stery = Record<"lewo" | "prawo" | "a" | "b" | "c", boolean>;
export const noweStery = (): Stery => ({ lewo: false, prawo: false, a: false, b: false, c: false });

/** Krok symulacji stały 1/60 s, niezależnie od odświeżania telewizora. */
export function staleKroki(krok: () => void) {
  let zapas = 0;
  return (dt: number) => {
    zapas = Math.min(zapas + dt, 0.1);
    while (zapas >= 1 / 60) { krok(); zapas -= 1 / 60; }
  };
}

export function plotno(ekran: HTMLElement, w: number, wys: number): CanvasRenderingContext2D {
  const c = document.createElement("canvas");
  c.width = w; c.height = wys; c.className = "piksele";
  ekran.append(c);
  const g = c.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  return g;
}
