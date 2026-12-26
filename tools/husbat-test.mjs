// 🛥️ HUSBÅTEN i Fiskehamnen: skylten vid båten, Bostadsbyrån (kortet, flytta in), rummen, möblerna och badrummet,
// sömnen, dörren ut till hamnen, bussen/taxin hem, takterrassen och flytten därifrån.
//   SMOKE_PORT=… node tools/husbat-test.mjs     (bilderna: tools/out/husbat)
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788, OUT = new URL('./out/husbat/', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1');
fs.mkdirSync(OUT, { recursive: true });
let fel = 0; const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fel++; };
const b = await chromium.launch(), errs = [];
const p = await (await b.newContext({ viewport: { width: 1200, height: 760 } })).newPage(); p.setDefaultTimeout(20000);
p.on('pageerror', (e) => errs.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
await p.addInitScript(() => {
  if (sessionStorage.k) return; sessionStorage.k = 1;
  localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Miri', look: { skin: '#eec3a0', hair: '#6b3a1e', style: 'long', shirt: '#d85a8a', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 9, min: 780, money: 7000, hunger: 90, energy: 60, hygien: 40, home: 'rum', fridge: {}, jobs: {}, earned: 500, wardrobe: [], storage: [], deco: {}, lycka: 60, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] } }));
});
await p.goto(`http://localhost:${PORT}/index.html?nomenu&tradgard&world=hb${Math.random().toString(36).slice(2)}`);
await p.waitForFunction(() => !!window.SF?.game && SF.hasScene('sjoboden')); await p.waitForTimeout(500);
const D = (f, a) => p.evaluate(f, a), vila = (ms) => p.waitForTimeout(ms);
const stang = () => D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; document.querySelector('#toasts').innerHTML = ''; });
const scen = (n) => p.waitForFunction((n) => SF.sceneName === n, n, { timeout: 8000 }).then(() => true, () => false);
const bild = (n) => p.screenshot({ path: OUT + n + '.png' });
const rum = async (s) => { await stang(); await D((s) => { SF.roomSub = s; SF.go('room'); }, s); await vila(500); };
const harSceneName = await D(() => typeof SF.sceneName);
ok(harSceneName === 'string', `spelet säger vilken scen man är i (${harSceneName})`);

// 1. pris och trivsel mellan radhuset och villan
const pris = await D(async () => { const { HOMES } = await import('/js/game.js'); const i = HOMES.findIndex((h) => h.id === 'husbat'); return { i, r: HOMES[i - 1], h: HOMES[i], v: HOMES[i + 1] }; });
ok(pris.r.id === 'radhus' && pris.v.id === 'villa' && pris.h.deposit === 6000 && pris.h.rent === 900, `insats ${pris.h.deposit}, hyra ${pris.h.rent}, mellan radhuset och villan`);
ok(pris.h.restBonus > pris.r.restBonus && pris.h.restBonus < pris.v.restBonus && pris.h.glad >= pris.r.glad && pris.h.glad <= pris.v.glad, `trivseln också (sömn ${pris.r.restBonus} < ${pris.h.restBonus} < ${pris.v.restBonus})`);

// 2. båten i hamnen när man inte bor där: en skylt om Bostadsbyrån
await stang(); await D(() => SF.go('hamnen')); await vila(600);
ok(await D(() => SF.scene._debug.spots().includes('husbat')), 'båten ligger i hamnen och går att trycka på');
await D(() => SF.scene._debug.act('husbat')); await vila(400);
ok(await D(() => /Bostadsbyrån/.test(document.querySelector('#modal').textContent) && !!document.querySelector('#modal canvas.homepic') && !document.querySelector('#modal [data-move]')), 'skylten: hyrs ut av Bostadsbyrån, med bild');
await bild('skylt'); await D(() => document.querySelector('#modal [data-look]').click()); await vila(700);
ok(await D(() => !!document.querySelector('#modal [data-view] canvas, #modal [data-view] img')), 'Titta in visar båten inifrån'); await bild('titta-in'); await stang();

// 3. hyr den på Bostadsbyrån
await D(() => SF.go('bostad')); await vila(500);
await D(async () => { const { openHousing } = await import('/js/shops/bostad.js'); openHousing(SF); }); await vila(300);
await D(() => document.querySelector('#modal [data-move="husbat"]').scrollIntoView({ block: 'center' })); await vila(150); await bild('byran-lista');
await p.click('#modal [data-move="husbat"]'); ok(await scen('room'), 'Flytta hit: man kommer hem till båten');
ok(await D(() => SF.game.home === 'husbat' && SF.game.money === 1000), 'insatsen 6 000 kr är betald');

