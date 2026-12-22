// Före- och efterbilder (844×390, telefonen på tvären) av de glömda platserna i omritningen:
// Möbeljätten (entré, ett rum, plan 2, restaurangen), flygterminalen och Pixelhögskolan.
// Mäter också första målningen: hur lång tid det tar att öppna scenen i en ny sida.
//   node tools/glomda-snap.mjs --port 8854 --tag fore --out <mapp> [--plats ikea,terminal,universitet]
// Bilder: <out>/<plats>[-vy]-<tag>.png
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', '8854'), tag = arg('tag', 'efter'), out = arg('out', 'tools/out/glomda/efter');
const platser = arg('plats', 'ikea,terminal,universitet').split(',');
const runs = +arg('runs', '3');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const errs = [];

async function open() {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errs.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource|WebSocket/i.test(m.text()) && errs.push(m.text()));
  await page.addInitScript(() => { let s = 12345; Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; });
  await page.goto(`http://127.0.0.1:${port}/index.html?nomenu&world=gl${Date.now().toString(36)}`);
  await page.evaluate(() => {
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Snap', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 12 * 60, money: 500, hunger: 90, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0 }));
  });
  await page.reload();
  await page.waitForFunction(() => !!window.SF?.game, null, { timeout: 20000 });
  await page.waitForTimeout(900);
  await page.evaluate(() => document.querySelector('#modal:not(.hidden) .dlg-foot .btn')?.click());
  return { ctx, page };
}

const scene = { ikea: 'mobler', terminal: 'terminal', universitet: 'universitet' };
const timing = {};
for (const pl of platser) {
  // första målningen i nya sidor (bakgrunden målas när scenen öppnas)
  const ms = [];
  for (let r = 0; r < runs; r++) {
    const { ctx, page } = await open();
    ms.push(await page.evaluate(async (sc) => {
      const S = window.SF; S.game.min = 12 * 60;
      if (sc === 'universitet') { await import('/js/scenes/shop-universitet.js'); }
      const t0 = performance.now(); S.go(sc); S.scene.draw?.(document.querySelector('#scene').getContext('2d'));
      return performance.now() - t0;
    }, scene[pl]));
    await ctx.close();
  }
  timing[pl] = ms.map(Math.round);
  if (pl === 'ikea') { // bara bakgrunden: båda planen, kallt (första gången i en ny sida)
    const bg = [];
    for (let r = 0; r < runs; r++) {
      const { ctx, page } = await open();
      bg.push(await page.evaluate(async () => {
        const { buildFloors } = await import('/js/scenes/ikea/layout.js');
        const { paintFloorBg } = await import('/js/scenes/ikea/paint.js');
        const fl = buildFloors();
        const t0 = performance.now(); for (const F of fl) paintFloorBg(F); return performance.now() - t0;
      }));
      await ctx.close();
    }
    timing['ikea-bakgrund'] = bg.map(Math.round);
  }

  const { ctx, page } = await open();
  await page.evaluate((sc) => { const S = window.SF; S.go(sc); const keep = () => { S.game.min = 12 * 60; requestAnimationFrame(keep); }; keep(); }, scene[pl]);
  await page.waitForTimeout(1800);
  const snap = async (name) => { await page.waitForTimeout(500); await page.screenshot({ path: `${out}/${name}-${tag}.png` }); };
  if (pl === 'ikea') {
    await snap('ikea');
    const rooms = await page.evaluate(() => window.SF.scene._debug.rooms());
    const pick = (fl, kind, name) => rooms.find((r) => r.floor === fl && r.kind === kind && (!name || r.name.includes(name)));
    const at = async (r, name, dx = null) => { if (!r) return; await page.evaluate(([r, dx]) => { const D = window.SF.scene._debug; D.floor(r.floor); D.teleport(dx === null ? (r.x0 + r.x1) / 2 : r.x0 + dx, r.band === 'A' ? 180 : 366); }, [r, dx]); await snap(name); };
    await at(pick(1, 'dept', 'TEXTILIER'), 'ikea-avd');
    await at(pick(1, 'core1'), 'ikea-rulltrappa', 470);
    await page.evaluate(() => window.SF.scene._debug.floor(2));
    await page.waitForTimeout(600);
    await snap('ikea-plan2');
    await at(pick(2, 'room', 'VARDAGSRUM'), 'ikea-rum');
    await at(pick(2, 'room', '4 KÖK'), 'ikea-kok');
    await at(pick(2, 'rest'), 'ikea-rest', 200);
    await at(pick(2, 'room', '12 BARNRUM'), 'ikea-barnrum');
  } else if (pl === 'terminal') {
    await snap('terminal');
    await page.evaluate(() => window.SF.scene._debug.lockCam(0)); await snap('terminal-vanster');
    await page.evaluate(() => window.SF.scene._debug.lockCam(99999)); await snap('terminal-hoger');
  } else {
    await snap('universitet');
    await page.evaluate(() => window.SF.scene._debug.lockCam(600)); await snap('universitet-mitt');
    await page.evaluate(() => window.SF.scene._debug.lockCam(99999)); await snap('universitet-hoger');
  }
  await ctx.close();
}
console.log('första målningen (ms, nya sidor):', JSON.stringify(timing));
console.log(errs.length ? 'KONSOLFEL:\n' + [...new Set(errs)].join('\n') : 'Inga konsolfel.');
await browser.close();
