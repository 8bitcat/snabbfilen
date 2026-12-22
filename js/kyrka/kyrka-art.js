// ⛪ SÖDERKYRKAN inifrån och kyrktrappan utanför (Carl 2026-12-21: «Sen kan man gifta sig i kyrkorna … det står en
// präst längst fram … alla i publiken som sitter i stolarna … sen går man ut och då står alla utanför och det kommer
// massa konfetti»). Två bilder på 384×288 som rullar i höjdled med figuren:
//   INNE – koret längst upp (y < 88 är väggen): det stora korfönstret i färgat glas, två smala fönster, orgeln till
//          vänster, psalmtavlan och predikstolen till höger, pelare med girlanger. Altaret med duk, kors, ljus och
//          blommor; blomsterbågen framför; mittgången med röd matta ner till porten; fem bänkrader på var sida med
//          buketter och band på gavlarna mot gången.
//   UTE  – kyrkans port med stenomfattning, rosettfönstret, de öppna dörrarna, girlangen, trappan, grusgången mellan
//          gräsmattorna, rabatter, urnor och vimplar.
// Allt stillastående målas EN gång (paintKyrkaInne/paintKyrkaUte) med ett pixelkorn, tonramper med Bayer-dither och
// ljuset uppifrån vänster. Det som ska y-sorteras mot figurerna (altaret, bågen, bänkarnas ryggstöd, ljusstakarna,
// predikstolen, urnorna) ritas av ritarna längst ner. Scenen: js/scenes/kyrka.js.
import { Pix, SMALL, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { $t } from '../core/i18n.js';

const { tone, fyll } = PENNOR;
const { BLAD, JARN } = FARGER;
const KANT = 0x2a1c1e;                                                    // konturen (aldrig ren svart)
const PUTS = [0x8e7c6a, 0xb4a48c, 0xd4c6ac, 0xeaddc6, 0xf8f0e0];          // varm kalkputs
const STEN = [0x5c5248, 0x7a6e62, 0x988c7e, 0xb2a898, 0xcac0b0];          // golvets kalksten
const MARM = [0x9c9488, 0xbab2a6, 0xd4ccc0, 0xe8e2d8, 0xf6f2ea];          // korets marmor
const TRA = [0x2e1c12, 0x4a2e1c, 0x6c4428, 0x8c5e38, 0xac7e4e];           // mörk ek (bänkarna, orgeln)
const ROD = [0x4e0c14, 0x7a1620, 0xa4222c, 0xc83a3c, 0xe46a5c];           // mattan
const GULD = [0x7a5a10, 0xa88420, 0xd8b030, 0xf4d458, 0xfff0a8];
const TENN = [0x4a5058, 0x70787e, 0x9aa2a8, 0xc4ccd0, 0xeef2f4];          // orgelpiporna
const VITT = [0xa8a090, 0xc8c2b4, 0xe2ddd0, 0xf2eee4, 0xfffaf0];          // duken, blommorna
const ROSA = [0xb84a6a, 0xe07a98, 0xf8a8c0, 0xffd0dc];
const GLAS = [0x2a5ad0, 0xc8342c, 0xf0c030, 0x2a9a5a, 0x8a4ad0, 0x30b8c8, 0xf08a2a, 0xe86aa0];   // glasmålningarnas juvelfärger
const GRAS = [0x2a5a24, 0x3a7a2e, 0x4e963a, 0x6ab44c, 0x8ecc66];
const GRUS = [0x9a8a6c, 0xb4a484, 0xccbe9c, 0xe0d4b4, 0xeee4c8];

export const KY = {
  W: 384, H: 288, WALL_Y: 88,
  KOR_Y: 128,                                   // trappsteget mellan koret och långhuset
  GANG: { x0: 176, x1: 208 },                   // mittgångens matta
  ALTARE: { x: 192, y: 104, w: 60 },            // altaret (foten = framkanten)
  PRAST: { x: 192, y: 118 },
  PAR: [{ x: 179, y: 136 }, { x: 205, y: 136 }],   // där paret ställer sig (värden till vänster)
  BAGE: { x0: 156, x1: 228, y: 130, h: 70 },    // blomsterbågen
  STAKAR: [{ x: 138, y: 124 }, { x: 246, y: 124 }],
  ORGEL: { x0: 30, x1: 108 },
  PREDIK: { x: 344, y: 126 },
  PORT: { x: 192, y: 284 },                     // porten ut (nederkanten)
  RADER: [154, 176, 198, 220, 242],             // bänkradernas y (där man sitter)
  BANK: [{ x0: 40, x1: 166 }, { x0: 218, x1: 344 }],   // bänkblocken (vänster, höger)
};
const { W, H, WALL_Y, KOR_Y, GANG, RADER, BANK } = KY;
// bänkplatserna: nr 0 … 39, närmast gången och längst fram först (värden delar ut dem i den ordningen)
export const PLATSER = (() => {
  const out = [];
  for (let r = 0; r < RADER.length; r++) for (let k = 0; k < 4; k++) for (let s = 0; s < 2; s++) {
    const b = BANK[s], x = s === 0 ? b.x1 - 17 - k * 30 : b.x0 + 17 + k * 30;
    out.push({ x, y: RADER[r], sida: s, rad: r });
  }
  return out;
})();
// var gästerna står på trappan utanför (samma nummer som bänkplatsen): två led längs grusgången
export const UTE = { W: 384, H: 288, PORT: { x: 192, y: 150 }, GANG: { x0: 166, x1: 218 }, MARK_Y: 176 };
export const utePlats = (nr) => {
  const sida = nr % 2, i = nr >> 1, rad = i % 5, led = (i / 5) | 0;
  return { x: sida === 0 ? 150 - led * 20 - (rad % 2) * 4 : 234 + led * 20 + (rad % 2) * 4, y: 192 + rad * 18 + (led % 2) * 6, sida };
};

const sten = (P, x, y, w, h, pal, s = 1) => fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => tone(pal, 0.62 - (X - x) / w * 0.26 + (X === x ? 0.2 : 0) - (X === x + w - 1 ? 0.2 : 0) + (hash(X >> 1, Y >> 2, s) - 0.5) * 0.06, X, Y));
// en blomklase: gröna blad med vita och rosa blommor (girlanger, buketter, bågen)
function blomma(P, x, y, s, stor = false) {
  const c = hash(x, y, s) < 0.55 ? VITT : ROSA, n = c.length;
  P.px(x, y, c[n - 1]); P.px(x + 1, y, c[n - 2]); P.px(x, y + 1, c[n - 2]); P.px(x + 1, y + 1, c[Math.max(0, n - 3)]);
  if (stor) { P.px(x - 1, y, c[n - 2]); P.px(x, y - 1, c[n - 1]); P.px(x + 2, y + 1, c[Math.max(0, n - 3)]); P.px(x + 1, y + 2, c[Math.max(0, n - 3)]); P.px(x, y, GULD[3]); }
}
function lov(P, x, y, s) { const v = hash(x, y, s); P.px(x, y, v < 0.3 ? BLAD[1] : v < 0.7 ? BLAD[2] : BLAD[3]); }
// en girlang som hänger i en båge mellan två punkter
function girlang(P, x0, x1, y, dj, s) {
  for (let x = x0; x <= x1; x++) {
    const t = (x - x0) / (x1 - x0), yy = Math.round(y + Math.sin(t * Math.PI) * dj);
    for (let j = -1; j <= 2; j++) if (hash(x, j, s) > 0.18) lov(P, x, yy + j, s);
    P.px(x, yy + 3, KANT, 0.35);
    if ((x - x0) % 7 === 3) blomma(P, x, yy, s, (x - x0) % 14 === 3);
  }
}
// ett spetsbågigt fönster i färgat glas: blyspröjsar, juvelrutor, ljusare mot mitten, en ljus motivruta
function glasfonster(P, x0, x1, y0, y1, s, motiv = null) {
  const cx = (x0 + x1) / 2, hw = (x1 - x0) / 2, bh = hw * 1.5;
  const inne = (X, Y) => { if (X < x0 || X > x1 || Y > y1 || Y < y0) return false; if (Y >= y0 + bh) return true; const t = (y0 + bh - Y) / bh; return Math.abs(X + 0.5 - cx) <= hw * Math.sqrt(Math.max(0, 1 - t * t)) + 0.2; };
  // stenomfattningen
  fyll(P, x0 - 3, y0 - 3, x1 + 3, y1 + 3, (X, Y) => {
    if (inne(X, Y)) return null;
    let nara = false; for (const [dx, dy] of [[-3, 0], [3, 0], [0, 3], [-2, -2], [2, -2], [0, -3], [-2, 2], [2, 2]]) if (inne(X + dx, Y + dy)) { nara = true; break; }
    return nara ? tone(STEN, X < cx ? 0.86 : 0.5, X, Y) : null;
  });
  fyll(P, x0, y0, x1, y1, (X, Y) => {
    if (!inne(X, Y)) return null;
    const kant = !inne(X - 1, Y) || !inne(X + 1, Y) || !inne(X, Y - 1) || Y === y1;
    if (kant) return KANT;
    // rutnätet lutar: romber av bly
    const u = (X - x0 + (Y - y0)) % 8, v = (X - x0 - (Y - y0) + 400) % 8;
    if (u === 0 || v === 0) return 0x3a3040;
    const cu = ((X - x0 + (Y - y0)) / 8) | 0, cv = ((X - x0 - (Y - y0) + 400) / 8) | 0;
    let c = GLAS[(hash(cu, cv, s) * GLAS.length) | 0];
    const d = Math.hypot((X + 0.5 - cx) / hw, (Y - (y0 + y1) / 2) / ((y1 - y0) / 2));
    c = mix(c, 0xfff4c8, Math.max(0, 0.5 - d * 0.42) + (bayer(X, Y) - 0.5) * 0.08);
    if (u === 1 || v === 1) c = mix(c, 0xffffff, 0.28);          // ljuset i rutans övre kant
    return c;
  });
  P.vl(Math.round(cx), y0 + 2, y1 - y0 - 2, 0x3a3040);
  if (motiv === 'hjarta') {                                       // korfönstrets mitt: ett hjärta i guld och rött i en ljus rundel
    const my = Math.round((y0 + y1) / 2 + 2), mx = Math.round(cx);
    fyll(P, mx - 10, my - 10, mx + 10, my + 10, (X, Y) => { const d = Math.hypot(X + 0.5 - mx - 0.5, Y + 0.5 - my); return d > 10 ? null : d > 8.6 ? 0x3a3040 : d > 7.4 ? tone(GULD, 0.8 - (X - mx) * 0.03, X, Y) : mix(0xfff8dc, 0xa8d8f8, d / 9); });
    const HJ = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
    HJ.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') P.px(mx - 3 + i, my - 3 + j, j === 0 || (i < 3 && j < 3) ? ROD[4] : i > 4 || j > 3 ? ROD[2] : ROD[3]); });
    P.px(mx - 2, my - 2, 0xffffff);
  }
}
// en pelare: rund stenkolonn med kapitäl och bas, ljus från vänster
function pelare(P, x, y0, y1, w = 9) {
  fyll(P, x, y0, x + w - 1, y1, (X, Y) => tone(STEN, 0.9 - (X - x) / (w - 1) * 0.62 + (hash(X, Y >> 3, 5) - 0.5) * 0.05, X, Y));
  P.vl(x - 1, y0, y1 - y0 + 1, KANT, 0.5); P.vl(x + w, y0, y1 - y0 + 1, KANT, 0.35);
  for (const yy of [y0 + 30, y1 - 8]) fyll(P, x - 2, yy, x + w + 1, yy + (yy === y0 + 30 ? 4 : 7), (X, Y) => tone(STEN, 0.95 - (X - x + 2) / (w + 3) * 0.6 - (Y - yy) * 0.04, X, Y));
  P.hl(x - 2, y0 + 30, w + 4, STEN[4]); P.hl(x - 2, y0 + 35, w + 4, KANT, 0.4); P.hl(x - 2, y1 - 8, w + 4, STEN[4]);
}

