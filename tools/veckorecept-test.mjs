// Funktionstest av ⭐ VECKANS RECEPT (kokrapporten s3): game.js veckansRecept/cook, rutan i Pixelposten
// (js/core/tidning.js), märket på spisen och i receptboken (js/scenes/kok.js) och raden i rutan efter maten (koket.js).
//   1. ordningen: en rätt per spelvecka (dag 1–7 = vecka 1), vecka 1 är en klassiker, ingen rätt kommer tillbaka
//      förrän alla andra har varit veckans recept
//   2. Pixelposten: rutan med bilden, namnet, råvarorna och bonusen – «läs i receptboken» om man inte kan receptet,
//      och inget om köp eller hjärtan
//   3. receptboken och spisen: ⭐ Veckans recept på rätten
//   4. köket: lagar man veckans recept blir det +20 % mätthet och +1 😊, en gång om dagen – rutan efter maten säger det
//   Telefon på tvären (844 × 390, dsf 3). Bilder i tools/out/veckorecept/ (eller SHOT=mapp).
//   SMOKE_PORT=62087 node tools/veckorecept-test.mjs
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const OUT = process.env.SHOT || path.join(path.dirname(fileURLToPath(import.meta.url)), 'out', 'veckorecept');
fs.mkdirSync(OUT, { recursive: true });
let fel = 0;
const ok = (v, t) => { console.log((v ? 'ok: ' : 'FEL: ') + t); if (!v) fel++; };
const errs = [];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource|ERR_|stats|kbk/i.test(m.text()) && errs.push(m.text()));
const sleep = (ms) => p.waitForTimeout(ms);
const shot = (n) => p.screenshot({ path: path.join(OUT, n + '.png') });
const SAVE = { v: 1, day: 3, min: 10 * 60, money: 3000, hunger: 30, energy: 90, lycka: 50, home: 'rum', fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } };
await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu&mobfill=1&world=vr${Date.now().toString(36)}`);
await p.evaluate((s) => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_tidning_last', 'x');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Kocken', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'wavy', shirt: '#7a1e2e', pants: '#1c1c1c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify(s));
}, SAVE);
await p.reload();
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await sleep(1000);
const stang = () => p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
await stang();

// ---------- 1. ordningen ----------
const ord = await p.evaluate(async () => {
  const { veckansRecept, spelVecka, RECEPT, KLASSIKER } = await import('/js/game.js');
  const v = []; for (let w = 1; w <= RECEPT.length * 2; w++) v.push(veckansRecept((w - 1) * 7 + 1).id);
  const sammaVecka = [1, 2, 3, 4, 5, 6, 7].every((d) => veckansRecept(d).id === v[0]) && veckansRecept(8).id === v[1];
  return { v, n: RECEPT.length, unika: new Set(v.slice(0, RECEPT.length)).size, klassiker: KLASSIKER.includes(v[0]), sammaVecka, varv: v.slice(0, RECEPT.length).join() === v.slice(RECEPT.length).join(), vecka: [spelVecka(1), spelVecka(7), spelVecka(8), spelVecka(15)].join() };
});
ok(ord.vecka === '1,1,2,3', `spelveckan: dag 1 och 7 = vecka 1, dag 8 = vecka 2, dag 15 = vecka 3 (${ord.vecka})`);
ok(ord.sammaVecka, 'samma rätt hela veckan, ny rätt på måndagen (dag 8)');
ok(ord.unika === ord.n && ord.varv, `alla ${ord.n} recept kommer en gång innan någon kommer tillbaka (${ord.v.slice(0, 6).join(', ')} …)`);
ok(ord.klassiker, `vecka 1 är en rätt man kan från början (${ord.v[0]})`);

// ---------- 2. Pixelposten ----------
const tidning = async () => {
  await p.evaluate(async () => (await import('/js/core/tidning.js')).openTidning());
  await sleep(700);
  return p.evaluate(() => {
    const b = document.querySelector('#modal .tn-recept');
    if (!b) return null;
    const img = b.querySelector('img.tn-ratt');
    return { id: b.dataset.recept, text: b.textContent.replace(/\s+/g, ' '), bild: !!img?.naturalWidth, bw: img?.getBoundingClientRect().width, ing: b.querySelectorAll('.tn-ing li').length, las: !!b.querySelector('.tn-las'), andra: [...document.querySelectorAll('#modal .tidning > *')].indexOf(b) };
  });
};
const t1 = await tidning();
ok(!!t1 && t1.id === ord.v[0], `rutan ⭐ Veckans recept finns i tidningen (${t1?.id})`);
ok(t1?.bild && t1.bw >= 140, `bilden på rätten syns (${t1?.bw} px bred)`);
ok(t1 && t1.ing >= 3 && /Vecka 1 i Pixelcity/.test(t1.text) && /20 % mer/.test(t1.text) && /en gång om dagen/.test(t1.text), `namnet, råvarorna (${t1?.ing}), veckan och bonusen står där`);
ok(t1 && !t1.las && /Du kan receptet/.test(t1.text), 'en klassiker: «Du kan receptet»');
ok(t1 && !/hjärta|App Store|köp|kr\b|pris/i.test(t1.text), 'rutan nämner inga köp, hjärtan eller priser');
await p.evaluate(() => document.querySelector('#modal .tn-recept').scrollIntoView({ block: 'center' }));
await sleep(300);
await shot('1-tidningen-vecka1');
// vecka med en rätt man inte kan
const okand = await p.evaluate(async () => { const { veckansRecept } = await import('/js/game.js'); const g = SF.game; for (let d = 8; d < 400; d += 7) if (!g.knowsRecipe(veckansRecept(d).id)) { g.day = d; return { d, id: veckansRecept(d).id }; } return null; });
await stang();
const t2 = await tidning();
ok(t2 && t2.id === okand?.id && t2.las && /receptboken vid spisen hemma/.test(t2.text), `kan man inte receptet: «Läs det i receptboken vid spisen hemma» (dag ${okand?.d}, ${t2?.id})`);
await p.evaluate(() => document.querySelector('#modal .tn-recept').scrollIntoView({ block: 'center' }));
await sleep(300);
await shot('2-tidningen-las-i-boken');
await stang();

// ---------- 3. receptboken och spisen ----------
await p.evaluate(async () => (await import('/js/scenes/kok.js')).openKok(SF, 'bok'));
await sleep(500);
const bok = await p.evaluate(() => { const v = [...document.querySelectorAll('#modal .kok-page.vecka')]; return { n: v.length, marke: v[0]?.querySelector('.kok-vecka')?.textContent, id: v[0]?.querySelector('[data-las]')?.dataset.las || v[0]?.querySelector('canvas')?.dataset.dish, not: document.querySelector('#modal .kok-note')?.textContent || '' }; });
ok(bok.n === 1 && /Veckans recept/.test(bok.marke || '') && bok.id === okand?.id, `receptboken: ⭐ Veckans recept på ${bok.id}`);
ok(/Veckans recept i Pixelposten/.test(bok.not), 'receptboken säger vilken sida veckans recept står på');
await p.evaluate(() => document.querySelector('#modal .kok-page.vecka').scrollIntoView({ block: 'center' }));
await sleep(300);
await shot('3-receptboken');
await p.evaluate(() => document.querySelector('#modal .kok-page.vecka [data-las]').click());
await sleep(500);
await stang();
const id = okand.id;
await p.evaluate(async (id) => { const { receptOf } = await import('/js/game.js'); const g = SF.game; for (const x of receptOf(id).ing) g.skafferi[x] = (g.skafferi[x] | 0) + 3; g.hunger = 20; g.lycka = 50; (await import('/js/scenes/kok.js')).openKok(SF, 'laga'); }, id);
await sleep(500);
const spis = await p.evaluate(() => { const r = document.querySelector('#modal .kok-row.vecka'); return r ? { forst: r === document.querySelector('#modal .kok-row'), text: r.textContent.replace(/\s+/g, ' '), id: r.querySelector('[data-laga]')?.dataset.laga } : null; });
ok(spis && spis.id === id && /Veckans recept/.test(spis.text) && /Laga den i dag/.test(spis.text), `spisen: ⭐ Veckans recept och «Laga den i dag: +20 %» på ${spis?.id}`);
ok(spis?.forst, 'veckans recept står överst på spisen när det går att laga');
await shot('4-spisen');

// ---------- 4. köket ----------
const fore = await p.evaluate((id) => ({ fill: SF.game.portionFill(id), lycka: SF.game.lycka, kvar: SF.game.veckoBonusKvar(id) }), id);
await p.evaluate(() => document.querySelector('#modal .kok-row.vecka [data-laga]').click());
await p.waitForFunction(() => SF.sceneName === 'koket' && !!SF.scene?._debug, null, { timeout: 8000 });
const K = (fn, ...a) => p.evaluate(([fn, a]) => SF.scene._debug[fn](...a), [fn, a]);
let n = 0;
while (n++ < 300) { const s = await K('state'); if (s.finished) break; if (!s.target) { await K('skip', 1); continue; } await K('click', s.target); await K('skip', 0.1); }
await p.waitForFunction(() => /smaklig/i.test(document.querySelector('#modal .dlg-head h2')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
await sleep(400);
const res = await p.evaluate(() => ({ text: document.querySelector('#modal .kok-vecka-res')?.textContent || '', hela: document.querySelector('#modal .dlg-body')?.textContent || '', dag: SF.game.veckoReceptDag, day: SF.game.day, lycka: SF.game.lycka }));
const extra = Math.round(fore.fill * 0.2);
ok(fore.kvar && new RegExp(`\\+${extra} mätthet och \\+1 😊 extra`).test(res.text), `rutan efter maten: «${res.text.trim()}» (+${extra} = 20 % av ${fore.fill})`);
ok(new RegExp(`\\+${fore.fill + extra} mätthet`).test(res.hela), `portionen mättade ${fore.fill + extra} (${fore.fill} + ${extra})`);
ok(res.dag === okand.d, 'bonusen är använd för den här speldagen');
await shot('5-rutan-efter-maten');
await p.evaluate(() => [...document.querySelectorAll('#modal .dlg-foot .btn')].find((b) => /Tack för maten/.test(b.textContent))?.click());
await sleep(500);
// en gång om dagen: samma dag igen → ingen bonus; nästa dag → bonus igen
const igen = await p.evaluate(async (id) => {
  const { receptOf } = await import('/js/game.js'); const g = SF.game;
  const fyll = () => { for (const x of receptOf(id).ing) g.skafferi[x] = (g.skafferi[x] | 0) + 1; };
  g.day = g.veckoReceptDag; g.min = 9 * 60; fyll();
  const a = g.cook(id, 1);
  g.day += 1; g.min = 9 * 60; fyll();
  const sammaVecka = (g.day - 1) % 7 !== 0;
  const b = sammaVecka ? g.cook(id, 1) : null;
  return { a: a.vecka, b: b?.vecka, sammaVecka };
}, id);
ok(igen.a === null, 'samma dag igen: ingen extra bonus');
ok(!igen.sammaVecka || (igen.b && igen.b.fill > 0), 'nästa dag samma vecka: bonusen igen');
await p.evaluate(async () => (await import('/js/scenes/kok.js')).openKok(SF, 'laga'));
await sleep(400);
await stang();
const t3 = await tidning();
ok(t3 && /redan lagat den i dag/.test(t3.text), 'tidningen: «Du har redan lagat den i dag»');

ok(!errs.length, `inga fel i konsolen${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(`\nBilder: ${OUT}`);
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);
