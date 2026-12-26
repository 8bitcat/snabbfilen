// 🎁 MINNESSAKERNA från Folk i stan (js/core/folk.js hamtaMinne): en bästa vän ger en sak att ha hemma. De sex med egna
// berättelser ger varsin egen sak, alla andra ett inramat foto av sig själva (vanfoto, v = platsen i INVANARE).
// Ritas i kod i möbelarkets extra rader (js/core/visning.js). De säljs ingenstans och går inte att sälja, pantsätta eller
// ge bort (game.js: shop: 'minne'). Stilen: docs/PIXELGRAFIK.md – ljuset uppifrån vänster, 3–5 toner, mörk färgad kontur.
//   minne_runa  flaskskeppet · minne_idris surdegsburken · minne_alma porträttet av spelaren · minne_arvid schackbordet
//   minne_noor  skivspelaren (går att spela musik på) · minne_mio fågelholken
import { Pix, mix, mul, hash } from './floor-pix.js';
import { portrait } from './people.js';
import { INVANARE } from '../data/invanare.js';

const TRA = [0x3a2018, 0x5e3420, 0x8a5230, 0xa86a3e, 0xc88c54, 0xe4b47c];
const GULD = [0x6e4a18, 0xa8761e, 0xd8a030, 0xf2c850, 0xfff0a0];
const ROD = [0x6e1c2a, 0xa02c34, 0xcc4040, 0xe86a5a, 0xf8a088];
const GUL = [0x9a6a1c, 0xcc9428, 0xeebc40, 0xfada70, 0xfff0b0];

// sel-out: varje tom pixel intill saken får en mörk, lila-dragen ton av grannen
function kontur(P) {
  const { w, h, d } = P, L = [], op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (op(x, y)) continue;
    const n = [[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]].find(([a, b]) => op(a, b));
    if (n) L.push([x, y, mix(mul(P.get(...n), 0.34), 0x2a1f3a, 0.45)]);
  }
  for (const [x, y, c] of L) P.px(x, y, c);
}
const rita = (w, h, fn) => { const P = new Pix(w, h); fn(P); kontur(P); return P.flush(); };

// ---------- Runas flaskskepp: ett segelfartyg på vågor i en flaska på en träställning ----------
const runa = () => rita(36, 24, (P) => {
  // ställningen
  P.hl(4, 21, 22, TRA[4]); P.hl(4, 22, 22, TRA[2]);
  for (const x of [6, 21]) { P.rect(x, 17, 3, 4, TRA[3]); P.vl(x, 17, 4, TRA[5]); P.vl(x + 2, 17, 4, TRA[1]); }
  // glaset, himlen och havet
  for (let y = 1; y <= 18; y++) for (let x = 1; x <= 28; x++) {
    const u = (x + 0.5 - 14.5) / 13.6, v = (y + 0.5 - 10) / 8.8, q = u * u + v * v; if (q > 1) continue;
    const vag = 13 + (Math.floor((x + 1) / 3) % 2);
    let c = y > vag ? (y > 16 ? 0x1f5a94 : (x * 5 + y * 3) % 11 === 0 ? 0x5aa8d8 : 0x3a86c0) : y === vag ? 0xd8f2fa : y < 7 ? 0xa4d8ee : 0xc4e8f4;
    if (q > 0.82) c = u + v < 0 ? 0xf2fcff : y > vag ? 0x2a6aa0 : 0x84b8d0;
    P.px(x, y, c);
  }
  // skrovet, masterna, seglen och vimpeln
  P.hl(8, 11, 13, TRA[4]); P.hl(9, 12, 11, TRA[2]); P.hl(10, 13, 9, TRA[1]); P.hl(20, 10, 3, TRA[3]);
  P.vl(12, 3, 8, TRA[1]); P.vl(17, 4, 7, TRA[1]);
  for (const [x, y, b, h] of [[9, 4, 3, 2], [8, 7, 4, 3], [13, 4, 3, 2], [13, 7, 3, 3], [18, 5, 3, 2], [18, 8, 3, 2]]) { P.rect(x, y, b, h, 0xfff8ec); P.hl(x, y + h - 1, b, 0xe0cdb8); }
  P.hl(13, 2, 3, ROD[2]); P.px(13, 3, ROD[1]);
  // glansen, halsen och korken
  P.hl(6, 4, 3, 0xffffff); P.vl(4, 6, 3, 0xffffff); P.px(5, 5, 0xffffff);
  P.rect(27, 7, 4, 6, 0xb4dcea); P.hl(27, 7, 4, 0xf2fcff); P.hl(27, 12, 4, 0x84b8d0); P.vl(30, 7, 6, 0x9cc8dc);
  P.rect(31, 6, 3, 8, TRA[4]); P.vl(31, 6, 8, TRA[5]); P.hl(31, 13, 3, TRA[2]); P.px(33, 8, TRA[2]); P.px(32, 10, TRA[2]);
});

