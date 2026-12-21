// 🏊 SIMHALLEN PÅ ARENATORGET inifrån (Carl 2026-11-18: "Arenan: … simhall"; arenan.js lovade "bassäng, rutschkana och
// bubbelpool"). Rummet är 640 px brett och rullar med figuren. Väggen (y < 72): dörren UT, omklädningsrummets dörr,
// kassan/receptionen, de höga fönstren med himlen, klockan, skylten SIMHALLEN, badvaktsstolen och RUTSCHKANAN som
// kommer ut ur väggen i tre kurvor och landar i bassängens bortre hörn. På golvet: den stora 25-METERSBASSÄNGEN med
// fyra banor och linor, stegarna, BUBBELPOOLEN (rund, bubblor), BASTUN (en liten träkabin med glasdörr), bänkar och
// en palm i kruka. Allt stillastående målas EN gång (paintSimhallBg); vattnets krön, bubblorna, kanans vatten och
// ångan ritas levande av scenen.
// Omritad 2026-12-21 i stadens stil (som Landet i v0.196.0): platta ytor med en ramp på 3–5 toner, ljus uppifrån
// vänster, konturer i en mörkare ton av grannfärgen, markskugga under allt som står på golvet. Vattnet har flodens
// ramp och krusningar (simhall-vatten.js). Läktaren under fönstren, handdukar, livbojen, ordningsreglerna med bilder,
// fönsterljuset på golvet och vattnet, våta fläckar och fotspår från omklädningsrummet.
import { Pix, SMALL, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { $t } from '../core/i18n.js';
import { VATTEN, KANT_MORK, malaVatten, krusningar, vnoise, KROK } from './simhall-vatten.js';

const { tone, fyll } = PENNOR;
const { VIT, TRA, RODT } = FARGER;
const TAK = [0x46546a, 0x5a6a7e, 0x728294];
const PUTS = [0xb4c4ce, 0xc6d4dc, 0xd6e2e8, 0xe4edf2, 0xf2f7f9];
const KAKV = [0x84acc8, 0xa0c4dc, 0xbad6e8, 0xd2e6f0, 0xe8f3f8];
const FOGV = 0x7898b0;
const BLAB = [0x163a78, 0x22509e, 0x3070c4, 0x4a8cdc, 0x7cb0ec];
const ROSA = [0x7a2454, 0xa43874, 0xc85692, 0xe280b4, 0xf6b2d4];
const GOLV = [0x7890a6, 0x92aabe, 0xacc2d2, 0xc4d6e2, 0xdae6ee];
const FOGG = 0x8098ae;
const STEN = [0x8a949a, 0xacb4b8, 0xcacfd0, 0xe2e4e0, 0xf6f6f0];
const STAL = [0x444e5a, 0x66727c, 0x909ca6, 0xbac4ca, 0xe0e6ea];
const GUL = [0x8a5e08, 0xc89018, 0xe8b428, 0xf8d050, 0xfff0a0];
const HIMMEL = [0x5a98d6, 0x74ade2, 0x94c4ec, 0xb8daf4];
const GRON = [0x2a5e36, 0x387a44, 0x4c9656, 0x6cb26a];
const SOL = 0xfff2d2;
const SKUGGA = 0x14283c;                                       // markskuggan (med alfa) – kall blå, inte svart

export const SIM = {
  W: 640, H: 216, WALL_Y: 72,
  DOOR: { x0: 14, x1: 46 },
  OMKL: { x0: 60, x1: 92 },
  KASSA: { x: 110, y: 92, w: 50, h: 18 },
  FONSTER: [{ x0: 180, x1: 240 }, { x0: 260, x1: 320 }, { x0: 340, x1: 400 }],
  KLOCKA: { x: 430, y: 24 },
  STOL: { x: 468, y: 88 },                                      // badvaktens höga stol (golv, foten)
  KANA: { x0: 520, bana: [[612, 20], [590, 34], [556, 40], [540, 56], [566, 70], [588, 86], [566, 104], [538, 110]], mynning: [538, 110] },   // rutschkanan: punkter i världen, slutet i bassängen
  BASSANG: { x0: 128, y0: 100, x1: 560, y1: 196, banor: 4 },
  STEGE: { x: 136, y: 196 },                                    // stegen ner (sydvästra hörnet)
  STEGE2: { x: 552, y: 196 },
  BUBBEL: { x: 602, y: 164, rx: 26, ry: 14 },
  BASTU: { x: 596, y: 110, w: 40, h: 28 },                      // bastukabinen (golv)
  BANKAR: [[60, 150], [60, 190]],
  PALM: { x: 100, y: 200 },
  PRIS: 40, OPPET: [7, 21],
};
const { W, H, WALL_Y, DOOR, OMKL, FONSTER, KLOCKA, KANA, BASSANG, BUBBEL } = SIM;
const FY0 = 5, FY1 = 41;                                       // fönstrens glas (y)
const BAND = 44, KAK0 = 46;                                    // den blå bården och kaklets första rad
const LAKT = { x0: 172, x1: 408, y0: 47 };                     // läktaren under fönstren

// solljuset från fönstren: snett ner åt höger över golvet och vattnet (ljuset uppifrån vänster)
function solfack(x, y) {
  if (y < WALL_Y + 1 || y > 176) return false;
  const s = (y - WALL_Y) * 0.5;
  for (const F of FONSTER) {
    const lx = x - s - F.x0 + 6, w = F.x1 - F.x0;
    if (lx < 0 || lx >= w) continue;
    if (Math.abs(lx - (w >> 1)) <= 1) return false;            // mittposten kastar skugga
    if (((y - WALL_Y) % 40) >= 17 && ((y - WALL_Y) % 40) <= 18) return false;   // tvärposten
    if (y > 150 && bayer(x, y) > (176 - y) / 26) return false; // ljuset tonar ut (dithrat, inte gradient)
    return true;
  }
  return false;
}

// ---------- väggen ----------
function fonster(P, x0, x1) {
  const y0 = FY0, y1 = FY1, w = x1 - x0, h = y1 - y0, cx = x0 + (w >> 1), ym = y0 + Math.round(h * 0.45);
  P.box(x0 - 3, y0 - 3, w + 6, h + 6, mul(PUTS[0], 0.78));                                     // konturen mot väggen
  fyll(P, x0 - 2, y0 - 2, x1 + 1, y1 + 1, (X, Y) => (X <= x0 - 1 && Y <= y1 && X === x0 - 2) || Y === y0 - 2 ? VIT[4] : X === x1 + 1 || Y === y1 + 1 ? VIT[1] : VIT[3]);
  const s = x0 * 7;
  fyll(P, x0, y0, x1 - 1, y1, (X, Y) => {
    const u = (Y - y0) / h;
    // trädtopparna och husen långt borta längst ner i rutan
    const trad = y1 - 5 - Math.round(vnoise(X, 0, 6, s + 1) * 7), hus = y1 - 13 + ((((X + s) / 14) | 0) % 3) * 3;
    if (Y >= trad) return Y === trad ? GRON[3] : tone(GRON, 0.55 - (Y - trad) * 0.08 + (X % 5 === 0 ? -0.15 : 0), X, Y);
    if (Y >= hus && (((X + s) / 14) | 0) % 2 === 0) return Y === hus ? 0xb8cadc : (X % 4 === 1 && Y % 3 === 0 ? 0xdde8f2 : 0x9ab2c8);
    const moln = vnoise(X * 0.45, Y * 1.5, 7, s + 2);
    if (Y < y0 + 17 && moln > 0.64) return vnoise(X * 0.45, (Y + 1) * 1.5, 7, s + 2) > 0.64 ? 0xf6fafc : 0xd4e6f4;
    let c = tone(HIMMEL, u, X, Y);
    const d = (X - x0 + (Y - y0) + 400) % 34;
    if (d < 2) c = mix(c, 0xffffff, 0.35);                                                       // reflexen i glaset
    return c;
  });
  P.rect(x0, y0, w, 1, VIT[2]);                                                                // ramens skugga i glasets överkant
  P.vl(cx - 1, y0, h + 1, VIT[3]); P.vl(cx, y0, h + 1, VIT[4]); P.vl(cx + 1, y0, h + 1, VIT[1]);
  P.hl(x0, ym, w, VIT[4]); P.hl(x0, ym + 1, w, VIT[2]);
  P.rect(x0 - 4, y1 + 2, w + 8, 1, VIT[4]); P.rect(x0 - 4, y1 + 3, w + 8, 1, VIT[2]);          // fönsterbänken
  P.darken(x0 - 3, y1 + 4, w + 8, 1, 0.84); P.darken(x1 + 3, y0 - 2, 1, h + 4, 0.9);           // dess skugga
}
function dorr(P, D, s, pal, skylt) {
  const x0 = D.x0, x1 = D.x1, w = x1 - x0;
  // karmen i stål, konturen mot väggen och skuggan till höger
  fyll(P, x0 - 3, 12, x1 + 2, WALL_Y - 1, (X, Y) => X === x0 - 3 || Y === 12 ? STAL[4] : X >= x1 + 1 ? STAL[1] : X === x1 ? STAL[2] : STAL[3]);
  P.vl(x0 - 4, 12, WALL_Y - 12, mul(KAKV[1], 0.72)); P.hl(x0 - 4, 11, w + 8, mul(PUTS[1], 0.72)); P.vl(x1 + 3, 12, WALL_Y - 12, mul(KAKV[1], 0.72)); P.darken(x1 + 4, 13, 2, WALL_Y - 13, 0.86);
  // dörrbladet: ljusare till vänster, en spegel, runt fönster, handtaget, sparkplåten
  fyll(P, x0, 15, x1 - 1, WALL_Y - 1, (X, Y) => tone(pal, 0.66 - (X - x0) / w * 0.3 + (X === x0 ? 0.22 : 0) + (Y === 15 ? 0.2 : 0), X, Y));
  P.box(x0 + 3, 40, w - 6, 18, pal[1]); P.hl(x0 + 4, 57, w - 8, pal[4]); P.vl(x0 + w - 4, 41, 16, pal[4]);
  fyll(P, x0 + 6, 20, x1 - 7, 35, (X, Y) => {
    const kx = X === x0 + 6 || X === x1 - 7, ky = Y === 20 || Y === 35;
    if (kx && ky) return null;
    if (kx || ky || ((X === x0 + 7 || X === x1 - 8) && (Y === 21 || Y === 34))) return STAL[3];
    return (X - x0 + Y) % 12 < 2 ? 0xe8f4fa : tone([0x7aa8cc, 0x9cc4e2, 0xc0dcf0], 0.3 + (Y - 20) / 18, X, Y);
  });
  P.rect(x1 - 10, 45, 6, 2, STAL[4]); P.hl(x1 - 10, 47, 6, STAL[1]); P.px(x1 - 10, 46, STAL[2]);   // handtaget
  fyll(P, x0 + 1, 63, x1 - 2, WALL_Y - 2, (X, Y) => (Y === 63 ? STAL[4] : (X + Y) % 5 === 0 ? STAL[2] : STAL[3]));
  // skylten ovanför
  const tw = textW(SMALL, s), sx = x0 + ((w - tw - 6) >> 1);
  P.rect(sx - 1, 1, tw + 8, 11, mul(skylt, 0.6)); P.rect(sx, 2, tw + 6, 9, skylt); P.hl(sx, 2, tw + 6, mix(skylt, 0xffffff, 0.25));
  text(P, SMALL, s, x0 + ((w - tw) >> 1), 4, 0x8ae08a);
}
// en hängande handduk med ränder (på krok)
function handduk(P, x, y, w, h, pal, rand) {
  P.px(x + (w >> 1), y - 2, STAL[3]); P.px(x + (w >> 1), y - 1, STAL[1]);
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => {
    if (Y === y + h - 1 && (X - x) % 2) return null;                                          // fransarna
    const r = (Y - y) % 6 >= 4 ? rand : null;
    return r ?? tone(pal, 0.62 - (X - x) / w * 0.32 + (Y === y ? 0.2 : 0), X, Y);
  });
  P.vl(x + w, y + 1, h - 1, mul(KAKV[1], 0.7));                                                // skugga mot kaklet
}
function livboj(P, cx, cy, r = 7) {
  for (let y = cy - r - 1; y <= cy + r + 1; y++) for (let x = cx - r - 1; x <= cx + r + 1; x++) {
    const d = Math.hypot(x + 0.5 - cx - 0.5, y + 0.5 - cy - 0.5);
    if (d > r + 0.6 || d < r * 0.45) continue;
    if (d > r - 0.4 || d < r * 0.45 + 0.9) { P.px(x, y, d > r - 0.4 ? RODT[0] : mul(RODT[1], 0.8)); continue; }
    const an = Math.atan2(y - cy, x - cx), q = ((an + Math.PI) / (Math.PI / 2)) | 0, lys = -(Math.cos(an) + Math.sin(an)) * 0.18;
    P.px(x, y, q % 2 ? tone(RODT, 0.55 + lys, x, y) : tone(VIT, 0.7 + lys, x, y));
  }
  for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2 + Math.PI / 4; P.px(Math.round(cx + Math.cos(an) * (r - 1)), Math.round(cy + Math.sin(an) * (r - 1)), 0xe8d8b0); }   // repet
  P.px(cx, cy - r - 2, STAL[3]);
  for (let k = 0; k < r; k++) P.px(cx + r + 1, cy - r + 3 + k, mul(KAKV[1], 0.75));
}
// ordningsreglerna som bilder (inget springande, ingen dykning, ingen glasflaska)
function regler(P, x0, y0) {
  P.rect(x0 - 1, y0 - 1, 50, 32, mul(PUTS[1], 0.72)); P.rect(x0, y0, 48, 30, VIT[4]); P.hl(x0, y0 + 29, 48, VIT[1]); P.vl(x0 + 47, y0, 30, VIT[2]);
  P.rect(x0, y0, 48, 5, BLAB[2]); P.hl(x0, y0, 48, BLAB[3]);
  const ikon = [
    ['..##..', '..##..', '.####.', '#.##.#', '..##..', '.#..#.', '#....#'],                            // springer
    ['#....#', '.#..#.', '..##..', '..##..', '.####.', '......', '######'],                            // dyker
    ['..##..', '..##..', '.#..#.', '.#..#.', '.#..#.', '.#..#.', '.####.'],                            // flaska
  ];
  ikon.forEach((rows, i) => {
    const cx = x0 + 9 + i * 15, cy = y0 + 16;
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const d = Math.hypot(x, y); if (d <= 6.4 && d > 4.9) P.px(cx + x, cy + y, d > 5.8 ? RODT[1] : RODT[2]); }
    rows.forEach((r, j) => { for (let k = 0; k < r.length; k++) if (r[k] === '#') P.px(cx - 3 + k, cy - 3 + j, 0x22324a); });
    for (let k = -4; k <= 4; k++) P.px(cx + k, cy + k, RODT[2]);
  });
  for (let k = 0; k < 3; k++) P.hl(x0 + 4 + k * 15, y0 + 25, 10, VIT[1]);                       // småtexten (bara streck)
}
function vimpel(P, x, y, pal) {
  fyll(P, x, y, x + 9, y + 21, (X, Y) => { const n = Y - (y + 14); if (n > 0 && Math.abs(X - x - 4.5) > 4.5 - n * 0.7) return null; return tone(pal, 0.62 - (X - x) * 0.04 + (Y === y ? 0.2 : 0), X, Y); });
  for (let k = 0; k < 8; k++) P.px(x + 1 + k, y + 7 + Math.round(Math.sin(k * 0.9) * 1.2), 0xf6f6f0);   // vågen
  P.hl(x - 1, y - 1, 12, STAL[3]); P.vl(x + 10, y + 1, 13, mul(PUTS[1], 0.78));
}
function lakaren(P) {
  const { x0, x1, y0 } = LAKT;
  const SITS = [BLAB[1], BLAB[2], BLAB[3], BLAB[4]];
  for (let k = 0; k < 3; k++) {
    const ty = y0 + k * 8, inset = (2 - k) * 3;
    // trappsteget i betong: ljus kant, framsidan mörkare
    fyll(P, x0 + inset, ty, x1 - inset, ty + 7, (X, Y) => {
      const ly = Y - ty;
      if (ly >= 2 && ly <= 5) {                                                                // sitsarna
        const sx = (X - x0 - inset) % 8;
        if (sx === 7) return ly === 5 ? STEN[0] : STEN[1];
        return tone(SITS, 0.7 - sx * 0.07 + (ly === 2 ? 0.22 : 0) - (ly === 5 ? 0.25 : 0), X, Y);
      }
      if (ly === 6) return STEN[1];                                                            // skuggan under sitsen
      return ly === 0 ? STEN[4] : ly === 1 ? STEN[3] : STEN[2];
    });
    P.vl(x0 + inset - 1, ty, 8, mul(STEN[0], 0.8)); P.vl(x1 - inset + 1, ty, 8, mul(STEN[0], 0.7));
  }
  P.darken(x1 + 2, y0 + 1, 2, WALL_Y - y0 - 1, 0.86);
  // räcket i ändarna
  for (const x of [x0 - 3, x1 + 3]) { P.vl(x, y0 - 6, WALL_Y - y0 + 5, STAL[3]); P.vl(x + 1, y0 - 6, WALL_Y - y0 + 5, STAL[1]); P.px(x, y0 - 7, STAL[4]); }
  // det som ligger på läktaren: handdukar, en väska, en flaska, en simplatta
  const sak = (i, k) => [x0 + (2 - k) * 3 + i * 8, y0 + k * 8 + 2];
  for (const [i, k, typ, c] of [[3, 0, 'hand', RODT], [11, 1, 'hand', GUL], [20, 2, 'vaska', ROSA], [6, 2, 'flaska', BLAB], [24, 0, 'hand', [0x2e7a4a, 0x3c9a5c, 0x5ab874, 0x86d49a, 0xbceac6]], [16, 0, 'platta', GUL], [27, 1, 'flaska', RODT]]) {
    const [x, y] = sak(i, k);
    if (typ === 'hand') fyll(P, x - 1, y - 1, x + 8, y + 5, (X, Y) => (Y === y + 5 && (X & 1) ? null : (X - x) % 4 === 2 ? 0xf6f6f0 : tone(c, 0.7 - (Y - y) * 0.07, X, Y)));
    else if (typ === 'vaska') { fyll(P, x, y - 2, x + 10, y + 4, (X, Y) => tone(c, 0.68 - (X - x) * 0.03 - (Y - y + 2) * 0.04, X, Y)); P.hl(x + 3, y - 3, 5, c[0]); P.px(x + 2, y - 2, c[0]); P.px(x + 8, y - 2, c[0]); P.hl(x + 1, y, 9, c[4]); }
    else if (typ === 'flaska') { P.rect(x + 2, y - 3, 3, 7, c[3]); P.vl(x + 2, y - 3, 7, c[4]); P.vl(x + 4, y - 2, 6, c[1]); P.rect(x + 2, y - 5, 3, 2, 0xf6f6f0); }
    else { fyll(P, x, y - 1, x + 8, y + 3, (X, Y) => (Y === y - 1 ? c[4] : X === x + 8 ? c[1] : c[3])); P.rect(x + 2, y, 4, 2, BLAB[2]); }
  }
}

