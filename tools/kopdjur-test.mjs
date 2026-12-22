// 🐴🦜🌸 De särskilda djuren som engångsköp (apprapportens s8, js/pets/kopdjur.js + js/core/kop.js typ 'husdjur').
// Sidan körs med en låtsad Capacitor (NativePurchases, StoreKit 2) som i tools/kop-test.mjs, och vi kontrollerar att
//   1. på webben: ingen skylt i djuraffären, köpraserna finns inte i Djurhörnan och går inte att adoptera – inget går sönder
//   2. i appen: Djur-fliken visar ponnyn, araan och sköldpaddan med Apples pris; köpet är ett engångsköp
//   3. ponnyn flyttar in i Pet mode med ponnystallet framme och hoppbommar + morotshink i lådan, och blir vald
//   4. samma transaktion igen, Återställ köp och nya varv i Pet mode ger aldrig en ponny till
//   5. ponnyn går att klappa, mata och leka med (rätt animation), och kan gå i koppel
//   6. araan (köpt med «Be om att få köpa» och godkänd senare) flyttar in och säger ett ord när man klappar den
//   7. Nytt spel / tömd Pet mode: djuret flyttar in igen – en gång
//   8. ny telefon: alla tre hämtas tyst från Apple-kontot och flyttar in; Återställ köp säger att allt finns
//   9. skylten i Djurhörnan öppnar Butikens Djur-flik med de tre först; när alla är köpta försvinner den
//  10. ett köpt djur går inte att dela; det första adopterade djuret är fortfarande gratis
//  11. inga fel i sidan
//   node tools/kopdjur-test.mjs   (servern på 8788; SMOKE_PORT=… för en annan port; SHOTS=<mapp> sparar bilder i 844×390)
import { createRequire } from 'module';
import { mkdirSync } from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const SHOTS = process.env.SHOTS || '';
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const errs = [];
const SKU = 'io.eightbitcat.pixelcity.';

