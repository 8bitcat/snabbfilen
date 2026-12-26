// Funktionstest av PIXELPOSTEN (js/core/tidning.js):
//   1. nytt nummer → 📰 Tidningen blinkar ovanför mobilen
//   2. tryck → tidningen öppnas: namnet 4EHIS, önskelistan, alla artiklar och att varje bild laddas
//   3. läst → knappen försvinner, och tidningen finns kvar överst i mobilens app Nyheter (ingen egen app, så alla ryms)
//   4. telefon 390×844: tidningen ryms på bredden
//   node tools/tidning-test.mjs   (SMOKE_PORT=62058; SHOT=mapp för bilder)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || 62058;
const SHOT = process.env.SHOT || '';
let fel = 0;
const ok = (v, t) => { console.log((v ? 'ok: ' : 'FEL: ') + t); if (!v) fel++; };
const browser = await chromium.launch();
const konsol = [];

async function sida(viewport, app) {
  const p = await browser.newPage({ viewport });
  if (app) await p.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true, Plugins: { NativePurchases: { getProducts: async () => ({ products: [] }), restorePurchases: async () => {}, getPurchases: async () => ({ purchases: [] }), addListener: async () => ({ remove() {} }) } } }; });
  p.on('pageerror', (e) => konsol.push(String(e)));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_|favicon|stats|kbk/i.test(m.text())) konsol.push(m.text()); });
  await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu&world=tidn${Date.now().toString(36)}`);
  await p.evaluate(() => {
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Läsaren', look: { skin: '#eec3a0', hair: '#3b2619', style: 'long', shirt: '#ff3fa8', pants: '#2d3a5c' }, color: '#ffd23f' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 5, min: 600, money: 300, hunger: 70, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } }));
  });
  await p.reload();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  await p.waitForTimeout(800);
  await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
  await p.waitForTimeout(800);
  return p;
}

// 1. knappen blinkar
let p = await sida({ width: 1200, height: 760 });
const k = await p.evaluate(() => { const b = document.getElementById('hud-tidning'); if (!b) return null; const r = b.getBoundingClientRect(); return { syns: !b.hidden && r.width > 0, ny: b.classList.contains('ny'), anim: getComputedStyle(b).animationName, i: b.parentElement?.id, w: r.width, h: r.height }; });
ok(k?.syns, `📰 Tidningen syns (${JSON.stringify(k)})`);
ok(k?.ny && k?.anim === 'tn-blink', 'knappen blinkar');
ok(k?.i === 'hud-snabb', 'knappen står ovanför mobilen');
ok(k && k.w >= 44 && k.h >= 42, 'knappen är stor nog att trycka på');
if (SHOT) await p.screenshot({ path: `${SHOT}/tidning-1-knapp.png` });

// 2. öppna
await p.click('#hud-tidning');
await p.waitForTimeout(1500);
const t = await p.evaluate(async () => {
  const el = document.querySelector('#modal .tidning');
  if (!el) return null;
  const imgs = [...el.querySelectorAll('img')];
  for (const i of imgs) { i.loading = 'eager'; if (!i.complete) await new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); }); }
  return { text: el.textContent, art: el.querySelectorAll('article').length, imgs: imgs.length, trasiga: imgs.filter((i) => !i.naturalWidth).map((i) => i.getAttribute('src')), notiser: el.querySelectorAll('.tn-notiser p').length };
});
ok(!!t, 'tidningen öppnas');
ok(/PIXELPOSTEN/.test(t?.text || ''), 'tidningshuvudet PIXELPOSTEN');
ok(/4EHIS/.test(t?.text || ''), 'hon står med sitt namn i spelet, 4EHIS');
ok(/Neonklubben/.test(t?.text || '') && /Tjuvjakt/.test(t?.text || '') && /cabben/.test(t?.text || '') && /mysterier/i.test(t?.text || ''), 'klubben, tjuvjakten, bilarna och mysterierna står med');
ok(t?.art >= 12, `${t?.art} artiklar`);
ok(t?.imgs >= 11 && !t?.trasiga.length, `${t?.imgs} bilder laddas${t?.trasiga.length ? ' – trasiga: ' + t.trasiga.join(', ') : ''}`);
ok(!/guldhjärta|silverhjärta|App Store/i.test(t?.text || ''), 'tidningen säljer ingenting');
if (SHOT) await p.screenshot({ path: `${SHOT}/tidning-2-oppen.png` });
if (SHOT) { await p.evaluate(() => { const b = document.querySelector('#modal .dlg-body'); b.scrollTop = 900; }); await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/tidning-3-artiklar.png` }); }

