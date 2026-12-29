# Olaf, to robisz ty 🍻

Baza działa: menu, pokoje, telefony i cztery grywalne gry. Od tego miejsca przejmujesz całość. Termin to **31.12 wieczorem**, więc rób po kolei; punkty 1–3 i hasła z punktu 6 są konieczne, reszta to bajery.

**Zanim zaczniesz**

1. Przyjmij dwa zaproszenia: do gier i do repo ze skillami (mail albo powiadomienia na GitHubie).
2. `git clone https://github.com/pawel799/Jakies-gierki-XD.git`, potem `git switch olaf/zadania` i `npm install`.
3. `npm run dev` i przejdź każdą grę z dwoma telefonami. Reszta jest w README.
4. Pracuj na tym branchu, commituj, odhaczaj punkty. Jak konieczne są gotowe, merge do `main`.

## 1. Worker na Cloudflare (konieczne)

Kod Workera jest w `src/worker/`, ustawienia w `wrangler.jsonc`. Stawiasz go na swoim koncie.

- [ ] Konto na Cloudflare i `npx wrangler login`
- [ ] `npm run deploy`, adres `*.workers.dev` wpisz do README
- [ ] Przeczytaj `src/worker/index.ts` i ogarnij, jak działa pokój, bo w sylwestra ty to naprawiasz
- [x] Limit na zakładanie pokoi (`POST /api/nowy`), żeby nikt obcy nie nabił zużycia

**Gotowe, gdy:** 4 telefony na danych komórkowych (nie na Wi-Fi) grają na telewizorze przez ten adres.
**Skille:** `diagnose`, `tdd`. **Technologie:** Cloudflare Workers, Durable Objects, WebSocket, Wrangler.

## 2. Pytania i polskie TikToki (konieczne)

W `src/gry/pytania/talia.ts` jest talia na start, napisana z głowy. Researchu jeszcze **nie było** i żaden mem nie ma podpiętego TikToka.

- [ ] Research po polsku: TikTok, Facebook, Reddit, X
- [ ] Talia do co najmniej 150 pytań: dla par, ostre, przeszłość, alkohol i używki, zagadki na refleks, przerywniki
- [ ] Teksty i żarty bierz z aktualnych polskich memów, nie z głowy. Przy okazji zbieraj hasła do punktu 6
- [ ] Pisz normalnie, po polsku, z wulgaryzmami, tak jak w obecnej talii. Grzeczne pytania wypad
- [ ] Co najmniej 20 rund „co to za mem”, tylko polskie, z TikTokiem na rozwiązanie. Do `mem(…)` na końcu dopisujesz numer z linku `/video/123…`
- [ ] Obejrzyj każdy film w grze na telewizorze: czy się odtwarza, czy ma dźwięk, czy nie został usunięty

**Gotowe, gdy:** dwie partie z rzędu prawie bez powtórek i każdy TikTok się odpala.
**Skille:** `deep-research`, `agent-browser` (najpierw `npm i -g agent-browser && agent-browser install`). **Technologie:** TypeScript, TikTok embed.

## 3. Próba generalna (konieczne)

- [ ] Prawdziwy telewizor i 4 prawdziwe telefony, w tym chociaż jeden iPhone. Do tej pory było testowane tylko w Chrome na komputerze
- [ ] Każda gra od początku do końca, napisy czytelne z kanapy
- [ ] Zablokuj telefon w trakcie gry i wróć: gracz ma wrócić na swoje miejsce

**Skille:** `diagnose` do bugów, `visual-lab` do sprawdzania wyglądu.

## 4. Rajd

- [x] Dostrój prędkość, zakręty i pobocze w `src/gry/rajd/sim.ts`, żeby dało się jechać po kilku piwach
- [x] Druga trasa (tablica `TRASY`) i wybór przed startem
- [x] Dźwięk silnika i stłuczki

**Skille:** `tdd`, `visual-lab`, `frame-review`. **Technologie:** Canvas 2D, Web Audio.

## 5. Sylwester Bros

- [x] Dwa nowe poziomy z klocków w `src/gry/platformowka/poziomy.ts` (test sam sprawdzi, czy da się je przejść)
- [x] Jeden nowy wróg albo power-up
- [x] Dźwięki skoku i monety

**Skille:** `tdd`, `visual-lab`. **Technologie:** Canvas 2D, Web Audio.

## 6. Głuchy telefon

- [ ] **Najpierw to:** wymień hasła w `POMYSLY` w `src/gry/kalambury/gra.ts`. Obecne są wymyślone z głowy i słabe. Poszukaj **aktualnych polskich memów** (TikTok, X, Reddit, Facebook, ostatnie miesiące) i zrób z nich co najmniej 40 haseł
- [ ] Hasło ma się dać narysować w 90 sekund, mieć kilka słów i być znane całej ekipie. Wulgaryzmy mile widziane
- [ ] Głosowanie na najlepszy rysunek po każdej historii; teraz wszyscy dostają po 5 punktów

**Skille:** `deep-research` i `agent-browser` do memów, `grilling` do ustalenia zasad głosowania, potem `tdd`. **Technologie:** Canvas 2D, Pointer Events.

## Skille

`agent-browser` jest już w tym repo. Pozostałe są w prywatnym repo `pawel799/Jakies-gierki-XD-skille`, masz do niego osobne zaproszenie. Sklonuj je obok i skopiuj:

```bash
git clone https://github.com/pawel799/Jakies-gierki-XD-skille.git
cp -r Jakies-gierki-XD-skille/.claude Jakies-gierki-XD/
```

`.gitignore` pilnuje, żeby nie trafiły tutaj, więc nie dodawaj ich na siłę. Potem otwórz folder z grami w Claude Code i wpisz `/nazwa` albo po prostu opisz zadanie.

| Do tego projektu | Kiedy |
|---|---|
| `grilling` | nie wiesz, co dokładnie zrobić: Claude przepytuje cię przed kodem |
| `tdd` | nowa funkcja albo poprawka, najpierw test |
| `diagnose` | coś nie działa i nie wiadomo czemu |
| `deep-research` | research do pytań i memów |
| `agent-browser` | Claude sam klika po stronach |
| `visual-lab`, `frame-review` | zrzuty, porównania, ocena klatek |
| `design-decision` | większa decyzja techniczna |
| `review` | sprawdzenie zmian przed merge |
| `context-gauge` | długa sesja, kończy się kontekst |

Część skilli woła dodatkowe programy; wymagania są w ich `SKILL.md`.

## Przed merge

- [ ] `npm run typecheck` i `npm test`
- [ ] `npm run e2e` (w drugim terminalu `npm run dev`)
- [ ] `/code-review` w Claude Code
