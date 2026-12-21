// 🏛️ GAMLA STAN – kartan, marken och takåsarna (Carl 2026-11-18: "kan vi bygga gamla stan … kullersten, bibliotek,
// museum, teater, antikaffär, kvällsmarknad"). En egen plats som Tassbacken och Pixelberg: man åker hit med den
// gamla bussen från vilken hållplats som helst i stan (city.js) och tillbaka från hållplatsen vid Stadsporten.
//
// Norr om STORGATAN står de gamla husen tätt, vägg i vägg, i ockra, rosa, terrakotta och kalkvitt med korsvirke,
// tegeltak, kupor och skorstenar: BIBLIOTEKET, ANTIKAFFÄREN, GAMLA KAFÉET, VALVET (gränden), MUSEET, GULDSMEDEN,
// TEATERN, LYKTMAKAREN och fyra bostadshus. Bakom husen takåsarna och domkyrkans torn (parallax). Söder om gatan
// STORTORGET med BRUNNEN, kvällsmarknadens stånd med lyktor (16–22), bänkarna, lindarna och gatumusikanten, och
// längst i väster STADSPORTEN. Allt är kullersten – ett pixelkorn, ljuset från sydväst.
//
// Scenen (js/scenes/gamlastan.js) ritar: himlen + takåsarna (parallax) → marken (paintGround, en gång) → husen,
// stånden, lyktorna, folket y-sorterade → kvällens mörker och lyktornas sken.
import { Pix, mix, mul, hash } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';

export const TW = 1760, TH = 500;
export const G = { BASE: 196, GATA: [196, 300], TOP: 192, BOTTOM: 492 };
// husen på norra sidan (fasaden står på BASE, dörren x0–x1). typ styr målningen i hus.js, farg bostadshusens puts
export const HUS = {
  port: { id: 'port', namn: $t('STADSPORTEN'), x: 0, w: 56, h: 150, door: { x0: 10, x1: 46 }, typ: 'port' },
  bibliotek: { id: 'bibliotek', namn: $t('BIBLIOTEKET'), x: 62, w: 190, h: 112, door: { x0: 142, x1: 172 }, typ: 'bibliotek' },
  antik: { id: 'antik', namn: $t('ANTIKAFFÄREN'), x: 258, w: 120, h: 96, door: { x0: 318, x1: 338 }, typ: 'antik' },
  hus1: { id: 'hus1', x: 384, w: 96, h: 104, door: { x0: 418, x1: 434 }, typ: 'bostad', farg: 'ockra' },
  kafe: { id: 'kafe', namn: $t('GAMLA KAFÉET'), x: 486, w: 140, h: 92, door: { x0: 548, x1: 570 }, typ: 'kafe' },
  valv: { id: 'valv', namn: $t('VALVET'), x: 632, w: 44, h: 84, door: { x0: 638, x1: 670 }, typ: 'valv' },
  museum: { id: 'museum', namn: $t('MUSEET'), x: 682, w: 200, h: 118, door: { x0: 768, x1: 796 }, typ: 'museum' },
  guldsmed: { id: 'guldsmed', namn: $t('GULDSMEDEN'), x: 888, w: 104, h: 94, door: { x0: 934, x1: 952 }, typ: 'guldsmed' },
  hus2: { id: 'hus2', x: 998, w: 110, h: 108, door: { x0: 1042, x1: 1058 }, typ: 'bostad', farg: 'rosa' },
  teater: { id: 'teater', namn: $t('TEATERN'), x: 1114, w: 230, h: 124, door: { x0: 1210, x1: 1248 }, typ: 'teater' },
  hus3: { id: 'hus3', x: 1350, w: 100, h: 100, door: { x0: 1388, x1: 1404 }, typ: 'bostad', farg: 'bla' },
  lyktmakare: { id: 'lyktmakare', namn: $t('LYKTMAKAREN'), x: 1456, w: 112, h: 98, door: { x0: 1504, x1: 1522 }, typ: 'lykt' },
  hus4: { id: 'hus4', x: 1574, w: 96, h: 106, door: { x0: 1610, x1: 1626 }, typ: 'bostad', farg: 'gron' },
  hus5: { id: 'hus5', x: 1676, w: 84, h: 98, door: { x0: 1706, x1: 1722 }, typ: 'bostad', farg: 'terra' },
};
export const HUSLISTA = Object.keys(HUS);
// söder om gatan
export const TORG = { x: 880, y: 396, rx: 200, ry: 82 };     // Stortorget (solfjäder och tre svaga stenringar runt brunnen)
export const BRUNN = { x: 880, y: 390 };                      // brunnen med tak och hink
export const STAND = [                                        // kvällsmarknadens stånd (typ styr varorna)
  { id: 'brod', x: 712, y: 342, typ: 'brod' }, { id: 'blommor', x: 1050, y: 342, typ: 'blommor' },
  { id: 'honung', x: 690, y: 448, typ: 'honung' }, { id: 'keramik', x: 1070, y: 448, typ: 'keramik' }, { id: 'ljus', x: 880, y: 476, typ: 'ljus' },
];
export const MUSIKANT = { x: 1000, y: 416 };                  // gatumusikanten (dragspel) vid brunnen
export const SAGOBANK = { x: 760, y: 420 };                   // bänken där sagoberätterskan sitter på kvällen
export const BANKAR = [{ x: 420, y: 380 }, { x: 520, y: 380 }, { x: 1260, y: 380 }, { x: 1360, y: 380 }, { x: 240, y: 460 }, { x: 1560, y: 460 }];
export const LYKTOR = [120, 330, 560, 820, 1080, 1320, 1540].map((x) => ({ x, y: G.GATA[1] - 4 }));   // gatlyktorna längs gatans södra kant
export const TORGLYKTOR = [[700, 400], [1060, 400], [780, 470], [980, 470]].map(([x, y]) => ({ x, y }));
export const TRAD = [[140, 350], [300, 470], [1480, 350], [1640, 470], [600, 480], [1160, 480]].map(([x, y]) => ({ x, y, kind: 'lind' }));
export const RABATTER = [[200, 400], [1580, 400], [420, 470], [1380, 470]].map(([x, y]) => ({ x, y }));
export const HALLPLATS = { x: 1700, y: 300 };                 // hållplatsen GAMLA STAN (gatans södra kant, östra änden)
export const SKYLT = { x: 1740, y: 300 };
export const KAFEBORD = [{ x: 506, y: G.BASE + 18 }, { x: 600, y: G.BASE + 18 }];
export const BLOMLADOR = [{ x: 400, y: G.BASE + 4 }, { x: 1020, y: G.BASE + 4 }, { x: 1596, y: G.BASE + 4 }];
export const DUVOR = [[840, 372], [900, 372], [920, 392], [860, 410]];   // duvorna på torget
export const MARKNAD = [16, 22];                              // kvällsmarknaden är öppen 16–22

