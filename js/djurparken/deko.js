// 🦁 DJURPARKENS REKVISITA – det som står på marken och ritas y-sorterat av scenen: grindstolparna med skylten
// DJURPARKEN och grindarna, biljettkassan, staketens framsidor per stil (tra/mur/nat/hog/rack/hack), informations-
// skyltarna, glass- och souvenirkiosken, ladan i klappzoo, apornas klätterställning, lejonklippan, björngrottan,
// akaciorna, getfoderautomaten, personalhuset, hållplatsen, picknickborden, vassen, skottkärran och ballongen.
// Samma teknik som Landet efter omritningen (js/landet/deko.js, hus.js): allt målas EN gång med Pix (ett pixelkorn),
// tonramper med Bayer-dither, kontur i en mörkare varm ton, slagskugga på marken, ljuset uppifrån vänster – och
// cachas som bilder (origo = foten).
import { SMALL, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { ENTRE, KASSA, GLASSKIOSK, SOUVENIR, PERSONALHUS, LADA, KLATTER, GROTTA, LEJONKLIPPA, FODER, HALLPLATS, PARKSKYLT, OPPETTEXT } from './karta.js';
import { P_TRA, P_GRA, P_VIT, P_JARN, P_STAL, P_STEN, P_KLIPPA, P_BLAD, P_FALU, P_TAK, WAT, GRADDE, INK, tone, brada, stolpe, plank, kontur, spriteSkugga, bild, satt, spegla, ellipse } from './pixkit.js';
import { lopa, grindHalva } from './staket.js';
import { $t } from '../core/i18n.js';

const { spr, skylttext } = PENNOR;
const { SAND, RODT, BLAD } = FARGER;
const GRON = [0x163a1e, 0x22522a, 0x2e6a36, 0x3e8446, 0x58a05a, 0x7ec07a];      // grönmålat trä
const SALVIA = [0x4a5640, 0x66765a, 0x84967a, 0xa2b496, 0xc0ceb2];               // personalhusets panel
const GLAS = [0x2e4a66, 0x4a6e90, 0x7aa2c0, 0xaccee4, 0xdcf0fa];
const LJUS = [0x8a4a14, 0xc07a28, 0xe8a848, 0xffd27a, 0xfff0c4];                 // tänt fönster
const GULD = [0x7a5410, 0xa87c20, 0xd0a238, 0xeec254, 0xf8de8c];
const hexInt = (s) => (typeof s === 'string' && /^#[0-9a-f]{6}$/i.test(s) ? parseInt(s.slice(1), 16) : 0xd8343c);
// fönster: glas med ljus reflex snett uppe till vänster (eller tänt), spröjs och ljus fönsterbleck
function fonster(P, x, y, w, h, natt, sprojs = true) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const v = natt ? 0.7 + (j / h) * 0.1 : 0.42 + (j / h) * 0.18 + (i + j < 3 ? 0.4 : 0) + ((i - j + 20) % 7 === 0 ? 0.25 : 0);
    P.px(x + i, y + j, tone(natt ? LJUS : GLAS, v, x + i, y + j));
  }
  if (sprojs) { P.vl(x + (w >> 1), y, h, P_VIT[3]); if (h > 6) P.hl(x, y + (h >> 1), w, P_VIT[3]); }
  P.hl(x - 1, y + h, w + 2, P_VIT[5]); P.hl(x - 1, y + h + 1, w + 2, P_VIT[2]);
  P.hl(x, y - 1, w, P_VIT[1]);
}
// randig markis: rader j = 0..n, ränder om rw px, kappan längst ner med bågar; ljus överkant, skuggad underkant
function markis(P, x0, x1, y0, n, A, B, rw = 6) {
  for (let j = 0; j < n; j++) for (let x = x0 - j; x <= x1 + j; x++) {
    const rand = Math.floor((x - x0 + 100) / rw) & 1, base = rand ? A : B;
    P.px(x, y0 + j, mix(base, j < 1 ? GRADDE : INK, j < 1 ? 0.2 : j / n * 0.25));
  }
  const y = y0 + n;
  for (let x = x0 - n; x <= x1 + n; x++) { const k = (x - x0 + 100) % rw, rand = Math.floor((x - x0 + 100) / rw) & 1; const base = rand ? A : B; P.px(x, y, mul(base, 0.86)); if (k > 0 && k < rw - 1) P.px(x, y + 1, mul(base, 0.72)); if (k > 1 && k < rw - 2) P.px(x, y + 2, mul(base, 0.6)); }
}
// tak med takpapp/plåt: rader j från nocken, ljus mot vänster, mörka skarvar
function tak(P, x0, x1, y0, n, pal, utsprang = 1) {
  for (let j = 0; j < n; j++) for (let x = x0 - j * utsprang; x <= x1 + j * utsprang; x++) {
    let v = 0.82 - j / n * 0.45 - (x - x0) / Math.max(1, x1 - x0) * 0.12 + (hash(x >> 2, j, 7) - 0.5) * 0.08;
    if ((x - x0 + j * 2) % 9 === 0) v -= 0.16;
    if (j === n - 1) v -= 0.25;
    P.px(x, y0 + j, tone(pal, v, x, y0 + j));
  }
}
const markskugga = (P, w, a = 0.3, dx = 2, ry = 3) => spriteSkugga(P, dx, 0.5, w / 2, ry, a);

