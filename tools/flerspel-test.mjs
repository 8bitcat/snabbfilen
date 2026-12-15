// 🎮 FLER SPEL FRÅN 8BITCAT (js/core/flerspel.js + js/core/flerspel8.js, v0.188/v0.191) – rutan från huvudmenyn:
//   • knappen finns i menyn (raden "Vem spelar?") och öppnar rutan med ikon, namn och en rad per spel
//   • listan kommer från https://appar.8bitcat.io/flerspel?app=pixelcity&utan=io.eightbitcat.pixelcity (här låtsad)
//     med Apples ikoner och länkar; Pixelcity själv finns aldrig med
//   • utan nät (och utan sparad lista): reservlistan med ikonerna som ligger i spelet (assets/flerspel/), Pixelskolan
//     bara på svenska, kampanjkoden ct=pixelcity-flerspel, butikens engelska namn och inga oöversatta texter
//   • länkarna öppnas utanför spelet (target=_blank – i appen lämnar Capacitor dem till iOS, så App Store-appen öppnas)
//   • 📨 DELA: "Tipsa en kompis" (👥) och Pet mode-inbjudan delar Pixelcitys App Store-länk
//     https://apps.apple.com/app/id6818844405 – aldrig 8bitcat.github.io; utan navigator.share kopieras texten + länken
// Kör: node tools/flerspel-test.mjs   (servern på 8788, eller SMOKE_PORT)
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const PIXELCITY = '6818844405', BUNDLE = 'io.eightbitcat.pixelcity';
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
const browser = await chromium.launch();
const errs = [];
// en 1×1-bild som Apples ikon (mzstatic)
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
const NATLISTA = (land) => ({ t: new Date().toISOString(), land, appar: [
  { id: '6846888788', bundle: 'io.eightbitcat.kitebelltower', namn: 'Kitebell Tower', genre: 'Casual', ikon: 'https://is1-ssl.mzstatic.com/image/thumb/a/512x512bb.jpg', url: `https://apps.apple.com/${land}/app/id6846888788?pt=129555837&ct=pixelcity-flerspel&mt=8` },
  { id: '6839119728', bundle: 'io.eightbitcat.mobilfabriken', namn: 'Smartphone Empire', genre: 'Simulation', ikon: 'https://is1-ssl.mzstatic.com/image/thumb/b/512x512bb.jpg', url: `https://apps.apple.com/${land}/app/id6839119728?pt=129555837&ct=pixelcity-flerspel&mt=8` },
  { id: '6846673422', bundle: 'io.eightbitcat.pixelpizza', namn: 'Pizzeria Tycoon: Pixel Pizza', genre: 'Casual', ikon: 'https://is1-ssl.mzstatic.com/image/thumb/c/512x512bb.jpg', url: `https://apps.apple.com/${land}/app/id6846673422?pt=129555837&ct=pixelcity-flerspel&mt=8` },
] });

async function sida(lang, { natet }) {
  const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, locale: lang === 'sv' ? 'sv-SE' : 'en-US' });
  const fragor = [];
  await c.route('https://apps.apple.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>App Store</p>' }));   // (inget riktigt nät)
  await c.route('https://*.mzstatic.com/**', (r) => (natet ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort()));
  await c.route('https://appar.8bitcat.io/**', (r) => {
    fragor.push(r.request().url());
    if (!natet) return r.abort();
    const u = new URL(r.request().url());
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(NATLISTA(u.searchParams.get('land'))) });
  });
  const p = await c.newPage();
  p.on('pageerror', (e) => errs.push(`${lang}: ${e.message}`));
  p.on('response', (r) => { if (r.status() >= 400 && r.url().includes('/assets/')) errs.push(`${lang}: ${r.status()} ${r.url()}`); });
  await p.goto(`http://localhost:${PORT}/index.html?menu=1${lang === 'sv' ? '' : '&lang=' + lang}&world=fler${lang}${Date.now().toString(36)}`, { waitUntil: 'domcontentloaded' });
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'av-f', name: 'Frida', look: {}, color: '#3a78d8' })); localStorage.setItem('snabbfilen_avatars', JSON.stringify([{ id: 'av-f', name: 'Frida', look: {}, color: '#3a78d8' }])); });
  await p.reload({ waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => !!window.SF?.game && !!window.flerspel8 && !!document.querySelector('#menu:not(.hidden) [data-flerspel]'), null, { timeout: 30000 });
  return { c, p, fragor };
}

