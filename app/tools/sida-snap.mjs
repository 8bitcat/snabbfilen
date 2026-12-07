// 🖼️ Bilderna till de egna produktsidorna i App Store (Pet mode och Dockskåpet) och till köpen som lyfts fram på
// butikssidan (Carl 2026-12-07). Samma stil som app/tools/skarmbilder.mjs: spelet i telefonens/plattans storlek med en
// röd rubrik ovanför.
//   node app/tools/sida-snap.mjs [--lang en|sv] [--bara sidor|kop]
//     → app/store/sidor/<sida>/<lang>/<enhet>-<nr>-<id>.png   (iphone63 2622×1206, ipad 2752×2064)
//     → app/store/kop/<vara>.png                              (1024×1024, utan text – samma på alla språk)
// Servern: SMOKE_PORT (8990 för arbetskopian). Kör aldrig samtidigt med ett annat webbläsartest.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => (process.argv.includes('--' + n) ? process.argv[process.argv.indexOf('--' + n) + 1] : d);
const LANG = arg('lang', 'en'), BARA = arg('bara', '');
const PORT = process.env.SMOKE_PORT || 8990;
const ENHETER = { iphone63: { vp: [874, 402], dsf: 3 }, ipad: { vp: [1376, 1032], dsf: 2 } };
// [scen, rubrik sv, underrad sv, rubrik en, underrad en]
const SIDOR = {
  petmode: [
    ['pmlek', 'Pet mode – ett hem för dina djur', 'Bygg lekplats och se djuren bli vänner', 'Pet mode – a home for your pets', 'Build a playground and watch them become friends'],
    ['pmskot', 'Ta hand om dem varje dag', 'Mata, klappa, lek och natta', 'Take care of them every day', 'Feed, pet, play and tuck them in'],
    ['pmaffar', 'Adoptera i den stora djuraffären', 'Katter, hundar, kaniner och smådjur', 'Adopt in the big pet shop', 'Cats, dogs, rabbits and small pets'],
    ['pmhemma', 'Djuren bor hos dig i staden', 'Valpar och kattungar som växer upp hemma', 'Your pets live with you in the city', 'Puppies and kittens that grow up at home'],
  ],
  dock: [
    ['dockrum', 'Bygg ditt eget dockskåp', 'Möblera rum för rum, precis som du vill', 'Build your own dollhouse', 'Furnish it room by room, just the way you like'],
    ['dockbygg', 'Hundratals möbler och teman', 'Dra, släpp och byt tapet på ett tryck', 'Hundreds of furniture pieces and themes', 'Drag, drop and change the wallpaper in one tap'],
    ['dockrymd', 'Rymdstationen', 'Raket, robot och fönster mot jorden', 'The Space Station', 'A rocket, a robot and windows facing Earth'],
    ['dockslott', 'Slottsvåningen', 'Tronsal, rustningar och kungliga möbler', 'The Castle Floor', 'A throne room, armor and royal furniture'],
  ],
};
// köpen som lyfts fram: [vara (sista delen av produkt-ID:t), scen, utsnitt x 0–1 (mitten), y 0–1]
const KOP = [['dock.rymd', 'dockrymd'], ['dock.slott', 'dockslott'], ['djur.start', 'pmlek'], ['evig.stuga', 'stuga']];

