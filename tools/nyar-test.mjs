// 🎆 NYÅRSFESTEN I PIXELSTADEN (js/city/nyarsfest.js + js/core/nyar.js):
//   1. perioden: festen syns 28 december och 1 januari, inte 27 december eller 3 januari (enhetens datum, ?datum=… i test)
//   2. torget: nyårsporten, bordet och ballongerna finns, folket i staden har partyhattar
//   3. nyårsbordet: klick på bordet → gå dit → rutan → hatten och tomteblosset hamnar i garderoben och på figuren,
//      finns kvar efter omladdning och efter festen; de säljs inte i butiken och går inte att köpa
//   4. fyrverkeriet: visningen kl. 20–23 speltid startar av sig själv och smällarna syns
//   5. tolvslaget på nyårsafton: nedräkningen håller klockan på 23:59, sedan "Gott nytt år!" med konfetti och morgonrutan
//   6. länken pixelcity://nyar: till torget under festen, bara staden utanför (utan fel)
//   7. telefonläget (812×375, mobfill) och tyska: inga fel i sidan, rutan på tyska
//   node tools/nyar-test.mjs      (servern på 8788; SMOKE_PORT=… för en annan port; SHOTS=1 sparar bilder i tools/out)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788, SHOTS = !!process.env.SHOTS;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T = (y, m, d, h = 12) => new Date(y, m, d, h, 0).getTime();
const DEC27 = T(2026, 11, 27), DEC28 = T(2026, 11, 28), DEC31 = T(2026, 11, 31), JAN1 = T(2027, 0, 1), JAN3 = T(2027, 0, 3);
const browser = await chromium.launch();
const SAVE = { v: 1, day: 6, min: 14 * 60, money: 500, hunger: 90, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' }, presenter: { dag: '2999-01-01', antal: 0, ko: [] }, julkalender: { ar: 2026, oppnade: [] } };
const URL0 = (q) => `http://localhost:${PORT}/index.html?${q}&world=ny${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

async function oppna({ q, ctx: co = {}, save = SAVE, look = {} }) {
  const ctx = await browser.newContext({ viewport: { width: 1100, height: 700 }, ...co });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/favicon|peer|ERR_|Failed to load resource|Could not connect|Lost connection|WebSocket/i.test(m.text()) && errs.push(m.text()));
  await p.goto(URL0('nomenu'), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.evaluate(([s, l]) => {
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'a', name: 'Alva', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'long', ...l }, color: '#ff5dc8' }));
    if (s) localStorage.setItem('snabbfilen_save1', JSON.stringify(s));
  }, [save, look]);
  await p.goto(URL0(q), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => !!window.SF?.game || window.SF?.sceneName === 'menu', null, { timeout: 60000 });
  await p.evaluate(() => { window.__toasts = []; const t = document.querySelector('#toasts'); if (t) new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => window.__toasts.push(n.textContent)))).observe(t, { childList: true }); });
  await sleep(900);
  return { p, ctx, errs };
}
const stang = (p) => p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const tillStaden = async (p) => {
  await stang(p); await p.evaluate(() => window.SF.go('city'));
  await p.waitForFunction(() => window.SF?.sceneName === 'city' && !!window.SF.scene?._debug?.nyar?.(), null, { timeout: 30000 });
  await sleep(600); await stang(p);
};
const N = (p, f, a) => p.evaluate(([f, a]) => (new Function('n', 'd', 'g', 'a', 'return (' + f + ')(n, d, g, a)'))(window.SF.scene._debug.nyar(), window.SF.scene._debug, window.SF.game, a), [f.toString(), a]);
const datum = async (p, t) => { await p.evaluate((t) => { window.__presentNu = t; }, t); await sleep(300); };
const h2 = (p) => p.evaluate(() => document.querySelector('#modal:not(.hidden) h2')?.textContent || '');
const bild = async (p, namn) => { if (SHOTS) await p.screenshot({ path: `tools/out/nyar-${namn}.png` }); };

// ---------- 1–5: datorn, festen 28 december ----------
{
  const { p, ctx, errs } = await oppna({ q: 'nomenu&datum=2026-12-28' });
  ok(await p.evaluate(async (d) => { const { nyarOppet: o } = await import('/js/core/nyar.js'); return !o(d[0]) && o(d[1]) && o(d[2]) && o(d[3]) && !o(d[4]); }, [DEC27, DEC28, DEC31, JAN1, JAN3]), 'nyarOppet: stängt 27 dec och 3 jan, öppet 28 dec, 31 dec och 1 jan');
  ok(await p.evaluate(() => new Date(window.__presentNu || 0).getDate() === 28), '?datum=2026-12-28 ställer testklockan');
  await tillStaden(p);
  // 1. perioden
  const kinds = await N(p, (n) => n.kinds());
  ok(await N(p, (n) => n.aktiv()) && kinds.length >= 4, `28 december: festen är igång (${[...new Set(kinds)].join(', ')})`);
  await datum(p, JAN1);
  ok(await N(p, (n) => n.aktiv() && n.kinds().length > 0), '1 januari: festen är igång');
  await datum(p, DEC27);
  ok(await N(p, (n) => !n.aktiv() && n.kinds().length === 0), '27 december: ingen fest, inget pynt');
  await datum(p, JAN3);
  ok(await N(p, (n) => !n.aktiv() && n.kinds().length === 0), '3 januari: ingen fest, inget pynt');
  ok(await N(p, (n, d) => !d.env.nyarLook), '3 januari: folket har inga partyhattar');
  await datum(p, DEC28);
  // 2. partyhattarna
  const hatt = await N(p, (n, d) => { const L = d.env.nyarLook?.({ hair: '#000' }); return L?.hat; });
  ok(hatt === 'party', `folket i staden får partyhattar (${hatt})`);
  
  // 3. nyårsbordet: klick på bordet → figuren går dit → rutan
  await N(p, (n, d) => d.teleport(n.BORD.x + 30, n.BORD.y + 30));
  await sleep(400);
  await N(p, (n, d) => { const c = d.cam(); window.SF.scene.down(n.BORD.x - c.x, n.BORD.y - 20 - c.y); });
  await p.waitForFunction(() => /Nyårsbordet/.test(document.querySelector('#modal:not(.hidden) h2')?.textContent || ''), null, { timeout: 15000 }).catch(() => {});
  ok(/Nyårsbordet/.test(await h2(p)), 'klick på nyårsbordet: figuren går dit och rutan öppnas');
  ok(await p.evaluate(() => !document.querySelector('#modal:not(.hidden)')?.innerText.match(/kr\b|köp|Köp|💰/)), 'rutan har inget pris och inget köp');
  await bild(p, 'bordet');
  await p.evaluate(() => [...document.querySelectorAll('#modal:not(.hidden) button')].find((b) => /Ta hatten/.test(b.textContent))?.click());
  await sleep(500);
  const efter = await p.evaluate(() => ({ w: window.SF.game.wardrobe.filter((x) => /nyar|tomtebloss/.test(x)), hat: window.SF.avatar?.look?.hat, bag: window.SF.avatar?.look?.bag, t: window.__toasts.join(' | ') }));
  ok(efter.w.includes('hat-nyar') && efter.w.includes('bag-tomtebloss'), `hatten och tomteblosset ligger i garderoben (${efter.w})`);
  ok(efter.hat === 'nyar' && efter.bag === 'tomtebloss', `figuren har dem på sig (${efter.hat}, ${efter.bag})`);
  ok(/Glitterpartyhatten/.test(efter.t), 'notisen säger att de är ens');
  // en gång till: "redan hämtat"
  await stang(p);
  await p.evaluate(async () => (await import('/js/core/nyar.js')).openNyarsbordet(window.SF));
  ok(await p.evaluate(() => /Du har på dig/.test(document.querySelector('#modal:not(.hidden)')?.innerText || '')), 'andra gången: "Du har på dig …" och ingen ny gåva');
  ok(await p.evaluate(() => window.SF.game.wardrobe.filter((x) => x === 'hat-nyar').length === 1), 'hatten ligger bara en gång i garderoben');
  await stang(p);
  // butiken: inte till salu
  const butik = await p.evaluate(async () => { const W = await import('/js/data/wardrobe.js'); const r = window.SF.game.buyWardrobe('hat-nyar'); return { h: W.iButik(W.itemById('hat-nyar')), b: W.iButik(W.itemById('bag-tomtebloss')), kop: r?.ok === true, vanlig: W.iButik(W.itemById('hat-fedora')) }; });
  ok(!butik.h && !butik.b && !butik.kop && butik.vanlig, `gåvorna säljs inte i butiken och går inte att köpa (${JSON.stringify(butik)})`);
  await p.evaluate(() => window.SF.game.save?.());
  await sleep(300);
  // omladdning efter festen (5 januari): kvar i garderoben och på figuren
  await p.goto(URL0('nomenu&datum=2027-01-05'), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 60000 });
  await sleep(900);
  const kvar = await p.evaluate(() => ({ w: window.SF.game.ownsWardrobe('hat-nyar') && window.SF.game.ownsWardrobe('bag-tomtebloss'), hat: window.SF.avatar?.look?.hat, bag: window.SF.avatar?.look?.bag }));
  ok(kvar.w && kvar.hat === 'nyar' && kvar.bag === 'tomtebloss', `efter omladdning 5 januari: kvar i garderoben och på figuren (${JSON.stringify(kvar)})`);
  await tillStaden(p);
  ok(await N(p, (n) => !n.aktiv()), '5 januari: festen är slut men tomteblosset finns kvar');
  await sleep(1200);

  // 4. fyrverkeriet: visningen kl. 21 startar av sig själv
  await datum(p, DEC28);
  await N(p, (n, d, g) => { n.rensa(); d.teleport(934, 400); g.min = 21 * 60 + 1; });
  await p.waitForFunction(() => { const f = window.SF.scene._debug.nyar().fyr(); return f.show && f.raketer + f.gnistor > 0; }, null, { timeout: 12000 }).catch(() => {});
  const f1 = await N(p, (n) => n.fyr());
  ok(f1.show && f1.raketer + f1.gnistor > 0, `kl. 21 speltid: fyrverkeriet över torget går igång (${JSON.stringify(f1)})`);
  await p.waitForFunction(() => window.SF.scene._debug.nyar().fyr().gnistor > 20, null, { timeout: 12000 }).catch(() => {});
  ok((await N(p, (n) => n.fyr().gnistor)) > 20, 'raketerna smäller och gnistorna syns');
  ok(await N(p, (n) => n.fyr().bloss > 0), 'tomteblosset gnistrar i handen');
  await bild(p, 'fyrverkeri');
  // kl. 14: inget fyrverkeri
  await N(p, (n, d, g) => { n.rensa(); g.min = 14 * 60; });
  await sleep(2500);
  ok(!(await N(p, (n) => n.fyr().show)), 'mitt på dagen: ingen visning');

  // 5. tolvslaget på nyårsafton
  await datum(p, DEC31);
  await N(p, (n, d, g) => { n.rensa(); g.min = 23 * 60 + 49; });
  await p.waitForFunction(() => window.SF.scene._debug.nyar().tolv().fas === 'ned', null, { timeout: 15000 }).catch(() => {});
  ok((await N(p, (n) => n.tolv().fas)) === 'ned', 'nyårsafton 23:50: nedräkningen börjar');
  await sleep(1500);
  ok((await N(p, (n, d, g) => g.min)) <= 1439, 'klockan står still på 23:59 under nedräkningen');
  await bild(p, 'nedrakning');
  ok((await N(p, (n) => n.hoppa(10))) === 'final' || (await sleep(600), (await N(p, (n) => n.tolv().fas)) === 'final'), 'efter tio sekunder: tolvslaget');
  await sleep(700);
  const fin = await N(p, (n) => n.fyr());
  ok(fin.show && fin.skarm > 0 && fin.konfetti > 0, `"Gott nytt år!" med stort fyrverkeri och konfetti (${JSON.stringify(fin)})`);
  await bild(p, 'tolvslaget');
  await N(p, (n) => n.hoppa(40));
  await p.waitForFunction(() => /Gott nytt år|Gott nytt/.test(document.querySelector('#modal:not(.hidden) h2')?.textContent || ''), null, { timeout: 15000 }).catch(() => {});
  ok(/Gott nytt år/.test(await h2(p)), `efter festen: morgonrutan "Gott nytt år!" (${await h2(p)})`);
  await p.evaluate(() => [...document.querySelectorAll('#modal:not(.hidden) button')].find((b) => /God morgon/.test(b.textContent))?.click());
  await sleep(800);
  ok(await p.evaluate(() => window.SF.game.min < 12 * 60 && !window.SF.game.collapsed), `man vaknar på morgonen (kl. ${await p.evaluate(() => (window.SF.game.min / 60).toFixed(1))})`);

  // 6a. länken i staden
  await stang(p); await tillStaden(p).catch(() => {});
  await datum(p, DEC31);
  await N(p, (n, d) => d.teleport(400, 300));
  ok(await p.evaluate(async () => (await import('/js/core/djuplank.js')).djuplankOppna(window.SF, 'pixelcity://nyar')), 'pixelcity://nyar är en känd länk');
  await p.waitForFunction(() => { const q = window.SF.scene?._debug?.pos?.(); return q && Math.abs(q.x - 918) < 12 && Math.abs(q.y - 338) < 12; }, null, { timeout: 10000 }).catch(() => {});
  const pos = await p.evaluate(() => window.SF.scene._debug.pos());
  ok(Math.abs(pos.x - 918) < 12 && Math.abs(pos.y - 338) < 12, `pixelcity://nyar i staden: figuren står vid nyårsbordet (${Math.round(pos.x)}, ${Math.round(pos.y)})`);
  ok(errs.length === 0, 'inga fel i sidan (datorn): ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}

// ---------- 6b. länken från huvudmenyn, under och utanför festen ----------
for (const [d, fest] of [['2026-12-30', true], ['2027-01-05', false]]) {
  const { p, ctx, errs } = await oppna({ q: `menu&lank=nyar&datum=${d}` });
  await sleep(2500);   // länken väntar medan huvudmenyn är öppen …
  ok(await p.evaluate(() => !!window.SF.attract && !!document.querySelector('#menu:not(.hidden) .menu-card[data-pick]')), `?lank=nyar ${d}: huvudmenyn står kvar tills man väljer sin figur`);
  await p.evaluate(() => document.querySelector('#menu .menu-card[data-pick="a"]')?.click());   // … och spelaren trycker på sin figur
  await p.waitForFunction(() => window.SF?.sceneName === 'city' && !window.SF.attract, null, { timeout: 30000 }).catch(() => {});
  await sleep(2500);
  const l = await p.evaluate(() => ({ scen: window.SF.sceneName, meny: !!document.querySelector('.menu:not(.hidden)'), pos: window.SF.scene?._debug?.pos?.() }));
  const vid = l.pos && Math.abs(l.pos.x - 918) < 14 && Math.abs(l.pos.y - 338) < 14;
  if (fest) ok(l.scen === 'city' && vid, `?lank=nyar ${d} från huvudmenyn: staden, vid torget (${JSON.stringify(l)})`);
  else ok(l.scen === 'city' && !vid, `?lank=nyar ${d} (efter festen): bara staden, inte torget (${JSON.stringify(l)})`);
  ok(errs.length === 0, `inga fel i sidan (länken ${d}): ` + errs.slice(0, 3).join(' | '));
  await ctx.close();
}

// ---------- 7. telefonläget ----------
{
  const { p, ctx, errs } = await oppna({ q: 'nomenu&mobfill=1&datum=2026-12-31', ctx: { viewport: { width: 812, height: 375 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 } });
  await tillStaden(p);
  await N(p, (n, d, g) => { d.teleport(934, 400); g.min = 22 * 60 + 2; });
  await p.waitForFunction(() => window.SF.scene._debug.nyar().fyr().gnistor > 0, null, { timeout: 15000 }).catch(() => {});
  ok(await N(p, (n) => n.aktiv() && n.fyr().gnistor > 0), 'telefonen: festen och fyrverkeriet syns');
  await bild(p, 'telefon');
  await sleep(3000);   // (distriktsskylten PARKEN efter teleporten hinner försvinna)
  await N(p, (n) => { n.starta(); });
  await sleep(1500);
  await bild(p, 'telefon-nedrakning');
  ok(await N(p, (n) => n.tolv().fas === 'ned'), 'telefonen: nedräkningen ritas');
  await p.evaluate(async () => (await import('/js/core/nyar.js')).openNyarsbordet(window.SF));
  await sleep(300);
  const kn = await p.evaluate(() => [...document.querySelectorAll('#modal:not(.hidden) button')].filter((b) => b.offsetParent).map((b) => { const r = b.getBoundingClientRect(); return r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1; }));
  ok(kn.length >= 2 && kn.every(Boolean), `telefonen: nyårsbordets knappar ryms på skärmen (${kn})`);
  await bild(p, 'telefon-bordet');
  ok(errs.length === 0, 'inga fel i sidan (telefonen): ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}

// ---------- 7. tyska ----------
{
  const { p, ctx, errs } = await oppna({ q: 'nomenu&lang=de&datum=2026-12-29' });
  await tillStaden(p);
  await p.evaluate(async () => (await import('/js/core/nyar.js')).openNyarsbordet(window.SF));
  await sleep(300);
  const t = await p.evaluate(() => document.querySelector('#modal:not(.hidden)')?.innerText.replace(/\s+/g, ' ') || '');
  ok(/Silvestertisch/.test(t) && /Wunderkerze/.test(t) && !/Nyårsbordet|tomtebloss/i.test(t), `tyska: rutan är på tyska (${t.slice(0, 90)})`);
  await stang(p);
  await N(p, (n, d, g) => { d.teleport(934, 400); g.min = 20 * 60 + 1; });
  await sleep(2500);
  await bild(p, 'tyska');
  ok(await N(p, (n) => n.fyr().show), 'tyska: fyrverkeriet går igång');
  ok(errs.length === 0, 'inga fel i sidan (tyska): ' + errs.slice(0, 3).join(' | '));
  await ctx.close();
}

await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT OK');
process.exit(fails ? 1 : 0);
