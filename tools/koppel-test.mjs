// 🦮 SAMMA DJUR I BÅDA LÄGENA (apprapporten, förslag s4): djuret från Pet mode följer med i koppel i staden, till
// Tassbacken och hem till en vän (js/pets/koppel.js, outdoors.js, room.js, djursyn.js).
//   node tools/koppel-test.mjs                (servern på 8788; annan port: SMOKE_PORT=8953)
//   SHOTS=<mapp>                               sparar bilderna där (annars tools/out/koppel)
//   UTAN_NAT=1                                 hoppar över besöket (det kräver flerspelet över nätet)
//  1. reglerna i Node: promenad() ger lek, kärlek, band och hjärtan, högst 20 min/dag; gamla sparfiler utan «ute» fungerar
//  2. Pet mode: knappen 🦮 under 👫 väljer det valda djuret (riktigt klick), fisken får inte följa med, knappen lyser
//  3. staden: samma djur (samma objekt, namn, art, ras och frö) går i koppel bredvid figuren; stadens egna djur orörda
//  4. promenaden räknas: varje minut man går ger band och hjärtan i Pet mode, och det sparas
//  5. Tassbacken: djuret följer med dit också
//  6. 🦮 av i Pet mode → inget djur i staden
//  7. telefonen (812×375, isMobile, mobfill) på tyska: knappen, texten och djuret i staden
//  8. hem till en vän: två spelare – gästens djur följer med in och värden ser det (djursyn)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import * as PM from '../js/pets/petmode-sim.js';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || '8788';
const OUT = process.env.SHOTS || path.resolve('tools/out/koppel');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = { timeout: 90000, waitUntil: 'domcontentloaded' };

// ---------- 1. reglerna ----------
console.log('\n1. reglerna (petmode-sim.js)');
{
  const S = PM.nyStore(1000), p = PM.nyttDjur(S, { species: 'hund', breed: 'tax', sex: 'hane', namn: 'Sigge', stage: 'ung', nu: 1000 });
  p.behov.lek = 30; p.behov.karlek = 30;
  const h0 = S.hjartan, b0 = p.band;
  const r = PM.promenad(S, p, '2026-12-22');
  ok(r.ok && p.behov.lek === 36 && p.behov.karlek === 33 && p.band === b0 + 2 && S.hjartan === h0 + 1, `en promenadminut: lek +6, kärlek +3, band +2, ett hjärta (${JSON.stringify(r)})`);
  for (let i = 0; i < 30; i++) PM.promenad(S, p, '2026-12-22');
  ok(p.prom.m === PM.PROMENAD_MAX && p.band === b0 + 2 * PM.PROMENAD_MAX && PM.promenad(S, p, '2026-12-22').full, `högst ${PM.PROMENAD_MAX} minuter om dagen (band ${p.band})`);
  ok(PM.promenad(S, p, '2026-12-23').ok && p.prom.m === 1, 'nästa dag räknas från början');
  S.ute = p.id;
  const L = PM.franText(PM.tillText(S), 2000);
  ok(L.ute === p.id && L.djur[0].prom?.m === 1, 'S.ute och dagens promenadminuter sparas och laddas');
  const gammal = PM.franText(JSON.stringify({ v: 1, hjartan: 40, djur: [{ id: 'pm1', namn: 'Gamla', species: 'katt', breed: 'svart', stage: 'vuxen', seed: 'x' }] }), 2000);
  ok(gammal.djur.length === 1 && gammal.ute === undefined && gammal.djur[0].prom === undefined, 'en gammal sparfil utan «ute» laddas som förut (inget djur följer med)');
  const fel = PM.franText(JSON.stringify({ v: 1, hjartan: 4, ute: 'finnsinte', djur: [{ id: 'pm1', namn: 'A', species: 'katt', breed: 'svart', prom: { d: 'skräp', m: 999 } }] }), 2000);
  ok(fel.ute === undefined && fel.djur[0].prom === undefined, 'ett «ute» som pekar på ett djur som inte finns, och skräp i prom, släpps');
}