// gånghinder (fotavtryck)
export function hinder() {
  const o = [];
  for (const id of HUSLISTA) { const h = HUS[id]; if (h.typ === 'valv') continue; o.push([h.x, G.BASE - 34, h.door.x0 - 1, G.BASE - 2], [h.door.x1 + 1, G.BASE - 34, h.x + h.w, G.BASE - 2]); }
  o.push([0, 0, TW, G.BASE - 6]);                                            // bakom husen
  o.push([BRUNN.x - 16, BRUNN.y - 10, BRUNN.x + 16, BRUNN.y + 8]);
  for (const s of STAND) o.push([s.x - 22, s.y - 8, s.x + 22, s.y + 2]);
  for (const b of BANKAR) o.push([b.x - 15, b.y - 4, b.x + 16, b.y + 1]);
  o.push([SAGOBANK.x - 15, SAGOBANK.y - 4, SAGOBANK.x + 16, SAGOBANK.y + 1]);
  for (const l of [...LYKTOR, ...TORGLYKTOR]) o.push([l.x - 2, l.y - 2, l.x + 3, l.y + 1]);
  for (const t of TRAD) o.push([t.x - 4, t.y - 3, t.x + 5, t.y + 2]);
  for (const r of RABATTER) o.push([r.x - 13, r.y - 5, r.x + 14, r.y + 5]);
  for (const k of KAFEBORD) o.push([k.x - 8, k.y - 4, k.x + 9, k.y + 1]);
  for (const b of BLOMLADOR) o.push([b.x - 14, b.y - 5, b.x + 14, b.y + 1]);
  o.push([MUSIKANT.x - 6, MUSIKANT.y - 3, MUSIKANT.x + 7, MUSIKANT.y + 1]);
  return o;
}

// ---------------------------------------------------------------- takåsarna (parallax bakom husen)
// Gamla stans tak sedda över husraden: gavlar och sadeltak om vartannat i tegelrött och brunt, skorstenar med
// rök, takfönster, och domkyrkans torn med urtavla, ljudluckor och grönärgad spira. Om natten tänds takfönstren.
const BACK = new Map();
export function takCanvas(night) {
  if (BACK.has(night)) return BACK.get(night);
  const w = 1200, h = 110, P = new Pix(w, h);
  const N = (c) => (night ? mix(mul(c, 0.4), 0x101634, 0.35) : c);
  const px = (x, y, c) => { if (c != null) P.px(x, y, N(c)); };
  const TAK = [[0x8a3a2a, 0xb04c34, 0xc86a4a], [0x6a3c28, 0x8a5236, 0xa86a46], [0x4a4a56, 0x62626e, 0x7a7a88], [0x7a3a1e, 0x9a4c2a, 0xb86a3e]];
  let x = -20, k = 0;
  while (x < w + 40) {
    const bw = 44 + ((hash(k, 1, 71) * 50) | 0), bh = 18 + ((hash(k, 2, 71) * 22) | 0), gavel = hash(k, 3, 71) > 0.55, pal = TAK[k % 4], yb = h - 1, yt = yb - bh;
    for (let i = 0; i < bw; i++) for (let y = yt; y <= yb; y++) {
      const u = (y - yt) / Math.max(1, bh);
      if (gavel) { const half = bw / 2, dx = Math.abs(i - half); if (dx > half * (0.25 + u * 0.75)) continue; }
      const r = Math.floor((y - yt) / 3), rr = (y - yt) % 3, ii = i + (r & 1) * 2;
      let c = rr === 0 ? pal[2] : rr === 2 ? pal[0] : pal[1];
      if (ii % 5 === 4) c = mul(c, 0.82);
      if (hash(Math.floor(ii / 5), r, 72 + k) > 0.95) c = mix(c, 0x5a7a3a, 0.3);
      px(x + i, y, c);
    }
    if (!gavel) for (let i = 0; i < bw; i++) px(x + i, yt, mix(pal[2], 0xffffff, 0.25));
    // skorsten med rök, takfönster
    const cx = x + 8 + ((hash(k, 4, 71) * (bw - 16)) | 0);
    for (let y = yt - 7; y < yt + 4; y++) for (let i = 0; i < 5; i++) px(cx + i, y, y === yt - 7 ? 0x8a8a84 : (i + y) % 3 ? 0x8a4a3a : 0x6a3428);
    if (hash(k, 5, 71) > 0.5) { const fx = x + ((hash(k, 6, 71) * (bw - 12)) | 0) + 4; P.rect(fx, yt + 6, 5, 4, night ? 0xf8d878 : N(0x6a8ab0)); P.hl(fx, yt + 5, 5, N(0xd8d4c8)); }
    x += bw + 2 + ((hash(k, 7, 71) * 6) | 0); k++;
  }
  // domkyrkans torn mitt i bilden
  const kx = 560, ky = 22, tw = 22;
  for (let j = 0; j < 80; j++) for (let i = 0; i < tw; i++) px(kx + i, ky + j, i === tw - 1 ? 0x9a9488 : i === 0 ? 0xe8e4da : j % 10 === 9 || (i + (Math.floor(j / 10) & 1) * 5) % 10 === 9 ? 0xc0bab0 : j % 10 === 0 ? 0xe2ded4 : 0xd6d1c6);
  for (let j = 0; j < 30; j++) { const half = Math.max(0, 11 - Math.round(j * 0.38)); for (let i = -half; i <= half; i++) px(kx + 11 + i, ky - 1 - j, (i + 30) % 3 === 0 ? 0x2a6a5a : i < -half + 2 ? 0x7ac8b0 : 0x4a8a7a); }
  P.vl(kx + 11, ky - 40, 10, N(0x3a3a3e)); px(kx + 11, ky - 41, 0xd8b040); px(kx + 10, ky - 39, 0xd8b040); px(kx + 12, ky - 39, 0xd8b040);
  for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) { const d = Math.hypot(i - 4, j - 4); if (d < 4.6) px(kx + 7 + i, ky + 10 + j, d > 3.6 ? 0x2a2a30 : 0xfaf6ea); }
  px(kx + 11, ky + 14, 0x2a2a30); px(kx + 11, ky + 13, 0x2a2a30); px(kx + 12, ky + 15, 0x2a2a30); px(kx + 13, ky + 16, 0x2a2a30);
  for (const sx of [kx + 4, kx + 13]) for (let j = 0; j < 10; j++) for (let i = 0; i < 5; i++) px(sx + i, ky + 26 + j, j % 2 ? 0x2a3448 : 0x5a5a66);
  for (const sx of [kx + 4, kx + 13]) { P.rect(sx, ky + 48, 5, 10, night ? 0xf0c860 : N(0x5a7aa0)); px(sx + 2, ky + 47, 0xe8e4da); }
  const cv = P.flush(); BACK.set(night, cv); return cv;
}