// ---------- entrén ----------
// grindstolpe i huggen sten med täckhäll och lykta; den norra bär skylten DJURPARKEN med två lejonhuvuden
export function ritaGrindstolpe(ctx, x, y, { skylt = false, natt = false } = {}) {
  const SW = skylt ? Math.max(112, textW(SMALL, $t('DJURPARKEN')) + 64) : 40;
  satt(ctx, bild('stolpe|' + skylt + '|' + natt + '|' + (skylt ? $t('DJURPARKEN') : ''), SW, 84, SW >> 1, 78, (P) => {
    for (let Y = -38; Y <= 0; Y++) for (let X = -6; X <= 6; X++) {
      const rad = Math.floor((Y + 38) / 5), off = (rad & 1) * 4, fog = (Y + 38) % 5 === 4 || (X + 6 + off) % 8 === 0;
      let v = 0.78 - (X + 6) / 12 * 0.42 + (hash((X + 6 + off) >> 3, rad, 3) - 0.5) * 0.16 - (fog ? 0.3 : 0) - (Y > -3 ? 0.1 : 0);
      if ((X + 6 + off) % 8 === 1 && !fog) v += 0.12;
      P.px(X, Y, tone(P_STEN, v, X, Y));
    }
    for (let X = -8; X <= 8; X++) { P.px(X, -41, tone(P_STEN, 0.98 - (X + 8) * 0.02, X, -41)); P.px(X, -40, tone(P_STEN, 0.66 - (X + 8) * 0.02, X, -40)); P.px(X, -39, P_STEN[1]); }
    // lyktan: järnfot, glas (tänt om kvällen), huv
    P.rect(-1, -44, 3, 3, P_JARN[2]); P.px(-1, -44, P_JARN[3]);
    for (let j = 0; j < 6; j++) for (let i = -2; i <= 2; i++) P.px(i, -50 + j, i === -2 || i === 2 ? P_JARN[1] : natt ? tone(LJUS, 0.75 - j * 0.05, i, j) : tone(GLAS, 0.6 + (i < 0 ? 0.2 : 0), i, j));
    P.hl(-3, -51, 7, P_JARN[2]); P.hl(-2, -52, 5, P_JARN[3]); P.px(0, -53, P_JARN[4]);
    if (skylt) {
      const s = $t('DJURPARKEN'), w = textW(SMALL, s) + 18, x0 = -(w >> 1);
      P.rect(-1, -58, 3, 6, P_JARN[2]);
      for (let Y = -72; Y <= -58; Y++) for (let X = x0; X < x0 + w; X++) {
        const kant = Y === -72 || Y === -58 || X === x0 || X === x0 + w - 1, inre = Y === -71 || Y === -59 || X === x0 + 1 || X === x0 + w - 2;
        P.px(X, Y, kant ? GULD[1] : inre ? (Y === -71 || X === x0 + 1 ? GULD[4] : GULD[2]) : tone(GRON, 0.5 - (Y + 72) * 0.02 + ((X - x0) % 9 === 0 ? -0.08 : 0), X, Y));
      }
      skylttext(P, SMALL, s, x0 + 9, -67, 0xf8e080, 0x10240f, 0xfff4c0);
      for (const lx of [x0 - 9, x0 + w + 2]) spr(P, lx, -71, ['..mmm..', '.mmmmm.', 'mmhhhmm', 'mhkhkhm', 'mhhnhhm', '.mhhhm.', '..mmm..'], { m: 0x9c5824, h: 0xe2b872, k: 0x1a1216, n: 0x5a2a1a });
    }
    kontur(P, 0.45, 0.45);
    markskugga(P, 18, 0.3);
  }), x, y);
}
// smidesgrindarna: stängda står de tvärs över öppningen, öppna står de uppslagna inåt mot parken
export function ritaGrind(ctx, oppen) {
  const x = ENTRE.X, [y0, y1] = ENTRE.GRIND;
  if (!oppen) {
    satt(ctx, bild('grind|stangd', 12, y1 - y0 + 20, 4, 14, (P) => {
      for (let Y = 2; Y < y1 - y0 - 2; Y++) { P.px(-1, Y, P_JARN[3]); P.px(0, Y, P_JARN[2]); if (Y % 3 === 0) { P.px(1, Y, P_JARN[1]); P.px(-1, Y - 1, P_JARN[4]); } }
      for (const Y of [3, (y1 - y0) >> 1, y1 - y0 - 4]) P.hl(-2, Y, 4, P_JARN[3]);
      P.rect(-2, ((y1 - y0) >> 1) - 2, 4, 3, GULD[2]); P.px(-2, ((y1 - y0) >> 1) - 2, GULD[4]); P.px(1, ((y1 - y0) >> 1), GULD[0]);   // låset
      kontur(P, 0.5, 0.4);
    }), x, y0);
    return;
  }
  const a = lopa(30, 'rack', null, 3), b = lopa(30, 'rack', null, 5);
  ctx.drawImage(a.img, x + 2 - a.ax, y0 + 4 - a.ay); ctx.drawImage(b.img, x + 2 - b.ax, y1 - 1 - b.ay);
}
// biljettkassan: liten grönmålad kur med randigt tak, lucka med biljettförsäljaren, skylten BILJETTER och prislappen
export function ritaKassa(ctx, natt) {
  const { x, y } = KASSA, s = $t('BILJETTER');
  const KW = Math.max(64, textW(SMALL, s) + 24);
  satt(ctx, bild('kassa|' + natt + '|' + s, KW, 70, KW >> 1, 64, (P) => {
    plank(P, -15, -34, 15, 0, GRON, 3, 11, 0.04);
    P.vl(-16, -34, 35, GRON[1]); P.vl(16, -34, 35, GRON[0]);
    for (let X = -15; X <= 15; X++) { P.px(X, -1, GRON[1]); P.px(X, 0, GRON[0]); }
    fonster(P, -10, -29, 20, 12, natt, false);
    P.rect(-2, -26, 5, 4, 0x3a2a2a); P.px(-1, -26, 0x5a3a2a); P.rect(-1, -24, 3, 2, 0xf0cfae); P.px(0, -23, 0xd8a888); P.rect(-2, -22, 5, 5, 0xd83a3e); P.px(-2, -22, 0xf06a6a);   // biljettförsäljaren
    brada(P, -12, -16, 24, 3, P_TRA, 4); P.hl(-12, -13, 24, P_TRA[0]);                                                                                                     // disken
    tak(P, -16, 16, -41, 3, [0x7a1418, 0xb02028, 0xd8383c, 0xf06a5c, 0xf8a090], 1);
    markis(P, -16, 16, -38, 3, 0xd8383c, 0xf4ece0, 5);
    const w = textW(SMALL, s) + 8; P.rect(-(w >> 1), -52, w, 10, P_VIT[4]); P.hl(-(w >> 1), -52, w, GRADDE); P.hl(-(w >> 1), -43, w, P_VIT[1]); P.vl(-(w >> 1), -52, 10, P_VIT[2]); P.vl((w >> 1) - 1 + (w & 1), -52, 10, P_VIT[1]);
    text(P, SMALL, s, -(w >> 1) + 4, -49, GRON[1]);
    P.rect(4, -11, 10, 7, 0xf8e080); P.hl(4, -11, 10, 0xfff4c0); P.hl(4, -5, 10, GULD[1]); text(P, SMALL, String(ENTRE.PRIS), 6, -10, 0x2a1a0c);
    kontur(P, 0.45, 0.45);
    markskugga(P, 38, 0.32, 3);
  }), x, y);
}
// parkskylten vid hållplatsen: tavla på två stolpar med DJURPARKEN och öppettiderna
export function ritaParkskylt(ctx) {
  const { x, y } = PARKSKYLT, s1 = $t('DJURPARKEN'), s2 = OPPETTEXT(), w = Math.max(textW(SMALL, s1), textW(SMALL, s2)) + 12;
  satt(ctx, bild(`parkskylt|${s1}|${s2}`, w + 20, 60, (w >> 1) + 10, 54, (P) => {
    const x0 = -(w >> 1);
    for (const px of [x0 + 3, x0 + w - 6]) stolpe(P, px, -30, 0, 3, P_TRA, px);
    for (let Y = -46; Y <= -26; Y++) for (let X = x0; X < x0 + w; X++) {
      const kant = Y === -46 || Y === -26 || X === x0 || X === x0 + w - 1;
      P.px(X, Y, kant ? (Y === -46 || X === x0 ? P_TRA[4] : P_TRA[1]) : Y === -45 || X === x0 + 1 ? P_TRA[3] : tone(P_VIT, 0.86 - (Y + 46) * 0.012, X, Y));
    }
    text(P, SMALL, s1, x0 + 6, -42, GRON[1]); text(P, SMALL, s2, x0 + 6, -34, 0x5a4632);
    kontur(P, 0.45, 0.45);
    markskugga(P, w * 0.7, 0.26);
  }), x, y);
}
// hållplatsen: stålstolpe med den blå bussskylten och tidtabellen
export function ritaHallplats(ctx) {
  const { x, y } = HALLPLATS;
  satt(ctx, bild('hallplats', 30, 50, 12, 44, (P) => {
    stolpe(P, 0, -30, 0, 2, P_STAL, 2);
    for (let Y = -38; Y <= -27; Y++) for (let X = -6; X <= 8; X++) { const kant = Y === -38 || Y === -27 || X === -6 || X === 8; P.px(X, Y, kant ? 0x1c3a78 : tone([0x1c3a78, 0x2a5aa8, 0x3a74c8, 0x5a94e0], 0.7 - (Y + 38) * 0.03, X, Y)); }
    spr(P, -3, -36, ['.wwwwww.', 'wbbwwbbw', 'wwwwwwww', 'w.ww.ww.', '.k....k.'], { w: GRADDE, b: 0x8ab4e0, k: 0x1a1a22 });   // bussen
    P.rect(3, -20, 6, 9, P_VIT[4]); P.hl(3, -20, 6, GRADDE); for (let k = 0; k < 3; k++) P.hl(4, -18 + k * 2, 4, 0x6a6a72);   // tidtabellen
    kontur(P, 0.45, 0.45);
    markskugga(P, 10, 0.26);
  }), x, y);
}

