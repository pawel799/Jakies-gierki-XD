// Telewizor: pokój, menu, start gier i wyniki.
import "../stare.ts";
import QRCode from "qrcode";
import type { DoPada, DoTv, Gracz, Przycisk, Widok } from "../protokol.ts";
import { KOLORY, sprawdz } from "../protokol.ts";
import { h, nieGasnij, polacz, przycisk } from "../wspolne.ts";
import { odblokujDzwiek } from "../dzwiek.ts";
import type { Gra } from "../gry/gra.ts";
import { GRY } from "../gry/lista.ts";
import { nastawZegar, tykaj } from "./sylwester.ts";

const ekran = document.getElementById("ekran")!;
const gracze: Gracz[] = [];
const widoki = new Map<string, { w: Widok; do?: number; guziki?: Map<Przycisk, string> }>();
let wyslij: (m: unknown) => void = () => {};
let qr = "";
let adres = "";
let kod = "";
let gra: { g: Gra; sklad: string[] } | null = null;
let wyniki: { nazwa: string; punkty: Map<string, number> } | null = null;

const szef = () => (gracze.find((g) => g.online) ?? gracze[0])?.pid;

function poslij(pid: string) {
  const v = widoki.get(pid);
  const g = gracze.find((x) => x.pid === pid);
  if (!v || !g) return;
  // Po odświeżeniu telefonu licznik ma pokazać czas, który został, a nie pełny.
  const widok = v.do && "sekundy" in v.w ? { ...v.w, sekundy: Math.max(1, Math.round((v.do - Date.now()) / 1000)) } : v.w;
  const m: DoPada = { t: "widok", widok, kolor: g.kolor, szef: pid === szef(), wGrze: !!gra };
  wyslij({ do: pid, m });
  for (const [b, tekst] of v.guziki ?? []) wyslij({ do: pid, m: { t: "guzik", b, tekst } satisfies DoPada });
}

function guzik(pid: string, b: Przycisk, tekst: string) {
  const v = widoki.get(pid);
  if (!v || v.guziki?.get(b) === tekst) return;
  (v.guziki ??= new Map()).set(b, tekst);
  wyslij({ do: pid, m: { t: "guzik", b, tekst } satisfies DoPada });
}

function ustaw(pid: string, w: Widok) {
  widoki.set(pid, { w, do: "sekundy" in w && w.sekundy ? Date.now() + w.sekundy * 1000 : undefined });
  poslij(pid);
}

/** Dwa kliknięcia, bo punkty i skład przepadają. Telefony dostają znać, żeby nie wisiały w starym pokoju. */
function nowyPokoj() {
  let pewny = false;
  const b = przycisk("🔄 Nowy pokój", "nowy", () => {
    if (!pewny) {
      pewny = true;
      b.textContent = "Na pewno? Punkty przepadną";
      setTimeout(() => { pewny = false; b.textContent = "🔄 Nowy pokój"; }, 3000);
      return;
    }
    b.disabled = true;
    for (const g of gracze) wyslij({ do: g.pid, m: { t: "nowyPokoj" } satisfies DoPada });
    sessionStorage.removeItem("pokoj");
    sessionStorage.removeItem("gracze");
    setTimeout(() => location.reload(), 400); // chwila, żeby wiadomości wyszły
  });
  return b;
}

function menu() {
  sessionStorage.setItem("gracze", JSON.stringify(gracze)); // odświeżenie telewizora nie kasuje składu ani punktów
  const kafelki = GRY.map((g, i) => h("article", "kafelek", h("span", "nr", String(i + 1)), h("div", "ikona", g.ikona), h("h2", "", g.nazwa), h("p", "", g.opis)));
  const kto = [0, 1, 2, 3].map((i) => {
    const g = gracze[i];
    const e = h("div", g ? (g.online ? "gracz" : "gracz off") : "gracz pusty", h("span", "aw", g?.awatar ?? "＋"), h("b", "", g?.imie ?? "wolne"), g ? h("small", "", `${g.punkty} pkt`) : null);
    if (g) e.style.setProperty("--k", g.kolor);
    return e;
  });
  const obraz = h("img", "qr") as HTMLImageElement;
  obraz.src = qr;
  obraz.alt = "Kod QR do pokoju";
  const lokalnie = ["localhost", "127.0.0.1"].includes(location.hostname);
  const tabela = wyniki && h("div", "wyniki", h("b", "", `Wyniki: ${wyniki.nazwa}`), ...[...wyniki.punkty].sort((a, b) => b[1] - a[1]).map(([pid, p]) => {
    const g = gracze.find((x) => x.pid === pid);
    return h("span", "", `${g?.awatar ?? ""} ${g?.imie ?? "?"} +${p}`);
  }));
  const s = gracze.find((g) => g.pid === szef());
  ekran.replaceChildren(h("div", "menu",
    h("header", "", h("div", "", tykaj(h("h1", "odliczanie")), h("p", "", s ? `${s.awatar} ${s.imie} wybiera grę na telefonie` : "Zeskanuj kod i wchodź"), nowyPokoj()),
      h("div", "wejscie", h("div", "", h("small", "", lokalnie ? "Telefon nie otworzy localhost. Wejdź tu przez adres IP." : adres), h("strong", "kod", kod)), obraz)),
    tabela || null,
    h("section", "kafelki", ...kafelki),
    h("footer", "", ...kto)));
  for (const g of gracze) {
    ustaw(g.pid, g.pid === szef()
      ? { w: "wybor", id: "menu", tytul: "W co gramy?", opcje: GRY.map((x) => ({ id: x.id, tekst: `${x.ikona} ${x.nazwa}` })) }
      : { w: "czekaj", tytul: "Jesteś w grze", tekst: `${s?.imie} wybiera, w co gramy` });
  }
}

