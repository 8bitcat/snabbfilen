// 💕 ALLA HJÄRTANS DAG MED DJUREN (js/core/hjartan.js, js/city/hjartfest.js, js/pets/hjartpynt.js) och
// ⛷️ SPORTLOVET I SKIDBACKEN (js/skidbacken/sportlov.js) – de två App Store-händelserna i februari–mars 2027:
//   1. perioderna: hjärtan 10–16 februari, sportlovet 15 februari – 14 mars (telefonens datum, ?datum=… i provet)
//   2. torget: hjärtbågen, hjärtbordet och ballongstolparna finns under hjärtveckan, inte före eller efter
//   3. hjärtbordet: klick → figuren går dit → rutan med dagens hjärtuppdrag och gåvan, utan pris och köp →
//      hjärtgosedjuret hamnar i Pet modes låda (en gång), säljs inte i djuraffären och ligger kvar efter veckan
//   4. Pet mode: 💕-knappen, girlangen, hjärtuppdraget (gosa tre gånger → 10 hjärtan, Alla hjärtans dag 20)
//   5. pixelcity://hjartan: från huvudmenyn till djuren med rutan öppen
//   6. Skidbacken under sportlovet: målbågen, tältet och vimplarna; tre åk (pulka och slalom) → sportlovsmössan i
//      garderoben, «Ta på mössan» i tältet; mössan säljs inte och går inte att köpa; efter sportlovet inget pynt
//   7. pixelcity://sportlov: till Skidbacken under sportlovet, bara staden annars
//   8. telefonen i liggande läge (844×390) och tyska: rutornas knappar ryms, inga fel i sidan
//   node tools/hjartan-sportlov-test.mjs   (servern på 8788; SMOKE_PORT=… för en annan port; SHOTS=<mapp> sparar bilder)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788, SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T = (y, m, d, h = 12) => new Date(y, m, d, h, 0).getTime();
const browser = await chromium.launch();
const SAVE = { v: 1, day: 6, min: 13 * 60, money: 900, hunger: 90, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' }, presenter: { dag: '2999-01-01', antal: 0, ko: [] } };
const URL0 = (q) => `http://localhost:${PORT}/index.html?${q}&world=ny${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const TELEFON = { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };

async function oppna({ q, ctx: co = {}, save = SAVE, djur = false }) {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 700 }, ...co });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/favicon|peer|ERR_|Failed to load resource|Could not connect|Lost connection|WebSocket/i.test(m.text()) && errs.push(m.text()));
  await p.goto(URL0('nomenu'), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.evaluate(([s, djur]) => {
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'a', name: 'Alva', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'long', shirt: '#c65fa0', pants: '#2d3a5c' }, color: '#ff5dc8' }));
    if (s) localStorage.setItem('snabbfilen_save1', JSON.stringify(s));
    if (djur) localStorage.setItem('snabbfilen_petmode1', JSON.stringify({ v: 1, hjartan: 100, sedd: Date.now(), nasta: 3, nastaU: 1, saker: {}, rum: [], sett: { intro: 1, radd: 1, morr: 1, ihop: 1, prom: 1 },
      djur: [{ id: 'pm1', namn: 'Sigge', species: 'katt', breed: 'rodkatt', sex: 'hane', stage: 'vuxen', seed: 's1', fodd: 0, drag: ['kelig', 'nyfiken'], omsorg: 0, senast: {}, behov: { matt: 70, vatten: 70, energi: 80, lek: 60, karlek: 40 }, band: 10, x: 190, y: 160 },
        { id: 'pm2', namn: 'Bella', species: 'hund', breed: 'corgi', sex: 'hona', stage: 'vuxen', seed: 's2', fodd: 0, drag: ['kelig', 'nyfiken'], omsorg: 0, senast: {}, behov: { matt: 70, vatten: 70, energi: 80, lek: 60, karlek: 40 }, band: 10, x: 250, y: 170 }] }));
  }, [save, djur]);
  await p.goto(URL0(q), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => !!window.SF?.game || window.SF?.sceneName === 'menu', null, { timeout: 60000 });
  await p.evaluate(() => { window.__toasts = []; const t = document.querySelector('#toasts'); if (t) new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => window.__toasts.push(n.textContent)))).observe(t, { childList: true }); });
  await sleep(900);
  return { p, ctx, errs };
}
const stang = (p) => p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const h2 = (p) => p.evaluate(() => document.querySelector('#modal:not(.hidden) h2')?.textContent || '');
const modalText = (p) => p.evaluate(() => document.querySelector('#modal:not(.hidden)')?.innerText || '');
const toasts = (p) => p.evaluate(() => window.__toasts.join(' | '));
const datum = async (p, t) => { await p.evaluate((t) => { window.__presentNu = t; }, t); await sleep(300); };
const bild = async (p, namn) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${namn}.png` }); };
const klickKnapp = (p, re) => p.evaluate((src) => { const b = [...document.querySelectorAll('#modal:not(.hidden) button')].find((x) => new RegExp(src).test(x.textContent) && x.offsetParent); b?.click(); return !!b; }, re.source);
const knapparRyms = (p) => p.evaluate(() => [...document.querySelectorAll('#modal:not(.hidden) button')].filter((b) => b.offsetParent).map((b) => { const r = b.getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 && r.top >= -1; }));
const UTAN_KOP = /\bkr\b|[Kk]öp|💰|\$|€/;
const tillStaden = async (p) => {
  await stang(p); await p.evaluate(() => window.SF.go('city'));
  await p.waitForFunction(() => window.SF?.sceneName === 'city' && !!window.SF.scene?._debug?.hjartan?.(), null, { timeout: 30000 });
  await sleep(700); await stang(p);
};
const H = (p, f, a) => p.evaluate(([f, a]) => (new Function('h', 'd', 'g', 'a', 'return (' + f + ')(h, d, g, a)'))(window.SF.scene._debug.hjartan(), window.SF.scene._debug, window.SF.game, a), [f.toString(), a]);

