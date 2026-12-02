// Regressionstest för 🎄 JULKALENDERN (js/core/julkalender.js, presenter.js typ 'jul', mobilens app, djuplank.js).
// Carl 2026-12-01: "en julkalender nedräkning i appen, så man får olika saker i spelet". Klockan styrs med
// window.__presentNu.
//   • 3 december: appen 🎄 Julkalender syns i mobilen med siffran 3 (lucka 1–3 väntar), hälsningen om dagens lucka
//   • kalendern: 24 luckor, lucka 4 är låst (ingenting händer), dagens lucka pulserar
//   • lucka 3 → uppackningen "🎄 Lucka 3" → julstrumpan hamnar i förrådet, Tack! leder tillbaka till kalendern
//   • en missad lucka (1) går att öppna i efterhand: julkalendern till väggen + 100 kr
//   • luckan går inte att öppna två gånger, och allt finns kvar efter omladdning (också ett oöppnat luckpaket)
//   • julafton: stora paketet med fyra saker (spisen, 1 000 kr, kortpaket, guldpokal); har man plagget får man pengar
//   • appen: morgonnotisen 4 december nämner lucka 4
//   • länken pixelcity://julkalender öppnar kalendern; utanför december är appen dold
// Kör: node tools/julkalender-test.mjs   (servern på 8788, eller SMOKE_PORT / PORT)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await chromium.launch();
const errs = [];
const T0 = new Date(2026, 11, 3, 9, 0).getTime();   // 3 december kl. 9 (lokal tid)
const ctx = await browser.newContext({ viewport: { width: 1200, height: 760 } });
const p = await ctx.newPage();
p.on('pageerror', (e) => errs.push(e.message));
await p.addInitScript((T0) => {
  window.__presentNu = +sessionStorage.getItem('jk_nu') || T0;
  window.__toasts = [];
  new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('toast')) window.__toasts.push(n.textContent); }).observe(document, { childList: true, subtree: true });
  window.__notiser = [];
  window.Capacitor = { isNativePlatform: () => true, Plugins: { LocalNotifications: {
    checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }),
    getPending: async () => ({ notifications: window.__notiser.map((n) => ({ id: n.id })) }),
    cancel: async ({ notifications }) => { const bort = new Set(notifications.map((n) => n.id)); window.__notiser = window.__notiser.filter((n) => !bort.has(n.id)); },
    schedule: async ({ notifications }) => { window.__notiser.push(...notifications); },
  } } };
}, T0);
await p.goto(`http://localhost:${PORT}/index.html?nomenu&world=jk${Date.now().toString(36)}`);
await p.evaluate(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1'); localStorage.setItem('snabbfilen_notiser', 'pa');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'id-jk', name: 'Lucka', look: { skin: '#e0a97f' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 10 * 60, money: 500, hunger: 90, energy: 100, home: 'husvagn', fridge: {}, jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' } }));
});
await p.reload();
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
const stang = () => p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
await sleep(800); await stang();
const G = () => p.evaluate(() => ({ jk: JSON.parse(JSON.stringify(SF.game.julkalender)), ko: JSON.parse(JSON.stringify(SF.game.presenter.ko)), money: SF.game.money, forrad: SF.game.storage.map((s) => s.k), plagg: [...SF.game.wardrobe], kort: Object.values(SF.game.kort || {}).reduce((a, b) => a + b, 0) }));
const packaUpp = async () => {
  await p.evaluate(() => document.querySelector('#modal .pr-cv').click());
  await p.waitForFunction(() => { const b = document.querySelector('#modal .pr-gavor'); return b && !b.classList.contains('hidden') && [...b.querySelectorAll('.pr-bild')].every((x) => x.children.length); }, null, { timeout: 8000 }).catch(() => {});
  return p.evaluate(() => ({ n: document.querySelectorAll('#modal .pr-gava').length, txt: (document.querySelector('#modal .pr-gavor')?.innerText || '').replace(/\s+/g, ' ') }));
};