async function oppnaRutan(p) {
  await p.click('[data-flerspel]');
  await p.waitForSelector('.dlg-fler .fler-app', { timeout: 8000 });
  await p.waitForFunction(() => [...document.querySelectorAll('.fler-app img')].every((i) => i.complete), null, { timeout: 10000 });
  return p.evaluate(() => ({
    titel: document.querySelector('.dlg-fler .dlg-head h2')?.textContent || '',
    appar: [...document.querySelectorAll('.fler-app')].map((a) => ({ id: a.dataset.app, href: a.getAttribute('href'), target: a.target, namn: a.querySelector('b')?.textContent || '', bild: a.querySelector('img')?.naturalWidth | 0, src: a.querySelector('img')?.getAttribute('src') || '' })),
    miss: [...(window.__i18nMiss || [])],
  }));
}

// ---- 1. med nät: listan från appar.8bitcat.io
{
  const { c, p, fragor } = await sida('sv', { natet: true });
  ok(await p.evaluate(() => { const b = document.querySelector('[data-flerspel]'); const r = b.getBoundingClientRect(); return r.width > 0 && r.bottom <= innerHeight; }), 'sv: knappen "Fler spel" syns i menyn');
  const r = await oppnaRutan(p);
  const q = fragor.length ? new URL(fragor[0]) : null;
  ok(q && q.pathname === '/flerspel' && q.searchParams.get('app') === 'pixelcity' && q.searchParams.get('utan') === BUNDLE, `listan hämtas från appar.8bitcat.io/flerspel utan Pixelcity själv (${fragor[0] || 'ingen fråga'})`);
  ok(JSON.stringify(r.appar.map((a) => a.id)) === JSON.stringify(['6846888788', '6839119728', '6846673422']), `rutan "${r.titel.trim()}" visar listan från nätet (${r.appar.map((a) => a.namn).join(', ')})`);
  ok(r.appar.every((a) => a.src.includes('mzstatic.com') && a.bild > 0), 'Apples ikoner (mzstatic) visas');
  ok(r.appar.every((a) => /^https:\/\/apps\.apple\.com\/se\/app\/id\d+\?.*ct=pixelcity-flerspel/.test(a.href) && a.target === '_blank'), 'länkarna går till App Store (se) med kampanjkoden och öppnas utanför spelet');
  ok(r.appar.find((a) => a.id === '6839119728')?.namn === 'Smartphone Empire', 'namnet är butikens (från listan)');
  ok(!r.appar.some((a) => a.id === PIXELCITY), 'Pixelcity själv finns inte med');
  const [pop] = await Promise.all([c.waitForEvent('page', { timeout: 8000 }).catch(() => null), p.click('.fler-app[data-app="6846673422"]')]);
  ok(!!pop && /apps\.apple\.com\/se\/app\/id6846673422\?.*ct=pixelcity-flerspel/.test(pop.url()), `trycket på Pizzeria Tycoon öppnar App Store (${pop?.url() || 'ingen ny flik'})`);
  await p.screenshot({ path: 'tools/out/flerspel-test.png' }).catch(() => {});
  await p.click('.dlg-fler .dlg-foot .btn');
  ok(await p.evaluate(() => !document.querySelector('.dlg-fler') && !!document.querySelector('#menu:not(.hidden)')), 'Stäng → tillbaka i menyn');
  // sparad i 12 h: andra gången frågas inte nätet
  const fore = fragor.length;
  await oppnaRutan(p);
  ok(fragor.length === fore, 'andra gången används den sparade listan (ingen ny fråga)');
  await p.click('.dlg-fler .dlg-foot .btn');

  // ---- 📨 dela: Tipsa en kompis + Pet mode-texten, med navigator.share
  const delat = await p.evaluate(async () => {
    const ut = [];
    Object.defineProperty(navigator, 'share', { configurable: true, value: async (d) => { ut.push(d); } });
    const m = await import('/js/core/flerspel.js');
    const r = await m.delaPixelcity('Spela Pixelcity med mig!');
    return { r, ut };
  });
  ok(delat.r === 'delad' && delat.ut[0]?.url === `https://apps.apple.com/app/id${PIXELCITY}` && !/github\.io|8bitcat\.io/.test(JSON.stringify(delat.ut)), `delningen ger App Store-länken (${delat.ut[0]?.url})`);
  await c.close();
}

