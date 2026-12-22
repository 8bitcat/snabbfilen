// 🏠🐾 Prov för «Välj start: eget liv eller husdjur» (apprapporten 17 dec, Utbyggnad s1, js/core/startval.js):
//   1. en helt ny spelare får första rutan «Vad vill du börja med?» ovanpå huvudmenyn, med två val
//   2. «Ett husdjur» → djuraffären visar genast «Välj ditt första djur» → ett tryck, figuren springer till buren,
//      adoptera (gratis) → första djuret inom 30 sekunder från valet. stats8 får start_val och start_forsta_djur.
//   3. ⬅ ur Pet mode → huvudmenyn med 🆕 Nytt spel, och figuren går att skapa senare (figurskaparen → välkomsten)
//   4. valet visas bara en gång, och inte för den som redan har en figur
//   5. «Ett eget liv» = dagens start (figurskaparen i tre steg → välkomsten), här på telefonen och på tyska
//   6. testrobotar utan ?startval får det gamla flödet (figurskaparen direkt)
// Kör: node tools/startval-test.mjs   (servern på 8788, eller SMOKE_PORT / PORT). SHOTS=<mapp> sparar bilderna där.
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const SHOTS = process.env.SHOTS || 'tools/out/startval';
fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const errs = [];
const W = () => 'sv' + Date.now().toString(36);

async function sida(ctxOpts, q) {
  const ctx = await browser.newContext(ctxOpts);
  const p = await ctx.newPage();
  p.setDefaultTimeout(90000);
  p.on('pageerror', (e) => errs.push(e.message));
  const url = `http://127.0.0.1:${PORT}/index.html?${q}&world=${W()}`;
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
  return { p, ctx };
}
const D = (p, fn, a) => p.evaluate(fn, a);
const titel = (p) => D(p, () => document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || '');
const waitFor = async (p, fn, ms = 15000, a) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await D(p, fn, a).catch(() => false)) return true; await sleep(150); } return false; };
const knapp = (p, re) => D(p, (s) => { const r = new RegExp(s, 'i'); const el = [...document.querySelectorAll('#modal button')].find((b) => r.test(b.textContent) && !b.disabled); if (el) el.click(); return !!el; }, re);
// stats8 skickar inget från robotar – fånga anropen i stället
const fanga = (p) => D(p, () => { window.__st = []; const s = window.stats8; if (s) s.h = (n, f) => window.__st.push([n, f || null]); });
const synligt = (p, sel) => D(p, (s) => [...document.querySelectorAll(s)].every((el) => { const b = el.getBoundingClientRect(); return b.width > 0 && b.left >= -1 && b.top >= -1 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1; }), sel);