// ---- mobilen och hälsningen ----
await p.waitForFunction(() => window.__toasts.some((t) => /Lucka 3 väntar i julkalendern/.test(t)), null, { timeout: 14000 }).catch(() => {});
ok(await p.evaluate(() => window.__toasts.some((t) => /Lucka 3 väntar i julkalendern/.test(t))), 'hälsningen: "🎄 Lucka 3 väntar i julkalendern! Öppna den i mobilen"');
await stang();
await p.click('#hud-mobil'); await sleep(600);
ok(await p.evaluate(() => { const b = document.querySelector('#mobilen [data-app="julkalender"]'); return !!b && !b.hidden && !!b.querySelector('img') && document.querySelector('#mobilen [data-badge="julkalender"]')?.textContent === '3'; }), 'appen 🎄 Julkalender syns i mobilen med pixelikonen och siffran 3');
ok(await p.evaluate(() => !document.querySelector('#hud-mobil .ny').classList.contains('hidden')), 'röd prick på mobilen');
await p.evaluate(() => document.querySelector('#mobilen [data-app="julkalender"]').click()); await sleep(400);
const kal = await p.evaluate(() => ({ rubrik: document.querySelector('#modal .dlg-head h2')?.textContent, n: document.querySelectorAll('#modal .jk-lucka').length, lasta: document.querySelectorAll('#modal .jk-lucka.jk-last').length, idag: document.querySelector('#modal .jk-lucka.jk-idag')?.dataset.lucka, antal: document.querySelector('#modal .jk-antal')?.textContent }));
ok(kal.rubrik === '🎄 Julkalendern' && kal.n === 24 && kal.lasta === 21 && kal.idag === '3' && /0 av 24/.test(kal.antal), `kalendern: 24 luckor, 21 låsta, dagens lucka (3) pulserar (${JSON.stringify(kal)})`);
fs.mkdirSync('tools/out', { recursive: true });
await p.screenshot({ path: 'tools/out/julkalender-1.png' });

// ---- en låst lucka ----
await p.evaluate(() => document.querySelector('#modal [data-lucka="4"]').click()); await sleep(300);
let s = await G();
ok(s.jk.oppnade.length === 0 && s.ko.every((x) => x.typ !== 'jul') && await p.evaluate(() => window.__toasts.some((t) => /Lucka 4 öppnas den 4 december/.test(t))), 'lucka 4 är låst: "🔒 Lucka 4 öppnas den 4 december."');

// ---- dagens lucka ----
const fore = await G();
await p.evaluate(() => document.querySelector('#modal [data-lucka="3"]').click()); await sleep(400);
ok(await p.evaluate(() => document.querySelector('#modal .dlg-head h2')?.textContent === '🎄 Lucka 3' && !!document.querySelector('#modal .pr-cv')), 'lucka 3 → uppackningen "🎄 Lucka 3" med paketet');
await p.screenshot({ path: 'tools/out/julkalender-2.png' });
let gava = await packaUpp();
s = await G();
ok(gava.n === 1 && /Julstrumpa/.test(gava.txt) && s.forrad.includes('julstrumpa') && s.forrad.length === fore.forrad.length + 1, `julstrumpan visas och ligger i förrådet (${gava.txt})`);
ok(s.jk.oppnade.join() === '3' && s.jk.ar === 2026 && s.ko.every((x) => x.typ !== 'jul'), `lucka 3 är öppnad (${JSON.stringify(s.jk)})`);
await p.screenshot({ path: 'tools/out/julkalender-3.png' });
await p.evaluate(() => document.querySelector('#modal .dlg-foot .btn-go').click()); await sleep(400);
ok(await p.evaluate(() => document.querySelector('#modal .dlg-head h2')?.textContent === '🎄 Julkalendern' && document.querySelector('#modal [data-lucka="3"]').classList.contains('jk-oppnad') && /1 av 24/.test(document.querySelector('#modal .jk-antal').textContent)), 'Tack! leder tillbaka till kalendern: lucka 3 är öppnad, "1 av 24"');
await p.evaluate(() => document.querySelector('#modal [data-lucka="3"]').click()); await sleep(300);
ok((await G()).jk.oppnade.length === 1 && await p.evaluate(() => document.querySelector('#modal .dlg-head h2')?.textContent === '🎄 Julkalendern'), 'en öppnad lucka går inte att öppna igen');

// ---- en missad lucka i efterhand ----
await p.evaluate(() => document.querySelector('#modal [data-lucka="1"]').click()); await sleep(400);
gava = await packaUpp();
const s1 = await G();
ok(gava.n === 2 && s1.forrad.includes('julkalender') && s1.money === s.money + 100, `lucka 1 i efterhand: julkalendern till väggen + 100 kr (${gava.txt})`);
await stang();