async function boot({ app = false, purchases = [], kop = null, pm = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/favicon|peer|ERR_|Failed to load resource|Could not connect|Lost connection/i.test(m.text()) && errs.push(m.text()));
  if (app) {
    await p.addInitScript(({ SKU, purchases }) => {
      const pris = (id) => (/djur\.(ponny|ara|skoldpadda)$/.test(id) ? 29 : 12);
      const I = (window.__iap = { calls: [], purchases: [...purchases], mode: 'ok', listeners: [], n: 100, restored: 0 });
      window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
        getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, title: id, description: '', price: pris(id), priceString: `${pris(id)},00 kr`, currencyCode: 'SEK' })) }),
        purchaseProduct: async (o) => {
          I.calls.push(o);
          if (I.mode === 'cancel') throw new Error('User cancelled');
          if (I.mode === 'pending') throw new Error('Transaction pending');
          const tx = { transactionId: 'tx' + (++I.n), productIdentifier: o.productIdentifier, purchaseDate: new Date().toISOString(), environment: 'Sandbox' };
          if (!o.isConsumable) I.purchases.push(tx);
          I.sist = tx;
          return tx;
        },
        restorePurchases: async () => { I.restored++; },
        getPurchases: async () => ({ purchases: I.purchases }),
        addListener: async (ev, fn) => { if (ev === 'transactionUpdated') I.listeners.push(fn); return { remove() {} }; },
      } } };
      I.emit = (tx) => I.listeners.forEach((f) => f(tx));
    }, { SKU, purchases });
  }
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&petzoom&world=kd${Date.now().toString(36)}`, { waitUntil: 'domcontentloaded' });
  await p.evaluate(({ kop, pm }) => {
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Ponnis', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long' }, color: '#ffd23f' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 13 * 60, money: 900, bank: 100, hunger: 70, energy: 80, home: 'husvagn', fridge: {}, jobs: {}, earned: 0, mal: { rik: 'latt', lycka: 'normal', utb: 'normal', karr: 'normal' }, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] } }));
    if (kop) localStorage.setItem('snabbfilen_kop', JSON.stringify(kop));
    if (pm) localStorage.setItem('snabbfilen_petmode1', pm);
  }, { kop, pm });
  await p.reload();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  await sleep(900);
  await stang(p);
  await p.evaluate(() => window.SF.go('city'));
  await sleep(800);
  return { ctx, p };
}
const D = (p, fn, a) => p.evaluate(fn, a);
const stang = (p) => D(p, () => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const modalText = (p) => D(p, () => { const m = document.querySelector('#modal:not(.hidden)'); if (!m) return ''; const c = m.cloneNode(true); c.querySelectorAll('[hidden]').forEach((e) => e.removeAttribute('hidden')); c.style.cssText = 'position:absolute;left:-9999px;top:0'; c.querySelectorAll('.plist').forEach((e) => (e.style.display = 'block')); document.body.append(c); const t = c.innerText; c.remove(); return t.replace(/\s+/g, ' '); });
const kopLage = (p) => D(p, () => JSON.parse(localStorage.getItem('snabbfilen_kop') || 'null'));
const toasts = (p) => D(p, () => [...document.querySelectorAll('#toasts .toast')].map((t) => t.className.replace('toast', '').trim() + ':' + t.textContent));
const scen = (p, n) => p.waitForFunction((x) => window.SF?.sceneName === x && !!window.SF.scene?._debug, n, { timeout: 15000 });
const dbg = (p, expr) => p.evaluate(`(() => { const d = window.SF.scene._debug, S = d.store(); return (${expr}); })()`);
async function oppnaButik(p, o = {}) {
  await stang(p);
  await D(p, async (o) => { const m = await import('/js/core/kop.js'); m.openButik(window.SF, o); }, o);
  await p.waitForFunction(() => document.querySelectorAll('#modal:not(.hidden) [data-kop]:not([disabled])').length >= 1, null, { timeout: 5000 }).catch(() => {});
}
async function kopKnapp(p, id) {
  const tab = await D(p, (id) => document.querySelector(`#modal [data-kop="${id}"]`)?.closest('[data-flik]')?.dataset.flik, id);
  if (tab) { await p.click(`#modal [data-tab="${tab}"]`); await sleep(150); }
  await p.click(`#modal [data-kop="${id}"]`);
}
// Pet mode: in, rutorna stängda och köpen hämtade (kopIn körs varannan sekund – här direkt)
async function petmode(p) {
  await stang(p);
  await D(p, () => window.SF.go('petmode')); await scen(p, 'petmode'); await sleep(400);
  await stang(p);
  await dbg(p, 'd.kopIn()'); await sleep(200); await stang(p);
}
const kopDjur = (p) => dbg(p, "S.djur.filter((q) => q.kop).map((q) => q.kop + ':' + q.species + '/' + q.breed)");
async function bild(p, namn, id) {
  if (!SHOTS) return;
  await stang(p);
  if (id) await dbg(p, `(d.valj('${id}'), 0)`);
  await sleep(1600);
  await D(p, () => { document.querySelector('#toasts').innerHTML = ''; });
  await p.screenshot({ path: `${SHOTS}/${namn}.png` });
}

