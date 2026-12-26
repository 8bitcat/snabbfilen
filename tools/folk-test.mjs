// 👥 FOLK I STAN i spelet (reglerna och balansen: tools/folk-regler.mjs): invånarna går i staden, personkortet, samtalet, presenten,
// stunderna, rutan när de inte räcker, Kompisgodis, kursen, appen, sparfilen.   SMOKE_PORT=… node tools/folk-test.mjs
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
const PORT = process.env.SMOKE_PORT || 8788, OUT = new URL('./out/folk/', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1');
fs.mkdirSync(OUT, { recursive: true });
let fel = 0; const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fel++; };
const b = await chromium.launch(), errs = [];
const SAVE = { v: 1, day: 5, min: 600, money: 5000, hunger: 80, energy: 80, lycka: 80, hygien: 80, home: 'lagenhet', jobs: {}, fridge: {}, earned: 0 };
async function oppna(save = {}, { app = false, vy = { width: 844, height: 390 } } = {}) {
  const p = await (await b.newContext({ viewport: vy, isMobile: true, hasTouch: true })).newPage(); p.setDefaultTimeout(30000);
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(([s, app]) => {
    if (app) window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: {
      getProducts: ({ productIdentifiers: L }) => { const productIdentifiers = L.filter((id) => !window.__saknas || !/kompisgodis/.test(id)); return (window.__nere ? new Promise(() => {}) : Promise.resolve({ products: productIdentifiers.map((id) => ({ identifier: id, title: id, priceString: '19,00 kr', price: 19, currencyCode: 'SEK' })) })); },
      purchaseProduct: async (o) => { (window.__kop = window.__kop || []).push(o); return { transactionId: 't' + window.__kop.length, productIdentifier: o.productIdentifier }; },
      restorePurchases: async () => {}, getPurchases: async () => ({ purchases: [] }), addListener: async () => ({ remove() {} }) } } };
    if (sessionStorage.k) return; sessionStorage.k = 1; localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_hud', 'pix');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Kim', look: { skin: '#eec3a0', hair: '#6b3a1e', style: 'long', top: 'tee', shirt: '#d85a8a', pants: '#2d3a5c', shoes: '#f2f2f2' } }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify(s)); }, [{ ...SAVE, ...save }, app]);
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&mobfill=1&world=fo${Math.random().toString(36).slice(2)}`);
  await p.waitForFunction(() => !!window.SF?.game && SF.hasScene('universitet')); await p.waitForTimeout(500); return p;
}
const M = (p, f, a) => p.evaluate(async ([f, a]) => { const m = await import('./js/core/folkapp.js'), F = await import('./js/core/folk.js'), I = await import('./js/data/invanare.js'); return new Function('m', 'F', 'I', 'a', 'g', 'return (' + f + ')')(m, F, I, a, SF.game); }, [f, a]);
const finns = (p, s) => p.evaluate((s) => !!document.querySelector('#modal:not(.hidden) ' + s), s);
const klick = (p, s) => p.evaluate((s) => document.querySelector('#modal ' + s).click(), s);
const P = (r, x = {}) => ({ r, m: 1, n: {}, ...x });

await Promise.all([
  (async () => { // staden: de som går runt är invånare, var och en bara en gång, och ett tryck öppnar kortet
    const p = await oppna(); await p.evaluate(() => SF.go('city')); await p.waitForTimeout(1500);
    const r = await p.evaluate(() => { const L = SF.scene._debug.sim().life._debug.peds().filter((q) => q.kind === 'folk'), id = L.map((q) => q.inv).filter(Boolean); return { alla: L.length, inv: id.length, unika: new Set(id).size }; });
    // busskuren går före den som står där och väntar på bussen: ett tryck öppnar resmålen, inte personkortet
    const kur = await p.evaluate(async () => { const { busStopById } = await import('/js/city/map.js'), D = SF.scene._debug, s = busStopById('pixeltorget'); D.teleport(s.x + 40, s.y + 6); const q = D.sim().life._debug.peds().find((q) => q.inv && !q.hidden && !q.gone && !q.sit);
      if (!q) return 'ingen'; Object.assign(q, { x: s.x, y: s.y, ox: 0, oy: 0 }); const c = D.cam(), traff = D.sim().life.personAt(s.x, s.y - 16) === q; SF.scene.down(s.x - c.x, s.y - 16 - c.y); return traff ? 'traff' : 'miss'; });
    await p.waitForFunction(() => document.querySelector('#modal:not(.hidden) [data-djur]'), null, { timeout: 12000 }).catch(() => {});
    const oppet = await p.evaluate(() => document.querySelector('#modal:not(.hidden)')?.className + ' ' + (document.querySelector('#modal:not(.hidden)')?.innerText || '').slice(0, 60));
    ok(kur === 'traff' && await finns(p, '[data-djur]') && !(await finns(p, '.dlg-folk')), `ett tryck på busskuren öppnar resmålen även när en invånare står i vägen (${kur}, ${oppet})`);
    await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
    ok(r.inv >= r.alla * 0.7 && r.unika === r.inv, `de som går i staden är invånare, ingen två gånger (${r.inv} av ${r.alla})`);
    let id = null; for (let i = 0; i < 40 && !id; i++) { id = await p.evaluate(async () => { const { ALL_BUILDINGS, BUS_STOPS } = await import('/js/city/map.js'), D = SF.scene._debug, q = D.sim().life._debug.peds().find((q) => q.inv && !BUS_STOPS.some((s) => Math.abs(q.x - s.x) < 50 && Math.abs(q.y - s.y) < 60) && !q.hidden && !q.gone && !q.door && !q.leader && !q.sit && !q.jogger && q.onCross < 0 && !ALL_BUILDINGS.some((b) => q.x >= b.door.x0 - 40 && q.x < b.door.x1 + 40)); if (!q) return null;
      D.teleport(q.x - 22, q.y); const c = D.cam(); SF.scene.down(q.x + q.ox - c.x, q.y + q.oy - 16 - c.y); return document.querySelector('.dlg-folk')?.dataset.person === q.inv ? q.inv : null; }); if (!id) await p.waitForTimeout(250); }
    ok(!!id && await finns(p, '.dlg-folk [data-akt=prata]') && !(await finns(p, '[data-akt=fika]')), `ett tryck på någon öppnar kortet, och en främling kan man bara prata med (${id})`);
    await p.screenshot({ path: OUT + 'kort-ny.png' });
    await klick(p, '[data-akt=prata]'); const n = await p.evaluate(() => document.querySelectorAll('#modal [data-svar]').length); ok(n === 3, `tre svar att välja mellan (${n})`); await p.screenshot({ path: OUT + 'samtal.png' });
    await klick(p, '[data-svar="0"]'); await p.waitForTimeout(200);
    const e = await M(p, '({ s: F.steg(g, a), st: F.stunder(g), kvar: F.kan(g, a, "prata").skal })', id); ok(e.s === 1 && e.st === 4 && e.kvar === 'dag', 'efter samtalet är ni bekanta och det tog en stund');
    await klick(p, '[data-akt=present]'); await klick(p, '[data-pres=bok]'); await p.waitForTimeout(200); ok(await M(p, 'F.stunder(g) === 3 && g.money === 4960', id), 'presenten kostar en stund och pengar');
    await p.reload(); await p.waitForFunction(() => !!window.SF?.game); ok(await M(p, 'F.steg(g, a) === 1 && F.stunder(g) === 3', id), 'relationen och stunderna finns kvar efter omladdning');
    await p.close();
  })(),
  (async () => { // stunderna räcker inte: rutan i appen, priset, köpet, godiset, sova
    const p = await oppna({ folk: { v: 1, st: 1, p: { runa: P(50) } } }, { app: true });
    await p.evaluate(() => { window.__nere = false; }); await M(p, 'm.openPerson(SF, "runa") && 1'); await klick(p, '[data-akt=middag]'); await p.waitForTimeout(500);
    ok(await finns(p, '.dlg-folk[data-brist=middag]') && await finns(p, '[data-billig]') && await finns(p, '[data-kurs]'), 'för få stunder: rutan med något billigare och kursen');
    ok(await p.evaluate(() => document.querySelector('[data-kop]')?.textContent.trim() === '19,00 kr'), 'godiset visas med App Stores pris'); await p.screenshot({ path: OUT + 'brist.png' });
    await klick(p, '[data-kop]'); await p.waitForTimeout(500);
    const r = await p.evaluate(() => ({ o: window.__kop[0], f: SF.game.folk, spar: JSON.parse(localStorage.getItem('snabbfilen_save1')).folk, butik: document.querySelector('.dlg-butik') }));
    ok(r.o.isConsumable && /folk\.kompisgodis$/.test(r.o.productIdentifier) && r.f.godis === 9 && r.f.st === 5 && r.spar.godis === 9 && !r.butik, `köpet ger 10 bitar, en äts direkt och resten är sparade (${r.f.godis} kvar)`);
    const d = await M(p, '(() => { g.min = 480; g.folk.st = 0; g.folk.vaken = 0; g.sleep(); const a = g.folk.st; g.min = 1300; g.sleep(); return [a, g.folk.st]; })()'); ok(d[0] === 0 && d[1] >= 5, `en tupplur fyller inte på, men en natt efter en hel dag gör det (${d})`);
    await p.close();
  })(),
  (async () => { // webben: ingen köprad. App Store svarar inte: inget pris
    const p = await oppna({ folk: { v: 1, st: 0, p: { runa: P(50) } } }); await M(p, 'm.openBrist(SF, "runa", "middag") && 1'); ok(!(await finns(p, '[data-kop]')) && await finns(p, '[data-kurs]'), 'på webben finns inget att köpa, bara de andra vägarna'); await p.close();
    const q = await oppna({ folk: { v: 1, st: 0, p: { runa: P(50) } } }, { app: true }); await q.evaluate(() => { window.__nere = true; }); await M(q, 'm.openBrist(SF, "runa", "middag") && 1'); await q.waitForTimeout(300);
    ok(await q.evaluate(() => { const k = document.querySelector('[data-kop]'); return k.disabled && k.textContent.trim() === '…'; }), 'priset visas inte förrän App Store har svarat'); await q.close();
    const s = await oppna({ folk: { v: 1, st: 0, p: { runa: P(50) } } }, { app: true }); await s.evaluate(() => { window.__saknas = true; }); await M(s, 'm.openBrist(SF, "runa", "middag") && 1'); await s.waitForTimeout(500);
    ok(!(await finns(s, '[data-kop]')) && await finns(s, '[data-kurs]'), 'har Apple inte godkänt godiset än syns det inte i rutan …');
    await s.evaluate(async () => { (await import('./js/core/kop.js')).openButik(SF); }); await s.waitForTimeout(500);
    ok(await s.evaluate(() => !document.querySelector('[data-tab=folk]') && !document.querySelector('[data-kop=kompisgodis]') && document.querySelectorAll('[data-kop]').length > 20), '… och inte i Butiken, men alla andra varor finns'); await s.close();
  })(),
  (async () => { // kursen, appen, kapitlen, stegen, sent på kvällen
    const p = await oppna({ folk: { v: 1, st: 5, p: { runa: P(95), idris: P(30), milo: P(60) } } });
    const k = await M(p, '(() => { const o = []; o.push(g.enroll("social2").ok); for (const id of F.KURSER) { o.push(g.enroll(id).ok); let n = 0; while (g.canLecture(id).ok && n++ < 9) { g.attendLecture(id); g.day++; g.min = 500; g.energy = 90; } g.takeExam(id, 3); o.push(F.bank(g)); g.min = 500; } return o; })()'); ok(k.join() === 'false,true,7,true,9,true,12', `kursens tre delar ger 7, 9 och 12 stunder, i ordning (${k})`);
    await M(p, 'm.openFolk(SF) && 1'); ok(await p.evaluate(() => /3 av 60/.test(document.querySelector('.dlg-folk').innerText) && document.querySelectorAll('[data-pers]').length >= 3), 'appen: 3 av 60, med dem man känner'); await p.screenshot({ path: OUT + 'app.png' });
    await klick(p, '[data-folkflik=nya]'); ok(await p.evaluate(() => document.querySelectorAll('.folk-lista [data-vag]').length === 57), 'och 57 kvar att träffa');
    await M(p, 'm.openPerson(SF, "milo", { nara: true }) && 1'); ok(!(await finns(p, '[data-akt=klubb]')) && !(await finns(p, '[data-akt=middag]')) && await finns(p, '[data-akt=bank]'), 'med ett barn finns bara lekplatssakerna');
    await M(p, 'm.openPerson(SF, "runa") && 1'); ok(await finns(p, '[data-kap]') && await finns(p, '[data-minne]'), 'en bästa vän har en berättelse och en present'); await p.screenshot({ path: OUT + 'kort-basta.png' });
    await klick(p, '[data-minne]'); ok(await p.evaluate(() => SF.game.storage.some((s) => s.k === 'minne_runa')), 'minnessaken ligger i förrådet');
    await klick(p, '[data-kap]'); for (let i = 0; i < 8 && !(await finns(p, '[data-akt]')); i++) { await klick(p, '.dlg-foot .btn-go'); await p.waitForTimeout(80); } ok(await M(p, 'g.folk.p.runa.kap === 1'), 'första kapitlet är läst');
    await M(p, '(g.min = 1415, m.openPerson(SF, "idris"), 1)'); ok(await p.evaluate(() => document.querySelector('[data-akt=fika]').disabled), 'sent på kvällen hinner man inte');
    const l = await p.evaluate(() => { const d = document.querySelector('.dlg'), r = d.getBoundingClientRect(); return { in: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, flod: [...d.querySelectorAll('.btn')].filter((x) => x.scrollWidth > x.clientWidth + 2).length }; }); ok(l.in && !l.flod, `kortet får plats på telefonen (${JSON.stringify(l)})`);
    await p.close();
  })(),
]);
ok(!errs.length, `inga fel i spelet ${errs.slice(0, 4).join(' | ')}`);
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT'); setTimeout(() => process.exit(fel ? 1 : 0), 500); b.close();
