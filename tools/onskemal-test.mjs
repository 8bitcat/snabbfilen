// Funktionstest av 💌 ÖNSKEMÅL (js/core/onskemal.js) mot en låtsasserver (?kbkpush=https://ow.test + page.route):
//   1. huvudmenyn har knappen 💌 Önskemål, och den öppnar rutan på fliken ✨ Uppfyllda
//   2. Cheyennes berättelse visas med citatet och bilderna i assets/onskemal/ (de laddas)
//   3. 📋 Kön: de granskade önskemålen i ordning (Byggs först, sedan flest hjärtan), ett hjärta räknas upp och ner
//   4. ✍️ Önska: smeknamnet är tomt (inget riktigt namn), texten skickas med ett giltigt spelar-id och syns som «Granskas»
//      för den som skrev det; för kort text skickas inte
//   5. utan nät: kön visas som den var senast, med en rad om att det inte gick att hämta
//   6. engelska: rutan och berättelsen är översatta
//   7. 🥇🥈 i appen (låtsad StoreKit): knappen «Lyft med 🥈 / 🥇» med Apples priser, köpet, kvittot, utan nät, avbrutet
//   7b. andras förslag (Carl 22 dec): knappen och märkena 🥇/🥈 med antal på ALLA önskemål, raden om vad hjärtana gör,
//       ordningen i kön (guld, silver, byggs, hjärtan) och kvittot på det önskemål som valdes – också någon annans
//   7c. 💎 diamanthjärtat (Carl 22 dec): Apple har inte godkänt det än → silver och guld fungerar, diamanten «kommer snart»;
//       en äldre server («fel vara», inget fält diamant) → köpet ligger kvar och skickas igen tills servern är uppdaterad
//   8. inga fel i sidan
//   node tools/onskemal-test.mjs      (servern på 8788; annan port: SMOKE_PORT=8791)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
let fails = 0;
const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fails++; };
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1200, height: 760 } }); p.setDefaultNavigationTimeout(120000);
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && !/favicon|ERR_|404|Failed to load resource/.test(m.text()) && errs.push(m.text()));

// ---------- låtsasservern ----------
let natUppe = true;
const anrop = [];
const S = {
  ko: [
    { oid: 'a1', text: 'A police job', namn: 'Cheyenne', status: 'ko', hjartan: 2, mitt: false, svar: '', ver: '', t: 3 },
    { oid: 'a2', text: 'A disco night', namn: 'Cheyenne', status: 'byggs', hjartan: 1, mitt: false, svar: 'Kommer snart!', ver: '', t: 2 },
    { oid: 'a3', text: 'Exotic grooming patterns', namn: 'Cheyenne', status: 'klart', hjartan: 5, mitt: false, svar: '', ver: '0.194.0', t: 1 },
  ],
  mina: [],
};
await p.route('https://ow.test/**', async (route) => {
  if (!natUppe) return route.abort();
  const vag = new URL(route.request().url()).pathname, d = JSON.parse(route.request().postData() || '{}');
  anrop.push({ vag, d });
  let svar = { ok: false };
  if (vag === '/onskemal/lista') svar = { ok: true, ko: S.ko, mina: S.mina, uppfyllda: [] };
  if (vag === '/onskemal/hjarta') { const o = S.ko.find((x) => x.oid === d.oid); o.mitt = !o.mitt; o.hjartan += o.mitt ? 1 : -1; svar = { ok: true, hjartan: o.hjartan, mitt: o.mitt }; }
  if (vag === '/onskemal/ny') { S.mina.unshift({ oid: 'n1', text: d.text, status: 'granskas', t: 9 }); svar = { ok: true, oid: 'n1' }; }
  await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(svar) });
});

const URL0 = `http://localhost:${PORT}/index.html?menu=1&kbkpush=https://ow.test&world=ow${Date.now().toString(36)}`;
await p.goto(URL0);
await p.evaluate(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'ow1', name: 'Saga Berg', look: { skin: '#eec3a0', hair: '#3b2619', style: 'long', shirt: '#3a8a5a', pants: '#2d3a5c' }, color: '#ffd23f' }));
});
await p.reload();
const sleep = (ms) => p.waitForTimeout(ms);
const D = (fn, arg) => p.evaluate(fn, arg);
const until = async (fn, ms = 12000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn, arg).catch(() => false)) return true; await sleep(100); } return false; };
const yta = () => D(() => document.querySelector('#modal .ow-yta')?.innerText || '');
const flik = (id) => D((id) => document.querySelector(`#modal [data-flik="${id}"]`)?.click(), id);

// ---------- 1. knappen ----------
ok(await until(() => !!document.querySelector('[data-onskemal]'), 20000), 'huvudmenyn har knappen 💌 Önskemål');
const knapp = await D(() => { const r = document.querySelector('[data-onskemal]').getBoundingClientRect(); return { w: r.width, h: r.height, x: r.x, y: r.y, syns: r.y >= 0 && r.bottom <= innerHeight }; });
ok(knapp.syns && knapp.w > 40, `knappen syns i menyn (${Math.round(knapp.w)}×${Math.round(knapp.h)})`);
await D(() => document.querySelector('[data-onskemal]').click());
ok(await until(() => /Önskemål/.test(document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || '')), 'rutan 💌 Önskemål öppnas');

