// 🎬 Förhandsfilmen till App Store (Carl 2026-12-07: "visa staden, när man är i hamburgerbaren, jobbar på
// flygplatsen, köper kläder, tar hand om sitt djur"). Spelet körs med en låtsad klocka (Playwrights page.clock), så
// att varje bildruta är exakt 1/30 sekund och skarp – ingen skärminspelning.
//   node app/tools/film.mjs [iphone|ipad] [--lang en] [--bara stad,burgare] [--prov]
//     → app/store/film/<lang>/<enhet>/<scen>/f0001.jpg …  (ffmpeg sätter ihop dem: app/tools/film-klipp.mjs)
//     --prov  bara var 15:e ruta (för att titta igenom scenerna snabbt)
// Servern: SMOKE_PORT (8990 för arbetskopian). Kör aldrig samtidigt med ett annat webbläsartest.
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => (process.argv.includes('--' + n) ? process.argv[process.argv.indexOf('--' + n) + 1] : d);
const LANG = arg('lang', 'en'), PROV = process.argv.includes('--prov'), BARA = arg('bara', '')?.split(',').filter(Boolean);
const ENHET = ['iphone', 'ipad'].includes(process.argv[2]) ? process.argv[2] : 'iphone';
// App Store-filmens mått: iPhone 1920×886, iPad 1600×1200 (liggande)
const E = { iphone: { vp: [960, 443], dsf: 2 }, ipad: { vp: [1067, 800], dsf: 1.5 } }[ENHET];
const PORT = process.env.SMOKE_PORT || 8990;
const UT = path.join(APP, 'store', 'film', LANG, ENHET);

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: E.vp[0], height: E.vp[1] }, deviceScaleFactor: E.dsf, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => console.log('sidfel:', e.message));
await p.clock.install({ time: new Date('2026-06-12T12:00:00') });
await p.goto(`http://localhost:${PORT}/index.html?nomenu&mobfill=1&lang=${LANG}&world=film${Math.random().toString(36).slice(2, 8)}`);
await p.evaluate(() => {
  localStorage.clear();
  for (const k of ['snabbfilen_tips_hus', 'snabbfilen_startguide_erbjuden']) localStorage.setItem(k, '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Alva', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'long', shirt: '#c65fa0', pants: '#2d3a5c' }, color: '#ff5dc8' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 12, min: 13 * 60, money: 48250, hunger: 82, energy: 91, home: 'villa', fridge: {}, jobs: { pizzeria: 6, kafe: 3, flygplats: 4 }, earned: 23400, wardrobe: [], storage: [], won: false, lycka: 78 }));
});
await p.reload();
const D = (fn, a) => p.evaluate(fn, a);
const kor = async (ms) => { for (let t = 0; t < ms; t += 50) await p.clock.runFor(50); };
for (let i = 0; i < 400 && !(await D(() => !!window.SF?.game)); i++) await p.clock.runFor(100);
await kor(2500);
await p.addStyleTag({ content: '#toasts,#sf-update{display:none!important}' });

