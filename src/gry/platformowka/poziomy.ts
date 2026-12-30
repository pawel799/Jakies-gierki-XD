// Poziomy składają się z klocków. Klocek to 7 dolnych rzędów mapy (góra jest pusta).
// # ziemia   = półka   o moneta   ^ kolce   T trampolina   E wróg   G gołąb   S start   F meta
// P szampan   L latanie   K kebab   B petardy   ? skrzynka z niespodzianką (walnąć głową)
// Skok: 3 kratki w górę, dziura najwyżej 3 kratki. Test `platformowka` przechodzi każdy poziom botem.
const K = {
  start: ["..........", "..........", "..........", "..........", ".S........", "##########", "##########"],
  prosta: ["..........", "..........", "...ooo....", "..........", "..........", "##########", "##########"],
  dziura: ["..........", "....oo....", "..........", "..........", "..........", "####..####", "####..####"],
  duzaDziura: ["............", ".....ooo....", "............", "............", "............", "#####...####", "#####...####"],
  wrog: ["..........", "..........", "....o.....", "..........", "......E...", "##########", "##########"],
  dwoch: ["............", "............", "....oo......", "............", "....E....E..", "############", "############"],
  kolce: ["..........", "....oo....", "..........", "..........", "....^^....", "##########", "##########"],
  schody: ["............", "......ooo...", "......###...", "....#####...", "..#######...", "############", "############"],
  polki: ["....ooo......", "....===......", "..........o..", "..===...===..", ".............", "###.......###", "###.......###"],
  mur: ["..........", "....oo....", "..........", "....##....", "....##....", "##########", "##########"],
  wieza: [".....ooo....", ".....===....", "............", "...===......", "........E...", "############", "############"],
  szampan: ["..........", "..........", "......oooo", "..........", "....P.....", "##########", "##########"],
  wyspy: ["..............", "....oo...oo...", "..............", "..............", "..............", "###..###..####", "###..###..####"],
  horda: ["..............", "..............", "...oo..oo..oo.", "..............", "...E....E...E.", "##############", "##############"],
  skrzynki: ["............", "...?..?.....", "............", "............", "............", "############", "############"],
  kebab: ["..........", "....K.....", "...===....", "..........", "......E...", "##########", "##########"],
  petardy: ["..............", "..............", "..............", "..............", "..B....E..E.E.", "##############", "##############"],
  trampolina: ["......oo....", "............", "......##....", "......##....", "...T..##....", "############", "############"],
  kolcowisko: ["..............", ".....oooo.....", "..............", "..............", "...T.^^^^^....", "##############", "##############"],
  golebie: ["..............", ".......G....G.", "..............", "...oo.....oo..", "..............", "##############", "##############"],
  lot: ["........................", ".......ooo....G.ooo.....", "............o...........", "........................", "..L.L...................", "#####..............#####", "#####..............#####"],
  dlugiLot: ["..................................", ".......oo......L.......G..oo......", "...........G..===......oo.........", "..................................", "..L.L.............................", "#####.........................####", "#####.........................####"],
  dachy: ["................", "......oo....oo..", "................", ".....###........", "............###.", "###.........###.", "###.........####"],
  meta: ["............", "............", "............", "............", ".......F....", "############", "############"],
};
type Klocek = keyof typeof K;

const TRASY: { nazwa: string; niebo: [string, string]; ziemia: [string, string]; klocki: Klocek[] }[] = [
  { nazwa: "Osiedle", niebo: ["#1b1140", "#5b2a86"], ziemia: ["#5cc45a", "#7a4a2b"], klocki: ["start", "prosta", "wrog", "skrzynki", "dziura", "mur", "prosta", "wieza", "dziura", "schody", "wrog", "kolce", "prosta", "meta"] },
  { nazwa: "Piwnica u sąsiada", niebo: ["#0d1410", "#2f4a2c"], ziemia: ["#9aa58c", "#3d4238"], klocki: ["start", "prosta", "wyspy", "wrog", "szampan", "horda", "schody", "trampolina", "kolce", "skrzynki", "wyspy", "mur", "wieza", "meta"] },
  { nazwa: "Skrzydła z monopolowego", niebo: ["#17335e", "#e58b6b"], ziemia: ["#d98b5f", "#6b3d2e"], klocki: ["start", "skrzynki", "lot", "prosta", "wrog", "golebie", "dziura", "lot", "schody", "meta"] },
  { nazwa: "Kebab o czwartej rano", niebo: ["#1a0f2e", "#7a3b2e"], ziemia: ["#e0b04c", "#6e4420"], klocki: ["start", "kebab", "kolce", "dwoch", "trampolina", "petardy", "duzaDziura", "kebab", "horda", "skrzynki", "kolcowisko", "wieza", "meta"] },
  { nazwa: "Galeria po zamknięciu", niebo: ["#06283d", "#1363a3"], ziemia: ["#e8eef5", "#5c6b80"], klocki: ["start", "wrog", "duzaDziura", "kolce", "polki", "skrzynki", "dwoch", "mur", "duzaDziura", "trampolina", "schody", "dziura", "kolce", "dwoch", "wieza", "meta"] },
  { nazwa: "Gołębie nad Rynkiem", niebo: ["#3c6ea5", "#f3c98b"], ziemia: ["#c98d6a", "#74483a"], klocki: ["start", "golebie", "dachy", "petardy", "golebie", "dlugiLot", "skrzynki", "wyspy", "golebie", "kolcowisko", "meta"] },
  { nazwa: "Krupówki w sezonie", niebo: ["#0b2545", "#8fc7e8"], ziemia: ["#f4f8fc", "#7d8fa3"], klocki: ["start", "horda", "kebab", "trampolina", "duzaDziura", "horda", "kolcowisko", "skrzynki", "polki", "petardy", "horda", "schody", "lot", "meta"] },
  { nazwa: "Rynek, tłum i petardy", niebo: ["#0a1f3c", "#c2571a"], ziemia: ["#c9b08a", "#5a3f35"], klocki: ["start", "petardy", "dwoch", "wyspy", "mur", "duzaDziura", "szampan", "horda", "kolce", "polki", "schody", "golebie", "wyspy", "dwoch", "duzaDziura", "wieza", "meta"] },
  { nazwa: "Dach, 23:59", niebo: ["#12030f", "#8a1538"], ziemia: ["#f2b134", "#3a2430"], klocki: ["start", "duzaDziura", "dwoch", "kolce", "dachy", "skrzynki", "polki", "mur", "kolcowisko", "dwoch", "duzaDziura", "golebie", "schody", "duzaDziura", "polki", "wrog", "kolce", "meta"] },
  { nazwa: "Nowy Rok, 00:00", niebo: ["#05030f", "#4b1d7a"], ziemia: ["#8be0ff", "#2a3f7a"], klocki: ["start", "szampan", "dlugiLot", "horda", "kolcowisko", "dlugiLot", "skrzynki", "petardy", "trampolina", "lot", "golebie", "duzaDziura", "horda", "lot", "meta"] },
];

export const POZIOMY = TRASY.map((t) => ({
  ...t,
  mapa: [...Array(5).fill(".".repeat(t.klocki.reduce((s, k) => s + K[k][0].length, 0))), ...K.meta.map((_, y) => t.klocki.map((k) => K[k][y]).join(""))] as string[],
}));
