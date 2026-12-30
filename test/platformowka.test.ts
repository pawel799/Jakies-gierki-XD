import assert from "node:assert/strict";
import { test } from "node:test";
import { noweStery } from "../src/gry/gra.ts";
import { POZIOMY } from "../src/gry/platformowka/poziomy.ts";
import type { Swiat } from "../src/gry/platformowka/sim.ts";
import { H, kratka, krok, nowySwiat, punktyPoziomu, T, W } from "../src/gry/platformowka/sim.ts";

/** Prosty bot: biegnie w prawo i skacze przed ścianą, dziurą, kolcami i wrogiem. */
function bot(s: Swiat, i: number) {
  const l = s.ludziki[i], st = noweStery();
  st.prawo = true;
  const przod = l.x + W + 12, stopy = l.y + H;
  const sciana = kratka(s, przod, stopy - 4) === "#";
  const kolce = kratka(s, przod, stopy - 4) === "^";
  const dziura = ![1, 2, 3, 4, 5, 6, 7, 8].some((d) => ["#", "="].includes(kratka(s, l.x + W, stopy + d * 20) ?? ""));
  const wrog = s.wrogowie.some((w) => w.zyje && w.x > l.x && w.x - l.x < 52 && Math.abs(w.y - l.y) < 30);
  // W powietrzu ze skrzydłami trzyma wysokość, dopóki nie ma pod sobą ziemi.
  if (l.lot && dziura) { st.a = l.y > 5 * T; return st; }
  st.a = l.vy < 0 || (l.ziemia && !l.skok && (sciana || kolce || dziura || wrog));
  return st;
}

for (const p of POZIOMY) {
  test(`poziom „${p.nazwa}” da się przejść`, () => {
    assert.ok(p.mapa.every((r) => r.length === p.mapa[0].length), "rzędy równej długości");
    assert.equal(p.mapa.length, 12);
    const s = nowySwiat(p.mapa, 1, () => 0.9);
    for (let k = 0; k < 60 * 120 && !s.koniec; k++) krok(s, [bot(s, 0)]);
    const l = s.ludziki[0];
    assert.equal(l.meta, 1, `bot utknął na kratce ${Math.floor(l.x / T)}, zgony: ${l.zgony}`);
    assert.ok(l.zycia > 0);
  });
}

test("pierwszy na mecie dostaje więcej, spóźnialscy mają 20 s", () => {
  const s = nowySwiat(POZIOMY[0].mapa, 2);
  for (let k = 0; k < 60 * 150 && !s.koniec; k++) krok(s, [bot(s, 0), noweStery()]);
  assert.ok(s.koniec);
  assert.equal(s.ludziki[0].meta, 1);
  const [a, b] = punktyPoziomu(s);
  assert.ok(a > b);
});

test("szampan chroni przed wrogiem i kolcami, ale nie przed dziurą, i się kończy", () => {
  const mapa = (rzad: string, ziemia: string) => [...Array(9).fill(".".repeat(24)), rzad, ziemia, ziemia];
  const wPrawo = { ...noweStery(), prawo: true };
  const jedz = (s: Swiat, sekundy: number) => { for (let k = 0; k < 60 * sekundy; k++) krok(s, [wPrawo]); return s.ludziki[0]; };
  const pelna = "#".repeat(24);
  assert.ok(jedz(nowySwiat(mapa(".S....E..^..............", pelna), 1), 3).zgony > 0);
  const z = nowySwiat(mapa(".S.P..E..^..............", pelna), 1);
  assert.equal(jedz(z, 2.5).zgony, 0);
  assert.ok(z.ludziki[0].szampan > 0);
  assert.equal(z.wrogowie[0].zyje, false);
  assert.equal(jedz(z, 7).szampan, 0);
  assert.ok(jedz(nowySwiat(mapa(".S.P....................", "########......##########"), 1), 3).zgony > 0);
});

const mapa = (rzad: string, ziemia = "#".repeat(rzad.length), wyzej = ".".repeat(rzad.length)) => [...Array(6).fill(".".repeat(rzad.length)), wyzej, ".".repeat(rzad.length), ".".repeat(rzad.length), rzad, ziemia, ziemia];

test("skrzydła niosą nad dziurą, której nie da się przeskoczyć", () => {
  const ziemia = "######" + ".".repeat(16) + "########";
  const lec = (rzad: string) => { const s = nowySwiat(mapa(rzad.padEnd(30, "."), ziemia), 1); for (let k = 0; k < 60 * 4; k++) krok(s, [{ ...noweStery(), prawo: true, a: s.ludziki[0].x > 4 * T && s.ludziki[0].y > 4 * T }]); return s.ludziki[0]; };
  assert.ok(lec(".S.").zgony > 0);
  const z = lec(".S.L");
  assert.equal(z.zgony, 0);
  assert.ok(z.x > 22 * T);
});

test("kebab przyjmuje jedno uderzenie", () => {
  const s = nowySwiat(mapa(".S.K..^.................."), 1);
  for (let k = 0; k < 60 * 1.5; k++) krok(s, [{ ...noweStery(), prawo: true }]);
  assert.equal(s.ludziki[0].zgony, 0);
  assert.equal(s.ludziki[0].kebab, false);
});

test("petarda zabija wroga, a kumpla tylko odrzuca", () => {
  const s = nowySwiat(mapa(".S.B......................"), 2);
  for (let k = 0; k < 40; k++) krok(s, [{ ...noweStery(), prawo: true }, noweStery()]);
  assert.equal(s.ludziki[0].petardy, 5);
  s.ludziki[1].x = s.ludziki[0].x + 70; s.ludziki[1].tarcza = 0;
  const x = s.ludziki[1].x;
  for (let k = 0; k < 60; k++) krok(s, [{ ...noweStery(), b: k < 5 }, noweStery()]);
  assert.ok(s.ludziki[1].x > x + 20);
  assert.equal(s.ludziki[1].zgony, 0);
  assert.equal(s.ludziki[0].petardy, 4); // trzymanie guzika to jeden rzut
});

test("skrzynka daje niespodziankę i robi się pusta", () => {
  const s = nowySwiat(mapa(".S........", undefined, ".?........"), 1, () => 0.25);
  for (let k = 0; k < 40; k++) krok(s, [{ ...noweStery(), a: k > 10 }]);
  assert.ok(s.ludziki[0].lot > 0);
  assert.equal(s.mapa[6][1], "!");
});

test("da się przegrać: jak wszyscy stracą życia, poziom jest przegrany", () => {
  const s = nowySwiat(mapa(".S..^^^^^^^^^^^^^^^^^^^^^^"), 2);
  for (let k = 0; k < 60 * 90 && !s.koniec; k++) krok(s, [0, 1].map(() => ({ ...noweStery(), prawo: true })));
  assert.ok(s.przegrany);
  assert.ok(s.ludziki.every((l) => l.zycia === 0));
});
