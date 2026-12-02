// Bilder till App Store-händelsen "Pet mode" (app/tools/asc-event.mjs petmode): eventkortet 1920×1080 (kort.jpg) och
// detaljsidan 1080×1920 (sida.jpg, mitten av samma scen) för varje språk – texten i spelet följer språket.
// Scenen: hemma hos djuren med lekplatsen. Katten gungar, hunden är rädd för rutschkanan och blir peppad, kaninen
// och hamstern vid dumplingarna, och tåget går bakom.
//   node app/tools/event-snap-djur.mjs [locale,locale…]     → app/store/event/petmode/<locale>/kort.jpg + sida.jpg
//   (servern: SMOKE_PORT, standard 8788)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || 8788;
const SPRAK = { sv: 'sv', 'en-US': 'en', 'es-ES': 'es', 'de-DE': 'de', 'fr-FR': 'fr', pl: 'pl', it: 'it', 'pt-PT': 'pt', 'pt-BR': 'pt', 'nl-NL': 'nl', no: 'nb', da: 'da', id: 'id', tr: 'tr', vi: 'vi' };
const valda = (process.argv[2] || Object.keys(SPRAK).join(',')).split(',');
const UT = path.resolve('app/store/event', 'petmode');
const browser = await chromium.launch();
for (const locale of valda) {
  const lang = SPRAK[locale];
  const p = await browser.newPage({ viewport: { width: 768, height: 432 }, deviceScaleFactor: 5 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/index.html?menu&lang=${lang}&world=ev${Date.now().toString(36)}`);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'a', name: 'Alva', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'long', shirt: '#e8607a', pants: '#4a6ab0', shoes: '#f4f4f4' } })); });
  await p.reload();
  await p.waitForFunction(() => !!document.querySelector('#menu [data-petmode]'), null, { timeout: 30000 });
  await p.evaluate(async () => {
    document.querySelector('#menu')?.classList.add('hidden'); window.SF.attract = false;
    const L = await import('/js/pets/petmode-lager.js');
    const S = L.pmStore(); S.hjartan = 900; S.sett = { intro: 1, radd: 1, morr: 1, ihop: 1 }; S.streak = { n: 6, dag: 0, bast: 6 };
    for (const [species, breed, namn] of [['katt', 'rodkatt', 'Sigge'], ['hund', 'corgi', 'Bella'], ['kanin', 'vadur', 'Pyret'], ['hamster', 'guld', 'Nöt']]) L.pmAdoptera({ species, breed, sex: 'hona', namn });
    for (const q of S.djur) { q.stage = 'vuxen'; for (const b of Object.keys(q.behov)) q.behov[b] = 92; delete q.kar; }
    S.rum = [];
    window.SF.go('petmode');
  });
  await p.waitForFunction(() => window.SF?.sceneName === 'petmode' && !!window.SF.scene?._debug, null, { timeout: 15000 });
  await p.waitForTimeout(400);
  // Scenen (logiska punkter, 384×216): gungan och rutschkanan i mitten (syns även på den stående bilden), karusellen
  // till vänster, fontänen och kojan till höger. Kortet är utsnittet x 84–300, y 86–207; nederkanten täcks av Apples text.
  await p.evaluate(() => {
    const d = window.SF.scene._debug, S = d.store(), [katt, hund, kanin, hamster] = S.djur;
    const gunga = d.stall('gungstallning', 170, 150), rutsch = d.stall('lekrutsch', 226, 178);
    d.stall('lekkarusell', 112, 148); d.stall('tvattfontan', 274, 140); d.stall('lekstuga', 278, 190);
    d.stall('sq_dumpling_rosa', 142, 198); d.stall('sq_glitter_guld', 158, 202); d.stall('sq_nalle_mellan', 262, 204);
    d.stall('vaxt_palm', 92, 122); d.stall('tavla_tass', 150, 78); d.stall('fonster', 232, 82); d.stall('girlang', 192, 58);
    katt.kan = { gunga: 5 }; hund.kan = { rutsch: 5 };
    for (let i = 0; i < 40; i++) d.blirVanner(kanin.id, hamster.id, 'ihop');
    d.cam(0); d.rent(true); window.__ev = { gunga: gunga.u, rutsch: rutsch.u };
    for (const s of ['#toasts', '#hud', '#hud-mobil']) document.querySelectorAll(s).forEach((e) => { e.style.visibility = 'hidden'; });
  });
  await p.waitForTimeout(800);
  // Djuren ställs på plats precis före bilden, annars hinner de gå sin väg: först kompisbubblan, sedan gungan och
  // rutschkanan, och sist kaninen och hamstern en gång till när hjärtat från bubblan har flugit bort.
  const PLATS = [[179, 192], [198, 194]];
  const stall = ([pl, frys]) => {
    const d = window.SF.scene._debug, [, , kanin, hamster] = d.store().djur;
    [kanin.x, kanin.y] = pl[0]; [hamster.x, hamster.y] = pl[1]; d.stilla(kanin.id, 'right'); d.stilla(hamster.id, 'left');
    if (frys) { d.tid(10.02); d.frys(true); }   // (tiden låses: squishysarna runda, och inget rör sig medan bilden tas)
  };
  await p.evaluate(stall, [PLATS, false]);
  await p.evaluate(() => {
    const d = window.SF.scene._debug, [katt, hund, kanin, hamster] = d.store().djur;
    for (let i = 0; i < 40 && !(d.rt(kanin.id)?.bub?.t > 1.5); i++) d.mote(kanin.id, hamster.id);
    d.lat(katt.id, 'leka', window.__ev.gunga); d.lat(hund.id, 'leka', window.__ev.rutsch); d.jagTill(142, 158, 'right');
  });
  await p.waitForTimeout(1350);
  await p.evaluate(stall, [PLATS, true]);
  await p.waitForTimeout(120);
  const box = await p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].map((e) => e.getBoundingClientRect()).filter((r) => r.width > 200).sort((a, b) => b.width * b.height - a.width * a.height)[0]; return { x: c.left, y: c.top, width: c.width, height: c.height }; });
  const dir = path.join(UT, locale);
  fs.mkdirSync(dir, { recursive: true });
  const rå = path.join(dir, 'scen.png');
  await p.screenshot({ path: rå, clip: box });
  const data = fs.readFileSync(rå).toString('base64');
  const q = await browser.newPage();
  // [fil, bredd, höjd, utsnittet i logiska punkter: x, y, w, h]
  for (const [fil, W, H, ux, uy, uw, uh] of [['kort.jpg', 1920, 1080, 84, 86, 216, 121.5], ['sida.jpg', 1080, 1920, 131.25, 0, 121.5, 216]]) {
    const url = await q.evaluate(async ([b64, W, H, ux, uy, uw, uh]) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), k = img.width / 384;
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(img, ux * k, uy * k, uw * k, uh * k, 0, 0, W, H);
      return c.toDataURL('image/jpeg', 0.93);
    }, [data, W, H, ux, uy, uw, uh]);
    fs.writeFileSync(path.join(dir, fil), Buffer.from(url.split(',')[1], 'base64'));
  }
  await q.close();
  fs.rmSync(rå);
  console.log(`${locale}: ${path.relative(process.cwd(), dir)} (kort.jpg, sida.jpg)${errs.length ? ' – sidfel: ' + errs[0] : ''}`);
  await p.close();
}
await browser.close();
