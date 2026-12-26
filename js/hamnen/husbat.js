// 🛥️ HUSBÅTEN VID KAJEN – bostaden 'husbat' (HOMES i js/game.js) som den ligger i Fiskehamnen (js/scenes/hamnen.js),
// mellan ANNA och ELSA nedanför hamnkranen. Mintgrön stuga med runda hyttventiler i mässing (samma fönster som inne:
// js/scenes/hem-bat.js), röd dörr, vitt räcke runt takterrassen med parasoll, solstol och krukor, kamin med rök, flagga
// och ljusslinga i masten. Landgången går från kajen ner till fördäcket – där går man ombord.
//
// Lokala koordinater: x 0 = skrovets mitt, y 0 = vattenlinjen. Skrovet, stugan och taket är EN bild per dag/kväll;
// flaggan, röken, vattnet mot skrovet, tamparna och skenet ritas levande.
import { Pix, SMALL, text, textW, mix, mul, hash } from '../core/floor-pix.js';
import { PENNOR } from '../tassbacken/hus.js';
import { VIT, JARN, MASS, ZINK, BLAD, HAMNBLA, GLD, GLN, liggpanel, livboj, vagglykta } from './pennor.js';

const { tone, fyll } = PENNOR;
export const HUSBAT = { x: 372, y: 366, land: [418, 299], pollare: [300, 440] };   // vattenlinjens mitt, landgångens fot på kajen, pollarna den ligger förtöjd i
const L = 74, DACK = -21;                          // halva skrovet, däckets höjd
const TRA = [0x3a2616, 0x5a3c24, 0x7a5432, 0x9a6e44, 0xb88a58, 0xd4a874];
const MINT = [0x1c4a48, 0x2c6c66, 0x429088, 0x62b0a4, 0x94d2c4], ROD = [0x5a1820, 0x8a2430, 0xb83a40, 0xd85a54, 0xf08a78];
const ST = { x0: -54, x1: 28, y0: -51, y1: DACK - 3 };   // stugan
const TAK = { x0: -59, x1: 33, y: -57 };           // taket (terrassens golv)
const MAST = 58, TOPP = -66;
const VENT = [[-39, -38], [14, -38]], SKROVV = [-46, -24, -2, 20];   // stugans ventiler och skrovets små

const LYS = [0xffd23f, 0xff7a8a, 0x7ad0f0];
export const slinga = () => { const ut = []; for (let x = TAK.x1 + 1; x < MAST; x++) { const u = (x - TAK.x1) / (MAST - TAK.x1); if ((x - TAK.x1) % 5 === 3) ut.push([x, Math.round(-68 + u * (TOPP + 70) + Math.sin(u * Math.PI) * 6) + 1, LYS[((x - TAK.x1) / 5 | 0) % 3]]); } return ut; };

// en ventil i mässing: glas (dag/tänt), ring i ramp
function ventil(P, cx, cy, r, natt) {
  for (let j = -r - 2; j <= r + 2; j++) for (let i = -r - 2; i <= r + 2; i++) {
    const d = Math.hypot(i, j), l = -(i + j) / (d * Math.SQRT2 + 0.01);
    if (d <= r - 0.6) P.px(cx + i, cy + j, natt ? tone(GLN, 0.9 - (j + r) / (2 * r) * 0.4, cx + i, cy + j) : tone(GLD, 0.8 - (j + r) / (2 * r) * 0.5 + (i - j === 1 || i - j === 2 ? 0.25 : 0), cx + i, cy + j));
    else if (d <= r + 0.5) P.px(cx + i, cy + j, l > 0 ? MASS[1] : MASS[3]);
    else if (d <= r + 1.6) P.px(cx + i, cy + j, l > 0.4 ? MASS[4] : l > -0.4 ? MASS[3] : MASS[1]);
  }
}
function blomlada(P, x0, x1, y, s) {
  for (let x = x0; x <= x1; x++) for (let j = 0; j < 4; j++) P.px(x, y + j, j === 0 ? TRA[5] : j === 3 ? TRA[1] : x === x1 ? TRA[2] : TRA[3]);
  for (let x = x0; x <= x1; x++) { const h = 1 + Math.round(hash(x, s, 631) * 2); for (let j = 1; j <= h; j++) P.px(x, y - j, BLAD[j === h ? 3 : 2]); if (hash(x, s, 632) > 0.42) P.px(x, y - h, [0xf05a6a, 0xffd23f, 0xfff4e0, 0xf490b8][Math.floor(hash(x, s, 633) * 4)]); }
}
const staket = (P, a, b, y, h, bott = true) => { for (let x = a; x <= b; x += 6) { P.vl(x, y, h, VIT[4]); P.vl(x + 1, y, h, VIT[1]); } P.hl(a, y, b - a + 2, VIT[4]); P.hl(a, y + 1, b - a + 2, VIT[2]); if (bott) P.hl(a, y + (h >> 1), b - a + 2, VIT[3]); };

