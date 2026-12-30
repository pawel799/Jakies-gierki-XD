import type { OpisGry } from "../gra.ts";
import { szum, ton } from "../../dzwiek.ts";
import { h, kartaDoGry, tasuj } from "../../wspolne.ts";
import type { Ruch, Stol } from "./zasady.ts";
import { majatek, najlepszy, nastepnyEtap, nazwaKarty, nazwaUkladu, nowyStol, POZYCZKA, pula, punktyPokera, rozdaj, ruchy, rusz } from "./zasady.ts";

const ROZDAN = 10, NA_RUCH = 45, NIEOBECNY = 6;
const ciemna = (nr: number) => (nr <= 3 ? 20 : nr <= 6 ? 40 : 100);
const los = (...t: string[]) => t[Math.floor(Math.random() * t.length)];

export const poker: OpisGry = {
  id: "poker", nazwa: "Poker", ikona: "🃏", opis: "Texas Hold'em na żetony. Krupier na telewizorze, karty na telefonie, blefujesz na żywo.",
  start(sc) {
    const n = sc.gracze.length, s: Stol = nowyStol(n);
    const imie = (i: number) => sc.gracze[i].imie;
    const ostatni = sc.gracze.map(() => ""); // co kto ostatnio zrobił
    let nr = 0, ruchNr = 0, zostalo = 0, pauza = 0, nieMa = 0, gada = "Siadajcie. Każdy dostaje tysiaka, oddajecie wątrobą.", koniec = false;
    const zegar = h("b", "zegar");

    function widokStolu() {
      const wyplacone = s.etap === "koniec" && s.wyplaty.length > 0;
      const wygrani = new Set(wyplacone ? s.wyplaty.filter((w) => !w.zwrot).flatMap((w) => w.kto) : []);
      const w = [...wygrani][0], uklad = wyplacone && s.pokazane && w !== undefined ? new Set(najlepszy([...s.gracze[w].karty, ...s.wspolne]).z) : null;
      const stol = Array.from({ length: 5 }, (_, i) => (s.wspolne[i] === undefined ? h("div", "kg pusta") : kartaDoGry(nazwaKarty(s.wspolne[i]), uklad ? (uklad.has(s.wspolne[i]) ? "swieci" : "blada") : "")));
      const miejsca = s.gracze.map((g, i) => {
        const odkryte = wyplacone && s.pokazane && !g.spasowal;
        const e = h("div", `miejsce${s.tura === i ? " tura" : ""}${g.spasowal ? " pas" : ""}${wygrani.has(i) ? " wygral" : ""}`,
          h("div", "reka", ...g.karty.map((k) => (odkryte ? kartaDoGry(nazwaKarty(k), uklad && wygrani.has(i) && uklad.has(k) ? "swieci" : "") : h("div", "kg tyl")))),
          h("strong", "", `${sc.gracze[i].awatar} ${imie(i)}${s.krupier === i ? " 🔘" : ""}`),
          h("span", "kasa", `💰 ${g.kasa}${g.dlug ? ` (dług ${g.dlug})` : ""}`),
          h("span", "ruch", odkryte ? nazwaUkladu(najlepszy([...g.karty, ...s.wspolne]).sila) : g.spasowal ? "pas" : g.karty.length && !g.kasa && !wyplacone ? "WSZYSTKO!" : ostatni[i] || " "),
          h("span", "zaklad", g.wstawil && !wyplacone ? `🪙 ${g.wstawil}` : " "));
        e.style.setProperty("--k", sc.gracze[i].kolor);
        return e;
      });
      sc.ekran.replaceChildren(h("div", "kasyno",
        h("div", "gora", h("div", "krupier", "🤵"), h("div", "dymek", gada), h("div", "infop", h("span", "", `Rozdanie ${Math.max(1, nr)}/${ROZDAN}`), h("span", "", `Ciemne ${s.ciemna / 2}/${s.ciemna}`), zegar)),
        h("div", "stol", h("div", "wspolne", ...stol), h("div", "pula", `Pula: ${pula(s)}`)),
        h("div", "miejsca", ...miejsca)));
    }

    function telefony() {
      ruchNr++;
      s.gracze.forEach((g, i) => {
        const moj = s.tura === i, o = ruchy(s, i);
        sc.widok(sc.gracze[i].pid, {
          w: "poker", id: `k${ruchNr}`, karty: g.karty.map(nazwaKarty), uklad: g.karty.length ? nazwaUkladu(najlepszy([...g.karty, ...s.wspolne]).sila) : "", wspolne: s.wspolne.map(nazwaKarty),
          kasa: g.kasa, wstawil: g.wstawil, pula: pula(s), ruch: moj ? { doplata: o.doSprawdzenia, min: o.min, max: o.max, podbic: o.mozePodbic, stawka: s.stawka } : null,
          info: s.etap === "koniec" ? gada : g.spasowal ? "Spasowane. Patrz, jak inni przegrywają" : moj ? "Twój ruch!" : s.tura >= 0 ? `Myśli ${imie(s.tura)}…` : "Krupier wykłada karty",
          ...(moj ? { sekundy: NA_RUCH } : {}),
        });
      });
    }

    function odswiez() {
      if (s.etap === "koniec" && s.wyplaty.length) rozliczone();
      zostalo = NA_RUCH;
      nieMa = 0;
      pauza = s.tura >= 0 ? 0 : s.etap === "koniec" ? (s.pokazane ? 11 : 5) : 1.8;
      zegar.textContent = "";
      widokStolu();
      telefony();
      if (s.tura >= 0) ton(740, 0.1, { glosno: 0.05 });
    }

    function rozliczone() {
      const glowne = s.wyplaty.filter((w) => !w.zwrot);
      gada = glowne.map((w) => `${w.kto.map(imie).join(" i ")} ${w.kto.length > 1 ? "dzielą" : "zgarnia"} ${w.ile}`).join(", ");
      const kto = glowne.at(-1)?.kto[0];
      if (s.pokazane && glowne[0]) gada += `. ${nazwaUkladu(najlepszy([...s.gracze[glowne[0].kto[0]].karty, ...s.wspolne]).sila)}!`;
      else if (kto !== undefined) gada += los(". Reszta zesrana.", ". Blef? Nie dowiecie się.", ". Karty zostają w tajemnicy.");
      [523, 659, 784, 1047].forEach((f, i) => ton(f, 0.15, { glosno: 0.1, za: i * 0.09 }));
    }

    function noweRozdanie() {
      if (nr >= ROZDAN) {
        if (koniec) return sc.koniec(punktyPokera(s));
        koniec = true;
        const kol = s.gracze.map((_, i) => i).sort((a, b) => majatek(s.gracze[b]) - majatek(s.gracze[a]));
        sc.ekran.replaceChildren(h("div", "quiz", h("div", "dzial", "Kasyno zamknięte"), h("h1", "", `${sc.gracze[kol[0]].awatar} ${imie(kol[0])} rozbija bank!`),
          h("div", "odpowiedzi", ...kol.map((i, k) => h("span", k ? "" : "ok", `${k + 1}. ${sc.gracze[i].awatar} ${imie(i)}: ${majatek(s.gracze[i])}`))), h("div", "pije", `🍺 ${imie(kol[kol.length - 1])} stawia kolejkę`)));
        sc.wszyscy({ w: "czekaj", tytul: "Koniec gry", tekst: "Rachunek na telewizorze" });
        pauza = 8;
        return;
      }
      nr++;
      ostatni.fill("");
      const biedni = rozdaj(s, tasuj(Array.from({ length: 52 }, (_, i) => i)), ciemna(nr));
      gada = biedni.length ? `${biedni.map(imie).join(" i ")}: chwilówka ${POZYCZKA}. Za to jeden kieliszek!` : nr > 1 && ciemna(nr) !== ciemna(nr - 1) ? `Podnoszę ciemne na ${s.ciemna / 2}/${s.ciemna}.` : los("Karty rozdane. Bez płaczu.", "Nowe rozdanie. Kto blefuje, ten nie śpi.", "Patrzcie w karty, a nie w cycki.", "Rozdane. Miny pokerowe poproszę.");
      for (let i = 0; i < 4; i++) setTimeout(() => szum(0.06, 0.2, 4000), i * 90);
      odswiez();
    }

    function wykonaj(i: number, ruch: Ruch, sam = false) {
      const przed = ruchy(s, i), bylo = s.stawka;
      if (!rusz(s, i, ruch)) return;
      const g = s.gracze[i], all = !g.kasa && !g.spasowal && ruch.r !== "pas" && (przed.doSprawdzenia > 0 || ruch.r === "podbij");
      ostatni[i] = ruch.r === "pas" ? "pas" : ruch.r === "podbij" ? `${bylo ? "podbija do" : "stawia"} ${ruch.do}` : przed.doSprawdzenia ? `sprawdza ${przed.doSprawdzenia}` : "czeka";
      gada = `${imie(i)} ${ruch.r === "pas" ? "pasuje" : ostatni[i]}${all ? ". Wszystko na stół, kurwa!" : ruch.r === "pas" && sam ? ", bo zasnął telefon" : "."}`;
      if (ruch.r === "pas") ton(300, 0.2, { doHz: 180, glosno: 0.08 });
      else if (all || przed.doSprawdzenia || ruch.r === "podbij") for (let k = 0; k < (all ? 5 : 2); k++) ton(2200 + k * 150, 0.05, { typ: "triangle", glosno: 0.12, za: k * 0.06 });
      else ton(160, 0.08, { typ: "sine", glosno: 0.3 });
      odswiez();
    }
    const automat = (i: number) => wykonaj(i, { r: ruchy(s, i).doSprawdzenia ? "pas" : "sprawdz" }, true);

    if (n < 2) {
      pauza = 6; nr = ROZDAN; koniec = true;
      sc.ekran.replaceChildren(h("div", "quiz", h("h1", "", "Poker w pojedynkę to pasjans"), h("p", "", "Potrzeba co najmniej dwóch osób.")));
      sc.wszyscy({ w: "czekaj", tytul: "Za mało ludzi", tekst: "Zawołaj kogoś" });
    } else noweRozdanie();

    return {
      wejscie(i, m) {
        if (m.t !== "wybor" || m.id !== `k${ruchNr}` || i !== s.tura) return;
        const [r, ile] = m.opcja.split(":");
        if (r === "pas" || r === "sprawdz") wykonaj(i, { r });
        else if (r === "podbij") wykonaj(i, { r, do: Number(ile) });
      },
      klatka(dt) {
        if (s.tura >= 0) {
          zostalo -= dt;
          nieMa = sc.gracze[s.tura].online ? 0 : nieMa + dt;
          zegar.textContent = `⏱ ${Math.max(0, Math.ceil(zostalo))}`;
          if (zostalo <= -1 || nieMa > NIEOBECNY) automat(s.tura);
          return;
        }
        if ((pauza -= dt) > 0) return;
        if (s.etap === "koniec") return n < 2 ? sc.koniec([0]) : noweRozdanie();
        nastepnyEtap(s);
        if (s.tura >= 0 || !s.wyplaty.length) { gada = { przed: "", flop: "Flop: trzy karty na stół.", turn: "Turn: czwarta karta.", river: "River: ostatnia karta. Teraz albo nigdy." }[s.etap as "flop"]; ostatni.fill(""); szum(0.08, 0.3, 4000); }
        odswiez();
      },
      stop() {},
    };
  },
};
