// 🐾 Djurets dag och sviten med frysskydd (apprapporten 17 dec, s2 + s3): js/pets/djurdag.js, js/core/svit.js,
// Pet mode (js/scenes/petmode.js), djuraffären (petaffar.js) och presentsviten (presenter.js).
//   1. reglerna utan webbläsare: frysskyddet (ett per vecka), om på 1 vid två missade dagar, firande 3/7/14/30,
//      gamla sparfiler
//   2. datorn på svenska: raden under djurets kort, rutan ⭐, promenaden (djuret följer med), leksaken i affären,
//      tankebubblan, alla tre → ⭐ 1 och konfetti; nästa dag med en missad dag: badet, frysskyddet och pokalen
//   3. sparfilen överlever en omladdning; morgonnotisen kl. 8 säger vad djuret önskar sig
//   4. telefonen (812×375, ?mobfill) på tyska: raden, rutan och pokalen
// Robotar ser det gamla läget utan ?djurdag (som ?petzoom). Kör: node tools/djurdag-test.mjs (SMOKE_PORT=8987)
// SHOTS=<mapp> sparar skärmbilderna där (annars tools/out/djurdag).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'module';
import * as SV from '../js/core/svit.js';
import * as PM from '../js/pets/petmode-sim.js';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || '8788';
const SHOTS = process.env.SHOTS || 'tools/out/djurdag';
fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- 1. reglerna
{
  ok(SV.veckaAv('2026-12-22') === '2026-12-21' && SV.veckaAv('2026-12-27') === '2026-12-21' && SV.veckaAv('2026-12-28') === '2026-12-28', 'veckan börjar på måndag (22 och 27 dec → 21 dec, 28 dec → ny vecka)');
  const s = { dagar: 0, senast: '' };
  ok(SV.svitSteg(s, '2026-12-21').dagar === 1 && SV.svitSteg(s, '2026-12-21') === null, 'första dagen: 1, samma dag igen räknas inte');
  SV.svitSteg(s, '2026-12-22');
  const r3 = SV.svitSteg(s, '2026-12-24');   // 23 dec missad
  ok(r3.dagar === 3 && r3.raddad === 1 && s.frys === 0 && r3.firande === 3, `en missad dag: frysskyddet räddar sviten (3 dagar, firande ${r3.firande}, skydd kvar ${s.frys})`);
  const r4 = SV.svitSteg(s, '2026-12-26');   // 25 dec missad, samma vecka – skyddet är slut
  ok(r4.dagar === 1 && r4.raddad === 0 && r4.borjadeOm, 'en till missad dag samma vecka: inget skydd kvar → om på 1');
  ok(SV.svitLever(s, '2026-12-27') && SV.frysKvar(s, '2026-12-28') === 1, 'en ny vecka: ett nytt frysskydd');
  const t = { dagar: 6, senast: '2026-12-22' };
  ok(SV.svitSteg(t, '2026-12-25').dagar === 1, 'två missade dagar på raken: om på 1 (ett skydd räcker till en dag)');
  const u = { dagar: 5, senast: '2026-12-22' };   // gammal sparfil: bara dagar och senast
  ok(SV.svitLever(u, '2026-12-24') && SV.svitNu(u, '2026-12-24') === 5 && SV.svitSteg(u, '2026-12-24').dagar === 6, 'gammal sparfil utan frysskydd: skyddet finns ändå (5 → 6 över en missad dag)');
  ok(SV.svitSteg({ dagar: 4, senast: '2026-12-22' }, '2026-12-20').dagar === 1, 'klockan bakåt: om på 1 (som förut)');
  const f = { dagar: 0, senast: '' }; const fir = [];
  for (let i = 0; i < 31; i++) { const d = new Date(Date.UTC(2027, 0, 1 + i)); const r = SV.svitSteg(f, d.toISOString().slice(0, 10)); if (r.firande) fir.push(r.firande); }
  ok(fir.join() === '3,7,14,30', `firande vid ${fir.join(', ')} dagar`);
  ok(!!PM.franText(JSON.stringify({ v: 1, hjartan: 5, djur: [], streak: { n: 4, dag: 20261220, bast: 4 } }), 0) && PM.streakNu(PM.franText(JSON.stringify({ v: 1, hjartan: 5, djur: [], streak: { n: 4, dag: 20261220, bast: 4 } }), 0), new Date(2026, 11, 22, 10).getTime()) === 4, 'Pet modes 🔥 svit: en missad dag (21 dec) nollar den inte längre');
}

