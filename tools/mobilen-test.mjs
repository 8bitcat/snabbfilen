// Regressionstest för MOBILEN (js/core/mobilen.js) – knapparna samlade i figurens mobil nere till höger:
//   • raden överst visar bara mätarna (inga synliga knappar), mobilknappen syns nere till höger
//   • mobilen öppnas med tio appar; varje app öppnar det den gamla knappen öppnade:
//     karta, kompisar, livsmål, veckan, dagboken, nyheter, inställningar (spelmenyn med inställningarna
//     utfällda – ljud, musik, zoom, språk …), röst och chatt
//   • Esc och ett tryck utanför stänger mobilen; en ny version ger en röd prick på mobilen
//   • telefonen i liggande läge: mobilen ryms på skärmen och knappen är minst 44 pt
//   • inga fel i konsolen
// Kör: node tools/mobilen-test.mjs   (servern på 8788, eller SMOKE_PORT / PORT)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const browser = await chromium.launch();
const errs = [];
async function boot(opts = {}) {
  const ctx = await browser.newContext({ viewport: opts.vp || { width: 1200, height: 760 }, ...(opts.mob ? { deviceScaleFactor: 3, isMobile: true, hasTouch: true } : {}) });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/favicon|peer|ERR_|Failed to load resource|Could not connect|Lost connection/i.test(m.text()) && errs.push(m.text()));
  await p.goto(`http://localhost:${PORT}/index.html?nomenu${opts.mob ? '&mobfill=1' : ''}&world=mob${Date.now().toString(36)}`);
  await p.evaluate(() => {
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Test', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long' }, color: '#ffd23f' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 13 * 60, money: 900, hunger: 70, energy: 80, home: 'husvagn', fridge: {}, jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' } }));
  });
  await p.reload();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  await p.waitForTimeout(900);
  await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; window.SF.go('city'); });
  await p.waitForTimeout(1200);
  return { ctx, p };
}
const D = (p, fn, a) => p.evaluate(fn, a);
const modalText = (p) => D(p, () => (document.querySelector('#modal:not(.hidden)')?.innerText || '').replace(/\s+/g, ' '));
const stang = (p) => D(p, () => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
async function app(p, id) { await p.click('#hud-mobil'); await p.waitForTimeout(150); await p.click(`#mobilen [data-app="${id}"]`); await p.waitForTimeout(450); }

// ---- datorn ----
const { ctx, p } = await boot();
ok(await D(p, () => [...document.querySelectorAll('#hud button')].filter((b) => b.offsetParent).length === 0), 'raden överst: inga synliga knappar, bara mätarna');
ok(await D(p, () => { const r = document.querySelector('#hud-mobil')?.getBoundingClientRect(); return !!r && r.width > 40 && r.right > innerWidth - 40 && r.bottom > innerHeight - 40; }), 'mobilknappen syns nere till höger');
await p.click('#hud-mobil'); await p.waitForTimeout(250);
ok(await D(p, () => !document.querySelector('#mobilen').classList.contains('hidden') && document.querySelectorAll('#mobilen [data-app]:not([hidden])').length === 26 + (new Date().getMonth() === 11 ? 1 : 0)), 'mobilen öppnas med tjugosex appar (👥 Folk i stan sedan v0.204, 👶 Familj sedan s7, 💕 Dejter sedan v0.197) (🐾 Pet mode och 🧸 Dockskåp är egna appar sedan v0.193) – och 🎄 Julkalender i december (med Jobb, Hem, 🎁 Presenter, 🔍 Mysteriet, 🃏 Pixelkort, 🐾 djurNET, 📷 Kamera, 🖼️ Bilder, KBK, 💛 Vänner och 💬 SMS)');
ok(await D(p, () => /\d\d:\d\d/.test(document.querySelector('[data-mob="klocka"]').textContent) && /dag \d/.test(document.querySelector('[data-mob="dag"]').textContent)), 'mobilen visar klockan och dagen');
await p.keyboard.press('Escape'); await p.waitForTimeout(150);
ok(await D(p, () => document.querySelector('#mobilen').classList.contains('hidden')), 'Esc stänger mobilen');
// 📱 (val 19) mobilen glider: upp ur knappen när den öppnas, ner när den stängs – och är borta efter 0,15 s
const glid = await D(p, async () => {
  const m = document.querySelector('#mobilen'), cs = () => getComputedStyle(m);
  document.querySelector('#hud-mobil').click(); await new Promise((r) => setTimeout(r, 260));
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  const ner = { anim: cs().animationName, disp: cs().display };
  await new Promise((r) => setTimeout(r, 260));
  const borta = cs().display;
  document.querySelector('#hud-mobil').click();
  const upp = cs().animationName;
  await new Promise((r) => setTimeout(r, 260));
  const sen = cs().animationName;
  document.querySelector('#hud-mobil').click();
  await new Promise((r) => setTimeout(r, 260));
  return { ner, borta, upp, sen };
});
ok(glid.ner.anim === 'mob-ner' && glid.ner.disp !== 'none' && glid.borta === 'none', `mobilen glider ner när den stängs och är sedan borta (${JSON.stringify(glid.ner)} → ${glid.borta})`);
ok(glid.upp === 'mob-upp' && glid.sen === 'none', `mobilen glider upp när den öppnas (${glid.upp} → ${glid.sen})`);
await p.click('#hud-mobil'); await p.waitForTimeout(150);
await p.mouse.click(200, 300); await p.waitForTimeout(150);
ok(await D(p, () => document.querySelector('#mobilen').classList.contains('hidden')), 'ett tryck utanför stänger mobilen');

await app(p, 'karta');
ok(await D(p, () => !!document.querySelector('#modal:not(.hidden)') && document.querySelector('#mobilen').classList.contains('hidden')), 'Karta: kartan öppnas och mobilen stängs');
await stang(p);
await app(p, 'kompisar');
ok(!!(await modalText(p)), `Kompisar: kompisrutan öppnas (${(await modalText(p)).slice(0, 40)}…)`);
await stang(p);
await app(p, 'vanner');
ok(/inga vänner här än/.test(await modalText(p)), '💛 Vänner: appen öppnas och berättar hur man blir vänner (js/core/vannerapp.js)');
await stang(p);
await app(p, 'mal');
ok(/Livsmål|livsmål/.test(await modalText(p)), 'Livsmål: livsmålen öppnas');
await stang(p);
await app(p, 'vecka');
ok(!!(await modalText(p)), 'Veckan: veckorutan öppnas');
await stang(p);
await app(p, 'dagbok');
ok(!!(await modalText(p)), 'Dagboken: dagboken öppnas');
await stang(p);
await app(p, 'nyheter');
await p.waitForFunction(() => document.querySelector('#modal:not(.hidden) .news-tidning'), null, { timeout: 10000 }).catch(() => {});   // (nyheterna hämtas från nätet)
ok(/v\d+\.\d+/.test(await modalText(p)), 'Nyheter: nyheterna öppnas');
ok(await p.evaluate(() => !!document.querySelector('#modal .news-tidning')), 'Nyheter: 📰 Pixelposten öppnas härifrån (ingen egen app)');
await stang(p);
await app(p, 'installningar');
const meny = await D(p, () => ({ open: !!document.querySelector('#menu:not(.hidden)'), installn: !document.querySelector('.menu-settings')?.classList.contains('hidden'), ljud: !!document.querySelector('[data-sound]'), zoom: !!document.querySelector('[data-zoom]'), sprak: !!document.querySelector('[data-lang]') }));
ok(meny.open && meny.installn, 'Inställningar: spelmenyn med inställningarna utfällda');
ok(meny.ljud && meny.zoom && meny.sprak, 'inställningarna har ljud, zoom och språk');
await p.keyboard.press('Escape'); await p.waitForTimeout(200);   // (första Esc stänger inställningsrutan, andra pausmenyn – v0.193)
await p.keyboard.press('Escape'); await p.waitForTimeout(200);
await app(p, 'rost');
ok(!!(await modalText(p)), 'Röst: röstchattens ruta öppnas');
await stang(p);
await app(p, 'chatt');
ok(await D(p, () => { const i = document.querySelector('#chat input, .chat input, input[maxlength]'); return !!i && !!i.offsetParent; }), 'Chatt: chattfältet öppnas');
await p.keyboard.press('Escape'); await p.waitForTimeout(150);
// ny version → röd prick
await D(p, () => document.getElementById('hud-version')?.classList.add('ny'));
await p.waitForTimeout(600);
ok(await D(p, () => !document.querySelector('#hud-mobil .mob-badge.ny').classList.contains('hidden')), 'ny version: röd prick på mobilen');
await ctx.close();

// ---- telefonen i liggande läge ----
const M = await boot({ mob: true, vp: { width: 812, height: 375 } });
const k = await D(M.p, () => { const r = document.querySelector('#hud-mobil').getBoundingClientRect(); const s = window.visualViewport ? window.visualViewport.width / innerWidth : 1; return { w: r.width, pt: r.width * (812 / innerWidth) }; });
ok(k.pt >= 44, `telefonen: mobilknappen är ${Math.round(k.pt)} pt (minst 44)`);
await M.p.click('#hud-mobil'); await M.p.waitForTimeout(300);
const fit = await D(M.p, () => { const r = document.querySelector('#mobilen').getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), h: innerHeight, w: innerWidth }; });
ok(fit.top >= 0 && fit.bottom <= fit.h && fit.left >= 0, `telefonen: mobilen ryms på skärmen (${JSON.stringify(fit)})`);
// apprapporten 17 dec (val 6): sex kolumner (fem till 21 dec, då 💕 Dejter gjorde att man måste rulla), fast rad med Karta/Jobb/Hem, ⚙ i toppen, inget att rulla
const lay = await D(M.p, () => {
  const r = document.querySelector('#mobilen .mob-rull'), g = getComputedStyle(document.querySelector('#mobilen .mob-appar')).gridTemplateColumns.split(' ').length;
  const kug = document.querySelector('#mobilen .mob-topp [data-app="installningar"]')?.getBoundingClientRect();
  const docka = [...document.querySelectorAll('#mobilen .mob-docka [data-app]')].filter((b) => !b.hidden).map((b) => b.dataset.app);
  const sista = [...document.querySelectorAll('#mobilen .mob-appar [data-app]')].filter((b) => !b.hidden).pop().getBoundingClientRect();
  const dk = document.querySelector('#mobilen .mob-docka').getBoundingClientRect();
  return { rulla: r.scrollHeight - r.clientHeight, kol: g, kugPt: kug ? Math.min(kug.width, kug.height) * (812 / innerWidth) : 0, docka, sistaSyns: sista.bottom <= dk.top + 1, pil: document.querySelector('#mobilen .mob-mer').classList.contains('syns') };
});
ok(lay.kol === 6, `telefonen: apparna i sex kolumner (${lay.kol})`);
ok(lay.rulla <= 2 && lay.sistaSyns && !lay.pil, `telefonen: alla appar syns utan att rulla (${lay.rulla} px kvar, ▼ ${lay.pil ? 'syns' : 'dold'})`);
ok(lay.docka.join(',') === 'karta,jobb,hem', `telefonen: fast rad längst ner med Karta, Jobb och Hem (${lay.docka.join(', ')}; Butik bara i appen)`);
ok(lay.kugPt >= 44, `telefonen: ⚙ Inställningar i toppen, ${Math.round(lay.kugPt)} pt`);
await M.p.screenshot({ path: 'tools/out/mobilen-telefon.png' });
// 🐾 Pet mode och 🧸 Dockskåpet som egna appar – och tillbaka dit man var
const fore = await D(M.p, () => window.SF.sceneName);
await M.p.click('#mobilen [data-app="petmode"]'); await M.p.waitForTimeout(1500);
ok(await D(M.p, () => ['petmode', 'petaffar'].includes(window.SF.sceneName)), 'Pet mode-appen öppnar djuren');
await D(M.p, () => window.SF.leavePetmode?.()); await M.p.waitForTimeout(800);
const efter = await D(M.p, () => ({ sc: window.SF.sceneName, at: !!window.SF.attract, meny: !document.querySelector('#menu') || document.querySelector('#menu').classList.contains('hidden') }));
ok(efter.sc === fore && !efter.at && efter.meny, `ut ur Pet mode → tillbaka där man var (${fore} → ${efter.sc}), inte i menyn`);
await M.ctx.close();

ok(!errs.length, `inga fel${errs.length ? ' – ' + [...new Set(errs)].slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
