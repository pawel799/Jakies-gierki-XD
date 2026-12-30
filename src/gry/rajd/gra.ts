import type { OpisGry } from "../gra.ts";
import { noweStery, plotno, staleKroki } from "../gra.ts";
import { silnik, szum, ton } from "../../dzwiek.ts";
import { h, tasuj } from "../../wspolne.ts";
import type { Wyscig, Zdarzenie } from "./sim.ts";
import { ITEMY, krokWyscigu, miejsca, nowyWyscig, OKRAZENIA, okrazenie, punktyWyscigu, START_PSOW, TRASY, VMAX, wGrze } from "./sim.ts";
import { roznicaKatow, zbudujTor } from "./trasy.ts";
import type { Okno, Tekstura } from "./widok.ts";
import { ikona, kamera, kmh, mapka, rysujPodlogi, rysujSwiat, zrobTeksture } from "./widok.ts";

const W = 320, H = 180; // jeden z czterech ekranów
const CZAS_WYBORU = 20;

const DZWIEK: Record<Zdarzenie, () => void> = {
  stluczka: () => szum(0.3, 0.35, 1200),
  skrzynka: () => { ton(660, 0.08, { glosno: 0.08 }); ton(990, 0.14, { glosno: 0.08, za: 0.07 }); },
  turbo: () => { szum(0.5, 0.3, 3500); ton(200, 0.6, { doHz: 900, typ: "sawtooth", glosno: 0.08 }); },
  rzut: () => ton(900, 0.25, { doHz: 300, glosno: 0.08 }),
  bum: () => { szum(0.6, 0.6, 700); ton(160, 0.4, { doHz: 40, typ: "sawtooth", glosno: 0.15 }); },
  bigos: () => ton(180, 0.25, { doHz: 90, typ: "sine", glosno: 0.25 }),
  pancerz: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => ton(f, 0.09, { glosno: 0.08, za: i * 0.08 })),
  flesz: () => { szum(0.12, 0.5, 9000); ton(1800, 0.1, { glosno: 0.06 }); },
  laweta: () => ton(300, 0.4, { doHz: 150, glosno: 0.1 }),
  zgarniety: () => [392, 370, 349, 330].forEach((f, i) => ton(f, 0.3, { typ: "sawtooth", glosno: 0.1, za: i * 0.25 })),
  meta: () => [523, 659, 784, 1047, 1319].forEach((f, i) => ton(f, 0.18, { glosno: 0.12, za: i * 0.1 })),
};

