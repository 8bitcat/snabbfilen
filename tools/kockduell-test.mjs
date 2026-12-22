// Funktionstest av 🏆 KOCKDUELLEN (js/core/kockduell.js, js/core/kockduell-spar.js, köket js/scenes/koket.js,
// fliken i spisrutan js/scenes/kok.js – matlagningsrapportens förslag s4):
//   1. reglerna: dagarna (varje dag 23 dec–24 jan, sedan fre–sön), dagens rätt (samma för alla, ny varje dag), straffet för fel, stjärnorna,
//      Kocken Pixel (spöktiden), SMS-märkningen (och att servern inte stryker den)
//   2. robotarna ser ingenting utan testdatum, och inget utanför händelsen
//   3. fliken Kockduellen i spisrutan: dagens rätt, målen, motståndaren → Starta duellen
//   4. köket: 3-2-1 (inget går att trycka utom X), klockan, ett fel = +3 s, rutan innanför det synliga
//   5. hela duellen genom att följa pilen → garnering → resultatrutan med stjärnor; inga råvaror går åt
//   6. motståndaren: jobbkanalen (staden, vän, partnern), SMS-utmaningen från en vän, fel dag/rätt räknas inte
//   7. målet går att nå: varje rätt i duellen med ett lugnt tempo (1,2 s per tryck) ger ★★★, långsamt (3 s) inte
//   8. sparfilen: en gammal sparfil får en tom duell, skräp tvättas bort, tiden finns kvar efter omladdning
//   9. sluta mitt i: inget sparas
// Skärmbilder i liggande telefon (844×390, fyll-läget) i tools/out/kockduell/.
//   node tools/kockduell-test.mjs      (servern på 8788; annan port: SMOKE_PORT=8791 eller PORT=…)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out', 'kockduell') + path.sep;
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fails++; };
const errs = [];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load resource/i.test(m.text()) && errs.push(m.text()));
const sleep = (ms) => p.waitForTimeout(ms);
const until = async (fn, ms = 9000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn, arg)) return true; await sleep(80); } return false; };
const shot = (name) => p.screenshot({ path: OUT + name + '.png' });
const AV = { name: 'Kocken', look: { skin: '#eec3a0', hair: '#d9a95c', style: 'wavy', shirt: '#7a1e2e', pants: '#1c1c1c' }, color: '#ffd23f' };
const SAVE = (extra = {}) => ({ v: 1, day: 3, min: 10 * 60, money: 3000, hunger: 40, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false, lycka: 40, skafferi: { agg: 2, ost: 1 }, mal: { rik: 'latt', lycka: 'latt', utb: 'latt', karr: 'latt' }, presenter: { dag: '2099-01-01-k', antal: 0, ko: [] }, ...extra });
const DATUM = '2027-01-07T10:00';
const start = async (save, q = `&datum=${DATUM}`, rensa = true) => {
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&mobfill=1${q}&world=kd${Date.now().toString(36)}`);
  if (rensa) await p.evaluate(([s, av]) => { localStorage.clear(); localStorage.setItem('snabbfilen_avatar', JSON.stringify(av)); localStorage.setItem('snabbfilen_save1', JSON.stringify(s)); }, [save, AV]);
  await p.reload();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  await sleep(900);
  await p.evaluate(() => { const m = document.querySelector('#modal'); if (m && !m.classList.contains('hidden')) { m.classList.add('hidden'); m.innerHTML = ''; } document.querySelectorAll('#toasts > *').forEach((t) => t.remove()); });
};
const modalText = () => p.evaluate(() => (document.querySelector('#modal:not(.hidden)')?.innerText || ''));
const K = (fn, ...a) => p.evaluate(([fn, a]) => SF.scene._debug[fn](...a), [fn, a]);
// följ pilen: ett tryck var klickS sekund (spelets egen klocka). Svar: antal tryck
const folj = (klickS) => p.evaluate(async (klickS) => {
  const d = SF.scene._debug; let n = 0;
  for (let i = 0; i < 2000; i++) {
    const s = d.state();
    if (s.finished) break;
    if (s.duell?.nedrakning) { d.skip(0.1); continue; }
    if (!s.target) { d.skip(0.25); continue; }
    d.click(s.target); n++; d.skip(klickS);
  }
  return n;
}, klickS);

// ---------- 1. reglerna ----------
await start(SAVE());
const R1 = await p.evaluate(async () => {
  const KD = await import('/js/core/kockduell.js'), { STEG } = await import('/js/scenes/koket.js'), { receptOf } = await import('/js/game.js');
  const d = (s) => new Date(s).getTime();
  const DAGAR = { '2026-12-12T12:00': 0, '2026-12-22T23:55': 0, '2026-12-23T00:05': 1, '2026-12-31T12:00': 1, '2027-01-10T12:00': 1, '2027-01-24T23:55': 1, '2027-01-25T00:05': 0, '2027-01-28T12:00': 0, '2027-01-29T00:05': 1,
    '2027-01-31T23:55': 1, '2027-02-01T00:05': 0, '2027-02-10T12:00': 0, '2027-02-13T12:00': 1, '2027-04-02T12:00': 1, '2027-07-08T12:00': 0, '2027-12-24T12:00': 1, '2027-12-27T12:00': 0 };
  const oppet = Object.entries(DAGAR).filter(([s, v]) => KD.kdOppet(d(s)) !== !!v).map(([s]) => s);
  const ratter = Array.from({ length: 14 }, (_, i) => KD.dagensRatt(new Date(2026, 11, 23 + i, 12).getTime()));
  // helgerna räknar vidare i samma lista: fem helger i rad (15 dagar) hinner ha alla 14 rätterna
  const helger = new Set(); for (let v = 0; v < 5; v++) for (let i = 0; i < 3; i++) helger.add(KD.dagensRatt(new Date(2027, 0, 29 + v * 7 + i, 12).getTime()));
  const samma = KD.dagensRatt(d('2027-01-07T00:10')) === KD.dagensRatt(d('2027-01-07T23:50'));
  const finns = KD.DUELL_RATTER.every((r) => STEG[r] && receptOf(r));
  const par = Object.fromEntries(KD.DUELL_RATTER.map((r) => [r, KD.malTid(r)]));
  const r = 'omelett', P = KD.malTid(r);
  const st = [KD.stjarnor(P, r), KD.stjarnor(P + 0.1, r), KD.stjarnor(P * 1.5, r), KD.stjarnor(P * 1.5 + 0.1, r)];
  const tot = KD.total(40.04, 2);
  const sp1 = KD.spoke(r, '2027-01-07'), sp2 = KD.spoke(r, '2027-01-07');
  const b = { r: 'pannkakor', s: 83.4, fel: 2, st: 2 };
  const text = KD.utmaningsText(b), las = KD.lasMarkning(text);
  // servern (server/kbk-push/src/index.js renSms) stryker sex siffror i rad och kortar till 120 tecken
  const ren = (t) => [...String(t).replace(/\+?\d(?:[\s-]?\d){5,}/g, '***').replace(/\s+/g, ' ').trim()].slice(0, 120).join('');
  const alla = KD.DUELL_RATTER.map((x) => ren(KD.utmaningsText({ r: x, s: 3599.9, fel: 99, st: 1 }))).every((t) => { const k = KD.lasMarkning(t); return k && k.fel === 99 && Math.abs(k.s - 3599.9) < 0.01; });
  return { oppet, helger: helger.size, ratter, samma, finns, par, P, st, tot, sp1, sp2, text, las, alla, len: [...text].length, tid: KD.tidText(83.4) };
});
ok(!R1.oppet.length, `öppen varje dag 23 dec 2026–24 jan 2027, sedan fredag–söndag${R1.oppet.length ? ' – fel: ' + R1.oppet : ''}`);
ok(R1.helger === 14, `helgerna går igenom alla rätter (${R1.helger})`);
ok(new Set(R1.ratter).size === 14 && R1.samma && R1.finns, `en ny rätt varje dag, samma hela dagen, alla finns i köket (${R1.ratter.join(', ')})`);
ok(Object.values(R1.par).every((x) => x >= 15 && x <= 240), `målen är rimliga: ${Object.entries(R1.par).map(([k, v]) => `${k} ${v}s`).join(', ')}`);
ok(JSON.stringify(R1.st) === '[3,2,2,1]', `stjärnorna: högst målet ★★★, högst 1,5 × målet ★★, annars ★ (${R1.st})`);
ok(R1.tot === 46, `två fel = +6 sekunder (40,04 s → ${R1.tot})`);
ok(R1.sp1.s === R1.sp2.s && R1.sp1.s > R1.P && R1.sp1.s < R1.P * 1.5 && R1.sp1.namn === 'Kocken Pixel', `Kocken Pixel: samma tid för alla samma dag, strax över målet (${R1.sp1.s} s, målet ${R1.P} s)`);
ok(R1.las && R1.las.r === 'pannkakor' && R1.las.s === 83.4 && R1.las.fel === 2 && R1.len <= 120 && R1.tid === '1:23', `SMS:et: «${R1.text}» (${R1.len} tecken) går att läsa tillbaka`);
ok(R1.alla, 'märkningen överlever serverns tvätt (inga sex siffror i rad, får plats på 120 tecken) för alla rätter');

// ---------- 2. robotarna ser inget utan testdatum ----------
await start(SAVE(), '');
const R2 = await p.evaluate(async () => { const KD = await import('/js/core/kockduell.js'); (await import('/js/scenes/kok.js')).openKok(SF, 'duell'); const t = document.querySelector('#modal').innerText; return { aktiv: KD.kdAktiv(), flik: !!document.querySelector('#modal [data-tab="duell"]'), t: t.slice(0, 40) }; });
ok(!R2.aktiv && !R2.flik && /Laga mat/.test(R2.t), 'utan testdatum: ingen duell och ingen flik (fliken faller tillbaka på Spisen)');
await start(SAVE(), '&datum=2027-02-10T10:00');
const R2b = await p.evaluate(async () => { (await import('/js/scenes/kok.js')).openKok(SF, 'laga'); return { flik: !!document.querySelector('#modal [data-tab="duell"]'), banner: !!document.querySelector('#modal .kd-banner') }; });
ok(!R2b.flik && !R2b.banner, 'onsdag 10 februari: ingen duell');

// ---------- 3. fliken i spisrutan ----------
await start(SAVE());
const R3 = await p.evaluate(async () => {
  const KD = await import('/js/core/kockduell.js'); (await import('/js/scenes/kok.js')).openKok(SF, 'laga');
  const banner = document.querySelector('#modal .kd-banner')?.innerText || '';
  return { banner, flik: !!document.querySelector('#modal [data-tab="duell"]'), ratt: KD.dagensRatt() };
});
ok(R3.flik && /Kockduellen.*pågår.*Omelett/s.test(R3.banner), `Spisen: fliken 🏆 Kockduellen och raden «${R3.banner.replace(/\s+/g, ' ')}»`);
await p.evaluate(() => document.querySelector('#modal .kd-banner [data-tab="duell"]').click());
await sleep(500);
const t3 = await modalText();
ok(/Dagens rätt: .*Omelett/.test(t3) && /⭐⭐⭐ på högst \d:\d\d/.test(t3) && /Din motståndare: Kocken Pixel/.test(t3) && /Starta duellen/.test(t3), 'fliken: dagens rätt, målen, motståndaren (Kocken Pixel) och Starta duellen');
const knapp = await p.evaluate(() => { const r = document.querySelector('#modal [data-duell]').getBoundingClientRect(); return { w: r.width, h: r.height }; });
ok(knapp.w >= 44 && knapp.h >= 30, `Starta-knappen är lätt att träffa (${Math.round(knapp.w)}×${Math.round(knapp.h)} pt)`);
await shot('01-fliken');
const sk0 = await p.evaluate(() => ({ ...SF.game.skafferi }));
await p.evaluate(() => document.querySelector('#modal [data-duell]').click());
await until(() => SF.sceneName === 'koket' && !!SF.scene?._debug, 9000);

// ---------- 4. köket: 3-2-1, klockan, felen ----------
const s4a = await K('state');
ok(s4a.duell && s4a.duell.nedrakning && s4a.recipe === 'omelett' && s4a.portions === 1, 'köket öppnas i duelläge med 3-2-1 (omelett, en portion)');
const blockerat = await p.evaluate(() => { const d = SF.scene._debug; return { ing: d.click('ing:agg'), avbryt: !!d.rect('avbryt') }; });
const s4b = await K('state');
ok(!blockerat.ing && blockerat.avbryt && !s4b.hand && s4b.duell.sek === 0, 'under 3-2-1 går inget att ta (bara X finns), klockan står på 0');
await K('skip', 1.2);
await shot('02-nedrakning');
await K('skip', 2);
const s4c = await K('state');
ok(!s4c.duell.nedrakning && s4c.duell.sek > 0 && s4c.duell.sek < 2.5, `efter 3-2-1 går klockan (${s4c.duell.sek.toFixed(2)} s)`);
await K('click', 'tallrik');   // fel sak: tom hand på tallriken → «inte nu»
const s4d = await K('state');
ok(s4d.duell.fel === 1 && Math.abs(s4d.duell.total - (s4d.duell.sek + 3)) < 0.11, `ett fel = +3 s på klockan (${s4d.duell.sek.toFixed(1)} s + 3 = ${s4d.duell.total})`);
// rutan med klockan ligger innanför det synliga (fyll-läget beskär köket) och tar inte över någon knapp
const hud = await p.evaluate(() => ({ safe: { ...SF.view.safe }, avbryt: SF.scene._debug.rect('avbryt') }));
ok(hud.safe.x1 >= 381 - 3 && hud.avbryt[2] - hud.avbryt[0] >= 22 && hud.avbryt[3] - hud.avbryt[1] >= 20, `X och klockrutan innanför det synliga (safe ${JSON.stringify(hud.safe)})`);
await K('skip', 6);
await K('click', 'ing:agg');
await K('skip', 0.4);
await shot('03-duellen-pagar');

// ---------- 5. hela duellen ----------
const tryck = await folj(1.2);
const s5 = await K('state');
ok(s5.finished && s5.garn.open && s5.duell.sek > 5, `duellen klar efter ${tryck} tryck – klockan stannade på ${s5.duell.sek.toFixed(1)} s, garneringen öppen`);
const stopp = s5.duell.sek;
await K('skip', 1);
ok((await K('state')).duell.sek === stopp, 'klockan står still medan man garnerar');
await K('click', 'garn:persilja');
await K('skip', 2);
ok(await until(() => /Kockduellen/.test(document.querySelector('#modal:not(.hidden) .dlg-head')?.textContent || ''), 5000), 'resultatrutan kommer efter garneringen');
const t5 = await modalText();
const G5 = await p.evaluate(async () => { const KD = await import('/js/core/kockduell.js'); return { kd: JSON.parse(JSON.stringify(SF.game.kockduell)), sk: { ...SF.game.skafferi }, kockat: { ...SF.game.kockat }, tot: KD.stjarnorTotalt(SF.game), dag: KD.kdDag() }; });
const b5 = G5.kd.dagar[G5.dag];
ok(b5 && b5.r === 'omelett' && b5.fel === 1 && b5.st >= 1 && b5.st <= 3 && Math.abs(b5.s - (stopp + 3)) < 0.2, `tiden sparas: ${JSON.stringify(b5)}`);
ok(/[⭐☆]{3}/.test(t5) && /Din tid: \d:\d\d/.test(t5) && /\(1 fel = \+3 s\)/.test(t5) && /Kocken Pixel: \d:\d\d \(.*spöktid\)/.test(t5) && /stjärnor i Kockduellen: \d/.test(t5), `resultatrutan: stjärnor, tid, felen, mot Kocken Pixel («${t5.replace(/\s+/g, ' ').slice(0, 160)}»)`);
ok(G5.tot === b5.st, `stjärnorna räknas ihop (${G5.tot})`);
ok(JSON.stringify(G5.sk) === JSON.stringify(sk0) && !G5.kockat.omelett, 'inga råvaror gick åt hemma och kockvanan räknas inte (duellen står för maten)');
ok(!/köp|kr\b|Butiken/i.test(t5), 'inget om köp i resultatrutan');
await sleep(500);
await shot('04-resultat');
const ryms = await p.evaluate(() => { const b = document.querySelector('#modal .dlg-body'); return b.scrollHeight - b.clientHeight; });
ok(ryms <= 4, `hela resultatet syns utan att rulla (${ryms} px över)`);
await p.evaluate(() => [...document.querySelectorAll('#modal button')].find((b) => /Tack/.test(b.textContent)).click());
ok(await until(() => SF.sceneName === 'room', 6000), '«Tack!» → hem till rummet');

// ---------- 6. motståndaren ----------
const R6 = await p.evaluate(async () => {
  const KD = await import('/js/core/kockduell.js'), V = await import('/js/net/vanner.js');
  const g = SF.game, dag = KD.kdDag(), r = KD.dagensRatt(), P = KD.malTid(r);
  g.kockduell.mot = [];
  const ut = {};
  KD.kdJobb({ from: 'p1', m: { k: 'kd', t: 'tid', dag, r, s: P + 20, fel: 0, namn: 'Stina', vi: '', key: 'k-stina' } });
  ut.stad = KD.motstandare(g);
  KD.kdJobb({ from: 'p2', m: { k: 'kd', t: 'tid', dag, r, s: P / 10, fel: 0, namn: 'Fuskis', key: 'k-fusk' } });   // orimligt snabbt
  KD.kdJobb({ from: 'p3', m: { k: 'kd', t: 'tid', dag: '2027-01-06', r, s: P, fel: 0, namn: 'Igår', key: 'k-igar' } });   // fel dag
  KD.kdJobb({ from: 'p4', m: { k: 'kd', t: 'tid', dag, r: 'chili', s: P, fel: 0, namn: 'Chili', key: 'k-chili' } });   // fel rätt
  ut.bara = g.kockduell.mot.map((m) => m.namn);
  V.vanLaggTill(SF.avatar, { vid: 'aaaaaaaaaaaaaaaa', key: 'k-lisa', namn: 'Lisa', look: null });
  KD.kdJobb({ from: 'p5', m: { k: 'kd', t: 'tid', dag, r, s: P + 40, fel: 1, namn: 'Lisa', vi: 'aaaaaaaaaaaaaaaa', key: 'k-lisa' } });
  ut.van = KD.motstandare(g);
  g.relation = { vid: 'bbbbbbbbbbbbbbbb', namn: 'Alex' };
  KD.kdJobb({ from: 'p6', m: { k: 'kd', t: 'tid', dag, r, s: P + 60, fel: 0, namn: 'Alex', vi: 'bbbbbbbbbbbbbbbb', key: 'k-alex' } });
  ut.ihop = KD.motstandare(g);
  // ett namn med HTML från nätet får aldrig bli HTML i rutorna, och en blockerad spelare syns inte
  const { block, unblock } = await import('/js/net/skydd.js');
  block('k-bus', 'Bus');
  KD.kdJobb({ from: 'p7', m: { k: 'kd', t: 'tid', dag, r, s: P, fel: 0, namn: 'Bus', key: 'k-bus' } });
  ut.bus = g.kockduell.mot.some((m) => m.key === 'k-bus'); unblock('k-bus');
  // samma spelare igen med en långsammare tid ändrar inget, en snabbare ersätter
  KD.kdJobb({ from: 'p1', m: { k: 'kd', t: 'tid', dag, r, s: P + 50, fel: 0, namn: 'Stina', key: 'k-stina' } });
  KD.kdJobb({ from: 'p1', m: { k: 'kd', t: 'tid', dag, r, s: P + 5, fel: 0, namn: 'Stina', key: 'k-stina' } });
  ut.stina = g.kockduell.mot.filter((m) => m.namn === 'Stina').map((m) => m.s);
  // 📱 SMS-utmaningen från en vän (vännen var inte inne samtidigt)
  g.relation = null; g.kockduell.mot = [];
  const sms = KD.utmaningsText({ r, s: P - 2, fel: 0, st: 3 });
  KD.kdSms(SF, [{ id: 'x1', fran: 'Lisa', fvid: 'aaaaaaaaaaaaaaaa', text: sms, t: KD.kdNu() }, { id: 'x2', fran: 'Bo', fvid: 'cccccccccccccccc', text: 'hej!', t: KD.kdNu() },
    { id: 'x3', fran: 'Gammal', fvid: 'dddddddddddddddd', text: sms, t: new Date('2027-01-06T12:00').getTime() }]);
  ut.sms = KD.motstandare(g);
  ut.smsAntal = g.kockduell.mot.length;
  ut.utmana = KD.kanUtmana(SF).map((v) => v.namn);
  // fliken visar de andras tider
  (await import('/js/scenes/kok.js')).openKok(SF, 'duell');
  ut.flik = document.querySelector('#modal .kd-kockar')?.innerText || '';
  ut.mot = document.querySelector('#modal .kd-mot')?.innerText || '';
  return { ...ut, P };
});
ok(R6.stad.namn === 'Stina' && R6.stad.slag === 'stad', 'en spelare i staden blir motståndare i stället för spöket');
ok(JSON.stringify(R6.bara) === '["Stina"]', `orimligt snabb tid, fel dag och fel rätt räknas inte (${R6.bara})`);
ok(R6.van.namn === 'Lisa' && R6.van.slag === 'van', 'en vän går före staden (även om hen var långsammare)');
ok(R6.ihop.namn === 'Alex' && R6.ihop.slag === 'ihop', 'partnern går först');
ok(R6.stina.length === 1 && R6.stina[0] === Math.round((R6.P + 5) * 10) / 10, `samma spelare: bara den bästa tiden (${R6.stina})`);
ok(R6.sms.namn === 'Lisa' && R6.sms.slag === 'van' && R6.smsAntal === 1, 'SMS-utmaningen från vännen blir hennes tid (vanliga SMS och gårdagens räknas inte)');
ok(!R6.bus, 'en blockerad spelares tid tas inte emot');
ok(JSON.stringify(R6.utmana) === '["Lisa"]', 'vännen går att utmana');
ok(/Lisa/.test(R6.flik) && /Kocken/.test(R6.flik) && /Lisa/.test(R6.mot) && /vän/.test(R6.mot), `fliken visar dagens kockar («${R6.flik.replace(/\s+/g, ' ')}») och motståndaren («${R6.mot}»)`);
// knappen «📱 Utmana en vän» i resultatrutan när man har vänner
await p.evaluate(async () => {
  const KD = await import('/js/core/kockduell.js'), { dishCanvas, DW, DH } = await import('/js/scenes/kok.js');
  document.querySelector('#modal').classList.add('hidden');
  KD.duellResultat(SF, { r: KD.dagensRatt(), sek: 30, fel: 0, garn: '', dishCanvas, DW, DH, slut: () => { window.__kdSlut = 1; } });
});
const knappar = await p.evaluate(() => [...document.querySelectorAll('#modal button')].map((b) => b.textContent));
ok(knappar.some((x) => /Utmana en vän/.test(x)), `resultatrutan har «📱 Utmana en vän» när man har vänner (${knappar.join(' | ')})`);
await p.evaluate(() => [...document.querySelectorAll('#modal button')].find((b) => /Utmana/.test(b.textContent)).click());
await sleep(300);
const t6 = await modalText();
ok(/Utmana en vän/.test(t6) && /Lisa/.test(t6) && !/#kd:/.test(t6), 'utmaningsrutan: vännen att trycka på och SMS:et utan märkningen');
await p.evaluate(() => [...document.querySelectorAll('#modal button')].find((b) => /^Klar\b/.test(b.textContent.trim())).click());
ok(await p.evaluate(() => window.__kdSlut === 1), '«Klar» i utmaningsrutan avslutar som «Tack!»');

// ett namn med HTML från nätet visas som text
const R6h = await p.evaluate(async () => {
  const KD = await import('/js/core/kockduell.js'), { dishCanvas, DW, DH } = await import('/js/scenes/kok.js');
  const mot = { namn: '<i id=x>Ha</i>', slag: 'stad', s: 50, fel: 0 };
  KD.duellResultat(SF, { r: KD.dagensRatt(), sek: 60, fel: 0, garn: '', mot, dishCanvas, DW, DH, slut: () => {} });
  const m = document.querySelector('#modal'), ut = { html: !!m.querySelector('#x'), text: m.innerText.includes('<i id=x>Ha</i>') };
  m.classList.add('hidden'); m.innerHTML = '';
  const { utanMarkning } = await import('/js/core/kockduell-spar.js');
  return { ...ut, sms: utanMarkning('Slår du mig? #kd:omelett:834:2') };
});
ok(!R6h.html && R6h.text, 'ett namn med HTML visas som text i resultatrutan');
ok(R6h.sms === 'Slår du mig?', 'SMS-appen visar utmaningen utan märkningen');

// 🏆 lätt att hitta: appen i mobilen (med märke), lappen en gång om dagen och djuplänken
await start(SAVE());
const R6b = await p.evaluate(async () => {
  const KD = await import('/js/core/kockduell.js'), M = await import('/js/core/mobilen.js');
  document.querySelectorAll('#toasts > *').forEach((t) => t.remove());
  SF.game.kockduell.tips = '';
  const lapp = [KD.kdTips(SF), KD.kdTips(SF)];
  M.openMobil(); await new Promise((r) => setTimeout(r, 900));
  const b = document.querySelector('#mobilen [data-app="kockduell"]'), r = b.getBoundingClientRect();
  return { lapp, syns: !b.hidden && r.width > 0, bild: b.querySelector('img').naturalWidth, marke: b.querySelector('[data-badge]').textContent, w: r.width, h: r.height };
});
ok(R6b.lapp[0] === true && R6b.lapp[1] === false, 'lappen «Kockduellen pågår» kommer en gång i veckan');
ok(R6b.syns && R6b.bild > 0 && R6b.marke === '!' && R6b.w >= 44 && R6b.h >= 44, `appen 🏆 i mobilen med märke (${JSON.stringify(R6b)})`);
await shot('05-mobilen');
await p.evaluate(() => document.querySelector('#mobilen [data-app="kockduell"]').click());
ok(await until(() => !!document.querySelector('#modal:not(.hidden) [data-duell]'), 4000), 'appen öppnar fliken Kockduellen');
await p.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
await p.evaluate(async () => { (await import('/js/core/djuplank.js')).djuplankOppna(SF, 'pixelcity://kockduell'); });
ok(await until(() => !!document.querySelector('#modal:not(.hidden) [data-duell]'), 8000), 'länken pixelcity://kockduell öppnar fliken');

// ---------- 6c. ihop med julen, nyårsfesten och Alla hjärtans dag ----------
for (const [namn, datum, oppen, jul, fest, hjarta] of [['23 dec', '2026-12-23', 1, 1, 0, 0], ['31 dec', '2026-12-31', 1, null, 1, 0], ['10 jan', '2027-01-10', 1, 0, 0, 0], ['ons 10 feb', '2027-02-10', 0, 0, 0, 1], ['lör 13 feb', '2027-02-13', 1, 0, 0, 1]]) {
  await start(SAVE(), `&datum=${datum}T10:00`);
  const r = await p.evaluate(async () => {
    const M = await import('/js/core/mobilen.js'), J = await import('/js/core/julkalender.js'), N = await import('/js/core/nyar.js'), H = await import('/js/core/hjartan.js');
    M.openMobil(); await new Promise((q) => setTimeout(q, 900));
    const app = (id) => { const b = document.querySelector(`#mobilen [data-app="${id}"]`), q = b.getBoundingClientRect(), m = b.querySelector('[data-badge]'); return { syns: !b.hidden && q.width > 0, marke: m.classList.contains('hidden') ? '' : m.textContent }; };
    const rutor = [...document.querySelectorAll('#mobilen .mob-appar [data-app]')].filter((b) => !b.hidden).map((b) => b.getBoundingClientRect());
    const krock = rutor.some((a, i) => rutor.some((b, k) => k > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
    const rull = document.querySelector('#mobilen .mob-rull');
    return { kd: app('kockduell'), jul: app('julkalender'), julSka: J.julkalenderSyns(), julN: J.luckorVantar(SF), fest: N.nyarOppet(), hjarta: H.hjartanAktiv(), krock, over: rull.scrollHeight - rull.clientHeight, antal: rutor.length };
  });
  ok(r.kd.syns === !!oppen && r.kd.marke === (oppen ? '!' : '') && r.jul.syns === r.julSka && (jul === null || r.julSka === !!jul) && r.jul.marke === (r.julN ? String(r.julN) : '') && r.fest === !!fest && r.hjarta === !!hjarta,
    `${namn}: duellen ${oppen ? 'öppen' : 'stängd'}, julkalendern, nyårsfesten och hjärtan som de ska (${JSON.stringify(r)})`);
  ok(!r.krock && r.over <= 1, `${namn}: apparna i mobilen krockar inte och ryms utan att rulla (${r.antal} appar)`);
  await shot('06-mobilen-' + datum);
  await p.evaluate(async () => { (await import('/js/core/mobilen.js')).closeMobil(); SF.go('city'); });
  await until(() => SF.sceneName === 'city', 8000);
  await sleep(1500);
  const stad = await p.evaluate(() => ({ nyar: !!SF.scene._debug?.nyar?.(), hj: !!SF.scene._debug?.hjartan?.() }));
  ok(stad.nyar && stad.hj, `${namn}: staden startar (nyårs- och hjärtmodulerna laddade)`);
  await p.evaluate(async () => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; document.querySelectorAll('#toasts > *').forEach((t) => t.remove()); (await import('/js/core/djuplank.js')).djuplankOppna(SF, 'pixelcity://kockduell'); });
  if (oppen) {
    ok(await until(() => !!document.querySelector('#modal:not(.hidden) [data-duell]'), 12000), `${namn}: länken öppnar duellen från staden`);
    const t = await modalText();
    ok(datum < '2027-01-25' ? /till och med 24 januari/.test(t) : /öppen varje helg/.test(t), `${namn}: texten säger rätt dagar`);
    await shot('07-fliken-' + datum);
  } else ok(await until(() => SF.sceneName === 'room' && /öppnar igen på fredag/.test(document.querySelector('#toasts')?.textContent || ''), 15000), `${namn}: länken går hem och säger att duellen öppnar på fredag`);
}