// ---------- Idris surdegsburk: bubblig deg som växer, tyglock med snöre och ett glatt ansikte på etiketten ----------
const idris = () => rita(22, 28, (P) => {
  for (let y = 8; y < 27; y++) for (let x = 2; x < 20; x++) {
    if ((x === 2 || x === 19) && (y < 10 || y > 25)) continue;
    const deg = y > 11 + (hash(x >> 1, 1, 5) > 0.5 ? 1 : 0);
    let c = deg ? (hash(x >> 1, y >> 1, 4) > 0.74 ? 0xfff6e0 : hash(x, y, 8) > 0.88 ? 0xc8a878 : 0xead4a8) : 0xc8e4ea;
    if (x >= 17) c = deg ? 0xcdb084 : 0xa0c4d0;
    if (x === 2) c = 0xf4fcff; else if (x === 19) c = 0x84a8b4;
    if (y === 26) c = deg ? 0xb89468 : c;
    P.px(x, y, c);
  }
  P.vl(4, 10, 6, 0xffffff);
  // tyget: rutigt i rött och vitt med vågig kant, snöret
  for (let y = 1; y < 9; y++) for (let x = 1; x < 21; x++) {
    if (y < 3 && (x < 4 || x > 17)) continue; if (y === 8 && x % 4 > 1) continue; if (y < 6 && (x < 3 || x > 18)) continue;
    const r = ((x >> 1) + (y >> 1)) % 2;
    P.px(x, y, r ? (x > 15 || y > 6 ? ROD[1] : ROD[2]) : (x > 15 || y > 6 ? 0xe8c8b8 : 0xfff4e8));
  }
  P.hl(2, 5, 18, 0xd8b078); P.px(14, 6, 0xd8b078); P.px(13, 7, 0xd8b078); P.px(16, 6, 0xd8b078); P.px(17, 7, 0xd8b078);
  // etiketten
  P.rect(5, 15, 12, 8, 0xfffaf0); P.box(5, 15, 12, 8, ROD[2]); P.hl(6, 21, 10, 0xe8dcc8);
  P.vl(8, 17, 2, 0x3a2030); P.vl(13, 17, 2, 0x3a2030); P.px(9, 20, 0x3a2030); P.px(12, 20, 0x3a2030); P.hl(10, 21, 2, 0x3a2030); P.px(7, 19, 0xf8a0a0); P.px(14, 19, 0xf8a0a0);
});