export const rajd: OpisGry = {
  id: "rajd", nazwa: "Rajd Osiedlowy", ikona: "🏁", opis: "Cztery trasy, itemy i spychanie do rowu. Kogo dogonią psy, ten przegrał.",
  start(sc) {
    // Najpierw wszyscy głosują na trasę, przy remisie losujemy z najczęściej wybranych.
    const glosy = new Map<number, number>();
    let doWyboru = CZAS_WYBORU;
    const zegar = h("div", "czas", String(CZAS_WYBORU));
    const kto = TRASY.map(() => h("b"));
    const kafle = h("div", "trasy", ...TRASY.map((t, nr) => {
      const c = document.createElement("canvas");
      c.width = 300; c.height = 190;
      mapka(c.getContext("2d")!, zbudujTor(t.punkty), { x: 14, y: 14, w: 272, h: 162 }, [], 9);
      return h("article", "", c, h("h2", "", t.nazwa), h("p", "", t.opis), kto[nr]);
    }));
    const pokazGlosy = () => kto.forEach((e, nr) => { e.textContent = [...glosy].filter(([, x]) => x === nr).map(([i]) => sc.gracze[i].awatar).join(" "); });
    sc.ekran.replaceChildren(h("div", "quiz", h("div", "dzial", "Rajd Osiedlowy"), h("h1", "", "Gdzie, kurwa, jedziemy?"), kafle,
      h("p", "", `🎁 łap skrzynki   💥 spychaj innych do rowu   🚓 po ${START_PSOW} s ruszają psy: kogo dogonią, ten ma zero`), zegar));
    sc.wszyscy({ w: "wybor", id: "trasa", tytul: "Gdzie jedziemy?", sekundy: CZAS_WYBORU, opcje: TRASY.map((t, nr) => ({ id: String(nr), tekst: t.nazwa })) });

    let g: CanvasRenderingContext2D, obraz: ImageData, buf: Uint32Array, tekstura: Tekstura;
    let w: Wyscig | null = null;
    let trasa = TRASY[0];
    const stery = sc.gracze.map(noweStery);
    const silniki: ReturnType<typeof silnik>[] = [];
    const katy: number[] = []; // kamera skręca z lekkim opóźnieniem, wtedy widać, że auto wchodzi w zakręt
    const ile = sc.gracze.length;
    const okna: Okno[] = ile === 1 ? [{ x: 0, y: 0, w: W * 2, h: H * 2 }] : sc.gracze.map((_, i) => ({ x: (i % 2) * W, y: Math.floor(i / 2) * H, w: W, h: H }));
    let slabo = false, sredni = 0; // ile ms zajmuje klatka na tym telewizorze
    let odliczanie = 3.5, poMecie = 0, syrena = 0;
    const kroki = staleKroki(() => krokWyscigu(w!, stery));

    function ruszaj() {
      const glosow = TRASY.map((_, nr) => [...glosy.values()].filter((x) => x === nr).length);
      const nr = tasuj(TRASY.map((_, i) => i).filter((i) => glosow[i] === Math.max(...glosow)))[0];
      trasa = TRASY[nr];
      w = nowyWyscig(ile, nr);
      tekstura = zrobTeksture(w, trasa);
      sc.ekran.replaceChildren();
      g = plotno(sc.ekran, W * 2, H * 2);
      obraz = g.createImageData(W * 2, H * 2);
      buf = new Uint32Array(obraz.data.buffer);
      w.auta.forEach((a, i) => { katy[i] = a.kat; silniki.push(silnik(i % 2 ? 0.6 : -0.6)); });
      sc.wszyscy({ w: "pad", a: "Gaz", b: "Hamulec", c: "–" });
      ton(440, 0.15); // „3”, resztę odliczania gra graj()
    }

    function graj(w: Wyscig, przed: number, dt: number) {
      w.auta.forEach((a, i) => silniki[i].obroty(wGrze(a) ? Math.min(1, Math.hypot(a.vx, a.vy) / VMAX) : 0, stery[i].a));
      for (const z of new Set(w.zdarzenia.splice(0))) DZWIEK[z]();
      if (przed > 0.5 && Math.ceil(przed - 0.5) !== Math.ceil(odliczanie - 0.5)) ton(odliczanie > 0.5 ? 440 : 880, odliczanie > 0.5 ? 0.15 : 0.5);
      if (!w.koniec && w.czas > START_PSOW && (syrena -= dt) <= 0) {
        const blisko = Math.min(...w.auta.filter(wGrze).map((a) => a.droga - w.psy.droga));
        if (blisko < 60) { const gl = 0.05 + 0.07 * (1 - blisko / 60); ton(700, 0.3, { doHz: 950, typ: "triangle", glosno: gl }); ton(950, 0.3, { doHz: 700, typ: "triangle", glosno: gl, za: 0.3 }); }
        syrena = 0.7;
      }
      w.auta.forEach((a, i) => sc.guzik(sc.gracze[i].pid, "c", a.item ? `${ITEMY[a.item].ikona} ${ITEMY[a.item].nazwa}` : "–"));
    }

    const napis = (t: string, x: number, y: number, px: number, kolor = "#fff") => { g.font = `bold ${px}px monospace`; g.textAlign = "center"; g.lineWidth = Math.max(3, px / 6); g.strokeStyle = "#000"; g.lineJoin = "round"; g.strokeText(t, x, y); g.fillStyle = kolor; g.fillText(t, x, y); };

    const rysuj = (w: Wyscig, dt: number) => {
      const m = miejsca(w), prowadzi = w.auta.reduce((naj, a, i) => (wGrze(a) && (naj < 0 || a.droga > w.auta[naj].droga) ? i : naj), -1);
      // Zgarnięty ogląda lidera, zamiast gapić się w płot.
      const patrzy = w.auta.map((a, i) => (a.zgarniety && w.czas - a.odpada > 2.5 && prowadzi >= 0 ? prowadzi : i));
      w.auta.forEach((a, i) => { katy[i] += roznicaKatow(a.kat, katy[i]) * Math.min(1, dt * 7); });
      const kamery = okna.map((o, i) => kamera(w.auta[patrzy[i]], katy[patrzy[i]], o));
      rysujPodlogi(g, obraz, buf, kamery, tekstura, slabo ? 2 : 1);
      okna.forEach((o, i) => {
        const a = w.auta[i], x = sc.gracze[i], s = o.w / W;
        const lewe = i % 2 === 0, mapa = ile === 4 ? 48 : 0; // mapka na środku telewizora zabiera róg każdego okna
        const odL = lewe ? 0 : mapa, odP = lewe ? mapa : 0;
        g.save();
        g.translate(o.x, o.y);
        g.beginPath(); g.rect(0, 0, o.w, o.h); g.clip();
        rysujSwiat(g, kamery[i], w, trasa, sc.gracze, patrzy[i]);
        if (a.flesz > 2.3) { g.fillStyle = "#fffc"; g.fillRect(0, 0, o.w, o.h); }
        g.fillStyle = "#000a"; g.fillRect(0, 0, o.w, 18);
        g.font = "bold 12px monospace"; g.textAlign = "left"; g.fillStyle = x.kolor;
        g.fillText(`${x.awatar} ${x.imie}`, 6 + odL, 13);
        g.textAlign = "right"; g.fillStyle = "#fff";
        g.fillText(`${okrazenie(w, a)}/${OKRAZENIA} | ${kmh(a)} km/h`, o.w - 6 - odP, 13);
        const sr = o.w / 2;
        if (!a.zgarniety) napis(`${m[i]}.`, lewe && ile > 1 ? 22 : o.w - 22 * s, o.h - 12 * s, 30 * s, ["#ffd23f", "#dfe7ef", "#e0975a", "#c9b8e8"][m[i] - 1]);
        if (wGrze(a)) {
          g.fillStyle = "#000a"; g.fillRect(8 + odL, 24, 34, 34); g.strokeStyle = a.item ? "#ffd23f" : "#ffffff55"; g.lineWidth = 2; g.strokeRect(8 + odL, 24, 34, 34);
          if (a.item) ikona(g, ITEMY[a.item].ikona, 25 + odL, 49, 22);
          const psy = (a.droga - w.psy.droga) * 0.8, tyl = a.vx * Math.cos(w.tor.kat[((a.droga % w.tor.n) + w.tor.n) % w.tor.n]) + a.vy * Math.sin(w.tor.kat[((a.droga % w.tor.n) + w.tor.n) % w.tor.n]);
          if (a.laweta) napis("LAWETA 🛻", sr, o.h * 0.42, 20 * s);
          else if (tyl < -25) napis("W DRUGĄ STRONĘ, BARANIE!", sr, o.h * 0.42, 15 * s, "#ff6b81");
          else if (a.bryk) napis("KURWAAA!", sr, o.h * 0.42, 22 * s, "#ffd23f");
          if (w.czas > START_PSOW && psy < 90) napis(`🚓 ${Math.max(0, Math.round(psy))} m`, sr, o.h - 10 * s, 15 * s, Math.floor(w.czas * 5) % 2 ? "#ff6b81" : "#7fb0ff");
          else if (w.czas > START_PSOW && w.czas < START_PSOW + 2) napis("🚓 PSY RUSZYŁY!", sr, 40 * s, 16 * s, "#7fb0ff");
        }
        const duzy = a.meta ? (a.meta === 1 ? "1. MIEJSCE, KURWA!" : `META: ${a.meta}. miejsce`) : a.zgarniety ? "ZGARNĘŁY CIĘ PSY 🚔" : odliczanie > 0.5 ? String(Math.ceil(odliczanie - 0.5)) : odliczanie > 0 ? "ZAPIERDALAJ!" : "";
        if (duzy) napis(duzy, sr, o.h * 0.4, 24 * s, a.zgarniety ? "#ff6b81" : "#fff");
        g.restore();
      });
      const kropki = [...w.auta.flatMap((a, i) => (a.zgarniety ? [] : [{ droga: a.droga, bok: a.bok, kolor: sc.gracze[i].kolor }])), ...(w.czas > START_PSOW ? [{ droga: w.psy.droga, bok: 0, kolor: Math.floor(w.czas * 6) % 2 ? "#2f6bff" : "#ff2b2b" }] : [])];
      if (ile > 1) {
        for (let i = ile; i < 4; i++) { g.fillStyle = "#1a1230"; g.fillRect((i % 2) * W, Math.floor(i / 2) * H, W, H); }
        if (ile === 2) mapka(g, w.tor, { x: W / 2, y: H + 14, w: W, h: H - 28 }, kropki);
        if (ile === 3) mapka(g, w.tor, { x: W + 20, y: H + 14, w: W - 40, h: H - 28 }, kropki);
        g.fillStyle = "#0b0716"; g.fillRect(W - 1, 0, 3, ile === 2 ? H : H * 2); g.fillRect(0, H - 1, W * 2, 3);
        if (ile === 4) { g.fillStyle = "#1a1230d0"; g.fillRect(W - 46, H - 36, 92, 72); mapka(g, w.tor, { x: W - 40, y: H - 30, w: 80, h: 60 }, kropki, 3); }
      } else mapka(g, w.tor, { x: W * 2 - 118, y: 30, w: 106, h: 80 }, kropki, 3);
      if (w.koniec && !w.auta.some((a) => a.meta)) napis("PSY WYGRAŁY", W, H + 12, 44, "#7fb0ff");
    };
    return {
      wejscie(i, x) {
        if (x.t === "btn") stery[i][x.b] = x.wcisniety;
        if (w || x.t !== "wybor" || x.id !== "trasa" || !TRASY[Number(x.opcja)]) return;
        glosy.set(i, Number(x.opcja));
        pokazGlosy();
        if (sc.gracze.every((p, j) => !p.online || glosy.has(j))) ruszaj();
      },
      klatka(dt) {
        if (!w) {
          doWyboru -= dt;
          zegar.textContent = String(Math.max(0, Math.ceil(doWyboru)));
          if (doWyboru <= 0) ruszaj();
          return;
        }
        const przed = odliczanie;
        if (odliczanie > 0) odliczanie -= dt;
        if (odliczanie <= 0.5) kroki(dt);
        graj(w, przed, dt);
        const t0 = performance.now();
        rysuj(w, dt);
        sredni += (performance.now() - t0 - sredni) * 0.03;
        if (sredni > 13) slabo = true;
        if (w.koniec && (poMecie += dt) > 4) sc.koniec(punktyWyscigu(w));
      },
      stop() { for (const s of silniki) s.stop(); },
    };
  },
};