let BGc = null;
export function paintSimhallBg() {
  if (BGc) return BGc;
  const P = new Pix(W, H);
  // ---- taket, den övre väggen (putsade skivor), bården och kaklet ----
  for (let x = 0; x < W; x++) { P.px(x, 0, TAK[0]); P.px(x, 1, TAK[0]); P.px(x, 2, TAK[1]); P.px(x, 3, TAK[2]); }
  for (let y = 4; y < BAND; y++) for (let x = 0; x < W; x++) {
    const sk = x % 80;
    P.px(x, y, sk === 0 ? PUTS[1] : sk === 1 ? PUTS[4] : tone(PUTS, 0.64 - (y < 8 ? (8 - y) * 0.07 : 0) - (x / W) * 0.06, x, y));
  }
  for (let x = 0; x < W; x++) { P.px(x, BAND, BLAB[3]); P.px(x, BAND + 1, BLAB[1]); }
  for (let y = KAK0; y < WALL_Y; y++) for (let x = 0; x < W; x++) {
    const tx = x >> 3, ty = (y - KAK0) >> 3, lx = x & 7, ly = (y - KAK0) & 7;
    if (y >= WALL_Y - 2) { P.px(x, y, y === WALL_Y - 2 ? BLAB[2] : BLAB[0]); continue; }      // hålkälen mot golvet
    if (lx === 7 || ly === 7) { P.px(x, y, FOGV); continue; }
    const vag = x >= 500 && (y - KAK0) > 9 + Math.sin(tx * 0.8) * 7;                             // mosaikvågen bakom kanan
    const pal = vag || ty === 2 ? BLAB : KAKV;
    let i = (vag ? 2 : 3) - (hash(tx, ty, 4) < 0.22 ? 1 : 0);                                   // platta toner per platta, ingen dither
    if (lx === 0 || ly === 0) i += 1; else if (lx === 6 || ly === 6) i -= 1;
    P.px(x, y, pal[Math.max(0, Math.min(4, i))]);
  }
  // takarmaturerna
  for (let x = 40; x < W; x += 80) { P.rect(x - 6, 2, 13, 3, STAL[2]); P.hl(x - 6, 2, 13, STAL[3]); P.hl(x - 5, 5, 11, SOL); P.hl(x - 6, 5, 1, STAL[1]); P.hl(x + 6, 5, 1, STAL[1]); }
  // ---- fönstren, läktaren under dem, vimplarna ----
  for (const F of FONSTER) fonster(P, F.x0, F.x1);
  vimpel(P, 245, 8, RODT); vimpel(P, 325, 8, GUL);
  lakaren(P);
  // ---- dörrarna, handdukarna, livbojen, regeltavlan, förbandslådan ----
  dorr(P, DOOR, $t('UT'), BLAB, 0x2a3a4a);
  dorr(P, OMKL, $t('OMKL.'), ROSA, 0x2a3a4a);
  handduk(P, 49, 26, 5, 18, GUL, 0xf6f6f0); handduk(P, 55, 29, 4, 15, RODT, 0xf6f6f0);
  livboj(P, 101, 28);
  regler(P, 110, 10);
  P.rect(2, 26, 10, 10, VIT[4]); P.hl(2, 35, 10, VIT[1]); P.vl(11, 26, 10, VIT[2]); P.box(1, 25, 12, 12, mul(KAKV[1], 0.7));
  P.rect(6, 28, 2, 6, 0x2e9a54); P.rect(4, 30, 6, 2, 0x2e9a54);
  // ---- klockan och skylten ----
  for (let y = KLOCKA.y - 11; y <= KLOCKA.y + 11; y++) for (let x = KLOCKA.x - 11; x <= KLOCKA.x + 11; x++) {
    const d = Math.hypot(x - KLOCKA.x, y - KLOCKA.y), ds = Math.hypot(x - KLOCKA.x - 1, y - KLOCKA.y - 1), lys = -((x - KLOCKA.x) + (y - KLOCKA.y)) / 12;
    if (d <= 10.4 && d > 8.6) P.px(x, y, d > 9.8 ? STAL[0] : tone(STAL, 0.6 + lys * 0.5, x, y));
    else if (d <= 8.6) P.px(x, y, d > 7.4 && lys < 0 ? 0xe2ded0 : 0xfaf6ea);
    else if (ds <= 10.4) P.darken(x, y, 1, 1, 0.84);
  }
  for (let k = 0; k < 12; k++) { const an = k / 12 * Math.PI * 2; P.px(Math.round(KLOCKA.x + Math.cos(an) * 7), Math.round(KLOCKA.y + Math.sin(an) * 7), k % 3 ? 0x8a8a92 : 0x22202a); }
  const s = $t('SIMHALLEN'), sw = textW(SMALL, s);
  P.rect(470 - (sw >> 1) - 7, 9, sw + 14, 14, mul(PUTS[1], 0.7));
  fyll(P, 470 - (sw >> 1) - 6, 10, 470 + (sw >> 1) + 6, 21, (X, Y) => (Y === 10 ? BLAB[4] : Y === 21 ? BLAB[0] : tone(BLAB, 0.5 - (Y - 10) * 0.02, X, Y)));
  text(P, SMALL, s, 470 - (sw >> 1), 13, 0xf4f1ea);
  // räddningsstången på sina krokar och kanans stege mot väggen
  P.hl(410, 50, 40, 0x9ad0ec); P.hl(410, 51, 40, 0x5a9ac4); P.vl(450, 47, 5, 0x5a9ac4); P.px(449, 47, 0x9ad0ec); P.hl(411, 52, 40, mul(KAKV[1], 0.75));
  for (const x of [416, 442]) { P.rect(x, 49, 2, 4, STAL[1]); P.px(x, 49, STAL[3]); }
  for (const x of [598, 612]) { P.vl(x, 14, WALL_Y - 14, STAL[3]); P.vl(x + 1, 14, WALL_Y - 14, STAL[1]); P.vl(x + 2, 15, WALL_Y - 15, mul(KAKV[1], 0.72)); }
  for (let y = 18; y < WALL_Y; y += 6) { P.hl(600, y, 12, STAL[2]); P.hl(600, y + 1, 12, mul(KAKV[1], 0.75)); }

  // ---- golvet: små kakelplattor med ljus överkant, väggens skugga, solljuset från fönstren ----
  for (let y = WALL_Y; y < H; y++) for (let x = 0; x < W; x++) {
    const lx = x % 10, ly = (y - WALL_Y) % 10;
    let c;
    if (lx === 9 || ly === 9) c = FOGG;
    else {
      const h = hash((x / 10) | 0, ((y - WALL_Y) / 10) | 0, 6);
      c = GOLV[(lx === 0 || ly === 0 ? 4 : 3) - (h < 0.25 ? 1 : 0)];
    }
    if (solfack(x, y)) c = mix(c, SOL, 0.32);
    P.px(x, y, c);
  }
  for (let i = 0; i < 4; i++) P.darken(0, WALL_Y + i, W, 1, 0.76 + i * 0.06);
  for (const D of [DOOR, OMKL]) { P.hl(D.x0 - 2, WALL_Y, D.x1 - D.x0 + 4, STAL[3]); P.hl(D.x0 - 2, WALL_Y + 1, D.x1 - D.x0 + 4, STAL[1]); }

  // ---- bassängen: kantsten med ränna, kaklad bortre vägg, vattnet med flodens ramp och krusningar ----
  const B = BASSANG, BH = B.y1 - B.y0;
  for (let y = B.y0 - 6; y <= B.y1 + 6; y++) for (let x = B.x0 - 6; x <= B.x1 + 6; x++) {
    if (x >= B.x0 && x <= B.x1 && y >= B.y0 && y <= B.y1) continue;
    const e = Math.max(B.x0 - x, x - B.x1, B.y0 - y, y - B.y1);                                // 1 = vid vattnet … 6 = utanför
    const hor = y < B.y0 || y > B.y1;
    if (e === 6) { if (y > B.y1 || x > B.x1) P.darken(x, y, 1, 1, 0.8); continue; }             // kantstenens skugga på golvet
    if (e === 1) { P.px(x, y, (hor ? x : y) % 3 === 0 ? 0x5a6c7c : 0x2a3846); continue; }       // rännans galler
    const fog = (hor ? (x - B.x0 + 600) : (y - B.y0 + 600)) % 12 === 0;
    const kant = e === 5 ? (y < B.y0 || x < B.x0 ? 0.95 : 0.2) : e === 4 ? 0.8 : e === 2 ? 0.42 : 0.62;
    P.px(x, y, fog ? STEN[1] : tone(STEN, kant, x, y));
  }
  // bortre väggen i bassängen (kakel ner till vattenlinjen) och sidornas kanter
  for (let y = B.y0; y < B.y0 + 4; y++) for (let x = B.x0; x <= B.x1; x++) P.px(x, y, y === B.y0 + 3 ? VATTEN[6] : (x - B.x0) % 6 === 5 ? FOGV : tone(KAKV, 0.5 - (y - B.y0) * 0.1, x, y));
  const lane = (b) => B.y0 + Math.round(BH * (b + 0.5) / B.banor), lina = (b) => B.y0 + Math.round(BH * b / B.banor);
  malaVatten(P, B.x0, B.y0 + 4, B.x1, B.y1, {
    seed: 1700,
    djup: (x, y) => { const u = (x - B.x0) / (B.x1 - B.x0); return 0.35 + u * 0.45 + Math.min(1, Math.min(y - B.y0, B.y1 - y) / 20) * 0.15; },   // djupare mot djupänden (öster)
    steg: (x, y) => {
      const d = Math.min(x - B.x0, B.x1 - x, B.y1 - y), dt = y - B.y0 - 4;
      if (d === 0 || dt === 0) return -4;                                                       // den mörka kanten
      if (d === 1 || dt <= 2) return -2;                                                        // kantstenens skugga i vattnet
      let k = solfack(x, y) ? 1 : 0;
      for (let b = 0; b < B.banor; b++) {                                                       // T-linjerna på botten
        const yc = lane(b);
        if ((y === yc || y === yc + 1) && x >= B.x0 + 14 && x <= B.x1 - 14) k -= 1;
        else if ((x === B.x0 + 14 || x === B.x0 + 15 || x === B.x1 - 14 || x === B.x1 - 15) && Math.abs(y - yc) <= 5) k -= 1;
      }
      for (let b = 1; b < B.banor; b++) if (y === lina(b) + 2 || y === lina(b) + 3) k -= 1;     // linornas skugga
      return k;
    },
  });
  // banlinorna: flöten i rött vid ändarna, blått och vitt i mitten, med ljus ovansida
  for (let b = 1; b < B.banor; b++) {
    const y = lina(b);
    for (let x = B.x0 + 2; x < B.x1 - 1; x++) {
      const nara = x < B.x0 + 30 || x > B.x1 - 30, k = x >> 2, pal = nara ? (k & 1 ? RODT : VIT) : (k & 1 ? BLAB : VIT);
      if ((x & 3) === 3) { P.px(x, y, mul(pal[1], 0.8)); P.px(x, y + 1, mul(pal[0], 0.9)); continue; }
      P.px(x, y, pal === VIT ? VIT[4] : pal[3]); P.px(x, y + 1, pal === VIT ? VIT[2] : pal[1]);
    }
    P.rect(B.x0 - 2, y, 2, 2, STAL[3]); P.rect(B.x1 + 1, y, 2, 2, STAL[3]);
  }
  // ryggsimsflaggorna fem meter från väggarna (linan och vimplarna, skugga på vattnet)
  for (const fx of [B.x0 + 30, B.x1 - 30]) {
    for (let y = B.y0 - 8; y <= B.y1 + 5; y++) { P.px(fx, y, VIT[2]); if (y > B.y0 + 4 && y < B.y1) P.darken(fx + 3, y, 1, 1, 0.82); }
    for (let y = B.y0 + 5; y < B.y1 - 4; y += 5) {
      const pal = [RODT, VIT, BLAB][((y - B.y0) / 5 | 0) % 3];
      P.px(fx - 1, y, pal[4]); P.px(fx + 1, y, pal[3]); P.px(fx - 1, y + 1, pal[3]); P.px(fx + 1, y + 1, pal[2]); P.px(fx, y + 2, pal[1]);
      if (y + 4 < B.y1) P.darken(fx + 3, y + 2, 2, 1, 0.8);
    }
    P.rect(fx - 1, B.y0 - 11, 3, 4, STAL[2]); P.px(fx - 1, B.y0 - 11, STAL[4]); P.rect(fx - 1, B.y1 + 5, 3, 2, STAL[2]);
  }
  // startpallarna med nummer på kortsidan
  for (let b = 0; b < B.banor; b++) {
    const y = lane(b), x = B.x0 - 14;
    P.rect(x - 1, y - 5, 11, 12, mul(GOLV[1], 0.62));                                          // konturen
    fyll(P, x, y - 4, x + 8, y - 1, (X, Y) => (Y === y - 4 ? STAL[4] : (X + Y) % 2 ? STAL[3] : STAL[2]));   // halkskyddet ovanpå
    fyll(P, x, y, x + 8, y + 5, (X, Y) => (X === x + 8 ? VIT[1] : Y === y ? VIT[4] : VIT[3]));
    text(P, SMALL, String(b + 1), x + 3, y + 1, BLAB[1]);
    P.darken(x + 10, y - 3, 2, 10, 0.8); P.darken(x + 1, y + 7, 10, 1, 0.82);
  }

  // ---- bubbelpoolen: kaklad rund kant, sittkant under vattnet, skum ----
  const bx = BUBBEL.x, by = BUBBEL.y, rx = BUBBEL.rx, ry = BUBBEL.ry;
  for (let y = by - ry - 7; y <= by + ry + 8; y++) for (let x = bx - rx - 9; x <= bx + rx + 9; x++) {
    const nx = (x + 0.5 - bx) / rx, ny = (y + 0.5 - by) / ry, d = Math.hypot(nx, ny), lys = -(nx + ny) / (d || 1);
    if (d > 1.46) { if (d < 1.62 && nx + ny > 0.2) P.darken(x, y, 1, 1, 0.8); continue; }      // skuggan på golvet
    if (d > 1.4) { P.px(x, y, mul(STEN[0], 0.75)); continue; }                                  // konturen
    if (d > 1.04) { const f = Math.round(Math.atan2(ny, nx) / (Math.PI / 9)), fog = Math.abs(Math.atan2(ny, nx) - f * Math.PI / 9) < 0.03; P.px(x, y, fog ? STEN[1] : tone(STEN, 0.62 + lys * 0.3 + (d > 1.3 ? 0.08 : 0), x, y)); continue; }
    if (d > 0.98) { P.px(x, y, KANT_MORK); continue; }
    if (ny < 0 && d > 0.84) { P.px(x, y, tone(KAKV, 0.4 + (d - 0.84) * 1.5, x, y)); continue; }   // bortre väggen
    let i = d > 0.72 && d < 0.8 ? 4 : d < 0.4 ? 2 : 3;
    if (ny < -0.6) i -= 1;
    const sk = vnoise(x * 0.6, y * 1.2, 3, 1801);
    if (sk > 0.7) i = sk > 0.78 ? 7 : 6; else if (sk < 0.3) i -= 1;
    P.px(x, y, VATTEN[Math.max(0, Math.min(7, i))]);
  }

  // ---- vått golv: pölar, fotspår från omklädningsrummet till stegen, golvbrunnar ----
  for (let k = 0; k < 26; k++) {
    const nara = k % 3, px0 = nara === 0 ? B.x0 + (hash(k, 1, 11) * (B.x1 - B.x0)) | 0 : nara === 1 ? 20 + ((hash(k, 1, 11) * 90) | 0) : 566 + ((hash(k, 1, 11) * 60) | 0);
    const py0 = nara === 0 ? (hash(k, 2, 11) < 0.5 ? B.y0 - 12 - ((hash(k, 3, 11) * 12) | 0) : B.y1 + 9 + ((hash(k, 3, 11) * 8) | 0)) : nara === 1 ? 100 + ((hash(k, 3, 11) * 100) | 0) : 186 + ((hash(k, 3, 11) * 26) | 0);
    const prx = 3 + ((hash(k, 4, 11) * 6) | 0), pry = 1 + ((hash(k, 5, 11) * 2) | 0);
    if (py0 < WALL_Y + 4 || py0 > H - 3) continue;
    for (let y = py0 - pry; y <= py0 + pry; y++) for (let x = px0 - prx; x <= px0 + prx; x++) {
      const d = ((x - px0) / prx) ** 2 + ((y - py0) / (pry + 0.5)) ** 2;
      if (d > 1) continue;
      P.px(x, y, y === py0 - pry && x < px0 ? 0xe4f2fa : y === py0 + pry ? 0x86a8c4 : 0xa6c6dc);
    }
  }
  for (let k = 0; k < 26; k++) {
    const u = k / 25, x = Math.round(80 + u * 46 + Math.sin(u * 5) * 10), y = Math.round(80 + u * 118), sid = k & 1 ? 2 : -2;
    P.darken(x + sid, y, 2, 1, 0.86); P.darken(x + sid, y + 2, 1, 1, 0.86);
  }
  for (const [x, y] of [[108, 206], [300, 208], [470, 208]]) { P.rect(x - 3, y - 1, 7, 3, 0x4a5a6a); for (let k = -2; k <= 2; k += 2) P.px(x + k, y, 0x22303c); P.hl(x - 3, y - 1, 7, 0x8a9cac); }
  BGc = P.flush(); return BGc;
}

