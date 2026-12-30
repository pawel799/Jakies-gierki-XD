import assert from "node:assert/strict";
import { test } from "node:test";
import type { Stol } from "../src/gry/poker/zasady.ts";
import { KOLOR, majatek, najlepszy, nastepnyEtap, nazwaUkladu, nowyStol, porownaj, POZYCZKA, pula, punktyPokera, rozdaj, ruchy, rusz } from "../src/gry/poker/zasady.ts";
import { tasuj } from "../src/wspolne.ts";

const FIG = "23456789TJQKA";
const k = (t: string) => t.split(" ").map((x) => FIG.indexOf(x[0]) * 4 + "shdc".indexOf(x[1]));
const uklad = (t: string) => najlepszy(k(t)).sila;
const TALIA = Array.from({ length: 52 }, (_, i) => i);
/** Talia, z której idą najpierw karty graczy (po jednej w kółko), potem stół. */
const ulozona = (t: string) => { const g = k(t); return [...TALIA.filter((x) => !g.includes(x)), ...g.reverse()]; };
const dokoncz = (s: Stol) => { for (let i = 0; i < 200 && s.etap !== "koniec"; i++) if (s.tura < 0) nastepnyEtap(s); else rusz(s, s.tura, { r: "sprawdz" }); };

test("układy są rozpoznane i ustawione od najsłabszego", () => {
  const t = ["As Kd 9h 7c 5s 3d 2h", "As Ad 9h 7c 5s 3d 2h", "As Ad 9h 9c 5s 3d 2h", "As Ad Ah 9c 5s 3d 2h", "As 2d 3h 4c 5s 9d Kh", "6s 2d 3h 4c 5s 9d Kh", "As Js 9s 4s 2s Ad Ah", "As Ad Ah 9c 9s 3d 2h", "As Ad Ah Ac 9s 3d 2h", "As 2s 3s 4s 5s Ad Ah", "As Ks Qs Js Ts Ad Ah"];
  assert.deepEqual(t.map((x) => uklad(x)[0]), [0, 1, 2, 3, 4, 4, 5, 6, 7, 8, 8]);
  for (let i = 1; i < t.length; i++) assert.ok(porownaj(uklad(t[i]), uklad(t[i - 1])) > 0, t[i]);
  assert.equal(nazwaUkladu(uklad(t[10])), "POKER KRÓLEWSKI");
  assert.equal(nazwaUkladu(uklad(t[4])), "Strit do 5");
  assert.equal(nazwaUkladu(uklad("Qs Qd")), "Para dam");
  assert.equal(porownaj(uklad("As Kd Qh Jc 9s 3d 2h"), uklad("Ah Ks Qd Js 9c 3h 2d")), 0);
  assert.equal(KOLOR.length, 4);
});

test("we dwóch krupier daje małą ciemną i zaczyna, we czterech zaczyna ten za dużą", () => {
  const dwa = nowyStol(2); rozdaj(dwa, tasuj(TALIA), 20);
  assert.deepEqual([dwa.krupier, dwa.tura, dwa.gracze.map((g) => g.wstawil)], [0, 0, [10, 20]]);
  const s = nowyStol(4); rozdaj(s, tasuj(TALIA), 20);
  assert.deepEqual([s.tura, s.gracze.map((g) => g.wstawil)], [3, [0, 10, 20, 0]]);
  for (const i of [3, 0, 1]) assert.ok(rusz(s, i, { r: "sprawdz" }));
  assert.equal(s.tura, 2); // duża ciemna może jeszcze podbić
  assert.ok(ruchy(s, 2).mozePodbic);
  assert.ok(!rusz(s, 0, { r: "pas" }), "poza kolejką nie wolno");
  assert.ok(rusz(s, 2, { r: "sprawdz" }));
  nastepnyEtap(s);
  assert.deepEqual([s.etap, s.wspolne.length, s.tura], ["flop", 3, 1]);
});

test("wszyscy pasują: pula dla ostatniego, bez pokazywania kart", () => {
  const s = nowyStol(3); rozdaj(s, tasuj(TALIA), 20);
  rusz(s, 0, { r: "podbij", do: 100 }); rusz(s, 1, { r: "pas" }); rusz(s, 2, { r: "pas" });
  assert.deepEqual([s.etap, s.pokazane, s.gracze.map((g) => g.kasa)], ["koniec", false, [1030, 990, 980]]);
});

test("pule boczne: kto wszedł za mało, gra tylko o swoje", () => {
  const s = nowyStol(3);
  s.gracze[0].kasa = 100; s.gracze[1].kasa = 500;
  rozdaj(s, ulozona("As Ks 2s Ad Kd 7d 3h 8c 9h Jc 4d"), 20); // 0: asy, 1: króle, 2: nic
  assert.ok(rusz(s, 0, { r: "podbij", do: 100 })); assert.ok(rusz(s, 1, { r: "podbij", do: 500 })); assert.ok(rusz(s, 2, { r: "sprawdz" }));
  dokoncz(s);
  assert.deepEqual(s.gracze.map((g) => g.kasa), [300, 800, 500]);
  assert.deepEqual(s.wyplaty.map((w) => [w.ile, w.kto]), [[300, [0]], [800, [1]]]);
});

test("remis dzieli pulę", () => {
  const s = nowyStol(2); rozdaj(s, ulozona("2s 3s 2d 3d As Ks Qh Jh Tc"), 20);
  dokoncz(s);
  assert.deepEqual(s.gracze.map((g) => g.kasa), [1000, 1000]);
});

test("tysiące losowych rozdań: żetony się zgadzają, nikt nie schodzi poniżej zera, gra się nie zacina", () => {
  for (let gra = 0; gra < 400; gra++) {
    const n = 2 + gra % 3, s = nowyStol(n);
    for (let r = 0; r < 10; r++) {
      rozdaj(s, tasuj(TALIA), [20, 40, 100][r % 3]);
      let krokow = 0;
      while (s.etap !== "koniec") {
        assert.ok(++krokow < 300, "zacięcie");
        assert.equal(s.gracze.reduce((a, g) => a + majatek(g), 0) + pula(s), n * 1000);
        if (s.tura < 0) { nastepnyEtap(s); continue; }
        const o = ruchy(s, s.tura), x = Math.random();
        assert.ok(s.gracze[s.tura].kasa > 0 && !s.gracze[s.tura].spasowal);
        assert.ok(rusz(s, s.tura, x < 0.15 ? { r: "pas" } : x < 0.65 || !o.mozePodbic ? { r: "sprawdz" } : { r: "podbij", do: x < 0.75 ? o.max : x < 0.95 ? o.min : Math.floor((o.min + o.max) / 2) }));
      }
      assert.equal(s.gracze.reduce((a, g) => a + majatek(g), 0), n * 1000);
      assert.ok(s.gracze.every((g) => g.kasa >= 0 && Number.isInteger(g.kasa) && g.dlug % POZYCZKA === 0));
    }
    assert.ok(punktyPokera(s).includes(30));
  }
});

test("nie da się podbić za mało, za dużo ani w połówkach", () => {
  const s = nowyStol(3); rozdaj(s, tasuj(TALIA), 20);
  for (const x of [30, 5000, NaN, 45.5, -20]) assert.equal(rusz(s, 0, { r: "podbij", do: x }), false);
  assert.ok(rusz(s, 0, { r: "podbij", do: 40 }));
});
