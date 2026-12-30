import type { OpisGry } from "../gra.ts";
import { noweStery, plotno, staleKroki } from "../gra.ts";
import { silnik, szum, ton } from "../../dzwiek.ts";
import { h, tasuj } from "../../wspolne.ts";
import type { Auto, Trasa, Wyscig } from "./sim.ts";
import { krokWyscigu, miejsca, nowyWyscig, ODC, OKRAZENIA, TRASY, VMAX } from "./sim.ts";

const W = 320, H = 180; // jeden z czterech ekranów
const DROGA = 2000, KAMERA = 1000, GLEBIA = 0.84, WIDAC = 110, ZA_AUTEM = 900;
const CZAS_WYBORU = 15;

export const rajd: OpisGry = {
  id: "rajd", nazwa: "Rajd Osiedlowy", ikona: "🏁", opis: "Cztery ekrany, dwie trasy, trzy okrążenia, retro grafika. Pobocze napierdala.",
  start(sc) {
    // Najpierw wszyscy głosują na trasę, przy remisie losujemy z najczęściej wybranych.
    const glosy = new Map<number, number>();
    let doWyboru = CZAS_WYBORU;
    const zegar = h("div", "czas", String(CZAS_WYBORU));
    const kafle = h("div", "odpowiedzi");
    const pokazGlosy = () => kafle.replaceChildren(...TRASY.map((t, nr) => h("span", "", `${t.nazwa} ${[...glosy].filter(([, x]) => x === nr).map(([i]) => sc.gracze[i].awatar).join("")}`)));
    pokazGlosy();
    sc.ekran.replaceChildren(h("div", "quiz", h("div", "dzial", "Rajd Osiedlowy"), h("h1", "", "Gdzie, kurwa, jedziemy?"), kafle, zegar));
    sc.wszyscy({ w: "wybor", id: "trasa", tytul: "Gdzie jedziemy?", sekundy: CZAS_WYBORU, opcje: TRASY.map((t, nr) => ({ id: String(nr), tekst: t.nazwa })) });

    let g: CanvasRenderingContext2D;
    let w: Wyscig | null = null;
    let trasa = TRASY[0];
    const stery = sc.gracze.map(noweStery);
    const silniki: ReturnType<typeof silnik>[] = [];
    let odliczanie = 3.5;
    let poMecie = 0;
    const kroki = staleKroki(() => krokWyscigu(w!, stery));

    function ruszaj() {
      const ile = TRASY.map((_, nr) => [...glosy.values()].filter((x) => x === nr).length);
      const nr = tasuj(TRASY.map((_, i) => i).filter((i) => ile[i] === Math.max(...ile)))[0];
      trasa = TRASY[nr];
      w = nowyWyscig(sc.gracze.length, nr);
      sc.ekran.replaceChildren();
      g = plotno(sc.ekran, W * 2, H * 2);
      sc.gracze.forEach((_, i) => silniki.push(silnik(i % 2 ? 0.6 : -0.6)));
      sc.wszyscy({ w: "pad", a: "Gaz", b: "Hamulec" });
      ton(440, 0.15); // „3”, resztę odliczania gra graj()
    }

    function graj(w: Wyscig, przed: number) {
      w.auta.forEach((a, i) => silniki[i].obroty(a.meta ? 0 : a.v / VMAX, stery[i].a));
      if (w.stluczka > 0.1) szum(0.35, 0.2 + w.stluczka * 0.4, 1200);
      w.stluczka = 0;
      if (przed > 0.5 && Math.ceil(przed - 0.5) !== Math.ceil(odliczanie - 0.5)) ton(odliczanie > 0.5 ? 440 : 880, odliczanie > 0.5 ? 0.15 : 0.5);
    }

    const rysuj = (w: Wyscig) => {
      const m = miejsca(w);
      for (let i = 0; i < 4; i++) {
        g.save();
        g.translate((i % 2) * W, Math.floor(i / 2) * H);
        g.beginPath(); g.rect(0, 0, W, H); g.clip();
        if (i < w.auta.length) widokAuta(g, w, trasa, i, sc.gracze.map((x) => x.kolor));
        else mapka(g, w, sc.gracze.map((x) => x.kolor));
        if (i < w.auta.length) {
          const a = w.auta[i], x = sc.gracze[i];
          g.fillStyle = "#000a"; g.fillRect(0, 0, W, 18);
          g.font = "bold 12px monospace"; g.textAlign = "left"; g.fillStyle = x.kolor;
          g.fillText(`${x.awatar} ${x.imie}`, 6, 13);
          g.textAlign = "right"; g.fillStyle = "#fff";
          g.fillText(`${m[i]}. | ${Math.min(OKRAZENIA, a.okr + 1)}/${OKRAZENIA} | ${Math.round(a.v / VMAX * 180)} km/h`, W - 6, 13);
          const napis = a.meta ? a.meta === 1 ? "1. MIEJSCE, KURWA!" : `META: ${a.meta}. miejsce` : odliczanie > 0.5 ? String(Math.ceil(odliczanie - 0.5)) : odliczanie > 0 ? "ZAPIERDALAJ!" : "";
          if (napis) { g.textAlign = "center"; g.font = "bold 26px monospace"; g.fillStyle = "#000"; g.fillText(napis, W / 2 + 2, 72); g.fillStyle = "#fff"; g.fillText(napis, W / 2, 70); }
        }
        g.restore();
      }
      g.fillStyle = "#0b0716"; g.fillRect(W - 1, 0, 3, H * 2); g.fillRect(0, H - 1, W * 2, 3);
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
        graj(w, przed);
        rysuj(w);
        if (w.koniec && (poMecie += dt) > 3) sc.koniec(miejsca(w).map((x) => [0, 30, 20, 12, 6][x]));
      },
      stop() { for (const s of silniki) s.stop(); },
    };
  },
};

