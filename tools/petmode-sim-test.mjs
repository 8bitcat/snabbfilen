// Pet mode – reglerna (js/pets/petmode-sim.js) utan webbläsare: node tools/petmode-sim-test.mjs
import * as PM from '../js/pets/petmode-sim.js';
let fel = 0;
const ok = (v, namn, extra = '') => { console.log(`${v ? '✓' : '✗'} ${namn}${extra ? ' – ' + extra : ''}`); if (!v) fel++; };
const rng = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);

// nytt ställe, första djuret gratis
let S = PM.nyStore(1000);
ok(PM.hjartPris(S, 5200) === 0, 'första djuret kostar inga hjärtan');
const a = PM.nyttDjur(S, { species: 'hamster', breed: 'guld', sex: 'hona', namn: 'Nöt', nu: 1000 });
ok(a && a.drag.length === 2 && a.drag[0] !== a.drag[1] && a.drag.every((d) => PM.DRAG[d]), 'djuret får två olika drag', a.drag.join(' + '));
ok(PM.hjartPris(S, 250) >= 10 && PM.hjartPris(S, 8200) <= 150 && PM.hjartPris(S, 8200) > PM.hjartPris(S, 250), 'dyrare ras kostar fler hjärtan', `${PM.hjartPris(S, 250)} … ${PM.hjartPris(S, 8200)}`);
const drag2 = new Set(); for (let i = 0; i < 400; i++) PM.dragAv('djur' + i).forEach((d) => drag2.add(d));
ok(drag2.size === PM.DRAG_IDS.length, 'alla drag förekommer', [...drag2].join(', '));

// behoven sjunker, aldrig under botten, och önskan följer det lägsta
PM.tick(a, 60);
ok(PM.BEHOV.every((b) => a.behov[b] < 80 && a.behov[b] > 15), 'en timme sänker behoven men tömmer dem inte', JSON.stringify(Object.fromEntries(PM.BEHOV.map((b) => [b, Math.round(a.behov[b])]))));
PM.tick(a, 6000);
ok(PM.BEHOV.every((b) => a.behov[b] === PM.BOTTEN), 'behoven stannar vid botten');
ok(PM.humor(a) === 'ledsen', 'vanskött djur är ledset');
a.behov = { matt: 20, vatten: 80, energi: 80, lek: 80, karlek: 80 };
ok(PM.onskan(a) === 'mat' && PM.humor(a) === 'hungrig', 'hungrigt djur önskar mat');
a.behov = { matt: 90, vatten: 90, energi: 90, lek: 90, karlek: 90 };
ok(PM.onskan(a) === null && PM.humor(a) === 'lycklig', 'mätt och glad önskar inget');

// handlingar: träff på önskan ger mer band, vila mellan två, mätt djur äter inte
a.behov.matt = 20; a.band = 0; a.omsorg = 0; a.senast = {};
const r1 = PM.gor(S, a, 'mata', 100000);
ok(r1.ok && r1.traff && r1.anim === 'eat' && a.behov.matt === 65, 'mata ett hungrigt djur', `band +${r1.band}`);
const r2 = PM.gor(S, a, 'mata', 101000);
ok(!r2.ok && r2.vantar > 0, 'för tätt: får vänta', r2.vantar + ' s');
a.behov.matt = 95; const r3 = PM.gor(S, a, 'mata', 200000);
ok(!r3.ok && r3.matt, 'mätt djur vill inte äta');
const b0 = a.band; a.behov.karlek = 90; const r4 = PM.gor(S, a, 'klappa', 300000);
ok(r4.ok && !r4.traff && r4.band < r1.band && a.band > b0, 'klapp utan önskan ger mindre band än en träff', `+${r4.band} mot +${r1.band}`);
a.behov.energi = 10; ok(PM.gor(S, a, 'leka', 400000).trott, 'trött djur orkar inte leka');

