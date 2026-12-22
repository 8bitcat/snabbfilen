// 🏖️ PIXELSTRANDEN (js/scenes/strand.js + js/strand/*) – på en telefon:
//   1. hit från stan: strandbussen i hållplatsdialogen (10 kr), kartan i mobilen (vägen + taxi) och att gå längs kajen
//   2. badhytten byter om; utan badkläder kommer man bara till vattenbrynet; ut i djupet = dagens dopp; bojen; duschen
//   3. trampolinen: alla tre hoppen landar i vattnet
//   4. sandslottet: fem delar med mätaren, stjärnor, det sparas och tidvattnet tar det nästa dag; ✕ avbryter
//   5. beachvolley: vinst, förlust och ✕
//   6. strandkiosken (öppet/stängt, pengar), sola med och utan glass, badvakten
//   7. snäckorna: plocka, samla alla sex sorter → överraskningen en gång
//   8. belöningarna har tak per dag; spara/ladda, gammal sparfil utan fältet och en trasig; hem till fots och med bussen
//   node tools/strand-test.mjs      (servern på 8788; SMOKE_PORT=… för en annan port)
import { createRequire } from 'module';
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && !/favicon|peer|ERR_|Failed to load resource|Could not connect|Lost connection/i.test(m.text()) && errs.push(m.text()));
const SPAR = { v: 1, day: 5, min: 13 * 60, money: 500, hunger: 40, energy: 70, home: 'rum', fridge: {}, jobs: {}, earned: 0, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } };
const D = (fn, a) => p.evaluate(fn, a);
const starta = async (spar) => {   // spar = null: ladda om med det spelet själv sparat
  if (spar) await D((s) => {
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Nani', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long' }, color: '#ffd23f' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify(s));
  }, spar);
  await p.reload(); await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 90000 });
  await D(() => { window.__toasts = []; new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => window.__toasts.push(n.textContent)))).observe(document.querySelector('#toasts'), { childList: true }); });
  await sleep(1200); await stang();
};
const stang = () => D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const modal = () => D(() => (document.querySelector('#modal:not(.hidden)')?.innerText || '').replace(/\s+/g, ' '));
const toasts = () => D(() => window.__toasts.splice(0));
const go = () => D(() => { const b = document.querySelector('#modal:not(.hidden) .btn-go'); if (!b) return false; b.click(); return true; });
const act = (id) => D((id) => SF.scene._debug.act(id), id);
const tp = async (x, y) => { await D(([x, y]) => SF.scene._debug.teleport(x, y), [x, y]); await sleep(250); };
const G = (k) => D((k) => SF.game[k], k);
const S = () => D(() => JSON.parse(JSON.stringify(SF.game.strand)));
const lage = () => D(() => SF.scene._debug.lage());
const sista = () => D(() => SF.scene._debug.sista());
const vanta = (fn, a, ms = 20000) => p.waitForFunction(fn, a, { timeout: ms }).then(() => true).catch(() => false);
const scen = (n, ms = 30000) => vanta((n) => window.SF.sceneName === n && !!window.SF.scene?._debug, n, ms);
const har = (T, re) => T.some((t) => re.test(t));
const tryck = async (x, y) => { await D(([x, y]) => { const c = SF.scene._debug.cam(); SF.scene.down(x - c.x, y - c.y); }, [x, y]); };

await p.goto(`http://localhost:${PORT}/index.html?nomenu&mobfill=1&world=strand${Date.now().toString(36)}`);
await starta(SPAR);
ok((await G('strand')) === null, 'gammal sparfil utan strandfältet laddas');

