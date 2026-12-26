// 🎁 FOLK I STAN – sakerna: ikonerna (js/core/folk-ikoner.js), minnessakerna och fotona (js/core/minnessaker.js) och de två
// nya husdjuren, sengångaren och axolotlen.   SMOKE_PORT=… node tools/folksaker-test.mjs   (bilder i tools/out/folksaker)
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788, OUT = new URL('./out/folksaker/', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1');
fs.mkdirSync(OUT, { recursive: true });
let fel = 0; const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fel++; };
const b = await chromium.launch(), errs = [];
const LOOK = { skin: '#eec3a0', hair: '#6b3a1e', style: 'long', shirt: '#c65fa0', top: 'hoodie' };
const oppna = async (save) => {
  const p = await (await b.newContext({ viewport: { width: 1200, height: 760 } })).newPage(); p.setDefaultTimeout(30000);
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(([s, look]) => { if (sessionStorage.k) return; sessionStorage.k = 1; localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'fs', name: 'Miri', look, color: '#ffd23f' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 9, min: 720, money: 9000, hunger: 90, energy: 95, hygien: 90, home: 'lagenhet', fridge: {}, jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' }, ...s })); }, [save, LOOK]);
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&world=fs${Math.random().toString(36).slice(2)}`);
  await redo(p); return p;
};
const redo = async (p) => { await p.waitForFunction(() => !!window.SF?.game && SF.hasScene('sjoboden')); await p.waitForTimeout(500); };
const stang = (p) => p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const SAKER = ['minne_runa', 'minne_idris', 'minne_alma', 'minne_arvid', 'minne_noor', 'minne_mio'];

await Promise.all([
  (async () => {
    const p = await oppna({});
    // ---- ikonerna
    const i = await p.evaluate(async () => {
      const { KARTOR, PAL, ikonURL } = await import('/js/core/pixikon.js'); await import('/js/core/folkapp.js');
      const N = ['folk', 'stund', 'stund_tom', 'godis', ...['prata', 'present', 'bank', 'fika', 'middag', 'bio', 'hemma', 'klubb', 'sova', 'kurs'].map((x) => 'akt_' + x), ...['blomma', 'bulle', 'bok', 'skiva', 'pussel', 'gosedjur', 'verktyg', 'boll'].map((x) => 'pres_' + x)];
      return { n: N.length, fel: N.filter((n) => { const m = KARTOR[n]; return !m || m.length !== 16 || m.some((r) => r.length !== 16 || [...r].some((c) => c !== '.' && !PAL[c])) || !ikonURL(n).startsWith('data:image'); }), lika: new Set(N.map((n) => KARTOR[n]?.join(''))).size };
    });
    ok(i.n === 22 && !i.fel.length && i.lika === 22, `alla ${i.n} ikoner finns, är 16×16 och olika (${i.fel})`);
    // ---- de säljs inte och går inte att sälja, pantsätta, ge bort eller få i en present
    const s = await p.evaluate(async (S) => {
      const G = await import('/js/game.js'), K = await import('/js/scenes/ikea/kat.js'), g = SF.game, alla = [...S, 'vanfoto'];
      const o = { kat: alla.every((k) => G.knownKind(k) && G.katalogOf(k).shop === 'minne'), ikea: K.KAT().filter((k) => alla.includes(k.kind)).length };
      o.kop = alla.some((k) => g.buyFurniture(k).ok); g.storage.push(...alla.map((k) => ({ k, v: 0 }))); const n = g.storage.length, kr = g.money;
      o.salj = alla.some((k) => g.sellable({ k, v: 0 })) || g.sellStorage(n - 1); o.pant = !!g.pawnStorage(n - 1)?.ok; o.kvar = g.storage.length === n && g.money === kr; g.storage.length = 0;
      return o;
    }, SAKER);
    ok(s.kat && !s.ikea && !s.kop, 'minnessakerna finns i katalogen men säljs inte'); ok(!s.salj && !s.pant && s.kvar, 'de går inte att sälja eller pantsätta');
    const pr = await (await p.request.get(`http://localhost:${PORT}/js/core/presenter.js`)).text(); ok(/KATALOG\.filter\(\(k\) => !k\.shop/.test(pr), 'och kommer inte i presenterna');
    // ---- bästa vännen ger saken, den ställs ut med Möblera och finns kvar efter omladdning
    const h = await p.evaluate(async () => { const F = await import('/js/core/folk.js'), { INVANARE } = await import('/js/data/invanare.js'), g = SF.game; g.storage.length = 0;
      for (const id of [...['runa', 'idris', 'alma', 'arvid', 'noor', 'mio'], 'tyra', INVANARE.at(-1).id]) { F.folkOf(g).p[id] = { r: 100, s: 5, m: 1, d: { dag: 0 }, n: {}, kap: 5, sak: 0, minne: [], prat: 0 }; F.hamtaMinne(g, id); }
      g.save(); SF.roomSub = 0; SF.go('room'); return { k: g.storage.map((x) => x.k), v: g.storage.map((x) => x.v), sista: INVANARE.length - 1 }; });
    ok(SAKER.every((k) => h.k.includes(k)) && h.v.at(-1) === h.sista, `de sex sakerna och två foton ligger i förrådet (${h.k.length})`);
    await p.waitForTimeout(900);
    const ut = await p.evaluate(() => { const g = SF.game, d = SF.scene._debug, L = g.deco['lagenhet:0'], ute = []; L.length = 0;
      const X = { minne_alma: [150, 74], minne_arvid: [150, 130], minne_noor: [205, 130], minne_mio: [255, 130], minne_runa: [100, 170], minne_idris: [150, 175] }; let fx = 184;
      while (g.storage.length) { const it = g.storage[0], [x, y] = X[it.k] || [(fx += 24) - 24, 70]; if (!g.placeFromStorage(0, 0, x, y) && g.storage[0] === it) { g.storage.shift(); L.push({ k: it.k, v: it.v, x, y }); } ute.push(it.k); }
      g.save(); SF.go('room'); return { ute, fit: d.allFit?.() }; });
    ok(ut.ute.length === 8, 'alla åtta går att ställa ut'); await p.waitForTimeout(700); await p.screenshot({ path: OUT + 'hemma.png' });
    await p.reload(); await redo(p); await stang(p); await p.evaluate(() => { SF.roomSub = 0; SF.go('room'); }); await p.waitForTimeout(1200);
    const e = await p.evaluate(async () => { const g = SF.game, { ATLAS, furnArt } = await import('/js/scenes/room.js'), L = g.deco['lagenhet:0'];
      for (let i = 0; i < 40 && !(ATLAS.complete && ATLAS.naturalHeight > 520); i++) await new Promise((r) => setTimeout(r, 100));
      const px = (k, v) => { const a = furnArt(k, v), c = document.createElement('canvas'); c.width = a.sw; c.height = a.sh; const x = c.getContext('2d'); x.drawImage(a.img, a.sx, a.sy, a.sw, a.sh, 0, 0, a.sw, a.sh); return x.getImageData(0, 0, a.sw, a.sh).data.filter((q, i) => i % 4 === 3 && q).length; };
      const tomt = px('vanfoto', 30); await new Promise((r) => setTimeout(r, 400));   // (ett foto man ser hemma hos någon annan ritas när det behövs)
      return { L: L.map((d) => [d.k, d.v]), passar: SF.scene._debug.allFit?.(), px: L.map((d) => px(d.k, d.v)), tomt, sen: px('vanfoto', 30) }; });
    ok(SAKER.every((k) => e.L.some((d) => d[0] === k)) && e.L.filter((d) => d[0] === 'vanfoto').map((d) => d[1]).join() === `6,${h.sista}`, `allt står kvar efter omladdning, med rätt personer på fotona (${e.L.length})`);
    ok(e.px.every((n) => n > 200) && e.tomt === 0 && e.sen > 200, `allt är ritat (${e.px.join()}), och ett nytt foto ritas när det behövs`); ok(e.passar !== false, 'alla får plats enligt spelets regler');
    await p.screenshot({ path: OUT + 'hemma-omladdad.png' });
    // flytta till förrådet och tillbaka
    const f = await p.evaluate(() => { const g = SF.game, L = g.deco['lagenhet:0'], i = L.findIndex((d) => d.k === 'vanfoto' && d.v > 6); const v = L[i].v; g.decoToStorage(0, i); return g.storage.length === 1 && g.storage[0].k === 'vanfoto' && g.storage[0].v === v; });
    ok(f, 'ett foto går att lägga i förrådet och är samma person');
    await p.evaluate(async () => { const { openMusik } = await import('/js/core/hemmusik.js'); openMusik(SF, 'minne_noor', {}); }); ok(await p.evaluate(() => /Noors skivspelare/.test(document.querySelector('#modal').textContent)), 'Noors skivspelare spelar musik');
    await p.close();
  })(),
  (async () => { // ---- husdjuren: Djurhörnan → adoptera → hemma i pet mode
    const p = await oppna({});
    const a = await p.evaluate(async () => { const { SPECIES } = await import('/js/pets/sprite-data.js'), { utanKop } = await import('/js/pets/kopdjur.js'), S = await import('/js/pets/petmode-saker.js'), { petSize } = await import('/js/pets/sprites.js');
      return ['sengangare', 'axolotl'].map((sp) => ({ sp, ras: SPECIES[sp].breeds.length, saker: S.sakerFor(sp).length, h: petSize({ species: sp, breed: SPECIES[sp].breeds[0].id, stage: 'vuxen' }).h, gammal: utanKop(SPECIES.salamander).breeds.map((q) => q.id).join() })); });
    ok(a.every((x) => x.ras >= 2 && x.saker > 40 && x.h > 6), `båda har raser, saker och bilder (${a.map((x) => `${x.sp} ${x.ras}/${x.saker}`)})`); ok(a[0].gammal === 'eld', 'axolotlen säljs bara som egen art');
    for (const sp of ['sengangare', 'axolotl']) {
      await p.evaluate(async () => { const L = await import('/js/pets/petmode-lager.js'); L.pmStore().hjartan = 500; SF.go('petaffar'); }); await p.waitForTimeout(700); await stang(p);
      await p.evaluate((sp) => SF.scene._debug.tryckArt(sp), sp); await p.waitForTimeout(300); await p.screenshot({ path: OUT + `kop-${sp}.png` });
      await p.evaluate(() => { document.querySelector('#modal [data-namn]').value = 'Lugn'; [...document.querySelectorAll('#modal .btn-go')].at(-1).click(); }); await p.waitForTimeout(400);
      await p.evaluate(() => document.querySelector('#modal .btn-go').click()); await p.waitForTimeout(1300);
      const r = await p.evaluate(async (sp) => { const S = (await import('/js/pets/petmode-lager.js')).pmStore(); return { scen: SF.sceneName, djur: S.djur.map((q) => q.species), finns: S.djur.some((q) => q.species === sp) }; }, sp);
      ok(r.finns && r.scen === 'petmode', `${sp} går att adoptera och är hemma (${r.djur})`); await stang(p); await p.waitForTimeout(500); await p.screenshot({ path: OUT + `hemma-${sp}.png` });
    }
    await p.close();
  })(),
]);
ok(!errs.length, `inga sidfel ${errs.slice(0, 3).join(' | ')}`);
console.log(fel ? `${fel} FEL` : 'ALLT GRÖNT'); b.close(); setTimeout(() => process.exit(fel ? 1 : 0), 1000);
