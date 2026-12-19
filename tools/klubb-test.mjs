// Funktionstest av NEONKLUBBEN (Kajgatan 8, js/scenes/klubb.js):
//   1. fasaden: NEONKLUBBEN har dörren klubb, öppet 16–24; in genom dörren på kvällen
//   2. scenen: bandet, baren, dansgolvet, folket (minst 30 gäster), inga fel
//   3. baren: köp en alkoholfri drink → pengar, energi, glaset i handen; skåla med en gäst → glädje
//   4. dansa, sätta sig på en barpall, önska en låt, stroboskopet av/på
//   node tools/klubb-test.mjs   (SMOKE_PORT=62058; SHOT=mapp för bilder)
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
const shot = async (n) => { if (SHOT) await p.screenshot({ path: `${SHOT}/klubb-${n}.png` }); };
const stang = () => D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const K = (fn, a) => p.evaluate(([f, a]) => (new Function('d', 'a', 'return (' + f + ')(d, a)'))(SF.scene._debug, a), [fn.toString(), a]);

await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu&world=klubb${Date.now().toString(36)}`);
await D(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_strobe', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Klubbgästen', look: { skin: '#eec3a0', hair: '#3b2619', style: 'long', shirt: '#ff3fa8', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 5, min: 19 * 60, money: 300, hunger: 60, energy: 60, home: 'rum', fridge: {}, jobs: {}, earned: 0, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } }));
});
await p.reload();
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await sleep(800); await stang();

// 1. fasaden och dörren
await D(async () => { const { ALL_BUILDINGS } = await import('/js/city/map.js'); const b = ALL_BUILDINGS.find((x) => x.id === 'ls_hus2'); window.__k = { enter: b.enter, sign: b.sign, open: b.open, x: (b.door.x0 + b.door.x1) / 2, y: b.base }; });
const hus = await D(() => window.__k);
ok(hus.enter === 'klubb' && /NEONKLUBBEN/.test(hus.sign) && hus.open?.[0] === 16, `Kajgatan 8 är NEONKLUBBEN (${hus.enter}, ${hus.open})`);
await D((h) => { SF.cityPos = [h.x, h.y + 22]; SF.go('city'); }, hus); await sleep(1800); await stang();
await D((h) => SF.scene._debug.teleport(h.x, h.y + 26), hus); await sleep(700);
await shot('0-fasad');
ok(await D(() => SF.hasScene?.('klubb')), 'scenen klubb finns');
await D(() => SF.scene._debug.enter('ls_hus2'));
ok(await p.waitForFunction(() => SF.sceneName === 'klubb', null, { timeout: 15000 }).then(() => true).catch(() => false), 'in genom dörren → klubben');
await sleep(1500);
const st0 = await K((d) => d.state());
ok(st0.gaster >= 30, `mycket folk: ${st0.gaster} gäster`);
for (const [i, x] of [[1, 0], [2, 128], [3, 256]]) { await K((d, x) => d.lockCam(x), x); await sleep(500); await shot(`${i}-vy`); }
await K((d) => d.lockCam(null));

// 3. baren och skålen
const m0 = await D(() => SF.game.money), e0 = await D(() => SF.game.energy);
ok(await K((d) => d.kop('mojito')), 'köper en jordgubbsmojito');
const st1 = await K((d) => d.state());
ok(st1.dryck === 'mojito', 'glaset i handen');
ok((await D(() => SF.game.money)) === m0 - 35 && (await D(() => SF.game.energy)) > e0, 'pengar dras och energin ökar');
await stang();
const glad0 = await D(() => SF.game.happy ?? SF.game.lycka ?? null);
await K((d) => d.lockCam(0)); await sleep(200);
const g0 = await K((d) => d.gast(14));   // första stamgästen i baren
await D(([x, y]) => SF.scene.down(x, y), [g0.x, g0.y]);
let skalat = false;
for (let i = 0; i < 20 && !skalat; i++) { await sleep(300); skalat = await D(() => [...document.querySelectorAll('.toast, #toast, .toasts > *')].some((e) => /Skålade/.test(e.textContent))); }
ok(skalat, 'skålar med en gäst');
await sleep(200); await shot('4-skal');

// 4. dansa, låten, stroboskopet, sätta sig
await K((d) => d.lockCam(null));
await K((d) => d.act('dansgolv')); await sleep(300);
ok((await K((d) => d.state())).dansar, 'dansar på dansgolvet');
await K((d) => d.onska(2)); await sleep(800);
ok((await K((d) => d.state())).lat === 'rock', 'önskad låt: Rocka loss');
let blixt = false;
for (let i = 0; i < 80 && !blixt; i++) { await sleep(60); blixt = await K((d) => d.blixt()); }
ok(blixt, 'stroboskopet blixtrar vid höjdpunkten');
await shot('5-dans');
await K((d) => d.strobo(false));
ok((await K((d) => d.state())).strobo === false, 'stroboskopet går att stänga av');
let blixt2 = false;
for (let i = 0; i < 80 && !blixt2; i++) { await sleep(60); blixt2 = await K((d) => d.blixt()); }
ok(!blixt2, 'inga blixtar när det är avstängt');
ok(await D(() => localStorage.getItem('snabbfilen_strobe') === '0'), 'valet sparas');
await K((d) => d.onska(3)); await sleep(1500); await shot('6-ballad');
await K((d) => d.act('pall2')); await sleep(300);
ok((await K((d) => d.state())).sitter === 'pall2', 'sitter på en barpall');
await K((d) => d.lockCam(0)); await sleep(400); await shot('7-pall');

ok(errs.length === 0, `inga fel i konsolen${errs.length ? ': ' + errs.slice(0, 3).join(' / ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