// ---- 1. hit från stan
await D(() => SF.go('city')); await sleep(1800); await stang();
await D(async () => { const { busStopById } = await import('/js/city/map.js'); const s = busStopById('pixeltorget'); SF.scene._debug.teleport(s.x + 20, s.y + 6); }); await sleep(400);
const bs = await D(() => SF.scene._debug.busStop('pixeltorget'));
let dlg = false;
for (let k = 0; k < 3 && !dlg; k++) { await stang(); await D((b) => SF.scene.down(b.x, b.y), bs); dlg = await vanta(() => !!document.querySelector('#modal:not(.hidden) [data-strand]'), null, 12000); }
ok(dlg && /PIXELSTRANDEN/.test(await modal()), 'hållplatsdialogen har raden PIXELSTRANDEN');
const m0 = await G('money');
await D(() => document.querySelector('#modal [data-strand]')?.click());
ok(await scen('strand') && (await G('money')) === m0 - 10, 'strandbussen kostar 10 kr och kör till stranden');
await sleep(1500);
let pos = await D(() => SF.scene._debug.pos());
ok(Math.abs(pos.x - 1344) < 30 && pos.y < 170, `man kliver av vid hållplatsen (${Math.round(pos.x)}, ${Math.round(pos.y)})`);
ok(har(await toasts(), /Pixelstranden.*\+\d/), 'dagens första besök ger lycka');
await act('buss'); ok(/Pixeltorget/i.test(await modal()) && /10 kr/.test(await modal()), 'bussen hem går till hållplatsen man kom från');
const m1 = await G('money'); await go();
ok(await scen('city') && (await G('money')) === m1 - 10, 'strandbussen tar en hem igen'); await sleep(1200); await stang();
// kartan
await D(() => SF.openMap('karta', 'strand')); await sleep(500);
const km = await modal(); ok(/PIXELSTRANDEN/.test(km) && /Taxi dit/.test(km), 'kartan i mobilen visar Pixelstranden med vägen och taxi');
await D(() => document.querySelector('#modal [data-guide]')?.click()); await sleep(300);
ok((await D(() => SF.guide?.id)) === 'strand', '🧭 pilen pekar mot stranden');
// till fots längs kajen
await D(() => SF.scene._debug.teleport(-1130, 750)); await sleep(900); await stang();
await D(() => { const c = SF.scene._debug.cam?.() || SF.scene.cam; window.__cam = c ? { ...c } : null; });
const viaKlick = await D(() => { if (!window.__cam) return false; SF.scene.down(-1188 - window.__cam.x, 735 - window.__cam.y); return true; });
let gick = viaKlick && await scen('strand', 20000);
if (!gick) { await D(() => SF.scene._debug.teleport(-1194, 750)); gick = await scen('strand', 20000); console.log('   (klicket på skylten gav ingen gång – teleporterade till kanten)'); if (viaKlick) ok(false, 'klick på skylten STRANDEN går dit'); }
ok(gick, 'man går längs kajen västerut och kommer till stranden'); await sleep(1500);
pos = await D(() => SF.scene._debug.pos()); ok(pos.x > 1400, `man kommer in från kajen i öster (${Math.round(pos.x)})`);
ok((await D(() => SF.guide?.id || null)) !== 'strand', 'pilen släcks när man är framme');

// ---- tryckytor och plats
const sp = await D(() => SF.scene._debug.spots());
const vill = ['kiosk', 'hytt0', 'hytt5', 'dusch', 'badvakt', 'slott', 'barnslott', 'volley', 'trampolin', 'buss', 'skylt', 'sol1', 'sol3', 'sol4'];
ok(vill.every((v) => sp.some((s) => s.id === v)) && !sp.some((s) => s.id === 'boj'), `alla platser finns (${sp.length})`);
ok(sp.every((s) => s.r[2] - s.r[0] >= 22 && s.r[3] - s.r[1] >= 22), 'alla tryckytor är minst 22×22');

// ---- 2. badhytten och havet
await toasts(); await tp(700, 296); await tryck(700, 380); await sleep(1800);
ok(har(await toasts(), /Byt om i en badhytt/) && (await D(() => SF.scene._debug.pos().y)) < 330, 'utan badkläder stannar man i vattenbrynet');
await act('trampolin'); ok(har(await toasts(), /Byt om/) && !(await modal()), 'trampolinen kräver badkläder');
await tp(672, 150); await tryck(583, 105);
ok(await vanta(() => SF.scene._debug.bad()), 'tryck på badhytten → man går dit och byter om'); await sleep(200);
await toasts();
await tp(700, 310); await tryck(690, 385);
ok(await vanta(() => SF.scene._debug.sista()?.typ === 'dopp') && har(await toasts(), /Dagens dopp/), 'man går rakt ut i vattnet och tar dagens dopp');
await sleep(2500); ok((await D(() => SF.scene._debug.djup())) >= 13, 'ute i havet simmar man (bara huvud och axlar syns)');
const e0 = await G('energy'); await D(() => SF.scene._debug.teleport(600, 420)); await sleep(200); await tryck(560, 410);
ok(await vanta(() => SF.scene._debug.sista()?.typ === 'boj') && (await G('energy')) < e0, 'man simmar till bojen (−3 energi)');
await act('dusch'); ok(har(await toasts(), /Brr/), 'duschen');