// ---------------------------------------------------------------- marken (en gång)
// Sedd ovanifrån med ljuset uppe från vänster. Varje sten är en platt yta med en ramp på fyra toner: ljus överkant och
// vänsterkant, mörk underkant, och fogen i en mörkare ton av stenen. Uppifrån och ner: granithällar längs husen
// (trottoaren) med kantsten, STORGATAN i kullersten med det slitna stråket i mitten och stråk från varje dörr,
// rännstenen med gallren, kantstenen, torgytan i smågatsten med granitband och slitna stigar mot torget,
// STORTORGET i solfjäder med tre svaga ringar och en liten kompassros runt brunnens stenfot, och gräskanten längst i söder.
const KS = [0x544e48, 0x6e675e, 0x8a8278, 0xa59c90, 0xc0b6a8];     // kullersten (mörk → ljus)
const GR = [0x5a5752, 0x7a7670, 0x99948c, 0xb7b1a7, 0xd4cec2];     // granit (hällar, kantsten, band, stenfoten)
const FOG = 0x564f47;                                                // fogarna (sand och smuts)
const GRAS = [0x2e6a2a, 0x3e8232, 0x52983c, 0x68b04a, 0x88c85c];    // gräset längst i söder
const JR = [0x1e2228, 0x2c323a, 0x3e4650, 0x58626e, 0x76808c];       // järn (galler, brunnslock, trädens ringar)
const JORD = [0x2e1e14, 0x3e2a1c, 0x523a26, 0x684a30];
const q = (pal, v) => pal[v <= 0 ? 0 : v >= 0.999 ? pal.length - 1 : Math.floor(v * pal.length)];
const Y_KANT = G.BASE + 12, Y_GATA = G.BASE + 15, Y_RANN = 246, Y_SKANT = G.GATA[1] - 2, Y_TORG = G.GATA[1] + 1, Y_GKANT = 477, Y_GRAS = 479;

