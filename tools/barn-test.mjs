// 👶 BARN I HUSET (apprapportens del s7): js/core/barn.js (reglerna), barnapp.js (Familjecentralen, barnets ruta,
// önskningarna), barn-rum.js (barnet hemma), barn-art.js (vaggan, skolan, ikonen), room.js, mobilen.js och game.js.
//   1. reglerna utan webbläsare: stegen efter speldagar, skolan på vardagar 8–15, sömnen, önskningarna per steg
//      (läxan på vardagar), gamla sparfiler och skräp i sparfilen
//   2. husvagnen: Familjecentralen ber en flytta till ett hem med plats först (ingen Adoptera-knapp)
//   3. Lägenheten: appen 👶 Familj → Adoptera → namn, frisyr och tröja → bebisen ligger i vaggan hemma, sparad
//   4. bebisens önskningar: knapparna i rutan (tar tid på klockan) och promenaden i parken → lycka
//   5. barnet: «har vuxit», i Pixelskolan kl 10 (syns inte, bilden på skolan), hem kl 15 genom dörren och berättar;
//      läxhjälpen, en ny leksak och djuren i Tassbacken → alla klara, lyckan har ett tak; tryck på barnet → rutan
//   6. tonåringen (smal figur), sover på natten, sparfilen överlever en omladdning
//   7. telefonen liggande (844×390): skärmbilder av mobilen, Familjecentralen, adoptionen, rummet och rutan
// Kör: node tools/barn-test.mjs (SMOKE_PORT=8843) · SHOTS=<mapp> sparar bilderna där (annars tools/out/rapport-s7-barn)
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'module';
import * as B from '../js/core/barn.js';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || '8788';
const SHOTS = process.env.SHOTS || 'tools/out/rapport-s7-barn';
fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- 1. reglerna
{
  const b = B.nyttBarn({ namn: 'Mio', look: { skin: '#c68a5c', hair: '#1d1714', style: 'afro', shirt: '#d9433b' } }, 10);
  ok(b.fodd === 10 && b.steg === 'bebis' && b.look.style === 'afro', 'ett nytt barn kommer hem som bebis');
  ok(B.stegAv(b, 14) === 'bebis' && B.stegAv(b, 15) === 'barn' && B.stegAv(b, 29) === 'barn' && B.stegAv(b, 30) === 'tonaring', 'bebis i 5 dagar, barn till dag 20, sedan tonåring');
  ok(B.dagarTillNasta(b, 12) === 3 && B.dagarTillNasta(b, 15) === 15 && B.dagarTillNasta(b, 40) === null, 'dagar kvar till nästa steg');
  ok(B.vardag(1) && B.vardag(5) && !B.vardag(6) && !B.vardag(7) && B.vardag(8), 'dag 1–5 vardag, 6–7 helg');
  ok(!B.iSkolan(b, 11, 600), 'bebisen går inte i skolan');
  ok(B.iSkolan(b, 15, 8 * 60) && B.iSkolan(b, 15, 14 * 60 + 59) && !B.iSkolan(b, 15, 15 * 60) && !B.iSkolan(b, 20, 600), 'barnet är i skolan vardagar 08–15, inte på helgen (dag 20 = söndag)');
  ok(B.sover(b, 15, 21 * 60) && B.sover(b, 15, 6 * 60) && !B.sover(b, 15, 20 * 60) && B.sover(b, 11, 20 * 60), 'barnet sover 21–07, bebisen från 20');
  ok(B.hemFranSkolan(b, 15, 15 * 60 + 5) && !B.hemFranSkolan(b, 20, 16 * 60) && !B.hemFranSkolan(b, 15, 14 * 60), 'hem från skolan efter 15 på en skoldag');
  const lb = B.valjOnskningar(b, 11), lv = B.valjOnskningar(b, 16), lh = B.valjOnskningar(b, 20), lt = B.valjOnskningar(b, 30);
  ok(lb.length === 2 && lb.every((x) => B.POOL.bebis.includes(x)), `bebisen: två önskningar (${lb})`);
  ok(lv.length === 3 && lv[0] === 'laxor' && new Set(lv).size === 3, `barnet en vardag: läxan + två till (${lv})`);
  ok(lh.length === 3 && !lh.includes('laxor'), `barnet på helgen: tre utan läxa (${lh})`);
  ok(lt.length === 2 && lt[0] === 'laxor' && B.POOL.tonaring.includes(lt[1]), `tonåringen en vardag: läxan + en till (${lt})`);
  ok(JSON.stringify(B.valjOnskningar(b, 16)) === JSON.stringify(lv), 'samma lista om spelet laddas om samma dag');
  const D = B.dagens(b, 16, 4);
  ok(D.leks === 4 && !B.markera(b, 'gosa', 16) && B.markera(b, lv[0], 16)?.alla === false && !B.markera(b, lv[0], 16), 'markera: bara dagens önskningar, en gång');
  B.markera(b, lv[1], 16); const r = B.markera(b, lv[2], 16);
  ok(r?.alla && b.glada === 3 && B.dagens(b, 17).klara.length === 0, 'alla tre → alla; nästa dag en ny lista');
  ok(!B.kanGoraHemma(b, 'laxor', 16, 14 * 60) && B.kanGoraHemma(b, 'laxor', 16, 16 * 60) && !B.kanGoraHemma(b, 'parken', 16, 16 * 60), 'läxan först efter skolan; parken görs inte i rutan');
  ok(B.cleanBarn(undefined) === null && B.cleanBarn({ namn: '' }) === null && B.cleanBarn('x') === null, 'gamla sparfiler och skräp: inget barn');
  const c = B.cleanBarn({ namn: '<b>Lisa</b> med ett alldeles för långt namn', look: { skin: 'red', style: 'tiara' }, fodd: -3, steg: 'vuxen', dag: { dag: 4, lista: ['laxor', 'hacka'], klara: ['x'] } });
  ok(c && c.namn.length <= 12 && !/[<>]/.test(c.namn) && c.look.skin === B.HUD[1] && c.look.style === 'short' && c.fodd === 1 && c.steg === 'bebis' && c.dag.lista.join() === 'laxor' && !c.dag.klara.length, `trasigt barn rensas (${c?.namn})`);
  ok(B.iPark(900, 400) && B.iPark(4300, 400) && !B.iPark(900, 200) && !B.iPark(2500, 400), 'parkerna: stadsparken och Villaparken, inte gatan');
  ok(B.harPlats('lagenhet') && B.harPlats('villa') && !B.harPlats('husvagn') && !B.harPlats('hoghus') && !B.harPlats('rum'), 'plats för barn: Lägenheten och större');
  const L1 = B.lookFor(b, 15), L2 = B.lookFor(b, 30);
  ok(L1.kid === true && L2.kid === false && L2.build === 4 && L1.skin === '#c68a5c', 'barnet ritas som liten figur, tonåringen som smal vuxen');
}

