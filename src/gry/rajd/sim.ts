// Wyścig z lotu ptaka: auta mają prawdziwą pozycję, kąt i poślizg. Bez DOM, krok 1/60 s.
import type { Stery } from "../gra.ts";
import type { Tor } from "./trasy.ts";
import { KROK, modulo, naTorze, roznicaKatow, TRASY, zbudujTor } from "./trasy.ts";

export { TRASY };
const DT = 1 / 60;
export const OKRAZENIA = 3;
export const VMAX = 300, TURBO = 400;
export const R = 11; // promień auta
const POMOC = 0.45; // jaką część zakrętu auto bierze samo; resztę trzeba skręcić
const ZA_DALEKO = 80; // tyle za krawędzią drogi zgarnia cię laweta
export const START_PSOW = 11; // sekundy forów, zanim ruszy radiowóz

export type Item = "szampan" | "petarda" | "kukirin" | "bigos" | "passat" | "fotoradar";
export const ITEMY: Record<Item, { ikona: string; nazwa: string }> = {
  szampan: { ikona: "🍾", nazwa: "Szampan" }, // turbo
  petarda: { ikona: "🧨", nazwa: "Petarda" }, // leci prosto po drodze
  kukirin: { ikona: "🛴", nazwa: "Kukiriniarz" }, // sam goni auto przed tobą
  bigos: { ikona: "🥘", nazwa: "Bigos" }, // rozlany za tobą
  passat: { ikona: "🛡️", nazwa: "Pancerny" }, // nietykalny i taranuje
  fotoradar: { ikona: "📸", nazwa: "Fotoradar" }, // zwalnia wszystkich przed tobą
};

export interface Auto {
  x: number; y: number; vx: number; vy: number; kat: number; skret: number;
  droga: number; bok: number; najdalej: number; // postęp w próbkach toru, odległość od środka drogi
  item: Item | null; bylC: boolean;
  turbo: number; pancerz: number; bryk: number; tarcza: number; flesz: number; laweta: number; dziura: number;
  meta: number; zgarniety: boolean; odpada: number;
}
export interface Pocisk { typ: "petarda" | "kukirin"; droga: number; bok: number; kto: number; czas: number }
export interface Kaluza { x: number; y: number; r: number; typ: "dziura" | "lod" | "bigos"; czas: number }
export interface Skrzynka { x: number; y: number; nieMa: number }
export type Typ3 = "drzewo" | "choinka" | "balwan" | "smietnik" | "krasnal" | "altanka" | "latarnia" | "blok" | "chata" | "wiezowiec";
export interface Przeszkoda { x: number; y: number; r: number; typ: Typ3; kat: number; bryla: boolean }
export type Zdarzenie = "stluczka" | "skrzynka" | "turbo" | "rzut" | "bum" | "bigos" | "pancerz" | "flesz" | "laweta" | "zgarniety" | "meta";
export interface Wyscig {
  tor: Tor; szer: number; nr: number; auta: Auto[]; pociski: Pocisk[]; kaluze: Kaluza[]; skrzynki: Skrzynka[]; przeszkody: Przeszkoda[];
  psy: { droga: number; v: number }; czas: number; odMety: number; koniec: boolean; zdarzenia: Zdarzenie[]; los: () => number;
}

/** Na pewno nie na żadnym kawałku drogi? */
export function daleko(t: Tor, x: number, y: number, ile: number) {
  for (let i = 0; i < t.n; i += 2) if ((t.x[i] - x) ** 2 + (t.y[i] - y) ** 2 < ile * ile) return false;
  return true;
}

const CO_STOI: Record<string, { male: Typ3[]; duze: Typ3 }> = {
  osiedle: { male: ["smietnik", "drzewo", "latarnia", "drzewo"], duze: "blok" },
  gory: { male: ["choinka", "choinka", "balwan", "choinka"], duze: "chata" },
  dzialki: { male: ["krasnal", "drzewo", "krasnal", "drzewo"], duze: "altanka" },
  miasto: { male: ["latarnia", "smietnik", "latarnia", "drzewo"], duze: "wiezowiec" },
};