// ---- omladdning: luckorna och ett oöppnat luckpaket finns kvar ----
await p.evaluate(() => { SF.game.julkalender.oppnade.push(2); SF.game.presenter.ko.push({ typ: 'jul', lucka: 2 }); SF.game.save(); });
await p.reload(); await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 }); await sleep(1200); await stang();
s = await G();
ok(s.jk.oppnade.sort().join() === '1,2,3' && s.ko.some((x) => x.typ === 'jul' && x.lucka === 2), `efter omladdning: luckorna 1–3 öppnade och luckpaketet väntar i 🎁 Presenter (${JSON.stringify(s.ko)})`);
await p.evaluate(async () => (await import('/js/core/presenter.js')).openPresenter(SF)); await sleep(300);
ok(await p.evaluate(() => [...document.querySelectorAll('#modal .pr-rad .nm')].some((e) => e.textContent === '🎄 Lucka 2')), 'paketet står som "🎄 Lucka 2" i 🎁 Presenter');
await stang();

// ---- notisen: morgonen 4 december nämner lucka 4 ----
await p.evaluate(async () => { await (await import('/js/core/notiser.js')).planera(new Date(window.__presentNu)); });
const notis = await p.evaluate(() => window.__notiser.filter((n) => n.id >= 7101 && n.id <= 7104).map((n) => n.body));
ok(notis.some((b) => /Lucka 4 i julkalendern/.test(b)), `morgonnotisen 4 december nämner lucka 4 (${notis[0] || 'ingen'})`);

// ---- länken ----
const lank = await p.evaluate(async () => { const r = (await import('/js/core/djuplank.js')).djuplankOppna(window.SF, 'pixelcity://julkalender'); await new Promise((x) => setTimeout(x, 500)); return { r, rubrik: document.querySelector('#modal .dlg-head h2')?.textContent }; });
ok(lank.r === true && lank.rubrik === '🎄 Julkalendern', `pixelcity://julkalender öppnar kalendern (${JSON.stringify(lank)})`);
await stang();

// ---- julafton ----
await p.evaluate(() => { window.__presentNu = new Date(2026, 11, 24, 10, 0).getTime(); SF.game.wardrobe.push('top-santa'); });
await p.evaluate(async () => (await import('/js/core/julkalender.js')).openJulkalender(SF)); await sleep(300);
ok(await p.evaluate(() => document.querySelectorAll('#modal .jk-lucka.jk-last').length === 0 && document.querySelector('#modal .jk-lucka.jk-idag')?.dataset.lucka === '24'), 'julafton: inga låsta luckor, lucka 24 pulserar');
const f24 = await G();
await p.evaluate(() => document.querySelector('#modal [data-lucka="24"]').click()); await sleep(400);
gava = await packaUpp();
s = await G();
ok(gava.n === 4 && s.forrad.includes('julspis') && s.forrad.includes('pokal') && s.money === f24.money + 1000 && s.kort === f24.kort + 3, `lucka 24: spisen, 1 000 kr, kortpaket och guldpokal (${gava.txt})`);
await p.screenshot({ path: 'tools/out/julkalender-4.png' });
await stang();
await p.evaluate(async () => (await import('/js/core/julkalender.js')).openJulkalender(SF)); await sleep(300);
const f22 = await G();
await p.evaluate(() => document.querySelector('#modal [data-lucka="22"]').click()); await sleep(400);
gava = await packaUpp();
s = await G();
ok(s.money === f22.money + 350 && s.plagg.filter((x) => x === 'top-santa').length === 1, `lucka 22 när man redan har tomtejackan: 350 kr i stället (${gava.txt})`);
await stang();

// ---- utanför december ----
await p.evaluate(() => { window.__presentNu = new Date(2027, 0, 5, 10, 0).getTime(); });
await p.click('#hud-mobil'); await sleep(700);
ok(await p.evaluate(async () => document.querySelector('#mobilen [data-app="julkalender"]').hidden && (await import('/js/core/julkalender.js')).luckorVantar(SF) === 0), 'i januari är appen dold och inga luckor väntar');

ok(!errs.length, `inga sidfel${errs.length ? ' – ' + errs.slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
