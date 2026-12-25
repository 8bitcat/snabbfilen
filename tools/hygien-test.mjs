// 🫧 HYGIENEN (Miris önskan 2026-12-25, js/core/hygien.js): mätaren, duschen, badet, bubbelpoolen, tandborsten, flugorna,
// en gammal husvagn får en dusch, och alla hem har handfat + dusch eller bad.   SMOKE_PORT=… node tools/hygien-test.mjs
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788, OUT = new URL('./out/hygien/', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1');
fs.mkdirSync(OUT, { recursive: true });
let fel = 0; const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fel++; };
const b = await chromium.launch(), errs = [];
const oppna = async (save, q = '', vy = { width: 1200, height: 760 }) => {
  const p = await (await b.newContext({ viewport: vy })).newPage(); p.setDefaultTimeout(30000);
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((s) => { if (sessionStorage.k) return; sessionStorage.k = 1; localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Miri', look: { skin: '#eec3a0', hair: '#6b3a1e', style: 'long', shirt: '#d85a8a', pants: '#2d3a5c' }, color: '#ffd23f' })); localStorage.setItem('snabbfilen_save1', JSON.stringify(s)); }, { v: 1, day: 9, min: 600, money: 5000, hunger: 90, energy: 60, home: 'lagenhet', fridge: {}, jobs: {}, earned: 500, wardrobe: [], storage: [], deco: {}, lycka: 60, ...save });
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&world=hy${Math.random().toString(36).slice(2)}${q}`);
  await p.waitForFunction(() => !!window.SF?.game && SF.hasScene('sjoboden')); await p.waitForTimeout(600); return p;
};
const rum = async (p, sub) => { await p.evaluate((s) => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; SF.roomSub = s; SF.go('room'); }, sub); await p.waitForTimeout(700); };
const tryck = async (p, id) => { await p.evaluate((id) => { const q = SF.scene._debug.spot(id); SF.scene.down(q.x, q.y); }, id); await p.waitForFunction(() => SF.scene._debug.tvatt?.(), null, { timeout: 12000 }); return p.evaluate(() => SF.scene._debug.tvatt().typ); };
const klar = async (p) => { await p.waitForFunction(() => !SF.scene._debug.tvatt?.(), null, { timeout: 15000 }); return p.evaluate(() => ({ h: SF.game.hygien, t: SF.game.tander, l: SF.game.lycka })); };

await Promise.all([
  (async () => { // spelets regler
    const p = await oppna({ hygien: 50 });
    const r = await p.evaluate(() => { const g = SF.game, o = {}; o.last = g.hygien > 48; g.hygien = 50; g.passTime(600); o.tid = g.hygien; g.min = 600; g.hygien = 90; g.sleep(); o.natt = g.hygien; o.rad = g.gladNatt.some((x) => /Ren/.test(x.t)); g.hygien = 0; g.min = 600; o.h = [1, 2, 3].map(() => (g.tvattaSig('handfat'), g.hygien)); g.hygien = 0; g.tvattaSig('badkar'); o.bad = g.hygien; g.hygien = 0; o.t1 = !!g.borstaTander(); o.t2 = g.borstaTander(); g.min = 1200; o.t3 = g.borstaTander(); o.t4 = g.borstaTander(); g.hygien = 0; const pengar = g.money; g.smuts(5); o.noll = g.hygien === 0 && g.money === pengar; return o; });
    ok(r.last && r.tid > 27 && r.tid < 30, `mätaren laddas och sjunker med tiden (50 → ${r.tid})`);
    ok(r.natt === 82 && r.rad, `natten drar 8 och en ren sömn ger lite lycka (${r.natt})`);
    ok(r.h.join() === '25,50,60', `handfatet räcker till 60 (${r.h})`); ok(r.bad === 100, 'badet gör en helt ren');
    ok(r.t1 && r.t2 === null && r.t3?.bada && r.t4 === null, 'tänderna: en gång före 14 och en gång efter'); ok(r.noll, 'mätaren stannar på 0 och kostar aldrig pengar');
    await p.close();
  })(),
  (async () => { // duschen, tänderna och handfatet
    const p = await oppna({ hygien: 10 }); await rum(p, 2);
    ok(await tryck(p, 'dusch') === 'dusch', 'duschen startar'); await p.waitForTimeout(2200); await p.screenshot({ path: OUT + 'dusch.png' });
    const d = await klar(p); ok(d.h > 75, `duschen ger +70 när den är klar (${Math.round(d.h)})`);
    ok(await tryck(p, 'handfat') === 'tander', 'handfatet: tandborstning'); await p.waitForTimeout(1200); await p.screenshot({ path: OUT + 'tander.png' });
    const t = await klar(p); ok(t.t.dag === 9 && t.t.pass === 1, 'tänderna är borstade i dag');
    ok(await tryck(p, 'handfat') === 'handfat', 'sedan tvättar man händerna'); await klar(p);
    await p.close();
  })(),
  (async () => { // bubbelpoolen köps som möbel, ett tryck avslutar, att lämna rummet räknas
    const p = await oppna({ hygien: 10, home: 'takvaning' }); await rum(p, 3);
    await p.evaluate(() => { SF.game.deco['takvaning:3'].push({ k: 'bubbelpool', v: 0, x: 100, y: 180 }); }); await rum(p, 3);
    ok(await tryck(p, 'bubbelpool') === 'bubbelpool', 'bubbelpoolen startar'); await p.waitForTimeout(1500); await p.screenshot({ path: OUT + 'bubbelpool.png' });
    await p.evaluate(() => SF.scene.down(200, 150)); ok((await klar(p)).h > 98, 'ett tryck avslutar badet och man är ren');
    await p.evaluate(() => { SF.game.hygien = 5; }); await tryck(p, 'badkar'); await p.evaluate(() => SF.go('city')); await p.waitForTimeout(300); ok(await p.evaluate(() => SF.game.hygien > 95), 'lämnar man rummet mitt i badet är man ändå ren');
    await p.evaluate(() => { SF.game.hygien = 5; }); await p.waitForTimeout(900); await p.screenshot({ path: OUT + 'flugor-stan.png' });
    ok(await p.evaluate(async () => { const m = await import('/js/core/hygien.js'); return Array.from({ length: 60 }, () => m.luktRad()).some(Boolean); }), 'folk på stan kommenterar lukten');
    await p.close();
  })(),
  (async () => { // en gammal husvagn utan dusch, och alla hem
    const gammal = { 'husvagn:1': [{ k: 'toalett', v: 3, x: 16, y: 100, fx: 1 }, { k: 'tvattstall', v: 1, x: 38, y: 80, fx: 1 }, { k: 'rundspegel', v: 0, x: 38, y: 60 }, { k: 'soptunna', v: 1, x: 58, y: 104 }, { k: 'lillmatta', v: 0, x: 16, y: 128 }] };
    const p = await oppna({ home: 'husvagn', deco: gammal }); await rum(p, 1); await rum(p, 1);
    const n = await p.evaluate(() => SF.game.deco['husvagn:1'].filter((d) => d.k === 'dusch').length); ok(n === 1, `en gammal husvagn får en dusch, bara en (${n})`);
    await p.screenshot({ path: OUT + 'husvagn.png' });
    // den som har packat ner eller blivit av med sin dusch får hjälp (Carl 25 dec: «så måste vi hjälpa dem att skaffa det»)
    const hj = await p.evaluate(() => { const g = SF.game, o = {}, d = g.deco['husvagn:1']; o.hemma = g.tvattPlats(); g.storage.push(...d.splice(d.findIndex((x) => x.k === 'dusch'), 1).map(({ k, v, fx }) => ({ k, v, fx }))); o.forrad = g.tvattPlats(); g.hygTips = 0; g.hygien = 31; g.smuts(3); o.rad = document.querySelector('#toasts').textContent; return o; });
    ok(hj.hemma === 'hemma' && hj.forrad === 'forrad' && /ligger i förrådet/.test(hj.rad), `duschen i förrådet: spelet säger hur man ställer ut den (${hj.forrad})`);
    await p.evaluate(() => { document.querySelector('#toasts').innerHTML = ''; }); await rum(p, 0); await rum(p, 1); ok(await p.evaluate(() => /ligger i förrådet/.test(document.querySelector('#toasts').textContent) && !SF.game.deco['husvagn:1'].some((d) => d.k === 'dusch')), 'rådet kommer också när man går in i badrummet, och man får ingen extra dusch');
    const sak = await p.evaluate(() => { SF.game.storage.length = 0; return SF.game.tvattPlats(); }); await rum(p, 0); await rum(p, 1); ok(sak === 'saknas' && await p.evaluate(() => SF.game.tvattPlats() === 'hemma' && !SF.game.sellable(SF.game.deco['husvagn:1'].find((d) => d.k === 'dusch'))), 'ingen dusch alls: en ny står i badrummet, och den går inte att sälja');
    for (const [h, s] of Object.entries({ hoghus: 1, rum: 1, lagenhet: 2, radhus: 2, villa: 3, gard: 3, takvaning: 3 })) { await p.evaluate((h) => { SF.game.home = h; }, h); await rum(p, s); const k = await p.evaluate(([h, s]) => (SF.game.deco[`${h}:${s}`] || []).map((d) => d.k), [h, s]); ok(k.some((x) => ['handfat', 'tvattstall'].includes(x)) && k.some((x) => ['dusch', 'badkar'].includes(x)), `${h}: handfat och dusch eller bad`); }
    await p.close();
  })(),
  (async () => { for (const l of ['sv', 'id', 'en']) { const p = await oppna({ hygien: 40, money: 1234567 }, `&lang=${l}`, { width: 800, height: 600 }); await p.waitForTimeout(500); await p.screenshot({ path: OUT + `matare-${l}.png`, clip: { x: 0, y: 0, width: 800, height: 130 } }); await p.close(); } })(),
]);
ok(!errs.length, `inga sidfel ${errs.slice(0, 3).join(' | ')}`);
await b.close(); console.log(fel ? `${fel} FEL` : 'ALLT GRÖNT'); process.exit(fel ? 1 : 0);
