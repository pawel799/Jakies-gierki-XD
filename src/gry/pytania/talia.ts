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
    "Jaki masz bodycount? Dokładna liczba, bez „zależy, jak liczyć”.",
    "Z kim był twój najgorszy seks i co poszło nie tak?",
    "Najbardziej żenująca rzecz, jaką napisałeś lub napisałaś do kogoś po pijaku?",
    "Czego byłym lub byłej nigdy nie wybaczysz?",
    "Zdarzyło ci się kogoś zdradzić? Opowiedz albo pij.",
    "Najgorsze kłamstwo, które uszło ci na sucho?",
    "Do kogo z przeszłości zdarza ci się wracać na Instagramie?",
    "Co zrobiłeś lub zrobiłaś, o czym rodzice nie mogą się nigdy dowiedzieć?",
    "Kiedy ostatnio ktoś dał ci kosza i jak to wyglądało?",
    "Jaki jest najgorszy powód, dla którego z kimś zerwałeś lub zerwałaś?"),
  ...tak("Ostre",
    "Jaką kategorię porno oglądasz najczęściej?",
    "Najdziwniejsze miejsce, w którym uprawiałeś lub uprawiałaś seks?",
    "Jaka fantazja nadal czeka na spełnienie?",
    "Co cię kręci, a wstyd się przyznać?",
    "Ile najdłużej wytrzymałeś lub wytrzymałaś bez seksu od pierwszego razu?",
    "Wysłane nudesy: ile osób ma twoje?",
    "Ktoś kiedyś wszedł w trakcie? Kto i co było dalej?",
    "Trójkąt: był, nie było, czy nie było, ale chętnie?",
    "Jaki dźwięk albo tekst w łóżku zabił ci cały klimat?",
    "Światło zapalone czy zgaszone? I dlaczego?"),
  ...tak("Alkohol i używki",
    "Twój najgorszy zgon: gdzie, kiedy i kto cię zbierał?",
    "Czego próbowałeś lub próbowałaś tylko raz i nigdy więcej?",
    "Najdroższa głupota kupiona po alkoholu?",
    "Jakiego alkoholu nie tkniesz do końca życia i co się wtedy stało?",
    "Obudziłeś lub obudziłaś się kiedyś w zupełnie obcym miejscu? Opowiadaj.",
    "Najgorszy kac życia: co było pite?"),
  ...tak("Dla par",
    "Co druga połówka robi w łóżku najlepiej? Singiel mówi o byłej osobie.",
    "Jaki nawyk partnera lub partnerki doprowadza cię do szału?",
    "Kto pierwszy powiedział „kocham” i czy to było szczere?",
    "Co pomyślałeś lub pomyślałaś na pierwszej randce, a nigdy nie padło na głos?",
    "O co była wasza najgłupsza kłótnia?",
    "Pokaż wszystkim ostatnie zdjęcie, które dostałeś lub dostałaś od swojej osoby."),
  ...tak("Przerywnik",
    "Przeczytaj na głos ostatnią wiadomość, którą wysłałeś lub wysłałaś.",
    "Zadzwoń do kogoś z kontaktów i złóż życzenia noworoczne śpiewem.",
    "Pokaż ostatnie zdjęcie w galerii. Bez przewijania.",
    "Mów z akcentem górala aż do swojego następnego pytania.",
    "Zrób najlepszą imitację kogoś z tego pokoju."),
  ...kto(
    "zaśnie dziś pierwszy?",
    "ma najwięcej na sumieniu?",
    "wróciłby do byłej osoby po trzech piwach?",
    "ma najdziwniejszą historię wyszukiwania?",
    "najszybciej poszedłby do łóżka na pierwszej randce?",
    "najlepiej kłamie?",
    "założyłby OnlyFansa, gdyby się opłacało?",
    "skończyłby w areszcie na wakacjach w Egipcie?",
    "pierwszy przytuli kibel tej nocy?",
    "napisze dziś do kogoś, do kogo nie powinien?"),
  quiz("Co waży więcej: kilogram pierza czy kilogram żelaza?", "Tyle samo", "Żelazo", "Pierze", "Zależy od pierza"),
  quiz("Wyprzedzasz w biegu drugą osobę. Który teraz jesteś?", "Drugi", "Pierwszy", "Trzeci", "Zdyskwalifikowany"),
  quiz("Ile miesięcy ma 28 dni?", "Wszystkie", "Jeden", "Dwa", "Co czwarty"),
  quiz("Ojciec Marka ma trzech synów: Zyga, Tyga i…?", "Marek", "Fyga", "Myga", "Ryga"),
  quiz("Kij i piłka kosztują razem 1,10 zł. Kij jest droższy o złotówkę. Ile kosztuje piłka?", "5 groszy", "10 groszy", "1 grosz", "15 groszy"),
  quiz("Ile razy można odjąć 5 od 25?", "Raz, potem to już 20", "Pięć", "Cztery", "Bez końca"),
  quiz("Co jest zawsze przed tobą, a nigdy tego nie widać?", "Przyszłość", "Nos", "Powietrze", "Kac"),
  quiz("Lekarz daje ci 3 tabletki, po jednej co pół godziny. Na ile starczą?", "Godzinę", "Półtorej godziny", "Dwie godziny", "Trzy godziny"),
  quiz("Im więcej z niej zabierasz, tym jest większa. Co to?", "Dziura", "Kolejka", "Dług", "Flaszka"),
  quiz("Pół litra na czterech. Ile to na głowę?", "125 ml", "100 ml", "150 ml", "Za mało"),
  mem("„Ciemność, widzę ciemność!”", ["Seksmisja", "Miś", "Kiler", "Rejs"]),
  mem("„Nie mamy pańskiego płaszcza i co nam pan zrobi?”", ["Miś", "Rejs", "Alternatywy 4", "Dzień świra"]),
  mem("„Bo to zła kobieta była”", ["Psy", "Kiler", "Chłopaki nie płaczą", "Pitbull"]),
  mem("Nos jak ogórek, skarpety do sandałów i „Grażyna, gdzie obiad?”. Jakie zwierzę robi za Janusza?", ["Nosacz sundajski", "Kapibara", "Mops", "Manat"]),
  mem("Która godzina w polskim internecie nigdy nie jest zwykłą godziną?", ["21:37", "13:12", "16:20", "22:22"]),
];
