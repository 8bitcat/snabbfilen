// 🛍️ «Köpet där man ser varan» (apprapporten 17 dec, p4 och p6, Carls val 22 dec). Sidan körs med en låtsad Capacitor
// (NativePurchases) som i kop-test, och vi kontrollerar att
//   1. Bostadsbyrån: «Finns utan hyra i 🛍️ Butiken» står vid villan och takvåningen – inte vid andra bostäder, inte
//      första gången (guiden), inte när bostaden redan är din och inte på webben. Trycket öppnar Butiken på fliken
//      Bostäder med varan först och inramad. Butiken öppnas aldrig av sig själv.
//   2. Pet mode: ❤️-saldot hemma och i djuraffären öppnar Butikens hjärtan (de tre hjärtpaketen först), med ett gult +.
//   3. Djuraffären: skylten «Djurvännens paket – Startpaket i Butiken» bredvid hjärtana, när man har sitt första djur.
//      Trycket öppnar Djur-fliken med paketet först. Efter ett köp av paketet försvinner skylten. Priset är oförändrat.
//   4. stats8 får varifrån Butiken öppnades (bostadsbyran, pet_hjartan, petaffar_hjartan, petaffar_skylt).
//   5. Telefonen (812×375, ?mobfill) på tyska: texterna är översatta, knappen är stor nog och skylten ryms.
//   node tools/butikvara-test.mjs   (servern på 8788; annan port: SMOKE_PORT=…; bilder: SHOTS=<mapp>)
import fs from 'node:fs';
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const SHOTS = process.env.SHOTS || 'tools/out/butikvara';
fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const errs = [];
const SKU = 'io.eightbitcat.pixelcity.';
const PRIS = { 'folk.kompisgodis': 19, 'pengar.1000': 12, 'pengar.10000': 49, 'bostad.lagenhet': 29, 'bostad.villa': 59, 'bostad.takvaning': 99, 'present.liten': 9, 'present.mellan': 29, 'present.stor': 59, 'dock.tradgard': 29, 'dock.slott': 39, 'evig.motorbat': 49, 'evig.stuga': 39, 'evig.arskort': 29, 'dock.rymd': 39, 'djur.hjartan100': 12, 'djur.hjartan500': 39, 'djur.hjartan1500': 79, 'djur.lekplats': 29, 'djur.tag': 29, 'djur.dumpling': 19, 'djur.katt': 29, 'djur.hund': 29, 'djur.akvarium': 29, 'djur.start': 39, 'onske.silver': 9, 'onske.guld': 29, 'onske.diamant': 99 };
const T = { timeout: 90000 };

