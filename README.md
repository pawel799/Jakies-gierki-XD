# Jakieś gierki XD

Pięć gier na sylwestra. Obraz leci na telewizorze, każdy steruje swoim telefonem w przeglądarce, bez instalowania czegokolwiek. Do 4 graczy.

| Gra | O co chodzi |
|---|---|
| 🍄 Sylwester Bros | Platformówka na wspólnym ekranie: 10 poziomów, latanie, petardy, kebab, skrzynki. Po 5 żyć na głowę i 3 podejścia, więc da się przegrać |
| 🍻 Prawda albo flaszka | Ostre pytania, głosowanie „kto z was”, zagadki na refleks i cytaty. Pas = pijesz |
| 🏁 Rajd Osiedlowy | Wyścigi z widokiem zza auta: 4 trasy z prawdziwymi zakrętami, itemy i spychanie do rowu. Po 11 s rusza radiowóz i kogo dogoni, ten ma zero |
| 🤫 Impostor | Wszyscy dostają hasło na telefon, a jedna osoba tylko podpowiedź. Od 3 graczy |
| 🃏 Poker | Texas Hold'em na żetony, 10 rozdań. Krupier i stół na telewizorze, karty i stawki na telefonie |

## Uruchomienie

Potrzebny Node 22.18 lub nowszy.

```bash
npm install
npm run dev
```

Na telewizorze otwórz `http://IP-KOMPUTERA:8787` (nie `localhost`, bo telefon go nie otworzy; IP pokaże `ipconfig`). Telefony w tym samym Wi-Fi skanują kod QR albo wchodzą na `/pad` i wpisują 4 litery.

Pierwszy gracz wybiera grę na swoim telefonie i ma przycisk „↩ Menu”. Odświeżenie telewizora zostawia ten sam pokój i punkty; świeży kod daje „Nowy pokój” w menu. Do testów w pojedynkę otwórz kilka kart: `/pad?k=KOD&gracz=1`, `/pad?k=KOD&gracz=2`.

| Polecenie | Co robi |
|---|---|
| `npm run typecheck` | sprawdza typy |
| `npm test` | testy logiki; boty przechodzą każdy poziom platformówki i każdą trasę rajdu |
| `npm run e2e` | telewizor + 4 telefony w prawdziwym Chrome (w drugim terminalu musi chodzić `npm run dev`) |
| `npm run deploy` | testy, build i wrzucenie na Cloudflare (raz wcześniej `npx wrangler login`) |

## Technologie

| Co | Czym |
|---|---|
| Język | TypeScript, bez frameworka |
| Grafika | Canvas 2D (platformówka, rajd), HTML i CSS (menu, pytania, impostor, poker) |
| Budowanie | Vite: `index.html` to telewizor, `pad.html` to telefon |
| Hosting | Cloudflare Workers, jeden Worker na stronę i API |
| Pokoje na żywo | Durable Objects + WebSocket |
| Kod QR | `qrcode` |
| Testy | wbudowany `node --test`, Playwright z Chrome |

## Jak to działa

Gra liczy się w przeglądarce na telewizorze. Telefon wysyła tylko to, co robi gracz, a telewizor odsyła mu, co ma pokazać. Worker w środku przekazuje wiadomości w ramach pokoju.

| Ścieżka | Co tam jest |
|---|---|
| `src/worker/` | Worker i pokoje |
| `src/protokol.ts` | wiadomości TV ↔ telefon |
| `src/tv/main.ts` | menu, gracze, wyniki |
| `src/pad/main.ts` | ekrany telefonu: pad, wybór, tajna karta, poker |
| `src/gry/` | gry, każda w swoim folderze; wspólny interfejs w `gra.ts` |
| `src/gry/pytania/talia.ts` | pytania, nowe = nowa linijka |
| `src/gry/platformowka/poziomy.ts` | poziomy z klocków |
| `src/gry/rajd/trasy.ts` | trasy: lista punktów, przez które idzie droga |
| `src/gry/impostor/hasla.ts` | hasła i podpowiedzi do Impostora, nowe = nowa linijka |
| `.claude/skills/` | skille dla Claude Code; `agent-browser` pochodzi z [vercel-labs/agent-browser](https://github.com/vercel-labs/agent-browser) (Apache-2.0), resztę ekipa ma osobno |

Pomysł na układ (telewizor prowadzi grę, pokój w Durable Object) pochodzi z [Partyline](https://github.com/VedSoni-dev/partyline). Kod jest napisany od nowa.
