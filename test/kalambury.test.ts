import assert from "node:assert/strict";
import { test } from "node:test";
import { doGlosowania, opcjeGracza, policz } from "../src/gry/kalambury/glosy.ts";
import { POMYSLY } from "../src/gry/kalambury/hasla.ts";
import type { Kartka } from "../src/gry/kalambury/lancuch.ts";
import { czyjaHistoria, ileEtapow, typEtapu } from "../src/gry/kalambury/lancuch.ts";

test("głosowanie: nie na siebie, bez pustych kartek i tylko gdy jest z czego wybierać", () => {
  const historie = (n: number): Kartka[][] => Array.from({ length: n }, (_, h) => Array.from({ length: ileEtapow(n) }, (_, e): Kartka => {
    const kto = Array.from({ length: n }, (_, g) => g).find((g) => czyjaHistoria(g, e, n) === h)!;
    return typEtapu(e) === "rysunek" ? { typ: "rysunek", kto, rysunek: [{ k: "#111111", g: 12, p: [1, 1] }] } : { typ: "tekst", kto, tekst: "x" };
  }));
  const kto = (n: number, nr: number) => { const k = doGlosowania(historie(n), nr); return Array.from({ length: n }, (_, g) => opcjeGracza(g, k).length); };
  for (let nr = 0; nr < 4; nr++) assert.deepEqual(kto(4, nr).sort(), [0, 0, 2, 2]); // autorzy dwóch rysunków nie głosują
  assert.deepEqual([kto(3, 0), kto(3, 2)], [[0, 0, 0], [2, 2, 2]]); // jedno głosowanie na końcu
  assert.deepEqual(kto(2, 1), [0, 0]);
  const zPusta = historie(4);
  zPusta[0][1] = { typ: "rysunek", kto: 3, rysunek: [] };
  assert.equal(doGlosowania(zPusta, 0).length, 1);
  assert.deepEqual(policz(doGlosowania(historie(4), 0), [1, 1]), [0, 2]);
});

test("hasła nie mają powtórek i mieszczą się na telefonie", () => {
  assert.equal(new Set(POMYSLY).size, POMYSLY.length);
  assert.ok(POMYSLY.length >= 50 && POMYSLY.every((p) => p.length <= 40));
});