// ---- 1. webben ----
{
  const { ctx, p } = await boot();
  await D(p, () => window.SF.go('petaffar')); await scen(p, 'petaffar'); await sleep(300); await stang(p);
  const dj = await dbg(p, "d.plan().delar.find((x) => x.id === 'djur')");
  await dbg(p, `d.ga(${Math.round(dj.x0 + dj.w / 2)})`); await sleep(200);
  ok((await dbg(p, 'd.sarskilda()')) === null, 'webben: ingen skylt för de särskilda djuren i Djurhörnan');
  await dbg(p, "d.tryckArt('papegoja')"); await sleep(200);
  const t1 = await modalText(p);
  ok(/Röd ara/.test(t1) && !/Hyacintara/.test(t1), 'webben: papegojorna i Djurhörnan – hyacintaran står inte bland dem');
  await stang(p);
  await dbg(p, "d.tryckArt('skoldpadda')"); await sleep(200);
  ok(!/Blomstersköldpadda/.test(await modalText(p)), 'webben: blomstersköldpaddan står inte bland sköldpaddorna');
  await stang(p);
  const adopt = await D(p, async () => { const m = await import('/js/pets/petmode-lager.js'); return [m.pmAdoptera({ species: 'ponny', breed: 'shetland', sex: 'hona', namn: 'X' }), m.pmAdoptera({ species: 'papegoja', breed: 'hyacint', sex: 'hona', namn: 'Y' })]; });
  ok(adopt.every((x) => x === null) && (await dbg(p, 'S.djur.length')) === 0, 'webben: ponnyn och hyacintaran går inte att adoptera för hjärtan');
  await D(p, () => window.SF.go('petmode')); await scen(p, 'petaffar'); await sleep(300);
  ok((await dbg(p, 'S.djur.length')) === 0, 'webben: Pet mode utan djur börjar i affären som vanligt (inga köp)');
  await ctx.close();
}