// ---- 2. utan nät: reservlistan (sv och en)
for (const lang of ['sv', 'en']) {
  const { c, p } = await sida(lang, { natet: false });
  const r = await oppnaRutan(p);
  const ids = r.appar.map((a) => a.id);
  const vantat = lang === 'sv' ? ['6839119728', '6840295031', '6841989640', '6821125548'] : ['6839119728', '6840295031', '6841989640'];
  ok(JSON.stringify(ids) === JSON.stringify(vantat), `${lang} utan nät: reservlistan (${r.appar.map((a) => a.namn).join(', ')})`);
  ok(r.appar.every((a) => a.href === `https://apps.apple.com/app/id${a.id}?pt=129555837&ct=pixelcity-flerspel&mt=8` && a.target === '_blank'), `${lang} utan nät: länkarna har kampanjkoden`);
  ok(r.appar.every((a) => a.bild === 128 && a.src.startsWith('assets/flerspel/')), `${lang} utan nät: ikonerna ligger i spelet och laddades`);
  if (lang === 'sv') ok(r.appar[0].namn === 'Mobilfabriken', 'sv: Smartphone Empire heter Mobilfabriken');
  if (lang === 'en') {
    ok(r.appar.map((a) => a.namn).join('|') === 'Smartphone Empire|Imperium: Laws & Nations|Momiji: Learn Japanese', 'en: butikens engelska namn');
    await p.click('.dlg-fler .dlg-foot .btn');
    // utan navigator.share: texten och länken kopieras
    const kop = await p.evaluate(async () => {
      let kopierat = '';
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => { kopierat = t; } } });
      const m = await import('/js/core/flerspel.js');
      return { r: await m.delaPixelcity('Play Pixelcity with me!'), kopierat };
    });
    ok(kop.r === 'kopierad' && kop.kopierat === `Play Pixelcity with me! https://apps.apple.com/app/id${PIXELCITY}`, `utan delningsruta kopieras text + App Store-länken ("${kop.kopierat}")`);
    const miss = r.miss.filter((m) => /spel|App Store|Mobilfabriken|Imperium|Momiji|hiragana|teknik|länder/i.test(m));
    ok(!miss.length, `en: inga oöversatta texter i rutan${miss.length ? ' – ' + miss.join(' | ') : ''}`);
  }
  await c.close();
}

// ---- 3. koden: inget i spelet delar en webbsida i stället för App Store
const kallor = ['js/pets/petmode-dela.js', 'js/main.js', 'js/core/flerspel.js'].map((f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')).join('\n');
ok(!/navigator\.share\s*\(|sms:\?/.test(kallor.replace(/\/\/.*$/gm, '')), 'all delning går via flerspel8.dela (ingen egen navigator.share/sms:)');
const lf = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');   // (git på Windows kan checka ut med CRLF)
ok(lf(new URL('../js/core/flerspel8.js', import.meta.url)) === lf('D:/GamesProjects/appar-8bitcat/klient/flerspel8.js'), 'js/core/flerspel8.js är oförändrad från appar-8bitcat/klient');

ok(!errs.length, `inga sidfel${errs.length ? ' – ' + errs.slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
