// Funktionstest av 🏆 VECKANS DJURUTSTÄLLNING (js/pets/utstvecka.js + js/scenes/utstallning.js) mot en låtsasserver
// (?kbkpush=https://ut.test + page.route, som onskemal-test.mjs). Telefonens liggande läge (844 × 390).
//   1. poängen: tävling + skötsel + tricks (högst 160), kaninhoppningens poäng, ISO-veckan som servern räknar den
//   2. in i hallen: tavlan på väggen visar veckans tre första (en vän med sitt namn, andra som art och ras)
//   3. kattutställningen: resultatet visar veckopoängen, och bara art, ras och poängen skickas till servern – inget namn
//   4. ett sämre resultat samma vecka skickas inte (bara veckans bästa)
//   5. rutan med topplistan: tio rader, «Du och Misse», «Leos djur», inga andras djurnamn, min placering, hur poängen räknas
//   6. utan nät: listan från senast med en rad om det; aldrig hämtad → «Kunde inte hämta»; resultatet skickas igen sedan
//   7. ny vecka: förra veckans silver → pokal i förrådet, prispengar, merit i troféskåpet – en gång; topp 10 → blå pokal
//   8. engelska: rutan och tavlan är översatta; inga fel i sidan
//   node tools/utstvecka-test.mjs   (servern på 8788; annan port: SMOKE_PORT=8842). Bilder: tools/out/rapport-s6-utstallning/
import { createRequire } from 'module';
import crypto from 'node:crypto';
import fs from 'node:fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const UT = process.env.SHOTS_DIR || 'tools/out/rapport-s6-utstallning';
fs.mkdirSync(UT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const hash = (vid) => crypto.createHash('sha256').update('utst:' + vid).digest('hex').slice(0, 12);
function isoVecka(t) {   // (samma som servern)
  const d = new Date(t), dag = (d.getUTCDay() + 6) % 7;
  const tor = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dag + 3));
  const ar = tor.getUTCFullYear(), forsta = new Date(Date.UTC(ar, 0, 4));
  return `${ar}-W${String(1 + Math.round(((tor - forsta) / 864e5 - 3 + ((forsta.getUTCDay() + 6) % 7)) / 7)).padStart(2, '0')}`;
}

// ---------- låtsasservern ----------
const T1 = Date.parse('2026-12-16T12:00:00Z'), T2 = Date.parse('2026-12-22T12:00:00Z');
const V1 = isoVecka(T1), V2 = isoVecka(T2);
const JAG = { vid: '0a1b2c3d4e5f6a7b', hemlig: 'f'.repeat(32) }, LEO = '1122334455667788', HJ = hash(JAG.vid), HL = hash(LEO);
let nu = T1, natUppe = true;
const anrop = [];
const veckor = { [V1]: [] };
// nio andra djur den här veckan (en av dem är vännen Leo), poäng 150 → 70
for (let i = 0; i < 9; i++) veckor[V1].push({ h: i === 1 ? HL : hash('annan' + i), a: ['katt', 'hund', 'kanin'][i % 3], r: ['siames', 'golden', 'brun'][i % 3], p: 150 - i * 10, s: 90 - i * 10, sk: 30, tr: 30, t: i, namn: 'Pelle Hemlig' });
const lista = (v, h) => {
  const alla = (veckor[v] || []).slice().sort((a, b) => b.p - a.p || a.t - b.t);
  const i = alla.findIndex((x) => x.h === h);
  return { ok: true, vecka: v, slut: v < isoVecka(nu), antal: alla.length, topp: alla.slice(0, 10).map((x, j) => ({ plats: j + 1, h: x.h, a: x.a, r: x.r, p: x.p, s: x.s, sk: x.sk, tr: x.tr, namn: x.namn })), ...(i >= 0 ? { min: { plats: i + 1, p: alla[i].p } } : {}) };
};