// ---------- 7. målet går att nå ----------
const R7 = [];
for (const [r, klickS] of [['pannkakor', 1.2], ['omelett', 1.2], ['tacos', 1.2], ['fruktsallad', 1.2], ['grot', 1.2], ['pastapomodoro', 1.2], ['smoothie', 1.2], ['kycklingwrap', 1.2], ['chili', 1.2], ['potatissoppa', 1.2], ['hempizza', 1.2], ['bananpannkakor', 1.2], ['carbonara', 1.2], ['guacamole', 1.2], ['omelett', 3], ['carbonara', 3]]) {
  await p.evaluate((r) => { document.querySelector('#modal')?.classList.add('hidden'); SF.kokPlan = { id: r, n: 1, duell: true }; SF.go('koket'); }, r);
  await until(() => SF.sceneName === 'koket' && !!SF.scene?._debug?.state?.().duell, 6000);
  const n = await folj(klickS);
  const s = await K('state');
  const st = await p.evaluate(async ([r, sek, fel]) => (await import('/js/core/kockduell.js')).stjarnor((await import('/js/core/kockduell.js')).total(sek, fel), r), [r, s.duell.sek, s.duell.fel]);
  const par = await p.evaluate(async (r) => (await import('/js/core/kockduell.js')).malTid(r), r);
  R7.push({ r, klickS, n, sek: Math.round(s.duell.sek * 10) / 10, fel: s.duell.fel, par, st, klar: s.finished });
  await p.evaluate(() => SF.go('room'));
  await until(() => SF.sceneName === 'room', 4000);
}
console.log(R7.map((x) => `   ${x.r} @${x.klickS}s: ${x.n} tryck, ${x.sek} s (mål ${x.par}) → ${'★'.repeat(x.st)}`).join('\n'));
ok(R7.every((x) => x.klar && x.fel === 0), 'varje rätt i duellen går att laga felfritt genom att följa pilen');
ok(R7.filter((x) => x.klickS === 1.2).every((x) => x.st === 3), 'lugnt tempo (1,2 s per tryck) ger ★★★ på alla rätter');
ok(R7.filter((x) => x.klickS === 3).every((x) => x.st < 3), 'långsamt tempo (3 s per tryck) ger inte ★★★');

