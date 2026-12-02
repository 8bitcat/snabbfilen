// Ny bild till händelsen "Jul i Pixelstaden" (Carl 2026-12-03: "mer julpynt på bilden, paket och julgran och sånt …
// och pratbubblor på respektive språk där man pratar om julen"). Julrummet i Dockskåpet med granen i MITTEN (App Store
// visar ofta bara mitten av kortet), paket, julpynt och två figurer som pratar om julen.
//   node app/tools/event-snap-jul.mjs [locale,locale…]   → app/store/event/jul/<locale>/kort.jpg + sida.jpg
//   (servern: SMOKE_PORT; EV_LISTA=1 skriver ut rummets saker och vilka julsaker som gick att ställa ut)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || 8788;
const SPRAK = { sv: 'sv', 'en-US': 'en', 'es-ES': 'es', 'de-DE': 'de', 'fr-FR': 'fr', pl: 'pl', it: 'it', 'pt-PT': 'pt', 'pt-BR': 'pt', 'nl-NL': 'nl', no: 'nb', da: 'da', id: 'id', tr: 'tr', vi: 'vi' };
// vad figurerna säger (bara i bilden – inte spelets egna texter)
const PRAT = {
  sv: ['God jul!', 'Vilka fina paket!'], 'en-US': ['Merry Christmas!', 'So many presents!'], 'es-ES': ['¡Feliz Navidad!', '¡Cuántos regalos!'],
  'de-DE': ['Frohe Weihnachten!', 'So viele Geschenke!'], 'fr-FR': ['Joyeux Noël !', 'Que de cadeaux !'], pl: ['Wesołych Świąt!', 'Ile prezentów!'],
  it: ['Buon Natale!', 'Quanti regali!'], 'pt-PT': ['Feliz Natal!', 'Tantos presentes!'], 'pt-BR': ['Feliz Natal!', 'Quantos presentes!'],
  'nl-NL': ['Fijne kerst!', 'Wat veel cadeaus!'], no: ['God jul!', 'Så mange gaver!'], da: ['Glædelig jul!', 'Sikke mange gaver!'],
  id: ['Selamat Natal!', 'Banyak sekali hadiahnya!'], tr: ['Mutlu Noeller!', 'Ne çok hediye var!'], vi: ['Giáng sinh vui vẻ!', 'Nhiều quà quá!'],
};
// [sak, x, y] – granen mitt i rummet, paketen runt den, pyntet på väggen
const SAKER = JSON.parse(process.env.EV_SAKER || 'null') || [
  ['ljusgran', 192, 150], ['julklapp', 168, 160], ['julklapp', 216, 162], ['julsack', 232, 150], ['julklapp', 182, 168], ['julklapp', 204, 170],
  ['minigran', 96, 150], ['snogubbe', 300, 190], ['pepparkakshus', 120, 196], ['julbock', 268, 196], ['polkagris', 76, 196],
  ['adventsstjarna', 112, 40], ['adventsstjarna', 276, 40], ['girlang', 192, 20], ['ljusgirlang', 80, 26], ['ljusgirlang', 304, 26],
  ['julstrumpa', 156, 78], ['julstrumpa', 228, 78], ['julklocka', 192, 44], ['adventsljus', 60, 150], ['julljus', 330, 150],
];
const DOCKOR = [['bot1', 150, 192], ['bot3', 236, 194]];
const valda = (process.argv[2] || Object.keys(SPRAK).join(',')).split(',');
const UT = path.resolve('app/store/event', 'jul');
const browser = await chromium.launch();
for (const locale of valda) {
  const lang = SPRAK[locale];
  const p = await browser.newPage({ viewport: { width: 768, height: 432 }, deviceScaleFactor: 5 });
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&lang=${lang}&world=ev${Date.now().toString(36)}`);
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'a', name: 'Alva', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'long', shirt: '#c65fa0', pants: '#2d3a5c' }, color: '#ff5dc8' })); localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 6, min: 600, money: 900, hunger: 80, energy: 80, home: 'husvagn', jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' } })); });
  await p.reload();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; window.SF.openDockskap(); });
  await p.waitForFunction(() => window.SF?.sceneName === 'dockskap' && !!window.SF.scene?._debug?.rooms, null, { timeout: 15000 });
  const d = (e) => p.evaluate(`(() => { const d = window.SF.scene._debug; return (${e}); })()`);
  await d("d.setLage('bygga')"); await p.waitForTimeout(300);
  await d('d.goRoom(0)'); await p.waitForTimeout(300);
  await p.click('#dock-panel [data-flik="teman"]'); await p.waitForTimeout(300);
  await p.click('#dock-panel [data-tema="jul"]'); await p.waitForTimeout(400);
  // rummets egna möbler flyttas undan: allt utom dörren och fönstren tas bort, sedan ställs julen fram
  const fore = await d('(d.rooms()[0].deco || []).map((q) => q.k)');
  for (let i = fore.length - 1; i >= 0; i--) if (!/^(dorr|fonster)/.test(fore[i])) await d(`d.remove(0, ${i})`);
  const gick = [];
  for (const [k, x, y] of SAKER) gick.push(`${k}:${(await d(`(() => { try { return !!d.place('${k}', 0, ${x}, ${y}); } catch (e) { return 'fel'; } })()`))}`);
  for (const [id, x, y] of DOCKOR) await d(`d.placeDoll('${id}', 0, ${x}, ${y})`);
  if (process.env.EV_LISTA) console.log('före:', fore.join(' '), '\nställt:', gick.join(' '), '\nnu:', (await d('(d.rooms()[0].deco || []).map((q) => q.k + "@" + Math.round(q.x) + "," + Math.round(q.y))')).join(' '));
  await d("d.setLage('leka')"); await p.waitForTimeout(300);
  // pratbubblorna: två egna, ritade efter scenen (spelet visar bara en bubbla åt gången)
  await p.evaluate(async ([prat, dockor]) => {
    const W = await import('/js/scenes/walkable.js'); const s = window.SF.scene, d = s._debug, gammal = s.draw.bind(s);
    const bub = dockor.map(([id], i) => { const t = W.createSpeech(); t.say(prat[i], () => { const q = d.spotDoll(id); return q ? { x: q.x, y: q.y - 24 } : null; }, 600, { silent: true }); return t; });
    s.draw = (ctx) => { gammal(ctx); for (const t of bub) t.draw(ctx, { x0: 0, x1: 4000 }); };
    for (const q of ['#dock-panel', '#dock-lage', '#hud', '#hud-mobil', '#toasts']) document.querySelectorAll(q).forEach((e) => { e.style.visibility = 'hidden'; });
  }, [PRAT[locale], DOCKOR]);
  await p.waitForTimeout(500);
  const box = await p.evaluate(() => { const r = document.querySelector('#scene').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; });
  const dir = path.join(UT, locale);
  fs.mkdirSync(dir, { recursive: true });
  const rå = path.join(dir, 'scen.png');
  await p.screenshot({ path: rå, clip: box });
  const data = fs.readFileSync(rå).toString('base64');
  const q = await browser.newPage();
  for (const [fil, W, H] of [['kort.jpg', 1920, 1080], ['sida.jpg', 1080, 1920]]) {
    const url = await q.evaluate(async ([b64, W, H]) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      const s = Math.max(W / img.width, H / img.height), w = img.width * s, h = img.height * s;
      x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      return c.toDataURL('image/jpeg', 0.93);
    }, [data, W, H]);
    fs.writeFileSync(path.join(dir, fil), Buffer.from(url.split(',')[1], 'base64'));
  }
  await q.close();
  fs.rmSync(rå);
  console.log(`${locale}: ${path.relative(process.cwd(), dir)} (kort.jpg, sida.jpg)${errs.length ? ' – sidfel: ' + errs[0] : ''}`);
  await p.close();
}
await browser.close();
