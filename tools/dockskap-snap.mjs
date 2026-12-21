// Bilder av DOCKSKÅPETS rum i riktiga spelet (Playwright): huset öppnas från menyn i Leka, de köpbara rummen låses upp
// och varje rum fotas för sig (dag, och --natt för kvällen). Används för före- och efterbilder när rummen ritas om.
//   node tools/dockskap-snap.mjs --port 8947 --out tools/out/omritning --namn dockskap-fore [--rum 0,1,2,3,4,6] [--natt]
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', '8788'), out = arg('out', 'tools/out/omritning'), namn = arg('namn', 'dockskap');
const RUM = arg('rum', '0,1,2,3,4,6').split(',').map(Number), natt = process.argv.includes('--natt');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource/i.test(m.text()) && errs.push(m.text()));
await page.goto(`http://localhost:${port}/index.html?menu&world=ds${Date.now().toString(36)}`);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForFunction(() => !!document.querySelector('#menu [data-dockskap]'), null, { timeout: 30000 });
const t0 = Date.now();
await page.click('#menu [data-dockskap]');
await page.waitForFunction(() => window.SF?.sceneName === 'dockskap' && !!window.SF.scene?._debug?.rooms, null, { timeout: 15000 });
console.log('huset öppet efter', Date.now() - t0, 'ms');
await page.evaluate(() => { const d = window.SF.scene._debug; d.tyst(true); d.unlock('slott'); d.unlock('rymd'); d.unlock('tradgard'); });
if (natt) await page.evaluate(() => { if (!window.SF.scene._debug.natt()) [...document.querySelectorAll('#dock-lage .btn')].find((e) => /🌙/.test(e.textContent))?.click(); });
await page.waitForTimeout(600);
// hur lång tid det tar att bygga de rum som inte ritats än och läsa en pixel ur varje bakgrund – mätt i sidan
const ms = await page.evaluate(() => { const d = window.SF.scene._debug, t = performance.now(); for (let i = 0; i < d.rooms().length; i++) d.pixel(i, 10, 10); return performance.now() - t; });
console.log('alla bakgrunder byggda och lästa:', ms.toFixed(1), 'ms');
for (const i of RUM) {
  await page.evaluate((i) => window.SF.scene._debug.goRoom(i), i);
  await page.waitForTimeout(500);
  const url = await page.evaluate(() => document.querySelector('#scene').toDataURL('image/png'));
  fs.writeFileSync(`${out}/${namn}-${i}${natt ? '-natt' : ''}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
console.log('skrev', RUM.length, 'bilder i', out);
console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'Inga konsolfel.');
await browser.close();