// ---------------------------------------------------------------- 1–4: dator, svenska, husdjursstarten
{
  const { p, ctx } = await sida({ viewport: { width: 1280, height: 720 } }, 'menu&startval&lang=sv');
  ok(await waitFor(p, () => !!document.querySelector('#modal:not(.hidden) .sv-val'), 60000), 'ny spelare: första rutan visas');
  await fanga(p);
  ok(/Vad vill du börja med/.test(await titel(p)), `rubriken (${await titel(p)})`);
  ok(await D(p, () => document.querySelectorAll('#modal .sv-kort').length === 2), 'två val: eget liv och husdjur');
  ok(await D(p, () => !document.getElementById('menu')?.classList.contains('hidden')), 'huvudmenyn ligger bakom');
  ok(await D(p, () => !document.querySelector('#modal [data-close]')), 'rutan har inget ✕ (man väljer ett av två)');
  await sleep(800);
  await p.screenshot({ path: `${SHOTS}/startval-dator.png` });

  const t0 = Date.now();
  await p.click('#modal .sv-djur');
  ok(await waitFor(p, () => window.SF?.sceneName === 'petaffar'), 'Ett husdjur → djuraffären');
  ok(await waitFor(p, () => !!document.querySelector('#modal:not(.hidden) .sv-djurlista'), 8000), '«Välj ditt första djur» visas direkt');
  ok(await D(p, () => document.querySelectorAll('#modal .sv-art').length === 6), 'sex djur att välja bland');
  ok(await D(p, () => document.getElementById('menu')?.classList.contains('hidden')), 'menyn är stängd');
  await sleep(700);
  await p.screenshot({ path: `${SHOTS}/forsta-djur-dator.png` });
  await p.click('#modal .sv-art[data-sp="katt"]');
  ok(await waitFor(p, () => /Katter/.test(document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || ''), 8000), 'figuren springer till katterna och adoptionsrutan öppnas');
  const adoptera = await D(p, () => [...document.querySelectorAll('#modal .dlg-foot button')].find((b) => /Adoptera/.test(b.textContent))?.textContent || '');
  ok(/Adoptera/.test(adoptera) && !/❤/.test(adoptera), `gratis: knappen heter «${adoptera.trim()}» (inga hjärtan behövs)`);
  await p.screenshot({ path: `${SHOTS}/adoptera-dator.png` });
  await knapp(p, '^Adoptera');
  ok(await waitFor(p, () => /följer med dig hem/.test(document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || ''), 6000), 'första djuret adopterat');
  const sek = (Date.now() - t0) / 1000;
  ok(sek < 30, `första vinsten på ${sek.toFixed(1)} s (under 30 s från valet)`);
  await p.screenshot({ path: `${SHOTS}/forsta-vinst-dator.png` });
  const st = await D(p, () => window.__st);
  ok(st.some(([n, f]) => n === 'start_val' && f?.plats === 'djur'), `stats8 start_val djur (${JSON.stringify(st)})`);
  ok(st.some(([n, f]) => n === 'start_forsta_djur' && f?.plats === 'katt' && f.sek >= 0 && f.sek < 30), 'stats8 start_forsta_djur katt med sekunder');
  ok(await D(p, () => localStorage.getItem('sf_startval') === 'djur'), 'valet sparat (sf_startval = djur)');

  await knapp(p, 'Gå hem');
  ok(await waitFor(p, () => window.SF?.sceneName === 'petmode'), 'hem till djuret i Pet mode');
  await sleep(600);
  await knapp(p, 'Jag förstår'); await sleep(1500);
  await p.screenshot({ path: `${SHOTS}/hemma-dator.png` });
  // ⬅ tillbaka: huvudmenyn med 🆕 Nytt spel
  await D(p, () => window.SF.leavePetmode());
  ok(await waitFor(p, () => !document.getElementById('menu')?.classList.contains('hidden') && !!document.querySelector('#menu [data-new]')), '⬅ ur Pet mode → huvudmenyn med Nytt spel');
  ok(!(await D(p, () => !!document.querySelector('#modal:not(.hidden) .sv-val'))), 'första rutan kommer inte igen');
  await p.screenshot({ path: `${SHOTS}/meny-efter-djur-dator.png` });

  // ny start: valet är gjort och djuret finns – rakt till menyn
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
  await waitFor(p, () => !!document.querySelector('#menu [data-new]'), 60000); await sleep(1500);
  ok(!(await D(p, () => !!document.querySelector('#modal:not(.hidden) .sv-val'))), 'omladdning: ingen första ruta (valet är gjort)');
  // figuren går att skapa senare
  await p.click('#menu [data-new]');
  ok(await waitFor(p, () => !!document.querySelector('.dlg-steg')), 'Nytt spel → figurskaparen (figuren skapas senare)');
  await sleep(400);
  await p.click('.fs-spela');
  ok(await waitFor(p, () => /Välkommen/.test(document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || ''), 60000), 'Spela! → välkomsten i Pixelstaden');
  ok(await D(p, () => JSON.parse(localStorage.getItem('snabbfilen_petmode1') || '{}').djur?.length === 1), 'djuret i Pet mode finns kvar efter att figuren skapats');
  await ctx.close();
}

// ---------------------------------------------------------------- 4b: den som redan har en figur får ingen första ruta
{
  const { p, ctx } = await sida({ viewport: { width: 1280, height: 720 } }, 'menu&startval&lang=sv');
  await waitFor(p, () => !!document.querySelector('#modal:not(.hidden) .sv-val'), 60000);
  await D(p, () => { localStorage.removeItem('sf_startval'); localStorage.setItem('snabbfilen_avatars', JSON.stringify([{ id: 'x1', name: 'Kim', look: {}, color: '#e8436a' }])); });
  const harLista = await D(p, () => Object.keys(localStorage).filter((k) => /avatar/i.test(k)));
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
  await waitFor(p, () => !!document.querySelector('#menu .menu-btns'), 60000); await sleep(2000);
  const visas = await D(p, () => !!document.querySelector('#modal:not(.hidden) .sv-val'));
  const figurer = await D(p, () => document.querySelectorAll('#menu .menu-card').length);
  ok(figurer === 1 && !visas, `med en figur (${figurer} i menyn, nycklar ${harLista.join(',') || '–'}) visas ingen första ruta`);
  await ctx.close();
}

