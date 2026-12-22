// Före- och efterbilder av de fem «glömda» platserna i omritningen (v0.199.0 tog inte med dem), i 844×390 (telefonen
// liggande, dpr 2): Neonklubben, dockskåpets Rymdstation, spöktåget inne i Pixelberg, Söderkyrkan inne och panelen
// Inställningar/Paus. Mäter också hur lång tid bakgrunderna tar att måla första gången (i sidan, utan cache).
//   node tools/glomda-snap.mjs --port 8855 --out <mapp> --namn efter [--bara klubb,rymd,spok,kyrka,inst] [--mat]
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const port = arg('port', '8855'), out = arg('out', 'tools/out/glomda/efter'), namn = arg('namn', 'efter');
const BARA = arg('bara', 'klubb,rymd,spok,kyrka,inst').split(',');
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const errs = [];
const SAVE = { v: 1, day: 9, min: 19 * 60, money: 5000, hunger: 80, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' }, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } };

async function sida(meny = false) {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource|favicon/i.test(m.text()) && errs.push(m.text()));
  await p.goto(`http://127.0.0.1:${port}/index.html?${meny ? 'menu' : 'nomenu'}&mobfill&world=gl${Date.now().toString(36)}`);
  await p.evaluate((s) => {
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1'); localStorage.setItem('snabbfilen_strobe', '0');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'id-snap', name: 'Snap', look: { skin: '#eec3a0', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
    if (s) localStorage.setItem('snabbfilen_save1', JSON.stringify(s));
  }, meny ? null : SAVE);
  await p.reload();
  return p;
}
const stang = (p) => p.evaluate(() => { const m = document.querySelector('#modal'); if (m) { m.classList.add('hidden'); m.innerHTML = ''; } document.querySelectorAll('.toast').forEach((t) => t.remove()); });
const bild = async (p, fil) => { await p.screenshot({ path: `${out}/${fil}` }); console.log('bild', fil); };