const browser = await chromium.launch();
async function sida(lang = '') {
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  p.on('console', (m) => m.type() === 'error' && !/favicon|ERR_|404|Failed to load resource/.test(m.text()) && errs.push(m.text()));
  await p.route('https://ut.test/**', async (route) => {
    if (!natUppe) return route.abort();
    const u = new URL(route.request().url()), d = JSON.parse(route.request().postData() || '{}');
    anrop.push({ vag: u.pathname, d, q: u.search });
    let svar = { ok: false }, status = 200;
    if (u.pathname === '/utst/poang') {
      const v = isoVecka(nu), h = hash(d.vid), L = (veckor[v] ||= []), p0 = L.find((x) => x.h === h), pts = d.show + d.skotsel + d.tricks;
      if (p0 && p0.p >= pts) svar = { ok: true, vecka: v, h, bast: p0.p, ny: false };
      else { if (p0) Object.assign(p0, { p: pts, s: d.show, sk: d.skotsel, tr: d.tricks, t: nu }); else L.push({ h, a: d.art, r: d.ras, p: pts, s: d.show, sk: d.skotsel, tr: d.tricks, t: nu }); svar = { ok: true, vecka: v, h, bast: pts, ny: true }; }
    }
    if (u.pathname === '/utst/topp') svar = lista(u.searchParams.get('vecka') || isoVecka(nu), u.searchParams.get('h'));
    await route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(svar) });
  });
  await p.addInitScript((t) => { window.__presentNu = t; }, nu);
  const url = `http://localhost:${PORT}/index.html?nomenu&kbkpush=https://ut.test&world=uv${Date.now().toString(36)}${lang ? `&lang=${lang}` : ''}`;
  await p.goto(url);
  return { p, errs, ctx };
}
const { p, errs } = await sida();
const D = (fn, arg) => p.evaluate(fn, arg);
const until = async (fn, ms = 10000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn, arg).catch(() => false)) return true; await sleep(100); } return false; };
const stang = () => D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const shot = async (n) => { await D(() => { const t = document.querySelector('#toasts'); if (t) t.innerHTML = ''; document.querySelector('#modal:not(.hidden) .uv-resultat')?.scrollIntoView({ block: 'center' }); }).catch(() => {}); await p.screenshot({ path: `${UT}/${n}.png` }).catch(() => {}); };   // (utan notiser ovanpå)
await D(({ JAG, LEO }) => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'id-uv', name: 'Ulla', look: { skin: '#e0a97f' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_vanner', JSON.stringify({ 'id-uv': { ...JAG, lista: [{ vid: LEO, key: 'k', namn: 'Leo', look: {}, sedan: 1, sett: 1 }] } }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 5, min: 10 * 60, money: 3000, hunger: 90, energy: 100, home: 'husvagn', fridge: {}, jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' }, presenter: { dag: '2999-01-01', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } }));
}, { JAG, LEO });
await p.reload().catch(() => {});
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await sleep(1200); await stang();

// ---------- 1. poängen ----------
const ren = await D(async () => {
  const U = await import('/js/pets/utstvecka.js');
  const topp = { species: 'hund', hunger: 100, happy: 100, frisyr: { d: 5 }, klinik: 4, agil: 20, minne: { lek: 99, boll: 99, klapp: 99 } };
  return {
    max: U.veckoPoang(topp, 100, 5, { messes: [] }), min: U.veckoPoang({ species: 'katt' }, 0, 5, { messes: [{ by: 'katt', home: undefined }] }),
    rent: U.skotselPoang({ species: 'katt', hunger: 100, happy: 100, home: 'h' }, 5, { messes: [] }), smutsigt: U.skotselPoang({ species: 'katt', hunger: 100, happy: 100, home: 'h' }, 5, { messes: [{ by: 'katt', home: 'h' }] }),
    hopp: [U.hoppPoang(0, 17), U.hoppPoang(0, 23), U.hoppPoang(8, 30), U.hoppPoang(40, 99)], vecka: U.isoVecka(), forra: U.isoVecka(undefined, true),
    hundTrick: U.trickPoang({ species: 'hund', minne: { lek: 99, boll: 99, klapp: 99 }, agil: 0 }), kattTrick: U.trickPoang({ species: 'katt', minne: { lek: 99 } }),
  };
});
ok(ren.max.p === 160 && ren.max.show === 100 && ren.max.skotsel === 30 && ren.max.tricks === 30, `en perfekt hund ger högst 160 (${JSON.stringify(ren.max)})`);
ok(ren.min.p === 10 && ren.min.skotsel === 0 && ren.min.tricks === 0, `ett djur utan skötsel ger 10 (${JSON.stringify(ren.min)})`);
ok(ren.rent - ren.smutsigt === 6, `en olycka kvar hemma drar ner skötseln (${ren.rent} → ${ren.smutsigt})`);
ok(ren.hundTrick === 14 && ren.kattTrick === 30, `tricks: hunden behöver agility för de sista 16 (${ren.hundTrick}), katten leker sig till 30 (${ren.kattTrick})`);
ok(JSON.stringify(ren.hopp) === '[100,80,12,10]', `kaninhoppningen: felfritt och snabbt 100, fel och tid drar ner (${ren.hopp})`);
ok(ren.vecka === V1 && ren.forra === isoVecka(T1 - 7 * 864e5), `veckan räknas som servern (${ren.vecka})`);

