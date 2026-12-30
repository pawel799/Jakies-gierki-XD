import assert from "node:assert/strict";
import { test } from "node:test";
import type { Stery } from "../src/gry/gra.ts";
import { noweStery } from "../src/gry/gra.ts";
import type { Auto, Item, Wyscig } from "../src/gry/rajd/sim.ts";
import { daleko, krokWyscigu, miejsca, nowyWyscig, punktyWyscigu, START_PSOW, TRASY } from "../src/gry/rajd/sim.ts";
import { modulo, naTorze, roznicaKatow, zbudujTor } from "../src/gry/rajd/trasy.ts";

/** Kierowca z opóźnionym refleksem: widzi świat sprzed `opoz` kroków, pamięta tylko część tego, co już skręcił. */
function kierowca(opoz: number, hamuje = true) {
  const bylo: { r: number; v: number; zakret: number }[] = [], skrety: number[] = [];
  return (w: Wyscig, a: Auto): Stery => {
    const v = Math.hypot(a.vx, a.vy), p = naTorze(w.tor, a.droga + Math.max(7, v * 0.04)), kat = (k: number) => w.tor.kat[modulo(a.droga + k, w.tor.n)];
    let zakret = 0;
    for (let k = 3; k < 34; k += 4) zakret = Math.max(zakret, Math.abs(roznicaKatow(kat(k + 8), kat(k))));
    bylo.push({ r: roznicaKatow(Math.atan2(p.y - a.y, p.x - a.x), a.kat), v, zakret });
    const o = bylo[Math.max(0, bylo.length - 1 - opoz)];
    const r = o.r - (opoz ? skrety.slice(-opoz) : []).reduce((s, c) => s + c * 1.6 / 60 * 0.8, 0);
    const cel = hamuje ? Math.max(130, 300 * (1.15 - o.zakret * 0.5)) : 999, s = r > 0.09 ? 1 : r < -0.09 ? -1 : 0;
    skrety.push(s);
    return { ...noweStery(), lewo: s < 0, prawo: s > 0, a: o.v < cel, b: o.v > cel + 45 };
  };
}
const przejedz = (nr: number, k: (w: Wyscig, a: Auto) => Stery) => { const w = nowyWyscig(1, nr); while (!w.koniec && w.czas < 300) krokWyscigu(w, [k(w, w.auta[0])]); return w; };
const samGaz = (): Stery => ({ ...noweStery(), a: true });

for (const [nr, t] of TRASY.entries()) {
  test(`„${t.nazwa}”: trzeźwy kierowca dojeżdża`, () => {
    const w = przejedz(nr, kierowca(12));
    assert.equal(w.auta[0].meta, 1);
    assert.ok(w.czas > 45 && w.czas < 125, `${Math.round(w.czas)} s`);
    assert.deepEqual(punktyWyscigu(w), [30]);
  });

  test(`„${t.nazwa}”: na samym gazie zgarniają cię psy`, () => {
    const w = przejedz(nr, samGaz);
    assert.ok(w.koniec && w.auta[0].zgarniety);
    assert.deepEqual(punktyWyscigu(w), [0]);
  });

  test(`„${t.nazwa}”: kawałki drogi się nie zlewają, a na asfalcie nic nie stoi`, () => {
    const { n, x, y } = zbudujTor(t.punkty);
    for (let i = 0; i < n; i += 2) for (let j = i + 45; j < n && n - j + i >= 45; j += 2) assert.ok(Math.hypot(x[i] - x[j], y[i] - y[j]) > 170, `${Math.round(x[i])},${Math.round(y[i])}`);
    const w = nowyWyscig(1, nr);
    assert.ok(w.przeszkody.length > 40);
    for (const p of w.przeszkody) assert.ok(daleko(w.tor, p.x, p.y, t.szer + p.r));
  });
}