// en rad stenar: för varje x var i stenen man är (A från vänster, B från höger), stenens nummer och bredd
const RADER = new Map();
function rad(r, s, w0, wv) {
  const k = s * 1000 + r; let R = RADER.get(k); if (R) return R;
  const n = TW + 2, A = new Uint8Array(n), B = new Uint8Array(n), I = new Uint16Array(n), W = new Uint8Array(n);
  let x = -Math.floor(hash(r, 0, s) * w0), id = 0;
  while (x < n) { const w = w0 + Math.floor(hash(r, ++id, s + 1) * wv); for (let i = 0; i < w; i++) { const X = x + i; if (X >= 0 && X < n) { A[X] = i; B[X] = w - 1 - i; I[X] = id; W[X] = w; } } x += w; }
  R = { A, B, I, W, SL: new Int8Array(id + 2).fill(-1) }; RADER.set(k, R); return R;
}
// en kullersten i förbandet (rader om rh pixlar). slit(cx, cy) ger 0–1 för stenens mitt: sliten sten är ljusare och slätare
function sett(x, y, y0, s, rh, w0, wv, ljus, slit) {
  const r = Math.floor((y - y0) / rh), ry = y - y0 - r * rh, R = rad(r, s, w0, wv), a = R.A[x], b = R.B[x], id = R.I[x];
  if (ry === rh - 1 || b === 0) return FOG;
  if ((a === 0 || b === 1) && (ry === 0 || ry === rh - 2)) return mix(FOG, KS[2], 0.45);   // rundade hörn
  const h = hash(id, r, s), t = hash(id, r, s + 7);
  let sl = 0;
  if (slit) { sl = R.SL[id]; if (sl < 0) sl = R.SL[id] = slit(x - a + (R.W[x] >> 1), y0 + r * rh + 2, hash(id, r, s + 9)); }
  return ton(0.5 + ljus + (h - 0.5) * (0.2 - sl * 0.1) + (ry === 0 ? 0.2 : 0) + (a === 0 ? 0.08 : 0) - (ry === rh - 2 ? 0.2 - sl * 0.06 : 0) - (b === 1 ? 0.06 : 0) + sl * 0.12, t);
}
// stenens färg: kullerstenens ramp, och var tionde sten lite varmare eller kallare
const ton = (v, t) => { const c = q(KS, v); return t > 0.9 ? mix(c, 0xb07650, 0.16) : t < 0.07 ? mix(c, 0x56667e, 0.14) : c; };
// torgytan i solfjäder: fjäll av bågar (fjällen i raden under täcker de ovanför), stenarna i bågar runt fjällets mitt
// mossa i fogarna där få går (längst i söder, under bänkarna)
const mossa = (x, y) => (y > 430 && hash(x, y, 56) < (y - 430) / 90 ? (hash(x, y, 57) > 0.5 ? 0x5a7a3a : 0x4a6a32) : FOG);
const FS = 52, FD = 26, FR = 30, FY = 1.3, FW = 6, FT = 40, FANSLIT = new Map();   // mönstret upprepas var FS:e pixel i x och var FT:e i y
// fjällen räknas ut en gång för en ruta FS × FT (vilket fjäll, vilken ring och sten, och stenens skuggning)
let FLUT = null;
const FSIST = [-1, 0];   // senaste fjällets slitage (grannpixlarna hör oftast till samma fjäll)
function fanLut() {
  const n = FS * FT, J = new Int8Array(n), C = new Int16Array(n), RK = new Int16Array(n), V = new Float32Array(n);
  for (let ty = 0; ty < FT; ty++) for (let tx = 0; tx < FS; tx++) {
    const i = ty * FS + tx, Y = ty * FY, j0 = Math.floor(Y / FD);
    J[i] = 99;
    for (let j = j0 + 2; j >= j0 - 1; j--) {
      const off = (j & 1) * (FS >> 1), cx = Math.round((tx - off) / FS) * FS + off, cy = j * FD, dx = tx - cx, dy = Y - cy, d = Math.hypot(dx, dy);
      if (d >= FR) continue;
      J[i] = j; C[i] = cx;
      if (d > FR - 1.1) { RK[i] = -1; break; }
      const ring = Math.floor(d / FW), dr = d - ring * FW, L = Math.PI * (ring * FW + FW / 2), m = Math.max(2, Math.round(L / 8)), th = Math.atan2(dy, dx), pos = (th + Math.PI) / Math.PI * m + (ring & 1) * 0.5, k = Math.floor(pos), fr = (pos - k) * L / m;
      if (dr < 1 || fr < 1.2) { RK[i] = -1; break; }
      const e = d > 0 ? -(dx + dy) / (d * 1.42) : 0;
      RK[i] = ring * 64 + k; V[i] = (dr < 2.2 ? -0.18 * e : dr > FW - 1.4 ? 0.18 * e : 0) + (fr < 2.4 ? 0.07 : 0);
      break;
    }
  }
  return (FLUT = { J, C, RK, V });
}
function fan(x, y, slit) {
  const L = FLUT || fanLut(), yy = y - Y_TORG, by = Math.floor(yy / FT), ty = yy - by * FT, bx = Math.floor(x / FS), i = ty * FS + (x - bx * FS);
  if (L.J[i] === 99 || L.RK[i] < 0) return mossa(x, y);
  const j = L.J[i] + by * 2, cx = L.C[i] + bx * FS, ring = L.RK[i] >> 6, k = L.RK[i] & 63, h = hash(cx * 7 + k, j * 13 + ring, 51), fk = (j + 8) * 4096 + cx + 64;
  let sl = 0;
  if (slit) { if (fk === FSIST[0]) sl = FSIST[1]; else { sl = FANSLIT.get(fk); if (sl === undefined) { sl = slit(cx, Y_TORG + Math.round(j * FD / FY) + 6, hash(cx, j, 52)); FANSLIT.set(fk, sl); } FSIST[0] = fk; FSIST[1] = sl; } }
  return ton(0.54 + (h - 0.5) * (0.18 - sl * 0.08) + L.V[i] + sl * 0.1, hash(k, j * 31 + ring, 53));
}
// granithällar och kantsten: rader om rh, hällar w breda (förskjutna off varannan rad)
function hall(x, y, y0, rh, w, off, s, ljus = 0) {
  const r = Math.floor((y - y0) / rh), ry = y - y0 - r * rh, xx = x + (r & 1) * off + 64, c = Math.floor(xx / w), rx = xx - c * w;
  if (ry === rh - 1 || rx === w - 1) return mix(FOG, GR[0], 0.4);
  const v = 0.54 + ljus + (hash(c, r, s) - 0.5) * 0.16 + (ry === 0 ? 0.18 : 0) + (rx === 0 ? 0.08 : 0) - (ry === rh - 2 && rh > 3 ? 0.12 : 0);
  return q(GR, v);
}
// kantsten: ljus ovansida, mörk framsida, fogar
function kantsten(x, y, y0, s) {
  const c = Math.floor((x + 9) / 26), rx = (x + 9) - c * 26, j = y - y0;
  if (rx === 25) return j === 2 ? GR[0] : GR[1];
  return j === 0 ? q(GR, 0.84 + (hash(c, 0, s) - 0.5) * 0.1) : j === 1 ? q(GR, 0.62 + (hash(c, 0, s) - 0.5) * 0.1) : GR[1];
}
// avståndet från punkten till sträckan a–b (stigarna över torget)
const dSeg = (x, y, ax, ay, bx, by) => { const vx = bx - ax, vy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy))); return Math.hypot(x - ax - t * vx, (y - ay - t * vy) * 1.8); };
const GANG = [384, 392];   // gångstråket tvärs över torgytan (y)
const STIGAR = [[560, Y_TORG, TORG.x - 150, TORG.y - 20], [1200, Y_TORG, TORG.x + 150, TORG.y - 20], [1690, Y_TORG + 2, 1460, 420], [120, Y_TORG, 330, 430]];