// ---------- hjälpare ----------
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
const errors = [];
const SAVE = (home) => ({ v: 1, day: 6,   /* (dag 6: sol, så att bilderna syns) */ min: 10 * 60, money: 4000, hunger: 90, energy: 90, home, fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false });
// ett Pet mode-ställe med en rödkatt (Smulan) och en guldfisk (Bubbla)
async function pmStalle(page) {
  return page.evaluate(async () => {
    const PM = await import('/js/pets/petmode-sim.js');
    const S = PM.nyStore(Date.now());
    const katt = PM.nyttDjur(S, { species: 'katt', breed: 'rodkatt', sex: 'hona', namn: 'Smulan', stage: 'ung', nu: Date.now() - 5 * 86400000 });
    katt.band = 120;
    PM.nyttDjur(S, { species: 'fisk', breed: 'guldfisk', sex: 'hane', namn: 'Bubbla', stage: 'vuxen', nu: Date.now() });
    S.sett.intro = 1;
    localStorage.setItem(PM.PM_KEY, PM.tillText(S));
    return katt.id;
  });
}
async function spelare(namn, { mobil = false, lang = '', world = 'kp' + Date.now().toString(36), home = 'lagenhet' } = {}) {
  const ctx = await browser.newContext(mobil ? { viewport: { width: 812, height: 375 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 } : { viewport: { width: 1180, height: 720 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`[${namn}] ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load|ERR_|net::/i.test(m.text()) && errors.push(`[${namn}] ${m.text()}`));
  const url = `http://localhost:${PORT}/index.html?nomenu&world=${world}&nettest=1${mobil ? '&mobfill=1' : ''}${lang ? '&lang=' + lang : ''}`;
  await page.goto(url, T0);
  await page.evaluate(([n, s]) => {
    localStorage.clear();
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: n, look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify(s));
  }, [namn, SAVE(home)]);
  return { ctx, page, url };
}
const ev = (page, fn, arg) => page.evaluate(fn, arg);
async function until(page, fn, arg, ms = 15000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await ev(page, fn, arg)) return true; } catch { /* scenbyte */ } await sleep(150); } return false; }
const scen = (page, n) => until(page, (x) => window.SF?.sceneName === x && !!window.SF.scene, n, 30000);
// alla lappar som visats (lappkön i ui.js visar en åt gången, så de samlas här)
const lyssna = (page) => ev(page, () => { window.__lappar = []; new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) window.__lappar.push(n.textContent); }).observe(document.getElementById('toasts'), { childList: true }); });
const toasts = (page) => ev(page, () => (window.__lappar || []).join(' | '));
const lapp = (page, re) => until(page, (src) => new RegExp(src).test((window.__lappar || []).join(' | ')), re.source, 12000);
// skärmens punkt för en punkt i Pet mode-scenens UI (som räknar i A.W × A.H)
async function tryckUI(page, r) {
  const bb = await page.locator('#scene').boundingBox();
  const { W, H } = await ev(page, () => ({ W: window.SF.W, H: window.SF.H }));
  await page.mouse.click(bb.x + (r.x + r.w / 2) * bb.width / W, bb.y + (r.y + r.h / 2) * bb.height / H);
}
// en bild av staden runt figuren (förstorad), räknad från kameran
async function narbild(page, fil, { w = 150, h = 84 } = {}) {
  const bb = await page.locator('#scene').boundingBox();
  const q = await ev(page, () => { const d = window.SF.scene._debug; return { me: d.pos(), cam: d.cam?.() || { x: 0, y: 0 }, W: window.SF.W, H: window.SF.H }; });
  const sx = bb.width / q.W, sy = bb.height / q.H;
  const cx = bb.x + (q.me.x - q.cam.x) * sx, cy = bb.y + (q.me.y - 12 - q.cam.y) * sy;
  const clip = { x: Math.max(bb.x, cx - w * sx / 2), y: Math.max(bb.y, cy - h * sy / 2), width: Math.min(w * sx, bb.width), height: Math.min(h * sy, bb.height) };
  await page.screenshot({ path: path.join(OUT, fil), clip });
  console.log('   → ' + path.join(OUT, fil));
}

