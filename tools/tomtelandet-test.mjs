// 🎅 TOMTELANDET (js/scenes/tomtelandet.js + js/tomtelandet/*) och jobbet TOMTENISSEN (js/jobs/jobb-tomte.js):
//   1. jultiden: i juli finns ingen rad TOMTELANDET i hållplatsdialogen, 12 december och 3 januari finns den, 7 januari inte
//   2. tomtebussen kostar 10 kr → man står vid hållplatsen på torget; platserna finns
//   3. Tomtemors bageri: julgröten kostar 30 kr och mättar
//   4. tomten ger en pepparkaka en gång per speldag; renarna, brevlådan och granen svarar
//   5. verkstaden: jobbet har en jobbscen, passets ruta, scenen jobbtomte startar
//   6. önskelappen: tre klappar varav exakt en rätt; rätt = lön, fel leksak/fel papper = fel, för långsamt = missad
//   7. rosetten: i det gröna = rätt, utanför = fel; åtta i rad = guldklockan; klick på klappen och tangenterna
//   8. lönebeskedet, tillbaka vid verkstadens dörr med mer pengar; bussen hem frågar; inga fel i sidan
//   9. länken pixelcity://tomtelandet (App Store-händelsen) tar en dit från staden
//   node tools/tomtelandet-test.mjs      (servern på 8788; SMOKE_PORT=… för en annan port; SHOTS=1 sparar bilder i tools/out)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788, SHOTS = !!process.env.SHOTS;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const DEC = new Date(2026, 11, 12, 10, 0).getTime(), JULI = new Date(2026, 6, 12, 10, 0).getTime(), JAN3 = new Date(2027, 0, 3, 10, 0).getTime(), JAN7 = new Date(2027, 0, 7, 10, 0).getTime();
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1100, height: 700 } });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && !/favicon|peer|ERR_|Failed to load resource|Could not connect|Lost connection/i.test(m.text()) && errs.push(m.text()));
await p.addInitScript((T) => { window.__presentNu = T; }, DEC);
await p.goto(`http://localhost:${PORT}/index.html?nomenu&world=tl${Date.now().toString(36)}`);
await p.evaluate(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Nisse', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 5, min: 13 * 60, money: 300, hunger: 40, energy: 80, home: 'rum', fridge: {}, jobs: {}, earned: 0, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] }, julkalender: { ar: 2026, oppnade: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] } }));
});
await p.reload();
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await p.evaluate(() => { window.__toasts = []; const T = document.querySelector('#toasts'); new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => window.__toasts.push(n.textContent)))).observe(T, { childList: true }); });
await sleep(900);
const D = (fn, a) => p.evaluate(fn, a);
const J = (fn, a) => p.evaluate(([f, a]) => (new Function('d', 'g', 'a', 'return (' + f + ')(d, g, a)'))(SF.scene._debug, SF.game, a), [fn.toString(), a]);
const stang = () => D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const head = () => D(() => document.querySelector('#modal:not(.hidden) h2')?.textContent || '');
const modal = () => D(() => (document.querySelector('#modal:not(.hidden)')?.innerText || '').replace(/\s+/g, ' '));
const toasts = () => D(() => window.__toasts.splice(0));
const money = () => D(() => SF.game.money);
if (SHOTS) await p.addStyleTag({ content: '#toasts { visibility: hidden !important; }' });
const bild = async (namn) => { if (SHOTS) await p.screenshot({ path: `tools/out/tomtelandet-${namn}.png` }); };
await stang(); await D(() => SF.go('city')); await sleep(1500); await stang();

// 1. jultiden
ok(await D(async ([a, b, c, d]) => { const { tomtelandetOppet: o } = await import('/js/tomtelandet/karta.js'); return !o(a) && o(b) && o(c) && !o(d); }, [JULI, DEC, JAN3, JAN7]), 'öppet 12 december och 3 januari, stängt 12 juli och 7 januari');
await D(async () => { const { busStopById } = await import('/js/city/map.js'); const s = busStopById('pixeltorget'); SF.scene._debug.teleport(s.x + 20, s.y + 6); }); await sleep(400);
const bs = await D(() => SF.scene._debug.busStop('pixeltorget'));
const oppnaBuss = async () => { for (let k = 0; k < 2; k++) { await stang(); await D((b) => SF.scene.down(b.x, b.y), bs); if (await p.waitForFunction(() => !!document.querySelector('#modal:not(.hidden) [data-skid]'), null, { timeout: 12000 }).then(() => true).catch(() => false)) return true; } return false; };
await D((T) => { window.__presentNu = T; }, JULI);
ok((await oppnaBuss()) && !(await D(() => !!document.querySelector('#modal [data-tomte]'))), 'i juli har hållplatsdialogen ingen rad TOMTELANDET');
await D((T) => { window.__presentNu = T; }, DEC);
const dlg = (await oppnaBuss()) && (await D(() => !!document.querySelector('#modal [data-tomte]')));
ok(dlg, 'i december har hållplatsdialogen raden TOMTELANDET');