export function paintGround() {
  const P = new Pix(TW, TH);
  // (bakom husen lämnas genomskinligt – där syns takåsarna, takCanvas; bara valvets gränd målas, nedan)
  const dorrar = HUSLISTA.map((id) => HUS[id]).filter((h) => h.typ !== 'valv').map((h) => [h.door.x0, h.door.x1]);
  const slitGata = (cx, cy, h) => {
    let m = 1 - Math.abs(cy - 236) / 30;                                                    // det slitna stråket mitt på gatan
    for (const [d0, d1] of dorrar) if (cx >= d0 - 2 && cx <= d1 + 2) m = Math.max(m, 0.95 - (cy - Y_GATA) / 90);   // stråken från dörrarna
    return h < m * 1.2 - 0.2 ? 1 : 0;
  };
  const slitTorg = (cx, cy, h) => { let m = 0; for (const [ax, ay, bx, by] of STIGAR) m = Math.max(m, 1 - dSeg(cx, cy, ax, ay, bx, by) / 16); return h < m * 1.3 - 0.25 ? 1 : 0; };
  for (let y = G.BASE; y < TH; y++) for (let x = 0; x < TW; x++) {
    let c;
    if (y < Y_KANT) c = hall(x, y, G.BASE, 6, 17, 8, 3, 0.04);                             // trottoarens granithällar
    else if (y < Y_GATA) c = kantsten(x, y, Y_KANT, 4);
    else if (y < Y_SKANT) {
      if (y >= Y_RANN && y < Y_RANN + 6) {                                                  // rännstenen: två rader flata stenar som lutar mot mitten
        const j = y - Y_RANN, k = Math.floor((x + 3) / 12), rx = (x + 3) - k * 12;
        c = j === 3 ? (hash(x >> 1, k, 44) > 0.9 ? 0x7a90a8 : 0x403e3c) : q(GR, [0.66, 0.5, 0.36, 0, 0.42, 0.58][j] + (hash(k, j > 3 ? 1 : 0, 45) - 0.5) * 0.1);
        if (rx === 11 && j !== 3) c = mix(c, FOG, 0.6);
      } else c = sett(x, y, Y_GATA, 5, 5, 5, 4, 0, slitGata);
    } else if (y < Y_TORG) c = kantsten(x, y, Y_SKANT, 6);
    else if (y < Y_GKANT) {
      const gx = x >= 300 && x < 310 ? 300 : x >= 1424 && x < 1434 ? 1424 : -1;
      if (y >= GANG[0] && y <= GANG[1] && ((x >= 40 && x < 690) || (x >= 1070 && x < 1720))) c = y === GANG[0] || y === GANG[1] ? q(GR, 0.36) : hall(x, y, GANG[0] + 1, 7, 13, 0, 17, 0.06);   // gångstråket i granithällar framför bänkarna
      else if (gx > 0 && y < GANG[0]) { const i = x - gx; c = i === 0 || i === 9 ? q(GR, 0.36) : hall(y, x, gx + 1, 8, 9, 4, 19, 0.06); }   // stråken från gatan ner till gångstråket
      else c = fan(x, y, slitTorg);
    } else if (y < Y_GRAS) c = y === Y_GKANT ? q(GR, 0.78 + (hash(x / 22 | 0, 1, 15) - 0.5) * 0.1) : GR[1];
    else {                                                                                    // gräset: platta toner, tuvor med ljus topp
      let v = 0.46 + (Math.sin(x * 0.045 + Math.sin(y * 0.3) * 2) > 0.55 ? 0.12 : 0) - (y === Y_GRAS ? 0.2 : 0);
      if (hash(x >> 1, y, 31) > 0.84) v += 0.24; else if (hash(x >> 1, y - 1, 31) > 0.84) v -= 0.16;
      c = q(GRAS, v);
    }
    P.px(x, y, c);
  }
  // husfotens skugga på hällarna (takfoten och sockeln skuggar lite)
  for (let x = 0; x < TW; x++) { P.px(x, G.BASE, 0x2a1c1e, 0.28); P.px(x, G.BASE + 1, 0x2a1c1e, 0.16); P.px(x, G.BASE + 2, 0x2a1c1e, 0.08); }

  // STORTORGET: solfjädern fortsätter över torget, med bara tre svaga stenringar runt brunnen (den mellersta i
  // blek röd porfyr), granitkanten ytterst och en liten kompassros inlagd i stenar nära stenarnas egen ton
  const RS = TORG.rx / TORG.ry;
  const RINGAR = [[35, 0], [80, 0.14], [146, 0.06]];   // [innerkant, porfyr]: ringarna är 5 bildpunkter breda
  // kompassrosen: tre långa och fyra korta armar (den norra skulle stå bakom brunnen), varje arm ljus på ena sidan
  // och mörk på den andra. Ingen del ligger där brunnen står (stenfoten och mellan stolparna).
  const ROS0 = 41, brunnFot = (x, y) => Math.hypot((x - BRUNN.x) / 36, (y - BRUNN.y - 6) / 15) < 1 || (Math.abs(x - BRUNN.x) <= 28 && y <= BRUNN.y + 6);
  const ros = (x, y) => {
    if (brunnFot(x, y)) return -1;
    const dx = x - TORG.x, dy = (y - TORG.y) * RS;
    for (let a = 0; a < 8; a++) {
      if (a === 6) continue;
      const al = a * Math.PI / 4, L = a % 2 ? 63 : 72, ca = Math.cos(al), sa = Math.sin(al), along = dx * ca + dy * sa, lat = -dx * sa + dy * ca;
      if (along < ROS0 || along > L) continue;
      if (Math.abs(lat) > (a % 2 ? 10 : 9.5) * (1 - (along - ROS0) / (L - ROS0))) continue;
      return a * 2 + (lat < 0 ? 0 : 1);
    }
    return -1;
  };
  const ROSF = [mix(KS[4], 0xb07650, 0.1), mix(KS[0], 0x9a5040, 0.12), mix(KS[3], KS[4], 0.6), mix(KS[0], KS[1], 0.35)];   // lång ljus, lång mörk, kort ljus, kort mörk (1–2 toner från stenarna)
  const ROSK = FOG;
  for (let y = TORG.y - TORG.ry; y <= TORG.y + TORG.ry; y++) for (let x = TORG.x - TORG.rx; x <= TORG.x + TORG.rx; x++) {
    const dx = x - TORG.x, dy = (y - TORG.y) * RS, d = Math.hypot(dx, dy);
    if (d > TORG.rx) continue;
    const th = Math.atan2(dy, dx), e = d > 0 ? -(dx + dy) / (d * 1.42) : 0;               // e > 0: ytan vetter mot ljuset (uppe till vänster)
    let c;
    if (d > TORG.rx - 7) {                                                                    // granitkanten
      const n = Math.round(2 * Math.PI * TORG.rx / 14), pos = (th + Math.PI) / (2 * Math.PI) * n, k = Math.floor(pos), fr = (pos - k) * 14, dr = TORG.rx - d;
      c = dr < 1.2 ? GR[0] : fr < 1 ? mix(FOG, GR[0], 0.4) : q(GR, 0.58 + (hash(k, 3, 37) - 0.5) * 0.12 + (dr > 5.5 ? -0.14 : dr < 2.4 ? 0.14 : 0) * (e >= 0 ? -1 : 1));
    } else {
      c = fan(x, y, slitTorg);
      for (const [r0, por] of RINGAR) {
        const dr = d - r0;
        if (dr < 0 || dr >= 5) continue;
        const rm = r0 + 2.5, n = Math.max(8, Math.round(2 * Math.PI * rm / 10)), pos = (th + Math.PI) / (2 * Math.PI) * n, k = Math.floor(pos), fr = (pos - k) * (2 * Math.PI * rm / n);
        if (dr < 1 || fr < 1) c = mix(FOG, KS[2], 0.35);
        else {
          const v = 0.53 + (hash(r0, k, 38) - 0.5) * 0.12 + (dr < 2 ? 0.1 * e : dr > 3.8 ? -0.1 * e : 0);
          c = por ? mix(q(KS, v), 0x9a5040, por) : q(KS, v);
        }
      }
      if (d >= ROS0 - 1 && d <= 73) {
        const r = ros(x, y);
        const arm = r >> 1, ut = (xx, yy) => ros(xx, yy) >> 1 !== arm;
        if (r >= 0) c = ut(x - 1, y) || ut(x + 1, y) || ut(x, y - 1) || ut(x, y + 1) ? ROSK : ROSF[(r >> 1) % 2 ? 2 + (r & 1) : r & 1];
      }
    }
    P.px(x, y, c);
  }
  // den våta ringen närmast brunnen och brunnens stenfot i två steg (granit, ljus ovansida, mörk framsida)
  const B = BRUNN;
  for (let y = B.y - 16; y <= B.y + 22; y++) for (let x = B.x - 44; x <= B.x + 44; x++) {
    const t = Math.hypot((x - B.x) / 42, (y - B.y - 3) / 17);
    if (t < 1 && t > 0.7) { P.px(x, y, 0x3a4a5c, 0.22 * (1 - t) / 0.3); if (hash(x, y, 39) > 0.985) P.px(x, y, 0xb8d0e0, 0.7); }
  }
  const steg = (cy, rx, ry, s) => {
    for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 1; y++) for (let x = B.x - rx - 1; x <= B.x + rx + 1; x++) {
      const top = Math.hypot((x - B.x) / rx, (y - cy + 2) / ry), sida = Math.hypot((x - B.x) / rx, (y - cy) / ry);
      if (top <= 1) {
        const th = Math.atan2((y - cy + 2) * rx / ry, x - B.x), k = Math.floor((th + Math.PI) / (2 * Math.PI) * 12), fr = ((th + Math.PI) / (2 * Math.PI) * 12) % 1;
        const kant = top > 0.86, lj = -((x - B.x) / rx + (y - cy + 2) / ry);
        P.px(x, y, fr < 0.06 && !kant ? GR[2] : q(GR, 0.72 + (hash(k, s, 40) - 0.5) * 0.1 + (kant ? lj * 0.16 + 0.04 : 0)));
      } else if (sida <= 1) P.px(x, y, y > cy + ry - 1 ? mix(GR[0], FOG, 0.4) : (x - B.x) < -rx * 0.6 ? GR[2] : GR[1]);
    }
  };
  steg(B.y + 6, 33, 13, 1); steg(B.y + 3, 26, 10.5, 2);
  for (const [x, y] of [[B.x - 9, B.y + 11], [B.x + 14, B.y + 9], [B.x + 3, B.y + 12]]) { P.px(x, y, 0xe8c040); P.px(x + 1, y, 0xa07820); }   // slantar på foten
  // mässingsplattan framför brunnen
  const mx = B.x - 7, my = B.y + 30;
  P.rect(mx, my, 15, 6, 0x8a6418); P.hl(mx, my, 15, 0xe6be4c); P.vl(mx, my, 6, 0xc0922c); P.hl(mx + 1, my + 5, 14, 0x5a3c0c); P.vl(mx + 14, my + 1, 5, 0x5a3c0c);
  P.rect(mx + 2, my + 2, 11, 2, 0xc0922c); P.hl(mx + 3, my + 2, 9, 0xe6be4c, 0.6);

  // gränden i valvet: trappsteg upp
  const V = HUS.valv;
  for (let y = 120; y < G.BASE; y++) for (let x = V.x; x < V.x + V.w; x++) P.px(x, y, mul(sett(x, y, 120, 8, 5, 5, 3, -0.04, null), 0.6));
  for (let y = 120; y < G.BASE; y++) { const r = (y - 120) % 4; for (let x = V.x + 4; x < V.x + V.w - 4; x++) P.px(x, y, r === 0 ? GR[3] : r === 3 ? GR[0] : q(GR, 0.42 + (hash(x >> 3, y >> 2, 61) - 0.5) * 0.1)); }

  // rännstensgallren och brunnslocken
  const galler = (x, y) => { P.rect(x - 1, y - 1, 12, 6, JR[1]); P.hl(x - 1, y - 1, 12, JR[3]); for (let i = 0; i < 10; i++) P.vl(x + i, y, 4, i % 2 ? JR[0] : JR[2]); P.hl(x - 1, y + 5, 12, mix(FOG, 0x000000, 0.2)); };
  for (const x of [182, 452, 724, 1004, 1292, 1562]) galler(x, Y_RANN + 1);
  const lock = (cx, cy) => {
    for (let y = cy - 4; y <= cy + 4; y++) for (let x = cx - 8; x <= cx + 8; x++) {
      const t = Math.hypot((x - cx) / 7.5, (y - cy) / 3.8); if (t > 1) continue;
      P.px(x, y, t > 0.8 ? ((x - cx) + (y - cy) * 2 < 0 ? JR[4] : JR[1]) : ((x + y * 2) % 4 === 0 ? JR[1] : (x - y * 2) % 4 === 0 ? JR[3] : JR[2]));
    }
    P.hl(cx - 5, cy + 4, 11, 0x2a1c1e, 0.25);
  };
  lock(1200, 430); lock(336, 356); lock(1512, 334); lock(640, 268);
  // källargallren i trottoaren: ett järngaller i en granitram (ljus överkant), mörkt under
  for (const lx of [452, 1418, 962, 1736]) {
    const ly = G.BASE + 3;
    P.rect(lx - 1, ly - 1, 16, 8, GR[1]); P.hl(lx - 1, ly - 1, 16, GR[4]); P.vl(lx - 1, ly, 7, GR[3]);
    for (let j = 0; j < 6; j++) for (let i = 0; i < 14; i++) P.px(lx + i, ly + j, i % 3 === 1 ? JR[0] : j === 0 ? JR[4] : JR[2 + ((j + i) & 1)]);
  }
  // lyktornas skuggor (snett nedåt höger, ljuset uppe från vänster)
  for (const l of [...LYKTOR, ...TORGLYKTOR]) { for (let k = 1; k < 14; k++) P.px(l.x + 1 + k, l.y + (k >> 1), 0x2a1c1e, 0.2); P.rect(l.x + 13, l.y + 5, 4, 3, 0x2a1c1e, 0.18); }
  // marknadsstånden: sliten mark under bordet och det som fallit ner (smulor, kronblad, halm, stearin, honung)
  const SPILL = { brod: [0xd8a050, 0xf0d8a0, 0xc8863a], blommor: [0xe0383c, 0xf06aa0, 0xffffff, 0x3e7e2a], honung: [0xe8a820, 0xf8d060], keramik: [0xd8c070, 0xc0a050, 0xe8d890], ljus: [0xf4ecd8, 0xfff8ec, 0xc8a8e8] };
  for (const s of STAND) {
    for (let y = s.y - 13; y <= s.y + 3; y++) for (let x = s.x - 23; x <= s.x + 23; x++) P.px(x, y, 0x2a1c1e, 0.1);
    const sp = SPILL[s.typ];
    for (let k = 0; k < 12; k++) { const x = s.x - 18 + Math.floor(hash(k, s.x, 41) * 36), y = s.y + 2 + Math.floor(hash(k, s.y, 42) * 5); P.px(x, y, sp[k % sp.length]); if (s.typ === 'keramik' && k % 2) P.px(x + 1, y, sp[0]); }
  }
  // duvornas smulor och några fjädrar
  for (const [dx0, dy0] of DUVOR) for (let k = 0; k < 9; k++) { const x = dx0 - 9 + Math.floor(hash(k, dx0, 43) * 18), y = dy0 - 3 + Math.floor(hash(k, dy0, 44) * 7); P.px(x, y, k % 3 ? 0xe0c088 : 0xc8a060); if (k === 4) { P.px(x + 3, y + 1, 0xd0d4dc); P.px(x + 4, y + 1, 0xb4b8c2); } }
  // lindarna: järnringar runt stammarna med jord och fallna löv
  for (const t of TRAD) {
    for (let y = t.y - 5; y <= t.y + 5; y++) for (let x = t.x - 11; x <= t.x + 11; x++) {
      const d = Math.hypot((x - t.x) / 10.5, (y - t.y) / 4.6); if (d > 1) continue;
      const a = Math.atan2((y - t.y) * 2.3, x - t.x), sp = Math.floor((a + Math.PI) / (2 * Math.PI) * 16);
      P.px(x, y, d > 0.84 ? ((x - t.x) + (y - t.y) * 2 < 0 ? JR[4] : JR[1]) : d > 0.45 ? (sp % 2 ? JR[2] : JR[0]) : q(JORD, 0.5 + (hash(x, y, 46) > 0.7 ? 0.25 : 0)));
    }
    for (let k = 0; k < 16; k++) { const a = hash(k, t.x, 47) * Math.PI * 2, r = 12 + hash(k, t.y, 48) * 12, x = Math.round(t.x + Math.cos(a) * r), y = Math.round(t.y + Math.sin(a) * r * 0.45); P.px(x, y, [0xc8b040, 0x8aa83a, 0xd89a38][k % 3]); P.px(x + 1, y, [0xa08a28, 0x6a8a2a, 0xb07a28][k % 3]); }
  }
  // rabatterna: upphöjda bäddar med stenkant (ljus ovansida, mörk framsida), mörk jord och rosenbuskar
  for (const r of RABATTER) {
    for (let y = r.y - 6; y <= r.y + 7; y++) for (let x = r.x - 15; x <= r.x + 15; x++) {
      const d = Math.hypot((x - r.x) / 14.5, (y - r.y) / 6), dn = Math.hypot((x - r.x) / 14.5, (y - r.y - 2) / 6);
      if (d <= 1) P.px(x, y, d > 0.78 ? q(GR, 0.64 + (hash(Math.floor(Math.atan2(y - r.y, x - r.x) * 4), 2, 63) - 0.5) * 0.12 - (y > r.y ? 0.1 : -0.08)) : q(JORD, 0.45 + (hash(x, y, 65) > 0.8 ? 0.3 : 0)));
      else if (dn <= 1) P.px(x, y, y > r.y + 6 ? GR[0] : GR[1]);   // stenkantens framsida
    }
    for (const [i, j] of [[-8, -1], [-3, -2], [2, -1], [7, -2], [-5, 2], [0, 1], [5, 2], [10, 1], [-10, 1]]) {
      const bx = r.x + i, by = r.y + j;
      for (const [u, w, v] of [[0, -1, 0.85], [-1, 0, 0.7], [0, 0, 0.55], [1, 0, 0.4], [-1, 1, 0.35], [0, 1, 0.25], [1, 1, 0.15], [1, -1, 0.6]]) P.px(bx + u, by + w, q(GRAS, v));
      const fc = [0xd82838, 0xf06aa0, 0xfff8ec, 0xf0c030][(i + j + 20) % 4];
      P.px(bx, by - 2, fc); P.px(bx - 1, by - 1, mix(fc, 0xfff8ec, 0.3)); P.px(bx + 1, by - 1, mul(fc, 0.78));
    }
  }
  // gräset: blommor (maskrosor, prästkragar, klöver)
  for (let k = 0; k < 140; k++) { const x = (hash(k, 1, 21) * TW) | 0, y = Y_GRAS + 2 + ((hash(k, 2, 21) * (TH - Y_GRAS - 3)) | 0), c = [0xf8e060, 0xfff8ec, 0xf4a8c8, 0xd8a0f0][k % 4]; P.px(x, y, c); P.px(x, y + 1, GRAS[1]); if (k % 4 === 1) { P.px(x - 1, y, 0xe8e0d0); P.px(x + 1, y, 0xe8e0d0); P.px(x, y, 0xf0c030); } }
  // hopphagen i krita vid torgets västra kant, en kritsol, pölen
  const hx = 560, hy = 420;
  for (let k = 0; k < 6; k++) { const yy = hy - k * 9; P.box(hx - 6, yy - 8, 13, 9, 0xf4ecd8, 0.7); }
  P.box(hx - 12, hy - 62, 25, 9, 0xf4ecd8, 0.7);
  for (let a = 0; a < 48; a++) { const an = a / 48 * Math.PI * 2; P.px(Math.round(1296 + Math.cos(an) * 7), Math.round(446 + Math.sin(an) * 3.5), 0xf8e060, 0.75); }
  for (let k = 0; k < 8; k++) { const an = k / 8 * Math.PI * 2; for (let r = 10; r < 14; r++) P.px(Math.round(1296 + Math.cos(an) * r), Math.round(446 + Math.sin(an) * r * 0.5), 0xf8e060, 0.7); }
  for (let y = 300; y < 318; y++) for (let x = 1118; x < 1182; x++) {
    const d = Math.hypot((x - 1150) / 31, (y - 309) / 7.5); if (d >= 1) continue;
    P.px(x, y, d > 0.82 ? mix(P.get(x, y), 0x34404c, 0.35) : y < 306 ? 0x9ab8d8 : y < 311 ? 0x7e9cc0 : 0x6a88ac);
    if (d < 0.82 && y === 305 && hash(x >> 2, 1, 49) > 0.4) P.px(x, y, 0xe0ecf8);
  }
  return P.flush();
}
// husbildens anker: fasaden står på BASE – hus.js husBild(id, natt) ritas med put(ctx, s, H.x, G.BASE)
