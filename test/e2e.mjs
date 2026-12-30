// Telewizor + 4 telefony w prawdziwym Chrome. Najpierw `npm run dev`, potem `npm run e2e`.
// Bez Chrome: PRZEGLADARKA=msedge npm run e2e.
// Każda gra ma własny pokój, wszystkie lecą równolegle. Zrzuty lądują w test/zrzuty/.
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { connect } from "node:net";
import { chromium } from "playwright-core";

const URL_ = process.env.URL_GRY ?? "http://127.0.0.1:8787";
const IMIONA = ["Pawel", "Olaf", "Kasia", "Zuza"];
mkdirSync("test/zrzuty", { recursive: true });
const zrzut = (s, n) => s.screenshot({ path: `test/zrzuty/${n}.png` });
const spij = (ms) => new Promise((r) => setTimeout(r, ms));

const chrome = await chromium.launch({ channel: process.env.PRZEGLADARKA ?? "chrome", args: ["--disable-background-timer-throttling", "--disable-renderer-backgrounding"] });
const bledy = [];

async function pokoj(nazwa, obrot = "pion") {
  const tvCtx = await chrome.newContext({ viewport: { width: 1280, height: 720 } });
  const tv = await tvCtx.newPage();
  tv.on("pageerror", (e) => bledy.push(`${nazwa} tv: ${e}`));
  await tv.goto(URL_);
  const kod = await tv.locator(".kod").textContent();
  const tel = [];
  for (const imie of IMIONA) {
    const ctx = await chrome.newContext({ viewport: obrot === "pion" ? { width: 390, height: 780 } : { width: 780, height: 390 }, hasTouch: true, isMobile: true });
    const p = await ctx.newPage();
    p.on("pageerror", (e) => bledy.push(`${nazwa} ${imie}: ${e}`));
    await p.goto(`${URL_}/pad?k=${kod}`);
    await p.getByLabel("Imię").fill(imie);
    await p.getByRole("button", { name: "Wchodzę" }).click();
    await p.locator(".widok").waitFor();
    tel.push(p);
  }
  await tv.locator(".gracz b", { hasText: "Zuza" }).waitFor();
  return { tv, tel, kod };
}
const graj = (tel, nazwa) => tel[0].getByRole("button", { name: nazwa }).click();
const doMenu = async ({ tv, tel }) => {
  // Nowy widok między stuknięciami przywraca „↩ Menu”, więc w razie czego zaczynamy od nowa.
  for (let proba = 0; proba < 5 && !(await tv.locator(".kafelki").isVisible()); proba++) {
    await tel[0].getByRole("button", { name: "↩ Menu" }).click({ timeout: 3000 }).catch(() => {});
    await tel[0].getByRole("button", { name: "Na pewno?" }).click({ timeout: 1000 }).catch(() => {});
    await tv.locator(".kafelki").waitFor({ timeout: 1000 }).catch(() => {});
  }
  await tv.locator(".kafelki").waitFor({ timeout: 1000 });
};
const trzymaj = (p, klasa, typ) => p.locator(`.guzik.${klasa}`).dispatchEvent(typ, { pointerId: 1, bubbles: true });

