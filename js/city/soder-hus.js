// SÖDER – RADHUSEN OCH POSTEN UTIFRÅN, omritade (Carl 2026-12-21: «gör om allting så det blir fint»; granskningen:
// «släta fasader i en ton, som gamla Landets hus … Postens tak är en grå yta med brus»). Samma hantverk som Landets
// gård och Tassbackens hus: platta ytor med en ramp på 3–5 toner (ingen gradient, inget brus), ljuset uppifrån
// vänster, puts med skugga under taklisten och stänk mot sockeln, sockel i huggen sten, fönster med omfattning,
// karm, spröjs, gardiner och fönsterbleck, tegeltak i pannrader med nock, hängränna och snörasskydd, brandväggar
// med plåtavtäckning, takkupor och skorstenar som kastar skugga på taket, Postens falsade plåttak med brutet takfall
// och två takkupor – och en kontur runt silhuetten i en mörk ton av grannfärgen (aldrig svart) och en markskugga
// längs husfoten.
//
// Allt målas EN gång per hus och dygnsläge i fasadlådans bild (facade-kit.js) från buildings-south.js extra():
//   malaRadhus(P, K, snow)  – de tre radhusen: tak, fasader, fönster, dörrar, skylten RADHUSEN, lyktor, brevlådor
//   malaPosten(P, K, snow)  – Posten: tak, fasad, fönster, skyltfönster, dörr, sockel (skylten, klockan och
//                             brevlådorna målas sedan som förut i buildings-south.js)
//   konturOchSkugga(P, K)   – konturen runt silhuetten och markskuggan under husfoten
// Koordinaterna är bildens (K.fx0 … K.fx1, K.rtop, K.ftop, K.gtop, K.baseY). Dörrens ruta (K.dx, K.dy, K.dw, K.dh)
// är densamma som förut – live() lägger dörröppningen exakt där. K.lit (tända fönster, världskoordinater) byggs om
// här efter de nya fönstrens lägen.
import { SMALL, BIG, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';

const WHITE = 0xffffff, MORK = 0x2a1c1e;                       // MORK: den varma mörka tonen skuggor drar mot
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// paletterna (mörk → ljus), samma som Landets och Tassbackens hus (js/tassbacken/hus.js FARGER)
const VIT = [0x8a867c, 0xb6b2a8, 0xd8d4ca, 0xefece3, 0xfffdf7];
const TAKR = [0x521810, 0x76281a, 0x9c3824, 0xc04c32, 0xdc7050];
const ZINK = [0x4a5058, 0x6a727c, 0x8e98a2, 0xb4bcc4, 0xd8dee4];
const JARN = [0x101216, 0x1c2026, 0x2c323a, 0x434b56, 0x646e7a];
const STEN = [0x56524c, 0x76716a, 0x969088, 0xb4aea4, 0xd0cac0];
const TRA = [0x3a2214, 0x5e3a20, 0x86562e, 0xae7640, 0xd29a5c];
const BLAD = [0x163414, 0x24521c, 0x387628, 0x52983a, 0x80c05a];
const MASS = [0x5a3c0c, 0x8a6418, 0xc0922c, 0xe6be4c, 0xfff0a0];
const MURT = [0x4e1e14, 0x74301e, 0x96462c, 0xb46040, 0xcc7e5a];
const BLA = [0x122656, 0x1c4086, 0x285ec0, 0x5890e8, 0xa8ccff];
const GLD = [0x26364e, 0x3a5274, 0x5a7ca4, 0x8eb2d6, 0xcce2f4];   // glas på dagen
const GLN = [0x7a3e14, 0xb06a28, 0xe09a44, 0xffcc78, 0xfff0c4];   // tänt fönster
const GLM = [0x080c18, 0x0e1626, 0x162238, 0x22324e, 0x34486a];   // mörkt fönster
const LIS = [0x8e8070, 0xb4a690, 0xd2c6b0, 0xe8dec8, 0xf8f2e2];   // lisener och hörnkedjor i ljus sandsten
const PLAT = [0x2a2e38, 0x383d49, 0x474d5b, 0x5b6272, 0x77808f];  // Postens falsade plåt
const POSTB = [0x0c1a44, 0x14286a, 0x1a3a8a, 0x3456a8, 0x6484cc]; // Postens blå (karmar, dörr)
const MURK = [0x5a4840, 0x76645a, 0x928072, 0xae9e8c, 0xc8bca8];   // brandväggarnas putsade krön
const SNO = [0xaab6ca, 0xc8d2e2, 0xdde5f0, 0xeef3fa, 0xfafcff];

// putsens ramp ur husets färg: skuggorna drar mot varmt mörkbrunt, ljuset mot gräddvitt
export const putsRamp = (c) => [mix(c, 0x4a3020, 0.46), mix(c, 0x4a3020, 0.28), mix(c, 0x4a3020, 0.12), c, mix(c, 0xfff8ec, 0.42)];

// ---------------------------------------------------------------- pennorna
// ton ur en ramp: v 0–1, Bayer-dither bara i övergången mellan två toner
function tone(pal, v, x, y) {
  const f = clamp(v, 0, 0.999) * (pal.length - 1);
  let i = Math.floor(f);
  if (f - i > 0.25 + bayer(x, y) * 0.5) i++;
  return pal[Math.min(pal.length - 1, i)];
}
function fyll(P, x0, y0, x1, y1, fn) { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = fn(x, y); if (c != null) P.px(x, y, c); } }
const skugga = (P, x0, x1, y, a = 0.22) => { for (let x = x0; x <= x1; x++) P.px(x, y, MORK, a); };

