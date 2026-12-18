// Funktionstest av TJUVJAKTEN (js/city/tjuvjakt.js) efter polispasset:
//   1. larm samma dag → en tjuv dyker upp i staden med larmrutan och tidsskylten
//   2. tryck på tjuven → figuren springer efter och tar honom: +50 kr, fangade +1, meriten vid fem, larmet borta
//   3. tiden tar slut → tjuven kommer undan, inga pengar, larmet borta
//   4. larm från en annan dag → ingen tjuv
//   node tools/tjuvjakt-test.mjs   (SMOKE_PORT=62058; SHOT=mapp för bilder)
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
const D = (fn, a) => p.evaluate(fn, a);
const shot = async (n) => { if (SHOT) await p.screenshot({ path: `${SHOT}/tjuv-${n}.png` }); };

async function ladda(polis, money = 300) {
  await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu&world=tjuv${Date.now().toString(36)}`);
  await D(([polis, money]) => {
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Konstapeln', look: { skin: '#eec3a0', hair: '#3b2619', style: 'short', shirt: '#3a8a5a', pants: '#2d3a5c' }, color: '#ffd23f' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 5, min: 10 * 60, money, hunger: 70, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, polis, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } }));
  }, [polis, money]);
  await p.reload();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  await sleep(600);
  await D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
  await D(() => SF.go('city'));
  await p.waitForFunction(() => SF.sceneName === 'city', null, { timeout: 15000 });
  await sleep(2200);
}
const tjuv = () => D(() => SF.scene._debug.tjuv()?.tjuv() || null);
const toasts = () => D(() => [...document.querySelectorAll('.toast, #toast, .toasts > *')].map((e) => e.textContent).join(' | '));

// 1. larmet
await ladda({ fangade: 4, larm: 5 });
ok(await D(() => SF.game.polis?.larm === 5 && SF.game.polis?.fangade === 4), 'g.polis laddas från sparfilen');
let T = await tjuv();
ok(!!T, `en tjuv finns i staden (${T ? `${T.x | 0},${T.y | 0}` : 'ingen'})`);
const me = await D(() => SF.scene._debug.pos());
if (T) { const d = Math.hypot(T.x - me.x, T.y - me.y); ok(d > 40 && d < 320, `tjuven står en bit bort (${d | 0} px)`); }
ok(/Larm/.test(await toasts()), 'larmrutan visas');
await shot('1-larm');
// tjuven springer iväg när man kommer nära
await sleep(1500);
const T1 = await tjuv();
ok(T1 && (Math.abs(T1.x - T.x) + Math.abs(T1.y - T.y)) > 2, 'tjuven rör sig');

// 2. springa efter och ta honom
const m0 = await D(() => SF.game.money);
const c = await D(() => SF.scene._debug.cam());
const T2 = await tjuv();
await D(([x, y]) => SF.scene.down(x, y), [T2.x - c.x, T2.y - 20 - c.y]);
ok((await tjuv())?.folj === true, 'klick på tjuven → figuren springer efter');
await sleep(500);
await shot('2-jakt');
let fast = false;
for (let i = 0; i < 60 && !fast; i++) { await sleep(500); const t = await tjuv(); fast = !t || t.fast > 0; }
ok(fast, 'figuren hinner ikapp tjuven');
await shot('3-fast');
const g1 = await D(() => ({ money: SF.game.money, f: SF.game.polis.fangade, larm: SF.game.polis.larm, merit: (SF.game.meriter || []).some((m) => m.typ === 'tjuvjakt') }));
ok(g1.money === m0 + 50, `+50 kr (${m0} → ${g1.money})`);
ok(g1.f === 5, `fangade räknas upp (${g1.f})`);
ok(g1.larm === 0, 'larmet är borta');
ok(g1.merit, 'femte tjuven ger meriten Tjuvfångare');
await sleep(3000);
ok(!(await tjuv()), 'tjuven försvinner efter förlåt-repliken');
const sparat = await D(() => JSON.parse(localStorage.getItem('snabbfilen_save1') || '{}').polis);
ok(sparat?.fangade === 5 && sparat?.larm === 0, `sparfilen har polis ${JSON.stringify(sparat)}`);

// 3. tiden tar slut
await ladda({ fangade: 0, larm: 5 });
ok(!!(await tjuv()), 'ny tjuv vid nytt larm');
const m1 = await D(() => SF.game.money);
await D(() => SF.scene._debug.tjuv().tid(0.3));
await sleep(1200);
ok(!(await tjuv()), 'tjuven kommer undan när tiden är slut');
ok(await D(() => SF.game.polis.larm === 0 && SF.game.polis.fangade === 0), 'larmet borta, ingen fångad');
ok((await D(() => SF.game.money)) === m1, 'inga pengar när tjuven kom undan');
ok(/kom undan/.test(await toasts()), 'rutan säger att tjuven kom undan');

// 4. gammalt larm
await ladda({ fangade: 0, larm: 4 });
ok(!(await tjuv()), 'larm från en annan dag → ingen tjuv');

ok(errs.length === 0, `inga fel i konsolen${errs.length ? ': ' + errs.slice(0, 3).join(' / ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
