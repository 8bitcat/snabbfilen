// Prov för TONINGEN mellan scenerna (js/main.js toning, apprapporten 17 dec, Carls val 18):
//   • byter man scen tonar den nya fram ur mörkret (#toning, 0,26 s) – och lagret tar aldrig emot tryck
//   • samma scen igen (t.ex. staden → staden) tonar inte
//   • testrobotarna utan ?toning får inget lager (äldre prov tar bilder direkt efter ett scenbyte)
// Kör: node tools/toning-test.mjs   (servern på 8788, eller SMOKE_PORT / PORT)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const browser = await chromium.launch();
const errs = [];
async function boot(q) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 700 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${PORT}/index.html?nomenu${q}&world=ton${Date.now().toString(36)}`);
  await p.evaluate(() => {
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Test', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long' }, color: '#ffd23f' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 13 * 60, money: 900, hunger: 70, energy: 80, home: 'husvagn', fridge: {}, jobs: {}, earned: 0, mal: { rik: 'latt', lycka: 'latt', utb: 'latt', karr: 'latt' } }));
  });
  await p.reload();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  await p.waitForTimeout(1200);
  await p.evaluate(() => document.querySelector('#modal:not(.hidden) .dlg-foot .btn')?.click());
  return { ctx, p };
}
{
  const { ctx, p } = await boot('&toning');
  const fran = await p.evaluate(() => window.SF.sceneName);
  const nu = await p.evaluate(() => { window.SF.go(window.SF.sceneName === 'city' ? 'room' : 'city'); const e = document.querySelector('#toning'); return e ? { op: +getComputedStyle(e).opacity, anim: getComputedStyle(e).animationName, pe: getComputedStyle(e).pointerEvents } : null; });
  ok(!!nu && nu.anim === 'toning' && nu.op > 0.5 && nu.pe === 'none', `scenbyte (${fran} →): den nya scenen tonar fram ur mörkret (${JSON.stringify(nu)})`);
  // (första bildrutan i en ny scen kan ta en stund i den långsamma testwebbläsaren – därför väntar vi på att den är borta)
  const borta = await p.waitForFunction(() => +getComputedStyle(document.querySelector('#toning')).opacity === 0 && !document.querySelector('#toning').getAnimations().length, null, { timeout: 4000 }).then(() => true, () => false);
  ok(borta, 'toningen tonar ut helt och lämnar inget kvar');
  const samma = await p.evaluate(() => { window.SF.go(window.SF.sceneName); return document.querySelector('#toning').getAnimations().length; });
  ok(samma === 0, `samma scen igen tonar inte (${samma} animationer)`);
  await ctx.close();
}
{
  const { ctx, p } = await boot('');
  const r = await p.evaluate(() => { window.SF.go(window.SF.sceneName === 'city' ? 'room' : 'city'); return !!document.querySelector('#toning'); });
  ok(!r, 'testrobotarna utan ?toning får inget toningslager');
  await ctx.close();
}
ok(!errs.length, `inga fel${errs.length ? ' – ' + [...new Set(errs)].slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
