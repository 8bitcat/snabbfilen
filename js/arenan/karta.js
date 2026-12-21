// 🏟️ ARENAN – kartan och marken (Carl 2026-11-18: stadsdelstabellen – "Arenan: matchdag-minispel, simhall, sportaffär,
// skridskobana"). En egen plats som Djurparken och Fiskehamnen: arenabussen går hit från stadens hållplatser (city.js)
// och tillbaka från hållplatsen på Arenatorget.
//
// Norr om torget: SPORTAFFÄREN, PIXEL ARENA (den stora läktaren med valvbågar, torn, storbildsskärmen och KBK-flaggorna)
// med biljettluckan och statyn av KBK-legendaren framför, SIMHALLEN med glasfasaden och vågen på taket, och FIKAT.
// Söder om torget: SKRIDSKOBANAN (is med sarg, entrégrind, strålkastare, chokladkiosken) och KBK-PLANEN (konstgräs i
// bur med ett mål – skjut straffar!). Flaggstänger, bänkar, lyktor, en varmkorvsgubbe och supportrar i vinrött och
// svart. Bakom husen stadens tak och arenans läktartak (parallax).
//
// Scenen (js/scenes/arenan.js) ritar: himlen + takåsarna → marken (paintGround, en gång) → husen, rekvisitan,
// folket, skridskoåkarna och spelaren y-sorterade (deko.js) → kvällens mörker och strålkastarnas sken.
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';

export const TW = 1800, TH = 500;
export const G = { BASE: 196, TORG: [200, 332], TOP: 200, BOTTOM: 492 };
export const HALLPLATS = { x: 60, y: 300 };
export const KBK = { rod: 0x7a1a2a, rodL: 0xa8303e, svart: 0x1a1414, vit: 0xf4f1ea };   // KBK:s färger: vinrött och svart
export const HUS = {
  sport: { id: 'sport', namn: $t('SPORTAFFÄREN'), x: 40, w: 220, h: 100, door: { x0: 136, x1: 164 }, typ: 'sport' },
  arena: { id: 'arena', namn: $t('PIXEL ARENA'), x: 320, w: 760, h: 150, door: { x0: 676, x1: 724 }, typ: 'arena' },
  simhall: { id: 'simhall', namn: $t('SIMHALLEN'), x: 1140, w: 300, h: 110, door: { x0: 1272, x1: 1308 }, typ: 'simhall' },
};
export const HUSLISTA = Object.keys(HUS);
export const BILJETT = { x: 560, y: 246 };                  // biljettluckan framför arenan (foten, mitten)
export const STATY = { x: 760, y: 282 };                    // statyn av KBK-legendaren
export const FIKAT = { x: 1560, y: 250 };                   // fikakiosken öster om simhallen
export const KORV = { x: 980, y: 300 };                     // varmkorvsgubben med vagnen
export const FLAGGOR = [[460, 330], [1000, 330]];           // flaggstängerna vid torgets södra kant
export const RINK = { x0: 300, y0: 350, x1: 820, y1: 490, grind: [548, 572] };   // skridskobanan (isen innanför sargen), grinden i norra sargen
export const RINK_LJUS = [[310, 346], [810, 346], [310, 494], [810, 494]];       // strålkastarmasterna i hörnen
export const CHOKLAD = { x: 230, y: 420 };                  // chokladkiosken vid banan
export const PLAN = { x0: 1000, y0: 350, x1: 1400, y1: 490, grind: [1040, 1064], mal: { x: 1388, y: 420 } };   // KBK-planen (bur), målet i östra änden
export const STRAFF = { x: 1300, y: 420 };                  // straffpunkten
export const BANKAR = [[120, 300], [380, 234], [1120, 234], [1480, 300], [900, 480], [1700, 460]];
export const LYKTOR = [200, 640, 1200, 1680].map((x) => ({ x, y: 338 }));
export const PAPPERSKORGAR = [[360, 236], [1460, 234], [860, 340], [1420, 340]];
export const TRAD = [[1600, 480], [1740, 400], [160, 480], [1520, 364]].map(([x, y], i) => ({ x, y, kind: ['lonn', 'bjork', 'ek', 'lonn'][i] }));
export const SKYLT = { x: 110, y: 240 };
export const SKRIDSKO_PRIS = 300, HYRA_PRIS = 25, HALSDUK_PRIS = 60;