// puts: en platt ton (pal[3]) med skugga under taklisten, ljus vänsterkant, mörkare högerkant, glesa lagningar
// i 2×2 och stänk från marken längst ner (dither bara i övergångsraderna)
function puts(P, x0, y0, x1, y1, pal, s, o = {}) {
  const top = o.top ?? 3;
  fyll(P, x0, y0, x1, y1, (x, y) => {
    const dy = y - y0, ner = y1 - y;
    if (dy < top) return dy < top - 2 ? pal[1] : dy < top - 1 ? pal[2] : (bayer(x, y) < 0.5 ? pal[2] : pal[3]);
    if (x === x0 && o.vanster !== false) return pal[4];
    if (x === x1 && o.hoger !== false) return pal[2];
    if (ner < 2) return pal[2];
    if (ner < 4 && bayer(x, y) < (ner === 2 ? 0.5 : 0.25)) return pal[2];
    const h = hash(x >> 1, y >> 1, s);
    if (h > 0.988) return pal[2];
    if (h < 0.006) return pal[4];
    if (o.rustik && (dy - top) % 6 === 5) return pal[2];              // bottenvåningens kvaderfogar
    if (o.rustik && (dy - top) % 6 === 0) return pal[4];
    return pal[3];
  });
}
// sockel i huggen sten: block i förband med mörka fogar, ljus avtäckning överst
function sockel(P, x0, x1, y0, y1, s) {
  P.hl(x0 - 1, y0 - 1, x1 - x0 + 3, STEN[4]); P.px(x1 + 1, y0 - 1, STEN[2]);
  fyll(P, x0, y0, x1, y1, (x, y) => {
    const rad = Math.floor((y - y0) / 3), bx = x + (rad & 1) * 5 + 60, blk = Math.floor(bx / 10), ry = (y - y0) % 3, rx = bx % 10;
    if (y === y0) return STEN[2];
    if (ry === 0 || rx === 9) return STEN[0];
    let v = 0.56 + (hash(blk, rad, s) - 0.5) * 0.3 + (ry === 1 ? 0.1 : -0.04) + (rx === 0 ? 0.1 : 0);
    return STEN[clamp(Math.round(v * 4), 1, 3)];
  });
}
// taklist: profil i band med tandsnitt, skuggan på väggen under ritas av puts()
function taklist(P, x0, x1, y, pal = VIT) {
  P.hl(x0 - 2, y, x1 - x0 + 5, pal[4]); P.hl(x0 - 2, y + 1, x1 - x0 + 5, pal[3]); P.hl(x0 - 1, y + 2, x1 - x0 + 3, pal[1]);
  for (let x = x0 - 1; x <= x1 + 1; x++) P.px(x, y + 3, (x & 3) < 2 ? pal[3] : pal[0]);
  P.hl(x0, y + 4, x1 - x0 + 1, pal[2]);
  P.px(x0 - 2, y + 1, pal[2]); P.px(x1 + 2, y, pal[2]); P.px(x1 + 2, y + 1, pal[1]);
}
// lisen / hörnkedja i sandsten: block om 5 rader, varannat block smalare (kant: 1 vänster gavel, -1 höger, 0 mitt)
function lisen(P, x, y0, y1, kant) {
  for (let y = y0, i = 0; y <= y1; y += 5, i++) {
    const bw = kant === 0 ? ((i & 1) ? 3 : 4) : ((i & 1) ? 3 : 5), xa = kant === 1 ? x : kant === -1 ? x - bw + 1 : x - (bw >> 1);
    fyll(P, xa, y, xa + bw - 1, Math.min(y1, y + 4), (X, Y) => (Y === y + 4 ? LIS[1] : X === xa ? LIS[4] : X === xa + bw - 1 ? LIS[1] : Y === y ? LIS[4] : LIS[3]));
  }
}
// hängrännan längs takfoten (tre rader zink)
function hangranna(P, x0, x1, y) {
  P.hl(x0 - 3, y, x1 - x0 + 7, ZINK[4]); P.hl(x0 - 3, y + 1, x1 - x0 + 7, ZINK[2]); P.hl(x0 - 2, y + 2, x1 - x0 + 5, ZINK[0]);
  P.px(x0 - 3, y + 1, ZINK[3]); P.px(x1 + 3, y, ZINK[3]); P.px(x1 + 3, y + 1, ZINK[0]);
}
// stuprör med tratt, fästen och utkastare
function stupror(P, x, y0, y1) {
  for (let y = y0; y <= y1; y++) { P.px(x, y, ZINK[4]); P.px(x + 1, y, ZINK[2]); P.px(x + 2, y, ZINK[0]); P.px(x + 3, y, MORK, 0.22); }
  P.rect(x - 1, y0 - 2, 5, 2, ZINK[2]); P.hl(x - 1, y0 - 2, 5, ZINK[4]);
  for (let y = y0 + 8; y < y1 - 4; y += 14) { P.hl(x - 1, y, 5, JARN[2]); P.px(x - 1, y, JARN[4]); }
  P.rect(x, y1 + 1, 3, 1, ZINK[2]); P.rect(x + 1, y1 + 2, 4, 1, ZINK[1]); P.px(x + 4, y1 + 1, ZINK[3]);
}
// fönster: omfattning i ljus puts, karm, glas (spegling om dagen, varmt ljus/mörker om natten), gardiner, spröjs,
// krönlist och fönsterbleck i zink. o: { pal (putsramp), karm (ramp), gardin, natt, tand, kron, sp: [kol, rad] }
function fonster(P, x, y, w, h, o) {
  const R = o.karm || VIT, pal = o.pal, natt = o.natt, tand = natt && o.tand;
  if (o.kron !== false) { P.hl(x - 3, y - 4, w + 6, pal[4]); P.hl(x - 3, y - 3, w + 6, pal[2]); P.px(x + w + 2, y - 4, pal[2]); }
  fyll(P, x - 2, y - 2, x + w + 1, y + h + 1, (X, Y) => (X === x - 2 || Y === y - 2 ? pal[4] : X === x + w + 1 ? pal[1] : null));   // omfattningen
  fyll(P, x - 1, y - 1, x + w, y + h, (X, Y) => (X === x - 1 || Y === y - 1 ? R[4] : X === x + w || Y === y + h ? R[1] : null));      // karmen
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => {
    const u = (Y - y) / Math.max(1, h - 1);
    if (Y === y) return natt ? (tand ? GLN[1] : GLM[0]) : GLD[1];                                   // smygens skugga överst
    if (tand) return u < 0.4 ? GLN[3] : GLN[2];
    if (natt) return u < 0.5 ? GLM[2] : GLM[1];
    const ref = ((((X - x) * 2 - (Y - y) * 3) % 17) + 17) % 17;
    return ref < 2 ? GLD[4] : u < 0.45 ? GLD[3] : GLD[2];
  });
  if (o.gardin != null) {
    const G = tand ? mix(o.gardin, 0xffd890, 0.35) : natt ? mul(o.gardin, 0.32) : o.gardin, G2 = mix(G, MORK, 0.25);
    P.hl(x, y + 1, w, G2);
    for (let Y = y + 1; Y < y + h; Y++) { const b = Y - y < 3 ? 2 : Y - y < h - 3 ? 1 : 2; for (let i = 0; i < b; i++) { P.px(x + i, Y, i === b - 1 ? G2 : G); P.px(x + w - 1 - i, Y, i === b - 1 ? G2 : G); } }
  }
  const S = natt ? mul(R[3], tand ? 0.55 : 0.35) : R[3], [nk, nr] = o.sp || [2, 2];
  for (let k = 1; k < nk; k++) P.vl(x + Math.round(w * k / nk - 0.5), y, h, S);
  if (nr > 1) P.hl(x, y + Math.round(h * 0.38), w, S);
  P.hl(x - 3, y + h + 1, w + 6, ZINK[4]); P.hl(x - 3, y + h + 2, w + 6, ZINK[1]);                     // fönsterblecket
  skugga(P, x - 2, x + w + 1, y + h + 3, 0.2);
}
// blomlåda i trä med pelargoner (snö i lådan vintertid)
function blomlada(P, x, y, w, farger, s, snow) {
  fyll(P, x, y, x + w - 1, y + 2, (X, Y) => (Y === y ? TRA[4] : Y === y + 2 ? TRA[1] : (X - x) % 6 === 5 ? TRA[2] : TRA[3]));
  skugga(P, x, x + w - 1, y + 3, 0.18);
  for (let X = x; X < x + w; X++) {
    if (snow) { P.px(X, y - 1, hash(X, y, s) > 0.4 ? SNO[4] : SNO[2]); continue; }
    const hh = 1 + Math.floor(hash(X, y, s) * 2.6);
    for (let j = 1; j <= hh; j++) P.px(X, y - j, BLAD[j === hh ? 3 : (X & 1) ? 2 : 1]);
    if (hash(X, y, s + 1) > 0.48) P.px(X, y - hh - 1, farger[Math.floor(hash(X, y, s + 2) * farger.length)]);
    if (hash(X, y, s + 3) > 0.82) { P.px(X, y + 1, BLAD[2]); P.px(X, y + 2, BLAD[1]); }        // rankor över kanten
  }
}
// ytterdörr: vitt foder, dörrblad i en ramp, glasruta upptill, två speglar, mässingshandtag och tröskelsten
function dorr(P, x, y, w, h, pal, natt, s) {
  fyll(P, x - 2, y - 2, x + w + 1, y + h - 1, (X, Y) => (X < x || X >= x + w || Y < y) ? (X === x - 2 || Y === y - 2 ? VIT[4] : X === x + w + 1 ? VIT[1] : X === x + w ? VIT[2] : VIT[3]) : null);
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => {
    const i = X - x;
    if (i === 0) return pal[4];
    if (i === w - 1) return pal[1];
    if (Y === y) return pal[1];
    return (i % 5 === 4 && Y > y + 11) ? pal[2] : pal[3];
  });
  const gx0 = x + 3, gx1 = x + w - 4, gy0 = y + 3, gy1 = y + 9;                                          // glasrutan
  fyll(P, gx0 - 1, gy0 - 1, gx1 + 1, gy1 + 1, (X, Y) => (X === gx0 - 1 || Y === gy0 - 1 ? pal[1] : X === gx1 + 1 || Y === gy1 + 1 ? pal[4] : natt ? (Y < gy0 + 3 ? GLN[4] : GLN[3]) : (((X * 2 - Y * 3) % 13 + 13) % 13 < 2 ? GLD[4] : Y < gy0 + 2 ? GLD[3] : GLD[2])));
  P.vl(x + (w >> 1), gy0, gy1 - gy0 + 1, natt ? pal[1] : pal[3]);
  for (const [a, b] of [[x + 2, x + (w >> 1) - 2], [x + (w >> 1) + 1, x + w - 3]]) {                   // speglarna
    const sy0 = y + 13, sy1 = y + h - 5;
    if (b - a < 2) continue;
    P.hl(a, sy0, b - a + 1, pal[1]); P.vl(a, sy0, sy1 - sy0 + 1, pal[1]); P.hl(a + 1, sy1, b - a, pal[4]); P.vl(b, sy0 + 1, sy1 - sy0, pal[4]);
  }
  const hx = x + w - 4, hy = y + 11;                                                                       // handtaget
  P.px(hx, hy, MASS[4]); P.px(hx + 1, hy, MASS[2]); P.px(hx, hy + 1, MASS[2]); P.px(hx, hy + 2, MASS[1]);
  P.hl(x + 1, y + h - 2, w - 2, mix(pal[3], MASS[3], 0.4)); P.hl(x + 1, y + h - 1, w - 2, pal[0]);   // sparkplåten
}
// skärmtak över dörren: plåtskiva på två smidda konsoler, skugga på putsen
function skarmtak(P, x, y, w) {
  P.hl(x, y, w, ZINK[4]); P.hl(x, y + 1, w, ZINK[2]); P.hl(x + 1, y + 2, w - 2, ZINK[0]);
  for (const [cx, d] of [[x + 2, 1], [x + w - 3, -1]]) { P.px(cx, y + 3, JARN[3]); P.px(cx, y + 4, JARN[2]); P.px(cx + d, y + 3, JARN[2]); P.px(cx, y + 5, JARN[1]); }
  skugga(P, x + 1, x + w - 2, y + 3, 0.24); skugga(P, x + 2, x + w - 3, y + 4, 0.12);
}
// vägglykta på smidd arm (tänd på kvällen: rutan läggs i K.lit)
function vagglykta(P, x, y, natt) {
  P.rect(x, y - 11, 2, 3, JARN[2]); P.px(x, y - 11, JARN[4]);
  P.hl(x - 1, y - 8, 5, JARN[2]); P.px(x + 1, y - 9, JARN[3]);
  fyll(P, x - 1, y - 7, x + 3, y - 3, (X, Y) => (X === x - 1 || X === x + 3 ? JARN[X === x - 1 ? 3 : 0] : natt ? (Y < y - 5 ? GLN[4] : GLN[3]) : (X === x ? 0xe8f0f4 : Y > y - 5 ? 0xa8b8c4 : 0xc8d8e0)));
  P.hl(x - 1, y - 2, 5, JARN[1]); P.px(x + 1, y - 1, JARN[2]);
  P.px(x + 4, y - 6, MORK, 0.25); P.px(x + 4, y - 5, MORK, 0.25);
}
// brevlåda på väggen: grönlackad plåt med lock, inkast i mässing
function brevlada(P, x, y) {
  P.hl(x, y, 7, 0x5aa070); P.rect(x, y + 1, 7, 4, 0x2f6a44); P.vl(x, y + 1, 4, 0x4a8a5c); P.vl(x + 6, y + 1, 4, 0x1e4a30);
  P.hl(x + 1, y + 2, 5, 0x173a26); P.px(x + 3, y + 2, MASS[3]); P.hl(x, y + 5, 7, 0x1e4a30); skugga(P, x + 1, x + 7, y + 6, 0.22);
}
// emaljskylt med husnummer
function nummer(P, x, y, s) {
  const w = textW(SMALL, s) + 6;
  P.rect(x, y, w, 9, BLA[2]); P.hl(x, y, w, BLA[3]); P.vl(x, y, 9, BLA[3]); P.hl(x, y + 8, w, BLA[0]); P.vl(x + w - 1, y + 1, 8, BLA[0]);
  text(P, SMALL, s, x + 3, y + 2, 0xf4f6fa);
  skugga(P, x + 1, x + w, y + 9, 0.2);
}
// skorsten i tegel med stenkrage och plåthuv; skuggan faller till höger på taket
function skorsten(P, x, top, bot, w = 7) {
  for (let y = top + 3; y <= bot + 3; y++) for (let i = 0; i < 3; i++) P.px(x + w + i, y + i, MORK, 0.26 - i * 0.06);
  fyll(P, x, top, x + w - 1, bot, (X, Y) => {
    const rad = Math.floor((Y - top) / 3), ry = (Y - top) % 3, bx = (X - x + (rad & 1) * 2) % 5;
    if (ry === 2 || bx === 4) return MURT[0];
    if (X === x) return MURT[4];
    if (X === x + w - 1) return MURT[1];
    return hash(Math.floor((X - x + (rad & 1) * 2) / 5), rad, 7) > 0.7 ? MURT[3] : MURT[2];
  });
  P.rect(x - 1, top - 3, w + 2, 3, STEN[2]); P.hl(x - 1, top - 3, w + 2, STEN[4]); P.hl(x - 1, top - 1, w + 2, STEN[0]); P.px(x + w, top - 2, STEN[1]);
  P.rect(x + 1, top - 6, 2, 3, JARN[2]); P.px(x + 1, top - 6, JARN[4]); P.rect(x + w - 3, top - 6, 2, 3, JARN[2]); P.px(x + w - 3, top - 6, JARN[3]);
  P.hl(x - 1, bot + 1, w + 2, ZINK[3]); P.hl(x - 1, bot + 2, w + 2, ZINK[1]);                     // plåtbeslaget mot taket
}
// takfönster i bortre takfallet
function takfonster(P, x, y, w, h, natt) {
  P.rect(x - 1, y - 1, w + 2, h + 2, JARN[2]); P.hl(x - 1, y - 1, w + 2, ZINK[3]);
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => natt ? GLM[2] : ((X - x) + (Y - y) === 2 || (X - x) + (Y - y) === 3) ? GLD[4] : Y - y < (h >> 1) ? GLD[3] : GLD[2]);
  skugga(P, x, x + w, y + h + 1, 0.25);
}

