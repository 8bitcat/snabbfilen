// Prov för LAPPKÖN (js/core/ui.js, apprapporten 17 dec, Carls val 1 och 17) och knapparna hemma:
//   • tre lappar på en gång: bara en syns åt gången, och alla tre visas efter varandra
//   • en lapp som kommer av sig själv väntar medan en ruta är öppen och visas när rutan stängs
//   • en lapp som kommer medan någon pratar (holdToasts) väntar tills bubblan är läst
//   • ett svar på spelarens tryck syns direkt, även när en ruta är öppen
//   • samma lapp två gånger i rad visas en gång
//   • iPhone 844×390: 🛋️ Möblera och 🎉 Fest är minst 44 punkter höga, och Fest har text
// Kör: node tools/lappko-test.mjs   (servern på 8788, eller SMOKE_PORT / PORT)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const browser = await chromium.launch();
const errs = [];
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, screen: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => errs.push(e.message));
await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu&lappko&world=lapp${Date.now().toString(36)}`);
await p.evaluate(() => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Test', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 13 * 60, money: 900, hunger: 70, energy: 80, home: 'husvagn', fridge: {}, jobs: {}, earned: 0 }));
});
await p.reload();
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await p.waitForTimeout(1500);
const D = (fn, a) => p.evaluate(fn, a);
await D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); });
await D(async () => { window.__ui = await import('/js/core/ui.js'); window.__sett = []; new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => window.__sett.push(n.textContent)))).observe(document.querySelector('#toasts'), { childList: true }); });
// vänta tills kön är tom (lappar från starten)
const tom = async (ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const l = await D(() => window.__ui.lappLage()); if (!l.nu && !l.ko.length) return true; await p.waitForTimeout(200); } return false; };
ok(await tom(), 'kön är tom efter starten');
await D(() => { window.__sett = []; });

// tre lappar på en gång
await D(() => { const { toast } = window.__ui; toast('Lapp ett'); toast('Lapp två'); toast('Lapp tre'); toast('Lapp tre'); });
let maxSamtidigt = 0;
for (let i = 0; i < 40; i++) { maxSamtidigt = Math.max(maxSamtidigt, await D(() => document.querySelectorAll('#toasts .toast').length)); await p.waitForTimeout(150); }
ok(maxSamtidigt === 1, `en lapp åt gången (högst ${maxSamtidigt} samtidigt)`);
await tom();
const sett = await D(() => window.__sett);
ok(sett.slice(0, 3).join('|') === 'Lapp ett|Lapp två|Lapp tre' && sett.filter((s) => s === 'Lapp tre').length === 1, `alla tre visades i tur och ordning, och dubbletten en gång (${sett.join(' | ')})`);

// en ruta är öppen: lappen väntar
await D(() => { window.__sett = []; window.__ui.openModal('Provruta', '<p>Hej</p>', []); window.__ui.toast('Lapp under rutan'); });
await p.waitForTimeout(1200);
ok((await D(() => window.__sett.length)) === 0, 'lappen väntar medan rutan är öppen');
await D(() => window.__ui.closeModal());
await p.waitForTimeout(900);
ok((await D(() => window.__sett.join('|'))) === 'Lapp under rutan', 'lappen visas när rutan stängs');
await tom();

// en ruta öppnas medan en lapp syns: lappen läggs undan och kommer tillbaka efteråt
await D(() => { window.__sett = []; window.__ui.toast('Lapp före rutan'); });
await p.waitForTimeout(300);
await D(() => window.__ui.openModal('Provruta 2', '<p>Hej</p>', []));
await p.waitForTimeout(200);
ok((await D(() => document.querySelectorAll('#toasts .toast').length)) === 0, 'lappen ligger inte över rutan som öppnades');
await D(() => window.__ui.closeModal());
await p.waitForTimeout(900);
ok((await D(() => document.querySelector('#toasts .toast')?.textContent)) === 'Lapp före rutan', 'lappen kommer tillbaka när rutan stängs');
await tom();

// någon pratar: lappen väntar tills bubblan är läst
await D(() => { window.__sett = []; window.__ui.holdToasts(2); window.__ui.toast('Lapp efter pratet'); });
await p.waitForTimeout(1200);
ok((await D(() => window.__sett.length)) === 0, 'lappen väntar medan någon pratar');
await p.waitForTimeout(1500);
ok((await D(() => window.__sett.join('|'))) === 'Lapp efter pratet', 'lappen kommer när pratet är slut');
await tom();

// svar på ett tryck: syns direkt, även över en ruta
await D(() => { window.__sett = []; window.__ui.openModal('Provruta 3', '<button id="provknapp" class="btn">Tryck</button>', []); document.getElementById('provknapp').onclick = () => window.__ui.toast('Svar på trycket'); });
await p.tap('#provknapp');
await p.waitForTimeout(200);
ok((await D(() => window.__sett.join('|'))) === 'Svar på trycket', 'ett svar på spelarens tryck syns direkt, även över en ruta');
await D(() => window.__ui.closeModal());
await tom();

// knapparna hemma på telefonen
await D(() => window.SF.go('room'));
await p.waitForTimeout(1500);
const kn = await D(() => {
  const r = (id) => { const e = document.getElementById(id); if (!e || e.classList.contains('hidden')) return null; const b = e.getBoundingClientRect(); return { h: b.height, w: b.width, txt: e.textContent }; };
  return { k: 844 / innerWidth, decor: r('decor-btn'), fest: r('hud-fest'), djur: r('hud-djur') };
});
ok(!!kn.decor && kn.decor.h * kn.k >= 43.5, `🛋️ Möblera är minst 44 punkter hög (${kn.decor && (kn.decor.h * kn.k).toFixed(1)} pt)`);
ok(!!kn.fest && kn.fest.h * kn.k >= 43.5 && /Fest/.test(kn.fest.txt), `🎉 Fest har text och är minst 44 punkter hög (${kn.fest && (kn.fest.h * kn.k).toFixed(1)} pt, «${kn.fest?.txt}»)`);
ok(!!kn.djur && kn.djur.h * kn.k >= 43.5 && /Pet mode/.test(kn.djur.txt), `🐾 Pet mode finns hemma, minst 44 punkter (val 14: ${kn.djur && (kn.djur.h * kn.k).toFixed(1)} pt)`);
await p.screenshot({ path: 'tools/out/lappko-hemma.png' });
await D(() => document.getElementById('hud-djur').click()); await p.waitForTimeout(1500);
ok(await D(() => ['petmode', 'petaffar'].includes(window.SF.sceneName)), 'hemma: 🐾 Pet mode öppnar djuren');
await D(() => window.SF.leavePetmode?.()); await p.waitForTimeout(800);
ok(await D(() => window.SF.sceneName === 'room' && document.getElementById('hud-djur') && !document.getElementById('hud-djur').classList.contains('hidden')), 'ut ur Pet mode → hem igen');
await D(() => window.SF.go('city')); await p.waitForTimeout(800);
ok(await D(() => document.getElementById('hud-djur').classList.contains('hidden')), 'i stan syns inte 🐾-knappen (den finns i mobilen)');

ok(!errs.length, `inga fel i konsolen${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