// ---------- staketens framsidor ----------
// H = inhägnaden (karta.js). Framsidan är y1 för de norra, y0 för de södra; grind = öppning med uppslagna grindhalvor
export function ritaStaketFram(ctx, H, natt) {
  const [x0, y0, x1, y1] = H.r, y = H.norr ? y1 : y0, g = H.grind, seed = (x0 * 5 + y * 3) | 0;
  const s = lopa(x1 - x0, H.staket, g ? [g[0] - x0, g[1] - x0] : null, seed);
  ctx.drawImage(s.img, x0 - s.ax, y - s.ay);
  if (g) {
    const gw = Math.min(14, ((g[1] - g[0]) >> 1) + 1), a = grindHalva(gw, false), b = grindHalva(gw, true);
    ctx.drawImage(a.img, g[0] - 3 - gw - a.ax, y + 2 - a.ay); ctx.drawImage(b.img, g[1] + 3 - b.ax, y + 2 - b.ay);
  }
  if (H.id === 'klapp') {
    const t = $t('GÅ IN OCH KLAPPA');
    satt(ctx, bild('klappskylt|' + t, textW(SMALL, t) + 14, 18, 2, 14, (P) => {
      const w = textW(SMALL, t) + 8;
      for (let Y = -13; Y <= -3; Y++) for (let X = 0; X < w; X++) P.px(X, Y, Y === -13 || X === 0 ? P_TRA[4] : Y === -3 || X === w - 1 ? P_TRA[1] : tone(P_VIT, 0.86, X, Y));
      text(P, SMALL, t, 4, -10, GRON[1]);
      P.px(2, -14, P_JARN[3]); P.px(w - 3, -14, P_JARN[3]);
      kontur(P, 0.45, 0.45);
    }), g[1] + 6 + 2 * 0, y - 8);
  }
  void natt;
}
// informationsskylten: stolpe och grön tavla med guldkant och djurets namn
export function ritaSkylt(ctx, x, y, namn) {
  const w = textW(SMALL, namn) + 12;
  satt(ctx, bild('skylt|' + namn, w + 12, 40, (w >> 1) + 6, 36, (P) => {
    stolpe(P, -1, -18, 0, 3, P_TRA, 4);
    const x0 = -(w >> 1);
    for (let Y = -31; Y <= -17; Y++) for (let X = x0; X < x0 + w; X++) {
      const kant = Y === -31 || Y === -17 || X === x0 || X === x0 + w - 1, inre = Y === -30 || X === x0 + 1;
      P.px(X, Y, kant ? (Y === -31 || X === x0 ? GULD[3] : GULD[0]) : inre ? GRON[4] : tone(GRON, 0.44 - (Y + 31) * 0.016 + ((X - x0) % 11 === 0 ? -0.06 : 0), X, Y));
    }
    skylttext(P, SMALL, namn, x0 + 6, -27, 0xf8e080, 0x10240f, 0xfff4c0);
    kontur(P, 0.45, 0.45);
    markskugga(P, 10, 0.26, 2, 2);
  }), x, y);
}