// ---------- Arvids schackbord: ett bord med bräde, pjäserna mitt i ett parti ----------
const arvid = () => rita(40, 37, (P) => {
  // benen och sargen med en låda
  for (const x of [4, 32]) { P.rect(x, 27, 4, 9, TRA[2]); P.vl(x, 27, 9, TRA[4]); P.vl(x + 3, 27, 9, TRA[1]); }
  P.rect(2, 23, 36, 5, TRA[2]); P.hl(2, 23, 36, TRA[1]); P.hl(2, 27, 36, TRA[1]); P.box(14, 24, 12, 3, TRA[1]); P.hl(19, 25, 2, GULD[3]);
  // skivan och brädet snett uppifrån (8 × 5 rutor, 4 × 3 bildpunkter var)
  P.rect(1, 5, 38, 18, TRA[3]); P.hl(1, 5, 38, TRA[5]); P.hl(1, 22, 38, TRA[4]); P.vl(1, 6, 16, TRA[4]);
  P.box(3, 6, 34, 17, TRA[1]);
  for (let y = 7; y < 22; y++) for (let x = 4; x < 36; x++) P.px(x, y, (((x - 4) >> 2) + Math.floor((y - 7) / 3)) % 2 ? 0x8a4e30 : 0xdcb47c);
  // pjäserna: varje pjäs är en liten karta (m = mitten, l = ljus, s = skugga, g = guld) med foten på rutans nederkant
  const FORM = { bonde: ['.m.', 'lms', '.m.', 'lms'], torn: ['l.s', 'lms', 'lms', 'lms', 'lms'], springare: ['.m.', 'lms', 'mms', '.ms', 'lms'], dam: ['g.g', 'lms', '.m.', '.m.', 'lms', 'lms'], kung: ['.g.', 'ggg', '.m.', 'lms', '.m.', 'lms', 'lms'] };
  const pj = (kol, rad, svart, sort) => {
    const F = FORM[sort], x = 4 + kol * 4, y = 7 + rad * 3 + 2 - F.length, T = svart ? { l: 0x6a5c80, m: 0x40344e, s: 0x281e34, g: 0xf2c850 } : { l: 0xffffff, m: 0xfff4dc, s: 0xc89c72, g: 0xe0a030 };
    const m = (i, j) => (F[j]?.[i] ?? '.') !== '.';   // (en mörk kant runt pjäsen, så att den syns på båda sorters rutor)
    for (let j = -1; j <= F.length; j++) for (let i = -1; i <= 3; i++) if (!m(i, j) && (m(i - 1, j) || m(i + 1, j) || m(i, j - 1) || m(i, j + 1)) && y + j > 5) P.px(x + i, y + j, svart ? 0x5e3420 : 0x4a2828);
    F.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') P.px(x + i, y + j, T[c]); }));
  };
  pj(0, 0, 1, 'torn'); pj(3, 0, 1, 'kung'); pj(7, 0, 1, 'torn'); pj(5, 1, 1, 'springare'); pj(1, 1, 1, 'bonde');
  pj(3, 3, 0, 'bonde'); pj(6, 3, 0, 'dam'); pj(1, 4, 0, 'springare'); pj(4, 4, 0, 'kung');
});