// ---- 3. trampolinen
for (const id of ['bomb', 'svan', 'salto']) {
  await tp(1126, 420); await act('trampolin'); await sleep(150);
  await D((id) => document.querySelector(`#modal [data-hopp="${id}"]`)?.click(), id); await sleep(100);
  const flog = (await lage()) === 'hopp';
  const land = await vanta((id) => SF.scene._debug.sista()?.typ === 'hopp' && SF.scene._debug.sista().id === id, id);
  ok(flog && land && (await lage()) === 'strand' && (await D(() => SF.scene._debug.djup())) > 10, `hoppet ${id} landar i vattnet`);
}
ok(await D(() => { const q = SF.scene._debug.pos(); return SF.scene._debug.walkable(q.x, q.y); }), 'man kan simma vidare efter hoppet');

// ---- 4. sandslottet
const bygg = (u) => D((u) => { const d = SF.scene._debug; d.byggTill(u); SF.scene.down(210, 120); }, u);
await tp(405, 262); await act('slott'); await sleep(350);
ok((await lage()) === 'slott', 'man börjar bygga på slottet');
await bygg(0.5); await sleep(100); await bygg(0.02); await sleep(100);
ok(JSON.stringify((await S()).slott.del) === '[3,1]', 'mätaren: mitten ger 3, kanten 1');
await D(() => { const q = SF.scene._debug.stang(); SF.scene.down(q[0] + 12, q[1] + 12); }); ok((await lage()) === 'strand' && (await S()).slott.del.length === 2, '✕ avbryter men delarna står kvar');
await act('slott'); await sleep(350); await toasts();
for (let k = 0; k < 3; k++) { await bygg(0.5); await sleep(100); }
ok((await S()).slott.del.length === 5 && (await S()).bast === 13 && (await sista()).st === 3 && har(await toasts(), /⭐⭐⭐/), 'fem delar → tre stjärnor och rekordet sparas');
await act('slott'); ok(/tidvattnet/.test(await modal()), 'det färdiga slottet står kvar, man kan riva det'); await stang();

// ---- 5. volley
const match = async (vinn) => {
  await tp(640, 236); await act('volley'); await sleep(150); await go(); await sleep(150);
  for (let k = 0; k < 60; k++) {
    const M = await D(() => SF.scene._debug.match()); if (!M) break;
    if (M.fas === 'till') await D((v) => { const d = SF.scene._debug; d.matchTill(v ? 0.93 : 0.5); SF.scene.down(210, 120); if (v) d.matchMissar(); }, vinn);
    await sleep(250);
  }
  await vanta(() => SF.scene._debug.lage() === 'strand' && SF.scene._debug.sista()?.typ === 'volley'); return sista();
};
await toasts(); const v1 = await match(true); ok(v1?.vann === true && (await S()).volley === 1 && har(await toasts(), /slog Vera/), 'volley: rätt tajming vinner mot Vera');
const v2 = await match(false); ok(v2?.vann === false && (await S()).volley === 1, 'volley: för tidiga slag förlorar');
await act('volley'); await sleep(150); await go(); await sleep(200); await D(() => { const q = SF.scene._debug.stang(); SF.scene.down(q[0] + 12, q[1] + 12); }); ok((await lage()) === 'strand', '✕ avbryter matchen');

// ---- 6. kiosken, solen, badvakten
await D(() => { SF.game.min = 22 * 60; }); await toasts(); await act('kiosk'); ok(har(await toasts(), /har öppet 9–21/) && !(await modal()), 'kiosken är stängd på natten');
await D(() => { SF.game.min = 13 * 60; });
await act('sol1'); ok(await vanta(() => SF.scene._debug.sista()?.typ === 'sol') && (await sista()).glass === false, 'man solar en stund på handduken');
await tp(292, 160); await tryck(292, 95); ok(await vanta(() => !!document.querySelector('#modal:not(.hidden) [data-vara]')), 'tryck på kiosken öppnar menyn');
const mk = await G('money'), hk = await G('hunger'); await D(() => document.querySelector('#modal [data-vara="glass"]').click()); await sleep(100);
ok((await G('money')) === mk - 20 && (await G('hunger')) > hk && (await D(() => SF.scene._debug.hand())) === 'glass', 'glassen kostar 20 kr, mättar och man håller den i handen');
const es = await G('energy'); await act('sol1'); ok(await vanta(() => SF.scene._debug.sista()?.glass === true) && (await G('energy')) > es && (await D(() => SF.scene._debug.hand())) === null, 'att sola med glass ger extra och äter upp den');
await D(() => { SF.game.money = 5; }); await act('kiosk'); ok(await D(() => [...document.querySelectorAll('#modal [data-vara]')].every((b) => b.disabled)), 'utan pengar går inget att köpa'); await stang(); await D(() => { SF.game.money = 300; });
await act('badvakt'); await sleep(200); ok(/Noa/.test(await D(() => SF.scene._debug.prat() || '')), 'badvakten Noa pratar');