// ---------- 2. Pet mode: knappen 🦮 ----------
console.log('\n2. Pet mode: 🦮 följ med ut');
const D = await spelare('Ella');
const kattId = await pmStalle(D.page);
await D.page.reload(T0);
await until(D.page, () => !!window.SF?.game, null, 90000);
await lyssna(D.page);
await ev(D.page, () => window.SF.openPetmode());
ok(await scen(D.page, 'petmode'), 'Pet mode öppnas');
await sleep(700);
await ev(D.page, () => document.querySelector('#modal:not(.hidden) .dlg-foot .btn')?.click());
await ev(D.page, (id) => window.SF.scene._debug.valj(id), kattId);
await sleep(200);
const ut = await ev(D.page, () => window.SF.scene._debug.ytor().ut);
ok(!!ut, `knappen 🦮 finns under 👫 (${JSON.stringify(ut)})`);
await tryckUI(D.page, ut);
await sleep(300);
let st = await ev(D.page, () => { const S = window.SF.scene._debug.store(); return { ute: S.ute, sparad: JSON.parse(localStorage.getItem('snabbfilen_petmode1')).ute }; });
ok(st.ute === kattId && st.sparad === kattId, `ett tryck: Smulan följer med ut, och det är sparat (${JSON.stringify(st)})`);
ok(await lapp(D.page, /Smulan följer med dig ut i staden/), 'lappen säger att Smulan följer med ut i staden, till Tassbacken och hem till vänner');
await sleep(250);
await D.page.screenshot({ path: path.join(OUT, 'koppel-petmode.png') }); console.log('   → ' + path.join(OUT, 'koppel-petmode.png'));
// fisken får inte följa med
const fiskId = await ev(D.page, () => window.SF.scene._debug.store().djur.find((p) => p.species === 'fisk').id);
await ev(D.page, (id) => { window.SF.scene._debug.valj(id); window.SF.scene._debug.koppelKnapp(); }, fiskId);
st = await ev(D.page, () => window.SF.scene._debug.store().ute);
ok(st === kattId && await lapp(D.page, /trivs bäst hemma/), 'fisken: «trivs bäst hemma», Smulan är fortfarande den som följer med');
await ev(D.page, (id) => window.SF.scene._debug.valj(id), kattId);

// ---------- 3. staden ----------
console.log('\n3. staden: samma djur i koppel');
await ev(D.page, () => { window.SF.leavePetmode(); });
await sleep(400);
await ev(D.page, () => { window.SF.citySub = 0; window.SF.go('city'); });
ok(await scen(D.page, 'city'), 'staden');
ok(await until(D.page, () => !!window.SF.scene._debug.koppel?.()?.x), 'en följare för Pet mode-djuret');
let k = await ev(D.page, () => window.SF.scene._debug.koppel()), me = await ev(D.page, () => window.SF.scene._debug.pos());
ok(k && k.id === kattId && k.namn === 'Smulan' && k.species === 'katt', `det är Smulan, katten från Pet mode (${JSON.stringify(k)})`);
ok(k && Math.hypot(k.x - me.x, k.y - me.y) < 30, `hon står bredvid figuren (${k ? Math.round(Math.hypot(k.x - me.x, k.y - me.y)) : '?'} px)`);
ok(await ev(D.page, async () => { const { koppelDjur } = await import('/js/pets/koppel.js'); const { pmStore } = await import('/js/pets/petmode-lager.js'); const p = koppelDjur(); return p === pmStore().djur.find((q) => q.id === p.id) && p.breed === 'rodkatt'; }), 'samma objekt som i Pet mode (samma ras, frö och stadium – samma utseende)');
ok((await ev(D.page, () => window.SF.scene._debug.pets())).length === 0, 'stadens egna husdjur rörs inte (inga där)');
ok(await lapp(D.page, /Smulan följer med dig ut\./), 'lappen «🦮 Smulan följer med dig ut.»');
await narbild(D.page, 'koppel-staden-still.png');
ok(await ev(D.page, async () => { const n = window.__lappar.length; const r = (await import('/js/scenes/room.js')).renderHomePreview(window.SF, 'villa', 0); return !!r?.canvas && window.__lappar.length === n; }), 'bostadsbyråns förhandsbild (går vägen via ett besök) ritas utan fel och utan lapp medan Smulan är ute');
// gå en bit: hon hänger med i kopplet
const mal = await ev(D.page, () => { const p = window.SF.scene._debug.pos(); return { x: p.x + 150, y: p.y + 4 }; });
await ev(D.page, (t) => window.SF.scene._debug.walkTo(t.x, t.y), mal);
let maxD = 0;
for (let i = 0; i < 14; i++) { await sleep(110); const q = await ev(D.page, () => ({ k: window.SF.scene._debug.koppel(), me: window.SF.scene._debug.pos() })); if (q.k) maxD = Math.max(maxD, Math.hypot(q.k.x - q.me.x, q.k.y - q.me.y)); if (i === 6) await narbild(D.page, 'koppel-staden-gar.png'); }
ok(maxD > 0 && maxD < 32, `kopplet håller när man går (högst ${maxD.toFixed(1)} px från figuren)`);