// ---------- kioskerna ----------
export function ritaKiosk(ctx, typ, natt) {
  const K = typ === 'glass' ? GLASSKIOSK : SOUVENIR, { x, y } = K, s = typ === 'glass' ? $t('GLASS') : $t('SOUVENIRER');
  const KW = Math.max(96, textW(SMALL, s) + 24);
  satt(ctx, bild('kiosk|' + typ + natt + '|' + s, KW, 80, KW >> 1, 74, (P) => {
    const A = typ === 'glass' ? 0xe86a9c : 0x3a7bd5, AP = typ === 'glass' ? [0x7a1e48, 0xb43a6c, 0xe86a9c, 0xf6a0c4, 0xfcd0e2] : [0x142e6a, 0x1e4ea0, 0x3a7bd5, 0x6aa4ec, 0xa8ccf8];
    plank(P, -20, -32, 20, 0, P_TRA, 4, typ === 'glass' ? 21 : 23, 0.06);
    P.vl(-21, -32, 33, P_TRA[1]); P.vl(21, -32, 33, P_TRA[0]);
    for (let X = -20; X <= 20; X++) { P.px(X, -1, P_TRA[1]); P.px(X, 0, P_TRA[0]); P.px(X, -17, AP[2]); P.px(X, -18, AP[3]); }   // färgad list
    fonster(P, -15, -30, 30, 11, natt, false);
    // försäljaren i luckan
    P.rect(-2, -29, 5, 3, 0x3a2a2a); P.rect(-1, -27, 3, 3, 0xf0cfae); P.px(0, -26, 0xd8a888); P.rect(-3, -24, 7, 4, A); P.px(-3, -24, mix(A, GRADDE, 0.4));
    brada(P, -17, -19, 34, 3, P_TRA, 6, 0.1); P.hl(-17, -16, 34, P_TRA[0]);
    tak(P, -21, 21, -44, 3, P_TAK, 1);
    markis(P, -21, 21, -41, 4, A, 0xf4ece0, 6);
    const w = textW(SMALL, s); P.rect(-(w >> 1) - 4, -53, w + 8, 9, P_VIT[4]); P.hl(-(w >> 1) - 4, -53, w + 8, GRADDE); P.hl(-(w >> 1) - 4, -45, w + 8, P_VIT[1]);
    text(P, SMALL, s, -(w >> 1), -51, mul(A, 0.75));
    if (typ === 'glass') {
      spr(P, 24, -62, ['..ppp..', '.pphpp.', 'pphpppp', 'ppppppp', '.vvvvv.', '..vvv..', '..cwc..', '..ccc..', '..cwc..', '...c...', '...c...'], { p: 0xf6a0c4, h: 0xfcd0e2, v: GRADDE, c: 0xd8a050, w: 0xb07a30 });   // strutskylten
      stolpe(P, 26, -50, -1, 2, P_TRA, 3);
      for (let i = 0; i < 4; i++) { const c = [0xf6a0c4, GRADDE, 0x8a5a30, 0xf0c030][i]; P.rect(-14 + i * 8, -22, 5, 3, c); P.px(-14 + i * 8, -22, mix(c, GRADDE, 0.5)); P.px(-12 + i * 8, -19, 0xd8a050); }   // glassar i disken
    } else {
      for (let i = 0; i < 5; i++) {
        const bx = 26 + (i % 3) * 5, by = -60 + (i >> 1) * 6 - (i % 2) * 3, c = [0xd8343c, 0xf0c030, 0x3a7bd5, 0x46a35a, 0xe86a9c][i];
        for (let j = 0; j < 14; j++) P.px(bx + Math.round(Math.sin(j * 0.7) * 0.6), by + 4 + j, 0xc8c4b8);
        ellipse(bx, by, 2.8, 3.4, (px, py, t) => P.px(px, py, t > 0.8 && (px > bx || py > by) ? mul(c, 0.65) : px < bx && py < by - 1 ? mix(c, GRADDE, 0.45) : c));
        P.px(bx - 1, by - 2, GRADDE); P.px(bx, by + 4, mul(c, 0.6));
      }
      for (const lx of [-14, -7]) spr(P, lx, -23, ['.mmm.', 'mhhhm', 'mkhkm', '.hnh.', '.hhh.'], { m: 0x9c5824, h: 0xe2b872, k: 0x1a1216, n: 0x5a2a1a });   // lejonnallar
      P.rect(2, -22, 7, 3, 0xd8343c); P.hl(2, -22, 7, 0xf06a6a); P.px(9, -20, 0xd8343c); P.hl(2, -19, 8, 0x8a1a1e);   // kepsen
      P.rect(11, -23, 4, 4, 0xf0c030); P.px(11, -23, 0xf8e080);
    }
    kontur(P, 0.45, 0.45);
    markskugga(P, 48, 0.32, 3);
  }), x, y);
}