// 2. bussen dit
const m0 = await money();
if (dlg) await D(() => document.querySelector('#modal [data-tomte]')?.click());
else { await stang(); await D(() => { SF.tomteFran = { buss: 'pixeltorget' }; SF.go('tomtelandet'); }); }
const kom = await p.waitForFunction(() => window.SF.sceneName === 'tomtelandet' && !!window.SF.scene?._debug?.pos, null, { timeout: 15000 }).then(() => true).catch(() => false);
await sleep(1600);
ok(kom && (await money()) === m0 - (dlg ? 10 : 0), 'tomtebussen tar en till Tomtelandet för 10 kr');
let pos = await D(() => SF.scene._debug.pos());
ok(pos.x < 140 && pos.y > 262 && pos.y < 412, `man kliver av vid hållplatsen (${Math.round(pos.x)}, ${Math.round(pos.y)})`);
const sp = await D(() => SF.scene._debug.spots());
ok(['buss', 'verkstad', 'bageri', 'tomten', 'renar', 'julgran', 'brevlada', 'slade', 'eld', 'snogubbe'].every((id) => sp.includes(id)), `platserna finns (${sp.join(', ')})`);
ok(await D(() => SF.scene._debug.spots().every((id) => { const g = SF.scene._debug.go(id); return SF.scene._debug.walkable(g[0], g[1]); })), 'man kan stå vid varje plats');
ok((await D(() => SF.scene._debug.renar().length)) === 3 && (await D(() => SF.scene._debug.nissar())) === 4, 'tre renar i hagen och fyra nissar på torget');
await toasts(); await bild('1-torget');

// 3. bageriet
await D(() => SF.scene._debug.act('bageri')); await sleep(300);
ok(/Tomtemors bageri/.test(await head()) && /Julgröt/.test(await modal()), `bageriets meny (${(await modal()).slice(0, 60)}…)`);
let m1 = await money(); const h1 = await D(() => SF.game.hunger);
await D(() => document.querySelector('#modal [data-vara="julgrot"]')?.click()); await sleep(300);
ok((await money()) === m1 - 30 && (await D(() => SF.game.hunger)) > h1 + 20, `julgröten kostar 30 kr och mättar (${await money()} kr, hunger ${h1.toFixed(0)} → ${(await D(() => SF.game.hunger)).toFixed(0)})`);
await toasts();

// 4. tomten, renarna, brevlådan, granen
await D(() => SF.scene._debug.act('tomten')); await sleep(300);
let ts = (await toasts()).join(' | ');
ok(/pepparkaka/.test(ts) && /Tomten/.test(await D(() => SF.scene._debug.prat() || '')), `tomten ger en pepparkaka (${ts.slice(0, 60)})`);
await D(() => SF.scene._debug.act('tomten')); await sleep(300);
ok(!/pepparkaka. \+10/.test((await toasts()).join(' | ')) && (await D(() => SF.game.tomtelandet.tomte)) === 5, 'bara en pepparkaka per speldag');
await D(() => SF.scene._debug.act('renar')); await sleep(200);
ok(/Stjärna/.test((await toasts()).join(' | ')), 'renen Stjärna låter sig klappas');
await D(() => SF.scene._debug.act('brevlada')); await sleep(200);
const b1 = (await toasts()).join(' | ');
await D(() => SF.scene._debug.act('brevlada')); await sleep(200);
ok(/lägger din önskelista/.test(b1) && /ligger redan/.test((await toasts()).join(' | ')), 'önskelistan postas en gång per dag');
await D(() => SF.scene._debug.act('julgran')); await sleep(200);
ok(/Granen/.test((await toasts()).join(' | ')), 'julgranen berättar');
await D(() => { SF.game.min = 19 * 60; }); await sleep(500);
ok(await D(() => SF.scene._debug.natt()), 'klockan 19 är det natt (norrsken)');
await D(() => SF.scene._debug.teleport(640, 330)); await sleep(700); await bild('2-natt');
await D(() => { SF.game.min = 13 * 60; }); await D(() => SF.scene._debug.teleport(1040, 350)); await sleep(700); await bild('2b-renarna');

