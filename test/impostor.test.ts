import assert from "node:assert/strict";
import { test } from "node:test";
import { HASLA } from "../src/gry/impostor/hasla.ts";
import { kolejnosc, losujHaslo, losujImpostora, opcjeZgadywania, PKT, punktyRundy, wskazany, WSZYSTKIE } from "../src/gry/impostor/zasady.ts";

test("hasła: co najmniej 100, bez powtórek, podpowiedź nie jest hasłem", () => {
  assert.ok(WSZYSTKIE.length >= 100, String(WSZYSTKIE.length));
  assert.equal(new Set(WSZYSTKIE.map((h) => h.haslo)).size, WSZYSTKIE.length);
  for (const l of Object.values(HASLA)) assert.ok(l.length >= 8);
  for (const h of WSZYSTKIE) {
    assert.ok(h.haslo.length <= 26, h.haslo);
    assert.ok(!h.haslo.toLowerCase().includes(h.podpowiedz.toLowerCase()), h.haslo);
  }
});

test("hasła nie wracają, dopóki są nowe", () => {
  const byly = new Set<string>();
  for (let i = 0; i < WSZYSTKIE.length; i++) { const h = losujHaslo(byly); assert.ok(!byly.has(h.haslo)); byly.add(h.haslo); }
  assert.ok(losujHaslo(byly));
});

test("impostorem bywa każdy, a zaczyna rzadko, ale czasem", () => {
  const ile = [0, 0, 0, 0];
  let zaczyna = 0;
  for (let i = 0; i < 4000; i++) {
    const imp = losujImpostora([1, 0, 0, 0]);
    ile[imp]++;
    const k = kolejnosc(4, imp);
    assert.equal(new Set(k).size, 4);
    if (k[0] === imp) zaczyna++;
  }
  assert.ok(ile[0] > 200 && ile[0] < ile[1] && ile[0] < ile[3], ile.join());
  assert.ok(zaczyna > 100 && zaczyna < 600, String(zaczyna));
});

test("głosy i punkty", () => {
  const g = (o: Record<number, number>) => new Map(Object.entries(o).map(([a, b]) => [Number(a), b]));
  assert.equal(wskazany(4, g({ 0: 2, 1: 2, 2: 0, 3: 2 })), 2);
  assert.equal(wskazany(4, g({ 0: 1, 1: 0 })), null);
  assert.equal(wskazany(4, g({})), null);
  const glosy = g({ 0: 2, 1: 2, 2: 0, 3: 1 }), { ucieczka, zgadl, zlapany, dobryGlos } = PKT;
  assert.deepEqual(punktyRundy(4, 2, true, false, glosy), [zlapany + dobryGlos, zlapany + dobryGlos, 0, zlapany]);
  assert.deepEqual(punktyRundy(4, 2, true, true, glosy), [dobryGlos, dobryGlos, zgadl, 0]);
  assert.deepEqual(punktyRundy(4, 2, false, false, glosy), [0, 0, ucieczka, 0]);
});

test("ostatnia szansa ma sześć różnych opcji i jest wśród nich hasło", () => {
  for (const h of WSZYSTKIE) { const o = opcjeZgadywania(h); assert.equal(new Set(o).size, 6); assert.ok(o.includes(h.haslo)); }
});
