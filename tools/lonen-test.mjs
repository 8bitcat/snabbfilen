// Prov för LÖNEN SOM RÄKNAS UPP (apprapporten 17 dec, a5; js/core/lonen.js + js/core/planbok.js):
//   • lönebeskedet räknar upp «💰 Lön» från 0 till lönen på högst ~1 s, och plånboken står kvar på det gamla beloppet
//   • ett tryck i rutan hoppar direkt till slutbeloppet
//   • «💰 Ta lönen»: 3–5 pixelmynt flyger till plånboken uppe till vänster, plånboken studsar och visar sedan rätt belopp
//   • när man köper rullar beloppet ner och plånboken studsar
//   • «minska rörelse» och testrobotar utan ?lonen: allt står direkt, som förut
//   • telefonen (812×375, ?mobfill=1, pixelremsan) på tyska: mynten landar på remsans mynt
// Kör: node tools/lonen-test.mjs   (servern på 8788, eller SMOKE_PORT / PORT; SHOTS=<mapp> sparar bilder)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const errs = [];

async function boot({ q = '&lonen', hud = 'rad', ctxOpt = {}, money = 250 } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 700 }, ...ctxOpt });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu${q}&world=lon${Date.now().toString(36)}`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.evaluate(({ hud, money }) => {
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
    localStorage.setItem('snabbfilen_hud', hud);
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Test', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long' }, color: '#ffd23f' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 10 * 60, money, hunger: 70, energy: 90, lycka: 60, home: 'husvagn', fridge: {}, jobs: { burgare: 3 }, earned: 300, mal: { rik: 'latt', lycka: 'latt', utb: 'latt', karr: 'latt' } }));
  }, { hud, money });
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 90000 });
  await sleep(1500);
  await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
  await p.evaluate(() => window.SF.go('city'));
  await sleep(1200);
  return { ctx, p };
}
// HUD-radens eller pixelremsans belopp (pixelremsan: det planbok.js säger att mätarna visar)
const visat = (p) => p.evaluate(async () => (await import('/js/core/planbok.js')).visadePengar(window.SF.game));
const radText = (p) => p.evaluate(() => document.getElementById('hud-money').textContent);
// passet tar slut; svarar med vad lönen visar 0,15 s senare (i sidan, så att provets fördröjning inte räknas)
const passSlut = (p, ok = 12) => p.evaluate(async (ok) => {
  const A = window.SF, m0 = A.game.money, t0 = performance.now(), { fmt } = await import('/js/game.js');
  A.shiftJob = 'burgare'; (await import('/js/jobs/shift.js')).endShiftNow(A, { ok, fel: 0 });
  // när står hela lönen i rutan? (window.__lonKlarMs, mätt i sidan)
  const el = document.querySelector('#modal:not(.hidden) [data-lon]'), slut = fmt(A.game.money - m0);
  window.__lonKlarMs = el?.textContent === slut ? 0 : -1;
  if (el) new MutationObserver((_, o) => { if (el.textContent === slut) { window.__lonKlarMs = performance.now() - t0; o.disconnect(); } }).observe(el, { childList: true, characterData: true, subtree: true });
  await new Promise((r) => setTimeout(r, 150));
  return document.querySelector('#modal:not(.hidden) [data-lon]')?.textContent ?? null;
}, ok);
const lonEl = (p) => p.evaluate(() => { const e = document.querySelector('#modal:not(.hidden) [data-lon]'); return e ? e.textContent : null; });
// mynten som flyger: fångas i sidan när de läggs till (datorn är belastad – de kan hinna fram innan provet hinner titta)
const vaktaMynt = (p) => p.evaluate(() => {
  window.__mynt = null;
  const o = new MutationObserver(async () => {
    const alla = document.querySelectorAll('.lon-mynt'); if (!alla.length || window.__mynt) return;
    await Promise.resolve();
    const e = document.querySelector('.lon-mynt'), kf = e?.getAnimations()[0]?.effect.getKeyframes();
    const r = document.getElementById('hud-money').getBoundingClientRect();
    window.__mynt = { n: document.querySelectorAll('.lon-mynt').length, src: e?.src.slice(0, 22), sista: kf ? kf[kf.length - 1].transform : '', S: parseFloat(e?.style.width) || 0,
      pkt: (await import('/js/core/hud-pix.js')).planbokPunkt(), rad: { x: r.left, y: r.top, w: r.width, h: r.height } };
    o.disconnect();
  });
  o.observe(document.body, { childList: true });
});
const myntData = async (p) => { await p.waitForFunction(() => !!window.__mynt, null, { timeout: 5000 }).catch(() => {}); return p.evaluate(() => window.__mynt || { n: 0 }); };
const shot = async (p, namn) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${namn}.png` }); };