// ---------- 2. Cheyennes berättelse ----------
const saga = await yta();
ok(/4EHIS önskade/.test(saga) && /mystery tasks everyday/.test(saga) && /more clothes/.test(saga), 'Uppfyllda: berättelsen står under hennes namn i spelet (4EHIS), med hennes egna ord');
ok(/Tio mysterier/.test(saga) && /Gepard, zebra/.test(saga) && /frisyrer/.test(saga) && /maskeradbutiken/.test(saga), 'Det här fick hon: mysterierna, mönstren, frisyrerna och dräkterna');
await D(() => document.querySelectorAll('#modal .ow-fick img').forEach((i) => { i.loading = 'eager'; }));   // bilderna längre ner laddas annars först när man rullar dit
ok(await until(() => [...document.querySelectorAll('#modal .ow-fick img')].length >= 4 && [...document.querySelectorAll('#modal .ow-fick img')].every((i) => i.complete && i.naturalWidth > 100)), 'alla bilder i berättelsen laddas');
await p.screenshot({ path: 'tools/out/onskemal-uppfyllda.png' }).catch(() => {});

// ---------- 3. kön ----------
await flik('ko');
ok(await until(() => document.querySelectorAll('#modal .ow-kort').length === 3), 'Kön: tre granskade önskemål');
ok(await D(() => !document.querySelector('#modal [data-guld]')), 'på webben finns inga guld- och silverhjärtan (bara i appen)');
ok(await D(() => !document.querySelector('#modal .ow-regel') && !document.querySelector('#modal .ow-medalj')), 'på webben: ingen rad om guld/silver och inga tomma märken');
const ordning = await D(() => [...document.querySelectorAll('#modal .ow-kort')].map((k) => k.dataset.oid).join(','));
ok(ordning === 'a2,a1,a3', `ordningen: Byggs, sedan I kön, sist Klart (${ordning})`);
ok(/Kommer snart!/.test(await yta()) && /v0\.194\.0/.test(await yta()), 'svaret och versionen visas');
ok(await D(() => document.querySelector('#modal [data-hjarta="a3"]').disabled), 'ett klart önskemål kan inte få hjärtan');
await D(() => document.querySelector('#modal [data-hjarta="a1"]').click());
ok(await until(() => document.querySelector('#modal [data-hjarta="a1"] b')?.textContent === '3' && document.querySelector('#modal [data-hjarta="a1"]').classList.contains('mitt')), 'ett hjärta: 2 → 3, och det är mitt');
await D(() => document.querySelector('#modal [data-hjarta="a1"]').click());
ok(await until(() => document.querySelector('#modal [data-hjarta="a1"] b')?.textContent === '2'), 'ett tryck till tar bort det: 3 → 2');
const vem = anrop.find((a) => a.vag === '/onskemal/hjarta')?.d.vem || '';
ok(/^[a-z0-9-]{6,64}$/.test(vem), `spelar-id:t är giltigt (${vem})`);
await p.screenshot({ path: 'tools/out/onskemal-ko.png' }).catch(() => {});

// ---------- 4. önska ----------
await flik('ny');
ok(await until(() => !!document.querySelector('#ow-text')), 'Önska: formuläret visas');
ok(await D(() => document.querySelector('#ow-namn').value) === '', 'smeknamnet är tomt (figurens namn kan vara ett riktigt namn)');
await p.fill('#ow-namn', 'Sagis');
ok(/riktiga namn/.test(await yta()), 'rutan säger att man inte ska skriva sitt riktiga namn, adress eller telefon');
await p.fill('#ow-text', 'ab');
await D(() => [...document.querySelectorAll('#modal .dlg-foot button')].find((b) => /Skicka/.test(b.textContent)).click());
await sleep(300);
ok(!anrop.some((a) => a.vag === '/onskemal/ny'), 'för kort text skickas inte');
await p.fill('#ow-text', 'A fox costume please!');
ok(await D(() => document.querySelector('#ow-antal').textContent) === '21', 'räknaren visar antalet tecken');
await D(() => [...document.querySelectorAll('#modal .dlg-foot button')].find((b) => /Skicka/.test(b.textContent)).click());
ok(await until(() => document.querySelector('#modal .ow-yta')?.dataset.vy === 'ko'), 'efter skickat: tillbaka till kön');
const ny = anrop.find((a) => a.vag === '/onskemal/ny')?.d || {};
ok(ny.text === 'A fox costume please!' && ny.namn === 'Sagis' && ny.vem === vem && ny.sprak === 'sv', `skickat: text, smeknamn, samma spelar-id och språk (${JSON.stringify(ny)})`);
ok(await until(() => /Dina önskemål/.test(document.querySelector('#modal .ow-yta')?.innerText || '') && /Granskas/.test(document.querySelector('#modal .ow-yta')?.innerText || '')), 'mitt önskemål syns som «Granskas»');

