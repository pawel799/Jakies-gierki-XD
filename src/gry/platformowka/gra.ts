import type { OpisGry } from "../gra.ts";
import { noweStery, plotno, staleKroki } from "../gra.ts";
import { h } from "../../wspolne.ts";
import { POZIOMY } from "./poziomy.ts";
import { H, krok, nowySwiat, punktyPoziomu, SZER, T, W } from "./sim.ts";

export const platformowka: OpisGry = {
  id: "platformowka", nazwa: "Sylwester Bros", ikona: "🍄", opis: "Biegnij, skacz, zbieraj monety. Trzy poziomy, wspólny ekran.",
  start(sc) {
    const g = plotno(sc.ekran, SZER, 12 * T);
    const plansza = h("div", "plansza");
    sc.ekran.append(plansza);
    const punkty = sc.gracze.map(() => 0);
    const stery = sc.gracze.map(noweStery);
    let nr = 0;
    let s = nowySwiat(POZIOMY[0].mapa, sc.gracze.length);
    let przerwa = 2.5; // plansza z nazwą przed poziomem i po nim
    sc.wszyscy({ w: "pad", a: "Skok", b: "" });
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
        else if (c === "^") { g.fillStyle = "#dfe7ef"; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(X + i * 8, Y + T); g.lineTo(X + i * 8 + 4, Y + 8); g.lineTo(X + i * 8 + 8, Y + T); g.fill(); } }
        else if (c === "F") { g.fillStyle = "#fff"; g.fillRect(X + 4, Y - 60, 3, 84); for (let i = 0; i < 12; i++) { g.fillStyle = (i + (i >> 2)) % 2 ? "#111" : "#fff"; g.fillRect(X + 7 + (i % 4) * 6, Y - 60 + (i >> 2) * 6, 6, 6); } }
      }
      for (const w of s.wrogowie) if (w.zyje) { // butelka na nóżkach
        const X = Math.round(w.x - k), n = Math.floor(s.czas * 8) % 2;
        g.fillStyle = "#1f7a3a"; g.fillRect(X + 3, w.y + 4, 12, 12); g.fillRect(X + 7, w.y - 4, 4, 8);
        g.fillStyle = "#fff"; g.fillRect(X + 4, w.y + 7, 3, 3); g.fillRect(X + 11, w.y + 7, 3, 3);
        g.fillStyle = "#111"; g.fillRect(X + 4 + n * 2, w.y + 16, 3, 2); g.fillRect(X + 11 - n * 2, w.y + 16, 3, 2);
      }
      g.textAlign = "center";
      s.ludziki.forEach((l, i) => {
        if (l.martwy || l.meta || (l.tarcza && Math.floor(s.czas * 12) % 2)) return;
        const X = Math.round(l.x - k), Y = Math.round(l.y), n = l.ziemia && Math.abs(l.vx) > 20 ? Math.floor(s.czas * 10) % 2 : 0;
        g.fillStyle = sc.gracze[i].kolor; g.fillRect(X + 1, Y + 7, W - 2, H - 11);
        g.fillStyle = "#1c1330"; g.fillRect(X + 2 + n * 2, Y + H - 4, 4, 4); g.fillRect(X + W - 6 - n * 2, Y + H - 4, 4, 4);
        g.font = "14px sans-serif"; g.fillText(sc.gracze[i].awatar, X + W / 2 + (l.wPrawo ? 1 : -1), Y + 9);
        g.font = "bold 8px monospace"; g.fillStyle = "#fff"; g.fillText(sc.gracze[i].imie, X + W / 2, Y - 8);
      });
      g.font = "bold 11px monospace"; g.textAlign = "left";
      const teraz = punktyPoziomu(s);
      sc.gracze.forEach((x, i) => { g.fillStyle = "#0008"; g.fillRect(6 + i * 126, 5, 120, 17); g.fillStyle = x.kolor; g.fillText(`${x.imie} ${punkty[i] + teraz[i]}${s.ludziki[i].meta ? " 🏁" : ""}`, 11 + i * 126, 17); });
      if (s.odMety && !s.koniec) { g.fillStyle = "#fff"; g.textAlign = "center"; g.font = "bold 20px monospace"; g.fillText(String(Math.ceil(15 - s.odMety)), SZER / 2, 50); }
    };
    return {
      wejscie(i, m) { if (m.t === "btn") stery[i][m.b] = m.wcisniety; },
      klatka(dt) {
        if (przerwa > 0) {
          przerwa -= dt;
          if (przerwa <= 0) {
            if (s.koniec) {
              punktyPoziomu(s).forEach((p, i) => { punkty[i] += p; });
              if (++nr >= POZIOMY.length) return sc.koniec(punkty);
              s = nowySwiat(POZIOMY[nr].mapa, sc.gracze.length);
              plansza.textContent = `${nr + 1}. ${POZIOMY[nr].nazwa}`;
              przerwa = 2.5;
            } else plansza.textContent = "";
          }
        } else {
          kroki(dt);
          if (s.koniec) { plansza.textContent = "Zajebiście, poziom siadł!"; przerwa = 2.5; }
        }
        rysuj();
      },
      stop() {},
    };
  },
};