// ---- 7. snäckorna
const sn = await D(() => SF.scene._debug.snackor()); ok(sn.length === 5, 'fem snäckor vid vattnet');
await tp(sn[0].x + 20, sn[0].y - 6); await tryck(sn[0].x, sn[0].y - 2); ok(await vanta(() => SF.scene._debug.snackor().length === 4), 'tryck på en snäcka plockar upp den');
await D(() => { for (const t of ['mussla', 'bla', 'strand', 'horn', 'stjarna', 'parla']) SF.game.strand.snackor[t] ||= 1; }); await toasts();
await act('snacka' + sn[1].i); await sleep(1000); ok((await S()).samling === true && har(await toasts(), /Hela snäcksamlingen/), 'alla sex sorterna → överraskningen');
await act('snacka' + sn[2].i); await sleep(1000); ok(!har(await toasts(), /Hela snäcksamlingen/), 'överraskningen kommer bara en gång');
await act('kiosk'); await D(() => [...document.querySelectorAll('#modal button')].find((b) => /snäckorna/i.test(b.textContent))?.click()); await sleep(150); ok(/6 av 6/.test(await modal()), 'samlingen visas i kiosken'); await stang();

// ---- 8. tak, spara och ladda
await toasts(); await act('sol1'); await sleep(200); await vanta(() => SF.scene._debug.lage() === 'strand'); ok(!har(await toasts(), /\+\d+ 😊/), 'solen ger ingen mer lycka när dagens tak är nått');
await D(() => SF.game.save()); const fore = await S(); await starta(null);
const efter = await S(); ok(JSON.stringify(fore) === JSON.stringify(efter) && efter.slott.del.length === 5 && efter.tagna.length === 3, 'snäckorna, slottet och rekordet finns kvar efter omladdning');
await D(() => { SF.game.day++; SF.go('strand'); }); await scen('strand'); await sleep(900);
const ny = await S(); ok(ny.slott.del.length === 0 && ny.tagna.length === 0 && ny.bast === 13 && ny.samling && (await D(() => SF.scene._debug.snackor().length)) === 5, 'nästa dag: tidvattnet har tagit slottet, nya snäckor, samlingen kvar');
await D(() => { SF.game.min = 22 * 60; }); await sleep(500);   // natten ritas utan fel
await D(() => { SF.game.min = 13 * 60; SF.scene._debug.teleport(1440, 200); }); await sleep(300); await tryck(1474, 200);
ok(await scen('city') && true, 'man går österut längs kajen och är tillbaka i stan'); await sleep(1200);
const cp = await D(() => SF.scene._debug.pos?.() || { x: SF.scene.worldX, y: SF.scene.worldY }); ok(cp.x < -1100 && (await D(() => SF.sceneName)) === 'city', `man står på kajen och studsar inte tillbaka (${Math.round(cp.x)})`);
await starta({ ...SPAR, strand: { dag: 'x', tagna: 'hej', snackor: [1], slott: { del: [9, null, 'a', 1, 2, 3, 3] }, bast: -4, volley: null } });
await D(() => SF.go('strand')); await scen('strand'); await sleep(900);
ok((await S()).slott.del.length === 0 && (await S()).bast === 0, 'en trasig sparfil rättas och stranden öppnas');

ok(errs.length === 0, 'inga fel i sidan' + (errs.length ? ': ' + errs.slice(0, 4).join(' | ') : ''));
await browser.close();
console.log(fails ? `${fails} FEL` : 'ALLT GRÖNT');
process.exit(fails ? 1 : 0);
