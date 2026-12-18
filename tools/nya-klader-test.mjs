// Test av de nya kläderna (Cheyennes önskemål «fler kläder», 2026-12-18): tio vanliga plagg
// med nya tryck och mönster. Katalogen är hel, plaggen hänger FÖRST på sina ställningar (syns på
// galgarna utan att man bläddrar), bläddringsdialogen märker dem NYTT!, ett köp fungerar och
// märket försvinner när plagget är ens eget, och plaggen ritas på figuren utan fel.
//   (server: python -m http.server <port> --bind 127.0.0.1 i spelmappen)
//   SMOKE_PORT=62058 node tools/nya-klader-test.mjs [--shots tools/out/nyaklader]
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8751;
const shotDir = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : null;
const NYA = ['top-tee-dino', 'top-tee-butterfly', 'top-tee-strawberry', 'top-college-rainbow', 'top-hoodie-planet', 'top-shirt-waves',
  'top-blouse-cherries', 'bottom-skirt-cherries', 'bottom-dress-cherries', 'bottom-pants-sideStripe'];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 760 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await page.goto(`http://127.0.0.1:${PORT}/index.html?world=nyklader${Date.now().toString(36)}`);
await page.evaluate(() => {
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Test', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#3a7bd5', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 14 * 60, money: 5000, hunger: 60, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, wardrobe: [] }));
});
await page.reload();
await page.waitForTimeout(900);
await page.evaluate(() => { window.SF.game.event = null; window.SF.go('klader'); });
await page.waitForTimeout(300);

let fails = 0;
const ok = (c, msg) => { console.log((c ? 'OK   ' : 'FEL  ') + msg); if (!c) fails++; };
const D = (fn, ...a) => page.evaluate(([fn, a]) => { const v = window.SF.scene._debug[fn]; return typeof v === 'function' ? v(...a) : v; }, [fn, a]);
const closeModal = () => page.evaluate(() => document.querySelector('#modal [data-close]')?.click());
const shot = async (name, full = false) => { if (!shotDir) return; await (full ? page.screenshot({ path: `${shotDir}/${name}.png` }) : page.locator('#scene').screenshot({ path: `${shotDir}/${name}.png` })).catch(() => {}); };

// ---- 1. katalogen ----
const kat = await page.evaluate(async (NYA) => {
  const W = await import('/js/data/wardrobe.js');
  const G = await import('/js/scenes/klader/garment.js');
  return {
    missing: NYA.filter((id) => !W.itemById(id)),
    notNy: NYA.filter((id) => W.itemById(id) && !W.itemById(id).ny),
    noImg: NYA.filter((id) => W.itemById(id) && !G.garmentImg(W.itemById(id))),
    extraNy: W.WARDROBE.filter((it) => it.ny && !NYA.includes(it.id)).map((it) => it.id),
    problems: W.checkWardrobe(),
  };
}, NYA);
ok(kat.missing.length === 0, `alla tio nya plagg finns i katalogen${kat.missing.length ? ' – saknas: ' + kat.missing.join(', ') : ''}`);
ok(kat.notNy.length === 0 && kat.extraNy.length === 0, 'precis de tio är märkta ny');
ok(kat.noImg.length === 0, `alla nya plagg går att rita på galge${kat.noImg.length ? ' – inte: ' + kat.noImg.join(', ') : ''}`);
ok(kat.problems.length === 0, 'klädkatalogen utan problem (checkWardrobe)' + (kat.problems.length ? ': ' + kat.problems.join(' | ') : ''));

// ---- 2. de nya hänger först på sina ställningar ----
const places = await D('places');
for (const id of NYA) {
  const here = places.filter((p) => p.items.includes(id));
  ok(here.length > 0, `${id} hänger på ${here.map((p) => p.id).join(', ') || 'INGEN ställning'}`);
  const firstNy = here.every((p) => { const i = p.items.indexOf(id); return p.items.slice(0, i).every((x) => NYA.includes(x)); });
  ok(firstNy, `${id}: bara andra nya plagg före på ställningen`);
  ok(here.some((p) => p.shown.includes(id)), `${id} syns på galgarna utan att man bläddrar`);
}

// ---- 3. bläddringen märker dem NYTT! ----
await page.evaluate(() => window.SF.scene._debug.open('mod-tjTryck'));
await page.waitForTimeout(500);
const b1 = await page.evaluate(() => ({ n: document.querySelectorAll('#modal .klg-ny').length, names: [...document.querySelectorAll('#modal .klg-card')].slice(0, 3).map((c) => c.querySelector('.klg-name').textContent) }));
ok(b1.n >= 2, `tryckta tröjor (tjej) visar NYTT! på ${b1.n} plagg`);
ok(/Fjäril|Jordgubb/.test(b1.names.join(' ')), `de nya står först i dialogen: ${b1.names.join(', ')}`);
await page.waitForTimeout(400);
await shot('nya-a-bladdra', true);
await closeModal();
await page.waitForTimeout(200);

// ---- 4. köp ett nytt plagg, märket försvinner ----
const m0 = await page.evaluate(() => window.SF.game.money);
const kop = await page.evaluate(() => window.SF.game.buyWardrobe('top-tee-butterfly'));
const m1 = await page.evaluate(() => window.SF.game.money);
ok(kop.ok && m0 - m1 === 160, `Fjäril-t-shirten köps för 160 kr (${m0} → ${m1})`);
ok(await page.evaluate(() => window.SF.game.ownsWardrobe('top-tee-butterfly')), 'Fjäril-t-shirten är din');
await page.evaluate(() => window.SF.scene._debug.open('mod-tjTryck'));
await page.waitForTimeout(400);
const b2 = await page.evaluate(() => document.querySelectorAll('#modal .klg-ny').length);
ok(b2 === b1.n - 1, `märket NYTT! försvinner från det köpta plagget (${b1.n} → ${b2})`);
await closeModal();
await page.waitForTimeout(200);

// ---- 5. alla nya ritas på figuren, i alla riktningar ----
const draw = await page.evaluate(async (NYA) => {
  const W = await import('/js/data/wardrobe.js');
  const P = await import('/js/core/people.js');
  const c = document.createElement('canvas'); c.width = 64; c.height = 64; const ctx = c.getContext('2d');
  const bad = [];
  for (const id of NYA) for (const dir of ['down', 'left', 'right', 'up']) {
    try { P.drawPerson(ctx, 32, 56, W.lookForItem(id, window.SF.avatar.look, { colors: true }), dir, 1); }
    catch (e) { bad.push(id + '/' + dir + ': ' + e.message); }
  }
  return bad;
}, NYA);
ok(draw.length === 0, 'alla nya plagg ritas på figuren i fyra riktningar' + (draw.length ? ': ' + draw.join(' | ') : ''));

// ---- 6. bilder av galgarna ----
if (shotDir) {
  for (const [id, x] of [['mod-tjTryck', null], ['mod-kiTshirt', null]]) {
    const p = places.find((q) => 'mod-' + q.id === id);
    if (!p) continue;
    await D('lockCam', Math.max(0, p.x - 120));
    await page.waitForTimeout(250);
    await shot('nya-galge-' + id.slice(4));
  }
  await D('lockCam', null);
}

ok(errs.length === 0, 'inga fel i konsolen' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