// ============================================================ INNE
let INNEc = null;
export function paintKyrkaInne() {
  if (INNEc) return INNEc;
  const P = new Pix(W, H);
  // ---- väggen: kalkputs, mörkare mot taket och i valvens hörn ----
  for (let y = 0; y < WALL_Y; y++) for (let x = 0; x < W; x++) P.px(x, y, tone(PUTS, 0.7 - Math.max(0, 14 - y) * 0.02 - (x / W) * 0.1 + (hash(x >> 3, y >> 3, 3) - 0.5) * 0.07, x, y));
  // valvbågarna: tre travéer (orgeln · koret · predikstolen) med ribbor i sten
  const TRAV = [[18, 122], [130, 254], [262, 366]];
  for (const [a, b] of TRAV) {
    const cx = (a + b) / 2, hw = (b - a) / 2;
    for (let x = a; x <= b; x++) {
      const t = Math.abs(x + 0.5 - cx) / hw, yy = Math.round(2 + 24 * (1 - Math.sqrt(Math.max(0, 1 - t * t))) * 0.9);
      for (let y = 0; y < yy; y++) P.px(x, y, tone(PUTS, 0.3 + y * 0.01 + (bayer(x, y) - 0.5) * 0.1, x, y));
      P.px(x, yy, STEN[4]); P.px(x, yy + 1, STEN[2]); P.px(x, yy + 2, KANT, 0.3);
    }
  }
  // bröstpanelen i ek nertill på väggen
  fyll(P, 0, 68, W - 1, WALL_Y - 1, (X, Y) => tone(TRA, 0.58 - (Y - 68) * 0.012 + (((X + 6) % 24) < 1 ? -0.3 : ((X + 6) % 24) === 1 ? 0.2 : 0) + (hash(X >> 1, Y >> 3, 8) - 0.5) * 0.08, X, Y));
  P.hl(0, 67, W, TRA[4]); P.hl(0, 68, W, TRA[3]); P.hl(0, 69, W, KANT, 0.4);
  for (let x = 4; x < W; x += 24) { P.box(x + 3, 73, 15, 10, TRA[1]); P.hl(x + 4, 82, 13, TRA[4], 0.6); P.vl(x + 17, 74, 8, TRA[4], 0.5); }
  P.hl(0, WALL_Y - 2, W, TRA[1]); P.hl(0, WALL_Y - 1, W, KANT);
  // ---- korfönstren ----
  glasfonster(P, 170, 213, 8, 62, 11, 'hjarta');
  glasfonster(P, 144, 158, 20, 60, 12);
  glasfonster(P, 225, 239, 20, 60, 13);
  glasfonster(P, 296, 316, 14, 60, 14);
  // ---- orgeln (vänstra travén): ekskåp med krön, tennpipor i W-form, spelbordet ----
  const O0 = KY.ORGEL.x0, O1 = KY.ORGEL.x1, ow = O1 - O0;
  fyll(P, O0, 14, O1, WALL_Y - 3, (X, Y) => tone(TRA, 0.5 - (X - O0) / ow * 0.22 + (X === O0 ? 0.3 : 0) + (hash(X >> 1, Y >> 2, 9) - 0.5) * 0.08, X, Y));
  P.box(O0 - 1, 13, ow + 3, WALL_Y - 15, KANT);
  fyll(P, O0 - 3, 9, O1 + 3, 14, (X, Y) => tone(TRA, 0.82 - (Y - 9) * 0.1 - (X - O0) / ow * 0.2, X, Y)); P.hl(O0 - 3, 9, ow + 7, TRA[4]); P.hl(O0 - 3, 15, ow + 7, KANT, 0.5);
  for (let i = 0; i < 3; i++) { const gx = O0 + 12 + i * 27; P.rect(gx - 1, 5, 3, 4, GULD[2]); P.px(gx, 3, GULD[4]); P.px(gx, 4, GULD[3]); }   // krönens guldknoppar
  P.rect(O0 + 3, 18, ow - 5, 46, 0x1c1210);                                                                                       // pipverkets mörka nisch
  for (let i = 0; i < 17; i++) {
    const px0 = O0 + 5 + i * 4, m = Math.abs(i - 8), hh = 18 + Math.round(Math.abs(Math.sin(i * 0.78)) * 16) + (m > 6 ? 8 : 0), top = 62 - hh;
    fyll(P, px0, top, px0 + 2, 62, (X, Y) => (X === px0 ? TENN[4] : X === px0 + 1 ? TENN[3] : TENN[1]));
    P.px(px0, top, TENN[4]); P.px(px0 + 1, top, TENN[2]); P.px(px0 + 2, top, TENN[0]);
    P.hl(px0, 56, 3, TENN[0]); P.px(px0 + 1, 57, KANT);                                                                           // labiet
  }
  fyll(P, O0 + 3, 16, O1 - 3, 19, (X, Y) => ((X - O0) % 6 < 3 ? tone(GULD, 0.75 - (Y - 16) * 0.15, X, Y) : tone(TRA, 0.7, X, Y)));   // slöjbrädan i guld
  fyll(P, O0 + 16, 66, O1 - 16, 76, (X, Y) => tone(TRA, 0.78 - (Y - 66) * 0.05, X, Y)); P.box(O0 + 15, 65, ow - 31, 13, KANT);   // spelbordet
  for (let x = O0 + 18; x < O1 - 18; x++) { P.px(x, 68, (x - O0) % 4 === 3 ? KANT : 0xf8f4ea); P.px(x, 69, (x - O0) % 4 === 3 ? KANT : 0xdcd6c8); P.px(x, 72, (x - O0) % 4 === 1 ? 0xf8f4ea : 0x2a2428); }
  P.rect(O0 + 30, 60, 18, 5, 0xf4eedc); P.vl(O0 + 39, 60, 5, 0xb8b0a0); for (let k = 0; k < 3; k++) { P.hl(O0 + 32, 61 + k, 5, 0x6a645c, 0.7); P.hl(O0 + 41, 61 + k, 5, 0x6a645c, 0.7); }   // notboken
  // ---- psalmtavlan (högra travén) ----
  P.rect(270, 26, 20, 30, TRA[1]); P.box(269, 25, 22, 32, KANT); P.rect(271, 27, 18, 28, 0x1e1a1c); P.hl(270, 26, 20, TRA[4]);
  P.rect(276, 21, 8, 5, GULD[2]); P.px(279, 19, GULD[4]); P.px(280, 20, GULD[3]);
  ['12', '201', '85'].forEach((s, i) => text(P, SMALL, s, 280 - (textW(SMALL, s) >> 1), 30 + i * 8, GULD[3]));
  // ---- pelarna och girlangerna ----
  for (const x of [8, 120, 255, 367]) pelare(P, x, 0, WALL_Y - 1);
  girlang(P, 18, 119, 30, 7, 21); girlang(P, 130, 254, 4, 5, 22); girlang(P, 265, 366, 30, 7, 23);
  for (const x of [12, 124, 259, 371]) { for (let k = 0; k < 9; k++) { blomma(P, x - 3 + ((k * 5) % 7), 26 + k, 30 + k, k % 3 === 0); lov(P, x - 4 + ((k * 3) % 9), 27 + k, 31); } P.vl(x - 1, 36, 9, 0xf8e8f0); P.vl(x + 2, 36, 12, 0xf0a8c0); P.px(x - 1, 45, 0xf8e8f0, 0.6); }   // buketter med band på pelarna

  // ---- golvet: koret i marmorrutor, långhuset i kalksten ----
  // Platta toner per platta/ruta (ingen dither): fog, ljus kant uppe/vänster, skuggkant nere/höger, en liten glans
  // i plattans övre hörn, enstaka sprickor och ett slitet, blankare stråk där ljuset från porten och koret faller.
  const MLJ = MARM[3], MMO = mix(MARM[1], MARM[2], 0.6), MFOG = mix(MARM[1], MARM[0], 0.35);
  for (let y = WALL_Y; y < KOR_Y; y++) for (let x = 0; x < W; x++) {
    const dy = y - WALL_Y, A = x + dy * 2, B = x - dy * 2 + 800, u = A >> 4, v = B >> 4, a = A & 15, b = B & 15, ljus = (u + v) & 1;
    let c = ljus ? MLJ : MMO;
    if (a === 0 || b === 0) c = MFOG;
    else if (a === 1 || b === 15) c = mix(c, MARM[4], ljus ? 0.7 : 0.4);                                                         // ljus kant mot ljuset
    else if (a === 15 || b === 1) c = mix(c, MARM[1], 0.45);                                                                      // skuggkant
    else if (ljus && hash(u, v, 4) < 0.45 && Math.abs(((a + b * 2 + ((hash(u, v, 5) * 12) | 0)) % 17) - 8) === 0) c = mix(c, MARM[1], 0.3);   // tunn ådring
    if (x > 142 && x < 242 && dy > 6 && dy < 30 && Math.abs(x - 192 + (dy - 18) * 0.4) < (dy < 12 || dy > 24 ? 22 : 34)) c = mix(c, MARM[4], 0.28);   // blank spegling av korfönstret
    P.px(x, y, dy < 4 ? mix(c, MARM[0], (4 - dy) * 0.12) : c);
  }
  P.hl(0, KOR_Y, W, MARM[4]); P.hl(0, KOR_Y + 1, W, MARM[1]); P.hl(0, KOR_Y + 2, W, STEN[0]); P.hl(0, KOR_Y + 3, W, KANT, 0.28);   // trappsteget
  const Y0 = KOR_Y + 3, SFOG = mix(STEN[0], KANT, 0.25), BAS = [mix(STEN[2], STEN[3], 0.12), mix(STEN[2], STEN[3], 0.42), mix(STEN[2], STEN[3], 0.7)];
  for (let y = Y0; y < H; y++) for (let x = 0; x < W; x++) {
    const r = ((y - Y0) / 12) | 0, ly = (y - Y0) % 12, xo = x + (r & 1) * 10, rx = (xo / 20) | 0, lx = xo % 20;
    if (ly === 0 || lx === 0) { P.px(x, y, SFOG); continue; }
    const hv = hash(rx, r, 6);
    let c = BAS[hv < 0.3 ? 0 : hv < 0.72 ? 1 : 2];
    const d = Math.hypot((x - 192) / 170, (y - H) / 110);                                                                          // portens ljus och gångens slitna glans
    if (d < 0.55) c = mix(c, STEN[4], 0.22); else if (d < 0.85) c = mix(c, STEN[4], 0.1);
    if (ly === 1) c = mix(c, STEN[4], 0.5);
    else if (lx === 1) c = mix(c, STEN[4], 0.3);
    else if (ly === 11) c = mix(c, STEN[1], 0.55);
    else if (lx === 19) c = mix(c, STEN[1], 0.4);
    else if (ly === 2 && lx > 2 && lx < 6 && hv > 0.5) c = mix(c, STEN[4], 0.45);                                                   // glansen i hörnet
    else if (hash(rx, r, 9) < 0.13) {                                                                                              // en spricka i var åttonde platta
      const s0 = 5 + ((hash(rx, r, 10) * 9) | 0), cx = s0 + (((ly - 2) * 0.8) | 0) + (hash(rx * 7 + ly, r, 11) > 0.7 ? 1 : 0);
      if (ly >= 2 && ly <= 8 && lx === cx) c = mix(c, STEN[0], 0.55); else if (ly >= 2 && ly <= 8 && lx === cx + 1) c = mix(c, STEN[4], 0.25);
    }
    P.px(x, y, c);
  }
  // sidoväggarnas skugga över golvets kanter
  for (let i = 0; i < 8; i++) { P.darken(i, WALL_Y, 1, H - WALL_Y, 0.62 + i * 0.045); P.darken(W - 1 - i, WALL_Y, 1, H - WALL_Y, 0.7 + i * 0.036); }
  for (let i = 0; i < 5; i++) P.darken(0, WALL_Y + i, W, 1, 0.74 + i * 0.05);                                                      // väggens skugga på korgolvet
  // glasmålningarnas färgade ljus på korgolvet
  for (const [lx, c] of [[150, 0x4a8af0], [166, 0xf0c030], [190, 0xe84a5a], [214, 0x3ab87a], [232, 0x8a5ae0]]) for (let j = 0; j < 14; j++) for (let i = 1; i < 12; i++) { const X = lx + i + j, Y = WALL_Y + 8 + j; P.px(X, Y, c, Math.abs(i - 6) < 3 ? 0.2 : 0.1); }   // platta ljusfläckar
  // ---- mattan: korets matta och löparen ner till porten ----
  const matta = (x0, y0, x1, y1) => fyll(P, x0, y0, x1, y1, (X, Y) => {
    const e = Math.min(X - x0, x1 - X, Y - y0, y1 - Y);
    if (e === 0) return ROD[0]; if (e === 1 || e === 3) return tone(GULD, 0.62, X, Y); if (e === 2) return ROD[1];
    const ruta = ((X + Y) % 10 === 0 || (X - Y + 400) % 10 === 0);
    return tone(ROD, 0.56 + (ruta ? -0.16 : 0) - (X - x0) / (x1 - x0) * 0.12 + (hash(X >> 1, Y >> 1, 12) - 0.5) * 0.08, X, Y);
  });
  matta(150, 108, 234, KOR_Y - 2);
  matta(GANG.x0, KOR_Y - 3, GANG.x1, H + 4);
  fyll(P, GANG.x0 + 4, KOR_Y - 3, GANG.x1 - 4, KOR_Y - 1, (X, Y) => tone(ROD, 0.56, X, Y));                                          // (löparen går ihop med korets matta)
  P.darken(GANG.x0, KOR_Y, GANG.x1 - GANG.x0 + 1, 2, 0.74);                                                                         // mattan viker sig över trappsteget
  P.darken(GANG.x1 + 1, KOR_Y + 4, 2, H, 0.8); P.darken(235, 110, 2, KOR_Y - 112, 0.8);                                             // mattans skugga
  // spridda rosenblad på löparen
  for (let k = 0; k < 46; k++) { const X = GANG.x0 + 4 + ((hash(k, 1, 40) * (GANG.x1 - GANG.x0 - 8)) | 0), Y = KOR_Y + 6 + ((hash(k, 2, 40) * (H - KOR_Y - 10)) | 0); P.px(X, Y, hash(k, 3, 40) < 0.5 ? 0xfff0f4 : 0xf8a8c0); if (hash(k, 4, 40) < 0.4) P.px(X + 1, Y, 0xf8c8d8); }
  // ---- bänkarnas sitsar (ryggstöden ritas av ritaBank framför dem som sitter) ----
  for (const b of BANK) for (const ry of RADER) {
    fyll(P, b.x0, ry - 9, b.x1, ry - 2, (X, Y) => tone(TRA, 0.74 - (Y - ry + 9) * 0.035 - (X - b.x0) / (b.x1 - b.x0) * 0.12 + (hash(X >> 3, ry, 13) - 0.5) * 0.06, X, Y));
    P.hl(b.x0, ry - 10, b.x1 - b.x0 + 1, TRA[4]); P.hl(b.x0, ry - 11, b.x1 - b.x0 + 1, KANT, 0.45);
    for (let i = 0; i < 4; i++) P.darken(b.x0 + 2, ry + 6 + i, b.x1 - b.x0, 1, 0.72 + i * 0.07);                                   // bänkens skugga på golvet
  }
  // porten: tröskel och dagsljuset som faller in nerifrån
  for (let i = 0; i < 14; i++) { const hw = Math.round(45 - i * 3.2); P.hl(192 - hw, H - 1 - i, hw * 2 + 1, 0xfff4d0, i < 4 ? 0.2 : i < 9 ? 0.13 : 0.07); }   // i platta steg
  INNEc = P.flush();
  return INNEc;
}

