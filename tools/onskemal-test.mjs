// Funktionstest av 💌 ÖNSKEMÅL (js/core/onskemal.js) mot en låtsasserver (?kbkpush=https://ow.test + page.route):
//   1. huvudmenyn har knappen 💌 Önskemål, och den öppnar rutan på fliken ✨ Uppfyllda
//   2. Cheyennes berättelse visas med citatet och bilderna i assets/onskemal/ (de laddas)
//   3. 📋 Kön: de granskade önskemålen i ordning (Byggs först, sedan flest hjärtan), ett hjärta räknas upp och ner
//   4. ✍️ Önska: smeknamnet är tomt (inget riktigt namn), texten skickas med ett giltigt spelar-id och syns som «Granskas»
//      för den som skrev det; för kort text skickas inte
//   5. utan nät: kön visas som den var senast, med en rad om att det inte gick att hämta
//   6. engelska: rutan och berättelsen är översatta
//   7. inga fel i sidan
//   node tools/onskemal-test.mjs      (servern på 8788; annan port: SMOKE_PORT=8791)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
let fails = 0;
const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fails++; };
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1200, height: 760 } });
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
ok(/Cheyenne önskade/.test(saga) && /mystery tasks everyday/.test(saga), 'Uppfyllda: Cheyennes berättelse med hennes egna ord');
ok(/Tio mysterier/.test(saga) && /Gepard, zebra/.test(saga) && /frisyrer/.test(saga) && /maskeradbutiken/.test(saga), 'Det här fick hon: mysterierna, mönstren, frisyrerna och dräkterna');
ok(await until(() => [...document.querySelectorAll('#modal .ow-fick img')].length >= 4 && [...document.querySelectorAll('#modal .ow-fick img')].every((i) => i.complete && i.naturalWidth > 100)), 'alla bilder i berättelsen laddas');
await p.screenshot({ path: 'tools/out/onskemal-uppfyllda.png' }).catch(() => {});

// ---------- 3. kön ----------
await flik('ko');
ok(await until(() => document.querySelectorAll('#modal .ow-kort').length === 3), 'Kön: tre granskade önskemål');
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
ok(/Cheyenne/.test(await yta()), 'utan nät: berättelsen finns kvar (den ligger i spelet)');
natUppe = true;

// ---------- 6. engelska ----------
await D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; localStorage.setItem('snabbfilen_lang', 'en'); });
await p.goto(URL0 + '&lang=en');
await until(() => !!document.querySelector('[data-onskemal]'), 20000);
const engKnapp = await D(() => document.querySelector('[data-onskemal]').textContent);
await D(() => document.querySelector('[data-onskemal]').click());
await until(() => !!document.querySelector('#modal .ow-saga'));
const eng = await yta();
ok(!/önskade|Det här fick/.test(eng) && /Cheyenne/.test(eng), `engelska: berättelsen är översatt («${eng.split('\n').find((r) => /Cheyenne/.test(r)) || ''}», knappen «${engKnapp}»)`);
await p.screenshot({ path: 'tools/out/onskemal-en.png' }).catch(() => {});

// ---------- 7. fel ----------
ok(errs.length === 0, `inga fel i sidan${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
console.log(fails ? `\n✗ ${fails} FEL` : '\nALLT GRÖNT');
await browser.close();
process.exit(fails ? 1 : 0);
