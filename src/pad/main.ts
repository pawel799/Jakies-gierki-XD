// Telefon: wejście do pokoju i ekrany, o które prosi telewizor.
import "../stare.ts";
import type { DoPada, OdPada, Przycisk, Widok } from "../protokol.ts";
import { AWATARY } from "../protokol.ts";
import { h, kartaDoGry, nieGasnij, polacz, przycisk } from "../wspolne.ts";

const pad = document.getElementById("pad")!;
const q = new URLSearchParams(location.search);
// ?gracz=2 pozwala testować kilku graczy w jednej przeglądarce.
const klucz = `gracz${q.get("gracz") ?? ""}`;
const zapis = JSON.parse(localStorage.getItem(klucz) ?? "null") as { pid: string; imie: string; awatar: string } | null;
const ja = zapis ?? { pid: Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join(""), imie: "", awatar: AWATARY[Math.floor(Math.random() * AWATARY.length)] };

let wyslij: (m: OdPada) => void = () => {};
let sprzataj: () => void = () => {};
let pokazane = "";
let zakryte = false; // karty w pokerze
const trzymane = new Set<Przycisk>(); // guziki pada pod palcem
let odpowiedz: Extract<OdPada, { id: string }> | null = null; // ostatnia odpowiedź na to, co jest teraz na ekranie

/** Odpowiedź wysłana w martwe gniazdo przepada, więc pamiętamy ją do następnego widoku. */
function odpowiedzNa(m: Extract<OdPada, { id: string }>) { odpowiedz = m; wyslij(m); }

function pokaz(...e: HTMLElement[]) {
  sprzataj();
  sprzataj = () => {};
  pad.replaceChildren(...e);
}

function formularz(info = "") {
  pokazane = "";
  const kod = h("input", "kodpole") as HTMLInputElement;
  Object.assign(kod, { value: (q.get("k") ?? "").toUpperCase(), maxLength: 4, placeholder: "KOD", autocomplete: "off" });
  kod.setAttribute("aria-label", "Kod pokoju");
  const imie = h("input") as HTMLInputElement;
  Object.assign(imie, { value: ja.imie, maxLength: 12, placeholder: "Twoje imię", autocomplete: "off" });
  imie.setAttribute("aria-label", "Imię");
  const aw = AWATARY.map((a) => {
    const b = przycisk(a, a === ja.awatar ? "aw wybrany" : "aw", () => { ja.awatar = a; aw.forEach((x) => x.classList.toggle("wybrany", x === b)); });
    return b;
  });
  const blad = h("p", "info", info);
  const form = h("form", "wejdz", h("h1", "", "Jakieś gierki XD"), kod, imie, h("div", "awatary", ...aw), blad, h("button", "duzy", "Wchodzę")) as HTMLFormElement;
  aw.forEach((b) => { b.type = "button"; });
  form.onsubmit = (e) => {
    e.preventDefault();
    const k = kod.value.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(k)) { blad.textContent = "Kod to 4 litery z telewizora."; return; }
    if (!imie.value.trim()) { blad.textContent = "Wpisz imię."; return; }
    ja.imie = imie.value.trim();
    localStorage.setItem(klucz, JSON.stringify(ja));
    q.set("k", k);
    history.replaceState(null, "", `?${q}`);
    dolacz(k);
  };
  pokaz(form);
}

function dolacz(kod: string) {
  pokaz(h("div", "czekaj", h("h1", "", "Łączę…")));
  const wejdz = () => {
    wyslij({ t: "wchodze", imie: ja.imie, awatar: ja.awatar });
    for (const b of trzymane) wyslij({ t: "btn", b, wcisniety: true }); // telewizor po powrocie puszcza wszystko, a palec dalej trzyma gaz
  };
  wyslij = polacz(`/api/pokoj/${kod}/ws?rola=pad&pid=${ja.pid}`, {
    stan: (ok) => document.body.classList.toggle("zerwane", !ok),
    koniec: (powod) => formularz(powod),
    wiadomosc: (m: DoPada) => {
      if (m.t === "tv") { document.body.classList.toggle("zerwane", !m.jest); if (m.jest) wejdz(); }
      else if (m.t === "guzik") { const g = pad.querySelector(`.guzik.${m.b}`); if (g) g.textContent = m.tekst; }
      else if (m.t === "nowyPokoj") {
        q.delete("k");
        history.replaceState(null, "", `?${q}`); // bez starego kodu, żeby telefon nie wrócił do pustego pokoju
        sessionStorage.setItem("info", "Telewizor ma nowy pokój. Zeskanuj QR albo wpisz nowy kod.");
        location.reload();
      } else if (m.t === "pelno") pokaz(h("div", "czekaj", h("h1", "", "Komplet"), h("p", "", "Gra już czterech graczy.")));
      else widok(m);
    },
  });
}