// ---------- 5. utan nät ----------
await D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
natUppe = false;
await D(() => document.querySelector('[data-onskemal]').click());
await until(() => !!document.querySelector('#modal .ow-flik'));
await flik('ko');
ok(await until(() => /Ingen kontakt/.test(document.querySelector('#modal .ow-yta')?.innerText || '') && document.querySelectorAll('#modal .ow-kort').length >= 3), 'utan nät: kön som den var senast, och en rad om det');
await flik('uppfyllda');
ok(/4EHIS/.test(await yta()), 'utan nät: berättelsen finns kvar (den ligger i spelet)');
natUppe = true;

// ---------- 6. engelska ----------
await D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; localStorage.setItem('snabbfilen_lang', 'en'); });
await p.goto(URL0 + '&lang=en');
await until(() => !!document.querySelector('[data-onskemal]'), 20000);
const engKnapp = await D(() => document.querySelector('[data-onskemal]').textContent);
await D(() => document.querySelector('[data-onskemal]').click());
await until(() => !!document.querySelector('#modal .ow-saga'));
const eng = await yta();
ok(!/önskade|Det här fick/.test(eng) && /4EHIS/.test(eng), `engelska: berättelsen är översatt («${eng.split('\n').find((r) => /4EHIS/.test(r)) || ''}», knappen «${engKnapp}»)`);
await p.screenshot({ path: 'tools/out/onskemal-en.png' }).catch(() => {});

// ---------- 6b. hjärtköpen ligger hos Apple för granskning: Apple svarar utan dem → «kommer snart», inte «…» (Carl 21 dec) ----------
{
  const ctx3 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const q = await ctx3.newPage(); q.setDefaultNavigationTimeout(120000);
  q.on('pageerror', (e) => errs.push('app (granskas): ' + e.message));
  await q.addInitScript(() => {
    window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
      getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.filter((id) => !/onske/.test(id)).map((id) => ({ identifier: id, title: id, priceString: '10,00 kr' })) }),
      purchaseProduct: async () => { throw new Error('ska inte anropas'); },
      restorePurchases: async () => {}, getPurchases: async () => ({ purchases: [] }), addListener: async () => ({ remove() {} }),
    } } };
  });
  await q.route('https://ow.test/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, ko: S.ko, mina: [], uppfyllda: [] }) }));
  const qu = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await q.evaluate(fn).catch(() => false)) return true; await q.waitForTimeout(100); } return false; };
  await q.goto(URL0 + '&app=1');
  await q.evaluate(() => { localStorage.setItem('snabbfilen_lang', 'sv'); localStorage.setItem('snabbfilen_tips_hus', '1'); });
  await q.reload();
  await qu(() => !!document.querySelector('[data-onskemal]'), 20000);
  await q.evaluate(() => document.querySelector('[data-onskemal]').click());
  await qu(() => !!document.querySelector('#modal [data-flik="ko"]'));
  await q.evaluate(() => document.querySelector('#modal [data-flik="ko"]').click());
  await qu(() => !!document.querySelector('#modal [data-guld="a1"]'));
  await q.evaluate(() => document.querySelector('#modal [data-guld="a1"]').click());
  ok(await qu(() => [...document.querySelectorAll('#modal .ow-pris')].length === 3 && [...document.querySelectorAll('#modal .ow-pris')].every((s) => s.textContent === 'kommer snart')), 'appen, köpen granskas hos Apple: «kommer snart» i stället för «…»');
  ok(await qu(() => [...document.querySelectorAll('#modal [data-guld]')].every((b) => /Lyft med 🥈 \/ 🥇 \/ 💎 · kommer snart/.test(b.textContent.replace(/\s+/g, ' ')))), 'appen, köpen granskas: knappen säger «Lyft med 🥈 / 🥇 / 💎 · kommer snart»');
  ok(await q.evaluate(() => [...document.querySelectorAll('#modal [data-kopa]')].every((b) => b.disabled)), 'appen, köpen granskas: knapparna går inte att trycka på');
  await ctx3.close();
}