// ---------- 2. in i hallen ----------
const ids = await D(async () => {
  const { petStore } = await import('/js/pets/sim.js');
  const S = petStore(), d = SF.game.day;
  const k = S.adopt('katt', 'skogkatt', 'hona', 'Misse', SF.game.home, { day: d - 30 });
  Object.assign(k, { stage: 'vuxen', hunger: 95, happy: 95, frisyr: { s: 'lejon', f: 'rosa', d }, minne: { sett: Date.now(), klapp: 40, lek: 12, boll: 6 } });
  S.save();
  return { katt: k.id };
});
await D(() => { SF.tassFran = { y: 292 }; SF.go('tassbacken'); }); await sleep(1500);
await D(() => SF.scene._debug.teleport(645, 196)); await sleep(300);
await D(() => SF.scene._debug.act('hall'));
ok(await until(() => SF.sceneName === 'utstallning', 8000), 'in i utställningshallen');
ok(await until(() => (SF.scene._debug.tavla?.() || []).length === 3, 8000), 'tavlan på väggen har hämtat veckans tre första');
const tv = await D(() => SF.scene._debug.tavla());
ok(tv[0].p === 150 && tv[1].van === 'Leo' && !tv[0].van && !tv[0].du, `tavlan: ettan 150 p, tvåan är vännen Leo (${JSON.stringify(tv)})`);
ok(await D(() => SF.scene._debug.spots().includes('topplista')), 'tavlan går att trycka på (VECKANS TOPPLISTA)');
await D(() => SF.scene._debug.teleport(440, 100)); await sleep(900);
await shot('hall-tavla');

// ---------- 3. kattutställningen ----------
anrop.length = 0;
await D(() => SF.scene._debug.act('anmalan'));
await until(() => !!document.querySelector('#modal [data-anmal]'), 6000);
await D((id) => document.querySelector(`#modal [data-anmal="${id}"]`).click(), ids.katt); await sleep(500);
await D(() => SF.scene._debug.tillPose());
await until(() => SF.scene._debug.show()?.fas === 'pose', 5000);
for (let i = 0; i < 3; i++) {
  await until((i) => SF.scene._debug.show()?.forsok === i, 5000, i);
  await D(() => { SF.scene._debug.centrera(); SF.scene.down(190, 120); });
  await sleep(250);
}
ok(await until(() => !!document.querySelector('#modal:not(.hidden) .uv-resultat'), 15000), 'resultatet visar veckans djurutställning');
const res = await D(() => document.querySelector('#modal:not(.hidden) .uv-resultat').textContent);
ok(/Veckans djurutställning: \d+ \+ 🧼 \d+ \+ 🎩 \d+ = \d+ p – ditt bästa i veckan!/.test(res), `«${res.trim()}»`);
await sleep(300); await shot('resultat-veckopoang');
ok(await until(() => true) && anrop.some((a) => a.vag === '/utst/poang'), 'veckans bästa skickas till servern');
const sand = anrop.find((a) => a.vag === '/utst/poang')?.d || {};
ok(Object.keys(sand).sort().join(',') === 'art,hemlig,ras,show,skotsel,tricks,vid', `bara id, nyckel, art, ras och poängen skickas (${Object.keys(sand).join(',')})`);
ok(!/Misse|Ulla/.test(JSON.stringify(anrop.filter((a) => a.vag.startsWith('/utst/')))), 'varken djurets eller figurens namn skickas till topplistan');
ok(sand.art === 'katt' && sand.ras === 'skogkatt' && sand.show >= 10 && sand.show <= 100 && sand.skotsel <= 30 && sand.tricks <= 30, `poängen: ${sand.show} + ${sand.skotsel} + ${sand.tricks}`);
const minPoang = sand.show + sand.skotsel + sand.tricks;
await stang();

