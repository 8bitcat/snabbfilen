// 🌊 VATTENLANDET – kartan (stadsdel 7 i stadsdelsplanen, Carl 2026-11-18: "Vattenlandet: rutschkanor, vågpool, badvakt").
// En egen plats som Djurparken: vattenbussen går hit. Utanför staketet (x < STAKET): hållplatsen och ENTRÉHUSET med kassan.
// Innanför: PROMENADEN (ljusa plattor) runt tre bassänger – BARNPOOLEN (grund, med svampfontänen), VÅGPOOLEN (stor, med
// vågmaskinen i norr och trappan i söder) och LANDNINGSPOOLEN under RUTSCHTORNET med tre kanor (gul, blå, röd), var och en
// en bana av punkter som åkaren följer. OMKLÄDNINGSRUMMET (byt om till badkläder – krävs i vattnet), KIOSKEN, BADVAKTSTORNET,
// SOLSTOLARNA på trädäcket med parasoller, DUSCHARNA, palmer och gräsmattan längst i öster. Natt = stängt, poolerna lyser.
//
// Ritordning i scenen: himlen (skyCanvas) → kullarna bakom (kullCanvas, parallax) → marken (paintGround, en gång) →
// hus, kanor, folk, spelaren y-sorterade (deko.js) → vågorna/glittret per bildruta → kvällens mörker och ljusen.
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';

export const TW = 1800, TH = 520;
export const G = { BASE: 150, TOP: 154, BOTTOM: 508 };                       // husens fot / gåbart område
export const STAKET = 230;                                                    // staketet mellan entrén och parken (x)
export const VANDKORS = { x: STAKET, y0: 290, y1: 330 };                      // vändkorset – öppet när man betalat
export const HALLPLATS = { x: 60, y: 470 };
export const ENTRE = { PRIS: 40, OPPET: [10, 19] };
export const KASSA = { x: 70, y: 150, w: 130, h: 60, lucka: { x0: 112, x1: 156 } };      // entréhuset (foten på y)
export const OMKLADNING = { x: 260, y: 150, w: 120, h: 58, door: { x0: 300, x1: 326 } };
export const KIOSK = { x: 1480, y: 150, w: 110, h: 54, lucka: { x0: 1506, x1: 1562 } };
export const TORN = { x: 1160, y: 150, w: 130, h: 118, topp: 32 };            // rutschtornet: foten på y, krönet på y - h
export const BARNPOOL = { x: 470, y: 300, rx: 92, ry: 40 };                   // ellips
export const SVAMP = { x: 470, y: 292 };
export const VAGPOOL = { x0: 640, y0: 186, x1: 1080, y1: 362, trappa: { x0: 660, x1: 704 } };   // trappan i sydvästra hörnet
export const LANDNING = { x0: 1140, y0: 300, x1: 1430, y1: 380, trappa: { x0: 1380, x1: 1420 } };
export const BADVAKT = { x: 1105, y: 420 };                                   // tornet står på promenaden söder om vågpoolen
export const SOLSTOLAR = [[330, 452], [400, 452], [470, 452], [540, 452], [860, 452], [930, 452], [1000, 452]];
export const PARASOLLER = [[365, 440], [505, 440], [895, 440], [965, 440]];
export const DUSCH = { x: 620, y: 470 };
export const PALMER = [[1470, 230], [1620, 300], [1740, 220], [1700, 440], [1540, 480], [250, 480], [20, 300], [120, 240]];
export const BANKAR = [[1520, 400], [1660, 360]];
export const PAPPERSKORGAR = [[400, 500], [1120, 500]];
export const SKYLT = { x: 160, y: 470 };
export const BLOMMOR = [[440, 180], [560, 180], [1120, 180]];
// de tre kanorna: start uppe i tornet (plattformens höjd), banan ner till landningspoolen (punkterna i världen)
export const KANOR = [
  { id: 'gul', namn: $t('Gula kanan'), c: 0xf0c030, cl: 0xffe070, cd: 0xb08010, tid: 2.6, glad: 1, hojd: 56, bana: [[1272, 112], [1320, 118], [1360, 150], [1370, 200], [1340, 250], [1300, 290], [1280, 322]] },
  { id: 'bla', namn: $t('Blå virveln'), c: 0x3a7bd5, cl: 0x7ab0f0, cd: 0x1e4a90, tid: 3.6, glad: 2, hojd: 84, bana: [[1272, 84], [1330, 86], [1390, 120], [1410, 170], [1380, 210], [1330, 220], [1300, 250], [1330, 290], [1340, 330]] },
  { id: 'rod', namn: $t('Röda tornadon'), c: 0xd8343c, cl: 0xf07a7a, cd: 0x8a1820, tid: 4.8, glad: 3, hojd: 112, bana: [[1272, 56], [1340, 50], [1420, 80], [1450, 140], [1420, 190], [1360, 200], [1310, 180], [1280, 210], [1300, 250], [1350, 270], [1390, 300], [1380, 338]] },
];
export const VAG = { LUGN: 42, VAGOR: 18 };                                   // vågpoolens cykel i sekunder: lugnt, sedan vågor
export const GLASS_PRIS = 15, POMMES_PRIS = 25, MELON_PRIS = 12;

