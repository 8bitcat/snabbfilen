// 📍 FOLK PÅ SINA STÄLLEN (js/core/folkplats.js): var och en syns i sin scen, går att nå och trycka på, personkortet öppnas,
// kassan och disken gör det de alltid har gjort, och 🧭 och dagens tips leder till någon som verkligen står där.
//   SMOKE_PORT=… node tools/folkplats-test.mjs [scen …]
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788, OUT = new URL('./out/folkplats/', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1');
fs.mkdirSync(OUT, { recursive: true });
let fel = 0; const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fel++; };
const b = await chromium.launch(), errs = [], bara = process.argv.slice(2);
const oppna = async () => {
  const p = await (await b.newContext({ viewport: { width: 1200, height: 760 } })).newPage(); p.setDefaultTimeout(45000);
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript((s) => { localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Miri', look: { skin: '#eec3a0', hair: '#6b3a1e', style: 'long', shirt: '#d85a8a', pants: '#2d3a5c' }, color: '#ffd23f' })); localStorage.setItem('snabbfilen_save1', JSON.stringify(s)); }, { v: 1, day: 9, min: 720, money: 5000, hunger: 90, energy: 60, home: 'lagenhet', fridge: {}, jobs: {}, earned: 500, wardrobe: [], storage: [], deco: {}, lycka: 60 });
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&world=fp${Math.random().toString(36).slice(2)}`);
  await p.waitForFunction(() => !!window.SF?.game && SF.hasScene('arenan') && SF.hasScene('pixelberg')); await p.waitForTimeout(500);
  await p.evaluate(async () => { window.FP = await import('/js/core/folkplats.js'); window.MAPP = await import('/js/city/map.js'); window.INV = await import('/js/data/invanare.js'); window.stang = () => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; }; });
  return p;
};
const pw = await oppna(), PLATSER = await pw.evaluate(() => FP.PLATSER.map((q) => ({ ...q })));
const mitt = ([a, z]) => Math.round(((a + z) / 2) * 60);
const scener = [...new Set(PLATSER.map((q) => q.scen))].filter((s) => !bara.length || bara.includes(s));

async function provaScen(p, scen) {
  const L = PLATSER.filter((q) => q.scen === scen);
  await p.evaluate(([s, m]) => { stang(); SF.game.min = m; SF.go(s); }, [scen, mitt(L[0].tider)]);
  await p.waitForFunction((s) => SF.sceneName === s && FP._prov.jag()?.scen === SF.scene && !FP._prov.jag().w.busy, scen).catch(() => {}); await p.waitForTimeout(700);
  if (['djurparken', 'vattenlandet'].includes(scen)) { await p.evaluate(() => SF.scene._debug.act('kassa')); await p.waitForTimeout(300); await p.locator('#modal .btn-go').first().click(); await p.waitForTimeout(500); await p.evaluate(() => stang()); }   // entrén, de står innanför grinden
  const start = await p.evaluate(() => { const w = FP._prov.jag()?.w; return w ? [w.px, w.py] : null; });
  if (!start) { ok(false, `${scen}: gångmotorn hittades inte`); return; }
  for (const q of L) {
    const namn = `${scen}: ${q.id}`;
    try {
      await p.evaluate((m) => { stang(); SF.game.min = m; SF.game.energy = 90; }, mitt(q.tider)); await p.waitForTimeout(250);
      const pos = await p.evaluate(([id, [sx, sy]]) => { // var hen står, om man kan gå dit från dörren, och ställ sig en bit ifrån
        const q = FP.vilkaHar(SF.game, SF.sceneName).find((x) => x.id === id), w = FP._prov.jag().w; if (!q) return null;
        const s = FP._prov.sedda().find((x) => x.id === id), x = q.x ?? s?.x, y = q.y ?? s?.y; if (x == null) return { ritad: false };
        const nara = q.nara || 44, [nx, ny] = [[16, 3], [-16, 3], [16, 12], [0, 16], [24, 6]].map(([a, c]) => [x + a, y + c]).find(([a, c]) => w.walkable(a, c)) || w.nearestFree(x, y + 6);
        const vag = w.findPath(sx, sy, nx, ny), slut = vag[vag.length - 1];
        const [tx, ty] = w.nearestFree(x + (x > 120 ? -60 : 60), y + 22); w.stop?.(); w.path = []; w.px = tx; w.py = ty;
        return { ritad: true, naBar: !!slut && Math.hypot(slut[0] - x, slut[1] - y) <= nara, golv: !!q.personal || w.walkable(x, y) || !!s };
      }, [q.id, start]);
      if (!pos) { ok(false, `${namn} är inte där kl. ${mitt(q.tider) / 60}`); continue; }
      await p.waitForTimeout(700);
      const syns = await p.evaluate((id) => { const s = FP._prov.sedda().find((x) => x.id === id); return s && s.sx > 0 && s.sx < SF.W && s.sy > 0 && s.sy < SF.H + 20 ? s : null; }, q.id);
      ok(pos.ritad && !!syns, `${namn} syns`); ok(pos.naBar, `${namn} går att nå från dörren`); if (!syns) continue;
      if (q.personal && !q.tryck) { // knappen, och figuren gör det den alltid har gjort
        await p.evaluate((id) => { const s = FP._prov.sedda().find((x) => x.id === id), w = FP._prov.jag().w, [x, y] = w.nearestFree(s.x, s.y + 22); w.path = []; w.px = x; w.py = y; }, q.id); await p.waitForTimeout(500);
        await p.locator('#scene').screenshot({ path: `${OUT}${scen}-${q.id}.png` });
        const fig = await p.evaluate((id) => { const s = FP._prov.sedda().find((x) => x.id === id); SF.scene.down(s.sx, s.sy - 22); return !!s.chip; }, q.id); ok(fig, `${namn} har knappen «Prata med»`);
        await p.waitForTimeout(900); ok(!await p.locator(`.dlg-folk[data-person="${q.id}"]`).count(), `${namn}: ett tryck på själva figuren är som förut${await p.evaluate(() => !document.querySelector('#modal').classList.contains('hidden')) ? ' (rutan öppnas)' : ''}`);
        await p.evaluate(() => stang()); await p.waitForTimeout(300);
        await p.evaluate((id) => { const s = FP._prov.sedda().find((x) => x.id === id), w = FP._prov.jag().w, [x, y] = w.nearestFree(s.x, s.y + 22); w.path = []; w.px = x; w.py = y; }, q.id); await p.waitForTimeout(400);
        await p.evaluate((id) => { const c = FP._prov.sedda().find((x) => x.id === id).chip; if (c) SF.scene.down((c[0] + c[2]) / 2, (c[1] + c[3]) / 2); }, q.id);
      } else await p.evaluate((id) => { const s = FP._prov.sedda().find((x) => x.id === id); SF.scene.down(s.sx, s.sy - 20); }, q.id);
      const kort = await p.waitForSelector(`.dlg-folk[data-person="${q.id}"], [data-person="${q.id}"]`, { timeout: 9000 }).then(() => true, () => false);
      ok(kort, `${namn}: personkortet öppnas`);
      await p.evaluate(() => stang()); await p.waitForTimeout(250);
      if (!(q.personal && !q.tryck)) await p.locator('#scene').screenshot({ path: `${OUT}${scen}-${q.id}.png` });
    } catch (e) { ok(false, `${namn}: ${e.message.slice(0, 160)}`); }
  }
}
const ko = [...scener], SIDOR = Math.min(6, Math.max(1, ko.length));
const arbetare = async (p) => { while (ko.length) { const s = ko.shift(); try { await provaScen(p, s); } catch (e) { ok(false, `${s}: ${e.message.slice(0, 160)}`); } } await p.close(); };

const stan = async () => { // 🧭 och dagens tips
  const p = await oppna(); await p.evaluate(() => SF.go('city')); await p.waitForFunction(() => SF.sceneName === 'city' && FP._prov.jag()?.scen === SF.scene); await p.waitForTimeout(500);
  const r = await p.evaluate(() => INV.INVANARE.map((q) => { const b = MAPP.buildingById(q.hus), v = b && FP._prov.vantePlats(q.id), w = FP._prov.jag().w; if (!v) return `${q.id}: huset «${q.hus}» finns inte`; const [x, y] = w.nearestFree(v.x, v.y + 6); if (Math.hypot(x - v.x, y - v.y) > 40) return `${q.id}: platsen vid ${q.hus} går inte att nå`; const c = MAPP.doorCenter(b), vag = w.findPath(w.px, w.py, x, y), s = vag[vag.length - 1]; return !s || Math.hypot(s[0] - x, s[1] - y) > 8 ? `${q.id}: ingen väg till ${q.hus} (${Math.round(c.x)},${Math.round(c.y)})` : null; }).filter(Boolean));
  ok(!r.length, `🧭 leder rätt för alla 60 ${r.join(' | ')}`);
  const t = await p.evaluate(() => { const ut = [], g = SF.game, d0 = g.day; for (let d = 1; d <= 60; d++) for (const m of [420, 720, 1080, 1320]) { g.day = d; g.min = m; const q = FP.dagensTips(g); if (q && !FP.platsNu(g, q.id) && !FP.vantarIStan(SF).includes(q.id)) ut.push(`${d}/${m}: ${q.id}`); } g.day = d0; g.min = 720; return ut; });
  ok(!t.length, `dagens tips går alltid att hitta (60 dagar, 4 klockslag) ${t.slice(0, 5).join(' ')}`);
  for (const id of ['alma', 'zahra', 'runa']) { // den man ber om vägen till väntar vid sitt hus
    await p.evaluate((id) => { stang(); SF.game.min = id === 'runa' ? 1380 : 720; FP.visaVagen(SF, id); const v = FP._prov.vantePlats(id), w = FP._prov.jag().w, [x, y] = w.nearestFree(v.x - 40, v.y + 14); w.path = []; w.px = x; w.py = y; }, id); await p.waitForTimeout(1200);
    const s = await p.evaluate((id) => { const s = FP._prov.sedda().find((x) => x.id === id); if (s) SF.scene.down(s.sx, s.sy - 20); return !!s; }, id); ok(s, `stan: ${id} väntar vid sitt hus`);
    ok(await p.waitForSelector(`[data-person="${id}"]`, { timeout: 9000 }).then(() => true, () => false), `stan: ${id} går att prata med`); await p.evaluate(() => stang()); await p.waitForTimeout(200); await p.locator('#scene').screenshot({ path: `${OUT}stan-${id}.png` });
  }
  const buss = await p.evaluate(() => { document.querySelector('#toasts').innerHTML = ''; SF.game.min = 720; FP.visaVagen(SF, 'mei'); return document.querySelector('#toasts').textContent; }); ok(/bussen/.test(buss), `pilen går till hållplatsen och spelet säger vilken buss: ${buss}`);
  await p.close();
};
await Promise.all([arbetare(pw), ...Array.from({ length: SIDOR - 1 }, async () => arbetare(await oppna())), ...(bara.length && !bara.includes('stan') ? [] : [stan()])]);
ok(!errs.length, `inga fel i konsolen ${[...new Set(errs)].slice(0, 4).join(' | ')}`);
await b.close(); console.log(fel ? `${fel} FEL` : 'ALLT OK'); process.exit(fel ? 1 : 0);
