// Texas Hold'em bez DOM. Karta to liczba 0..51: starszeństwo = k >> 2 (0 = dwójka, 12 = as), kolor = k & 3.
export const KOLOR = ["♠", "♥", "♦", "♣"];
const FIGURY = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
export const nazwaKarty = (k: number) => FIGURY[k >> 2] + KOLOR[k & 3];
const DOPELNIACZ = ["dwójek", "trójek", "czwórek", "piątek", "szóstek", "siódemek", "ósemek", "dziewiątek", "dziesiątek", "waletów", "dam", "króli", "asów"];
const MIANOWNIK = ["dwójka", "trójka", "czwórka", "piątka", "szóstka", "siódemka", "ósemka", "dziewiątka", "dziesiątka", "walet", "dama", "król", "as"];

/** Siła pięciu kart: [układ 0..8, starszeństwa…]. Porównuje się po kolei. */
function sila5(k: number[]): number[] {
  const r = k.map((x) => x >> 2).sort((a, b) => b - a);
  const ile = new Map<number, number>();
  for (const x of r) ile.set(x, (ile.get(x) ?? 0) + 1);
  const g = [...ile].sort((a, b) => b[1] - a[1] || b[0] - a[0]), wart = g.map(([x]) => x), l = g.map(([, x]) => x);
  const kolor = k.every((x) => (x & 3) === (k[0] & 3));
  const strit = l.length < 5 ? -1 : r[0] - r[4] === 4 ? r[0] : r[0] === 12 && r[1] === 3 ? 3 : -1; // A2345 to najniższy strit
  if (strit >= 0) return [kolor ? 8 : 4, strit];
  if (l[0] === 4) return [7, ...wart];
  if (l[0] === 3 && l[1] === 2) return [6, ...wart];
  if (kolor) return [5, ...r];
  if (l[0] === 3) return [3, ...wart];
  if (l[0] === 2 && l[1] === 2) return [2, ...wart];
  if (l[0] === 2) return [1, ...wart];
  return [0, ...r];
}

export function porownaj(a: number[], b: number[]) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0);
  return 0;
}

/** Najlepsza piątka z 2–7 kart i to, które to karty. Przy mniej niż pięciu liczy się tylko para i wysoka karta. */
export function najlepszy(karty: number[]): { sila: number[]; z: number[] } {
  if (karty.length < 5) {
    const r = karty.map((x) => x >> 2).sort((a, b) => b - a), para = r.find((x, i) => r[i + 1] === x);
    return { sila: para === undefined ? [0, ...r] : [1, para], z: karty };
  }
  let naj: { sila: number[]; z: number[] } | null = null;
  const wez = (od: number, z: number[]) => {
    if (z.length === 5) { const sila = sila5(z); if (!naj || porownaj(sila, naj.sila) > 0) naj = { sila, z }; return; }
    for (let i = od; i <= karty.length - (5 - z.length); i++) wez(i + 1, [...z, karty[i]]);
  };
  wez(0, []);
  return naj!;
}

export function nazwaUkladu([u, a, b]: number[]): string {
  return [`Wysoka karta: ${MIANOWNIK[a]}`, `Para ${DOPELNIACZ[a]}`, `Dwie pary: ${DOPELNIACZ[a]} i ${DOPELNIACZ[b]}`, `Trójka ${DOPELNIACZ[a]}`, `Strit do ${FIGURY[a]}`, "Kolor", `Full: trzy z ${DOPELNIACZ[a]}, dwie z ${DOPELNIACZ[b]}`, `Kareta ${DOPELNIACZ[a]}`, a === 12 ? "POKER KRÓLEWSKI" : `Poker do ${FIGURY[a]}`][u];
}

export interface Miejsce { kasa: number; karty: number[]; spasowal: boolean; wstawil: number; razem: number; ruszyl: boolean; dlug: number }
export type Etap = "przed" | "flop" | "turn" | "river" | "koniec";
export interface Wyplata { ile: number; kto: number[]; zwrot: boolean }
export interface Stol {
  gracze: Miejsce[]; talia: number[]; wspolne: number[]; etap: Etap; krupier: number; tura: number;
  stawka: number; minPodbicie: number; ciemna: number; wyplaty: Wyplata[]; pokazane: boolean;
}