let mapp = null, nr = 0;
// spelar in ms millisekunder (30 rutor per sekund)
const ta = async (ms) => {
  const n = Math.round(ms * 30 / 1000);
  for (let i = 0; i < n; i++) {
    await p.clock.runFor(1000 / 30);
    nr++;
    if (!PROV || nr % 15 === 1) await p.screenshot({ path: path.join(mapp, `f${String(nr).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 96 });
  }
};
// väntar (utan att spela in) tills villkoret gäller – scener som laddas i bakgrunden behöver riktig tid också
const tills = async (fn, a, max = 150) => { for (let i = 0; i < max; i++) { if (await D(fn, a)) return true; await p.clock.runFor(100); await new Promise((r) => setTimeout(r, 40)); } return false; };
// spelar in tills villkoret gäller (högst ms)
const taTills = async (fn, ms) => { for (let t = 0; t < ms; t += 100) { await ta(100); if (await D(fn)) return true; } return false; };
const stang = () => D(() => { const m = document.querySelector('#modal'); if (m) { m.classList.add('hidden'); m.innerHTML = ''; } });
// klick på en klickbar sak i scenen (scenkoordinater → sidkoordinater)
const klicka = async (id) => {
  const pt = await D((id) => {
    const A = window.SF, s = A.scene._debug.spot(id), cv = document.querySelector('#scene'), r = cv.getBoundingClientRect();
    if (!s) return null;
    const lw = cv.width / A.pxs, lh = cv.height / A.pxs;
    return { x: r.left + (s.x + A.view.boxX) * r.width / lw, y: r.top + (s.y + A.view.boxY) * r.height / lh };
  }, id);
  if (pt) await p.mouse.click(pt.x, pt.y);
  return !!pt;
};

// film 2: scenerna som spelas in när --bara inte anges (app/tools/film-klipp.mjs har samma ordning)
const FILM = ['ga', 'natt', 'pizza', 'present', 'adoptera', 'lek', 'outfit'];
const SCENER = {
  // 🏙️ staden: en promenad genom centrum mitt på dagen
  stad: async () => {
    await D(() => { const A = window.SF; A.game.min = 13 * 60; A.go('city'); });
    await kor(1000);
    await D(() => { const A = window.SF, d = A.scene._debug.district('CENTRUM'); A.scene._debug.teleport(d.spawn.x + 60, d.spawn.y); });
    await kor(3000);
    await D(() => { const d = window.SF.scene._debug, q = d.pos(); d.walkTo(q.x + 300, q.y + 6); });
    await ta(4500);
  },
  // 🍔 hamburgerbaren: beställa, bära brickan till bordet och äta
  burgare: async () => {
    await D(() => { window.SF.game.min = 12 * 60 + 20; window.SF.go('burgarbar'); });
    await kor(2500);
    await stang();
    await D(() => { window.SF.scene._debug.forceBuy(0); });
    await kor(600);
    await ta(5000);
  },
  // ✈️ flygplatsen: väskorna från bandet till rätt vagn (riktiga klick: figuren går själv)
  flyg: async () => {
    await D(() => { window.SF.go('jobbflyg', { onDone: () => {} }); });
    await tills(() => window.SF.sceneName === 'jobbflyg' && !!window.SF.scene?._debug?.items);
    await kor(3500);
    await stang();
    await tills(() => window.SF.scene._debug.items().length > 0);
    await D(() => { const d = window.SF.scene._debug, it = d.items()[0], st = d.standAt('band:' + it.id); d.teleport(st[0] + 60, st[1] + 24); });
    const slut = nr + 150;
    while (nr < slut) {
      const mal = await D(() => { const d = window.SF.scene._debug, it = d.items().filter((q) => q.x > 60 && q.x < 300)[0] || d.items()[0]; if (!it) return null; const s = d.spot('band:' + it.id); window.SF.scene.down(s[0], s[1]); return it.cat; });
      if (mal == null) { await ta(300); continue; }
      await taTills(() => !!window.SF.scene._debug.carrying(), Math.min(2500, (slut - nr) * 33));
      if (nr >= slut) break;
      await D(() => { const d = window.SF.scene._debug, c = d.carrying(); if (c) { const s = d.spot('vagn:' + c.cat); window.SF.scene.down(s[0], s[1]); } });
      await taTills(() => !window.SF.scene._debug.carrying(), Math.min(2500, (slut - nr) * 33));
    }
  },
  // 👗 klädaffären: fram till en skyltdocka och prova
  klader: async () => {
    await D(() => { window.SF.game.min = 15 * 60; window.SF.go('klader'); });
    await tills(() => window.SF.sceneName === 'klader' && !!window.SF.scene?._debug?.spots);
    await kor(3000);
    await stang();
    // en skyltdocka (annars en hatt eller ett ställ) som syns i bild: figuren går dit och rutan med plagget öppnas
    const id = await D(() => { const A = window.SF, d = A.scene._debug, cv = document.querySelector('#scene'), lw = cv.width / A.pxs, lh = cv.height / A.pxs; const syns = (k) => { const q = d.spot(k); return q && q.x > 60 && q.x < lw - 90 && q.y > 50 && q.y < lh - 30; }; const alla = d.spots(); return alla.find((k) => /^dummy/.test(k) && syns(k)) || alla.find((k) => /^(rack|mod|hatt)/.test(k) && syns(k)) || 'kassa'; });
    console.log('  klädaffären: klickar på', id, await klicka(id));
    const slut = nr + 150;
    await taTills(() => !!document.querySelector('#modal:not(.hidden) .btn-go'), 3500);
    await ta(600);
    // prova en färg och köp plagget
    await D(() => { const rutor = [...document.querySelectorAll('#modal button, #modal [data-col], #modal .sw')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 8 && r.width < 40 && Math.abs(r.width - r.height) < 6 && !e.textContent.trim(); }); rutor[3]?.click(); });
    await ta(800);
    await D(() => document.querySelector('#modal:not(.hidden) .btn-go')?.click());
    if (nr < slut) await ta((slut - nr) * 1000 / 30);
    await stang();
  },
  // 🐾 Pet mode: djuren på lekplatsen
  petmode: async () => {
    await D(async () => {
      const L = await import('/js/pets/petmode-lager.js');
      const S = L.pmStore(); S.hjartan = 900; S.sett = { intro: 1, radd: 1, morr: 1, ihop: 1 }; S.streak = { n: 6, dag: 0, bast: 6 };
      for (const [species, breed, namn] of [['katt', 'rodkatt', 'Sigge'], ['hund', 'corgi', 'Bella'], ['kanin', 'vadur', 'Pyret'], ['hamster', 'guld', 'Nöt']]) L.pmAdoptera({ species, breed, sex: 'hona', namn });
      for (const q of S.djur) { q.stage = 'vuxen'; for (const b of Object.keys(q.behov)) q.behov[b] = 55; delete q.kar; }
      S.rum = [];
      window.SF.openPetmode();
    });
    for (let i = 0; i < 100 && !(await D(() => window.SF?.sceneName === 'petmode' && !!window.SF.scene?._debug)); i++) await p.clock.runFor(100);
    await D(() => {
      const d = window.SF.scene._debug, S = d.store(), [katt, hund] = S.djur;
      d.stall('gungstallning', 170, 150); d.stall('lekrutsch', 226, 178); d.stall('lekkarusell', 112, 148); d.stall('tvattfontan', 274, 140); d.stall('lekstuga', 278, 190);
      d.stall('sq_dumpling_rosa', 142, 198); d.stall('sq_nalle_mellan', 262, 204); d.stall('vaxt_palm', 92, 122); d.stall('tavla_tass', 150, 78); d.stall('fonster', 232, 82); d.stall('girlang', 192, 58);
      katt.kan = { gunga: 5 }; hund.kan = { rutsch: 5 };
      d.cam(0);
    });
    await kor(1500);
    await stang();
    // ta hand om djuren: mata hunden, klappa katten, lek med kaninen
    const gor = (i, h) => D(([i, h]) => { const d = window.SF.scene._debug, q = d.store().djur[i]; d.valj(q.id); d.gor(h); }, [i, h]);
    await ta(700);
    await gor(1, 'mata'); await ta(1800);
    await gor(0, 'klappa'); await ta(1600);
    await gor(2, 'leka'); await ta(1900);
  },
  // 🏠 Dockskåpet: bygg-läget – möblerna ställs ut en i taget, sedan ett nytt tema
  dock: async () => {
    await D(() => { const m = document.querySelector('#modal'); if (m) { m.classList.add('hidden'); m.innerHTML = ''; } window.SF.openDockskap(); });
    await tills(() => window.SF.sceneName === 'dockskap' && !!window.SF.scene?._debug?.rooms);
    await D(() => { const d = window.SF.scene._debug; d.setLage('bygga'); d.goRoom(0); });
    await kor(1200);
    await ta(400);
    for (const [k, platser] of [['piano', [[70, 150], [60, 160], [90, 170]]], ['eldstad', [[330, 120], [320, 130], [300, 140]]], ['tv', [[250, 190], [230, 196], [270, 180]]], ['moraklocka', [[40, 120], [30, 130], [50, 140]]], ['kuddsoffa', [[110, 196], [130, 200], [90, 190]]]]) {
      const ok = await D(([k, platser]) => { const d = window.SF.scene._debug; for (const [x, y] of platser) { try { if (d.place(k, 0, x, y)) return true; } catch { /* nästa plats */ } } return false; }, [k, platser]);
      if (!ok) console.log('  dockskåpet: fick inte plats med', k);
      await ta(420);
    }
    await D(() => { try { window.SF.scene._debug.setTema('prinsessa'); } catch { /* ok */ } });
    await ta(1000);
  },
  // ---------- film 2 (Carl 2026-12-07: "lite mer säljande … går i staden, natten när det regnar, bakar pizza,
  // öppnar present, skaffar djur, leker med sitt djur, provar helt nya outfits") ----------
  // 🚶 en promenad genom centrum mitt på dagen – figuren går hela tiden
  ga: async () => {
    await D(() => { const A = window.SF; A.game.min = 13 * 60; A.go('city'); });
    await kor(1000);
    await D(() => { const A = window.SF, d = A.scene._debug; d.weather({ kind: 'sol', intensity: 0.3 }); const q = d.district('CENTRUM'); d.teleport(q.spawn.x - 40, q.spawn.y); });
    await kor(2500);
    await stang();
    const n = await D(() => { const d = window.SF.scene._debug, q = d.pos(); for (const dx of [520, 420, 320, 240]) for (const dy of [0, 6, -6, 12]) { const k = d.walkTo(q.x + dx, q.y + dy); if (k) return k; } return 0; });
    console.log('  promenaden: väg med', n, 'steg');
    await kor(500);   // (klippet börjar mitt i steget)
    await ta(2800);
  },
  // 🌧️ samma stad på natten i ösregn: gatlyktor, pölar och blixtar
  natt: async () => {
    await D(() => { const A = window.SF; A.game.min = 22 * 60 + 30; if (A.sceneName !== 'city') A.go('city'); });
    await kor(800);
    await D(() => { const A = window.SF, d = A.scene._debug; d.weather({ kind: 'regn', intensity: 1, wet: 1, cloud: 1, thunder: 1, wind: 26, season: 'sommar', temp: 14 }); const q = d.district('CENTRUM'); d.teleport(q.spawn.x + 120, q.spawn.y); });
    await kor(3000);
    await stang();
    const n = await D(() => { const d = window.SF.scene._debug, q = d.pos(); for (const dx of [-520, -420, -320, -240]) for (const dy of [0, 6, -6, 12]) { const k = d.walkTo(q.x + dx, q.y + dy); if (k) return k; } return 0; });
    console.log('  nattpromenaden: väg med', n, 'steg');
    await kor(500);
    await ta(3000);
    await D(() => { window.SF.scene._debug.weather(null); window.SF.game.min = 13 * 60; });
  },
  // 🍕 pizzerian: deg, sås, ost och pålägg, in i vedugnen och ut till kunden
  pizza: async () => {
    await D(() => { window.SF.go('jobbpizzeria', { onDone: () => {} }); });
    await tills(() => window.SF.sceneName === 'jobbpizzeria' && !!window.SF.scene?._debug?.step);
    await kor(3500);
    await stang();
    await D(() => { const d = window.SF.scene._debug; d.forceCustomer(1, false); d.forceCustomer(2, true); d.forceOven(1, 0, 4); });
    await kor(400);
    await ta(350);
    for (const [steg, ms] of [['deg', 420], ['sas', 420], ['ost', 420], ['skinka', 450], ['lyft', 380], ['ugn', 700], ['grädda', 500], ['ut', 450], ['tallrik', 450]]) {
      await D((steg) => { try { window.SF.scene._debug.step(steg); } catch (e) { console.log('steg', steg, e.message); } }, steg);
      await ta(ms);
    }
    await D(() => { window.SF.scene._debug.serve(true); });
    await ta(900);
  },
  // 🎁 en STOR present: paketet skakar, locket flyger och gåvorna visas
  present: async () => {
    await D(() => { const A = window.SF; A.game.min = 13 * 60; A.go('room'); });
    await kor(2500);
    await stang();
    await D(async () => { const A = window.SF, M = await import('/js/core/presenter.js'); A.game.presenter = { dag: M.passNu(), antal: 6, ko: [{ typ: 'stor' }], rad: { dagar: 6, senast: M.dagNu() } }; M.oppna(A, 0); });
    await kor(300);
    await ta(700);
    await D(() => document.querySelector('#modal .pr-cv')?.click());
    await taTills(() => !document.querySelector('#modal .pr-gavor')?.classList.contains('hidden'), 2500);
    await ta(1500);
    await stang();
  },
  // 🐱 djuraffären i Pet mode: välj en kattunge och ta med den hem
  adoptera: async () => {
    await stang();
    await D(async () => {
      const L = await import('/js/pets/petmode-lager.js');
      const S = L.pmStore(); S.djur.length = 0; S.rum = []; S.hjartan = 900; S.sett = { intro: 1, radd: 1, morr: 1, ihop: 1 }; S.streak = { n: 6, dag: 0, bast: 6 };
      window.SF.go('petaffar');
    });
    await tills(() => window.SF.sceneName === 'petaffar' && !!window.SF.scene?._debug?.tryckArt);
    await kor(2000);
    await stang();
    await D(() => window.SF.scene._debug.tryckArt('katt'));
    await kor(300);
    await D(() => { const i = document.querySelector('#modal [data-namn]'); if (i) i.value = 'Sigge'; });
    await ta(900);
    await D(() => { const b = document.querySelectorAll('#modal [data-ras]'); (b[1] || b[0])?.click(); });
    await kor(60);
    await D(() => { const i = document.querySelector('#modal [data-namn]'); if (i) i.value = 'Sigge'; });
    await ta(800);
    await D(() => document.querySelector('#modal .dlg-foot .btn-go')?.click());
    await ta(1100);
    await D(() => document.querySelector('#modal .dlg-foot .btn-go')?.click());   // 🏠 Gå hem
    await tills(() => window.SF.sceneName === 'petmode' && !!window.SF.scene?._debug);
    await kor(1200);
    await stang();
    await D(() => { const d = window.SF.scene._debug, q = d.store().djur[0]; d.cam(0); d.valj(q.id); d.gor('klappa'); });
    await ta(1500);
  },
  // 🎾 hemma i Pet mode: kasta boll, gunga och åka rutschkana
  lek: async () => {
    await D(async () => {
      const L = await import('/js/pets/petmode-lager.js');
      const S = L.pmStore(); S.hjartan = 900; S.sett = { intro: 1, radd: 1, morr: 1, ihop: 1 };
      for (const [species, breed, namn] of [['katt', 'rodkatt', 'Sigge'], ['hund', 'corgi', 'Bella'], ['kanin', 'vadur', 'Pyret'], ['hamster', 'guld', 'Nöt']]) if (!S.djur.some((q) => q.species === species)) L.pmAdoptera({ species, breed, sex: 'hona', namn });
      for (const q of S.djur) { q.stage = 'vuxen'; for (const b of Object.keys(q.behov)) q.behov[b] = 55; delete q.kar; q.vanner = {}; for (const w of S.djur) if (w !== q) q.vanner[w.id] = { n: 35 }; }
      S.rum = [];
      if (window.SF.sceneName === 'petmode') window.SF.go('room');
      window.SF.openPetmode();
    });
    for (let i = 0; i < 100 && !(await D(() => window.SF?.sceneName === 'petmode' && !!window.SF.scene?._debug)); i++) await p.clock.runFor(100);
    const u = await D(() => {
      const d = window.SF.scene._debug, S = d.store();
      const g = d.stall('gungstallning', 170, 150), r = d.stall('lekrutsch', 226, 178); d.stall('lekkarusell', 112, 148); d.stall('tvattfontan', 274, 140); d.stall('lekstuga', 278, 190);
      d.stall('sq_dumpling_rosa', 142, 198); d.stall('sq_nalle_mellan', 262, 204); d.stall('vaxt_palm', 92, 122); d.stall('tavla_tass', 150, 78); d.stall('fonster', 232, 82); d.stall('girlang', 192, 58); d.stall('boll_rod', 200, 200);
      for (const q of S.djur) q.kan = { gunga: 5, rutsch: 5, karusell: 5 };
      d.cam(0);
      const uAv = (x, id) => x?.u ?? S.rum.find((q) => q.id === id)?.u;
      return { gunga: uAv(g, 'gungstallning'), rutsch: uAv(r, 'lekrutsch'), karusell: S.rum.find((q) => q.id === 'lekkarusell')?.u };
    });
    await kor(1500);
    await stang();
    const id = (sp) => D((sp) => window.SF.scene._debug.store().djur.find((q) => q.species === sp)?.id, sp);
    const [katt, hund, kanin] = [await id('katt'), await id('hund'), await id('kanin')];
    await D(() => { for (const q of window.SF.scene._debug.store().djur) { for (const b of Object.keys(q.behov)) q.behov[b] = 85; q.behov.lek = 30; } });
    await D(([a, c, u]) => { const d = window.SF.scene._debug; d.lat(a, 'leka', u.gunga); d.lat(c, 'leka', u.karusell); }, [katt, kanin, u]);
    await kor(300);
    console.log('  lek:', JSON.stringify(await D(([a, c]) => { const d = window.SF.scene._debug; return [d.lek(a), d.lek(c), d.akare()]; }, [katt, kanin])));
    await D((hund) => { const d = window.SF.scene._debug; d.valj(hund); d.gor('leka'); }, hund);
    await ta(2200);
    await D(([hund, u]) => { window.SF.scene._debug.lat(hund, 'leka', u.rutsch); }, [hund, u]);
    await ta(2300);
  },
  // 👗 klädaffären: prova tre helt nya outfits efter varandra
  outfit: async () => {
    await D(() => { window.SF.game.min = 15 * 60; window.SF.go('klader'); });
    await tills(() => window.SF.sceneName === 'klader' && !!window.SF.scene?._debug?.spots);
    await kor(3000);
    await stang();
    const dockor = await D(() => { const d = window.SF.scene._debug; return d.spots().filter((k) => /^dummy/.test(k)).map((k, i) => ({ k, sak: d.dummyIds[i], avd: d.depts[i], ...d.spot(k), cam: d.cam().x })); });
    console.log('  klädaffären:', dockor.map((q) => q.k + '=' + q.sak + '/' + q.avd + '@' + Math.round(q.x + q.cam)).join(' '));
    const VAL = (process.env.FILM_DOCKOR || '0,2,8').split(',').map((n) => dockor[+n]).filter(Boolean);
    const kop = async (ms) => { await ta(ms); await D(() => document.querySelector('#modal:not(.hidden) .dlg-foot .btn-go')?.click()); await kor(60); await stang(); };
    for (const q of VAL) {
      await D((q) => { const d = window.SF.scene._debug; d.teleport(q.x + q.cam + (q.avd === 'tjej' ? 22 : -22), q.y + 26); }, q);
      await ta(350);
      await D((k) => window.SF.scene._debug.open(k), q.k);
      await kor(150);
      await kop(850);
      await ta(450);
    }
    await ta(400);
  },
};

for (const [namn, fn] of Object.entries(SCENER)) {
  if (BARA?.length ? !BARA.includes(namn) : !FILM.includes(namn)) continue;
  mapp = path.join(UT, namn); fs.rmSync(mapp, { recursive: true, force: true }); fs.mkdirSync(mapp, { recursive: true }); nr = 0;
  const t0 = Date.now();
  try {
    // (regnnatten har någon gång ritats helt svart: mät ljuset i en ruta mitt i scenen och spela om den, högst tre gånger)
    for (let forsok = 1; ; forsok++) {
      await fn();
      const filer = fs.readdirSync(mapp).filter((x) => x.endsWith('.jpg')).sort();
      const ut = filer.length ? spawnSync('ffmpeg', ['-v', 'error', '-i', path.join(mapp, filer[filer.length >> 1]), '-vf', 'crop=iw:ih*0.8:0:ih*0.15,signalstats,metadata=print:file=-', '-f', 'null', '-'], { encoding: 'utf8' }).stdout || '' : '';
      const ljus = +(/YAVG=([\d.]+)/.exec(ut)?.[1] ?? 99);
      if (ljus >= 28) break;
      if (forsok >= 3) { console.log(`✗ ${namn}: bilden är för mörk (${ljus})`); break; }
      console.log(`  ${namn}: för mörk bild (${ljus}) – spelar om`);
      fs.rmSync(mapp, { recursive: true, force: true }); fs.mkdirSync(mapp, { recursive: true }); nr = 0;
    }
  } catch (e) { console.log(`✗ ${namn}: ${e.message.split('\n')[0]}`); continue; }
  console.log(`✓ ${namn}: ${nr} rutor (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
await browser.close();
