// 👥 reglerna för folk i stan (js/core/folk.js) och ⚖️ mätningen av tempot (js/data/folk-balans.js) – kör de riktiga
// reglerna i Node, utan skärm.   node tools/folk-regler.mjs
globalThis.localStorage = { getItem: () => null, setItem() {} };
const F = await import('../js/core/folk.js'), { INVANARE, VUXNA, BARNEN, BERATTELSER } = await import('../js/data/invanare.js'), B = await import('../js/data/folk-balans.js');
let fel = 0; const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fel++; };
const ny = (o = {}) => ({ day: 1, min: 420, money: 1e6, lycka: 50, hygien: 50, edu: {}, storage: [], relation: null, folk: null, ...o });
const till = (g, id, r) => { F.folkOf(g).p[id] = { ...F.cleanFolk({ p: { [id]: { r, m: 1 } } }).p[id] }; };

{ // relationen
  const g = ny();
  ok(F.stunder(g) === 5 && F.antalMotta(g) === 0, 'börjar med 5 stunder och ingen har träffats');
  ok(F.kan(g, 'runa', 'fika').skal === 'steg', 'en främling kan man bara prata med');
  const r = F.gor(g, 'runa', 'prata', { svar: 'bra' });
  ok(r.forsta && r.r === 10 && r.nyttSteg === 1 && F.stunder(g) === 4, `första mötet gör en till bekant (${r.r} poäng)`);
  ok(F.kan(g, 'runa', 'prata').skal === 'dag', 'man pratar en gång om dagen');
  const p = F.gor(g, 'runa', 'present', { present: 'blomma' }); ok(p.gillade && p.plus === 2 && g.money === 1e6 - 25, 'en present hen gillar ger lite extra');
  till(g, 'idris', 25.5); const f0 = F.gor(g, 'idris', 'prata', { svar: 'dryg' }); ok(f0.r === 25 && F.steg(g, 'idris') === 2, 'dryga svar tar aldrig bort ett steg');
  g.folk.st = 1; const k = F.kan(g, 'idris', 'fika'); ok(k.skal === 'stunder' && k.kostar === 2 && k.har === 1, 'för få stunder sägs med vad det kostar');
  g.money = 5; g.folk.st = 5; ok(F.kan(g, 'idris', 'fika').skal === 'pengar', 'för lite pengar sägs');
  ok(F.kan(ny(), BARNEN[0].id, 'klubb').skal === 'barn', 'barn går inte på klubb');
}
{ // stunderna
  const g = ny(); g.folk = F.tomFolk(); g.folk.st = 0;
  ok(!F.vakna(g, 120).fylld && g.folk.st === 0, 'en tupplur fyller inte på');
  ok(F.vakna(g, 300).fylld && g.folk.st === 5, 'en riktig dag gör det (tiden läggs ihop)');
  g.lycka = 80; g.hygien = 80; ok(F.vakna(g, 900).st === 6, 'glad och ren ger en till');
  g.edu = { social1: { klar: true }, social2: { klar: true }, social3: { klar: true } }; ok(F.vakna(g, 900).st === 13, 'hela kursen ger 12 (+1)');
  g.folk.st = 13; F.kopteGodis(g); ok(g.folk.godis === 10 && !F.atGodis(g), 'godis äts inte i onödan'); g.folk.st = 1; ok(F.atGodis(g) && g.folk.st === 12 && g.folk.godis === 9, 'en bit fyller hela mätaren');
}
{ // kärleken: alla vuxna som inte bara vill vara vänner, samma regler för alla
  let bra = 0; for (const q of VUXNA) { const g = ny({ day: 5 }); till(g, q.id, 95); F.folkOf(g).p[q.id].n = { bio: 2 };
    const a = F.karlek(g, q.id, 'kar'); if (q.baraVan) { bra += a.skal === 'baravan'; continue; }
    const fore = F.kanKarlek(g, q.id, 'par').skal === 'dejter'; for (let i = 0; i < 2; i++) { g.day++; g.folk.st = 9; F.gor(g, q.id, 'bio'); }
    const b = F.karlek(g, q.id, 'par'), tidig = F.kanKarlek(g, q.id, 'gifta').skal === 'dagar'; g.day += 3; const c = F.karlek(g, q.id, 'flytta'), d = F.karlek(g, q.id, 'gifta');
    bra += a.ok && fore && b.ok && tidig && c.ok && d.ok && F.variant(g, q.id) === 'par' && F.partnerHemma(g).id === q.id; }
  ok(bra === VUXNA.length, `kär, ihop, flytta ihop och gifta sig går med alla vuxna (${bra} av ${VUXNA.length})`);
  ok(BARNEN.every((q) => { const g = ny(); till(g, q.id, 100); return F.kanKarlek(g, q.id, 'kar').skal === 'barn'; }), 'aldrig med ett barn');
  const g = ny({ relation: { vid: 'x', namn: 'Nani' } }); till(g, 'noor', 95); ok(F.kanKarlek(g, 'noor', 'kar').skal === 'upptagen', 'inte om man är ihop med en spelare');
  const h = ny(); till(h, 'noor', 95); till(h, 'alma', 95); h.folk.p.noor.n = h.folk.p.alma.n = { bank: 3 }; F.karlek(h, 'noor', 'kar'); ok(F.kanKarlek(h, 'alma', 'kar').skal === 'upptagen', 'en i taget');
  F.slutaTraffas(h); ok(!F.karleken(h) && F.steg(h, 'noor') === 5, 'gör man slut är man vänner kvar');
}
{ // sparfilen
  const c = F.cleanFolk({ st: 99, godis: -4, p: { runa: { r: 47.3, n: { fika: '3', x: 9 }, minne: [{ akt: 'bio', dag: 3 }, { akt: 'hej' }] }, framtid: { r: 5 } }, karlek: { id: 'milo', status: 'par' }, bjuden: { id: 'x' } });
  ok(c.st === 13 && c.godis === 0 && c.p.runa.r === 47.3 && c.p.runa.s === 3 && c.p.runa.minne.length === 1 && c.p.framtid.r === 5 && !c.karlek && !c.bjuden, 'trasiga sparfiler rättas och nyare personer följer med');
  ok(JSON.stringify(F.cleanFolk(JSON.parse(JSON.stringify(c)))) === JSON.stringify(c), 'att ladda två gånger ändrar inget');
  const g = ny(); till(g, 'tyra', 95); till(g, 'runa', 95); ok(F.hamtaMinne(g, 'runa').k === 'minne_runa' && !F.hamtaMinne(g, 'runa') && F.hamtaMinne(g, 'tyra').k === 'vanfoto' && g.storage.length === 2, 'minnessaken fås en gång');
  let n = 0; for (let i = 1; i <= 5; i++) n = F.lastKapitel(g, 'runa'); ok(n === 5 && !F.nyttKapitel(g, 'runa'), 'berättelsen har fem kapitel');
}

