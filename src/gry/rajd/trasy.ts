// Trasy z lotu ptaka. Punkty to zakręty pętli, a gra sama robi z nich gładką drogę. Pierwszy punkt to start i meta.
// Dwa kawałki drogi trzymaj co najmniej 170 od siebie, inaczej zleją się w jeden (pilnuje tego test).

export type Teren = "osiedle" | "gory" | "dzialki" | "miasto";
export interface Plama { t: number; bok: number; r: number; typ: "dziura" | "lod" } // t: 0..1 okrążenia, bok: -1..1 szerokości drogi
export interface Trasa {
  nazwa: string; opis: string; teren: Teren; szer: number; // szer = połowa szerokości drogi
  punkty: [number, number][];
  skrzynki: number[]; plamy: Plama[]; psy: number; // psy = prędkość radiowozu
  niebo: [string, string]; ziemia: [string, string]; asfalt: string; pobocze: string;
}

export const TRASY: Trasa[] = [
  {
    nazwa: "Osiedle", opis: "Ciasno między blokami i dziury", teren: "osiedle", szer: 46, psy: 158,
    punkty: [[620, 1240], [980, 1240], [1290, 1230], [1400, 1120], [1390, 930], [1260, 850], [1060, 860], [960, 760], [1000, 620], [1160, 560], [1350, 530], [1430, 400], [1340, 230], [1130, 180], [960, 260], [820, 400], [640, 380], [590, 230], [420, 160], [230, 220], [180, 420], [290, 560], [500, 590], [600, 730], [520, 880], [300, 900], [190, 1040], [290, 1210]],
    skrzynki: [0.1, 0.33, 0.56, 0.8],
    plamy: [{ t: 0.05, bok: 0.4, r: 11, typ: "dziura" }, { t: 0.17, bok: -0.3, r: 12, typ: "dziura" }, { t: 0.41, bok: 0.2, r: 11, typ: "dziura" }, { t: 0.63, bok: -0.4, r: 12, typ: "dziura" }, { t: 0.9, bok: 0, r: 13, typ: "dziura" }],
    niebo: ["#1c1b4b", "#f0785a"], ziemia: ["#3f8f4a", "#398343"], asfalt: "#55555f", pobocze: "#8d8778",
  },
  {
    nazwa: "Zakopianka", opis: "Agrafki, lód i bałwany", teren: "gory", szer: 48, psy: 162,
    punkty: [[300, 1400], [700, 1420], [1100, 1390], [1400, 1300], [1430, 1150], [1290, 1080], [980, 1130], [660, 1170], [420, 1120], [390, 960], [560, 880], [860, 900], [1180, 850], [1400, 740], [1390, 580], [1220, 540], [930, 620], [620, 630], [480, 520], [560, 380], [800, 330], [1080, 330], [1210, 210], [1060, 110], [700, 120], [330, 150], [170, 330], [180, 700], [140, 1120]],
    skrzynki: [0.07, 0.3, 0.52, 0.78],
    plamy: [{ t: 0.14, bok: 0.3, r: 26, typ: "lod" }, { t: 0.36, bok: -0.3, r: 26, typ: "lod" }, { t: 0.6, bok: 0.2, r: 28, typ: "lod" }, { t: 0.87, bok: 0, r: 28, typ: "lod" }],
    niebo: ["#0b2545", "#8fc7e8"], ziemia: ["#e6eef5", "#d8e4ee"], asfalt: "#6a7280", pobocze: "#b9c7d4",
  },
  {
    nazwa: "Działki ROD", opis: "Wąsko, krasnale i kapusta", teren: "dzialki", szer: 38, psy: 146,
    punkty: [[260, 1040], [520, 1060], [700, 980], [720, 800], [860, 700], [1030, 760], [1070, 950], [1220, 1050], [1380, 950], [1390, 740], [1270, 600], [1110, 520], [1130, 350], [1290, 230], [1200, 110], [990, 130], [880, 280], [860, 450], [690, 520], [560, 410], [610, 230], [520, 110], [330, 130], [250, 290], [330, 450], [430, 610], [350, 760], [170, 820], [140, 960]],
    skrzynki: [0.08, 0.31, 0.55, 0.79],
    plamy: [{ t: 0.2, bok: 0.3, r: 10, typ: "dziura" }, { t: 0.45, bok: -0.3, r: 10, typ: "dziura" }, { t: 0.7, bok: 0.2, r: 10, typ: "dziura" }],
    niebo: ["#3aa0d8", "#f9e2a0"], ziemia: ["#6da03c", "#639337"], asfalt: "#a78155", pobocze: "#80633d",
  },
  {
    nazwa: "Centrum, 23:59", opis: "Szeroko, szybko i zdradliwie", teren: "miasto", szer: 54, psy: 176,
    punkty: [[400, 1480], [900, 1480], [1400, 1470], [1650, 1380], [1680, 1130], [1560, 960], [1330, 930], [1230, 800], [1340, 660], [1590, 590], [1690, 400], [1590, 190], [1300, 140], [1080, 230], [1010, 450], [960, 680], [770, 760], [610, 640], [640, 420], [560, 210], [330, 150], [160, 300], [170, 560], [320, 760], [390, 960], [250, 1130], [170, 1320]],
    skrzynki: [0.07, 0.29, 0.5, 0.75],
    plamy: [{ t: 0.12, bok: -0.4, r: 13, typ: "dziura" }, { t: 0.24, bok: 0.2, r: 26, typ: "lod" }, { t: 0.47, bok: 0.4, r: 13, typ: "dziura" }, { t: 0.66, bok: -0.2, r: 26, typ: "lod" }, { t: 0.88, bok: 0.3, r: 13, typ: "dziura" }],
    niebo: ["#07051a", "#6a1f6e"], ziemia: ["#3b3950", "#343247"], asfalt: "#2c2c38", pobocze: "#77748c",
  },
];