function widokAuta(g: CanvasRenderingContext2D, w: Wyscig, t: Trasa, ja: number, kolory: string[]) {
  const a = w.auta[ja], n = w.trasa.length;
  const kam = (a.z - ZA_AUTEM + n * ODC) % (n * ODC); // kamera jedzie za autem
  const baza = Math.floor(kam / ODC), reszta = (kam % ODC) / ODC;
  const pod = Math.floor(a.z / ODC), f = (a.z % ODC) / ODC;
  const y0 = w.trasa[pod % n].y * (1 - f) + w.trasa[(pod + 1) % n].y * f + KAMERA;
  const niebo = g.createLinearGradient(0, 0, 0, H * 0.6);
  niebo.addColorStop(0, t.niebo[0]); niebo.addColorStop(1, t.niebo[1]);
  g.fillStyle = niebo; g.fillRect(0, 0, W, H);
  g.fillStyle = t.gory;
  for (let i = 0; i < 9; i++) { const x = ((i * 47 - w.trasa[baza % n].zakret * 6) % 420 + 420) % 420 - 50; g.fillRect(x, 62 - (i * 17) % 22, 30, 60); }

  const rzuc = (x: number, y: number, z: number) => { const s = GLEBIA / z; return { x: W / 2 + s * x * W / 2, y: Math.round(H / 2 - s * y * H / 2), w: s * DROGA * W / 2, s }; };
  // Od najbliższego odcinka w dal: co zasłania wzniesienie, tego nie rysujemy.
  const paski: { x: number; y: number; w: number; s: number; klip: number }[] = [];
  let cx = 0, dx = -w.trasa[baza % n].zakret * reszta, dno = H;
  let bok = a.x * DROGA;
  for (let i = 0; i < WIDAC; i++) {
    const o = w.trasa[(baza + i) % n];
    const p = rzuc(cx - bok, o.y - y0, Math.max(120, (i - reszta) * ODC));
    cx += dx; dx += o.zakret;
    const poprz = paski[i - 1];
    paski.push({ ...p, klip: dno });
    if (!poprz || p.y >= dno) continue;
    const nr = baza + i, jasny = Math.floor(nr / 3) % 2;
    const pas = (kol: string, k: number) => { g.fillStyle = kol; g.beginPath(); g.moveTo(poprz.x - poprz.w * k, poprz.y); g.lineTo(poprz.x + poprz.w * k, poprz.y); g.lineTo(p.x + p.w * k, p.y); g.lineTo(p.x - p.w * k, p.y); g.fill(); };
    g.fillStyle = t.trawa[jasny ? 0 : 1]; g.fillRect(0, p.y, W, dno - p.y);
    pas(jasny ? "#fff" : "#d7263d", 1.12);
    pas(nr % n < 3 ? "#eee" : jasny ? "#5b5b66" : "#55555f", 1);
    if (jasny && nr % n >= 3) pas("#e8e8e8", 0.02);
    dno = Math.min(dno, p.y);
  }
  for (let i = WIDAC - 1; i > 1; i--) {
    const p = paski[i], nr = (baza + i) % n;
    const duszek = (x: number, szer: number, wys: number, maluj: (X: number, Y: number, s: number) => void) => {
      const s = p.w * szer, X = p.x + p.w * x;
      if (p.y - s * wys > p.klip || s < 1) return;
      g.save(); g.beginPath(); g.rect(0, 0, W, p.klip); g.clip(); maluj(X, p.y, s); g.restore();
    };
    if (nr % 9 === 0) for (const strona of [-1, 1]) duszek(strona * (1.5 + (nr % 5) * 0.25), 0.5, 1.6, (X, Y, s) => { // choinka
      g.fillStyle = "#5a3a1e"; g.fillRect(X - s * 0.06, Y - s * 0.3, s * 0.12, s * 0.3);
      g.fillStyle = t.drzewo; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(X - s * (0.5 - k * 0.12), Y - s * (0.25 + k * 0.4)); g.lineTo(X, Y - s * (0.85 + k * 0.4)); g.lineTo(X + s * (0.5 - k * 0.12), Y - s * (0.25 + k * 0.4)); g.fill(); }
    });
    w.auta.forEach((b, j) => { if (j !== ja && i * ODC > ZA_AUTEM - 200 && Math.floor(b.z / ODC) % n === nr) duszek(b.x, 0.22, 0.7, (X, Y, s) => auto(g, X, Y, s, kolory[j], b)); });
  }
  auto(g, W / 2 + a.skret * 3, H - 8 + (a.v > 200 ? Math.sin(a.z / 60) : 0), 62, kolory[ja], a);
}

