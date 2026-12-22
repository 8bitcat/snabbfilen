// 🍳 Matlagningsrapporten (Carl 2026-12-22: «rita om allt i köket och testa att laga maten gör en rapport över
// matlagningen»): lagar alla recept som en spelare på en liggande iPhone (844×390 punkter, 3×, fyll-läget som i appen). Följer den gula pilen
// och trycker på riktiga punkter på skärmen, väntar i speltid när maten lagas och mäter allt:
//   steg, tryck, väntetid, klickytornas storlek på skärmen, textraden i varje steg (och om den kapas),
//   receptkortets rader (kapas vid 26 tecken) och vad «fel sak på fel ställe» säger.
// Bilder: en per steg + start, slut (garneringsknapparna), den garnerade tallriken och resultatrutan →tools/out/matlagning/<fas>/<recept>/NN.png
// Mätningarna → tools/out/matlagning/<fas>/data.json (läses av rapporten).
//   node tools/matlagning-spela.mjs [fore|efter] [--bara id,id] [--storkok]
//   (servern: SMOKE_PORT, standard 8788)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || 8788;
const FAS = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'fore';
const arg = (n) => (process.argv.includes('--' + n) ? process.argv[process.argv.indexOf('--' + n) + 1] : '');
const BARA = arg('bara') ? arg('bara').split(',') : null;
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out', 'matlagning', FAS);
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource/i.test(m.text()) && errs.push(m.text()));
await p.goto(`http://localhost:${PORT}/index.html?nomenu&mobfill=1&world=mat${Date.now().toString(36)}`);
await p.evaluate(() => {
  localStorage.clear();
  for (const k of ['snabbfilen_tips_hus', 'snabbfilen_startguide_erbjuden']) localStorage.setItem(k, '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Kocken', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'wavy', shirt: '#7a1e2e', pants: '#1c1c1c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 10 * 60, money: 3000, hunger: 40, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false }));
});
await p.reload();
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await p.waitForTimeout(800);
await p.addStyleTag({ content: '#toasts,#sf-update{display:none!important}' });

const K = (fn, ...a) => p.evaluate(([fn, a]) => SF.scene._debug[fn](...a), [fn, a]);
const vila = (ms) => p.waitForTimeout(ms);
// spelpixel → skärmpunkt (och hur många skärmpunkter en spelpixel är)
const skala = () => p.evaluate(() => { const cv = document.getElementById('scene'), r = cv.getBoundingClientRect(); return r.width / (cv.width / SF.pxs) * (window.visualViewport?.scale || 1); });   // (appen zoomar ut sidan: visualViewport.scale ger riktiga punkter)
async function tryck(sx, sy) {
  const c = await p.evaluate(([sx, sy]) => { const cv = document.getElementById('scene'), r = cv.getBoundingClientRect(), v = SF.view || {}; const lw = cv.width / SF.pxs, lh = cv.height / SF.pxs; return { x: r.left + (sx + (v.boxX || 0) + 0.5) / lw * r.width, y: r.top + (sy + (v.boxY || 0) + 0.5) / lh * r.height }; }, [sx, sy]);
  await p.mouse.click(c.x, c.y);
}
const bild = async (fil) => { const bb = await p.locator('#scene').boundingBox(); await p.screenshot({ path: fil, clip: bb }); };

const { RECEPT } = await p.evaluate(async () => { const m = await import('/js/game.js'); return { RECEPT: m.RECEPT.map((r) => ({ id: r.id, name: r.name, ing: r.ing, min: r.min })) }; });
const N = process.argv.includes('--storkok') ? 5 : 1;
const data = { fas: FAS, skarm: '844×390 punkter, 3× (liggande iPhone, fyll-läget)', skala: 0, portioner: N, recept: [] };

for (const R of RECEPT) {
  if (BARA && !BARA.includes(R.id)) continue;
  const dir = path.join(OUT, R.id); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  await p.evaluate(([id, ing, n]) => { const g = SF.game; if (!g.recept.includes(id)) g.recept.push(id); for (const x of ing) g.skafferi[x] = (g.skafferi[x] | 0) + n; SF.kokPlan = { id, n }; SF.go('koket'); }, [R.id, R.ing, N]);
  await p.waitForFunction((id) => SF.sceneName === 'koket' && SF.scene?._debug?.state().recipe === id, R.id, { timeout: 10000 });
  await vila(400);
  const S = await skala(); data.skala = S;   // (mät i köket: i huvudmenyn är skalan en annan)
  const rec = { id: R.id, namn: R.name, min: R.min, steg: 0, tryck: 0, vantS: 0, felTryck: 0, rader: [], minsta: null, kapade: [], kort: [], bilder: [], fast: false, inteNu: '' };
  rec.steg = (await K('state')).n;
  await bild(path.join(dir, '00.png')); rec.bilder.push('00.png');
  // fel sak på fel ställe: tryck på tallriken med tom hand först (ofta det spelaren tror är «börja»)
  // (svaret: textraden efter trycket – är den samma som före fick spelaren inget besked alls)
  { const fore = await K('line'); const r = await K('rect', 'tallrik'); await tryck(Math.round((r[0] + r[2]) / 2), Math.round((r[1] + r[3]) / 2)); await vila(120); const efter = await K('line'); rec.inteNu = efter === fore ? '' : efter; }
  let n = 0, sist = -1, bildNr = 1;
  while (n++ < 400) {
    const s = await K('state');
    if (s.finished) break;
    if (!s.target) {   // väntar: maten lagas – speltid går (som i spelet: realtid)
      const rad = await K('line');
      if (!rec.rader.length || rec.rader[rec.rader.length - 1].text !== rad) rec.rader.push({ steg: s.cur + 1, text: rad, vanta: true });
      await K('skip', 0.25); rec.vantS += 0.25; continue;
    }
    if (s.cur !== sist) {   // nytt steg: textraden och en bild
      sist = s.cur;
      const rad = await K('line');
      rec.rader.push({ steg: s.cur + 1, text: rad });
      // textrutan är högst 248 spelpixlar bred (texten 236): längre text går utanför rutan
      if (await p.evaluate(async (t) => { const { textW, SMALL } = await import('/js/core/floor-pix.js'); return textW(SMALL, t) > 236; }, rad)) rec.kapade.push(rad);
      await vila(60);
      const f = String(bildNr++).padStart(2, '0') + '.png'; await bild(path.join(dir, f)); rec.bilder.push(f);
    }
    const r = await K('rect', s.target);
    if (!r) { rec.fast = true; break; }
    const w = (r[2] - r[0]) * S, h = (r[3] - r[1]) * S;
    if (!rec.minsta || w * h < rec.minsta.w * rec.minsta.h) rec.minsta = { id: s.target, w: Math.round(w), h: Math.round(h) };
    await tryck(Math.round((r[0] + r[2]) / 2), Math.round((r[1] + r[3]) / 2));
    rec.tryck++;
    await K('skip', 0.1);
    const s2 = await K('state');
    const sig = (x) => JSON.stringify([x.cur, x.hand, x.board, x.bind, x.burners, Object.values(x.ves).map((v) => [v.place, v.water, v.items.length, v.stirs])]);
    if (sig(s2) === sig(s)) rec.felTryck++;   // trycket på pilens mål gjorde ingenting
  }
  rec.fast = rec.fast || !(await K('state')).finished;
  await vila(1300); await bild(path.join(dir, 'tallrik.png')); rec.bilder.push('tallrik.png');
  // garnera tallriken (rapportförslag s5): en garnering per recept i tur och ordning, tryck på knappen
  { const knapp = ['garn:persilja', 'garn:citron', 'garn:bar', 'garn:basilika'][data.recept.length % 4], r = await K('rect', knapp);
    if (r) { rec.garnering = knapp.slice(5); await tryck(Math.round((r[0] + r[2]) / 2), Math.round((r[1] + r[3]) / 2)); await vila(400); await bild(path.join(dir, 'garnerad.png')); rec.bilder.push('garnerad.png'); } }
  await p.waitForFunction(() => /smaklig/i.test(document.querySelector('#modal .dlg-head h2')?.textContent || ''), null, { timeout: 6000 }).catch(() => {});
  await vila(300);
  await p.screenshot({ path: path.join(dir, 'resultat.png') }); rec.bilder.push('resultat.png');
  await p.evaluate(() => { const b = [...document.querySelectorAll('#modal button')].find((x) => /Tack för maten/.test(x.textContent)); b?.click(); });
  await p.waitForFunction(() => SF.sceneName === 'room', null, { timeout: 5000 }).catch(() => {});
  rec.sekunder = Math.round(rec.vantS + rec.tryck * 1.5);   // en spelare: ~1,5 s per tryck + väntan
  data.recept.push(rec);
  console.log(`${rec.fast ? '✗' : '✓'} ${R.id}: ${rec.steg} steg, ${rec.tryck} tryck, ${rec.vantS} s väntan, minsta yta ${rec.minsta?.w}×${rec.minsta?.h} (${rec.minsta?.id})`);
}
// receptboken och spisen (före köket)
await p.evaluate(async () => { const { openKok } = await import('/js/scenes/kok.js'); openKok(SF, 'bok'); });
await vila(700); await p.screenshot({ path: path.join(OUT, 'receptboken.png') });
await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
await p.evaluate(async () => { const { openKok } = await import('/js/scenes/kok.js'); openKok(SF, 'laga'); });
await vila(700); await p.screenshot({ path: path.join(OUT, 'spisen.png') });
data.konsolfel = errs;
fs.writeFileSync(path.join(OUT, 'data.json'), JSON.stringify(data, null, 1));
await browser.close();
console.log(errs.length ? 'KONSOLFEL: ' + errs.join(' | ') : 'inga konsolfel', '→', path.relative(process.cwd(), OUT));