async function boot({ app = true, mobile = false, lang = null, kop = null, menu = false } = {}) {
  const ctx = await browser.newContext(mobile ? { viewport: { width: 812, height: 375 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 } : { viewport: { width: 1200, height: 700 } });
  const p = await ctx.newPage();
  p.setDefaultTimeout(90000);
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/favicon|peer|ERR_|Failed to load resource|Could not connect|Lost connection|WebSocket/i.test(m.text()) && errs.push(m.text()));
  await p.addInitScript(({ SKU, PRIS, app }) => {
    window.__butik = [];
    const spion = (s) => { const o = s.butik; s.butik = (pl) => { window.__butik.push(pl); try { return o?.call(s, pl); } catch { /* ok */ } }; return s; };
    let s8 = null;
    Object.defineProperty(window, 'stats8', { configurable: true, get: () => s8, set: (v) => { s8 = v ? spion(v) : v; } });
    if (!app) return;
    const I = (window.__iap = { calls: [], purchases: [], n: 100 });
    window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
      getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, title: id, description: '', price: PRIS[id.slice(SKU.length)], priceString: `${PRIS[id.slice(SKU.length)]},00 kr`, currencyCode: 'SEK' })) }),
      purchaseProduct: async (o) => { I.calls.push(o); return { transactionId: 'tx' + (++I.n), productIdentifier: o.productIdentifier, purchaseDate: new Date().toISOString() }; },
      restorePurchases: async () => {}, getPurchases: async () => ({ purchases: I.purchases }), addListener: async () => ({ remove() {} }),
    } } };
  }, { SKU, PRIS, app });
  const q = `${menu ? 'menu' : 'nomenu'}${mobile ? '&mobfill=1' : ''}${lang ? '&lang=' + lang : ''}&world=bv${Date.now().toString(36)}`;
  await p.goto(`http://localhost:${PORT}/index.html?${q}`, { waitUntil: 'domcontentloaded', ...T });
  await p.evaluate(({ kop, menu }) => {
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
    if (!menu) {
      localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Köpis', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long' }, color: '#ffd23f' }));
      localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 13 * 60, money: 900, bank: 100, hunger: 70, energy: 80, home: 'husvagn', fridge: {}, jobs: {}, earned: 0, mal: { rik: 'latt', lycka: 'normal', utb: 'normal', karr: 'normal' }, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] } }));
    }
    if (kop) localStorage.setItem('snabbfilen_kop', JSON.stringify(kop));
  }, { kop, menu });
  await p.reload({ waitUntil: 'domcontentloaded', ...T });
  if (menu) await p.waitForFunction(() => !!document.querySelector('#menu [data-petmode]'), null, T);
  else {
    await p.waitForFunction(() => !!window.SF?.game, null, T);
    await sleep(900);
    await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; window.SF.go('city'); });
    await sleep(800);
  }
  return { ctx, p };
}
const D = (p, fn, a) => p.evaluate(fn, a);
const stang = (p) => D(p, () => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const oppen = (p) => D(p, () => document.querySelector('#modal:not(.hidden) .dlg')?.dataset.title || '');
const dbg = (p, expr) => p.evaluate(`(() => { const d = window.SF.scene._debug, S = d.store(); return (${expr}); })()`);
const scen = (p, n) => p.waitForFunction((x) => window.SF?.sceneName === x && !!window.SF.scene?._debug, n, T);
const knapp = (p, text) => D(p, (t) => { const el = [...document.querySelectorAll('#modal button')].find((q) => q.textContent.includes(t) && !q.disabled); if (el) el.click(); return !!el; }, text);
// klick med musen på en punkt i spelets logiska pixlar (samma väg som ett riktigt tryck: main.js toLocal)
async function klicka(p, x, y) {
  const c = await D(p, ([x, y]) => { const cv = document.querySelector('#scene'), r = cv.getBoundingClientRect(), v = window.SF.view || { boxX: 0, boxY: 0 }, lw = cv.width / window.SF.pxs, lh = cv.height / window.SF.pxs; return { x: r.left + (x + (v.boxX || 0)) / lw * r.width, y: r.top + (y + (v.boxY || 0)) / lh * r.height }; }, [x, y]);
  await p.mouse.click(c.x, c.y);
}
const mitt = (r) => [r.x + r.w / 2, r.y + r.h / 2];
// djurpanelens rader i ordning, och vilka som är inramade
const djurRader = (p) => D(p, () => [...document.querySelectorAll('#modal .plist[data-flik="djur"] .kop-rad')].map((e) => e.dataset.vara + (e.classList.contains('kop-vald') ? '*' : '')));
const synligFlik = (p) => D(p, () => document.querySelector('#modal .plist:not([hidden])')?.dataset.flik || '');
async function forstaDjuret(p) {
  await D(p, () => document.querySelector('#menu [data-petmode]').click()); await scen(p, 'petaffar'); await sleep(400);
  const fore = await dbg(p, 'd.skylt()');
  await dbg(p, "d.tryckArt('hamster')"); await sleep(200);
  await p.fill('#modal [data-namn]', 'Nöt'); await D(p, () => document.querySelector('#modal .dlg-foot button:not([disabled])')?.click()); await sleep(200);   // (Adoptera, på alla språk)
  return fore;
}

// ---- 1. Bostadsbyrån i appen ----
{
  const { ctx, p } = await boot();
  await D(p, async () => { const m = await import('/js/shops/bostad.js'); m.openHousing(window.SF); }); await sleep(400);
  const L = await D(p, () => [...document.querySelectorAll('#modal [data-butik]')].map((b) => b.dataset.butik + ':' + b.textContent.trim()));
  ok(L.length === 2 && L[0].startsWith('villa:') && L[1].startsWith('takvaning:') && L.every((t) => /Finns utan hyra i 🛍️ Butiken/.test(t)), `Bostadsbyrån: «Finns utan hyra i 🛍️ Butiken» vid villan och takvåningen, inga andra (${L.join(' | ')})`);
  await D(p, () => { document.querySelector('#modal [data-butik="villa"]')?.scrollIntoView({ block: 'center' }); document.querySelector('#toasts').innerHTML = ''; }); await sleep(200);
  await p.screenshot({ path: `${SHOTS}/bostadsbyran.png` });
  ok((await D(p, () => window.__butik.length)) === 0, 'Butiken har inte öppnats av sig själv');
  await p.click('#modal [data-butik="villa"]'); await sleep(500);
  await p.waitForFunction(() => document.querySelectorAll('#modal [data-kop]:not([disabled])').length > 0, null, T).catch(() => {});
  const vald = await D(p, () => [...document.querySelectorAll('#modal .plist[data-flik="bostad"] .kop-rad')].map((e) => e.dataset.vara + (e.classList.contains('kop-vald') ? '*' : '')));
  ok(/Butiken/.test(await oppen(p)) && (await synligFlik(p)) === 'bostad' && vald[0] === 'villa*' && vald.filter((v) => v.endsWith('*')).length === 1, `trycket öppnar Butiken på Bostäder med villan först och inramad (${vald.join(', ')})`);
  ok(await D(p, () => /59,00 kr/.test(document.querySelector('#modal [data-kop="villa"]')?.textContent || '')), 'villan har sitt pris från Apple (59 kr, oförändrat)');
  ok((await D(p, () => window.__butik)).at(-1) === 'bostadsbyran', `stats8: Butiken öppnad från bostadsbyran (${await D(p, () => window.__butik.join())})`);
  await p.screenshot({ path: `${SHOTS}/butik-villa.png` });
  await stang(p);
  await D(p, async () => { const m = await import('/js/shops/bostad.js'); m.openHousing(window.SF); }); await sleep(300);
  await p.click('#modal [data-butik="takvaning"]'); await sleep(400);
  ok((await D(p, () => document.querySelector('#modal .plist[data-flik="bostad"] .kop-rad')?.dataset.vara)) === 'takvaning', 'takvåningens knapp: takvåningen först');
  await stang(p);
  // första gången (guiden): ingen knapp
  await D(p, async () => { const m = await import('/js/shops/bostad.js'); m.openHousing(window.SF, { firstTime: true, onDone() {} }); }); await sleep(300);
  ok((await D(p, () => document.querySelectorAll('#modal [data-butik]').length)) === 0, 'första gången (guiden) står ingen Butik-knapp');
  await stang(p);
  // vanliga Butiken från mobilen: ingen inramad vara, gamla ordningen (paketet först)
  await D(p, () => window.SF.openButik()); await sleep(300);
  const vanlig = await djurRader(p);
  ok(!vanlig.some((v) => v.endsWith('*')) && vanlig[0] === 'djur-start', `Butiken från mobilen: ingen ram, ordningen som förut (${vanlig.slice(0, 3).join(', ')} …)`);
  await stang(p);
  await ctx.close();
}
// villan redan köpt → bara takvåningen
{
  const { ctx, p } = await boot({ kop: { v: 1, pengar: 0, bostader: ['villa'], tx: ['t1'], logg: [] } });
  await D(p, async () => { const m = await import('/js/shops/bostad.js'); m.openHousing(window.SF); }); await sleep(300);
  ok((await D(p, () => [...document.querySelectorAll('#modal [data-butik]')].map((b) => b.dataset.butik).join())) === 'takvaning', 'villan redan din: knappen står bara vid takvåningen');
  await ctx.close();
}
// webben: ingen knapp
{
  const { ctx, p } = await boot({ app: false });
  await D(p, async () => { const m = await import('/js/shops/bostad.js'); m.openHousing(window.SF); }); await sleep(300);
  ok((await D(p, () => document.querySelectorAll('#modal [data-butik]').length)) === 0, 'webben: ingen Butik-knapp hos Bostadsbyrån');
  await ctx.close();
}

// ---- 2–3. Pet mode i appen ----
{
  const { ctx, p } = await boot({ menu: true });
  const fore = await forstaDjuret(p);
  ok(fore === null, 'djuraffären första gången (inget djur): ingen skylt, handlaren pratar om det gratis djuret');
  await knapp(p, 'Handla lite först'); await sleep(500);
  const R = await dbg(p, '({ ...d.rader(), skylt: d.skylt() })');
  ok(!!R.skylt && R.skylt.x + R.skylt.w <= R.hj.x && R.skylt.x > R.butik.x + R.butik.w, `efter första djuret: skylten står bredvid hjärtana (${JSON.stringify(R.skylt)}, hjärtan x ${R.hj.x})`);
  await sleep(2500);
  ok(!(await oppen(p)) && (await D(p, () => window.__butik.length)) === 0, 'ingen ruta dyker upp i djuraffären – Butiken öppnas bara av ett tryck');
  await p.screenshot({ path: `${SHOTS}/djuraffaren-skylt.png` });
  // skylten → Djurvännens paket
  await klicka(p, ...mitt(R.skylt)); await sleep(500);
  await p.waitForFunction(() => document.querySelectorAll('#modal [data-kop]:not([disabled])').length > 0, null, T).catch(() => {});
  const r1 = await djurRader(p);
  ok(/Butiken/.test(await oppen(p)) && (await synligFlik(p)) === 'djur' && r1[0] === 'djur-start*' && r1.filter((v) => v.endsWith('*')).length === 1, `skylten öppnar fliken Djur med Djurvännens paket först och inramat (${r1.slice(0, 3).join(', ')} …)`);
  ok(await D(p, () => /39,00 kr/.test(document.querySelector('#modal [data-kop="djur-start"]')?.textContent || '')), 'paketet kostar som förut (39 kr från Apple)');
  ok((await D(p, () => window.__butik)).at(-1) === 'petaffar_skylt', 'stats8: petaffar_skylt');
  await p.screenshot({ path: `${SHOTS}/butik-djurvannen.png` });
  await stang(p); await sleep(200);
  // ❤️-saldot i affären → hjärtan
  await klicka(p, ...mitt(R.hj)); await sleep(500);
  const r2 = await djurRader(p);
  ok(r2.slice(0, 3).join() === 'djur-hj100*,djur-hj500*,djur-hj1500*' && r2.filter((v) => v.endsWith('*')).length === 3, `❤️-saldot i djuraffären öppnar Butikens hjärtan, alla tre först (${r2.slice(0, 4).join(', ')} …)`);
  ok((await D(p, () => window.__butik)).at(-1) === 'petaffar_hjartan', 'stats8: petaffar_hjartan');
  await p.screenshot({ path: `${SHOTS}/butik-hjartan.png` });
  // köp paketet → skylten försvinner
  await stang(p);
  await klicka(p, ...mitt(R.skylt)); await sleep(400);
  await p.waitForFunction(() => !!document.querySelector('#modal [data-kop="djur-start"]:not([disabled])'), null, T).catch(() => {});
  await p.click('#modal [data-kop="djur-start"]'); await sleep(700);
  await stang(p); await sleep(2600);   // (affären lämnar ut paketet inom 2 s)
  const efter = await dbg(p, '({ skylt: d.skylt(), hj: S.hjartan })');
  ok(efter.skylt === null && efter.hj >= 150, `efter köpet: skylten är borta och paketets 150 hjärtan har kommit (${efter.hj} ❤)`);
  // hemma: ❤️-saldot → hjärtan
  await D(p, () => window.SF.go('petmode')); await scen(p, 'petmode'); await sleep(500);
  await knapp(p, 'Jag förstår'); await stang(p); await sleep(300);
  const Y = await dbg(p, 'd.ytor ? d.ytor().hj : null');
  if (Y) { await klicka(p, ...mitt(Y)); await sleep(500); }
  const r3 = await djurRader(p);
  ok(!!Y && r3[0] === 'djur-hj100*' && (await D(p, () => window.__butik)).at(-1) === 'pet_hjartan', `hemma i Pet mode: ❤️-saldot öppnar Butikens hjärtan (stats8 pet_hjartan; ${r3.slice(0, 3).join(', ')})`);
  await stang(p); await sleep(300);
  await p.screenshot({ path: `${SHOTS}/petmode-hjartan-plus.png` });
  await ctx.close();
}
// webben: ingen skylt, ❤️-saldot gör ingenting
{
  const { ctx, p } = await boot({ menu: true, app: false });
  await forstaDjuret(p); await knapp(p, 'Handla lite först'); await sleep(400);
  const R = await dbg(p, '({ ...d.rader(), skylt: d.skylt() })');
  ok(R.skylt === null && !R.butik, 'webben: ingen skylt och ingen Butik-knapp i djuraffären');
  await klicka(p, ...mitt(R.hj)); await sleep(400);
  ok(!(await oppen(p)), 'webben: ❤️-saldot öppnar ingenting');
  await ctx.close();
}

// ---- 5. telefonen på tyska ----
{
  const { ctx, p } = await boot({ mobile: true, lang: 'de' });
  await D(p, async () => { const m = await import('/js/shops/bostad.js'); m.openHousing(window.SF); }); await sleep(400);
  const b = await D(p, () => { const e = document.querySelector('#modal [data-butik="villa"]'); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { t: e.textContent.trim(), h: Math.round(r.height), inne: r.right <= innerWidth && r.left >= 0 }; });
  ok(!!b && b.t === 'Ohne Miete im 🛍️ Shop' && b.inne, `telefon, tyska: knappen heter «${b?.t}» och ryms på skärmen`);
  ok(!!b && b.h >= 40, `telefon: knappen är ${b?.h} px hög (44 punkter i den skalade sidan)`);
  await sleep(200); await p.screenshot({ path: `${SHOTS}/tel-de-bostadsbyran.png` });
  await p.click('#modal [data-butik="villa"]'); await sleep(600);
  ok((await D(p, () => document.querySelector('#modal .plist[data-flik="bostad"] .kop-vald')?.dataset.vara)) === 'villa', 'telefon: Butiken på Bostäder med villan inramad');
  await p.screenshot({ path: `${SHOTS}/tel-de-butik-villa.png` });
  await ctx.close();
}
{
  const { ctx, p } = await boot({ mobile: true, lang: 'de', menu: true });
  await forstaDjuret(p); await stang(p); await sleep(600);
  const R = await dbg(p, '({ ...d.rader(), skylt: d.skylt(), W: window.SF.W })');
  const tx = await D(p, async () => { const i = await import('/js/core/i18n.js'); return [i.$t('Djurvännens paket'), i.$t('Startpaket i Butiken')]; });
  ok(!!R.skylt && R.skylt.x > R.butik.x + R.butik.w && R.skylt.x + R.skylt.w <= R.hj.x && tx.join() === 'Paket für Tierfreunde,Starterpaket im Shop', `telefon, tyska: skylten «${tx.join(' / ')}» ryms mellan knapparna och hjärtana (${R.skylt?.x}–${R.skylt ? R.skylt.x + R.skylt.w : '?'} av ${R.W})`);
  await p.screenshot({ path: `${SHOTS}/tel-de-djuraffaren.png` });
  await klicka(p, ...mitt(R.skylt)); await sleep(600);
  ok((await djurRader(p))[0] === 'djur-start*', 'telefon: trycket på skylten öppnar paketet i Butiken');
  await p.screenshot({ path: `${SHOTS}/tel-de-butik-paket.png` });
  await ctx.close();
}

ok(!errs.length, `inga fel i sidan${errs.length ? ' – ' + [...new Set(errs)].slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
