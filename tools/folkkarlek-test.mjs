// 💕 KÄRLEKEN MED STADENS INVÅNARE: kär → ihop → flytta ihop → bröllop → barn med tre invånare och tre utseenden, spärrarna,
// partnern hemma (dag, soffa, natt, jobb) och att allt finns kvar efter omladdning.   SMOKE_PORT=… node tools/folkkarlek-test.mjs
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788, OUT = new URL('./out/folkkarlek/', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1');
fs.mkdirSync(OUT, { recursive: true });
let fel = 0; const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fel++; };
const b = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu-rasterization', '--ignore-gpu-blocklist'] }), errs = [];
const P = (r, x = {}) => ({ r, s: r >= 90 ? 5 : r >= 70 ? 4 : r >= 45 ? 3 : 0, m: 1, n: { fika: 3 }, d: {}, ...x });
const LOOKS = [
  { skin: '#eec3a0', hair: '#6b3a1e', style: 'long', shirt: '#d85a8a', pants: '#2d3a5c' },
  { skin: '#744a2d', hair: '#1d1714', style: 'short', shirt: '#46a35a', pants: '#3a3a44' },
  { skin: '#f6d7bf', hair: '#ecd489', style: 'bob', shirt: '#3a7bd5', pants: '#5a4632' }];