// gånghinder på torget (foten). pa = 'is' när man åker skridskor (bara banan), 'plan' på KBK-planen
export function hinder(pa = 'torg') {
  const o = [];
  if (pa === 'is') { o.push([0, 0, TW, RINK.y0 + 4], [0, RINK.y1 - 4, TW, TH], [0, 0, RINK.x0 + 6, TH], [RINK.x1 - 6, 0, TW, TH]); for (const [cx, cy] of [[RINK.x0, RINK.y0], [RINK.x1, RINK.y0], [RINK.x0, RINK.y1], [RINK.x1, RINK.y1]]) o.push([cx - 14, cy - 10, cx + 14, cy + 10]); return o; }
  if (pa === 'plan') { o.push([0, 0, TW, PLAN.y0 + 4], [0, PLAN.y1 - 4, TW, TH], [0, 0, PLAN.x0 + 4, TH], [PLAN.x1 - 4, 0, TW, TH], [PLAN.mal.x - 6, PLAN.mal.y - 22, PLAN.mal.x + 6, PLAN.mal.y + 22]); return o; }
  for (const id of HUSLISTA) { const h = HUS[id]; o.push([h.x, G.BASE - 34, h.door.x0 - 1, G.BASE - 2], [h.door.x1 + 1, G.BASE - 34, h.x + h.w, G.BASE - 2]); }
  o.push([0, 0, TW, G.BASE - 6]);
  // banan och planen: sargen/buren är hinder, men grindarna öppna (man kliver in genom grinden – scenen byter hinder)
  o.push([RINK.x0 - 4, RINK.y0 - 6, RINK.grind[0], RINK.y0 + 2], [RINK.grind[1], RINK.y0 - 6, RINK.x1 + 4, RINK.y0 + 2], [RINK.x0 - 4, RINK.y0, RINK.x0 + 2, TH], [RINK.x1 - 2, RINK.y0, RINK.x1 + 4, TH], [RINK.x0, RINK.y1 - 2, RINK.x1, TH]);
  o.push([RINK.grind[0], RINK.y0 + 2, RINK.grind[1], TH]);   // innanför grinden står man inte utan skridskor
  o.push([PLAN.x0 - 4, PLAN.y0 - 6, PLAN.grind[0], PLAN.y0 + 2], [PLAN.grind[1], PLAN.y0 - 6, PLAN.x1 + 4, PLAN.y0 + 2], [PLAN.x0 - 4, PLAN.y0, PLAN.x0 + 2, TH], [PLAN.x1 - 2, PLAN.y0, PLAN.x1 + 4, TH], [PLAN.x0, PLAN.y1 - 2, PLAN.x1, TH]);
  o.push([PLAN.grind[0], PLAN.y0 + 2, PLAN.grind[1], TH]);
  for (const [x, y] of RINK_LJUS) o.push([x - 3, y - 3, x + 3, y + 1]);
  o.push([BILJETT.x - 16, BILJETT.y - 20, BILJETT.x + 16, BILJETT.y + 2], [STATY.x - 14, STATY.y - 8, STATY.x + 14, STATY.y + 2]);
  o.push([FIKAT.x - 22, FIKAT.y - 16, FIKAT.x + 22, FIKAT.y + 2], [KORV.x - 12, KORV.y - 8, KORV.x + 12, KORV.y + 2], [CHOKLAD.x - 22, CHOKLAD.y - 16, CHOKLAD.x + 22, CHOKLAD.y + 2]);
  for (const [x, y] of FLAGGOR) o.push([x - 3, y - 3, x + 3, y + 1]);
  for (const [x, y] of BANKAR) o.push([x - 15, y - 4, x + 16, y + 1]);
  for (const [x, y] of PAPPERSKORGAR) o.push([x - 4, y - 4, x + 4, y + 1]);
  for (const l of LYKTOR) o.push([l.x - 2, l.y - 2, l.x + 3, l.y + 1]);
  for (const t of TRAD) o.push([t.x - 4, t.y - 3, t.x + 5, t.y + 2]);
  o.push([SKYLT.x - 8, SKYLT.y - 3, SKYLT.x + 8, SKYLT.y + 1]);
  return o;
}


