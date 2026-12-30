import type { OpisGry } from "./gra.ts";
import { platformowka } from "./platformowka/gra.ts";
import { pytania } from "./pytania/gra.ts";
import { rajd } from "./rajd/gra.ts";
import { poker } from "./poker/gra.ts";
import { impostor } from "./impostor/gra.ts";

export const GRY: OpisGry[] = [platformowka, pytania, rajd, impostor, poker];
