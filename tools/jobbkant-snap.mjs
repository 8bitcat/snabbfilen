// 📱 Jobben fyller skärmen (rapporten 17 dec, val 11): öppnar varje fast jobb på en telefon i liggande läge (riktig
// spelare, inte robot) och lägger alla bilderna på ett kontaktark – för att se att banden på sidorna fortsätter
// jobbets vägg och golv. Bilderna: tools/out/kant-<scen>.png, arket: tools/out/kant-ark.png.
//   node tools/jobbkant-snap.mjs [jobbburgare jobbkafe …]   (servern på 8788 eller SMOKE_PORT)
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const DEV = { width: 844, height: 390 };
const AVATAR = { name: 'Mira', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' };
const SAVE = { v: 1, day: 12, min: 14 * 60, money: 3850, hunger: 72, energy: 66, lycka: 70, home: 'lagenhet', fridge: {}, jobs: { burgare: 6 }, earned: 9400, mal: { rik: 'normal' } };
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: DEV, screen: DEV, deviceScaleFactor: 3, isMobile: true, hasTouch: true, locale: 'sv-SE' });
await ctx.addInitScript(({ AVATAR, SAVE }) => {
  try { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false, configurable: true }); } catch { /* ok */ }
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'ios', Plugins: {} };
  if (sessionStorage.getItem('__kant')) return;
  sessionStorage.setItem('__kant', '1'); localStorage.clear();
  localStorage.setItem('snabbfilen_avatar', JSON.stringify(AVATAR)); localStorage.setItem('snabbfilen_save1', JSON.stringify(SAVE));
  localStorage.setItem('snabbfilen_startguide', JSON.stringify({ on: false, fin: true, done: {} })); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
}, { AVATAR, SAVE });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu&world=kant${Date.now().toString(36)}`, { timeout: 90000 });
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 60000 });
await p.waitForTimeout(2000);
await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const valda = process.argv.slice(2);
const scener = valda.length ? valda : await p.evaluate(() => ['jobbburgare', 'jobbkafe', 'jobbpizzeria', 'jobbkok', 'jobbposten', 'jobbbensin', 'jobbverkstad', 'jobbtvatt', 'jobbincheck', 'jobbflyg', 'jobbfrukt', 'jobbfinans', 'jobbdatorbygge', 'jobbbadvakt', 'jobbdjur', 'jobbfisk', 'jobbgras', 'jobblemonad', 'jobblift', 'jobbloppis', 'jobbteater', 'jobbtomte', 'jobbtruck']);
const bilder = [];
for (const n of scener) {
  try {
    await p.evaluate((n) => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; window.SF.go(n, { onDone: () => {} }); }, n);
    await p.waitForTimeout(1800); await p.waitForFunction(() => window.SF.kantInfo?.().median, null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(100);
    await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; document.querySelector('#toasts')?.replaceChildren(); });
    const info = await p.evaluate(() => ({ scen: window.SF.sceneName, ...window.SF.kantInfo() }));
    const fil = `tools/out/kant-${n}.png`;
    await p.screenshot({ path: fil, scale: 'css' });
    bilder.push({ n, fil, info });
    console.log(`${n}: ${JSON.stringify(info)}`);
  } catch (e) { console.log(`${n}: FEL ${e.message.split('\n')[0]}`); }
}
// kontaktarket: fyra i bredd
const ark = await ctx.newPage();
await ark.setViewportSize({ width: 4 * 422, height: Math.ceil(bilder.length / 4) * 215 });
const html = `<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(4,422px);gap:0">${bilder.map((b) => `<div style="position:relative"><img src="data:image/png;base64,${fs.readFileSync(b.fil).toString('base64')}" style="width:422px;display:block"><span style="position:absolute;left:4px;bottom:4px;font:12px sans-serif;color:#ff0;background:#000a">${b.n}</span></div>`).join('')}</body>`;
await ark.setContent(html);
await ark.screenshot({ path: 'tools/out/kant-ark.png', fullPage: true });
if (errs.length) console.log('sidfel:', [...new Set(errs)].slice(0, 5).join(' | '));
await browser.close();
