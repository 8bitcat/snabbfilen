// Före- och efterbilder av KATTCAFÉ KURR och BIBLIOTEKET (de glömda platserna i omritningen) i 844×390, samma
// utsnitt varje gång (fröad slump, låst klocka 12:05, figuren på samma ställe). Mäter också första målningen
// av bakgrunden (modulen laddas om med en ny adress, så att cachen är tom) – median av 7 körningar.
//   node tools/glomda-a-snap.mjs --port 8851 --tag fore   (eller --tag efter)  [--out <mapp>]
// Bilder: <out>/<kattcafe|bibliotek>[-vy]-<tag>.png
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', '8851'), tag = arg('tag', 'efter'), out = arg('out', 'C:/GamesProjects/snabbfilen/tools/out/glomda/efter');
const bara = arg('bara', '');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource|WebSocket/i.test(m.text()) && errs.push(m.text()));
await page.addInitScript(() => { let s = 12345; Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; });
await page.goto(`http://localhost:${port}/index.html?nomenu&mobfill&world=ga${Date.now().toString(36)}`);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'id-ga', name: 'Snap', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 9, min: 12 * 60 + 5, money: 5000, hunger: 90, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' }, presenter: { dag: '2999-01-01', antal: 0, ko: [] } }));
});
await page.reload().catch(() => {});
await page.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await page.waitForTimeout(1200);
await page.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
await page.evaluate(() => { const S = window.SF; const keep = () => { S.game.min = window.__min ?? 12 * 60 + 5; requestAnimationFrame(keep); }; keep(); });

// första bildrutan i scenen (bakgrund + alla möbelbilder målas då), på en ny sida: SF.go + första draw
const forsta = {};
for (const scen of ['kattcafe', 'bibliotek']) {
  if (bara && scen !== bara) continue;
  forsta[scen] = Math.round(await page.evaluate((scen) => { const S = window.SF, c = document.querySelector('#scene').getContext('2d'); const t0 = performance.now(); S.go(scen); S.scene.draw(c); return performance.now() - t0; }, scen) * 10) / 10;
  await page.evaluate(() => window.SF.go('gamlastan')); await page.waitForTimeout(400);
}
// första målningen: modulen laddas om (tom cache) och bakgrunden målas – median av 7
const matt = {};
for (const [namn, fil, fn, argv] of [['kattcafe', '/js/tassbacken/kafe-inne.js', 'paintKafeBg', []], ['bibliotek', '/js/gamlastan/bibliotek-inne.js', 'paintBibBg', [false]], ['bibliotek-natt', '/js/gamlastan/bibliotek-inne.js', 'paintBibBg', [true]]]) {
  if (bara && !namn.startsWith(bara)) continue;
  const ms = await page.evaluate(async ({ fil, fn, argv }) => {
    const r = [];
    for (let i = 0; i < 7; i++) { const m = await import(`${fil}?m=${Date.now()}${i}`); const t0 = performance.now(); m[fn](...argv); r.push(performance.now() - t0); }
    r.sort((a, b) => a - b); return r[3];
  }, { fil, fn, argv });
  matt[namn] = Math.round(ms * 10) / 10;
}

await page.addStyleTag({ content: '.toast, #toasts { display: none !important; }' });
const save = (name) =>page.screenshot({ path: `${out}/${name}-${tag}.png` });
const vyer = [
  ['kattcafe', 'kattcafe', [[30, 84], [300, 120], [620, 130]]],
  ['bibliotek', 'bibliotek', [[30, 84], [300, 120], [620, 130]]],
];
for (const [namn, scen, pos] of vyer) {
  if (bara && namn !== bara) continue;
  await page.evaluate((scen) => window.SF.go(scen), scen);
  await page.waitForFunction((scen) => window.SF.sceneName === scen, scen, { timeout: 8000 });
  await page.waitForTimeout(7000);   // hälsningen hinner försvinna
  for (let i = 0; i < pos.length; i++) {
    await page.evaluate(([x, y]) => window.SF.scene._debug.teleport(x, y), pos[i]);
    await page.waitForTimeout(500);
    await save(i === 0 ? namn : `${namn}-${i + 1}`);
  }
  if (namn === 'bibliotek') {   // natten: fönstret mörkt, lamporna tända
    await page.evaluate(() => { window.__min = 21 * 60 + 30; }); await page.waitForTimeout(600);
    await save(`${namn}-natt`);
    await page.evaluate(() => { window.__min = undefined; });
  }
}
console.log('första bildrutan i scenen (ms, ny sida):', JSON.stringify(forsta));
console.log('första målningen av bakgrunden (ms, median av 7):', JSON.stringify(matt));
console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'Inga konsolfel.');
await browser.close();
