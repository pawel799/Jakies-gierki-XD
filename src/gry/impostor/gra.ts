import type { OpisGry } from "../gra.ts";
import { ton } from "../../dzwiek.ts";
import { h } from "../../wspolne.ts";
import type { Haslo } from "./zasady.ts";
import { kolejnosc, losujHaslo, losujImpostora, opcjeZgadywania, punktyRundy, wskazany, WSZYSTKIE } from "./zasady.ts";

const RUND = 5, MAX_ZMIAN = 3;
const CZAS = { karta: 40, slowo: 25, dyskusja: 75, glos: 30, zgaduj: 25, wynik: 12 };
type Faza = "karta" | "slowa" | "dyskusja" | "glos" | "zgaduj" | "wynik" | "malo";
const PAMIEC = "impostor-byly";

function wczytaj(): Set<string> {
  try { return new Set(JSON.parse(localStorage.getItem(PAMIEC) ?? "[]")); } catch { return new Set(); }
}
function zapisz(byly: Set<string>) {
  if (byly.size >= WSZYSTKIE.length) byly.clear();
  try { localStorage.setItem(PAMIEC, JSON.stringify([...byly])); } catch { /* tryb prywatny: trudno */ }
}

export const impostor: OpisGry = {
  id: "impostor", nazwa: "Impostor", ikona: "🤫", opis: "Wszyscy znają hasło oprócz jednej osoby. Ściemniaj albo ją złap. Od 3 graczy.",
  start(sc) {
    const n = sc.gracze.length, okrazen = n === 3 ? 3 : 2;
    const punkty = sc.gracze.map(() => 0), bylImpostorem = sc.gracze.map(() => 0);
    const byly = wczytaj();
    let faza: Faza = "malo", runda = 0, zmian = 0, nr = 0, zostalo = 0, dogrywka = false;
    let haslo: Haslo, imp = 0, kolej: number[] = [], tura = 0, opcje: string[] = [];
    let odCichej = 0; // od ilu sekund milczy ktoś, kogo nie ma
    const odp = new Map<number, string>(), glosy = new Map<number, number>();
    const zegar = h("div", "czas");
    const imie = (i: number) => `${sc.gracze[i].awatar} ${sc.gracze[i].imie}`;
    const online = () => sc.gracze.flatMap((g, i) => (g.online ? [i] : []));
    const id = () => `i${runda}-${nr}`;

    const stan = () => h("footer", "stan", ...sc.gracze.map((g, i) => { const e = h("span", "", `${imie(i)}  ${punkty[i]} pkt`); e.style.setProperty("--k", g.kolor); return e; }));
    const pokaz = (...e: (Node | null)[]) => sc.ekran.replaceChildren(h("div", "quiz", ...e, stan()));
    const glowa = (t: string) => h("div", "dzial", `Runda ${runda}/${RUND} · ${haslo.dzial} · ${t}`);
    const kafle = (ok: (i: number) => boolean, znak: string) => h("div", "odpowiedzi", ...sc.gracze.map((_, i) => h("span", ok(i) ? "ok" : "", `${imie(i)} ${ok(i) ? "✅" : znak}`)));

    function wejdz(f: Faza, sekundy: number) { faza = f; zostalo = sekundy; nr++; odp.clear(); odCichej = 0; zegar.textContent = String(sekundy); }

    /** Tajna karta. Impostor widzi luźną podpowiedź zamiast hasła, a zakryte karty wyglądają u wszystkich tak samo. */
    function karta(i: number, tytul: string, guzik?: string, drugi?: string, sekundy?: number) {
      const ja = i === imp;
      sc.widok(sc.gracze[i].pid, {
        w: "karta", id: id(), tytul, dzial: haslo.dzial, haslo: ja ? "JESTEŚ IMPOSTOREM" : haslo.haslo,
        tekst: ja ? `Podpowiedź: ${haslo.podpowiedz}. Ściemniaj, że wiesz!` : "Nie mów hasła wprost, bo impostor słucha.",
        ...(guzik ? { guzik } : {}), ...(drugi ? { drugi } : {}), ...(sekundy ? { sekundy } : {}),
      });
    }

    function nowaRunda() {
      runda++; zmian = 0; dogrywka = false;
      imp = losujImpostora(bylImpostorem);
      bylImpostorem[imp]++;
      kolej = kolejnosc(n, imp);
      rozdaj();
    }

    function rozdaj() {
      haslo = losujHaslo(byly, runda > 1 || zmian ? haslo?.dzial : "");
      byly.add(haslo.haslo);
      zapisz(byly);
      wejdz("karta", CZAS.karta);
      pokazKarty();
      sc.gracze.forEach((_, i) => karta(i, "Twoja tajna karta", "Kumam 👍", zmian < MAX_ZMIAN ? "Nie znam, dawaj inne" : undefined));
    }
    const pokazKarty = () => pokaz(glowa("karty rozdane"), h("h1", "", "Sprawdźcie hasło na telefonie"), h("p", "", "Jedna osoba go nie zna. Trzymaj kartę palcem i zasłaniaj ręką, a nie pokazuj, kurwa, sąsiadowi."), kafle((i) => odp.has(i), "👀"), zegar);

    function startSlow() { tura = 0; nastepneSlowo(); }

    function nastepneSlowo() {
      const ile = dogrywka ? n : n * okrazen;
      while (tura < ile && !sc.gracze[kolej[tura % n]].online) tura++;
      if (tura >= ile) return dogrywka ? glosowanie() : dyskusja();
      const kto = kolej[tura % n];
      wejdz("slowa", CZAS.slowo);
      const k = h("div", "kto", imie(kto));
      k.style.color = sc.gracze[kto].kolor;
      pokaz(glowa(dogrywka ? "dogrywka" : `kółko ${Math.floor(tura / n) + 1}/${okrazen}`), k, h("h1", "", "mówi JEDNO słowo pasujące do hasła"), h("p", "", "Za oczywiste: impostor się domyśli. Za dziwne: wezmą cię za impostora."), zegar);
      ton(660, 0.12, { glosno: 0.06 });
      sc.gracze.forEach((_, i) => (i === kto ? karta(i, "Twoja kolej! Powiedz jedno słowo na głos", "Powiedziane ✅", undefined, CZAS.slowo) : karta(i, `Mówi ${sc.gracze[kto].imie}. Słuchaj uważnie`)));
    }

    function dyskusja() {
      wejdz("dyskusja", CZAS.dyskusja);
      pokazDyskusje();
      sc.gracze.forEach((_, i) => karta(i, "Kłóćcie się, kto ściemnia", "Dawaj głosowanie 🗳️"));
    }
    const pokazDyskusje = () => pokaz(glowa("dyskusja"), h("h1", "", "Kto tu, kurwa, ściemnia?"), h("p", "", "Kłóćcie się na głos. Jak większość kliknie, głosujemy od razu."), kafle((i) => odp.has(i), "🗣️"), zegar);

    function glosowanie() {
      wejdz("glos", CZAS.glos);
      glosy.clear();
      pokazGlosy();
      sc.gracze.forEach((g, i) => sc.widok(g.pid, { w: "wybor", id: id(), tytul: "Kto jest impostorem?", sekundy: CZAS.glos, opcje: sc.gracze.flatMap((_, j) => (j === i ? [] : [{ id: String(j), tekst: imie(j) }])) }));
    }
    const pokazGlosy = () => pokaz(glowa("głosowanie"), h("h1", "", "Kto jest impostorem?"), h("p", "", "Głosujecie po cichu na telefonach. Wynik zobaczą wszyscy naraz."), kafle((i) => glosy.has(i), "🤔"), zegar);

    function policzGlosy() {
      const kto = wskazany(n, glosy);
      if (kto === null && !dogrywka) { // remis: jeszcze jedno kółko i drugie głosowanie
        dogrywka = true;
        return startSlow();
      }
      if (kto !== imp) return wynik(false, false, kto);
      opcje = opcjeZgadywania(haslo);
      wejdz("zgaduj", CZAS.zgaduj);
      pokaz(glowa("ostatnia szansa"), h("h1", "", `Mamy cię! ${imie(imp)} to impostor`), h("p", "", "Jak teraz trafi hasło, i tak ratuje dupę. Siedźcie cicho!"), h("div", "odpowiedzi", ...opcje.map((o) => h("span", "", o))), zegar);
      ton(300, 0.5, { doHz: 120, typ: "sawtooth", glosno: 0.12 });
      sc.gracze.forEach((g, i) => sc.widok(g.pid, i === imp
        ? { w: "wybor", id: id(), tytul: "Wpadłeś! Jakie było hasło?", sekundy: CZAS.zgaduj, opcje: opcje.map((o, k) => ({ id: String(k), tekst: o })) }
        : { w: "czekaj", tytul: "Impostor zgaduje hasło", tekst: "Ani słowa i żadnych min" }));
    }

    function wynik(zlapany: boolean, zgadl: boolean, kto: number | null) {
      const zdobyte = punktyRundy(n, imp, zlapany, zgadl, glosy);
      zdobyte.forEach((p, i) => { punkty[i] += p; });
      const pija = zlapany && !zgadl ? [imp] : online().filter((i) => i !== imp);
      wejdz("wynik", CZAS.wynik);
      pokaz(glowa("wynik"), h("h1", "", zlapany ? (zgadl ? `${imie(imp)} wpadł, ale zgadł hasło!` : `${imie(imp)} wpadł jak śliwka w gówno`) : `Impostor to ${imie(imp)} i was, kurwa, wydymał`),
        h("div", "kto", `Hasło: ${haslo.haslo}`),
        h("p", "", [`Podpowiedź impostora: ${haslo.podpowiedz}`, zlapany ? "" : kto === null ? "Remis w głosach, więc impostor ucieka" : `Wskazaliście: ${imie(kto)}`, ...[...glosy].map(([a, b]) => `${imie(a)} → ${imie(b)}`)].filter(Boolean).join("   ·   ")),
        h("div", "odpowiedzi", ...sc.gracze.map((_, i) => h("span", zdobyte[i] ? "ok" : "", `${imie(i)} +${zdobyte[i]}`))),
        pija.length ? h("div", "pije", `🍺 ${pija.map(imie).join(", ")}`) : null);
      (pija.includes(imp) ? [523, 659, 784] : [392, 330, 262]).forEach((f, i) => ton(f, 0.2, { glosno: 0.1, za: i * 0.15 }));
      sc.wszyscy({ w: "wybor", id: id(), tytul: `Hasło: ${haslo.haslo}`, opcje: [{ id: "dalej", tekst: runda < RUND ? "Następna runda ▶" : "Koniec gry ▶" }] });
    }

    const dalej = () => (runda < RUND ? nowaRunda() : sc.koniec(punkty));
    const wiekszosc = () => [...odp.keys()].filter((i) => sc.gracze[i].online).length * 2 > online().length;
    const komplet = (m: { has(i: number): boolean }) => online().every((i) => m.has(i));

    function koniecCzasu() {
      if (faza === "malo") sc.koniec(punkty);
      else if (faza === "karta") startSlow();
      else if (faza === "slowa") { tura++; nastepneSlowo(); }
      else if (faza === "dyskusja") glosowanie();
      else if (faza === "glos") policzGlosy();
      else if (faza === "zgaduj") wynik(true, false, imp);
      else dalej();
    }

    if (n < 3) {
      zostalo = 6;
      sc.ekran.replaceChildren(h("div", "quiz", h("h1", "", "Impostor jest od 3 osób"), h("p", "", "We dwójkę to trochę, kurwa, widać, kto ściemnia. Zawołajcie kogoś.")));
      sc.wszyscy({ w: "czekaj", tytul: "Za mało ludzi", tekst: "Potrzeba co najmniej trzech" });
    } else nowaRunda();

    return {
      wejscie(i, m) {
        if (m.t !== "wybor" || m.id !== id()) return;
        if (faza === "karta") {
          if (m.opcja === "drugi" && zmian < MAX_ZMIAN && !odp.has(i)) { zmian++; return rozdaj(); }
          if (m.opcja !== "ok") return;
          odp.set(i, "ok");
          if (komplet(odp)) startSlow(); else pokazKarty();
        } else if (faza === "slowa") {
          if (i === kolej[tura % n]) { tura++; nastepneSlowo(); }
        } else if (faza === "dyskusja") {
          odp.set(i, "ok");
          if (wiekszosc()) glosowanie(); else pokazDyskusje();
        } else if (faza === "glos") {
          const na = Number(m.opcja);
          if (glosy.has(i) || na === i || !Number.isInteger(na) || na < 0 || na >= n) return;
          glosy.set(i, na);
          if (komplet(glosy)) policzGlosy(); else pokazGlosy();
        } else if (faza === "zgaduj") {
          if (i === imp && opcje[Number(m.opcja)]) wynik(true, opcje[Number(m.opcja)] === haslo.haslo, imp);
        } else if (faza === "wynik" && m.opcja === "dalej" && zostalo < CZAS.wynik - 2) dalej(); // dwie sekundy, żeby każdy zdążył zobaczyć wynik
      },
      klatka(dt) {
        const czekamyNa = faza === "slowa" ? kolej[tura % n] : faza === "zgaduj" ? imp : -1;
        odCichej = czekamyNa >= 0 && !sc.gracze[czekamyNa].online ? odCichej + dt : 0;
        zostalo -= dt;
        zegar.textContent = String(Math.max(0, Math.ceil(zostalo)));
        if (zostalo <= 0 || odCichej > 8) koniecCzasu();
      },
      stop() {},
    };
  },
};
