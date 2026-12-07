// 🏆 GAME CENTER (js/core/gc.js, v0.186) – prestationerna räknas fram ur sparfilen och rapporteras en gång.
// Appens tillägg ersätts av window.__gcTest (samlar anropen), annars är det samma kod som i appen.
//   • webben utan tillägg: ingenting händer, inga fel, ingen knapp
//   • inloggad: det som är uppnått rapporteras (procent), och topplistorna får dagar och intjänat
//   • samma läge en gång till: inget skickas igen
//   • läget ökar: bara det som har ökat skickas
//   • inte inloggad i Game Center: inget skickas
//   • ett köp som startas i App Store (kopIntent) hittar rätt vara
// Kör: node tools/gc-test.mjs   (servern på 8788, eller SMOKE_PORT / PORT)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const browser = await chromium.launch();
const p = await browser.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://localhost:${PORT}/index.html?nomenu&world=gc${Date.now().toString(36)}`);
await p.evaluate(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'av-g', name: 'Gun', look: {}, color: '#ff5dc8' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 31, min: 600, money: 500, hunger: 80, energy: 80, home: 'lagenhet', jobs: { pizzeria: 20, kafe: 5 }, earned: 12000, mal: { id: 'rik', niva: 'latt' } }));
});
await p.reload();
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
const B = (fn, a) => p.evaluate(fn, a);
ok(await B(async () => { const m = await import('/js/core/gc.js'); return m.gcFinns() === false && (await m.gcSynka(window.SF)) === 0 && (await m.openGameCenter(window.SF)) === false; }), 'webben (inget tillägg): ingenting händer och ingen knapp');
// låtsat tillägg, inte inloggad först
await B(() => { window.__gcAnrop = []; window.__gcInne = false; window.__gcTest = { gcLogin: async () => ({ ok: window.__gcInne }), gcPrestation: async (o) => { window.__gcAnrop.push(['p', o.id, o.procent]); return { ok: true }; }, gcPoang: async (o) => { window.__gcAnrop.push(['t', o.id, o.varde]); return { ok: true }; }, gcVisa: async () => ({ ok: window.__gcInne }) }; });
ok(await B(async () => { const m = await import('/js/core/gc.js'); m.startGc(window.SF, { varv: 150 }); await new Promise((r) => setTimeout(r, 400)); return m.gcFinns() === true && window.__gcAnrop.length === 0; }), 'inte inloggad i Game Center: knappen finns men inget skickas');
await B(() => { window.__gcInne = true; });
await p.waitForTimeout(700);
const forsta = await B(() => window.__gcAnrop.slice());
const har = (typ, id, v) => forsta.some((x) => x[0] === typ && x[1] === id && x[2] === v);
ok(har('p', 'pc.jobb1', 100) && har('p', 'pc.jobb50', 50) && har('p', 'pc.yrken5', 40) && har('p', 'pc.tjanat10k', 100) && har('p', 'pc.tjanat100k', 12) && har('p', 'pc.flytt', 100) && har('p', 'pc.dag30', 100) && har('p', 'pc.dag100', 31), 'inloggad: prestationerna rapporteras med rätt procent');
ok(!forsta.some((x) => x[1] === 'pc.djur1' || x[1] === 'pc.merit1' || x[1] === 'pc.klader10'), 'det som inte är påbörjat skickas inte');
ok(har('t', 'pc.dagar', 31) && har('t', 'pc.tjanat', 12000), 'topplistorna får dagar och intjänat');
await p.waitForTimeout(500);
ok(await B((n) => window.__gcAnrop.length === n, forsta.length), 'samma läge en gång till: inget skickas igen');
await B(() => { window.__gcAnrop = []; window.SF.game.day = 32; window.SF.game.wardrobe = Array.from({ length: 10 }, (_, i) => 'x' + i); });
await p.waitForTimeout(500);
const andra = await B(() => window.__gcAnrop.slice());
ok(andra.length === 3 && andra.some((x) => x[1] === 'pc.klader10' && x[2] === 100) && andra.some((x) => x[1] === 'pc.dag100' && x[2] === 32) && andra.some((x) => x[1] === 'pc.dagar' && x[2] === 32), 'läget ökar: bara det som har ökat skickas (' + JSON.stringify(andra) + ')');
ok(await B(async () => { const m = await import('/js/core/gc.js'); return (await m.openGameCenter(window.SF)) === true; }), '🏆-knappen öppnar Game Center när man är inloggad');
ok(await B(async () => { const m = await import('/js/core/kop.js'); return ['io.eightbitcat.pixelcity.dock.rymd', 'io.eightbitcat.pixelcity.djur.start', 'io.eightbitcat.pixelcity.dock.slott', 'io.eightbitcat.pixelcity.evig.stuga'].every((sku) => m.PRODUKTER.some((q) => q.sku === sku)); }), 'varorna som lyfts fram i App Store finns i spelets butik');
ok(errs.length === 0, 'inga sidfel' + (errs.length ? ': ' + errs[0] : ''));
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nallt ok');
process.exit(fails ? 1 : 0);
