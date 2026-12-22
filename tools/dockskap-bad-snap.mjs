// Bilder av DOCKSKÅPETS badrum (rum 4) i riktiga spelet (Playwright), en per kakelstil, dag och kväll.
// Används för före- och efterbilder när badrummet ritas om.
//   node tools/dockskap-bad-snap.mjs --port 8919 --out tools/out/omritning --namn v2-dockskap-bad --tag fore [--stilar bla,vit,marmor]
// skriver <namn>-<stil>-<tag>.png och <namn>-<stil>-<tag>-natt.png
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', '8788'), out = arg('out', 'tools/out/omritning'), namn = arg('namn', 'v2-dockskap-bad'), tag = arg('tag', 'efter');
const STILAR = arg('stilar', 'bla,vit,marmor,skiffer,70tal,sliten').split(',');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource/i.test(m.text()) && errs.push(m.text()));
await page.goto(`http://localhost:${port}/index.html?menu&world=db${Date.now().toString(36)}`);
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForFunction(() => !!document.querySelector('#menu [data-dockskap]'), null, { timeout: 30000 });
await page.click('#menu [data-dockskap]');
await page.waitForFunction(() => window.SF?.sceneName === 'dockskap' && !!window.SF.scene?._debug?.rooms, null, { timeout: 15000 });
await page.evaluate(() => { const d = window.SF.scene._debug; d.tyst(true); d.goRoom(4); d.flik('teman'); });
await page.waitForTimeout(500);
const tid = [];
for (const natt of [false, true]) {
  if (natt) await page.evaluate(() => { if (!window.SF.scene._debug.natt()) [...document.querySelectorAll('#dock-lage .btn')].find((e) => /🌙/.test(e.textContent))?.click(); });
  for (const s of STILAR) {
    const ms = await page.evaluate((s) => {
      const d = window.SF.scene._debug; d.goRoom(4); d.flik('teman');
      const b = document.querySelector(`[data-kakel="${s}"]`); if (!b) return -1;
      b.click(); d.goRoom(4);
      const t = performance.now(); d.pixel(4, 10, 10);   // (bygger bakgrunden om den inte redan är byggd)
      return performance.now() - t;
    }, s);
    if (ms < 0) { errs.push('ingen kakelknapp ' + s); continue; }
    await page.waitForTimeout(450);
    // tiden för att bygga bakgrunden (läs en pixel, då byggs den om den inte redan är byggd)
    tid.push(`${s}${natt ? ' natt' : ''}: ${ms.toFixed(1)} ms`);
    const url = await page.evaluate(() => document.querySelector('#scene').toDataURL('image/png'));
    fs.writeFileSync(`${out}/${namn}-${s}-${tag}${natt ? '-natt' : ''}.png`, Buffer.from(url.split(',')[1], 'base64'));
  }
}
console.log(tid.join('\n'));
console.log('skrev bilder i', out);
console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'Inga konsolfel.');
await browser.close();
