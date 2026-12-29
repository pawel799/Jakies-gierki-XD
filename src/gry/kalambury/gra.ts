import type { OpisGry } from "../gra.ts";
import type { Kartka } from "./lancuch.ts";
import { czyjaHistoria, ileEtapow, typEtapu } from "./lancuch.ts";
import { h, namaluj, tasuj } from "../../wspolne.ts";

const CZAS = { haslo: 60, rysunek: 90, zgaduj: 45 };
const ZAPAS = 3; // telefon sam wysyła na zero, dajemy mu chwilę na dotarcie
const POMYSLY = ["Najebany wujek na stole", "Karp spierdala z wanny", "Kac w Nowy Rok", "Wkurwiona teściowa na hulajnodze", "Bitwa na sałatkę jarzynową", "Pies zajebał kiełbasę", "Petarda w kiblu", "Najebany Mikołaj na dołku", "Kot prowadzi autobus", "Janusz na all inclusive"];

export const kalambury: OpisGry = {
  id: "kalambury", nazwa: "Głuchy telefon", ikona: "🎨", opis: "Wymyśl hasło, narysuj cudze, zgadnij, co to, kurwa, miało być.",
  start(sc) {
    const n = sc.gracze.length, etapow = ileEtapow(n);
    const historie: Kartka[][] = sc.gracze.map(() => []);
    const pomysly = tasuj(POMYSLY);
    let etap = 0, album = -1, strona = 0;
    const gotowi = new Set<number>();
    let zegar: ReturnType<typeof setTimeout> | undefined;
    const imie = (i: number) => `${sc.gracze[i].awatar} ${sc.gracze[i].imie}`;

    const obraz = (k: Extract<Kartka, { typ: "rysunek" }>) => {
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
      if (album >= n) return sc.koniec(sc.gracze.map(() => 5)); // tu się nie wygrywa, tu się śmieje
      const kartki = historie[album].slice(0, strona + 1).map((k, i) => h("figure", i === strona ? "nowa" : "",
        h("figcaption", "", `${imie(k.kto)} ${i === 0 ? "wymyśla" : k.typ === "rysunek" ? "rysuje" : "zgaduje"}`),
        k.typ === "rysunek" ? obraz(k) : h("blockquote", "", k.tekst)));
      sc.ekran.replaceChildren(h("div", "quiz album", h("div", "dzial", `Historia ${album + 1}/${n}: ${sc.gracze[album].imie}`), h("div", "kartki", ...kartki)));
      sc.wszyscy({ w: "wybor", id: `a${album}-${strona}`, tytul: "Patrzcie na telewizor", opcje: [{ id: "dalej", tekst: "Dalej ▶" }] });
    }

    startEtapu();
    return {
      wejscie(i, m) {
        if (album >= 0) {
          if (m.t !== "wybor" || m.id !== `a${album}-${strona}`) return;
          if (++strona >= etapow) { strona = 0; album++; }
          return pokazAlbum();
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