// 2a. Nr 4 (Carl 21 dec: «ge credits i tidningen»): Nanis dejter och bröllop överst, sedan Gården (Nr 3) och Djurkontrollen
await p.evaluate(() => document.querySelectorAll('#modal [data-art="staden"] img, #modal [data-art="m"] img, #modal [data-art="platser"] img').forEach((i) => { i.loading = 'eager'; }));   // bilderna längre ner laddas lat
await p.waitForFunction(() => [...document.querySelectorAll('#modal [data-art="staden"] img, #modal [data-art="m"] img, #modal [data-art="platser"] img')].every((i) => i.complete && i.naturalWidth), null, { timeout: 8000 }).catch(() => {});
const n3 = await p.evaluate(() => { const arts = [...document.querySelectorAll('#modal .tidning article')]; const k = document.querySelector('#modal [data-art="karlek"]'), g = document.querySelector('#modal [data-art="gard"]'), st = document.querySelector('#modal [data-art="staden"]'), sida = (n) => { const a = document.querySelector('#modal [data-art="' + n + '"]'); return { text: a?.textContent || '', bilder: [...(a?.querySelectorAll('img') || [])].filter((i) => i.naturalWidth).length, knapp: !!a?.querySelector('[data-onskemal]') }; }; return { m: sida('m'), platser: sida('platser'), karlekKnapp: !!k?.querySelector('[data-onskemal]'), forst: arts[0]?.dataset.art, stadenText: st?.textContent || '', stadenBilder: [...(st?.querySelectorAll('img') || [])].filter((i) => i.naturalWidth).length, karlekText: k?.textContent || '', karlekBilder: [...(k?.querySelectorAll('img') || [])].filter((i) => i.naturalWidth).length, gardBild: !!g?.querySelector('img[src$="gard.jpg"]')?.naturalWidth, gardText: g?.textContent || '', ordning: arts.slice(0, 8).map((a) => a.dataset.art).join(','), djurnet: /Katterna på djurNET/.test(document.querySelector('#modal [data-art="djurnet"]')?.textContent || ''), knapp: !!k?.querySelector('[data-onskemal]'), gammal: !!document.querySelector('#modal [data-art="onskan"]') }; });
const va = await p.evaluate(async () => { const L = ['vanner', 'familj', 'husbat'].map((n) => document.querySelector(`#modal [data-art="${n}"]`)), im = L.flatMap((a) => [...a.querySelectorAll('img')]); for (const i of im) { i.loading = 'eager'; if (!i.complete) await new Promise((r) => { i.onload = i.onerror = r; }); } return { t: L.map((a) => a.textContent).join(' '), b: im.filter((i) => i.naturalWidth).length }; });
ok(n3.forst === 'vanner' && /Tack, Kyosa/.test(va.t) && /spanska/.test(va.t) && /Alla kan bli ihop med alla/.test(va.t) && va.b === 5 && !/Kompisgodis|köp /i.test(va.t), `Nr 8: förstasidan tackar Kyosa och den som skrev på spanska, med ${va.b} bilder, och säljer ingenting`);
const mi = await p.evaluate(async () => { const a = document.querySelector('#modal [data-art="miri"]'), im = [...a.querySelectorAll('img')]; for (const i of im) { i.loading = 'eager'; if (!i.complete) await new Promise((r) => { i.onload = i.onerror = r; }); } return { t: a.textContent, b: im.filter((i) => i.naturalWidth).length }; });
ok(/Miri önskade renare tider/.test(mi.t) && /Tack, Miri/.test(mi.t) && mi.b === 2, `Nr 7: Miri tackas för hygienen, med ${mi.b} bilder`);
ok(/M önskade mer att göra/.test(n3.m.text) && /Kockduellen/.test(n3.m.text) && /Bjud någon på maten/.test(n3.m.text) && n3.m.bilder === 3, `Nr 6: förstasidan tackar M för önskemålet, med ${n3.m.bilder} bilder`);
ok(/Nani önskade nya ställen/.test(n3.platser.text) && /Pixelstranden/.test(n3.platser.text) && /Pixel Hotell/.test(n3.platser.text) && /Pixelgallerian/.test(n3.platser.text) && /läkare eller lärare/.test(n3.platser.text) && n3.platser.bilder === 5 && n3.platser.knapp, `Nr 6: Nani tackas för stranden, hotellet, gallerian och jobben, med ${n3.platser.bilder} bilder och önskeknappen`);
ok(/Någon har fixat till staden i natt/.test(n3.stadenText) && /borgmästaren/.test(n3.stadenText) && /Gåtan/.test(n3.stadenText), 'Nr 5: mysteriet om vem som fixade till staden');
ok(n3.stadenBilder === 6, `före/efter i kattcaféet, kyrkan, klubben och badrummet syns (${n3.stadenBilder} bilder)`);
ok(/Tack, Nani/.test(n3.karlekText) && /Söderkyrkan/.test(n3.karlekText) && /Dejter/.test(n3.karlekText), 'Nr 4: Nanis sida tackar för dejterna och bröllopet');
ok(n3.karlekBilder === 3, `dejten, vigseln och konfettin syns (${n3.karlekBilder} bilder)`);
ok(!n3.gammal && (n3.knapp || n3.platser.knapp), 'knappen 💌 Skriv ett önskemål sitter på förstasidan, Nanis gamla önskeartikel är borta');
ok(n3.gardBild && /Gården blir gemensam/.test(n3.gardText) && /4EHIS/.test(n3.gardText), 'Gården (Nr 3) står kvar med bild, och 4EHIS står med');
ok(n3.ordning === 'vanner,familj,husbat,miri,m,platser,staden,karlek', `ordningen ${n3.ordning}`);
ok(n3.djurnet, 'artikeln «Katterna på djurNET är fria igen»');
if (SHOT) { await p.evaluate(() => { document.querySelector('#modal [data-art="karlek"]').scrollIntoView({ block: 'start' }); }); await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/tidning-nr4-karlek.png` }); }
await p.click('#modal [data-onskemal]'); await p.waitForTimeout(800);
ok(/Önskemål/.test(await p.evaluate(() => document.querySelector('#modal .dlg-head')?.textContent || '')), 'knappen öppnar 💌 Önskemål');
await p.evaluate(async () => (await import('/js/core/tidning.js')).openTidning()); await p.waitForTimeout(800);

// 2b. Nr 2: Djurkontrollen (nu andra artikeln) och knappen som hämtar hem de borttappade djuren (Carl 19 dec)
ok(await p.evaluate(() => !!document.querySelector('#modal .tidning article[data-art="djurkontrollen"]')), 'Djurkontrollen har hittat alla bortsprungna djur');
ok(await p.evaluate(() => !document.querySelector('#modal [data-djurhem]') && /redan hemma/.test(document.querySelector('#modal .tn-djurklart')?.textContent || '')), 'utan borttappade djur: «alla dina djur är redan hemma», ingen knapp');
await p.evaluate(async () => {
  const { createPetStore } = await import('/js/pets/sim.js');
  const g = createPetStore({ storage: null });
  g.adopt('hund', 'golden', 'hane', 'Rocky', 'rum', { day: 1 });
  for (const n of ['Sasha', 'Milo']) g.adopt('katt', 'vit', 'hane', n, 'rum', { day: 1 });
  localStorage.setItem('snabbfilen_pets1_undanlagd_1765000000000', JSON.stringify(g.toJSON()));
  (await import('/js/core/tidning.js')).openTidning();
});
await p.waitForTimeout(800);
// (knappen finns också i djurNET – Carl 19 dec: «lägg den under inställningarna och mer»)
await p.evaluate(async () => (await import('/js/core/djurnetapp.js')).openDjurnet(SF, 'salj')); await p.waitForTimeout(400);
const dnh = await p.evaluate(() => document.querySelector('#modal .dn-hittade')?.textContent || '');
ok(/3/.test(dnh) && /Djurkontrollen/.test(dnh), `djurNET: «${dnh.trim().replace(/\s+/g, ' ')}»`);
await p.click('#modal .dn-hittade [data-aterfinna]'); await p.waitForTimeout(600);
ok(/Dina djur är hittade/.test(await p.evaluate(() => document.querySelector('#modal .dlg-head')?.textContent || '')), 'djurNET: Hämta hem öppnar «Dina djur är hittade!»');
await p.evaluate(() => [...document.querySelectorAll('#modal .dlg-foot .btn')].find((b) => /Inte nu/.test(b.textContent)).click()); await p.waitForTimeout(600);
await p.evaluate(async () => (await import('/js/core/tidning.js')).openTidning()); await p.waitForTimeout(800);
const dk = await p.evaluate(() => { const b = document.querySelector('#modal [data-djurhem]'); return b ? { text: b.textContent, anim: getComputedStyle(b).animationName } : null; });
ok(dk && /\(3\)/.test(dk.text) && dk.anim === 'tn-blink', `med borttappade djur: knappen «${dk?.text?.trim()}» blinkar`);
if (SHOT) { await p.evaluate(() => { document.querySelector('#modal [data-djurhem]').scrollIntoView({ block: 'center' }); }); await p.waitForTimeout(300); await p.screenshot({ path: `${SHOT}/tidning-djurkontrollen.png` }); }
await p.click('#modal [data-djurhem]'); await p.waitForTimeout(800);
ok(/Dina djur är hittade/.test(await p.evaluate(() => document.querySelector('#modal .dlg-head')?.textContent || '')), 'knappen öppnar «🐾 Dina djur är hittade!»');
await p.evaluate(() => [...document.querySelectorAll('#modal .dlg-foot .btn')].find((b) => /Hämta hem dem/.test(b.textContent)).click());
await p.waitForTimeout(1000);
const hem = await p.evaluate(async () => ({ djur: (await import('/js/pets/sim.js')).petStore().pets.map((x) => x.name).sort().join(','), tidning: !!document.querySelector('#modal .tidning'), klart: /redan hemma/.test(document.querySelector('#modal .tn-djurklart')?.textContent || '') }));
ok(hem.djur === 'Milo,Rocky,Sasha' && hem.tidning && hem.klart, `djuren är hemma (${hem.djur}) och tidningen visas igen med «redan hemma»`);

// 3. läst
await p.evaluate(() => document.querySelector('#modal [data-close]').click());
await p.waitForTimeout(800);
ok(await p.evaluate(() => document.getElementById('hud-tidning').hidden), 'knappen försvinner när numret är läst');
await p.click('#hud-mobil'); await p.waitForTimeout(400);
ok(await p.evaluate(() => !document.querySelector('#mobilen [data-app="tidning"]')), 'ingen egen app för tidningen (alla appar ryms på en skärm)');
await p.click('#mobilen [data-app="nyheter"]'); await p.waitForTimeout(1200);
const tn = await p.evaluate(() => { const b = document.querySelector('#modal .news-tidning'); return b ? { ny: b.classList.contains('tn-ny'), forst: b === document.querySelector('#modal .dlg-body').firstElementChild } : null; });
ok(!!tn && tn.forst, 'Nyheter i mobilen: 📰 Pixelposten överst');
ok(tn && !tn.ny, 'knappen blinkar inte när numret är läst');
await p.click('#modal .news-tidning'); await p.waitForTimeout(800);
ok(await p.evaluate(() => !!document.querySelector('#modal .tidning')), 'tidningen öppnas från mobilen (via Nyheter)');
await p.close();

// 4. telefon
p = await sida({ width: 390, height: 844 });
await p.click('#hud-tidning'); await p.waitForTimeout(1200);
const m = await p.evaluate(() => { const el = document.querySelector('#modal .tidning'); const b = document.querySelector('#modal .dlg-body'); return el ? { w: el.scrollWidth, cw: b.clientWidth } : null; });
ok(m && m.w <= m.cw + 1, `ryms på bredden på telefonen (${JSON.stringify(m)})`);
if (SHOT) await p.screenshot({ path: `${SHOT}/tidning-4-telefon.png` });
await p.close();

// 5. startsidan: 📰 Tidningen bredvid 💌 Önskemål, på dator och telefon (Carl 19 dec: «från startsidan»)
for (const vp of [{ width: 1200, height: 760 }, { width: 844, height: 390 }]) {
  p = await sida(vp);
  await p.evaluate(() => { localStorage.removeItem('snabbfilen_tidning_last'); });
  await p.goto(`http://127.0.0.1:${PORT}/index.html?menu=1&world=tidn${Date.now().toString(36)}`);
  await p.waitForSelector('[data-tidning]', { timeout: 30000 });
  await p.waitForTimeout(600);
  const b = await p.evaluate(() => { const el = document.querySelector('[data-tidning]'); const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { x0: r.left, x1: r.right, w: innerWidth, ny: el.classList.contains('tn-ny'), fri: el.contains(hit) }; });
  ok(b.x0 >= 0 && b.x1 <= b.w && b.fri, `${vp.width} px: knappen på startsidan syns och går att trycka på (${JSON.stringify(b)})`);
  ok(b.ny, `${vp.width} px: knappen blinkar när numret är oläst`);
  if (SHOT) await p.screenshot({ path: `${SHOT}/tidning-5-start-${vp.width}.png` });
  await p.click('[data-tidning]'); await p.waitForTimeout(900);
  ok(await p.evaluate(() => !!document.querySelector('#modal .tidning')), `${vp.width} px: tidningen öppnas från startsidan`);
  await p.close();
}

