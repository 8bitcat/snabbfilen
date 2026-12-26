// Funktionstest av 🍽️ BJUD NÅGON PÅ MATEN (js/core/bjuda.js, matlagningsrapportens förslag s2):
//   1. reglerna: rätternas smak (sött, soppa, starkt …), en replik för varje sorts person, matlådan går åt,
//      lyckan och dagstaket
//   2. köket: barnet är hemma → «🍽️ Bjud <namn>» i rutan när maten är klar; storkoket ger en matlåda mindre
//   3. kylskåpet: «🍽️ Bjud <namn>» vid matlådorna (inte när barnet är i skolan)
//   4. staden: tryck på en person (hen pratar + tipset), tryck igen → välj matlåda → hen svarar i pratbubblan
//   5. en vän skickar en matlåda (🎁 Presenter, typ 'van') → den hamnar bland matlådorna
//   6. sparfilen: bjudTips sparas, en gammal sparfil får 0
// Skärmbilder i liggande telefon (844×390) i tools/out/bjuda/.
//   node tools/bjuda-test.mjs      (servern på 8788; annan port: SMOKE_PORT=8791 eller PORT=…)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out', 'bjuda') + path.sep;
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fails++; };
const errs = [];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource/i.test(m.text()) && errs.push(m.text()));
const sleep = (ms) => p.waitForTimeout(ms);
const until = async (fn, ms = 9000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn, arg)) return true; await sleep(80); } return false; };
const shot = (name) => p.screenshot({ path: OUT + name + '.png' });
const toasts = () => p.evaluate(() => [...document.querySelectorAll('#toasts .toast, .lapp, #toasts > *')].map((t) => t.textContent).join(' | '));
// dag 10 = en onsdag, kl 16: barnet (hemma i 8 dagar = «barn») är hemma från skolan och vaket
const BARN = { v: 1, namn: 'Ella', look: { skin: '#eec3a0', hair: '#a5692f', style: 'ponytail', shirt: '#8e5bd1', pants: '#3f5f8f' }, fodd: 2, steg: 'barn' };
const SAVE = (extra = {}) => ({ v: 1, day: 10, min: 16 * 60, money: 3000, hunger: 60, energy: 90, home: 'lagenhet', fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false, lycka: 50, recept: ['fruktsallad', 'omelett', 'ostmacka', 'tacos'], mal: { rik: 'latt', lycka: 'latt', utb: 'latt', karr: 'latt' }, presenter: { dag: '2099-01-01-k', antal: 0, ko: [] }, barn: BARN, ...extra });
const start = async (save) => {
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&mobfill=1&world=bj${Date.now().toString(36)}`);
  await p.evaluate((s) => { localStorage.clear(); localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Kocken', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'wavy', shirt: '#7a1e2e', pants: '#1c1c1c' }, color: '#ffd23f' })); localStorage.setItem('snabbfilen_save1', JSON.stringify(s)); }, save);
  await p.reload();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 20000 });
  await sleep(900);
  await p.evaluate(() => { const m = document.querySelector('#modal'); if (m && !m.classList.contains('hidden')) { m.classList.add('hidden'); m.innerHTML = ''; } });
};

// ---------- 1. reglerna ----------
await start(SAVE());
const R1 = await p.evaluate(async () => {
  const J = await import('/js/core/bjuda.js'), { RECEPT } = await import('/js/game.js');
  const smak = Object.fromEntries(RECEPT.map((r) => [r.id, J.smakAv(r.id)]));
  const rader = {};
  for (const vem of J.VEM_TYPER) rader[vem] = [...new Set(Array.from({ length: 40 }, () => J.reaktion(vem, 'chili')))];
  const perSmak = [...new Set(RECEPT.map((r) => J.reaktion('folk', r.id, () => 0.9)))];
  const g = SF.game; g.matlador = { tacos: 2 }; const l0 = g.lycka;
  const a = J.bjud(g, 'folk', 'tacos'), b = J.bjud(g, 'folk', 'tacos'), c = J.bjud(g, 'folk', 'tacos');
  const tom = { ...g.matlador };
  // dagstaket: fler matlådor, samma dag → lyckan slutar växa vid BJUD_TAK
  g.matlador = { grot: 5 }; const l1 = g.lycka; let sum = 0; for (let i = 0; i < 5; i++) sum += J.bjud(g, 'granne', 'grot').glad;
  return { smak, rader, perSmak, a, b, c, tom, l0, lyckaEfter: g.lycka, sum, tak: J.BJUD_TAK, glad: J.BJUD_GLAD };
});
ok(R1.smak.appelkaka === 'sott' && R1.smak.potatissoppa === 'soppa' && R1.smak.chili === 'stark' && R1.smak.carbonara === 'pasta' && R1.smak.kottbullar === 'mat', 'rätterna har en smak (sött, soppa, starkt, pasta, mat)');
ok(Object.values(R1.rader).every((r) => r.length >= 2 && r.every((t) => typeof t === 'string' && t.length > 3)), `varje sorts person säger något, och olika saker (${Object.entries(R1.rader).map(([k, v]) => k + ':' + v.length).join(' ')})`);
ok(R1.rader.bebis.every((t) => /Mm|Mer/.test(t)), 'bebisen säger bara bebisljud');
ok(R1.perSmak.length >= 8, `olika repliker för olika sorters mat (${R1.perSmak.length})`);
ok(R1.a.ok && R1.b.ok && !R1.c.ok && !('tacos' in R1.tom), 'en matlåda går åt per gång – utan matlåda går det inte');
ok(R1.a.glad === R1.glad, `den som bjuder blir gladare (+${R1.a.glad})`);
ok(R1.sum <= R1.tak, `dagstaket: högst ${R1.tak} lycka om dagen av att bjuda (${R1.sum})`);

// ---------- 2. köket ----------
await start(SAVE({ skafferi: { tortilla: 5, kottfars: 5, tomat: 5, ost: 5 } }));
await p.evaluate(() => { SF.kokPlan = { id: 'tacos', n: 5 }; SF.go('koket'); });
ok(await until(() => SF.sceneName === 'koket', 6000), 'storkok tacos → köket');
const K = (fn, ...a) => p.evaluate(([fn, a]) => SF.scene._debug[fn](...a), [fn, a]);
for (let n = 0; n < 300; n++) {
  const s = await K('state');
  if (s.finished) break;
  if (!s.target) { await K('skip', 1); continue; }
  await K('click', s.target); await K('skip', 0.1);
}
await p.evaluate(() => { const st = SF.scene._debug.state(); if (st.garn?.open) SF.scene._debug.click('garn:klar'); });   // garneringen (s5) kommer före rutan
ok(await until(() => /smakl|Tack för maten/i.test(document.querySelector('#modal')?.innerText || ''), 6000), 'rutan: smaklig måltid');
const knapp = await p.evaluate(() => document.querySelector('#modal [data-bjud]')?.textContent || '');
ok(/Bjud Ella/.test(knapp), `knappen «${knapp}» syns när Ella är hemma`);
await sleep(300);
await shot('01-koket-bjud');
const l2 = await p.evaluate(() => SF.game.lycka);
await p.evaluate(() => document.querySelector('#modal [data-bjud]').click());
await sleep(400);
const k2 = await p.evaluate(() => ({ lador: SF.game.matlador.tacos, knapp: document.querySelector('#modal [data-bjud]')?.textContent, dis: document.querySelector('#modal [data-bjud]')?.disabled, rad: document.querySelector('#modal [data-lador]')?.textContent || '', lycka: SF.game.lycka }));
ok(k2.lador === 3 && k2.dis && /✓ Ella/.test(k2.knapp) && /3 matlådor/.test(k2.rad), `Ella fick en portion: en matlåda mindre (${k2.lador}), raden säger 3 och knappen är bockad`);
ok(k2.lycka > l2, `lyckan steg (${l2} → ${k2.lycka})`);
ok(/Ella smakade/.test(await toasts()), 'Ella säger något om maten (lappen)');
await shot('02-koket-bjudit');
await p.evaluate(() => [...document.querySelectorAll('#modal button')].find((b) => /Tack för maten/.test(b.textContent))?.click());
ok(await until(() => SF.sceneName === 'room', 5000), 'tillbaka hemma');
// en vanlig portion: ni delar på den (ingen matlåda går åt)
await p.evaluate(() => { Object.assign(SF.game.skafferi, { applR: 1, banan: 1, apels: 1 }); SF.kokPlan = { id: 'fruktsallad', n: 1 }; SF.go('koket'); });
await until(() => SF.sceneName === 'koket', 6000);
for (let n = 0; n < 200; n++) { const s = await K('state'); if (s.finished) break; if (!s.target) { await K('skip', 1); continue; } await K('click', s.target); await K('skip', 0.1); }
await p.evaluate(() => { const st = SF.scene._debug.state(); if (st.garn?.open) SF.scene._debug.click('garn:klar'); });   // garneringen (s5) kommer före rutan
await until(() => !!document.querySelector('#modal [data-bjud]'), 6000);
await p.evaluate(() => document.querySelector('#modal [data-bjud]').click());
ok(await p.evaluate(() => SF.game.matlador.tacos === 3 && !SF.game.matlador.fruktsallad), 'vanlig portion: ni delar på den, inga matlådor går åt');
await p.evaluate(() => [...document.querySelectorAll('#modal button')].find((b) => /Tack för maten/.test(b.textContent))?.click());
await until(() => SF.sceneName === 'room', 5000);

// ---------- 3. kylskåpet ----------
await sleep(400);
await p.evaluate(() => SF.scene._debug.fridge());
ok(await until(() => !!document.querySelector('#modal [data-ladbjud]'), 3000), 'kylskåpet: «Bjud Ella» vid matlådorna');
await shot('03-kylskap');
await p.evaluate(() => document.querySelector('#modal [data-ladbjud]').click());
await sleep(300);
ok(await p.evaluate(() => SF.game.matlador.tacos === 2), 'kylskåpet: Ella fick en matlåda (2 kvar)');
await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; SF.game.min = 10 * 60; });   // kl 10: Ella är i skolan
await p.evaluate(() => SF.scene._debug.fridge());
await sleep(300);
ok(await p.evaluate(() => !document.querySelector('#modal [data-ladbjud]') && !!document.querySelector('#modal [data-lada]')), 'Ella i skolan: ingen bjudknapp, men Värm & ät finns');
await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; SF.game.min = 13 * 60; });

// ---------- 4. staden ----------
await p.evaluate(() => SF.go('city'));
await until(() => SF.sceneName === 'city' && !!SF.scene?._debug?.sim, 15000);
await sleep(1500);
// (en dörr går före folk som går förbi, så provet väljer någon som inte står framför en dörr)
const pick = () => p.evaluate(async () => {
  const { ALL_BUILDINGS, BUS_STOPS } = await import('/js/city/map.js'), vidDorr = (x) => ALL_BUILDINGS.some((b) => x >= b.door.x0 - 40 && x < b.door.x1 + 40);
  const D = SF.scene._debug, L = D.sim().life, cam = D.cam();
  const list = L._debug.peds().filter((q) => !q.hidden && !q.gone && !q.door && !q.jogger && !q.leader && !q.sit && q.onCross < 0 && q.kind === 'folk' && q.inv && !q.samtal && !BUS_STOPS.some((s) => Math.abs(q.x - s.x) < 50 && Math.abs(q.y - s.y) < 60) && !vidDorr(q.x + (q.ox || 0))
    && q.x - cam.x > 60 && q.x - cam.x < 320 && q.y - cam.y > 70 && q.y - cam.y < 200);
  return list[0] ? list[0].id : null;
});
let pid = null;
for (let i = 0; i < 60 && !pid; i++) { pid = await pick(); if (!pid) await sleep(250); }
ok(!!pid, 'en fotgängare i bild');
const tryck = () => p.evaluate((id) => {
  const D = SF.scene._debug, L = D.sim().life, q = L._debug.peds().find((x) => x.id === id);
  D.teleport(q.x - 22, q.y);
  const cam = D.cam();
  SF.scene.down(q.x + q.ox - cam.x, q.y + q.oy - 16 - cam.y);
  return { talk: q.talk?.text || null };
}, pid);
if (pid) {
  const t0 = await p.evaluate(() => SF.game.bjudTips | 0);
  const r1 = await tryck();
  ok(!!r1.talk, `första trycket: personen pratar («${r1.talk}»)`);
  // (0.204) en invånare får sitt personkort, och matlådan bjuds från knappen där
  ok(await until(() => !!document.querySelector('#modal .dlg-folk [data-bjud]'), 3000), 'personkortet öppnas, med knappen «Bjud på en matlåda»');
  await shot('04-staden-prat');
  await p.evaluate(() => document.querySelector('#modal [data-bjud]').click());
  ok(await until(() => /Bjud på mat/.test(document.querySelector('#modal')?.innerText || ''), 3000), 'knappen: rutan «Bjud på mat» med matlådorna');
  await sleep(300);
  await shot('05-staden-valj');
  const l4 = await p.evaluate(() => SF.game.lycka);
  await p.evaluate(() => document.querySelector('#modal [data-bjudlada]').click());
  await sleep(500);
  const r4 = await p.evaluate((id) => { const q = SF.scene._debug.sim().life._debug.peds().find((x) => x.id === id); return { talk: q?.talk?.text || null, lador: SF.game.matlador.tacos | 0, lycka: SF.game.lycka, modal: !document.querySelector('#modal').classList.contains('hidden') }; }, pid);
  ok(r4.lador === 1 && !r4.modal, `matlådan gick åt (${r4.lador} kvar) och rutan stängdes`);
  ok(!!r4.talk && r4.talk !== r1.talk, `personen säger något om maten: «${r4.talk}»`);
  ok(/Du bjöd på en matlåda/.test(await toasts()) && r4.lycka >= l4, `lappen och lyckan (${l4} → ${r4.lycka})`);
  await sleep(200);
  await shot('06-staden-svar');
  // utan matlådor: kortet visar ingen matlådeknapp
  await p.evaluate(() => { SF.game.matlador = {}; });
  await sleep(4000);
  await tryck(); await sleep(500);
  ok(await p.evaluate(() => !!document.querySelector('#modal .dlg-folk') && !document.querySelector('#modal [data-bjud]')), 'utan matlådor finns ingen bjudknapp på kortet');
  await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
}

// ---------- 5. en vän skickar en matlåda ----------
await p.evaluate(() => SF.go('room'));
await until(() => SF.sceneName === 'room', 6000);
const r5 = await p.evaluate(async () => {
  const P = await import('/js/core/presenter.js'), g = SF.game;
  g.matlador = {}; g.presenter.ko.push({ typ: 'van', fran: 'Mira', fri: false, gavor: [{ slag: 'mat', id: 'pannkakor', n: 1 }, { slag: 'mat', id: 'finnsinte', n: 1 }] });
  P.oppna(SF, g.presenter.ko.length - 1);
  document.querySelector('.pr-cv').click();
  return true;
});
ok(r5 && await until(() => !!document.querySelector('.pr-gavor:not(.hidden) .pr-gava'), 6000), 'vänskapspresenten packas upp');
await sleep(600);
const g5 = await p.evaluate(() => ({ lador: { ...SF.game.matlador }, text: document.querySelector('.pr-gavor')?.innerText || '' }));
ok(g5.lador.pannkakor === 1 && Object.keys(g5.lador).length === 1, `matlådan från Mira hamnade bland matlådorna (${JSON.stringify(g5.lador)}), den okända rätten togs inte med`);
ok(/Matlåda/.test(g5.text), 'gåvan heter «Matlåda: …»');
await shot('07-present-matlada');

// ---------- 6. sparfilen ----------
await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; SF.game.bjudTips = 2; SF.game.save(); });
const sparad = await p.evaluate(() => JSON.parse(localStorage.getItem('snabbfilen_save1')).bjudTips);
await start(SAVE());
const gammal = await p.evaluate(() => SF.game.bjudTips);
ok(sparad === 2 && gammal === 0, `bjudTips sparas (${sparad}) och en gammal sparfil får 0 (${gammal})`);

console.log(errs.length ? 'KONSOLFEL:\n' + errs.join('\n') : 'inga konsolfel');
ok(errs.length === 0, 'inga pageerror/console.error');
await browser.close();
console.log(fails ? `${fails} FEL` : 'ALLT GRÖNT');
process.exit(fails ? 1 : 0);
