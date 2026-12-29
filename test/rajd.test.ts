import assert from "node:assert/strict";
import { test } from "node:test";
import { noweStery } from "../src/gry/gra.ts";
import { krokWyscigu, miejsca, nowyWyscig, ODC, TRASY, zbudujTrase } from "../src/gry/rajd/sim.ts";

for (const [nr, { nazwa, plan }] of TRASY.entries()) {
  test(`trasa „${nazwa}” zamyka się bez uskoku`, () => {
    const t = zbudujTrase(plan);
    assert.ok(Math.abs(t[0].y - t.at(-1)!.y) < 20);
  });

  test(`trasa „${nazwa}”: kierowca z refleksem pół sekundy prawie nie zwiedza pobocza`, () => {
    const w = nowyWyscig(1, nr);
    const tor: number[] = [];
    let pobocze = 0;
    while (!w.koniec && w.czas < 300) {
      tor.push(w.auta[0].x);
      const x = tor[Math.max(0, tor.length - 31)];
      krokWyscigu(w, [{ ...noweStery(), a: true, prawo: x < -0.3, lewo: x > 0.3 }]);
      if (Math.abs(w.auta[0].x) > 1) pobocze++;
    }
    assert.ok(w.koniec);
    assert.ok(pobocze / tor.length < 0.05, `pobocze: ${Math.round(100 * pobocze / tor.length)}%`);
    assert.ok(w.czas > 40 && w.czas < 120, `wyścig trwał ${Math.round(w.czas)} s`);
  });
}

for (const [nr, { nazwa }] of TRASY.entries()) for (const x of [-0.45, 0.45]) {
  test(`trasa „${nazwa}” ze startu ${x}: sam gaz bez skręcania się nie opłaca`, () => {
    const czas = (skreca: boolean) => {
      const w = nowyWyscig(1, nr);
      w.auta[0].x = x;
      while (!w.koniec && w.czas < 300) {
        const { x: teraz } = w.auta[0];
        krokWyscigu(w, [{ ...noweStery(), a: true, prawo: skreca && teraz < -0.3, lewo: skreca && teraz > 0.3 }]);
      }
      return w.czas;
    };
    assert.ok(czas(false) > czas(true) + 5, `gaz ${czas(false).toFixed(1)} s, ze skręcaniem ${czas(true).toFixed(1)} s`);
  });
}

test("stłuczka zostawia ślad dla dźwięku", () => {
  const w = nowyWyscig(2);
  Object.assign(w.auta[0], { z: 1000, x: 0, v: 6000 });
  Object.assign(w.auta[1], { z: 1100, x: 0, v: 1000 });
  krokWyscigu(w, [noweStery(), noweStery()]);
  assert.ok(w.stluczka > 0.5);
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
