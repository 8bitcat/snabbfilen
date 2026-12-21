// Bilder av FRISÖREN och BLIXT ELEKTRONIK (butikerna inne) för omritningen: hela butiken
// (panorama) och några vyer i spelets storlek. Slumpen är fröad så att före och efter visar
// samma kunder på samma platser.
//   node tools/frisor-elbutik-snap.mjs --port 8923 --tag fore   (eller --tag efter)
// Bilder: tools/out/omritning/<frisor|elektronik>-<vy>-<tag>.png
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', '8788'), tag = arg('tag', 'efter'), out = arg('out', 'tools/out/omritning');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource|WebSocket/i.test(m.text()) && errs.push(m.text()));
// fröad slump: samma kunder varje gång
await page.addInitScript(() => { let s = 12345; Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; });
await page.goto(`http://localhost:${port}/index.html?nomenu&world=fe${Date.now().toString(36)}`);
await page.evaluate(() => {
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Snap', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 12 * 60, money: 500, hunger: 90, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0 }));
});
await page.reload();
await page.waitForFunction(() => !!window.SF?.game, null, { timeout: 20000 });
await page.waitForTimeout(900);
await page.evaluate(() => document.querySelector('#modal:not(.hidden) .dlg-foot .btn')?.click());
const save = (name, url) => fs.writeFileSync(`${out}/${name}-${tag}.png`, Buffer.from(url.split(',')[1], 'base64'));
const shot = () => page.evaluate(() => document.querySelector('#scene').toDataURL('image/png'));

// första ritningen: hur lång tid tar det att öppna scenen (bakgrunden målas då)?
const timing = {};
for (const [scene, views] of [['frisor', [0, 128, 256]], ['elektronik', [[0, 16], [200, 16], [256, 0]]]]) {
  const ms = await page.evaluate((scene) => { const S = window.SF; S.game.min = 12 * 60; const t0 = performance.now(); S.go(scene); S.scene.draw?.(document.querySelector('#scene').getContext('2d')); return performance.now() - t0; }, scene);
  timing[scene] = Math.round(ms);
  await page.evaluate(() => { const S = window.SF; const keep = () => { S.game.min = 12 * 60; requestAnimationFrame(keep); }; keep(); });
  await page.waitForTimeout(1500);
  save(`${scene}-pano`, await page.evaluate(() => window.SF.scene._debug.panorama(2)));
  for (let i = 0; i < views.length; i++) {
    const v = views[i];
    await page.evaluate((v) => (Array.isArray(v) ? window.SF.scene._debug.lockCam(v[0], v[1]) : window.SF.scene._debug.lockCam(v)), v);
    await page.waitForTimeout(400);
    save(`${scene}-vy${i}`, await shot());
  }
  await page.evaluate(() => window.SF.scene._debug.lockCam(null));
}
console.log('öppna scenen (ms):', JSON.stringify(timing));
console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'Inga konsolfel.');
await browser.close();
