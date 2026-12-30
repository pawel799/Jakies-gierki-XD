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
    await tel.getByRole("button", { name: "Rajd Osiedlowy" }).waitFor();
    martwe = 1;
    await tel.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    for (let i = 0; i < 80 && polaczen < 2; i++) await spij(100);
    assert.equal(polaczen, 2, "telefon nie połączył się ponownie");
    await spij(500);
    await tel.getByRole("button", { name: "Rajd Osiedlowy" }).click();
    await tel.getByRole("button", { name: "Zakopianka" }).waitFor({ timeout: 5000 });
    assert.equal(await tv.locator(".trasy article").count(), 4);
    // Odpowiedź wysłana w martwe gniazdo nie może przepaść.
    martwe = 2;
    await tel.getByRole("button", { name: "Zakopianka" }).click();
    await tel.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await tel.locator(".guzik.a").waitFor({ timeout: 10000 });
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
    await spij(6500);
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

  async nowy() {
    const { tv, tel, kod } = await pokoj("nowy");
    const zegar = tv.locator(".odliczanie");
    const przed = await zegar.textContent();
    assert.match(przed, /^(Do \d{4}: |Szczęśliwego)/);
    if (przed.startsWith("Do")) { await spij(1500); assert.notEqual(await zegar.textContent(), przed, "odliczanie stoi"); }
    await zrzut(tv, "odliczanie");
    await tv.getByRole("button", { name: "Nowy pokój" }).click();
    assert.equal(await tv.locator(".kod").textContent(), kod); // pierwsze kliknięcie tylko pyta
    await tv.getByRole("button", { name: "Na pewno?" }).click();
    await tv.waitForFunction((stary) => { const k = document.querySelector(".kod")?.textContent; return k && k !== stary; }, kod);
    assert.equal(await tv.locator(".gracz.pusty").count(), 4);
    await zrzut(tv, "menu-puste");
    const nowyKod = await tv.locator(".kod").textContent();
    for (const t of tel) await t.locator(".info", { hasText: "nowy pokój" }).waitFor();
    await tel[0].getByLabel("Kod pokoju").fill(nowyKod);
    await tel[0].getByRole("button", { name: "Wchodzę" }).click(); // imię telefon pamięta
    await tv.locator(".gracz b", { hasText: "Pawel" }).waitFor();
    // Zwykłe odświeżenie dalej trzyma ten sam pokój.
    await tv.reload();
    await tv.locator(".kod", { hasText: nowyKod }).waitFor();
  },

  async impostor() {
    const p = await pokoj("impostor");
    await graj(p.tel, "Impostor");
    const podejrzyj = async (t) => { // hasło widać tylko pod palcem
      await t.locator(".tajna").waitFor();
      assert.doesNotMatch(await t.locator(".tajna").textContent(), /IMPOSTOR/);
      await t.locator(".tajna").evaluate((e) => { e.setPointerCapture = () => {}; });
      await t.locator(".tajna").dispatchEvent("pointerdown", { pointerId: 1 });
      const x = await t.locator(".tajna b").textContent();
      if (x === "JESTEŚ IMPOSTOREM") await zrzut(t, "tel-impostor"); else await zrzut(t, "tel-haslo");
      await t.locator(".tajna").dispatchEvent("pointerup", { pointerId: 1 });
      return x;
    };
    let suma = 0;
    for (let runda = 1; runda <= 5; runda++) {
      await p.tv.locator(".dzial", { hasText: `Runda ${runda}/5` }).waitFor();
      let hasla = await Promise.all(p.tel.map(podejrzyj));
      if (runda === 1) { // ktoś nie zna hasła: wszyscy dostają nowe
        const stare = hasla.find((x) => x !== "JESTEŚ IMPOSTOREM");
        await p.tel[1].getByRole("button", { name: "Nie znam" }).click();
        await spij(500);
        hasla = await Promise.all(p.tel.map(podejrzyj));
        assert.ok(!hasla.includes(stare));
      }
      const imp = hasla.indexOf("JESTEŚ IMPOSTOREM"), haslo = hasla.find((_, i) => i !== imp);
      assert.equal(hasla.filter((x) => x === haslo).length, 3);
      assert.ok(!(await p.tv.locator(".quiz").textContent()).includes(haslo), "telewizor zdradza hasło");
      await Promise.all(p.tel.map((t) => t.getByRole("button", { name: "Kumam" }).click()));
      for (let k = 0; k < 8; k++) {
        await p.tv.locator(".dzial", { hasText: `kółko ${Math.floor(k / 4) + 1}/2` }).waitFor();
        if (!k && runda === 1) await zrzut(p.tv, "impostor-slowo");
        const imie = (await p.tv.locator(".kto").textContent()).split(" ").pop();
        await p.tel[IMIONA.indexOf(imie)].getByRole("button", { name: "Powiedziane" }).click();
        await spij(250);
      }
      for (const t of p.tel.slice(0, 3)) await t.getByRole("button", { name: "Dawaj głosowanie" }).click();
      await p.tel[0].getByRole("heading", { name: "Kto jest impostorem?" }).waitFor();
      const zlapia = runda % 2 === 1, kozioł = (imp + 1) % 4;
      for (const [i, t] of p.tel.entries()) {
        const na = zlapia ? (i === imp ? kozioł : imp) : i === kozioł ? imp : kozioł;
        await t.getByRole("button", { name: IMIONA[na] }).click();
      }
      if (zlapia) {
        await p.tel[imp].getByRole("heading", { name: "Wpadłeś!" }).waitFor();
        if (runda === 3) await p.tel[imp].getByRole("button", { name: haslo, exact: true }).click();
        else await p.tel[imp].locator(".opcja").filter({ hasNotText: haslo }).first().click();
      }
      suma += !zlapia ? 15 : runda === 3 ? 10 + 3 * 5 : 3 * 10;
      await p.tv.locator(".kto", { hasText: haslo }).waitFor();
      if (runda === 1) await zrzut(p.tv, "impostor-wynik");
      await spij(2300);
      await p.tel[2].getByRole("button", { name: /Następna runda|Koniec gry/ }).click();
    }
    await p.tv.locator(".wyniki").waitFor();
    assert.equal((await p.tv.locator(".wyniki span").allTextContents()).reduce((s, x) => s + Number(x.match(/\+(\d+)$/)[1]), 0), suma);
  },

  async poker() {
    const p = await pokoj("poker");
    await graj(p.tel, "Poker");
    await p.tel[3].locator(".rekap .kg").first().waitFor();
    assert.equal(await p.tv.locator(".miejsce .kg.tyl").count(), 8); // na telewizorze same rewersy
    await zrzut(p.tv, "poker");
    let pokazane = false, podbite = false;
    for (let ruch = 0; ruch < 60 && !pokazane; ruch++) {
      const kto = await Promise.any(p.tel.map((t, i) => t.locator(".pasuj").waitFor({ timeout: 9000 }).then(() => i))).catch(() => -1);
      if (kto < 0) break;
      const t = p.tel[kto];
      if (!podbite && await t.locator(".podbij").isVisible()) {
        podbite = true;
        await t.getByRole("button", { name: "Pula" }).click();
        await zrzut(t, "tel-poker");
        await t.locator(".podbij").click();
      } else await t.locator(".akcje .duzy").first().click();
      await t.locator(".pasuj").waitFor({ state: "detached", timeout: 3000 });
      if (await p.tv.locator(".wygral").first().isVisible()) { pokazane = true; await zrzut(p.tv, "poker-wynik"); await zrzut(p.tel[0], "tel-poker-koniec"); }
      else await spij(150);
    }
    if (!pokazane) { await p.tv.locator(".wygral").first().waitFor({ timeout: 8000 }); await zrzut(p.tv, "poker-wynik"); }
    assert.ok(podbite);
    assert.equal(await p.tv.locator(".miejsce .kg.tyl").count(), 0);
    const kasa = (await p.tv.locator(".kasa").allTextContents()).map((x) => Number(x.match(/\d+/)[0]));
    assert.equal(kasa.reduce((a, b) => a + b), 4000);
    await doMenu(p);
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
