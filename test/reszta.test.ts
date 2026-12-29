import assert from "node:assert/strict";
import { test } from "node:test";
import { czyjaHistoria, ileEtapow, typEtapu } from "../src/gry/kalambury/lancuch.ts";
import { doGlosowania, opcjeGracza, policz } from "../src/gry/kalambury/glosy.ts";
import { POMYSLY } from "../src/gry/kalambury/hasla.ts";
import type { Kartka } from "../src/gry/kalambury/lancuch.ts";
import { losujPartie } from "../src/gry/pytania/gra.ts";
import { TALIA } from "../src/gry/pytania/talia.ts";
import { sprawdz } from "../src/protokol.ts";

test("w każdym etapie każda historia trafia do dokładnie jednej osoby", () => {
  for (const n of [2, 3, 4]) for (let e = 0; e < ileEtapow(n); e++) {
    assert.equal(new Set(Array.from({ length: n }, (_, g) => czyjaHistoria(g, e, n))).size, n);
  }
  assert.deepEqual([0, 1, 2, 3].map(typEtapu), ["tekst", "rysunek", "tekst", "rysunek"]);
});

test("talia nie ma powtórek, a quizy mają 4 różne opcje", () => {
  assert.equal(new Set(TALIA.map((p) => p.tresc)).size, TALIA.length);
  for (const p of TALIA) if (p.typ === "quiz") assert.equal(new Set(p.opcje).size, 4, p.tresc);
  const partia = losujPartie();
  assert.equal(partia.length, 16);
  assert.equal(new Set(partia).size, 16);
});

test("śmieci z telefonu są odrzucane", () => {
  assert.equal(sprawdz(null), null);
  assert.equal(sprawdz({ t: "btn", b: "constructor", wcisniety: true }), null);
  assert.deepEqual(sprawdz({ t: "rysunek", id: "e1", rysunek: [{ k: "url(x)", g: 1, p: [1, 2] }, { k: "#111111", g: 999, p: [1, "x"] }] }), { t: "rysunek", id: "e1", rysunek: [] });
  assert.deepEqual(sprawdz({ t: "wchodze", imie: "  Bardzo   długie imię gracza ", awatar: "<b>" }), { t: "wchodze", imie: "Bardzo długi", awatar: "🦊" });
});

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