// 5. verkstaden
ok(await D(() => SF.jobReady('tomtenisse')), 'jobbet tomtenisse har en jobbscen');
await D(() => SF.scene._debug.act('verkstad')); await sleep(400);
ok(/Tomtens verkstad/.test(await head()) && /Jobba/.test(await modal()), `verkstaden frågar om man vill jobba (${(await modal()).slice(0, 50)}…)`);
await D(() => { const b = [...document.querySelectorAll('#modal:not(.hidden) button')].find((x) => /Jobba/.test(x.textContent)); b?.click(); });
await p.waitForFunction(() => /Tomtens verkstad/.test(document.querySelector('#modal:not(.hidden) h2')?.textContent || '') && !!document.querySelector('#modal:not(.hidden) .dlg-foot .btn-go'), null, { timeout: 8000 }).catch(() => {});
ok(/Tomtens verkstad/.test(await head()), `passets ruta (${await head()})`);
const mJ = await money();
await p.click('#modal:not(.hidden) .dlg-foot .btn-go');
const inne = await p.waitForFunction(() => window.SF.sceneName === 'jobbtomte' && !!window.SF.scene?._debug?.state, null, { timeout: 15000 }).then(() => true).catch(() => false);
ok(inne, 'scenen jobbtomte startar');
await sleep(600);
await J((d) => d.auto(false));

// 6. önskelappen
// (rätt klapp ger ibland rosettsteget – knyt den då mitt i det gröna, så räknas den som rätt)
const taRatt = async () => { let r = await J((d) => d.beslut(d.ratt())); if (r === 'rosett') { await J((d) => d.fonster(0.5)); r = await J((d) => d.knyt()); } return r; };
let i = await J((d) => d.force('nalle', 'rod'));
let s = await J((d) => d.state());
ok(i >= 0 && s.lapp.lek === 'nalle' && s.lapp.pap === 'rod' && s.lapp.alt.length === 3 && s.lapp.alt.filter((a) => a.ratt).length === 1 && s.lapp.alt.filter((a) => a.lek === 'nalle' && a.pap === 'rod').length === 1, `önskelappen nalle i rött: tre klappar, exakt en stämmer (${s.lapp.alt.map((a) => a.lek + '/' + a.pap).join(', ')})`);
await sleep(300); await bild('3-verkstaden');
let r = await taRatt();
s = await J((d) => d.state());
ok(r === 'ratt' && s.stats.ok === 1 && s.streak === 1, `rätt klapp = rätt (${JSON.stringify(s.stats)})`);
await J((d) => d.tick(1.5));
await J((d) => d.force('bil', 'bla'));
r = await J((d) => d.beslut(d.state().lapp.alt.findIndex((a) => a.lek === 'bil' && a.pap !== 'bla')));
s = await J((d) => d.state());
ok(r === 'fel' && s.stats.fel === 1 && s.streak === 0, `rätt leksak i fel papper = fel (${JSON.stringify(s.stats)})`);
await J((d) => d.tick(1.5));
await J((d) => d.force('tag', 'gron'));
r = await J((d) => d.beslut(d.state().lapp.alt.findIndex((a) => a.lek !== 'tag')));
s = await J((d) => d.state());
ok(r === 'fel' && s.stats.fel === 2, `fel leksak = fel (${JSON.stringify(s.stats)})`);
await J((d) => d.tick(1.5));
await J((d) => d.force('robot', 'gul')); await J((d) => d.tick(11));
s = await J((d) => d.state());
ok(s.stats.miss === 1 && s.lapp === null, `för långsamt → släden gick utan klappen (${JSON.stringify(s.stats)})`);