export const START_KASA = 1000, POZYCZKA = 500;
export const nowyStol = (ilu: number): Stol => ({
  gracze: Array.from({ length: ilu }, () => ({ kasa: START_KASA, karty: [], spasowal: false, wstawil: 0, razem: 0, ruszyl: false, dlug: 0 })),
  talia: [], wspolne: [], etap: "koniec", krupier: ilu - 1, tura: -1, stawka: 0, minPodbicie: 0, ciemna: 20, wyplaty: [], pokazane: false,
});

export const pula = (s: Stol) => s.gracze.reduce((a, g) => a + g.razem, 0);
const nast = (s: Stol, i: number, ok: (g: Miejsce) => boolean) => { for (let k = 1; k <= s.gracze.length; k++) { const j = (i + k) % s.gracze.length; if (ok(s.gracze[j])) return j; } return -1; };
const wplac = (g: Miejsce, ile: number) => { const x = Math.min(g.kasa, ile); g.kasa -= x; g.wstawil += x; g.razem += x; };

/** Nowe rozdanie. Kto nie ma kasy, dostaje chwilówkę od krupiera, więc nikt nie siedzi bezczynnie. */
export function rozdaj(s: Stol, talia: number[], ciemna: number): number[] {
  const pozyczyli: number[] = [];
  s.gracze.forEach((g, i) => {
    if (!g.kasa) { g.kasa = POZYCZKA; g.dlug += POZYCZKA; pozyczyli.push(i); }
    Object.assign(g, { karty: [], spasowal: false, wstawil: 0, razem: 0, ruszyl: false });
  });
  Object.assign(s, { talia: [...talia], wspolne: [], etap: "przed", krupier: (s.krupier + 1) % s.gracze.length, ciemna, minPodbicie: ciemna, stawka: ciemna, wyplaty: [], pokazane: false });
  for (let r = 0; r < 2; r++) for (const g of s.gracze) g.karty.push(s.talia.pop()!);
  const dwoch = s.gracze.length === 2, mala = dwoch ? s.krupier : (s.krupier + 1) % s.gracze.length, duza = (mala + 1) % s.gracze.length;
  wplac(s.gracze[mala], ciemna / 2);
  wplac(s.gracze[duza], ciemna);
  s.tura = duza;
  dalej(s);
  return pozyczyli;
}

export interface Ruchy { doSprawdzenia: number; min: number; max: number; mozePodbic: boolean }
/** Co wolno graczowi. `min` i `max` to kwoty, DO których podbija (łącznie z tym, co już wstawił w tej rundzie). */
export function ruchy(s: Stol, i: number): Ruchy {
  const g = s.gracze[i], max = g.wstawil + g.kasa;
  // Podbijać ma sens tylko do tyle, ile ktoś jeszcze może dołożyć.
  const inni = Math.max(0, ...s.gracze.map((x, j) => (j === i || x.spasowal ? 0 : x.wstawil + x.kasa)));
  const gora = Math.min(max, inni), min = Math.min(gora, s.stawka + s.minPodbicie);
  return { doSprawdzenia: Math.min(g.kasa, s.stawka - g.wstawil), min, max: gora, mozePodbic: gora > s.stawka && !g.ruszyl };
}

export type Ruch = { r: "pas" } | { r: "sprawdz" } | { r: "podbij"; do: number };
export function rusz(s: Stol, i: number, ruch: Ruch): boolean {
  if (s.etap === "koniec" || i !== s.tura) return false;
  const g = s.gracze[i], o = ruchy(s, i);
  if (ruch.r === "pas") g.spasowal = true;
  else if (ruch.r === "sprawdz") wplac(g, o.doSprawdzenia);
  else {
    if (!o.mozePodbic || !Number.isInteger(ruch.do) || ruch.do < o.min || ruch.do > o.max) return false;
    const podbicie = ruch.do - s.stawka;
    wplac(g, ruch.do - g.wstawil);
    // Niepełne „wszystko” nie otwiera licytacji od nowa tym, którzy już się ruszyli: mogą tylko dopłacić.
    if (podbicie >= s.minPodbicie) { s.minPodbicie = podbicie; for (const x of s.gracze) x.ruszyl = false; }
    s.stawka = ruch.do;
  }
  g.ruszyl = true;
  dalej(s);
  return true;
}

