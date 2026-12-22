// 👩‍🍳 Kockens händer och verktyg i 6× på kökets färger (rapportförslag a13) → tools/out/kocken/ark.png   (servern: SMOKE_PORT)
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1500, height: 900 } });
p.on('pageerror', (e) => console.log('FEL', e.message));
await p.goto(`http://localhost:${process.env.SMOKE_PORT || 8788}/docs/PIXELGRAFIK.md`);
const url = await p.evaluate(async () => {
  const { makeKocken } = await import('/js/scenes/kocken.js?' + Date.now());
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 300; c.height = 180;
  x.fillStyle = '#d2cbbb'; x.fillRect(0, 0, 300, 180); x.fillStyle = '#96602f'; x.fillRect(0, 60, 300, 50); x.fillStyle = '#d2cbbb'; x.fillRect(0, 95, 300, 90); x.fillStyle = '#96602f'; x.fillRect(0, 150, 300, 50);
  const put = (cv, X, Y) => x.drawImage(cv, X - cv.ax, Y - cv.ay);
  [['#f6d7bf', '#d9433b'], ['#744a2d', '#2aa39a']].forEach(([skin, shirt], r) => {
    const K = makeKocken({ skin, shirt })._art, Y = 40 + r * 90;
    ['grepp', 'klo', 'skal', 'ora', 'tummen'].forEach((typ, i) => { const X = 25 + i * 46, l = typ === 'klo'; put(K.arm(l ? -0.18 : 0.15), X, Y); put(K.handen(typ, l), X, Y); if (typ === 'skal') put(K.handen('tumme-fram', false), X, Y); });
    ['kniv', 'slev', 'visp'].forEach((v, i) => { if (v === 'visp') put(K.vispArt(0), 245 + i * 18, Y - 25); put(K.redskap(v), 245 + i * 18, Y - 25); });
  });
  const o = document.createElement('canvas'); o.width = 1800; o.height = 1080; const q = o.getContext('2d'); q.imageSmoothingEnabled = false; q.drawImage(c, 0, 0, 1800, 1080); return o.toDataURL();
});
fs.mkdirSync('tools/out/kocken', { recursive: true });
fs.writeFileSync('tools/out/kocken/ark.png', Buffer.from(url.split(',')[1], 'base64'));
await b.close();
