// Odliczanie do Nowego Roku w nagłówku menu.
const DZIEN = 24 * 3600_000;
const dwie = (n: number) => String(n).padStart(2, "0");

/** Zawsze polska północ (23:00 UTC w sylwestra), więc strefa ustawiona na telewizorze nie ma znaczenia. */
export function odliczanie(teraz: number): string {
  const rok = new Date(teraz + 3600_000).getUTCFullYear(); // w zimie Polska to UTC+1
  if (teraz < Date.UTC(rok, 0, 2) - 3600_000) return `Szczęśliwego ${rok}! 🎆`;
  const s = Math.ceil((Date.UTC(rok + 1, 0, 1) - 3600_000 - teraz) / 1000);
  const dni = Math.floor(s / (DZIEN / 1000));
  const godziny = Math.floor(s / 3600) % 24;
  return `Do ${rok + 1}: ${dni ? `${dni} d ` : ""}${dwie(godziny)}:${dwie(Math.floor(s / 60) % 60)}:${dwie(s % 60)}`;
}

let poprawka = 0;
/** Zegary w telewizorach potrafią się spóźniać, więc czas bierzemy z odpowiedzi serwera. */
export function nastawZegar(r: Response) {
  const serwer = Date.parse(r.headers.get("date") ?? "");
  if (serwer) poprawka = serwer + 500 - Date.now(); // nagłówek ma pełne sekundy, więc średnio brakuje pół
}

export function tykaj(e: HTMLElement) {
  const pokaz = () => {
    const tekst = odliczanie(Date.now() + poprawka);
    if (e.textContent !== tekst) e.textContent = tekst;
  };
  pokaz();
  const co = setInterval(() => (e.isConnected ? pokaz() : clearInterval(co)), 200);
  return e;
}