// ---------------------------------------------------------------- 2. datorn
const T0 = new Date(2026, 11, 22, 9, 0).getTime();   // tisdag 22 december kl. 9
const b = await chromium.launch();
const errors = [];
async function start(ctxOpt, extra = '') {
  const ctx = await b.newContext(ctxOpt);
  const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript((T0) => { window.__presentNu = T0; window.__toasts = []; new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('toast') || n.classList?.contains('lapp')) window.__toasts.push(n.textContent); }).observe(document, { childList: true, subtree: true }); }, T0);
  await p.goto(`http://localhost:${PORT}/index.html?menu&djurdag&petzoom${extra}&world=dd${Date.now().toString(36)}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.evaluate(() => localStorage.clear());
  return { ctx, p };
}
const verktyg = (p) => ({
  dbg: (expr) => p.evaluate(`(() => { const d = window.SF.scene._debug, S = d.store(); return (${expr}); })()`),
  scen: (n) => p.waitForFunction((x) => window.SF?.sceneName === x && !!window.SF.scene?._debug, n, { timeout: 30000 }),
  knapp: (text) => p.evaluate((t) => { const el = [...document.querySelectorAll('#modal button')].find((q) => q.textContent.includes(t) && !q.disabled); if (el) el.click(); return !!el; }, text),
  stang: () => p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; }),
  tryck: (r) => p.evaluate((r) => { const x = r.x + r.w / 2, y = r.y + r.h / 2; window.SF.scene.down(x, y); window.SF.scene.up(x, y); }, r),
});
const bild = async (p, namn) => { const f = path.join(SHOTS, `djurdag-${namn}.png`); await p.screenshot({ path: f }); return f; };

{
  const { ctx, p } = await start({ viewport: { width: 1266, height: 585 } });
  const { dbg, scen, knapp, stang, tryck } = verktyg(p);
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 }); await p.waitForFunction(() => !!document.querySelector('#menu [data-petmode]'), null, { timeout: 90000 });
  await p.click('#menu [data-petmode]'); await scen('petaffar'); await p.waitForTimeout(300);
  await dbg("d.tryckArt('hund')"); await p.waitForTimeout(200);
  await p.fill('#modal [data-namn]', 'Bamse'); await knapp('Adoptera'); await p.waitForTimeout(200);
  await knapp('Gå hem'); await scen('petmode'); await p.waitForTimeout(400); await knapp('Jag förstår'); await p.waitForTimeout(2500);
  const pid = await dbg('S.djur[0].id');
  let D = await dbg('d.djurdag()');
  ok(D.lista.join() === 'promenad,leksak,onskan' && D.dag === '2026-12-22' && !D.klara.length, `dag 1 utan bad: en promenad, en ny leksak och det i tankebubblan (${D.lista.join(', ')})`);
  const Y = await dbg('d.ytor()');
  ok(!!Y.dag && Y.dag.y >= Y.kort.y + Y.kort.h, `raden med önskningarna ligger under djurets kort (${JSON.stringify(Y.dag)})`);
  await bild(p, '1-raden');
  await tryck(Y.dag); await p.waitForTimeout(300);
  const ruta = await p.evaluate(() => ({ h2: document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent, rader: [...document.querySelectorAll('#modal .dd-rad')].map((r) => r.dataset.onskan), txt: document.querySelector('#modal .dlg-body')?.innerText || '' }));
  ok(ruta.h2 === '🐾 Djurets dag' && ruta.rader.join() === 'promenad,leksak,onskan' && /Bamse har tre önskningar i dag/.test(ruta.txt) && /Frysskydd: 1/.test(ruta.txt), `ett tryck på raden öppnar rutan «🐾 Djurets dag» med tre önskningar och frysskyddet`);
  ok(!/köp för|kr\b|erbjudande/i.test(ruta.txt), 'rutan har inget köp och inget erbjudande');
  await bild(p, '2-rutan');
  await stang();

  // 🦮 promenaden: djuret följer med när figuren går
  const hj0 = await dbg('S.hjartan');
  let kvar = 24, foljde = false;
  while (kvar-- > 0 && !(await dbg('d.djurdag().klara.includes("promenad")'))) {
    const pos = await dbg(`(() => { const z = d.zoom(), j = d.jag(), tx = j.x > 330 ? j.x - 90 : j.x + 90; return { x: (tx - z.cam) * z.Z, y: (172 - z.camY) * z.Z }; })()`);
    await p.evaluate(({ x, y }) => { window.SF.scene.down(x, y); window.SF.scene.up(x, y); }, pos);
    await p.waitForTimeout(500);
    if (await dbg(`!!d.rt('${pid}').vid?.prom || d.rt('${pid}').tx != null`)) foljde = true;
    await p.waitForTimeout(900);
  }
  D = await dbg('d.djurdag()');
  ok(foljde && D.klara.includes('promenad') && D.prom >= 260, `promenaden: Bamse följer figuren genom rummet (${Math.round(D.prom)} punkter) och önskan är uppfylld`);
  ok((await dbg('S.hjartan')) >= hj0 + 5, `promenaden gav 5 hjärtan (${hj0} → ${await dbg('S.hjartan')})`);
  ok(await p.evaluate(() => window.__toasts.some((t) => /Önskan uppfylld: En promenad/.test(t))), 'lappen «✨ Önskan uppfylld: En promenad! …»');
  await bild(p, '3-promenaden');

  // 🧸 en ny leksak i djuraffären
  await p.evaluate(() => window.SF.go('petaffar')); await scen('petaffar'); await p.waitForTimeout(300);
  await dbg("d.tryckSak('hjul')"); await p.waitForTimeout(200); await knapp('Köp för'); await p.waitForTimeout(300); await stang();
  await p.evaluate(() => window.SF.go('petmode')); await scen('petmode'); await p.waitForTimeout(300);
  D = await dbg('d.djurdag()');
  ok(D.klara.includes('leksak') && D.klara.length === 2, 'springhjulet från djuraffären uppfyller «En ny leksak»');

  // 💭 det i tankebubblan → alla tre: ⭐ 1 och konfetti utan pokal
  await dbg(`(() => { const q = S.djur[0]; q.behov = { matt: 20, vatten: 90, energi: 90, lek: 90, karlek: 90 }; q.senast = {}; return 1; })()`);
  const hj1 = await dbg('S.hjartan');
  await dbg("d.gor('mata')"); await p.waitForTimeout(900);
  D = await dbg('d.djurdag()');
  const fira1 = await p.evaluate(() => { const e = document.querySelector('.svit-fira'); return e ? { pokal: e.dataset.pokal, txt: e.innerText } : null; });
  ok(D.klara.length === 3 && D.alla && D.svit.dagar === 1 && D.svit.senast === '2026-12-22', `mata ett hungrigt djur uppfyller tankebubblan: alla tre klara, ⭐ önskesviten är 1 (${JSON.stringify(D.svit)})`);
  ok((await dbg('S.hjartan')) - hj1 >= 5 + 15, `sista önskan + alla tre: minst 20 hjärtan till (${hj1} → ${await dbg('S.hjartan')})`);
  ok(fira1 && fira1.pokal === '0' && /Djurets dag är klar/.test(fira1.txt) && /önskesvit har börjat/.test(fira1.txt), `konfetti: «🐾 Djurets dag är klar!» (ingen pokal på dag 1): ${fira1?.txt?.replace(/\s+/g, ' ')}`);
  ok(await p.evaluate(() => getComputedStyle(document.querySelector('.svit-fira')).pointerEvents === 'none'), 'firandet släpper igenom trycken (inget att trycka bort)');
  await p.waitForTimeout(200); await bild(p, '4-alla-tre');
  await p.waitForTimeout(3500);
  ok(!(await p.evaluate(() => !!document.querySelector('.svit-fira'))), 'firandet försvinner av sig självt');

  // nästa dag efter en missad dag: badet, frysskyddet och pokalen vid 3 dagar
  const u = await dbg("d.stall('pool', 300, 176)?.u");
  ok(u > 0, 'en plaskdamm står i rummet');
  await dbg("(() => { const M = d.min(); M.onskesvit = { dagar: 2, senast: '2026-12-22', bast: 2 }; return 1; })()");   // (låtsas att sviten var 2 dagar den 22 dec)
  await p.evaluate((t) => { window.__presentNu = t; }, T0 + 2 * 86400000);   // torsdag 24 dec: 23 dec missades
  D = await dbg('d.djurdag()');
  ok(D.dag === '2026-12-24' && D.lista.join() === 'promenad,leksak,bad' && !D.klara.length, `ny dag med en plaskdamm hemma: en promenad, en ny leksak och ett bad (${D.lista.join(', ')})`);
  await p.evaluate(async () => { const m = await import('/js/pets/djurdag.js'); m.djurdagGjort('promenad', { tyst: true }); m.djurdagGjort('leksak', { tyst: true }); });
  await p.evaluate(() => document.querySelectorAll('.svit-fira').forEach((e) => e.remove()));
  ok(await dbg(`d.bada('${pid}', ${u})`), 'välj Bamse och tryck på plaskdammen: Bamse går dit');
  const badat = await p.waitForFunction(() => window.SF.scene._debug.djurdag().klara.includes('bad'), null, { timeout: 15000 }).then(() => true, () => false);
  D = await dbg('d.djurdag()');
  ok(badat && D.alla, 'Bamse badar i plaskdammen: «Ett bad» är uppfyllt och dagens tre är klara');
  ok(D.svit.dagar === 3 && D.svit.raddad === '2026-12-24' && D.svit.frys === 0, `frysskyddet räddade önskesviten över 23 dec: ⭐ 3 dagar (${JSON.stringify(D.svit)})`);
  await p.waitForTimeout(800);
  const fira3 = await p.evaluate(() => { const e = document.querySelector('.svit-fira'); return e ? { pokal: e.dataset.pokal, dagar: e.dataset.dagar, txt: e.innerText, bild: !!e.querySelector('canvas.svit-pokal') } : null; });
  ok(fira3 && fira3.pokal === '1' && fira3.dagar === '3' && fira3.bild && /3 dagar i rad med alla önskningar/.test(fira3.txt) && /Nästa pokal vid 7 dagar/.test(fira3.txt), `3 dagar: konfetti och pixelpokalen (${fira3?.txt?.replace(/\s+/g, ' ')})`);
  await bild(p, '5-pokal-3-dagar');
  await p.waitForTimeout(3600);
  ok(await p.evaluate(() => window.__toasts.some((t) => /Frysskyddet räddade din önskesvit/.test(t))), 'lappen «🧊 Frysskyddet räddade din önskesvit!»');
  await tryck(await dbg('d.ytor().dag')); await p.waitForTimeout(300);
  const ruta2 = await p.evaluate(() => document.querySelector('#modal .dlg-body')?.innerText || '');
  ok(/Alla tre är uppfyllda/.test(ruta2) && /Önskesvit: 3 dagar i rad/.test(ruta2) && /räddade din svit i dag/.test(ruta2) && /Veckans frysskydd är använt/.test(ruta2), 'rutan: alla tre klara, ⭐ 3 dagar, frysskyddet räddade sviten och är använt den här veckan');
  await bild(p, '6-rutan-klar');
  await stang();

  // 3. sparfilen och notisen
  await p.evaluate(() => window.SF.go('petaffar')); await scen('petaffar'); await p.waitForTimeout(200);   // (lämna hemmet → sparas)
  const sparat = await p.evaluate(() => JSON.parse(localStorage.getItem('snabbfilen_petmode1')));
  ok(sparat.dagens?.dag === '2026-12-24' && sparat.dagens.klara.length === 3 && sparat.onskesvit?.dagar === 3 && sparat.onskesvit.frys === 0 && sparat.onskesvit.frysV === '2026-12-21', 'sparfilen har dagens önskningar och önskesviten med frysskyddet');
  const laddat = await p.evaluate(async () => { const L = await import('/js/pets/petmode-lager.js'); const S = L.pmLaddaOm(); return { dagens: S.dagens, svit: S.onskesvit }; });
  ok(laddat.dagens?.klara?.length === 3 && laddat.svit?.dagar === 3 && laddat.svit.raddad === '2026-12-24', 'och läses tillbaka efter en omstart');
  const notis = await p.evaluate(async (t) => { const m = await import('/js/pets/petmode-notiser.js'); return m.djurNotiser(new Date(t)).filter((n) => n.id === 155).map((n) => ({ body: n.body, kl: new Date(n.schedule.at).getHours(), dag: new Date(n.schedule.at).getDate() })); }, T0 + 2 * 86400000 + 10 * 3600000);
  ok(notis.length === 1 && notis[0].kl === 8 && notis[0].dag === 25 && /Bamse har tre önskningar i dag: en promenad, en ny leksak, ett bad/.test(notis[0].body), `morgonnotisen kl. 8: ${notis[0]?.body}`);
  await ctx.close();
}

// ---------------------------------------------------------------- 4. telefonen på tyska
{
  const { ctx, p } = await start({ viewport: { width: 812, height: 375 }, screen: { width: 812, height: 375 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, '&lang=de&mobfill=1');
  const { dbg, scen, stang, tryck } = verktyg(p);
  // ett hem med en hund och en plaskdamm (sparfilen skrivs direkt)
  await p.evaluate((T0) => {
    localStorage.setItem('snabbfilen_lang', 'de');
    localStorage.setItem('snabbfilen_petmode1', JSON.stringify({ v: 1, hjartan: 60, sedd: T0, nasta: 2, nastaU: 2, sett: { intro: 1 }, saker: {}, rum: [{ u: 1, id: 'pool', x: 330, y: 178 }],
      djur: [{ id: 'pm1', namn: 'Bamse', species: 'hund', breed: 'golden', sex: 'hane', stage: 'ung', seed: 'bamse', fodd: T0, drag: ['kelig', 'busig'], behov: { matt: 80, vatten: 80, energi: 80, lek: 80, karlek: 80 }, band: 120, omsorg: 120, senast: {}, x: 250, y: 170 }],
      onskesvit: { dagar: 6, senast: '2026-12-21', bast: 6 } }));
  }, T0);
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 }); await p.waitForFunction(() => !!document.querySelector('#menu [data-petmode]'), null, { timeout: 90000 });
  await p.click('#menu [data-petmode]'); await scen('petmode'); await p.waitForTimeout(1500);
  const D = await dbg('d.djurdag()');
  ok(D.lista.join() === 'promenad,leksak,bad', `telefonen: hunden med plaskdamm önskar promenad, leksak och bad (${D.lista.join(', ')})`);
  await bild(p, '7-telefon-de');
  await tryck(await dbg('d.ytor().dag')); await p.waitForTimeout(400);
  const ruta = await p.evaluate(() => ({ h2: document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent, txt: document.querySelector('#modal .dlg-body')?.innerText || '', ryms: (() => { const d = document.querySelector('#modal .dlg'), r = d?.getBoundingClientRect(); return !!r && r.right <= innerWidth + 1 && r.left >= -1; })() }));
  ok(ruta.h2 === '🐾 Der Tag des Tieres' && /Bamse hat heute drei Wünsche/.test(ruta.txt) && /Ein Spaziergang/.test(ruta.txt) && /Wunschserie: 6 Tage in Folge/.test(ruta.txt) && ruta.ryms, `rutan på tyska ryms på telefonen: ${ruta.h2}`);
  await bild(p, '8-telefon-rutan-de');
  await stang();
  await p.evaluate(async () => { const m = await import('/js/pets/djurdag.js'); m.djurdagGjort('promenad', { tyst: true }); m.djurdagGjort('leksak', { tyst: true }); });
  await dbg("d.bada('pm1', 1)");
  await p.waitForFunction(() => !!document.querySelector('.svit-fira'), null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(700);
  const fira = await p.evaluate(() => { const e = document.querySelector('.svit-fira'); return e ? { pokal: e.dataset.pokal, txt: e.innerText } : null; });
  ok(fira?.pokal === '1' && /7 Tage in Folge mit allen Wünschen/.test(fira.txt) && /Nächster Pokal bei 14 Tagen/.test(fira.txt), `7 dagar på tyska: silverpokalen (${fira?.txt?.replace(/\s+/g, ' ')})`);
  await bild(p, '9-telefon-pokal-de');
  await ctx.close();
}

await b.close();
ok(!errors.length, `inga fel i sidan${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
console.log(fails ? `\n✗ ${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