ok(!konsol.length, 'inga fel i konsolen' + (konsol.length ? ': ' + konsol.join(' | ') : ''));
// 5. Nr 9 (Carl 26 dec): 💎 Diamanthjärtat överst i appen, utan pris och köpknapp. På webben finns det inte, så där är nr 8 det senaste
ok(!/Diamanthjärta/.test(t?.text || '') && /Nr 8/.test(t?.text || ''), 'webben: nr 8, ingen artikel om Diamanthjärtat');
{
  const q = await sida({ width: 844, height: 390 }, true);
  await q.evaluate(() => document.getElementById('hud-tidning').click());
  await q.waitForSelector('#modal .tidning');
  const d = await q.evaluate(() => { const el = document.querySelector('#modal .tidning'), a = el.querySelector('article'); return { forst: a.dataset.art, text: a.textContent, knappar: a.querySelectorAll('button').length, nr: /Nr 9/.test(el.textContent) }; });
  ok(d.forst === 'diamant' && d.nr && /allra först i kön/.test(d.text) && /Vanliga hjärtan är gratis/.test(d.text), 'appen: nr 9 med Diamanthjärtat överst');
  ok(!d.knappar && !/\d ?(kr|\$|€)|köp /i.test(d.text), 'appen: artikeln har inget pris och ingen köpknapp');
  if (SHOT) await q.screenshot({ path: `${SHOT}/tidning-9-diamant.png` });
  await q.close();
}

await browser.close();
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);