// ---------- 8. sparfilen ----------
await start(SAVE());   // gammal sparfil utan fältet
const R8a = await p.evaluate(() => JSON.parse(JSON.stringify(SF.game.kockduell)));
ok(JSON.stringify(R8a) === JSON.stringify({ dagar: {}, mot: [], utmanat: {}, tips: '', arkiv: 0 }), 'en gammal sparfil får en tom duell');
const SK = { dagar: { '2027-01-07': { r: 'omelett', s: 61.5, fel: 2, st: 2 }, 'trasig': { r: 'x' }, '2027-01-13': { r: 'OMELETT!', s: 5 }, '2027-01-14': { r: 'tacos', s: -3 } },
  mot: [{ dag: '2027-01-07', r: 'omelett', namn: 'Lisa', vi: 'aaaaaaaaaaaaaaaa', s: 70, fel: 1, slag: 'van' }, { dag: 'x', r: 'omelett', s: 3 }, 'skräp', { dag: '2027-01-07', r: 'omelett', namn: 'Ufo', s: 50, slag: 'marsian', vi: 'inte-hex' }],
  utmanat: { aaaaaaaaaaaaaaaa: '2027-01-07', nej: '2027-01-07' }, nytt: 1 };
await start(SAVE({ kockduell: SK }));
const R8b = await p.evaluate(() => JSON.parse(JSON.stringify(SF.game.kockduell)));
ok(Object.keys(R8b.dagar).join() === '2027-01-07' && R8b.dagar['2027-01-07'].st === 2, `skräpet bland dagarna tvättas bort (${Object.keys(R8b.dagar)})`);
ok(R8b.mot.length === 2 && R8b.mot[1].slag === 'stad' && R8b.mot[1].vi === '' && Object.keys(R8b.utmanat).join() === 'aaaaaaaaaaaaaaaa', 'andras tider och utmaningarna tvättas (okänd sort → staden, trasigt vän-id bort)');
const R8c = await p.evaluate(async () => { const KD = await import('/js/core/kockduell.js'); return { min: KD.minTid(SF.game), mot: KD.motstandare(SF.game).namn }; });
ok(R8c.min?.s === 61.5 && R8c.mot === 'Lisa', 'den sparade dagen och vännens tid läses av duellen');
const R8e = await p.evaluate(async () => {
  const { rensaKockduell, KD_MAX_DAGAR } = await import('/js/core/kockduell-spar.js'), { stjarnorTotalt } = await import('/js/core/kockduell.js');
  const dagar = {}; for (let i = 0; i < 80; i++) dagar[new Date(Date.UTC(2026, 11, 23 + i)).toISOString().slice(0, 10)] = { r: 'omelett', s: 50, fel: 0, st: 2 };
  const a = rensaKockduell({ dagar }), b = rensaKockduell(JSON.parse(JSON.stringify(a)));
  return { n: Object.keys(b.dagar).length === KD_MAX_DAGAR, tot: stjarnorTotalt({ kockduell: b }) };
});
ok(R8e.n && R8e.tot === 160, `gamla dagar åker ut men stjärnorna räknas kvar (${R8e.tot})`);
await p.evaluate(() => SF.game.save());
await start(null, `&datum=${DATUM}`, false);
const R8d = await p.evaluate(() => SF.game.kockduell.dagar['2027-01-07']);
ok(R8d?.s === 61.5, 'tiden finns kvar efter omladdning');

// ---------- 9. sluta mitt i ----------
await p.evaluate(() => { SF.game.kockduell = { dagar: {}, mot: [], utmanat: {} }; SF.kokPlan = { id: 'omelett', n: 1, duell: true }; SF.go('koket'); });
await until(() => SF.sceneName === 'koket' && !!SF.scene?._debug, 6000);
await K('skip', 4);
await K('click', 'avbryt');
const t9 = await modalText();
ok(/Sluta duellen/.test(t9) && /sparas inte/.test(t9), 'X: «Sluta duellen?» – tiden sparas inte');
await p.evaluate(() => [...document.querySelectorAll('#modal button')].find((b) => /^Sluta\b/.test(b.textContent.trim())).click());
ok(await until(() => SF.sceneName === 'room', 5000) && await p.evaluate(() => !Object.keys(SF.game.kockduell.dagar).length), 'Sluta → hem, ingen tid sparad');

ok(!errs.length, `inga fel i konsolen${errs.length ? ': ' + errs.slice(0, 4).join(' | ') : ''}`);
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