// ---- 2–6. appen ----
{
  const { ctx, p } = await boot({ app: true });
  await oppnaButik(p, { bara: 'djur' });
  const t2 = await modalText(p);
  ok(/Ponnyn Pärla/.test(t2) && /Hyacintaran Kapten/.test(t2) && /Blomstersköldpaddan Blomma/.test(t2), 'Butikens Djur-flik visar Ponnyn Pärla, Hyacintaran Kapten och Blomstersköldpaddan Blomma');
  ok(await D(p, () => ['djur-ponny', 'djur-ara', 'djur-skoldpadda'].every((id) => { const b = document.querySelector(`#modal [data-kop="${id}"]`); return b && !b.disabled && /29,00 kr/.test(b.textContent) && b.closest('[data-flik]')?.dataset.flik === 'djur'; })), 'de tre har Apples pris (29,00 kr) och står i fliken Djur');
  await kopKnapp(p, 'djur-ponny'); await sleep(600);
  ok(await D(p, () => window.__iap.calls.at(-1)?.productIdentifier === 'io.eightbitcat.pixelcity.djur.ponny' && window.__iap.calls.at(-1)?.isConsumable === false), 'Apple fick djur.ponny som engångsköp (inte förbrukningsvara)');
  ok(JSON.stringify((await kopLage(p))?.husdjur) === '["djur-ponny"]' && /✓ Din/.test(await modalText(p)) && !(await D(p, () => !!document.querySelector('#modal [data-kop="djur-ponny"]'))), 'köpet: husdjur ["djur-ponny"] i snabbfilen_kop och ✓ Din i Butiken');
  ok((await toasts(p)).some((t) => /good:.*Ponnyn Pärla flyttar in hos dig i Pet mode/.test(t)), 'tack-rutan: «Ponnyn Pärla flyttar in hos dig i Pet mode»');
  await D(p, () => window.__iap.emit(window.__iap.sist)); await sleep(300);
  ok(JSON.stringify((await kopLage(p))?.husdjur) === '["djur-ponny"]' && (await kopLage(p)).tx.length === 1, 'samma transaktion en gång till ger inget dubbelt');

  // 3. ponnyn flyttar in
  await petmode(p);
  const k3 = await kopDjur(p);
  ok(k3.join() === 'djur-ponny:ponny/shetland', `ponnyn flyttade in i Pet mode (${k3.join() || 'inget'})`);
  const pid = await dbg(p, "S.djur.find((q) => q.kop === 'djur-ponny')?.id");
  ok((await dbg(p, "S.djur.find((q) => q.kop === 'djur-ponny').namn")) === 'Pärla' && (await dbg(p, 'd.vald()')) === pid, 'hon heter Pärla och är vald');
  ok((await dbg(p, "S.rum.some((r) => r.id === 'ponnystall')")) && (await dbg(p, 'S.saker.hoppbom === 1 && S.saker.morotshink === 1')), 'ponnystallet står framme i rummet, hoppbommarna och morotshinken ligger i lådan');
  ok((await toasts(p)).some((t) => /Pärla har flyttat in hos dig/.test(t)), 'rutan: «Pärla har flyttat in hos dig!»');
  for (let i = 0; i < 3; i++) { await dbg(p, 'd.kopIn()'); await sleep(100); }
  ok((await kopDjur(p)).length === 1 && (await dbg(p, "S.rum.filter((r) => r.id === 'ponnystall').length + (S.saker.ponnystall || 0)")) === 1, 'fler varv i Pet mode: fortfarande en ponny och ett ponnystall');
  await bild(p, 'petmode-ponny', pid);

  // 5. sköta ponnyn
  await dbg(p, `(S.djur.find((q) => q.id === '${pid}').behov.matt = 20, d.gor('mata'))`); await sleep(100);
  ok((await dbg(p, `d.rt('${pid}').spel?.anim`)) === 'eat', 'mata ponnyn: hon äter');
  await sleep(2200);
  await dbg(p, "d.gor('klappa')"); await sleep(100);
  ok(['love', 'happy'].includes(await dbg(p, `d.rt('${pid}').spel?.anim`)), `klappa ponnyn: hon blir glad (${await dbg(p, `d.rt('${pid}').spel?.anim`)})`);
  await bild(p, 'petmode-ponny-klappad', null);
  ok(await D(p, async (id) => { const k = await import('/js/pets/koppel.js'); const m = await import('/js/pets/petmode-lager.js'); return k.kanGaUt(m.pmStore().djur.find((q) => q.id === id)) && k.koppelSatt(id) === id; }, pid), 'ponnyn kan gå i koppel i staden');
  await D(p, async () => (await import('/js/pets/koppel.js')).koppelSatt(null));

  // 6. araan: Be om att få köpa → godkänd senare
  await D(p, () => { window.__iap.mode = 'pending'; });
  await oppnaButik(p, { bara: 'djur' });
  await kopKnapp(p, 'djur-ara'); await sleep(500);
  ok(!(await kopLage(p))?.husdjur?.includes('djur-ara'), 'Be om att få köpa: araan är inte din än');
  await D(p, () => window.__iap.emit({ transactionId: 'tx-ara', productIdentifier: 'io.eightbitcat.pixelcity.djur.ara', purchaseDate: new Date().toISOString() })); await sleep(300);
  ok((await kopLage(p))?.husdjur?.includes('djur-ara'), 'när föräldern godkänt är araan din');
  await petmode(p);
  const aid = await dbg(p, "S.djur.find((q) => q.kop === 'djur-ara')?.id");
  ok(!!aid && (await dbg(p, `S.djur.find((q) => q.id === '${aid}').namn`)) === 'Kapten' && (await dbg(p, "S.rum.some((r) => r.id === 'fagelbur')")), 'Kapten flyttade in, med en fågelbur');
  let ord = null;
  for (let i = 0; i < 12 && !ord; i++) { await dbg(p, `(d.valj('${aid}'), S.djur.find((q) => q.id === '${aid}').senast = {}, d.gor('klappa'))`); await sleep(120); ord = await dbg(p, `d.rt('${aid}').bub?.txt || null`); }
  ok(!!ord && /HALLÅ/.test(ord), `Kapten säger ett ord när man klappar honom («${ord}»)`);
  await bild(p, 'petmode-ara', aid);
  ok((await kopDjur(p)).length === 2, 'två köpta djur hemma (ponnyn och araan)');

  // 10. ett köpt djur går inte att dela; det första adopterade djuret är gratis
  await D(p, async (id) => { const m = await import('/js/pets/petmode-dela.js'); const l = await import('/js/pets/petmode-lager.js'); m.oppnaDela(window.SF, l.pmStore().djur.find((q) => q.id === id)); }, pid); await sleep(200);
  ok(/går inte att dela/.test(await modalText(p)) && !(await D(p, () => !!document.querySelector('#modal [data-kod]'))), 'ett köpt djur går inte att dela (ingen kodknapp)');
  await stang(p);
  ok(await D(p, async () => { const m = await import('/js/pets/petmode-lager.js'); return m.prisFor('katt', 'tabby') === 0 || m.prisFor('hamster', 'guld') === 0; }), 'det första adopterade djuret är fortfarande gratis, fast ponnyn och araan bor hemma');

  // 7. Nytt spel / tömd Pet mode
  await D(p, async () => { localStorage.removeItem('snabbfilen_petmode1'); (await import('/js/pets/petmode-lager.js')).pmLaddaOm(); });
  await D(p, () => window.SF.go('city')); await sleep(300);
  await petmode(p);
  ok((await kopDjur(p)).sort().join() === 'djur-ara:papegoja/hyacint,djur-ponny:ponny/shetland', 'tömd Pet mode: ponnyn och araan flyttar in igen');
  await dbg(p, 'd.kopIn()'); await sleep(100);
  ok((await kopDjur(p)).length === 2, '… en gång var');

  // 9. skylten i Djurhörnan
  await D(p, () => window.SF.go('petaffar')); await scen(p, 'petaffar'); await sleep(300); await stang(p);
  const dj = await dbg(p, "d.plan().delar.find((x) => x.id === 'djur')");
  await dbg(p, `d.ga(${Math.round(dj.x0 + dj.w / 2)})`); await sleep(200);
  const sk = await dbg(p, 'd.sarskilda()');
  ok(!!sk, `i appen står en liten skylt under hjärtana i Djurhörnan (${JSON.stringify(sk)})`);
  if (SHOTS) { await sleep(300); await p.screenshot({ path: `${SHOTS}/djurhornan-skylt.png` }); }
  await dbg(p, 'd.ga(30)'); await sleep(100);
  ok((await dbg(p, 'd.sarskilda()')) === null, 'skylten syns bara i Djurhörnan');
  await dbg(p, `d.ga(${Math.round(dj.x0 + dj.w / 2)})`); await sleep(100);
  await dbg(p, `d.tryck(${sk.x + 4}, ${sk.y + 4})`); await sleep(400);
  const forst = await D(p, () => [...document.querySelectorAll('#modal .plist:not([hidden]) [data-vara]')].slice(0, 3).map((e) => e.dataset.vara));
  ok(forst.join() === 'djur-ponny,djur-ara,djur-skoldpadda' && (await D(p, () => document.querySelectorAll('#modal .kop-vald').length)) === 3, `trycket öppnar Butikens Djur-flik med de tre först, markerade (${forst.join()})`);
  await D(p, () => { window.__iap.mode = 'ok'; });
  await kopKnapp(p, 'djur-skoldpadda'); await sleep(600);
  await stang(p);
  ok((await dbg(p, 'd.sarskilda()')) === null, 'när alla tre är köpta försvinner skylten');
  await D(p, () => window.SF.go('petmode')); await scen(p, 'petmode'); await sleep(300); await stang(p); await dbg(p, 'd.kopIn()'); await sleep(200);
  const sid = await dbg(p, "S.djur.find((q) => q.kop === 'djur-skoldpadda')?.id");
  ok(!!sid && (await dbg(p, `S.djur.find((q) => q.id === '${sid}').namn`)) === 'Blomma' && (await dbg(p, "S.rum.some((r) => r.id === 'terrarium_litet') && (S.saker.maskrosor || 0) + S.rum.filter((r) => r.id === 'maskrosor').length === 1")), 'Blomma flyttade in med terrarium och maskrosäng');
  await bild(p, 'petmode-skoldpadda', sid);
  if (SHOTS) { await dbg(p, 'd.byt()'); await bild(p, 'petmode-alla-tre-inreda', null); await dbg(p, 'd.byt()'); }
  await ctx.close();
}

