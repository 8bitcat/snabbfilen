// 💬 kontrollen av invånarnas repliker (js/data/invanare-prat.js) – körs i Node utan skärm.
//   node tools/folkprat-test.mjs
import fs from 'fs';
globalThis.localStorage = { getItem: () => null, setItem() {} };
const P = await import('../js/data/invanare-prat.js'), { INVANARE, BARNEN, BERATTELSER } = await import('../js/data/invanare.js'), { AKT } = await import('../js/data/folk-balans.js');
let fel = 0; const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fel++; };
const lista = (L) => (L.length ? ' → ' + L.slice(0, 8).join(' | ') : '');

// alla olika texter i filen, precis som de står i $t('…') och $t`…`
const src = fs.readFileSync(new URL('../js/data/invanare-prat.js', import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, '');
const ALLA = [...new Set([...src.matchAll(/\$t\('((?:[^'\\]|\\.)*)'\)/g), ...src.matchAll(/\$t`([^`]*)`/g)].map((m) => m[1]))], finns = new Set(ALLA);
const minnen = new Set(), visade = new Set(), text = (s) => { visade.add(s); return typeof s === 'string' && s.trim().length > 0 && finns.has(s); };
const samtalOk = (T) => !!T && text(T.q) && text(T.tack) && T.svar.length === 3 && T.svar.every((x) => x.length === 2 && text(x[0])) && T.svar.map((x) => x[1]).sort().join() === 'bra,dryg,ok' && new Set(T.svar.map((x) => x[0])).size === 3;

{ // samtalen
  const trasiga = [], egna = new Set(), iRad = [], utanHemlis = [], tidigHemlis = [], fa = [];
  for (const q of INVANARE) {
    for (const nr of [0, 1]) { const T = P.samtal(q, { nr, steg: 0, dag: 1 }); if (!samtalOk(T)) trasiga.push(`${q.id} ${nr}`); egna.add(T.q); }
    const per = [];
    for (let steg = 0; steg <= 5; steg++) {
      const sett = new Set();
      for (let nr = 2; nr < 400; nr++) {
        const T = P.samtal(q, { nr, steg, dag: nr }); if (!samtalOk(T)) trasiga.push(`${q.id} ${nr}/${steg}`);
        sett.add(T.q);
        for (const s2 of [steg, Math.min(5, steg + 1)]) if (P.samtal(q, { nr: nr + 1, steg: s2, dag: nr + 1 }).q === T.q) iRad.push(`${q.id} ${nr}`);
      }
      per[steg] = sett;
    }
    for (const nr of [0, 1]) for (let steg = 0; steg < 5; steg++) if (P.samtal(q, { nr: nr + 1, steg }).q === P.samtal(q, { nr, steg }).q) iRad.push(`${q.id} ${nr}`);
    // drömmen eller hemligheten: den enda raden som bara den här personen har från steg 3, och inte före
    const E = [...per[3]].filter((s) => !per[2].has(s)); if (E.length !== 1) utanHemlis.push(q.id); else if (egna.has(E[0])) utanHemlis.push(q.id); else egna.add(E[0]);
    if (E.some((s) => per[0].has(s) || per[1].has(s))) tidigHemlis.push(q.id);
    const minst = q.barn || q.id === 'marcel' ? 6 : 26; if (per[5].size < minst) fa.push(`${q.id} ${per[5].size}`);
  }
  ok(!trasiga.length, `alla ${INVANARE.length} har samtal med tre svar i tre toner och ett tack${lista(trasiga)}`);
  ok(egna.size === INVANARE.length * 3, `första mötet, det hen gillar och hemligheten är olika för alla (${egna.size})`);
  ok(!utanHemlis.length && !tidigHemlis.length, `hemligheten eller drömmen kommer från steg 3 och inte före${lista([...utanHemlis, ...tidigHemlis])}`);
  ok(!iRad.length, `samma samtal kommer aldrig två gånger i rad, inte heller vid ett nytt steg${lista(iRad)}`);
  ok(!fa.length, `hela potten kommer med på steg 5${lista(fa)}`);
  const vuxna = new Set(); for (const q of INVANARE) if (!q.barn) for (let nr = 2; nr < 200; nr++) for (let s = 0; s < 6; s++) vuxna.add(P.samtal(q, { nr, steg: s }).q);
  ok(BARNEN.every((q) => { for (let nr = 0; nr < 200; nr++) for (let s = 0; s < 6; s++) if (vuxna.has(P.samtal(q, { nr, steg: s }).q)) return false; return true; }), 'barnen har bara sina egna samtal');
}
{ // hälsningarna
  const trasiga = [], ny = new Set(), iRad = [];
  for (const q of INVANARE) {
    const f = P.halsning(q, { steg: 0, ny: true, dag: 1, humor: 'kul' }); if (!text(f)) trasiga.push(q.id); ny.add(f);
    for (let steg = 0; steg <= 5; steg++) for (const humor of ['lugn', 'kul']) for (const sedan of [undefined, 0, 1, 3, 30]) for (let dag = 1; dag < 60; dag++) {
      const s = P.halsning(q, { steg, ny: false, dag, humor, sedan }); if (!text(s)) trasiga.push(`${q.id} ${steg}`);
      if (sedan === undefined && s === P.halsning(q, { steg, ny: false, dag: dag + 1, humor })) iRad.push(`${q.id} ${steg}/${dag}`);
    }
  }
  ok(!trasiga.length, `alla hälsar på alla steg${lista(trasiga)}`); ok(ny.size === INVANARE.length, `alla har en egen första hälsning (${ny.size})`);
  ok(!iRad.length, `inte samma hälsning två dagar i rad${lista(iRad)}`);
}
{ // reaktionerna och minnena
  const trasiga = [], antal = {};
  for (const q of INVANARE) for (const ton of ['bra', 'ok', 'dryg', 'pres', 'presbra']) { const sett = new Set(); for (let i = 0; i < 150; i++) { const s = P.reaktion(q, ton); if (!text(s)) trasiga.push(`${q.id} ${ton}`); sett.add(s); } antal[q.barn ? 'barn' : q.id === 'marcel' ? 'marcel' : 'vuxen'] = Math.min(antal[q.barn ? 'barn' : q.id === 'marcel' ? 'marcel' : 'vuxen'] ?? 99, sett.size); }
  ok(!trasiga.length && antal.vuxen >= 4 && antal.barn >= 4 && antal.marcel >= 2, `reaktioner för alla fem toner (${JSON.stringify(antal)})${lista(trasiga)}`);
  const q = INVANARE[0], M = Object.keys(AKT).filter((a) => AKT[a].stor), rader = M.flatMap((akt) => ['van', 'nara', 'par'].flatMap((v) => [0, 1, 3].map((d) => P.minnesrad(q, { akt, v }, d))));
  for (const s of ALLA) if (rader.some((r) => r.endsWith(': ' + s))) minnen.add(s);
  ok(rader.every((s) => s.length > 12 && s.length <= 140 && !/undefined|NaN|\{/.test(s)) && new Set(rader).size === M.length * 9, `minnen för ${M.length} saker, tre varianter och tre tider (${rader.length})`);
  ok(P.minnesrad(q, { akt: 'bio', v: 'van' }, 3).includes('3'), 'minnet säger hur många dagar sedan');
}
{ // berättelserna
  const trasiga = [];
  for (const id of BERATTELSER) for (let k = 1; k <= 5; k++) { const T = P.kapitel(id, k); if (!T || !text(T.titel) || !text(T.slut) || T.rader.length < 3 || T.rader.length > 4 || !T.rader.every(text)) trasiga.push(`${id} ${k}`); }
  ok(!trasiga.length, `sex berättelser med fem delar var${lista(trasiga)}`);
  ok(P.kapitel('runa', 6) === null && P.kapitel('runa', 0) === null && P.kapitel('tyra', 1) === null, 'inget kapitel där det inte finns något');
}
{ // orden
  const ord = (s) => s.toLowerCase().split(/[^\p{L}]+/u), FORBJUDNA = new Set(['han', 'hon', 'honom', 'henne', 'hans', 'hennes', 'pojkvän', 'flickvän', 'öl', 'vin', 'alkohol']);
  const L = (f) => ALLA.filter(f);
  ok(!L((s) => !s.trim() || s !== s.trim()).length, 'inga tomma texter och inga lösa mellanslag');
  const langa = L((s) => s.length > 140); ok(!langa.length, `ingen text över 140 tecken (längst ${Math.max(...ALLA.map((s) => s.length))}, över 90: ${L((s) => s.length > 90).length})${lista(langa)}`);
  const f = L((s) => ord(s).some((o) => FORBJUDNA.has(o))); ok(!f.length, `inga förbjudna ord${lista(f)}`);
  const t = L((s) => /[–—]| - /.test(s)); ok(!t.length, `inga tankstreck${lista(t)}`);
  const u = L((s) => !visade.has(s) && !minnen.has(s) && !s.includes('${')); ok(!u.length, `alla texter kommer med någonstans${lista(u)}`);
}
console.log(`\n${ALLA.length} olika texter, i snitt ${Math.round(ALLA.reduce((a, s) => a + s.length, 0) / ALLA.length)} tecken`);
console.log(fel ? `${fel} FEL` : 'ALLT GRÖNT'); process.exit(fel ? 1 : 0);