const inEll = (x, y, e) => ((x - e.x) / e.rx) ** 2 + ((y - e.y) / e.ry) ** 2 <= 1;
export const iVagpool = (x, y) => x > VAGPOOL.x0 && x < VAGPOOL.x1 && y > VAGPOOL.y0 && y < VAGPOOL.y1;
export const iLandning = (x, y) => x > LANDNING.x0 && x < LANDNING.x1 && y > LANDNING.y0 && y < LANDNING.y1;
export const iBarnpool = (x, y) => inEll(x, y, BARNPOOL);

// gånghinder: lage 'torr' (promenaden; betalt = vändkorset öppet) eller 'vag' (simmar i vågpoolen)
export function hinder(lage = 'torr', betalt = false) {
  const o = [];
  if (lage === 'vag') {
    o.push([0, 0, TW, VAGPOOL.y0 + 10], [0, VAGPOOL.y1 - 6, TW, TH], [0, 0, VAGPOOL.x0 + 6, TH], [VAGPOOL.x1 - 6, 0, TW, TH]);
    return o;
  }
  o.push([0, 0, TW, G.BASE - 2]);
  for (const H of [KASSA, OMKLADNING, KIOSK, TORN]) { const d = H.door || { x0: H.x + H.w, x1: H.x + H.w }; o.push([H.x, H.y - 30, d.x0 - 1, H.y - 2], [d.x1 + 1, H.y - 30, H.x + H.w, H.y - 2]); }
  if (betalt) o.push([STAKET - 3, 0, STAKET + 3, VANDKORS.y0], [STAKET - 3, VANDKORS.y1, STAKET + 3, TH]);
  else o.push([STAKET - 3, 0, STAKET + 3, TH]);
  o.push([VAGPOOL.x0 - 8, VAGPOOL.y0 - 10, VAGPOOL.x1 + 8, VAGPOOL.y1 + 6]);
  o.push([LANDNING.x0 - 8, LANDNING.y0 - 10, LANDNING.x1 + 8, LANDNING.y1 + 6]);
  o.push([BARNPOOL.x - BARNPOOL.rx - 6, BARNPOOL.y - BARNPOOL.ry - 6, BARNPOOL.x + BARNPOOL.rx + 6, BARNPOOL.y + BARNPOOL.ry + 4]);
  o.push([BADVAKT.x - 12, BADVAKT.y - 10, BADVAKT.x + 12, BADVAKT.y + 2]);
  for (const [x, y] of SOLSTOLAR) o.push([x - 14, y - 6, x + 14, y + 2]);
  for (const [x, y] of PALMER) o.push([x - 5, y - 3, x + 6, y + 2]);
  for (const [x, y] of BANKAR) o.push([x - 15, y - 4, x + 16, y + 1]);
  for (const [x, y] of PAPPERSKORGAR) o.push([x - 4, y - 4, x + 5, y + 1]);
  o.push([DUSCH.x - 8, DUSCH.y - 4, DUSCH.x + 8, DUSCH.y + 2], [SKYLT.x - 8, SKYLT.y - 3, SKYLT.x + 8, SKYLT.y + 1]);
  return o;
}

// ---------------------------------------------------------------- färgerna (mörk → ljus, platta toner)
const pick = (a, v) => a[Math.max(0, Math.min(a.length - 1, Math.round(v)))];
const KF = [0x6c9888, 0x7eaa92, 0x94bc9e];                                   // bortre åsen, blek av avståndet
const KN = [0x2c6634, 0x3a7a3c, 0x4c9046, 0x66a852];                         // närmre kullen
const KT = [0x1c4424, 0x2a5e30, 0x3c763a, 0x58944a];                         // träden på kullen
const GR = [0x2d5a28, 0x3a7131, 0x49863a, 0x5a9a42, 0x6daf4b, 0x88c458];     // stadens parkgräs (samma som Landet)
const HK = [0x1a4222, 0x24582a, 0x317034, 0x438a40, 0x5ea452, 0x7cbc62];     // den klippta häcken
const PL = [0xa6977a, 0xc6b898, 0xd8ccae, 0xe6dcc2, 0xf2ead6];               // promenadens plattor
const PLV = PL.map((c) => mix(mul(c, 0.93), 0xb0c4d0, 0.12));             // samma plattor blöta (lite mörkare och kallare)                 // samma plattor blöta
const ENT = [0x8e8a82, 0xaaa69c, 0xbebab0, 0xd0ccc2, 0xe2ded4];              // entrégårdens grå plattor
const VIT = [0x8a8c90, 0xb8bcc0, 0xdadee0, 0xeef2f2, 0xfcfdfd];              // kakelkanten
const BET = [0x464a54, 0x5a606c, 0x707684, 0x888e9a, 0xa6acb6];              // vågmaskinens betongvägg
const TRAD = [0x5e4024, 0x8a6638, 0xa67e48, 0xbc9258, 0xd2aa6c];             // trädäcket
const ZI = [0x6e767e, 0x8c949c, 0xa8b0b8, 0xc2cad0];                         // duschplattans klinker
const WV = [0x163e78, 0x1e5492, 0x2a6cae, 0x3c88c8, 0x5ca6dc, 0x8ccaee, 0xd8f2fc];   // vågpoolen (djup)
const WL = [0x1c4c88, 0x2662a2, 0x3478bc, 0x4a92d0, 0x6cb0e2, 0x9cd2f0, 0xdcf4fc];   // landningspoolen
const WB = [0x2a6aa8, 0x3a84c0, 0x52a0d6, 0x72bce4, 0x98d4f0, 0xbce6f8, 0xe8f8fe];   // barnpoolen (grund)