// ---------- Noors skivspelare: en låda i trä med två högtalare, skivan på tallriken och tonarmen ----------
const noor = () => rita(38, 32, (P) => {
  for (const x of [4, 31]) P.rect(x, 29, 3, 2, TRA[1]);
  P.rect(1, 15, 36, 14, TRA[2]); P.vl(1, 15, 14, TRA[4]); P.vl(36, 15, 14, TRA[0]); P.hl(1, 28, 36, TRA[1]);
  for (let i = 0; i < 9; i++) P.hl(3 + ((i * 13) % 28), 16 + ((i * 5) % 12), 4, mix(TRA[2], TRA[1], 0.5));
  // högtalarna
  for (const cx of [8.5, 29.5]) for (let y = 16; y < 28; y++) for (let x = Math.floor(cx) - 6; x < cx + 6; x++) {
    const q = Math.hypot(x + 0.5 - cx, y + 0.5 - 22); if (q > 5.6) continue;
    P.px(x, y, q > 4.6 ? (x + y < cx + 22 ? 0xd8dce8 : 0x8a86a0) : q < 1.6 ? (y < 22 ? 0xf08ac0 : 0xb84a90) : (x + y) % 2 ? 0x3a3048 : 0x564a68);
  }
  // reglagen
  P.rect(15, 18, 8, 7, 0x2e2438); P.hl(15, 18, 8, 0x564a68); P.px(16, 20, 0x7ee0a0); P.px(18, 20, 0xffd23f); P.px(20, 20, 0xff6a6a); P.hl(16, 23, 6, 0x8a86a0); P.px(19, 23, 0xffffff);
  // ovansidan, tallriken med skivan och tonarmen
  P.rect(1, 5, 36, 10, TRA[4]); P.hl(1, 5, 36, TRA[5]); P.hl(1, 14, 36, TRA[3]);
  for (let y = 1; y < 15; y++) for (let x = 3; x < 28; x++) {
    const u = (x + 0.5 - 15) / 11.6, v = (y + 0.5 - 8) / 5.6, q = Math.hypot(u, v); if (q > 1) continue;
    P.px(x, y, q > 0.92 ? 0xb8b4c8 : q < 0.1 ? 0xfff4e0 : q < 0.36 ? (v < 0 ? 0xffd23f : 0xe89a2a) : Math.abs(u + v) < 0.12 || (u * v > 0.02 && Math.abs(u - v) < 0.14) ? 0x6e6488 : Math.floor(q * 12) % 2 ? 0x2a2236 : 0x3e344c);
  }
  P.rect(31, 6, 4, 4, 0x8a86a0); P.hl(31, 6, 4, 0xe8ecf4); P.vl(32, 8, 4, 0xe8ecf4); P.hl(27, 11, 5, 0xe8ecf4); P.px(26, 10, 0xe8ecf4); P.rect(23, 9, 3, 2, 0xf08ac0);
});

// ---------- Mios fågelholk: gul holk med rött tak på en stolpe, en blåmes på pinnen ----------
const mio = () => rita(28, 42, (P) => {
  // foten och stolpen
  P.rect(8, 38, 12, 3, TRA[2]); P.hl(8, 38, 12, TRA[4]); P.hl(8, 40, 12, TRA[1]);
  P.rect(12, 26, 4, 12, TRA[3]); P.vl(12, 26, 12, TRA[5]); P.vl(15, 26, 12, TRA[1]); P.hl(12, 26, 4, TRA[1]); P.px(13, 31, TRA[2]); P.px(14, 34, TRA[2]);
  // rankan runt stolpen
  for (const [x, y] of [[11, 36], [12, 35], [14, 33], [16, 32], [15, 30], [12, 29], [11, 28]]) { P.px(x, y, 0x3e8a48); P.px(x + 1, y, 0x6cc05a); }
  // lådan i liggande brädor
  for (let y = 11; y < 26; y++) for (let x = 5; x < 23; x++) P.px(x, y, (y - 11) % 4 === 3 ? GUL[1] : x === 5 ? GUL[4] : x > 20 ? GUL[1] : (y - 11) % 4 === 0 ? GUL[3] : GUL[2]);
  P.hl(5, 25, 18, GUL[0]); P.hl(5, 11, 18, GUL[1]); P.hl(5, 12, 18, mix(GUL[1], GUL[2], 0.5));
  // taket
  for (let j = 0; j < 11; j++) { const b = 2 + j; for (let x = 14 - b; x < 14 + b; x++) P.px(x, 1 + j, j % 3 === 2 ? ROD[0] : x < 14 - b + 2 ? ROD[4] : x < 14 ? ROD[2] : ROD[1]); if (j % 3 !== 2) for (let x = 14 - b + 3 + (j % 2); x < 14 + b - 1; x += 4) P.px(x, 1 + j, x < 14 ? ROD[3] : ROD[2]); }
  // hålet och sittpinnen
  for (let y = 14; y < 21; y++) for (let x = 8; x < 15; x++) { const q = Math.hypot(x + 0.5 - 11.5, y + 0.5 - 17.5); if (q < 3.6) P.px(x, y, q > 2.8 ? (y < 17 ? GUL[0] : GUL[4]) : y < 16 ? 0x1e1424 : 0x34202c); }
  P.hl(10, 23, 13, TRA[4]); P.hl(10, 24, 13, TRA[1]);
  // blåmesen
  P.rect(16, 17, 5, 5, 0xffe070); P.hl(16, 21, 4, 0xe0b040); P.rect(15, 18, 2, 3, 0x3a80c8); P.px(14, 21, 0x2a5a9a); P.px(13, 22, 0x2a5a9a); P.px(15, 21, 0x2a5a9a);
  P.rect(17, 13, 5, 4, 0xfffaf0); P.hl(17, 13, 5, 0x4a98dc); P.px(18, 12, 0x6ab4ec); P.px(19, 12, 0x4a98dc); P.hl(18, 15, 4, 0x2a3a5a); P.px(20, 15, 0xffffff); P.px(19, 15, 0x16121e); P.px(22, 15, 0xe89030);
  P.px(17, 22, 0x6a4a3a); P.px(19, 22, 0x6a4a3a);
});

