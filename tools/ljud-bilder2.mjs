// Fler skärmbilder till ljud-artefakten (ljudbäddarna): kanalen i blåst, regn, sol i parken,
// natt, flygplatsen, verkstaden och närbutiken utifrån – från den PUBLICERADE versionen.
// Ut: tools/out/ljudartefakt/img/<namn>.png (768×432, exakt 2× spelpixlar)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'https://8bitcat.github.io/snabbfilen/';
const OUT = 'tools/out/ljudartefakt/img/';
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1180, height: 720 } });
await page.goto(`${BASE}index.html?world=ljudbilder2${Date.now().toString(36)}`);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Lyssna', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#d9433b', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 5, min: 13 * 60, money: 900, hunger: 70, energy: 90, home: 'lagenhet', fridge: {}, jobs: {}, earned: 0 }));
});
await page.reload();
await page.waitForFunction(() => window.SF?.worldInfo, null, { timeout: 30000 });
await page.waitForTimeout(1500);
await page.evaluate(() => document.querySelector('#modal:not(.hidden) .dlg-foot .btn')?.click());
async function shot(name, setup, wait = 6000) {
  await page.evaluate(setup);
  await page.waitForTimeout(wait);
  await page.evaluate(() => { document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); if (!document.querySelector('#modal').classList.contains('hidden')) document.querySelector('#modal [data-close], #modal .dlg-foot .btn')?.click(); });
  await page.waitForTimeout(200);
  await page.locator('#scene').screenshot({ path: OUT + name + '-raw.png' });
  fs.writeFileSync(OUT + name + '.json', JSON.stringify(await page.evaluate(() => ({ W: window.SF.W, H: window.SF.H, pxs: window.SF.pxs }))));
  console.log('bild', name);
}
const inCity = (min, weather, x, y) => `(() => { const A = window.SF; A.game.min = ${min}; if (A.sceneName !== 'city') A.go('city'); A.scene._debug.weather(${JSON.stringify(weather)}); A.scene._debug.teleport(${x}, ${y}); })()`;
await shot('kanal', inCity(14 * 60, { kind: 'blåst', intensity: 1 }, 900, 766));
await shot('regn', inCity(15 * 60, { kind: 'regn', intensity: 1 }, 700, 300));
await shot('solpark', inCity(12 * 60, { kind: 'sol' }, 1180, 420));
await shot('natt', inCity(23 * 60, { kind: 'sol' }, 420, 440));
await shot('narbutik-ute', inCity(21 * 60, { kind: 'moln' }, 2016, 455));
await shot('flyg', () => { window.SF.game.min = 13 * 60; window.SF.go('jobbflyg', { onDone: () => {} }); }, 3000);
await shot('verkstad', () => { window.SF.game.min = 13 * 60; window.SF.go('jobbverkstad', { onDone: () => {} }); }, 3000);
await browser.close();