// bandet: nivåerna stiger och ger hjärtan; djuret växer av omsorg
const c = PM.nyttDjur(S, { species: 'rav', breed: 'rod', namn: 'Mickel', nu: 0 });
let t = 1e6, steg = 0, vaxt = [], nivaer = [];
const h0 = S.hjartan;
while (c.band < PM.BAND_MAX && steg < 5000) {
  for (const h of ['mata', 'vattna', 'klappa', 'gosa', 'krama', 'leka']) { c.behov = { matt: 30, vatten: 30, energi: 60, lek: 30, karlek: 30 }; const r = PM.gor(S, c, h, t); if (r.vaxte) vaxt.push(r.vaxte); if (r.niva) nivaer.push(r.niva); }
  t += 200000; steg++;
}
ok(nivaer.join() === '1,2,3,4' && PM.bandNiva(c) === 4, 'bandet går genom alla fem nivåer', `${steg} omgångar`);
ok(vaxt.join() === 'ung,vuxen' && c.stage === 'vuxen', 'djuret växer från unge till vuxen');
ok(S.hjartan > h0 + 100, 'omsorg ger hjärtan', `+${S.hjartan - h0}`);
ok(PM.bandDel(c) >= 0 && PM.bandDel(c) <= 1, 'bandmätaren håller sig i 0–1');

// försummelse sänker bandet men aldrig under nivåns golv
c.band = 350; PM.tick(c, 6000); PM.tick(c, 6000);
ok(c.band === 300, 'försummat djur tappar band ner till nivåns golv', String(c.band));

// eget beteende: hungrig tigger, trött sover, drag syns i valen
const rakna = (p, ctx, n = 4000) => { const R = {}; const rnd = rng(7); for (let i = 0; i < n; i++) { const v = PM.valj(p, ctx, rnd); R[v.akt] = (R[v.akt] || 0) + 1; if (!(v.sek > 0) || !v.anim) fel++; } return R; };
const d = PM.nyttDjur(S, { species: 'katt', breed: 'svart', namn: 'Sot', nu: 0 });
d.drag = ['busig', 'modig']; d.behov = { matt: 90, vatten: 90, energi: 90, lek: 90, karlek: 90 };
const Rb = rakna(d, { andra: 0, spelare: false });
d.drag = ['somnig', 'blyg']; const Rs = rakna(d, { andra: 0, spelare: false });
ok(Rb.springa + Rb.hoppa > 2 * ((Rs.springa || 0) + (Rs.hoppa || 0)), 'busigt djur springer och hoppar mer än ett sömnigt', `${Rb.springa + Rb.hoppa} mot ${(Rs.springa || 0) + (Rs.hoppa || 0)}`);
ok(!Rb.leka && !Rb.gosa && !Rb.folja, 'ensamt djur leker inte med någon och följer ingen');
d.behov.matt = 15; const Rh = rakna(d, { andra: 0, spelare: true });
ok(Rh.tigga > 1000, 'hungrigt djur tigger', String(Rh.tigga));
d.behov = { matt: 90, vatten: 90, energi: 12, lek: 90, karlek: 90 }; const Rt = rakna(d, { andra: 2, spelare: true });
ok(Rt.sova > 1500 && !Rt.springa && !Rt.hoppa, 'trött djur sover och springer inte', String(Rt.sova));
d.drag = ['kelig', 'nyfiken']; d.behov = { matt: 90, vatten: 90, energi: 90, lek: 60, karlek: 40 }; const Rk = rakna(d, { andra: 2, spelare: true });
ok(Rk.gosa > 300 && Rk.leka > 300 && Rk.folja > 300, 'med sällskap gosar, leker och följer det keliga djuret', `${Rk.gosa}/${Rk.leka}/${Rk.folja}`);

// frånvaro: högst åtta timmar, ingen dör
const S2 = PM.nyStore(1000); const e = PM.nyttDjur(S2, { species: 'orm', breed: 'majs', namn: 'Sss', nu: 1000 });
const min = PM.tickStore(S2, 1000 + 1000 * 3600 * 24 * 30);
ok(min === PM.FRANVARO_MAX && PM.BEHOV.every((b) => e.behov[b] >= PM.BOTTEN), 'en månads frånvaro räknas som åtta timmar');