// ---------- saker på golvet och väggen (ritas av scenen ur cachade bilder) ----------
const S = new Map();
function bild(key, w, h, ax, ay, fn) { if (S.has(key)) return S.get(key); const P = new Pix(w, h, -ax, -ay); fn(P); const s = { img: P.flush(), ax, ay }; S.set(key, s); return s; }
const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
// markskugga: en platt, halvgenomskinlig ellips under det som står på golvet (förskjuten åt höger – ljuset från vänster)
function markskugga(P, cx, cy, rx, ry, a = 0.3) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) P.px(x, y, SKUGGA, a); }
// kontur runt allt som redan är ritat i bilden: en mörkare ton av grannfärgen (aldrig svart)
function kontur(P, f = 0.55) {
  const { w, h, d } = P, ut = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3] > 200) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const i = (Y * w + X) * 4;
      if (d[i + 3] > 200) { ut.push([x, y, (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]]); break; }
    }
  }
  for (const [x, y, c] of ut) { const i = (y * w + x) * 4; const m = mul(c, f); d[i] = (m >> 16) & 255; d[i + 1] = (m >> 8) & 255; d[i + 2] = m & 255; d[i + 3] = 255; }
}
export function ritaKana(ctx, t) {
  // röret ovanifrån: gul ränna med ljus ovansida, vatten i botten, kontur och stålstolpar
  put(ctx, bild('simkana', 140, 120, -500, 0, (P) => {
    const pts = KANA.bana, R = 5, mask = new Float32Array(140 * 120).fill(99);
    for (const i of [1, 3, 5]) {                                                                // stolparna (bakom röret)
      const [x, y] = pts[i];
      fyll(P, x - 1, y + 4, x + 1, 109, (X) => (X === x - 1 ? STAL[3] : X === x ? STAL[2] : STAL[1]));
      P.rect(x - 3, 109, 7, 2, STAL[1]); P.hl(x - 3, 109, 7, STAL[3]);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0)));
      for (let j = 0; j <= n; j += j + 2 > n && j < n ? n - j : 2) {
        const u = j / n, cx = Math.round(x0 + (x1 - x0) * u), cy = Math.round(y0 + (y1 - y0) * u);
        for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
          const d = Math.hypot(dx, dy); if (d > R + 0.3) continue;
          const mx = cx + dx - 500, my = cy + dy;
          if (mx < 0 || my < 0 || mx >= 140 || my >= 120) continue;
          const key = my * 140 + mx, lys = -(dx + dy) / R;
          const v = d > 2.6 ? 0.55 + lys * 0.35 : 0.55 - lys * 0.3;                              // ytterkanten ljus uppe till vänster, rännans insida tvärtom
          if (mask[key] <= d) continue;
          mask[key] = d;
          P.px(cx + dx, cy + dy, d < 1.2 ? VATTEN[5] : tone(GUL, v, cx + dx, cy + dy));
        }
      }
    }
    kontur(P, 0.55);
    const [ex, ey] = KANA.mynning;
    for (let y = ey - 4; y <= ey + 4; y++) for (let x = ex - 7; x <= ex + 7; x++) { const d = ((x - ex) / 7) ** 2 + ((y - ey) / 4) ** 2; if (d <= 1) P.px(x, y, d > 0.6 ? tone(GUL, 0.8 - (y - ey) * 0.08, x, y) : d > 0.4 ? GUL[0] : 0x0c2a4c); }
    const s = $t('RUTSCHKANAN'), sw = textW(SMALL, s);
    P.rect(559, 3, sw + 10, 12, GUL[0]); fyll(P, 560, 4, 560 + sw + 7, 13, (X, Y) => (Y === 4 ? GUL[4] : Y === 13 ? GUL[1] : GUL[2]));
    text(P, SMALL, s, 564, 6, 0x2a1a0c);
  }), 0, 0);
  ctx.fillStyle = KROK;
  for (let k = 0; k < 10; k++) { const u = (t * 0.35 + k / 10) % 1, p = kanaPos(u); ctx.fillRect(Math.round(p.x) - 1, Math.round(p.y), 2, 1); }
}
export function kanaPos(u) {
  const pts = KANA.bana; let L = 0; const seg = [];
  for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push(d); L += d; }
  let s = u * L;
  for (let i = 0; i < seg.length; i++) { if (s <= seg[i]) { const v = seg[i] ? s / seg[i] : 0; return { x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * v, y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * v, dx: pts[i + 1][0] - pts[i][0] }; } s -= seg[i]; }
  const e = pts[pts.length - 1]; return { x: e[0], y: e[1], dx: 0 };
}
export function ritaStol(ctx, x, y) {
  put(ctx, bild('bvstol', 40, 64, 20, 60, (P) => {
    markskugga(P, 3, 0, 14, 3);
    for (const px of [-9, 6]) fyll(P, px, -42, px + 2, -1, (X) => (X === px ? VIT[4] : X === px + 1 ? VIT[3] : VIT[1]));
    for (let s = 0; s < 7; s++) fyll(P, 9 + Math.round(s * 0.6), -s * 6 - 2, 13 + Math.round(s * 0.6), -s * 6 - 1, (X, Y) => (Y === -s * 6 - 2 ? VIT[4] : VIT[2]));   // stegen
    P.vl(-8, -24, 20, VIT[2]); P.hl(-8, -24, 16, VIT[2]); P.hl(-8, -12, 16, VIT[2]);              // stagen
    fyll(P, -11, -46, 11, -42, (X, Y) => (Y === -46 ? VIT[4] : Y === -42 ? VIT[1] : VIT[3]));      // sitsplattan
    fyll(P, -9, -57, 9, -53, (X, Y) => (Y === -57 ? VIT[4] : VIT[2]));                             // ryggstödet
    fyll(P, -6, -54, 6, -48, (X, Y) => tone(RODT, 0.6 - (X + 6) * 0.03 + (Y === -54 ? 0.2 : 0), X, Y));
    P.rect(-3, -52, 7, 2, VIT[4]);                                                                // korset
    P.vl(-1, -54, 6, VIT[4]);
    fyll(P, -14, -34, -11, -16, (X, Y) => tone(RODT, 0.65 - (X + 14) * 0.08 + (Y === -34 ? 0.2 : 0), X, Y));   // räddningsbojen på benet
    P.hl(-14, -31, 4, VIT[4]); P.hl(-14, -20, 4, VIT[4]); P.vl(-10, -38, 5, 0x2a3846);
    kontur(P, 0.6);
  }), x, y);
}
export function ritaStege(ctx, x, y) {
  put(ctx, bild('simstege', 18, 26, 9, 18, (P) => {
    for (const px of [-6, 4]) {
      P.px(px + 1, 3, STAL[3]); P.px(px, 2, STAL[4]); P.px(px + 1, 2, STAL[3]);
      fyll(P, px, -15, px + 1, 1, (X, Y) => (Y < -9 ? (X === px ? VATTEN[6] : VATTEN[4]) : X === px ? STAL[4] : STAL[2]));
      P.px(px, -16, STAL[4]); P.px(px + 1, -16, STAL[3]);
      for (let k = -14; k <= 1; k++) P.px(px + 2, k, k < -9 ? VATTEN[1] : 0x5a6c7c, 0.8);       // skuggan på vattnet/kanten
    }
    for (let k = 0; k < 3; k++) { const yy = -12 + k * 5; P.hl(-4, yy, 8, yy < -9 ? VATTEN[5] : STAL[3]); P.hl(-4, yy + 1, 8, yy < -9 ? VATTEN[2] : STAL[1]); }
  }), x, y);
}
export function ritaBastu(ctx, t, pa) {
  const Bz = SIM.BASTU;
  put(ctx, bild('bastu', Bz.w + 18, Bz.h + 58, 8, Bz.h + 54, (P) => {
    const top = -Bz.h - 20, w = Bz.w;
    markskugga(P, w / 2 + 3, 1, w / 2 + 4, 3);
    // väggen: liggande panel med ljus överkant, ljusare till vänster; hörnstolparna
    fyll(P, 0, top, w - 1, 0, (X, Y) => { const ly = (Y - top) % 4; return tone(TRA, 0.62 - X / w * 0.22 + (ly === 0 ? 0.18 : ly === 3 ? -0.16 : 0) + (hash(X >> 3, (Y - top) >> 2, 12) - 0.5) * 0.06, X, Y); });
    fyll(P, 0, top, 1, 0, (X) => (X === 0 ? TRA[3] : TRA[2])); fyll(P, w - 2, top, w - 1, 0, (X) => (X === w - 1 ? TRA[0] : TRA[1]));
    // taket: utskjutande list
    fyll(P, -3, top - 6, w + 2, top - 1, (X, Y) => (Y === top - 6 ? TRA[4] : Y === top - 1 ? TRA[0] : tone(TRA, 0.7 - (X + 3) / (w + 6) * 0.2, X, Y)));
    P.hl(0, top, w, TRA[0]);
    // glasdörren med karm och handtag
    fyll(P, 5, top + 9, 20, 0, (X, Y) => (X === 5 || Y === top + 9 || X === 20 ? TRA[0] : X === 6 || Y === top + 10 ? TRA[1] : null));
    fyll(P, 7, top + 11, 19, -1, (X, Y) => ((X - 7 + Y - top) % 14 < 2 ? 0xe6f2f8 : tone([0x86a8bc, 0xa2c2d4, 0xbcd6e4], 0.45 + (Y - top - 11) / 60 - (X - 7) * 0.02, X, Y)));
    P.rect(17, top + 26, 2, 4, TRA[4]); P.px(18, top + 29, TRA[1]);
    // fönstret mot aggregatet: glödande stenar
    fyll(P, 24, top + 10, 35, top + 19, (X, Y) => (X === 24 || Y === top + 10 ? TRA[0] : X === 35 || Y === top + 19 ? TRA[3] : Y > top + 15 ? ((X + Y) % 3 ? 0xd8343c : 0xf08a2a) : (X + Y) % 4 === 0 ? 0xffd23f : 0x5a2a18));
    P.rect(28, top + 23, 2, 9, 0xf6f6f0); P.rect(28, top + 29, 2, 3, RODT[2]); P.px(28, top + 22, TRA[0]);   // termometern
    const s = $t('BASTU'), sw = textW(SMALL, s), sx = (w - sw) >> 1;
    fyll(P, sx - 3, top + 1, sx + sw + 2, top + 8, (X, Y) => (Y === top + 1 ? 0xfffbf0 : Y === top + 8 ? 0xc8bca8 : 0xf4ecd8));
    text(P, SMALL, s, sx, top + 3, 0x5a3a20);
    // hinken med skopan bredvid
    fyll(P, -7, -6, -1, 0, (X, Y) => tone(TRA, 0.7 - (X + 7) * 0.06 + (Y === -6 ? 0.2 : 0), X, Y)); P.hl(-7, -4, 7, STAL[3]); P.hl(-7, -1, 7, STAL[2]);
    P.vl(-2, -11, 6, TRA[1]); P.px(-3, -11, TRA[3]);
    kontur(P, 0.6);
  }), Bz.x, Bz.y + Bz.h);
  if (pa) for (let k = 0; k < 6; k++) { const u = (t * 0.4 + k / 6) % 1; ctx.fillStyle = u < 0.5 ? '#eef4f8' : '#d6e2ea'; if (hash(k, Math.floor(t * 3), 5) < u * 0.7) continue; ctx.fillRect(Math.round(Bz.x + 10 + k * 5 + Math.sin(u * 4 + k) * 3), Math.round(Bz.y - 20 - u * 24), 3 + Math.round(u * 3), 2); }
}
export function ritaBubblor(ctx, t) {
  for (let k = 0; k < 14; k++) {
    const u = (t * 0.7 + k / 14) % 1, an = k / 14 * Math.PI * 2;
    const x = BUBBEL.x + Math.cos(an) * BUBBEL.rx * 0.7 * (0.5 + hash(k, 1, 13) * 0.5), y = BUBBEL.y + Math.sin(an) * BUBBEL.ry * 0.7 - u * 4;
    ctx.fillStyle = u < 0.6 ? '#e8f6fc' : '#aedaf4';
    ctx.fillRect(Math.round(x), Math.round(y), u < 0.5 ? 1 : 2, u < 0.5 ? 1 : 2);
  }
}
const LINOR = [1, 2, 3].map((b) => BASSANG.y0 + Math.round((BASSANG.y1 - BASSANG.y0) * b / BASSANG.banor));
export function ritaGlitter(ctx, t) {
  const B = BASSANG;
  ctx.save(); ctx.beginPath(); ctx.rect(B.x0 + 3, B.y0 + 7, B.x1 - B.x0 - 6, B.y1 - B.y0 - 9);
  for (const y of LINOR) ctx.rect(B.x1, y - 1, -(B.x1 - B.x0), 5);                              // (evenodd: inte över linorna)
  ctx.clip('evenodd');
  krusningar(ctx, B.x0 + 3, B.y0 + 7, B.x1 - 3, B.y1 - 2, t, { tat: 520, seed: 2100, dir: 'x' });
  ctx.restore();
}
export function ritaPlask(ctx, x, y, u) {
  ctx.fillStyle = u < 0.5 ? '#e8f6fc' : '#aedaf4';
  for (let k = 0; k < 10; k++) { const an = -Math.PI * (0.15 + k / 10 * 0.7), r = u * 20, px = x + Math.cos(an) * r, py = y + Math.sin(an) * r * 0.8 + u * u * 22; if (u > 0.6 && k % 2) continue; ctx.fillRect(Math.round(px), Math.round(py), 2, 2); }
}
export function ritaKlocka(ctx, min) {
  const h = ((min / 60) % 12) / 12 * Math.PI * 2 - Math.PI / 2, m = ((min % 60) / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.fillStyle = '#22202a';
  for (const [an, L] of [[h, 4], [m, 6]]) for (let r = 0; r <= L; r += 0.5) ctx.fillRect(Math.round(KLOCKA.x + Math.cos(an) * r), Math.round(KLOCKA.y + Math.sin(an) * r), 1, 1);
  ctx.fillStyle = '#d8343c'; ctx.fillRect(KLOCKA.x, KLOCKA.y, 1, 1);
}
export function ritaBank(ctx, x, y) {
  const v = ((x + y) >> 3) & 1;
  put(ctx, bild('simbank' + v, 36, 20, 17, 15, (P) => {
    markskugga(P, 2, 0, 15, 2.5);
    for (const lx of [-11, 9]) fyll(P, lx, -4, lx + 1, 0, (X) => (X === lx ? STAL[3] : STAL[1]));
    fyll(P, -14, -8, 13, -5, (X, Y) => (Y === -8 ? TRA[4] : Y === -5 ? TRA[1] : (X + 14) % 9 === 8 ? TRA[1] : tone(TRA, 0.7 - (X + 14) * 0.008, X, Y)));
    if (v) {                                                                                     // randig handduk över bänken och tofflor på golvet
      fyll(P, -6, -9, 3, -2, (X, Y) => ((X + 6) % 3 === 2 ? 0xf6f6f0 : tone(BLAB, 0.66 - (Y + 9) * 0.05, X, Y)));
      P.hl(-6, -1, 10, BLAB[0]);
      P.rect(6, -1, 3, 2, ROSA[2]); P.rect(10, 0, 3, 2, ROSA[2]); P.px(7, -1, ROSA[4]); P.px(11, 0, ROSA[4]);
    } else {                                                                                     // hopvikt handduk och en vattenflaska
      fyll(P, -10, -12, -2, -9, (X, Y) => (Y === -12 ? GUL[4] : Y === -9 ? GUL[1] : tone(GUL, 0.6, X, Y)));
      P.hl(-10, -10, 9, 0xf6f6f0);
      P.rect(5, -14, 3, 6, BLAB[3]); P.vl(5, -14, 6, BLAB[4]); P.rect(5, -16, 3, 2, 0xf6f6f0);
    }
    kontur(P, 0.6);
  }), x, y);
}
export function ritaKassa(ctx) {
  const K = SIM.KASSA;
  put(ctx, bild('simkassa', K.w + 10, K.h + 36, 4, K.h + 30, (P) => {
    markskugga(P, K.w / 2 + 3, 1, K.w / 2 + 3, 3);
    const ft = -K.h + 2;                                                                       // framsidans överkant
    fyll(P, 0, ft, K.w - 1, 0, (X, Y) => (X % 6 === 5 ? BLAB[1] : tone(BLAB, 0.62 - X / K.w * 0.25 + (X % 6 === 0 ? 0.15 : 0), X, Y)));
    P.hl(0, -1, K.w, BLAB[0]);
    fyll(P, -2, ft - 5, K.w + 1, ft - 1, (X, Y) => (Y === ft - 5 ? 0xfffbf4 : Y === ft - 1 ? VIT[1] : VIT[3]));   // disken
    P.hl(0, ft, K.w, mul(BLAB[1], 0.8));
    // skärmen, ringklockan och handdukstraven
    fyll(P, 5, ft - 16, 18, ft - 7, (X, Y) => (X === 5 || Y === ft - 16 || X === 18 || Y === ft - 7 ? 0x2a2e36 : (Y - ft + 16) % 3 === 0 ? 0x5ac87a : 0x8ae08a));
    P.rect(10, ft - 6, 4, 2, 0x3a3e46);
    P.rect(22, ft - 7, 3, 2, GUL[2]); P.px(23, ft - 8, GUL[4]);
    [[RODT, 0], [GUL, 1], [BLAB, 2], [VIT, 3]].forEach(([pal, k]) => fyll(P, 32, ft - 7 - k * 3, 45, ft - 5 - k * 3, (X, Y) => (Y === ft - 7 - k * 3 ? pal[4] : X === 45 ? pal[1] : pal[3])));
    const s = $t('ENTRÉ'), sw = textW(SMALL, s), sx = (K.w - sw) >> 1;
    fyll(P, sx - 3, ft + 3, sx + sw + 2, ft + 11, (X, Y) => (Y === ft + 3 ? 0xffffff : Y === ft + 11 ? VIT[1] : 0xf4f1ea));
    text(P, SMALL, s, sx, ft + 5, BLAB[1]);
    kontur(P, 0.6);
  }), K.x, K.y + K.h);
}
export { W as SIM_W, H as SIM_H };