// 4. rummen: möblerna står rätt och badrummet har handfat, dusch och toalett
await D(() => { SF.game.money = 9000; });
const krav = [['soffa'], ['sang'], ['kyl'], ['handfat', 'dusch', 'toalett']], namn = [];
for (let s = 0; s < 4; s++) {
  await rum(s); await bild('rum-' + s);
  const r = await D((s) => ({ k: (SF.game.deco['husbat:' + s] || []).map((d) => d.k), props: SF.scene._debug.props().map((x) => x.k), ok: SF.scene._debug.allFit(), rum: SF.scene._debug.rooms()[s] }), s); namn.push(r.rum?.name);
  const alla = [...r.k, ...r.props];
  ok(r.k.length > 2 && r.ok && krav[s].every((k) => alla.some((x) => x.toLowerCase().includes(k))), `rum ${s} ${r.rum?.name}: ${r.k.length} saker, alla står rätt`);
}
ok(new Set(namn).size === 4, 'fyra rum: ' + namn.join(', '));
await D(() => { SF.game.hygien = 10; const q = SF.scene._debug.spot('dusch'); SF.scene.down(q.x, q.y); });
ok(await p.waitForFunction(() => SF.scene._debug.tvatt?.()?.typ === 'dusch', null, { timeout: 12000 }).then(() => true, () => false), 'duschen går att använda');

// 5. sova
await rum(1); await D(() => { SF.game.min = 1380; SF.game.energy = 20; });
const natt = await D(() => { const d = SF.game.day; SF.game.sleep(); return { d: SF.game.day - d, e: SF.game.energy }; });
ok(natt.d === 1 && natt.e > 80, `en natt på båten (energi 20 → ${Math.round(natt.e)})`);

// 6. ut genom dörren: Fiskehamnen vid båten, och hem igen
await D(() => { SF.game.min = 1320; }); await rum(0);
await D(() => { const q = SF.scene._debug.spot('exit') || SF.scene._debug.spot('dorr') || SF.scene._debug.spot('ut'); SF.scene.down(q.x, q.y); }); await vila(300);
await p.waitForFunction(() => /hamnen/i.test(document.querySelector('#modal').textContent), null, { timeout: 8000 }).catch(() => {});
await bild('ut-dorren'); await p.locator('#modal button', { hasText: 'Ut i hamnen' }).first().click({ timeout: 5000 }).catch(() => {});
ok(await scen('hamnen'), 'dörren ut leder till Fiskehamnen'); await vila(300);
const pos = await D(() => SF.scene._debug.pos()); ok(Math.hypot(pos.x - 418, pos.y - 299) < 40, `man står vid landgången (${Math.round(pos.x)}, ${Math.round(pos.y)})`);
await stang(); await bild('hamn-natt'); await D(() => SF.scene._debug.act('husbat')); ok(await scen('room'), 'tryck på båten: hemma igen');

// 7. takterrassen: fyra krukor, plantera och skörda som i de andra trädgårdarna
await stang(); await D(() => { SF.game.min = 780; SF.go('tradgard'); }); await vila(500);
ok(await D(() => SF.scene._debug.kind() === 'husbat' && SF.scene._debug.beds().length === 4), 'takterrassen med fyra krukor'); await stang(); await bild('terrass');
await D(() => SF.scene._debug.act('dorr')); ok(await scen('room'), 'nedgången leder in igen');

// 8. hem från stan: husbåtens hållplats i stan är hamnbussen
const plats = await D(async () => { const { homeBuilding } = await import('/js/city/citymap.js'); const h = homeBuilding(SF.game); return h && (h.id || h.b?.id); });
ok(plats === 'hamnen', `kartan pekar ut vägen hem (${plats})`);

// 9. flytta därifrån
await stang(); const flytt = await D(() => { const r = SF.game.moveTo('radhus'); SF.game.save(); return { r: r.ok, h: SF.game.home, kvar: Object.keys(SF.game.deco).filter((k) => k.startsWith('husbat:')).length }; });
ok(flytt.r && flytt.h === 'radhus' && flytt.kvar === 4, 'flytta till radhuset: möblerna på båten finns kvar om man flyttar tillbaka, som i de andra hemmen'); await rum(0);
ok(await D(() => SF.scene._debug.allFit()), 'radhuset ser ut som vanligt');
await D(() => SF.go('hamnen')); await vila(500); await D(() => SF.scene._debug.act('husbat')); await vila(300); ok(await D(() => /Bostadsbyrån/.test(document.querySelector('#modal').textContent)), 'båten hyrs ut igen');

ok(!errs.length, `inga sidfel ${errs.slice(0, 3).join(' | ')}`);
await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); console.log(fel ? `${fel} FEL` : 'ALLT GRÖNT'); process.exit(fel ? 1 : 0);
