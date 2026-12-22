// Kontaktark för råvarornas små bilder (js/core/ravara-art.js): varje ravaraIcon och choppedBits
// i 1×, 3× och som på skärbrädan (24×24 / 24×16), på ljus och mörk bakgrund.
//   node tools/ravara-snap.mjs --port 62082 --out tools/out/ravara --namn efter [--modul /js/core/annan.js] [--bara kiwi,lime --z 12]
// Skriver <out>/<namn>.png (hela arket) och <out>/<namn>-1x.png (bara 1×, i 4× för ögat).
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', process.env.SMOKE_PORT || '62082'), out = arg('out', 'tools/out/ravara'), namn = arg('namn', 'efter'), modul = arg('modul', '/js/core/ravara-art.js'), bara = arg('bara', ''), zz = +arg('z', 8);
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource/i.test(m.text()) && errs.push(m.text()));
await page.goto(`http://localhost:${port}/index.html?nomenu`);
await page.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
const res = await page.evaluate(async ([modul, bara, zz]) => {
  const v = Date.now();
  const A = await import(modul + '?v=' + v), G = await import('/js/game.js');
  const ids = G.RAVAROR.map((r) => r.id);
  const COLS = 8, CW = 150, RH = 96;
  const rows = Math.ceil(ids.length / COLS);
  const c = document.createElement('canvas'); c.width = COLS * CW; c.height = rows * RH;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.fillStyle = '#20202a'; x.fillRect(0, 0, c.width, c.height);
  const OW = 30, OH = 15;
  const one = document.createElement('canvas'); one.width = COLS * OW; one.height = rows * (OH * 2 + 5);
  const o = one.getContext('2d'); o.imageSmoothingEnabled = false;
  o.fillStyle = '#20202a'; o.fillRect(0, 0, one.width, one.height);
  ids.forEach((id, i) => {
    const cx = (i % COLS) * CW, cy = Math.floor(i / COLS) * RH;
    // ljus halva (köksbänken) och mörk halva
    x.fillStyle = '#e8dcc4'; x.fillRect(cx, cy, CW, RH / 2);
    x.fillStyle = '#2a2430'; x.fillRect(cx, cy + RH / 2, CW, RH / 2);
    const ic = A.ravaraIcon(id), ch = A.choppedBits(id);
    for (const [oy] of [[0], [RH / 2]]) {
      x.drawImage(ic, cx + 3, cy + oy + 4);                    // 1×
      x.drawImage(ch, cx + 3, cy + oy + 22);                   // 1× hackad
      x.drawImage(ic, 0, 0, 12, 12, cx + 18, cy + oy + 6, 36, 36);   // 3×
      x.drawImage(ch, 0, 0, 12, 8, cx + 58, cy + oy + 10, 36, 24);   // 3× hackad
      x.drawImage(ic, 0, 0, 12, 12, cx + 98, cy + oy + 2, 24, 24);   // som på brädan
      x.drawImage(ch, 0, 0, 12, 8, cx + 98, cy + oy + 28, 24, 16);
    }
    x.fillStyle = '#c03030'; x.font = '9px monospace'; x.fillText(id, cx + 124, cy + 10);
    // 1×-arket: ljus rad + mörk rad
    const ox = (i % COLS) * OW, oy = Math.floor(i / COLS) * (OH * 2 + 5) + 5;
    o.fillStyle = '#c8a878'; o.fillRect(ox, oy, OW - 1, OH); o.fillStyle = '#2a2430'; o.fillRect(ox, oy + OH, OW - 1, OH);
    o.drawImage(ic, ox + 1, oy + 2); o.drawImage(ch, ox + 15, oy + 5);
    o.drawImage(ic, ox + 1, oy + OH + 2); o.drawImage(ch, ox + 15, oy + OH + 5);
  });
  // 1× förstorat 4 gånger (heltal) för att kunna se det, med namnen
  const big = document.createElement('canvas'); big.width = one.width * 4; big.height = one.height * 4;
  const b = big.getContext('2d'); b.imageSmoothingEnabled = false; b.drawImage(one, 0, 0, big.width, big.height);
  b.fillStyle = '#ffd23f'; b.font = 'bold 14px monospace';
  ids.forEach((id, i) => b.fillText(id, (i % COLS) * OW * 4 + 4, Math.floor(i / COLS) * (OH * 2 + 5) * 4 + 16));
  // 8× i sidor om 12 (hel och hackad bredvid varandra) – för att granska pixel för pixel
  const Z = zz, ZC = 4, per = 12, zoom = [], zids = bara ? bara.split(',') : ids;
  for (let p = 0; p * per < zids.length; p++) {
    const part = zids.slice(p * per, p * per + per);
    const z = document.createElement('canvas'); z.width = ZC * (24 * Z + 12); z.height = Math.ceil(part.length / ZC) * (12 * Z + 22);
    const q = z.getContext('2d'); q.imageSmoothingEnabled = false;
    q.fillStyle = '#20202a'; q.fillRect(0, 0, z.width, z.height);
    part.forEach((id, i) => {
      const zx = (i % ZC) * (24 * Z + 12), zy = Math.floor(i / ZC) * (12 * Z + 22);
      q.fillStyle = '#c8a878'; q.fillRect(zx, zy + 16, 12 * Z, 12 * Z); q.fillStyle = '#6a4a2e'; q.fillRect(zx + 12 * Z + 4, zy + 16, 12 * Z, 12 * Z);
      q.drawImage(A.ravaraIcon(id), 0, 0, 12, 12, zx, zy + 16, 12 * Z, 12 * Z);
      q.drawImage(A.choppedBits(id), 0, 0, 12, 8, zx + 12 * Z + 4, zy + 16 + 2 * Z, 12 * Z, 8 * Z);
      q.fillStyle = '#ffd23f'; q.font = 'bold 13px monospace'; q.fillText(id, zx + 2, zy + 12);
    });
    zoom.push(z.toDataURL('image/png'));
  }
  return { sheet: c.toDataURL('image/png'), one: big.toDataURL('image/png'), zoom, n: ids.length };
}, [modul, bara, zz]);
fs.writeFileSync(`${out}/${namn}.png`, Buffer.from(res.sheet.split(',')[1], 'base64'));
fs.writeFileSync(`${out}/${namn}-1x.png`, Buffer.from(res.one.split(',')[1], 'base64'));
res.zoom.forEach((u, i) => fs.writeFileSync(`${out}/${namn}-z${i + 1}.png`, Buffer.from(u.split(',')[1], 'base64')));
console.log(`${res.n} råvaror → ${out}/${namn}.png, ${out}/${namn}-1x.png, ${out}/${namn}-z1..${res.zoom.length}.png`);
if (errs.length) { console.log('FEL:', errs.join('\n')); process.exitCode = 1; }
await browser.close();