const browser = await chromium.launch();
async function oppna(E) {
  const ctx = await browser.newContext({ viewport: { width: E.vp[0], height: E.vp[1] }, deviceScaleFactor: E.dsf, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => console.log('sidfel:', e.message));
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&mobfill=1&lang=${LANG}&world=sida${Date.now().toString(36)}`);
  await p.evaluate(() => {
    localStorage.clear();
    for (const k of ['snabbfilen_tips_hus', 'snabbfilen_startguide_erbjuden']) localStorage.setItem(k, '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Alva', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'long', shirt: '#c65fa0', pants: '#2d3a5c' }, color: '#ff5dc8' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 12, min: 13 * 60, money: 48250, hunger: 82, energy: 91, home: 'villa', fridge: {}, jobs: { pizzeria: 6, kafe: 3 }, earned: 23400, wardrobe: [], storage: [], won: false, lycka: 78 }));
  });
  await p.reload();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  await p.waitForTimeout(1500);
  await p.addStyleTag({ content: '#toasts,#sf-update{display:none!important}' });
  return { ctx, p };
}
function scener(p) {
  const D = (fn, a) => p.evaluate(fn, a), vila = (ms) => p.waitForTimeout(ms);
  const stang = () => D(() => { const m = document.querySelector('#modal'); if (m) { m.classList.add('hidden'); m.innerHTML = ''; } });
  const petmode = async () => {
    if (await D(() => window.SF.sceneName === 'petmode')) return;
    await D(async () => {
      const L = await import('/js/pets/petmode-lager.js');
      const S = L.pmStore();
      if (!S.djur.length) {
        S.hjartan = 900; S.sett = { intro: 1, radd: 1, morr: 1, ihop: 1 }; S.streak = { n: 6, dag: 0, bast: 6 };
        for (const [species, breed, namn] of [['katt', 'rodkatt', 'Sigge'], ['hund', 'corgi', 'Bella'], ['kanin', 'vadur', 'Pyret'], ['hamster', 'guld', 'Nöt']]) L.pmAdoptera({ species, breed, sex: 'hona', namn });
        for (const q of S.djur) { q.stage = 'vuxen'; for (const b of Object.keys(q.behov)) q.behov[b] = 60; delete q.kar; }
        // djuren är redan kompisar – annars morrar de åt varandra på bilden där det står att de blir vänner
        for (const q of S.djur) { q.vanner = {}; for (const w of S.djur) if (w !== q) q.vanner[w.id] = { n: 35, namn: w.namn, art: w.species }; }
        S.rum = [];
      }
      window.SF.openPetmode();
    });
    await p.waitForFunction(() => window.SF?.sceneName === 'petmode' && !!window.SF.scene?._debug, null, { timeout: 20000 });
    await D(() => {
      const d = window.SF.scene._debug, S = d.store(), [katt, hund] = S.djur;
      if (!S.rum.length) {
        d.stall('gungstallning', 170, 150); d.stall('lekrutsch', 226, 178); d.stall('lekkarusell', 112, 148); d.stall('tvattfontan', 274, 140); d.stall('lekstuga', 278, 190);
        d.stall('sq_dumpling_rosa', 142, 198); d.stall('sq_nalle_mellan', 262, 204); d.stall('vaxt_palm', 92, 122); d.stall('tavla_tass', 150, 78); d.stall('fonster', 232, 82); d.stall('girlang', 192, 58);
      }
      katt.kan = { gunga: 5 }; hund.kan = { rutsch: 5 }; d.cam(0);
    });
    await vila(2500); await stang();
  };
  const dock = async (rum, lage) => {
    if (!(await D(() => window.SF.sceneName === 'dockskap'))) {
      await stang();
      await D(() => window.SF.openDockskap());
      await p.waitForFunction(() => window.SF?.sceneName === 'dockskap' && !!window.SF.scene?._debug?.rooms, null, { timeout: 20000 });
      await vila(600);
    }
    await D(([rum, lage]) => { const d = window.SF.scene._debug; for (const k of ['rymd', 'slott', 'tradgard']) d.unlock(k); d.setLage(lage); const i = Math.max(0, d.rooms().findIndex((r) => r.id === rum)); d.goRoom(i); return i; }, [rum, lage]);
    await vila(1500);
  };
  return {
    pmlek: async () => { await petmode(); await vila(1200); },
    pmskot: async () => { await petmode(); await D(() => { const d = window.SF.scene._debug, q = d.store().djur[1]; d.valj(q.id); d.gor('mata'); }); await vila(900); },
    pmaffar: async () => { await stang(); await D(() => window.SF.go('petaffar')); await p.waitForFunction(() => window.SF?.sceneName === 'petaffar', null, { timeout: 20000 }); await vila(3000); await stang(); },
    pmhemma: async () => {
      await D(async () => {
        const { petStore } = await import('/js/pets/sim.js');
        const s = petStore(), g = window.SF.game; g.min = 14 * 60; s.reset();
        s.adopt('hund', '', 'hane', 'Bamse', g.home, { day: g.day - 9 }); s.adopt('katt', '', 'hona', 'Misse', g.home, { day: g.day - 9 }); s.adopt('kanin', '', 'hona', 'Stampe', g.home, { day: g.day - 9 }); s.adopt('katt', '', 'hane', 'Sixten', g.home, { day: g.day - 2 });
        for (const k of ['matskal', 'sack-katt', 'sack-hund']) s.buyItem(k, 1);
        window.SF.attract = false; window.SF.go('city'); window.SF.roomSub = 0; window.SF.go('room');
      });
      await vila(6000); await stang();
    },
    dockrum: () => dock('vardagsrum', 'leka'),
    dockbygg: () => dock('barnrum', 'bygga'),
    dockrymd: () => dock('rymd', 'leka'),
    dockslott: () => dock('slott', 'leka'),
    stuga: async () => { await stang(); await D(() => { window.SF.attract = false; window.SF.game.min = 11 * 60; window.SF.go('stuga'); }); await p.waitForFunction(() => window.SF?.sceneName === 'stuga', null, { timeout: 20000 }); await vila(3500); await stang(); },
  };
}

// ---- produktsidornas bilder ----
if (BARA !== 'kop') {
  for (const [enhet, E] of Object.entries(ENHETER)) {
    for (const [sida, bilder] of Object.entries(SIDOR)) {
      const { ctx, p } = await oppna(E);
      const S = scener(p), ut = path.join(APP, 'store', 'sidor', sida, LANG);
      fs.mkdirSync(ut, { recursive: true });
      for (const [i, [id, svR, svU, enR, enU]] of bilder.entries()) {
        try { await S[id](); } catch (e) { console.log(`✗ ${sida} ${id}: ${e.message.split('\n')[0]}`); continue; }
        const ra = await p.screenshot();
        const url = await p.evaluate(async ({ src, rubrik, under }) => {
          const ff = new FontFace('Pixelstad', 'url(/assets/fonts/pixelstad.otf)', { weight: '400' }); await ff.load(); document.fonts.add(ff);
          const img = await new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.src = src; });
          const W = img.width, H = img.height, u = Math.round(H / 220);
          const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
          const g = cv.getContext('2d'); g.imageSmoothingEnabled = false;
          g.fillStyle = '#1c1a22'; g.fillRect(0, 0, W, H);
          const band = Math.round(H * 0.17);
          g.fillStyle = '#a31d24'; g.fillRect(0, 0, W, band); g.fillStyle = '#c3333a'; g.fillRect(0, 0, W, u); g.fillStyle = '#6a1218'; g.fillRect(0, band - u, W, u);
          const txt = (t, col, skugga, k) => {
            const f = `400 ${12 * k}px Pixelstad`, m = document.createElement('canvas').getContext('2d'); m.font = f;
            const w = Math.ceil(m.measureText(t).width) + 3 * k, c2 = document.createElement('canvas'); c2.width = w; c2.height = 16 * k;
            const q = c2.getContext('2d'); q.font = f; q.textBaseline = 'alphabetic';
            if (skugga) { q.fillStyle = skugga; q.fillText(t, 2 * k, 11 * k); }
            q.fillStyle = col; q.fillText(t, k, 10 * k);
            const d = q.getImageData(0, 0, w, c2.height);
            for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] < 128 ? 0 : 255;
            q.putImageData(d, 0, 0);
            return c2;
          };
          const ryms = (t, k) => { const m = document.createElement('canvas').getContext('2d'); m.font = `400 ${12 * k}px Pixelstad`; return m.measureText(t).width + 3 * k <= W * 0.92; };
          let k1 = Math.max(2, Math.round(band * 0.42 / 12)), k2 = Math.max(1, Math.round(band * 0.2 / 12));
          while (k1 > 2 && !ryms(rubrik, k1)) k1--;
          while (k2 > 1 && !ryms(under, k2)) k2--;
          const t1 = txt(rubrik, '#ffffff', '#3a0a10', k1), t2 = txt(under, '#f6d2c8', null, k2);
          g.drawImage(t1, Math.round((W - t1.width) / 2), Math.round(band * 0.40 - 8 * k1));
          g.drawImage(t2, Math.round((W - t2.width) / 2), Math.round(band * 0.80 - 8 * k2));
          const top = band + Math.round(H * 0.035), sh = H - top - Math.round(H * 0.035), sw = Math.round(W * sh / H), x = Math.round((W - sw) / 2);
          g.fillStyle = '#0c0b10'; g.fillRect(x + 2 * u, top + 2 * u, sw, sh);
          g.drawImage(img, x, top, sw, sh);
          g.strokeStyle = '#f4f1ea'; g.lineWidth = u; g.strokeRect(x - u / 2, top - u / 2, sw + u, sh + u);
          return cv.toDataURL('image/png');
        }, { src: 'data:image/png;base64,' + ra.toString('base64'), rubrik: LANG === 'sv' ? svR : enR, under: LANG === 'sv' ? svU : enU });
        fs.writeFileSync(path.join(ut, `${enhet}-${i + 1}-${id}.png`), Buffer.from(url.split(',')[1], 'base64'));
        console.log(`✓ ${sida} ${enhet} ${id}`);
      }
      await ctx.close();
    }
  }
}

// ---- köpens bilder: 1024×1024 ur mitten av scenen (plattans format ger mest av rummet) ----
if (BARA !== 'sidor') {
  const { ctx, p } = await oppna({ vp: [1024, 768], dsf: 2 });
  const S = scener(p), ut = path.join(APP, 'store', 'kop');
  fs.mkdirSync(ut, { recursive: true });
  for (const [vara, scen] of KOP) {
    try { await S[scen](); } catch (e) { console.log(`✗ köp ${vara}: ${e.message.split('\n')[0]}`); continue; }
    await p.evaluate(() => { for (const q of ['#hud', '#hud-mobil', '#dock-panel', '#dock-lage']) document.querySelectorAll(q).forEach((e) => { e.style.visibility = 'hidden'; }); try { window.SF.scene._debug.rent?.(true); } catch { /* ok */ } });
    await p.waitForTimeout(400);
    const box = await p.evaluate(() => { const r = document.querySelector('#scene').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; });
    const ra = await p.screenshot({ clip: box });
    const url = await p.evaluate(async (src) => {
      const img = await new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.src = src; });
      const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      const s = Math.min(img.width, img.height);
      g.drawImage(img, Math.round((img.width - s) / 2), Math.round((img.height - s) / 2), s, s, 0, 0, 1024, 1024);
      return c.toDataURL('image/png');
    }, 'data:image/png;base64,' + ra.toString('base64'));
    fs.writeFileSync(path.join(ut, vara + '.png'), Buffer.from(url.split(',')[1], 'base64'));
    await p.evaluate(() => { for (const q of ['#hud', '#hud-mobil', '#dock-panel', '#dock-lage']) document.querySelectorAll(q).forEach((e) => { e.style.visibility = ''; }); try { window.SF.scene._debug.rent?.(false); } catch { /* ok */ } });
    console.log(`✓ köp ${vara}`);
  }
  await ctx.close();
}
await browser.close();
