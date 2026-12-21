// Bilder av GRÄSKLIPPNINGEN (js/jobs/jobb-gras.js) i riktiga spelet: passet startas, några ränder klipps
// och scenen fotas för trädgård 1–4. Mäter också hur lång tid första ritningen tar.
//   node tools/gras-snap.mjs --port 8983 --out tools/out/omritning --tag efter
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', '8788'), out = arg('out', 'tools/out/omritning'), tag = arg('tag', 'efter');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/favicon|peer|webrtc|ice|Could not connect|Failed to load resource|Lost connection/i.test(m.text()) && errs.push(m.text()));
await page.goto(`http://localhost:${port}/index.html?nomenu&world=gs${Date.now().toString(36)}`);
await page.evaluate(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Snap', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 5, min: 13 * 60, money: 300, hunger: 70, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } }));
});
await page.reload();
await page.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await page.waitForTimeout(900);
const stang = () => page.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
await stang();
await page.evaluate(() => window.SF.startJob('gras'));
await page.waitForFunction(() => /Gräsklippning/.test(document.querySelector('#modal:not(.hidden) h2')?.textContent || ''), null, { timeout: 8000 });
await page.click('#modal:not(.hidden) .dlg-foot .btn-go');
await page.waitForFunction(() => window.SF.sceneName === 'jobbgras', null, { timeout: 15000 });
await page.waitForTimeout(500);
// första ritningen: bakgrunden målas när trädgården byts (mät med en ny trädgård)
const ms = [];
for (let lawn = 0; lawn < 4; lawn++) {
  if (lawn > 0) ms.push(+(await page.evaluate(() => { const d = window.SF.scene._debug; d.klipp(1); d.tick(1.6); const c = document.createElement('canvas'); c.width = 384; c.height = 216; const t0 = performance.now(); window.SF.scene.draw(c.getContext('2d')); return performance.now() - t0; })).toFixed(1));
  // klipp tre ränder nerifrån (höger, vänster, höger) och en bit uppåt
  await page.evaluate(() => {
    const d = window.SF.scene._debug;
    d.flytta(92, 148); d.styr('right'); d.tick(3.4);
    d.flytta(292, 132); d.styr('left'); d.tick(1.6);
    d.flytta(92, 116); d.dit(170, 116); d.tick(1.4);
    d.flytta(292, 116); d.dit(292, 70); d.tick(1.0);
  });
  await page.waitForTimeout(400);
  const url = await page.evaluate(() => document.querySelector('#scene').toDataURL('image/png'));
  fs.writeFileSync(`${out}/gras-${tag}${lawn ? '-' + (lawn + 1) : ''}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
// rita-tid för en vanlig bildruta (bakgrunden redan cachad)
const frame = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 384; c.height = 216; const x = c.getContext('2d'); const t0 = performance.now(); for (let i = 0; i < 60; i++) window.SF.scene.draw(x); return (performance.now() - t0) / 60; });
console.log('första ritningen per trädgård (ms, inkl. bakgrund):', ms.join(', '), '· vanlig bildruta (ms):', frame.toFixed(2));
console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'Inga konsolfel.');
await browser.close();
