import assert from "node:assert/strict";
import { test } from "node:test";
import { noweStery } from "../src/gry/gra.ts";
import { krokWyscigu, miejsca, nowyWyscig, ODC, zbudujTrase } from "../src/gry/rajd/sim.ts";

test("trasa zamyka się bez uskoku", () => {
  const t = zbudujTrase();
  assert.ok(Math.abs(t[0].y - t.at(-1)!.y) < 20);
});

test("kto skręca i trzyma się drogi, wygrywa z tym, kto tylko trzyma gaz", () => {
  const w = nowyWyscig(2);
  for (let k = 0; k < 60 * 300 && !w.koniec; k++) {
    const a = w.auta[0];
    const zakret = w.trasa[Math.floor(a.z / ODC) % w.trasa.length].zakret;
    const cel = a.x - zakret * 0.05;
    krokWyscigu(w, [{ ...noweStery(), a: true, prawo: cel < -0.1, lewo: cel > 0.1 }, { ...noweStery(), a: true }]);
  }
  assert.ok(w.koniec);
  assert.deepEqual(miejsca(w), [1, 2]);
  assert.ok(w.czas > 40 && w.czas < 150, `wyścig trwał ${Math.round(w.czas)} s`);
});
