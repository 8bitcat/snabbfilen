// Bilder av HINDERBANAN (js/scenes/hopp.js) och KANINHOPPNINGEN (js/scenes/kaninhopp.js) i riktiga spelet.
// Scenen stegas fram med fast tidssteg (spelets egen loop pausas), så att bilderna före och efter en
// omritning tas i exakt samma läge.
//   node tools/hopp-snap.mjs --port 8937 --out tools/out/omritning --tag efter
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
page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource/i.test(m.text()) && errs.push(m.text()));
await page.goto(`http://localhost:${port}/index.html?nomenu&world=hp${Date.now().toString(36)}`);
await page.evaluate(() => {
  localStorage.setItem('snabbfilen_tips_hus', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Snap', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 12 * 60, money: 500, hunger: 90, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0 }));
}, null);
await page.reload();
await page.waitForFunction(() => !!window.SF?.game, null, { timeout: 20000 });
await page.waitForTimeout(900);

// går in i scenen, pausar spelets loop och stegar fram: plan = [[nästa hinders avstånd, hoppa?], …]
async function bild(scen, plan, namn) {
  const ms = await page.evaluate(([scen, plan]) => new Promise((ok) => {
    const S = window.SF;
    S.go(scen, scen === 'hopp' ? { klass: 'latt', onDone() {} } : { onDone() {} });
    requestAnimationFrame(() => {
      const sc = S.scene, u = sc.update.bind(sc);
      sc.update = () => {};
      sc._debug.skipStart();
      const t0 = performance.now();
      for (const [mal, hopp, hoppVid, efter] of plan) {
        let n = 0;
        while (n++ < 4000) {
          const d = sc._debug.nasta();
          if (hopp && d != null && d <= hoppVid) {
            sc._debug.hoppa();
            if (efter) for (let i = 0; i < efter; i++) u(1 / 60);
            else { let k = 0; while (k++ < 2000 && (sc._debug.nasta() ?? 999) <= hoppVid + 5) u(1 / 60); }
            break;
          }
          if (!hopp && d != null && d <= mal) break;
          u(1 / 60);
        }
      }
      requestAnimationFrame(() => requestAnimationFrame(() => ok(performance.now() - t0)));
    });
  }), [scen, plan]);
  await page.waitForTimeout(150);
  const url = await page.evaluate(() => document.querySelector('#scene').toDataURL('image/png'));
  fs.writeFileSync(`${out}/${namn}-${tag}.png`, Buffer.from(url.split(',')[1], 'base64'));
  return ms;
}
// första ritningen av bakgrunden (cachas en gång per sidladdning)
const forsta = await page.evaluate(async () => {
  const m1 = await import('./js/scenes/hopp.js'), m2 = await import('./js/scenes/kaninhopp.js');
  const A = { game: window.SF.game, avatar: {}, pxs: 1 };
  let t = performance.now(); m1.makeHopp(A, { klass: 'latt' }); const a = performance.now() - t;
  t = performance.now(); m2.makeKaninhopp(A, {}); const b = performance.now() - t;
  // Landets himmel och kullar (finns redan i minnet när man kommer från Landet, som ritar dem varje bildruta)
  const k = await import('./js/landet/karta.js');
  t = performance.now(); k.skyCanvas(384, false, false); k.hillsCanvas(0, false); k.hillsCanvas(1, false); const c = performance.now() - t;
  return { hopp: Math.round(a), kaninhopp: Math.round(b), landetsKullarOmInteRedanRitade: Math.round(c) };
});
await bild('hopp', [[150, false]], 'hopp');
await bild('hopp', [[0, true, 34, 0], [0, true, 34, 0], [0, true, 34, 18]], 'hopp-hopp');
await bild('kaninhopp', [[120, false]], 'kaninhopp');
await bild('kaninhopp', [[0, true, 12, 0], [0, true, 12, 12]], 'kaninhopp-hopp');
console.log('första ritningen (ms):', JSON.stringify(forsta));
console.log('skrev bilderna i', out);
console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'Inga konsolfel.');
await browser.close();