// ---------- 1. datorn, HUD-raden ----------
{
  const { ctx, p } = await boot();
  const fore = await p.evaluate(() => window.SF.game.money);
  const tidigt = await passSlut(p);
  const lon = await p.evaluate(() => window.SF.game.money) - fore;
  const slutTxt = await p.evaluate(async (k) => (await import('/js/game.js')).fmt(k), lon);
  await shot(p, 'lonen-dator-raknar');
  ok(lon > 0 && tidigt !== null && tidigt !== slutTxt, `lönen räknas upp i rutan (efter 0,15 s: «${tidigt}», slut «${slutTxt}»)`);
  ok((await radText(p)).includes(String(fore)), `plånboken står kvar på ${fore} kr medan lönen räknas (${await radText(p)})`);
  await p.waitForFunction(() => window.__lonKlarMs > 0, null, { timeout: 5000 }).catch(() => {});
  const klar = Math.round(await p.evaluate(() => window.__lonKlarMs));
  ok(klar > 0 && klar <= 1100, `uppräkningen är klar på ${klar} ms (högst ~1 s)`);
  const innerTxt = await p.evaluate(() => document.querySelector('#modal:not(.hidden)').innerText);
  ok(innerTxt.includes(slutTxt), 'rutan visar hela lönen när den räknats klart');
  await shot(p, 'lonen-dator-klar');
  // ta lönen: mynten flyger
  await vaktaMynt(p);
  await p.evaluate(() => document.querySelector('#modal:not(.hidden) .dlg-foot .btn-go').click());
  await sleep(250);
  await shot(p, 'lonen-dator-mynt');
  const { n, src, sista, S, rad: mal } = await myntData(p);
  ok(n >= 3 && n <= 5 && src?.startsWith('data:image/png'), `${n} pixelmynt flyger mot plånboken`);
  const [, sx, sy] = /translate\((-?\d+)px, (-?\d+)px\)/.exec(sista || '') || [];
  ok(sx !== undefined && Math.abs(+sx + S / 2 - (mal.x + Math.min(12, mal.w / 2))) < 4 && Math.abs(+sy + S / 2 - (mal.y + mal.h / 2)) < 4, `mynten landar på 💰 uppe till vänster (${sista})`);
  await sleep(1400);
  const efter = await p.evaluate(() => ({ kvar: document.querySelectorAll('.lon-mynt').length, money: window.SF.game.money, txt: document.getElementById('hud-money').textContent }));
  ok(efter.kvar === 0, 'mynten är borta när de kommit fram');
  ok(await visat(p) === efter.money && efter.txt.includes(String(efter.money).replace(/\B(?=(\d{3})+$)/g, ' ')), `plånboken visar nu ${efter.money} kr (${efter.txt})`);
  ok(efter.money === fore + lon, 'pengarna i sparfilen är rätt hela tiden');
  // ett tryck i rutan hoppar över
  await passSlut(p, 30);
  await sleep(80);
  const box = await p.evaluate(() => { const r = document.querySelector('#modal:not(.hidden) .dlg-body').getBoundingClientRect(); return { x: r.left + 20, y: r.top + 10 }; });
  await p.mouse.click(box.x, box.y);
  const hopp = await p.evaluate(() => document.querySelector('#modal:not(.hidden) [data-lon]').textContent);
  const ratt = await p.evaluate(async () => { const fm = (await import('/js/game.js')).fmt; const txt = document.querySelector('#modal:not(.hidden)').innerText; return { txt, fm: fm(0) }; });
  ok(hopp !== ratt.fm && ratt.txt.includes(hopp) && !/^0\b/.test(hopp), `ett tryck i rutan visar hela lönen direkt («${hopp}»)`);
  await p.evaluate(() => document.querySelector('#modal:not(.hidden) .dlg-foot .btn-go').click());
  await sleep(1500);
  // köp: beloppet rullar ner och plånboken studsar
  const kop = await p.evaluate(async () => {
    const pb = await import('/js/core/planbok.js'), g = window.SF.game;
    const n0 = pb.studsRakning(), m0 = g.money;
    g.money -= 25;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await new Promise((r) => setTimeout(r, 60));
    const mitt = pb.visadePengar(g), klass = document.getElementById('hud-money').classList.contains('studs');
    await new Promise((r) => setTimeout(r, 600));
    return { m0, mitt, slut: pb.visadePengar(g), money: g.money, studsade: pb.studsRakning() > n0, klass };
  });
  ok(kop.studsade && kop.klass, 'ett köp får plånboken att studsa');
  ok(kop.mitt < kop.m0 && kop.mitt > kop.money && kop.slut === kop.money, `beloppet rullar ner vid köp (${kop.m0} → ${kop.mitt} → ${kop.slut})`);
  await ctx.close();
}