// ---------- 4. promenaden räknas ----------
console.log('\n4. promenaden ger band i Pet mode');
const pr = await ev(D.page, async () => {
  const { koppelGang, koppelDjur } = await import('/js/pets/koppel.js');
  const p = koppelDjur(), b0 = p.band, h0 = (await import('/js/pets/petmode-lager.js')).pmStore().hjartan;
  for (let i = 0; i < 250; i++) koppelGang(window.SF, p, 0.5);   // två minuters gång
  const sparad = JSON.parse(localStorage.getItem('snabbfilen_petmode1')).djur.find((q) => q.id === p.id);
  return { b0, b1: p.band, h0, h1: (await import('/js/pets/petmode-lager.js')).pmStore().hjartan, m: p.prom?.m, sparadBand: sparad.band };
});
ok(pr.b1 === pr.b0 + 4 && pr.h1 === pr.h0 + 2 && pr.m === 2, `två minuters promenad: band ${pr.b0} → ${pr.b1}, hjärtan ${pr.h0} → ${pr.h1}`);
ok(pr.sparadBand === pr.b1, 'bandet är sparat i Pet modes sparfil');
ok(await lapp(D.page, /älskar promenaden/), 'lappen «🦮 Smulan älskar promenaden. Bandet växer.»');

// ---------- 5. Tassbacken ----------
console.log('\n5. Tassbacken');
await ev(D.page, () => window.SF.go('tassbacken'));
ok(await scen(D.page, 'tassbacken'), 'Tassbacken');
ok(await until(D.page, () => window.SF.scene._debug.koppel?.()?.namn === 'Smulan'), 'Smulan följer med till Tassbacken');
// in i parken: en gångbar punkt mitt i bilden, så att Smulan syns (dit går figuren, och hon följer med)
await ev(D.page, () => { const d = window.SF.scene._debug, c = d.cam(), W = window.SF.W, H = window.SF.H; for (let r = 0; r < 120; r += 6) for (const [dx, dy] of [[0, r], [r, r], [-r, r], [r, 0], [-r, 0], [0, -r]]) { const x = c.x + W / 2 + dx, y = c.y + H * 0.62 + dy; if (d.walkable(x, y)) { d.walkTo(x, y); return; } } });
await sleep(3500);
for (let i = 0; i < 20 && await ev(D.page, () => !document.getElementById('modal').classList.contains('hidden')); i++) { await ev(D.page, () => (document.querySelector('#modal [data-close]') || [...document.querySelectorAll('#modal .dlg-foot .btn')].pop())?.click()); await sleep(350); }   // (Gunnels mysterium)
await sleep(800);
await narbild(D.page, 'koppel-tassbacken.png', { w: 200, h: 112 });
await D.page.screenshot({ path: path.join(OUT, 'koppel-tassbacken-hel.png') }); console.log('   → ' + path.join(OUT, 'koppel-tassbacken-hel.png'));

// ---------- 6. av ----------
console.log('\n6. 🦮 av');
await ev(D.page, () => window.SF.openPetmode()); await scen(D.page, 'petmode'); await sleep(300);
await ev(D.page, (id) => { window.SF.scene._debug.valj(id); window.SF.scene._debug.koppelKnapp(); }, kattId);
ok((await ev(D.page, () => window.SF.scene._debug.store().ute)) === undefined && await lapp(D.page, /stannar hemma/), 'ett tryck till: «Smulan stannar hemma»');
await ev(D.page, () => window.SF.leavePetmode()); await sleep(300);
await ev(D.page, () => { window.SF.citySub = 0; window.SF.go('city'); }); await scen(D.page, 'city'); await sleep(600);
ok((await ev(D.page, () => window.SF.scene._debug.koppel())) === null, 'inget djur följer med i staden');
await D.ctx.close();

