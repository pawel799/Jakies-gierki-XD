// Telefon: wejście do pokoju i ekrany, o które prosi telewizor.
import "../stare.ts";
import type { DoPada, OdPada, Przycisk, Rysunek, Widok } from "../protokol.ts";
import { AWATARY, TUSZE } from "../protokol.ts";
import { h, namaluj, nieGasnij, polacz, przycisk } from "../wspolne.ts";

const pad = document.getElementById("pad")!;
const q = new URLSearchParams(location.search);
// ?gracz=2 pozwala testować kilku graczy w jednej przeglądarce.
const klucz = `gracz${q.get("gracz") ?? ""}`;
const zapis = JSON.parse(localStorage.getItem(klucz) ?? "null") as { pid: string; imie: string; awatar: string } | null;
const ja = zapis ?? { pid: Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join(""), imie: "", awatar: AWATARY[Math.floor(Math.random() * AWATARY.length)] };

let wyslij: (m: OdPada) => void = () => {};
let sprzataj: () => void = () => {};
let pokazane = "";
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
      else if (m.t === "pelno") pokaz(h("div", "czekaj", h("h1", "", "Komplet"), h("p", "", "Gra już czterech graczy.")));
      else widok(m);
    },
  });
}

function widok({ widok: w, kolor, szef, wGrze }: Extract<DoPada, { t: "widok" }>) {
  document.body.style.setProperty("--k", kolor);
  // Ten sam widok drugi raz (np. po zerwaniu sieci) nie może skasować rysunku ani tekstu w trakcie.
  const odcisk = JSON.stringify({ ...w, sekundy: 0, szef, wGrze });
  // Telewizor pokazuje to samo drugi raz, czyli mógł nie dostać odpowiedzi. Powtórki sam ignoruje. Menu nie: wybór uruchomiłby grę ponownie.
  const ponow = () => { if (odpowiedz && odpowiedz.id !== "menu") wyslij(odpowiedz); };
  if (odcisk === pokazane) return ponow();
  const { szef: _, ...stare } = pokazane ? JSON.parse(pokazane) : { szef: false };
  const { szef: __, ...nowe } = JSON.parse(odcisk);
  if (pokazane && (w.w === "rysuj" || w.w === "tekst" || w.w === "zgadnij") && JSON.stringify(stare) === JSON.stringify(nowe)) return ponow();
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
    e.append(h("div", "stery", h("div", "strona", guzik("lewo", "◀"), guzik("prawo", "▶")), h("div", "strona", ...(w.b ? [guzik("b", w.b)] : []), guzik("a", w.a))));
  },

  tekst(w, e) {
    const pole = h("textarea") as HTMLTextAreaElement;
    pole.maxLength = 120;
    pole.setAttribute("aria-label", w.tytul);
    const poslij = () => { odpowiedzNa({ t: "tekst", id: w.id, tekst: pole.value }); wyslane(e); };
    e.append(h("h1", "", w.tytul), licznik(w.sekundy, poslij), pole, przycisk("Gotowe", "duzy", () => { if (pole.value.trim()) poslij(); else pole.focus(); }));
  },

  zgadnij(w, e) {
    const c = h("canvas", "kartka mala") as HTMLCanvasElement;
    c.width = c.height = 700;
    namaluj(c.getContext("2d")!, 700, w.rysunek);
    e.append(c);
    RYSUJ.tekst({ ...w, w: "tekst" }, e);
  },

  rysuj(w, e) {
    const c = h("canvas", "kartka") as HTMLCanvasElement;
    c.width = c.height = 1000;
    const g = c.getContext("2d")!;
    const r: Rysunek = [];
    let k = TUSZE[0];
    let grubosc = 12;
    const maluj = () => namaluj(g, 1000, r);
    const punkt = (ev: PointerEvent) => { const b = c.getBoundingClientRect(); return [Math.round(((ev.clientX - b.left) / b.width) * 1000), Math.round(((ev.clientY - b.top) / b.height) * 1000)]; };
    let palec = -1;
    c.onpointerdown = (ev) => { if (palec >= 0) return; palec = ev.pointerId; c.setPointerCapture(palec); r.push({ k, g: grubosc, p: punkt(ev) }); maluj(); };
    c.onpointermove = (ev) => {
      if (ev.pointerId !== palec) return;
      const p = r[r.length - 1].p;
      const [x, y] = punkt(ev);
      if (Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < 4) return;
      p.push(x, y);
      maluj();
    };
    c.onpointerup = c.onpointercancel = (ev) => { if (ev.pointerId === palec) palec = -1; };
    const kolory = TUSZE.map((t) => { const b = przycisk("", t === k ? "tusz wybrany" : "tusz", () => { k = t; kolory.forEach((x) => x.classList.toggle("wybrany", x === b)); }); b.style.background = t; b.ariaLabel = `Kolor ${t}`; return b; });
    const gruby = przycisk("Cienko", "maly", () => { grubosc = grubosc === 12 ? 45 : 12; gruby.textContent = grubosc === 12 ? "Cienko" : "Grubo"; });
    const poslij = () => { odpowiedzNa({ t: "rysunek", id: w.id, rysunek: r }); wyslane(e); };
    maluj();
    e.append(h("h1", "", w.tytul), licznik(w.sekundy, poslij), c, h("div", "tusze", ...kolory),
      h("div", "rzad", gruby, przycisk("Cofnij", "maly", () => { palec = -1; r.pop(); maluj(); }), przycisk("Gotowe", "duzy", poslij)));
  },
};

nieGasnij();

const k = (q.get("k") ?? "").toUpperCase();
if (zapis?.imie && /^[A-Z]{4}$/.test(k) && sessionStorage.getItem("w") === k) dolacz(k);
else formularz();
window.addEventListener("pagehide", () => { const x = new URLSearchParams(location.search).get("k"); if (x) sessionStorage.setItem("w", x); });
