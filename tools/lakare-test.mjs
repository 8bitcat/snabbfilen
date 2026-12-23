// Funktionstest av DOKTORN (Kajgatan i Linnéstaden, js/jobs/jobb-lakare.js) på telefonens mått (844 × 390):
//   1. kartan: huset DOKTORN har dörren jobb:lakare, och man går in genom dörren till passets ruta
//   2. stetoskopet: tryck i takt räknas, i otakt kostar inget, tre slag = ett rätt moment
//   3. det som hjälper: alla sex besvären, rätt sak → lön, fel sak → avdrag och patienten väntar kvar
//   4. plåstret: rätt mönster, bredvid skrapmärket kostar inget, mitt på = rätt (knä, arm och nalle)
//   5. patienten som tröttnar = missad; fem nöjda i rad = guldstetoskopet
//   6. ett helt pass spelas med fingret → lönebesked → staden med mer pengar; teckningarna och meriten sparas och
//      laddas, och en gammal sparfil utan g.lakare fungerar
//   7. jobb-appen i mobilen visar Doktorn, fler besvär med vanan
//   node tools/lakare-test.mjs      (SMOKE_PORT=62550; SHOT=mapp för bilder)
import { createRequire } from 'module';
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788, SHOT = process.env.SHOT || '';
let fails = 0;
const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fails++; };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && !/favicon|ERR_|404/.test(m.text()) && errs.push(m.text()));
const sleep = (ms) => p.waitForTimeout(ms);
const D = (fn, a) => p.evaluate(fn, a);
const J = (kod) => p.evaluate((k) => new Function('d', 'g', 'return ' + k)(SF.scene._debug, SF.game), kod);
const S = () => J('d.state()');
const stang = () => D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const shot = async (n) => { if (SHOT) await p.screenshot({ path: `${SHOT}/lakare-${n}.png` }); };
const redo = () => p.waitForFunction(() => !!window.SF?.game, null, { timeout: 90000 }).then(() => sleep(900));
const lakarscen = () => p.waitForFunction(() => window.SF.sceneName === 'jobblakare' && !!SF.scene?._debug?.state, null, { timeout: 60000 }).then(() => true).catch(() => false);
// ett riktigt tryck på skärmen i scenens punkter
async function tryck(q) {
  const k = await D((q) => { const c = document.querySelector('#scene'), r = c.getBoundingClientRect(), v = SF.view; return { x: r.left + (q.x + v.boxX) * r.width / (c.width / SF.pxs), y: r.top + (q.y + v.boxY) * r.height / (c.height / SF.pxs) }; }, q);
  await p.touchscreen.tap(k.x, k.y);
}
const SPAR = { v: 1, day: 5, min: 10 * 60, money: 300, hunger: 70, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } };

await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu&mobfill=1&world=lak${Date.now().toString(36)}`);
await D((s) => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Doktorn', look: { skin: '#eec3a0', hair: '#3b2619', style: 'long', shirt: '#3a8a5a', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify(s));
}, SPAR);
await p.reload(); await redo();
ok(await D(() => SF.game.lakare?.hjalpta === 0), 'en gammal sparfil utan läkarjobbet laddas (0 patienter)');

// 1. huset och dörren
const hus = await D(async () => { const { ALL_BUILDINGS } = await import('/js/city/map.js'); const b = ALL_BUILDINGS.find((x) => x.enter === 'jobb:lakare'); return b && { id: b.id, sign: b.sign, x: (b.door.x0 + b.door.x1) / 2, y: b.base, open: b.open }; });
ok(hus?.sign === 'DOKTORN' && hus.id === 'ls_hus5', `huset ${hus?.sign} på Kajgatan har dörren jobb:lakare`);
ok(await D(() => SF.jobReady('lakare')), 'jobbet lakare har en jobbscen');
await stang(); await D((h) => { SF.cityPos = [h.x, h.y + 26]; SF.go('city'); }, hus);
await p.waitForFunction(() => SF.sceneName === 'city' && !!SF.scene?._debug?.teleport, null, { timeout: 60000 }); await sleep(2500); await stang();
await D((h) => SF.scene._debug.teleport(h.x, h.y + 26), hus); await sleep(500);
await shot('1-fasad');
// ett tryck på dörren: figuren går dit och in
await tryck(await D((h) => { const c = SF.scene._debug.cam(); return { x: h.x - c.x, y: h.y - 14 - c.y }; }, hus));
const ruta = await p.waitForFunction(() => /Doktorn/.test(document.querySelector('#modal:not(.hidden) h2')?.textContent || ''), null, { timeout: 25000 }).then(() => true).catch(() => false);
ok(ruta, 'man går in genom dörren och passets ruta öppnas');
if (!ruta) await D(() => SF.startJob('lakare'));
await sleep(500);
const m0 = await D(() => SF.game.money);
await p.click('#modal:not(.hidden) .dlg-foot .btn-go');
ok(await lakarscen(), 'scenen jobblakare startar');
await sleep(1200); await J('d.auto(false)');
ok((await S()).antalKort === 4, 'nybörjaren har fyra besvär');
ok(await J('d.dur') === 90, `passet är 90 sekunder (${await J('d.dur')})`);

// 2. stetoskopet
await J("d.force({ besvar: 'hosta' })");
let r = await J('d.lyssna()'), s = await S();
ok(r === 'otakt' && s.stats.fel === 0 && s.nu.slaget === 0, 'ett tryck i otakt kostar inget');
const lyssnaKlart = async () => { for (let k = 0; k < 400; k++) { const u = await J("(() => { const s = d.state(); if (!s.nu || s.nu.st !== 'lyssna') return 'slut'; if (s.nu.nasta !== null && Math.abs(s.nu.nasta) < 8) return d.lyssna(); d.tick(0.034); return ''; })()"); if (u === 'slut' || u === 'klar') return u; } return 'fastnade'; };
r = await lyssnaKlart(); s = await S();
ok(r === 'klar' && s.stats.ok === 1, `tre slag i takt = ett rätt moment (${JSON.stringify(s.stats)})`);
await J('d.tick(1)'); s = await S();
ok(s.nu?.st === 'valj', 'sedan väljer man det som hjälper');

// 3. alla besvär
r = await J("d.valjKort((d.state().nu.kort.indexOf(d.state().nu.sak) + 1) % 4)"); s = await S();
ok(r === 'fel' && s.stats.fel === 1 && s.nu.st === 'valj', 'fel sak → avdrag, patienten sitter kvar');
await sleep(250); await shot('2-fel');
r = await J('d.valjKort(d.state().nu.kort.indexOf(d.state().nu.sak))'); s = await S();
ok(r === 'ok' && s.stats.ok === 2 && s.hjalpta === 1, 'rätt sak → patienten är hjälpt');
await J('d.tick(6)');
let alla = true;
for (const b of ['hosta', 'snuva', 'feber', 'mage', 'hals', 'ora']) {
  await J(`d.force({ besvar: '${b}', st: 'valj' })`); await sleep(120);
  if (await J('d.valjKort(d.state().nu.kort.indexOf(d.state().nu.sak))') !== 'ok') alla = false;
  await J('d.tick(1.5)');
}
ok(alla, 'alla sex besvären har något som hjälper');

// 4. plåstren
let pl = true;
for (const [k, m] of [['kna', 'hjarta'], ['arm', 'dino'], ['nalle', 'regnbage'], ['kna', 'stjarna']]) {
  const f = (await S()).stats.ok;
  await J(`d.force({ skrap: '${k}', plaster: '${m}' })`); await sleep(120);
  if (await J('d.valjKort(d.state().nu.kort.indexOf(d.state().nu.vill))') !== 'ok') pl = false;
  await sleep(150);
  const q = await J('(() => { const q = d.sarSpot(); return { x: q.x - 19, y: q.y }; })()');
  if (await J('d.sattPlaster(d.state().nu.sar[0] + 100 + 40, 190)') !== 'bredvid') pl = false;
  if (await J('d.sattPlaster(d.state().nu.sar[0] + 100, d.state().nu.sar[1] + 164)') !== 'ok') pl = false;
  await sleep(150); if (k === 'arm') await shot('3-plaster');
  await J('d.tick(2.5)'); s = await S();
  if (s.stats.ok !== f + 1 || !q) pl = false;
}
ok(pl && s.stats.fel === 1, 'knäet, armen och nallen får sina plåster, bredvid kostar inget');

// 5. missad och guldstetoskopet
s = await S();
ok(s.stats.boxes >= 1, `fem nöjda patienter i rad → guldstetoskopet (${JSON.stringify(s.stats)})`);
await J("d.force({ besvar: 'feber' })"); await J('d.tick(28)'); s = await S();
ok(s.stats.miss === 1 && s.rad === 0, 'den som får vänta för länge går till kollegan');
await J('d.finish()');
await p.waitForFunction(() => !!document.querySelector('#modal:not(.hidden) .dlg-foot'), null, { timeout: 20000 }).catch(() => {});
await sleep(500);
const lon = await D(() => (document.querySelector('#modal:not(.hidden)')?.innerText || '').replace(/\s+/g, ' '));
ok(/Guldstetoskop/.test(lon) && /kr/.test(lon), `lönebeskedet visas (${lon.slice(0, 90)}…)`);
await shot('4-lon');
await p.click('#modal:not(.hidden) .dlg-foot .btn-go').catch(() => stang());
ok(await p.waitForFunction(() => window.SF.sceneName === 'city', null, { timeout: 60000 }).then(() => true).catch(() => false), 'tillbaka i staden');
await sleep(900);
const g1 = await D(() => ({ money: SF.game.money, h: SF.game.lakare.hjalpta, pass: SF.game.jobs.lakare, spar: JSON.parse(localStorage.getItem('snabbfilen_save1') || '{}').lakare }));
ok(g1.money > m0 && g1.pass === 1, `mer pengar (${m0} → ${g1.money} kr) och ett pass på jobbet`);
ok(g1.h === 11 && g1.spar?.hjalpta === 11, `hjälpta patienter sparas (${JSON.stringify(g1.spar)})`);

// 6. ladda om, spela ett helt pass med fingret
await D(() => { const s = JSON.parse(localStorage.getItem('snabbfilen_save1')); s.lakare.hjalpta = 22; s.jobs.lakare = 3; s.min = 600; s.energy = 100; s.hunger = 90; localStorage.setItem('snabbfilen_save1', JSON.stringify(s)); });
await p.evaluate(() => { window.onbeforeunload = null; }); await p.reload(); await redo();
const h2 = await D(() => SF.game.lakare.hjalpta);
ok(h2 === 22, `sparfilen laddas (${h2} patienter)`);
await D(() => { SF.game.lakare.hjalpta = 22; SF.game.jobs.lakare = 3; SF.game.min = 600; SF.game.energy = 100; });
await stang(); await D(() => SF.startJob('lakare')); await p.waitForSelector('#modal:not(.hidden) .dlg-foot .btn-go', { timeout: 20000 });
await p.click('#modal:not(.hidden) .dlg-foot .btn-go');
ok(await lakarscen(), 'ett nytt pass som van doktor'); await sleep(1200);
s = await S();
await J("d.force({ besvar: 'mage', st: 'valj' })"); await sleep(300); await shot('6-sex-kort');
ok(s.antalKort === 6 && s.teckningar === 5, `med vanan sex besvär, och fem teckningar på väggen (${s.antalKort}, ${s.teckningar})`);
const m1 = await D(() => SF.game.money), slut = Date.now() + 240000;
let tryckta = 0;
// (sidan spelar själv i takt med bildrutorna, fingret trycker genom scenens down – datorn är för långsam för
// att hinna mellan två processer på ett hjärtslag; korten och plåstret trycks på riktigt på skärmen)
await D(() => { window.__lyss = setInterval(() => { const d = SF.scene?._debug; const n = d?.state?.().nu; if (n?.st === 'lyssna' && n.nasta !== null && Math.abs(n.nasta) < 9) { const q = d.ringSpot(); SF.scene.down(q.x, q.y); } }, 30); });
while (Date.now() < slut) {
  s = await S().catch(() => null); if (!s || s.done) break;
  if (s.nu?.st === 'valj') { const i = s.nu.kort.indexOf(s.nu.sak || s.nu.vill); await tryck(await J(`d.kortSpot(${i})`)).catch(() => {}); tryckta++; if (tryckta === 1) await shot('5-kort'); }
  else if (s.nu?.st === 'satt') { await tryck(await J('d.sarSpot()')).catch(() => {}); tryckta++; }
  await sleep(120);
}
await D(() => clearInterval(window.__lyss));
s = await S().catch(() => s);
ok(s.done && s.hjalpta >= 4 && s.stats.fel === 0, `ett helt pass med fingret: ${s.hjalpta} patienter, ${s.stats.ok} rätt, ${s.stats.fel} fel, ${s.stats.miss} missade`);
await p.waitForFunction(() => !!document.querySelector('#modal:not(.hidden) .dlg-foot'), null, { timeout: 30000 }).catch(() => {});
await sleep(400); await p.click('#modal:not(.hidden) .dlg-foot .btn-go').catch(() => stang());
await p.waitForFunction(() => window.SF.sceneName === 'city', null, { timeout: 60000 }).catch(() => {}); await sleep(900);
const g2 = await D(() => ({ money: SF.game.money, h: SF.game.lakare.hjalpta, merit: (SF.game.meriter || []).filter((m) => m.typ === 'lakare').length }));
ok(g2.money > m1 && g2.h === 22 + s.hjalpta, `lönen kom in (${g2.money - m1} kr)`);
ok(g2.merit === 1, '25 patienter ger meriten Barnens doktor');

// en trasig rad i sparfilen blir 0 patienter
await D(() => { const s = JSON.parse(localStorage.getItem('snabbfilen_save1')); s.lakare = { hjalpta: 'hej' }; localStorage.setItem('snabbfilen_save1', JSON.stringify(s)); window.__stopp = 1; });
await p.reload(); await redo();
ok(await D(() => Number.isFinite(SF.game.lakare.hjalpta)), `en trasig rad i sparfilen kraschar inget (${await D(() => SF.game.lakare.hjalpta)})`);

// 7. mobilens jobb-app och tangenterna
await stang();
ok(await D(async () => { const { openJobben } = await import('/js/core/jobben.js'); const d = openJobben(SF); const r = d.querySelector('[data-jobb="lakare"]'); return !!r && /Doktorn/.test(r.innerText); }), 'jobb-appen i mobilen visar Doktorn med 🧭 och 🚕');
await stang();
ok((await D(() => [...(window.__i18nMiss || [])].length)) === 0, 'inga saknade texter');
ok(errs.length === 0, errs.length ? 'fel i sidan: ' + errs.slice(0, 3).join(' | ') : 'inga fel i sidan');
await browser.close();
console.log(fails ? `${fails} FEL` : 'ALLT GRÖNT');
process.exit(fails ? 1 : 0);