// ---------------------------------------------------------------- 2–6. datorn
const browser = await chromium.launch();
const errors = [];
const SAVE = (extra = {}) => ({ v: 1, day: 3, min: 16 * 60, money: 3000, hunger: 80, energy: 90, home: 'lagenhet', fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false, lycka: 50, mal: { rik: 'latt', lycka: 'latt', utb: 'latt', karr: 'latt' }, presenter: { dag: '2099-01-01-k', antal: 0, ko: [] }, ...extra });
async function start(save, { vp = { width: 1200, height: 760 }, mob = false } = {}) {
  const ctx = await browser.newContext({ viewport: vp, ...(mob ? { screen: vp, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : {}) });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load|ERR_/i.test(m.text()) && errors.push(m.text()));
  await p.addInitScript(() => { window.__toasts = []; new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('toast') || n.classList?.contains('lapp')) window.__toasts.push(n.textContent); }).observe(document, { childList: true, subtree: true }); });
  await p.goto(`http://localhost:${PORT}/index.html?nomenu${mob ? '&mobfill=1' : ''}&world=ba${Date.now().toString(36)}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.evaluate((s) => {
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'id-test', name: 'Kim', look: { skin: '#eec3a0', hair: '#6b4226', style: 'long', shirt: '#2aa39a', pants: '#2d3a5c' }, color: '#ffd23f' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify(s));
  }, save);
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => !!window.SF?.game && window.SF.sceneName === 'room' && !!window.SF.scene?._debug, null, { timeout: 60000 });
  await stang(p); await sleep(600);
  return { ctx, p };
}
const stang = (p) => p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const rubrik = (p) => p.evaluate(() => document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || '');
const text = (p) => p.evaluate(() => document.querySelector('#modal:not(.hidden)')?.innerText || '');
const knapp = (p, re) => p.evaluate((s) => { const b = [...document.querySelectorAll('#modal:not(.hidden) button')].find((x) => new RegExp(s).test(x.textContent) && !x.disabled); if (b) b.click(); return !!b; }, re.source);
const toasts = (p) => p.evaluate(() => window.__toasts.join(' | '));
const barn = (p) => p.evaluate(() => SF.scene._debug.barn());
const G = (p, fn, arg) => p.evaluate(fn, arg);
const oppnaFamilj = async (p) => { await stang(p); await p.click('#hud-mobil'); await sleep(350); await p.evaluate(() => document.querySelector('#mobilen [data-app="familj"]').click()); await sleep(400); };
// (rutorna fotograferas utan lapparna ovanpå: { utanLappar: true })
const bild = async (p, namn, { utanLappar = false } = {}) => { if (utanLappar) await p.evaluate(() => document.querySelectorAll('#toasts > *').forEach((x) => x.remove())); await p.screenshot({ path: path.join(SHOTS, `barn-${namn}.png`) }); };
async function until(fn, ms = 8000) { const end = Date.now() + ms; for (;;) { let v = false; try { v = await fn(); } catch { v = false; } if (v || Date.now() > end) return v; await sleep(200); } }
const tick = (p) => p.evaluate(async () => (await import('/js/core/barnapp.js')).barnTick());

try {
  // ---------- 2. husvagnen ----------
  {
    const { ctx, p } = await start(SAVE({ home: 'husvagn' }));
    await p.click('#hud-mobil'); await sleep(350);
    ok(await G(p, () => { const a = document.querySelector('#mobilen [data-app="familj"]'); return !!a && !!a.querySelector('img.pix-ik')?.getAttribute('src') && /Familj/.test(a.textContent); }), 'mobilen har appen 👶 Familj med en pixelikon');
    await p.evaluate(() => document.querySelector('#mobilen [data-app="familj"]').click()); await sleep(400);
    ok(/Familjecentralen/.test(await rubrik(p)), `appen öppnar Familjecentralen utan barn («${await rubrik(p)}»)`);
    ok(/eget hörn/.test(await text(p)) && /Husvagnen/.test(await text(p)) && !(await G(p, () => [...document.querySelectorAll('#modal button')].some((b) => /Adoptera/.test(b.textContent)))), 'i husvagnen: «ett eget hörn … flytta» och ingen Adoptera-knapp');
    ok(await G(p, () => [...document.querySelectorAll('#modal button')].some((b) => /Bostadsbyrån/.test(b.textContent))), 'knappen 🔑 Bostadsbyrån finns');
    ok(!/köp|kr\b|pris/i.test((await text(p)).replace(/kostar ingenting/i, '')), 'Familjecentralen säljer ingenting');
    await ctx.close();
  }

  // ---------- 3. adoptionen i Lägenheten ----------
  const { ctx, p } = await start(SAVE());
  await oppnaFamilj(p);
  ok(/Familjecentralen/.test(await rubrik(p)) && /Det kostar ingenting/.test(await text(p)) && !/eget hörn/.test(await text(p)), 'Lägenheten: Familjecentralen utan varning');
  ok(await knapp(p, /Adoptera ett barn/), '👶 Adoptera ett barn');
  await sleep(300);
  ok(/Adoptera/.test(await rubrik(p)) && (await G(p, () => document.querySelectorAll('#modal [data-bstil] canvas').length)) === B.FRISYR.length, 'adoptionsrutan: namn, hud, hår, frisyrer (med små huvuden) och tröja');
  ok(await G(p, () => !!document.querySelector('#modal [data-bvagga] canvas') && !!document.querySelector('#modal [data-bbarn] canvas')), 'förhandsbilden: vaggan och barnet');
  await G(p, () => { document.querySelector('#modal [data-bstil="ponytail"]').click(); document.querySelector('#modal [data-bfarg="shirt"][data-v="#d9433b"]').click(); document.querySelector('#modal [data-bfarg="skin"][data-v="#a06a43"]').click(); const i = document.querySelector('#modal [data-bnamn]'); i.value = 'Mio<script>'; });
  await bild(p, 'd-adoption');
  const ly0 = await G(p, () => SF.game.lycka);
  ok(await knapp(p, /Välkommen hem/), '💛 Välkommen hem!');
  await sleep(500);
  let b = await G(p, () => SF.game.barn);
  ok(b && b.namn === 'Mioscript' && b.look.style === 'ponytail' && b.look.shirt === '#d9433b' && b.look.skin === '#a06a43' && b.fodd === 3 && b.steg === 'bebis', `barnet är sparat i g.barn (${b?.namn}, ${b?.look?.style})`);
  ok(/flyttat hem till dig/.test(await toasts(p)), 'lappen «har flyttat hem till dig»');
  ok(await until(async () => !!(await barn(p)).vagga), 'bebisen ligger i vaggan hemma');
  await bild(p, 'd-vaggan');
  ok(await G(p, () => JSON.parse(localStorage.getItem('snabbfilen_save1')).barn?.namn === 'Mioscript'), 'sparfilen har barnet');

  // ---------- 4. bebisens önskningar ----------
  await oppnaFamilj(p);
  ok(/Familj/.test(await rubrik(p)) && /Bebis/.test(await text(p)) && /Blir ett barn om 5 dagar/.test(await text(p)), 'barnets ruta: Bebis, «Blir ett barn om 5 dagar»');
  const lista = await G(p, () => SF.game.barn.dag.lista);
  ok(lista.length === 2, `bebisen önskar sig två saker (${lista})`);
  const hemmaOnsk = lista.find((v) => v === 'gosa' || v === 'sjunga');
  if (hemmaOnsk) {
    const min0 = await G(p, () => SF.game.min);
    ok(await G(p, (v) => { const x = document.querySelector(`#modal [data-bgor="${v}"]`); if (x && !x.disabled) { x.click(); return true; } return false; }, hemmaOnsk), `knappen för «${hemmaOnsk}» i rutan`);
    await sleep(300);
    ok(await G(p, (v) => SF.game.barn.dag.klara.includes(v), hemmaOnsk) && (await G(p, () => SF.game.min)) - min0 === 15 && /blev glad/.test(await toasts(p)), `${hemmaOnsk}: klar, 15 min på klockan, lappen «blev glad»`);
  }
  if (lista.includes('parken')) {
    await stang(p); await G(p, () => SF.go('city')); await sleep(800);
    await G(p, () => SF.scene._debug.teleport(900, 400)); await sleep(300); await tick(p);
    ok(await until(() => G(p, () => SF.game.barn.dag.klara.includes('parken')), 4000), 'promenaden i stadsparken räknas');
    await G(p, () => SF.go('room')); await sleep(500);
  }
  const ly1 = await G(p, () => SF.game.lycka);
  ok(ly1 > ly0, `lyckan steg (${ly0} → ${ly1})`);

  // ---------- 5. barnet ----------
  // dag 8 = måndag, kl 07.30: barnet hemma, sedan skolan
  await G(p, () => { const g = SF.game; g.day = 8; g.min = 7 * 60 + 30; g.barn.fodd = 3; g.save(); });
  await tick(p); await sleep(300);
  ok(/har vuxit/.test(await toasts(p)) && (await G(p, () => SF.game.barn.steg)) === 'barn', 'lappen «har vuxit och är inte bebis längre»');
  ok(await until(async () => !!(await barn(p)).kid && !(await barn(p)).vagga), 'barnet går omkring i rummet (ingen vagga längre)');
  await bild(p, 'd-barnet');
  await G(p, () => { SF.game.min = 10 * 60; }); await sleep(400);
  let d = await barn(p);
  ok(d.lage === 'skola' && !d.kid, 'kl 10 en måndag: i skolan, syns inte hemma');
  await oppnaFamilj(p);
  ok(/I Pixelskolan till kl 15/.test(await text(p)) && await G(p, () => !!document.querySelector('#modal [data-bskola] canvas')), 'rutan: «I Pixelskolan till kl 15» med bilden på skolan');
  ok(await G(p, () => document.querySelector('#modal [data-bgor="laxor"]')?.disabled === true), 'läxhjälpen går inte under skoltid');
  await bild(p, 'd-skolan', { utanLappar: true });
  await stang(p);
  await G(p, () => { SF.game.min = 15 * 60 + 2; }); await sleep(300);
  d = await barn(p);
  ok(d.kid && d.kid.gar, 'kl 15 kommer barnet hem genom dörren');
  ok(await until(() => G(p, () => SF.game.barn.berattat === SF.game.day), 15000), 'barnet berättar om skoldagen');
  ok(/hemma från skolan/.test(await toasts(p)), 'lappen «är hemma från skolan: «…»»');
  ok(await until(async () => !!(await barn(p)).prat), 'pratbubblan ovanför barnet');
  await bild(p, 'd-berattar');
  const L = await G(p, () => SF.game.barn.dag.lista);
  ok(L[0] === 'laxor' && L.length === 3, `måndag: läxan och två till (${L})`);
  await oppnaFamilj(p);
  ok(/berättade om skolan/.test(await text(p)), 'rutan visar vad barnet berättade');
  ok(await G(p, () => { const x = document.querySelector('#modal [data-bgor="laxor"]'); if (x && !x.disabled) { x.click(); return true; } return false; }), '📚 Hjälp till med läxan');
  await sleep(300);
  if (L.includes('leka')) await G(p, () => document.querySelector('#modal [data-bgor="leka"]')?.click());
  await sleep(200);
  if (L.includes('leksak')) { await G(p, () => { SF.game.toys = { ...(SF.game.toys || {}), 'docka-bebis': (SF.game.toys?.['docka-bebis'] | 0) + 1 }; }); await tick(p); }
  if (L.includes('djuren')) { await stang(p); await G(p, () => SF.go('tassbacken')); await sleep(900); await tick(p); await G(p, () => SF.go('room')); await sleep(600); }
  if (L.includes('parken')) { await stang(p); await G(p, () => SF.go('city')); await sleep(800); await G(p, () => SF.scene._debug.teleport(900, 400)); await sleep(200); await tick(p); await G(p, () => SF.go('room')); await sleep(600); }
  await sleep(300);
  const D5 = await G(p, () => SF.game.barn.dag);
  ok(D5.klara.length === 3 && D5.alla === 1, `alla tre önskningarna klara (${D5.klara})`);
  ok(/Alla önskningar är uppfyllda/.test(await toasts(p)), 'lappen «Alla önskningar är uppfyllda i dag!»');
  const tak = await G(p, () => SF.game._gladDag?.barn);
  ok(tak <= B.GLAD_TAK, `lyckan från barnet har ett tak (${tak} ≤ ${B.GLAD_TAK})`);
  // tryck på barnet
  await stang(p);
  await until(async () => !!(await barn(p)).kid);
  const k = (await barn(p)).kid;
  const sk = await G(p, (k) => ({ x: SF.scene._debug.toScreen(k.x), y: k.y - 12 }), k);
  await G(p, (s) => { SF.scene.down(s.x, s.y); SF.scene.up?.(s.x, s.y); }, sk);
  ok(await until(async () => /Familj/.test(await rubrik(p)), 8000), 'tryck på barnet: man går dit och rutan öppnas');
  await stang(p);

  // ---------- 6. tonåringen, natten, omladdningen ----------
  await G(p, () => { const g = SF.game; g.day = 30; g.min = 17 * 60; g.save(); }); await tick(p); await sleep(400);
  ok(/tonåring nu/.test(await toasts(p)) && await until(async () => (await barn(p)).kid?.ton === true), 'tonåringen (smal figur)');
  await bild(p, 'd-tonaring');
  await G(p, () => { SF.game.min = 22 * 60 + 30; }); await sleep(300);
  d = await barn(p);
  ok(d.lage === 'sover' && !d.kid, 'kl 22.30 sover tonåringen');
  await G(p, () => { SF.game.min = 17 * 60; SF.game.toys = { 'docka-bebis': 2 }; SF.game.save(); });
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => !!window.SF?.game && window.SF.sceneName === 'room' && !!window.SF.scene?._debug, null, { timeout: 60000 });
  b = await G(p, () => SF.game.barn);
  ok(b?.namn === 'Mioscript' && b.fodd === 3 && b.steg === 'tonaring', 'barnet finns kvar efter omladdningen');
  // leksakerna ligger i g._keep efter en omladdning (js/data/toys.js toyBag): en ny dag räknar ändå de gamla
  await G(p, () => { const g = SF.game; g.barn.fodd = g.day - 8; g.barn.dag = null; }); await tick(p);
  const lk = await G(p, () => SF.game.barn.dag);
  ok(lk.leks === 2 && !lk.klara.includes('leksak'), `efter omladdningen räknas de gamla leksakerna (leks ${lk.leks})`);
  await ctx.close();

  // ---------- 7. telefonen liggande ----------
  {
    const { ctx: c2, p: q } = await start(SAVE({ home: 'villa' }), { vp: { width: 844, height: 390 }, mob: true });
    await q.click('#hud-mobil'); await sleep(400);
    await bild(q, 't-mobilen');
    ok(await G(q, () => { const a = document.querySelector('#mobilen [data-app="familj"]').getBoundingClientRect(); return a.width > 20 && a.bottom <= innerHeight; }), 'telefonen: appen Familj syns i mobilen');
    await q.evaluate(() => document.querySelector('#mobilen [data-app="familj"]').click()); await sleep(400);
    await bild(q, 't-familjecentralen', { utanLappar: true });
    await knapp(q, /Adoptera ett barn/); await sleep(300);
    await bild(q, 't-adoption', { utanLappar: true });
    ok(await G(q, () => { const b = [...document.querySelectorAll('#modal button')].find((x) => /Välkommen hem/.test(x.textContent)); const r = b.getBoundingClientRect(); return r.bottom <= innerHeight && r.right <= innerWidth; }), 'telefonen: «Välkommen hem!» syns utan att rulla');
    await knapp(q, /Välkommen hem/); await sleep(800);
    await bild(q, 't-vaggan');
    await oppnaFamilj(q); await bild(q, 't-bebisrutan', { utanLappar: true }); await stang(q);
    await G(q, () => { const g = SF.game; g.day = 10; g.min = 16 * 60; g.barn.fodd = 3; g.save(); }); await tick(q);
    await until(async () => !!(await barn(q)).kid); await sleep(1200);
    await bild(q, 't-barnet');
    await oppnaFamilj(q); await bild(q, 't-barnrutan', { utanLappar: true });
    ok(await G(q, () => { const b = document.querySelector('#modal .dlg'); const r = b.getBoundingClientRect(); return r.right <= innerWidth + 1 && r.left >= -1; }), 'telefonen: barnets ruta ryms på bredden');
    await stang(q);
    await G(q, () => { SF.game.min = 11 * 60; }); await oppnaFamilj(q); await bild(q, 't-skolan', { utanLappar: true }); await stang(q);
    await c2.close();
  }
} catch (e) { ok(false, 'undantag: ' + (e.stack || e.message)); }
await browser.close();
ok(!errors.length, `inga fel i konsolen${errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''}`);
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
