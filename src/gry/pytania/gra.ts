import type { OpisGry } from "../gra.ts";
import { h, tasuj } from "../../wspolne.ts";
import type { Pytanie } from "./talia.ts";
import { TALIA } from "./talia.ts";

const RUND = 16;
const PROPORCJE = { osoba: 8, kto: 3, refleks: 2, mem: 3 };
type Rodzaj = keyof typeof PROPORCJE;
const rodzaj = (p: Pytanie): Rodzaj => (p.typ !== "quiz" ? p.typ : p.dzial === "Refleks" ? "refleks" : "mem");

/** Miks na jedną partię: typy przeplatane, bez powtórek. Najpierw idzie to, czego jeszcze nie było. */
export function losujPartie(talia: Pytanie[] = TALIA, byly: ReadonlySet<string> = new Set()): Pytanie[] {
  const p = (Object.keys(PROPORCJE) as Rodzaj[]).flatMap((r) => {
    const t = tasuj(talia.filter((q) => rodzaj(q) === r));
    return [...t.filter((q) => !byly.has(q.tresc)), ...t.filter((q) => byly.has(q.tresc))].slice(0, PROPORCJE[r]);
  });
  return tasuj(p).slice(0, RUND);
}

/** Co pamiętać po partii. Gdy któryś rodzaj się skończył, jego historia leci od nowa. */
export function zapamietaj(partia: Pytanie[], byly: ReadonlySet<string>, talia: Pytanie[] = TALIA): Set<string> {
  const nowe = new Set([...byly, ...partia.map((p) => p.tresc)]);
  for (const r of Object.keys(PROPORCJE) as Rodzaj[]) {
    const t = talia.filter((q) => rodzaj(q) === r);
    if (t.every((q) => nowe.has(q.tresc))) for (const q of t) if (!partia.includes(q)) nowe.delete(q.tresc);
  }
  return nowe;
}

const PAMIEC = "pytania-byly";
/** Partia z pamięcią w przeglądarce telewizora. */
function nowaPartia(): Pytanie[] {
  let byly = new Set<string>();
  try { byly = new Set(JSON.parse(localStorage.getItem(PAMIEC) ?? "[]")); } catch { /* uszkodzony zapis: gramy od zera */ }
  const partia = losujPartie(TALIA, byly);
  try { localStorage.setItem(PAMIEC, JSON.stringify([...zapamietaj(partia, byly)])); } catch { /* brak miejsca albo tryb prywatny */ }
  return partia;
}

const NIEOBECNY = 12; // sekundy
const FILM = { start: 8, max: 60, poKoncu: 2 }; // sekundy: na rozruch, na cały film i po jego końcu

export const pytania: OpisGry = {
  id: "pytania", nazwa: "Prawda albo flaszka", ikona: "🍻", opis: "Ostre pytania, zagadki na refleks i cytaty. Nie odpowiadasz, to chlejesz.",
  start(sc) {
    const n = sc.gracze.length;
    const partia = nowaPartia();
    const punkty = sc.gracze.map(() => 0);
    const lyki = sc.gracze.map(() => 0);
    const kolejka = tasuj(sc.gracze.map((_, i) => i));
    const odp = new Map<number, string>();
    let nr = -1, osoba = 0, pytanychOsob = 0, poprawna = "", otwarte = false, nieMa = 0;
    let zegar: ReturnType<typeof setTimeout> | undefined;
    let tyka: ReturnType<typeof setInterval> | undefined;
    let sluchajFilmu: ((e: MessageEvent) => void) | undefined;

    const imie = (i: number) => `${sc.gracze[i].awatar} ${sc.gracze[i].imie}`;
    const stan = () => h("footer", "stan", ...sc.gracze.map((g, i) => { const e = h("span", "", `${imie(i)}  ${punkty[i]} pkt · 🍺 ${lyki[i]}`); e.style.setProperty("--k", g.kolor); return e; }));
    const pokaz = (klasa: string, ...e: (Node | null)[]) => sc.ekran.replaceChildren(h("div", `quiz ${klasa}`, ...e, stan()));
    const czas = (s: number, koniec: () => void) => {
      const e = h("div", "czas", String(s));
      tyka = setInterval(() => { e.textContent = String(--s); }, 1000);
      zegar = setTimeout(koniec, s * 1000);
      return e;
    };
    const stopZegar = () => { clearTimeout(zegar); clearInterval(tyka); if (sluchajFilmu) removeEventListener("message", sluchajFilmu); sluchajFilmu = undefined; };
    const dalejZa = (s: number) => { clearTimeout(zegar); zegar = setTimeout(dalej, s * 1000); };

    function dalej() {
      stopZegar();
      odp.clear();
      if (++nr >= partia.length) return sc.koniec(punkty);
      otwarte = true;
      const p = partia[nr], id = `p${nr}`;
      const glowa = h("div", "dzial", `${p.dzial} · ${nr + 1}/${partia.length}`);
      if (p.typ === "osoba") {
        do osoba = kolejka[pytanychOsob++ % n]; while (!sc.gracze[osoba].online && sc.gracze.some((g) => g.online));
        nieMa = 0;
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
          // Film, który nie ruszy (usunięty, bez sieci, limit TikToka), nie może zatrzymać gry. Odtwarzacz zgłasza stan: 1 gra, 0 koniec.
          pauza = FILM.start;
          let ruszyl = false;
          sluchajFilmu = (e) => {
            if (e.source !== f.contentWindow) return;
            if (e.data?.type === "onPlayerError") { f.remove(); return dalejZa(5); } // usunięty albo TikTok odmówił
            if (e.data?.type !== "onStateChange") return;
            if (e.data.value === 1 && !ruszyl) {
              ruszyl = true;
              dalejZa(FILM.max);
              f.contentWindow?.postMessage({ type: "unMute", "x-tiktok-player": true }, "https://www.tiktok.com"); // odtwarzacz startuje wyciszony
            }
            if (e.data.value === 0 && ruszyl) dalejZa(FILM.poKoncu);
          };
          addEventListener("message", sluchajFilmu);
        }
      }
      for (const i of pija) lyki[i]++;
      pokaz(film ? "rozwiazanie zfilmem" : "rozwiazanie", h("h1", "", naglowek), h("p", "", opis), film, pija.size ? h("div", "pije", `🍺 ${[...pija].map(imie).join(", ")}`) : null);
      sc.gracze.forEach((g, i) => sc.widok(g.pid, { w: "czekaj", tytul: pija.has(i) ? "Chlejesz, kurwa! 🍺" : "Uff 😮‍💨", tekst: pija.has(i) ? "Na zdrowie. Bezalkoholowe też się liczy." : "Tym razem ci się, kurwa, upiekło" }));
      dalejZa(pauza);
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
      klatka(dt) {
        // Pytany zniknął i nie wraca: nie czekamy na niego półtorej minuty.
        if (otwarte && partia[nr].typ === "osoba" && !sc.gracze[osoba].online) { if ((nieMa += dt) > NIEOBECNY) rozlicz(); } else nieMa = 0;
      },
      stop: stopZegar,
    };
  },
};
