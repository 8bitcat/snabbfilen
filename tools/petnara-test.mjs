// 🐾 Pet mode närmare och större (apprapporten u6, js/scenes/petmode.js zoomFor + ytor): med 1–3 djur går kameran
// 3× när djuret och tankebubblan ryms mellan kortet och knapparna på den del av bilden som syns (annars 2×),
// djuret står i den fria ytan, ett ensamt djur är valt, och skötselknapparna har ord under ikonerna (på spelarens
// språk) och går att trycka på. Körs på datorn, på telefonen (812×375, isMobile, dpr 3, ?mobfill=1) och på tyska.
//   node tools/petnara-test.mjs   (servern på 8788; annan port: SMOKE_PORT=8916)
import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || '8788';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
fs.mkdirSync('tools/out', { recursive: true });
const b = await chromium.launch();

async function kor(namn, { vp, mob = false, lang = null }) {
  console.log(`\n--- ${namn}`);
  const ctx = await b.newContext({ viewport: vp, ...(mob ? { deviceScaleFactor: 3, isMobile: true, hasTouch: true } : {}) });
  const p = await ctx.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  const url = `http://localhost:${PORT}/index.html?menu&petzoom&mobfill=1${lang ? '&lang=' + lang : ''}&world=pn${namn}${Date.now().toString(36)}`;
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => !!document.querySelector('#menu [data-petmode]'), null, { timeout: 90000 });
  const dbg = (expr) => p.evaluate(`(() => { const d = window.SF.scene._debug, S = d.store(); return (${expr}); })()`);
  const scen = (n) => p.waitForFunction((x) => window.SF?.sceneName === x && !!window.SF.scene?._debug, n, { timeout: 30000 });
  const knapp = (text) => p.evaluate((t) => { const el = [...document.querySelectorAll('#modal button')].find((q) => q.textContent.includes(t) && !q.disabled); if (el) el.click(); return !!el; }, text);
  const forsta = (...t) => p.evaluate((L) => { const el = [...document.querySelectorAll('#modal button')].find((q) => !q.disabled && L.some((s) => q.textContent.includes(s))) || document.querySelector('#modal .btn-go'); if (el) el.click(); return !!el; }, t);

  await p.evaluate(() => document.querySelector('#menu [data-petmode]').click()); await scen('petaffar'); await p.waitForTimeout(400);
  await dbg("d.tryckArt('hamster')"); await p.waitForTimeout(300);
  await p.fill('#modal [data-namn]', 'Nöt'); await forsta('Adoptera', 'Adopt'); await p.waitForTimeout(300);
  await forsta('Gå hem', 'Nach Hause', 'Go home'); await scen('petmode'); await p.waitForTimeout(400);
  await p.evaluate(() => { const el = document.querySelector('#modal .btn-go'); if (el) el.click(); });   // välkomstrutan
  await p.waitForTimeout(3500);   // (djuret springer in från dörren)

  const id = await dbg('S.djur[0].id');
  ok((await dbg('d.vald()')) === id, 'ett ensamt djur är valt utan att man tryckt på det');
  const z = await dbg('d.zoom()');
  ok(z.Z === 3, `ett litet djur (hamster): bilden är förstorad 3× (Z ${z.Z}, fri yta ${z.fri.y0}–${z.fri.y1}, bredd ${z.vw})`);
  // djuret och tankebubblan står i den fria ytan mellan kortet och knapparna
  await dbg(`d.stilla('${id}', 'right')`); await p.waitForTimeout(1200);
  const st = await dbg(`(() => { const r = d.rt('${id}'), z = d.zoom(), q = S.djur.find((x) => x.id === '${id}'); return { fot: Math.round((r.sy - z.camY) * z.Z), x: Math.round(r.sx * z.Z), fri: z.fri, Z: z.Z, h: 12 }; })()`);
  const topp = st.fot - (st.h + 13) * st.Z;
  ok(st.fot <= st.fri.y1 + 1 && topp >= st.fri.y0 - 1, `djuret står i den fria ytan (fötterna ${st.fot}, toppen med bubbla ${topp}, fri ${st.fri.y0}–${st.fri.y1})`);
  // knapparna: åtta, med ord under, inte ovanpå varandra, på skärmen och minst 26 punkter höga
  const Y = await dbg('(() => { const y = d.ytor(); return { h: y.handl.map((q) => ({ h: q.h, e: q.etikett, r: q.r })), safe: window.SF.view?.safe || null, W: window.SF.W }; })()');
  const H = Y.h, sf = Y.safe || { x0: 0, x1: Y.W };
  ok(H.length === 8 && H.every((q) => q.e && q.e.length >= 2), `åtta knappar med ord: ${H.map((q) => q.e).join(' · ')}`);
  ok(H.every((q, i) => q.r.h >= 26 && q.r.w >= 23 && (!i || q.r.x >= H[i - 1].r.x + H[i - 1].r.w)), `knapparna är ${H[0].r.w}×${H[0].r.h} och ligger inte på varandra`);
  ok(H[0].r.x >= sf.x0 && H[7].r.x + H[7].r.w <= sf.x1, `alla knappar syns (${H[0].r.x}–${H[7].r.x + H[7].r.w} av ${sf.x0}–${sf.x1})`);
  const ordBredd = await p.evaluate(async (L) => { const m = await import('/js/core/floor-pix.js'); return L.map((s) => m.textW(m.SMALL, s)); }, H.map((q) => q.e));
  ok(ordBredd.every((w) => w <= H[0].r.w - 3), `varje ord ryms i sin knapp (längsta ${Math.max(...ordBredd)} av ${H[0].r.w - 3})`);
  // ett tryck på knappen «Mata» (mitt på ordet) matar djuret
  const m = H.find((q) => q.h === 'mata');
  await p.evaluate(({ x, y }) => { window.SF.scene.down(x, y); window.SF.scene.up(x, y); }, { x: m.r.x + m.r.w / 2, y: m.r.y + m.r.h - 5 });
  await p.waitForTimeout(150);
  const spel = await dbg(`d.rt('${id}').spel`);
  ok(spel?.h === 'mata', `ett tryck på ordet MATA matar djuret (${spel?.h || 'inget'})`);
  await p.waitForTimeout(500);
  await p.screenshot({ path: `tools/out/petnara-${namn}.png` });

  // ett högt djur (miniren, 25 punkter): kameran tar den största zoom där djuret och bubblan ryms
  await p.evaluate(async (pid) => { const { SPECIES } = await import('/js/pets/sprites.js'); const d = window.SF.scene._debug, q = d.store().djur.find((x) => x.id === pid); q.species = 'miniren'; q.breed = SPECIES.miniren.breeds[0].id; q.stage = 'vuxen'; }, id);
  await dbg(`d.stilla('${id}', 'right')`); await p.waitForTimeout(1500);
  const zr = await dbg('d.zoom()'), fri = zr.fri.y1 - zr.fri.y0, beh = (25 + 13) * 3;
  ok(zr.Z === (beh <= fri ? 3 : 2), `miniren: Z ${zr.Z} (3× kräver ${beh} rader, fria rader ${fri})`);
  const st2 = await dbg(`(() => { const r = d.rt('${id}'), z = d.zoom(); return { fot: Math.round((r.sy - z.camY) * z.Z), Z: z.Z }; })()`);
  ok(st2.fot - 38 * st2.Z >= zr.fri.y0 - 1 && st2.fot <= zr.fri.y1 + 1, `miniren står också i den fria ytan (fötterna ${st2.fot}, toppen ${st2.fot - 38 * st2.Z})`);
  await p.screenshot({ path: `tools/out/petnara-${namn}-miniren.png` });

  // inreda: hela rummet, ingen zoom
  await dbg('d.byt()'); await p.waitForTimeout(300);
  ok((await dbg('d.zoom().Z')) === 1, 'inreda: hela rummet syns (Z 1)');
  await dbg('d.byt()');
  ok(!errors.length, 'inga fel i sidan' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await ctx.close();
  return { z, zr, fri };
}

const dator = await kor('dator', { vp: { width: 1266, height: 585 } });
const tel = await kor('telefon', { vp: { width: 812, height: 375 }, mob: true });
const de = await kor('telefon-de', { vp: { width: 812, height: 375 }, mob: true, lang: 'de' });
console.log(`\nfria rader: dator ${dator.fri}, telefon ${tel.fri}, tyska ${de.fri}`);
await b.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