// ---------- 7. telefonen på tyska ----------
console.log('\n7. telefonen (812×375) på tyska');
const M = await spelare('Lena', { mobil: true, lang: 'de' });
const mKatt = await pmStalle(M.page);
await M.page.reload(T0);
await until(M.page, () => !!window.SF?.game, null, 90000);
await lyssna(M.page);
await ev(M.page, () => window.SF.openPetmode()); await scen(M.page, 'petmode'); await sleep(700);
await ev(M.page, () => document.querySelector('#modal:not(.hidden) .dlg-foot .btn')?.click());
await ev(M.page, (id) => window.SF.scene._debug.valj(id), mKatt); await sleep(200);
const mut = await ev(M.page, () => window.SF.scene._debug.ytor().ut);
await tryckUI(M.page, mut); await sleep(300);
ok((await ev(M.page, () => window.SF.scene._debug.store().ute)) === mKatt, 'ett fingertryck på 🦮 väljer Smulan');
ok(await lapp(M.page, /Smulan kommt mit dir in die Stadt/), `tysk lapp: «${(await toasts(M.page)).slice(0, 110)}»`);
const mr = await ev(M.page, () => { const u = window.SF.scene._debug.ytor().ut, bb = document.querySelector('#scene').getBoundingClientRect(); return { w: u.w * bb.width / window.SF.W, h: u.h * bb.height / window.SF.H }; });
console.log(`   knappen är ${mr.w.toFixed(0)}×${mr.h.toFixed(0)} punkter på telefonen (samma storlek som knapparna bredvid)`);
await M.page.screenshot({ path: path.join(OUT, 'koppel-mobil-petmode-de.png') }); console.log('   → ' + path.join(OUT, 'koppel-mobil-petmode-de.png'));
await ev(M.page, () => window.SF.leavePetmode()); await sleep(300);
await ev(M.page, () => { window.SF.citySub = 0; window.SF.go('city'); }); await scen(M.page, 'city');
ok(await until(M.page, () => window.SF.scene._debug.koppel?.()?.namn === 'Smulan'), 'Smulan följer med i staden på telefonen');
await sleep(500);
await M.page.screenshot({ path: path.join(OUT, 'koppel-mobil-staden-de.png') }); console.log('   → ' + path.join(OUT, 'koppel-mobil-staden-de.png'));
await narbild(M.page, 'koppel-mobil-staden-de-nara.png');
await M.ctx.close();

// ---------- 8. hem till en vän ----------
if (process.env.UTAN_NAT) console.log('\n8. besöket hoppas över (UTAN_NAT)');
else {
  console.log('\n8. hem till en vän');
  const world = 'kv' + Date.now().toString(36);
  const V = await spelare('Vera', { world, home: 'radhus' });
  await V.page.reload(T0);
  const G = await spelare('Gustav', { world });
  const gKatt = await pmStalle(G.page);
  await ev(G.page, (id) => { const S = JSON.parse(localStorage.getItem('snabbfilen_petmode1')); S.ute = id; localStorage.setItem('snabbfilen_petmode1', JSON.stringify(S)); }, gKatt);
  await G.page.reload(T0);
  const aktiv = setInterval(() => { for (const p of [V.page, G.page]) p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }))).catch(() => {}); }, 1500);
  const inne = await until(G.page, () => window.SF?.playersList?.().length === 1, null, 60000) && await until(V.page, () => window.SF?.playersList?.().length === 1, null, 30000);
  ok(inne, 'Vera och Gustav är i samma värld');
  if (inne) {
    await ev(V.page, () => { window.SF.roomSub = 0; window.SF.go('room'); });
    await scen(V.page, 'room');
    const vid = await ev(G.page, () => window.SF.playersList()[0].id);
    await ev(G.page, (id) => { window.SF.roomSub = 0; window.SF.visitPlayer(id); }, vid);
    ok(await scen(G.page, 'visit'), 'Gustav hälsar på hos Vera');
    ok(await until(G.page, () => window.SF.scene._debug.koppel?.()?.namn === 'Smulan'), 'Smulan följer med in hos Vera (hos Gustav)');
    ok(await until(V.page, async () => { const { djursynLage } = await import('/js/net/djursyn.js'); return djursynLage().some((h) => h.djur.some((d) => d.art === 'katt')); }, null, 20000), 'Vera ser Gustavs katt hemma hos sig (djursyn)');
    const seed = await ev(V.page, async () => { const { djursynLage } = await import('/js/net/djursyn.js'); return djursynLage().map((h) => h.djur.length); });
    console.log('   djur Vera ser: ' + JSON.stringify(seed));
    await sleep(500);
    await G.page.screenshot({ path: path.join(OUT, 'koppel-besok-gasten.png') }); console.log('   → ' + path.join(OUT, 'koppel-besok-gasten.png'));
    await V.page.screenshot({ path: path.join(OUT, 'koppel-besok-vardinnan.png') }); console.log('   → ' + path.join(OUT, 'koppel-besok-vardinnan.png'));
  }
  clearInterval(aktiv);
  await V.ctx.close(); await G.ctx.close();
}

await browser.close();
const egna = errors.filter((e) => !/WebSocket|peerjs|Lost connection|signal/i.test(e));
ok(!egna.length, `inga fel i konsolen${egna.length ? ': ' + egna.slice(0, 5).join(' || ') : ''}`);
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
