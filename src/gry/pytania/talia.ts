// Talia pytań. Dopisuj śmiało: wystarczy nowa linijka.
//   tak(…)     pytanie do jednej osoby: odpowiada na głos albo pas i pije
//   kto(…)     wszyscy wskazują osobę, wskazana pije
//   quiz(…)    na refleks, pierwsza opcja jest poprawna (gra je tasuje)
//   mem(…)     jak quiz, ale po odpowiedzi może polecieć TikTok (ostatni argument: numer z linku /video/123…)
export type Pytanie =
  | { typ: "osoba"; dzial: string; tresc: string }
  | { typ: "kto"; dzial: string; tresc: string }
  | { typ: "quiz"; dzial: string; tresc: string; opcje: string[]; tiktok?: string };

const tak = (dzial: string, ...t: string[]): Pytanie[] => t.map((tresc) => ({ typ: "osoba", dzial, tresc }));
const kto = (...t: string[]): Pytanie[] => t.map((tresc) => ({ typ: "kto", dzial: "Kto z was", tresc }));
const quiz = (tresc: string, ...opcje: string[]): Pytanie => ({ typ: "quiz", dzial: "Refleks", tresc, opcje });
const mem = (tresc: string, opcje: string[], tiktok?: string): Pytanie => ({ typ: "quiz", dzial: "Co to za tekst", tresc, opcje, tiktok });