// ---------------------------------------------------------------- pennorna (samma hantverk som Landet och staden)
// Platta ytor i en tonramp (mörk → ljus), Bayer-dither bara i övergången mellan två toner, ljuset uppifrån vänster.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const hyp = (a, b) => Math.sqrt(a * a + b * b);   // snabbare än Math.hypot i de stora slingorna
function vn(x, y, cell, s) {
  const fx = x / cell, fy = y / cell, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
// samma brus, men minns senaste rutan (marken målas rad för rad)
function cn(cell, s) {
  let lx = NaN, ly = NaN, a = 0, b = 0, c = 0, d = 0;
  return (x, y) => {
    const fx = x / cell, fy = y / cell, ix = Math.floor(fx), iy = Math.floor(fy);
    if (ix !== lx || iy !== ly) { lx = ix; ly = iy; a = hash(ix, iy, s); b = hash(ix + 1, iy, s); c = hash(ix, iy + 1, s); d = hash(ix + 1, iy + 1, s); }
    let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}
function ton(pal, v, x, y) { const f = clamp(v, 0, 0.999) * (pal.length - 1); let i = Math.floor(f); if (f - i > 0.25 + bayer(x, y) * 0.5) i++; return pal[Math.min(pal.length - 1, i)]; }

// ---------------------------------------------------------------- takåsarna och arenans läktartak (parallax)
// Bortre stadssiluetten i diset, närmare hus med fönsterrader och takprylar, arenans tak med KBK-röda ribbor,
// läktarraderna under taket, fyra ljusmaster och en trädrad längst ner (den möter häcken som marken målar).
const FJR = [0x74829a, 0x8290a8, 0x909eb4, 0xa0acc0];                 // bortre husen i diset
const NAR = [0x4c5870, 0x5c6882, 0x6e7a94, 0x828ea8, 0x98a4bc];       // närmare husen
const TRD = [0x1e3628, 0x2a4832, 0x385c3e, 0x4a7248, 0x608a56];       // trädraden
const MEM = [0x8e929c, 0xb4b8c2, 0xd2d6de, 0xe8ecf0, 0xfcfdfe];       // takduken
const LKT = [0x5a5e66, 0x72767e, 0x8a8e96, 0xa2a6ae];                 // läktarens betong
const BACK = new Map();
export function takCanvas(night) {
  if (BACK.has(night)) return BACK.get(night);
  const w = 1200, h = 120, P = new Pix(w, h), d = P.d;
  const N = (c) => (night ? mix(mul(c, 0.4), 0x101634, 0.35) : c);
  const put = (x, y, c, raw = false) => { x = ((x % w) + w) % w; if (y < 0 || y >= h) return; const i = (y * w + x) << 2, k = raw ? c : N(c); d[i] = k >> 16; d[i + 1] = (k >> 8) & 255; d[i + 2] = k & 255; d[i + 3] = 255; };
  const SKEN = 0xf0d080;
  // ett hus: ljus vänsterkant, skuggsida till höger, ljus takkant med skugga under, fönster i rader
  const hus = (x0, bw, top, bot, pal, s, fx, fy, fw) => {
    const n = pal.length - 1;
    for (let x = x0; x < x0 + bw; x++) for (let y = top; y < bot; y++) {
      const u = x - x0;
      let i = u === 0 ? n - 1 : u === 1 ? n - 2 : u >= bw - 2 ? 0 : 1;
      if (y === top) i = u === 0 ? n : Math.min(n, i + 2); else if (y === top + 1 && u > 0 && u < bw - 2) i = Math.max(0, i - 1);
      let c = pal[Math.max(0, i)];
      const wu = u - 2, wy = y - top - 4;
      if (u > 1 && u < bw - 2 && wy >= 0 && wu % fx < fw && wy % fy < (fy > 4 ? 2 : 1) && y < bot - 4) {
        if (night && hash(x0 + (wu / fx | 0), wy / fy | 0, s) > 0.5) { put(x, y, SKEN, true); continue; }
        c = pal[Math.max(0, i - 1)];
        if (!night && wy % fy === 0 && (wu % fx) === 0 && pal.length > 4) c = pal[Math.min(n, i + 1)];   // ljus glimt i rutan
      }
      put(x, y, c);
    }
  };
  // 1) bortre siluetten (tät rad i diset)
  for (let x = 0, k = 0; x < w; k++) {
    const bw = 12 + Math.floor(hash(k, 1, 91) * 20), top = 24 + Math.floor(hash(k, 2, 91) * 34) - (hash(k, 3, 91) > 0.9 ? 12 : 0);
    hus(x, Math.min(bw, w - x), top, 104, FJR, 91, 3, 4, 1);
    if (hash(k, 4, 91) > 0.75) { const ax = x + 3 + Math.floor(hash(k, 5, 91) * (bw - 6)); for (let y = top - 7; y < top; y++) put(ax, y, FJR[1]); put(ax, top - 8, FJR[3]); }
    x += bw;
  }
  // 2) närmare husen (glesare, högre kontrast, takaggregat och antenner)
  for (let x = 6, k = 0; x < w - 30; k++) {
    const bw = 18 + Math.floor(hash(k, 1, 92) * 22), top = 46 + Math.floor(hash(k, 2, 92) * 28);
    if (hash(k, 3, 92) > 0.3 && (x + bw < 290 || x > 910)) {
      hus(x, bw, top, 106, NAR, 92 + k, 5, 6, 2);
      if (hash(k, 4, 92) > 0.5) { const ax = x + 3 + Math.floor(hash(k, 5, 92) * (bw - 10)); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) put(ax + i, top - 4 + j, j === 0 ? NAR[3] : i === 5 ? NAR[0] : NAR[2]); }
      else { const ax = x + 4 + Math.floor(hash(k, 6, 92) * (bw - 8)); for (let y = top - 10; y < top; y++) put(ax, y, NAR[1]); put(ax - 1, top - 7, NAR[1]); put(ax + 1, top - 7, NAR[1]); put(ax, top - 11, night ? 0xff6060 : NAR[4], night); }
    }
    x += bw + 4 + Math.floor(hash(k, 7, 92) * 30);
  }
  // 3) arenans tak: en båge med takduk i ramp, röda ribbor, mörk takfot, läktarrader och betongen under
  const roofTop = (x) => 62 - Math.round(Math.sin(((x - 300) / 600) * Math.PI) * 50);
  for (let x = 300; x < 900; x++) {
    const t = roofTop(x), rib = (x - 300) % 24;
    for (let y = t; y < 106; y++) {
      const r = y - t;
      let c;
      if (r < 6) c = rib === 0 ? KBK.rodL : rib === 1 ? KBK.rod : r === 0 ? MEM[4] : r === 5 ? MEM[0] : MEM[Math.max(1, 4 - r)];
      else if (r === 6) c = 0x2e3038;
      else if (r < 14) c = (r & 1) ? 0x24262c : (((x + (r >> 1)) % 3) === 0 ? 0x1a1414 : KBK.rod);   // läktarraderna i vinrött och svart
      else if (r === 14) c = LKT[3];
      else { const p = (x - 300) % 24; c = p < 2 ? LKT[3] : p > 21 ? LKT[0] : LKT[((y >> 3) & 1) ? 1 : 2]; if ((y - t) % 10 === 0) c = LKT[0]; }
      put(x, y, c);
    }
  }
  // ljusmasterna: fackverk i tre toner, lamphuvudet med lamporna i rader
  for (const mx of [340, 520, 700, 860]) {
    for (let y = 6; y < 104; y++) { put(mx, y, 0x6a6e78); put(mx + 1, y, 0x4a4e58); put(mx + 2, y, 0x34363e); if (y % 6 === 0) { put(mx + 1, y, 0x8a8e98); } }
    for (let j = 0; j < 9; j++) for (let i = 0; i < 15; i++) {
      const edge = i === 0 || j === 0 || i === 14 || j === 8;
      let c = edge ? (j === 0 ? 0x5a5e68 : 0x22242a) : 0x2e3038;
      if (!edge && i % 3 !== 0 && j % 4 !== 0) c = night ? 0xfff0a0 : (j % 4 === 1 && i % 3 === 1 ? 0xe8ecf0 : 0xb8bcc6);
      put(mx - 6 + i, j - 2, c, night && c === 0xfff0a0);
    }
  }
  // 4) trädraden längst ner: rundade kronor med ljus ovansida och skugga nere till höger
  for (let y = 100; y < h; y++) for (let x = 0; x < w; x++) put(x, y, TRD[(y + x) % 7 === 0 ? 1 : 0]);
  const n = 150;
  for (let k = 0; k < n; k++) {
    const cx = Math.round(k * w / n + (hash(k, 1, 93) - 0.5) * 4), cy = 96 + Math.floor(hash(k, 2, 93) * 7), r = 6 + hash(k, 3, 93) * 4.5;
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = (x + 0.5 - cx) / r, dy = (y + 0.5 - cy) / r, t = dx * dx + dy * dy;
      if (t >= 1) continue;
      const emb = vn(x, y, 2.4, 94 + (k & 3)) - vn(x + 0.8, y + 1.2, 2.4, 94 + (k & 3));
      const v = 0.5 - dx * 0.25 - dy * 0.4 + emb * 0.7 - (t > 0.8 ? 0.12 : 0);
      put(x, y, ton(TRD, v, x, y));
    }
  }
  const cv = P.flush(); BACK.set(night, cv); return cv;
}