// ---------- hagarnas saker ----------
// den lilla ladan i klappzoo: falurött plank med vita knutar, pappklätt tak, dörr med kryss, höet vid väggen
export function ritaLada(ctx, natt) {
  const { x, y } = LADA;
  satt(ctx, bild('lada|' + natt, 84, 66, 40, 60, (P) => {
    plank(P, -27, -27, 27, 0, P_FALU, 4, 31, 0.05);
    for (let Y = -27; Y <= 0; Y++) { P.px(-28, Y, P_VIT[5]); P.px(-27, Y, P_VIT[3]); P.px(27, Y, P_VIT[2]); P.px(28, Y, P_VIT[1]); }   // knutarna
    for (let X = -27; X <= 27; X++) { P.px(X, 0, mul(P_FALU[0], 0.9)); P.px(X, -1, P_FALU[1]); }
    // gaveln med vindslucka
    for (let j = 0; j < 12; j++) for (let X = -27 + j * 2; X <= 27 - j * 2; X++) P.px(X, -28 - j, tone(P_FALU, 0.6 - j * 0.01 - (X + 27) * 0.003 + ((X + 27) % 4 === 0 ? -0.25 : 0), X, -28 - j));
    P.rect(-4, -36, 8, 6, P_FALU[0]); P.box(-4, -36, 8, 6, P_VIT[4]); P.vl(0, -35, 4, P_VIT[2]);
    // taket: papp i två fall med ljus vänstersida och mörk takfot
    for (let j = 0; j < 16; j++) {
      for (const sgn of [-1, 1]) for (let k = 0; k < 4; k++) {
        const X = sgn * (j * 2 + k) - (sgn > 0 ? 0 : 1) + 0, Y = -43 + j;
        if (Math.abs(X) > 31) continue;
        P.px(X, Y, tone(P_TAK, (sgn < 0 ? 0.78 : 0.42) - j * 0.012 + ((j + (X >> 2)) % 5 === 0 ? -0.12 : 0), X, Y));
      }
    }
    for (let X = -31; X <= 31; X++) { if (Math.abs(X) > 30) continue; P.px(X, -28 + (Math.abs(X) > 28 ? 0 : 0), P_VIT[2]); }
    P.hl(-1, -44, 3, P_TAK[4]);
    // dörren med vitt kryss
    for (let Y = -19; Y <= -1; Y++) for (let X = -8; X <= 8; X++) { const ram = Y === -19 || X === -8 || X === 8 || X === 0; P.px(X, Y, ram ? P_VIT[3] : tone(P_FALU, 0.4 - (X + 8) * 0.01 + ((X + 8) % 4 === 0 ? -0.2 : 0), X, Y)); }
    P.line(-7, -18, -1, -2, P_VIT[3]); P.line(-1, -18, -7, -2, P_VIT[3]); P.line(1, -18, 7, -2, P_VIT[3]); P.line(7, -18, 1, -2, P_VIT[3]);
    P.px(-2, -10, P_JARN[3]); P.px(2, -10, P_JARN[3]);
    fonster(P, -22, -22, 8, 7, natt); fonster(P, 14, -22, 8, 7, natt);
    // höet vid väggen och en grep
    for (let i = 0; i < 18; i++) { const hx = -27 + i, hh = 3 + Math.round(Math.sin(i * 0.5) * 1.5 + 1.5); for (let j = 0; j < hh; j++) P.px(hx, -j, tone([0x8a6a24, 0xb8963a, 0xd8bc5a, 0xf0dc90], 0.8 - j * 0.12 + (hash(hx, j, 9) - 0.5) * 0.3, hx, j)); }
    P.line(22, -16, 25, -1, P_TRA[2]); P.hl(20, -17, 5, P_JARN[3]);
    spr(P, 19, -52, ['..k..', '.kkk.', '..k..', 'kkkkk', '..k..'], { k: P_JARN[2] });   // vindflöjeln
    kontur(P, 0.45, 0.45);
    markskugga(P, 66, 0.32, 4, 4);
  }), x, y);
}
// apornas klätterställning: barkade stockar, rep, en plattform och ett däck (aporna hänger i den översta stången)
export function ritaKlatter(ctx, t) {
  const { x, y } = KLATTER;
  satt(ctx, bild('klatter', 100, 80, 50, 72, (P) => {
    const stock = (x0, y0, x1, y1, w) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i <= n; i++) { const X = Math.round(x0 + (x1 - x0) * i / n), Y = Math.round(y0 + (y1 - y0) * i / n); for (let j = 0; j < w; j++) { const lod = Math.abs(x1 - x0) < Math.abs(y1 - y0); P.px(X + (lod ? j : 0), Y + (lod ? 0 : j), tone(P_TRA, 0.86 - j / Math.max(1, w - 1) * 0.5 + ((lod ? Y : X) % 6 === 0 ? -0.15 : 0) + (hash(X >> 1, Y >> 1, 3) - 0.5) * 0.12, X, Y)); } } };
    for (const px of [-37, -13, 11, 35]) stock(px, -50, px, 0, 3);
    stock(-38, -47, 38, -47, 2); stock(-38, -29, 14, -29, 2); stock(11, -37, 38, -37, 2);
    for (let X = 12; X <= 37; X++) for (let j = 0; j < 3; j++) P.px(X, -36 + j, tone(P_TRA, 0.7 - j * 0.2 + (X % 4 === 0 ? -0.2 : 0), X, j));   // plattformen
    for (let j = 0; j < 16; j++) P.px(-24 + ((j >> 1) & 1), -45 + j, j % 2 ? 0xc8a060 : 0xa88040); P.rect(-27, -29, 7, 2, P_TRA[2]); P.hl(-27, -29, 7, P_TRA[4]);   // repet med pinnen
    P.vl(24, -34, 9, 0xb89050);
    ellipse(24, -21, 6, 4.6, (X, Y, q) => { if (q > 0.45) P.px(X, Y, q > 0.85 ? 0x101014 : X < 24 && Y < -21 ? 0x4a4a52 : 0x26262c); });   // däcket
    for (let X = -12; X <= 12; X++) for (let Y = -10; Y <= 0; Y++) { const d = Math.hypot(X / 12.5, (Y + 3) / 7); if (d > 1) continue; const l = -X * 0.04 - (Y + 3) * 0.1 + (hash(X >> 1, Y >> 1, 4) - 0.5) * 0.3; P.px(X, Y, tone(P_STEN, 0.55 + l, X, Y)); }   // stenen under
    kontur(P, 0.45, 0.45);
    markskugga(P, 80, 0.3, 2, 4);
  }), x, y);
  if (Math.floor(t) % 7 === 0) satt(ctx, bild('banan', 6, 6, 2, 4, (P) => { P.px(-1, -3, 0x6a4a2a); P.px(0, -2, 0xf0c030); P.px(1, -1, 0xf8e080); P.px(0, -1, 0xd8a020); kontur(P); }), x - 24, y - 48);   // en banan högst upp ibland
}
// björngrottan: rundad klippa i grå sten med sprickor och mossa, mörk öppning
export function ritaGrotta(ctx) {
  const { x, y } = GROTTA;
  satt(ctx, bild('grotta', 96, 56, 48, 50, (P) => {
    for (let j = 0; j < 40; j++) { const half = Math.round(37 * Math.sqrt(Math.max(0, 1 - ((40 - j) / 40) ** 2)) + (hash(j >> 2, 0, 5) - 0.5) * 2); for (let i = -half; i <= half; i++) {
      const block = hash((i + 50) / 9 | 0, (j + ((i + 50) / 9 | 0) * 3) / 7 | 0, 6), u = (i + half) / (half * 2 + 1);
      let v = 0.84 - (j / 40) * 0.28 - u * 0.36 + (block - 0.5) * 0.2;
      if ((j + ((i + 50) / 9 | 0) * 3) % 7 === 0 || (i + 50) % 9 === 0 && hash(i, j >> 2, 7) > 0.4) v -= 0.3;
      let c = tone(P_STEN, v, i, j);
      if (v > 0.6 && hash(i >> 1, j >> 1, 8) > 0.86) c = mix(c, 0x5a8a3a, 0.6);
      P.px(i, -40 + j, c);
    } }
    for (let j = 0; j < 22; j++) { const half = Math.round(13 * Math.sqrt(Math.max(0, 1 - ((22 - j) / 22) ** 2))); for (let i = -half; i <= half; i++) P.px(i, -22 + j, j < 3 ? 0x2a2420 : j > 18 ? 0x241c18 : (i < -half + 2 ? 0x1c1614 : 0x0e0a0a)); }
    for (let i = -14; i <= 14; i++) P.px(i, -1, 0x3a2e24);
    for (const [mx, my] of [[-31, -4], [28, -3], [-18, -30], [15, -32], [-28, -14]]) { P.px(mx, my, 0x3e7a34); P.px(mx + 1, my, 0x5a9a42); P.px(mx, my - 1, 0x5a9a42); P.px(mx - 1, my, 0x2e6a2a); }
    kontur(P, 0.45, 0.45);
    markskugga(P, 80, 0.32, 4, 4);
  }), x, y);
}
// lejonklippan: sandsten i skikt med platt topp (lejonet ligger där uppe), sprickor och torrt gräs
export function ritaKlippa(ctx) {
  const { x, y } = LEJONKLIPPA;
  satt(ctx, bild('klippa', 80, 44, 40, 38, (P) => {
    for (let Y = -30; Y <= 0; Y++) {
      const u = (Y + 30) / 30, half = Math.round(14 + u * 17 + (hash(Y >> 2, 0, 4) - 0.5) * 3);
      for (let X = -half; X <= half; X++) {
        const topp = Y < -27, skikt = (Y + 30 + ((X + 40) >> 4)) % 6 === 5;
        let v = topp ? 0.92 - (X + half) / (2 * half) * 0.2 : 0.7 - (X + half) / (2 * half) * 0.42 - u * 0.12 + (hash(X >> 2, Y >> 1, 5) - 0.5) * 0.14;
        if (skikt) v -= 0.22; else if ((Y + 31 + ((X + 40) >> 4)) % 6 === 5) v += 0.1;
        if (!topp && hash(X, Y >> 2, 6) > 0.97) v -= 0.3;
        P.px(X, Y, tone(P_KLIPPA, v, X, Y));
      }
    }
    for (const [gx, gy] of [[-24, -6], [22, -10], [9, -3], [-12, -18]]) for (let k = 0; k < 4; k++) P.px(gx + k - 1, gy - (k & 1) - (k === 1 ? 1 : 0), [0x8a7030, 0xb89a48, 0xd8bc68, 0xa8883c][k]);
    kontur(P, 0.45, 0.45);
    markskugga(P, 70, 0.32, 3, 4);
  }), x, y);
}
// akacian: krokig stam som delar sig, platt paraplykrona med ljus ovansida och mörk undersida
export function ritaAkacia(ctx, x, y, vind = 0) {
  const s = bild('akacia', 84, 64, 42, 58, (P) => {
    const stam = (x0, y0, x1, y1, w0, w1) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) { const k = i / n, w = Math.max(1, Math.round(w0 + (w1 - w0) * k)), X = Math.round(x0 + (x1 - x0) * k - w / 2), Y = Math.round(y0 + (y1 - y0) * k); for (let j = 0; j < w; j++) P.px(X + j, Y, tone(P_TRA, 0.8 - (w > 1 ? j / (w - 1) : 0) * 0.5 + (hash(X, Y >> 1, 3) - 0.5) * 0.12, X + j, Y)); } };
    stam(0, 0, -1, -22, 5, 4); stam(-1, -22, -10, -38, 3, 2); stam(-1, -22, 9, -37, 3, 2); stam(0, -26, 2, -40, 2, 1); stam(-6, -31, -18, -39, 2, 1); stam(5, -31, 16, -40, 2, 1);
    for (let j = 0; j < 11; j++) {
      const half = Math.round(31 - (j - 4) * (j - 4) * 0.75);
      for (let i = -half; i <= half; i++) {
        if (hash(i >> 1, j, 5) > 0.9 && j > 2 && j < 9) continue;
        const kl = hash((i + 40) >> 2, j >> 1, 6);
        let v = 0.82 - j / 10 * 0.62 - (i / half) * 0.12 + (kl - 0.5) * 0.3;
        if (j > 7 && hash(i, j, 7) > 0.5) v -= 0.15;
        P.px(i, -49 + j, tone(P_BLAD, v, i, j));
      }
    }
    kontur(P, 0.45, 0.45);
    spriteSkugga(P, 6, 0.5, 22, 3, 0.26);
    spriteSkugga(P, 2, 0.5, 6, 2, 0.32);
  });
  satt(ctx, s, x + vind, y);
}
// getfoderautomaten: röd låda på en stolpe, myntinkast, ränna och skylten 5
export function ritaFoder(ctx) {
  const { x, y } = FODER;
  satt(ctx, bild('foder', 28, 40, 14, 34, (P) => {
    stolpe(P, -1, -16, 0, 3, P_STAL, 5);
    for (let Y = -27; Y <= -16; Y++) for (let X = -7; X <= 7; X++) P.px(X, Y, tone(RODT, 0.72 - (X + 7) * 0.025 - (Y + 27) * 0.012, X, Y));
    P.hl(-8, -28, 17, RODT[4]); P.hl(-8, -15, 17, RODT[0]);
    P.rect(-5, -24, 6, 4, 0x1a1410); P.px(-5, -24, 0x3a3030); for (let i = 0; i < 3; i++) P.px(-4 + i * 2, -21, 0xe8c860);
    P.rect(3, -24, 3, 5, P_STAL[1]); P.vl(4, -23, 3, 0x1a1a1e); P.px(3, -24, P_STAL[3]);   // myntinkastet
    P.rect(-3, -15, 4, 2, P_STAL[2]); P.px(-3, -13, P_STAL[1]);                             // rännan
    text(P, SMALL, '5', 0, -13, 0xf8e080);
    kontur(P, 0.45, 0.45);
    markskugga(P, 12, 0.3);
  }), x, y);
}
// personalhuset: panel i salviagrönt, tak av plåt, dörr, fönster, skylten PERSONAL, hink och kvast
export function ritaPersonalhus(ctx, natt) {
  const { x, y, w } = PERSONALHUS, h2 = w >> 1, s = $t('PERSONAL');
  const HW = Math.max(84, textW(SMALL, s) + 24);
  satt(ctx, bild('personal|' + natt + '|' + s, HW, 76, HW >> 1, 70, (P) => {
    plank(P, -h2, -32, h2, 0, SALVIA, 3, 41, 0.04);
    for (let Y = -32; Y <= 0; Y++) { P.px(-h2 - 1, Y, P_VIT[4]); P.px(h2 + 1, Y, P_VIT[2]); }
    for (let X = -h2; X <= h2; X++) { P.px(X, -1, P_STEN[2]); P.px(X, 0, P_STEN[1]); }   // sockeln
    tak(P, -h2 - 2, h2 + 2, -44, 12, [0x2e3236, 0x464c52, 0x626a72, 0x808a92, 0xa0aab2], 0.4);
    for (let X = -h2 - 6; X <= h2 + 6; X++) { P.px(X, -33, P_TAK[0]); P.px(X, -32, mix(SALVIA[0], INK, 0.3)); }
    for (let Y = -19; Y <= -1; Y++) for (let X = -5; X <= 4; X++) P.px(X, Y, X === -5 || Y === -19 ? P_VIT[4] : X === 4 ? P_VIT[1] : tone(P_TRA, 0.55 - (X + 5) * 0.02 + ((X + 5) % 3 === 0 ? -0.12 : 0), X, Y));
    P.px(2, -10, GULD[3]); P.px(2, -9, GULD[1]);
    fonster(P, -14, -25, 7, 7, natt); fonster(P, 8, -25, 7, 7, natt);
    const tw = textW(SMALL, s); P.rect(-(tw >> 1) - 3, -31, tw + 6, 9, P_VIT[4]); P.hl(-(tw >> 1) - 3, -31, tw + 6, GRADDE); P.hl(-(tw >> 1) - 3, -23, tw + 6, P_VIT[1]); text(P, SMALL, s, -(tw >> 1), -29, GRON[1]);
    for (let Y = -5; Y <= -1; Y++) for (let X = h2 - 9; X <= h2 - 4; X++) P.px(X, Y, tone(P_STAL, 0.8 - (X - h2 + 9) * 0.1, X, Y)); P.hl(h2 - 9, -6, 6, P_STAL[4]); P.px(h2 - 8, -7, P_STAL[1]); P.px(h2 - 5, -7, P_STAL[1]);   // hinken
    P.line(-h2 + 3, -1, -h2 + 5, -18, P_TRA[3]); for (let i = 0; i < 5; i++) P.px(-h2 + 1 + i, -1 + (i & 1 ? 0 : 0), 0xc8a050);   // kvasten
    kontur(P, 0.45, 0.45);
    markskugga(P, w + 8, 0.3, 3, 4);
  }), x, y);
}
// picknickbordet: plankor med ljus ovansida, bänkar på båda sidor, en termos och en matsäck
export function ritaPicknickbord(ctx, x, y) {
  satt(ctx, bild('picknick', 52, 30, 26, 24, (P) => {
    brada(P, -18, -7, 10, 2, P_TRA, 2); brada(P, 8, -7, 10, 2, P_TRA, 3);
    for (const lx of [-14, 12]) { P.rect(lx, -5, 2, 5, P_TRA[1]); P.px(lx, -5, P_TRA[3]); }
    for (const lx of [-11, 9]) { P.line(lx, -12, lx - 2, 0, P_TRA[1]); P.line(lx + 1, -12, lx + 3, 0, P_TRA[2]); }
    for (let j = 0; j < 3; j++) brada(P, -17, -15 + j, 34, 1, P_TRA, j, 0.2 - j * 0.15);
    P.hl(-17, -12, 34, P_TRA[0]);
    P.rect(-7, -20, 4, 5, 0xd8343c); P.vl(-7, -20, 5, 0xf06a6a); P.hl(-7, -21, 4, P_STAL[3]);   // termosen
    P.rect(2, -18, 6, 3, 0xf0c030); P.hl(2, -18, 6, 0xf8e080); P.px(4, -19, 0xd8343c);        // matsäcken
    kontur(P, 0.45, 0.45);
    markskugga(P, 40, 0.3, 2, 3);
  }), x, y);
}
// vass vid vattnet: strån i tre gröna toner och kaveldun
export function ritaVass(ctx, x, y, n = 5) {
  satt(ctx, bild('vass|' + n, n * 3 + 12, 24, Math.round(n * 1.5) + 4, 20, (P) => {
    for (let i = 0; i < n; i++) {
      const vx = i * 3 - n + (i & 1), h = 10 + (i * 7) % 6, lean = i % 3 === 0 ? -1 : i % 3 === 1 ? 1 : 0;
      for (let q = 0; q < h; q++) P.px(vx + (q > h * 0.6 ? lean : 0), -q, q < 2 ? 0x2f5a2a : q < h - 3 ? 0x4c8236 : 0x7aa446);
      if (i % 2 === 0) { P.px(vx + lean, -h - 1, 0x6a4426); P.px(vx + lean, -h - 2, 0x543218); P.px(vx + lean, -h - 3, 0x6a4426); P.px(vx + lean, -h - 4, 0x9ab050); }
    }
    kontur(P, 0.45, 0.45);
    spriteSkugga(P, 1, 0.5, n * 1.6, 1.6, 0.26);
  }), x, y);
}
// djurskötarens skottkärra med hö
let KARRA_L = null;
export function ritaSkottkarra(ctx, x, y, dir) {
  const s = bild('skottkarra', 36, 22, 18, 17, (P) => {
    P.line(-10, -9, -15, -10, P_TRA[2]); P.px(-15, -10, P_TRA[0]);   // handtagen
    for (let Y = -10; Y <= -5; Y++) for (let X = -8 + (Y + 10 >> 1); X <= 7 - (Y + 10 >> 2); X++) P.px(X, Y, tone(GRON, 0.75 - (Y + 10) * 0.08 - (X + 8) * 0.01, X, Y));
    P.hl(-8, -10, 16, GRON[5]);
    for (let i = 0; i < 9; i++) { const hx = -7 + i * 2, hh = 2 + (i % 3); for (let j = 0; j < hh; j++) P.px(hx, -11 - j, tone([0x8a6a24, 0xb8963a, 0xd8bc5a, 0xf0dc90], 0.8 - j * 0.15, hx, j)); P.px(hx + 1, -11, 0xb8963a); }
    P.line(-6, -5, -7, 0, P_JARN[3]);
    ellipse(7, -2.5, 2.6, 2.6, (X, Y, q) => P.px(X, Y, q > 0.6 ? P_JARN[1] : P_STAL[2]));
    kontur(P, 0.45, 0.45);
    spriteSkugga(P, 0, 0.5, 11, 2, 0.26);
  });
  if (dir === 'left') { KARRA_L ||= { img: spegla(s.img), ax: s.w - 1 - s.ax, ay: s.ay }; satt(ctx, KARRA_L, x, y); }
  else satt(ctx, s, x, y);
}
// ballongen svävar och guppar (färg c som '#rrggbb')
export function ritaBallong(ctx, x, y, t, c = '#d8343c') {
  const C = hexInt(c), bx = x + Math.round(Math.sin(t * 1.3) * 2), by = y - 22;
  ctx.fillStyle = 'rgba(216,212,200,.8)'; ctx.fillRect(Math.round(x), Math.round(y) - 14, 1, 14);
  satt(ctx, bild('ballong|' + C, 12, 14, 5, 10, (P) => {
    ellipse(0, -4, 3.4, 4.4, (X, Y, q) => P.px(X, Y, q > 0.8 && (X > 0 || Y > -3) ? mul(C, 0.62) : X < 0 && Y < -5 ? mix(C, GRADDE, 0.4) : q > 0.6 ? mul(C, 0.84) : C));
    P.px(-2, -7, GRADDE); P.px(-1, -8, mix(C, GRADDE, 0.7)); P.px(0, 1, mul(C, 0.6)); P.px(-1, 1, mul(C, 0.8));
    kontur(P, 0.45, 0.45);
  }), bx, by + 1);
}
// vattentråget hos elefanterna: betong med ljus kant och vatten
export function ritaTrag(ctx, x, y) {
  satt(ctx, bild('trag', 34, 16, 17, 12, (P) => {
    for (let Y = -7; Y <= 0; Y++) for (let X = -12; X <= 12; X++) P.px(X, Y, tone(P_STEN, Y === -7 ? 0.95 : 0.62 - (X + 12) * 0.012 - (Y + 6) * 0.03, X, Y));
    for (let X = -10; X <= 10; X++) { P.px(X, -6, WAT[1]); P.px(X, -5, X < -4 ? WAT[4] : WAT[2]); }
    P.px(-7, -5, WAT[5]); P.px(3, -5, WAT[5]);
    kontur(P, 0.45, 0.45);
    spriteSkugga(P, 2, 0.5, 14, 2.4, 0.3);
  }), x, y);
}
export const SAFT = SAND; export const ROD = RODT; export const BLADF = BLAD;
void P_GRA; void bayer;