// ---------- 7. 🥇🥈 guld- och silverhjärtan i appen (låtsad StoreKit) ----------
{
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const q = await ctx2.newPage(); q.setDefaultNavigationTimeout(120000);
  q.on('pageerror', (e) => errs.push('app: ' + e.message));
  await q.addInitScript(() => {
    const I = (window.__iap = { calls: [], n: 500, mode: 'ok' });
    window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
      getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, title: id, priceString: /onske\.diamant/.test(id) ? '99,00 kr' : /onske\.guld/.test(id) ? '59,00 kr' : /onske\.silver/.test(id) ? '12,00 kr' : '10,00 kr' })) }),
      purchaseProduct: async (o) => { I.calls.push(o); if (I.mode === 'cancel') throw new Error('User cancelled'); return { transactionId: 'tx' + (++I.n), productIdentifier: o.productIdentifier, jwsRepresentation: 'jws.' + I.n, environment: 'Sandbox' }; },
      restorePurchases: async () => {}, getPurchases: async () => ({ purchases: [] }), addListener: async () => ({ remove() {} }),
    } } };
  });
  const G = [];
  let natApp = true;
  await q.route('https://ow.test/**', async (route) => {
    if (!natApp) return route.abort();
    const vag = new URL(route.request().url()).pathname, d = JSON.parse(route.request().postData() || '{}');
    let svar = { ok: false };
    if (vag === '/onskemal/lista') svar = { ok: true, ko: S.ko, mina: [], uppfyllda: [] };
    if (vag === '/onskemal/guld') { G.push(d); const o = S.ko.find((x) => x.oid === d.oid); if (o) { o.guld = (o.guld | 0) + 1; } svar = { ok: true, niva: 'guld', oid: d.oid, guld: o?.guld | 0, silver: o?.silver | 0 }; }
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(svar) });
  });
  const QD = (fn, arg) => q.evaluate(fn, arg);
  const quntil = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await q.evaluate(fn).catch(() => false)) return true; await q.waitForTimeout(100); } return false; };
  await q.goto(URL0 + '&app=1');
  await QD(() => { localStorage.setItem('snabbfilen_lang', 'sv'); localStorage.setItem('snabbfilen_tips_hus', '1'); });
  await q.reload();
  await quntil(() => !!document.querySelector('[data-onskemal]'), 20000);
  await QD(() => document.querySelector('[data-onskemal]').click());
  await quntil(() => !!document.querySelector('#modal [data-flik="ko"]'));
  await QD(() => document.querySelector('#modal [data-flik="ko"]').click());
  ok(await quntil(() => document.querySelectorAll('#modal .ow-kort').length === 3), 'appen: kön visas');
  const knappar = await QD(() => [...document.querySelectorAll('#modal .ow-kort')].map((k) => k.dataset.oid + ':' + !!k.querySelector('[data-guld]')).join(','));
  ok(knappar.includes('a1:true') && knappar.includes('a2:true') && knappar.includes('a3:false'), `appen: 🥇 🥈 på önskemål i kön och under byggnad, inte på klara (${knappar})`);
  ok(await quntil(() => /^Lyft med 🥈 12,00 kr \/ 🥇 59,00 kr \/ 💎 99,00 kr$/.test(document.querySelector('#modal [data-guld="a1"]')?.textContent.replace(/\s+/g, ' ').trim() || '')), `appen: knappen säger vad den gör och vad det kostar, med Apples priser («${await QD(() => document.querySelector('#modal [data-guld="a1"]')?.textContent.trim())}»)`);
  ok(await QD(() => !document.querySelector('#modal .ow-guld')), 'appen: köpen syns först när spelaren trycker (inget fälls ut av sig självt)');
  await QD(() => document.querySelector('#modal [data-guld="a1"]').click());
  ok(await quntil(() => /99,00 kr/.test(document.querySelector('#modal .ow-guld')?.innerText || '') && /59,00 kr/.test(document.querySelector('#modal .ow-guld')?.innerText || '') && /12,00 kr/.test(document.querySelector('#modal .ow-guld')?.innerText || '')), 'appen: knappen fäller ut silver-, guld- och diamanthjärtat med Apples priser');
  await q.screenshot({ path: 'tools/out/onskemal-guld.png' }).catch(() => {});
  await QD(() => document.querySelector('#modal [data-kopa="onske-guld"]').click());
  ok(await quntil(() => window.__iap.calls.length === 1), 'appen: Apples köp startar');
  ok(await QD(() => window.__iap.calls[0].productIdentifier === 'io.eightbitcat.pixelcity.onske.guld' && window.__iap.calls[0].isConsumable === true), 'appen: rätt vara, som förbrukningsvara');
  ok(await quntil(() => true, 300) && await (async () => { const t0 = Date.now(); while (Date.now() - t0 < 8000 && !G.length) await q.waitForTimeout(100); return G.length === 1; })(), 'appen: kvittot skickas till servern');
  ok(G[0]?.oid === 'a1' && G[0]?.jws === 'jws.501' && /^p-/.test(G[0]?.vem || ''), 'appen: kvittot gäller rätt önskemål och har Apples signerade kvitto');
  ok(await quntil(() => document.querySelector('#modal .ow-kort')?.dataset.oid === 'a1' && document.querySelector('#modal .ow-kort [data-mguld]')?.dataset.mguld === '1'), 'appen: önskemålet med guldhjärta står först i kön, med 🥇 1');
  ok(await QD(() => JSON.parse(localStorage.getItem('snabbfilen_kop')).onske.length === 0), 'appen: köpet är kvitterat (inget väntar)');
  // utan nät: köpet väntar och skickas när rutan öppnas igen
  natApp = false;
  await QD(() => document.querySelector('#modal [data-guld="a2"]').click());
  await quntil(() => !!document.querySelector('#modal [data-kopa="onske-silver"]:not([disabled])'));
  await QD(() => document.querySelector('#modal [data-kopa="onske-silver"]').click());
  ok(await quntil(() => window.__iap.calls.length === 2 && JSON.parse(localStorage.getItem('snabbfilen_kop')).onske.length === 1), 'utan nät: köpet sparas och väntar');
  natApp = true;
  await QD(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; document.querySelector('[data-onskemal]').click(); });
  ok(await (async () => { const t0 = Date.now(); while (Date.now() - t0 < 8000 && G.length < 2) await q.waitForTimeout(100); return G.length === 2 && G[1].oid === 'a2'; })(), 'när nätet är tillbaka: det väntande köpet skickas när Önskemål öppnas');
  ok(await quntil(() => JSON.parse(localStorage.getItem('snabbfilen_kop')).onske.length === 0), 'och kvitteras');
  // avbrutet köp: inget skickas
  await QD(() => { window.__iap.mode = 'cancel'; document.querySelector('#modal [data-flik="ko"]').click(); });
  await quntil(() => !!document.querySelector('#modal [data-guld="a1"]'));
  await QD(() => document.querySelector('#modal [data-guld="a1"]').click());
  await quntil(() => !!document.querySelector('#modal [data-kopa="onske-guld"]:not([disabled])'));
  await QD(() => document.querySelector('#modal [data-kopa="onske-guld"]').click());
  await q.waitForTimeout(1500);
  ok(G.length === 2 && await QD(() => JSON.parse(localStorage.getItem('snabbfilen_kop')).onske.length === 0), 'avbrutet köp: inget skickas och inget sparas');
  ok(await QD(() => !/Önskemål|Silverhjärta|Guldhjärta|Diamanthjärta/.test([...document.querySelectorAll('.kop-rad')].map((r) => r.innerText).join(' '))), 'hjärtana står inte i Butiken');
  await ctx2.close();
}