function ustawPrzeszkody(t: Tor, nr: number): Przeszkoda[] {
  const { szer, teren } = TRASY[nr], { male, duze } = CO_STOI[teren], w: Przeszkoda[] = [];
  const duzy = duze === "altanka" ? 22 : duze === "chata" ? 30 : 42;
  const wolne = (x: number, y: number, r: number) => w.every((p) => Math.hypot(p.x - x, p.y - y) > p.r + r + 6);
  for (let i = 0; i < t.n; i += 14) for (const strona of [-1, 1]) {
    const p = naTorze(t, i, strona * (szer + ZA_DALEKO + duzy + 6 + (i * 7) % 20));
    if (daleko(t, p.x, p.y, szer + ZA_DALEKO + duzy * 0.7) && wolne(p.x, p.y, duzy)) w.push({ x: p.x, y: p.y, r: duzy, typ: duze, kat: p.kat, bryla: true });
  }
  for (let i = 8, k = 0; i < t.n - 8; i += 11, k++) {
    const strona = k % 2 ? 1 : -1, p = naTorze(t, i, strona * (szer + 24 + (k * 13) % 26));
    if (daleko(t, p.x, p.y, szer + 16) && wolne(p.x, p.y, 7)) w.push({ x: p.x, y: p.y, r: 7, typ: male[(k * 5 + (k >> 2)) % male.length], kat: 0, bryla: false });
  }
  return w;
}

export function nowyWyscig(ilu: number, nr = 0, los: () => number = Math.random): Wyscig {
  const t = TRASY[nr], tor = zbudujTor(t.punkty);
  const auta = Array.from({ length: ilu }, (_, i): Auto => {
    const droga = -4 - Math.floor(i / 2) * 5, bok = (i % 2 ? 0.45 : -0.45) * t.szer, p = naTorze(tor, droga, bok);
    return { x: p.x, y: p.y, vx: 0, vy: 0, kat: p.kat, skret: 0, droga, bok, najdalej: droga, item: null, bylC: false, turbo: 0, pancerz: 0, bryk: 0, tarcza: 0, flesz: 0, laweta: 0, dziura: 0, meta: 0, zgarniety: false, odpada: 0 };
  });
  return {
    tor, szer: t.szer, nr, auta, pociski: [], przeszkody: ustawPrzeszkody(tor, nr),
    kaluze: t.plamy.map((p) => ({ ...naTorze(tor, p.t * tor.n, p.bok * t.szer), r: p.r, typ: p.typ, czas: Infinity })),
    skrzynki: t.skrzynki.flatMap((s) => [-0.62, 0, 0.62].map((b) => ({ ...naTorze(tor, s * tor.n, b * t.szer), nieMa: 0 }))),
    psy: { droga: -14, v: 0 }, czas: 0, odMety: 0, koniec: false, zdarzenia: [], los,
  };
}

export const okrazenie = (w: Wyscig, a: Auto) => Math.max(1, Math.min(OKRAZENIA, Math.floor(a.najdalej / w.tor.n) + 1));
export const wGrze = (a: Auto) => !a.meta && !a.zgarniety;

/** Miejsce 1..n: najpierw meta, potem ci, co jadą, na końcu zgarnięci (kto dłużej uciekał, ten wyżej). */
export function miejsca(w: Wyscig): number[] {
  const klucz = (a: Auto) => (a.meta ? 1e9 - a.meta : a.zgarniety ? a.odpada - 1e9 : a.droga);
  const kol = w.auta.map((_, i) => i).sort((a, b) => klucz(w.auta[b]) - klucz(w.auta[a]));
  return w.auta.map((_, i) => kol.indexOf(i) + 1);
}

/** Zgarnięty przez psy nie dostaje nic. */
export const punktyWyscigu = (w: Wyscig) => miejsca(w).map((m, i) => (w.auta[i].meta ? [0, 30, 20, 12, 6][m] : 0));

