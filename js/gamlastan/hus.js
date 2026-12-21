// 🏛️ GAMLA STANS HUS – fasaderna längs Storgatan (karta.js HUS). Gamla hus vägg i vägg: puts i ockra, rosa, kalkvitt,
// terrakotta och blekblått, korsvirke på några, små spröjsade fönster med fönsterluckor och blomlådor, välvda dörrar
// med järnbeslag och trappsteg, tegeltak med kupor och skorstenar, trappgavlar i tegel, hängskyltar i smide:
//   STADSPORTEN  – stentornet med valvet, urtavlan och tinnarna (längst i väster)
//   BIBLIOTEKET  – gråsten med välvda fönster fulla av böcker, kolonner vid porten, "BIBLIOTEK" i huggen sten
//   ANTIKAFFÄREN – burspråk med klocka, vas och lampa i fönstret, hängskylt med en klocka
//   GAMLA KAFÉET – lyktor, menytavla, koppen på skylten, gardiner
//   VALVET       – gränden norrut genom huset, med en lykta i valvet
//   MUSEET       – kolonner, tympanon med årtal, vepa, trappa
//   GULDSMEDEN   – litet fönster med ringar på sammet, gyllene ring som skylt
//   TEATERN      – markis med glödlampor (husLiv), affischer, dubbeldörrar, "TEATERN" i guld
//   LYKTMAKAREN  – fönstret fullt av lyktor (tända om natten), en lykta som skylt
//   bostadshusen – luckor, blomlådor, en katt i fönstret, skorstensrök (husLiv)
// Hantverket som Landet och Tassbacken: varje yta är platt med en ramp på 3–5 toner (Bayer-dither bara i
// övergångarna), ljuset uppifrån vänster, putsen ljusast högst upp, stensockel, fönster med omfattning, smyg och
// fönsterbleck i zink, trappgavlar med avtäckning i sten, och konturen i en mörkare ton av grannfärgen (aldrig svart).
// Framför husen står det som hör till gatan: krukor, tunnor, lådor, en cykel och menytavlan, med skugga på marken.
// husBild(id, natt) målas EN gång per hus och dag/natt (pennor.bild cachar), ritas med put(ctx, s, H.x, G.BASE):
// (0,0) = husets vänstra fot på BASE, väggen går uppåt (negativa y). husLiv() ritar det som rör sig, husSken()
// fönsterglöden efter mörkret.
import { SMALL, BIG, textW, mix, mul, hash } from '../core/floor-pix.js';
import { tone, fyll, spr, skylttext, bild, put, F } from '../core/pennor.js';
import { PENNOR } from '../tassbacken/hus.js';
import { glodlampa } from '../pixelberg/liv.js';
import { $t } from '../core/i18n.js';
import { HUS, HUSLISTA, G } from './karta.js';

const { VIT, MASS, JARN, ZINK, STEN, TRA, TERR, BLAD, ROD, BLA, GUL, GRON, GLD, GLN } = F;
const { blomlada } = PENNOR;
const VARM = 0xfff8ec, KANT = 0x2a1c1e;
// putsens ramp: mörk → ljus, tät (väggen ska vara lugn), ljusaste tonen varm
const ramp = (c) => [mul(c, 0.62), mul(c, 0.8), mul(c, 0.91), c, mix(c, VARM, 0.3)];
const OCKRA = ramp(0xdcac56), ROSAPUTS = ramp(0xe8b2a4), BLAPUTS = ramp(0x9ebed2), GRONPUTS = ramp(0xa8c498), KALK = ramp(0xeee6d6);
const TEGEL = ramp(0xbc5a40), BRUNTAK = ramp(0x8e5e3c), SKIFFER = ramp(0x5e6274), GRASTEN = ramp(0xa29c90), BRICK = ramp(0xa04e36);
const GLM = [0x080c18, 0x0e1626, 0x162238, 0x22324e, 0x34486a];
const PUTS = { ockra: OCKRA, rosa: ROSAPUTS, bla: BLAPUTS, gron: GRONPUTS, terra: ramp(0xd28458), kalk: KALK };
const FOGT = 0x8a7a6a;
const GR2 = [0x6a8a4a, 0x7a9a58, 0x8aa868];   // gräset som syns genom stadsporten   // murbruket mellan teglet
const LIT = {};   // id|natt → lysande rutor [x, y, w, h] (i husets koordinater)
const BLOMFARG = [[0xe0383c, 0xff6a5a, 0xfff8ec], [0xf06aa0, 0xffb0d0, 0xfff8ec], [0xf0c030, 0xfff08a, 0xe06a2a], [0x9a5ad8, 0xd0a8f8, 0xfff0a0]];