// ---------- 7b. lyfta andras förslag (Carl 22 dec: «tydligare med silver- och guldhjärtan, så man kan lyfta andras förslag») ----------
{
  const ctx4 = await browser.newContext({ viewport: { width: 844, height: 390 } });
  const q = await ctx4.newPage(); q.setDefaultNavigationTimeout(120000);
  q.on('pageerror', (e) => errs.push('app (lyft): ' + e.message));
  await q.addInitScript(() => {
    const I = (window.__iap = { calls: [], n: 700 });
    window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
      getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.map((id) => ({ identifier: id, title: id, priceString: /onske\.diamant/.test(id) ? '99,00 kr' : /onske\.guld/.test(id) ? '29,00 kr' : /onske\.silver/.test(id) ? '9,00 kr' : '10,00 kr' })) }),
      purchaseProduct: async (o) => { I.calls.push(o); ++I.n; return { transactionId: 'tx' + I.n, productIdentifier: o.productIdentifier, jwsRepresentation: `jws.${I.n}.${o.productIdentifier.split('.').pop()}`, environment: 'Sandbox' }; },
      restorePurchases: async () => {}, getPurchases: async () => ({ purchases: [] }), addListener: async () => ({ remove() {} }),
    } } };
  });
  // kön: andras förslag (Leo, Nani, Cheyenne) och ett eget; servern räknar hjärtat på det önskemål som kvittot gäller
  const K = [
    { oid: 'x1', text: 'Fler katter i djuraffären', namn: 'Leo', status: 'ko', hjartan: 9, mitt: false, t: 5 },
    { oid: 'x2', text: 'Ett hotell', namn: 'Nani', status: 'ko', hjartan: 0, mitt: false, t: 4, silver: 1 },
    { oid: 'x3', text: 'En strand', namn: 'Nani', status: 'ko', hjartan: 1, mitt: true, t: 3, guld: 1 },
    { oid: 'x4', text: 'A police job', namn: 'Cheyenne', status: 'byggs', hjartan: 2, mitt: false, t: 2 },
    { oid: 'x5', text: 'Mitt eget önskemål', namn: 'Sagis', status: 'ko', hjartan: 0, mitt: false, t: 1 },
    { oid: 'x6', text: 'Klart sedan länge', namn: 'Leo', status: 'klart', hjartan: 20, mitt: false, t: 6, guld: 3, ver: '0.190.0' },
  ];
  const G = [];
  await q.route('https://ow.test/**', async (route) => {
    const vag = new URL(route.request().url()).pathname, d = JSON.parse(route.request().postData() || '{}');
    let svar = { ok: false };
    if (vag === '/onskemal/lista') svar = { ok: true, ko: K, mina: [], uppfyllda: [] };
    if (vag === '/onskemal/guld') {
      G.push(d); const niva = d.jws.split('.')[2], o = K.find((x) => x.oid === d.oid);
      if (o) o[niva] = (o[niva] | 0) + 1;
      svar = { ok: true, niva, oid: o ? d.oid : '', guld: o?.guld | 0, silver: o?.silver | 0, diamant: o?.diamant | 0 };
    }
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(svar) });
  });
  const QD = (fn, arg) => q.evaluate(fn, arg);
  const quntil = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await q.evaluate(fn).catch(() => false)) return true; await q.waitForTimeout(100); } return false; };
  await q.goto(URL0 + '&app=1');
  await QD(() => { localStorage.setItem('snabbfilen_lang', 'sv'); localStorage.setItem('snabbfilen_tips_hus', '1'); });
  await q.reload();
  await quntil(() => !!document.querySelector('[data-onskemal]'), 20000);
  await QD(() => document.querySelector('[data-onskemal]').click());
  await quntil(() => !!document.querySelector('#modal [data-flik="ko"]'));
  ok(await QD(() => !document.querySelector('#modal .ow-guld') && !document.querySelector('#modal [data-kopa]')), 'lyft: inget köp syns innan spelaren själv öppnar Kön och trycker');
  await QD(() => document.querySelector('#modal [data-flik="ko"]').click());
  ok(await quntil(() => document.querySelectorAll('#modal .ow-kort').length === 6), 'lyft: kön visas');
  const regel = await QD(() => (document.querySelector('#modal .ow-regel')?.textContent || '').replace(/\s+/g, ' '));
  ok(regel === '🥈 Silver = före vanliga hjärtan · 🥇 Guld = före silver, byggs direkt · 💎 Diamant = först i kön', `lyft: raden överst i Kön förklarar silver, guld och diamant («${regel}»)`);
  ok(await QD(() => { const r = document.querySelector('#modal .ow-regel'), k = document.querySelector('#modal .ow-kort'); return r && k && (r.compareDocumentPosition(k) & Node.DOCUMENT_POSITION_FOLLOWING); }), 'lyft: raden står före önskemålen');
  const ord1 = await QD(() => [...document.querySelectorAll('#modal .ow-kort')].map((k) => k.dataset.oid).join(','));
  ok(ord1 === 'x3,x2,x4,x1,x5,x6', `lyft: ordningen guld, silver, byggs, flest hjärtan, sist klart (${ord1})`);
  const mark = await QD(() => [...document.querySelectorAll('#modal .ow-kort')].map((k) => `${k.dataset.oid}:${k.querySelector('[data-mdiamant]')?.dataset.mdiamant}/${k.querySelector('[data-mguld]')?.dataset.mguld}/${k.querySelector('[data-msilver]')?.dataset.msilver}`).join(','));
  ok(mark === 'x3:0/1/0,x2:0/0/1,x4:0/0/0,x1:0/0/0,x5:0/0/0,x6:0/3/0', `lyft: märkena 💎, 🥇 och 🥈 med antal på varje önskemål (${mark})`);
  const knappar = await QD(() => [...document.querySelectorAll('#modal .ow-kort')].map((k) => `${k.dataset.oid}:${k.querySelector('[data-guld]')?.textContent.replace(/\s+/g, ' ').trim() || '-'}`));
  ok(knappar.slice(0, 5).every((t) => /:Lyft med 🥈 9,00 kr \/ 🥇 29,00 kr \/ 💎 99,00 kr$/.test(t)) && knappar[5] === 'x6:-', `lyft: knappen finns på alla öppna önskemål, också andras, med pris (${knappar.join(' | ')})`);
  ok(await QD(() => !document.querySelector('#modal .ow-guld')), 'lyft: knappen fäller inte ut något av sig själv');
  // märkena får inte hamna under hjärtknappen på en smal telefon
  await q.setViewportSize({ width: 390, height: 844 });
  ok(await QD(() => [...document.querySelectorAll('#modal .ow-kort')].every((k) => { const h = k.querySelector('.ow-hjarta').getBoundingClientRect(); return [...k.querySelectorAll('.ow-medalj')].every((m) => { const r = m.getBoundingClientRect(); return r.right <= h.left || r.top >= h.bottom || r.bottom <= h.top; }); })), 'lyft: på 390 punkter ligger inget märke under hjärtknappen');
  await q.setViewportSize({ width: 844, height: 390 });
  // silverhjärta på Leos förslag x1
  await QD(() => document.querySelector('#modal [data-guld="x1"]').click());
  ok(await quntil(() => /också någon annans/.test(document.querySelector('#modal .ow-guld')?.innerText || '')), 'lyft: rutan säger att man kan lyfta andras önskemål');
  await quntil(() => !!document.querySelector('#modal [data-kopa="onske-silver"]:not([disabled])'));
  await QD(() => document.querySelector('#modal [data-kopa="onske-silver"]').click());
  ok(await (async () => { const t0 = Date.now(); while (Date.now() - t0 < 8000 && !G.length) await q.waitForTimeout(100); return G.length === 1; })(), 'lyft: kvittot skickas');
  ok(G[0]?.oid === 'x1' && /\.silver$/.test(G[0]?.jws || ''), `lyft: kvittot gäller Leos önskemål, inte ens eget (${G[0]?.oid})`);
  ok(await quntil(() => [...document.querySelectorAll('#modal .ow-kort')].map((k) => k.dataset.oid).join(',') === 'x3,x1,x2,x4,x5,x6'), 'lyft: Leos önskemål flyttas fram före x2 (båda silver, Leos har fler hjärtan) men inte förbi guldet');
  ok(await QD(() => document.querySelector('#modal .ow-kort[data-oid="x1"] [data-msilver]')?.dataset.msilver === '1'), 'lyft: märket på Leos önskemål visar 🥈 1');
  // guldhjärta på Cheyennes önskemål som byggs (x4) – hamnar först (två med guld: flest guld först, sedan byggs före kö)
  await QD(() => document.querySelector('#modal [data-guld="x4"]').click());
  await quntil(() => !!document.querySelector('#modal [data-kopa="onske-guld"]:not([disabled])'));
  await QD(() => document.querySelector('#modal [data-kopa="onske-guld"]').click());
  ok(await (async () => { const t0 = Date.now(); while (Date.now() - t0 < 8000 && G.length < 2) await q.waitForTimeout(100); return G[1]?.oid === 'x4' && /\.guld$/.test(G[1]?.jws || ''); })(), 'lyft: guldhjärtat skickas för x4');
  ok(await quntil(() => [...document.querySelectorAll('#modal .ow-kort')].map((k) => k.dataset.oid).slice(0, 2).join(',') === 'x4,x3'), 'lyft: x4 med guld (byggs) står först, före x3 med guld (i kön)');
  // 💎 diamanthjärta på x5 (sist bland de öppna, inga hjärtan) – går förbi båda med guld
  await QD(() => document.querySelector('#modal [data-guld="x5"]').click());
  await quntil(() => !!document.querySelector('#modal [data-kopa="onske-diamant"]:not([disabled])'));
  const val = await QD(() => [...document.querySelectorAll('#modal [data-kopa]')].map((b) => b.dataset.kopa + ':' + (b.getBoundingClientRect().height >= 44)).join(','));
  ok(val === 'onske-silver:true,onske-guld:true,onske-diamant:true', `lyft: tre val, silver, guld och diamant, minst 44 punkter höga (${val})`);
  ok(await QD(() => { const t = document.querySelector('#modal .ow-guld').innerText; return /Diamanthjärta: önskemålet hamnar allra först i kön/.test(t) && !/Guldhjärta: önskemålet hamnar först/.test(t) && !/\bköp/i.test(t); }), 'lyft: diamanten är den som hamnar först, guldet säger «före silver», inget säger «köp»');
  await QD(() => document.querySelector('#modal [data-kopa="onske-diamant"]').click());
  ok(await (async () => { const t0 = Date.now(); while (Date.now() - t0 < 8000 && G.length < 3) await q.waitForTimeout(100); return G[2]?.oid === 'x5' && /\.diamant$/.test(G[2]?.jws || ''); })(), 'lyft: diamanthjärtat skickas för x5');
  ok(await QD(() => window.__iap.calls.at(-1).productIdentifier === 'io.eightbitcat.pixelcity.onske.diamant' && window.__iap.calls.at(-1).isConsumable === true), 'lyft: rätt vara, som förbrukningsvara');
  ok(await quntil(() => [...document.querySelectorAll('#modal .ow-kort')].map((k) => k.dataset.oid).join(',') === 'x5,x4,x3,x1,x2,x6' && document.querySelector('#modal .ow-kort[data-oid="x5"] [data-mdiamant]')?.dataset.mdiamant === '1'), 'lyft: x5 med 💎 1 står först: diamant, guld, silver, sist klart');
  ok(await QD(() => !/Silverhjärta|Guldhjärta|Diamanthjärta/.test([...document.querySelectorAll('.kop-rad')].map((r) => r.innerText).join(' '))), 'lyft: hjärtana står inte i Butiken');
  await q.screenshot({ path: 'tools/out/onskemal-lyft.png' }).catch(() => {});
  await ctx4.close();
}

