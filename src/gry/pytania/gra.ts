import type { OpisGry } from "../gra.ts";
import { h, tasuj } from "../../wspolne.ts";
import type { Pytanie } from "./talia.ts";
import { TALIA } from "./talia.ts";

const RUND = 16;
const PROPORCJE = { osoba: 8, kto: 3, quiz: 5 } as const;

/** Miks na jedną partię: typy przeplatane, bez powtórek. */
export function losujPartie(talia: Pytanie[] = TALIA): Pytanie[] {
  const p = (Object.keys(PROPORCJE) as (keyof typeof PROPORCJE)[]).flatMap((typ) => tasuj(talia.filter((q) => q.typ === typ)).slice(0, PROPORCJE[typ]));
  return tasuj(p).slice(0, RUND);
}

export const pytania: OpisGry = {
  id: "pytania", nazwa: "Prawda albo flaszka", ikona: "🍻", opis: "Ostre pytania, zagadki na refleks i cytaty. Nie odpowiadasz, to chlejesz.",
  start(sc) {
    const n = sc.gracze.length;
    const partia = losujPartie();
    const punkty = sc.gracze.map(() => 0);
    const lyki = sc.gracze.map(() => 0);
    const kolejka = tasuj(sc.gracze.map((_, i) => i));
    const odp = new Map<number, string>();
    let nr = -1, osoba = 0, pytanychOsob = 0, poprawna = "", otwarte = false;
    let zegar: ReturnType<typeof setTimeout> | undefined;
    let tyka: ReturnType<typeof setInterval> | undefined;

    const imie = (i: number) => `${sc.gracze[i].awatar} ${sc.gracze[i].imie}`;
    const stan = () => h("footer", "stan", ...sc.gracze.map((g, i) => { const e = h("span", "", `${imie(i)}  ${punkty[i]} pkt · 🍺 ${lyki[i]}`); e.style.setProperty("--k", g.kolor); return e; }));
    const pokaz = (klasa: string, ...e: (Node | null)[]) => sc.ekran.replaceChildren(h("div", `quiz ${klasa}`, ...e, stan()));
    const czas = (s: number, koniec: () => void) => {
      const e = h("div", "czas", String(s));
      tyka = setInterval(() => { e.textContent = String(--s); }, 1000);
      zegar = setTimeout(koniec, s * 1000);
      return e;
    };
    const stopZegar = () => { clearTimeout(zegar); clearInterval(tyka); };

    function dalej() {
      stopZegar();
      odp.clear();
      if (++nr >= partia.length) return sc.koniec(punkty);
      otwarte = true;
      const p = partia[nr], id = `p${nr}`;
      const glowa = h("div", "dzial", `${p.dzial} · ${nr + 1}/${partia.length}`);
      if (p.typ === "osoba") {
        osoba = kolejka[pytanychOsob++ % n];
        const kto = h("div", "kto", imie(osoba));
        kto.style.color = sc.gracze[osoba].kolor;
        pokaz("", glowa, kto, h("h1", "", p.tresc), h("p", "", "Gadasz na głos jak na spowiedzi albo pasujesz i pijesz"), czas(90, () => rozlicz()));
        sc.gracze.forEach((g, i) => sc.widok(g.pid, i === osoba
          ? { w: "wybor", id, tytul: p.tresc, sekundy: 90, opcje: [{ id: "ok", tekst: "Odpowiedziane ✅" }, { id: "pas", tekst: "Pas, piję 🍺" }] }
          : { w: "czekaj", tytul: `Odpowiada ${sc.gracze[osoba].imie}`, tekst: "Słuchaj, kurwa, uważnie, przyda się na później" }));
      } else if (p.typ === "kto") {
        pokaz("", glowa, h("h1", "", `Kto z was ${p.tresc}`), h("p", "", "Głosujcie na telefonach, bez litości"), czas(25, () => rozlicz()));
        sc.wszyscy({ w: "wybor", id, tytul: `Kto z was ${p.tresc}`, sekundy: 25, opcje: sc.gracze.map((_, i) => ({ id: String(i), tekst: imie(i) })) });
      } else {
        poprawna = p.opcje[0];
        const opcje = tasuj(p.opcje);
        pokaz("", glowa, h("h1", "", p.tresc), h("div", "odpowiedzi", ...opcje.map((o) => h("span", "", o))), h("p", "", "Pierwsza dobra odpowiedź zgarnia punkty"), czas(20, () => rozlicz()));
        sc.wszyscy({ w: "wybor", id, tytul: p.tresc, sekundy: 20, opcje: opcje.map((o) => ({ id: String(p.opcje.indexOf(o)), tekst: o })) });
      }
    }

    function rozlicz() {
      if (!otwarte) return;
      otwarte = false;
      stopZegar();
      const p = partia[nr];
      let naglowek = "", opis = "", film: HTMLElement | null = null, pauza = 5;
      const pija = new Set<number>();
      if (p.typ === "osoba") {
        if (odp.get(osoba) === "ok") { punkty[osoba] += 5; naglowek = "No i zajebiście!"; opis = `${imie(osoba)} +5 pkt`; pauza = 3; }
        else { pija.add(osoba); naglowek = "Pękasz? To chlej!"; }
      } else if (p.typ === "kto") {
        const glosy = sc.gracze.map((_, i) => [...odp.values()].filter((o) => o === String(i)).length);
        const max = Math.max(...glosy);
        if (max) glosy.forEach((g, i) => { if (g === max) pija.add(i); });
        naglowek = max ? `${[...pija].map(imie).join(" i ")}` : "Nikt, kurwa, nie głosował";
        opis = sc.gracze.map((_, i) => `${imie(i)}: ${glosy[i]}`).join("   ");
      } else {
        const dobry = [...odp].find(([, o]) => o === "0")?.[0];
        if (dobry !== undefined) punkty[dobry] += 5;
        sc.gracze.forEach((g, i) => { if (g.online && odp.get(i) !== "0" && (odp.has(i) || dobry === undefined)) pija.add(i); });
        naglowek = poprawna;
        opis = dobry !== undefined ? `Najszybciej: ${imie(dobry)} +5 pkt` : "Nikt nie trafił, banda debili";
        if (p.tiktok && /^\d+$/.test(p.tiktok)) {
          const f = document.createElement("iframe");
          f.src = `https://www.tiktok.com/player/v1/${p.tiktok}?autoplay=1`;
          f.allow = "autoplay; fullscreen";
          f.className = "tiktok";
          film = f;
          pauza = 20;
        }
      }
      for (const i of pija) lyki[i]++;
      pokaz("rozwiazanie", h("h1", "", naglowek), h("p", "", opis), film, pija.size ? h("div", "pije", `🍺 ${[...pija].map(imie).join(", ")}`) : null);
      sc.gracze.forEach((g, i) => sc.widok(g.pid, { w: "czekaj", tytul: pija.has(i) ? "Chlejesz, kurwa! 🍺" : "Uff 😮‍💨", tekst: pija.has(i) ? "Na zdrowie. Bezalkoholowe też się liczy." : "Tym razem ci się, kurwa, upiekło" }));
      zegar = setTimeout(dalej, pauza * 1000);
    }

    dalej();
    return {
      wejscie(i, m) {
        if (m.t !== "wybor" || !otwarte || m.id !== `p${nr}` || odp.has(i)) return;
        const p = partia[nr];
        if (p.typ === "osoba" && i !== osoba) return;
        odp.set(i, m.opcja);
        const wszyscyOdpowiedzieli = sc.gracze.every((g, j) => !g.online || odp.has(j));
        if (p.typ === "osoba" || (p.typ === "quiz" && m.opcja === "0") || wszyscyOdpowiedzieli) rozlicz();
      },
      stop: stopZegar,
    };
  },
};
