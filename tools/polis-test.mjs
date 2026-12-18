// Funktionstest av POLISEN (Kajgatan i Linnéstaden, js/jobs/jobb-polis.js):
//   1. kartan: POLISEN (förr Kajgatan 18) har dörren jobb:polis, fasaden ritas, jobbet har en jobbscen
//   2. konfrontationen: fem personer, bara en stämmer på hela signalementet; rätt → lön, fel person → fel
//      (fallet fortsätter), för länge → tjuven smet
//   3. fem rätt i rad = guldstjärnan; klick och tangenterna 1–5 pekar ut
//   4. passet slutar med lönebesked och tillbaka i staden med mer pengar
//   node tools/polis-test.mjs      (servern på 8788; annan port: SMOKE_PORT=8791; SHOT=mapp för bilder)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const SHOT = process.env.SHOT || '';
let fails = 0;
const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fails++; };
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1200, height: 760 } });
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && !/favicon|ERR_|404/.test(m.text()) && errs.push(m.text()));
const sleep = (ms) => p.waitForTimeout(ms);
await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu&world=polis${Date.now().toString(36)}`);
await p.evaluate(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Polisen', look: { skin: '#eec3a0', hair: '#3b2619', style: 'short', shirt: '#3a8a5a', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 5, min: 10 * 60, money: 300, hunger: 70, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } }));
});
await p.reload();
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await sleep(900);
const D = (fn, a) => p.evaluate(fn, a);
const J = (fn, a) => p.evaluate(([f, a]) => (new Function('d', 'g', 'a', 'return (' + f + ')(d, g, a)'))(SF.scene._debug, SF.game, a), [fn.toString(), a]);
const stang = () => D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const head = () => D(() => document.querySelector('#modal:not(.hidden) h2')?.textContent || '');
const shot = async (n) => { if (SHOT) await p.screenshot({ path: `${SHOT}/polis-${n}.png` }); };

// 1. dörren
await D(async () => { const { ALL_BUILDINGS } = await import('/js/city/map.js'); const b = ALL_BUILDINGS.find((x) => x.id === 'ls_hus4'); window.__pol = { enter: b.enter, sign: b.sign, x: (b.door.x0 + b.door.x1) / 2, y: b.base }; });
const hus = await D(() => window.__pol);
ok(hus.enter === 'jobb:polis' && /POLIS/.test(hus.sign), `Kajgatan har POLISEN med dörren ${hus.enter}`);
await stang(); await D((h) => { SF.cityPos = [h.x, h.y + 12]; SF.go('city'); }, hus); await sleep(1800); await stang();
ok(await D(() => SF.jobReady('polis')), 'jobbet polis har en jobbscen');
await D((h) => { SF.scene._debug.teleport(h.x, h.y + 14); }, hus); await sleep(600);
await shot('1-fasad');
await D(() => SF.startJob('polis'));
await p.waitForFunction(() => /Polisen/.test(document.querySelector('#modal:not(.hidden) h2')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
const h2 = await head();
ok(/Polisen/.test(h2), `passets ruta öppnas (${h2})`);
const m0 = await D(() => SF.game.money);
await p.click('#modal:not(.hidden) .dlg-foot .btn-go');
ok(await p.waitForFunction(() => window.SF.sceneName === 'jobbpolis', null, { timeout: 15000 }).then(() => true).catch(() => false), 'scenen jobbpolis startar');
await sleep(1500);
await shot('2-konfrontation');
await J((d) => d.auto(false));
await J((d) => d.tick(3));

// 2. konfrontationen
const lika = (a, b) => ['hatt', 'troja', 'har', 'glas'].every((k) => a[k] === b[k]);
let unik = true;
for (let k = 0; k < 30; k++) {
  await J((d) => d.force());
  const s = await J((d) => d.state());
  const traff = s.fall.rad.filter((q) => lika(q, s.fall.tjuv)).length;
  if (s.fall.rad.length !== 5 || traff !== 1 || !lika(s.fall.rad[s.fall.svar], s.fall.tjuv)) unik = false;
}
ok(unik, '30 fall: fem personer och bara en stämmer på signalementet');
let svar = await J((d) => d.force({ hatt: 1, troja: 2, har: 0, glas: true }));
const fel = (svar + 1) % 5;
let r = await J((d, g, a) => d.pekaUt(a), fel);
let s = await J((d) => d.state());
ok(r === 'fel' && s.stats.fel === 1 && s.fall.st === 'vantar', `fel person → avdrag, fallet fortsätter (${JSON.stringify(s.stats)})`);
r = await J((d, g, a) => d.pekaUt(a), svar);
s = await J((d) => d.state());
ok(r === 'ok' && s.stats.ok === 1, `rätt person → lön (${JSON.stringify(s.stats)})`);
await J((d) => d.tick(0.5));
await shot('3-ratt');
await J((d) => d.tick(3));
await J((d) => d.force());
await J((d) => d.tick(14));
s = await J((d) => d.state());
ok(s.stats.miss === 1, `för länge → tjuven smet (${JSON.stringify(s.stats)})`);
await J((d) => d.tick(3));

// 3. fem i rad, klick och tangenter
for (let k = 0; k < 5; k++) { const j = await J((d) => d.force()); await J((d, g, a) => d.pekaUt(a), j); await J((d) => d.tick(3)); }
s = await J((d) => d.state());
ok(s.stats.boxes === 1 && s.stats.ok === 6, `fem rätt i rad → guldstjärnan (${JSON.stringify(s.stats)})`);
svar = await J((d) => d.force());
await D((k) => SF.scene.key(String(k + 1)), svar);
s = await J((d) => d.state());
ok(s.stats.ok === 7, `tangenten ${svar + 1} pekar ut (${JSON.stringify(s.stats)})`);
await J((d) => d.tick(3));
svar = await J((d) => d.force());
const ps = await J((d, g, a) => d.personSpot(a), svar); await D((q) => SF.scene.down(q.x, q.y), ps);
s = await J((d) => d.state());
ok(s.stats.ok === 8, `klick på personen pekar ut (${JSON.stringify(s.stats)})`);

// 4. passet slutar
await J((d) => d.finish());
await p.waitForFunction(() => !!document.querySelector('#modal:not(.hidden)'), null, { timeout: 15000 }).catch(() => {});
await sleep(400);
const lon = await D(() => (document.querySelector('#modal:not(.hidden)')?.innerText || '').replace(/\s+/g, ' '));
ok(/kr/.test(lon), `lönebeskedet visas (${lon.slice(0, 80)}…)`);
await shot('4-lon');
await p.click('#modal:not(.hidden) .dlg-foot .btn-go').catch(() => stang());
const ute = await p.waitForFunction(() => window.SF.sceneName === 'city', null, { timeout: 15000 }).then(() => true).catch(() => false);
await sleep(800);
ok(ute && (await D(() => SF.game.money)) > m0, `tillbaka i staden med mer pengar (${await D(() => SF.game.money)} kr, var ${m0})`);
await stang();

ok(errs.length === 0, errs.length ? 'fel i sidan: ' + errs.slice(0, 3).join(' | ') : 'inga fel i sidan');
await browser.close();
console.log(fails ? `${fails} FEL` : 'ALLT GRÖNT');
process.exit(fails ? 1 : 0);