// ---------- tavlorna ----------
const inram = (w, h, k, ram, bild) => rita(w, h, (P) => {
  // ramen: ljus uppe och till vänster, mörk nere och till höger, en inre skugga mot bilden
  P.rect(1, 1, w - 2, h - 2, ram[2]);
  for (let i = 0; i < k; i++) { P.hl(1 + i, 1 + i, w - 2 - 2 * i, ram[i ? 2 : 3]); P.vl(1 + i, 1 + i, h - 2 - 2 * i, ram[i ? 2 : 3]); P.hl(1 + i, h - 2 - i, w - 2 - 2 * i, ram[i ? 2 : 1]); P.vl(w - 2 - i, 1 + i, h - 2 - 2 * i, ram[i ? 2 : 1]); }
  P.px(1, 1, ram[4] ?? ram[3]);
  bild(P);
});
// porträttets egna pixlar (portrait() är 4× av 20 × 24): (x, y) → färg
const PORTR = typeof document !== 'undefined' ? document.createElement('canvas') : null;
function pixlar(look, bg) {
  PORTR.width = 20; PORTR.height = 24; const g = PORTR.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false;
  g.drawImage(portrait(look, bg), 0, 0, 80, 96, 0, 0, 20, 24);
  const d = g.getImageData(0, 0, 20, 24).data;
  return (x, y) => { const i = (y * 20 + x) * 4; return (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; };
}
// Almas målning av spelaren: guldram med utsirade hörn, penseldrag i bakgrunden och hennes signatur
export function almaTavla(look) {
  const q = pixlar(look && Object.keys(look).length ? look : { skin: '#e0a97f', hair: '#6b4226' }, '#e8b070');
  const bas = q(0, 23);
  return inram(28, 34, 3, GULD, (P) => {
    P.box(3, 3, 22, 28, GULD[0]);
    for (let y = 0; y < 26; y++) for (let x = 0; x < 20; x++) {
      const c = q(x, Math.max(0, y - 2)), tom = y < 2 || bakgrund(c);
      P.px(4 + x, 4 + y, tom ? [0x5aa8b0, 0x74bcb8, 0x94d0c0, 0xf0c890, 0xf4d8a8][Math.min(4, Math.max(0, Math.floor(y / 6 + hash((x + y) >> 2, (y - x) >> 2, 3) * 1.8 - 0.3)))] : c);
    }
    for (const [x, y] of [[1, 1], [24, 1], [1, 30], [24, 30]]) { P.rect(x, y, 3, 3, GULD[3]); P.px(x, y, GULD[4]); P.px(x + 1, y + 1, GULD[1]); }
    P.hl(12, 1, 4, GULD[4]); P.hl(12, 2, 4, GULD[1]);
    P.px(19, 28, 0xa03040); P.px(20, 27, 0xa03040); P.px(21, 28, 0xa03040); P.px(22, 28, 0xa03040);
  });
}
let BG = new Set();
const bakgrund = (c) => BG.has(c);
export function forberedBakgrund() {   // de tre färgerna portrait() målar bakom huvudet (rutmönstret och ljusfläcken)
  if (BG.size) return;
  const b = 0xe8b070; BG = new Set([b, mul(b, 0.92), mix(b, 0xffffff, 0.28)]);
}
// vännens foto: polaroidvitt runt bilden, ramen växlar mellan sex sorter
const RAMAR = [TRA.slice(1, 6), GULD, [0x8a8494, 0xb4aebc, 0xdcd8e0, 0xf6f2ee, 0xffffff], [0x1e2a4a, 0x2c4270, 0x3e629c, 0x6a94c8, 0xa0c4e8], [0x6a2440, 0x98385a, 0xc85a7e, 0xe88aa4, 0xf8bcc8], [0x1c4a3c, 0x2c6a50, 0x44906a, 0x74b88c, 0xa8dcb0]];
const FOTOBG = ['#a8d4ec', '#f4d49a', '#c8e0a8', '#e8c0d4', '#d0c4ec', '#f0c4a4'];
export const FOTO_W = 20, FOTO_H = 24;
export function vanFoto(i) {
  const q = pixlar(INVANARE[i].look, FOTOBG[(i * 5 + 2) % 6]);
  return inram(FOTO_W, FOTO_H, 2, RAMAR[(i * 7 + (i / 6 | 0)) % 6], (P) => { for (let y = 0; y < 18; y++) for (let x = 0; x < 14; x++) P.px(3 + x, 3 + y, q(3 + x, y + (INVANARE[i].barn ? 1 : 0))); });
}

// ---------- rutorna i möbelarket ----------
const MATT = { minne_runa: [36, 24], minne_idris: [22, 28], minne_alma: [28, 34], minne_arvid: [40, 37], minne_noor: [38, 32], minne_mio: [28, 42] };
const RITA = { minne_runa: runa, minne_idris: idris, minne_arvid: arvid, minne_noor: noor, minne_mio: mio };
export const MINNEN = [...Object.keys(MATT), 'vanfoto'];
const PER_RAD = 48, SAK_H = 43;
export const MINNE_H = SAK_H + Math.ceil(INVANARE.length / PER_RAD) * (FOTO_H + 1);   // så högt är minnessakernas del av arket
export function minnesRutor(y0) {
  const R = {}; let x = 0;
  for (const [k, [w, h]] of Object.entries(MATT)) { R[k + '0'] = [x, y0, w, h]; x += w + 2; }
  INVANARE.forEach((_, i) => { R['vanfoto' + i] = [(i % PER_RAD) * (FOTO_W + 1), y0 + SAK_H + Math.floor(i / PER_RAD) * (FOTO_H + 1), FOTO_W, FOTO_H]; });
  return R;
}
// en enda sak som bild (pantbankens lista ritar inte ur rummets ark)
export function minneBild(k, v = 0, look = null) {
  if (!MINNEN.includes(k)) return null;
  forberedBakgrund(); return k === 'minne_alma' ? almaTavla(look) : k === 'vanfoto' ? vanFoto(v) : RITA[k]();
}
const BILD = new Map();   // (allt utom Almas tavla är likadant varje gång)
// foton = de invånare som behövs (Set med index) – alla sextio porträtten på en gång skulle kosta en märkbar paus
export function ritaMinnen(g, y0, look, foton) {
  forberedBakgrund();
  for (const [namn, [x, y]] of Object.entries(minnesRutor(y0))) {
    if (namn.startsWith('vanfoto') && !foton.has(+namn.slice(7))) continue;
    let b = BILD.get(namn);
    if (!b) {
      const k = namn.replace(/\d+$/, '');
      b = k === 'minne_alma' ? almaTavla(look) : k === 'vanfoto' ? vanFoto(+namn.slice(7)) : RITA[k]();
      if (k !== 'minne_alma') BILD.set(namn, b);
    }
    g.drawImage(b, x, y);
  }
}
