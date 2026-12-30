import type { OpisGry } from "../gra.ts";
import { noweStery, plotno, staleKroki } from "../gra.ts";
import { h } from "../../wspolne.ts";
import { szum, ton } from "../../dzwiek.ts";
import { POZIOMY } from "./poziomy.ts";
import type { Zdarzenie } from "./sim.ts";
import { H, krok, nowySwiat, punktyPoziomu, SZER, T, W } from "./sim.ts";

const DZWIEK: Record<Zdarzenie, () => void> = {
  skok: () => ton(260, 0.16, { doHz: 620, glosno: 0.08 }),
  moneta: () => { ton(988, 0.07, { glosno: 0.08 }); ton(1319, 0.22, { glosno: 0.08, za: 0.07 }); },
  szampan: () => { szum(0.25, 0.3, 3000); [523, 659, 784, 1047].forEach((f, i) => ton(f, 0.12, { glosno: 0.1, za: 0.1 + i * 0.08 })); },
  wrog: () => ton(320, 0.14, { doHz: 80, glosno: 0.14 }),
  zgon: () => ton(440, 0.5, { doHz: 70, typ: "sawtooth", glosno: 0.12 }),
  lot: () => ton(300, 0.6, { doHz: 1400, typ: "triangle", glosno: 0.14 }),
  kebab: () => [330, 440, 554].forEach((f, i) => ton(f, 0.12, { glosno: 0.1, za: i * 0.07 })),
  rzut: () => ton(700, 0.12, { doHz: 1100, glosno: 0.06 }),
  bum: () => szum(0.4, 0.5, 900),
  sprezyna: () => ton(180, 0.3, { doHz: 900, typ: "triangle", glosno: 0.16 }),
  skrzynka: () => { ton(523, 0.08, { glosno: 0.1 }); ton(784, 0.16, { glosno: 0.1, za: 0.08 }); },
  meta: () => [523, 659, 784, 1047, 1319].forEach((f, i) => ton(f, 0.18, { glosno: 0.12, za: i * 0.1 })),
};

const PODEJSC = 3;
const IKONY: Record<string, string> = { P: "🍾", L: "🪽", K: "🥙", B: "🧨" };

