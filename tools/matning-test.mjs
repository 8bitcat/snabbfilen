// 📊 Mätningen av djuren och figurskaparen (apprapporten p1 «Mät butiken och köpen», js/core/matning.js).
// Spelet körs med ?stats8=1 (statistiken på lokalt) och navigator.webdriver = false, och alla anrop till
// stats.8bitcat.io stoppas här (route.abort), så att händelserna ligger kvar i kön stats8:pixelcity:ko och kan läsas.
// Inget skickas till den riktiga servern. Vi går igenom spelet som en spelare och kollar att varje steg ger rätt händelse:
//   figur_steg      steg1 (Namn), steg2 (Utseende), steg3 (Kläder), klar (Spela!) – en gång var, också när man går tillbaka
//   petmode_oppnad  hem (🐾 hemma), mobil (appen i mobilen), lank (pixelcity://petmode), meny (huvudmenyn)
//   djur_adopterat  petaffar:hamster (Pet modes djuraffär), djuraffar:hund (stadens), djurhem:<art>, djurnet:<art>
//   … och att namn och plats går igenom serverns regler (a–z 0–9 _ : . -, plats högst 40 tecken).
// Två körningar: datorn på svenska (1280×720) och telefonen på tyska (812×375, isMobile, ?mobfill=1&lang=de).
// Butiken och köpen (butik_oppnad med plats, kop med sku) provas i tools/stats8-kop-test.mjs.
//   node tools/matning-test.mjs   (SMOKE_PORT=8946)
import { createRequire } from 'module';
import { mkdirSync } from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8946;
const UT = process.env.UT || 'tools/out/matning';
mkdirSync(UT, { recursive: true });
let fel = 0;
const ok = (v, t) => { console.log((v ? 'ok: ' : 'FEL: ') + t); if (!v) fel++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const NAMN_RE = /^[a-z0-9_:.-]{1,40}$/, PLATS_RE = /^[a-z0-9_:.-]{1,40}$/;   // (stats-server/src/index.js)
const browser = await chromium.launch();

async function kor({ namn, lang, mob }) {
  console.log(`\n--- ${namn} ---`);
  const vp = mob ? { width: 812, height: 375 } : { width: 1280, height: 720 };
  const ctx = await browser.newContext({ viewport: vp, ...(mob ? { screen: vp, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : {}) });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.setDefaultTimeout(90000);
  let skickat = 0;
  await ctx.route('https://stats.8bitcat.io/**', (r) => { skickat++; return r.abort(); });   // aldrig till den riktiga servern
  await p.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); });
  const url = `http://127.0.0.1:${PORT}/index.html?nomenu&stats8=1&lang=${lang}${mob ? '&mobfill=1' : ''}&world=mt${namn}${Date.now().toString(36)}`;
  await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.evaluate(() => localStorage.clear());
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
  const D = (fn, a) => p.evaluate(fn, a);
  const ko = () => D(() => { try { return JSON.parse(localStorage.getItem('stats8:pixelcity:ko') || '[]'); } catch { return []; } });
  const av = async (n) => (await ko()).filter((e) => (typeof e === 'string' ? e : e.n) === n).map((e) => e.plats || '');
  const scen = (namnen) => p.waitForFunction((L) => L.includes(window.SF?.sceneName) && !!window.SF.scene, namnen, { timeout: 90000 });
  const stang = () => D(() => { const m = document.querySelector('#modal'); if (m) { m.classList.add('hidden'); m.innerHTML = ''; } });

  // ---- 1. figurskaparen: en ny spelare ----
  // (sedan startvalet, apprapporten s1, får en riktig ny spelare först välja «Ett eget liv» eller «Ett husdjur»)
  await p.waitForFunction(() => !!document.querySelector('.dlg-steg, #modal:not(.hidden) .sv-val'), null, { timeout: 90000 });
  if (await D(() => !!document.querySelector('#modal:not(.hidden) .sv-liv'))) await p.click('#modal .sv-liv');
  await p.waitForFunction(() => !!document.querySelector('.dlg-steg'), null, { timeout: 90000 });
  await sleep(500);
  ok((await av('figur_steg')).join() === 'steg1', `figurskaparen öppnas: figur_steg steg1 (${(await av('figur_steg')).join()})`);
  await p.click('[data-b="nasta"]'); await sleep(250);
  await p.click('.fs-del3[data-d="klader"]'); await sleep(250);
  if (mob) await p.screenshot({ path: `${UT}/${namn}-figur.png` });
  await p.click('.fs-del3[data-d="namn"]'); await sleep(250);      // tillbaka – räknas inte igen
  await p.click('.fs-del3[data-d="utseende"]'); await sleep(250);
  ok((await av('figur_steg')).join() === 'steg1,steg2,steg3', `Nästa och Kläder: steg2 och steg3, och inget dubbelt när man går tillbaka (${(await av('figur_steg')).join()})`);
  if (!mob) await p.screenshot({ path: `${UT}/${namn}-figur.png` });
  await p.click('[data-b="spela"]'); await sleep(400);
  ok((await av('figur_steg')).join() === 'steg1,steg2,steg3,klar', `Spela! ger klar (${(await av('figur_steg')).join()})`);

  // ---- ett spel som kommit en bit (kön i stats8 står kvar över omladdningen) ----
  await D(() => {
    localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Mätis', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long' }, color: '#ffd23f' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 6, min: 11 * 60, money: 20000, hunger: 90, energy: 90, home: 'lagenhet', fridge: {}, jobs: {}, earned: 0, presenter: { dag: '2999-01-01-k', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } }));
    localStorage.removeItem('snabbfilen_pets1');
  });
  await p.reload({ waitUntil: 'domcontentloaded', timeout: 90000 });
  await p.waitForFunction(() => !!window.SF?.game && !!window.SF.scene, null, { timeout: 90000 });
  await sleep(1200); await stang();
  await D(() => window.SF.go('room')); await scen(['room']); await sleep(600); await stang();

  // ---- 2. 🐾 hemma → Pet mode (inget djur än: djuraffären) → adoptera en hamster ----
  const hemSyns = await D(() => !document.getElementById('hud-djur')?.classList.contains('hidden'));
  ok(hemSyns, 'knappen 🐾 Pet mode syns hemma');
  await D(() => document.getElementById('hud-djur').click());
  await scen(['petaffar']); await sleep(700);
  ok((await av('petmode_oppnad')).join() === 'hem', `🐾 hemma: petmode_oppnad hem (${(await av('petmode_oppnad')).join()})`);
  await D(() => window.SF.scene._debug.tryckArt('hamster')); await sleep(300);
  await p.fill('#modal [data-namn]', 'Nöt');
  if (!mob) await p.screenshot({ path: `${UT}/${namn}-adoptera.png` });
  await p.click('#modal .dlg-foot .btn-go'); await sleep(400);
  if (mob) await p.screenshot({ path: `${UT}/${namn}-adoptera.png` });
  ok((await av('djur_adopterat')).join() === 'petaffar:hamster', `adoptera i Pet modes djuraffär: djur_adopterat petaffar:hamster (${(await av('djur_adopterat')).join()})`);
  await stang(); await D(() => window.SF.leavePetmode()); await scen(['room']); await sleep(500); await stang();

  // ---- 3. mobilen → Pet mode ----
  await D(() => document.querySelector('#hud-mobil').click()); await sleep(300);
  await p.click('#mobilen [data-app="petmode"]');
  await scen(['petmode', 'petaffar']); await sleep(600);
  ok((await av('petmode_oppnad')).join() === 'hem,mobil', `appen i mobilen: petmode_oppnad mobil (${(await av('petmode_oppnad')).join()})`);
  await stang(); await D(() => window.SF.leavePetmode()); await scen(['room']); await sleep(500); await stang();

  // ---- 4. pixelcity://petmode (App Store-händelsen) ----
  await D(async () => (await import('/js/core/djuplank.js')).djuplankOppna(window.SF, 'pixelcity://petmode'));
  await scen(['petmode', 'petaffar']); await sleep(600);
  ok((await av('petmode_oppnad')).join() === 'hem,mobil,lank', `länken: petmode_oppnad lank (${(await av('petmode_oppnad')).join()})`);
  await stang(); await D(() => window.SF.leavePetmode()); await scen(['room']); await sleep(400); await stang();

  // ---- 5. stadens djuraffär: en corgi ----
  await D(() => window.SF.go('djur')); await scen(['djur']); await sleep(500); await stang();
  await D(() => window.SF.scene._debug.open('hund-corgi')); await sleep(400);
  await p.click('#modal .dlg-foot .btn-go'); await sleep(400);
  await stang();
  // ---- 6. djurhemmet: veckans första djur ----
  await D(() => window.SF.go('djurhem')); await scen(['djurhem']); await sleep(500); await stang();
  const dh = await D(() => { const d = window.SF.scene._debug.djur()[0]; window.SF.scene._debug.visa(d.id); return d; }); await sleep(400);
  await p.click('#modal .dlg-foot .btn-go'); await sleep(400);
  await stang();
  // ---- 7. djurNET: ett djur från uppfödarna ----
  await D(async () => (await import('/js/core/djurnetapp.js')).openDjurnet(window.SF, 'kop')); await sleep(500);
  const dnArt = await D(() => { const b = document.querySelector('#modal [data-kop]:not([disabled])'); b?.click(); return !!b; }); await sleep(400);
  await stang();
  const adopt = await av('djur_adopterat');
  const djur = await D(() => JSON.parse(localStorage.getItem('snabbfilen_pets1') || '{}').pets?.map((q) => q.species) || []);
  ok(adopt[1] === 'djuraffar:hund', `stadens djuraffär: djur_adopterat djuraffar:hund (${adopt[1]})`);
  ok(adopt[2] === 'djurhem:' + dh.species, `djurhemmet: djur_adopterat djurhem:${dh.species} (${adopt[2]})`);
  ok(dnArt && adopt[3] === 'djurnet:' + djur[2], `djurNET: djur_adopterat djurnet:${djur[2]} (${adopt[3]})`);
  ok(adopt.length === 4, `fyra adoptioner, fyra händelser (${adopt.join(', ')})`);

  // ---- 8. huvudmenyn → Pet mode ----
  await D(() => window.SF.go('room')); await scen(['room']); await sleep(400); await stang();
  await D(async () => (await import('/js/core/menu.js')).openMenu(window.SF)); await sleep(500);
  await p.waitForFunction(() => !!document.querySelector('#menu [data-petmode]'), null, { timeout: 30000 });
  if (mob) await p.screenshot({ path: `${UT}/${namn}-meny.png` });
  await p.click('#menu [data-petmode]');
  await scen(['petmode', 'petaffar']); await sleep(600);
  ok((await av('petmode_oppnad')).join() === 'hem,mobil,lank,meny', `huvudmenyn: petmode_oppnad meny (${(await av('petmode_oppnad')).join()})`);

  // ---- serverns regler ----
  const alla = (await ko()).filter((e) => typeof e === 'object' && ['figur_steg', 'petmode_oppnad', 'djur_adopterat'].includes(e.n));
  ok(alla.length === 4 + 4 + 4 && alla.every((e) => NAMN_RE.test(e.n) && PLATS_RE.test(e.plats) && typeof e.t === 'number'),
    `${alla.length} nya händelser, alla med namn och plats som stats.8bitcat.io tar emot`);
  ok(skickat > 0, `spelet försökte skicka till stats.8bitcat.io (${skickat} gånger, stoppat här)`);
  ok(!errs.length, 'inga fel i sidan' + (errs.length ? ': ' + errs.join(' | ') : ''));
  // ett kvitto över händelserna, som bild
  await p.setContent(`<!doctype html><meta charset="utf-8"><body style="font:15px monospace;background:#17151a;color:#fff8ec;padding:16px">
    <h3 style="margin:0 0 8px">📊 stats8-kön (${namn}, ?lang=${lang}) – händelserna från apprapporten p1</h3>
    <table style="border-collapse:collapse">${alla.map((e) => `<tr><td style="padding:2px 14px 2px 0;color:#ffd23f">${e.n}</td><td style="padding:2px 14px 2px 0">${e.plats}</td><td style="color:#9a8f86">${new Date(e.t).toISOString().slice(11, 19)}</td></tr>`).join('')}</table></body>`);
  await p.screenshot({ path: `${UT}/${namn}-handelser.png` });
  await ctx.close();
}

await kor({ namn: 'dator', lang: 'sv', mob: false });
await kor({ namn: 'telefon', lang: 'de', mob: true });
await browser.close();
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT');
process.exit(fel ? 1 : 0);