const S = new Map();
function bild(natt) {
  if (S.has(natt)) return S.get(natt);
  const P = new Pix(168, 108, -84, -96);
  // skrovet: rundat i för och akter, relingen reser sig lite mot fören (höger), vit list, mässingsrand och röd botten
  for (let x = -L; x <= L; x++) {
    const d = Math.abs(x) / L, top = DACK + 2 - (x > 48 ? Math.round((x - 48) / 7) : 0), bot = 2 - Math.round(Math.pow(d, 9) * 15);
    for (let y = top; y <= bot; y++) {
      const u = (y - top) / Math.max(1, bot - top);
      let c = tone(HAMNBLA, 0.74 - u * 0.42 - (x + L) / (2 * L) * 0.16 + (x < -L + 4 ? 0.1 : 0), x, y);
      if (y === top) c = VIT[4]; else if (y === top + 1) c = VIT[3]; else if (y === top + 2) c = HAMNBLA[0];
      else if (y === top + 6) c = x % 2 ? MASS[3] : MASS[2]; else if (y === top + 7) c = HAMNBLA[0];
      if (y >= -2 && y > top + 7) c = y === -2 ? VIT[2] : y === bot ? ROD[0] : ROD[2];
      P.px(x, y, c);
    }
  }
  for (const vx of SKROVV) ventil(P, vx, -8, 3, natt && vx !== -24);
  { const s = $namn, w = textW(SMALL, s); text(P, SMALL, s, 62 - w, -11, HAMNBLA[0]); text(P, SMALL, s, 61 - w, -12, 0xfff4d8); }
  // fendrarna i sina linor
  for (const fx of [-60, -13, 32]) { P.vl(fx + 1, DACK + 4, 4, TRA[4]); fyll(P, fx, DACK + 8, fx + 3, DACK + 15, (X, Y) => ((X === fx || X === fx + 3) && (Y === DACK + 8 || Y === DACK + 15) ? null : tone([0xb87a24, 0xe0a03a, 0xf4c868, 0xfde6a8], X === fx ? 0.9 : X === fx + 3 ? 0.1 : 0.55, X, Y))); }
  // däcket: plank i teak
  for (let x = -L + 1; x < L; x++) { const y = DACK - (x > 48 ? Math.round((x - 48) / 7) : 0); P.px(x, y + 1, x % 8 === 0 ? TRA[1] : TRA[3]); P.px(x, y, x % 8 === 0 ? TRA[2] : TRA[5]); P.px(x, y - 1, TRA[4]); }

  // stugan
  const { x0, x1, y0, y1 } = ST;
  liggpanel(P, x0, y0, x1, y1, MINT, 3);
  for (const [a, b] of [[x0, x0 + 3], [x1 - 3, x1]]) fyll(P, a, y0, b, y1, (X, Y) => (X === a ? VIT[4] : X === b ? VIT[1] : VIT[3]));   // hörnbrädorna
  P.hl(x0, y1, x1 - x0 + 1, MINT[0]);
  for (let i = 0; i < 4; i++) P.darken(x0, y0 + i, x1 - x0 + 1, 1, 0.58 + i * 0.1);   // takfotens skugga
  for (const [cx, cy] of VENT) { P.darken(cx - 8, cy + 10, 17, 1, 0.8); ventil(P, cx, cy, 7, natt); blomlada(P, cx - 9, cx + 9, cy + 11, cx); }
  // dörren: röd, rundad upptill, med en egen liten ventil och mässingshandtag
  { const a = -20, b = -7, t = y0 + 5;
    fyll(P, a - 2, t - 2, b + 2, y1, (X, Y) => ((X < a - 1 || X > b + 1) && Y < t ? null : X === a - 2 ? VIT[4] : X === b + 2 ? VIT[1] : VIT[3]));
    fyll(P, a, t, b, y1, (X, Y) => tone(ROD, 0.62 + (X === a ? 0.25 : 0) - (X === b ? 0.3 : 0) + (Y === t ? 0.2 : 0) - ((X - a) % 4 === 3 ? 0.18 : 0), X, Y));
    ventil(P, -13, t + 7, 3, natt); P.rect(b - 3, t + 14, 2, 3, MASS[2]); P.px(b - 3, t + 14, MASS[4]);
    P.hl(a, y1 - 2, b - a + 1, MASS[2]); P.hl(a, y1 - 1, b - a + 1, MASS[1]); }
  vagglykta(P, -1, y0 + 17, natt);
  // taket: vitt plåttak med hängränna, terrassens golv ovanpå
  fyll(P, TAK.x0, TAK.y, TAK.x1, TAK.y + 5, (X, Y) => { const j = Y - TAK.y; return j === 0 ? TRA[5] : j === 1 ? ((X - TAK.x0) % 9 === 0 ? TRA[1] : TRA[3]) : j === 5 ? ZINK[0] : j === 2 ? VIT[4] : X === TAK.x1 ? VIT[0] : VIT[j === 4 ? 2 : 3]; });

  // --- takterrassen: bakre räcket, möblerna, främre räcket ---
  const G = TAK.y - 1;
  // kaminröret med hatt
  P.rect(20, G - 22, 5, 22, JARN[2]); P.vl(20, G - 22, 22, JARN[4]); P.vl(24, G - 22, 22, JARN[0]); P.rect(18, G - 25, 9, 2, JARN[3]); P.hl(18, G - 26, 9, JARN[4]); P.hl(19, G - 23, 7, JARN[0]); P.hl(20, G - 12, 5, MASS[2]);
  // parasollet
  P.vl(-32, G - 22, 22, TRA[4]); P.vl(-31, G - 22, 22, TRA[2]);
  for (let j = 0; j < 8; j++) { const h = 2 + Math.round(j * 2.1); for (let i = -h; i <= h; i++) { const s = Math.floor((i + h) / Math.max(1, (2 * h + 1) / 6)) % 2, l = -i / h; P.px(-32 + i, G - 29 + j, s ? (l > -0.3 ? 0xfffaf0 : 0xf2dcc2) : l > 0.3 ? ROD[4] : l > -0.4 ? ROD[3] : ROD[2]); } }
  for (let i = -16; i <= 16; i++) if (((i + 16) >> 1) % 2 === 0) P.px(-32 + i, G - 21, ROD[1]);
  P.px(-32, G - 30, MASS[4]); P.px(-32, G - 31, MASS[2]);
  // solstolen och ett litet bord med en karaff
  for (let i = 0; i < 7; i++) { P.px(-48 + i, G - 8 + Math.floor(i * 0.9), 0xfffaf0); P.px(-48 + i, G - 7 + Math.floor(i * 0.9), i % 3 === 0 ? 0x2a5aa0 : 0xe8dccb); }
  P.hl(-42, G - 3, 9, 0xfffaf0); P.hl(-42, G - 2, 9, 0x2a5aa0); P.vl(-47, G - 6, 6, TRA[3]); P.vl(-41, G - 1, 1, TRA[3]); P.vl(-35, G - 1, 1, TRA[3]);
  P.hl(-26, G - 7, 9, TRA[5]); P.hl(-26, G - 6, 9, TRA[2]); P.vl(-22, G - 5, 5, TRA[3]); P.rect(-24, G - 11, 3, 4, 0xf4a848); P.vl(-24, G - 11, 4, 0xffd88a); P.px(-20, G - 8, 0xd8eef8); P.px(-20, G - 9, 0xd8eef8);
  // krukorna: tomater, solros, lavendel
  const kruka = (x, w) => { for (let j = 0; j < 5; j++) for (let i = (j > 3 ? 1 : 0); i < w - (j > 3 ? 1 : 0); i++) P.px(x + i, G - 4 + j, j === 0 ? 0xe49a6c : i === 0 ? 0xd07a4a : i === w - 1 ? 0x7a3a20 : 0xb4582e); };
  for (const [kx, typ] of [[-9, 0], [1, 1], [10, 2]]) {
    kruka(kx, 7);
    for (let k = 0; k < 26; k++) { const a = hash(k, kx, 641) * 7 - 0.5, h = hash(k, kx, 642) * (typ === 2 ? 5 : 8); P.px(kx + Math.floor(a), G - 5 - Math.floor(h), BLAD[h > 5 ? 3 : 2 - (k % 2)]); }
    if (typ === 0) for (const [i, j] of [[0, 7], [4, 9], [2, 11], [5, 6]]) { P.px(kx + i, G - j, 0xe0382c); P.px(kx + i, G - j - 1, 0xf47a5a); }
    if (typ === 1) { P.vl(kx + 3, G - 14, 10, BLAD[2]); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < 7) P.px(kx + 3 + i, G - 15 + j, i * i + j * j < 2 ? 0x6a3a1a : i + j < 0 ? 0xffe060 : 0xf0b020); }
    if (typ === 2) for (let i = 0; i < 6; i++) { const h = 7 + (i * 5) % 4; P.px(kx + i, G - h, 0xa484e0); P.px(kx + i, G - h - 1, 0xc0a4f0); P.px(kx + i, G - h + 1, 0x7a5abe); }
  }

  // akterdäcket: räcke, stege upp till terrassen och livbojen
  for (let y = TAK.y - 6; y < DACK; y++) { P.px(-63, y, ZINK[4]); P.px(-62, y, ZINK[2]); P.px(-58, y, ZINK[4]); P.px(-57, y, ZINK[1]); if ((y + 60) % 4 === 0) P.hl(-61, y, 3, ZINK[3]); }
  // fördäcket: vedlådan, räcket med öppning för landgången, masten
  fyll(P, 31, DACK - 8, 37, DACK - 2, (X, Y) => (Y === DACK - 8 ? TRA[5] : X === 31 ? TRA[4] : X === 37 ? TRA[1] : (Y + X) % 3 === 0 ? TRA[1] : TRA[3]));
  for (let i = 0; i < 3; i++) { P.rect(31 + i * 2, DACK - 10, 2, 2, TRA[4]); P.px(31 + i * 2, DACK - 10, TRA[5]); P.px(32 + i * 2, DACK - 9, TRA[2]); }
  P.vl(MAST, TOPP, -TOPP + DACK - 1, TRA[5]); P.vl(MAST + 1, TOPP, -TOPP + DACK - 1, TRA[2]); P.rect(MAST - 1, TOPP - 2, 4, 2, MASS[3]); P.px(MAST - 1, TOPP - 2, MASS[4]);
  P.rect(L - 5, DACK - 7, 5, 3, JARN[2]); P.hl(L - 5, DACK - 7, 5, JARN[4]);   // knapen
  P.rect(-L + 1, DACK - 4, 5, 3, JARN[2]); P.hl(-L + 1, DACK - 4, 5, JARN[4]);
  // ljusslingan
  for (let x = TAK.x1 - 2; x < MAST; x++) { const u = Math.max(0, (x - TAK.x1) / (MAST - TAK.x1)); P.px(x, Math.round(-68 + u * (TOPP + 70) + Math.sin(u * Math.PI) * 6), 0x4a3a4a); }
  for (const [x, y, c] of slinga()) { P.rect(x, y, 2, 2, natt ? c : mix(c, 0x6a5a6a, 0.12)); P.px(x, y, mix(c, 0xffffff, 0.55)); }

  kontur(P);
  // räckena målas efter konturen – då syns vattnet och sakerna klart mellan stolparna
  staket(P, TAK.x0 + 1, TAK.x1 - 3, G - 9, 10);
  staket(P, -L + 2, -57, DACK - 11, 10); livboj(P, -68, DACK - 6);
  staket(P, 54, L - 4, DACK - 14, 11);
  // skrovets mörka spegling i vattnet
  for (let y = 3; y < 11; y++) for (let x = -L + 6 + (y - 3); x <= L - 6 - (y - 3); x++) if (((x + y * 5) % 9) > (y - 3)) P.px(x, y, y < 5 ? 0x0a1a2a : 0x12304e, 0.55 - (y - 3) * 0.055);
  const img = P.flush(); S.set(natt, img); return img;
}
const $namn = 'VIOLA';
// sel-out: en mörk kant i grannfärgens ton runt siluetten
function kontur(P) {
  const ut = [], finns = (x, y) => { const X = x + 84, Y = y + 96; return X >= 0 && Y >= 0 && X < P.w && Y < P.h && P.d[(Y * P.w + X) * 4 + 3] === 255; };
  for (let y = -95; y < 6; y++) for (let x = -83; x < 83; x++) { if (finns(x, y)) continue; for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (finns(x + a, y + b)) { ut.push([x, y, mix(mul(P.get(x + a, y + b), 0.42), 0x2a1f3a, 0.45)]); break; } }
  for (const [x, y, c] of ut) P.px(x, y, c);
}