export const platformowka: OpisGry = {
  id: "platformowka", nazwa: "Sylwester Bros", ikona: "🍄", opis: "Dziesięć poziomów, latanie, petardy i kebab. Macie po pięć żyć i trzy podejścia, potem po ptakach.",
  start(sc) {
    const g = plotno(sc.ekran, SZER, 12 * T);
    const plansza = h("div", "plansza");
    sc.ekran.append(plansza);
    const punkty = sc.gracze.map(() => 0);
    const stery = sc.gracze.map(noweStery);
    let nr = 0, podejscia = PODEJSC;
    let s = nowySwiat(POZIOMY[0].mapa, sc.gracze.length);
    let przerwa = 2.5; // plansza z nazwą przed poziomem i po nim
    sc.wszyscy({ w: "pad", a: "Skok", b: "–" });
    plansza.textContent = `1. ${POZIOMY[0].nazwa}`;

    const kroki = staleKroki(() => krok(s, stery));
    const rysuj = () => {
      const p = POZIOMY[nr];
      const k = Math.round(s.kamera);
      const niebo = g.createLinearGradient(0, 0, 0, 288);
      niebo.addColorStop(0, p.niebo[0]); niebo.addColorStop(1, p.niebo[1]);
      g.fillStyle = niebo; g.fillRect(0, 0, SZER, 288);
      for (let i = 0; i < 14; i++) { // bloki w tle, wolniejsze od pierwszego planu
        const x = ((i * 61 - k * 0.3) % 854 + 854) % 854 - 60, wys = 70 + (i * 37) % 90;
        g.fillStyle = "#0004"; g.fillRect(x, 260 - wys, 48, wys + 30);
        g.fillStyle = "#ffe9a055";
        for (let o = 0; o < 9; o++) if ((i * 7 + o * 5) % 3) g.fillRect(x + 7 + (o % 3) * 13, 268 - wys + Math.floor(o / 3) * 18, 6, 8);
      }
      for (let y = 0; y < 12; y++) for (let x = Math.floor(k / T); x <= (k + SZER) / T; x++) {
        const c = s.mapa[y][x], X = x * T - k, Y = y * T;
        if (c === "#") {
          g.fillStyle = p.ziemia[1]; g.fillRect(X, Y, T, T);
          g.fillStyle = "#0002"; g.fillRect(X + (y % 2) * 10, Y + 12, 8, 4);
          if (s.mapa[y - 1]?.[x] !== "#") { g.fillStyle = p.ziemia[0]; g.fillRect(X, Y, T, 6); }
        } else if (c === "=") { g.fillStyle = p.ziemia[0]; g.fillRect(X, Y, T, 7); g.fillStyle = "#0003"; g.fillRect(X, Y + 5, T, 2); }
        else if (c === "o") { const w = Math.abs(Math.sin(s.czas * 4 + x)) * 8 + 2; g.fillStyle = "#ffd23f"; g.fillRect(X + 12 - w / 2, Y + 7, w, 11); }
        else if (IKONY[c]) { const d = Math.round(Math.sin(s.czas * 5) * 2); g.fillStyle = "#fff3"; g.beginPath(); g.arc(X + 12, Y + 12 + d, 13, 0, 7); g.fill(); g.font = "18px sans-serif"; g.textAlign = "center"; g.fillStyle = "#fff"; g.fillText(IKONY[c], X + 12, Y + 18 + d); }
        else if (c === "?" || c === "!") {
          g.fillStyle = c === "?" ? "#ffb020" : "#7d7466"; g.fillRect(X, Y, T, T); g.fillStyle = "#0004"; g.fillRect(X, Y + T - 3, T, 3); g.fillRect(X + T - 3, Y, 3, T);
          if (c === "?") { g.font = "bold 18px monospace"; g.textAlign = "center"; g.fillStyle = "#5a2d00"; g.fillText("?", X + 12, Y + 18 + Math.round(Math.sin(s.czas * 4))); }
        } else if (c === "T") { g.fillStyle = "#d7263d"; g.fillRect(X, Y + 10, T, 5); g.fillStyle = "#cfd6e0"; for (let i = 0; i < 3; i++) g.fillRect(X + 3 + i * 7, Y + 15, 3, 9); }
        else if (c === "^") { g.fillStyle = "#dfe7ef"; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(X + i * 8, Y + T); g.lineTo(X + i * 8 + 4, Y + 8); g.lineTo(X + i * 8 + 8, Y + T); g.fill(); } }
        else if (c === "F") { g.fillStyle = "#fff"; g.fillRect(X + 4, Y - 60, 3, 84); for (let i = 0; i < 12; i++) { g.fillStyle = (i + (i >> 2)) % 2 ? "#111" : "#fff"; g.fillRect(X + 7 + (i % 4) * 6, Y - 60 + (i >> 2) * 6, 6, 6); } }
      }
      for (const w of s.wrogowie) if (w.zyje) { // butelka na nóżkach albo gołąb
        const X = Math.round(w.x - k), n = Math.floor(s.czas * 8) % 2;
        if (w.ptak) {
          g.fillStyle = "#8d97a8"; g.fillRect(X + 2, w.y + 5, 14, 8); g.fillStyle = "#4e7d6b"; g.fillRect(X - 2, w.y + 1, 6, 7); g.fillStyle = "#ff9d2e"; g.fillRect(X - 5, w.y + 4, 3, 2); g.fillStyle = "#111"; g.fillRect(X, w.y + 3, 2, 2);
          g.fillStyle = "#c3cad6"; g.fillRect(X + 6, w.y + (n ? -4 : 9), 7, 7);
          continue;
        }
        g.fillStyle = "#1f7a3a"; g.fillRect(X + 3, w.y + 4, 12, 12); g.fillRect(X + 7, w.y - 4, 4, 8);
        g.fillStyle = "#fff"; g.fillRect(X + 4, w.y + 7, 3, 3); g.fillRect(X + 11, w.y + 7, 3, 3);
        g.fillStyle = "#111"; g.fillRect(X + 4 + n * 2, w.y + 16, 3, 2); g.fillRect(X + 11 - n * 2, w.y + 16, 3, 2);
      }
      g.textAlign = "center";
      for (const p of s.petardy) { g.font = "13px sans-serif"; g.fillStyle = "#fff"; g.fillText("🧨", p.x - k, p.y + 5); }
      s.ludziki.forEach((l, i) => {
        if (l.martwy || l.meta || l.zycia <= 0 || (l.tarcza && Math.floor(s.czas * 12) % 2)) return;
        const X = Math.round(l.x - k), Y = Math.round(l.y), n = l.ziemia && Math.abs(l.vx) > 20 ? Math.floor(s.czas * 10) % 2 : 0;
        // Szampan: złota poświata, pod koniec miga.
        if (l.szampan > 2 || (l.szampan && Math.floor(s.czas * 10) % 2)) { g.fillStyle = "#ffd23fcc"; g.fillRect(X - 3, Y - 5, W + 6, H + 7); }
        if (l.lot > 1.5 || (l.lot && Math.floor(s.czas * 10) % 2)) { const m = l.skok ? Math.sin(s.czas * 30) * 5 : 2; g.fillStyle = "#fff"; for (const z of [-1, 1]) { g.beginPath(); g.moveTo(X + W / 2 + z * 6, Y + 9); g.lineTo(X + W / 2 + z * 19, Y + 3 + m); g.lineTo(X + W / 2 + z * 15, Y + 13 + m); g.fill(); } }
        if (l.kebab) { g.strokeStyle = "#ffb86b"; g.lineWidth = 2; g.beginPath(); g.arc(X + W / 2, Y + H / 2, 16, 0, 7); g.stroke(); }
        g.fillStyle = sc.gracze[i].kolor; g.fillRect(X + 1, Y + 7, W - 2, H - 11);
        g.fillStyle = "#1c1330"; g.fillRect(X + 2 + n * 2, Y + H - 4, 4, 4); g.fillRect(X + W - 6 - n * 2, Y + H - 4, 4, 4);
        g.font = "14px sans-serif"; g.fillText(sc.gracze[i].awatar, X + W / 2 + (l.wPrawo ? 1 : -1), Y + 9);
        g.font = "bold 8px monospace"; g.fillStyle = "#fff"; g.fillText(sc.gracze[i].imie, X + W / 2, Y - 8);
      });
      g.font = "bold 11px monospace"; g.textAlign = "left";
      const teraz = punktyPoziomu(s);
      sc.gracze.forEach((x, i) => {
        const l = s.ludziki[i];
        g.fillStyle = "#0008"; g.fillRect(6 + i * 126, 5, 120, 30); g.fillStyle = x.kolor; g.fillText(`${x.imie} ${punkty[i] + teraz[i]}${l.meta ? " 🏁" : ""}`, 11 + i * 126, 17);
        g.fillStyle = "#fff"; g.font = "9px sans-serif";
        g.fillText(l.zycia > 0 ? `${"❤️".repeat(l.zycia)}${l.lot ? ` 🪽${Math.ceil(l.lot)}` : ""}${l.petardy ? ` 🧨${l.petardy}` : ""}${l.kebab ? " 🥙" : ""}` : "💀 do następnego poziomu", 11 + i * 126, 30);
        g.font = "bold 11px monospace";
      });
      g.textAlign = "right"; g.fillStyle = "#fff"; g.fillText(`Podejścia: ${"🍺".repeat(podejscia)}`, SZER - 8, 282);
      if (s.odMety && !s.koniec) { g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "bold 20px monospace"; g.fillText(String(Math.max(0, Math.ceil(20 - s.odMety))), SZER / 2, 50); }
    };
    return {
      wejscie(i, m) { if (m.t === "btn") stery[i][m.b] = m.wcisniety; },
      klatka(dt) {
        if (przerwa > 0) {
          przerwa -= dt;
          if (przerwa <= 0) {
            if (s.koniec) {
              // Przegrany poziom nie daje nic i leci od nowa, dopóki są podejścia.
              if (!s.przegrany) { punktyPoziomu(s).forEach((p, i) => { punkty[i] += p; }); nr++; } else podejscia--;
              if (nr >= POZIOMY.length || !podejscia) return sc.koniec(punkty);
              s = nowySwiat(POZIOMY[nr].mapa, sc.gracze.length);
              plansza.textContent = `${nr + 1}. ${POZIOMY[nr].nazwa}`;
              przerwa = 2.5;
            } else plansza.textContent = "";
          }
        } else {
          kroki(dt);
          for (const z of new Set(s.zdarzenia.splice(0))) DZWIEK[z]();
          s.ludziki.forEach((l, i) => sc.guzik(sc.gracze[i].pid, "b", l.petardy ? `🧨 Rzuć (${l.petardy})` : "–"));
          if (s.koniec) {
            plansza.textContent = !s.przegrany ? (nr === POZIOMY.length - 1 ? "Szczęśliwego Nowego Roku, kurwa!" : "Zajebiście, poziom siadł!") : podejscia > 1 ? `Wszyscy zdechli. Zostało podejść: ${podejscia - 1}` : "KONIEC GRY. Pijecie wszyscy!";
            przerwa = 3.5;
          }
        }
        rysuj();
      },
      stop() {},
    };
  },
};