/** Kto wlecze się z tyłu, dostaje mocniejsze rzeczy. */
export function losujItem(w: Wyscig, kto: number): Item {
  const m = miejsca(w)[kto], n = w.auta.length;
  const pula: Item[] = n === 1 ? ["szampan", "szampan", "passat"]
    : m === 1 ? ["bigos", "bigos", "petarda", "szampan", "passat"]
    : m < n ? ["petarda", "petarda", "szampan", "kukirin", "bigos", "passat"]
    : ["szampan", "szampan", "kukirin", "kukirin", "passat", "fotoradar"];
  return pula[Math.min(pula.length - 1, Math.floor(w.los() * pula.length))];
}

function kreciol(w: Wyscig, a: Auto): boolean {
  if (a.tarcza > 0 || a.pancerz > 0 || a.bryk > 0 || a.laweta > 0 || !wGrze(a)) return false;
  a.bryk = 1.1; a.turbo = 0; a.vx *= 0.45; a.vy *= 0.45;
  w.zdarzenia.push("bum");
  return true;
}

function uzyj(w: Wyscig, a: Auto, i: number) {
  const item = a.item;
  a.item = null;
  if (item === "szampan") { a.turbo = 1.7; w.zdarzenia.push("turbo"); }
  else if (item === "passat") { a.pancerz = 5.5; w.zdarzenia.push("pancerz"); }
  else if (item === "petarda" || item === "kukirin") { w.pociski.push({ typ: item, droga: a.droga + 3, bok: a.bok, kto: i, czas: item === "petarda" ? 2.6 : 9 }); w.zdarzenia.push("rzut"); }
  else if (item === "bigos") { const p = { x: a.x - Math.cos(a.kat) * 30, y: a.y - Math.sin(a.kat) * 30 }; w.kaluze.push({ ...p, r: 15, typ: "bigos", czas: 25 }); w.zdarzenia.push("bigos"); }
  else if (item === "fotoradar") { for (const b of w.auta) if (b !== a && wGrze(b) && b.droga > a.droga && !b.pancerz && !b.tarcza) b.flesz = 2.6; w.zdarzenia.push("flesz"); }
}