const R = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
const bob = (t) => Math.round(Math.sin(t * 0.9) * 0.9);
function tamp(ctx, x0, y0, x1, y1, sack) {
  let lx = null, ly = null;
  for (let i = 0; i <= 60; i++) { const u = i / 60, x = Math.round(x0 + (x1 - x0) * u), y = Math.round(y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * sack), X = x + Math.round(Math.sin(u * Math.PI) * sack * 0.6); if (X === lx && y === ly) continue; R(ctx, i % 5 === 0 ? '#a89868' : '#e0d4b0', X, y); R(ctx, 'rgba(10,20,34,.35)', X + 1, y); lx = X; ly = y; }
}
// landgången: från kajkanten (y1) ner till fördäcket (y2), med tvärribbor och rep på båda sidorna
function landgang(ctx, x, y1, y2) {
  R(ctx, 'rgba(6,16,30,.35)', x - 3, y1 + 8, 12, y2 - y1 - 8);
  R(ctx, '#3a2616', x - 6, y1, 13, y2 - y1); R(ctx, '#b88a58', x - 5, y1, 11, y2 - y1); R(ctx, '#d4a874', x - 5, y1, 1, y2 - y1); R(ctx, '#7a5432', x + 5, y1, 1, y2 - y1);
  for (let y = y1 + 3; y < y2; y += 4) { R(ctx, '#7a5432', x - 4, y, 9, 1); R(ctx, '#d4a874', x - 4, y + 1, 9, 1); }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const px = x + s * 7 - (s > 0 ? 1 : 0), py = y1 + 2 + Math.round((y2 - y1 - 4) * k / 2); R(ctx, '#2c2a30', px - 1, py - 9, 3, 10); R(ctx, '#fffdf7', px, py - 9, 1, 9);
    if (k < 2) { const qy = y1 + 2 + Math.round((y2 - y1 - 4) * (k + 1) / 2); for (let y = py - 8; y < qy - 8; y++) { const u = (y - py + 8) / (qy - py); R(ctx, y % 4 ? '#e0d4b0' : '#a89868', px + s * Math.round(Math.sin(u * Math.PI) * 2), y); } }
  }
}
export function ritaHusbat(ctx, t, natt, hemma) {
  const { x, y, land, pollare } = HUSBAT, Y = y + bob(t);
  landgang(ctx, land[0], land[1], Y + DACK - 1);
  ctx.drawImage(bild(!!natt), x - 84, Y - 96);
  tamp(ctx, x - L + 2, Y + DACK - 4, pollare[0], 293, 4); tamp(ctx, x + L - 3, Y + DACK - 7, pollare[1], 293, -4);
  // flaggan i masten
  for (let i = 0; i < 13; i++) { const v = Math.round(Math.sin(t * 3 - i * 0.6) * Math.min(1.4, i * 0.2)); for (let j = 0; j < 8; j++) R(ctx, i === 4 || i === 5 || j === 3 || j === 4 ? (Math.sin(t * 3 - i * 0.6) > 0.3 ? '#ffdc5a' : '#f0c030') : (Math.sin(t * 3 - i * 0.6) > 0.3 ? '#3a78c8' : '#2a5aa8'), x + MAST + 2 + i, Y + TOPP + 1 + j + v); }
  // röken ur kaminröret när man bor där (någon har eldat) eller på kvällen
  if (hemma || natt) for (let k = 0; k < 5; k++) { const u = (t * 0.28 + k / 5) % 1; R(ctx, `rgba(226,228,236,${(0.5 * (1 - u)).toFixed(2)})`, x + 21 + Math.round(Math.sin(u * 5 + k) * 3 + u * 5), Y - 84 - Math.round(u * 26), 2 + Math.round(u * 3), 2 + Math.round(u * 1.5)); }
  // skummet längs vattenlinjen och ljusets väg i vattnet på kvällen
  for (let i = -L + 6; i <= L - 6; i++) { const u = Math.sin(i * 0.7 + t * 1.6) + Math.sin(i * 0.23 - t * 1.1); if (u > 0.3) R(ctx, natt ? 'rgba(150,176,214,.7)' : 'rgba(224,244,250,.85)', x + i, Y + 3 + (u > 1.2 ? 1 : 0)); }
  if (natt) for (const vx of [...VENT.map((v) => v[0]), ...SKROVV]) for (let k = 0; k < 6; k++) { const w = 5 - (k >> 1) + (Math.sin(t * 2 + k * 1.7 + vx) > 0 ? 1 : 0); R(ctx, `rgba(255,206,120,${(0.5 - k * 0.07).toFixed(2)})`, x + vx - (w >> 1) + Math.round(Math.sin(t * 1.4 + k) * 1), y + 6 + k * 3, w, 1); }
}
// kvällens sken (scenen har redan mörkat och ritar med 'lighter'): sken(ctx, x, y, r, färg)
export function husbatSken(ctx, sken, t, natt) {
  const { x, y } = HUSBAT, Y = y + bob(t), a = natt ? 1 : 0.5;
  for (const [vx, vy] of VENT) sken(ctx, x + vx, Y + vy, 24, `rgba(255,196,104,${(0.5 * a).toFixed(2)})`);
  if (natt) for (const vx of SKROVV) if (vx !== -24) sken(ctx, x + vx, Y - 8, 9, 'rgba(255,196,104,.4)');
  sken(ctx, x - 1, Y - 40, 16, `rgba(255,214,130,${(0.45 * a).toFixed(2)})`);
  for (const [sx, sy, c] of slinga()) sken(ctx, x + sx + 1, Y + sy + 1, 8, `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${(0.5 * a).toFixed(2)})`);
}
