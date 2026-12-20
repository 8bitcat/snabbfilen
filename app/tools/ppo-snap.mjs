// 📈 Bilden till testet av produktsidan (Product Page Optimization, bonus 13) – Carl 2026-12-20 via tornet,
// apprapportens förslag p5: «första skärmbilden visar Pet mode på nära håll med en kattunge och texten
// «Adoptera ditt första djur»». Bilden har samma stående upplägg som de iPhone-bilder som ligger ute (1206×2622,
// rött rubrikband, tre spelbilder i ljus ram med hård skugga), men spelbilderna är beskurna närmare djuren:
// utsnitt ur en 2622×1206-skärmbild (iPhone 6,3", 874×402 @3x), förstorade exakt 2× med hela pixlar.
//   node app/tools/ppo-snap.mjs [--lang en|sv] [--ra]      (servern: SMOKE_PORT, standard 8990)
//     --ra   ta bara spelbilderna → app/store/ppo/<lang>/ra-<id>.png
//     annars → app/store/ppo/<lang>/iphone63-djur.png (tar spelbilderna först om de saknas)
// Uppladdning och testet: app/tools/asc-ppo.mjs.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => (process.argv.includes('--' + n) ? process.argv[process.argv.indexOf('--' + n) + 1] : d);
const LANG = arg('lang', 'en'), BARA_RA = process.argv.includes('--ra');
const PORT = process.env.SMOKE_PORT || 8990;
const UT = path.join(APP, 'store', 'ppo', LANG);
fs.mkdirSync(UT, { recursive: true });

export const TEXT = {
  sv: ['Adoptera ditt', 'första djur', 'Kattungar, valpar och kaniner att ta hand om'],
  en: ['Adopt your', 'first pet', 'Kittens, puppies and bunnies to care for'],
};
// spelbilderna: [skärmbild, x, y] = övre vänstra hörnet av utsnittet i 2622×1206-bilden. Utsnittet är 549×253 och
// förstoras exakt 2× (hela pixlar) till ramens 1098×505 – samma pixelstorlek i alla tre. Djuren går omkring, så
// utsnitten väljs per språk efter att spelbilderna tagits (--ra).
// (kattungen som klappas bredvid figuren · marsvins- och kaninburarna · katt- och hundburarna i djuraffären –
//  skylten om hjärtan i affären hålls utanför bilden)
const UTSNITT = {
  en: [['skot', 420, 706], ['affar', 1720, 200], ['affar', 1363, 455]],
  sv: [['lek', 1040, 790], ['affar', 1720, 200], ['affar', 1363, 455]],
};
const BILDER = UTSNITT[LANG];

const browser = await chromium.launch();