// ---------------------------------------------------------------- kullarna bakom (parallax)
// Två lager i platta toner: den bleka åsen långt bort och den gröna kullen med en skogsrand. Ljuset från vänster:
// sluttningar som vetter åt vänster är ljusa, de som vetter åt höger en ton mörkare. Träden ritas punkt för punkt.
const BACK = new Map();
export function kullCanvas(night) {
  if (BACK.has(night)) return BACK.get(night);
  const w = 1200, h = 120, P = new Pix(w, h);
  const N = (c) => (night ? mix(mul(c, 0.4), 0x101634, 0.4) : c);
  const h1 = (x) => 50 + Math.round(Math.sin(x / 140) * 18 + Math.sin(x / 51 + 1) * 8);
  const h2 = (x) => 34 + Math.round(Math.sin(x / 90 + 2) * 12 + Math.sin(x / 31) * 4);
  const put = (x, y, c) => { if (x >= 0 && x < w && y >= 0 && y < h) P.px(x, y, N(c)); };
  for (let x = 0; x < w; x++) {
    const a = h - h1(x), b = h - h2(x), sa = h1(x + 3) - h1(x - 3), sb = h2(x + 3) - h2(x - 3);
    for (let y = a; y < b; y++) {                                               // bortre åsen
      const dep = y - a;
      let i = dep < 1 ? 2 : sa < -3 ? 0 : 1;
      if (dep > 2 && sa >= -3 && vnoise(x, y * 3, 71, 26) > 0.64) i = 2;         // ljusa ängar i sluttningen
      put(x, y, KF[i]);
      if (dep > 3 && hash(x >> 1, y, 72) > 0.985) { put(x, y, KF[0]); put(x + 1, y, KF[0]); put(x, y - 1, KF[1]); }   // dungar långt bort
    }
    for (let y = b; y < h; y++) {                                               // närmre kullen
      const dep = y - b, lit = sb > 1 ? 1 : sb < -2 ? -1 : 0, f = vnoise(x, y * 2, 73, 34);
      let i = dep < 1 ? 3 : dep < 6 + f * 6 ? 2 : 1;
      if (lit < 0 && dep >= 1) i -= 1;
      else if (lit > 0 && dep >= 1 && dep < 10) i = Math.min(3, i + 1);
      if (dep > 14 && f < 0.32) i = Math.max(0, i - 1);                          // fuktigare svackor
      put(x, y, KN[i]);
      if (dep > 2 && hash(x, y, 74) > 0.993) { put(x, y, KN[0]); put(x, y - 1, KN[3]); }   // tuvor
    }
  }
  // skogsranden på kullens krön: runda kronor, ljusa uppe till vänster, mörk kant nere till höger
  const krona = (cx, cy, r, s) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) for (let x = Math.floor(cx - r - 1); x <= Math.ceil(cx + r + 1); x++) {
      const dx = (x + 0.5 - cx) / (r + 0.8), dy = (y + 0.5 - cy) / r, t = Math.hypot(dx, dy);
      if (t >= 1) continue;
      const l = -dx * 0.6 - dy * 0.8 + (hash(x, y, s) - 0.5) * 0.5;
      put(x, y, t > 0.84 && l < 0.1 ? KT[0] : l > 0.5 ? KT[3] : l > -0.15 ? KT[2] : KT[1]);
    }
  };
  for (let x = 4; x < w; x += 3) {
    if (vnoise(x, 0, 75, 70) < 0.52) continue;
    const r = 3 + Math.floor(hash(x, 1, 76) * 3), cy = h - h2(x) + 1 - Math.floor(hash(x, 2, 76) * 3);
    put(x, cy + r, KT[0]); put(x, cy + r + 1, KT[0]);                            // stammen
    krona(x + (hash(x, 3, 76) - 0.5) * 2, cy, r, 77 + x);
  }
  // höga popplar här och där (förr bara svarta stolpar)
  for (let x = 40; x < w; x += 97) {
    const fot = h - h2(x) + 2, H = 16 + Math.floor(hash(x, 4, 78) * 6);
    for (let j = 0; j < 5; j++) { put(x, fot - j, 0x3a2a1a); put(x + 1, fot - j, 0x2a1e14); }
    for (let j = 0; j < H; j++) {
      const u = j / H, half = Math.max(1, Math.round(Math.sin(u * Math.PI) * 3.2)), yy = fot - 4 - j;
      for (let k = -half; k <= half + 1; k++) {
        const l = -k / (half + 1) * 0.7 + (u - 0.5) * 0.8 + (hash(x + k, yy, 79) - 0.5) * 0.5;
        put(x + k, yy, Math.abs(k - 0.5) >= half ? KT[0] : l > 0.45 ? KT[3] : l > -0.1 ? KT[2] : KT[1]);
      }
    }
  }
  const cv = P.flush(); BACK.set(night, cv); return cv;
}