// spara och ladda, trasig text, okänd art
const txt = PM.tillText(S), L = PM.franText(txt, 5);
ok(L.djur.length === S.djur.length && L.hjartan === S.hjartan && L.djur[1].namn === 'Mickel' && L.djur[1].band === c.band && L.djur[0].drag.join() === a.drag.join(), 'spara och ladda ger samma ställe');
ok(PM.franText('{trasig', 9).djur.length === 0 && PM.franText('{"v":2}', 9).hjartan === 30, 'trasig eller okänd sparfil ger ett nytt ställe');
ok(PM.franText(txt, 5, (sp) => sp !== 'rav').djur.every((p) => p.species !== 'rav'), 'okänd art släpps vid laddning');
for (let i = 0; i < 20; i++) PM.nyttDjur(S, { species: 'anka', breed: 'vit', namn: 'A' + i, nu: 0 });
ok(S.djur.length === PM.PM_MAX, 'högst tolv djur');

// sakerna: köpa för hjärtan, ställa ut, plocka tillbaka, kar med innehåll och djur
const S3 = PM.nyStore(1000);
ok(!PM.kop(S3, 'koja', 60).ok && PM.kop(S3, 'koja', 60).rad === 30 && S3.hjartan === 30, 'för dyrt: inget köp, och man får veta hur mycket som fattas');
ok(PM.kop(S3, 'boll', 5).ok && PM.kop(S3, 'boll', 5).ok && S3.hjartan === 20 && S3.saker.boll === 2, 'köp drar hjärtan och lägger saken i lådan');
const st1 = PM.stall(S3, 'boll', 100, 150);
ok(st1 && S3.saker.boll === 1 && S3.rum.length === 1 && PM.antalSaker(S3, 'boll') === 2, 'ställa ut tar saken ur lådan');
ok(PM.stall(S3, 'finnsinte', 1, 1) === null, 'det man inte äger går inte att ställa ut');
PM.ge(S3, 'akvarium'); PM.ge(S3, 'slott');
const kar = PM.stall(S3, 'akvarium', 300, 140), slott = PM.stall(S3, 'slott', 300, 140, kar.u);
const fisk = PM.adoptera(S3, { species: 'fisk', breed: 'guldfisk', namn: 'Blubb', nu: 1 }, 0); fisk.kar = kar.u;
ok(slott.i === kar.u && !PM.plocka(S3, kar.u) && S3.rum.length === 3, 'ett akvarium med en fisk i går inte att plocka bort');
fisk.kar = 0;
ok(PM.plocka(S3, kar.u) && S3.rum.length === 1 && S3.saker.akvarium === 1 && S3.saker.slott === 1, 'karet tar med sig det som står i det ner i lådan');
ok(PM.adoptera(S3, { species: 'katt', breed: 'svart', namn: 'Dyr', nu: 1 }, 9999) === null && S3.djur.length === 1, 'för få hjärtan: ingen adoption');
const h3 = S3.hjartan; ok(PM.adoptera(S3, { species: 'katt', breed: 'svart', namn: 'Sot', nu: 1 }, 15) && S3.hjartan === h3 - 15, 'adoption kostar hjärtan');
const kt = S3.djur[1]; kt.behov = { matt: 50, vatten: 50, energi: 50, lek: 20, karlek: 50 };
PM.anvand(kt, 'leka', 2); ok(kt.behov.lek === 38, 'en leksak roar djuret', String(kt.behov.lek));
PM.anvand(kt, 'leka', 60); ok(kt.behov.lek === 85, 'men aldrig över 85 – resten är ditt jobb', String(kt.behov.lek));
S3.sett.intro = 1;
const L3 = PM.franText(PM.tillText(S3), 5, () => true, (id) => id !== 'boll');
ok(L3.rum.length === 0 && !L3.saker.boll && L3.saker.akvarium === 1 && L3.sett.intro === 1, 'okända saker släpps vid laddning, resten finns kvar');
const L4 = PM.franText(PM.tillText(S3), 5);
ok(L4.rum[0].u === st1.u && L4.nastaU > st1.u, 'utställda saker och löpnumret överlever en omstart');

console.log(fel ? `\n${fel} FEL` : '\nAllt grönt.');
process.exit(fel ? 1 : 0);