// ---------- golvsakerna inne (ritas varje bildruta ur cachade bilder, origo = foten) ----------
const S = new Map();
function bild(key, w, h, ax, ay, fn) { if (S.has(key)) return S.get(key); const P = new Pix(w, h, -ax, -ay); fn(P); const s = { img: P.flush(), ax, ay }; S.set(key, s); return s; }
const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
const skugga = (ctx, x, y, w) => { ctx.fillStyle = 'rgba(30,16,24,.26)'; ctx.fillRect(Math.round(x - w / 2), Math.round(y) - 1, Math.round(w), 3); ctx.fillRect(Math.round(x - w / 2) + 2, Math.round(y) + 2, Math.round(w) - 4, 1); };
// lågan: tre pixlar som fladdrar
export function ritaLaga(ctx, x, y, t, s = 0) {
  const f = Math.floor(t * 7 + s * 1.7) % 3;
  ctx.fillStyle = '#f08a2a'; ctx.fillRect(x, y - 2, 1, 2);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + (f === 1 ? 1 : 0), y - 3 - (f === 2 ? 1 : 0), 1, 2);
  ctx.fillStyle = '#fff8dc'; ctx.fillRect(x, y - 2, 1, 1);
}
// altaret: stenbord med vit duk, rött antependium med guldkors, altarkorset, två ljusstakar och blomvaser
export function ritaAltare(ctx, t) {
  const A = KY.ALTARE;
  skugga(ctx, A.x, A.y, A.w + 6);
  put(ctx, bild('altare', A.w + 12, 52, (A.w >> 1) + 6, 50, (P) => {
    const hw = A.w >> 1;
    fyll(P, -hw, -18, hw, 0, (X, Y) => tone(MARM, 0.7 - (X + hw) / A.w * 0.3 - (Y > -3 ? 0.14 : 0), X, Y));                      // bordet
    P.box(-hw - 1, -19, A.w + 3, 20, KANT);
    fyll(P, -hw - 2, -22, hw + 2, -15, (X, Y) => tone(VITT, 0.9 - (X + hw) / A.w * 0.22 - (Y > -18 ? 0.1 : 0), X, Y));            // duken
    for (let X = -hw - 2; X <= hw + 2; X++) { const ner = (X + 60) % 4 < 2 ? 0 : -1; P.px(X, -14 + ner, VITT[3]); P.px(X, -13 + ner, (X + 60) % 4 === 0 ? VITT[1] : VITT[2]); }   // spetskanten
    P.hl(-hw - 2, -23, A.w + 5, KANT, 0.6); P.vl(-hw - 3, -22, 9, KANT, 0.6); P.vl(hw + 3, -22, 9, KANT, 0.6);
    fyll(P, -9, -15, 9, -1, (X, Y) => tone(ROD, 0.62 - (X + 9) * 0.014, X, Y)); P.box(-10, -16, 21, 16, GULD[1]);               // antependiet
    P.vl(0, -13, 10, GULD[3]); P.hl(-3, -10, 7, GULD[3]); P.px(0, -13, GULD[4]); P.vl(1, -12, 9, GULD[1], 0.6);
    P.vl(0, -38, 16, GULD[3]); P.vl(1, -38, 16, GULD[1]); P.hl(-4, -33, 10, GULD[3]); P.hl(-4, -32, 10, GULD[1]); P.px(0, -39, GULD[4]); P.rect(-2, -24, 6, 2, GULD[2]);   // altarkorset
    for (const sx of [-16, 16]) { P.rect(sx - 2, -24, 5, 2, GULD[2]); P.vl(sx, -29, 5, GULD[3]); P.vl(sx + 1, -29, 5, GULD[1]); P.rect(sx - 1, -37, 3, 8, 0xfff8ec); P.vl(sx + 1, -37, 8, 0xe0d8c8); P.px(sx, -38, KANT); }   // ljusstakarna
    for (const sx of [-26, 26]) {                                                                                                // blomvaserna
      fyll(P, sx - 2, -27, sx + 2, -22, (X, Y) => tone(GULD, 0.7 - (X - sx + 2) * 0.1, X, Y)); P.px(sx - 2, -27, GULD[4]);
      for (let k = 0; k < 16; k++) { const a = -Math.PI / 2 + (hash(k, sx, 50) - 0.5) * 2.2, r = 3 + hash(k, sx, 51) * 7, X = Math.round(sx + Math.cos(a) * r), Y = Math.round(-28 + Math.sin(a) * r); lov(P, X, Y + 1, 52); lov(P, X + 1, Y + 2, 52); if (k % 2 === 0) blomma(P, X, Y, 53 + k, k % 4 === 0); }
    }
  }), A.x, A.y);
  ritaLaga(ctx, A.x - 16, A.y - 38, t, 1); ritaLaga(ctx, A.x + 16, A.y - 38, t, 2);
}
// golvljusstakarna i koret: smidesstake med tre ljus
export function ritaStake(ctx, x, y, t, s = 0) {
  skugga(ctx, x, y, 12);
  put(ctx, bild('stake', 20, 50, 10, 48, (P) => {
    P.vl(0, -36, 34, JARN[3]); P.vl(1, -36, 34, JARN[1]); P.hl(-4, -1, 10, JARN[2]); P.hl(-3, -2, 8, JARN[3]); P.hl(-5, 0, 12, JARN[1]);
    P.hl(-6, -34, 14, JARN[3]); P.hl(-6, -33, 14, JARN[1]); P.px(0, -20, GULD[3]); P.px(1, -20, GULD[1]); P.px(0, -21, GULD[4]);
    for (const dx of [-6, 0, 6]) { const up = dx === 0 ? 3 : 0; P.rect(dx - 1, -36 - up, 4, 2, GULD[2]); P.rect(dx, -43 - up, 2, 7, 0xfff8ec); P.vl(dx + 1, -43 - up, 7, 0xe0d8c8); P.px(dx, -44 - up, KANT); }
  }), x, y);
  ritaLaga(ctx, x - 6, y - 44, t, s); ritaLaga(ctx, x, y - 47, t, s + 1); ritaLaga(ctx, x + 6, y - 44, t, s + 2);
}
// blomsterbågen framför altaret: två stolpar och en båge, tätt med löv, vita och rosa blommor, band som hänger
export function ritaBage(ctx) {
  const B = KY.BAGE, w = B.x1 - B.x0, cx = (B.x0 + B.x1) / 2;
  skugga(ctx, B.x0 + 2, B.y, 10); skugga(ctx, B.x1 - 2, B.y, 10);
  put(ctx, bild('bage', w + 24, B.h + 14, 12, B.h + 10, (P) => {
    const hw = w / 2, bh = 30, topp = -B.h;
    const mitt = (X) => { const t = Math.abs(X - hw) / hw; return topp + bh * (1 - Math.sqrt(Math.max(0, 1 - t * t))); };
    // stommen
    for (let Y = topp + bh; Y <= 0; Y++) for (const sx of [0, w]) { P.px(sx, Y, 0xf4ecd8); P.px(sx + 1, Y, 0xc8bca4); }
    for (let X = 0; X <= w; X++) { const Y = Math.round(mitt(X)); P.px(X, Y + 2, 0xc8bca4); }
    // lövverket
    const klase = (X, Y, r, s) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d > r + 0.3 || hash(X + i, Y + j, s) < 0.16) continue; P.px(X + i, Y + j, tone(BLAD, 0.6 - i * 0.07 - j * 0.08 + (hash(X + i, Y + j, s + 1) - 0.5) * 0.3, X + i, Y + j)); } };
    for (let X = 0; X <= w; X += 2) klase(X, Math.round(mitt(X)) + 1, 3 + (hash(X, 0, 60) > 0.6 ? 1 : 0), 61);
    for (let Y = topp + bh; Y <= -2; Y += 2) { klase(0, Y, 2 + (hash(Y, 1, 62) > 0.5 ? 1 : 0), 63); klase(w, Y, 2 + (hash(Y, 2, 62) > 0.5 ? 1 : 0), 64); }
    // konturen: mörk kant där lövverket slutar (nedåt och till höger)
    const img = P;
    for (let Y = topp - 6; Y <= 2; Y++) for (let X = -8; X <= w + 8; X++) { const a = img.d[((Y + B.h + 10) * img.w + X + 12) * 4 + 3]; if (a) continue; const g = (dx, dy) => img.d[((Y + dy + B.h + 10) * img.w + X + dx + 12) * 4 + 3] > 200; if (g(-1, 0) || g(0, -1)) P.px(X, Y, KANT, 0.55); }
    // blommorna
    for (let X = 1; X <= w; X += 4) blomma(P, X + ((hash(X, 3, 65) * 3) | 0) - 1, Math.round(mitt(X)) + ((hash(X, 4, 65) * 5) | 0) - 2, 66 + X, hash(X, 5, 65) > 0.45);
    for (let Y = topp + bh + 2; Y <= -3; Y += 5) { blomma(P, -2 + ((hash(Y, 6, 65) * 4) | 0), Y, 67 + Y, hash(Y, 7, 65) > 0.5); blomma(P, w - 2 + ((hash(Y, 8, 65) * 4) | 0), Y + 2, 68 + Y, hash(Y, 9, 65) > 0.5); }
    // rosetten och banden mitt på bågen
    const my = Math.round(mitt(hw)) + 4;
    for (const s of [-1, 1]) { for (let k = 0; k < 14; k++) { const X = Math.round(hw + s * (2 + k * 0.5 + Math.sin(k * 0.6) * 1.5)), Y = my + k; P.px(X, Y, k % 5 === 4 ? 0xe890b0 : 0xffd8e4); P.px(X + s, Y, 0xf0a8c0); } P.rect(Math.round(hw) + (s < 0 ? -5 : 1), my - 2, 4, 3, 0xffd8e4); P.px(Math.round(hw) + (s < 0 ? -5 : 4), my - 2, 0xf0a8c0); }
    P.rect(Math.round(hw) - 1, my - 2, 2, 3, 0xf0a8c0);
    void cx;
  }), B.x0, B.y);
}
// predikstolen: sexkantig korg i ek med guldlist på en fot, bibeln uppslagen på kanten
export function ritaPredikstol(ctx) {
  const p = KY.PREDIK;
  skugga(ctx, p.x, p.y, 26);
  put(ctx, bild('predik', 36, 50, 18, 48, (P) => {
    fyll(P, -4, -12, 4, 0, (X, Y) => tone(TRA, 0.6 - (X + 4) * 0.06, X, Y)); P.hl(-7, 0, 15, TRA[1]); P.hl(-6, -1, 13, TRA[3]);
    fyll(P, -13, -36, 13, -12, (X, Y) => { const f = X < -5 ? 0.82 : X < 5 ? 0.62 : 0.4; return tone(TRA, f - (Y + 36) * 0.006 + (hash(X >> 1, Y >> 3, 70) - 0.5) * 0.07, X, Y); });
    P.vl(-5, -36, 24, TRA[1]); P.vl(5, -36, 24, TRA[0]); P.box(-14, -37, 29, 26, KANT);
    P.hl(-13, -36, 27, TRA[4]); P.hl(-13, -33, 27, GULD[2]); P.hl(-13, -14, 27, GULD[1]);
    for (const [bx, f] of [[-11, 0.2], [-3, 0], [7, -0.2]]) { P.box(bx, -30, 5, 13, TRA[1]); P.vl(bx + 2, -27, 7, mix(GULD[2], TRA[2], 0.3 - f)); P.hl(bx + 1, -25, 3, mix(GULD[2], TRA[2], 0.3 - f)); }
    P.rect(-6, -40, 12, 3, 0xf4eedc); P.vl(0, -40, 3, 0xb8b0a0); P.hl(-6, -37, 12, ROD[2]);
  }), p.x, p.y);
}
// en bänkrads ryggstöd (ritas FRAMFÖR dem som sitter i raden): ekpanel med överliggare, gavlar, och mot gången
// en bukett med band. sida 0 = vänstra blocket (gången till höger), 1 = högra.
export function ritaBank(ctx, sida, ry) {
  const b = BANK[sida], w = b.x1 - b.x0 + 1;
  put(ctx, bild('bank' + sida, w + 16, 34, 8, 24, (P) => {
    fyll(P, 0, -13, w - 1, 4, (X, Y) => tone(TRA, 0.56 - (X / w) * 0.16 - (Y > 1 ? 0.14 : 0) + ((X % 21) === 20 ? -0.2 : (X % 21) === 0 ? 0.14 : 0) + (hash(X >> 1, Y >> 2, 80) - 0.5) * 0.07, X, Y));
    P.hl(-1, -15, w + 2, TRA[4]); P.hl(-1, -14, w + 2, TRA[3]); P.hl(0, -12, w, KANT, 0.3);                                      // överliggaren
    for (let X = 4; X < w - 8; X += 21) { P.box(X, -9, 14, 10, TRA[1]); P.hl(X + 1, 0, 12, TRA[4], 0.5); P.vl(X + 13, -8, 8, TRA[4], 0.4); }
    P.hl(-1, 5, w + 2, KANT); P.vl(-2, -15, 21, KANT); P.vl(w + 1, -15, 21, KANT); P.hl(-1, -16, w + 2, KANT, 0.7);
    for (const gx of [-2, w - 3]) {                                                                                              // gavlarna
      fyll(P, gx, -19, gx + 4, 5, (X, Y) => tone(TRA, X === gx ? 0.9 : X === gx + 4 ? 0.3 : 0.66 - (Y + 19) * 0.008, X, Y));
      P.hl(gx + 1, -21, 3, TRA[4]); P.hl(gx, -20, 5, TRA[3]); P.box(gx - 1, -21, 7, 27, KANT); P.erase(gx - 1, -21, 1, 1); P.erase(gx + 5, -21, 1, 1);
    }
    // buketten med band på gaveln mot gången
    const ax = sida === 0 ? w : -1;
    for (let k = 0; k < 12; k++) { const X = ax - 3 + ((hash(k, sida, 81) * 7) | 0), Y = -20 + ((hash(k, sida, 82) * 6) | 0); lov(P, X, Y + 1, 83); if (k % 2 === 0) blomma(P, X, Y, 84 + k + sida, k % 4 === 0); }
    for (let k = 0; k < 9; k++) { P.px(ax - 1, -14 + k, k % 4 === 3 ? 0xe890b0 : 0xffd8e4); P.px(ax + 1, -14 + k, 0xf0a8c0); } P.px(ax - 2, -5, 0xffd8e4); P.px(ax + 2, -5, 0xf0a8c0);
  }), b.x0, ry);
}

