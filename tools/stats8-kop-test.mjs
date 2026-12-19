// 📊 Köp- och felmätningen (js/core/stats8.js version 2 + js/core/kop.js, Carl 19 dec). Appen körs med en låtsad
// Capacitor (NativePurchases som Apples sandlåda) och ?stats8=1. Alla anrop till stats.8bitcat.io fångas här och
// släpps aldrig igenom. Vi kontrollerar att kroppen har k (kanal) och sn (session), och att köphändelserna kommer
// som objekt med sku, pris, valuta och plats:
//   butik_oppnad (mobil, dockskap, petaffar, onskemal) → kop_start → kop (12, SEK) · kop_avbrutet · kop_vantar · kop_fel
//   aterstall (bara när spelaren trycker) · fler_spel_tryck · inga gamla «kop»-strängar
//   node tools/stats8-kop-test.mjs   (SMOKE_PORT=62058)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || 62058;
let fel = 0;
const ok = (v, t) => { console.log((v ? 'ok: ' : 'FEL: ') + t); if (!v) fel++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SKU = 'io.eightbitcat.pixelcity.';
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1200, height: 760 } });
const p = await ctx.newPage();
const errs = [], kroppar = [];
p.on('pageerror', (e) => errs.push(e.message));
await ctx.route('https://stats.8bitcat.io/**', async (r) => {   // fånga – skicka aldrig till den riktiga servern
  try { kroppar.push(JSON.parse(r.request().postData() || '{}')); } catch { kroppar.push({ trasig: true }); }
  await r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
});
await p.addInitScript(({ SKU }) => {
  Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });
  const I = (window.__iap = { mode: 'ok', n: 100, purchases: [] });
  window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
    getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, title: id, price: 12, priceString: '12,00 kr', currencyCode: 'SEK' })) }),
    purchaseProduct: async (o) => {
      if (I.mode === 'cancel') throw new Error('User cancelled');
      if (I.mode === 'pending') throw new Error('Transaction pending');
      if (I.mode === 'fel') throw new Error('Network error: StoreKit unavailable');
      return { transactionId: 'tx' + (++I.n), productIdentifier: o.productIdentifier };
    },
    restorePurchases: async () => {},
    getPurchases: async () => ({ purchases: I.purchases }),
    addListener: async () => ({ remove() {} }),
  } } };
}, { SKU });
await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu&stats8=1&world=st8${Date.now().toString(36)}`, { waitUntil: 'domcontentloaded' });
await p.evaluate(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Mätis', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 13 * 60, money: 900, hunger: 70, energy: 80, home: 'husvagn', fridge: {}, jobs: {}, earned: 0, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] } }));
});
await p.reload();
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await sleep(900);
const D = (fn, a) => p.evaluate(fn, a);
const stang = () => D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
await stang();
ok(await D(() => window.stats8?.version === 2), 'stats8 version 2 är laddad');

async function kopKnapp(id) {
  const tab = await D((id) => document.querySelector(`#modal [data-kop="${id}"]`)?.closest('[data-flik]')?.dataset.flik, id);
  if (tab) { await p.click(`#modal [data-tab="${tab}"]`); await sleep(150); }
  await p.click(`#modal [data-kop="${id}"]`); await sleep(500);
}
// 1. butiken från mobilen, och fyra köpförsök: ok, avbrutet, väntar, fel
await D(() => document.querySelector('#hud-mobil').click()); await sleep(200);
await p.click('#mobilen [data-app="butik"]'); await sleep(400);
await p.waitForFunction(() => document.querySelectorAll('#modal:not(.hidden) [data-kop]:not([disabled])').length >= 1, null, { timeout: 5000 });
for (const m of ['ok', 'cancel', 'pending', 'fel']) { await D((m) => (window.__iap.mode = m), m); await kopKnapp('pengar1000'); }
// Återställ köp (tryck) → aterstall
await D(() => [...document.querySelectorAll('#modal button')].find((b) => /Återställ köp/.test(b.textContent))?.click()); await sleep(400);
await stang();
// 2. de andra butiksplatserna
await D(() => SF.go && 0); // (inget)
await D(() => { window.SF.app?.openButik?.({ flik: 'dock' }); }); await sleep(200); await stang();
await D(async () => { const m = await import('/js/core/kop.js'); m.openButik(window.SF.app || window.SF, { flik: 'dock' }); m.openButik(window.SF.app || window.SF, { bara: 'djur' }); await m.onskePriser(); }); await sleep(300); await stang();
// 3. Fler spel
await D(async () => { const m = await import('/js/core/flerspel.js'); m.openFlerspel?.(); }); await sleep(800);
await D(() => { const a = document.querySelector('#modal .fler-app'); if (a) { a.addEventListener('click', (e) => e.preventDefault(), { once: true }); a.click(); } }); await sleep(200);
await stang();
// tvinga sändning: sidan göms (som när appen läggs undan)
await D(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
await sleep(1500);
await D(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); window.stats8?.skicka?.(); });
await sleep(1500);

const h = kroppar.flatMap((k) => (k.h || []).map((x) => (typeof x === 'string' ? { n: x } : x)));
const namn = (x) => x.n || x.namn || x.h || x.e;
const av = (n) => h.filter((x) => namn(x) === n);
console.log('  fångat:', kroppar.length, 'sändningar,', h.length, 'händelser:', [...new Set(h.map(namn))].join(', '));
ok(kroppar.length > 0, 'appen skickar till stats.8bitcat.io (fångat här, inte skickat)');
// (k: i appen sätts kanalen av native-delen, Stats8Brygga – README steg 4, kommer med nästa bygge. Utan den är k tom och
// servern räknar sändningen som App Store. Här kör vi som app, så k ska vara tom, inte «dev» eller «webb».)
ok(kroppar.every((k) => k.a === 'pixelcity' && k.sn && !k.k && k.p !== 'webb'), `kroppen har a=pixelcity, sn (session ${kroppar[0]?.sn}), plattform ${kroppar[0]?.p} och ingen kanal utan bryggan`);
const platser = av('butik_oppnad').map((x) => x.plats || x.f?.plats || x.d?.plats);
ok(['mobil', 'dockskap', 'petaffar', 'onskemal'].every((q) => platser.includes(q)), `butiksplatserna mäts: ${platser.join(', ')}`);
const falt = (x, k) => x?.[k] ?? x?.f?.[k] ?? x?.d?.[k];
const kop = av('kop')[0];
ok(kop && falt(kop, 'sku') === SKU + 'pengar.1000' && Number(falt(kop, 'pris')) === 12 && falt(kop, 'valuta') === 'SEK' && falt(kop, 'plats') === 'mobil', `köpet har sku, pris 12, SEK och plats mobil (${JSON.stringify(kop)})`);
ok(av('kop').length === 1, 'ett köp räknas en gång');
ok(av('kop_start').length === 4, `kop_start före varje köpruta (${av('kop_start').length})`);
ok(falt(av('kop_avbrutet')[0], 'orsak') === 'avbrutet', 'avbrutet köp mäts');
ok(av('kop_vantar').length === 1, '«Be om att få köpa» mäts som kop_vantar');
ok(/StoreKit/.test(falt(av('kop_fel')[0], 'fel') || ''), 'misslyckat köp mäts med feltexten');
ok(av('aterstall').length === 1, 'Återställ köp mäts (bara trycket, inte den tysta vid start)');
ok(av('fler_spel_tryck').length === 1, 'tryck i Fler spel mäts');
ok(!errs.length, 'inga fel i sidan' + (errs.length ? ': ' + errs.join(' | ') : ''));
await browser.close();
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);