/** Kanciak od tyłu. */
function auto(g: CanvasRenderingContext2D, x: number, y: number, s: number, kolor: string, a: Auto) {
  const r = (dx: number, dy: number, w: number, h: number, k: string) => { g.fillStyle = k; g.fillRect(x + dx * s, y + dy * s, w * s, h * s); };
  const p = a.skret * 0.04;
  r(-0.5, -0.04, 1, 0.08, "#0006");
  r(-0.46, -0.18, 0.2, 0.2, "#111"); r(0.26, -0.18, 0.2, 0.2, "#111");
  r(-0.5, -0.42, 1, 0.28, kolor);
  r(-0.36 + p, -0.68, 0.72, 0.28, kolor); r(-0.29 + p, -0.63, 0.58, 0.2, "#17263d");
  r(-0.47, -0.37, 0.16, 0.1, "#ff2b2b"); r(0.31, -0.37, 0.16, 0.1, "#ff2b2b");
  r(-0.14, -0.33, 0.28, 0.1, "#f5f5f5");
}

/** Puste ćwiartki pokazują, kto jest gdzie. */
function mapka(g: CanvasRenderingContext2D, w: Wyscig, kolory: string[]) {
  g.fillStyle = "#1a1230"; g.fillRect(0, 0, W, H);
  g.strokeStyle = "#ffffff30"; g.lineWidth = 8; g.beginPath(); g.ellipse(W / 2, H / 2, 105, 58, 0, 0, Math.PI * 2); g.stroke();
  w.auta.forEach((a, i) => { const k = a.z / (w.trasa.length * ODC) * Math.PI * 2 - Math.PI / 2; g.fillStyle = kolory[i]; g.beginPath(); g.arc(W / 2 + Math.cos(k) * 105, H / 2 + Math.sin(k) * 58, 7, 0, Math.PI * 2); g.fill(); });
}