// ============================================================ UTE
let UTEc = null;
export function paintKyrkaUte() {
  if (UTEc) return UTEc;
  const P = new Pix(UTE.W, UTE.H);
  const BAS = 150, cx = 192;
  // ---- fasaden: vit kalkputs med en sockel i sten ----
  for (let y = 0; y < BAS; y++) for (let x = 0; x < W; x++) P.px(x, y, tone(PUTS, 0.84 - (x / W) * 0.12 - Math.max(0, y - 110) * 0.003 + (hash(x >> 3, y >> 3, 90) - 0.5) * 0.06 + (hash(x >> 1, y >> 1, 91) > 0.97 ? -0.12 : 0), x, y));
  fyll(P, 0, BAS - 18, W - 1, BAS - 1, (X, Y) => { const ry = ((Y - BAS + 18) / 6) | 0, xo = X + (ry & 1) * 9, fog = (Y - BAS + 18) % 6 === 0 || xo % 18 === 0; return fog ? tone(STEN, 0.3, X, Y) : tone(STEN, 0.62 + (hash((xo / 18) | 0, ry, 92) - 0.5) * 0.24 + ((Y - BAS + 18) % 6 === 1 ? 0.12 : 0), X, Y); });
  P.hl(0, BAS - 19, W, STEN[4]); P.hl(0, BAS - 20, W, KANT, 0.3);
  // hörnkedjorna (lisener) vid portens sidor
  for (const lx of [118, 258]) { fyll(P, lx, 0, lx + 7, BAS - 19, (X, Y) => tone(STEN, 0.9 - (X - lx) * 0.07 - (((Y >> 3) & 1) ? 0.1 : 0), X, Y)); P.vl(lx + 8, 0, BAS - 19, KANT, 0.3); }
  // ---- sidofönstren: höga rundbågiga med blyspröjs ----
  glasfonster(P, 50, 76, 34, 112, 93); glasfonster(P, 308, 334, 34, 112, 94);
  for (const fx of [48, 306]) { fyll(P, fx - 2, 116, fx + 32, 119, (X, Y) => tone(STEN, 0.86 - (Y - 116) * 0.14, X, Y)); P.hl(fx - 2, 120, 35, KANT, 0.35); }   // fönsterbänkarna
  // ---- rosettfönstret över porten ----
  fyll(P, cx - 19, 1, cx + 19, 37, (X, Y) => {
    const dx = X + 0.5 - cx, dy = Y + 0.5 - 19, d = Math.hypot(dx, dy);
    if (d > 18.5) return null; if (d > 17.3) return KANT; if (d > 14) return tone(STEN, 0.8 - (dx + dy) * 0.02, X, Y); if (d > 13) return KANT;
    const a = Math.atan2(dy, dx), k = Math.floor((a + Math.PI) / (Math.PI / 4)), eker = Math.abs(((a + Math.PI) % (Math.PI / 4)) - Math.PI / 8) > Math.PI / 8 - 0.09;
    if (d < 3.2) return tone(GULD, 0.8 - (dx + dy) * 0.06, X, Y);
    if (eker || Math.abs(d - 8) < 0.6) return 0x3a3040;
    return mix(GLAS[(k + (d > 8 ? 3 : 0)) % GLAS.length], 0xfff4c8, 0.22 - (dx + dy) * 0.012);
  });
  // ---- porten: stenomfattning i tre språng, de öppna dörrbladen, kyrkans varma inre ----
  const px0 = 164, px1 = 220, ptop = 52, hw = (px1 - px0) / 2;
  const iPort = (X, Y, ut = 0) => { if (Y >= BAS) return false; if (Y >= ptop + hw) return X >= px0 - ut && X <= px1 + ut; const t = (ptop + hw - Y) / (hw + ut); return t <= 1 && Math.abs(X + 0.5 - cx) <= (hw + ut) * Math.sqrt(Math.max(0, 1 - t * t)); };
  fyll(P, px0 - 14, ptop - 14, px1 + 14, BAS - 1, (X, Y) => {
    if (iPort(X, Y)) return null;
    for (let u = 4; u <= 12; u += 4) if (iPort(X, Y, u)) return !iPort(X, Y, u - 1) ? tone(STEN, X < cx ? 0.5 : 0.24, X, Y) : tone(STEN, (X < cx ? 0.92 : 0.56) - u * 0.02 + (u === 8 ? -0.1 : 0) + (hash(X >> 2, Y >> 2, 95) - 0.5) * 0.06, X, Y);
    return iPort(X, Y, 13) ? KANT : null;
  });
  fyll(P, px0, ptop, px1, BAS - 1, (X, Y) => {
    if (!iPort(X, Y)) return null;
    if (!iPort(X - 1, Y) || !iPort(X + 1, Y) || !iPort(X, Y - 1)) return KANT;
    // det inre: mörkt valv, varmt ljus längst in, mattan och bänkgavlarna skymtar
    const d = Math.abs(X - cx);
    if (Y > BAS - 26 && d < 9) return tone(ROD, 0.5 - (BAS - Y) * 0.012, X, Y);
    if (Y > BAS - 26) return tone(STEN, 0.26 - (BAS - Y) * 0.004, X, Y);
    if (Y > BAS - 40 && d > 10 && d < 22) return tone(TRA, 0.3 + ((Y >> 1) & 1) * 0.1, X, Y);
    const ljus = Math.max(0, 1 - Math.hypot(d / 14, (Y - (BAS - 52)) / 26));
    return mix(0x241418, 0xf8c870, ljus * 0.85 + (bayer(X, Y) - 0.5) * 0.12);
  });
  // korfönstret och altarljusen långt där inne
  for (let j = 0; j < 12; j++) for (let i = -3; i <= 3; i++) if (Math.abs(i) < 4 - (j < 3 ? 3 - j : 0)) P.px(cx + i, BAS - 62 + j, GLAS[(i + j + 8) % GLAS.length], 0.8);
  P.px(cx - 6, BAS - 44, 0xfff8dc); P.px(cx + 6, BAS - 44, 0xfff8dc); P.vl(cx, BAS - 48, 5, GULD[3]); P.hl(cx - 1, BAS - 46, 3, GULD[3]);
  // dörrbladen, uppslagna utåt mot väggen
  for (const [dx0, s] of [[px0 - 22, 0], [px1 + 4, 1]]) {
    fyll(P, dx0, ptop + 22, dx0 + 18, BAS - 1, (X, Y) => tone(TRA, 0.62 - (X - dx0) * 0.014 + (s ? -0.08 : 0.06) + ((X - dx0) % 6 === 0 ? -0.2 : 0) + (hash(X >> 1, Y >> 3, 96) - 0.5) * 0.07, X, Y));
    P.box(dx0 - 1, ptop + 21, 21, BAS - ptop - 21, KANT);
    for (const by of [ptop + 34, BAS - 22]) { P.hl(dx0 + 1, by, 15, JARN[1]); P.hl(dx0 + 1, by - 1, 15, JARN[3]); P.px(dx0 + 16, by - 2, JARN[2]); P.px(dx0 + 16, by + 1, JARN[2]); }
    P.rect(s ? dx0 + 2 : dx0 + 15, ptop + 60, 2, 4, GULD[3]);
    // kransen på dörren
    const kx = dx0 + 9, ky = ptop + 48;
    for (let a = 0; a < 20; a++) { const X = Math.round(kx + Math.cos(a / 20 * 6.283) * 5), Y = Math.round(ky + Math.sin(a / 20 * 6.283) * 5); lov(P, X, Y, 97); lov(P, X + 1, Y, 97); if (a % 4 === 0) blomma(P, X, Y, 98 + a + s); }
    P.px(kx, ky + 6, 0xf0a8c0); P.px(kx - 1, ky + 7, 0xffd8e4); P.px(kx + 1, ky + 7, 0xffd8e4); P.px(kx - 2, ky + 9, 0xffd8e4); P.px(kx + 2, ky + 9, 0xf0a8c0);
  }
  // girlangen runt porten och lyktorna
  for (let a = 0; a <= 60; a++) { const an = Math.PI + a / 60 * Math.PI, X = Math.round(cx + Math.cos(an) * (hw + 9)), Y = Math.round(ptop + hw + Math.sin(an) * (hw + 9)); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (hash(X + i, Y + j, 99) > 0.25) lov(P, X + i, Y + j, 99); if (a % 5 === 2) blomma(P, X, Y, 100 + a, a % 10 === 2); }
  for (const s of [-1, 1]) { const X0 = cx + s * (hw + 9); for (let k = 0; k < 30; k++) { for (let i = -1; i <= 1; i++) if (hash(X0 + i, k, 101) > 0.3) lov(P, X0 + i, ptop + hw + k, 101); if (k % 6 === 3) blomma(P, X0 - 1, ptop + hw + k, 102 + k, k % 12 === 3); } for (let k = 0; k < 12; k++) { P.px(X0 + s * 2, ptop + hw + 30 + k, k % 5 === 4 ? 0xe890b0 : 0xffd8e4); P.px(X0 + s, ptop + hw + 30 + k, 0xf0a8c0); } }
  for (const lx of [138, 244]) { P.vl(lx, 86, 3, JARN[1]); P.hl(lx - 3, 89, 7, JARN[1]); fyll(P, lx - 2, 90, lx + 2, 98, (X, Y) => mix(0xffe890, 0xf0a030, (Y - 90) / 9 + Math.abs(X - lx) * 0.12)); P.box(lx - 3, 89, 7, 11, JARN[1]); P.hl(lx - 2, 100, 5, JARN[0]); P.px(lx, 93, 0xfffbe8); }
  // ---- marken: gräsmattor, rabatterna längs väggen, grusgången ----
  for (let y = BAS; y < UTE.H; y++) for (let x = 0; x < W; x++) P.px(x, y, tone(GRAS, 0.56 + (hash(x >> 3, y >> 2, 103) - 0.5) * 0.2 + (hash(x, y, 104) > 0.9 ? 0.2 : 0) - (y - BAS < 6 ? (6 - (y - BAS)) * 0.06 : 0) - (x / W) * 0.06, x, y));
  for (let k = 0; k < 170; k++) { const X = (hash(k, 1, 105) * W) | 0, Y = BAS + 8 + ((hash(k, 2, 105) * (UTE.H - BAS - 10)) | 0); P.px(X, Y, GRAS[4]); P.px(X, Y - 1, GRAS[3]); if (k % 9 === 0) { P.px(X + 2, Y, 0xfff8ec); P.px(X + 2, Y - 1, 0xffe070); } }
  const gw = (y) => 28 + Math.max(0, (y - UTE.MARK_Y)) * 0.1;                                                                       // grusgången vidgas mot en
  for (let y = BAS; y < UTE.H; y++) { const g2 = gw(y); for (let x = Math.round(cx - g2); x <= Math.round(cx + g2); x++) { const e = Math.min(x - (cx - g2), cx + g2 - x); P.px(x, y, e < 1.5 ? tone(STEN, 0.5, x, y) : tone(GRUS, 0.62 + (hash(x, y, 106) - 0.5) * 0.3 - (x - cx) / 120 + (hash(x >> 1, y >> 1, 107) > 0.94 ? -0.3 : 0), x, y)); } }
  // trappan: fyra steg i kalksten, bredare nedåt
  for (let s = 0; s < 4; s++) { const y0 = BAS + s * 6, sw = 34 + s * 5; fyll(P, cx - sw, y0, cx + sw, y0 + 5, (X, Y) => (Y - y0 < 4 ? tone(MARM, 0.8 - (X - cx + sw) / (sw * 2) * 0.26 + (hash(X >> 2, s, 108) - 0.5) * 0.06, X, Y) : tone(STEN, 0.34, X, Y))); P.hl(cx - sw, y0, sw * 2 + 1, MARM[4]); P.vl(cx - sw - 1, y0, 6, KANT, 0.5); P.vl(cx + sw + 1, y0, 6, KANT, 0.5); }
  P.hl(cx - 50, BAS + 24, 101, KANT, 0.3);
  fyll(P, cx - 8, BAS, cx + 8, BAS + 23, (X, Y) => ((Y - BAS) % 6 < 4 ? tone(ROD, 0.6 - (X - cx) * 0.012, X, Y) : ROD[0]));         // mattan ut över trappan
  for (const s of [-1, 1]) P.vl(cx + s * 8, BAS, 24, GULD[2]);
  // rabatterna: buskar med rosor längs sockeln
  for (const [x0, x1] of [[6, 112], [272, 378]]) for (let x = x0; x < x1; x += 13) {
    const r = 6 + ((hash(x, 0, 109) * 3) | 0), by = BAS + 3;
    fyll(P, x - r, by - r - 3, x + r, by + 3, (X, Y) => { const d = Math.hypot((X - x) / r, (Y - (by - 2)) / (r * 0.8)); return d > 1 ? null : d > 0.86 && (X > x || Y > by - 2) ? mix(BLAD[0], KANT, 0.4) : tone(BLAD, 0.66 - (X - x) / r * 0.26 - (Y - by + r) / r * 0.2 + (hash(X, Y, 110) - 0.5) * 0.3, X, Y); });
    for (let k = 0; k < 5; k++) blomma(P, x - r + 2 + ((hash(x, k, 111) * (r * 2 - 4)) | 0), by - r + ((hash(x, k, 112) * (r + 2)) | 0), 113 + k + x, k % 2 === 0);
    P.darken(x - r, by + 4, r * 2 + 1, 2, 0.8);
  }
  // rosenblad strödda på gruset
  for (let k = 0; k < 60; k++) { const Y = BAS + 26 + ((hash(k, 2, 114) * (UTE.H - BAS - 28)) | 0), g2 = gw(Y) - 3, X = Math.round(cx - g2 + hash(k, 1, 114) * g2 * 2); P.px(X, Y, hash(k, 3, 114) < 0.5 ? 0xfff0f4 : 0xf8a8c0); if (hash(k, 4, 114) < 0.4) P.px(X + 1, Y, 0xf0a0b8); }
  // vimplarna: två linor från porten ut till stolparna
  for (const s of [-1, 1]) {
    const ax = cx + s * 44, ay = 60, bx = cx + s * 168, by = 140;
    for (let k = 0; k <= 60; k++) { const t = k / 60, X = Math.round(ax + (bx - ax) * t), Y = Math.round(ay + (by - ay) * t + Math.sin(t * Math.PI) * 12); P.px(X, Y, 0x6a5a4a); if (k % 5 === 2) { const c = [0xf06a8a, 0xffd23f, 0x6ab4f0, 0xfff8ec, 0x8ad86a][(k / 5 | 0) % 5]; for (let j = 0; j < 5; j++) for (let i = -2 + (j >> 1); i <= 2 - (j >> 1); i++) P.px(X + i, Y + 1 + j, i < 0 ? mix(c, 0xffffff, 0.25) : j > 2 ? mul(c, 0.82) : c); } }
    fyll(P, bx - 1, by - 2, bx + 1, BAS + 40, (X, Y) => (X === bx - 1 ? 0xf4ecd8 : X === bx ? 0xd8ccb4 : 0xa89a80)); P.px(bx, by - 3, GULD[3]); P.darken(bx - 4, BAS + 41, 9, 2, 0.75);
  }
  UTEc = P.flush();
  return UTEc;
}
// urnorna vid trappans fot: stenurna med en stor bukett
export function ritaUrna(ctx, x, y) {
  skugga(ctx, x, y, 16);
  put(ctx, bild('urna', 30, 44, 15, 42, (P) => {
    fyll(P, -5, -14, 5, 0, (X, Y) => { const w2 = Y > -3 ? 5 : Y > -6 ? 3 : 5 - Math.max(0, (-10 - Y)) * 0; return Math.abs(X) > w2 ? null : tone(MARM, 0.84 - (X + 5) * 0.06, X, Y); });
    P.hl(-6, -15, 13, MARM[4]); P.hl(-6, -14, 13, MARM[1]); P.hl(-6, 0, 13, STEN[1]);
    for (let k = 0; k < 40; k++) { const a = -Math.PI / 2 + (hash(k, 1, 120) - 0.5) * 2.6, r = 2 + hash(k, 2, 120) * 11, X = Math.round(Math.cos(a) * r), Y = Math.round(-17 + Math.sin(a) * r * 0.9); lov(P, X, Y, 121); lov(P, X + 1, Y + 1, 121); lov(P, X - 1, Y + 1, 122); }
    for (let k = 0; k < 12; k++) { const a = -Math.PI / 2 + (hash(k, 3, 120) - 0.5) * 2.4, r = 3 + hash(k, 4, 120) * 10; blomma(P, Math.round(Math.cos(a) * r), Math.round(-18 + Math.sin(a) * r * 0.9), 123 + k, k % 2 === 0); }
  }), x, y);
}

