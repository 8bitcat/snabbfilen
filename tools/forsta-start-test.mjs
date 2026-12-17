// Prov för den kortare första starten (apprapporten 17 dec, Carls val 4, 7 och 8):
//   • en ny spelare kan trycka Spela! direkt i figurskaparens första steg (namnet är redan ifyllt)
//   • välkomsten → husvagnen med guiden, utan livsmålsruta och utan veckoruta
//   • livsmålen kommer när guiden är klar eller överhoppad, med alla fyra raderna synliga på telefonen
//   • dag 1 kommer ingen veckoruta, dag 2 kommer den
// Kör: node tools/forsta-start-test.mjs   (servern på 8788, eller SMOKE_PORT / PORT)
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
const URL = `http://127.0.0.1:${PORT}/index.html?nomenu&mal&week&guide&world=fst${Date.now().toString(36)}`;
await p.goto(URL, { waitUntil: 'domcontentloaded' });
await p.evaluate(() => localStorage.clear());
await p.reload({ waitUntil: 'domcontentloaded' });
const D = (fn, a) => p.evaluate(fn, a);
const titel = () => D(() => (document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || ''));
const waitFor = async (fn, ms = 8000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await D(fn)) return true; await sleep(150); } return false; };

ok(await waitFor(() => !!document.querySelector('.dlg-steg'), 30000), 'ny spelare: figurskaparen öppnas');
await sleep(500);
await p.click('.fs-spela');
ok(await waitFor(() => /Välkommen|Welcome/.test(document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || '')), 'Spela! direkt från första steget → välkomsten');
await D(() => [...document.querySelectorAll('#modal .dlg-foot button')].find((b) => /husvagnen/i.test(b.textContent))?.click());
await sleep(3000);
ok(!(await titel()), `i husvagnen: ingen livsmålsruta och ingen veckoruta (${await titel() || 'ingen ruta'})`);
ok(await D(() => !document.getElementById('startguide')?.classList.contains('hidden')), 'guiden syns');

// hoppa över guiden → livsmålen
await p.click('#startguide .sg-x'); await sleep(300);
await D(() => [...document.querySelectorAll('#modal .dlg-foot button')].find((b) => /Hoppa över|Skip/i.test(b.textContent))?.click());
ok(await waitFor(() => /livsmål/i.test(document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || ''), 5000), 'guiden överhoppad → livsmålen');
const rader = await D(() => {
  const r = [...document.querySelectorAll('#modal .lm-row')], H = innerHeight;
  const body = document.querySelector('#modal .dlg-body').getBoundingClientRect();
  return { n: r.length, synliga: r.filter((x) => { const b = x.getBoundingClientRect(); return b.top >= body.top - 1 && b.bottom <= Math.min(H, body.bottom) + 1; }).length };
});
ok(rader.n === 4 && rader.synliga === 4, `alla fyra raderna syns på telefonen utan att rulla (${rader.synliga} av ${rader.n})`);
await p.screenshot({ path: 'tools/out/forsta-start-livsmal.png' });
await D(() => [...document.querySelectorAll('#modal .dlg-foot button')].find((b) => /siktar/i.test(b.textContent))?.click());
await sleep(1500);
ok(await D(() => !!window.SF.game.mal) && !/Vecka|God morgon/.test(await titel()), 'livsmålen sparade, och dag 1 kommer ingen veckoruta');

// omladdning dag 1: ingen vecka; dag 2: veckan
await p.reload({ waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await sleep(2500);
ok(!/Vecka|God morgon/.test(await titel()), `omladdning dag 1: ingen veckoruta (${await titel() || 'ingen ruta'})`);
await D(() => { const s = JSON.parse(localStorage.getItem('snabbfilen_save1')); s.day = 2; localStorage.setItem('snabbfilen_save1', JSON.stringify(s)); window.SF.game.day = 2; window.SF.game.save?.(); });
await p.reload({ waitUntil: 'domcontentloaded' });
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
ok(await waitFor(() => /Vecka|God morgon|Week/.test(document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || ''), 6000), 'dag 2: veckan visas');

ok(!errs.length, `inga fel i konsolen${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