/** Dwa auta na prostej startowej. */
function dwa(a: Partial<Auto>, b: Partial<Auto>, odstep: number, bok = 0) {
  const w = nowyWyscig(2, 0, () => 0);
  w.skrzynki = []; w.kaluze = [];
  const ustaw = (x: Auto, droga: number, bokiem: number, reszta: Partial<Auto>) => Object.assign(x, { ...naTorze(w.tor, droga, bokiem), droga, bok: bokiem, vx: 0, vy: 0, ...reszta });
  ustaw(w.auta[0], 12, 0, a); ustaw(w.auta[1], 12 + odstep, bok, b);
  return w;
}

test("uderzenie z boku spycha drugiego w stronę pobocza", () => {
  const w = dwa({}, {}, 0, 19), [a, b] = w.auta, k = a.kat + Math.PI / 2;
  a.vx = Math.cos(a.kat) * 200 + Math.cos(k) * 90; a.vy = Math.sin(a.kat) * 200 + Math.sin(k) * 90;
  b.vx = Math.cos(b.kat) * 200; b.vy = Math.sin(b.kat) * 200;
  for (let i = 0; i < 40; i++) krokWyscigu(w, [samGaz(), samGaz()]);
  assert.ok(b.bok > 40, `zepchnięty na ${Math.round(b.bok)}`);
  assert.ok(a.bok < b.bok);
});

const rzuc = (item: Item, odstep = 10) => {
  const w = dwa({ item }, {}, odstep);
  let krecil = false;
  for (let i = 0; i < 90; i++) { krokWyscigu(w, [{ ...noweStery(), c: true }, noweStery()]); krecil ||= w.auta[1].bryk > 0; }
  return { w, krecil };
};
test("petarda i kukiriniarz trafiają auto z przodu, a fotoradar je zwalnia", () => {
  assert.ok(rzuc("petarda").krecil);
  assert.ok(rzuc("kukirin").krecil);
  assert.ok(rzuc("fotoradar").w.auta[1].flesz > 0);
  assert.equal(rzuc("petarda").w.auta[0].item, null);
});

test("bigos kręci tym, kto wjedzie, a pancerny Passat ma na niego wyjebane", () => {
  for (const pancerz of [0, 9]) {
    const w = dwa({ item: "bigos" }, { pancerz }, -14);
    let krecil = false;
    for (let i = 0; i < 150; i++) { krokWyscigu(w, [{ ...noweStery(), c: true }, samGaz()]); krecil ||= w.auta[1].bryk > 0; }
    assert.equal(krecil, !pancerz);
  }
});

test("skrzynka daje item, a kto ma item, ten go nie traci", () => {
  const w = nowyWyscig(1, 0, () => 0);
  const s = w.skrzynki[1];
  Object.assign(w.auta[0], { x: s.x, y: s.y, droga: Math.round(TRASY[0].skrzynki[0] * w.tor.n) });
  krokWyscigu(w, [noweStery()]);
  assert.equal(w.auta[0].item, "szampan");
  assert.ok(s.nieMa > 0);
});

test("kto wyjedzie za daleko, wraca laweta na drogę; skrót przez trawnik nic nie daje", () => {
  const w = nowyWyscig(1);
  w.przeszkody = [];
  Object.assign(w.auta[0], naTorze(w.tor, 0, 160));
  const { droga } = w.auta[0];
  krokWyscigu(w, [noweStery()]);
  assert.ok(w.auta[0].laweta > 0 && Math.abs(w.auta[0].bok) < 1);
  assert.ok(Math.abs(w.auta[0].droga - droga) <= 5);
});

test("kto jedzie, bije tego, kto stoi, a stojącego zgarniają psy po forach", () => {
  const w = nowyWyscig(2), k = kierowca(12);
  while (!w.koniec && w.czas < 300) { krokWyscigu(w, [noweStery(), k(w, w.auta[1])]); if (w.czas < START_PSOW) assert.ok(!w.auta[0].zgarniety); }
  assert.deepEqual(miejsca(w), [2, 1]);
  assert.deepEqual(punktyWyscigu(w), [0, 30]);
});
