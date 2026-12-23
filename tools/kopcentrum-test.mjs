// Funktionstest av PIXELGALLERIAN (köpcentrumet på Betongvägen 5: js/scenes/kopcentrum.js + js/kopcentrum/):
//   1. staden: huset, öppettiderna (stängt på natten) och in genom dörren
//   2. butikerna: in i alla fyra från gången och ut i gången igen, framför rätt fönster
//   3. önskebrunnen: 5 kr, en gång om dagen, slår in nästa dag (alla tre önskningarna)
//   4. mattorget: köp, bär, sitt, ät; brickan följer med när man går och finns kvar efter omladdning
//   5. klomaskinen, Kittelmullvaden och vinstdisken
//   6. galleriakortet (25 kr, första gosedjuret, guiden) och bänken
//   7. sparning, gammal sparfil, trasig sparfil, stängningsdags, telefonen (tryckytor och synliga rader)
//   node tools/kopcentrum-test.mjs   (SMOKE_PORT=62500; SHOT=mapp för bilder)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788, SHOT = process.env.SHOT || '';
let fel = 0;
const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fel++; };
const browser = await chromium.launch();
const errs = [];
const VARLD = 'galleria' + Date.now().toString(36);
const SPAR = { v: 1, day: 5, min: 12 * 60, money: 900, hunger: 40, energy: 50, home: 'rum', fridge: {}, jobs: {}, earned: 0, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: true } };
async function sida(opt, spar, extra = '') {
  const c = await browser.newContext(opt), p = await c.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/favicon|ERR_/.test(m.text()) && errs.push(m.text()));
  p.on('response', (r) => r.status() === 404 && /\/js\//.test(r.url()) && errs.push('404 ' + r.url()));
  await p.addInitScript((s) => {
    if (localStorage.getItem('gt_klar')) return;
    localStorage.setItem('gt_klar', '1'); localStorage.setItem('snabbfilen_tips_hus', '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Testaren', look: { skin: '#eec3a0', hair: '#3b2619', style: 'long', shirt: '#ff3fa8', pants: '#2d3a5c' }, color: '#ffd23f' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify(s));
  }, spar);
  await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu${extra}&world=${VARLD}`);
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 90000 });
  await p.waitForTimeout(1200);
  return p;
}
let p = await sida({ viewport: { width: 1200, height: 760 } }, SPAR);
const D = (fn, a) => p.evaluate(fn, a), sov = (ms) => p.waitForTimeout(ms);
const vanta = (fn, a, ms = 20000) => p.waitForFunction(fn, a, { timeout: ms }).then(() => true).catch(() => false);
const stang = () => D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const bild = async (n) => { if (SHOT) await p.screenshot({ path: `${SHOT}/test-${n}.png` }); };
const st = () => D(() => SF.scene._debug.state());
const G = () => D(() => JSON.parse(JSON.stringify(SF.game.galleria)));
const till = (n) => vanta((n) => SF.sceneName === n && !!SF.scene?._debug, n);
const inne = async () => { if ((await D(() => SF.sceneName)) !== 'kopcentrum') await D(() => SF.go('kopcentrum')); const r = await till('kopcentrum'); await sov(300); await stang(); return r; };
// ett riktigt tryck på en plats i gången: figuren går dit och gör det
const tryck = (id) => D((id) => { const q = SF.scene._debug.spot(id); SF.scene.down(q.x, q.y); }, id);
const teleTill = (id) => D((id) => { const r = SF.scene._debug.ruta(id); SF.scene._debug.teleport((r[0] + r[2]) / 2, Math.max(r[3] + 8, 104)); }, id);

// ---------- 1. staden ----------
await stang();
const hus = await D(async () => { const { ALL_BUILDINGS } = await import('/js/city/map.js'); const b = ALL_BUILDINGS.find((x) => x.enter === 'kopcentrum'); return b && { id: b.id, sign: b.sign, open: b.open, x: (b.door.x0 + b.door.x1) / 2, y: b.base }; });
ok(hus?.id === 'hoghus2' && /PIXELGALLERIAN/.test(hus.sign) && hus.open[0] === 10 && hus.open[1] === 21, `huset finns i staden (${hus?.id}, ${hus?.open})`);
await D((h) => { SF.cityPos = [h.x, h.y + 22]; SF.go('city'); }, hus); await till('city'); await sov(1500); await stang();
await D((h) => SF.scene._debug.teleport(h.x, h.y + 26), hus); await sov(500);
ok(await D(() => SF.hasScene?.('kopcentrum')), 'scenen är laddad');
await D(() => { SF.game.min = 22 * 60; SF.scene._debug.enter('hoghus2'); }); await sov(1500);
ok((await D(() => SF.sceneName)) === 'city', 'stängt kl 22: man kommer inte in'); await stang();
await D(() => { SF.game.min = 12 * 60; SF.scene._debug.enter('hoghus2'); });
ok(await till('kopcentrum'), 'in genom dörren kl 12');
await sov(1000); await stang(); await bild('1-in');
const s0 = await st();
ok(s0.folk >= 12 && s0.guide === 'butik', `folk i gången (${s0.folk}) och guiden pekar på ${s0.guide}`);
ok((await D(() => SF.scene._debug.nara())).length === 0, 'alla platser går att nå');

// ---------- 2. butikerna ----------
for (const id of ['klader', 'skor', 'leksaker', 'elektronik']) {
  await inne(); await teleTill('butik-' + id); await tryck('butik-' + id);
  const inn = await till(id); await sov(500); await stang();
  if (id === 'skor') await bild('2-skor');
  await D(() => SF.go('city'));
  const ute = await till('kopcentrum'); await sov(250);
  const [x, r] = await D((id) => [SF.scene._debug.pos().x, SF.scene._debug.ruta('butik-' + id)], id);
  ok(inn && ute && x > r[0] && x < r[2], `${id}: in från gången och ut framför samma fönster (x ${x})`);
}
let q = await G();
ok(q.st.includes('butik') && q.st.length === 1, 'butiksstämpeln i kortet (en gång)');
ok((await st()).guide === 'onskan', 'guiden pekar på fontänen');
await D(() => SF.go('city')); ok(await till('city'), 'ut genom dörren till staden');
await D(() => SF.go('klader')); await till('klader'); await D(() => SF.go('city'));
ok(await till('city'), 'en butik från stan leder till stan, inte till gallerian');

// ---------- 3. önskebrunnen ----------
await inne(); await teleTill('fontan'); await tryck('fontan');
ok(await vanta(() => document.querySelectorAll('[data-onska]').length === 3), 'fontänen: tre önskningar'); await bild('3-onska');
let kr = await D(() => SF.game.money);
await p.click('[data-onska="fynd"]');
ok(await vanta(() => SF.game.galleria.st.includes('onskan')), 'myntet plumsar i och ger en stämpel');
ok((await D(() => SF.game.money)) === kr - 5, 'önskan kostar 5 kr');
ok((await D(() => SF.scene._debug.onska('lycka'))) === false, 'bara en önskan om dagen');
for (const [typ, falt] of [['fynd', 'money'], ['kraft', 'energy'], ['lycka', 'lycka']]) {
  if (typ !== 'fynd') { await D((t) => SF.scene._debug.onska(t), typ); await sov(1200); }
  await D(() => { SF.game.energy = 40; SF.game.min = 600; });
  const fore = await D((f) => SF.game[f], falt);
  await D(() => { SF.game.day += 1; });
  const slog = await vanta(() => SF.game.galleria.onskan === null);
  const efter = await D((f) => SF.game[f], falt);
  ok(slog && (falt === 'lycka' && fore === undefined ? true : efter > fore), `önskan «${typ}» slår in nästa dag (${falt} ${fore} → ${efter})`);
}

// ---------- 4. mattorget ----------
await D(() => { SF.game.day += 1; SF.game.min = 11 * 60; SF.game.hunger = 30; SF.game.money = 900; SF.game.galleria.st = []; SF.game.galleria.dag = SF.game.day; });
await inne(); await teleTill('kok-tacos'); await tryck('kok-tacos');
ok(await vanta(() => document.querySelectorAll('[data-ratt]').length === 3), 'taco-disken: tre rätter');
await p.click('[data-ratt="tacos"]'); await sov(300);
let s = await st();
ok(s.bricka === 'tacos' && (await D(() => SF.game.money)) === 855, 'brickan i händerna, 45 kr dras');
await bild('4-bricka');
ok((await D(() => SF.scene._debug.kop('burrito'))) === false, 'en bricka i taget');
const h0 = await D(() => SF.game.hunger);
await tryck('stol10');
ok(await vanta(() => SF.scene._debug.state().sitter === 'stol10'), 'går till bordet och sätter sig'); await sov(1500); await bild('4-ata');
ok(await vanta(() => SF.scene._debug.state().bricka === null, null, 30000), 'äter upp');
ok((await D(() => SF.game.hunger)) > h0 + 25 && (await G()).st.includes('mat'), 'hungern fylls och matstämpeln kommer');
await D(() => SF.scene._debug.resUpp());
for (const id of ['nudelsoppa', 'dumplings', 'riswok', 'burrito', 'nachos', 'jordgubb', 'mango', 'yoghurt']) await D((id) => { SF.game.hunger = 20; SF.scene._debug.kop(id); SF.scene._debug.act('stol41'); }, id).then(() => sov(150)).then(() => vanta(() => SF.scene._debug.state().bricka === null, null, 30000)).then((r) => { if (!r) ok(false, `${id} går att äta`); });
ok(true, 'alla nio rätter går att köpa och äta');
await D(() => { SF.game.hunger = 30; SF.scene._debug.resUpp(); SF.scene._debug.kop('burrito'); });
await p.reload(); await vanta(() => !!window.SF?.game, null, 90000); await sov(1200); await inne();
ok((await st()).bricka === 'burrito', 'brickan finns kvar efter omladdning');
const h1 = await D(() => SF.game.hunger); await D(() => SF.go('city')); await till('city');
ok((await D(() => SF.game.hunger)) > h1 + 30 && (await G()).mat === null, 'går man med brickan äter man på vägen');

// ---------- 5. arkaden ----------
await inne(); await teleTill('klo'); await tryck('klo');
ok(await vanta(() => globalThis.__klo && !!document.querySelector('.pb-spel')), 'klomaskinen startar'); await bild('5-klo');
const antal = () => D(async () => { const { toyBag } = await import('/js/data/toys.js'); return toyBag(SF.game)['nalle-liten'] | 0; });
await p.click('.pb-spel'); await sov(200); const f1 = await D(() => __klo.fas()); await p.click('.pb-spel'); await sov(200); const f2 = await D(() => __klo.fas());
ok(f1 === 'z' && f2 === 'ner', 'två tryck: sidled, djupled, ner');
ok(await vanta(() => __klo.klar(), null, 30000), 'omgången tar slut'); await stang();
await D(() => { SF.game.galleria.klo = 0; });
for (let i = 0; i < 3; i++) {
  await D(() => SF.scene._debug.act('klo')); await sov(300);
  await D(() => { __klo.sikta(1); });
  ok(await vanta(() => __klo.klar(), null, 30000) && !!(await D(() => __klo.vann())), `rakt över leksaken: vinst ${i + 1} (${await D(() => __klo.vann())})`);
  if (!i) await bild('5-klovinst'); await stang();
}
kr = await D(() => SF.game.money); await D(() => SF.scene._debug.act('klo')); await sov(300);
ok((await G()).klo === 3 && (await D(() => SF.game.money)) === kr, 'högst tre vinster om dagen, sedan är maskinen tom');
await D(() => { SF.game.galleria.klo = 0; SF.scene._debug.act('klo'); }); await sov(300); await D(() => __klo.sikta(0, -10));
ok(await vanta(() => __klo.klar(), null, 30000) && (await D(() => __klo.vann())) === null, 'snett grepp ger ingen vinst'); await stang();

await tryck('kittel'); ok(await vanta(() => globalThis.__kittel && !__kittel.klar()), 'Kittelmullvaden startar');
let igel = false, tangent = false;
const slutTid = Date.now() + 90000;
while (Date.now() < slutTid && !(await D(() => __kittel.klar()))) {
  const u = await D(() => __kittel.uppe.map((x) => x && !x.skrattar && x.t > 0.1 ? x.typ : null));
  const i = u.findIndex((x) => x && x !== 'igel');
  if (i >= 0) { if (!tangent) { const a = await D(() => __kittel.poang()); await p.keyboard.press(String(i + 1)); tangent = (await D(() => __kittel.poang())) > a; } else { const [bx, by] = await D((i) => { const r = document.querySelector('.pb-spel').getBoundingClientRect(), k = Math.min(r.width / 184, r.height / 104), h = __kittel.HAL[i]; return [r.left + (r.width - 184 * k) / 2 + h.x * k, r.top + (r.height - 104 * k) / 2 + (h.y - 10) * k]; }, i); await p.mouse.click(bx, by); } }
  else if (!igel && u.includes('igel')) { const a = await D(() => __kittel.poang()); await D((i) => __kittel.kittla(i), u.indexOf('igel')); igel = a < 1 || (await D(() => __kittel.poang())) < a; if (SHOT) await bild('5-kittel'); }
  await sov(60);
}
const po = await D(() => __kittel.poang()); q = await G();
ok(tangent && po >= 5, `mullvadarna går att kittla med tangent och tryck (${po} poäng)`);
ok(igel, 'igelkotten ger minus');
ok(q.lotter >= 1 && q.rek === po && q.st.includes('spel'), `biljetter (${q.lotter}), rekord och stämpel`); await stang();
await D(() => { SF.game.galleria.lotter = 30; }); const a0 = await antal();
await tryck('vinst'); ok(await vanta(() => document.querySelectorAll('[data-vinst]').length >= 6), 'vinstdisken'); await bild('5-vinst');
ok(await D(() => document.querySelector('[data-vinst="plysch-mysan"]').disabled), 'för dyra vinster är gråa');
await p.click('[data-vinst="nalle-liten"]'); await sov(300);
ok((await G()).lotter === 5 && (await antal()) === a0 + 1, 'nallen byts mot 25 biljetter och hamnar i leksakslådan'); await stang();

// ---------- 6. kortet och bänken ----------
await D(() => { Object.assign(SF.game.galleria, { st: ['butik', 'mat', 'spel'], dag: SF.game.day, kort: 0, onskDag: 0, onskan: null }); SF.game.money = 500; SF.scene._debug.onska('lycka'); });
ok(await vanta(() => SF.game.galleria.kort === 1), 'fyra stämplar = fullt kort');
ok((await D(() => SF.game.money)) === 520, 'kortet ger 25 kr (500 − 5 + 25)');
ok((await st()).guide === null, 'guiden är klar efter första kortet'); await sov(300); await bild('6-kort');
await D(() => { const r = SF.scene._debug.kortRuta(); SF.scene.down(r.x + r.w / 2, r.y + r.h / 2); });
ok(await vanta(() => /4|✅/.test(document.querySelector('#modal .dlg')?.innerHTML || '')), 'kortet i hörnet går att öppna'); await stang();
await D(() => { SF.game.galleria.kort = 0; SF.game.galleria.st = []; }); ok((await st()).guide === 'butik', 'pilen visas igen utan fullt kort');
await D(() => { const r = SF.scene._debug.kortRuta(); SF.scene.down(r.x + 5, r.y + 5); }); await sov(200); await D(() => document.querySelector('#modal .dlg-foot .btn').click()); await sov(200);
ok((await st()).guide === null, 'guiden går att stänga av'); await stang();
await teleTill('bank2'); await tryck('bank2'); ok(await vanta(() => SF.scene._debug.state().sitter === 'bank2'), 'sätter sig på bänken'); await bild('6-bank');
await D(() => SF.scene.down(200, 190)); ok(await vanta(() => SF.scene._debug.state().sitter === null), 'reser sig igen');
await tryck('info'); ok(await vanta(() => document.querySelectorAll('[data-vag]').length === 4), 'Ines visar vägen'); await p.click('[data-vag="spel"]');
ok(await vanta(() => Math.abs(SF.scene._debug.pos().x - 922) < 12, null, 40000), 'figuren går till arkaden');

// ---------- 7. sparning och stängning ----------
await D(() => { SF.game.galleria.lotter = 17; SF.game.galleria.kort = 3; SF.game.save(); });
await p.reload(); await vanta(() => !!window.SF?.game, null, 90000); await sov(1000);
q = await G(); ok(q.lotter === 17 && q.kort === 3 && q.guide === false, 'sparas och laddas');
ok(await D(async () => { const { rensaGalleria: r } = await import('/js/kopcentrum/regler.js'); return [undefined, null, 'x', [], { st: 'a', lotter: -4, onskan: { typ: 'fel' }, klo: 99, mat: {} }].every((v) => { const o = r(v); return Array.isArray(o.st) && o.lotter === 0 && o.onskan === null && o.klo <= 3 && o.mat === null; }); }), 'gammal och trasig sparning laddas säkert');
await inne(); await D(() => { SF.game.min = 21 * 60 + 1; });
ok(await vanta(() => SF.sceneName === 'city'), 'kl 21 stänger gallerian och man kommer ut'); await stang();
await p.context().close();

// telefonen
p = await sida({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, SPAR, '&mobfill=1');
await inne(); await sov(800);
const tel = await D(() => { const d = SF.scene._debug, s = d.state(); return { safe: s.safe, vw: s.vw, kort: d.kortRuta(), sma: d.spots().filter((id) => { const r = d.ruta(id), y0 = Math.max(r[1], s.safe.y0), y1 = Math.min(r[3], s.safe.y1); return r[2] - r[0] < 22 || y1 - y0 < 22; }) }; });
ok(tel.sma.length === 0, `telefonen: alla platser syns och är minst 22 px (${tel.sma.join(', ') || 'inga för små'})`);
ok(tel.kort.y >= tel.safe.y0 && tel.kort.h >= 22 && tel.kort.w >= 22, 'kortet ligger i den synliga delen');
await bild('7-telefon');
await teleTill('kok-smoothie');
const pt = await D(() => { SF.scene._debug.lockCam(630); const cv = [...document.querySelectorAll('canvas')].sort((a, b) => b.width - a.width)[0], b = cv.getBoundingClientRect(), r = SF.scene._debug.ruta('kok-smoothie'), k = SF.pxs * b.width / cv.width; return [b.left + ((r[0] + r[2]) / 2 - SF.scene._debug.state().cam) * k, b.top + 75 * k]; });
await p.touchscreen.tap(pt[0], pt[1]);
ok(await vanta(() => document.querySelectorAll('[data-ratt]').length === 3), 'ett riktigt tryck på telefonen öppnar smoothiebaren');
await p.context().close();

ok(errs.length === 0, `inga konsolfel (${errs.slice(0, 3).join(' | ') || 'rent'})`);
await browser.close();
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);
