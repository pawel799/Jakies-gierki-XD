import type { OpisGry } from "./gra.ts";
import { platformowka } from "./platformowka/gra.ts";
import { pytania } from "./pytania/gra.ts";
import { rajd } from "./rajd/gra.ts";
import { kalambury } from "./kalambury/gra.ts";

export const GRY: OpisGry[] = [platformowka, pytania, rajd, kalambury];