// ---------------------------------------------------------------- 5: telefonen, tyska, «Ein eigenes Leben» = dagens start
const TEL = { viewport: { width: 812, height: 375 }, screen: { width: 812, height: 375 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
{
  const { p, ctx } = await sida(TEL, 'menu&startval&mobfill=1&lang=de');
  ok(await waitFor(p, () => !!document.querySelector('#modal:not(.hidden) .sv-val'), 60000), 'telefon (de): första rutan visas');
  await fanga(p);
  ok(/Womit möchtest du anfangen/.test(await titel(p)), `telefon (de): rubriken på tyska (${await titel(p)})`);
  ok(await D(p, () => /Ein eigenes Leben/.test(document.querySelector('#modal .sv-liv').textContent) && /Ein Haustier/.test(document.querySelector('#modal .sv-djur').textContent)), 'telefon (de): valen på tyska');
  ok(await synligt(p, '#modal .sv-kort, #modal .sv-fot'), 'telefon (de): båda valen och raden under syns hela, utan att rulla');
  const h = await D(p, () => Math.min(...[...document.querySelectorAll('#modal .sv-kort')].map((b) => b.getBoundingClientRect().height)));
  ok(h >= 44, `telefon (de): valen är stora att trycka på (${Math.round(h)} px höga)`);
  await sleep(800);
  await p.screenshot({ path: `${SHOTS}/startval-telefon-de.png` });
  await p.tap('#modal .sv-liv');
  ok(await waitFor(p, () => !!document.querySelector('.dlg-steg')), 'telefon (de): Ein eigenes Leben → figurskaparen i tre steg (dagens start)');
  ok(await D(p, () => document.querySelectorAll('.dlg-steg .fs-del3').length === 3), 'telefon (de): figurskaparen har tre steg');
  const st = await D(p, () => window.__st);
  ok(st.some(([n, f]) => n === 'start_val' && f?.plats === 'liv'), 'telefon (de): stats8 start_val liv');
  await sleep(500);
  await p.screenshot({ path: `${SHOTS}/liv-figursteg-telefon-de.png` });
  await p.tap('.fs-spela');
  ok(await waitFor(p, () => /Willkommen/.test(document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || ''), 60000), 'telefon (de): Spielen! → välkomsten, som förut');
  await ctx.close();
}

// ---------------------------------------------------------------- 5b: telefonen, tyska, husdjursstarten
{
  const { p, ctx } = await sida(TEL, 'menu&startval&mobfill=1&lang=de');
  await waitFor(p, () => !!document.querySelector('#modal:not(.hidden) .sv-val'), 60000);
  const t0 = Date.now();
  await p.tap('#modal .sv-djur');
  ok(await waitFor(p, () => !!document.querySelector('#modal:not(.hidden) .sv-djurlista'), 15000), 'telefon (de): djuraffären visar djuren');
  ok(await synligt(p, '#modal .sv-art'), 'telefon (de): alla sex djur syns utan att rulla');
  await sleep(700);
  await p.screenshot({ path: `${SHOTS}/forsta-djur-telefon-de.png` });
  await p.tap('#modal .sv-art[data-sp="hund"]');
  ok(await waitFor(p, () => /Hunde/.test(document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || ''), 8000), 'telefon (de): adoptionsrutan för hundar');
  await D(p, () => [...document.querySelectorAll('#modal .dlg-foot button')].find((b) => !b.disabled && /Adopt/i.test(b.textContent))?.click());
  ok(await waitFor(p, () => window.SF?.sceneName === 'petaffar' && /🎉/.test(document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || ''), 6000), 'telefon (de): första djuret adopterat');
  const sek = (Date.now() - t0) / 1000;
  ok(sek < 30, `telefon (de): första vinsten på ${sek.toFixed(1)} s`);
  await p.screenshot({ path: `${SHOTS}/forsta-vinst-telefon-de.png` });
  await ctx.close();
}

// ---------------------------------------------------------------- 6: robotar utan ?startval: det gamla flödet
{
  const { p, ctx } = await sida({ viewport: { width: 1280, height: 720 } }, 'nomenu&lang=sv');
  ok(await waitFor(p, () => !!document.querySelector('.dlg-steg'), 60000), 'utan ?startval: figurskaparen direkt, som förut');
  ok(!(await D(p, () => !!document.querySelector('.sv-val'))), 'utan ?startval: ingen första ruta');
  await ctx.close();
}

ok(!errs.length, `inga fel i konsolen${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