async function spelbilder() {
  const ctx = await browser.newContext({ viewport: { width: 874, height: 402 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('sidfel:', e.message));
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&mobfill=1&lang=${LANG}&world=ppo${Date.now().toString(36)}`);
  await p.evaluate(() => {
    localStorage.clear();
    for (const k of ['snabbfilen_tips_hus', 'snabbfilen_startguide_erbjuden']) localStorage.setItem(k, '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Alva', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'long', shirt: '#c65fa0', pants: '#2d3a5c' }, color: '#ff5dc8' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 12, min: 13 * 60, money: 48250, hunger: 82, energy: 91, home: 'villa', fridge: {}, jobs: { pizzeria: 6, kafe: 3 }, earned: 23400, wardrobe: [], storage: [], won: false, lycka: 78 }));
  });
  await p.reload();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  await p.waitForTimeout(1500);
  await p.addStyleTag({ content: '#toasts,#sf-update{display:none!important}' });
  const D = (fn, a) => p.evaluate(fn, a), vila = (ms) => p.waitForTimeout(ms);
  const stang = () => D(() => { const m = document.querySelector('#modal'); if (m) { m.classList.add('hidden'); m.innerHTML = ''; } });
  // Pet mode med lekplatsen (som app/tools/sida-snap.mjs), men katten är en kattunge
  await D(async () => {
    const L = await import('/js/pets/petmode-lager.js');
    const S = L.pmStore();
    S.hjartan = 900; S.sett = { intro: 1, radd: 1, morr: 1, ihop: 1 }; S.streak = { n: 6, dag: 0, bast: 6 };
    for (const [species, breed, namn] of [['katt', 'rodkatt', 'Sigge'], ['hund', 'corgi', 'Bella'], ['kanin', 'vadur', 'Pyret'], ['hamster', 'guld', 'Nöt']]) L.pmAdoptera({ species, breed, sex: 'hona', namn });
    for (const q of S.djur) { q.stage = q.species === 'katt' ? 'unge' : 'vuxen'; for (const b of Object.keys(q.behov)) q.behov[b] = 60; delete q.kar; }
    for (const q of S.djur) { q.vanner = {}; for (const w of S.djur) if (w !== q) q.vanner[w.id] = { n: 35, namn: w.namn, art: w.species }; }
    S.rum = [];
    window.SF.openPetmode();
  });
  await p.waitForFunction(() => window.SF?.sceneName === 'petmode' && !!window.SF.scene?._debug, null, { timeout: 20000 });
  await D(() => {
    const d = window.SF.scene._debug, S = d.store(), [katt, hund] = S.djur;
    d.stall('gungstallning', 170, 150); d.stall('lekrutsch', 226, 178); d.stall('lekkarusell', 112, 148); d.stall('tvattfontan', 274, 140); d.stall('lekstuga', 278, 190);
    d.stall('sq_dumpling_rosa', 142, 198); d.stall('sq_nalle_mellan', 262, 204); d.stall('vaxt_palm', 92, 122); d.stall('tavla_tass', 150, 78); d.stall('fonster', 232, 82); d.stall('girlang', 192, 58);
    katt.kan = { gunga: 5 }; hund.kan = { rutsch: 5 }; d.cam(0);
  });
  await vila(2500); await stang();
  fs.writeFileSync(path.join(UT, 'ra-lek.png'), await p.screenshot());
  await D(() => { const d = window.SF.scene._debug, q = d.store().djur[0]; d.valj(q.id); d.gor('klappa'); });
  await vila(900);
  fs.writeFileSync(path.join(UT, 'ra-skot.png'), await p.screenshot());
  await stang(); await D(() => window.SF.go('petaffar'));
  await p.waitForFunction(() => window.SF?.sceneName === 'petaffar', null, { timeout: 20000 });
  await vila(3000); await stang();
  fs.writeFileSync(path.join(UT, 'ra-affar.png'), await p.screenshot());
  await ctx.close();
  console.log('spelbilder →', path.relative(process.cwd(), UT));
}

if (BARA_RA || !['lek', 'skot', 'affar'].every((id) => fs.existsSync(path.join(UT, `ra-${id}.png`)))) await spelbilder();
if (!BARA_RA) {
  const c = await browser.newPage();
  await c.goto(`http://localhost:${PORT}/version.json`);
  const src = Object.fromEntries(['lek', 'skot', 'affar'].map((id) => [id,'data:image/png;base64,' + fs.readFileSync(path.join(UT, `ra-${id}.png`)).toString('base64')]));
  const url = await c.evaluate(async ({ src, BILDER, T }) => {
    const ff = new FontFace('Pixelstad', 'url(/assets/fonts/pixelstad.otf)', { weight: '400' }); await ff.load(); document.fonts.add(ff);
    const W = 1206, H = 2622;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
    // samma mått som bilderna i App Store (uppmätta 2026-12-20): band 0–621, ramar x 48–1158, y 736/1366/1996
    g.fillStyle = '#1c1a22'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#a31d24'; g.fillRect(0, 0, W, 621); g.fillStyle = '#c3333a'; g.fillRect(0, 0, W, 7); g.fillStyle = '#6a1218'; g.fillRect(0, 614, W, 7);
    const txt = (t, col, skugga, k) => {
      const f = `400 ${12 * k}px Pixelstad`, m = document.createElement('canvas').getContext('2d'); m.font = f;
      const w = Math.ceil(m.measureText(t).width) + 3 * k, c2 = document.createElement('canvas'); c2.width = w; c2.height = 16 * k;
      const q = c2.getContext('2d'); q.font = f; q.textBaseline = 'alphabetic';
      if (skugga) { q.fillStyle = skugga; q.fillText(t, 2 * k, 11 * k); }
      q.fillStyle = col; q.fillText(t, k, 10 * k);
      const d = q.getImageData(0, 0, w, c2.height);
      for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] < 128 ? 0 : 255;
      q.putImageData(d, 0, 0);
      return c2;
    };
    // översta raden av text i en ruta (för att lägga texten på samma höjd som de andra bilderna)
    const topp = (c2, col) => { const d = c2.getContext('2d').getImageData(0, 0, c2.width, c2.height).data; for (let y = 0; y < c2.height; y++) for (let x = 0; x < c2.width; x++) { const i = (y * c2.width + x) * 4; if (d[i + 3] && d[i] === col[0] && d[i + 1] === col[1] && d[i + 2] === col[2]) return y; } return 0; };
    const ryms = (t, k) => { const m = document.createElement('canvas').getContext('2d'); m.font = `400 ${12 * k}px Pixelstad`; return m.measureText(t).width + 3 * k <= W * 0.92; };
    let k1 = 8, k2 = 4;
    while (k1 > 2 && !(ryms(T[0], k1) && ryms(T[1], k1))) k1--;
    while (k2 > 1 && !ryms(T[2], k2)) k2--;
    [[T[0], 131], [T[1], 266]].forEach(([t, y]) => { const c2 = txt(t, '#ffffff', '#3a0a10', k1); g.drawImage(c2, Math.round((W - c2.width) / 2), y - topp(c2, [255, 255, 255])); });
    const u2 = txt(T[2], '#f6d2c8', null, k2); g.drawImage(u2, Math.round((W - u2.width) / 2), 474 - topp(u2, [0xf6, 0xd2, 0xc8]));
    for (const [i, [id, sx, sy]] of BILDER.entries()) {
      const img = await new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.src = src[id]; });
      const x = 48, y = [736, 1366, 1996][i], w = 1110, h = 517;
      g.fillStyle = '#0c0b10'; g.fillRect(x + 18, y + 18, w - 11, h - 11);
      g.fillStyle = '#f4f1ea'; g.fillRect(x, y, w, h);
      g.imageSmoothingEnabled = false;
      g.drawImage(img, sx, sy, 549, 253, x + 6, y + 6, 1098, 506);
      g.fillStyle = '#f4f1ea'; g.fillRect(x, y + h - 6, w, 6);   // (506:e raden under ramen)
    }
    return cv.toDataURL('image/png');
  }, { src, BILDER, T: TEXT[LANG] });
  const fil = path.join(UT, 'iphone63-djur.png');
  fs.writeFileSync(fil, Buffer.from(url.split(',')[1], 'base64'));
  console.log('klart →', path.relative(process.cwd(), fil));
}
await browser.close();