// ---------- 2. «minska rörelse» ----------
{
  const { ctx, p } = await boot({ ctxOpt: { reducedMotion: 'reduce' } });
  const fore = await p.evaluate(() => window.SF.game.money);
  await passSlut(p);
  const money = await p.evaluate(() => window.SF.game.money);
  const slutTxt = await p.evaluate(async (k) => (await import('/js/game.js')).fmt(k), money - fore);
  ok(await lonEl(p) === slutTxt, `minska rörelse: lönen står direkt («${await lonEl(p)}»)`);
  ok(await visat(p) === money, 'minska rörelse: plånboken visar nya beloppet direkt');
  await p.evaluate(() => document.querySelector('#modal:not(.hidden) .dlg-foot .btn-go').click());
  await sleep(100);
  ok(await p.evaluate(() => document.querySelectorAll('.lon-mynt').length) === 0, 'minska rörelse: inga flygande mynt');
  await ctx.close();
}

// ---------- 3. testrobotar utan ?lonen: som förut ----------
{
  const { ctx, p } = await boot({ q: '' });
  const fore = await p.evaluate(() => window.SF.game.money);
  await passSlut(p);
  const money = await p.evaluate(() => window.SF.game.money);
  const slutTxt = await p.evaluate(async (k) => (await import('/js/game.js')).fmt(k), money - fore);
  ok(await lonEl(p) === slutTxt && await visat(p) === money, 'robotar utan ?lonen: lönen och plånboken står direkt, som förut');
  await ctx.close();
}

// ---------- 4. telefonen, pixelremsan, på tyska ----------
{
  const { ctx, p } = await boot({ q: '&lonen&mobfill=1&lang=de', hud: 'pix', ctxOpt: { viewport: { width: 812, height: 375 }, screen: { width: 812, height: 375 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3 } });
  const fore = await p.evaluate(() => window.SF.game.money);
  const pkt = await p.evaluate(async () => (await import('/js/core/hud-pix.js')).planbokPunkt());
  ok(!!pkt && pkt.x < 812 / 3 && pkt.y < 30, `pixelremsans plånbok uppe till vänster (${pkt && `${Math.round(pkt.x)},${Math.round(pkt.y)}`})`);
  const tidigt = await passSlut(p, 20);
  const money = await p.evaluate(() => window.SF.game.money);
  const slutTxt = await p.evaluate(async (k) => (await import('/js/game.js')).fmt(k), money - fore);
  const tysk = await p.evaluate(() => document.querySelector('#modal:not(.hidden)').innerText);
  await shot(p, 'lonen-telefon-de-raknar');
  ok(tidigt !== slutTxt && /Lohn/i.test(tysk), `tyska: «Lohn» räknas upp («${tidigt}» → «${slutTxt}»)`);
  ok(await visat(p) === fore, `pixelremsan står kvar på ${fore} medan lönen räknas`);
  await p.waitForFunction((s) => document.querySelector('#modal:not(.hidden) [data-lon]')?.textContent === s, slutTxt, { timeout: 3000 });
  const btn = await p.evaluate(() => { const r = document.querySelector('#modal:not(.hidden) .dlg-foot .btn-go').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
  await vaktaMynt(p);
  await p.touchscreen.tap(btn.x, btn.y);
  await sleep(300);
  await shot(p, 'lonen-telefon-de-mynt');
  const m = await myntData(p);
  const [, sx, sy] = /translate\((-?\d+)px, (-?\d+)px\)/.exec(m.sista || '') || [];
  const mitt = sx === undefined ? null : [+sx + m.S / 2, +sy + m.S / 2];
  ok(m.n >= 3 && mitt && Math.abs(mitt[0] - m.pkt.x) < 4 && Math.abs(mitt[1] - m.pkt.y) < 4, `telefonen: ${m.n} mynt flyger till remsans mynt (landar ${mitt?.map(Math.round)}, myntet i remsan ${Math.round(m.pkt?.x)},${Math.round(m.pkt?.y)})`);
  await p.waitForFunction(async () => (await import('/js/core/planbok.js')).studs() > 0.5, null, { timeout: 3000, polling: 10 }).catch(() => {});
  await shot(p, 'lonen-telefon-de-studs');
  await sleep(1400);
  ok(await visat(p) === money && await p.evaluate(() => document.querySelectorAll('.lon-mynt').length) === 0, `telefonen: remsan visar ${money} när mynten kommit fram`);
  await shot(p, 'lonen-telefon-de-efter');
  await ctx.close();
}

ok(!errs.length, `inga fel i konsolen${errs.length ? ': ' + [...new Set(errs)].slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