function widok({ widok: w, kolor, szef, wGrze }: Extract<DoPada, { t: "widok" }>) {
  document.body.style.setProperty("--k", kolor);
  // Ten sam widok drugi raz (np. po zerwaniu sieci) nie może zabrać guzika spod palca.
  const odcisk = JSON.stringify({ ...w, sekundy: 0, szef, wGrze });
  // Telewizor pokazuje to samo drugi raz, czyli mógł nie dostać odpowiedzi. Powtórki sam ignoruje. Menu nie: wybór uruchomiłby grę ponownie.
  const ponow = () => { if (odpowiedz && odpowiedz.id !== "menu") wyslij(odpowiedz); };
  if (odcisk === pokazane) return ponow();
  pokazane = odcisk;
  odpowiedz = null;
  const wyjscie = szef && wGrze ? domenu() : null;
  pokaz(h("div", `widok ${w.w}`, h("div", "pasek", h("span", "", `${ja.awatar} ${ja.imie}`), wyjscie)));
  RYSUJ[w.w](w as never, pad.firstElementChild as HTMLElement);
}

/** Dwa stuknięcia, żeby nie wyjść z gry przypadkiem. */
function domenu() {
  let pewny = false;
  const b = przycisk("↩ Menu", "maly", () => {
    if (pewny) return wyslij({ t: "menu" });
    pewny = true;
    b.textContent = "Na pewno?";
    setTimeout(() => { pewny = false; b.textContent = "↩ Menu"; }, 2500);
  });
  return b;
}

function licznik(sekundy: number, koniec: () => void) {
  const e = h("span", "licznik", String(sekundy));
  const do_ = Date.now() + sekundy * 1000;
  const z = setInterval(() => {
    const s = Math.max(0, Math.ceil((do_ - Date.now()) / 1000));
    e.textContent = String(s);
    e.classList.toggle("pilne", s <= 5);
    if (!s) { clearInterval(z); koniec(); }
  }, 250);
  const poprzednie = sprzataj;
  sprzataj = () => { clearInterval(z); poprzednie(); };
  return e;
}

const wyslane = (e: HTMLElement) => { sprzataj(); sprzataj = () => {}; e.replaceChildren(h("h1", "", "Poszło! 👌"), h("p", "", "Patrz na telewizor")); e.className = "widok czekaj"; };

