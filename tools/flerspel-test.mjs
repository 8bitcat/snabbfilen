// 🎮 FLER SPEL FRÅN 8BITCAT (js/core/flerspel.js, v0.188) – rutan från huvudmenyn:
//   • knappen finns i menyn (raden "Vem spelar?") och öppnar rutan med ikon, namn och en rad per app
//   • Pixelcity själv finns aldrig med; Pixelskolan bara på svenska
//   • varje länk går till App Store med kampanjkoden (pt=129555837, ct=pixelcity-flerspel, mt=8) och öppnas utanför
//     spelet (target=_blank – i appen lämnar Capacitor den till iOS, så App Store-appen öppnas)
//   • ikonerna ligger i spelet (assets/flerspel/), inte på nätet
//   • på engelska: butikens engelska namn och inga oöversatta texter
// Kör: node tools/flerspel-test.mjs   (servern på 8788, eller SMOKE_PORT)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const PIXELCITY = '6818844405';
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
const browser = await chromium.launch();
const errs = [];

async function kor(lang) {
  const c = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await c.route('https://apps.apple.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>App Store</p>' }));   // (inget riktigt nät)
  const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(`${lang}: ${e.message}`));
  p.on('response', (r) => { if (r.status() >= 400 && r.url().includes('/assets/')) errs.push(`${lang}: ${r.status()} ${r.url()}`); });
  await p.goto(`http://localhost:${PORT}/index.html?menu=1${lang === 'sv' ? '' : '&lang=' + lang}&world=fler${lang}${Date.now().toString(36)}`);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'av-f', name: 'Frida', look: {}, color: '#3a78d8' })); localStorage.setItem('snabbfilen_avatars', JSON.stringify([{ id: 'av-f', name: 'Frida', look: {}, color: '#3a78d8' }])); });
  await p.reload();
  await p.waitForFunction(() => !!window.SF?.game && !!document.querySelector('#menu:not(.hidden) [data-flerspel]'), null, { timeout: 30000 });
  ok(await p.evaluate(() => { const b = document.querySelector('[data-flerspel]'); const r = b.getBoundingClientRect(); return r.width > 0 && r.bottom <= innerHeight; }), `${lang}: knappen "Fler spel" syns i menyn`);
  await p.click('[data-flerspel]');
  await p.waitForSelector('.dlg-fler .fler-app', { timeout: 5000 });
  await p.waitForFunction(() => [...document.querySelectorAll('.fler-app img')].every((i) => i.complete), null, { timeout: 10000 });
  const r = await p.evaluate(() => ({
    titel: document.querySelector('.dlg-fler .dlg-head h2')?.textContent || '',
    appar: [...document.querySelectorAll('.fler-app')].map((a) => ({ id: a.dataset.app, href: a.getAttribute('href'), target: a.target, namn: a.querySelector('b')?.textContent || '', bild: a.querySelector('img')?.naturalWidth | 0, src: a.querySelector('img')?.getAttribute('src') || '' })),
    miss: [...(window.__i18nMiss || [])],
  }));
  const ids = r.appar.map((a) => a.id);
  const vantat = lang === 'sv' ? ['6839119728', '6840295031', '6841989640', '6821125548'] : ['6839119728', '6840295031', '6841989640'];
  ok(JSON.stringify(ids) === JSON.stringify(vantat), `${lang}: rutan "${r.titel.trim()}" visar ${ids.length} appar (${r.appar.map((a) => a.namn).join(', ')})`);
  ok(!ids.includes(PIXELCITY) && !r.appar.some((a) => a.href.includes(PIXELCITY)), `${lang}: Pixelcity själv finns inte med`);
  ok(r.appar.every((a) => a.href === `https://apps.apple.com/app/id${a.id}?pt=129555837&ct=pixelcity-flerspel&mt=8`), `${lang}: alla länkar har kampanjkoden ct=pixelcity-flerspel`);
  ok(r.appar.every((a) => a.target === '_blank'), `${lang}: länkarna öppnas utanför spelet (target=_blank)`);
  ok(r.appar.every((a) => a.bild === 128 && a.src.startsWith('assets/flerspel/')), `${lang}: ikonerna ligger i spelet och laddades`);
  if (lang === 'sv') ok(ids.includes('6821125548') && r.appar[0].namn === 'Mobilfabriken', 'sv: Pixelskolan finns med och Smartphone Empire heter Mobilfabriken');
  if (lang === 'en') {
    ok(r.appar.map((a) => a.namn).join('|') === 'Smartphone Empire|Imperium: Laws & Nations|Momiji: Learn Japanese', 'en: butikens engelska namn');
    const miss = r.miss.filter((m) => /spel|App Store|Mobilfabriken|Imperium|Momiji|hiragana|teknik|länder/i.test(m));
    ok(!miss.length, `en: inga oöversatta texter i rutan${miss.length ? ' – ' + miss.join(' | ') : ''}`);
  }
  // ett tryck öppnar App Store (en ny flik här – i appen App Store-appen)
  const [pop] = await Promise.all([c.waitForEvent('page', { timeout: 8000 }).catch(() => null), p.click('.fler-app[data-app="6840295031"]')]);
  ok(!!pop && /apps\.apple\.com\/app\/id6840295031\?.*ct=pixelcity-flerspel/.test(pop.url()), `${lang}: trycket på Imperium öppnar App Store (${pop?.url() || 'ingen ny flik'})`);
  ok(await p.evaluate(() => !!document.querySelector('.dlg-fler')), `${lang}: spelet ligger kvar med rutan öppen`);
  await p.click('.dlg-fler .dlg-foot .btn');
  ok(await p.evaluate(() => !document.querySelector('.dlg-fler') && !!document.querySelector('#menu:not(.hidden)')), `${lang}: Stäng → tillbaka i menyn`);
  if (lang === 'sv') await p.screenshot({ path: 'tools/out/flerspel-test.png' }).catch(() => {});
  await c.close();
}

await kor('sv');
await kor('en');
ok(!errs.length, `inga sidfel${errs.length ? ' – ' + errs.slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