// ---- 8. ny telefon ----
{
  const txs = ['ponny', 'ara', 'skoldpadda'].map((s, i) => ({ transactionId: 'tx-djur-' + i, productIdentifier: SKU + 'djur.' + s, purchaseDate: '2026-12-01T10:00:00Z' }));
  const { ctx, p } = await boot({ app: true, purchases: txs });
  await p.waitForFunction(() => (JSON.parse(localStorage.getItem('snabbfilen_kop') || '{}').husdjur || []).length === 3, null, { timeout: 8000 }).catch(() => {});
  ok(((await kopLage(p))?.husdjur || []).length === 3 && (await D(p, () => window.__iap.restored)) === 0, 'ny telefon: de tre hämtas tyst från Apple-kontot vid start (utan restorePurchases)');
  await petmode(p);
  ok((await kopDjur(p)).length === 3, `… och flyttar in i Pet mode (${(await kopDjur(p)).join(', ')})`);
  await oppnaButik(p, { bara: 'djur' });
  await D(p, () => [...document.querySelectorAll('#modal .dlg-foot .btn')].find((b) => /Återställ köp/.test(b.textContent)).click()); await sleep(400);
  ok((await D(p, () => window.__iap.restored)) === 1 && (await toasts(p)).some((t) => /finns redan här/.test(t)), 'Återställ köp: Apple tillfrågas och rutan säger att allt redan finns');
  await stang(p); await dbg(p, 'd.kopIn()'); await sleep(100);
  ok((await kopDjur(p)).length === 3 && (await dbg(p, 'new Set(S.djur.filter((q) => q.kop).map((q) => q.kop)).size')) === 3, 'efter Återställ köp: fortfarande ett av varje');
  // återbetalt köp: djuret som bor hemma får stanna, men kommer inte tillbaka efter en tömd Pet mode
  await D(p, () => window.__iap.emit({ transactionId: 'tx-djur-2', productIdentifier: 'io.eightbitcat.pixelcity.djur.skoldpadda', purchaseDate: '2026-12-01T10:00:00Z', revocationDate: new Date().toISOString() })); await sleep(300);
  ok(!(await kopLage(p))?.husdjur?.includes('djur-skoldpadda'), 'ett återbetalt köp tas bort ur husdjur');
  await ctx.close();
}