export const TALIA: Pytanie[] = [
  ...tak("Mroczna przeszłość",
    "Jaki masz bodycount? Dokładna liczba, bez pierdolenia „zależy, jak liczyć”.",
    "Z kim było twoje najgorsze ruchanie i co się zjebało?",
    "Największy przypał, jaki napisałeś lub napisałaś do kogoś w trzy dupy?",
    "Za co twój były albo twoja była to skończony chuj?",
    "Zdradziłeś lub zdradziłaś kogoś kiedyś? Gadaj, kurwa, albo pij.",
    "Najgrubsza ściema, która uszła ci na sucho, choć powinni ci za nią wpierdolić?",
    "Do kogo z przeszłości zdarza ci się wracać na Instagramie?",
    "Co odjebałeś lub odjebałaś, o czym starzy nie mogą się nigdy dowiedzieć?",
    "Kiedy ostatnio ktoś kazał ci spierdalać i jak to wyglądało?",
    "Najbardziej chujowy powód, dla którego z kimś zerwałeś lub zerwałaś?"),
  ...tak("Ostre",
    "Do jakiej kategorii porno walisz najczęściej? Bez ściemy.",
    "Najbardziej pojebane miejsce, w którym się ruchałeś lub ruchałaś?",
    "Jaka fantazja nadal czeka na spełnienie?",
    "Co cię kręci tak, że aż ci, kurwa, wstyd?",
    "Najdłuższa posucha bez ruchania od pierwszego razu: ile i czemu tak chujowo?",
    "Wysłane nudesy: ile osób ma twoje?",
    "Kto wam kiedyś wjebał się do pokoju w trakcie i co było dalej?",
    "Trójkąt: był, nie było, czy nie było, ale w chuj chętnie?",
    "Jaki tekst albo dźwięk w łóżku rozjebał ci cały klimat?",
    "Światło zapalone czy zgaszone? I dlaczego?"),
  ...tak("Alkohol i używki",
    "Kiedy najebałeś lub najebałaś się najgorzej w życiu i kto cię zbierał?",
    "Czego próbowałeś lub próbowałaś tylko raz i nigdy więcej?",
    "Na jakie gówno wydałeś lub wydałaś po pijaku najwięcej hajsu?",
    "Jakiego alkoholu nie tkniesz do końca życia i co się wtedy odjebało?",
    "Obudziłeś lub obudziłaś się kiedyś i „gdzie ja, kurwa, jestem”? Opowiadaj.",
    "Najbardziej skurwysyński kac życia: co było pite?"),
  ...tak("Dla par",
    "Co druga połówka robi w łóżku najlepiej? Singiel mówi o byłej osobie.",
    "Czym druga połówka wkurwia cię najbardziej?",
    "Kto pierwszy powiedział „kocham” i czy to było szczere?",
    "„O kurwa, w co ja się wpakowałem”: co ci przeszło przez głowę na pierwszej randce?",
    "O jakie gówno pokłóciliście się najgorzej?",
    "Pokaż wszystkim ostatnie zdjęcie, które dostałeś lub dostałaś od swojej osoby."),
  ...tak("Przerywnik",
    "Przeczytaj na głos ostatnią wiadomość, którą wysłałeś lub wysłałaś.",
    "Zadzwoń do kogoś z kontaktów i złóż życzenia noworoczne śpiewem.",
    "Pokaż ostatnie zdjęcie w galerii. Bez przewijania.",
    "Mów z akcentem górala aż do swojego następnego pytania.",
    "Sparodiuj kogoś z tego pokoju tak, żeby się wkurwił."),
  ...kto(
    "najebie się dziś pierwszy?",
    "ma najwięcej na sumieniu?",
    "po trzech piwach napisze do byłej osoby jak ostatni debil?",
    "ma najbardziej pojebaną historię wyszukiwania?",
    "najszybciej poszedłby do łóżka na pierwszej randce?",
    "pierdoli głupoty z najbardziej poważną miną?",
    "założyłby OnlyFansa, gdyby się opłacało?",
    "odjebałby coś takiego na wakacjach, że skończyłby w areszcie?",
    "pierwszy zarzyga dziś kibel?",
    "odjebie dziś największą manianę?"),
  quiz("Co waży więcej: kilogram pierza czy kilogram żelaza?", "Tyle samo", "Żelazo", "Pierze", "Chuj wie"),
  quiz("Wyprzedzasz w biegu drugą osobę. Który teraz jesteś?", "Drugi", "Pierwszy", "Trzeci", "W dupie"),
  quiz("Ile miesięcy ma 28 dni?", "Wszystkie", "Jeden", "Dwa", "Co czwarty"),
  quiz("Ojciec Marka ma trzech synów: Zyga, Tyga i…?", "Marek", "Fyga", "Myga", "Ryga"),
  quiz("Kij i piłka kosztują razem 1,10 zł. Kij jest droższy o złotówkę. Ile kosztuje piłka?", "5 groszy", "10 groszy", "1 grosz", "15 groszy"),
  quiz("Ile razy można odjąć 5 od 25?", "Raz, potem to już 20", "Pięć", "Cztery", "Bez końca"),
  quiz("Co jest zawsze przed tobą, a nigdy tego nie widać?", "Przyszłość", "Nos", "Powietrze", "Wpierdol"),
  quiz("Lekarz daje ci 3 tabletki, po jednej co pół godziny. Na ile starczą?", "Godzinę", "Półtorej godziny", "Dwie godziny", "Trzy godziny"),
  quiz("Im więcej z niej zabierasz, tym jest większa. Co to?", "Dziura", "Kolejka", "Dług", "Flaszka"),
  quiz("Pół litra na czterech. Ile to na głowę?", "125 ml", "100 ml", "150 ml", "W chuj za mało"),
  mem("„Ciemność, widzę ciemność!”", ["Seksmisja", "Miś", "Kiler", "Rejs"]),
  mem("„Nie mamy pańskiego płaszcza i co nam pan zrobi?”", ["Miś", "Rejs", "Alternatywy 4", "Dzień świra"]),
  mem("„Bo to zła kobieta była”", ["Psy", "Kiler", "Chłopaki nie płaczą", "Pitbull"]),
  mem("Nos jak ogórek, skarpety do sandałów i „Grażyna, gdzie obiad?”. Jakie zwierzę robi za Janusza?", ["Nosacz sundajski", "Kapibara", "Mops", "Manat"]),
  mem("Która godzina w polskim internecie nigdy nie jest zwykłą godziną?", ["21:37", "13:12", "16:20", "22:22"]),
];
