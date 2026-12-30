import assert from "node:assert/strict";
import { test } from "node:test";
import { losujPartie, zapamietaj } from "../src/gry/pytania/gra.ts";
import { TALIA } from "../src/gry/pytania/talia.ts";
import { sprawdz } from "../src/protokol.ts";

test("talia nie ma powtórek, a quizy mają 4 różne opcje", () => {
  assert.equal(new Set(TALIA.map((p) => p.tresc)).size, TALIA.length);
  for (const p of TALIA) if (p.typ === "quiz") assert.equal(new Set(p.opcje).size, 4, p.tresc);
  const partia = losujPartie();
  assert.equal(partia.length, 16);
  assert.equal(new Set(partia).size, 16);
});

test("talia ma co najmniej 150 pytań i 20 memów z różnymi filmami", () => {
  assert.ok(TALIA.length >= 150, String(TALIA.length));
  const filmy = TALIA.flatMap((p) => (p.typ === "quiz" && p.tiktok ? [p.tiktok] : []));
  assert.ok(filmy.length >= 20 && new Set(filmy).size === filmy.length);
  for (const f of filmy) assert.match(f, /^\d{19}$/);
});

test("kolejne partie nie powtarzają pytań, dopóki jest z czego brać, a potem gra dalej", () => {
  let byly = new Set<string>();
  const zadane: string[] = [];
  for (let i = 0; i < 40; i++) {
    const partia = losujPartie(TALIA, byly);
    assert.equal(new Set(partia).size, 16);
    if (i < 5) zadane.push(...partia.map((p) => p.tresc));
    byly = zapamietaj(partia, byly);
    assert.ok(byly.size <= TALIA.length);
  }
  assert.equal(new Set(zadane).size, 5 * 16);
});

test("śmieci z telefonu są odrzucane", () => {
  assert.equal(sprawdz(null), null);
  assert.equal(sprawdz({ t: "btn", b: "constructor", wcisniety: true }), null);
  assert.equal(sprawdz({ t: "rysunek", id: "e1", rysunek: [] }), null);
  assert.deepEqual(sprawdz({ t: "wchodze", imie: "  Bardzo   długie imię gracza ", awatar: "<b>" }), { t: "wchodze", imie: "Bardzo długi", awatar: "🦊" });
});
