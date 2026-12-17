// Prov för guiden efter apprapporten 17 dec (Carls val 3 och 13):
//   • iPhone 844×390: guiden står mitt uppe under mätarna, ett steg i taget, stegets text minst 13 punkter,
//     × minst 44 punkter bred, och lapparna (#toasts) hamnar under guiden
//   • ett första pass som gick dåligt (0 kr) för ändå guiden förbi «Servera din första kund» och «Jobba klart passet»
// Kör: node tools/guide17-test.mjs   (servern på 8788, eller SMOKE_PORT / PORT)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const errs = [];
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, screen: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu&guide&world=g17${Date.now().toString(36)}`, { waitUntil: 'domcontentloaded' });
await p.evaluate(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Test', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 1, min: 9 * 60, money: 250, hunger: 70, energy: 90, home: 'husvagn', fridge: {}, jobs: {}, earned: 0 }));
});
await p.reload({ waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await sleep(1200);
const D = (fn, a) => p.evaluate(fn, a);
await D(async () => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; (await import('/js/core/startguide.js')).startGuide(window.SF, { force: true }); });
await sleep(800);
const step = () => D(async () => (await import('/js/core/startguide.js')).guideStep());
ok(await step() === 'ut', 'guiden börjar på «Gå ut ur husvagnen»');

const m = await D(() => {
  const k = 844 / innerWidth, g = document.getElementById('startguide'), r = g.getBoundingClientRect();
  const hud = [document.getElementById('hud'), document.getElementById('hudpix')].map((e) => (e && e.offsetParent !== null ? e.getBoundingClientRect() : null)).filter((x) => x && x.height > 0 && x.top < innerHeight / 3);
  const steg = g.querySelector('.sg-steg'), x = g.querySelector('.sg-x').getBoundingClientRect();
  return { k, mitt: Math.abs((r.left + r.right) / 2 - innerWidth / 2), top: r.top, hudBottom: Math.max(0, ...hud.map((h) => h.bottom)), bottom: r.bottom, steg: parseFloat(getComputedStyle(steg).fontSize) * k, stegText: steg.textContent, xW: x.width * k, xH: x.height * k, listor: g.querySelectorAll('li').length, toastTop: parseFloat(getComputedStyle(document.getElementById('toasts')).top) };
});
ok(m.mitt < 4 && m.top >= m.hudBottom && m.top - m.hudBottom < 20, `guiden står mitt uppe, under mätarna (mitten ${m.mitt.toFixed(0)} px från skärmens mitt, ${Math.round(m.top - m.hudBottom)} px under mätarna)`);
ok(m.listor === 0 && /Gå ut ur husvagnen/.test(m.stegText), `ett steg i taget («${m.stegText.trim()}», ingen lista)`);
ok(m.steg >= 13, `stegets text är minst 13 punkter (${m.steg.toFixed(1)} pt)`);
ok(m.xW >= 43.5, `× är minst 44 punkter bred (${m.xW.toFixed(1)}×${m.xH.toFixed(1)} pt)`);
ok(m.toastTop >= m.bottom, `lapparna hamnar under guiden (lappar ${Math.round(m.toastTop)} px, guiden slutar ${Math.round(m.bottom)} px)`);

// 🚕 (val 9) första dagen bjuder taxin på en resa – syns i Jobb-listan och på kartan
const taxi = await D(async () => {
  const A = window.SF, g = A.game, cm = await import('/js/city/citymap.js'), b = cm.ALL_BUILDINGS?.find?.((x) => x.id) || null;
  const hus = (await import('/js/city/citymap.js')).homeBuilding(g) || b;
  const q1 = cm.taxiQuote({ x: 100, y: 300 }, hus, g);
  (await import('/js/core/jobben.js')).openJobben(A);
  const lista = document.querySelector('#modal:not(.hidden)')?.innerText || '';
  document.querySelector('#modal:not(.hidden) [data-close]')?.click();
  g.taxiBjudit = true; const q2 = cm.taxiQuote({ x: 100, y: 300 }, hus, g); g.taxiBjudit = false;
  const d = g.day; g.day = 2; const q3 = cm.taxiQuote({ x: 100, y: 300 }, hus, g); g.day = d;
  return { q1, q2, q3, gratis: /Gratis/.test(lista) };
});
ok(taxi.q1.kr === 0 && taxi.q1.bjuder, `dag 1: första taxin kostar 0 kr (${taxi.q1.kr} kr)`);
ok(taxi.gratis, 'Jobb-listan visar «🚕 Gratis» första dagen');
ok(taxi.q2.kr > 0 && taxi.q3.kr > 0, `efter gratisresan, och dag 2, kostar taxin igen (${taxi.q2.kr} kr / ${taxi.q3.kr} kr)`);

// ett första pass som ger 0 kr: guiden går ändå vidare
await D(() => window.SF.go('city'));
await sleep(1500);
ok(await step() === 'dit', 'i stan: «Gå till Burgarbaren»');
// 🌱 (val 12) första passet någonsin ger aldrig 0 kr: minst 40 kr, ingen minuslycka och «Bra försök!» på lönebeskedet
const fore = await D(() => ({ m: window.SF.game.money, l: window.SF.game.lycka }));
await D(async () => { const A = window.SF; A.shiftJob = 'burgare'; (await import('/js/jobs/shift.js')).endShiftNow(A, { ok: 0, fel: 0 }); });
await sleep(400);
const besked = await D(() => ({ txt: document.querySelector('#modal:not(.hidden)')?.innerText || '', m: window.SF.game.money, l: window.SF.game.lycka }));
ok(besked.m - fore.m === 40, `första passet med 0 rätt ger ändå 40 kr (${besked.m - fore.m} kr)`);
ok(Math.round(besked.l) === Math.round(fore.l), `första passet tär inte på lyckan (${Math.round(fore.l)} → ${Math.round(besked.l)})`);
ok(/Bra försök! Nästa gång går det bättre/.test(besked.txt) && /Första passet/.test(besked.txt), 'lönebeskedet säger «Bra försök! Nästa gång går det bättre»');
await D(() => document.querySelector('#modal:not(.hidden) .dlg-foot .btn-go')?.click());
await sleep(1200);
const andra = await D(() => { const g = window.SF.game, m = g.money; const r = g.endShift('burgare', 0, { ok: 0 }); return { kr: g.money - m, grund: r.grundlon }; });
ok(andra.kr === 0 && !andra.grund, `andra passet: ingen grundlön (${andra.kr} kr)`);
const efter = await step();
ok(efter === 'mat' || efter === 'jobb' || efter === 'dit', `efter ett pass med 0 kr står guiden inte kvar på «Servera» (steg nu: ${efter})`);
ok(await D(async () => { const s = JSON.parse(localStorage.getItem('snabbfilen_startguide')); return !!s.done.servera && !!s.done.lon; }), '«Servera din första kund» och «Jobba klart passet» är avbockade');

ok(!errs.length, `inga fel i konsolen${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
