// Funktionstest av PIXEL HOTELL (kontor2 i downtown, js/scenes/hotell.js + js/core/hotell.js):
//   1. in från stan genom dörren, alla platser går att nå och är minst 22 × 22
//   2. receptionen: för lite pengar, boka dubbelrum och svit, dagbiljetten
//   3. frukostbuffén, flygeln, fåtöljen, brasan, gästerna
//   4. takpoolen: simma, badankorna, bomben, bubbelpoolen, solstolen
//   5. rummet: chokladen, hoppa i sängen, rumsservice, teven, minibaren, duschen, badkaret, sova, morgonen efter
//   6. utcheckningen klockan 12, spara och ladda, gammal och trasig sparfil, inga fel i konsolen
//   node tools/hotell-test.mjs   (SMOKE_PORT=62450)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const OUT = new URL('./out/hotell/', import.meta.url); fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fails++; };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const p = await ctx.newPage(); p.setDefaultTimeout(60000);
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && !/favicon|ERR_|404|peer/i.test(m.text()) && errs.push(m.text()));
const sleep = (ms) => p.waitForTimeout(ms);
const E = (fn, a) => p.evaluate(fn, a);
const D = (n, ...a) => E(([n, a]) => SF.scene._debug[n]?.(...a), [n, a]);
const stang = () => E(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const vanta = (fn, ms = 40000, a) => p.waitForFunction(fn, a, { timeout: ms }).then(() => true).catch(() => false);
const G = () => E(() => { const g = SF.game; return { money: g.money, hunger: g.hunger, energy: g.energy, lycka: g.lycka, day: g.day, min: g.min, h: { ...g.hotell } }; });
const satt = (o) => E((o) => { Object.assign(SF.game, o); }, o);
const plan = (pl) => vanta((pl) => SF.sceneName === 'hotell' && SF.scene?._debug.plan() === pl, 40000, pl);
const klick = (sel) => E((s) => { const b = document.querySelector('#modal ' + s); if (!b || b.disabled) return false; b.click(); return true; }, sel);
// tryck på riktigt på en plats i scenen (canvasens skärmläge ur A.view)
const tryck = async (id) => { const s = await D('spot', id); if (!s) return false; await E((s) => SF.scene.down(s.x, s.y), s); return true; };
const save = (o = {}) => ({ v: 1, day: 5, min: 9 * 60, money: 2000, hunger: 30, energy: 30, home: 'rum', fridge: {}, jobs: {}, earned: 0, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] }, ...o });
const URLEN = `http://127.0.0.1:${PORT}/index.html?nomenu&mobfill=1&world=ho${Date.now().toString(36)}`;
const start = async (o) => {
  await E((s) => { SF && (SF.game.save = () => {}); localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Nani', look: { skin: '#eec3a0', hair: '#3b2619', style: 'long', shirt: '#ff3fa8', pants: '#2d3a5c' }, color: '#ffd23f' })); localStorage.setItem('snabbfilen_save1', JSON.stringify(s)); }, save(o));
  await ladda();
};
const ladda = async () => { await p.reload(); await p.waitForFunction(() => !!window.SF?.game && !!SF.scene && !!SF.hasScene); await vanta(() => SF.hasScene('hotell')); await sleep(800); await stang(); };
const nabara = async (namn) => {
  ok((await D('nabar')).length === 0, `${namn}: alla platser går att gå till (${(await D('nabar')).join(', ') || 'inga fastnar'})`);
};

await p.goto(URLEN); await p.waitForFunction(() => !!window.SF?.game);
await start();

// 1. gamla sparfiler, dörren
ok((await G()).h.dag === -1 && (await G()).h.rum === null, 'gammal sparfil utan hotell laddas');
const hus = await E(async () => { const { ALL_BUILDINGS } = await import('/js/city/map.js'); const b = ALL_BUILDINGS.find((x) => x.enter === 'hotell'); return b && { id: b.id, x: (b.door.x0 + b.door.x1) / 2, y: b.base, sign: b.sign }; });
ok(hus?.id === 'kontor2' && hus.sign === 'PIXEL HOTELL', `huset i downtown är ${hus?.sign}`);
await E((h) => { SF.cityPos = [h.x, h.y + 22]; SF.go('city'); }, hus); await sleep(1500); await stang();
await E((id) => SF.scene._debug.enter(id), hus.id);
ok(await plan('lobby'), 'in genom dörren → lobbyn');
await sleep(1200);
await nabara('lobbyn');

// 2. receptionen
await satt({ money: 100 }); ok(!(await D('boka', 'rum')) && (await G()).h.dag === -1, 'för lite pengar → inget rum');
await satt({ money: 2000 });
ok(await tryck('reception') && await vanta(() => !!document.querySelector('#modal [data-rum="rum"]')), 'tryck på disken → figuren går fram och receptionen öppnas');
await p.screenshot({ path: new URL('test-reception.png', OUT).pathname.slice(1) });
ok(await klick('[data-pool]') && (await G()).money === 1940, 'dagbiljetten till poolen kostar 60 kr'); await stang();
await D('act', 'hiss'); ok(await E(() => document.querySelector('#modal [data-till="rum"]')?.disabled), 'hissen: rummet är låst utan bokning'); await stang();

// 3. lobbyn: frukosten m.m.
await D('act', 'buffe'); ok(await klick('[data-mat="pannkakor"]') && await klick('[data-mat="frukt"]') && await klick('[data-mat="juice"]'), 'frukostbuffén: tre saker på tallriken');
ok(await E(() => document.querySelector('#modal [data-mat="agg"]').disabled), 'en fjärde sak går inte');
const f0 = await G(); ok(await klick('.dlg-foot .btn-go'), 'Ät frukost'); const f1 = await G();
ok(f1.money === f0.money - 75 && f1.hunger > f0.hunger + 28 && f1.energy > f0.energy + 10, `frukosten kostar 75 kr utan rum, mättar (${Math.round(f0.hunger)} → ${Math.round(f1.hunger)})`);
ok(await vanta(() => SF.scene._debug.ater()), 'figuren går till bordet, sätter sig och äter'); await D('snabb'); await sleep(500);
await D('at', ['agg']); ok((await G()).money === f1.money, 'en frukost om dagen');
await satt({ min: 13 * 60 }); await E(() => { SF.game.hotell.frukost = -1; }); await D('act', 'buffe'); ok(await E(() => document.querySelector('#modal').classList.contains('hidden')), 'buffén är stängd klockan 13');
await D('act', 'fatolj'); ok(await D('sitter') === 'fatolj', 'sitter i fåtöljen');
await D('act', 'flygel'); ok(await D('spelar'), 'spelar på flygeln'); const l0 = (await G()).lycka; await D('snabb'); await sleep(500); ok((await G()).lycka > l0, 'applåderna ger lycka');
await D('act', 'brasa'); await D('act', 'gast-pim'); ok(/Pim/.test(await D('prat') || ''), 'Pim presenterar sig');

// boka svit → gratis pool och frukost
await stang(); const b0 = (await G()).money; ok(await D('boka', 'svit'), 'bokar Pixelsviten'); let g = await G();
ok(g.money === b0 - 600 && g.h.rum === 'svit' && [701, 702].includes(g.h.nr) && g.h.dag === g.day, `600 kr, nyckel till ${g.h.nr}`);
await D('boka', 'rum'); ok((await G()).money === g.money, 'dubbelbokning drar inga pengar');

// 4. takpoolen med hissen
await D('act', 'hiss'); ok(await klick('[data-till="pool"]') && await plan('pool'), 'hissen upp till takpoolen');
await sleep(600); await stang(); await nabara('takpoolen');
await E(() => { const s = SF.scene._debug; s.lockCam(0); }); await E(() => SF.scene.down(200, 150)); ok(await vanta(() => SF.scene._debug.lage() === 'sim'), 'tryck i vattnet → går till stegen och hoppar i'); await D('lockCam', null);
for (let i = 0; i < 5; i++) { await tryck('anka' + i); await vanta((n) => !SF.scene._debug.spot('anka' + n), 30000, i); }
ok(await D('ankor') === 5, 'simmar och samlar alla fem badankorna');
await p.screenshot({ path: new URL('test-pool.png', OUT).pathname.slice(1) });
await E(() => { SF.scene._debug.lockCam(0); SF.scene.down(60, 180); }); ok(await vanta(() => SF.scene._debug.lage() === 'torr'), 'tryck på golvet → upp ur poolen'); await D('lockCam', null);
await D('act', 'svikt'); ok(await D('lage') === 'svikt', 'uppe på svikten'); await sleep(500); const la = (await G()).lycka; await D('hoppa');
ok(await vanta(() => SF.scene._debug.lage() === 'sim') && (await G()).lycka > la, 'bomben: full pott ger lycka');
await E(() => { SF.scene._debug.lockCam(0); SF.scene.down(60, 180); }); await vanta(() => SF.scene._debug.lage() === 'torr'); await D('lockCam', null);
await satt({ energy: 40 }); await D('act', 'bubbel'); ok(await D('lage') === 'bubbel' && (await G()).energy > 44, 'bubbelpoolen ger energi');
await D('act', 'sol0'); await D('act', 'handduk'); ok(await D('lage') === 'torr', 'solstolen och handdukarna');

// 5. rummet
await D('act', 'hiss'); ok(await klick('[data-till="rum"]') && await plan('rum'), 'hissen till rummet');
ok(await E(() => SF.scene.worldPlan) === 'r' + g.h.nr, 'rummet är ett eget ställe i flerspelarvärlden');
await sleep(900); await stang(); await nabara('sviten');
const sm = (await E(() => SF.scene._debug.spots())).filter((s) => s.w < 22 && s.h < 22).map((s) => s.id); ok(!sm.length, `tryckytorna är stora nog (${sm.join(', ') || 'alla'})`);
ok(await D('choklad'), 'choklad på kudden'); await D('act', 'choklad'); ok(!(await D('choklad')), 'chokladen är uppäten');
await D('act', 'sang'); ok(await E(() => document.querySelectorAll('#modal .dlg-foot .btn').length === 2), 'sängen: hoppa eller sov'); await stang(); await D('hoppaISang'); ok(await D('hoppar'), 'hoppar i sängen');
await E(() => { SF.scene._debug.lockCam(0); SF.scene.down(60, 150); }); await sleep(300); ok(!(await D('hoppar')), 'tryck på golvet → ner från sängen'); await D('lockCam', null);
await satt({ hunger: 20 }); const s0 = await G(); await D('act', 'telefon'); ok(await klick('[data-ratt="burgare"]') && (await G()).money === s0.money - 95, 'rumsservice: burgaren 95 kr'); await D('snabb');
ok(await vanta(() => SF.scene._debug.vagn() === 'burgare'), 'Pim knackar på och kör in vagnen');
ok(await D('service', 'glass') === false, 'en beställning i taget');
await D('act', 'vagn'); await sleep(300); await D('snabb'); await sleep(500); ok((await G()).hunger > 60 && !(await D('vagn')), 'maten är uppäten');
await D('act', 'tv'); ok(await D('kanal') === 0, 'teven är på'); await satt({ energy: 30 }); await D('act', 'minibar'); await D('act', 'bad'); await sleep(200); await D('snabb'); await sleep(500);
ok((await G()).h.dusch === g.day && (await G()).energy > 38, 'minibaren och duschen ger energi');
await D('act', 'kar'); ok(await D('badar'), 'skumbad i badkaret'); for (const id of ['garderob', 'fonster', 'fatolj0']) await D('act', id);
await vanta(() => !SF.scene._debug.pim());

// spara och ladda
await E(() => SF.game.save()); await ladda(); const e = await G();
ok(e.h.rum === 'svit' && e.h.nr === g.h.nr && e.h.dag === g.day && e.h.dusch === g.day, 'bokningen finns kvar efter omladdning');
await E(() => SF.go('hotell', { plan: 'rum' })); await plan('rum'); await sleep(500);
await satt({ min: 22 * 60 });
await D('act', 'sang'); await klick('.dlg-foot .btn-go'); await sleep(300); ok(await klick('.dlg-foot .btn-go'), 'Sov till i morgon'); ok(await D('sover'), 'figuren ligger i sängen'); await sleep(900);
await p.screenshot({ path: new URL('test-natt.png', OUT).pathname.slice(1) });
ok(await vanta((d) => SF.game.day === d + 1 && !SF.scene._debug.sover(), 40000, g.day), 'en ny dag');
await sleep(1200); await stang(); const m = await G();
ok(m.min < 8 * 60 && m.energy > 60 && m.h.netter === 1 && await D('plan') === 'rum', `vaknar i rummet, utsövd (${Math.round(m.energy)})`);
await E(() => SF.go('hotell', { plan: 'lobby', fran: 'rum' })); await plan('lobby'); const q0 = (await G()).money; await D('at', ['croissant']); ok((await G()).h.frukost === m.day && (await G()).money === q0, 'frukosten ingår morgonen efter');
await vanta(() => SF.scene._debug.ater()); await D('snabb'); await sleep(400);

// 6. utcheckningen
await satt({ min: 11 * 60 + 50 }); await E(() => SF.go('hotell', { plan: 'rum' })); ok(await plan('rum'), 'rummet gäller till klockan 12'); await satt({ min: 12 * 60 + 1 });
ok(await plan('lobby'), 'klockan 12 → utcheckad till lobbyn'); await E(() => SF.go('hotell', { plan: 'pool' })); ok(await plan('lobby'), 'utan rum och biljett kommer man inte till poolen');
await sleep(500); await stang(); await tryck('ut'); ok(await vanta(() => SF.sceneName === 'city'), 'ut till stan igen');
await start({ hotell: { dag: 'x', rum: 'slott', nr: {}, frukost: null, netter: -4, vagn: 7 } }); const t = (await G()).h; ok(t.rum === null && t.dag === -1 && t.netter === 0 && t.vagn === null, 'trasigt sparfält städas');
ok(!errs.length, 'inga fel i konsolen' + (errs.length ? ': ' + errs.slice(0, 4).join(' | ') : ''));
await browser.close();
console.log(fails ? `${fails} FEL` : 'ALLT GRÖNT');
process.exit(fails ? 1 : 0);
