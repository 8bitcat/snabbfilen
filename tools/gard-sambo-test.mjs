// Spelarbugg 19 dec (4EHIS): «me and my husband just got the farm house but i can't access the barn to feed animals or
// the farmers shop due to it saying i need to buy the farm house but he bought it and i pay rent».
// Funktionstest: den som flyttar in hos sin sambo på Gården (game.js flyttaIhop, roll 'inflyttad') är bonde också:
//   1. inflyttad på Gården → gårdens djur finns, ladugården öppnas och djuren går att fodra
//   2. gårdsbutiken säger inte att burken är tom
//   3. ett spel som redan flyttat in utan djur (sparfil från före rättningen) får dem när det läses in
//   4. SAMMA gårdsdjur (Carl 19 dec): den inflyttade tar över värdens djur, och en ändring (fodra, köpa ett djur)
//      följer med det delade hemmet till den andra. En platshållare skriver aldrig över värdens gård.
//   node tools/gard-sambo-test.mjs      (servern på 8788; annan port: SMOKE_PORT=8791 eller PORT=…)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
let fails = 0;
const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fails++; };
const errs = [];
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1200, height: 760 } });
p.on('pageerror', (e) => errs.push(e.message));
const sleep = (ms) => p.waitForTimeout(ms);
const D = (fn, arg) => p.evaluate(fn, arg);
const title = () => D(() => document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || '');
const toasts = () => D(() => [...document.querySelectorAll('#toasts .toast')].map((t) => t.textContent).join(' | '));
const closeDlg = () => D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
async function starta(save) {
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&world=gs${Date.now().toString(36)}`);
  await p.evaluate((s) => { localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Sambon', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'long', shirt: '#3a8a5a', pants: '#2d3a5c' }, color: '#ffd23f' })); localStorage.setItem('snabbfilen_save1', JSON.stringify(s)); }, save);
  await p.reload();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  await sleep(800); await closeDlg();
}
const SAVE = { v: 1, day: 3, min: 10 * 60, money: 3000, hunger: 80, energy: 90, home: 'lagenhet', fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false, lycka: 60 };

// ---------- 1. flytta in hos sambon på Gården ----------
await starta(SAVE);
const VARD = { deco: {}, odling: null, bonde: { djur: { hona: 9, ko: 3, far: 5 }, fodrad: 1, agg: 0, mjolkat: 0, klippt: 0, ull: 7 } };
await D((snap) => SF.game.flyttaIhop({ key: 'k-test', namn: 'Maken', hem: 'gard', roll: 'inflyttad', hu: 'hu1', snap }), VARD);
const delat = await D(() => SF.game.bonde);
ok(delat.djur.hona === 9 && delat.djur.ko === 3 && delat.djur.far === 5 && delat.ull === 7 && !delat.auto, `samma gårdsdjur som maken direkt vid inflytten (${JSON.stringify(delat.djur)}, ull ${delat.ull})`);
const B = await D(() => ({ home: SF.game.home, bonde: SF.game.bonde, har: SF.game.bondeHar(), hyra: SF.game.hyra }));
ok(B.home === 'gard' && B.har && B.bonde?.djur?.ko === 3, `inflyttad på Gården: bonde med djuren (${JSON.stringify(B.bonde?.djur)}), hyra ${B.hyra} kr`);
await D(() => { SF.landetFran = { y: 200 }; SF.go('landet'); }); await sleep(1800);
await D(() => { SF.game.bonde.fodrad = SF.game.day - 2; });
await D(() => SF.scene._debug.act('lada')); await sleep(300);
const t1 = await title(), ts1 = await toasts();
ok(!/köp Gården/.test(ts1) && /Ladugården/i.test(t1), `ladugården öppnas («${t1}»), inte «köp Gården»`);
const m0 = await D(() => SF.game.money);
const f = await D(() => SF.game.fodra());
ok(f.ok && (await D(() => SF.game.djurMatta())) && (await D(() => SF.game.money)) < m0, 'djuren går att fodra');
await closeDlg();
await D(() => SF.scene._debug.act('butik')); await sleep(300);
ok(!/Burken är tom/.test(await toasts()) && !!(await title()), `gårdsbutiken öppnas («${await title()}»)`);
await closeDlg();

// fodrat och ett nytt får → följer med det delade hemmet (samboSnap) till maken
const v0 = await D(() => SF.game.sambo.ver);
await D(() => { SF.game.money += 2000; SF.game.kopDjur('far'); SF.game.save(); });
const ut = await D(() => ({ snap: SF.game.samboSnap().bonde, ver: SF.game.sambo.ver, dag: SF.game.day }));
ok(ut.snap && ut.snap.djur.far === 6 && ut.snap.fodrad === ut.dag && ut.ver > v0, `ändringen följer med till maken (får ${ut.snap?.djur?.far}, fodrad dag ${ut.snap?.fodrad}, version ${v0} → ${ut.ver})`);
// maken köper en ko → hans nyare kopia tas över
await D(() => SF.game.samboAdopt({ deco: {}, odling: null, bonde: { djur: { hona: 9, ko: 4, far: 6 }, fodrad: SF.game.day, agg: 0, mjolkat: 0, klippt: 0, ull: 7 } }, SF.game.sambo.ver + 1, Date.now()));
ok((await D(() => SF.game.bonde.djur.ko)) === 4, 'makens nya ko syns hos henne också');
// flytta isär: gården var makens – hon får tillbaka det hon hade (ingen gård)
await D(() => SF.game.flyttaIsar());
ok((await D(() => ({ h: SF.game.home, b: SF.game.bonde }))).h === 'lagenhet' && !(await D(() => SF.game.bondeHar())), 'flytta isär: tillbaka till Lägenheten, gården stannar hos maken');

// ---------- 2. en sparfil från före rättningen: inflyttad på Gården utan djur ----------
await starta({ ...SAVE, home: 'gard', bonde: null, sambo: { key: 'k-test', namn: 'Maken', hem: 'gard', roll: 'inflyttad', hu: 'hu1', sedan: 1, ver: 1, stamp: Date.now(), egen: { home: 'lagenhet', deco: {}, odling: null } } });
const B2 = await D(() => ({ home: SF.game.home, sambo: !!SF.game.sambo, har: SF.game.bondeHar(), djur: SF.game.bonde?.djur }));
ok(B2.home === 'gard' && B2.sambo && B2.har && B2.djur?.hona === 6, `gammal sparfil: djuren kommer när spelet läses in (${JSON.stringify(B2.djur)})`);
ok(await D(() => SF.game.bonde.auto === true && !SF.game.samboSnap().bonde), 'platshållaren skickas inte – den skriver aldrig över makens gård');
// makens synk kommer (samma version som hennes) → hon tar hans gårdsdjur
await D(() => SF.game.samboAdopt({ ...SF.game.samboSnap(), bonde: { djur: { hona: 9, ko: 3, far: 5 }, fodrad: SF.game.day, agg: 0, mjolkat: 0, klippt: 0, ull: 7 } }, SF.game.sambo.ver, SF.game.sambo.stamp));
const B3 = await D(() => SF.game.bonde);
ok(B3.djur.hona === 9 && !B3.auto, `makens gård kommer fram: samma djur (${JSON.stringify(B3.djur)})`);

await browser.close();
ok(!errs.length, `inga fel i sidan${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
console.log(fails ? `\n✗ ${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