function jedz(w: Wyscig, a: Auto, i: number, s: Stery) {
  const { tor } = w;
  for (const k of ["turbo", "pancerz", "bryk", "tarcza", "flesz", "dziura"] as const) a[k] = Math.max(0, a[k] - DT);
  if (a.laweta > 0) { a.laweta = Math.max(0, a.laweta - DT); return; }
  if (s.c && !a.bylC && a.item && !a.bryk && wGrze(a)) uzyj(w, a, i);
  a.bylC = s.c;

  const lod = w.kaluze.some((k) => k.typ === "lod" && Math.hypot(k.x - a.x, k.y - a.y) < k.r);
  const poza = Math.abs(a.bok) > w.szer;
  let vf = a.vx * Math.cos(a.kat) + a.vy * Math.sin(a.kat), vb = -a.vx * Math.sin(a.kat) + a.vy * Math.cos(a.kat);
  const max = a.turbo ? TURBO : a.flesz ? VMAX * 0.5 : a.pancerz ? VMAX * 1.08 : VMAX;
  if (a.bryk) { vf *= 1 - 1.6 * DT; vb *= 1 - 1.6 * DT; a.skret = 0; }
  else {
    a.skret += (Number(s.prawo) - Number(s.lewo) - a.skret) * Math.min(1, 9 * DT);
    if (a.turbo) vf += 520 * DT;
    else if (s.b) vf -= (vf > 0 ? 430 : 130) * DT;
    else if (s.a) vf += 175 * (1 - vf / (max * 1.06)) * DT;
    else vf -= Math.sign(vf) * Math.min(Math.abs(vf), 70 * DT);
    // Im szybciej, tym szerszy łuk: agrafki nie da się wziąć z gazem w podłodze.
    const p = Math.min(1, Math.abs(vf) / VMAX);
    a.kat += a.skret * Math.sign(vf || 1) * Math.min(1, Math.abs(vf) / 45) * (2.3 - 1.4 * p) * (s.b && vf > 120 ? 1.25 : 1) * DT;
    // Puszczona kierownica sama prostuje auto do drogi, bo po kilku piwach nikt nie trafia idealnie w kąt.
    const i0 = modulo(Math.round(a.droga), tor.n), r = roznicaKatow(tor.kat[i0], a.kat);
    if (Math.abs(r) < 1 && !poza) a.kat += roznicaKatow(tor.kat[(i0 + 3) % tor.n], tor.kat[i0]) / (3 * KROK) * vf * POMOC * DT;
    if (!s.lewo && !s.prawo && Math.abs(r) < 0.6 && vf > 40) a.kat += r * 1.1 * DT;
  }
  if (vf > max) vf -= (vf - max) * 2.2 * DT;
  if (poza && !a.turbo && vf > VMAX * 0.4) vf -= (vf - VMAX * 0.4) * 2.8 * DT;
  vf = Math.max(-70, vf);
  vb *= Math.exp(-(lod ? 0.5 : poza ? 2.6 : a.bryk ? 1 : 5) * DT);
  a.vx = vf * Math.cos(a.kat) - vb * Math.sin(a.kat); a.vy = vf * Math.sin(a.kat) + vb * Math.cos(a.kat);
  a.x += a.vx * DT; a.y += a.vy * DT;

  for (const k of w.kaluze) if (k.typ !== "lod" && Math.hypot(k.x - a.x, k.y - a.y) < k.r + 5) {
    if (k.typ === "bigos") { if (k.czas < 24.6 && kreciol(w, a)) k.czas = 0; }
    else if (!a.dziura && !a.pancerz) { a.dziura = 1; a.vx *= 0.68; a.vy *= 0.68; w.zdarzenia.push("stluczka"); }
  }
  for (const p of w.przeszkody) {
    const dx = a.x - p.x, dy = a.y - p.y, d = Math.hypot(dx, dy) || 1, min = p.r + R - 3;
    if (d >= min) continue;
    const nx = dx / d, ny = dy / d, v = a.vx * nx + a.vy * ny;
    a.x = p.x + nx * min; a.y = p.y + ny * min;
    if (v < 0) { a.vx = (a.vx - nx * v * 1.5) * 0.55; a.vy = (a.vy - ny * v * 1.5) * 0.55; if (v < -60) w.zdarzenia.push("stluczka"); }
  }
  for (const k of w.skrzynki) if (!k.nieMa && Math.hypot(k.x - a.x, k.y - a.y) < 21 && wGrze(a)) { k.nieMa = 4; if (!a.item) a.item = losujItem(w, i); w.zdarzenia.push("skrzynka"); }

  // Postęp: najbliższa próbka, ale tylko w sąsiedztwie poprzedniej. Przeskoczenie na inny kawałek drogi nic nie daje.
  let naj = Infinity, gdzie = 0;
  const b0 = Math.round(a.droga);
  for (let k = -5; k <= 5; k++) { const j = modulo(b0 + k, tor.n), d = (tor.x[j] - a.x) ** 2 + (tor.y[j] - a.y) ** 2; if (d < naj) { naj = d; gdzie = b0 + k; } }
  a.droga = gdzie;
  a.najdalej = Math.max(a.najdalej, gdzie);
  const j = modulo(gdzie, tor.n);
  a.bok = -(a.x - tor.x[j]) * Math.sin(tor.kat[j]) + (a.y - tor.y[j]) * Math.cos(tor.kat[j]);
  if (Math.sqrt(naj) > w.szer + ZA_DALEKO) {
    Object.assign(a, { x: tor.x[j], y: tor.y[j], kat: tor.kat[j], vx: 0, vy: 0, bok: 0, bryk: 0, turbo: 0, laweta: 1.2, tarcza: 2.7 });
    w.zdarzenia.push("laweta");
  }
  if (!a.meta && a.droga >= OKRAZENIA * tor.n) { a.meta = 1 + w.auta.filter((b) => b.meta).length; w.zdarzenia.push("meta"); }
}