// ============================================================ hjärtat och konfettin
// Det stora pixelhjärtat (r ≈ halva bredden): röd ramp med dither, ljusglimt uppe till vänster, mörk kontur.
const HJARTAN = new Map();
export function ritaHjarta(ctx, x, y, r) {
  r = Math.max(3, Math.round(r));
  let c = HJARTAN.get(r);
  if (!c) {
    const n = r * 2 + 5, P = new Pix(n, n, -(r + 2), -(r + 2));
    const inne = (X, Y) => { const u = (X + 0.5) / r * 1.25, v = -(Y + 0.5) / r * 1.25 + 0.25; const q = u * u + v * v - 1; return q * q * q - u * u * v * v * v < 0; };
    for (let Y = -r - 2; Y <= r + 2; Y++) for (let X = -r - 2; X <= r + 2; X++) {
      if (inne(X, Y)) { const kant = !inne(X - 1, Y) || !inne(X + 1, Y) || !inne(X, Y - 1) || !inne(X, Y + 1); P.px(X, Y, kant ? 0x5a0c1c : tone([0x8a1024, 0xc01c34, 0xe8344a, 0xff6a78, 0xffb0b4], 0.62 - (X / r) * 0.3 - (Y / r) * 0.34, X, Y)); }
      else if (inne(X - 1, Y) || inne(X, Y - 1) || inne(X + 1, Y) || inne(X, Y + 1)) P.px(X, Y, KANT);
    }
    const gx = Math.round(-r * 0.42), gy = Math.round(-r * 0.42), gr = Math.max(1, Math.round(r * 0.16));
    for (let j = -gr; j <= gr; j++) for (let i = -gr; i <= gr; i++) if (Math.hypot(i, j) <= gr && inne(gx + i, gy + j)) P.px(gx + i, gy + j, 0xfff0f0);
    c = P.flush(); HJARTAN.set(r, c);
  }
  ctx.drawImage(c, Math.round(x) - r - 2, Math.round(y) - r - 2);
}
export const KONFETTI = ['#f04a6a', '#ffd23f', '#4ab4f0', '#6ad86a', '#b47af0', '#ff8a3a', '#fff8ec', '#f48ac0', '#3ad8c8'];