// ---------- 7c. 💎 inte godkänt hos Apple än, och en äldre server ----------
{
  const ctx5 = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const q = await ctx5.newPage(); q.setDefaultNavigationTimeout(120000);
  q.on('pageerror', (e) => errs.push('app (diamant): ' + e.message));
  await q.addInitScript(() => {
    window.__iap = { calls: [], n: Date.now() };   // (unikt också efter en omladdning – samma transaktion bokförs bara en gång)
    window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
      getProducts: async ({ productIdentifiers }) => ({ products: productIdentifiers.filter((id) => localStorage.getItem('test_diamant') || !/diamant/.test(id)).map((id) => ({ identifier: id, title: id, priceString: /diamant/.test(id) ? '99,00 kr' : /onske\.guld/.test(id) ? '29,00 kr' : '9,00 kr' })) }),
      purchaseProduct: async (o) => { window.__iap.calls.push(o); const n = ++window.__iap.n; return { transactionId: 'tx' + n, productIdentifier: o.productIdentifier, jwsRepresentation: `jws.${n}.${o.productIdentifier.split('.').pop()}`, environment: 'Sandbox' }; },
      restorePurchases: async () => {}, getPurchases: async () => ({ purchases: [] }), addListener: async () => ({ remove() {} }),
    } } };
  });
  // den äldre servern: känner bara guld och silver, och svaren saknar fältet diamant
  const K = [{ oid: 'y1', text: 'En fyr', namn: 'Leo', status: 'ko', hjartan: 1, mitt: false, t: 2, guld: 0, silver: 0 }, { oid: 'y2', text: 'En båt', namn: 'Nani', status: 'ko', hjartan: 5, mitt: false, t: 1, guld: 0, silver: 0 }];
  let gammal = true; const G = [];
  await q.route('https://ow.test/**', async (route) => {
    const vag = new URL(route.request().url()).pathname, d = JSON.parse(route.request().postData() || '{}');
    let svar = { ok: true, ko: K, mina: [], uppfyllda: [] }, status = 200;
    if (vag === '/onskemal/guld') {
      G.push(d); const niva = d.jws.split('.')[2], o = K.find((x) => x.oid === d.oid);
      if (gammal && niva === 'diamant') { status = 400; svar = { ok: false, fel: 'fel vara' }; }
      else { o[niva] = (o[niva] | 0) + 1; svar = { ok: true, niva, oid: d.oid, guld: o.guld, silver: o.silver, ...(gammal ? {} : { diamant: o.diamant | 0 }) }; }
    }
    await route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(svar) });
  });
  const QD = (fn, arg) => q.evaluate(fn, arg);
  const quntil = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await q.evaluate(fn).catch(() => false)) return true; await q.waitForTimeout(100); } return false; };
  const vanta = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await q.waitForTimeout(100); } return false; };
  const ko = async () => {
    await quntil(() => !!document.querySelector('[data-onskemal]'), 20000);
    await QD(() => document.querySelector('[data-onskemal]').click());
    await quntil(() => !!document.querySelector('#modal [data-flik="ko"]'));
    await QD(() => document.querySelector('#modal [data-flik="ko"]').click());
    await quntil(() => document.querySelectorAll('#modal .ow-kort').length === 2);
  };
  await q.goto(URL0 + '&app=1');
  await QD(() => { localStorage.setItem('snabbfilen_lang', 'sv'); localStorage.setItem('snabbfilen_tips_hus', '1'); });
  await q.reload();
  await ko();
  ok(await quntil(() => /^Lyft med 🥈 9,00 kr \/ 🥇 29,00 kr$/.test(document.querySelector('#modal [data-guld="y1"]')?.textContent.replace(/\s+/g, ' ').trim() || '')), 'diamanten ogodkänd: knappen visar silver och guld med pris');
  await QD(() => document.querySelector('#modal [data-guld="y1"]').click());
  await quntil(() => !!document.querySelector('#modal [data-kopa="onske-guld"]:not([disabled])'));
  const lage = await QD(() => [...document.querySelectorAll('#modal [data-kopa]')].map((b) => `${b.dataset.kopa}:${b.disabled ? 'av' : 'på'}:${b.querySelector('.ow-pris').textContent.replace(/\s/g, ' ')}`).join(' | '));
  ok(lage === 'onske-silver:på:9,00 kr | onske-guld:på:29,00 kr | onske-diamant:av:kommer snart', `diamanten ogodkänd: silver och guld går att välja, diamanten «kommer snart» (${lage})`);
  await QD(() => document.querySelector('#modal [data-kopa="onske-guld"]').click());
  ok(await vanta(() => G.length === 1) && await quntil(() => document.querySelector('#modal .ow-kort')?.dataset.oid === 'y1' && document.querySelector('#modal .ow-kort [data-mguld]')?.dataset.mguld === '1' && document.querySelector('#modal .ow-kort [data-mdiamant]')?.dataset.mdiamant === '0'), 'äldre server: guldet fungerar som förut, diamanten visas som 0');
  // Apple har godkänt den, men servern är äldre: det betalda köpet får inte försvinna
  await QD(() => localStorage.setItem('test_diamant', '1'));
  await q.reload(); await ko();
  await QD(() => document.querySelector('#modal [data-guld="y2"]').click());
  await quntil(() => !!document.querySelector('#modal [data-kopa="onske-diamant"]:not([disabled])'));
  await QD(() => document.querySelector('#modal [data-kopa="onske-diamant"]').click());
  ok(await vanta(() => G.length >= 2) && G[1].oid === 'y2', 'äldre server: diamantkvittot skickas');
  await q.waitForTimeout(800);
  ok(await QD(() => { const L = JSON.parse(localStorage.getItem('snabbfilen_kop')).onske; return L.length === 1 && L[0].niva === 'diamant' && L[0].oid === 'y2'; }), 'äldre server svarar «fel vara»: det betalda köpet ligger kvar');
  gammal = false;
  await q.reload(); await ko();   // (köpet överlever en omstart, också tvättningen i kop.js)
  ok(await quntil(() => JSON.parse(localStorage.getItem('snabbfilen_kop')).onske.length === 0) && K[1].diamant === 1, 'servern uppdaterad: köpet skickas igen, räknas en gång och kvitteras');
  ok(await quntil(() => document.querySelector('#modal .ow-kort')?.dataset.oid === 'y2' && document.querySelector('#modal .ow-kort [data-mdiamant]')?.dataset.mdiamant === '1'), 'och önskemålet står först, före guldet');
  await ctx5.close();
}

// ---------- 8. fel ----------
ok(errs.length === 0, `inga fel i sidan${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
console.log(fails ? `\n✗ ${fails} FEL` : '\nALLT GRÖNT');
await browser.close();
process.exit(fails ? 1 : 0);