// ---------------------------------------------------------------- marken (en gång)
const vnoise = (x, y, s, cell) => {
  const gx = Math.floor(x / cell), gy = Math.floor(y / cell), sm = (t) => t * t * (3 - 2 * t), u = sm(x / cell - gx), v = sm(y / cell - gy);
  const a = hash(gx, gy, s), b = hash(gx + 1, gy, s), c = hash(gx, gy + 1, s), d = hash(gx + 1, gy + 1, s);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
};
// samma brus, men minns senaste rutan (marken målas rad för rad, så de flesta punkter delar ruta med den förra).
// cx/cy = rutans storlek i x och y
function cn(seed, cx, cy = cx) {
  let lx = NaN, ly = NaN, a = 0, b = 0, c = 0, d = 0;
  return (x, y) => {
    const fx = x / cx, fy = y / cy, ix = Math.floor(fx), iy = Math.floor(fy);
    if (ix !== lx || iy !== ly) { lx = ix; ly = iy; a = hash(ix, iy, seed); b = hash(ix + 1, iy, seed); c = hash(ix, iy + 1, seed); d = hash(ix + 1, iy + 1, seed); }
    let tx = fx - ix, ty = fy - iy;
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}
const RIP = new Map();
const rip = (s) => { if (!RIP.has(s)) RIP.set(s, [cn(s, 3 / 0.18, 2), cn(s + 1, 75, 6), cn(s + 3, 40)]); return RIP.get(s); };
// vatten som stadens flod: rampens ton efter djupet, långa ljusa krusningar på tvären, mörka stråk emellan och
// ett och annat glitter. bas = rampens index (lägre = djupare)
function vattenPx(x, y, W, bas, s) {
  const [n1, n2] = rip(s), r = n1(x, y) * 0.72 + n2(x, y) * 0.28;
  if (hash(x, y, s + 2) > 0.9975) return W[W.length - 1];
  const i = bas + (r > 0.8 ? 2 : r > 0.68 ? 1 : r < 0.24 ? -1 : 0);
  return W[Math.max(0, Math.min(W.length - 2, i))];
}
const djupBas = (d, x, y, s) => { const v = d + (rip(s - 10)[2](x, y) - 0.5) * 0.3; return v > 0.66 ? 1 : v > 0.33 ? 2 : 3; };
// kakelkanten runt en bassäng: k = pixlar ut från vattnet (0 = innersta), max = kantens bredd − 1, j = läget längs kanten
function kakel(set, x, y, k, max, j, accent) {
  let c;
  if (k === max) c = VIT[1];                                                    // ytterkanten mot plattorna
  else if (k === 0) c = mul(accent, 0.72);
  else if (k === 1) c = accent;
  else if (j % 10 === 0) c = VIT[1];                                            // fogarna
  else c = k === max - 1 ? VIT[4] : VIT[3];
  set(x, y, c);
}
// fasta saker på promenaden (bara bild – inga hinder): handdukar, tofflor, en badboll
const HANDDUKAR = [[300, 372, 24, 12, 0xd8343c, 0xf4f1ea], [586, 392, 12, 24, 0x3a7bd5, 0xf0c030], [1196, 466, 26, 12, 0x46a35a, 0xf4f1ea], [1350, 448, 24, 12, 0xe060a0, 0xfff0a0], [740, 396, 24, 12, 0xf0c030, 0x3a7bd5]];
const TOFFLOR = [[330, 392, 0x3a7bd5], [1230, 486, 0xd8343c], [612, 424, 0xf0c030]];
const FOTSPAR = [[[684, 368], [628, 460]], [[476, 346], [600, 462]], [[1400, 386], [1440, 470]]];
export function paintGround() {
  const P = new Pix(TW, TH);
  const D = P.d, set = (x, y, c) => { const i = (y * TW + x) << 2; D[i] = c >> 16; D[i + 1] = (c >> 8) & 255; D[i + 2] = c & 255; D[i + 3] = 255; };   // snabbare än P.px (marken har ingen förskjutning)
  const gras = (x, y) => (x < STAKET - 20 ? y > 300 || y < G.BASE : x > 1440 && y > G.BASE && !(x > 1472 && x < 1598 && y < 178));
  // hur blött det är vid bassängerna (0 torrt … 1 vid kanten)
  const bv = (cx, cy, rx, ry, x, y) => { const dx = x - cx, dy = y - cy, f = (dx / rx) ** 2 + (dy / ry) ** 2 - 1.3, g = Math.hypot(2 * dx / rx ** 2, 2 * dy / ry ** 2) || 1; return f / g; };
  const blott = (x, y) => {                                                    // bara nära bassängerna och duschen räknas
    let m = 16;
    if (x > VAGPOOL.x0 - 22 && x < VAGPOOL.x1 + 22 && y > VAGPOOL.y0 - 22 && y < VAGPOOL.y1 + 20) m = Math.min(m, Math.max(VAGPOOL.x0 - 6 - x, x - VAGPOOL.x1 - 6, VAGPOOL.y0 - 6 - y, y - VAGPOOL.y1 - 4));
    if (x > LANDNING.x0 - 22 && x < LANDNING.x1 + 22 && y > LANDNING.y0 - 22 && y < LANDNING.y1 + 20) m = Math.min(m, Math.max(LANDNING.x0 - 6 - x, x - LANDNING.x1 - 6, LANDNING.y0 - 6 - y, y - LANDNING.y1 - 4));
    if (Math.abs(x - BARNPOOL.x) < BARNPOOL.rx + 26 && Math.abs(y - BARNPOOL.y) < BARNPOOL.ry + 26) m = Math.min(m, bv(BARNPOOL.x, BARNPOOL.y, BARNPOOL.rx, BARNPOOL.ry, x, y));
    if (Math.abs(x - DUSCH.x) < 34 && Math.abs(y - DUSCH.y) < 24) m = Math.min(m, Math.hypot(x - DUSCH.x, (y - DUSCH.y) * 1.6) - 16);
    return m >= 16 ? 0 : 1 - m / 16;
  };
  const gA = cn(101, 30), gB = cn(102, 9), gE = cn(105, 3.4), gF = cn(105, 3.4), hA = cn(109, 2.2), hB = cn(109, 2.2), vA = cn(8, 9);
  for (let y = G.BASE - 20; y < TH; y++) for (let x = 0; x < TW; x++) {
    if (gras(x, y)) {
      // gräset i rampens toner: fläckar i flera skalor och små tuvor (ljus ovansida, skugga under)
      const emb = gE(x, y) - gF(x + 0.7, y + 1.6);
      const n = gA(x, y) * 0.5 + gB(x, y) * 0.26 + emb * 0.7 + (hash(x, y, 103) - 0.5) * 0.1 + 0.18;
      let c = GR[n < 0.3 ? 0 : n < 0.41 ? 1 : n < 0.53 ? 2 : n < 0.65 ? 3 : n < 0.77 ? 4 : 5];
      const kant = (x === STAKET - 21 && y > 300) || (y === 301 && x < STAKET - 20) || (x === 1441 && y > G.BASE);
      if (kant && hash(x, y, 106) > 0.4) c = GR[1];                               // gräset slutar vid kantstenen
      set(x, y, c);
      continue;
    }
    if (y < G.BASE) {
      // den klippta häcken bakom husen: ljus ovansida, bladverk i pixelkorn på framsidan, mörk fot
      const topp = G.BASE - 20 + (vnoise(x, 0, 107, 5) > 0.62 ? 1 : 0) + (hash(x, 1, 108) > 0.9 ? 1 : 0), ly = y - topp;
      if (ly < 0) continue;
      const blad = hA(x, y), e = blad - hB(x + 0.8, y + 1.1);
      let i;
      if (ly === 0) i = 1;                                                     // konturen mot himlen
      else if (ly < 5) i = 4 + (e > 0.12 ? 1 : 0) - (blad < 0.3 ? 1 : 0);      // ovansidan i solen
      else if (y >= G.BASE - 2) i = 0;                                         // foten i skugga
      else { i = 2 + (e > 0.1 ? 1 : e < -0.12 ? -1 : 0) + (ly < 7 ? 1 : 0) - (y > G.BASE - 6 ? 1 : 0); if (blad < 0.22) i = 1; }
      let c = pick(HK, i);
      if (ly > 5 && ly < 16 && hash(x, y, 110) > 0.994) c = [0xf06aa0, 0xfff0f4, 0xf0c030][(hash(x, y, 111) * 3) | 0];   // blommor i häcken
      set(x, y, c);
      continue;
    }
    // promenadens plattor (32 × 16 i förband), entrégårdens grå plattor (16 × 16) och plattorna framför kiosken
    const ent = x < STAKET && y <= 300, R = ent ? ENT : PL, tw = ent ? 16 : 32, off = ent ? 0 : (((y >> 4) & 1) * 16);
    const lx = (x + off) % tw, ly = y & 15, tx = ((x + off) / tw) | 0, ty = y >> 4;
    let i = hash(tx, ty, 6) > 0.6 ? 2 : 3;
    if (lx === tw - 1 || ly === 15) i = 0;                                      // fogen
    else if (ly === 0) i = 4;                                                   // ljus överkant
    else if (lx === 0) i = Math.min(4, i + 1);
    else if (lx === tw - 2 || ly === 14) i -= 1;                                // plattans skuggsida
    else if (hash(x, y, 7) > 0.978) i -= 1;                                     // små gropar
    const kant = (x >= STAKET - 20 && x <= STAKET - 19 && y > 300) || (x < STAKET - 20 && (y === 299 || y === 300)) || (x >= 1439 && x <= 1440 && y > G.BASE) || (x > 1440 && (x === 1473 || x === 1597 || y === 177));
    if (kant) { set(x, y, (x === STAKET - 20 || y === 299 || x === 1439) ? VIT[3] : VIT[1]); continue; }   // kantstenen mot gräset
    let c = R[i];
    if (!ent) {
      const b = blott(x, y);
      if (b > 0.4 && b + (vA(x, y) - 0.5) * 0.5 > 0.8) { c = PLV[i]; if (hash(x, y, 9) > 0.99) c = 0xe4f0f6; }   // blött stänk längs kanterna och vattenpärlor
    }
    if (y === G.BASE || y === G.BASE + 1) c = mul(c, y === G.BASE ? 0.72 : 0.86);    // häckens skugga
    set(x, y, c);
  }
  // trädäcket med solstolarna: bräder på tvären, toner per bräda, ådring, spikar och en framkant med skugga
  for (const [x0, x1] of [[290, 590], [820, 1040]]) {
    for (let y = 430; y < 486; y++) for (let x = x0; x < x1; x++) {
      const r = ((y - 430) / 7) | 0, ry = (y - 430) % 7, sx = (x - x0 + r * 13) % 40, bit = ((x - x0 + r * 13) / 40) | 0;
      let i = hash(bit, r, 9) > 0.55 ? 2 : 3;
      if (ry === 6) i = 0; else if (ry === 0) i = 4; else if (ry === 5) i -= 1;
      else if (sx === 0) i = 1; else if (sx === 1) i = Math.min(4, i + 1);
      else if (hash(x >> 3, y, 10 + bit) > 0.86 && hash(x, y, 11) > 0.4) i -= 1;      // ådringen
      if ((sx === 3 || sx === 36) && (ry === 2 || ry === 4)) i = 0;               // spikarna
      if (x === x0) i = 1; else if (x === x1 - 1) i = 0;
      set(x, y, TRAD[i]);
    }
    for (let x = x0; x < x1; x++) { P.px(x, 486, TRAD[1]); P.px(x, 487, TRAD[0]); P.px(x + 1, 488, mul(P.get(x + 1, 488), 0.76)); }   // framkanten och skuggan
    for (let y = 431; y < 489; y++) P.px(x1, y, mul(P.get(x1, y), 0.78));
  }
  // vågpoolen: kakelkant, vågmaskinens vägg i norr, kakelväggen innanför, vatten som blir djupare mot norr, trappan i sydväst
  const { x0: vx0, y0: vy0, x1: vx1, y1: vy1 } = VAGPOOL;
  for (let y = vy0 - 6; y <= vy1 + 4; y++) for (let x = vx0 - 6; x <= vx1 + 6; x++) {
    const inne = x >= vx0 && x <= vx1 && y >= vy0 && y <= vy1;
    if (!inne) { const k = Math.max(vx0 - x, x - vx1, vy0 - y, y - vy1) - 1, syd = y > vy1 && x >= vx0 && x <= vx1; kakel(set, x, y, k, syd ? 3 : 5, (y < vy0 || y > vy1) ? x - vx0 : y - vy0, 0x3a7bd5); continue; }
    const ly = y - vy0, lx = x - vx0;
    if (ly < 4) { set(x, y, ly === 0 ? 0x2a4e78 : (lx % 8 === 7) ? 0x6c94b8 : ly === 1 ? 0xa8cce6 : 0x8cb8dc); continue; }   // kakelväggen innanför
    let i = djupBas(1 - ly / (vy1 - vy0), x, y, 20);
    if ((lx % 48 === 24 || lx % 48 === 25) && ly > 40 && ly < vy1 - vy0 - 10) i -= 1;   // bottenlinjerna
    if (ly > vy1 - vy0 - 16 && ly < vy1 - vy0 - 12 && lx % 48 > 20 && lx % 48 < 30) i -= 1;
    let c = vattenPx(x, y, WV, i, 10);
    const skugga = Math.max(0, 7 - ly, 3 - lx);                                  // nordväggen och västväggen skuggar vattnet
    if (skugga > 0) c = pick(WV, Math.max(0, WV.indexOf(c) - (skugga > 2 ? 2 : 1)));
    if (ly === 4) c = WV[0];                                                     // mörk vattenlinje
    if (vx1 - x < 2 || vy1 - y < 1) c = WV[5];                                   // solen på syd- och östväggen
    set(x, y, c);
  }
  for (let y = vy1 - 22; y <= vy1; y++) for (let x = VAGPOOL.trappa.x0; x <= VAGPOOL.trappa.x1; x++) {   // trappstegen under vattnet
    const s = (vy1 - y) % 6;
    set(x, y, s === 0 ? 0xdcf0fa : s < 3 ? 0xa8d2ee : s < 5 ? 0x84bce4 : 0x4e8cc4);
  }
  for (const rx of [VAGPOOL.trappa.x0 - 1, VAGPOOL.trappa.x1 + 1]) { for (let y = vy1 - 24; y <= vy1 + 3; y++) { P.px(rx, y, 0xe8eef4); P.px(rx + 1, y, 0x6a7a8a); } P.px(rx, vy1 - 25, 0xffffff); }   // ledstängerna
  for (let x = vx0; x <= vx1; x++) for (let y = vy0 - 16; y < vy0 - 6; y++) {     // vågmaskinens vägg med galler
    const ly = y - (vy0 - 16), lx = x - vx0, g = lx % 40;
    let c = ly === 0 ? BET[4] : ly === 1 ? BET[3] : ly === 9 ? BET[0] : BET[2];
    if (g >= 8 && g < 30 && ly >= 3 && ly <= 7) c = ly === 3 ? BET[0] : (ly & 1) ? 0x1c2028 : BET[1];
    if (lx % 40 === 39 && ly > 1 && ly < 9) c = BET[1];
    if (ly === 8 && ((lx >> 2) & 1)) c = 0xf0c030;                              // gul-svart varningsrand
    else if (ly === 8) c = 0x1c2028;
    set(x, y, c);
  }
  // landningspoolen under kanorna
  const { x0: lx0, y0: ly0, x1: lx1, y1: ly1 } = LANDNING;
  for (let y = ly0 - 6; y <= ly1 + 4; y++) for (let x = lx0 - 6; x <= lx1 + 6; x++) {
    const inne = x >= lx0 && x <= lx1 && y >= ly0 && y <= ly1;
    if (!inne) { const k = Math.max(lx0 - x, x - lx1, ly0 - y, y - ly1) - 1, syd = y > ly1 && x >= lx0 && x <= lx1; kakel(set, x, y, k, syd ? 3 : 5, (y < ly0 || y > ly1) ? x - lx0 : y - ly0, 0xe0a040); continue; }
    const yy = y - ly0, xx = x - lx0;
    if (yy < 3) { set(x, y, yy === 0 ? 0x2a4e78 : (xx % 8 === 7) ? 0x6c94b8 : 0x9cc4e2); continue; }
    const d = Math.min(xx, lx1 - x, yy, ly1 - y);
    let c = vattenPx(x, y, WL, djupBas(Math.min(1, d / 40), x, y, 30), 12);
    const skugga = Math.max(0, 6 - yy, 3 - xx);
    if (skugga > 0) c = pick(WL, Math.max(0, WL.indexOf(c) - (skugga > 2 ? 2 : 1)));
    if (yy === 3) c = WL[0];
    if (lx1 - x < 2 || ly1 - y < 1) c = WL[5];
    set(x, y, c);
  }
  for (let y = ly1 - 16; y <= ly1; y++) for (let x = LANDNING.trappa.x0; x <= LANDNING.trappa.x1; x++) { const s = (ly1 - y) % 6; set(x, y, s === 0 ? 0xdcf0fa : s < 3 ? 0xa8d2ee : s < 5 ? 0x84bce4 : 0x4e8cc4); }
  for (const rx of [LANDNING.trappa.x0 - 1, LANDNING.trappa.x1 + 1]) { for (let y = ly1 - 18; y <= ly1 + 3; y++) { P.px(rx, y, 0xe8eef4); P.px(rx + 1, y, 0x6a7a8a); } P.px(rx, ly1 - 19, 0xffffff); }
  // barnpoolen: grund och ljus, med en bred rosa kakelkant och en låg kakelvägg i norr
  const { x: bx, y: by, rx: brx, ry: bry } = BARNPOOL;
  for (let y = by - bry - 7; y <= by + bry + 7; y++) for (let x = bx - brx - 7; x <= bx + brx + 7; x++) {
    const dx = x + 0.5 - bx, dy = y + 0.5 - by, f = (dx / brx) ** 2 + (dy / bry) ** 2, g = Math.hypot(2 * dx / brx ** 2, 2 * dy / bry ** 2) || 1, dist = (f - 1) / g;   // ≈ pixlar från kanten
    if (dist >= 5.5) continue;
    if (dist >= 0) { const k = Math.min(5, Math.floor(dist)), an = Math.atan2(dy / bry, dx / brx); kakel(set, x, y, k, 5, Math.round((an + Math.PI) * 40), 0xf07090); continue; }
    const top = by - bry * Math.sqrt(Math.max(0, 1 - (dx / brx) ** 2)), ly = y + 0.5 - top, vx = bx - brx * Math.sqrt(Math.max(0, 1 - (dy / bry) ** 2)), lx = x + 0.5 - vx;
    if (ly < 3) { set(x, y, ly < 1 ? 0x3a6a94 : ((x >> 3) & 1) ? 0xb4d8ee : 0x9ccbe8); continue; }
    const fb = f + (rip(4)[2](x, y) - 0.5) * 0.3; let c = vattenPx(x, y, WB, fb < 0.25 ? 1 : fb < 0.6 ? 2 : 3, 14);
    const skugga = Math.max(0, 5 - ly, 3 - lx);
    if (skugga > 0) c = pick(WB, Math.max(0, WB.indexOf(c) - (skugga > 2 ? 2 : 1)));
    if (ly < 4) c = WB[0];
    if (-dist < 1.5 && (dx * bry / brx + dy > 0)) c = WB[5];
    set(x, y, c);
  }
  // duschplattan: små klinkerplattor, blöta, med ett galler till avloppet
  for (let y = DUSCH.y - 8; y <= DUSCH.y + 4; y++) for (let x = DUSCH.x - 14; x <= DUSCH.x + 14; x++) {
    const lx = (x - DUSCH.x + 14) % 5, ly = (y - DUSCH.y + 8) % 5;
    set(x, y, lx === 4 || ly === 4 ? ZI[0] : lx === 0 || ly === 0 ? ZI[3] : hash(x >> 2, y >> 2, 15) > 0.5 ? ZI[2] : ZI[1]);
  }
  P.rect(DUSCH.x - 3, DUSCH.y - 2, 6, 3, 0x2a2e34); for (let x = DUSCH.x - 3; x < DUSCH.x + 3; x += 2) P.vl(x, DUSCH.y - 2, 3, 0x8a929a); P.hl(DUSCH.x - 3, DUSCH.y + 1, 6, ZI[3]);
  // strån och blommor i gräset
  for (let y = G.BASE + 2; y < TH; y++) for (let x = 1; x < TW - 1; x++) {
    if (!gras(x, y) || !gras(x, y - 2)) continue;
    const h = hash(x, y, 112);
    if (h > 0.968) { P.px(x, y - 1, GR[5]); P.px(x, y, GR[4]); P.px(x + 1, y, GR[1]); }                       // ett strå med skugga
    else if (h < 0.004) { const c = [0xfff8ec, 0xf0d040, 0xb08ae0, 0xf090b0][(hash(x, y, 113) * 4) | 0]; P.px(x, y - 1, c); P.px(x, y, mix(c, 0x2d5a28, 0.6)); P.px(x - 1, y - 1, GR[4]); }
  }
  // dagvattenbrunnar i plattorna: järnram, spalter och en fuktig ring
  for (const [gx, gy] of [[430, 236], [1112, 262], [905, 404], [360, 300]]) {
    for (let y = gy - 4; y <= gy + 6; y++) for (let x = gx - 6; x <= gx + 9; x++) { const t = ((x - gx - 1.5) / 7.5) ** 2 + ((y - gy - 1) / 5) ** 2; if (t < 1 && t > 0.55) P.px(x, y, mul(P.get(x, y), 0.92)); }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) P.px(gx - 1 + i, gy - 1 + j, i === 0 || j === 0 ? 0x4a4640 : i === 5 || j === 3 ? 0x8a857a : i % 2 ? 0x24221f : 0x6a655c);
  }
  // pölar vid trapporna och duschen: en ton mörkare, himlen speglas i en ljus rand
  for (const [cx, cy, rx, ry] of [[640, 484, 9, 3], [690, 376, 7, 2.5], [1404, 392, 8, 2.5], [470, 352, 6, 2], [300, 410, 5, 2]]) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const t = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
      if (t > 1 + (hash(x, y, 114) - 0.5) * 0.3) continue;
      const g = P.get(x, y);
      P.px(x, y, y < cy - ry * 0.3 && x < cx ? mix(mul(g, 0.9), 0xd8ecf6, 0.45) : mix(mul(g, 0.82), 0x8aa8c0, 0.25));
    }
  }
  // våta fotspår från bassängerna
  for (const [[ax, ay], [ex, ey]] of FOTSPAR) {
    const n = Math.floor(Math.hypot(ex - ax, ey - ay) / 7), nx = -(ey - ay) / Math.hypot(ex - ax, ey - ay), ny = (ex - ax) / Math.hypot(ex - ax, ey - ay);
    for (let k = 0; k < n; k++) {
      const u = k / n, s = k & 1 ? 2 : -2, x = Math.round(ax + (ex - ax) * u + nx * s), y = Math.round(ay + (ey - ay) * u + ny * s), a = 1 - u * 0.7;
      if (hash(k, 1, ax) > a) continue;
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2], [0, -1]]) P.px(x + dx, y + dy, mul(P.get(x + dx, y + dy), 0.84));
    }
  }
  // handdukar på plattorna: ränder, ljus överkant, mörk nederkant, en vikning och frans på kortsidorna
  for (const [x0, y0, w, h, a, b] of HANDDUKAR) {
    const lang = w >= h;
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
      const t = lang ? x - x0 : y - y0, q = lang ? y - y0 : x - x0, Q = lang ? h : w;
      let c = (((t / 4) | 0) & 1) ? b : a;
      if (q === 0) c = mix(c, 0xffffff, 0.3); else if (q === Q - 1) c = mul(c, 0.72);
      if (t === (lang ? w : h) >> 1) c = mul(c, 0.82);                          // vikningen
      if ((t === 0 || t === (lang ? w : h) - 1) && (q & 1)) c = mix(c, 0xffffff, 0.45);   // fransen
      P.px(x, y, c);
    }
    for (let k = 1; k <= w; k++) P.px(x0 + k, y0 + h, mul(P.get(x0 + k, y0 + h), 0.76));
    for (let k = 1; k <= h; k++) P.px(x0 + w, y0 + k, mul(P.get(x0 + w, y0 + k), 0.76));
  }
  // tofflor (ett par) och en badboll
  for (const [x, y, c] of TOFFLOR) for (const ox of [0, 5]) {
    for (let j = 0; j < 7; j++) for (let i = 0; i < 3; i++) if (!((j === 0 || j === 6) && i !== 1)) P.px(x + ox + i, y + j + (ox ? 1 : 0), j === 0 || i === 0 ? mix(c, 0xffffff, 0.3) : i === 2 || j === 6 ? mul(c, 0.7) : c);
    P.hl(x + ox, y + 2 + (ox ? 1 : 0), 3, 0xf4f1ea); P.vl(x + ox + 3, y + 1 + (ox ? 1 : 0), 6, mul(P.get(x + ox + 3, y + 3), 0.78));
  }
  { const cx = 1268, cy = 402, f = [0xd8343c, 0xf4f1ea, 0x3a7bd5, 0xf0c030];
    for (let k = -3; k <= 4; k++) P.px(cx + k + 1, cy + 4, mul(P.get(cx + k + 1, cy + 4), 0.74));
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { if (x * x + y * y > 11) continue; let c = f[(((Math.atan2(y, x) + Math.PI) / (Math.PI / 2)) | 0) & 3]; if (x + y < -3) c = mix(c, 0xffffff, 0.4); else if (x + y > 2) c = mul(c, 0.74); P.px(cx + x, cy + y, c); }
    P.px(cx - 1, cy - 2, 0xffffff); }
  return P.flush();
}
export const OPPETTEXT = () => $t`Öppet ${ENTRE.OPPET[0]}–${ENTRE.OPPET[1]} · entré ${ENTRE.PRIS} kr`;