// ---------------------------------------------------------------- konturen och markskuggan
// Konturen: varje genomskinlig pixel bredvid huset (ovanför husfoten) får en mörk ton av grannpixeln. Markskuggan:
// tre rader under husfoten (canvasens rader under baseY), ljusast längst ut.
export function konturOchSkugga(P, K, o = {}) {
  const { baseY } = K, w = P.w, d = P.d, a = (x, y) => (x < 0 || y < 0 || x >= w || y >= P.h ? 0 : d[(y * w + x) * 4 + 3]);
  const kant = [];
  for (let y = 0; y < baseY; y++) for (let x = 0; x < w; x++) {
    if (a(x, y)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (a(x + dx, y + dy) === 255) { kant.push(x, y, P.get(x + dx, y + dy)); break; }
  }
  for (let i = 0; i < kant.length; i += 3) P.px(kant[i], kant[i + 1], mix(mul(kant[i + 2], 0.42), MORK, 0.4));
  if (o.mark !== false) for (let j = 0; j < 3; j++) for (let x = K.fx0 - 1; x <= K.fx1; x++) {
    const kantx = x < K.fx0 + 2 || x > K.fx1 - 3;
    P.px(x, baseY + j, MORK, (0.3 - j * 0.09) * (kantx ? 0.6 : 1));
  }
}

// ---------------------------------------------------------------- RADHUSEN
const RH = {
  tints: [0xe4d49c, 0xbfd3b2, 0xecc2a8],                   // de tre husens puts: gul, salvia, aprikos
  doors: [[0x4a1410, 0x6e1d16, 0x92281e, 0xa83a2a, 0xc85440], [0x14223e, 0x1e3258, 0x2c4a80, 0x3e5e98, 0x6a88bc], [0x0e2a1a, 0x184028, 0x245a3a, 0x30704a, 0x569670]],
  gardin: [0xf6f0dc, 0xf4c8d0, 0xcfe4d8],
  blom: [[0xd83a4a, 0xf4f0f4, 0xff7a8a], [0xf4d23c, 0xe8883a, 0xfff08a], [0xb07ad8, 0xf0a0c8, 0xffffff]],
};
// fönstrens och kupornas lägen (bildkoordinater) – samma för dag, natt och snö
export function radhusFonster(K) {
  const out = [];
  for (let u = 0; u < 3; u++) { const x0 = K.fx0 + u * 44; out.push([x0 + 8, K.baseY - 64, 10, 13, u, 0], [x0 + 26, K.baseY - 64, 10, 13, u, 1]); }
  return out;
}
function radhusTak(P, K, snow) {
  const { fx0, fx1, rtop, ftop, night, seed } = K, mid = rtop + (((ftop - rtop) * 0.42) | 0);
  const fot = ftop - 3;                                                     // hängrännan ligger på fot … fot+2
  // bortre takfallet: pannrader om 3 px, i skugga
  fyll(P, fx0, rtop, fx1 - 1, mid - 2, (x, y) => {
    const r = Math.floor((y - rtop) / 3), ry = (y - rtop) % 3, k = (((x - fx0) % 5) + 5) % 5;
    if (snow) return y === rtop ? SNO[2] : ry === 2 && (r & 1) ? SNO[1] : (x < fx0 + 2 ? SNO[3] : SNO[2]);
    if (y === rtop) return TAKR[2];
    if (ry === 2) return k === 0 ? TAKR[0] : TAKR[1];
    return k === 0 ? TAKR[0] : k === 2 ? TAKR[2] : (k === 1 && ry === 0) ? TAKR[2] : TAKR[1];
  });
  // nocken
  fyll(P, fx0, mid - 1, fx1 - 1, mid + 1, (x, y) => {
    const seg = (x - fx0) % 7 === 6;
    if (snow) return y === mid - 1 ? SNO[2] : y === mid ? SNO[4] : SNO[3];
    return y === mid - 1 ? TAKR[1] : y === mid ? (seg ? TAKR[2] : TAKR[4]) : (seg ? TAKR[0] : TAKR[2]);
  });
  // främre takfallet: pannrader om 4 px, pannor sex breda med ljus rygg och mörk ränna, ljusare åt vänster
  const rows = fot - (mid + 2);
  fyll(P, fx0, mid + 2, fx1 - 1, fot - 1, (x, y) => {
    const j = y - (mid + 2), r = Math.floor(j / 4), ry = j % 4, xx = x - fx0, k = ((xx % 6) + 6) % 6, panna = Math.floor(xx / 6);
    if (snow) {
      if (y === fot - 1) return SNO[1];
      return ry === 3 ? SNO[3] : ry === 0 && j > 0 ? SNO[4] : (j < 3 ? SNO[3] : SNO[4]);
    }
    let i = 2;
    if (k === 0) i = 0; else if (k === 1) i = 3; else if (k === 2) i = 3; else if (k === 5) i = 1;
    if (ry === 3) i = k === 0 ? 0 : 1; else if (ry === 0 && k > 0 && k < 3) i = 4;
    const h = hash(panna, r, seed + 11);
    if (h > 0.93 && ry !== 3) i = Math.max(1, i - 1); else if (h < 0.05 && ry !== 3) i = Math.min(4, i + 1);
    if (x < fx0 + 2 && ry !== 3) i = Math.min(4, i + 1);
    if (y === fot - 1) i = 0;
    let c = TAKR[i];
    if (r >= rows / 4 - 2 && ry === 1 && hash(x, y, seed + 12) > 0.94) c = BLAD[(hash(x, y, 3) * 3) | 0];   // mossa nertill
    return c;
  });
  // snörasskyddet: en smal reling på stolpar strax ovanför takfoten
  if (!snow) { const sy = fot - 6; for (let x = fx0 + 2; x < fx1 - 2; x++) P.px(x, sy, (x & 1) ? JARN[3] : JARN[2]); for (let x = fx0 + 5; x < fx1 - 4; x += 11) { P.px(x, sy + 1, JARN[1]); P.px(x, sy + 2, JARN[1]); } }
  else { const sy = fot - 6; for (let x = fx0 + 2; x < fx1 - 2; x++) { P.px(x, sy, SNO[4]); P.px(x, sy + 1, JARN[2]); } }
  hangranna(P, fx0, fx1 - 1, fot);
  if (snow) { P.hl(fx0 - 3, fot - 1, fx1 - fx0 + 6, SNO[4]); for (let x = fx0 + 3; x < fx1 - 3; x += 6 + ((hash(x, 7, 971) * 4) | 0)) { P.px(x, fot + 3, 0xeaf4ff); if (hash(x, 8, 972) > 0.45) P.px(x, fot + 4, 0xd4e6f6); } }
  // brandväggarna: murade krön med plåtavtäckning tvärs över taket, även vid gavlarna; skugga till höger
  for (const [xb, gavel] of [[fx0, -1], [fx0 + 44, 0], [fx0 + 88, 0], [fx1 - 1, 1]]) {
    const xa = gavel < 0 ? xb : gavel > 0 ? xb - 2 : xb - 1, bw = gavel ? 3 : 4;
    if (!gavel || gavel < 0) for (let y = rtop + 1; y < fot; y++) for (let i = 0; i < 3; i++) P.px(xa + bw + i, y, MORK, i === 0 ? 0.3 : 0.18 - i * 0.05);
    fyll(P, xa, rtop - 1, xa + bw - 1, fot - 1, (x, y) => {
      const i = x - xa;
      if (y <= rtop) return snow ? (y < rtop ? SNO[4] : SNO[3]) : y < rtop ? ZINK[4] : ZINK[2];
      if (snow && y === mid) return SNO[4];
      return i === 0 ? MURK[3] : i === bw - 1 ? MURK[0] : ((y - rtop) % 5 === 4 ? MURK[1] : MURK[2]);
    });
    P.px(xa - 1, rtop - 1, ZINK[3]); P.px(xa + bw, rtop - 1, ZINK[1]);
  }
  // per hus: skorsten bakom nocken, takkupa i främre takfallet, ett takfönster och en takstege
  for (let u = 0; u < 3; u++) {
    const x0 = fx0 + u * 44, pal = putsRamp(RH.tints[u]);
    skorsten(P, x0 + 32, rtop - 3, mid - 1);
    if (snow) { P.hl(x0 + 31, rtop - 6, 9, SNO[4]); P.hl(x0 + 31, rtop - 7, 9, SNO[3]); P.hl(x0 + 31, mid, 9, SNO[4]); }
    if (u === 1) takfonster(P, x0 + 8, rtop + 4, 8, 6, night);
    if (snow && u === 1) P.hl(x0 + 7, rtop + 3, 10, SNO[4]);
    // takkupan
    const cx = x0 + 22, kw = 16, ky0 = mid + 9, ky1 = fot - 4, kx0 = cx - (kw >> 1);
    for (let y = ky0 - 4; y <= ky1 + 1; y++) for (let i = 0; i < 3; i++) P.px(kx0 + kw + i, y + i, MORK, 0.28 - i * 0.07);   // skuggan på taket
    puts(P, kx0, ky0, kx0 + kw - 1, ky1, pal, seed + u * 7, { top: 2 });
    P.vl(kx0, ky0, ky1 - ky0 + 1, VIT[4]); P.vl(kx0 + 1, ky0, ky1 - ky0 + 1, VIT[2]); P.vl(kx0 + kw - 1, ky0, ky1 - ky0 + 1, VIT[1]); P.vl(kx0 + kw - 2, ky0, ky1 - ky0 + 1, VIT[2]);
    const lit = night && hash(u, 3, seed) > 0.4;
    fonster(P, cx - 4, ky0 + 3, 8, 7, { pal, karm: VIT, natt: night, tand: lit, kron: false, sp: [2, 1], gardin: RH.gardin[u] });
    if (lit) K.lit.push([cx - 4 + K.box.x, ky0 + 3 + K.box.y, 8, 7]);
    // kupans sadeltak med vita vindskivor
    for (let r = 0; r < 6; r++) {
      const half = (kw >> 1) + 2 - r * 2, y = ky0 - 1 - r;
      if (half < 1) break;
      for (let x = cx - half; x < cx + half; x++) {
        const edge = x === cx - half || x === cx + half - 1;
        P.px(x, y, snow ? (r === 0 ? SNO[2] : SNO[4]) : edge ? (x < cx ? VIT[4] : VIT[1]) : x === cx - half + 1 ? VIT[3] : x === cx + half - 2 ? VIT[2] : r === 0 ? TAKR[0] : (x < cx ? TAKR[3] : TAKR[2]));
      }
    }
    P.hl(kx0 - 1, ky1 + 1, kw + 2, ZINK[2]); P.hl(kx0 - 1, ky1 + 2, kw + 2, ZINK[0]);                   // blecket mot taket
    if (snow) P.hl(kx0 - 1, ky1 + 1, kw + 2, SNO[4]);
  }
  // takstegen på första huset
  if (!snow) { const tx = fx0 + 38; for (let y = mid + 3; y < fot - 1; y++) { P.px(tx, y, JARN[3]); P.px(tx + 3, y, JARN[1]); if ((y - mid) % 3 === 0) { P.px(tx + 1, y, JARN[2]); P.px(tx + 2, y, JARN[2]); } } }
  return mid;
}
export function malaRadhus(P, K, snow) {
  const { fx0, fx1, ftop, baseY, night, seed } = K;
  K.lit.length = 0;                                                         // fönstrens nya lägen läggs in nedan
  radhusTak(P, K, snow);
  // fasaderna, en per hus, med lisener i sandsten mellan husen
  const wy0 = ftop + 5, wy1 = baseY - 8;
  for (let u = 0; u < 3; u++) {
    const x0 = fx0 + u * 44, pal = putsRamp(RH.tints[u]);
    puts(P, x0, wy0, Math.min(fx1, x0 + 44) - 1, wy1, pal, seed + 31 + u, { top: 3 });
  }
  taklist(P, fx0, fx1 - 1, ftop);
  lisen(P, fx0, wy0, wy1, 1); lisen(P, fx0 + 43, wy0, wy1, 0); lisen(P, fx0 + 87, wy0, wy1, 0); lisen(P, fx1 - 1, wy0, wy1, -1);
  sockel(P, fx0, fx1 - 1, baseY - 6, baseY - 1, seed + 5);
  // övervåningens fönster med blomlådor
  for (const [wx, wy, ww, wh, u, k] of radhusFonster(K)) {
    const pal = putsRamp(RH.tints[u]), lit = night && hash(u * 2 + k, 0, seed + 50) > 0.42;
    fonster(P, wx, wy, ww, wh, { pal, karm: VIT, natt: night, tand: lit, gardin: RH.gardin[u], sp: [2, 2] });
    if (lit) K.lit.push([wx + K.box.x, wy + K.box.y, ww, wh]);
    blomlada(P, wx - 2, wy + wh + 3, ww + 4, RH.blom[u], seed + wx, snow);
  }
  // skylten RADHUSEN: emaljskylt i grönt med gräddvita versaler, skruvar i hörnen, skugga på putsen
  if (K.sign) {
    const [sx, sy, sw, sh] = K.sign, s = K.b.sign || '', F = textW(BIG, s) + 12 > K.b.w ? SMALL : BIG;
    const G = [0x1a321a, 0x284a26, 0x3a6434, 0x4c7c44, 0x6e9e5e];
    P.px(sx + sw, sy + 1, MORK, 0.3); for (let y = sy + 1; y <= sy + sh; y++) P.px(sx + sw, y, MORK, 0.3); skugga(P, sx + 1, sx + sw, sy + sh, 0.3);
    fyll(P, sx, sy, sx + sw - 1, sy + sh - 1, (x, y) => (x === sx || y === sy || x === sx + sw - 1 || y === sy + sh - 1) ? G[0] : (y === sy + 1 || x === sx + 1) ? G[4] : (y === sy + sh - 2 || x === sx + sw - 2) ? G[1] : G[2]);
    for (const [x, y] of [[sx + 2, sy + 2], [sx + sw - 3, sy + 2], [sx + 2, sy + sh - 3], [sx + sw - 3, sy + sh - 3]]) P.px(x, y, MASS[3]);
    text(P, F, s, sx + 5, sy + 4, G[0]);
    text(P, F, s, sx + 4, sy + 3, 0xf4ecd8);
  }
  // bottenvåningen: dörrar under skärmtak, husnummer, lykta och brevlåda per hus
  for (let u = 0; u < 3; u++) {
    const x0 = fx0 + u * 44, dx = x0 + 14, dw = 16, dh = 26, dy = baseY - dh;
    dorr(P, dx, dy, dw, dh - 3, RH.doors[u], night, seed + u);
    P.rect(dx - 3, baseY - 3, dw + 6, 3, STEN[2]); P.hl(dx - 3, baseY - 3, dw + 6, STEN[4]); P.hl(dx - 3, baseY - 1, dw + 6, STEN[1]);   // trappstenen
    if (night) K.lit.push([dx + 3 + K.box.x, dy + 3 + K.box.y, dw - 6, 7]);
    skarmtak(P, dx - 4, dy - 5, dw + 8);
    if (snow) P.hl(dx - 4, dy - 5, dw + 8, SNO[4]);
    nummer(P, x0 + 5, baseY - 25, String(1 + u * 2));
    vagglykta(P, x0 + 34, baseY - 19, night);
    if (night) K.lit.push([x0 + 34 + K.box.x, baseY - 26 + K.box.y, 3, 4]);
    brevlada(P, x0 + 34, baseY - 14);
  }
  // stuprören vid gavlarna
  stupror(P, fx0, ftop + 5, baseY - 9);
  stupror(P, fx1 - 3, ftop + 5, baseY - 9);
  return radhusFonster(K);
}

// ---------------------------------------------------------------- POSTEN
const POST_WALL = 0xe8dcc0;
export function postenFonster(K) {
  const out = [];
  for (let k = 0; k < 4; k++) { const x = K.fx0 + 14 + k * 18; out.push([x, K.ftop + 10, 10, 11, k, 1], [x, K.ftop + 33, 10, 13, k, 0]); }
  return out;
}
function postenTak(P, K, snow) {
  const { fx0, fx1, rtop, ftop, night, seed } = K, bryt = ftop - 16, fot = ftop - 3;
  // det flacka takfältet: falsad plåt, ståndfalsar var åttonde pixel, tvärfalsar i förband, attika baktill
  fyll(P, fx0, rtop, fx1 - 1, bryt - 1, (x, y) => {
    const k = (x - fx0) % 8, bana = Math.floor((x - fx0) / 8), j = y - rtop;
    if (snow) { if (y <= rtop + 1) return SNO[2]; return k === 0 ? SNO[4] : k === 1 ? SNO[2] : x < fx0 + 2 ? SNO[4] : SNO[3]; }
    if (y === rtop) return ZINK[3];
    if (y === rtop + 1) return ZINK[1];
    if (y === rtop + 2) return PLAT[1];
    if (k === 0) return PLAT[4];
    if (k === 1) return PLAT[1];
    if ((j + (bana % 3) * 6) % 17 === 0) return PLAT[1];
    if ((j + (bana % 3) * 6) % 17 === 1) return PLAT[3];
    if (x < fx0 + 2) return PLAT[3];
    if (x > fx1 - 3) return PLAT[1];
    return x < fx0 + 2 + 0 ? PLAT[3] : PLAT[2];
  });
  // brytningen och det branta främre takfallet
  P.hl(fx0, bryt, fx1 - fx0, snow ? SNO[4] : ZINK[4]); P.hl(fx0, bryt + 1, fx1 - fx0, snow ? SNO[3] : ZINK[2]);
  fyll(P, fx0, bryt + 2, fx1 - 1, fot - 1, (x, y) => {
    const k = (x - fx0) % 6;
    if (snow) return y < bryt + 5 ? SNO[4] : k === 0 ? SNO[4] : k === 1 ? SNO[1] : SNO[3];
    if (y === fot - 1) return PLAT[0];
    if (k === 0) return PLAT[4];
    if (k === 1) return PLAT[1];
    return x < fx0 + 2 ? PLAT[4] : PLAT[3];
  });
  hangranna(P, fx0, fx1 - 1, fot);
  if (snow) { P.hl(fx0 - 3, fot - 1, fx1 - fx0 + 6, SNO[4]); for (let x = fx0 + 4; x < fx1 - 3; x += 7 + ((hash(x, 7, 973) * 4) | 0)) { P.px(x, fot + 3, 0xeaf4ff); if (hash(x, 8, 974) > 0.45) P.px(x, fot + 4, 0xd4e6f6); } }
  // en taklucka och ett takfönster på det flacka fältet
  takfonster(P, fx0 + 52, rtop + 8, 9, 6, night);
  if (snow) P.hl(fx0 + 51, rtop + 7, 11, SNO[4]);
  P.rect(fx0 + 16, rtop + 20, 8, 6, snow ? SNO[3] : ZINK[2]); P.hl(fx0 + 16, rtop + 20, 8, snow ? SNO[4] : ZINK[4]); P.vl(fx0 + 23, rtop + 21, 5, ZINK[0]); P.hl(fx0 + 16, rtop + 25, 8, ZINK[0]);
  skugga(P, fx0 + 17, fx0 + 24, rtop + 26, 0.3); for (let y = rtop + 21; y <= rtop + 26; y++) P.px(fx0 + 24, y, MORK, 0.28);
  // takkuporna i främre takfallet: puts med vita foder, fönster med blå karm och ett välvt plåttak
  for (const cx of [fx0 + 28, fx0 + 64]) {
    const kw = 14, kx0 = cx - (kw >> 1), ky0 = bryt + 1, ky1 = fot - 2;
    for (let y = ky0 - 2; y <= ky1; y++) for (let i = 0; i < 3; i++) P.px(kx0 + kw + i, y + i, MORK, 0.3 - i * 0.08);
    const pal = putsRamp(POST_WALL);
    puts(P, kx0, ky0, kx0 + kw - 1, ky1, pal, seed + cx, { top: 1 });
    P.vl(kx0, ky0, ky1 - ky0 + 1, VIT[4]); P.vl(kx0 + kw - 1, ky0, ky1 - ky0 + 1, VIT[1]);
    const lit = night && hash(cx, 5, seed) > 0.45;
    fonster(P, cx - 4, ky0 + 3, 8, 6, { pal, karm: POSTB, natt: night, tand: lit, kron: false, sp: [2, 1] });
    if (lit) K.lit.push([cx - 4 + K.box.x, ky0 + 3 + K.box.y, 8, 6]);
    for (let r = 0; r < 4; r++) {                                                                // det välvda taket
      const half = (kw >> 1) + 1 - [0, 1, 2, 4][r], y = ky0 - r;
      for (let x = cx - half; x < cx + half; x++) P.px(x, y, snow ? (r === 0 ? SNO[2] : SNO[4]) : r === 0 ? PLAT[0] : x === cx - half ? PLAT[4] : x === cx + half - 1 ? PLAT[1] : (x - cx + 16) % 4 === 0 ? PLAT[4] : PLAT[3]);
    }
  }
  return bryt;
}
export function malaPosten(P, K, snow) {
  const { fx0, fx1, ftop, gtop, baseY, night, seed, dx, dy, dw, dh } = K, pal = putsRamp(POST_WALL);
  K.lit.length = 0;
  postenTak(P, K, snow);
  // fasaden: putsen, taklisten, gesimsen mellan våningarna och en kvaderfogad bottenvåning
  puts(P, fx0, ftop + 5, fx1 - 1, gtop - 3, pal, seed + 3, { top: 3 });
  taklist(P, fx0, fx1 - 1, ftop);
  const ges = ftop + 26;
  P.hl(fx0 - 1, ges, fx1 - fx0 + 2, pal[4]); P.hl(fx0 - 1, ges + 1, fx1 - fx0 + 2, VIT[2]); P.hl(fx0, ges + 2, fx1 - fx0, pal[1]); skugga(P, fx0, fx1 - 1, ges + 3, 0.14);
  puts(P, fx0, gtop, fx1 - 1, baseY - 7, pal, seed + 4, { top: 2, rustik: true });
  P.hl(fx0 - 1, gtop - 2, fx1 - fx0 + 2, VIT[4]); P.hl(fx0 - 1, gtop - 1, fx1 - fx0 + 2, VIT[1]);   // listen över butiken
  sockel(P, fx0, fx1 - 1, baseY - 5, baseY - 1, seed + 6);
  // fönstren: blå karmar, vita gardiner på kontoret överst
  for (const [wx, wy, ww, wh, k, f] of postenFonster(K)) {
    const lit = night && hash(k, f, seed + 50) > 0.42;
    fonster(P, wx, wy, ww, wh, { pal, karm: POSTB, natt: night, tand: lit, gardin: f ? 0xf4f0e4 : null, sp: [2, 2] });
    if (lit) K.lit.push([wx + K.box.x, wy + K.box.y, ww, wh]);
  }
  // skyltfönstren (samma rutor som fasadlådans – kvällsljuset i glow() följer dem): blå ram, granitbleck,
  // till vänster en affisch med posthornet och kuvertstället, till höger paketen på hyllorna
  for (const [wx, wy, ww, wh] of K.shop) {
    const x0 = wx - K.box.x, y0 = wy - K.box.y, x1 = x0 + ww - 1, y1 = y0 + wh - 1, vanster = x0 < dx;
    fyll(P, x0 - 2, y0 - 2, x1 + 2, y1 + 1, (x, y) => (x < x0 || x > x1 || y < y0 || y > y1) ? (x === x0 - 2 || y === y0 - 2 ? POSTB[4] : x === x1 + 2 ? POSTB[0] : POSTB[2]) : null);
    fyll(P, x0, y0, x1, y1, (x, y) => {
      const u = (y - y0) / wh;
      if (y === y0) return night ? GLN[1] : GLD[1];
      if (night) return u < 0.5 ? GLN[3] : GLN[2];
      const ref = ((((x - x0) * 2 - (y - y0) * 3) % 23) + 23) % 23;
      return ref < 3 ? GLD[4] : u < 0.4 ? GLD[3] : GLD[2];
    });
    const dim = night ? 1 : 0.86, c = (v) => (night ? mix(v, 0xffd890, 0.2) : mul(v, dim));
    if (vanster) {
      P.rect(x0 + 2, y0 + 4, 7, 10, c(0xffd23f)); P.hl(x0 + 2, y0 + 4, 7, c(0xfff0a0)); P.vl(x0 + 8, y0 + 5, 9, c(0xc8a020));
      for (const [i, j] of [[1, 3], [2, 3], [3, 2], [4, 3], [5, 3], [2, 4], [3, 4], [3, 5], [1, 6], [2, 6], [3, 6], [4, 6], [5, 6]]) P.px(x0 + 2 + i, y0 + 4 + j, c(POSTB[2]));
      P.rect(x0 + 2, y1 - 4, ww - 4, 1, c(0x8a6a3a));
      for (let i = 0; i < ww - 6; i += 3) { P.rect(x0 + 3 + i, y1 - 7, 2, 3, c(i % 2 ? 0xf4f1ea : 0xd8e4f4)); P.px(x0 + 3 + i, y1 - 7, c(WHITE)); }
    } else {
      for (const sy of [y0 + 7, y1 - 2]) {
        P.hl(x0 + 1, sy, ww - 2, c(0x8a6a3a)); P.hl(x0 + 1, sy + 1, ww - 2, c(0x5a3e22));
        for (let i = 1, n = 0; i < ww - 4; n++) { const bw = 4 + ((hash(n, sy, seed) * 3) | 0), bh = 3 + ((hash(n, sy, seed + 1) * 3) | 0); P.rect(x0 + 1 + i, sy - bh, bw, bh, c(0xc0905a)); P.hl(x0 + 1 + i, sy - bh, bw, c(0xdcb07a)); P.vl(x0 + i + bw, sy - bh + 1, bh - 1, c(0x8a6038)); P.px(x0 + 2 + i, sy - bh + 1, c(0xe8e0d0)); i += bw + 1; }
      }
    }
    if (!night) P.line?.(x0 + 2, y1 - 1, x0 + 8, y0 + 2, WHITE, 0.25);
    P.hl(x0 - 3, y1 + 2, ww + 6, STEN[4]); P.hl(x0 - 3, y1 + 3, ww + 6, STEN[1]);                      // granitblecket
  }
  // dörren: dubbeldörr i Postens blå med glas upptill, foder och ett överljus
  const D = POSTB, hw = dw >> 1;
  fyll(P, dx - 2, dy - 2, dx + dw + 1, dy + dh - 1, (x, y) => (x < dx || x >= dx + dw || y < dy) ? (x === dx - 2 || y === dy - 2 ? VIT[4] : x === dx + dw + 1 ? VIT[1] : VIT[3]) : null);
  for (const [a, b] of [[dx, dx + hw - 1], [dx + hw, dx + dw - 1]]) {
    fyll(P, a, dy, b, dy + dh - 1, (x, y) => (x === a ? D[4] : x === b ? D[1] : y === dy ? D[1] : y > dy + dh - 3 ? D[1] : D[3]));
    const gx0 = a + 2, gx1 = b - 2, gy0 = dy + 2, gy1 = dy + 13;
    fyll(P, gx0 - 1, gy0 - 1, gx1 + 1, gy1 + 1, (x, y) => (x === gx0 - 1 || y === gy0 - 1 ? D[0] : x === gx1 + 1 || y === gy1 + 1 ? D[4] : night ? (y < gy0 + 4 ? GLN[4] : GLN[3]) : ((((x * 2 - y * 3) % 15) + 15) % 15 < 2 ? GLD[4] : y < gy0 + 5 ? GLD[3] : GLD[2])));
    P.hl(a + 2, dy + 17, b - a - 3, D[1]); P.vl(a + 2, dy + 17, 5, D[1]); P.hl(a + 3, dy + 22, b - a - 4, D[4]); P.vl(b - 2, dy + 18, 4, D[4]);
  }
  P.vl(dx + hw - 2, dy + 15, 3, MASS[3]); P.vl(dx + hw + 1, dy + 15, 3, MASS[3]); P.px(dx + hw - 2, dy + 15, MASS[4]); P.px(dx + hw + 1, dy + 15, MASS[4]);
  if (night) K.lit.push([dx + 2 + K.box.x, dy + 2 + K.box.y, dw - 4, 12]);
  // trappstenen framför dörren, hörnkedjorna och stupröret mot Postgatan
  P.rect(dx - 4, baseY, dw + 8, 2, STEN[2]); P.hl(dx - 4, baseY, dw + 8, STEN[4]); P.hl(dx - 4, baseY + 1, dw + 8, STEN[1]);
  lisen(P, fx0, ftop + 5, gtop - 3, 1); lisen(P, fx1 - 1, ftop + 5, gtop - 3, -1);
  stupror(P, fx0, ftop + 5, baseY - 8);
}