// ---- 10b: fullt hem (12 djur) – ett köpt djur flyttar ändå in (granskningen 22 dec) ----
{
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 } });
  const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&world=kf${Date.now().toString(36)}`, { waitUntil: 'domcontentloaded' });
  const r = await p.evaluate(async () => {
    const PM = await import('/js/pets/petmode-sim.js'), L = await import('/js/pets/petmode-lager.js'), K = await import('/js/pets/kopdjur.js');
    const S = PM.nyStore(Date.now());
    for (let i = 0; i < PM.PM_MAX; i++) PM.nyttDjur(S, { species: 'katt', breed: 'vit', sex: 'hona', namn: 'K' + i, nu: Date.now() });
    const ut = K.kopdjurIn(S, L.pmHem, { agda: ['djur-ponny', 'djur-ara', 'djur-skoldpadda'] });
    const igen = PM.franText(PM.tillText ? PM.tillText(S) : JSON.stringify(S), Date.now());
    return { fore: PM.PM_MAX, antal: S.djur.length, ut: ut.length, sparat: igen.djur.length, adopt: PM.adoptera(S, { species: 'katt', breed: 'vit', sex: 'hona', namn: 'X' }, 0) };
  });
  ok(r.ut === 3 && r.antal === r.fore + 3, `fullt hem med ${r.fore} djur: alla tre köpta flyttar ändå in (${r.antal} djur)`);
  ok(r.sparat === r.antal, `alla ${r.antal} djur finns kvar efter att Pet mode sparats och lästs in igen (${r.sparat})`);
  ok(r.adopt === null, 'fler vanliga djur går fortfarande inte att adoptera i ett fullt hem');
  await ctx.close();
}

// ---- 11 ----
ok(!errs.length, 'inga fel i sidan' + (errs.length ? ': ' + [...new Set(errs)].slice(0, 5).join(' | ') : ''));
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
