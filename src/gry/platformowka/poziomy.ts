// Poziomy składają się z klocków. Klocek to 7 dolnych rzędów mapy (góra jest pusta).
// # ziemia   = półka   o moneta   P szampan   ^ kolce   E wróg   S start   F meta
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
  meta: ["............", "............", "............", "............", ".......F....", "############", "############"],
};
type Klocek = keyof typeof K;

const TRASY: { nazwa: string; niebo: [string, string]; ziemia: [string, string]; klocki: Klocek[] }[] = [
  { nazwa: "Osiedle", niebo: ["#1b1140", "#5b2a86"], ziemia: ["#5cc45a", "#7a4a2b"], klocki: ["start", "prosta", "wrog", "dziura", "mur", "prosta", "wieza", "dziura", "schody", "wrog", "kolce", "prosta", "meta"] },
  { nazwa: "Piwnica u sąsiada", niebo: ["#0d1410", "#2f4a2c"], ziemia: ["#9aa58c", "#3d4238"], klocki: ["start", "prosta", "wyspy", "wrog", "szampan", "horda", "schody", "dziura", "kolce", "wyspy", "mur", "wieza", "meta"] },
  { nazwa: "Galeria po zamknięciu", niebo: ["#06283d", "#1363a3"], ziemia: ["#e8eef5", "#5c6b80"], klocki: ["start", "wrog", "duzaDziura", "kolce", "polki", "dwoch", "mur", "duzaDziura", "schody", "dziura", "kolce", "dwoch", "wieza", "meta"] },
  { nazwa: "Rynek, tłum i petardy", niebo: ["#0a1f3c", "#c2571a"], ziemia: ["#c9b08a", "#5a3f35"], klocki: ["start", "dwoch", "wyspy", "mur", "duzaDziura", "szampan", "horda", "kolce", "polki", "schody", "wyspy", "dwoch", "duzaDziura", "wieza", "meta"] },
  { nazwa: "Dach, 23:59", niebo: ["#12030f", "#8a1538"], ziemia: ["#f2b134", "#3a2430"], klocki: ["start", "duzaDziura", "dwoch", "kolce", "duzaDziura", "polki", "mur", "kolce", "dwoch", "duzaDziura", "schody", "duzaDziura", "polki", "wrog", "kolce", "meta"] },
];

export const POZIOMY = TRASY.map((t) => ({
  ...t,
  mapa: [...Array(5).fill(".".repeat(t.klocki.reduce((s, k) => s + K[k][0].length, 0))), ...K.meta.map((_, y) => t.klocki.map((k) => K[k][y]).join(""))] as string[],
}));