// 7. rosetten, guldklockan, klick och tangenter
await J((d) => d.force('docka', 'rod')); await J((d) => d.startRosett()); await J((d) => d.fonster(0.5));
r = await J((d) => d.knyt());
s = await J((d) => d.state());
ok(r === 'ratt' && s.stats.ok === 2, `rosetten i det gröna = rätt (${JSON.stringify(s.stats)})`);
await J((d) => d.tick(1.5));
await J((d) => d.force('boll', 'bla')); await J((d) => d.startRosett()); await J((d) => d.fonster(0.1));
r = await J((d) => d.knyt());
s = await J((d) => d.state());
ok(r === 'fel' && s.stats.fel === 3, `för löst knuten = fel (${JSON.stringify(s.stats)})`);
await J((d) => d.tick(1.5));
for (let k = 0; k < 8; k++) { await J((d) => d.force('nalle', 'gron')); await taRatt(); await J((d) => d.tick(1.5)); }
s = await J((d) => d.state());
ok(s.stats.boxes === 1 && s.streak >= 8, `åtta rätt i rad → guldklockan (${JSON.stringify(s.stats)}, rad ${s.streak})`);
const fore = s.stats.ok + s.stats.fel;
await J((d) => d.force('bil', 'rod'));
const kn = await J((d) => d.knapp('k' + d.ratt())); await D((q) => SF.scene.down(q.x, q.y), kn);
s = await J((d) => d.state());
if (s.rosett) { await J((d) => d.fonster(0.5)); await D(() => SF.scene.key('4')); s = await J((d) => d.state()); }
ok(s.stats.ok === 11 && s.stats.ok + s.stats.fel === fore + 1, `knappen under rätt klapp fungerar (${JSON.stringify(s.stats)})`);
await J((d) => d.tick(1.5));
i = await J((d) => d.force('tag', 'gul')); await D((n) => SF.scene.key(String(n + 1)), i);
s = await J((d) => d.state());
if (s.rosett) { await J((d) => d.fonster(0.5)); await D(() => SF.scene.key(' ')); s = await J((d) => d.state()); }
ok(s.stats.ok === 12, `tangenten ${i + 1} väljer klappen (${JSON.stringify(s.stats)})`);

// 8. passet slutar
await J((d) => d.finish());
await p.waitForFunction(() => !!document.querySelector('#modal:not(.hidden)'), null, { timeout: 15000 }).catch(() => {});
await sleep(400);
const lon = await modal();
ok(/kr/.test(lon), `lönebeskedet visas (${lon.slice(0, 80)}…)`);
await bild('4-lon');
await p.click('#modal:not(.hidden) .dlg-foot .btn-go').catch(() => stang());
const ute = await p.waitForFunction(() => window.SF.sceneName === 'tomtelandet' && !!window.SF.scene?._debug?.pos, null, { timeout: 15000 }).then(() => true).catch(() => false);
await sleep(800);
pos = ute ? await D(() => SF.scene._debug.pos()) : { x: 0, y: 0 };
ok(ute && Math.abs(pos.x - 665) < 40 && (await money()) > mJ, `tillbaka vid verkstadens dörr med mer pengar (${Math.round(pos.x)}, ${Math.round(pos.y)}; ${await money()} kr)`);
await stang();
await D(() => SF.scene._debug.act('buss')); await sleep(300);
ok(/Tomtebussen/.test(await head()) && /Pixeltorget|tillbaka/.test(await modal()), `bussen hem frågar (${(await modal()).slice(0, 60)}…)`);
const m2 = await money();
await D(() => { const b = [...document.querySelectorAll('#modal:not(.hidden) button')].find((x) => /Åk till stan/.test(x.textContent)); b?.click(); });
const hemma = await p.waitForFunction(() => window.SF.sceneName === 'city', null, { timeout: 15000 }).then(() => true).catch(() => false);
ok(hemma && (await money()) === m2 - 10, 'tomtebussen hem till stan för 10 kr');

// 9. länken från App Store-händelsen
await sleep(1200); await stang();
const m3 = await money();
ok(await D(async () => (await import('/js/core/djuplank.js')).djuplankOppna(window.SF, 'pixelcity://tomtelandet')), 'länken pixelcity://tomtelandet känns igen');
const lank = await p.waitForFunction(() => window.SF.sceneName === 'tomtelandet' && !!window.SF.scene?._debug?.pos, null, { timeout: 15000 }).then(() => true).catch(() => false);
ok(lank && (await money()) === m3, 'länken tar en till Tomtelandet utan biljett');

ok(errs.length === 0, errs.length ? 'fel i sidan: ' + errs.slice(0, 3).join(' | ') : 'inga fel i sidan');
await browser.close();
console.log(fails ? `${fails} FEL` : 'ALLT GRÖNT');
process.exit(fails ? 1 : 0);
