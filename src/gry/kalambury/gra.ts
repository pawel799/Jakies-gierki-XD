import type { OpisGry } from "../gra.ts";
import type { Kartka } from "./lancuch.ts";
import { czyjaHistoria, ileEtapow, typEtapu } from "./lancuch.ts";
import { h, namaluj, tasuj } from "../../wspolne.ts";
import type { Obraz } from "./glosy.ts";
import { doGlosowania, opcjeGracza, policz } from "./glosy.ts";
import { POMYSLY } from "./hasla.ts";

const CZAS = { haslo: 60, rysunek: 90, zgaduj: 45, glos: 30 };
const ZAPAS = 3; // telefon sam wysyła na zero, dajemy mu chwilę na dotarcie
const ZA_UDZIAL = 5, ZA_GLOS = 5;

export const kalambury: OpisGry = {
  id: "kalambury", nazwa: "Głuchy telefon", ikona: "🎨", opis: "Wymyśl hasło, narysuj cudze, zgadnij, co to, kurwa, miało być. Najlepszy rysunek zgarnia punkty.",
  start(sc) {
    const n = sc.gracze.length, etapow = ileEtapow(n);
    const historie: Kartka[][] = sc.gracze.map(() => []);
    const pomysly = tasuj(POMYSLY);
    let etap = 0, album = -1, strona = 0;
    const gotowi = new Set<number>();
    const punkty = sc.gracze.map(() => ZA_UDZIAL);
    const glosy = new Map<number, number>();
    let kandydaci: Obraz[] = [];
    let tryb: "strony" | "glosy" | "wynik" = "strony";
    let zegar: ReturnType<typeof setTimeout> | undefined;
    const imie = (i: number) => `${sc.gracze[i].awatar} ${sc.gracze[i].imie}`;

    const obraz = (k: Obraz) => {
      const c = document.createElement("canvas");
      c.width = c.height = 700;
      namaluj(c.getContext("2d")!, 700, k.rysunek);
      return c;
    };

    function postep() {
      const co = etap === 0 ? "Wymyślcie hasła" : typEtapu(etap) === "rysunek" ? "Rysujecie" : "Co to, kurwa, miało być?";
      sc.ekran.replaceChildren(h("div", "quiz", h("div", "dzial", `Etap ${etap + 1}/${etapow}`), h("h1", "", co), h("p", "", "Wszystko dzieje się na telefonach. Nie podglądać, kurwa!"),
        h("div", "odpowiedzi", ...sc.gracze.map((_, i) => h("span", gotowi.has(i) ? "ok" : "", `${imie(i)} ${gotowi.has(i) ? "✅" : "✏️"}`)))));
    }

    function startEtapu() {
      gotowi.clear();
      const rysunek = typEtapu(etap) === "rysunek";
      const sekundy = etap === 0 ? CZAS.haslo : rysunek ? CZAS.rysunek : CZAS.zgaduj;
      sc.gracze.forEach((g, i) => {
        const poprzednia = historie[czyjaHistoria(i, etap, n)].at(-1);
        const id = `e${etap}`;
        if (rysunek && poprzednia?.typ === "tekst") sc.widok(g.pid, { w: "rysuj", id, tytul: `Narysuj: ${poprzednia.tekst}`, sekundy });
        else if (poprzednia?.typ === "rysunek") sc.widok(g.pid, { w: "zgadnij", id, tytul: "Co to, kurwa, jest?", sekundy, rysunek: poprzednia.rysunek });
        else sc.widok(g.pid, { w: "tekst", id, tytul: `Wymyśl hasło, np. „${pomysly[i % pomysly.length]}”`, sekundy });
      });
      zegar = setTimeout(koniecEtapu, (sekundy + ZAPAS) * 1000);
      postep();
    }

    function oddaj(i: number, k: Kartka) {
      if (gotowi.has(i)) return;
      gotowi.add(i);
      historie[czyjaHistoria(i, etap, n)][etap] = k;
    }

    function koniecEtapu() {
      clearTimeout(zegar);
      sc.gracze.forEach((_, i) => oddaj(i, typEtapu(etap) === "rysunek" ? { typ: "rysunek", kto: i, rysunek: [] } : { typ: "tekst", kto: i, tekst: etap ? "Chuj wie" : pomysly[i % pomysly.length] }));
      if (++etap < etapow) startEtapu();
      else { album = 0; strona = 0; pokazAlbum(); }
    }

    function pokazAlbum() {
      clearTimeout(zegar);
      if (album >= n) return sc.koniec(punkty);
      tryb = "strony";
      const kartki = historie[album].slice(0, strona + 1).map((k, i) => h("figure", i === strona ? "nowa" : "",
        h("figcaption", "", `${imie(k.kto)} ${i === 0 ? "wymyśla" : k.typ === "rysunek" ? "rysuje" : "zgaduje"}`),
        k.typ === "rysunek" ? obraz(k) : h("blockquote", "", k.tekst)));
      sc.ekran.replaceChildren(h("div", "quiz album", h("div", "dzial", `Historia ${album + 1}/${n}: ${sc.gracze[album].imie}`), h("div", "kartki", ...kartki)));
      sc.wszyscy({ w: "wybor", id: `a${album}-${strona}`, tytul: "Patrzcie na telewizor", opcje: [{ id: "dalej", tekst: "Dalej ▶" }] });
    }

    const maGlos = (i: number) => opcjeGracza(i, kandydaci).length > 0;

    function nastepnaHistoria() { strona = 0; album++; pokazAlbum(); }

    function poHistorii() {
      kandydaci = doGlosowania(historie, album);
      glosy.clear();
      if (!sc.gracze.some((g, i) => g.online && maGlos(i))) return nastepnaHistoria();
      tryb = "glosy";
      pokazGlosowanie();
      sc.gracze.forEach((g, i) => sc.widok(g.pid, maGlos(i)
        ? { w: "wybor", id: `g${album}`, tytul: "Który rysunek najlepszy?", sekundy: CZAS.glos, opcje: opcjeGracza(i, kandydaci).map((k) => ({ id: String(k), tekst: `${k + 1}. ${sc.gracze[kandydaci[k].kto].imie}` })) }
        : { w: "czekaj", tytul: "Oceniają twój rysunek", tekst: "Wyglądaj niewinnie" }));
      zegar = setTimeout(koniecGlosowania, CZAS.glos * 1000);
    }

    function pokazGlosowanie() {
      const ile = policz(kandydaci, glosy.values()), max = Math.max(...ile);
      const wynik = tryb === "wynik";
      sc.ekran.replaceChildren(h("div", "quiz album", h("div", "dzial", wynik ? (max ? "No to mamy Picassa" : "Nikt, kurwa, nie zagłosował") : `Który rysunek najlepszy? Głosy: ${glosy.size}`),
        h("div", "kartki", ...kandydaci.map((k, i) => h("figure", wynik && max && ile[i] === max ? "nowa" : "", h("figcaption", "", `${i + 1}. ${imie(k.kto)}${wynik ? `  +${ile[i] * ZA_GLOS} pkt` : ""}`), obraz(k))))));
    }

    function koniecGlosowania() {
      clearTimeout(zegar);
      policz(kandydaci, glosy.values()).forEach((ile, i) => { punkty[kandydaci[i].kto] += ile * ZA_GLOS; });
      tryb = "wynik";
      pokazGlosowanie();
      sc.wszyscy({ w: "wybor", id: `w${album}`, tytul: "Patrzcie na telewizor", opcje: [{ id: "dalej", tekst: "Dalej ▶" }] });
    }

    startEtapu();
    return {
      wejscie(i, m) {
        if (album >= 0) {
          if (m.t !== "wybor") return;
          if (tryb === "glosy" && m.id === `g${album}` && !glosy.has(i) && opcjeGracza(i, kandydaci).includes(Number(m.opcja))) {
            glosy.set(i, Number(m.opcja));
            if (sc.gracze.every((g, j) => !g.online || !maGlos(j) || glosy.has(j))) koniecGlosowania();
            else pokazGlosowanie();
          } else if (tryb === "wynik" && m.id === `w${album}`) nastepnaHistoria();
          else if (tryb === "strony" && m.id === `a${album}-${strona}`) { if (++strona < etapow) pokazAlbum(); else poHistorii(); }
          return;
        }
        if (!("id" in m) || m.id !== `e${etap}`) return;
        if (m.t === "rysunek" && typEtapu(etap) === "rysunek") oddaj(i, { typ: "rysunek", kto: i, rysunek: m.rysunek });
        else if (m.t === "tekst" && typEtapu(etap) === "tekst") oddaj(i, { typ: "tekst", kto: i, tekst: m.tekst || (etap ? "Chuj wie" : pomysly[i % pomysly.length]) });
        else return;
        if (sc.gracze.every((g, j) => !g.online || gotowi.has(j))) koniecEtapu();
        else postep();
      },
      stop() { clearTimeout(zegar); },
    };
  },
};