// ---------- 4. ett sämre resultat ----------
anrop.length = 0;
const r2 = await D(async (id) => { const U = await import('/js/pets/utstvecka.js'); const { petStore } = await import('/js/pets/sim.js'); return U.utstResultat(SF, petStore().petById(id), 20, petStore()); }, ids.katt);
await sleep(500);
ok(r2 && r2.ny === false && r2.bast === minPoang && !anrop.some((a) => a.vag === '/utst/poang'), `ett sämre resultat (${r2?.p} p) skickas inte – bästa är ${r2?.bast}`);

// ---------- 5. rutan med topplistan ----------
await D(() => SF.scene._debug.act('topplista'));
ok(await until(() => document.querySelectorAll('#modal:not(.hidden) .uv-rad').length === 10 && !!document.querySelector('#modal .uv-du'), 8000), 'rutan visar de tio bästa, med mitt djur');
const ruta = await D(() => ({ h: document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || '', text: document.querySelector('#modal .uv-yta').innerText, du: document.querySelector('#modal .uv-du')?.innerText || '' }));
ok(/Veckans djurutställning/.test(ruta.h), `rubriken «${ruta.h}»`);
ok(/Du och Misse/.test(ruta.du) && new RegExp(`${minPoang} p`).test(ruta.du), `min rad: «${ruta.du.replace(/\s+/g, ' ')}»`);
ok(/Leos djur/.test(ruta.text), 'vännens djur står med vännens namn');
ok(!/Pelle|Hemlig/.test(ruta.text), 'andras namn visas aldrig (bara art och ras), även om servern skulle skicka något');
ok(/Siames/.test(ruta.text) && /Golden retriever/.test(ruta.text), 'de andra djuren står som art och ras');
ok(/Du ligger på plats \d+ av 10/.test(ruta.text), 'min placering och antalet deltagare');
ok(/skötsel \(mätt, glad/.test(ruta.text) && /veckopokal i troféskåpet/.test(ruta.text), 'rutan förklarar poängen och veckopokalen');
ok(!/köp|Köp|butik/i.test(ruta.text), 'inget om att köpa något');
await shot('topplista');
await stang();

// ---------- 6. utan nät ----------
natUppe = false;
await D(() => SF.scene._debug.act('topplista'));
ok(await until(() => /Kunde inte hämta den nya listan/.test(document.querySelector('#modal .uv-yta')?.innerText || ''), 8000), 'utan nät: listan från senast, med en rad om att den inte gick att hämta');
ok(await D(() => document.querySelectorAll('#modal .uv-rad').length === 10), 'den sparade listan visas ändå');
await shot('topplista-utan-nat');
await stang();
// ett nytt rekord utan nät skickas när nätet är tillbaka
const r3 = await D(async (id) => { const U = await import('/js/pets/utstvecka.js'); const { petStore } = await import('/js/pets/sim.js'); return U.utstResultat(SF, petStore().petById(id), 100, petStore()); }, ids.katt);
ok(r3?.ny, `nytt veckorekord utan nät (${r3?.p} p)`);
await sleep(500);
const ejSkickad = await D(() => Object.values(JSON.parse(localStorage.getItem('snabbfilen_utstvecka') || '{}'))[0]);
ok(ejSkickad.skickad < ejSkickad.bast.p, 'resultatet står som inte skickat');
natUppe = true; anrop.length = 0;
await D(async () => { const U = await import('/js/pets/utstvecka.js'); await U.utstSkicka(SF); });
ok(anrop.some((a) => a.vag === '/utst/poang' && a.d.show === 100), 'när nätet är tillbaka skickas det');
const nyPoang = 100 + sand.skotsel + sand.tricks;
// en spelare som aldrig har hämtat listan, utan nät
natUppe = false;
await D(() => { const a = JSON.parse(localStorage.getItem('snabbfilen_utstvecka')); for (const r of Object.values(a)) r.topp = {}; localStorage.setItem('snabbfilen_utstvecka', JSON.stringify(a)); });
await D(() => SF.scene._debug.act('topplista'));
ok(await until(() => /Kunde inte hämta topplistan/.test(document.querySelector('#modal .uv-yta')?.innerText || ''), 8000), 'aldrig hämtad och utan nät: «Kunde inte hämta topplistan»');
await stang();
natUppe = true;

// ---------- 7. ny vecka: veckopokalen ----------
// (förra veckans slutliga lista: jag är tvåa efter ettan med 150 – om mitt nya rekord är under 150)
nu = T2;
await D((t) => { window.__presentNu = t; }, T2);
const fore = await D(() => ({ money: SF.game.money, pokal: SF.game.storage.filter((s) => s.k === 'pokal').length, mer: (SF.game.meriter || []).length }));
const plats1 = lista(V1, HJ).min?.plats;
const fick = await D(async () => { const U = await import('/js/pets/utstvecka.js'); return U.kollaVeckopokal(SF); });
ok(fick.length === 1 && fick[0].v === V1 && fick[0].plats === plats1, `förra veckan (${V1}): plats ${plats1} → veckopokal (${JSON.stringify(fick)})`);
const efter = await D(() => ({ money: SF.game.money, pokal: SF.game.storage.filter((s) => s.k === 'pokal').map((s) => s.v), mer: (SF.game.meriter || []).slice(-1)[0], h: document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || '', t: document.querySelector('#modal:not(.hidden) .uv-pokal')?.textContent || '' }));
const PRIS = [1000, 600, 400, 200][Math.min(3, plats1 - 1)];
ok(efter.money - fore.money === PRIS, `prispengar ${PRIS} (${efter.money - fore.money})`);
ok(efter.mer?.typ === 'vecka' && efter.mer.plats === Math.min(4, plats1) && efter.mer.klass === V1 && efter.mer.vem === 'Misse', `meriten i troféskåpet (${JSON.stringify(efter.mer)})`);
ok(plats1 > 3 || efter.pokal.length === fore.pokal + 1, 'plats 1–3: en pokal i förrådet');
ok(/pokal/i.test(efter.h) && new RegExp(`Misse kom på plats ${plats1}`).test(efter.t), `rutan: «${efter.h}» «${efter.t}»`);
await shot('veckopokal');
await stang();
const igen = await D(async () => { const U = await import('/js/pets/utstvecka.js'); return U.kollaVeckopokal(SF); });
ok(igen.length === 0 && (await D(() => SF.game.money)) === efter.money, 'pokalen delas ut en gång');
// topp 10 (plats 4–10): blå pokal i skåpet, ingen pokal i förrådet
veckor[V1].forEach((x) => { if (x.h !== HJ && x.p < 200) x.p += 200; });   // (alla andra före mig: plats 10)
await D((V1) => { const a = JSON.parse(localStorage.getItem('snabbfilen_utstvecka')); for (const r of Object.values(a)) delete r.klar[V1]; localStorage.setItem('snabbfilen_utstvecka', JSON.stringify(a)); }, V1);
const f2 = await D(async () => { const U = await import('/js/pets/utstvecka.js'); return U.kollaVeckopokal(SF); });
const e2 = await D(() => ({ mer: (SF.game.meriter || []).slice(-1)[0], h: document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || '' }));
ok(f2[0]?.plats === 10 && e2.mer.plats === 4 && /Topp 10/.test(e2.h), `plats 10 → topp 10-pokalen (${JSON.stringify(e2.mer)} «${e2.h}»)`);
await stang();
// troféskåpet: «Mina meriter» visar veckopokalen
await D(async () => { const { openMeriter } = await import('/js/core/meriter.js'); openMeriter(SF); });
const mer = await D(() => document.querySelector('#modal .plist')?.innerText || '');
ok(/Veckans djurutställning/.test(mer) && /vecka 51/.test(mer) && /🏅/.test(mer), `Mina meriter: veckopokalen med veckan («${mer.split('\n').slice(0, 2).join(' | ')}»)`);
await stang();
// ny vecka i hallen: veckans lista är tom för mig, förra veckans står under
await D(() => SF.scene._debug.act('topplista'));
ok(await until(() => /Förra veckan \(vecka 51\)/.test(document.querySelector('#modal .uv-yta')?.innerText || ''), 8000), 'ny vecka: rutan visar förra veckans tre första');
ok(/inte tävlat den här veckan/.test(await D(() => document.querySelector('#modal .uv-yta').innerText)), 'ny vecka: «Du har inte tävlat den här veckan än»');
await shot('topplista-ny-vecka');
await stang();
// troféskåpets bild (möbelarket) ritas med den blå pokalen
const skap = await D(async () => { const { FRAMES } = await import('/js/data/frames.js'); return !!FRAMES.trofeskap0; });
ok(skap, 'troféskåpet finns i möbelarket');
ok(!errs.length, `inga fel i sidan${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);

// ---------- 8. engelska ----------
nu = T1; natUppe = true;
const E = await sida('en');
await E.p.evaluate(({ JAG, LEO }) => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id: 'id-uv', name: 'Ulla', look: { skin: '#e0a97f' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_vanner', JSON.stringify({ 'id-uv': { ...JAG, lista: [{ vid: LEO, key: 'k', namn: 'Leo', look: {}, sedan: 1, sett: 1 }] } }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 5, min: 10 * 60, money: 3000, hunger: 90, energy: 100, home: 'husvagn', fridge: {}, jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' }, presenter: { dag: '2999-01-01', antal: 0, ko: [] }, mysterium: { kap: 7, steg: 0, klar: '2000-01-01', hittat: [] } }));
}, { JAG, LEO });
await E.p.reload().catch(() => {});
await E.p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
await sleep(1200);
await E.p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
await E.p.evaluate(() => SF.go('utstallning')); await sleep(1500);
await E.p.evaluate(() => SF.scene._debug.teleport(440, 100)); await sleep(1200);
await E.p.evaluate(() => { const t = document.querySelector('#toasts'); if (t) t.innerHTML = ''; }); await E.p.screenshot({ path: `${UT}/hall-tavla-en.png` }).catch(() => {});
await E.p.evaluate(() => SF.scene._debug.act('topplista'));
await E.p.waitForFunction(() => document.querySelectorAll('#modal:not(.hidden) .uv-rad').length >= 9, null, { timeout: 8000 }).catch(() => {});
const en = await E.p.evaluate(() => ({ h: document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || '', t: document.querySelector('#modal .uv-yta')?.innerText || '', miss: [...(window.__i18nMiss || [])] }));
ok(!/Veckans|tävling|skötsel/.test(en.h + en.t) && en.t.length > 100, `engelska: «${en.h}» – «${en.t.split('\n')[0]}»`);
const missUt = en.miss.filter((m) => /vecka|Vecka|topp|TOPP|tävl|skötsel|pokal|DU|INGA/.test(m));
ok(!missUt.length, `engelska: inga saknade texter${missUt.length ? ': ' + missUt.slice(0, 4).join(' | ') : ''}`);
await E.p.evaluate(() => { const t = document.querySelector('#toasts'); if (t) t.innerHTML = ''; }); await E.p.screenshot({ path: `${UT}/topplista-en.png` }).catch(() => {});
ok(!E.errs.length, `engelska: inga fel i sidan${E.errs.length ? ': ' + E.errs.slice(0, 3).join(' | ') : ''}`);

await browser.close();
console.log(fails ? `\n✗ ${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
