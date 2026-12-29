// Zasady głuchego telefonu: każdy zaczyna swoją historię, potem kartki idą w kółko.
import type { Rysunek } from "../../protokol.ts";

export type Kartka = { typ: "tekst"; kto: number; tekst: string } | { typ: "rysunek"; kto: number; rysunek: Rysunek };

/** Hasło, rysunek, zgadywanie, rysunek… Przy 2 osobach i tak są 3 etapy, żeby ktoś zgadywał. */
export const ileEtapow = (graczy: number) => Math.max(3, graczy);
export const typEtapu = (etap: number): Kartka["typ"] => (etap % 2 ? "rysunek" : "tekst");
/** Na czyjej historii pracuje gracz w danym etapie. */
export const czyjaHistoria = (gracz: number, etap: number, graczy: number) => (gracz + etap) % graczy;
