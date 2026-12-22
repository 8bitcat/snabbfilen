// 🏬 PIXELGALLERIAN – köpcentrumets regler och sparfält (spelarönskemål från Nani 2026-12-22: «more places to visit,
// like … a shopping mall»). Ren logik utan grafik, så att game.js, main.js, scenen och testet delar samma regler.
//
//   g.galleria = {
//     dag, st        dagens GALLERIAKORT: fyra stämplar (butik, onskan, mat, spel). Fullt kort = KORT_KR + glädje, en gång per dag
//     kort           hur många fulla kort man har fått (0 = guiden visar nästa stämpel med en pil)
//     guide          false = man har hoppat över guiden
//     onskan         { typ, dag } – önskan i fontänen; slår in nästa speldag man kommer hit
//     onskDag        senaste dagen man kastade ett mynt (en önskan per dag)
//     lotter         arkadens biljetter (byts mot leksaker vid vinstdisken)
//     rek            rekordet i Kittelmullvaden
//     mat            rätten på brickan (betald men inte uppäten – finns kvar om man laddar om)
//     kloDag, klo    dagens vinster i klomaskinen (den fylls på i morgon när den är tom)
//   }
//
// Allt kostar spelkronor. Inga riktiga pengar och ingen slump i spelen – klon och mullvadarna är ren skicklighet.
export const OPPET = [10, 21];
export const STAMPLAR = ['butik', 'onskan', 'mat', 'spel'];
export const KORT_KR = 25, MYNT = 5, KLO_PRIS = 10, KITTEL_PRIS = 10, KLO_MAX = 3;
export const ONSKNINGAR = ['lycka', 'kraft', 'fynd'];
// butikerna man når inifrån galleriorna: scenens namn i main.js → fönstret i gången (js/kopcentrum/karta.js)
export const BUTIKER = ['klader', 'skor', 'leksaker', 'elektronik'];

const heltal = (v, a, b) => Math.max(a, Math.min(b, Math.floor(Number(v)) || 0));
export function rensaGalleria(p) {
  const q = p && typeof p === 'object' && !Array.isArray(p) ? p : {};
  const o = q.onskan && typeof q.onskan === 'object' && ONSKNINGAR.includes(q.onskan.typ) ? { typ: q.onskan.typ, dag: heltal(q.onskan.dag, 0, 1e6) } : null;
  return {
    dag: heltal(q.dag, 0, 1e6), st: STAMPLAR.filter((s) => Array.isArray(q.st) && q.st.includes(s)), kort: heltal(q.kort, 0, 99999), guide: q.guide !== false,
    onskan: o, onskDag: heltal(q.onskDag, 0, 1e6), lotter: heltal(q.lotter, 0, 9999), rek: heltal(q.rek, 0, 999), kloDag: heltal(q.kloDag, 0, 1e6), klo: heltal(q.klo, 0, KLO_MAX),
    mat: typeof q.mat === 'string' ? q.mat.slice(0, 20) : null,
  };
}
export const galleriaAv = (g) => (g.galleria && typeof g.galleria === 'object' ? g.galleria : (g.galleria = rensaGalleria()));
export const galleriaOppen = (g) => { const h = g.min / 60; return h >= OPPET[0] && h < OPPET[1]; };

// ---------- galleriakortet ----------
export function dagensKort(g) { const G = galleriaAv(g); if (G.dag !== g.day) { G.dag = g.day; G.st = []; } return G.st; }
// en stämpel: null = fanns redan, annars { ny, fullt, forsta }
export function stampla(g, typ) {
  const st = dagensKort(g), G = galleriaAv(g);
  if (!STAMPLAR.includes(typ) || st.includes(typ)) return null;
  st.push(typ);
  const fullt = st.length === STAMPLAR.length, forsta = fullt && G.kort === 0;
  if (fullt) { G.kort += 1; g.money += KORT_KR; }
  g.save?.();
  return { ny: typ, fullt, forsta };
}
// guiden: nästa stämpel att peka på (bara tills man har fått sitt första fulla kort)
export function guideSteg(g) {
  const G = galleriaAv(g);
  if (!G.guide || G.kort > 0) return null;
  return STAMPLAR.find((s) => !dagensKort(g).includes(s)) || null;
}

// ---------- önskebrunnen ----------
export const kanOnska = (g) => galleriaAv(g).onskDag !== g.day;
export function onska(g, typ) {
  if (!ONSKNINGAR.includes(typ) || !kanOnska(g) || g.money < MYNT) return false;
  const G = galleriaAv(g);
  g.money -= MYNT; G.onskDag = g.day; G.onskan = { typ, dag: g.day };
  g.save?.();
  return true;
}
// gårdagens (eller äldre) önskan slår in: { typ, n } eller null
export function infria(g) {
  const G = galleriaAv(g), o = G.onskan;
  if (!o || o.dag >= g.day) return null;
  G.onskan = null;
  let n = 0;
  if (o.typ === 'fynd') { n = 30; g.money += n; }
  else if (o.typ === 'kraft') { n = Math.min(20, 100 - (g.energy || 0)); g.energy = Math.min(100, (g.energy || 0) + 20); n = Math.max(0, Math.round(n)); }
  else n = g.glad?.(6, '', 'galleria-onskan', 6) || 0;
  g.save?.();
  return { typ: o.typ, n };
}

// ---------- arkaden ----------
export const kloKvar = (g) => { const G = galleriaAv(g); if (G.kloDag !== g.day) { G.kloDag = g.day; G.klo = 0; } return KLO_MAX - G.klo; };
export function kloVinst(g) { kloKvar(g); galleriaAv(g).klo += 1; g.save?.(); }
export const lotterFor = (poang) => Math.max(poang > 0 ? 1 : 0, Math.min(12, Math.floor(poang / 3)));
export function kittelKlar(g, poang) {
  const G = galleriaAv(g), n = lotterFor(poang), rek = poang > G.rek;
  G.lotter = Math.min(9999, G.lotter + n); if (rek) G.rek = Math.min(999, poang);
  g.save?.();
  return { n, rek };
}
export const VINSTER = [
  { id: 'boll-studs', lotter: 5 }, { id: 'badanka', lotter: 8 }, { id: 'jojo', lotter: 10 }, { id: 'figur-glod', lotter: 14 }, { id: 'figur-isa', lotter: 14 },
  { id: 'nalle-liten', lotter: 25 }, { id: 'plysch-mysan', lotter: 40 }, { id: 'plysch-hoa', lotter: 40 },
];

// ---------- vägen tillbaka ----------
// main.js A.go frågar här: går man UT ur en butik som man gick in i från galleriorna kommer man ut i gången igen.
// Följer man en vän (A.followPlayer), eller har gallerian stängt, blir det staden som vanligt.
export function galleriaVag(A, namn) {
  if (!A.galleriaFran) return namn;
  if (namn === 'city' && BUTIKER.includes(A.sceneName)) {
    if (!A.followPlayer && galleriaOppen(A.game)) return 'kopcentrum';
    A.galleriaFran = null;
  } else if (namn !== 'kopcentrum' && !BUTIKER.includes(namn)) A.galleriaFran = null;
  return namn;
}