const RYSUJ: { [K in Widok["w"]]: (w: Extract<Widok, { w: K }>, e: HTMLElement) => void } = {
  czekaj(w, e) { e.append(h("h1", "", w.tytul), h("p", "", w.tekst ?? "")); },

  wybor(w, e) {
    e.append(h("h1", "", w.tytul));
    if (w.sekundy) e.append(licznik(w.sekundy, () => {}));
    e.append(h("div", "opcje", ...w.opcje.map((o) => przycisk(o.tekst, "opcja", () => { odpowiedzNa({ t: "wybor", id: w.id, opcja: o.id }); if (w.id !== "menu") wyslane(e); }))));
  },

  pad(w, e) {
    const guzik = (b: Przycisk, tekst: string) => {
      const x = h("button", `guzik ${b}`, tekst);
      let on = false;
      const ustaw = (d: boolean) => { if (d === on) return; on = d; if (d) trzymane.add(b); else trzymane.delete(b); x.classList.toggle("on", d); wyslij({ t: "btn", b, wcisniety: d }); if (d) navigator.vibrate?.(12); };
      x.onpointerdown = (ev) => { x.setPointerCapture(ev.pointerId); ustaw(true); };
      x.onpointerup = x.onpointercancel = x.onlostpointercapture = () => ustaw(false);
      x.oncontextmenu = (ev) => ev.preventDefault();
      // Pad znika spod palca (np. zmiana szefa), a usunięty guzik nie zgłosi puszczenia.
      const poprzednie = sprzataj;
      sprzataj = () => { ustaw(false); poprzednie(); };
      return x;
    };
    e.append(h("div", "stery", h("div", "strona", guzik("lewo", "◀"), guzik("prawo", "▶")), h("div", "strona", ...(w.b || w.c ? [h("div", "male", ...(w.c ? [guzik("c", w.c)] : []), ...(w.b ? [guzik("b", w.b)] : []))] : []), guzik("a", w.a))));
  },

  karta(w, e) {
    // Siedzicie obok siebie, więc hasło widać tylko, gdy trzymasz palec na karcie.
    const k = h("button", "tajna");
    const pokazHaslo = (tak: boolean) => { k.classList.toggle("on", tak); k.replaceChildren(...(tak ? [h("small", "", w.dzial), h("b", "", w.haslo), h("span", "", w.tekst)] : [h("b", "", "🤫"), h("span", "", "Przytrzymaj i zasłoń ręką")])); };
    k.onpointerdown = (ev) => { k.setPointerCapture(ev.pointerId); pokazHaslo(true); };
    k.onpointerup = k.onpointercancel = k.onlostpointercapture = () => pokazHaslo(false);
    k.oncontextmenu = (ev) => ev.preventDefault();
    pokazHaslo(false);
    e.append(h("h1", "", w.tytul), ...(w.sekundy ? [licznik(w.sekundy, () => {})] : []), k);
    const drugi = w.drugi ? przycisk(w.drugi, "maly", () => odpowiedzNa({ t: "wybor", id: w.id, opcja: "drugi" })) : null;
    if (w.guzik) { const b = przycisk(w.guzik, "duzy", () => { odpowiedzNa({ t: "wybor", id: w.id, opcja: "ok" }); b.disabled = true; b.textContent = "Poszło 👌"; drugi?.remove(); }); e.append(b); }
    if (drugi) e.append(drugi);
  },

  poker(w, e) {
    // Karty widać od razu, a stuknięcie je zakrywa. Telefon pamięta wybór do następnego stuknięcia.
    const reka = h("button", "rekap");
    const maluj = () => reka.replaceChildren(h("div", "", ...w.karty.map((k) => (zakryte ? h("div", "kg tyl") : kartaDoGry(k)))), h("small", "", zakryte ? "Stuknij, żeby odkryć" : `Masz: ${w.uklad}`));
    reka.onclick = () => { zakryte = !zakryte; maluj(); };
    maluj();
    const zrob = (opcja: string) => { odpowiedzNa({ t: "wybor", id: w.id, opcja }); akcje.replaceChildren(h("h1", "", "Poszło 👌")); };
    const akcje = h("div", "akcje"), r = w.ruch;
    if (r) {
      const rzad = h("div", "rzad", przycisk("Pas", "maly pasuj", () => zrob("pas")), przycisk(!r.doplata ? "Czekam" : r.doplata === w.kasa ? `Wchodzę za wszystko (${r.doplata})` : `Sprawdzam ${r.doplata}`, "duzy", () => zrob("sprawdz")));
      akcje.append(rzad);
      if (r.podbic) {
        let ile = r.min;
        const suwak = h("input", "suwak") as HTMLInputElement;
        Object.assign(suwak, { type: "range", min: "0", max: "100", value: "0" });
        suwak.setAttribute("aria-label", "Ile postawić");
        const b = przycisk("", "duzy podbij", () => zrob(`podbij:${ile}`));
        const ustaw = (x: number, zSuwaka = false) => {
          ile = Math.max(r.min, Math.min(r.max, x >= r.max ? r.max : Math.round(x / 10) * 10));
          b.textContent = ile === w.kasa + w.wstawil ? `Wszystko! (${ile})` : `${r.stawka ? "Podbijam do" : "Stawiam"} ${ile}`;
          if (!zSuwaka) suwak.value = String(r.max > r.min ? Math.round((ile - r.min) / (r.max - r.min) * 100) : 100);
        };
        suwak.oninput = () => ustaw(r.min + (r.max - r.min) * (Number(suwak.value) / 100) ** 1.6, true); // na początku drobniej
        const poSprawdzeniu = w.pula + r.doplata;
        akcje.append(h("div", "rzad", ...([["Min", r.min], ["½ puli", r.stawka + poSprawdzeniu / 2], ["Pula", r.stawka + poSprawdzeniu], ["Maks", r.max]] as const).map(([t, x]) => przycisk(t, "maly", () => ustaw(x)))), suwak, b);
        ustaw(r.min);
      }
      navigator.vibrate?.([60, 40, 60]);
    }
    const sciaga = h("details", "sciaga", h("summary", "", "Co bije co?"), h("ol", "", ...["Poker: pięć po kolei w jednym kolorze", "Kareta: cztery takie same", "Full: trójka i para", "Kolor: pięć w jednym kolorze", "Strit: pięć po kolei", "Trójka", "Dwie pary", "Para", "Wysoka karta"].map((x) => h("li", "", x))),
      h("p", "", "Składasz najlepszą piątkę ze swoich dwóch kart i pięciu ze stołu. Pas: odpuszczasz rozdanie. Sprawdzam: dorównujesz stawce. Podbijam: inni muszą dorównać albo spasować."));
    e.append(h("div", "stanp", h("b", "", `💰 ${w.kasa}`), h("span", "", `Pula ${w.pula}`), ...(w.wstawil ? [h("span", "", `Twoje 🪙 ${w.wstawil}`)] : []), ...(w.sekundy ? [licznik(w.sekundy, () => {})] : [])),
      reka, w.wspolne.length ? h("div", "stolp", ...w.wspolne.map((k) => kartaDoGry(k))) : "", h("h1", "", w.info), akcje, sciaga);
  },
};

nieGasnij();

const k = (q.get("k") ?? "").toUpperCase();
if (zapis?.imie && /^[A-Z]{4}$/.test(k) && sessionStorage.getItem("w") === k) dolacz(k);
else { formularz(sessionStorage.getItem("info") ?? ""); sessionStorage.removeItem("info"); }
window.addEventListener("pagehide", () => { const x = new URLSearchParams(location.search).get("k"); if (x) sessionStorage.setItem("w", x); });