const wRozdaniu = (s: Stol) => s.gracze.filter((g) => !g.spasowal);
const czeka = (s: Stol, g: Miejsce) => !g.spasowal && g.kasa > 0 && (!g.ruszyl || g.wstawil < s.stawka);

function dalej(s: Stol) {
  if (wRozdaniu(s).length === 1) return rozlicz(s);
  const j = nast(s, s.tura, (g) => czeka(s, g));
  // Ostatni z kasą nie ma z kim licytować, chyba że musi jeszcze dopłacić.
  const zKasa = wRozdaniu(s).filter((g) => g.kasa > 0);
  if (j >= 0 && (zKasa.length > 1 || s.gracze[j].wstawil < s.stawka)) { s.tura = j; return; }
  s.tura = -1; // koniec licytacji, krupier wykłada następne karty przez `nastepnyEtap`
}

/** Krupier wykłada karty. Wołane, gdy `tura` = -1, a rozdanie jeszcze trwa. */
export function nastepnyEtap(s: Stol) {
  if (s.etap === "koniec" || s.tura >= 0) return;
  if (s.etap === "river") return rozlicz(s);
  for (const g of s.gracze) { g.wstawil = 0; g.ruszyl = false; }
  s.stawka = 0;
  s.minPodbicie = s.ciemna;
  for (let i = s.etap === "przed" ? 3 : 1; i > 0; i--) s.wspolne.push(s.talia.pop()!);
  s.etap = s.etap === "przed" ? "flop" : s.etap === "flop" ? "turn" : "river";
  s.tura = s.krupier;
  dalej(s);
}

/** Pule boczne: kto wszedł za mniej, gra tylko o tyle, ile dołożył. */
function rozlicz(s: Stol) {
  const zostali = wRozdaniu(s);
  s.pokazane = zostali.length > 1;
  const sily = s.gracze.map((g) => (g.spasowal || !s.pokazane ? [] : najlepszy([...g.karty, ...s.wspolne]).sila));
  let bylo = 0;
  for (const prog of [...new Set(zostali.map((g) => g.razem))].sort((a, b) => a - b)) {
    const ile = s.gracze.reduce((a, g) => a + Math.max(0, Math.min(g.razem, prog) - bylo), 0) + (prog === Math.max(...zostali.map((g) => g.razem)) ? s.gracze.reduce((a, g) => a + Math.max(0, g.razem - prog), 0) : 0);
    const graja = s.gracze.flatMap((g, i) => (!g.spasowal && g.razem >= prog ? [i] : []));
    const naj = graja.reduce((a, i) => (porownaj(sily[i], sily[a]) > 0 ? i : a), graja[0]);
    const kto = graja.filter((i) => !porownaj(sily[i], sily[naj]));
    if (ile > 0) {
      const po = Math.floor(ile / kto.length);
      kto.forEach((i, k) => { s.gracze[i].kasa += po + (k < ile % kto.length ? 1 : 0); });
      s.wyplaty.push({ ile, kto, zwrot: graja.length === 1 && zostali.length > 1 && s.gracze.filter((g) => g.razem > bylo).length === 1 });
    }
    bylo = prog;
  }
  s.etap = "koniec";
  s.tura = -1;
}

export const majatek = (g: Miejsce) => g.kasa - g.dlug;
export function punktyPokera(s: Stol): number[] {
  const m = s.gracze.map(majatek);
  return m.map((x) => [30, 20, 12, 6][m.filter((y) => y > x).length]);
}