const oppna = async (save, look = LOOKS[0]) => {
  const p = await (await b.newContext({ viewport: { width: 844, height: 390 } })).newPage(); p.setDefaultTimeout(90000);
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(([s, l]) => { if (sessionStorage.k) return; sessionStorage.k = 1; localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Kyo', look: l, color: '#ffd23f' })); localStorage.setItem('snabbfilen_save1', JSON.stringify(s)); }, [{ v: 1, day: 9, min: 1080, money: 9000, hunger: 90, energy: 60, home: 'lagenhet', fridge: {}, jobs: {}, earned: 500, wardrobe: [], storage: [], deco: {}, lycka: 60, ...save }, look]);
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&brfart=9&world=fk${Math.random().toString(36).slice(2)}`);
  await redo(p); return p;
};
const redo = async (p) => { await p.waitForFunction(() => !!window.SF?.game && SF.hasScene('sjoboden')); await p.evaluate(async () => { window.F = await import('/js/core/folk.js'); window.FA = await import('/js/core/folkapp.js'); }); await p.waitForTimeout(300); };
const rensa = (p) => p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const kort = (p, id) => p.evaluate((i) => FA.openPerson(SF, i, { nara: true }), id);
const knapp = (p, v) => p.locator(`#modal [data-karl="${v}"]`);
const bild = (p, n) => p.screenshot({ path: `${OUT}${n}.png` });
const partner = (p) => p.evaluate(() => SF.scene._debug.partner?.());
const hem = async (p) => { await rensa(p); await p.evaluate(() => { SF.roomSub = 0; SF.go('room'); }); await p.waitForFunction(() => SF.sceneName === 'room' && SF.scene?._debug?.partner); await p.waitForTimeout(400); };

// ---------- hela vägen, tre par ----------
async function vagen(id, look, nr) {
  const p = await oppna({ folk: { v: 1, st: 5, p: { [id]: P(92) } } }, look), namn = await p.evaluate(async (i) => (await import('/js/data/invanare.js')).invanare(i).namn, id);
  await kort(p, id); ok(await knapp(p, 'kar').count() === 1 && await knapp(p, 'par').count() === 0, `${namn}: «Säg att du är kär» finns i kortet`); if (nr === 0) { await knapp(p, 'kar').scrollIntoViewIfNeeded(); await bild(p, '1-kort-kar'); }
  await knapp(p, 'kar').click(); await p.waitForSelector('[data-karleksvar]'); if (nr === 0) { await p.waitForTimeout(250); await bild(p, '2-svar-kar'); }
  await p.locator('#modal .btn-go').last().click(); ok(await knapp(p, 'par').count() === 0 && /dejt/.test(await p.locator('.folkk').innerText()), `${namn}: först dejter, sedan ihop`);
  await p.evaluate(() => { SF.game.folk.karlek.dejter = 2; }); await kort(p, id); await knapp(p, 'par').click(); await p.waitForSelector('[data-karleksvar]');
  ok(await p.evaluate(() => SF.game.folk.karlek.status) === 'par', `${namn}: ihop`);
  await kort(p, id); ok(await knapp(p, 'flytta').count() === 1 && await knapp(p, 'gifta').count() === 0, `${namn}: flytta ihop går, fria väntar några dagar`); if (nr === 0) { await knapp(p, 'flytta').scrollIntoViewIfNeeded(); await bild(p, '3-kort-par'); }
  await knapp(p, 'flytta').click(); await p.waitForSelector('[data-karleksvar]'); ok(await p.evaluate(() => F.partnerHemma(SF.game)?.id) === id, `${namn}: bor ihop`);
  await p.evaluate(() => { SF.game.day += 3; }); await kort(p, id); await knapp(p, 'gifta').click(); await p.waitForSelector('[data-karleksvar]'); if (nr === 0) await bild(p, '4-frieri');
  ok(await p.evaluate(() => SF.game.folk.karlek.status === 'par' && SF.game.folk.karlek.fria === 1), `${namn}: ja på frieriet, inte gifta än`);
  await p.locator('#modal .btn-go').last().click(); await p.waitForFunction(() => SF.sceneName === 'kyrka' && SF.brollop);
  const faser = [];
  for (let i = 0; i < 300; i++) {
    const f = await p.evaluate(() => SF.brollop?.fas); if (f && !faser.includes(f)) { faser.push(f); if (nr < 3) { await p.waitForTimeout(f === 'samling' ? 700 : 350); await bild(p, `5-vigsel-${nr}-${faser.length}-${f}`); } }
    if (f === 'fram' || f === 'samling') await p.keyboard.down('ArrowUp'); if (f === 'slut' || !f) break; await p.waitForTimeout(60);
  }
  await p.keyboard.up('ArrowUp');
  ok(faser.includes('konfetti') && await p.evaluate(() => SF.game.folk.karlek.status) === 'gift', `${namn}: gift i Söderkyrkan (${faser.join(' → ')})`);
  await p.waitForTimeout(600); await bild(p, `6-gift-${nr}`);
  await hem(p); ok(await p.evaluate(() => !SF.brollop), `${namn}: bröllopet är över när man går hem`);
  await kort(p, id); await knapp(p, 'barn').click(); await p.waitForTimeout(300); const fam = await p.locator('#modal').innerText();
  ok(fam.includes(namn), `${namn}: står i Familjecentralen`); if (nr === 0) await bild(p, '7-familj');
  await p.reload(); await redo(p); const k = await p.evaluate(() => SF.game.folk.karlek);
  ok(k?.id === id && k.status === 'gift' && k.bor === 1, `${namn}: allt finns kvar efter omladdning`);
  await p.close();
}

// ---------- spärrarna ----------
async function sparrar() {
  let p = await oppna({ folk: { v: 1, st: 5, p: { wilhelmina: P(95), milo: P(95), noor: P(95) } } });
  await kort(p, 'wilhelmina'); await knapp(p, 'kar').click(); await p.waitForSelector('[data-karleksvar]'); await bild(p, '8-baravan');
  ok(await p.evaluate(() => !SF.game.folk.karlek), 'den som bara vill vara vänner säger det snällt'); await kort(p, 'wilhelmina'); ok(await knapp(p, 'kar').count() === 0, '… och frågan kommer inte igen');
  await kort(p, 'milo'); ok(await p.locator('.folkk').count() === 0, 'ett barn har ingen kärleksdel'); ok(await p.evaluate(() => F.karlek(SF.game, 'milo', 'kar').skal) === 'barn', '… och regeln säger nej');
  await p.evaluate(() => { SF.game.relation = { id: 'x1', namn: 'Alex', status: 'ihop', sedan: 1 }; }); await kort(p, 'noor');
  ok(await knapp(p, 'kar').count() === 0 && /Alex/.test(await p.locator('.folkk').innerText()), 'ihop med en spelare: går inte med en invånare');
  await p.close();
  p = await oppna({ folk: { v: 1, st: 5, p: { noor: P(95) }, karlek: { id: 'noor', status: 'gift', sedan: 2, dejter: 3, bor: 1, gift: 6 } } });
  const r = await p.evaluate(async () => { const D = await import('/js/core/dejtapp.js'); D.openDejtApp(SF); await new Promise((s) => setTimeout(s, 400)); return { text: document.querySelector('#modal').innerText + document.body.innerText, fn: Object.keys(D) }; });
  ok(/Noor/.test(r.text), `dejtappen visar partnern (${r.fn.join(', ')})`); await bild(p, '9-dejtapp');
  await rensa(p); await p.evaluate(async () => { const R = await import('/js/net/relnat.js'); R.relKrokar.ihopFraga({ vid: 'provprovprov', namn: 'Alex', look: {} }); });
  await p.waitForFunction(() => /Alex/.test(document.querySelector('#modal').textContent) && /Noor/.test(document.querySelector('#modal').textContent), null, { timeout: 40000 }).catch(() => {}); await bild(p, '9b-spelare-fragar');
  ok(await p.locator('#modal .btn').count() === 1 && /snällt nej/.test(await p.locator('#modal').innerText()), 'ihop med en invånare: en spelare som frågar får ett snällt nej'); await p.locator('#modal .btn-go').click();
  ok(await p.evaluate(() => !SF.game.relation && SF.game.folk.karlek.status === 'gift'), '… och ingenting ändras');
  await kort(p, 'noor'); await knapp(p, 'slut').click(); await p.waitForTimeout(150); await bild(p, '10-slut'); await p.locator('#modal .btn-red').click(); ok(await p.evaluate(() => !SF.game.folk.karlek && F.steg(SF.game, 'noor') === 5), 'göra slut: vänskapen finns kvar');
  await p.close();
}

// ---------- partnern hemma ----------
async function hemma() {
  const folk = { v: 1, st: 5, p: { noor: P(95) }, karlek: { id: 'noor', status: 'gift', sedan: 2, dejter: 3, bor: 1, gift: 6 } };
  const p = await oppna({ folk, day: 13, deco: { lagenhet: undefined } }); await hem(p);
  let d = await partner(p); ok(d?.har && !d.sover, `partnern är hemma på kvällen (${JSON.stringify(d)})`); await bild(p, '11-hemma-dag');
  const satt = await p.evaluate(() => SF.scene._debug.partnerRoom.sitt()); if (satt) { await p.waitForFunction(() => SF.scene._debug.partner().sitter, null, { timeout: 40000 }).catch(() => {}); d = await partner(p); ok(d.sitter, 'partnern sätter sig i soffan'); await p.evaluate(() => SF.scene._debug.partnerRoom.prata('Vad mysigt vi har det.')); await p.waitForTimeout(250); await bild(p, '12-soffan'); } else console.log('  (ingen soffa i rummet)', d.stolar);
  await p.evaluate(() => { const D = SF.scene._debug, d = D.partner(), x = D.toScreen(d.x), y = d.y - 14; SF.scene.down(x, y); SF.scene.up?.(x, y); });
  await p.waitForSelector('#modal .dlg-folk', { timeout: 40000 }).catch(() => {}); ok(/Noor/.test(await p.locator('#modal').innerText()), 'tryck på partnern: kortet'); await p.waitForTimeout(200); await bild(p, '13-kort-hemma'); await rensa(p);
  ok(await p.evaluate(async () => { const g = SF.game, C = F.partnerLage; g.day = 8; const j = F.partnerJobb(g, 'noor'); g.min = j[0] + 60; const a = C(g); g.min = 1380; const s = C(g); g.day = 13; g.min = 720; return a === 'jobb' && s === 'sover' && C(g) === 'hemma'; }), 'jobbar på vardagar, sover på natten, ledig på helgen');
  await p.evaluate(() => { SF.game.day = 8; SF.game.min = F.partnerJobb(SF.game, 'noor')[0] + 30; }); await p.waitForFunction(() => SF.scene._debug.partner()?.sub == null, null, { timeout: 40000 }).catch(() => {}); ok((await partner(p)).sub == null, 'går till jobbet genom dörren');
  await p.evaluate(async () => { SF.game.min = 18 * 60; }); await p.waitForFunction(() => SF.scene._debug.partner()?.har, null, { timeout: 40000 }).catch(() => {}); ok((await partner(p)).har, 'kommer hem igen'); await p.waitForTimeout(300); await bild(p, '14-kommer-hem');
  const lik = await p.evaluate(async () => { const B = await import('/js/core/barn.js'), I = await import('/js/data/invanare.js'), g = SF.game, n = I.invanare('noor').look, l = B.liknarLook(SF.avatar.look, n); g.day = 13; g.barn = B.nyttBarn({ namn: 'Elis', look: l }, 1); return [SF.avatar.look.hair, n.hair].includes(g.barn.look.hair); });
  ok(lik, 'barnet kan likna er två'); await p.waitForFunction(() => !!SF.scene._debug.barn().kid, null, { timeout: 40000 }).catch(() => {});
  await p.waitForFunction(() => { const R = SF.scene._debug.partnerRoom, d = R.debug(); if (!d.prat) R.prata('', true); return d.prat && /Elis/.test(d.prat); }, null, { timeout: 40000 }).then(() => ok(true, 'partnern pratar med barnet'), () => ok(false, 'partnern pratar med barnet')); await bild(p, '18-familjen');
  await p.close();
}
async function natten(home, deco, namn, somna = true) {
  const p = await oppna({ home, deco, day: 13, min: 1390, folk: { v: 1, st: 5, p: { noor: P(95) }, karlek: { id: 'noor', status: 'par', sedan: 2, dejter: 3, bor: 1 } } }); await hem(p);
  const s = (await partner(p)).sub; if (s != null) { await p.evaluate((i) => { SF.roomSub = i; SF.go('room'); }, s); await p.waitForTimeout(500); }
  const d = await partner(p); ok(d.sover && d.har, `${namn}: sover på natten (${d.dubbel ? 'dubbelsängen' : 'madrass'})`); await bild(p, `15-natt-${namn}`);
  if (somna) {
    await p.evaluate(() => { const D = SF.scene._debug, h = D.spot(D.props().find((x) => x.fn === 'sova').k); SF.scene.down(h.x, h.y); SF.scene.up?.(h.x, h.y); });
    await p.waitForFunction(() => /Sova/.test(document.querySelector('#modal').textContent), null, { timeout: 40000 }).catch(() => {});
    await p.evaluate(() => [...document.querySelectorAll('#modal .dlg-foot .btn')].find((x) => /Sov/.test(x.textContent))?.click());
    ok(await p.waitForFunction(() => SF.scene._debug.hold(0.8), null, { timeout: 40000 }).then(() => true, () => false), `${namn}: man lägger sig bredvid`); await p.waitForTimeout(400); await bild(p, `16-somna-${namn}`);
    await p.evaluate(() => SF.scene._debug.hold(2.6)); await p.waitForTimeout(400); await bild(p, `17-sover-${namn}`); ok((await partner(p)).sover, `${namn}: partnern ligger kvar bredvid i mörkret`);
    await p.evaluate(() => SF.scene._debug.hold(null)); ok(await p.waitForFunction(() => !SF.scene._debug.sleep() && !SF.scene._debug.partner().sover, null, { timeout: 40000 }).then(() => true, () => false), `${namn}: båda är vakna på morgonen`);
  }
  await p.close();
}
const T0 = Date.now();
const del = process.argv[2] || '';   // bara en del: vagen | sparrar | hemma | natten
const kor = [];
if (!del || del === 'vagen') kor.push(vagen('noor', LOOKS[0], 0), vagen('idris', LOOKS[1], 1), vagen('nico', LOOKS[2], 2));
if (!del || del === 'sparrar') kor.push(sparrar());
if (!del || del === 'hemma') kor.push(hemma());
if (!del || del === 'natten') kor.push(natten('lagenhet', {}, 'lagenhet'), natten('husvagn', {}, 'husvagn'));
for (const r of await Promise.allSettled(kor)) if (r.status === 'rejected') ok(false, String(r.reason).slice(0, 400));
ok(!errs.length, `inga kodfel${errs.length ? ': ' + [...new Set(errs)].slice(0, 5).join(' | ') : ''}`);
console.log(`${Math.round((Date.now() - T0) / 1000)} s · bilder: ${OUT}`);
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); console.log(fel ? `\n${fel} FEL` : '\nALLT OK'); process.exit(fel ? 1 : 0);