// ---------------------------------------------------------------- ytorna
// väggens ton: platt huvudton, ljus kant mot ljuset (vänster hörn), mörkare kant till höger och en mörkare zon
// närmast gatan (stänk), med en rad rutmönster som övergång – inget brus
const vaggTon = (pal, top, w) => (x, y) => (x <= 0 ? pal[4] : x >= w - 1 ? pal[2] : y > -15 ? pal[2] : y === -15 ? ((x + y) & 1 ? pal[2] : pal[3]) : pal[3]);
// puts: väggtonen, några lagade fläckar i en mellanton (platta, utan brus), en spricka och ibland en bit bart tegel
function puts(P, x0, y0, x1, y1, W, pal, s) {
  fyll(P, x0, y0, x1, y1, W);
  const bw = x1 - x0, bh = y1 - y0;
  for (let k = 0; k < Math.max(1, bw / 50 | 0); k++) {
    const lx = x0 + 3 + ((hash(k, 1, s) * (bw - 16)) | 0), ly = y0 + 4 + ((hash(k, 2, s) * (bh - 14)) | 0), lw = 6 + ((hash(k, 3, s) * 9) | 0), lh = 4 + ((hash(k, 4, s) * 5) | 0);
    fyll(P, lx, ly, lx + lw - 1, ly + lh - 1, (X, Y) => ((X === lx || X === lx + lw - 1) && (Y === ly || Y === ly + lh - 1) ? null : mix(P.get(X, Y), pal[2], 0.45)));
  }
  if (hash(s, 5, 7) > 0.35) {   // en hårfin spricka
    let X = x0 + 8 + ((hash(s, 6, 7) * (bw - 20)) | 0), Y = y0 + 6 + ((hash(s, 8, 7) * (bh - 16)) | 0);
    for (let j = 0; j < 7; j++) { P.px(X, Y, pal[1]); Y++; if (hash(j, s, 9) > 0.5) X += hash(j, s, 10) > 0.5 ? 1 : -1; }
  }
  if (hash(s, 11, 7) > 0.5) {   // putsen har släppt: tegel syns
    const bx = x0 + 6 + ((hash(s, 12, 7) * (bw - 18)) | 0), by = y1 - 18 - ((hash(s, 13, 7) * 10) | 0);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 9; i++) {
      if ((j === 0 || j === 4) && (i < 2 || i > 6)) continue;
      const rr = j % 2, br = (i + rr * 2) % 4 === 3;
      P.px(bx + i, by + j, j === 0 || i === 0 ? pal[1] : rr === 1 && j === 2 ? FOGT : br ? FOGT : tone(BRICK, 0.6 - j * 0.04, bx + i, by + j));
    }
  }
}
// regnränder under fönsterblecken (en mellanton, platt)
const rand = (P, x, y, n, pal) => { for (let j = 0; j < n; j++) P.px(x, y + j, mix(P.get(x, y + j), pal[2], 0.5)); };
// sockeln: huggen sten i två skift med en ljus avtäckning överst
function sockel(P, x0, x1, s, h = 7) {
  fyll(P, x0, -h, x1, -1, (x, y) => {
    const r = Math.floor((y + h) / 4), ry = (y + h) % 4, bx = x + (r & 1) * 7 + 40, blk = Math.floor(bx / 14), rx = bx % 14;
    if (ry === 3 || rx === 13) return STEN[0];
    return tone(STEN, 0.56 + (hash(blk, r, s) - 0.5) * 0.18 + (ry === 0 ? 0.16 : 0) + (rx === 0 ? 0.1 : 0) - (ry === 2 ? 0.1 : 0), x, y);
  });
  P.hl(x0 - 1, -h - 2, x1 - x0 + 3, STEN[4]); P.hl(x0 - 1, -h - 1, x1 - x0 + 3, STEN[2]);
}
// våningsbandet: en profilerad list mellan våningarna
function band(P, x0, x1, y, pal) { P.hl(x0, y, x1 - x0 + 1, pal[4]); P.hl(x0, y + 1, x1 - x0 + 1, pal[2]); P.darken(x0, y + 2, x1 - x0 + 1, 1, 0.86); }
// stupröret i zink med tratt och fästen
function stupror(P, x, y0, y1) {
  for (let y = y0; y <= y1; y++) { P.px(x, y, ZINK[4]); P.px(x + 1, y, ZINK[2]); P.px(x + 2, y, ZINK[1]); }
  P.rect(x - 1, y0 - 2, 5, 2, ZINK[2]); P.hl(x - 1, y0 - 2, 5, ZINK[4]);
  for (let y = y0 + 10; y < y1 - 4; y += 16) { P.hl(x - 1, y, 5, JARN[2]); P.px(x - 1, y - 1, ZINK[4]); }
  P.rect(x, y1 + 1, 3, 1, ZINK[2]); P.rect(x + 1, y1 + 2, 4, 1, ZINK[1]); P.px(x + 4, y1 + 1, ZINK[3]);
}
// korsvirke: stolpar, bjälkar och snedsträvor i mörkt trä, med ljus kant mot ljuset
function korsvirke(P, x0, y0, x1, y1, s) {
  const stolpe = (x) => fyll(P, x, y0, x + 2, y1, (X) => TRA[[2, 1, 0][X - x]]);
  const balk = (y) => fyll(P, x0, y, x1, y + 2, (X, Y) => TRA[[2, 1, 0][Y - y]]);
  stolpe(x0); stolpe(x1 - 2);
  for (let x = x0 + 18; x < x1 - 8; x += 20) stolpe(x);
  balk(y0); balk(y1 - 2);
  for (let x = x0 + 18, k = 0; x + 20 < x1; x += 20, k++) if (hash(k, 1, s) > 0.5) {
    const n = y1 - y0 - 5;
    for (let j = 0; j < n; j++) { const X = x + 3 + Math.round(j / n * 14), Y = y0 + 3 + j; P.px(X, Y, TRA[2]); P.px(X + 1, Y, TRA[1]); P.px(X + 2, Y, TRA[0]); }
  }
  for (let x = x0; x <= x1; x += 20) for (const y of [y0 + 1, y1 - 1]) P.px(x + 1, y, TRA[3]);   // dymlingarna
}
// gråsten i skift: varje block platt med ljus överkant och vänsterkant
function sten(P, x0, y0, x1, y1, pal, s) {
  fyll(P, x0, y0, x1, y1, (x, y) => {
    const r = Math.floor((y - y0) / 8), xx = x - x0 + (r & 1) * 11, c = Math.floor(xx / 22), rx = xx - c * 22, ry = (y - y0) % 8;
    if (ry === 7 || rx === 21) return pal[0];
    return tone(pal, 0.64 + (hash(c, r, s) - 0.5) * 0.16 + (ry === 0 ? 0.14 : 0) + (rx === 0 ? 0.08 : 0) - (ry === 6 ? 0.12 : 0) - (y - y0) / Math.max(1, y1 - y0) * 0.08, x, y);
  });
}
// tegelpannor sedda framifrån: skift om fyra pixlar, var panna sex bred med ljus rygg och mörk ränna, skugga under
// överlappet; några pannor har mossa
function pannor(P, x0, x1, y0, y1, pal, s) {
  fyll(P, x0, y0, x1, y1, (x, y) => {
    const j = y1 - y, c = Math.floor(j / 4), r = j % 4, xx = x + (c & 1) * 3 + 60, k = xx % 6, pn = Math.floor(xx / 6);
    let v = 0.56 + j / Math.max(1, y1 - y0) * 0.1 - (x - x0) / Math.max(1, x1 - x0) * 0.08 + (hash(pn, c, s) - 0.5) * 0.12;
    if (k === 0) v -= 0.22; else if (k === 2 || k === 3) v += 0.12; else if (k === 5) v -= 0.08;
    if (r === 3) v -= 0.24; else if (r === 0) v += 0.1;
    const col = tone(pal, v, x, y);
    return hash(pn, c, s + 1) > 0.975 ? mix(col, 0x5a7a3a, 0.3) : col;
  });
}
// sadeltak från gatan: pannorna, nocken med nockpannor, hängrännan i zink och skuggan på väggen under takfoten
function sadeltak(P, x0, x1, top, rh, pal, s) {
  pannor(P, x0 - 3, x1 + 3, top - rh + 2, top - 1, pal, s);
  P.hl(x0 - 3, top - rh, x1 - x0 + 7, pal[4]); P.hl(x0 - 3, top - rh + 1, x1 - x0 + 7, pal[2]);
  for (let x = x0 - 2; x <= x1 + 2; x += 5) { P.px(x, top - rh - 1, pal[3]); P.px(x + 1, top - rh - 1, pal[3]); P.px(x + 2, top - rh - 1, pal[2]); }
  P.hl(x0 - 4, top - 1, x1 - x0 + 9, ZINK[4]); P.hl(x0 - 4, top, x1 - x0 + 9, ZINK[2]); P.hl(x0 - 3, top + 1, x1 - x0 + 7, ZINK[0]);
  P.darken(x0, top + 2, x1 - x0 + 1, 1, 0.72); P.darken(x0, top + 3, x1 - x0 + 1, 1, 0.84); P.darken(x0, top + 4, x1 - x0 + 1, 1, 0.93);
}
// trappgavel: gaveln stiger i steg upp till en spets, kanten i tegel, varje steg täckt av en stenplatta,
// ankarjärn på väggen och en liten lucka högst upp
function trappgavel(P, x0, x1, top, rh, W, s, natt, lit) {
  const cx = (x0 + x1) >> 1, hw = (x1 - x0) >> 1, n = 5, st = [];
  for (let k = 0; k < n; k++) {
    const yb = top - 1 - Math.round(k * rh / n), yt = top - Math.round((k + 1) * rh / n), half = Math.round(hw * (1 - k / n)) + 2;
    st.push({ yb, yt, half });
    for (let y = yt; y <= yb; y++) for (let x = cx - half; x <= cx + half; x++) {
      const e = x - (cx - half), e2 = cx + half - x;
      if (e < 3 || e2 < 3) {
        const row = Math.floor((yb - y) / 3), ry = (yb - y) % 3;
        P.px(x, y, ry === 2 ? FOGT : tone(BRICK, (e < 3 ? 0.74 : 0.4) + (ry === 0 ? -0.08 : 0.06) - (e === 0 || e2 === 0 ? 0.1 : 0) + (hash(row, e < 3 ? 0 : 1, s + k) - 0.5) * 0.1, x, y));
      } else P.px(x, y, W(x, y));
    }
  }
  for (let k = 0; k < n; k++) {   // avtäckningen: en stenplatta på varje steg (ljus ovansida, skugga under)
    const { yt, half } = st[k], inner = k + 1 < n ? st[k + 1].half : 0;
    for (const side of [-1, 1]) {
      const a = side < 0 ? cx - half - 1 : cx + inner, b = side < 0 ? cx - inner : cx + half + 1;
      P.hl(a, yt - 2, b - a + 1, STEN[4]); P.hl(a, yt - 1, b - a + 1, side < 0 ? STEN[2] : STEN[1]);
      P.darken(a + 1, yt, b - a - 1, 1, 0.8);
    }
  }
  const tt = st[n - 1].yt;
  P.rect(cx - 2, tt - 5, 5, 3, STEN[2]); P.hl(cx - 2, tt - 5, 5, STEN[4]); P.px(cx, tt - 7, STEN[3]); P.px(cx, tt - 6, STEN[1]);
  // ankarjärnen (S-formade) på gaveln
  for (const ax of [cx - (hw >> 1) - 2, cx + (hw >> 1) - 2]) spr(P, ax, top - 10, ['k.k', '.k.', '.K.', '.k.', 'k.k'], { k: JARN[2], K: JARN[4] });
  fonster(P, cx - 3, top - rh + 14, 7, 8, { natt, valv: true, lucka: null }, lit);
}
// vanlig gavel (triangel) med vindskivor i vitmålat trä och en liten lucka
function gavel(P, x0, x1, top, rh, W, natt, lit) {
  const cx = (x0 + x1) >> 1, hw = (x1 - x0) >> 1;
  for (let y = top - 1; y >= top - rh; y--) {
    const u = (top - 1 - y) / (rh - 1), half = Math.round((hw + 3) * (1 - u));
    for (let x = cx - half; x <= cx + half; x++) {
      const l = x - (cx - half), r = cx + half - x;
      P.px(x, y, l === 0 ? VIT[2] : l === 1 ? VIT[4] : l === 2 ? VIT[3] : r === 0 ? VIT[0] : r === 1 ? VIT[2] : r === 2 ? VIT[3] : W(x, y));
    }
    if (half > 3) { P.px(cx - half + 3, y, 0x000000, 0.12); }
  }
  P.rect(cx - 1, top - rh - 2, 3, 2, VIT[3]); P.px(cx, top - rh - 3, VIT[4]);
  fonster(P, cx - 3, top - rh + 12, 7, 8, { natt, lucka: null }, lit);
}
// fönster: omfattning (en ljus list runt om), karm, glas med spegling, smyg (nischens skugga), spröjs, luckor,
// fönsterbleck i zink med skugga under, blomlåda; valv = rund överkant
function fonster(P, x, y, w, h, o, lit) {
  const lyser = o.natt && (o.lyser ?? hash(x, y, 9) > 0.35), R = o.sten ? STEN : VIT;
  if (o.omf) fyll(P, x - 3, y - 3, x + w + 2, y + h, (X, Y) => (X >= x - 1 && X <= x + w && Y >= y - 1 ? null : X < x - 1 || Y < y - 1 ? o.omf[4] : o.omf[2]));
  if (o.lucka) for (const lx of [x - 6, x + w + 2]) {
    fyll(P, lx, y - 1, lx + 3, y + h, (X, Y) => (X === lx ? o.lucka[3] : X === lx + 3 ? o.lucka[0] : (Y - y) % 4 === 1 ? o.lucka[1] : o.lucka[2]));
    P.px(lx + (lx < x ? 3 : 0), y + 1, JARN[3]); P.px(lx + (lx < x ? 3 : 0), y + h - 2, JARN[3]);
    P.darken(lx + 1, y + h + 1, 3, 1, 0.85);
  }
  P.rect(x - 1, y - 1, w + 2, h + 2, R[2]); P.hl(x - 1, y - 1, w + 2, R[4]); P.vl(x - 1, y, h + 1, R[3]); P.vl(x + w, y, h + 1, R[1]);
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => {
    const u = (Y - y) / Math.max(1, h - 1);
    if (lyser) return tone(GLN, 0.9 - u * 0.4, X, Y);
    if (o.natt) return tone(GLM, 0.55 - u * 0.3, X, Y);
    let v = 0.84 - u * 0.5; if ((((X * 2 - Y * 3) % 19) + 19) % 19 < 2) v += 0.22;
    return tone(GLD, v, X, Y);
  });
  if (!lyser) { P.hl(x, y, w, 0x0a1020, 0.4); P.vl(x, y + 1, h - 1, 0x0a1020, 0.28); }   // smygen
  if (o.valv) {
    for (let i = 0; i < w; i++) { const d = Math.abs(i - (w - 1) / 2), hh = Math.round(d * d / (w * 0.9)); for (let j = 0; j < hh; j++) P.px(x + i, y + j, R[2]); if (hh > 0) P.px(x + i, y + hh - 1, i < w / 2 ? R[3] : R[1]); }
    P.hl(x - 1, y - 2, w + 2, R[3]); P.hl(x, y - 3, w, R[4]);
  }
  if (o.spröjs !== false) { const mx = x + (w >> 1); P.vl(mx, y, h, R[3]); P.vl(mx + 1, y + 1, h - 1, R[1], 0.5); if (h > 7) { P.hl(x, y + (h >> 1), w, R[3]); P.hl(x, y + (h >> 1) + 1, w, R[1], 0.4); } }
  if (o.gardin) { for (let j = 0; j < h; j++) { P.px(x, y + j, o.gardin); P.px(x + w - 1, y + j, mul(o.gardin, 0.86)); if (j < 2) P.hl(x, y + j, w, o.gardin, 0.7); } }
  P.hl(x - 2, y + h + 1, w + 4, ZINK[4]); P.hl(x - 2, y + h + 2, w + 4, ZINK[1]);
  P.darken(x - 1, y + h + 3, w + 2, 1, 0.8); P.darken(x - 1, y + h + 4, w + 2, 1, 0.92);
  if (o.blom) blomlada(P, x - 1, y + h + 1, w + 2, BLOMFARG[(hash(x, y, 6) * 4) | 0]);
  if (lyser && lit) lit.push([x, y, w, h]);
}
// välvd dörr i trä: portal i sten med ljus vänsterkant, två speglar (fyllningar) per blad, järnbeslag och handtag,
// trappsteg i sten och en lykta bredvid
function dorr(P, x0, x1, pal, o, natt, lit) {
  const w = x1 - x0 + 1, h = o.h || 22, y0 = -h, K = o.karm || STEN;
  const bage = (i, W) => { const d = Math.abs(i - (W - 1) / 2); return Math.round(d * d / (W * 0.7)); };
  for (let X = x0 - 3; X <= x1 + 3; X++) for (let Y = y0 - 4; Y < 0; Y++) {   // portalen
    const i = X - (x0 - 3); if (Y - (y0 - 4) < bage(i, w + 6)) continue;
    if (X >= x0 && X <= x1 && Y >= y0) continue;
    P.px(X, Y, X < x0 - 1 ? K[4] : X < x0 ? K[3] : X > x1 + 1 ? K[1] : X > x1 ? K[2] : Y - (y0 - 4) === bage(i, w + 6) ? K[4] : K[3]);
  }
  const mitt = w >= 14 ? x0 + (w >> 1) : -99;
  fyll(P, x0, y0, x1, -1, (X, Y) => {
    if (Y - y0 < bage(X - x0, w)) return K[1];                                            // valvets insida i skugga
    if (X === x0 || Y - y0 === bage(X - x0, w)) return pal[0];                            // smygen
    if (X === mitt) return pal[0];
    const l0 = X < mitt || mitt < 0 ? x0 + 1 : mitt + 1, l1 = X < mitt ? mitt - 1 : x1, lw = l1 - l0 + 1;
    const ix = X - l0, py = o.glas ? y0 + 8 : y0 + 4, pm = py + ((-2 - py) >> 1);
    const inP = ix >= 1 && ix <= lw - 2 && Y >= py && Y <= -3 && Y !== pm;
    if (inP) { const top = Y === py || Y === pm + 1, left = ix === 1, bot = Y === -3 || Y === pm - 1, right = ix === lw - 2; return top || left ? pal[1] : bot || right ? pal[3] : pal[2]; }
    return ix === 0 ? pal[3] : pal[2];
  });
  P.hl(x0 + 1, y0 + 6, Math.min(8, w - 2), JARN[2]); P.hl(x0 + 1, -8, Math.min(8, w - 2), JARN[2]);
  for (const bx of [x0 + 2, x0 + 5]) { P.px(bx, y0 + 6, JARN[4]); P.px(bx, -8, JARN[4]); }
  P.px(x1 - 3, -11, MASS[3]); P.px(x1 - 2, -11, MASS[1]); P.px(x1 - 3, -10, MASS[1]);
  if (o.glas) { fyll(P, x0 + 2, y0 + 2, x1 - 2, y0 + 5, (X, Y) => (natt ? tone(GLN, 0.8, X, Y) : tone(GLD, 0.78 - (Y - y0 - 2) * 0.12, X, Y))); P.hl(x0 + 2, y0 + 6, w - 4, pal[0]); if (natt && lit) lit.push([x0 + 2, y0 + 2, w - 4, 4]); }
  // trappstegen: två steg i sten med ljus framkant
  P.hl(x0 - 3, 0, w + 6, STEN[4]); P.hl(x0 - 3, 1, w + 6, STEN[1]); P.hl(x0 - 5, 2, w + 10, STEN[3]); P.hl(x0 - 5, 3, w + 10, STEN[0]);
  P.px(x0 - 3, 0, STEN[3]); P.px(x0 - 5, 2, STEN[2]);
  if (o.lykta !== false) lykta(P, x1 + 7, y0 + 4, natt, lit);
}
// vägglykta i smide
function lykta(P, x, y, natt, lit) {
  P.hl(x - 3, y - 1, 3, JARN[2]); P.px(x - 3, y, JARN[2]); P.px(x - 3, y - 2, JARN[3]);
  P.rect(x - 1, y, 3, 5, JARN[1]); P.hl(x - 2, y - 1, 5, JARN[3]); P.px(x, y - 2, JARN[3]); P.px(x - 1, y - 1, JARN[4]);
  P.rect(x, y + 1, 1, 3, natt ? 0xffe8a0 : 0xd8e8f0); P.px(x - 1, y + 1, natt ? 0xffd070 : 0xa8b8c8); P.px(x, y + 5, JARN[2]);
  if (natt && lit) lit.push([x, y + 1, 1, 3]);
}
// hängskylt på smidesarm: en liten bild (rows + pal) i en ram
function hangskylt(P, x, y, rows, pal, ram = MASS) {
  P.hl(x - 10, y, 11, JARN[2]); P.hl(x - 9, y - 1, 9, JARN[3], 0.5); P.px(x - 10, y - 1, JARN[3]); P.px(x - 10, y + 1, JARN[3]); P.px(x - 1, y + 1, JARN[2]);
  for (let k = 0; k < 3; k++) P.px(x - 8 + k * 2, y + 1 + (k & 1), JARN[2]);   // snirkeln under armen
  const w = rows[0].length + 4, h = rows.length + 4, lx = x - (w >> 1);
  fyll(P, lx, y + 2, lx + w - 1, y + 1 + h, (X, Y) => (X === lx || Y === y + 2 ? ram[3] : X === lx + w - 1 || Y === y + 1 + h ? ram[1] : 0x2a2420));
  spr(P, lx + 2, y + 4, rows, pal);
}
// skorsten i tegel: ljus vänsterkant, mörk högerkant, skift med murbruk och en täckplatta i sten
function skorsten(P, x, y, h) {
  fyll(P, x, y, x + 5, y + h - 1, (X, Y) => { const ry = (Y - y) % 3; if (ry === 2) return FOGT; return BRICK[X === x ? 3 : X === x + 5 ? 1 : 2]; });
  P.hl(x - 1, y - 2, 8, STEN[4]); P.hl(x - 1, y - 1, 8, STEN[2]); P.hl(x + 1, y - 3, 4, JARN[1]);
  P.darken(x + 6, y + 1, 1, h - 1, 0.75);
}
// namnskylt målad på fasaden (en bräda med ljus överkant och mörk underkant)
function namnskylt(P, cx, y, s, bg, fg, kant) {
  const F2 = textW(BIG, s) <= 120 ? BIG : SMALL, tw = textW(F2, s), sw = tw + 10, x0 = cx - (sw >> 1), y1 = y + F2.h + 5;
  fyll(P, x0, y, x0 + sw - 1, y1, (X, Y) => (X === x0 || X === x0 + sw - 1 || Y === y || Y === y1) ? kant : Y === y + 1 ? mix(bg, VARM, 0.18) : Y === y1 - 1 ? mul(bg, 0.8) : bg);
  P.darken(x0 + 1, y1 + 1, sw, 1, 0.8);
  skylttext(P, F2, s, cx - (tw >> 1), y + 3, fg, mul(bg, 0.6), null);
}
// ---------------------------------------------------------------- sakerna framför husen (står på gatan, skugga till höger)
const skuggaMark = (P, x, w) => { P.hl(x + 1, 0, w, KANT, 0.26); P.hl(x + 2, 1, w, KANT, 0.14); };
function kruka(P, x, typ = 0) {   // stor kruka i terrakotta med en klippt buske (typ 1: blommor)
  skuggaMark(P, x, 9);
  fyll(P, x, -6, x + 7, -1, (X, Y) => (Y === -6 ? TERR[4] : X === x ? TERR[3] : X === x + 7 ? TERR[1] : Y === -1 ? TERR[1] : TERR[2]));
  P.hl(x - 1, -7, 10, TERR[3]); P.hl(x - 1, -6, 10, TERR[2]);
  for (let y = -15; y <= -7; y++) for (let X = x - 1; X <= x + 8; X++) {
    const d = Math.hypot((X - x - 3.5) / 5, (y + 11) / 4.4); if (d > 1) continue;
    const l = ((X - x - 3.5) / 5 + (y + 11) / 4.4);
    P.px(X, y, tone(BLAD, 0.62 - l * 0.32 - (d > 0.8 ? 0.1 : 0), X, y));
  }
  if (typ === 1) for (const [i, j] of [[1, -13], [5, -14], [3, -11], [6, -10], [0, -10]]) { P.px(x + i, j, 0xf06aa0); P.px(x + i + 1, j, 0xffb0d0); }
}
function tunna(P, x) {   // tunna i ek med järnband
  skuggaMark(P, x, 9);
  for (let j = 0; j < 11; j++) {
    const y = -11 + j, bul = j > 1 && j < 9 ? 1 : 0;
    for (let i = -bul; i < 8 + bul; i++) {
      const u = (i + bul) / (7 + bul * 2);
      let c = j === 0 ? TRA[4] : TRA[u < 0.2 ? 3 : u > 0.8 ? 0 : (i % 3 === 2 ? 1 : 2)];
      if (j === 2 || j === 8) c = u < 0.3 ? JARN[4] : JARN[2];
      P.px(x + i, y, c);
    }
  }
  P.hl(x + 1, -12, 6, TRA[3]);
}
function lada(P, x, w, inne) {   // trälåda (med äpplen, böcker eller lyktor i)
  skuggaMark(P, x, w + 1);
  fyll(P, x, -7, x + w - 1, -1, (X, Y) => (X === x ? TRA[4] : X === x + w - 1 ? TRA[1] : Y === -7 ? TRA[4] : Y === -4 ? TRA[1] : TRA[3]));
  P.line(x + 1, -2, x + w - 2, -6, TRA[2]);
  if (inne) for (let i = 1; i < w - 1; i += 2) { P.px(x + i, -8, inne[(i >> 1) % inne.length]); P.px(x + i + 1, -8, mul(inne[(i >> 1) % inne.length], 0.8)); P.px(x + i, -9, mix(inne[(i >> 1) % inne.length], VARM, 0.3)); }
}
function cykel(P, x, farg) {   // cykel lutad mot väggen
  skuggaMark(P, x, 17);
  const ring = (cx) => { for (let a = 0; a < 24; a++) { const an = a / 24 * Math.PI * 2, X = Math.round(cx + Math.cos(an) * 4), Y = Math.round(-5 + Math.sin(an) * 4); P.px(X, Y, an > Math.PI * 0.9 && an < Math.PI * 1.6 ? JARN[4] : JARN[1]); } P.px(cx, -5, ZINK[3]); };
  ring(x + 4); ring(x + 15);
  P.line(x + 4, -5, x + 8, -10, farg); P.line(x + 8, -10, x + 14, -10, farg); P.line(x + 15, -5, x + 13, -12, farg); P.line(x + 4, -5, x + 9, -5, farg); P.line(x + 9, -5, x + 14, -10, farg);
  P.hl(x + 6, -11, 4, JARN[1]); P.hl(x + 12, -13, 4, JARN[2]); P.px(x + 9, -5, JARN[3]);
  P.hl(x + 15, -9, 4, TRA[2]);   // pakethållare med en korg
  fyll(P, x + 16, -12, x + 20, -9, (X, Y) => ((X + Y) & 1 ? SAND(3) : SAND(1)));
}
const SAND = (i) => [0x7a5a3a, 0xa07a50, 0xc49c6a, 0xdcbc88, 0xf0dcb0][i];
function tavla(P, x) {   // gatupratare: en svart tavla på ben med en kopp och några krit-rader
  skuggaMark(P, x, 11);
  P.line(x, -1, x + 2, -16, TRA[2]); P.line(x + 10, -1, x + 8, -16, TRA[1]);
  fyll(P, x + 1, -16, x + 9, -5, (X, Y) => (X === x + 1 || Y === -16 ? TRA[3] : X === x + 9 || Y === -5 ? TRA[1] : 0x2a2e2c));
  spr(P, x + 3, -14, ['.www.', 'wwwww', 'wwwwt', '.www.'], { w: 0xf4ecd8, t: 0xd8d0c0 });
  for (const y of [-9, -7]) P.hl(x + 3, y, 5, 0xc8c4b8); P.px(x + 7, -9, 0xf06aa0);
}
function stol(P, x) {   // gammal stol utanför antikaffären
  skuggaMark(P, x, 7);
  P.vl(x, -14, 14, TRA[1]); P.vl(x + 5, -7, 7, TRA[0]); P.vl(x + 1, -7, 7, TRA[2]);
  P.hl(x, -7, 6, TRA[4]); P.hl(x, -6, 6, TRA[2]);
  P.rect(x + 1, -13, 1, 5, TRA[3]); P.hl(x, -14, 3, TRA[4]); P.hl(x, -11, 2, TRA[2]);
  P.rect(x + 1, -9, 4, 2, ROD[2]); P.hl(x + 1, -9, 4, ROD[3]);
}
function glob(P, x) {   // jordglob på fot
  skuggaMark(P, x, 8);
  P.hl(x + 1, -1, 6, TRA[1]); P.vl(x + 4, -6, 5, TRA[2]);
  for (let y = -14; y <= -6; y++) for (let X = x; X <= x + 8; X++) { const d = Math.hypot(X - x - 4, y + 10); if (d > 4.2) continue; const l = (X - x - 4 + y + 10) / 6; P.px(X, y, (hash(X >> 1, y >> 1, 77) > 0.55 ? [0x6ab04a, 0x4a9a3a, 0x2e6a2a] : [0x8cc4f0, 0x5890e8, 0x285ec0])[l < -0.3 ? 0 : l > 0.3 ? 2 : 1]); }
  for (let a = 0; a < 12; a++) { const an = Math.PI * (0.6 + a / 14); P.px(Math.round(x + 4 + Math.cos(an) * 5.5), Math.round(-10 + Math.sin(an) * 5.5), MASS[3]); }
}
function lyktstall(P, x, natt) {   // lyktmakarens lyktor på en pall
  skuggaMark(P, x, 15);
  fyll(P, x, -4, x + 14, -1, (X, Y) => (Y === -4 ? TRA[4] : X === x || X === x + 14 ? TRA[1] : TRA[2]));
  for (const [i, j, c] of [[1, -4, 0xffe8a0], [6, -4, 0xa0e0ff], [11, -4, 0xffb060], [4, -11, 0xf0c0ff]]) {
    P.rect(x + i, j - 6, 4, 6, JARN[1]); P.hl(x + i - 1, j - 7, 6, JARN[3]); P.px(x + i + 2, j - 8, JARN[3]); P.px(x + i + 1, j - 9, JARN[2]);
    P.rect(x + i + 1, j - 5, 2, 4, natt ? c : mix(c, 0xd8e8f0, 0.6)); P.px(x + i + 1, j - 5, natt ? VARM : 0xf0f4f8);
  }
}
function kvast(P, x) { P.line(x, -1, x + 4, -16, TRA[3]); P.line(x + 1, -1, x + 5, -16, TRA[1]); fyll(P, x - 2, -4, x + 3, -1, (X, Y) => ((X + Y) & 1 ? SAND(2) : SAND(4))); skuggaMark(P, x - 2, 6); }
function urna(P, x) {   // stenurna med en buxbom (museet och biblioteket)
  skuggaMark(P, x, 11);
  fyll(P, x + 2, -4, x + 8, -1, (X) => STEN[X === x + 2 ? 4 : X === x + 8 ? 1 : 2]); P.hl(x + 1, -5, 9, STEN[4]);
  fyll(P, x, -10, x + 10, -6, (X, Y) => STEN[X === x ? 4 : X === x + 10 ? 1 : Y === -10 ? 4 : 3]); P.hl(x - 1, -11, 13, STEN[4]); P.hl(x - 1, -10, 13, STEN[2]);
  for (let y = -20; y <= -11; y++) for (let X = x; X <= x + 10; X++) { const d = Math.hypot((X - x - 5) / 5.5, (y + 15) / 5); if (d > 1) continue; const l = (X - x - 5) / 5.5 + (y + 15) / 5; P.px(X, y, tone(BLAD, 0.6 - l * 0.3 - (d > 0.82 ? 0.12 : 0), X, y)); }
}
function klotrad(P, x) {   // lagerträd i kruka (teaterns entré)
  skuggaMark(P, x, 9);
  fyll(P, x, -6, x + 7, -1, (X, Y) => (Y === -6 ? JARN[4] : X === x ? JARN[3] : X === x + 7 ? JARN[0] : JARN[2]));
  P.vl(x + 3, -16, 10, TRA[2]); P.vl(x + 4, -16, 10, TRA[0]);
  for (let y = -27; y <= -15; y++) for (let X = x - 2; X <= x + 9; X++) { const d = Math.hypot((X - x - 3.5) / 6, (y + 21) / 6); if (d > 1) continue; const l = (X - x - 3.5) / 6 + (y + 21) / 6; P.px(X, y, tone(BLAD, 0.66 - l * 0.32 - (d > 0.84 ? 0.12 : 0), X, y)); }
}
// gränden mellan husen: grannväggen i skugga ner till marken (annars syns ett tomt hål mellan husen)
function grand(P, x1, gap, top, pal) {
  for (let y = top; y < 0; y++) for (let i = 1; i <= gap; i++) P.px(x1 + i, y, i === 1 ? pal[0] : mix(mul(pal[0], 0.7), KANT, 0.45));
  for (let i = 1; i <= gap; i++) { P.px(x1 + i, -1, mix(STEN[0], KANT, 0.3)); P.px(x1 + i, -2, mix(STEN[1], KANT, 0.4)); }
}
// konturen: en mörkare ton av grannfärgen (hård uppe/vänster, mjukare nere/höger) – aldrig svart
function selout(P) {
  const { w, h, d } = P, add = [];
  const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 200;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3]) continue;
    let nx, ny;
    if (A(x, y + 1)) { nx = x; ny = y + 1; } else if (A(x + 1, y)) { nx = x + 1; ny = y; } else if (A(x, y - 1)) { nx = x; ny = y - 1; } else if (A(x - 1, y)) { nx = x - 1; ny = y; } else continue;
    const i = (ny * w + nx) * 4, c = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    add.push(x, y, mix(mul(c, 0.42), KANT, 0.4), A(x, y - 1) || A(x - 1, y) ? 1 : 0.75);
  }
  for (let i = 0; i < add.length; i += 4) P.px(add[i] + P.ox, add[i + 1] + P.oy, add[i + 2], add[i + 3]);
}

