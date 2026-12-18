// Funktionstest av DISCOT i Musikpaviljongen (js/scenes/disco.js):
//   1. kartan: paviljongen har enter 'disco' och öppettider 19–23; på dagen visar den besked + tider
//   2. kvällen: in genom paviljongen, scenen har dörren, DJ:n, dansgolvet, högtalarna och saftbaren
//   3. dansgolvet: figuren dansar (glädje en gång om dagen)
//   4. dansbattlen: DJ:n visar en följd, rätt följd ger nästa runda, fel steg avslutar; rekord + prispengar
//      första gången om dagen, meriten Discostjärna vid 7 rundor (en gång)
//   5. saftbaren: en smoothie kostar 25 kr och ger energi
//   6. sparfilen: g.disco överlever omladdning; discot stänger 23
//   node tools/disco-test.mjs      (servern på 8788; annan port: SMOKE_PORT=8791 eller PORT=…)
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
await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu&world=disco${Date.now().toString(36)}`);
await p.evaluate(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Dansaren', look: { skin: '#eec3a0', hair: '#3b2619', style: 'long', shirt: '#ff4fa3', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 12 * 60, money: 2000, hunger: 70, energy: 60, home: 'lagenhet', fridge: {}, jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' } }));
});
await p.reload();
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 20000 });
await p.waitForTimeout(700);
const sleep = (ms) => p.waitForTimeout(ms);
const D = (fn, arg) => p.evaluate(fn, arg);
const until = async (fn, ms = 12000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn, arg)) return true; await sleep(100); } return false; };
const modalText = () => D(() => (document.querySelector('#modal:not(.hidden)')?.textContent || ''));
const clickBtn = (re) => D((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('#modal button')].find((x) => r.test(x.textContent) && !x.disabled); if (!b) return false; b.click(); return true; }, re.source);
const closeDlg = () => D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const shot = async (n) => { if (SHOT) await p.screenshot({ path: `${SHOT}/disco-${n}.png` }); };
await closeDlg();

// ---------- 1. kartan ----------
ok(await D(async () => { const M = await import('/js/city/map.js'); const b = M.ALL_BUILDINGS.find((x) => x.id === 'paviljong'); return !!b && b.enter === 'disco' && b.open?.[0] === 19 && b.open?.[1] === 23 && M.ENTER_RE.test('disco'); }), 'kartan: paviljongen leder till discot kl 19–23');
await D(() => { SF.game.min = 12 * 60; SF.go('city'); }); await sleep(1200);
const pav = await D(async () => { const M = await import('/js/city/map.js'); const b = M.ALL_BUILDINGS.find((x) => x.id === 'paviljong'); return { x: b.door.x0 + 12, y: b.base + 8 }; });
await D((q) => SF.scene._debug.teleport(q.x, q.y), pav); await sleep(300);
ok(await D(() => SF.scene._debug.enter('paviljong')), 'paviljongen har en ingång');
ok(await until(() => /Discokväll/.test(document.querySelector('#modal:not(.hidden)')?.textContent || ''), 8000), 'på dagen: rutan berättar om discokvällen');
ok(/19/.test(await modalText()), 'rutan visar tiden 19');
await shot('1-dag');
await closeDlg();

// ---------- 2. in på kvällen ----------
await D(() => { SF.game.min = 20 * 60; }); await sleep(200);
ok(await D(() => SF.scene._debug.enter('paviljong')), 'in i paviljongen på kvällen');
ok(await until(() => SF.sceneName === 'disco', 20000), 'scenen är discot');
await sleep(1200);
const spots = await D(() => SF.scene._debug.spots());
for (const id of ['dorr', 'dj', 'dansgolv', 'hogtalare0', 'hogtalare1', 'bar']) ok(spots.includes(id), `discot har ${id}`);
await shot('2-inne');

// ---------- 3. dansgolvet ----------
const l0 = await D(() => SF.game.lycka);
await D(() => SF.scene._debug.act('dansgolv')); await sleep(400);
ok(await D(() => SF.scene._debug.dansar()), 'figuren dansar');
ok(await D(() => SF.game.lycka) >= l0, 'dansen ger glädje (eller redan full)');
await D(() => SF.scene._debug.teleport(240, 128)); await D(() => SF.scene._debug.act('dansgolv')); await sleep(700);
await shot('3-dansar');
await D(() => SF.scene._debug.act('hogtalare0')); await sleep(200);
ok(await D(() => SF.scene._debug.tema()) === 1, 'högtalaren byter ljusshow');

// ---------- 4. dansbattlen ----------
const m0 = await D(() => SF.game.money);
await D(() => SF.scene._debug.act('dj'));
ok(await until(() => !!SF.scene._debug.battle(), 5000), 'DJ:n öppnar dansbattlen');
ok(/Dansbattle/.test(await modalText()), 'rutan heter Dansbattle');
const spelaRunda = async () => {
  ok(await until(() => { const b = SF.scene._debug.battle(); return b && b.seq() && !b.visar(); }, 15000), 'din tur');
  const seq = await D(() => SF.scene._debug.battle().seq());
  for (const k of seq) await D((k) => SF.scene._debug.battle().trampa(k), k);
  return seq.length;
};
const n1 = await spelaRunda();
ok(n1 === 3, `första rundan har 3 steg (${n1})`);
ok(await until(() => SF.scene._debug.battle()?.runda() === 1, 3000), 'runda 1 klar');
await shot('4-battle');
const n2 = await spelaRunda();
ok(n2 === 4, `andra rundan har 4 steg (${n2})`);
ok(await until(() => { const b = SF.scene._debug.battle(); return b && b.seq()?.length === 5 && !b.visar(); }, 15000), 'tredje rundan väntar');
const fel = await D(() => { const b = SF.scene._debug.battle(); const k = b.seq()[0]; return ['v', 'u', 's', 'h'].find((x) => x !== k); });
await D((k) => SF.scene._debug.battle().trampa(k), fel);
ok(await until(() => /Fel steg/.test(document.querySelector('#modal')?.textContent || ''), 3000), 'fel steg avslutar battlen');
ok(/2 rundor/.test(await modalText()), 'resultatet: 2 rundor');
await shot('5-slut');
const m1 = await D(() => SF.game.money);
ok(m1 - m0 === 20, `prispengar 10 kr per runda (${m1 - m0})`);
ok(await D(() => SF.game.disco.best) === 2, 'rekordet är 2');
ok(await clickBtn(/En gång till/), 'en gång till');
ok(await until(() => !!SF.scene._debug.battle(), 5000), 'ny battle');
await closeDlg();
// andra battlen samma dag: inga prispengar; 7 rundor ger meriten en gång
const m2 = await D(() => SF.game.money);
await D(() => SF.scene._debug.belona(7));
ok(await D(() => SF.game.money) === m2, 'andra battlen samma dag ger inga prispengar');
ok(await D(() => SF.game.meriter.filter((m) => m.typ === 'disco').length) === 1, 'meriten Discostjärna vid 7 rundor');
await D(() => SF.scene._debug.belona(8));
ok(await D(() => SF.game.meriter.filter((m) => m.typ === 'disco').length) === 1, 'meriten bara en gång');
ok(await D(() => SF.game.disco.best) === 8, 'rekordet är 8');
await closeDlg();

// ---------- 5. saftbaren ----------
await D(() => { SF.game.min = 20 * 60; SF.game.energy = 50; });
const m3 = await D(() => SF.game.money);
await D(() => SF.scene._debug.act('bar')); await sleep(300);
ok(/Saftbaren/.test(await modalText()), 'saftbaren öppnas');
await shot('6-bar');
ok(await D(() => { const b = document.querySelector('#modal [data-dryck="smoothie"]'); if (!b) return false; b.click(); return true; }), 'köp en smoothie');
ok(m3 - (await D(() => SF.game.money)) === 25, 'smoothien kostar 25 kr');
ok(await D(() => SF.game.energy) === 60, 'smoothien ger +10 energi');

// ---------- 6. sparfilen och stängning ----------
await D(() => SF.game.save());
const saved = await D(() => JSON.parse(localStorage.getItem('snabbfilen_save1')).disco);
ok(saved && saved.best === 8, 'g.disco sparas');
await D(() => { SF.game.min = 22 * 60 + 58; });
await D(() => SF.scene._debug.kop('saft')); await sleep(1500);
ok(await until(() => SF.sceneName === 'city', 5000), 'discot stänger 23 – ut i parken');
// ritning i staden på discokvällen
await D(() => { SF.game.min = 21 * 60; }); await sleep(600);
await shot('7-paviljong');

ok(!errs.length, `inga fel i konsolen${errs.length ? ': ' + errs.slice(0, 4).join(' | ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