// ---------------------------------------------------------------- marken (en gång)
const GRAN = [0x7e7a72, 0x948f86, 0xa8a39a, 0xbab6ad, 0xcbc7be, 0xdad6cd];   // torgets granitplattor, mörk → ljus
const MORK = [0x4c4945, 0x5e5b56, 0x716d67, 0x86827b, 0x9a968f];             // mörk granit: ramband, kantsten, ringen
const FOG = 0x625e58;
const FOT = G.BASE + 4, HX = 10;   // husbilderna (deko.js ritaHus) står med foten på BASE + 4 och 10 px till höger om HUS.x
const TEGL = [0x56261e, 0x723426, 0x8c4430, 0xa4583e, 0xbc7254];             // gatstenen längs husen
const GRS = [0x2d5a28, 0x3a7131, 0x49863a, 0x5a9a42, 0x6daf4b, 0x88c458];   // parkgräset (samma som Landet)
const HACK = [0x16301a, 0x1f4422, 0x2b5a2c, 0x3a7234, 0x4e8c40, 0x6aa852];   // lövhäcken bakom husen
const JORD = [0x3a2618, 0x4e3420, 0x64442a, 0x7a5636];
const STAK = [0x16221c, 0x203228, 0x2e4636, 0x44604c, 0x5e7c64];             // smidesstaketet, mörkgrönt
const IS = [0x9cc8e2, 0xb2d6ec, 0xc6e2f2, 0xd8eef8, 0xebf6fc];
const KG = [0x2a6e2e, 0x328034, 0x3a9038, 0x44a040, 0x56b24e];
// planteringarna på torget (i nivå med plattorna, en kantsten runt): [mitt-x, övre y, bredd]
const RABATTER = [[300, 308, 52], [884, 308, 44], [1120, 308, 44], [1252, 308, 52], [1604, 308, 52], [1744, 308, 44]];
const BRUNNAR = [[220, 262], [612, 300], [1040, 262], [1380, 300], [1700, 262]];
const SMAL = (x, y, s) => {   // smågatsten 4×4 i förband: mörk fog, ljus överkant och vänsterkant
  const r = y >> 2, ry = y & 3, xx = x + (r & 1) * 2, c = xx >> 2, rx = xx & 3;
  if (ry === 3 || rx === 3) return MORK[1];
  const v = hash(c, r, s), i = v > 0.66 ? 3 : v > 0.33 ? 2 : 1;
  return (ry === 0 || rx === 0) ? MORK[Math.min(4, i + 1)] : MORK[i];
};
const gA = cn(30, 101), gB = cn(13, 102), gD = cn(9, 103), gE = cn(3.4, 105), gF = cn(3.4, 105), gJ = cn(90, 160), tA = cn(70, 61);
const GRSD = GRS.map((c) => mix(c, 0x9aa850, 0.12));                       // torrare fläckar
let lgx = NaN, lgy = NaN, lgn = 0, lgd = false;
function grasPx(x, y, bias = 0) {
  if ((x >> 2) !== lgx || y !== lgy) { lgx = x >> 2; lgy = y; lgn = (gA(x, y) * 0.66 + gB(x, y) * 0.34) * 0.6 + gD(x, y) * 0.24; lgd = gJ(x, y) > 0.6; }   // de stora fläckarna räknas var fjärde pixel
  const emb = gE(x, y) - gF(x + 0.7, y + 1.6);
  const n = lgn + emb * 0.85 + (hash(x, y, 103) - 0.5) * 0.1 + 0.08 + bias;
  return (lgd ? GRSD : GRS)[n < 0.3 ? 0 : n < 0.41 ? 1 : n < 0.53 ? 2 : n < 0.65 ? 3 : n < 0.77 ? 4 : 5];
}
// torgets plattor: 32 × 12 i halvförband, ljus överkant och vänsterkant, mörk fog; slitna stråk en ton mörkare
function platta(x, y) {
  const row = Math.floor((y - 216) / 12), ry = y - 216 - row * 12, xx = x + (row & 1) * 16, col = Math.floor(xx / 32), rx = xx - col * 32;
  if (ry === 11 || rx === 31) return FOG;
  let i = 2 + (hash(col, row, 21) > 0.7 ? 1 : 0) - (hash(col, row, 22) > 0.85 ? 1 : 0);
  if (tA(col * 32 + 16 - (row & 1) * 16, 216 + row * 12 + 6) > 0.64) i--;   // slitna plattor där folk går (hela plattan)
  if (ry === 0 || rx === 0) i += 2; else if (ry === 10 || rx === 30) i--;
  if (hash(x >> 1, y, 23) > 0.996) i--;                        // enstaka korn
  return GRAN[clamp(i, 0, 5)];
}
export function paintGround() {
  const P = new Pix(TW, TH), d = P.d;
  const put = (x, y, c) => { if (x < 0 || y < 0 || x >= TW || y >= TH) return; const i = (y * TW + x) << 2; d[i] = c >> 16; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = 255; };
  const get = (x, y) => { const i = (y * TW + x) << 2; return (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; };
  const shade = (x, y, f) => { if (x < 0 || y < 0 || x >= TW || y >= TH) return; const i = (y * TW + x) << 2; d[i] *= f; d[i + 1] *= f; d[i + 2] *= f; };
  const inRink = (x, y) => { if (x < RINK.x0 || x > RINK.x1 || y < RINK.y0 || y > RINK.y1) return false; const cx = Math.max(RINK.x0 + 24, Math.min(RINK.x1 - 24, x)), cy = Math.max(RINK.y0 + 18, Math.min(RINK.y1 - 18, y)); return hyp((x - cx) / 24, (y - cy) / 18) <= 1; };
  const inPlan = (x, y) => x >= PLAN.x0 && x <= PLAN.x1 && y >= PLAN.y0 && y <= PLAN.y1;
  const GANGAR = [[RINK.grind[0] - 8, RINK.grind[1] + 8, 352], [PLAN.grind[0] - 8, PLAN.grind[1] + 8, 352], [CHOKLAD.x - 14, CHOKLAD.x + 14, CHOKLAD.y + 4], [FIKAT.x - 14, FIKAT.x + 14, 352]];


  // 1) bakom husen (det som förr var ett svart band): lövhäck med ett mörkgrönt smidesstaket framför och en gräsremsa
  const YT = new Uint8Array(TW); for (let x = 0; x < TW; x++) YT[x] = 146 + Math.floor(vn(x, 0, 7, 40) * 4 + vn(x, 0, 23, 41) * 3);
  const hE = cn(2.6, 42), hF = cn(2.6, 42), hG = cn(9, 43);
  for (let y = 146; y < 196; y++) for (let x = 0; x < TW; x++) {
    const yt = YT[x];
    if (y < yt) continue;
    if (y >= 194) { put(x, y, y === 194 ? MORK[3] : MORK[1]); continue; }       // kantstenen mot torget
    if (y >= 178) { put(x, y, grasPx(x, y, y < 181 ? -0.22 : 0)); continue; }
    const emb = hE(x, y) - hF(x + 0.8, y + 1.3);
    let v = 0.66 - ((y - yt) / 30) * 0.42 + emb * 0.9 + (hG(x, y) - 0.5) * 0.24;
    if (y - yt === 1 || y - yt === 2) v += 0.2;
    if (y > 171) v -= (y - 171) * 0.07;
    let c = y === yt ? HACK[2] : ton(HACK, v, x, y);
    if (hash(x, y, 44) > 0.994 && y - yt > 3 && y < 168) c = hash(x, y, 45) > 0.5 ? 0xf4e6ee : 0xe8a0b8;   // blommor i häcken
    put(x, y, c);
  }
  for (let x = 0; x < TW; x++) {                                               // staketet: spjälor, två slanor och stolpar
    const st = x % 48;
    if (st < 3) { for (let y = 156; y < 184; y++) put(x, y, STAK[st === 0 ? 3 : st === 1 ? 2 : 1]); put(x, 155, STAK[4]); if (st === 1) { put(x - 2, 155, STAK[3]); put(x + 2, 155, STAK[1]); put(x, 154, STAK[4]); } shade(x + 2, 184, 0.7); shade(x + 3, 185, 0.82); continue; }
    if (x % 4 === 0) { put(x, 159, STAK[4]); for (let y = 160; y < 183; y++) put(x, y, STAK[y < 162 ? 3 : 2]); shade(x + 1, 183, 0.72); }
    put(x, 163, STAK[3]); put(x, 164, STAK[1]); put(x, 177, STAK[3]); put(x, 178, STAK[1]);
  }
  for (let y = 178; y < 194; y++) for (let x = 1; x < TW - 1; x++) if (hash(x, y, 110) > 0.93 && y > 180) { put(x, y, GRS[1]); put(x, y - 1, GRS[3]); }
  // i luckorna mellan husen: cykelställ med cyklar och KBK-affischer på staketet
  const linje = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) put(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); };
  const cykel = (bx, c) => {
    for (let i = -1; i < 16; i++) { shade(bx + i, 192, 0.72); if (i > 0) shade(bx + i, 193, 0.86); }
    for (const hx of [bx + 2, bx + 12]) for (let a = 0; a < 20; a++) { const an = a / 20 * Math.PI * 2; put(hx + Math.round(Math.cos(an) * 4), 188 + Math.round(Math.sin(an) * 4), a > 12 && a < 18 ? 0x3a3e46 : 0x1c1e24); put(hx, 188, 0x8a8e96); }
    linje(bx + 2, 188, bx + 6, 183, c); linje(bx + 7, 188, bx + 6, 182, c); linje(bx + 6, 183, bx + 11, 183, c); linje(bx + 7, 188, bx + 11, 183, mul(c, 0.7)); linje(bx + 11, 182, bx + 12, 188, mul(c, 0.7));
    put(bx + 5, 181, 0x2a2228); put(bx + 6, 181, 0x2a2228); put(bx + 7, 181, 0x4a4048); put(bx + 10, 181, 0x8a8e96); put(bx + 11, 180, 0x3a3e46); put(bx + 12, 180, 0x3a3e46);
    put(bx + 6, 182, mix(c, 0xffffff, 0.35));
  };
  const stall = (x0, n, farger) => {
    for (let x = x0 - 3; x < x0 + n * 12 + 4; x++) { put(x, 185, 0xd0d6dc); put(x, 186, 0x8e98a2); }
    for (let k = 0; k <= n; k++) for (let y = 185; y < 192; y++) { put(x0 - 3 + k * 12, y, 0xb4bcc4); put(x0 - 2 + k * 12, y, 0x6a727c); }
    farger.forEach((c, k) => { if (c) cykel(x0 + k * 12 - 2, c); });
  };
  stall(1466, 5, [KBK.rod, 0x3a7bd5, null, 0x46a35a, 0xf0c030]);
  stall(280, 2, [0x2a2a30, KBK.rod]);
  stall(1106, 2, [0xe8e4dc, null]);
  for (const ax of [1592, 1688, 12]) for (let y = 158; y < 177; y++) for (let x = ax; x < ax + 26; x++) {
    const u = x - ax, v = y - 158, kant = u === 0 || v === 0 || u === 25 || v === 18;
    let c = kant ? (u === 0 || v === 0 ? 0xf4f1ea : 0x8a8478) : ((u >> 2) & 1 ? KBK.rod : KBK.svart);
    if (!kant && hyp(u - 12.5, v - 8) < 5) c = hyp(u - 12.5, v - 8) < 4 ? (v < 7 ? 0xffffff : 0xf4f1ea) : 0xe6be4c;
    if (!kant && v > 14) c = v === 15 ? 0xe6be4c : KBK.svart;
    put(x, y, c);
    if (u === 25 || v === 18) shade(x + 1, y + 1, 0.7);
  }

  // 2) Arenatorget: gatsten längs husen, KBK-randen framför arenan, granitplattor i fält med mörka ramband,
  //    smågatsten och kantsten i söder
  for (let y = G.BASE; y <= G.TORG[1]; y++) for (let x = 0; x < TW; x++) {
    let c;
    if (y < 214) {                                                             // gatstenen (tegel i fiskbensliknande förband)
      const r = (y - G.BASE) >> 2, ry = (y - G.BASE) & 3, xx = x + (r & 1) * 4, col = xx >> 3, rx = xx & 7;
      if (ry === 3 || rx === 7) c = 0x4a2a22;
      else { const i = 1 + Math.floor(hash(col, r, 31) * 2.6); c = TEGL[ry === 0 || rx === 0 ? Math.min(4, i + 1) : i]; }
      if (x > 330 && x < 1090 && y >= FOT + 2 && y < FOT + 6) {          // KBK-randen framför arenan
        const rod = (x >> 3) & 1;
        c = y === FOT + 2 ? (rod ? KBK.rodL : 0x3a3030) : y === FOT + 5 ? (rod ? 0x5a1220 : 0x0e0a0a) : (rod ? KBK.rod : KBK.svart);
      }
      if (y === 213 || y === G.BASE) c = MORK[y === G.BASE ? 1 : 2];
    } else if (y < 216) c = y === 214 ? MORK[3] : MORK[1];
    else if (y >= G.TORG[1] - 5) c = y === G.TORG[1] - 1 ? MORK[4] : y === G.TORG[1] ? MORK[0] : SMAL(x, y, 33);
    else if ((x % 192) < 6) { const u = x % 192; c = u === 0 ? MORK[4] : u === 5 ? MORK[0] : SMAL(x, y, 34); }   // ramband som delar torget i fält
    else c = platta(x, y);
    put(x, y, c);
  }
  // mosaiken runt statyn: en mörk ring, KBK-ringen i vinrött och svart och smågatsten i solfjäder inåt
  for (let y = STATY.y - 30; y <= STATY.y + 28; y++) for (let x = STATY.x - 52; x <= STATY.x + 52; x++) {
    const dx = (x + 0.5 - STATY.x) / 50, dy = (y + 0.5 - STATY.y - 2) / 26, t = hyp(dx, dy);
    if (t >= 1) continue;
    const an = Math.atan2(dy, dx), seg = Math.floor((an + Math.PI) / (Math.PI * 2) * 24);
    let c;
    if (t > 0.94) c = t > 0.97 ? MORK[0] : MORK[3];
    else if (t > 0.62 && t < 0.8) { const fog = ((x + y) & 3) === 0 || (y & 3) === 3; c = fog ? 0x2a1a1a : (seg & 1 ? (y & 3) === 0 ? KBK.rodL : KBK.rod : (y & 3) === 0 ? 0x3a3030 : KBK.svart); }
    else if (t >= 0.8) c = SMAL(x, y, 35);
    else { const r = Math.floor(t * 9), ry = Math.floor((t * 9 - r) * 3), sg = Math.floor((an + Math.PI) / (Math.PI * 2) * (10 + r * 6)); c = ry === 2 || hash(sg, r, 36) > 0.92 ? FOG : GRAN[ry === 0 ? 4 : 2 + (hash(sg, r, 37) > 0.5 ? 1 : 0)]; }
    put(x, y, c);
  }
  // entrémattorna framför dörrarna (galler i mörk metall) och dagvattenbrunnarna
  for (const id of HUSLISTA) {
    const h = HUS[id];
    for (let y = FOT; y < FOT + 14; y++) for (let x = h.door.x0 + HX - 6; x < h.door.x1 + HX + 6; x++) {
      const kant = y === FOT + 13 || x === h.door.x0 + HX - 6 || x === h.door.x1 + HX + 5;
      put(x, y, kant ? MORK[0] : y === FOT ? 0x2a2c30 : (y & 1) ? 0x34363c : (x - h.door.x0) % 6 === 0 ? 0x34363c : 0x5a5e66);
    }
  }
  for (const [bx, by] of BRUNNAR) for (let j = -1; j < 5; j++) for (let i = -1; i < 9; i++) put(bx + i, by + j, i < 0 || j < 0 ? MORK[0] : i === 8 || j === 4 ? MORK[4] : (i & 1) ? 0x2a2c30 : (j === 0 ? 0x6a6e76 : 0x4e5258));
  // planteringarna: kantsten runt, mörk jord, låga buxbomsklot och tulpaner i KBK:s färger
  for (const [rx, ry, rw] of RABATTER) {
    const x0 = rx - (rw >> 1), x1 = x0 + rw - 1, y1 = ry + 15;
    for (let y = ry; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const e = x === x0 || x === x1 || y === ry || y === y1, e2 = x === x0 + 1 || x === x1 - 1 || y === ry + 1 || y === y1 - 1;
      put(x, y, e ? ((y === ry || x === x0) ? MORK[4] : MORK[0]) : e2 ? ((y === ry + 1 || x === x0 + 1) ? MORK[3] : MORK[2]) : y === ry + 2 ? JORD[0] : JORD[1 + ((hash(x, y, 51) * 3) | 0) % 3]);
    }
    for (let k = 0; k < Math.floor((rw - 8) / 10); k++) {                     // klotbuskar
      const cx = x0 + 8 + k * 10, cy = ry + 8;
      for (let y = cy - 4; y <= cy + 3; y++) for (let x = cx - 4; x <= cx + 4; x++) {
        const dx = (x + 0.5 - cx) / 4.5, dy = (y + 0.5 - cy) / 4, t = dx * dx + dy * dy;
        if (t >= 1) { if (t < 1.5 && dy > 0.3 && dx > -0.4) shade(x + 1, y, 0.72); continue; }
        put(x, y, t > 0.78 && (dy > 0 || dx > 0) ? HACK[1] : ton(HACK, 0.6 - dx * 0.25 - dy * 0.4 + (hash(x, y, 52) - 0.5) * 0.2, x, y));
      }
      const tx = cx + 5;                                                       // tulpaner mellan klotbuskarna
      if (tx < x1 - 3) for (let j = 0; j < 3; j++) { const fy = ry + 4 + j * 4, col = (j + k) & 1 ? 0xf4f1ea : KBK.rodL; put(tx, fy + 1, GRS[2]); put(tx, fy + 2, GRS[1]); put(tx, fy, col); put(tx + 1, fy, mul(col, 0.75)); }
    }
  }
  // husens slagskugga på torget (ljuset uppifrån vänster: skuggan faller ut åt höger och nedåt)
  for (const id of HUSLISTA) {
    const h = HUS[id], x0 = h.x + HX + (h.typ === 'arena' ? -4 : 2), x1 = h.x + HX + h.w + (h.typ === 'arena' ? 9 : 3);
    for (let j = 0; j < 5; j++) for (let x = x0 + j; x < x1 + j; x++) if (j < 3 || bayer(x, j) < 0.5) shade(x, FOT + 1 + j, [0.66, 0.74, 0.82, 0.9, 0.94][j]);
  }

  // 3) söder om torget: parkgräs med strån och blommor, gångar i sten, skridskobanan och KBK-planen
  const Y0 = G.TORG[1] + 1, M = new Uint8Array(TW * (TH - Y0));              // 0 gräs, 1 is, 2 plan, 3 + n gång n
  for (let n = 0; n < GANGAR.length; n++) { const g = GANGAR[n]; for (let y = Y0; y < g[2]; y++) for (let x = g[0]; x < g[1]; x++) M[(y - Y0) * TW + x] = 3 + n; }
  for (let y = PLAN.y0; y <= PLAN.y1; y++) for (let x = PLAN.x0; x <= PLAN.x1; x++) M[(y - Y0) * TW + x] = 2;
  for (let y = RINK.y0; y <= RINK.y1; y++) for (let x = RINK.x0; x <= RINK.x1; x++) if (inRink(x, y)) M[(y - Y0) * TW + x] = 1;
  const gras = (x, y) => y >= Y0 && M[(y - Y0) * TW + x] === 0;
  for (let y = Y0; y < TH; y++) for (let x = 0; x < TW; x++) {
    const m = M[(y - Y0) * TW + x];
    if (m === 1 || m === 2) continue;
    if (m >= 3) {
      const g = GANGAR[m - 3], u = x - g[0], w = g[1] - g[0];
      put(x, y, u === 0 ? MORK[0] : u === w - 1 ? MORK[0] : u === 1 ? MORK[4] : ((y - G.TORG[1]) % 8 === 0 ? FOG : (y - G.TORG[1]) % 8 === 1 ? GRAN[4] : GRAN[hash(u >> 3, (y - G.TORG[1]) >> 3, 41) > 0.5 ? 3 : 2]));
      continue;
    }
    put(x, y, grasPx(x, y, y < G.TORG[1] + 3 ? -0.25 : 0));
  }
  for (let y = G.TORG[1] + 4; y < TH; y++) for (let x = 1; x < TW - 1; x++) {   // strån, klöver och blommor (bara på gräset)
    if (!gras(x, y) || !gras(x, y - 2)) continue;
    const h = hash(x, y, 120);
    if (h > 0.92) { put(x, y, GRS[1]); put(x, y - 1, GRS[3]); if (h > 0.96) put(x + (h > 0.98 ? 1 : -1), y - 2, GRS[5]); }
    else if (h < 0.0016 && vn(x, y, 30, 121) > 0.5) { const q = hash(x, y, 122); if (q < 0.4) { put(x - 1, y, 0xf6f4ec); put(x, y, 0xf2c830); put(x + 1, y, 0xf6f4ec); put(x, y - 1, 0xf6f4ec); put(x, y + 1, GRS[1]); } else if (q < 0.7) { put(x, y, 0xf6d23a); put(x, y + 1, 0xc49a22); } else { put(x, y, 0x9a7ae0); put(x, y + 1, 0x6a50b0); } }
  }
  // isen: tre toner i stora flak, ljusa reflexband, skär i kurvor, linjerna och sargens skugga
  const mx = (RINK.x0 + RINK.x1) / 2, my = (RINK.y0 + RINK.y1) / 2;
  const iA = cn(46, 9);
  for (let y = RINK.y0; y <= RINK.y1; y++) for (let x = RINK.x0; x <= RINK.x1; x++) {
    if (M[(y - Y0) * TW + x] !== 1) continue;
    const band = (((x - (y - RINK.y0) * 2) % 140) + 140) % 140;
    let v = 0.55 + (iA(x, y) - 0.5) * 0.4 + (band < 14 ? 0.22 : band < 20 ? 0.1 : 0) - (y < RINK.y0 + 6 ? 0.3 : 0);
    let c = ton(IS, v, x, y);
    if (Math.abs(x - mx) < 1) c = 0xd8343c;
    const dd = hyp((x - mx) / 44, (y - my) / 32); if (Math.abs(dd - 1) < 0.04) c = 0x2a5aa8;
    for (let s = 0; s < 2; s++) { const q = hyp((x - (s ? RINK.x1 - 110 : RINK.x0 + 110)) / 30, (y - my) / 22); if (Math.abs(q - 1) < 0.05 || q < 0.08) c = 0xd8343c; }
    if (x === RINK.x0 + 170 || x === RINK.x1 - 170) c = 0x2a5aa8; else if (x === RINK.x0 + 171 || x === RINK.x1 - 169) c = 0x4a7ac8;
    put(x, y, c);
  }
  for (let k = 0; k < 70; k++) {                                              // skärspåren: tunna bågar en ton ljusare
    const cx = RINK.x0 + 30 + hash(k, 1, 12) * (RINK.x1 - RINK.x0 - 60), cy = RINK.y0 + 14 + hash(k, 2, 12) * (RINK.y1 - RINK.y0 - 28), r = 14 + hash(k, 3, 12) * 40, a0 = hash(k, 4, 12) * 6.28, len = 0.4 + hash(k, 5, 12) * 0.8;
    for (let a = 0; a < len; a += 0.6 / r) { const x = Math.round(cx + Math.cos(a0 + a) * r), y = Math.round(cy + Math.sin(a0 + a) * r * 0.6); if (inRink(x, y) && y > RINK.y0 + 6) { const g = get(x, y); if ((g >> 16) > 140 && (g & 255) > 200) put(x, y, IS[4]); } }
  }
  // KBK-planen: konstgräs i ränder med tuvighet, vita linjer med en ljusare överkant, skugga från buren i norr
  for (let y = PLAN.y0; y <= PLAN.y1; y++) for (let x = PLAN.x0; x <= PLAN.x1; x++) {
    const rand = ((x - PLAN.x0) / 40 | 0) & 1, emb = vn(x, y, 2.2, 13) - vn(x + 0.7, y + 1.1, 2.2, 13);
    let c = KG[clamp((rand ? 2 : 3) + (emb > 0.3 ? 1 : emb < -0.34 ? -1 : 0) - (y < PLAN.y0 + 5 ? 1 : 0), 0, 4)];
    const linje = x === PLAN.x0 + 2 || x === PLAN.x1 - 2 || y === PLAN.y0 + 2 || y === PLAN.y1 - 2 || (x === PLAN.x1 - 70 && y > PLAN.mal.y - 46 && y < PLAN.mal.y + 46) || ((y === PLAN.mal.y - 46 || y === PLAN.mal.y + 46) && x > PLAN.x1 - 70) || hyp(x - STRAFF.x, y - STRAFF.y) < 2;
    if (linje) c = y === PLAN.y0 + 2 ? 0xd8d4cc : 0xf4f1ea;
    put(x, y, c);
  }
  for (let y = PLAN.mal.y - 30; y <= PLAN.mal.y + 30; y++) for (let x = PLAN.x1 - 30; x <= PLAN.x1 - 2; x++) { const q = hyp((x - PLAN.x1 + 2) / 30, (y - PLAN.mal.y) / 30); if (q < 1 && q > 0.93) put(x, y, 0xf4f1ea); }
  // sargens och burens kant: en mörk ton mot gräset (konturen), skugga på gräset söder om banan och planen
  for (let x = RINK.x0; x <= RINK.x1; x++) { shade(x, RINK.y1 + 3, 0.72); shade(x + 1, RINK.y1 + 4, 0.84); }
  for (let x = PLAN.x0; x <= PLAN.x1; x++) { shade(x, PLAN.y1 + 3, 0.78); }
  return P.flush();
}