/** Gładka pętla próbkowana co KROK. `droga` to numer próbki, więc postęp liczy się w próbkach. */
export const KROK = 8;
export interface Tor { n: number; x: number[]; y: number[]; kat: number[] }

export function zbudujTor(punkty: [number, number][]): Tor {
  const n0 = punkty.length, gesto: [number, number][] = [];
  for (let i = 0; i < n0; i++) { // Catmull-Rom
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => punkty[(i + k + n0) % n0]);
    for (let j = 0; j < 40; j++) {
      const t = j / 40;
      const f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      gesto.push([f(0), f(1)]);
    }
  }
  const dl = [0];
  for (let i = 1; i <= gesto.length; i++) { const p = gesto[i - 1], q = gesto[i % gesto.length]; dl.push(dl[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const n = Math.round(dl[gesto.length] / KROK), x: number[] = [], y: number[] = [];
  for (let i = 0, j = 0; i < n; i++) {
    const cel = i / n * dl[gesto.length];
    while (dl[j + 1] < cel) j++;
    const f = (cel - dl[j]) / (dl[j + 1] - dl[j]), p = gesto[j], q = gesto[(j + 1) % gesto.length];
    x.push(p[0] + (q[0] - p[0]) * f); y.push(p[1] + (q[1] - p[1]) * f);
  }
  return { n, x, y, kat: x.map((_, i) => Math.atan2(y[(i + 1) % n] - y[(i - 1 + n) % n], x[(i + 1) % n] - x[(i - 1 + n) % n])) };
}

export const modulo = (a: number, n: number) => ((a % n) + n) % n;
export const roznicaKatow = (a: number, b: number) => modulo(a - b + Math.PI, Math.PI * 2) - Math.PI;

/** Punkt na trasie: `droga` w próbkach, `bok` w jednostkach świata (dodatni = na prawo od kierunku jazdy). */
export function naTorze(t: Tor, droga: number, bok = 0) {
  const d = modulo(droga, t.n), i = Math.floor(d), j = (i + 1) % t.n, f = d - i;
  const kat = t.kat[i] + roznicaKatow(t.kat[j], t.kat[i]) * f;
  return { x: t.x[i] + (t.x[j] - t.x[i]) * f - Math.sin(kat) * bok, y: t.y[i] + (t.y[j] - t.y[i]) * f + Math.cos(kat) * bok, kat };
}