const TESTY = {
  // Zablokowany telefon: gniazdo wygląda na otwarte, ale nic już nie przechodzi. Po odblokowaniu gracz ma wrócić na swoje miejsce.
  async powrot() {
    const tvCtx = await chrome.newContext({ viewport: { width: 1280, height: 720 } });
    const tv = await tvCtx.newPage();
    await tv.goto(URL_);
    const kod = await tv.locator(".kod").textContent();
    const tel = await (await chrome.newContext({ viewport: { width: 390, height: 780 } })).newPage();
    tel.on("pageerror", (e) => bledy.push(`powrot: ${e}`));
    let martwe = 0, polaczen = 0;
    await tel.routeWebSocket(/\/api\/pokoj\//, (ws) => {
      const nr = ++polaczen, serwer = ws.connectToServer();
      ws.onMessage((m) => { if (nr > martwe) serwer.send(m); });
      serwer.onMessage((m) => { if (nr > martwe) ws.send(m); });
    });
    await tel.goto(`${URL_}/pad?k=${kod}`);
    await tel.getByLabel("Imię").fill("Olaf");
    await tel.getByRole("button", { name: "Wchodzę" }).click();
    await tel.getByRole("button", { name: "Głuchy telefon" }).waitFor();
    martwe = 1;
    await tel.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    for (let i = 0; i < 80 && polaczen < 2; i++) await spij(100);
    assert.equal(polaczen, 2, "telefon nie połączył się ponownie");
    await spij(500);
    await tel.getByRole("button", { name: "Głuchy telefon" }).click();
    await tel.locator("textarea").waitFor({ timeout: 5000 });
    assert.equal(await tv.locator(".odpowiedzi span").count(), 1); // ten sam gracz, a nie drugi
    // Odpowiedź wysłana w martwe gniazdo nie może przepaść.
    martwe = 2;
    await tel.locator("textarea").fill("Haslo z windy");
    await tel.getByRole("button", { name: "Gotowe" }).click();
    await tel.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await tel.locator(".widok.rysuj h1", { hasText: "Haslo z windy" }).waitFor({ timeout: 10000 });
  },

  // Sieć mrugnęła, a palec dalej trzyma gaz: telewizor po powrocie puszcza guziki, więc telefon musi je zgłosić jeszcze raz.
  async gaz() {
    const tv = await (await chrome.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
    await tv.goto(URL_);
    const kod = await tv.locator(".kod").textContent();
    const tel = await (await chrome.newContext({ viewport: { width: 780, height: 390 } })).newPage();
    tel.on("pageerror", (e) => bledy.push(`gaz: ${e}`));
    let polaczen = 0;
    const drugie = [];
    await tel.routeWebSocket(/\/api\/pokoj\//, (ws) => {
      const nr = ++polaczen, serwer = ws.connectToServer();
      ws.onMessage((m) => { if (nr === 2) drugie.push(m); serwer.send(m); });
      serwer.onMessage((m) => { if (nr === 1 && m === "pong") return; ws.send(m); });
    });
    await tel.goto(`${URL_}/pad?k=${kod}`);
    await tel.getByLabel("Imię").fill("Olaf");
    await tel.getByRole("button", { name: "Wchodzę" }).click();
    await tel.getByRole("button", { name: "Rajd Osiedlowy" }).click();
    await tel.getByRole("button", { name: "Zakopianka" }).click();
    await tel.locator(".guzik.a").hover();
    await tel.mouse.down();
    await tel.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    for (let i = 0; i < 80 && drugie.length < 2; i++) await spij(100);
    assert.deepEqual(drugie.slice(0, 2).map((m) => JSON.parse(m)).map((m) => [m.t, m.b, m.wcisniety]), [["wchodze", undefined, undefined], ["btn", "a", true]]);
  },

  // Telefony i telewizor, które znikają bez pożegnania: surowe TCP, nikt nie odpowiada na zamknięcie gniazda.
  async zerwane() {
    const { hostname, port } = new URL(URL_);
    if (!URL_.startsWith("http://")) return; // tylko lokalnie
    const martwy = (sciezka) => new Promise((ok, zle) => {
      const s = connect(Number(port) || 80, hostname, () => s.write(`GET ${sciezka} HTTP/1.1\r\nHost: ${hostname}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: MDEyMzQ1Njc4OWFiY2RlZg==\r\nSec-WebSocket-Version: 13\r\n\r\n`));
      s.once("data", ok).on("error", zle);
    });
    const zywy = (sciezka) => new Promise((ok, zle) => {
      const w = new WebSocket(URL_.replace("http", "ws") + sciezka), odebrane = [];
      w.onmessage = (e) => odebrane.push(e.data);
      w.onclose = (e) => zle(new Error(`odmowa: ${e.reason}`));
      w.onopen = () => ok({ w, odebrane });
    });
    const { kod, klucz } = await (await fetch(`${URL_}/api/nowy`, { method: "POST" })).json();
    const b = `/api/pokoj/${kod}/ws?`;
    await martwy(`${b}rola=tv&klucz=${klucz}`);
    const tv = await zywy(`${b}rola=tv&klucz=${klucz}`);
    for (let i = 0; i < 9; i++) await martwy(`${b}rola=pad&pid=telefon1`); // więcej niż miejsc w pokoju
    const tel = await zywy(`${b}rola=pad&pid=telefon1`);
    await spij(300);
    tel.w.send(JSON.stringify({ t: "menu" }));
    tv.w.send(JSON.stringify({ do: "telefon1", m: { t: "pelno" } }));
    await spij(700);
    assert.ok(tv.odebrane.some((m) => m.includes('"menu"')), "telewizor po powrocie nie słyszy telefonu");
    assert.ok(tel.odebrane.some((m) => m.includes("pelno")), "telefon po powrocie nie słyszy telewizora");
  },

  async platformowka() {
    const p = await pokoj("platformowka", "poziom");
    await zrzut(p.tv, "menu");
    await zrzut(p.tel[0], "tel-menu");
    await graj(p.tel, "Sylwester Bros");
    await p.tel[3].locator(".guzik.a").waitFor();
    await zrzut(p.tel[1], "tel-pad");
    await spij(3000);
    const skok = async (t) => { await t.locator(".guzik.a").tap(); };
    await p.tel[0].locator(".guzik.prawo").evaluate((e) => { e.setPointerCapture = () => {}; });
    await trzymaj(p.tel[0], "prawo", "pointerdown");
    for (let i = 0; i < 6; i++) { await spij(500); await skok(p.tel[i % 4]); }
    await zrzut(p.tv, "platformowka");
    await doMenu(p);
  },

  async rajd() {
    const p = await pokoj("rajd", "poziom");
    await graj(p.tel, "Rajd Osiedlowy");
    await Promise.all(p.tel.map((t) => t.getByRole("button", { name: "Zakopianka" }).click()));
    await p.tel[3].locator(".guzik.a").waitFor();
    for (const t of p.tel) { await t.locator(".guzik.a").evaluate((e) => { e.setPointerCapture = () => {}; }); await trzymaj(t, "a", "pointerdown"); }
    await spij(7000);
    await zrzut(p.tv, "rajd");
    // Gracz znika w trakcie i wraca: dostaje z powrotem swój pad.
    await p.tel[2].reload();
    await p.tel[2].locator(".guzik.a").waitFor();
    await doMenu(p);
  },

  async pytania() {
    const p = await pokoj("pytania");
    await p.tv.route("https://www.tiktok.com/**", (r) => r.abort()); // prawdziwy film trwa do minuty, a tu sprawdzamy, że bez niego gra idzie dalej
    await graj(p.tel, "Prawda albo flaszka");
    for (let r = 1; r <= 6; r++) {
      await p.tv.locator(".dzial", { hasText: `${r}/16` }).waitFor({ timeout: 15000 });
      await spij(300);
      if (r === 1) { await zrzut(p.tv, "pytania"); }
      for (const t of p.tel) {
        const o = t.locator(".opcja").first();
        if (await o.isVisible().catch(() => false)) await o.click({ timeout: 1000 }).catch(() => {});
      }
      await p.tv.locator(".rozwiazanie").waitFor({ timeout: 5000 });
      if (r === 2) await zrzut(p.tv, "pytania-wynik");
    }
    await doMenu(p);
  },

  async kalambury() {
    const p = await pokoj("kalambury");
    await graj(p.tel, "Głuchy telefon");
    const rysuj = async (t, i) => {
      const b = await t.locator(".kartka").boundingBox();
      for (let k = 0; k < 3; k++) {
        await t.mouse.move(b.x + 40, b.y + 60 + k * 60 + i * 10);
        await t.mouse.down();
        await t.mouse.move(b.x + b.width - 50, b.y + 100 + k * 50, { steps: 6 });
        await t.mouse.up();
      }
    };
    const pisz = (t, tekst) => t.locator("textarea").fill(tekst).then(() => t.getByRole("button", { name: "Gotowe" }).click());
    await Promise.all(p.tel.map((t, i) => pisz(t, `Haslo ${IMIONA[i]}`)));
    await Promise.all(p.tel.map((t) => t.locator(".widok.rysuj").waitFor()));
    assert.match(await p.tel[1].locator("h1").textContent(), /Haslo Kasia/); // Olaf rysuje hasło kolejnej osoby
    await rysuj(p.tel[0], 0);
    // Odświeżony telewizor wraca do menu tego samego pokoju, z tym samym składem i szefem.
    await p.tv.reload();
    await p.tv.waitForFunction(() => document.querySelectorAll(".gracz:not(.off):not(.pusty)").length === 4);
    assert.deepEqual(await p.tv.locator(".gracz b").allTextContents(), IMIONA);
    await graj(p.tel, "Głuchy telefon");
    await Promise.all(p.tel.map((t) => t.locator("textarea").waitFor()));
    await Promise.all(p.tel.map((t, i) => pisz(t, `Haslo ${IMIONA[i]}`)));
    for (const e of [1, 2, 3]) {
      if (e === 2) {
        await Promise.all(p.tel.map((t) => t.locator(".widok.zgadnij").waitFor()));
        await zrzut(p.tel[0], "tel-zgadnij");
        await Promise.all(p.tel.map((t, i) => pisz(t, `To chyba ${IMIONA[i]}`)));
      } else {
        await Promise.all(p.tel.map((t) => t.locator(".widok.rysuj").waitFor()));
        for (const [i, t] of p.tel.entries()) await rysuj(t, i);
        if (e === 1) await zrzut(p.tel[0], "tel-rysuj");
        await Promise.all(p.tel.map((t) => t.getByRole("button", { name: "Gotowe" }).click()));
      }
    }
    // Telefon może chwilę pokazywać poprzednią stronę, a stare „Dalej” gra ignoruje, więc klikamy do skutku.
    const strona = () => p.tv.evaluate(() => document.querySelector(".wyniki") ? "koniec" : `${document.querySelector(".dzial")?.textContent} ${document.querySelectorAll(".kartki figure").length}`);
    await p.tv.locator(".album").waitFor();
    const glosowanie = p.tv.locator(".dzial", { hasText: "Który rysunek najlepszy" });
    let klikniecia = 0;
    for (; klikniecia < 40 && (await strona()) !== "koniec"; klikniecia++) {
      const k = klikniecia;
      const przed = await strona();
      for (let proba = 0; proba < 40 && (await strona()) === przed; proba++) {
        // W głosowaniu klikają wszyscy, którzy mają na co; autorzy obu rysunków tylko czekają.
        if (await glosowanie.isVisible()) {
          if (!proba) await zrzut(p.tv, "kalambury-glosy");
          for (const t of p.tel) await t.getByRole("button", { name: /^1\. / }).click({ timeout: 250 }).catch(() => {});
        } else await p.tel[k % 4].getByRole("button", { name: "Dalej" }).click({ timeout: 250 }).catch(() => {});
        await spij(100);
      }
      assert.notEqual(await strona(), przed, `album stanął po ${k} kliknięciach`);
      if (k === 2) { await spij(300); await zrzut(p.tv, "kalambury"); }
    }
    await p.tv.locator(".wyniki").waitFor();
    // Cztery historie, w każdej dwa głosy po 5 punktów, do tego 5 za udział dla każdego.
    const suma = (await p.tv.locator(".wyniki span").allTextContents()).reduce((s, x) => s + Number(x.match(/\+(\d+)$/)[1]), 0);
    assert.equal(suma, 4 * 5 + 4 * 2 * 5);
  },
};

const wybrane = process.argv.slice(2);
const wyniki = await Promise.allSettled(Object.entries(TESTY).filter(([n]) => !wybrane.length || wybrane.includes(n)).map(async ([n, f]) => {
  const t = Date.now();
  try { await f(); console.log(`ok   ${n} (${Math.round((Date.now() - t) / 1000)} s)`); }
  catch (e) { console.log(`BŁĄD ${n}: ${String(e?.message ?? e).slice(0, 700)}`); throw e; }
}));
await chrome.close();
if (bledy.length) console.log("Błędy w konsoli:\n" + bledy.join("\n"));
process.exit(bledy.length || wyniki.some((w) => w.status === "rejected") ? 1 : 0);
