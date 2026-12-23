// Funktionstest av LÄRARJOBBET (Pixelskolan på Äppelvägen 7 i Villaområdet, js/jobs/jobb-larare.js, js/core/larare.js):
//   1. kartan: PIXELSKOLAN har dörren jobb:larare, jobbet har en jobbscen, dörren i staden öppnar passets ruta, och
//      Jobb-appen i mobilen listar jobbet med skolans hus
//   2. frågorna: alla typer har tre olika svar med exakt ett rätt; fel svar → avdrag men frågan står kvar; rätt → lön;
//      för länge → missad
//   3. provet: ✓ och ✗ bedöms rätt, hela provet = 2 rätt
//   4. klistermärkena: rätt märke till rätt elev; fel märke → avdrag
//   5. fem rätt i rad = guldstjärna på stjärntavlan; klick och tangenter fungerar
//   6. lönebeskedet, tillbaka i staden med mer pengar, stjärnorna sparas och laddas; full tavla → klassfest
//   7. eget barn i skolåldern sitter i klassen på skoldagar; på helgen är det läxhjälp; gamla sparfiler går att ladda
//   node tools/larare-test.mjs      (servern på 8788; annan port: SMOKE_PORT=8791; SHOT=mapp för bilder)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788, SHOT = process.env.SHOT || '';
let fails = 0;
const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fails++; };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && !/favicon|peer|ERR_|404|Failed to load resource|Could not connect|Lost connection/i.test(m.text()) && errs.push(m.text()));
const sleep = (ms) => p.waitForTimeout(ms);
const D = (fn, a) => p.evaluate(fn, a);
const J = (fn, a) => p.evaluate(([f, a]) => (new Function('d', 'g', 'a', 'return (' + f + ')(d, g, a)'))(SF.scene._debug, SF.game, a), [fn.toString(), a]);
const vanta = (fn, a, ms = 60000) => p.waitForFunction(fn, a, { timeout: ms }).then(() => true).catch(() => false);
const stang = () => D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const head = () => D(() => document.querySelector('#modal:not(.hidden) h2')?.textContent || '');
const shot = async (n) => { if (SHOT) await p.screenshot({ path: `${SHOT}/larare-${n}.png` }); };
const SAVE = { v: 1, day: 3, min: 9 * 60, money: 300, hunger: 70, energy: 95, home: 'rum', fridge: {}, jobs: {}, earned: 0, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } };
const starta = async (save) => {
  await D((s) => {
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Nani', look: { skin: '#eec3a0', hair: '#3b2619', style: 'long', shirt: '#3a8a5a', pants: '#2d3a5c' }, color: '#ffd23f' }));
    if (s) localStorage.setItem('snabbfilen_save1', JSON.stringify(s));
  }, save);
  await p.reload({ timeout: 120000 });
  await vanta(() => !!window.SF?.game, null, 120000); await sleep(900); await stang();
};
const inPass = async () => {
  await stang(); await D(() => SF.startJob('larare'));
  await vanta(() => !!document.querySelector('#modal:not(.hidden) .dlg-foot .btn-go'));
  await D(() => document.querySelector('#modal:not(.hidden) .dlg-foot .btn-go').click());
  return vanta(() => window.SF.sceneName === 'jobblarare' && !!SF.scene?._debug?.force);
};
await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu&mobfill=1&world=larare${Date.now().toString(36)}`, { timeout: 120000 });
await starta(SAVE);

// 1. skolan i staden
const hus = await D(async () => { const { ALL_BUILDINGS, validateMap } = await import('/js/city/map.js'); const b = ALL_BUILDINGS.find((x) => x.id === 'v_hus8'); return { enter: b.enter, sign: b.sign, x: (b.door.x0 + b.door.x1) / 2, y: b.base, karta: typeof validateMap === 'function' ? validateMap() : [] }; });
ok(hus.enter === 'jobb:larare' && hus.sign === 'PIXELSKOLAN', `Äppelvägen 7 är PIXELSKOLAN med dörren ${hus.enter}`);
ok(!(hus.karta || []).length, `kartan är hel (${JSON.stringify(hus.karta).slice(0, 160)})`);
ok(JSON.stringify(await D(() => SF.game.larare)) === '{"stjarnor":0,"fester":0}', 'en gammal sparfil får en tom stjärntavla');
await D((h) => { SF.cityPos = [h.x, h.y + 20]; SF.go('city'); }, hus);
await vanta(() => SF.sceneName === 'city' && !!SF.scene?._debug?.teleport); await sleep(1500); await stang();
ok(await vanta(() => SF.jobReady('larare')), 'jobbet larare har en jobbscen');
await D((h) => SF.scene._debug.teleport(h.x, h.y + 24), hus); await sleep(900); await shot('1-skolan');
await D((h) => { const c = SF.scene._debug.cam?.() || { x: 0, y: 0 }; SF.scene.down(h.x - c.x, h.y - 14 - c.y); }, hus);
ok(await vanta(() => /Pixelskolan/.test(document.querySelector('#modal:not(.hidden) h2')?.textContent || ''), null, 25000), `ett tryck på skolans dörr öppnar passets ruta (${await head()})`);
await stang();
const app = await D(async () => { const m = await import('/js/core/jobben.js'); m.openJobben(SF); const r = document.querySelector('[data-jobb="larare"]'); return { hus: m.JOBB_HUS.larare, text: r?.innerText.replace(/\s+/g, ' ') || '' }; });
ok(app.hus === 'v_hus8' && /Pixelskolan/.test(app.text), `Jobb-appen visar jobbet (${app.text.slice(0, 80)})`);
const m0 = await D(() => SF.game.money);
ok(await inPass(), 'scenen jobblarare startar');
await sleep(1500);
let s = await J((d) => d.state());
ok(s.klass.length === 7 && new Set(s.klass.map((e) => e.namn)).size === 7 && !s.klass.some((e) => e.egen), `sju elever med egna namn (${s.klass.map((e) => e.namn).join(', ')})`);
ok(s.nyborjare && s.titel === 'PIXELSKOLAN', `första lektionen på en skoldag (${s.titel})`);
if (!s.upp) { await J((d) => d.tick(1.2)); s = await J((d) => d.state()); }
ok(s.upp?.typ === 'fraga' && s.upp.stilla, 'första frågan väntar utan att tiden går');
const t0 = s.upp.t; await J((d) => d.tick(4)); s = await J((d) => d.state());
ok(s.upp?.t === t0, 'tiden står stilla på första uppgiften');
await J((d) => d.auto(false));

// 2. frågorna
const koll = await D(async () => {
  const F = await import('/js/jobs/larare-fragor.js'), L = await import('/js/core/larare.js');
  let n = 0; const fel = [];
  for (const typ of F.FRAGETYPER) for (let niva = 1; niva <= 5; niva++) for (let k = 0; k < 60; k++) {
    const f = F.nyFraga(Math.random, niva, new Set(), typ), key = f.svar.map((x) => JSON.stringify(x)); n++;
    if (f.svar.length !== 3 || new Set(key).size !== 3 || f.ratt < 0) fel.push(f);
    if (typ === 'tal') { const [a, op, b] = f.q.split(' '); const v = op === '+' ? +a + +b : op === '-' ? a - b : op === '×' ? a * b : a / b; if (String(v) !== f.svar[f.ratt] || v < 0) fel.push(f); }
    if (typ === 'antal' && String(f.bild.n) !== f.svar[f.ratt]) fel.push(f);
  }
  for (let k = 0; k < 300; k++) { const q = L.nyttProv(Math.random, 1 + k % 5); if (!q.some((r) => r.stammer) || !q.some((r) => !r.stammer) || q.some((r) => (r.visat === r.svar) !== r.stammer)) fel.push(q); }
  return { n, fel: fel.slice(0, 2) };
});
ok(!koll.fel.length, `${koll.n} frågor och 300 prov: tre olika svar, ett rätt ${JSON.stringify(koll.fel).slice(0, 200)}`);
await J((d) => { d.stats.ok = d.stats.fel = d.stats.miss = d.stats.boxes = 0; d.force('fraga', { elev: 1, slag: 'kunskap' }); });
await sleep(400); await shot('2-fraga');
let r = await J((d) => d.svara((d.state().upp.f.ratt + 1) % 3)); s = await J((d) => d.state());
ok(r === 'fel' && s.stats.fel === 1 && s.upp.st === 'aktiv', `fel svar → avdrag, frågan står kvar (${JSON.stringify(s.stats)})`);
let q = await J((d) => d.svarSpot(d.state().upp.f.ratt)); await D((a) => SF.scene.down(a.x, a.y), q); s = await J((d) => d.state());
ok(s.stats.ok === 1 && s.upp.st === 'klar' && s.streak === 1, `tryck på rätt svar → lön (${JSON.stringify(s.stats)})`);
await J((d) => { d.tick(2); d.force('fraga', { elev: 5, slag: 'klocka' }); d.tick(40); }); s = await J((d) => d.state());
ok(s.stats.miss === 1 && s.streak === 0, `för länge → eleven tar ner handen (${JSON.stringify(s.stats)})`);

// 3. provet
await J((d) => { d.force('prov', { elev: 2 }); }); await sleep(400); await shot('3-prov');
const rader = (await J((d) => d.state())).upp.rader;
for (let i = 0; i < 3; i++) { q = await J((d, g, a) => d.bockSpot(a[0], a[1]), [i, rader[i].stammer]); await D((a) => SF.scene.down(a.x, a.y), q); }
s = await J((d) => d.state());
ok(s.stats.ok === 3 && s.stats.fel === 1 && s.upp.st === 'klar', `provet rättat med bock och kryss → 2 rätt (${JSON.stringify(s.stats)})`);
await J((d) => { d.tick(3); d.force('prov', { elev: 3 }); }); r = await J((d) => d.bocka(0, !d.state().upp.rader[0].stammer));
ok(r === 'fel' && (await J((d) => d.stats.fel)) === 2, 'fel bock → avdrag');

// 4. klistermärkena
await J((d) => d.force('marken')); await sleep(400); await shot('4-marken');
s = await J((d) => d.state());
ok(s.upp.vill.length === 3 && s.upp.ark.length === 6 && new Set(s.upp.ark.map((m) => m.figur + m.farg)).size === 6 && s.upp.vill.every((v) => s.upp.ark.some((m) => m.figur === v.figur && m.farg === v.farg)), 'tre önskningar och sex olika märken på arket, alla önskade finns');
r = await J((d) => d.geTill(d.state().upp.vill[0].elev)); ok(r === 'tom', 'utan märke i handen händer inget');
const ix = (st, k) => st.upp.ark.findIndex((m) => m && m.figur === st.upp.vill[k].figur && m.farg === st.upp.vill[k].farg);
await J((d, g, a) => d.taMarke(a), ix(s, 1)); r = await J((d) => d.geTill(d.state().upp.vill[0].elev));
ok(r === 'fel' && (await J((d) => d.stats.fel)) === 3, 'fel märke → avdrag');
for (let k = 0; k < 3; k++) { s = await J((d) => d.state()); q = await J((d, g, a) => d.arkSpot(a), ix(s, k)); await D((a) => SF.scene.down(a.x, a.y), q); q = await J((d, g, a) => d.elevSpot(a), s.upp.vill[k].elev); await D((a) => SF.scene.down(a.x, a.y), q); }
s = await J((d) => d.state());
ok(s.stats.ok === 6 && s.upp.st === 'klar', `alla tre fick sina märken genom tryck på arket och eleven (${JSON.stringify(s.stats)})`);

// 5. fem i rad och tangenterna
for (let k = 0; k < 2; k++) { await J((d) => { d.tick(3); d.force('fraga', { slag: 'tal' }); }); const i = await J((d) => d.state().upp.f.ratt); await D((n) => SF.scene.key(String(n + 1)), i); }
s = await J((d) => d.state());
ok(s.stats.boxes === 1 && s.stats.ok === 8 && s.streak === 5, `fem rätt i rad med tangenterna → guldstjärna (${JSON.stringify(s.stats)})`);
await sleep(500); await shot('5-stjarna');

// 6. lönen, staden och sparningen
await J((d) => d.finish());
ok(await vanta(() => /Passet är slut/.test(document.querySelector('#modal:not(.hidden) h2')?.textContent || '')), 'lönebeskedet visas');
await sleep(600); await shot('6-lon');
await D(() => document.querySelector('#modal:not(.hidden) .dlg-foot .btn-go').click());
ok(await vanta(() => window.SF.sceneName === 'city'), 'tillbaka i staden efter passet');
const m1 = await D(() => SF.game.money);
ok(m1 > m0 && (await D(() => SF.game.jobs.larare)) === 1 && (await D(() => SF.game.larare.stjarnor)) === 1, `mer pengar (${m0} → ${m1} kr), ett pass och en stjärna på tavlan`);
await D(() => SF.game.save()); await p.reload({ timeout: 120000 }); await vanta(() => !!window.SF?.game, null, 120000); await sleep(600);
ok((await D(() => SF.game.larare.stjarnor)) === 1 && (await D(() => SF.game.jobs.larare)) === 1, 'stjärnan och passet finns kvar efter omladdning');
const fest = await D(async () => { const L = await import('/js/core/larare.js'); const g = { larare: { stjarnor: 19, fester: 2 } }; const a = L.laggStjarnor(g, 3); return { a, g, skrap: L.rensaLarare({ stjarnor: 'x', fester: -4 }) }; });
ok(fest.a.fest === 1 && fest.g.larare.stjarnor === 2 && fest.g.larare.fester === 3 && fest.skrap.stjarnor === 0, `full tavla → klassfest och tavlan börjar om (${JSON.stringify(fest.g)})`);

// 7. det egna barnet i klassen, klassfesten i spelet och läxhjälpen på helgen
await starta({ ...SAVE, day: 10, jobs: { larare: 7 }, larare: { stjarnor: 19, fester: 0 }, barn: { v: 1, namn: 'Milo', look: { skin: '#f6d7bf', hair: '#e0602a', style: 'curly', shirt: '#8e5bd1', pants: '#2d3a5c' }, fodd: 2, steg: 'barn' } });
ok(await inPass(), 'passet startar för en van lärare med barn');
s = await J((d) => d.state());
ok(s.klass[5].egen && s.klass[5].namn === 'Milo' && s.tavla === 19 && !s.nyborjare, 'Milo sitter i klassen och tavlan visar 19 stjärnor');
await J((d) => { d.auto(false); for (let k = 0; k < 5; k++) { d.force('fraga', { slag: 'monster' }); d.svara(d.state().upp.f.ratt); d.tick(2); } d.finish(); });
ok(await vanta(() => /Passet är slut/.test(document.querySelector('#modal:not(.hidden) h2')?.textContent || '')), 'passet med barnet i klassen tar slut');
ok(await D(() => SF.game.larare.stjarnor === 0 && SF.game.larare.fester === 1), 'den tjugonde stjärnan ger klassfest');
await starta({ ...SAVE, day: 6 });
await inPass(); s = await J((d) => d.state());
ok(s.titel === 'LÄXHJÄLPEN', `på lördagen är det läxhjälp (${s.titel})`);

ok(errs.length === 0, errs.length ? 'fel i sidan: ' + errs.slice(0, 3).join(' | ') : 'inga fel i sidan');
await browser.close();
console.log(fails ? `${fails} FEL` : 'ALLT GRÖNT');
process.exit(fails ? 1 : 0);