// ⚖️ mätningen: 20 minuter riktig tid om dagen. En speldag tar SD riktiga minuter, och en del av den går åt till folk.
function spela({ dagar = 60, SD = 6, andel = 0.75, koper = 0, vanner = BERATTELSER, kursDag = [8, 20, 36] }) {
  const g = ny({ lycka: 75, hygien: 70 }), ut = { steg: [], nytt: new Set(), godis: 0 }; let sd = 0, min = 0;
  for (let d = 1; d <= dagar; d++) for (let kvar = 20; kvar >= SD; kvar -= SD) {
    sd++; if (sd > 1) { g.day++; F.vakna(g, 900); }
    F.KURSER.forEach((k, i) => { if (sd >= kursDag[i] && !g.edu[k]) { g.edu[k] = { klar: true }; ut.nytt.add(d); } });
    let tid = SD * andel, godis = koper; const t0 = min; min += SD;
    const TID = { prata: 0.5, present: 0.4, bank: 1, fika: 1, middag: 1.4, bio: 1.4, hemma: 1.4, klubb: 1.8 };
    const gora = (id, akt, o) => {
      let k = F.kan(g, id, akt); if (k.skal === 'stunder' && godis > 0) { godis--; ut.godis++; F.kopteGodis(g, 1); F.atGodis(g); k = F.kan(g, id, akt); }
      if (!k.ok || tid < TID[akt]) return; tid -= TID[akt];
      const r = F.gor(g, id, akt, o); if (r.forsta) ut.nytt.add(d); if (r.nyttSteg) { ut.nytt.add(d); ut.steg.push({ id, s: r.nyttSteg, d, m: t0 + SD * andel - tid }); }
      if (F.lastKapitel(g, id)) ut.nytt.add(d);
    };
    const n = F.dagensNya(g); if (n && sd > 1) gora(n.id, 'prata', { svar: 'ok' });   // en ny person om dagen (dagens tips i appen)
    for (const id of [...vanner].filter((id) => F.steg(g, id) < 5).sort((a, b) => F.poang(g, b) - F.poang(g, a))) {   // (nästa vän i tur)
      gora(id, 'prata', { svar: 'bra' }); gora(id, 'present', { present: B.PRESENTER.find((p) => p.sort === INVANARE.find((q) => q.id === id).sort).id });
      const stor = F.AKTER.filter((a) => B.AKT[a].stor && F.steg(g, id) >= B.AKT[a].steg).sort((a, b) => (B.AKT[b].p + F.gillarIdag(g, id, b) * 0.5) - (B.AKT[a].p + F.gillarIdag(g, id, a) * 0.5))[0]; if (stor) gora(id, stor);
    }
    if (!ut.alla && vanner.every((id) => F.steg(g, id) >= 5)) ut.alla = d;
  }
  const f = (s) => ut.steg.find((x) => x.s === s);
  return { forsta: f(1)?.m, kompis: f(2)?.d, god: f(3)?.d, nara: f(4)?.d, basta: f(5)?.d, alla: ut.alla || 99, nytt: [...ut.nytt].filter((d) => d <= 14).length, motta: F.antalMotta(g), godis: ut.godis };
}
console.log('\n⚖️ speldagens längd → första steget (min), kompis/god/nära/bästa vän (dag), alla sex (dag), dagar med något nytt av 14');
let samst = { forsta: 0, alla: 99, nytt: 99, fart: 0 };
for (const SD of [5, 6, 7, 8]) {
  const a = spela({ SD }), k = spela({ SD, koper: 20 });
  const fart = Math.max(a.basta / k.basta, a.alla / k.alla);
  console.log(`${SD} min: ${a.forsta?.toFixed(1)} · ${a.kompis}/${a.god}/${a.nara}/${a.basta} · alla ${a.alla} · nytt ${a.nytt}/14 · träffade ${a.motta} | köper: bästa ${k.basta}, alla ${k.alla}, fart ${fart.toFixed(2)}×`);
  samst = { forsta: Math.max(samst.forsta, a.forsta), alla: Math.min(samst.alla, k.alla === 99 ? 99 : a.alla), nytt: Math.min(samst.nytt, a.nytt), fart: Math.max(samst.fart, fart) };
}
ok(samst.forsta <= 5, `första steget inom 5 minuter (${samst.forsta.toFixed(1)})`);
ok(samst.alla >= 21, `alla sex berättelserna tidigast dag 21 (${samst.alla})`);
ok(samst.nytt >= 14, `något nytt varje dag i 14 dagar (${samst.nytt})`);
ok(samst.fart <= 2, `den som köper kommer fram högst 2 gånger fortare (${samst.fart.toFixed(2)})`);
console.log(fel ? `\n${fel} FEL` : '\nALLT GRÖNT'); process.exit(fel ? 1 : 0);