// ---------------------------------------------------------------- husen
const NASTA = {};
HUSLISTA.forEach((id, i) => { const n = HUS[HUSLISTA[i + 1]]; if (n) NASTA[id] = n; });
export function husBild(id, natt) {
  const H = HUS[id], w = H.w, h = H.h;
  return bild(`gs|${id}|${natt ? 1 : 0}`, w + 16, h + 46, 8, h + 42, (P) => {
    const lit = [], s = 11 + w, x0 = 0, x1 = w - 1, d0 = H.door.x0 - H.x, d1 = H.door.x1 - H.x, cx = w >> 1;
    const typ = H.typ, nx = NASTA[id], gap = nx ? Math.min(7, nx.x - (H.x + w)) : 0;
    let gpal = STEN, gtop = -h + 40;
    if (typ === 'port') {
      // STADSPORTEN: stentorn med valv, urtavla, tinnar och en flagga
      sten(P, x0, -h + 10, x1, -1, GRASTEN, s);
      for (let i = 0; i < w; i += 8) fyll(P, i, -h + 4, i + 4, -h + 10, (X, Y) => (Y === -h + 4 ? GRASTEN[4] : X === i ? GRASTEN[3] : X === i + 4 ? GRASTEN[1] : GRASTEN[2]));
      P.hl(x0, -h + 10, w, GRASTEN[0]); P.hl(x0, -h + 11, w, GRASTEN[4]);
      for (let y = -36; y < 0; y++) { const half = y > -30 ? 18 : Math.round(Math.sqrt(Math.max(0, 1 - ((y + 30) / 6) ** 2)) * 18); for (let x = cx - half; x <= cx + half; x++) P.px(x, y, y < -28 || x < cx - half + 3 ? 0x2e3a2a : y > -8 ? (y > -4 ? GR2[2] : GR2[1]) : 0x48603e); P.px(cx - half - 1, y, GRASTEN[4]); P.px(cx - half - 2, y, GRASTEN[3]); P.px(cx + half + 1, y, GRASTEN[1]); }
      for (let x = cx - 16; x <= cx + 16; x += 4) { P.vl(x, -34, 6, JARN[2]); P.px(x, -28, JARN[4]); P.px(x + 1, -33, JARN[3]); } P.hl(cx - 16, -32, 33, JARN[1]);   // fällgallret uppdraget
      for (let x = cx - 18; x <= cx + 18; x += 4) { P.px(x, -37, GRASTEN[4]); P.px(x + 1, -37, GRASTEN[3]); P.px(x + 2, -37, GRASTEN[3]); P.px(x + 3, -37, GRASTEN[0]); }   // valvstenarna
      P.rect(cx - 10, -24, 20, 1, 0x3a5a2a, 0.5);
      for (let j = 0; j < 13; j++) for (let i = 0; i < 13; i++) { const d = Math.hypot(i - 6, j - 6); if (d < 6.5) P.px(cx - 6 + i, -h + 24 + j, d > 5.4 ? (i + j < 12 ? MASS[3] : MASS[1]) : natt ? 0xf8e8a8 : VARM); }
      P.vl(cx, -h + 27, 4, JARN[0]); P.hl(cx, -h + 30, 3, JARN[0]);
      fonster(P, cx - 4, -h + 46, 9, 10, { natt, valv: true, sten: true, lucka: null }, lit);
      fonster(P, cx - 4, -h + 70, 9, 10, { natt, valv: true, sten: true, lucka: null }, lit);
      P.vl(cx, -h - 2, 8, JARN[2]); for (let k = 0; k < 5; k++) P.px(cx + 1 + k, -h - 2 + (k > 2 ? 1 : 0), k < 3 ? GUL[3] : BLA[2]); for (let k = 0; k < 5; k++) P.px(cx + 1 + k, -h - 1 + (k > 2 ? 1 : 0), k < 3 ? GUL[2] : BLA[1]);
      lykta(P, cx - 22, -14, natt, lit); lykta(P, cx + 24, -14, natt, lit);
      gpal = GRASTEN; gtop = -h + 12;
    } else if (typ === 'valv') {
      // VALVET: ett valv genom huset ovanför (mörk gång med trappsteg – marken) och huset ovanpå i puts
      const W = vaggTon(PUTS.kalk, -h, w);
      puts(P, x0 - 2, -h, x1 + 2, -1, W, PUTS.kalk, s);
      for (let y = -34; y < 0; y++) { const half = y > -28 ? 15 : Math.round(Math.sqrt(Math.max(0, 1 - ((y + 28) / 6) ** 2)) * 15); for (let x = cx - half; x <= cx + half; x++) P.px(x, y, mix(0x2a2226, 0x4a4038, Math.min(1, (y + 34) / 30) * (x < cx ? 0.7 : 1))); P.px(cx - half - 1, y, STEN[4]); P.px(cx - half - 2, y, STEN[3]); P.px(cx + half + 1, y, STEN[1]); P.px(cx + half + 2, y, STEN[2]); }
      for (let x = cx - 15; x <= cx + 15; x += 3) { P.px(x, -36, STEN[4]); P.px(x + 1, -36, STEN[3]); P.px(x + 2, -36, STEN[1]); }
      lykta(P, cx, -20, natt, lit);
      fonster(P, cx - 5, -h + 14, 10, 10, { natt, lucka: GRON, blom: true, omf: PUTS.kalk }, lit);
      sadeltak(P, x0 - 2, x1 + 2, -h + 4, 18, TEGEL, s);
      gpal = PUTS.kalk;
    } else if (typ === 'bibliotek') {
      sten(P, x0, -h + 26, x1, -1, GRASTEN, s);
      sockel(P, x0, x1, s, 8);
      // balustrad och attika
      P.hl(x0 - 2, -h + 26, w + 4, STEN[4]); P.hl(x0 - 2, -h + 27, w + 4, STEN[2]); P.darken(x0, -h + 28, w, 1, 0.8);
      for (let x = x0 + 2; x < x1 - 1; x += 5) fyll(P, x, -h + 20, x + 2, -h + 25, (X, Y) => (X === x ? STEN[4] : X === x + 2 ? STEN[1] : Y === -h + 22 ? STEN[2] : STEN[3]));
      P.hl(x0 - 2, -h + 18, w + 4, STEN[4]); P.hl(x0 - 2, -h + 19, w + 4, STEN[2]);
      fyll(P, x0 + 4, -h + 2, x1 - 4, -h + 17, (X, Y) => (Y === -h + 2 ? STEN[4] : X === x0 + 4 ? STEN[3] : X === x1 - 4 ? STEN[1] : STEN[2]));
      skylttext(P, BIG, $t('BIBLIOTEK'), cx - (textW(BIG, $t('BIBLIOTEK')) >> 1), -h + 6, STEN[4], STEN[0], null);
      // två välvda fönster per sida fulla av böcker, kolonner vid porten
      for (const fx of [x0 + 14, x0 + 48, x1 - 60, x1 - 26]) {
        fonster(P, fx, -h + 36, 14, 24, { natt, valv: true, sten: true, lucka: null, spröjs: false, lyser: true }, lit);
        for (let j = 0; j < 3; j++) for (let i = 0; i < 12; i++) if (hash(fx + i, j, 3) > 0.3) { const bc = [0x8a2a2a, 0x2a4a8a, 0x4a7a3a, 0xc8a040, 0x6a3a7a][(hash(fx + i, j, 5) * 5) | 0], bh = 5 + (hash(i, j, 4) * 2 | 0); P.rect(fx + 1 + i, -h + 40 + j * 7 + (7 - bh), 1, bh, bc); P.px(fx + 1 + i, -h + 40 + j * 7 + (7 - bh), mix(bc, VARM, 0.35)); }
        for (let j = 0; j < 3; j++) P.hl(fx + 1, -h + 47 + j * 7, 12, TRA[1]);
      }
      for (const fx of [x0 + 14, x0 + 48, x1 - 60, x1 - 26]) fonster(P, fx, -24, 14, 12, { natt, sten: true, lucka: null, lyser: true }, lit);
      for (const kx of [d0 - 10, d1 + 6]) { fyll(P, kx, -h + 66, kx + 5, -9, (X) => STEN[X === kx ? 4 : X === kx + 5 ? 1 : X === kx + 1 ? 3 : X === kx + 4 ? 2 : 3]); P.rect(kx - 1, -h + 64, 8, 3, STEN[3]); P.hl(kx - 1, -h + 64, 8, STEN[4]); P.rect(kx - 1, -12, 8, 4, STEN[2]); P.hl(kx - 1, -12, 8, STEN[4]); }
      dorr(P, d0, d1, TRA, { h: 30, karm: STEN, glas: true, lykta: false }, natt, lit);
      lykta(P, d0 - 16, -30, natt, lit); lykta(P, d1 + 12, -30, natt, lit);
      gpal = GRASTEN; gtop = -h + 28;
    } else if (typ === 'museum') {
      const W = vaggTon(PUTS.kalk, -h, w);
      puts(P, x0, -h + 40, x1, -1, W, PUTS.kalk, s);
      sockel(P, x0, x1, s, 8);
      // tympanon med årtal och kolonner, vepa, trappa
      for (let y = -h + 40; y >= -h + 2; y--) { const u = (-h + 40 - y) / 38, half = Math.round((w / 2 + 2) * (1 - u)); for (let x = cx - half; x <= cx + half; x++) P.px(x, y, x <= cx - half + 2 ? STEN[4] : x >= cx + half - 2 ? STEN[2] : x <= cx - half + 4 ? STEN[1] : KALK[3]); }
      skylttext(P, SMALL, '1699', cx - 8, -h + 24, STEN[1], KALK[4], null);
      P.hl(x0 - 3, -h + 40, w + 6, STEN[4]); P.hl(x0 - 3, -h + 41, w + 6, STEN[3]); P.hl(x0 - 3, -h + 42, w + 6, STEN[1]); P.darken(x0, -h + 43, w, 2, 0.8);
      for (let k = 0; k < 6; k++) { const kx = x0 + 12 + k * ((w - 30) / 5 | 0); if (Math.abs(kx - cx) < 24) continue; fyll(P, kx, -h + 44, kx + 7, -9, (X) => STEN[X === kx ? 4 : X === kx + 7 ? 1 : X === kx + 1 ? 3 : (X - kx) % 3 === 2 ? 2 : 3]); P.rect(kx - 1, -h + 42, 10, 3, STEN[3]); P.hl(kx - 1, -h + 42, 10, STEN[4]); P.rect(kx - 1, -10, 10, 2, STEN[2]); P.hl(kx - 1, -10, 10, STEN[4]); }
      for (const fx of [x0 + 24, x1 - 36]) fonster(P, fx, -h + 56, 14, 18, { natt, sten: true, lucka: null, lyser: true }, lit);
      // vepan
      fyll(P, cx - 22, -h + 48, cx + 22, -h + 86, (X, Y) => (X === cx - 22 || Y === -h + 48 ? MASS[3] : X === cx + 22 ? MASS[1] : X === cx - 21 ? ROD[3] : X === cx + 21 ? ROD[1] : ROD[2]));
      for (let k = 0; k < 9; k++) { P.px(cx - 22 + k * 5 + 2, -h + 87, ROD[1]); P.px(cx - 22 + k * 5 + 2, -h + 88, MASS[3]); }
      skylttext(P, SMALL, $t('KONST'), cx - (textW(SMALL, $t('KONST')) >> 1), -h + 56, 0xfff0a0, ROD[0], null);
      spr(P, cx - 6, -h + 66, ['.yyyy.', 'yBBBBy', 'yBwwBy', 'yBwwBy', 'yBBBBy', '.yyyy.'], { y: 0xe8c040, B: 0x3a5a8a, w: 0xf0d8a0 });
      namnskylt(P, cx, -h + 92, H.namn, MASS[2], 0x2a2420, MASS[0]);
      dorr(P, d0, d1, [0x2a3a4a, 0x3a5060, 0x4a6878, 0x6a8898, 0x8aa8b8], { h: 32, karm: STEN, glas: true, lykta: false }, natt, lit);
      for (let k = 0; k < 3; k++) { P.hl(d0 - 8 - k * 3, 2 + k * 2 - 2, d1 - d0 + 17 + k * 6, STEN[4]); P.hl(d0 - 8 - k * 3, 3 + k * 2 - 2, d1 - d0 + 17 + k * 6, STEN[1]); }
      urna(P, x0 + 30); urna(P, x1 - 40);
      gpal = PUTS.kalk;
    } else if (typ === 'teater') {
      const W = vaggTon(PUTS.rosa, -h + 30, w);
      puts(P, x0, -h + 30, x1, -1, W, PUTS.rosa, s);
      sadeltak(P, x0, x1, -h + 30, 22, SKIFFER, s);
      skorsten(P, x1 - 20, -h + 2, 10);
      for (const tx of [x0 + 40, x1 - 46]) { fyll(P, tx, -h + 12, tx + 10, -h + 26, (X, Y) => (Y === -h + 12 ? SKIFFER[4] : X === tx ? SKIFFER[3] : X === tx + 10 ? SKIFFER[0] : SKIFFER[2])); fonster(P, tx + 3, -h + 16, 5, 6, { natt, lucka: null, spröjs: false }, lit); }   // takkuporna
      band(P, x0, x1, -h + 66, PUTS.rosa);
      for (let k = 0; k < 5; k++) fonster(P, x0 + 14 + k * ((w - 40) / 4 | 0), -h + 42, 12, 16, { natt, valv: true, lucka: null, gardin: 0xb02838, lyser: true, omf: PUTS.rosa }, lit);
      sockel(P, x0, x1, s, 6);
      // markisen med glödlampor (husLiv), "TEATERN" i guld, affischer och dubbeldörrar
      const my = -46;
      fyll(P, cx - 60, my, cx + 60, my + 14, (X, Y) => (Y === my ? MASS[4] : Y === my + 14 ? MASS[1] : X === cx - 60 ? MASS[3] : X === cx + 60 ? MASS[1] : Y === my + 1 ? ROD[3] : Y === my + 13 ? ROD[1] : ROD[2]));
      skylttext(P, BIG, H.namn, cx - (textW(BIG, H.namn) >> 1), my + 3, 0xfff0a0, ROD[0], 0xffffff);
      P.hl(cx - 62, my + 15, 125, JARN[1]); P.darken(cx - 60, my + 16, 121, 2, 0.82); for (let x = cx - 60; x <= cx + 60; x += 4) P.px(x, my + 16, natt ? 0xfff0a0 : 0xd8d8c8);
      for (const px of [x0 + 8, x1 - 30]) {
        fyll(P, px - 1, -35, px + 23, -5, (X, Y) => (X === px - 1 || Y === -35 ? MASS[4] : X === px + 23 || Y === -5 ? MASS[1] : null));
        fyll(P, px, -34, px + 22, -6, (X, Y) => (X === px || X === px + 22 || Y === -34 || Y === -6) ? MASS[2] : tone(px < cx ? BLA : GRON, 0.78 - (Y + 34) * 0.012, X, Y));
        spr(P, px + 7, -28, ['..kk..', '.kkkk.', '.kwwk.', '..kk..', 'kkkkkk', '.kkkk.', '.k..k.'], { k: px < cx ? 0xf0c030 : 0xf4f1ea, w: 0x1c1a20 }); P.hl(px + 3, -12, 16, 0xfff0a0); P.hl(px + 5, -10, 12, 0xfff0a0, 0.6);
      }
      dorr(P, d0, d0 + ((d1 - d0) >> 1), ROD, { h: 26, karm: MASS, glas: true, lykta: false }, natt, lit);
      dorr(P, d0 + ((d1 - d0) >> 1) + 1, d1, ROD, { h: 26, karm: MASS, glas: true, lykta: false }, natt, lit);
      lykta(P, d0 - 8, -32, natt, lit); lykta(P, d1 + 10, -32, natt, lit);
      klotrad(P, d0 - 16); klotrad(P, d1 + 9);
      gpal = PUTS.rosa; gtop = -h + 34;
    } else if (typ === 'kafe') {
      const W = vaggTon(PUTS.ockra, -h + 26, w);
      puts(P, x0, -h + 26, x1, -1, W, PUTS.ockra, s);
      sadeltak(P, x0, x1, -h + 26, 24, TEGEL, s); skorsten(P, x0 + 24, -h + 4, 12);
      band(P, x0, x1, -h + 54, PUTS.ockra);
      for (const fx of [x0 + 14, x1 - 26]) fonster(P, fx, -h + 36, 12, 12, { natt, lucka: GRON, blom: true, gardin: 0xf4f1ea, omf: PUTS.ockra }, lit);
      sockel(P, x0, x1, s, 6);
      // skyltfönstret med bakelser och gardiner, menytavlan, koppen på skylten
      fonster(P, x0 + 10, -36, 34, 22, { natt, lucka: null, spröjs: false, gardin: 0xf4e0d0, lyser: true }, lit);
      for (let i = 0; i < 5; i++) { const bx = x0 + 14 + i * 6, bc = [0xf0a0b8, 0xfff8ec, 0xd8a050, 0xf0c030, 0x8a4a2a][i]; P.rect(bx, -22, 4, 3, bc); P.hl(bx, -22, 4, mix(bc, VARM, 0.4)); P.vl(bx + 3, -21, 2, mul(bc, 0.78)); P.px(bx + 1, -23, [0xd82838, 0xf0c030, 0xfff8ec, 0xd82838, 0xf4f1ea][i]); }
      P.hl(x0 + 12, -19, 30, TRA[4]); P.hl(x0 + 12, -18, 30, TRA[1]);
      namnskylt(P, cx, -48, H.namn, GRON[1], 0xfff0a0, GRON[0]);
      hangskylt(P, x1 + 2, -40, ['wwww.', 'wwwwk', 'wwwwk', '.www.', 'kkkkk'], { w: 0xf4f1ea, k: 0x6a4a2a }, MASS);
      dorr(P, d0, d1, GRON, { h: 24, glas: true }, natt, lit);
      lykta(P, d0 - 8, -26, natt, lit);
      stupror(P, x1 - 4, -h + 28, -9);
      kruka(P, d0 - 11, 1); tavla(P, 36);
      gpal = PUTS.ockra; gtop = -h + 30;
    } else if (typ === 'antik') {
      const W = vaggTon(PUTS.bla, -h, w);
      puts(P, x0, -h + 40, x1, -1, W, PUTS.bla, s);
      korsvirke(P, x0, -h + 40, x1, -30, s);
      trappgavel(P, x0, x1, -h + 40, 40, W, s, natt, lit);
      fonster(P, x0 + 12, -h + 50, 10, 11, { natt, lucka: [0x3a2214, 0x5e3a20, 0x86562e, 0xae7640, 0xd29a5c], blom: true }, lit); fonster(P, x1 - 22, -h + 50, 10, 11, { natt, lucka: TRA }, lit);
      sockel(P, x0, x1, s, 6);
      // burspråket: klocka, vas och lampa i fönstret
      fyll(P, x0 + 6, -31, x0 + 44, -1, (X, Y) => (X === x0 + 6 || Y === -31 ? TRA[4] : X === x0 + 44 ? TRA[0] : Y === -30 ? TRA[3] : TRA[2]));
      P.hl(x0 + 5, -33, 41, TRA[3]); P.hl(x0 + 5, -32, 41, TRA[1]);
      fonster(P, x0 + 9, -27, 32, 18, { natt, lucka: null, spröjs: false, lyser: true }, lit);
      spr(P, x0 + 12, -24, ['.kkk.', 'kwwwk', 'kwkwk', 'kwwwk', '.kkk.', '..k..', '.kkk.'], { k: 0x6a4a2a, w: 0xf4f1ea });   // bordsklockan
      spr(P, x0 + 22, -22, ['.bb.', 'bBbb', '.bb.', '.bb.', 'bbbb'], { b: 0x3a7bd5, B: 0xa8ccff });   // vasen
      spr(P, x0 + 30, -26, ['.yyy.', 'yYyyy', '..k..', '..k..', '.kkk.'], { y: 0xf0c030, Y: 0xfff6b4, k: 0x8a6a2a });   // lampan
      P.hl(x0 + 10, -10, 30, TRA[4]);
      hangskylt(P, x1 + 2, -44, ['.kkk.', 'kwwwk', 'kwkwk', 'kwwwk', '.kkk.'], { k: 0x6a4a2a, w: 0xf4f1ea }, MASS);
      namnskylt(P, cx + 10, -42, H.namn, 0x2a2420, 0xf0c030, MASS[1]);
      dorr(P, d0, d1, TRA, { h: 22, glas: true }, natt, lit);
      stol(P, d1 + 12); glob(P, d1 + 22); lada(P, d1 + 31, 9, [0x8a2a2a, 0x2a4a8a, 0xc8a040, 0x4a7a3a]);
      gpal = PUTS.bla;
    } else if (typ === 'guldsmed') {
      const W = vaggTon(PUTS.kalk, -h + 28, w);
      puts(P, x0, -h + 28, x1, -1, W, PUTS.kalk, s);
      korsvirke(P, x0, -h + 28, x1, -32, s);
      sadeltak(P, x0, x1, -h + 28, 26, BRUNTAK, s); skorsten(P, x1 - 18, -h + 4, 12);
      fonster(P, x0 + 12, -h + 40, 10, 11, { natt, lucka: ROD, blom: true }, lit); fonster(P, x1 - 22, -h + 40, 10, 11, { natt, lucka: ROD }, lit);
      sockel(P, x0, x1, s, 6);
      // det lilla fönstret med ringar på sammet, galler
      fonster(P, x0 + 10, -28, 24, 14, { natt, lucka: null, spröjs: false, lyser: true, omf: PUTS.kalk }, lit);
      fyll(P, x0 + 11, -20, x0 + 32, -15, (X, Y) => (Y === -20 ? ROD[2] : ROD[1]));
      for (let i = 0; i < 4; i++) { const rx = x0 + 13 + i * 5; P.px(rx, -22, MASS[3]); P.px(rx + 1, -23, MASS[4]); P.px(rx + 2, -22, MASS[2]); P.px(rx + 1, -21, MASS[1]); P.px(rx + 1, -24, [0xffffff, 0x60c0ff, 0xf06aa0, 0x60e080][i]); }
      for (let x = x0 + 12; x < x0 + 34; x += 4) P.vl(x, -27, 13, JARN[2], 0.5);
      hangskylt(P, x1 + 2, -40, ['.yyy.', 'yy.yy', 'y...y', 'yy.yy', '.yyy.'], { y: 0xf0c030 }, MASS);
      namnskylt(P, cx, -42, H.namn, 0x2a2420, 0xf0c030, MASS[2]);
      dorr(P, d0, d1, [0x2a1a3a, 0x4a2a5a, 0x6a3a7a, 0x8a5a9a, 0xaa7aba], { h: 22, glas: true, lykta: false }, natt, lit);
      kruka(P, d1 + 8, 1); kruka(P, d0 - 11);
      gpal = PUTS.kalk; gtop = -h + 32;
    } else if (typ === 'lykt') {
      const W = vaggTon(PUTS.terra, -h + 30, w);
      puts(P, x0, -h + 30, x1, -1, W, PUTS.terra, s);
      sadeltak(P, x0, x1, -h + 30, 24, SKIFFER, s); skorsten(P, x0 + 20, -h + 6, 12);
      fonster(P, x0 + 12, -h + 42, 10, 11, { natt, lucka: BLA, omf: PUTS.terra }, lit); fonster(P, x1 - 22, -h + 42, 10, 11, { natt, lucka: BLA, blom: true, omf: PUTS.terra }, lit);
      band(P, x0, x1, -h + 59, PUTS.terra);
      sockel(P, x0, x1, s, 6);
      // fönstret fullt av lyktor – tända om natten
      fonster(P, x0 + 8, -32, 34, 20, { natt, lucka: null, spröjs: false, lyser: true }, lit);
      for (let i = 0; i < 5; i++) { const lx = x0 + 11 + i * 7, ly = -28 + (i % 2) * 7; P.rect(lx, ly, 4, 6, JARN[1]); P.hl(lx - 1, ly - 1, 6, JARN[3]); P.px(lx + 2, ly - 2, JARN[3]); P.vl(lx + 2, -32, ly + 30, JARN[2]); P.rect(lx + 1, ly + 1, 2, 4, natt ? [0xffe8a0, 0xffb060, 0xa0e0ff, 0xffe8a0, 0xf0c0ff][i] : [0xd8e8f0, 0xe0c0a0, 0xa0d0e0, 0xd8e8f0, 0xe0d0f0][i]); P.px(lx + 1, ly + 1, natt ? VARM : 0xf4f8fa); }
      hangskylt(P, x1 + 2, -42, ['.kkk.', 'kwwwk', 'kwwwk', 'kwwwk', '.kkk.'], { k: 0x2a2a30, w: natt ? 0xffe8a0 : 0xd8e8f0 }, JARN);
      namnskylt(P, cx, -44, H.namn, 0x2a2420, 0xfff0a0, JARN[3]);
      dorr(P, d0, d1, [0x1a2a3a, 0x2a4050, 0x3a5868, 0x5a7888, 0x7a98a8], { h: 22, glas: true, lykta: false }, natt, lit);
      lyktstall(P, d1 + 8, natt); lada(P, d1 + 26, 10);
      gpal = PUTS.terra; gtop = -h + 34;
    } else {
      // bostadshus: puts eller korsvirke, två våningar, gavel/trappgavel/sadeltak, luckor, blomlådor, katt
      const pal = PUTS[H.farg] || PUTS.ockra, takTyp = ['gavel', 'trapp', 'sadel'][(H.x / 97 | 0) % 3], rh = takTyp === 'sadel' ? 26 : takTyp === 'trapp' ? 40 : 34;
      const wt = -h + rh, W = vaggTon(pal, takTyp === 'sadel' ? wt : -h, w), fack = H.farg === 'ockra' || H.farg === 'gron';
      puts(P, x0, wt, x1, -1, W, pal, s);
      if (fack) korsvirke(P, x0, wt, x1, -1, s);
      else band(P, x0, x1, -36, pal);
      if (takTyp === 'sadel') { sadeltak(P, x0, x1, wt, rh, TEGEL, s); skorsten(P, x0 + 12, -h + 2, 12); }
      else if (takTyp === 'trapp') trappgavel(P, x0, x1, wt, rh, W, s, natt, lit);
      else { gavel(P, x0, x1, wt, rh, W, natt, lit); skorsten(P, x1 - 14, wt - 16, 10); }
      const lucka = [GRON, ROD, BLA, TRA][(H.x / 53 | 0) % 4], omf = fack ? null : pal;
      fonster(P, x0 + 10, wt + 10, 10, 11, { natt, lucka, blom: hash(w, 1, 2) > 0.4, omf }, lit); fonster(P, x1 - 20, wt + 10, 10, 11, { natt, lucka, blom: hash(w, 2, 2) > 0.4, omf }, lit);
      if (!fack) { rand(P, x0 + 11, wt + 26, 4, pal); rand(P, x1 - 14, wt + 26, 3, pal); }
      sockel(P, x0, x1, s, 6);
      fonster(P, x0 + 10, -30, 10, 11, { natt, lucka, gardin: 0xf4f1ea, omf }, lit);
      if (hash(w, 3, 2) > 0.5) spr(P, x0 + 12, -24, ['k.k', 'kkk', 'kek', '.k.'], { k: H.farg === 'rosa' ? 0x2a2a30 : 0xd88a30, e: 0x60e080 });   // katten i fönstret
      if (x1 - 20 > d1 + 6) fonster(P, x1 - 20, -30, 10, 11, { natt, lucka, gardin: 0xf4f1ea, omf }, lit);
      dorr(P, d0, d1, [TRA, ROD, GRON, BLA][(H.x / 71 | 0) % 4], { h: 20 }, natt, lit);
      if (!fack) stupror(P, x1 - 3, wt + 2, -8);
      // det som står på gatan framför (inte där kartans blomlådor står)
      if (id === 'hus1') { kruka(P, d1 + 6); tunna(P, d1 + 30); }
      else if (id === 'hus2') { cykel(P, d1 + 4, 0x3a7bd5); kruka(P, x1 - 12, 1); }
      else if (id === 'hus3') { kruka(P, d0 - 14, 1); tunna(P, d1 + 12); lada(P, d1 + 22, 10, [0xd83a2a, 0x8ac040, 0xd83a2a, 0xf0c030]); }
      else if (id === 'hus4') { kruka(P, d1 + 4); kvast(P, d1 + 20); }
      else if (id === 'hus5') { kruka(P, d0 - 12, 1); tunna(P, d1 + 10); }
      gpal = pal; gtop = wt + 2;
    }
    if (gap > 0) grand(P, x1, gap, Math.max(gtop, -Math.min(h, nx.h) + 30), gpal);
    // husfoten mot grannen
    P.vl(x0, -h + 40, h - 48, 0x000000, 0.1);
    LIT[`${id}|${natt ? 1 : 0}`] = lit;
    selout(P);
  }, false);
}
export function ritaHus(ctx, id, natt) { put(ctx, husBild(id, natt), HUS[id].x, G.BASE); }
// det som rör sig: teaterns glödlampor, skorstensröken på bostadshusen och gnistan hos guldsmeden
export function husLiv(ctx, id, t, natt) {
  const H = HUS[id], x = H.x, y = G.BASE;
  if (H.typ === 'teater') { const cx = x + (H.w >> 1); for (let i = 0, lx = cx - 60; lx <= cx + 60; lx += 4, i++) glodlampa(ctx, lx, y - 46 + 16, i, t, natt); }
  if (H.typ === 'bostad' && ['sadel', 'gavel'].includes(['gavel', 'trapp', 'sadel'][(H.x / 97 | 0) % 3])) {
    const takTyp = ['gavel', 'trapp', 'sadel'][(H.x / 97 | 0) % 3], sx = takTyp === 'sadel' ? x + 15 : x + H.w - 11, sy = takTyp === 'sadel' ? y - H.h + 1 : y - H.h + 34 - 17;
    for (let k = 0; k < 4; k++) { const u = ((t * 0.25 + k * 0.25) % 1); ctx.fillStyle = `rgba(230,228,220,${(0.5 * (1 - u)).toFixed(2)})`; ctx.fillRect(Math.round(sx + Math.sin(t + k) * 2 + u * 4), Math.round(sy - 2 - u * 14), 2 + (u > 0.5 ? 1 : 0), 2); }
  }
  if (H.typ === 'guldsmed' && Math.sin(t * 5 + x) > 0.96) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 20 + ((t * 3 | 0) % 3) * 5, y - 25, 1, 1); }
}
// glöden från tända fönster och lyktor om natten
export function husSken(ctx, id, t) {
  const lit = LIT[`${id}|1`]; if (!lit) return;
  const H = HUS[id];
  ctx.globalCompositeOperation = 'lighter';
  for (const [lx, ly, lw, lh] of lit) {
    const X = H.x + lx, Y = G.BASE + ly;
    ctx.fillStyle = 'rgba(255,200,112,0.3)'; ctx.fillRect(X, Y, lw, lh);
    ctx.fillStyle = 'rgba(255,154,64,0.1)'; ctx.fillRect(X - 3, Y - 2, lw + 6, lh + 6);
  }
  ctx.globalCompositeOperation = 'source-over';
}
export const _lit = (id, natt) => LIT[`${id}|${natt ? 1 : 0}`] || null;
