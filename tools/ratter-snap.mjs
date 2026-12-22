// Kontaktark över rätterna (kok.js dishCanvas + dishFood), för före/efter-granskning av matbilderna:
//   node tools/ratter-snap.mjs [--port 62083] [--tag fore|efter] [--out tools/out/ratter] [--bara id,id] [--zoom 8]
// Skriver <out>/ratter-<tag>-duk.png   (alla 24 dishCanvas i 3×, som i receptboken, + 1× under)
//         <out>/ratter-<tag>-mat.png   (alla 24 dishFood i 3× på köksbänkens färg + 1×, som i köket)
//   med --bara: <out>/ratter-<tag>-zoom.png (de valda rätterna i --zoom× för detaljgranskning)
//   med --bara alla: <out>/ratter-<tag>-zoom1..4.png (alla 24, sex per bild; --kol 2 = två per rad)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', process.env.SMOKE_PORT || '62083'), tag = arg('tag', 'efter'), out = arg('out', 'tools/out/ratter');
const bara = arg('bara', ''), zoom = +arg('zoom', '8'), kol = +arg('kol', '3');
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource/i.test(m.text()) && errs.push(m.text()));
await page.goto(`http://localhost:${port}/index.html?nomenu&world=rs${Date.now().toString(36)}`);
await page.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 }).catch(() => {});

const ark = async (kind, ids, s) => page.evaluate(async ([kind, ids, s, kol]) => {
  const { dishCanvas, dishFood, DW, DH } = await import('/js/scenes/kok.js');
  const { RECEPT } = await import('/js/game.js');
  const list = ids.length ? ids : RECEPT.map((r) => r.id);
  const cols = ids.length ? Math.min(ids.length, kol) : 6, rows = Math.ceil(list.length / cols);
  const cw = DW * s + 16, ch = DH * s + DH + 30;
  const cv = document.createElement('canvas'); cv.width = cols * cw + 8; cv.height = rows * ch + 8;
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = false;
  x.fillStyle = '#2a2430'; x.fillRect(0, 0, cv.width, cv.height);
  list.forEach((id, i) => {
    const ox = 8 + (i % cols) * cw, oy = 8 + Math.floor(i / cols) * ch;
    const src = kind === 'duk' ? dishCanvas(id) : dishFood(id);
    if (kind !== 'duk') { x.fillStyle = '#c8b498'; x.fillRect(ox, oy, DW * s, DH * s); x.fillRect(ox, oy + DH * s + 4, DW, DH); }
    x.drawImage(src, 0, 0, DW, DH, ox, oy, DW * s, DH * s);
    x.drawImage(src, ox, oy + DH * s + 4);
    x.fillStyle = '#fff4e0'; x.font = '14px monospace'; x.fillText(id, ox + DW + 8, oy + DH * s + 22);
  });
  return cv.toDataURL('image/png');
}, [kind, ids, s, kol]);
const spara = (fil, url) => fs.writeFileSync(fil, Buffer.from(url.split(',')[1], 'base64'));

if (bara === 'alla') {   // alla rätter förstorade, sex per bild: <out>/ratter-<tag>-zoom1..4.png
  const ids = await page.evaluate(async () => (await import('/js/game.js')).RECEPT.map((r) => r.id));
  for (let i = 0; i < ids.length; i += 6) spara(`${out}/ratter-${tag}-zoom${i / 6 + 1}.png`, await ark('duk', ids.slice(i, i + 6), zoom));
} else if (bara) {
  spara(`${out}/ratter-${tag}-zoom.png`, await ark('duk', bara.split(','), zoom));
  spara(`${out}/ratter-${tag}-zoom-mat.png`, await ark('mat', bara.split(','), zoom));
} else {
  spara(`${out}/ratter-${tag}-duk.png`, await ark('duk', [], 3));
  spara(`${out}/ratter-${tag}-mat.png`, await ark('mat', [], 3));
}
await browser.close();
console.log(errs.length ? 'KONSOLFEL: ' + errs.join(' | ') : 'inga konsolfel', '→', out);