/** Zderzak w zderzak i drzwi w drzwi. Kto uderza, ten spycha; pancerny Passat spycha jak czołg. */
function przepychanki(w: Wyscig) {
  for (let i = 0; i < w.auta.length; i++) for (let j = i + 1; j < w.auta.length; j++) {
    const a = w.auta[i], b = w.auta[j];
    if (!wGrze(a) || !wGrze(b) || a.laweta || b.laweta) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    if (d >= R * 2) continue;
    const nx = dx / d, ny = dy / d, va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny, zblizenie = va - vb;
    const ma = a.pancerz ? 6 : 1, mb = b.pancerz ? 6 : 1, nachodzi = R * 2 - d;
    a.x -= nx * nachodzi * mb / (ma + mb); a.y -= ny * nachodzi * mb / (ma + mb);
    b.x += nx * nachodzi * ma / (ma + mb); b.y += ny * nachodzi * ma / (ma + mb);
    if (zblizenie <= 0) continue;
    const sila = zblizenie * 1.7 + 45, atakuje = va > -vb; // atakuje a czy b
    const ka = sila * mb / (ma + mb) * (atakuje ? 0.6 : 1.35), kb = sila * ma / (ma + mb) * (atakuje ? 1.35 : 0.6);
    a.vx -= nx * ka; a.vy -= ny * ka; b.vx += nx * kb; b.vy += ny * kb;
    if (a.pancerz && !b.pancerz) kreciol(w, b);
    if (b.pancerz && !a.pancerz) kreciol(w, a);
    if (zblizenie > 25) w.zdarzenia.push("stluczka");
  }
}

export function krokWyscigu(w: Wyscig, stery: Stery[]) {
  if (w.koniec) return;
  w.czas += DT;
  const nikt: Stery = { lewo: false, prawo: false, a: false, b: true, c: false };
  w.auta.forEach((a, i) => {
    if (wGrze(a)) return jedz(w, a, i, stery[i]);
    if (Math.hypot(a.vx, a.vy) > 8) jedz(w, a, i, nikt); else a.vx = a.vy = 0;
  });
  przepychanki(w);

  for (const k of w.skrzynki) k.nieMa = Math.max(0, k.nieMa - DT);
  for (const k of w.kaluze) k.czas -= DT;
  w.kaluze = w.kaluze.filter((k) => k.czas > 0);
  for (const p of w.pociski) {
    p.czas -= DT;
    p.droga += (p.typ === "petarda" ? 540 : 440) / 8 * DT;
    if (p.typ === "kukirin") {
      const cel = w.auta.filter((a, i) => i !== p.kto && wGrze(a) && a.droga > p.droga - 2).sort((a, b) => a.droga - b.droga)[0];
      if (cel) p.bok += Math.max(-90 * DT, Math.min(90 * DT, cel.bok - p.bok));
    }
    const m = naTorze(w.tor, p.droga, p.bok);
    const trafiony = w.auta.find((a, i) => i !== p.kto && wGrze(a) && Math.hypot(a.x - m.x, a.y - m.y) < 19);
    if (trafiony) { p.czas = 0; if (!kreciol(w, trafiony)) w.zdarzenia.push("stluczka"); }
  }
  w.pociski = w.pociski.filter((p) => p.czas > 0);

  // Radiowóz: daje fory, a potem jedzie coraz szybciej. Kogo dogoni, ten przegrał.
  if (w.czas > START_PSOW) {
    const okr = Math.max(0, Math.floor(w.psy.droga / w.tor.n));
    w.psy.v = Math.min(TRASY[w.nr].psy * (0.9 + 0.12 * okr), w.psy.v + 120 * DT);
    w.psy.droga += w.psy.v / 8 * DT;
    for (const a of w.auta) if (wGrze(a) && a.droga <= w.psy.droga) { a.zgarniety = true; a.odpada = w.czas; a.item = null; w.zdarzenia.push("zgarniety"); }
  }
  if (w.auta.some((a) => a.meta)) w.odMety += DT;
  if (!w.auta.some(wGrze) || w.odMety > 40) w.koniec = true;
}