function start(id: string) {
  const opis = GRY.find((g) => g.id === id);
  const sklad = gracze.filter((g) => g.online);
  if (!opis || gra || !sklad.length) return;
  wyniki = null;
  const pole = h("div", "gra");
  ekran.replaceChildren(pole);
  const pids = sklad.map((g) => g.pid);
  const biezaca = { g: null as unknown as Gra, sklad: pids };
  gra = biezaca;
  biezaca.g = opis.start({
    gracze: sklad,
    ekran: pole,
    widok: (pid, w) => { if (gra === biezaca) ustaw(pid, w); },
    wszyscy: (w) => { if (gra === biezaca) for (const p of pids) ustaw(p, w); },
    guzik: (pid, b, tekst) => { if (gra === biezaca) guzik(pid, b, tekst); },
    koniec: (punkty) => {
      if (gra !== biezaca) return;
      wyniki = { nazwa: opis.nazwa, punkty: new Map(pids.map((p, i) => [p, punkty[i] ?? 0])) };
      sklad.forEach((g, i) => { g.punkty += punkty[i] ?? 0; });
      zamknij();
    },
  });
}

function zamknij() {
  gra?.g.stop();
  gra = null;
  menu();
}

/** Zerwany telefon nie wyśle puszczenia, więc bez tego auto jechałoby samo. */
function puscPrzyciski(pid: string) {
  const i = gra?.sklad.indexOf(pid) ?? -1;
  if (i >= 0) for (const b of ["lewo", "prawo", "a", "b", "c"] as const) gra!.g.wejscie(i, { t: "btn", b, wcisniety: false });
}

function odebrano(m: DoTv) {
  const g = gracze.find((x) => x.pid === m.pid);
  if (m.t === "wyszedl") {
    if (!g) return;
    g.online = false;
    if (!gra) return menu();
    puscPrzyciski(g.pid);
    for (const x of gracze) poslij(x.pid); // korona mogła przejść dalej
    return;
  }
  const a = sprawdz(m.m);
  if (!a) return;
  if (a.t === "wchodze") {
    if (g) Object.assign(g, { imie: a.imie, awatar: a.awatar, online: true });
    else {
      const wolny = gracze.findIndex((x) => !x.online);
      if (gracze.length < 4) gracze.push({ pid: m.pid, imie: a.imie, awatar: a.awatar, kolor: KOLORY.find((k) => !gracze.some((x) => x.kolor === k))!, online: true, punkty: 0 });
      else if (wolny >= 0 && !gra) gracze[wolny] = { pid: m.pid, imie: a.imie, awatar: a.awatar, kolor: gracze[wolny].kolor, online: true, punkty: 0 };
      else return wyslij({ do: m.pid, m: { t: "pelno" } satisfies DoPada });
    }
    if (!gra) return menu();
    puscPrzyciski(m.pid);
    if (!gra.sklad.includes(m.pid)) widoki.set(m.pid, { w: { w: "czekaj", tytul: "Trwa gra", tekst: "Wskakujesz w następnej" } });
    for (const x of gracze) poslij(x.pid);
    return;
  }
  if (!g) return;
  if (a.t === "menu") { if (gra && g.pid === szef()) zamknij(); return; }
  if (!gra) { if (a.t === "wybor" && a.id === "menu" && g.pid === szef()) start(a.opcja); return; }
  const i = gra.sklad.indexOf(g.pid);
  if (i >= 0) gra.g.wejscie(i, a);
}

let poprzednio = performance.now();
function petla(t: number) {
  const dt = Math.min(0.1, (t - poprzednio) / 1000);
  poprzednio = t;
  requestAnimationFrame(petla); // najpierw, żeby błąd w jednej klatce nie zatrzymał gry na dobre
  gra?.g.klatka?.(dt);
}

function blad(tekst: string) {
  const b = h("button", "duzy", "Nowy pokój");
  b.onclick = () => { sessionStorage.removeItem("pokoj"); location.reload(); };
  ekran.replaceChildren(h("div", "blad", h("h1", "", "Coś się zjebało"), h("p", "", tekst), b));
}

async function wejdz() {
  let p = JSON.parse(sessionStorage.getItem("pokoj") ?? "null") as { kod: string; klucz: string } | null;
  if (p && (await fetch(`/api/pokoj/${p.kod}`).then((r) => { nastawZegar(r); return r.json(); }))?.otwarty === false) p = null;
  if (p) gracze.push(...(JSON.parse(sessionStorage.getItem("gracze") ?? "[]") as Gracz[]).map((g) => ({ ...g, online: false })));
  else {
    const r = await fetch("/api/nowy", { method: "POST" });
    nastawZegar(r);
    if (!r.ok) throw new Error((await r.json().catch(() => null))?.blad ?? "Nie udało się otworzyć pokoju.");
    p = (await r.json()) as { kod: string; klucz: string };
    sessionStorage.setItem("pokoj", JSON.stringify(p));
  }
  kod = p.kod;
  adres = `${location.host}/pad`;
  qr = await QRCode.toDataURL(`${location.origin}/pad?k=${kod}`, { margin: 1, width: 360 });
  wyslij = polacz(`/api/pokoj/${kod}/ws?rola=tv&klucz=${p.klucz}`, {
    wiadomosc: odebrano,
    stan: (ok) => { document.body.classList.toggle("zerwane", !ok); if (ok) for (const g of gracze) poslij(g.pid); },
    koniec: blad,
  });
  nieGasnij();
  odblokujDzwiek((ok) => document.body.classList.toggle("cicho", !ok));
  menu();
  requestAnimationFrame(petla);
}
wejdz().catch((e) => blad(e instanceof Error ? e.message : String(e)));