if (BARA.includes('klubb')) {
  const p = await sida();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  await p.waitForTimeout(800); await stang(p);
  await p.evaluate(() => SF.go('klubb'));
  await p.waitForFunction(() => SF.sceneName === 'klubb', null, { timeout: 15000 });
  await p.waitForTimeout(1200); await stang(p);
  for (const [x, s] of [[0, ''], [190, '-mitt'], [256, '-hoger']]) { await p.evaluate((x) => SF.scene._debug.lockCam(x), x); await p.waitForTimeout(600); await stang(p); await bild(p, `klubb${s}-${namn}.png`); }
  await p.context().close();
}
if (BARA.includes('rymd')) {
  const p = await sida(true);
  await p.waitForFunction(() => !!document.querySelector('#menu [data-dockskap]'), null, { timeout: 30000 });
  await p.click('#menu [data-dockskap]');
  await p.waitForFunction(() => window.SF?.sceneName === 'dockskap' && !!window.SF.scene?._debug?.rooms, null, { timeout: 15000 });
  await p.evaluate(() => { const d = SF.scene._debug; d.tyst?.(true); d.unlock('rymd'); });
  const i = await p.evaluate(() => SF.scene._debug.rooms().findIndex((r) => r.id === 'rymd'));
  await p.evaluate((i) => SF.scene._debug.goRoom(i), i); await p.waitForTimeout(700); await stang(p);
  await bild(p, `dockskap-rymd-${namn}.png`);
  await p.evaluate(() => { if (!SF.scene._debug.natt()) [...document.querySelectorAll('#dock-lage .btn')].find((e) => /🌙/.test(e.textContent))?.click(); });
  await p.waitForTimeout(700); await bild(p, `dockskap-rymd-natt-${namn}.png`);
  await p.context().close();
}
if (BARA.includes('spok')) {
  const p = await sida();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  await p.waitForTimeout(800); await stang(p);
  await p.evaluate(() => { SF.pixelbergFran = { buss: 'test' }; SF.go('pixelberg'); });
  await p.waitForFunction(() => SF.sceneName === 'pixelberg' && !!SF.scene?._debug?.spok, null, { timeout: 15000 });
  await p.waitForTimeout(4200);
  const T0 = 3000000 * 30000;
  await p.evaluate((t) => { window.__tivoliNu = t + 1000; }, T0); await p.waitForTimeout(300);
  await p.evaluate(() => SF.scene._debug.akSpok()); await p.waitForTimeout(400);
  for (const i of [0.8, 3, 6.4, 10, 14.2, 16.8]) {
    await p.evaluate(([t, i]) => { window.__tivoliNu = t + (9 + i) * 1000; }, [T0, i]); await p.waitForTimeout(350); await stang(p);
    await bild(p, `spokhus-${i}-${namn}.png`);
  }
  await p.context().close();
}
if (BARA.includes('kyrka')) {
  const p = await sida();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  await p.waitForTimeout(800); await stang(p);
  await p.evaluate(() => SF.go('kyrka'));
  await p.waitForFunction(() => SF.sceneName === 'kyrka', null, { timeout: 15000 });
  await p.waitForTimeout(1500); await stang(p);
  await bild(p, `kyrka-${namn}.png`);
  await p.mouse.click(422, 120); await p.waitForTimeout(2500); await stang(p);
  await bild(p, `kyrka-kor-${namn}.png`);
  await p.context().close();
}
if (BARA.includes('inst')) {
  const p = await sida();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  await p.waitForTimeout(800); await stang(p);
  await p.evaluate(async () => { const m = await import('/js/core/menu.js'); m.openMenu(SF, { pause: true, onStart: () => {} }); });
  await p.waitForTimeout(500); await bild(p, `paus-${namn}.png`);
  await p.evaluate(async () => { const m = await import('/js/core/menu.js'); m.close(); m.openMenu(SF, { pause: true, settings: true, onStart: () => {} }); });
  await p.waitForTimeout(500); await bild(p, `installningar-${namn}.png`);
  await p.context().close();
  // datorn (1280×720, dpr 1)
  const c2 = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const q = await c2.newPage();
  await q.goto(`http://127.0.0.1:${port}/index.html?nomenu&world=gl${Date.now().toString(36)}`);
  await q.evaluate((s) => { localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1'); localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'id-snap', name: 'Snap', look: { skin: '#eec3a0' }, color: '#ffd23f' })); localStorage.setItem('snabbfilen_save1', JSON.stringify(s)); }, SAVE);
  await q.reload(); await q.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 }); await q.waitForTimeout(800); await stang(q);
  await q.evaluate(async () => { const m = await import('/js/core/menu.js'); m.openMenu(SF, { pause: true, settings: true, onStart: () => {} }); });
  await q.waitForTimeout(500); await q.screenshot({ path: `${out}/installningar-dator-${namn}.png` }); console.log('bild', `installningar-dator-${namn}.png`);
  await c2.close();
}
if (process.argv.includes('--mat')) {
  // första målningen: varje bakgrund målas i en ny sida (ingen cache), tre gånger, medianen
  const res = {};
  for (let k = 0; k < 3; k++) {
    const p = await sida();
    await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
    const r = await p.evaluate(async () => {
      const ms = {}, T = async (n, fn) => { const t = performance.now(); await fn(); ms[n] = performance.now() - t; };
      const kl = await import('/js/scenes/klubb.js'), ry = await import('/js/scenes/dockskap-rymd.js'), ky = await import('/js/kyrka/kyrka-art.js'), sp = await import('/js/pixelberg/spokhus.js');
      await T('klubb', () => kl.makeKlubb({ game: { min: 1200 }, W: 384, avatar: { look: {} } }));
      await T('rymd-dag', () => ry.rymdBg(null, false)); await T('rymd-natt', () => ry.rymdBg(null, true));
      await T('kyrka', () => ky.paintKyrkaInne());
      const cv = document.createElement('canvas'); cv.width = 470; cv.height = 216; const c = cv.getContext('2d');
      if (sp.forberedSpokInne) await T('spok-forbered (när man kliver på)', () => sp.forberedSpokInne(470, 216));
      await T('spok-forsta', () => sp.ritaSpokInne(c, 470, 216, 3, [], 0));
      await T('spok-ruta', () => { for (let j = 0; j < 20; j++) sp.ritaSpokInne(c, 470, 216, 3 + j * 0.03, [], j * 0.03); });
      ms['spok-ruta'] /= 20;
      return ms;
    });
    for (const [n, v] of Object.entries(r)) (res[n] ||= []).push(v);
    await p.context().close();
  }
  for (const [n, v] of Object.entries(res)) { v.sort((a, b) => a - b); console.log(`mätning ${n}: ${v[1].toFixed(1)} ms (${v.map((x) => x.toFixed(1)).join(' / ')})`); }
}
console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'Inga konsolfel.');
await browser.close();