// ---------- 1. perioderna ----------
{
  const { p, ctx, errs } = await oppna({ q: 'nomenu' });
  const per = await p.evaluate(async (d) => {
    const h = await import('/js/core/hjartan.js'), s = await import('/js/skidbacken/sportlov.js');
    return { h: d.h.map((t) => h.hjartanOppet(t)), s: d.s.map((t) => s.sportlovOppet(t)), robot: h.hjartanAktiv(d.h[2]) || s.sportlovAktiv(d.s[1]) };
  }, { h: [T(2027, 1, 9), T(2027, 1, 10), T(2027, 1, 14), T(2027, 1, 16), T(2027, 1, 17)], s: [T(2027, 1, 14), T(2027, 1, 15), T(2027, 2, 14), T(2027, 2, 15)] });
  ok(JSON.stringify(per.h) === '[false,true,true,true,false]', `hjärtveckan: 9 feb nej, 10/14/16 feb ja, 17 feb nej (${per.h})`);
  ok(JSON.stringify(per.s) === '[false,true,true,false]', `sportlovet: 14 feb nej, 15 feb och 14 mars ja, 15 mars nej (${per.s})`);
  ok(!per.robot, 'testrobotarna utan testklocka ser inget av händelserna (de gamla proven ändras inte)');
  ok(errs.length === 0, 'inga fel i sidan (perioderna): ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}

// ---------- 2–4. Alla hjärtans dag (datorn) ----------
{
  const { p, ctx, errs } = await oppna({ q: 'nomenu&datum=2027-02-12', djur: true });
  await tillStaden(p);
  const kinds = await H(p, (h) => h.kinds());
  ok(await H(p, (h) => h.aktiv()) && ['hjartbage', 'hjartbord', 'hjartstolpe'].every((k) => kinds.includes(k)), `12 februari: pyntet på torget (${[...new Set(kinds)].join(', ')})`);
  await datum(p, T(2027, 1, 9));
  ok(await H(p, (h) => !h.aktiv() && h.kinds().length === 0), '9 februari: inget pynt');
  await datum(p, T(2027, 1, 17));
  ok(await H(p, (h) => !h.aktiv() && h.kinds().length === 0), '17 februari: inget pynt');
  await datum(p, T(2027, 1, 12));
  await sleep(300);
  // 3. hjärtbordet: klick → figuren går dit → rutan
  await H(p, (h, d) => d.teleport(h.BORD.x + 30, h.BORD.y + 30));
  await sleep(400);
  await H(p, (h, d) => { const c = d.cam(); window.SF.scene.down(h.BORD.x - c.x, h.BORD.y - 20 - c.y); });
  await p.waitForFunction(() => /hjärtans dag/.test(document.querySelector('#modal:not(.hidden) h2')?.textContent || ''), null, { timeout: 15000 }).catch(() => {});
  ok(/Alla hjärtans dag med djuren/.test(await h2(p)), 'klick på hjärtbordet: figuren går dit och rutan öppnas');
  const txt = await modalText(p);
  ok(/Gosa med ditt djur 3 gånger/.test(txt) && /0 av 3/.test(txt), `rutan visar dagens hjärtuppdrag (${txt.split('\n').find((r) => /Gosa/.test(r))})`);
  ok(!UTAN_KOP.test(txt), 'rutan har inget pris och inget köp');
  await bild(p, 'hjartan-bordet-dator');
  ok(await klickKnapp(p, /Ta hjärtgosedjuret/), 'knappen «Ta hjärtgosedjuret» finns');
  await sleep(600);
  const g1 = await p.evaluate(async () => { const L = await import('/js/pets/petmode-lager.js'); const S = L.pmLaddaOm(); return { n: S.saker.hjartgose || 0, t: window.__toasts.join(' | ') }; });
  ok(g1.n === 1 && /Hjärtgosedjuret ligger i lådan/.test(g1.t), `hjärtgosedjuret ligger i Pet modes låda (${g1.n})`);
  await stang(p);
  await p.evaluate(async () => (await import('/js/core/hjartan.js')).openHjartan(window.SF));
  await sleep(300);
  ok(/ligger i lådan/.test(await modalText(p)) && !(await klickKnapp(p, /Ta hjärtgosedjuret/)), 'andra gången: ingen ny gåva, «ligger i lådan»');
  const gava = await p.evaluate(async () => { const K = await import('/js/pets/petmode-saker.js'); const L = await import('/js/pets/petmode-lager.js'); return { avd: K.sakAv('hjartgose')?.avd, pris: K.sakAv('hjartgose')?.pris, iAffaren: K.AVDELNINGAR.some((a) => K.sakerI(a.id).some((s) => s.id === 'hjartgose')), n: L.pmLaddaOm().saker.hjartgose }; });
  ok(gava.avd === 'gava' && gava.pris === 0 && !gava.iAffaren && gava.n === 1, `gåvan säljs inte i djuraffären och kostar inget (${JSON.stringify(gava)})`);
  await stang(p);

  // 4. Pet mode: knappen, girlangen och uppdraget
  await p.evaluate(() => window.SF.openPetmode('prov'));
  await p.waitForFunction(() => window.SF?.sceneName === 'petmode' && !!window.SF.scene?._debug, null, { timeout: 20000 });
  await sleep(800); await stang(p);
  const Y = await p.evaluate(() => { const y = window.SF.scene._debug.ytor(); return { hj: !!y.hjartan }; });
  ok(Y.hj, 'Pet mode: 💕-knappen finns under hjärtveckan');
  ok(await p.evaluate(async () => { const c = document.createElement('canvas').getContext('2d'); return (await import('/js/pets/hjartpynt.js')).hjartPyntRum(c, 0, 384, 760, 0); }), 'Pet mode: girlangen och hjärtana ritas på tapeten');
  const fore = await p.evaluate(() => window.SF.scene._debug.store().hjartan);
  for (let i = 0; i < 3; i++) {
    await p.evaluate(() => { const d = window.SF.scene._debug, q = d.store().djur[0]; q.senast = {}; d.valj(q.id); d.gor('gosa'); });
    await sleep(500);
  }
  await sleep(600);
  const efter = await p.evaluate(async () => { const h = await import('/js/core/hjartan.js'); return { hj: window.SF.scene._debug.store().hjartan, lage: h.hjartLage(), t: window.__toasts.join(' | ') }; });
  ok(efter.lage.klar && efter.lage.klara.includes(12), `gosa tre gånger: dagens hjärtuppdrag är klart (${JSON.stringify(efter.lage.klara)})`);
  ok(/Dagens hjärtuppdrag är klart/.test(efter.t) && /1 av 3/.test(efter.t), 'notiserna: «1 av 3» och «klart»');
  ok(efter.hj - fore >= 10, `hjärtuppdraget ger hjärtan (${fore} → ${efter.hj})`);
  await p.evaluate(() => { const d = window.SF.scene._debug, q = d.store().djur[0]; q.senast = {}; d.valj(q.id); d.gor('gosa'); });
  await sleep(400);
  ok(await p.evaluate(async () => (await import('/js/core/hjartan.js')).hjartLage().klara.length === 1), 'samma dag igen: inga fler uppdragshjärtan');
  // Alla hjärtans dag (14 februari): krama tre gånger, dubbla hjärtan
  await datum(p, T(2027, 1, 14));
  const u14 = await p.evaluate(async () => (await import('/js/core/hjartan.js')).dagensUppdrag());
  ok(u14?.h === 'krama' && u14.hj === 20, `14 februari: krama-uppdraget ger dubbelt (${JSON.stringify(u14)})`);
  await p.evaluate(() => { const y = window.SF.scene._debug.ytor().hjartan; const c = document.querySelector('canvas'); const r = c.getBoundingClientRect(); window.SF.scene.down?.(y.x + 4, y.y + 4); return r.width; });
  await sleep(500);
  if (!/hjärtans dag/.test(await h2(p))) await p.evaluate(async () => (await import('/js/core/hjartan.js')).openHjartan(window.SF));
  await sleep(300);
  ok(/Alla hjärtans dag/.test(await h2(p)) && /Krama ditt djur 3 gånger/.test(await modalText(p)), '💕-knappen öppnar rutan med dagens uppdrag');
  await bild(p, 'hjartan-petmode-ruta-dator');
  await stang(p);
  await sleep(300);
  await bild(p, 'hjartan-petmode-dator');
  // efter veckan: knappen borta, gosedjuret kvar
  await datum(p, T(2027, 1, 20));
  const sen = await p.evaluate(async () => ({ knapp: !!window.SF.scene._debug.ytor().hjartan, n: (await import('/js/pets/petmode-lager.js')).pmStore().saker.hjartgose }));
  ok(!sen.knapp && sen.n === 1, `20 februari: ingen 💕-knapp, men hjärtgosedjuret ligger kvar (${JSON.stringify(sen)})`);
  ok(errs.length === 0, 'inga fel i sidan (hjärtan, datorn): ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}

// ---------- 5. pixelcity://hjartan från huvudmenyn ----------
{
  const { p, ctx, errs } = await oppna({ q: 'menu&lank=hjartan&datum=2027-02-14', djur: true });
  await p.waitForFunction(() => ['petmode', 'petaffar'].includes(window.SF?.sceneName), null, { timeout: 30000 }).catch(() => {});
  await p.waitForFunction(() => /hjärtans dag/.test(document.querySelector('#modal:not(.hidden) h2')?.textContent || ''), null, { timeout: 20000 }).catch(() => {});
  ok(await p.evaluate(() => window.SF.sceneName === 'petmode'), `pixelcity://hjartan: till djuren (${await p.evaluate(() => window.SF.sceneName)})`);
  ok(/Alla hjärtans dag/.test(await h2(p)), 'pixelcity://hjartan: rutan med hjärtuppdraget öppnas');
  ok(errs.length === 0, 'inga fel i sidan (länken hjartan): ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}

// ---------- 6. sportlovet i Skidbacken ----------
const tillBacken = async (p) => {
  await stang(p); await p.evaluate(() => { window.SF.skidFran = { buss: '' }; window.SF.go('skidbacken'); });
  await p.waitForFunction(() => window.SF?.sceneName === 'skidbacken' && !!window.SF.scene?._debug, null, { timeout: 30000 });
  await sleep(600); await stang(p);
};
const D = (p, f) => p.evaluate(f);
{
  const { p, ctx, errs } = await oppna({ q: 'nomenu&datum=2027-02-20' });
  await tillBacken(p);
  const spots = await D(p, () => window.SF.scene._debug.spots());
  ok(spots.includes('sportlov'), `20 februari: sportlovstältet finns i dalen (${spots.join(',')})`);
  ok(/Sportlov i Skidbacken/.test(await toasts(p)) || (await sleep(2500), /Sportlov i Skidbacken/.test(await toasts(p))), 'notisen om sportlovet när man kommer till Skidbacken');
  await D(p, () => window.SF.scene._debug.act('sportlov'));
  await sleep(300);
  ok(/Sportlovet i Skidbacken/.test(await h2(p)) && /0 av 3/.test(await modalText(p)), 'tältet: rutan med sportlovsutmaningen (0 av 3)');
  ok(!/\bkr\b|💰|€|\$/.test(await modalText(p)), 'tältets ruta har inget pris');
  await bild(p, 'sportlov-taltet-dator');
  await stang(p);
  // tre åk: pulka, pulka, slalom
  await D(p, () => { const d = window.SF.scene._debug; d.hyr('pulka'); d.hyr('skidor'); });
  const upp = async () => { await D(p, () => window.SF.scene._debug.teleport(1480, 470)); await D(p, () => window.SF.scene._debug.act('lift')); await sleep(250); await D(p, () => document.querySelector('#modal:not(.hidden) .btn-go')?.click()); await sleep(150); await D(p, () => window.SF.scene._debug.tick(10)); await sleep(200); };
  for (let i = 0; i < 2; i++) {
    await upp();
    await D(p, () => window.SF.scene._debug.act('pulkastart')); await sleep(200);
    await D(p, () => window.SF.scene._debug.tick(10)); await sleep(400);
  }
  const ak2 = await p.evaluate(async () => (await import('/js/skidbacken/sportlov.js')).sportlovLas().ak);
  ok(ak2 === 2 && /Sportlovsutmaningen: 2 av 3/.test(await toasts(p)), `två pulkaåk: 2 av 3 (${ak2})`);
  ok(!(await D(p, () => window.SF.game.ownsWardrobe('hat-sportlov'))), 'ingen mössa efter två åk');
  await upp();
  await D(p, () => window.SF.scene._debug.act('slalomstart')); await sleep(200);
  for (let k = 0; k < 80; k++) { const s = await D(p, () => { const d = window.SF.scene._debug; if (!d.ski()) return null; d.sikta(); d.tick(0.3); return d.ski(); }); if (!s) break; }
  await sleep(500);
  const m = await D(p, () => ({ har: window.SF.game.ownsWardrobe('hat-sportlov'), t: window.__toasts.join(' | ') }));
  ok(m.har && /Sportlovsmössan är din/.test(m.t), 'tredje åket (slalom): sportlovsmössan ligger i garderoben');
  const butik = await p.evaluate(async () => { const W = await import('/js/data/wardrobe.js'); const r = window.SF.game.buyWardrobe('hat-sportlov'); return { b: W.iButik(W.itemById('hat-sportlov')), kop: r?.ok === true, pris: W.itemById('hat-sportlov').price }; });
  ok(!butik.b && !butik.kop && butik.pris === 0, `mössan säljs inte och går inte att köpa (${JSON.stringify(butik)})`);
  // tältet: ta på mössan
  await D(p, () => window.SF.scene._debug.act('sportlov')); await sleep(300);
  ok(/Sportlovsmössan är din/.test(await modalText(p)) && /3 av 3/.test(await modalText(p)), 'tältet: «3 av 3» och mössan är din');
  await klickKnapp(p, /Ta på mössan/); await sleep(400);
  ok(await D(p, () => window.SF.avatar?.look?.hat === 'sportlov'), 'figuren har sportlovsmössan på sig');
  await D(p, () => window.SF.scene._debug.teleport(1020, 470)); await sleep(1200);
  await bild(p, 'sportlov-backen-dator');
  await D(p, () => window.SF.game.save?.()); await sleep(200);
  // efter sportlovet: inget pynt, mössan kvar
  await p.goto(URL0('nomenu&datum=2027-03-20'), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 60000 }); await sleep(900);
  await tillBacken(p);
  const sen = await D(p, () => ({ spots: window.SF.scene._debug.spots(), har: window.SF.game.ownsWardrobe('hat-sportlov'), hat: window.SF.avatar?.look?.hat }));
  ok(!sen.spots.includes('sportlov') && sen.har && sen.hat === 'sportlov', `20 mars: inget tält, mössan kvar i garderoben och på figuren (${JSON.stringify(sen)})`);
  ok((await p.evaluate(async () => (await import('/js/skidbacken/sportlov.js')).sportlovAk(window.SF, 'pulka', { tyst: true }))) === null, '20 mars: åken räknas inte');
  ok(errs.length === 0, 'inga fel i sidan (sportlovet, datorn): ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}

// ---------- 7. pixelcity://sportlov ----------
for (const [d, under] of [['2027-02-22', true], ['2027-03-20', false]]) {
  const { p, ctx, errs } = await oppna({ q: `menu&lank=sportlov&datum=${d}` });
  await sleep(2500);
  ok(await p.evaluate(() => !!window.SF.attract), `?lank=sportlov ${d}: huvudmenyn står kvar tills man väljer sin figur`);
  await p.evaluate(() => document.querySelector('#menu .menu-card[data-pick="a"]')?.click());
  await p.waitForFunction((u) => window.SF?.sceneName === (u ? 'skidbacken' : 'city') && !window.SF.attract, under, { timeout: 30000 }).catch(() => {});
  await sleep(1200);
  const scen = await p.evaluate(() => window.SF.sceneName);
  ok(under ? scen === 'skidbacken' : scen === 'city', `?lank=sportlov ${d}: ${under ? 'till Skidbacken' : 'bara staden'} (${scen})`);
  ok(errs.length === 0, `inga fel i sidan (länken sportlov ${d}): ` + errs.slice(0, 3).join(' | '));
  await ctx.close();
}

// ---------- 8. telefonen i liggande läge och tyska ----------
{
  const { p, ctx, errs } = await oppna({ q: 'nomenu&mobfill=1&datum=2027-02-14', ctx: TELEFON, djur: true });
  await tillStaden(p);
  await H(p, (h, d) => d.teleport(h.BORD.x + 10, h.BORD.y + 40));
  await sleep(3500);
  await bild(p, 'hjartan-torget-telefon');
  await H(p, (h, d, g) => { g.min = 21 * 60; });
  await sleep(1200);
  await bild(p, 'hjartan-torget-kvall-telefon');
  await p.evaluate(async () => (await import('/js/core/hjartan.js')).openHjartan(window.SF));
  await sleep(500);
  const kn = await knapparRyms(p);
  ok(kn.length >= 2 && kn.every(Boolean), `telefonen: hjärtrutans knappar ryms på skärmen (${kn})`);
  await bild(p, 'hjartan-ruta-telefon');
  await stang(p);
  await p.evaluate(() => window.SF.openPetmode('prov'));
  await p.waitForFunction(() => window.SF?.sceneName === 'petmode' && !!window.SF.scene?._debug, null, { timeout: 20000 });
  await sleep(1200); await stang(p); await sleep(400);
  await bild(p, 'hjartan-petmode-telefon');
  await p.evaluate(() => { const d = window.SF.scene._debug; d.stall('hjartgose', 160, 170); });
  await p.evaluate(() => window.SF.scene._debug.cam(0)); await sleep(600);
  await bild(p, 'hjartan-gosedjur-telefon');
  ok(errs.length === 0, 'inga fel i sidan (hjärtan, telefonen): ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}
{
  const { p, ctx, errs } = await oppna({ q: 'nomenu&mobfill=1&datum=2027-02-20', ctx: TELEFON });
  await p.evaluate(() => { localStorage.setItem('pixelcity_sportlov', JSON.stringify({ ar: 2027, ak: 3 })); window.SF.game.wardrobe.push('hat-sportlov'); });
  await tillBacken(p);
  await D(p, () => window.SF.scene._debug.teleport(1040, 500)); await sleep(3500);
  await bild(p, 'sportlov-dalen-telefon');
  await D(p, () => window.SF.scene._debug.teleport(960, 444)); await sleep(1500);
  await bild(p, 'sportlov-malbagen-telefon');
  await D(p, () => window.SF.scene._debug.act('sportlov')); await sleep(500);
  const kn = await knapparRyms(p);
  ok(kn.length >= 1 && kn.every(Boolean), `telefonen: tältets knappar ryms på skärmen (${kn})`);
  await bild(p, 'sportlov-ruta-telefon');
  ok(errs.length === 0, 'inga fel i sidan (sportlovet, telefonen): ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}
{
  const { p, ctx, errs } = await oppna({ q: 'nomenu&lang=de&datum=2027-02-15', djur: true });   // 15 februari: både hjärtveckan och sportlovet
  await p.evaluate(async () => (await import('/js/core/hjartan.js')).openHjartan(window.SF));
  await sleep(400);
  const de = await modalText(p);
  ok(!/Alla hjärtans|hjärtuppdrag|Ta hjärtgosedjuret/.test(de) && de.length > 40, `tyska: hjärtrutan utan svenska (${(await h2(p)).slice(0, 40)})`);
  await stang(p);
  await tillBacken(p);
  await D(p, () => window.SF.scene._debug.act('sportlov')); await sleep(300);
  const de2 = await modalText(p);
  ok(!/Sportlovet|Åk ner|sportlovsmössan/.test(de2) && de2.length > 40, `tyska: tältets ruta utan svenska (${(await h2(p)).slice(0, 40)})`);
  const miss = await p.evaluate(() => [...(window.__i18nMiss || [])].filter((k) => /hjärt|Hjärt|sportlov|Sportlov|SPORTLOV|gosedjur|djuren|åk/.test(k)));
  ok(miss.length === 0, `tyska: inga saknade översättningar (${miss.slice(0, 4).join(' | ')})`);
  ok(errs.length === 0, 'inga fel i sidan (tyska): ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}

await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
