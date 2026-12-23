// 🏬 PIXELGALLERIANS GRAFIK (scenen: js/scenes/kopcentrum.js, måtten: karta.js). Stadens stil: platta ytor med ramp i
// 3–5 toner, ljus uppifrån vänster, markskugga under allt som står på golvet, konturer i en mörkare ton av grannfärgen.
// Inget brus och inga mjuka övergångar. Allt stillastående målas EN gång:
//   paintGalleria()    väggen med galleriet en trappa upp, entrén, de fyra skyltfönstren, ljusgårdens glasvägg med himlen,
//                      mattorgets tre kök, arkadens neonvägg och golvet (blanka plattor, mosaiken, rutigt, mattan)
//   fontanBak/Fram()   fontänen: bassängen och skålen med guldkatten · kanten som står framför vattnet
//   infoSprite(), kokSprite(k), bordSprite(), stolSprite(), bankSprite(), palmSprite(), kloSprite(), kittelSprite(), vinstSprite()
//   ratt(ctx, id, x, y, kvar)   maten på brickan
import { Pix, SMALL, BIG, text, ctxText, textW, eachTextPixel, mix, mul, hash } from '../core/floor-pix.js';
import { drawToy } from '../data/toys.js';
import { $t } from '../core/i18n.js';
import * as K from './karta.js';

const { W, H, WALL_Y } = K;
const WHITE = 0xffffff, SKUGGA = 0x1c1222;
export const GRADD = [0x8e7658, 0xc4ac88, 0xe2d0ae, 0xf4e8cc, 0xfffaec];
export const KORALL = [0x7a2420, 0xa83a30, 0xd85a48, 0xf07e66, 0xffb09a];
export const TEAL = [0x0e4a4e, 0x16686a, 0x229090, 0x4ab8b0, 0x9ae4d8];
export const GULD = [0x7a5214, 0xb8842a, 0xe8b840, 0xffdc70, 0xfff2b0];
export const STAL = [0x3a424e, 0x5a6472, 0x8a96a4, 0xbcc6d0, 0xeaf0f4];
const LILA = [0x24143c, 0x3c2262, 0x5e3a94, 0x8a5ed0, 0xc09cf4];
const TRA = [0x4a2c18, 0x744624, 0xa06a38, 0xc48e54, 0xe4b880];
const STEN = [0x6a7078, 0x949aa2, 0xbec4ca, 0xdee2e6, 0xf8fafa];
const LOV = [0x143c22, 0x20602e, 0x348442, 0x58aa54, 0x92d070];
export const css = (c) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
const mitt = (F, s, cx) => Math.round(cx - textW(F, s) / 2);

// en låda med ljus överkant och vänsterkant, mörk högerkant och underkant
function lada(P, x, y, w, h, R, k = 2) {
  P.rect(x, y, w, h, R[k]); P.hl(x, y, w, R[Math.min(4, k + 2)]); P.vl(x, y, h, R[Math.min(4, k + 1)]);
  P.vl(x + w - 1, y + 1, h - 1, R[Math.max(0, k - 1)]); P.hl(x, y + h - 1, w, R[Math.max(0, k - 2)]);
}
function skyltText(P, s, cx, y, c, skugga, F = BIG) {
  const x = mitt(F, s, cx);
  eachTextPixel(F, s, x + 1, y + 1, 1, (i, j) => P.px(i, j, skugga));
  eachTextPixel(F, s, x, y, 1, (i, j) => P.px(i, j, j - y < 2 ? WHITE : c));
}
// sneda reflexer i glas
const reflex = (P, x, y, w, h, a = 0.28) => { P.clip(x, y, x + w, y + h); for (let j = 0; j < h; j++) { const d = x + ((h - j) >> 1); for (const [o, b, s] of [[-2, 3, 1], [4, 1, 0.6], [w - 14, 2, 0.7]]) P.rect(d + o, y + j, b, 1, WHITE, a * s); } P.clip(); };

// ================= golvet =================
function golv(P) {
  for (let y = WALL_Y; y < H; y++) for (let x = 0; x < W; x++) {
    let c;
    if (x >= K.ARKAD.x0) {                                                        // arkadens matta: nattblå med neonfigurer
      const u = (x - K.ARKAD.x0) % 32, v = (y - WALL_Y) % 32, rut = (((x - K.ARKAD.x0) / 32) | 0) + (((y - WALL_Y) / 32) | 0);
      c = 0x241a48;
      const F = [0xff4fa8, 0x3fd8e8, 0xffd84f, 0x8a5ed0][(rut * 3 + ((y - WALL_Y) >> 5)) & 3];
      const m = rut % 3;
      if (m === 0 && ((Math.abs(u - 10) + Math.abs(v - 10) === 5) || (u === 10 && v === 10))) c = F;
      else if (m === 1 && v >= 8 && v <= 12 && u >= 6 && u < 22 && Math.abs(((u - 6) % 8) - 4) === v - 8) c = F;
      else if (m === 2 && u >= 8 && u <= 14 && v >= 8 && v <= 14 && (u === 8 || u === 14 || v === 8 || v === 14)) c = F;
      else if ((u === 25 && v === 24) || (u === 26 && v === 24) || (u === 25 && v === 25)) c = 0x5e4a94;
      if (x - K.ARKAD.x0 < 3) c = GULD[x - K.ARKAD.x0 === 0 ? 3 : x - K.ARKAD.x0 === 1 ? 2 : 0];
    } else if (x >= 684) {                                                        // mattorget: rutigt i terrakotta och grädde
      const tx = ((x - 684) / 18) | 0, ty = ((y - WALL_Y) / 12) | 0, ix = (x - 684) % 18, iy = (y - WALL_Y) % 12, mork = (tx + ty) & 1;
      const R = mork ? [0xb0644a, 0xcc7e60, 0xe09a7a] : [0xd8c4a0, 0xf0e2c6, 0xfdf4e0];
      c = ix === 17 || iy === 11 ? R[0] : ix === 0 || iy === 0 ? R[2] : R[1];
      if (ix - iy > 5 && ix - iy < 9 && ix < 16 && iy > 1 && iy < 10) c = R[2];
      if (x < 687) c = GULD[x === 684 ? 3 : x === 685 ? 2 : 0];
    } else {                                                                       // gången: blanka gräddvita plattor 28 × 14 med små tealrutor i hörnen
      const ry = y - WALL_Y, tx = (x / 28) | 0, ty = (ry / 14) | 0, ix = x % 28, iy = ry % 14;
      const v = hash(tx, ty, 31), B = v < 0.25 ? [0xcab68e, 0xe6d8bc, 0xf6ecd8] : v < 0.7 ? [0xcab68e, 0xeadec4, 0xf8f0de] : [0xcab68e, 0xeee4ce, 0xfcf6e8];
      c = ix === 27 || iy === 13 ? B[0] : ix === 0 || iy === 0 ? B[2] : B[1];
      const g = ix - iy * 2 + ((tx * 5) % 9);
      if (iy > 1 && iy < 12 && ix > 1 && ix < 26 && ((g > 5 && g < 9) || g === 11)) c = B[2];
      const hx = Math.min(ix, 27 - ix), hy = Math.min(iy, 13 - iy);
      if (hx + hy < 3 && ((tx + (ix > 14 ? 1 : 0)) + (ty + (iy > 7 ? 1 : 0))) % 2 === 0) c = hx + hy < 2 ? TEAL[2] : TEAL[1];
    }
    P.px(x, y, c);
  }
  // korallbandet längs butikerna och väggens skugga
  P.rect(0, WALL_Y + 6, 684, 3, KORALL[2]); P.hl(0, WALL_Y + 6, 684, KORALL[3]); P.hl(0, WALL_Y + 8, 684, KORALL[1]); P.hl(0, WALL_Y + 9, 684, GULD[1]);
  for (let i = 0; i < 5; i++) P.darken(0, WALL_Y + i, W, 1, 0.66 + i * 0.07);
  mosaik(P);
}
function mosaik(P) {
  // rundeln under fontänen: ringar i teal, grädde och guld, med en ros av kilar
  const { cx, cy } = K.FONTAN, y0 = cy + 8, RX = 66, RY = 27;
  for (let y = y0 - RY; y <= y0 + RY; y++) for (let x = cx - RX; x <= cx + RX; x++) {
    const i = (x + 0.5 - cx) / RX, j = (y + 0.5 - y0) / RY, r = Math.hypot(i, j);
    if (r > 1) continue;
    const a = (Math.atan2(j, i) / Math.PI + 1) * 12, kil = (a | 0) & 1;
    let c = r > 0.97 ? GULD[1] : r > 0.93 ? GULD[3] : r > 0.84 ? TEAL[2] : r > 0.81 ? TEAL[0] : kil ? 0xf6ecd8 : KORALL[3];
    if (r > 0.84 && r <= 0.93 && ((a * 3) | 0) % 3 === 0) c = TEAL[3];
    if (r <= 0.81 && Math.abs(a - Math.round(a)) < 0.06) c = GRADD[1];
    P.px(x, y, c);
  }
}

// ================= väggen och galleriet en trappa upp =================
function galleriet(P) {
  // y 0–23: undertak med spotar, andra våningens butiker i skugga bakom ett glasräcke, bjälklaget med korallband
  P.rect(0, 0, W, 14, 0xd8c4a4); P.hl(0, 0, W, 0xb8a27e);
  for (let x = 0; x < W; x += 58) {
    if (x > K.GARD.x0 - 40 && x < K.GARD.x1) continue;
    const c = [0xe8b0a0, 0xa8d4cc, 0xf0d898, 0xc8b4e4][(x / 58) & 3];
    P.rect(x + 6, 2, 46, 12, mul(c, 0.86)); P.hl(x + 6, 2, 46, c); P.rect(x + 10, 4, 14, 10, 0xfff0cc); P.rect(x + 34, 4, 14, 10, 0xfff0cc);
    for (let k = 0; k < 3; k++) { const h = 3 + ((x * 3 + k * 5) % 4); P.rect(x + 11 + k * 4, 13 - h, 3, h, [KORALL[2], TEAL[2], GULD[2], LILA[3]][(x + k) & 3]); P.rect(x + 35 + k * 4, 13 - h, 3, h, [TEAL[3], LILA[2], KORALL[3], GULD[1]][(x + k * 3) & 3]); }
  }
  // gäster vid räcket
  for (const [x, har, tr] of [[104, 0x3a2418, KORALL[2]], [226, 0xe8c060, TEAL[2]], [322, 0x1c1418, GULD[2]], [512, 0xa84a28, LILA[2]], [604, 0x3a2418, TEAL[3]], [718, 0xc8c8d0, KORALL[1]], [800, 0x1c1418, GULD[1]]]) {
    P.rect(x, 3, 6, 3, har); P.rect(x, 5, 6, 4, 0xe8b88a); P.px(x + 1, 6, SKUGGA); P.px(x + 4, 6, SKUGGA); P.rect(x - 1, 9, 8, 5, tr); P.vl(x - 1, 9, 5, mix(tr, WHITE, 0.3));
  }
  for (let x = 0; x < W; x++) { P.px(x, 7, STAL[4]); P.px(x, 8, STAL[2]); if (x % 24 < 2) for (let y = 9; y < 15; y++) P.px(x, y, x % 24 ? STAL[1] : STAL[3]); else if ((x + 6) % 24 < 3) for (let y = 9; y < 15; y++) P.px(x - (y - 9 >> 1), y, WHITE, 0.3); }
  P.rect(0, 15, W, 8, GRADD[3]); P.hl(0, 15, W, GRADD[4]); P.rect(0, 18, W, 3, KORALL[2]); P.hl(0, 18, W, KORALL[3]); P.hl(0, 20, W, KORALL[1]); P.hl(0, 22, W, GRADD[1]); P.hl(0, 23, W, GRADD[0]);
}
function vaggen(P) {
  for (let x = 0; x < W; x++) { const i = x % 40; P.vl(x, 24, WALL_Y - 24, i === 0 ? GRADD[1] : i === 1 ? GRADD[4] : GRADD[3]); }
  P.rect(0, 24, W, 3, SKUGGA, 0.22);
  P.rect(0, WALL_Y - 6, W, 6, GRADD[2]); P.hl(0, WALL_Y - 6, W, GRADD[4]); P.hl(0, WALL_Y - 1, W, GRADD[0]);
}
function pelare(P, x) {
  // pelare i ljus sten mellan butikerna, med en korallröd krona och en lampett
  P.rect(x + 7, 26, 2, WALL_Y - 24, SKUGGA, 0.25);
  P.rect(x, 24, 7, WALL_Y - 21, STEN[3]); P.vl(x, 24, WALL_Y - 21, STEN[4]); P.vl(x + 1, 24, WALL_Y - 21, STEN[4]); P.vl(x + 5, 24, WALL_Y - 21, STEN[2]); P.vl(x + 6, 24, WALL_Y - 21, STEN[1]);
  P.rect(x - 1, 24, 9, 4, KORALL[2]); P.hl(x - 1, 24, 9, KORALL[4]); P.hl(x - 1, 27, 9, KORALL[0]);
  P.rect(x - 1, WALL_Y - 2, 9, 5, STEN[2]); P.hl(x - 1, WALL_Y - 2, 9, STEN[4]); P.hl(x - 1, WALL_Y + 2, 9, STEN[0]);
  P.rect(x + 2, 44, 3, 6, GULD[3]); P.px(x + 2, 44, GULD[4]); P.rect(x + 1, 50, 5, 1, GULD[1]); P.rect(x + 2, 42, 3, 2, 0xfff8d8);
}
function entren(P) {
  // entrén: glasparti mot gatan (himmel, hus och gatsten), dubbeldörr med handtag, skylten UT
  const { x0, x1 } = K.ENTRE, w = x1 - x0;
  P.rect(x0 - 5, 26, w + 10, WALL_Y - 26, KORALL[2]); P.vl(x0 - 5, 26, WALL_Y - 26, KORALL[4]); P.vl(x1 + 4, 26, WALL_Y - 26, KORALL[0]); P.hl(x0 - 5, 26, w + 10, KORALL[4]);
  P.rect(x0, 41, w, 14, 0xa8d8f0); P.rect(x0, 55, w, 8, 0xcceaf6);
  P.rect(x0 + 3, 44, 9, 2, WHITE); P.rect(x0 + 5, 43, 5, 1, WHITE); P.rect(x0 + 28, 48, 10, 2, WHITE);
  for (const [hx, hh, c] of [[0, 20, 0xc88a6a], [12, 26, 0xb0a088], [26, 18, 0x9a7ab0], [36, 24, 0xc8a878]]) { P.rect(x0 + hx, 76 - hh, 9, hh, c); P.hl(x0 + hx, 76 - hh, 9, mix(c, WHITE, 0.4)); for (let j = 0; j < hh - 6; j += 6) { P.rect(x0 + hx + 2, 79 - hh + j, 2, 3, 0x5a7a94); P.rect(x0 + hx + 5, 79 - hh + j, 2, 3, 0x5a7a94); } }
  P.rect(x0, 76, w, 5, 0xb0b4b8); P.hl(x0, 76, w, 0xd0d4d8); P.rect(x0, 81, w, WALL_Y - 81, 0x888e96);
  reflex(P, x0, 41, w, WALL_Y - 41, 0.4);
  for (const x of [x0, x0 + (w >> 1) - 1, x0 + (w >> 1), x1 - 1]) P.vl(x, 41, WALL_Y - 41, STAL[3]);
  P.rect(x0, 40, w, 2, STAL[4]); P.hl(x0, 41, w, STAL[1]); P.rect(x0, WALL_Y - 3, w, 3, STAL[2]); P.hl(x0, WALL_Y - 3, w, STAL[4]);
  for (const x of [x0 + (w >> 1) - 5, x0 + (w >> 1) + 3]) { P.vl(x, 60, 14, GULD[2]); P.vl(x + 1, 60, 14, GULD[0]); P.px(x, 60, GULD[4]); }
  P.rect(x0 + 8, 29, w - 16, 9, 0x1c6a3a); P.box(x0 + 8, 29, w - 16, 9, 0xfff8ec); text(P, SMALL, $t('UT'), mitt(SMALL, $t('UT'), (x0 + x1) / 2), 31, WHITE);
  // mattan innanför dörren
  P.rect(x0 - 2, WALL_Y + 2, w + 4, 12, 0x5a2430); P.box(x0 - 2, WALL_Y + 2, w + 4, 12, GULD[2]); P.rect(x0, WALL_Y + 4, w, 8, 0x7a3040); for (let x = x0 + 2; x < x1 - 2; x += 4) P.vl(x, WALL_Y + 5, 6, 0x6a2838);
  // galleriakartan på väggen vid informationen
  const kx = 84, ky = 32;
  P.rect(kx + 2, ky + 2, 38, 30, SKUGGA, 0.25); lada(P, kx, ky, 38, 30, STAL, 2); P.rect(kx + 2, ky + 2, 34, 26, 0xfaf4e4);
  P.rect(kx + 3, ky + 3, 32, 7, TEAL[2]); text(P, SMALL, $t('KARTA'), mitt(SMALL, $t('KARTA'), kx + 19), ky + 4, WHITE);
  for (const [x, w2, c] of [[4, 6, KORALL[2]], [11, 5, TEAL[2]], [22, 5, GULD[2]], [28, 6, LILA[3]]]) { P.rect(kx + x, ky + 12, w2, 5, c); P.hl(kx + x, ky + 12, w2, mix(c, WHITE, 0.5)); }
  P.rect(kx + 17, ky + 13, 4, 4, 0x5ac0e0); P.hl(kx + 4, ky + 19, 30, GRADD[1]); P.rect(kx + 4, ky + 21, 12, 5, 0xe09a7a); P.rect(kx + 18, ky + 21, 16, 5, 0x3c2262); P.rect(kx + 6, ky + 18, 2, 2, 0xe02020);
}

// ================= skyltfönstren =================
function butik(P, B, R, skylt, rum, port) {
  const { x0, x1, d } = B, w = x1 - x0, y0 = 26;
  // portalen: ram i butikens färg, skylten, listen med spotar
  P.rect(x1, y0 + 4, 3, WALL_Y - y0 - 4, SKUGGA, 0.25);
  lada(P, x0, y0, w, WALL_Y - y0, R, 2);
  P.rect(x0 + 3, y0 + 2, w - 6, 13, R[0]); P.hl(x0 + 3, y0 + 2, w - 6, mix(R[0], 0, 0.3)); P.hl(x0 + 3, y0 + 14, w - 6, R[3]);
  const liten = textW(BIG, skylt) > w - 10;
  skyltText(P, skylt, (x0 + x1) / 2, y0 + (liten ? 6 : 5), GULD[4], mix(R[0], 0, 0.45), liten ? SMALL : BIG);
  P.rect(x0, y0 + 16, w, 2, R[1]); P.hl(x0, y0 + 16, w, R[4]);
  // fönstren på var sida om dörren
  const FY = y0 + 20, FH = WALL_Y - 7 - FY;
  for (const [a, b, sida] of [[x0 + 4, d[0] - 4, 0], [d[1] + 4, x1 - 4, 1]]) {
    if (b - a < 10) continue;
    P.rect(a - 1, FY - 1, b - a + 2, FH + 2, R[0]); P.clip(a, FY, b, FY + FH);
    rum(P, a, FY, b - a, FH, sida);
    P.clip(); reflex(P, a, FY, b - a, FH);
    for (let x = a + 5; x < b - 2; x += 12) { P.rect(x, FY, 3, 1, 0xfff8d8); P.rect(x - 1, FY + 1, 5, 1, 0xfff2b0, 0.5); }
    P.hl(a - 1, FY + FH + 1, b - a + 2, R[4]);
  }
  // dörröppningen: in i butiken, ljust golv i djupet
  const dw = d[1] - d[0];
  P.rect(d[0] - 2, FY - 1, dw + 4, WALL_Y - FY + 1, R[0]); P.vl(d[0] - 2, FY - 1, WALL_Y - FY + 1, R[3]);
  P.rect(d[0], FY + 1, dw, WALL_Y - FY - 1, port[0]); P.rect(d[0], FY + 16, dw, 10, port[1]);
  for (let y = FY + 26; y < WALL_Y; y++) P.hl(d[0], y, dw, (y - FY) % 4 === 0 ? port[3] : port[2]);
  for (let k = 0; k < 3; k++) { P.hl(d[0] + 2, FY + 8 + k * 6, dw - 4, port[3]); for (let x = d[0] + 3; x < d[1] - 3; x += 3) P.rect(x, FY + 5 + k * 6, 2, 3, R[1 + ((x + k) % 4)]); }
  P.rect(d[0], FY, dw, 2, 0xfff8d8);
  P.rect(d[0] - 1, WALL_Y - 1, dw + 2, 2, STAL[3]); P.hl(d[0] - 1, WALL_Y - 1, dw + 2, STAL[4]);
  // skenet från dörren ut på golvet
  for (let j = 0; j < 14; j++) P.rect(d[0] - (j >> 1), WALL_Y + 1 + j, dw + (j >> 1) * 2, 1, 0xfff6d0, j < 5 ? 0.42 : j < 10 ? 0.26 : 0.12);
}
const bak = (P, x, y, w, h, a, b, g) => { P.rect(x, y, w, h, a); P.rect(x, y + 10, w, h - 10, b); P.rect(x, y + h - 8, w, 8, g); P.hl(x, y + h - 8, w, mix(g, WHITE, 0.45)); };
function docka(P, cx, by, C, typ) {
  // skyltdocka på fot: klänning, jacka och byxor eller rock
  const HUD = [0xc8a88c, 0xe8ccb0, 0xf8e4d0];
  P.hl(cx - 4, by, 9, STAL[1]); P.hl(cx - 3, by - 1, 7, STAL[3]);
  P.rect(cx - 2, by - 33, 5, 5, HUD[1]); P.vl(cx - 2, by - 33, 5, HUD[2]); P.vl(cx + 2, by - 32, 4, HUD[0]); P.vl(cx, by - 28, 2, HUD[0]);
  P.rect(cx - 4, by - 26, 9, 10, C[2]); P.vl(cx - 4, by - 26, 10, C[3]); P.vl(cx + 4, by - 26, 10, C[1]); P.rect(cx - 6, by - 25, 2, 9, C[2]); P.rect(cx + 5, by - 25, 2, 9, C[1]); P.px(cx - 6, by - 16, HUD[1]); P.px(cx + 5, by - 16, HUD[0]);
  if (typ === 'kjol') { P.hl(cx - 4, by - 17, 9, GULD[2]); for (let j = 0; j < 9; j++) { const b = 4 + (j >> 1); P.hl(cx - b, by - 16 + j, b * 2 + 1, C[2]); P.px(cx - b, by - 16 + j, C[3]); P.px(cx + b, by - 16 + j, C[0]); if (j > 1) { P.px(cx - 2, by - 16 + j, C[1]); P.px(cx + 2, by - 16 + j, C[1]); } } P.vl(cx - 2, by - 7, 6, HUD[1]); P.vl(cx + 2, by - 7, 6, HUD[0]); }
  else if (typ === 'rock') { P.rect(cx - 5, by - 16, 11, 9, C[2]); P.vl(cx - 5, by - 16, 9, C[3]); P.vl(cx + 5, by - 16, 9, C[0]); P.vl(cx, by - 26, 19, C[0]); for (const k of [-22, -17, -12]) P.px(cx + 1, by + k, GULD[3]); P.rect(cx - 3, by - 7, 3, 6, 0x3a3440); P.rect(cx + 1, by - 7, 3, 6, 0x2a2430); }
  else { P.rect(cx - 4, by - 16, 4, 15, 0x4a6eb0); P.rect(cx + 1, by - 16, 4, 15, 0x34548c); P.vl(cx - 4, by - 16, 15, 0x7a9ad0); P.vl(cx, by - 25, 9, C[4]); }
}
function rumKlader(P, x, y, w, h, s) {
  bak(P, x, y, w, h, 0xfae8e2, 0xf0d2ca, 0xb48860);
  if (!s) { docka(P, x + 9, y + h - 3, KORALL, 'kjol'); docka(P, x + 23, y + h - 3, TEAL, 'byxor'); }
  else { docka(P, x + w - 9, y + h - 3, GULD, 'rock'); P.hl(x + 1, y + 11, w - 16, STAL[2]); P.vl(x + 2, y + 11, h - 14, STAL[2]); [KORALL, LILA, TEAL].forEach((R, k) => { P.rect(x + 3 + k * 4, y + 13, 3, 15, R[2]); P.vl(x + 3 + k * 4, y + 13, 15, R[4]); P.px(x + 4 + k * 4, y + 12, STAL[1]); }); }
}
function sko(P, x, y, c, stor) {
  const hi = mix(c, WHITE, 0.45), lo = mul(c, 0.65);
  if (stor) { P.rect(x, y - 7, 6, 6, c); P.rect(x + 6, y - 5, 4, 4, c); P.rect(x + 10, y - 3, 4, 2, c); P.vl(x, y - 7, 6, hi); P.hl(x, y - 7, 5, hi); P.hl(x + 6, y - 5, 3, hi); P.line(x + 5, y - 3, x + 9, y - 1, WHITE); P.px(x + 6, y - 5, WHITE); P.px(x + 8, y - 4, WHITE); P.rect(x, y - 1, 14, 2, 0xfff8ec); P.hl(x, y + 1, 14, 0xa89c8c); P.px(x + 13, y - 2, lo); return; }
  P.rect(x, y - 4, 3, 4, c); P.rect(x + 3, y - 2, 5, 2, c); P.px(x, y - 4, hi); P.px(x + 3, y - 2, hi); P.px(x + 7, y - 1, lo); P.hl(x, y, 8, 0xfff8ec); P.hl(x, y + 1, 8, 0xa89c8c);
}
function rumSkor(P, x, y, w, h) {
  bak(P, x, y, w, h, 0xe6f4f0, 0xcce6e0, 0x5e8a84);
  const C = [0xe04848, 0x3a7bd5, 0xe8b840, 0x46a35a, 0x8a5ed0, 0xff8a2a, 0xf078b0, 0x3a3444];
  for (let r = 0; r < 2; r++) { const hy = y + 9 + r * 10; P.hl(x + 1, hy + 2, w - 2, STAL[4]); P.hl(x + 1, hy + 3, w - 2, STAL[1]); for (let k = 0; k * 10 + 10 < w; k++) sko(P, x + 2 + k * 10, hy, C[(r * 3 + k) % 8]); }
  // den stora kampanjskon på podium
  P.rect(x + 6, y + h - 6, 22, 5, KORALL[2]); P.hl(x + 6, y + h - 6, 22, KORALL[4]); P.hl(x + 6, y + h - 2, 22, KORALL[0]); sko(P, x + 10, y + h - 8, 0xff5a4a, true);
  if (w > 40) { P.rect(x + 33, y + h - 7, 11, 6, TEAL[2]); P.hl(x + 33, y + h - 7, 11, TEAL[4]); P.rect(x + 34, y + h - 12, 9, 5, GULD[2]); P.hl(x + 34, y + h - 12, 9, GULD[4]); P.hl(x + 33, y + h - 5, 11, TEAL[0]); }
}
function rumLeksaker(P, x, y, w, h, s) {
  bak(P, x, y, w, h, 0xdaeefc, 0xbcdcf4, 0x7ab060);
  for (const [mx, my] of [[4, 5], [18, 8]]) { P.rect(x + mx, y + my, 7, 2, WHITE); P.rect(x + mx + 1, y + my - 1, 4, 1, WHITE); }
  P.hl(x, y + 17, w, TRA[4]); P.hl(x, y + 18, w, TRA[1]);
  if (s) { for (let k = 0; k < 3; k++) { const c = [0xe04848, 0xe8b840, 0x3a7bd5][k]; lada(P, x + w - 20 + (k === 2 ? 4 : k * 8), y + h - (k === 2 ? 16 : 9), 8, 7, [mul(c, 0.5), mul(c, 0.7), c, mix(c, WHITE, 0.3), mix(c, WHITE, 0.6)]); P.rect(x + w - 17 + (k === 2 ? 4 : k * 8), y + h - (k === 2 ? 14 : 7), 2, 3, 0xfff8ec); } }
}
function rumElektronik(P, x, y, w, h, s) {
  bak(P, x, y, w, h, 0x24304a, 0x1a2438, 0x3a4660);
  for (let k = 0; k < (w > 30 ? 2 : 1); k++) { const tx = x + 3 + k * 26; P.rect(tx, y + 5, 22, 14, 0x0c1018); P.box(tx, y + 5, 22, 14, STAL[1]); P.hl(tx, y + 5, 22, STAL[3]); P.rect(tx + 9, y + 19, 4, 2, STAL[1]); }
  P.rect(x, y + h - 12, w, 5, STAL[4]); P.hl(x, y + h - 12, w, WHITE); P.hl(x, y + h - 8, w, STAL[1]);
  for (let k = 0; k * 9 + 6 < w; k++) { P.rect(x + 3 + k * 9, y + h - 19, 5, 7, 0x10141c); P.vl(x + 3 + k * 9, y + h - 19, 7, STAL[2]); P.rect(x + 4 + k * 9, y + h - 18, 3, 5, [0xff6a5a, 0x3fd8e8, 0xffd84f, 0x8a5ed0, 0x7cd66b][k % 5]); }
}

// ================= ljusgården =================
function ljusgard(P) {
  // glasväggen bakom fontänen, från golvet ända upp genom galleriet: himmel, moln, träd och staden i fjärran, spröjs i vitt stål
  const { x0, x1 } = K.GARD, w = x1 - x0;
  for (let y = 0; y < WALL_Y; y++) P.hl(x0, y, w, y < 20 ? 0x6cb8e4 : y < 42 ? 0x8accec : y < 60 ? 0xb0def2 : 0xd6eef4);
  const moln = (x, y, s) => { P.rect(x, y, 16 * s, 4, WHITE); P.rect(x + 3, y - 3, 9 * s, 3, WHITE); P.rect(x + 5, y - 5, 4 * s, 2, WHITE); P.hl(x + 1, y + 4, 14 * s, 0xc8e2f0); };
  P.clip(x0, 0, x1, WALL_Y);
  moln(x0 + 10, 14, 1); moln(x0 + 66, 30, 2); moln(x0 + 26, 44, 1);
  for (const [hx, hw, hh, c] of [[0, 14, 22, 0x9ab4c8], [16, 10, 30, 0x8aa6be], [30, 18, 18, 0xa6bece], [54, 12, 26, 0x8eaac0], [70, 16, 20, 0x9ab4c8], [90, 11, 32, 0x86a2ba], [106, 20, 21, 0xa2bacc]]) { P.rect(x0 + hx, 78 - hh, hw, hh, c); P.vl(x0 + hx, 78 - hh, hh, mix(c, WHITE, 0.35)); for (let j = 3; j < hh - 4; j += 5) for (let i = 2; i < hw - 2; i += 4) P.rect(x0 + hx + i, 78 - hh + j, 2, 2, 0xdcecf4); }
  for (let x = x0; x < x1; x++) { const t = 70 - Math.round(3 * Math.abs(Math.sin(x * 0.21)) + 2 * Math.abs(Math.sin(x * 0.5))); for (let y = t; y < WALL_Y; y++) P.px(x, y, y === t ? LOV[4] : y < t + 4 ? LOV[3] : y < 80 ? LOV[2] : LOV[1]); }
  P.clip();
  reflex(P, x0, 0, w, WALL_Y, 0.22);
  for (let k = 0; k <= 4; k++) { const x = x0 + Math.round(k * (w - 3) / 4); P.vl(x, 0, WALL_Y, STAL[4]); P.vl(x + 1, 0, WALL_Y, WHITE); P.vl(x + 2, 0, WALL_Y, STAL[2]); }
  for (const y of [22, 56]) { P.rect(x0, y, w, 2, WHITE); P.hl(x0, y + 2, w, STAL[2]); }
  P.rect(x0, WALL_Y - 5, w, 5, STEN[3]); P.hl(x0, WALL_Y - 5, w, STEN[4]); P.hl(x0, WALL_Y - 1, w, STEN[1]);
  // galleriornas banderoll
  const s = $t('PIXELGALLERIAN'), bw = Math.max(92, textW(BIG, s) + 14), bx = Math.round((x0 + x1) / 2 - bw / 2);
  for (const x of [bx + 4, bx + bw - 6]) P.vl(x, 0, 28, STAL[1]);
  P.rect(bx + 2, 30, bw, 17, SKUGGA, 0.2); lada(P, bx, 28, bw, 17, GULD, 2); P.rect(bx + 2, 30, bw - 4, 13, KORALL[1]); P.hl(bx + 2, 30, bw - 4, KORALL[0]); skyltText(P, s, (x0 + x1) / 2, 33, GULD[4], KORALL[0]);
}

// ================= mattorget =================
const KOKF = { nudlar: { R: KORALL, skylt: () => $t('NUDLAR'), v: 0xf8dcc8 }, tacos: { R: [0x2c5a20, 0x43822e, 0x64aa3e, 0x92cc62, 0xc8eca0], skylt: () => $t('TACOS'), v: 0xf4eab8 }, smoothie: { R: LILA, skylt: () => $t('SMOOTHIES'), v: 0xf0dcf8 } };
function koken(P) {
  for (const q of K.KOK) {
    const { R, skylt, v } = KOKF[q.id], { x0, x1 } = q, w = x1 - x0;
    P.rect(x1, 30, 2, WALL_Y - 30, SKUGGA, 0.25);
    lada(P, x0, 26, w, WALL_Y - 26, R, 1); P.rect(x0 + 2, 42, w - 4, WALL_Y - 42, v); P.rect(x0 + 2, 42, w - 4, 3, SKUGGA, 0.2);
    // kakel
    for (let y = 60; y < WALL_Y; y += 6) { P.hl(x0 + 2, y, w - 4, mul(v, 0.86)); for (let x = x0 + 4 + ((y / 6) & 1) * 4; x < x1 - 2; x += 8) P.vl(x, y, 6, mul(v, 0.86)); }
    // skylten
    P.rect(x0 + 2, 28, w - 4, 12, R[0]); P.hl(x0 + 2, 39, w - 4, R[3]); const s = skylt(), liten = textW(BIG, s) > w - 6; skyltText(P, s, (x0 + x1) / 2, liten ? 32 : 30, GULD[4], mix(R[0], 0, 0.5), liten ? SMALL : BIG);
    // menytavlan med tre rätter
    P.rect(x0 + 5, 45, w - 10, 13, 0x20242c); P.box(x0 + 5, 45, w - 10, 13, TRA[2]); P.hl(x0 + 5, 45, w - 10, TRA[4]);
    for (let k = 0; k < 3; k++) { P.rect(x0 + 8 + k * 11, 48, 5, 4, [KORALL[3], GULD[2], TEAL[3]][k]); P.hl(x0 + 8 + k * 11, 54, 7, 0xc8ccd4); }
    if (q.id === 'nudlar') { P.rect(x0 + 6, 74, 14, 9, STAL[2]); P.hl(x0 + 5, 74, 16, STAL[4]); P.vl(x0 + 6, 75, 8, STAL[3]); P.vl(x0 + 19, 75, 8, STAL[1]); for (let k = 0; k < 3; k++) { P.rect(x1 - 15, 80 - k * 4, 11, 3, [KORALL[2], WHITE, KORALL[2]][k]); P.hl(x1 - 15, 80 - k * 4, 11, [KORALL[4], WHITE, KORALL[4]][k]); } }
    if (q.id === 'tacos') { for (let k = 0; k < 4; k++) { const c = [0xe04848, 0x64aa3e, 0xffd84f, 0xf0e2c6][k]; P.rect(x0 + 5 + k * 5, 78, 4, 6, STAL[2]); P.rect(x0 + 5 + k * 5, 77, 4, 2, c); P.px(x0 + 5 + k * 5, 77, mix(c, WHITE, 0.5)); } const kx = x1 - 13; P.rect(kx + 2, 66, 4, 18, LOV[2]); P.vl(kx + 2, 66, 18, LOV[3]); P.vl(kx + 5, 66, 18, LOV[1]); P.rect(kx - 1, 71, 3, 3, LOV[2]); P.rect(kx - 1, 68, 2, 4, LOV[3]); P.rect(kx + 6, 74, 3, 3, LOV[1]); P.rect(kx + 7, 70, 2, 5, LOV[2]); P.px(kx + 3, 65, KORALL[3]); }
    if (q.id === 'smoothie') { for (let k = 0; k < 3; k++) { const c = [0xff6a8a, 0xffb02a, 0x7cd66b][k], bx = x0 + 6 + k * 9; P.rect(bx, 80, 6, 4, STAL[1]); P.rect(bx, 71, 6, 9, 0xe8f4f8); P.rect(bx, 74, 6, 6, c); P.vl(bx, 71, 9, WHITE); P.hl(bx - 1, 70, 8, STAL[0]); } P.rect(x1 - 11, 77, 8, 7, TRA[2]); P.hl(x1 - 11, 77, 8, TRA[4]); P.rect(x1 - 10, 74, 3, 3, 0xff8a2a); P.rect(x1 - 7, 74, 3, 3, 0xffd84f); P.rect(x1 - 9, 72, 3, 3, 0xe04848); }
  }
}
// ================= arkaden =================
function arkadVagg(P) {
  const { x0, x1 } = K.ARKAD;
  P.rect(x0 - 6, 24, x1 - x0 + 6, WALL_Y - 24, LILA[0]);
  P.rect(x0 - 6, 24, 6, WALL_Y - 24, LILA[2]); P.vl(x0 - 6, 24, WALL_Y - 24, LILA[4]); P.vl(x0 - 1, 24, WALL_Y - 24, LILA[1]);
  for (let y = 46; y < WALL_Y; y += 14) for (let x = x0 + 6 + ((y / 14) & 1) * 11; x < x1 - 4; x += 22) { const c = [0x4a2e7a, 0x3a2668][((x + y) >> 2) & 1]; P.px(x, y, c); P.rect(x - 1, y + 1, 3, 1, c); P.px(x, y + 2, c); }
  P.rect(x0, WALL_Y - 5, x1 - x0, 5, LILA[1]); P.hl(x0, WALL_Y - 5, x1 - x0, LILA[3]); P.hl(x0, WALL_Y - 1, x1 - x0, 0x140a24);
  const s = $t('PIXELARKADEN'), F = textW(BIG, s) > 112 ? SMALL : BIG, cx = (x0 + x1) / 2, bw = textW(F, s) + 18;
  P.rect(Math.round(cx - bw / 2), 27, bw, 15, 0x160c28); P.box(Math.round(cx - bw / 2), 27, bw, 15, 0xff4fa8); P.hl(Math.round(cx - bw / 2) + 1, 28, bw - 2, 0x5a1e54);
}

export function paintGalleria() {
  const P = new Pix(W, H);
  vaggen(P); galleriet(P); golv(P); ljusgard(P); entren(P);
  butik(P, K.BUTIK[0], KORALL, $t('KLÄDER'), rumKlader, [0xfff2e4, 0xf4dccc, 0xd8b48c, 0xb89068]);
  butik(P, K.BUTIK[1], TEAL, $t('SKOR'), rumSkor, [0xeefaf6, 0xd4ece6, 0xb8ccc4, 0x8aa8a0]);
  butik(P, K.BUTIK[2], [0x7a4a0c, 0xb87418, 0xe8a02c, 0xffc65a, 0xffe6a0], $t('LEKSAKER'), rumLeksaker, [0xfffbe0, 0xffeebc, 0xb8d8a0, 0x92b87a]);
  butik(P, K.BUTIK[3], [0x16243e, 0x24406a, 0x3a68a0, 0x64a0d4, 0xaadcf8], $t('ELEKTRONIK'), rumElektronik, [0xe8f2fc, 0xc8dcf0, 0xa8b8cc, 0x7a8ca4]);
  for (const x of [130, 337, 473, 676]) pelare(P, x);
  koken(P); arkadVagg(P);
  P.flush();
  // leksakerna i Leksaksfönstret är de riktiga ur katalogen
  const c = P.ctx, y = K.WALL_Y - 7;
  for (const [id, x, dy] of [['nalle-mellan', 497, 1], ['plysch-mysan', 556, 1], ['badanka', 492, 23], ['snurra', 506, 23], ['jojo', 550, 23], ['boll-studs', 562, 23]]) try { drawToy(c, id, x, y - dy, 0, { skugga: false }); } catch { /* katalogen saknar den */ }
  return P.canvas;
}

// ================= fontänen =================
export function fontanBak() {
  // bassängen (kanten bakåt, vattnet i tre toner), pelaren, skålen och guldkatten – ritas under vattnet och frontkanten
  const { cx, cy, rx, ry, vagg } = K.FONTAN, P = new Pix(rx * 2 + 12, 90, cx - rx - 6, cy - 62);
  for (let y = cy - ry; y <= cy + ry + vagg + 2; y++) for (let x = cx - rx - 3; x <= cx + rx + 3; x++) {       // väggen + skuggan
    const i = (x + 0.5 - cx) / rx, yk = cy + ry * Math.sqrt(Math.max(0, 1 - i * i));
    if (Math.abs(i) < 1 && y >= cy && y <= yk + vagg) { const s = i < -0.6 ? 3 : i < 0.1 ? 4 : i < 0.6 ? 2 : 1; P.px(x, y, STEN[y > yk + vagg - 2 ? Math.max(0, s - 2) : s]); if (y > yk + 3 && y < yk + vagg - 2 && Math.floor((i + 1) * 9) % 2 === 0 && s > 0) P.px(x, y, STEN[s - 1]); }
  }
  for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
    const i = (x + 0.5 - cx) / rx, j = (y + 0.5 - cy) / ry, r = i * i + j * j, inn = (i * i) / 0.84 + (j * j) / 0.66;
    if (r > 1) continue;
    let c;
    if (inn > 1) c = r > 0.94 ? (j > 0 ? STEN[2] : STEN[3]) : i + j < -0.4 ? STEN[4] : i + j < 0.6 ? STEN[3] : STEN[2];
    else c = j < -0.45 ? 0x2a86b0 : inn > 0.72 ? 0x3aa0c8 : i + j < 0.1 ? 0x5cbce0 : 0x48aed4;
    P.px(x, y, c);
  }
  // mynten på botten
  for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 0.35 + (k % 5) * 0.1, x = Math.round(cx + Math.cos(a) * rx * r), y = Math.round(cy + 1 + Math.sin(a) * ry * r); P.px(x, y, GULD[3]); P.px(x + 1, y, GULD[1]); }
  // pelaren och skålen
  P.rect(cx - 4, cy - 22, 9, 24, STEN[3]); P.vl(cx - 4, cy - 22, 24, STEN[4]); P.vl(cx - 3, cy - 22, 24, STEN[4]); P.vl(cx + 3, cy - 22, 24, STEN[2]); P.vl(cx + 4, cy - 22, 24, STEN[1]);
  P.rect(cx - 7, cy - 1, 15, 4, STEN[2]); P.hl(cx - 7, cy - 1, 15, STEN[4]); P.hl(cx - 7, cy + 2, 15, 0x2a86b0);
  for (let j = 0; j < 7; j++) { const b = [18, 18, 17, 15, 12, 9, 6][j]; for (let x = -b; x <= b; x++) P.px(cx + x, cy - 28 + j, j === 0 ? STEN[4] : x < -b * 0.4 ? STEN[4] : x < b * 0.4 ? STEN[3] : x < b * 0.75 ? STEN[2] : STEN[1]); }
  P.rect(cx - 15, cy - 29, 31, 2, 0x5cbce0); P.hl(cx - 15, cy - 29, 31, 0xa8e4f4); P.hl(cx - 17, cy - 30, 35, STEN[3]); P.hl(cx - 15, cy - 29, 31, 0x7ccce8);
  // guldkatten på sockel
  P.rect(cx - 5, cy - 33, 11, 4, STEN[2]); P.hl(cx - 5, cy - 33, 11, STEN[4]);
  const KATT = ['..o......o..', '.oyo....oyo.', '.oyyooooyyo.', '.oyyyyyyyyo.', '.oykyyyykgo.', '.oyyyppyygo.', '..oyyyyygo..', '...oyyygo...', '..oyyyyygo..', '..oyyyyyggo.', '.oyywwyyggo.', '.oyywwyygoyo', '.oyyyyyygoyo', '.oyoyyoygoo.', '..oooooooo..'];
  KATT.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') P.px(cx - 6 + i, cy - 48 + j, { o: GULD[0], y: i < 5 && j < 12 ? GULD[4] : GULD[3], g: GULD[2], k: 0x3a2408, p: KORALL[2], w: GULD[4] }[ch]); }));
  P.flush(); return { c: P.canvas, x: P.ox, y: P.oy };
}
// ================= möblerna =================
const CACHE = new Map();
const en = (k, fn) => { let c = CACHE.get(k); if (!c) { c = fn(); CACHE.set(k, c); } return c; };
const bild = (w, h, ox, oy, fn) => { const P = new Pix(w, h, ox, oy); fn(P); P.flush(); return { c: P.canvas, x: ox, y: oy }; };
export const infoSprite = () => en('info', () => bild(56, 36, K.INFO.x0 - 4, K.INFO.top - 14, (P) => {
  // informationsdisken: rundad front i teal med ett stort i, ljus skiva, skärm, kartställ och en blomma
  const { x0, x1, top, y, fy } = K.INFO, w = x1 - x0;
  P.rect(x0 - 2, fy, w + 5, 2, SKUGGA, 0.35);
  for (let x = x0; x < x1; x++) { const k = x < x0 + 6 ? 3 : x < x0 + 26 ? 2 : x < x1 - 6 ? 2 : 1; P.vl(x, y, fy - y, TEAL[k]); if ((x - x0) % 11 === 10) P.vl(x, y + 2, fy - y - 4, TEAL[Math.max(0, k - 1)]); }
  P.rect(x0, fy - 3, w, 3, TEAL[0]); P.hl(x0, fy - 3, w, GULD[2]);
  P.rect(x0 - 2, top, w + 4, y - top, GRADD[3]); P.hl(x0 - 2, top, w + 4, GRADD[4]); P.hl(x0 - 2, y - 1, w + 4, GRADD[1]); P.hl(x0 - 1, y, w + 2, SKUGGA, 0.35);
  const cx = (x0 + x1) >> 1; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (i * i + j * j < 28) P.px(cx + i, y + 6 + j, i * i + j * j > 19 ? GULD[2] : 0xfff8ec); P.rect(cx - 1, y + 3, 2, 2, TEAL[1]); P.rect(cx - 1, y + 6, 2, 4, TEAL[1]);
  P.rect(x0 + 3, top - 9, 13, 9, STAL[1]); P.hl(x0 + 3, top - 9, 13, STAL[3]); P.rect(x0 + 8, top, 4, 2, STAL[0]);
  P.rect(x1 - 13, top - 5, 8, 6, 0xf07e66); P.hl(x1 - 13, top - 5, 8, 0xffd0c0); P.rect(x1 - 12, top - 3, 6, 1, WHITE); P.rect(x1 - 4, top - 3, 4, 4, GULD[2]); for (const [i, j] of [[-5, -6], [-2, -8], [0, -5]]) { P.rect(x1 + i, top + j, 3, 3, KORALL[3]); P.px(x1 + i + 1, top + j + 1, GULD[3]); }
}));
export const kokSprite = (k) => en('kok' + k, () => { const q = K.KOK[k], { R } = KOKF[q.id], { x0, x1 } = q, { top, y, fy } = K.DISK, w = x1 - x0; return bild(w + 6, 36, x0 - 2, top - 16, (P) => {
  // köksdisken: träskiva, front med ränder i kökets färg, glasmonter och kassan
  P.rect(x0, fy, w + 2, 2, SKUGGA, 0.35);
  for (let x = x0; x < x1; x++) { const r = (((x - x0) / 6) | 0) & 1; P.vl(x, y, fy - y, r ? R[2] : GRADD[3]); if ((x - x0) % 6 === 0) P.vl(x, y, fy - y, r ? R[3] : GRADD[4]); }
  P.vl(x1 - 1, y, fy - y, R[0]); P.rect(x0, fy - 3, w, 3, R[0]); P.hl(x0, fy - 3, w, R[1]);
  P.rect(x0 - 1, top, w + 2, y - top, TRA[3]); P.hl(x0 - 1, top, w + 2, TRA[4]); P.hl(x0 - 1, y - 1, w + 2, TRA[1]); P.hl(x0, y, w, SKUGGA, 0.3);
  P.rect(x0 + 2, top - 8, 20, 8, 0xd8eef4); P.rect(x0 + 2, top - 3, 20, 3, 0xb0d0dc); P.box(x0 + 2, top - 9, 20, 10, STAL[2]); P.hl(x0 + 2, top - 9, 20, STAL[4]);
  const M = q.id === 'nudlar' ? [0xfaf0d8, 0xf4e0b0, 0xfaf0d8] : q.id === 'tacos' ? [0xf0c040, 0xf0c040, 0xe8a030] : [0xff6a8a, 0xffb02a, 0x7cd66b];
  M.forEach((c, i) => { P.rect(x0 + 4 + i * 6, top - 4, 4, 3, c); P.hl(x0 + 4 + i * 6, top - 4, 4, mix(c, WHITE, 0.5)); P.px(x0 + 7 + i * 6, top - 2, mul(c, 0.7)); }); P.line(x0 + 5, top - 2, x0 + 10, top - 7, WHITE, 0.7);
  P.rect(x1 - 12, top - 6, 9, 7, STAL[1]); P.hl(x1 - 12, top - 6, 9, STAL[3]); P.rect(x1 - 11, top - 5, 7, 3, 0x9af0b0); P.hl(x1 - 11, top - 1, 7, STAL[4]);
}); });
export const bordSprite = () => en('bord', () => { const P = new Pix(28, 24); // (fot-y = rad 21, mitten x 14)
  P.rect(5, 20, 19, 3, SKUGGA, 0.3); P.rect(12, 11, 4, 9, STAL[2]); P.vl(12, 11, 9, STAL[4]); P.vl(15, 11, 9, STAL[1]); P.rect(8, 19, 12, 2, STAL[2]); P.hl(8, 19, 12, STAL[4]); P.hl(8, 20, 12, STAL[0]);
  for (let j = 0; j < 9; j++) { const b = [8, 11, 12, 13, 13, 13, 12, 11, 8][j]; for (let i = -b; i <= b; i++) P.px(14 + i, 3 + j, Math.abs(i) > b - 1 || j === 0 ? 0xfffaf0 : i + j * 2 < 2 ? 0xfdf6e6 : i + j * 2 < 14 ? 0xf0e4cc : 0xdccdb0); }
  for (let j = 0; j < 2; j++) { const b = [11, 8][j]; P.hl(14 - b, 12 + j, b * 2 + 1, j ? KORALL[0] : KORALL[2]); } P.px(2, 10, KORALL[2]); P.px(26, 10, KORALL[1]);
  return P.flush(); });
export const stolSprite = (sp) => en('stol' + sp, () => { const P = new Pix(16, 24), X = (x) => (sp ? 15 - x : x); // vänsterstolen: ryggen till vänster (fot-y = rad 21)
  const v = (x, y, h, c) => P.vl(X(x), y, h, c), r = (x, y, w, h, c) => { for (let i = 0; i < w; i++) v(x + i, y, h, c); };
  P.rect(2, 20, 12, 2, SKUGGA, 0.3); r(3, 14, 1, 7, STAL[1]); r(12, 14, 1, 7, STAL[1]); r(5, 15, 1, 4, STAL[2]); r(2, 4, 2, 11, TEAL[2]); v(2, 4, 11, TEAL[sp ? 1 : 3]); r(2, 3, 2, 1, TEAL[4]); r(2, 12, 12, 3, TEAL[2]); r(2, 12, 12, 1, TEAL[4]); r(2, 14, 12, 1, TEAL[0]);
  return P.flush(); });
export const bankSprite = () => en('bank', () => { const P = new Pix(52, 30); // parkbänk i trä mellan två blomlådor (fot-y = rad 26, mitten x 26)
  P.rect(1, 25, 51, 3, SKUGGA, 0.3);
  P.rect(11, 6, 30, 3, TRA[3]); P.hl(11, 6, 30, TRA[4]); P.hl(11, 8, 30, TRA[1]); P.rect(11, 10, 30, 3, TRA[2]); P.hl(11, 10, 30, TRA[4]); P.hl(11, 12, 30, TRA[1]);
  P.rect(11, 15, 30, 5, TRA[3]); P.hl(11, 15, 30, TRA[4]); P.hl(11, 17, 30, TRA[2]); P.hl(11, 19, 30, TRA[0]); for (const x of [14, 36]) { P.rect(x, 6, 2, 9, STAL[1]); P.rect(x, 20, 2, 6, STAL[1]); P.vl(x, 20, 6, STAL[3]); }
  for (const x of [0, 41]) { lada(P, x, 14, 11, 12, STEN, 2); for (let i = 0; i < 11; i++) for (let j = 0; j < 7; j++) { const h = hash(i >> 1, j >> 1, x + 5); if (j === 0 && (i < 2 || i > 8)) continue; P.px(x + i, 8 + j, h > 0.75 ? [KORALL[3], GULD[3], 0xfff8ec][(i + j) % 3] : i + j < 5 ? LOV[4] : i + j < 11 ? LOV[3] : LOV[2]); } }
  return P.flush(); });
export const palmSprite = () => en('palm', () => { const P = new Pix(40, 58); // kentiapalm i stenkruka (fot-y = rad 54, mitten x 20)
  P.rect(12, 53, 18, 3, SKUGGA, 0.3); lada(P, 13, 42, 14, 13, STEN, 2); P.rect(12, 41, 16, 3, STEN[3]); P.hl(12, 41, 16, STEN[4]); P.hl(12, 43, 16, STEN[1]); P.rect(14, 40, 12, 1, TRA[0]);
  P.vl(19, 22, 19, TRA[2]); P.vl(20, 22, 19, TRA[1]); for (let y = 24; y < 40; y += 4) P.hl(19, y, 2, TRA[3]);
  const blad = (dx, dy, n) => { for (let k = 0; k <= n; k++) { const u = k / n, x = 20 + dx * u, y = 22 + dy * u + 9 * u * u, l = Math.round(4 * Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1))) + 1; P.px(x, y, LOV[4]); for (let j = 1; j <= l; j++) { P.px(x - (dx > 0 ? j >> 1 : -(j >> 1)), y + j, j < 2 ? LOV[3] : LOV[2]); if (j === l) P.px(x - (dx > 0 ? j >> 1 : -(j >> 1)), y + j, LOV[1]); } } };
  blad(-8, -20, 20); blad(8, -21, 20); blad(-17, -10, 22); blad(17, -11, 22); blad(-14, 2, 18); blad(14, 1, 18); blad(1, -20, 16);
  return P.flush(); });
export const kloSprite = () => en('klo', () => { const w = K.KLO.x1 - K.KLO.x0, P = new Pix(w + 4, 66); // klomaskinen: glaslåda full av leksaker, rosa skåp (fot-y = rad 62)
  P.rect(1, 61, w + 2, 3, SKUGGA, 0.45); const R = [0x6a1848, 0xa82a70, 0xe04898, 0xff7ab8, 0xffb8dc];
  lada(P, 0, 0, w, 62, R, 2); P.rect(2, 2, w - 4, 9, 0x2a0a24); text(P, SMALL, $t('KLO'), mitt(SMALL, $t('KLO'), w / 2), 4, GULD[3]);
  P.rect(3, 13, w - 6, 27, 0x7ac4e4); P.rect(3, 13, w - 6, 10, 0xa4daf0); P.rect(3, 34, w - 6, 6, 0x4a88b0); P.box(2, 12, w - 4, 29, STAL[3]); P.hl(3, 13, w - 6, STAL[1]);
  P.rect(0, 42, w, 5, R[3]); P.hl(0, 42, w, R[4]); P.hl(0, 46, w, R[0]); P.rect(6, 38, 1, 4, STAL[1]); P.rect(5, 37, 3, 3, 0xff3030); P.rect(13, 43, 4, 2, 0x7cff6b); P.rect(20, 43, 4, 2, GULD[3]);
  P.rect(5, 50, 11, 8, 0x1c0a1c); P.box(5, 50, 11, 8, STAL[2]); P.rect(20, 50, 6, 7, STAL[2]); P.hl(20, 50, 6, STAL[4]); P.rect(22, 52, 2, 3, 0x1a1a22);
  P.flush(); for (const [id, x] of [['nalle-liten', 10], ['plysch-lilja', 22]]) try { P.ctx.save(); P.ctx.beginPath(); P.ctx.rect(3, 13, w - 6, 27); P.ctx.clip(); drawToy(P.ctx, id, x, 40, 0, { skugga: false }); P.ctx.restore(); } catch { P.ctx.restore(); }
  P.ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let j = 0; j < 24; j++) P.ctx.fillRect(6 + ((24 - j) >> 1), 14 + j, 2, 1);
  return P.canvas; });
export const kittelSprite = () => en('kittel', () => { const w = K.KITTEL.x1 - K.KITTEL.x0, P = new Pix(w + 4, 66), R = [0x1c4a24, 0x2e7236, 0x48a04a, 0x7cc86a, 0xbcec9c]; // Kittelmullvaden: grön kulle med sex hål och en skylt (fot-y = rad 62)
  P.rect(1, 61, w + 2, 3, SKUGGA, 0.45);
  lada(P, 2, 0, w - 4, 24, [0x5a3a0c, 0x9a6a1c, 0xe8b840, 0xffdc70, 0xfff2b0], 2); P.rect(4, 2, w - 8, 20, 0x2c1a44);
  const M = ['..mmmm..', '.mmmmmm.', 'mmkmmkmm', 'mmmppmmm', '.mlwwlm.', '..llll..']; M.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) P.px((w >> 1) - 8 + i * 2 + a, 7 + j * 2 + b, { m: i < 3 ? 0x9a7a66 : 0x7c5e4e, k: 0x140c10, p: 0xf08a9a, l: 0xd8b8a0, w: WHITE }[ch]); }));
  P.rect(5, 24, 3, 10, STAL[2]); P.rect(w - 8, 24, 3, 10, STAL[1]); P.vl(5, 24, 10, STAL[4]);
  P.rect(0, 34, w, 14, R[2]); P.hl(0, 34, w, R[4]); P.vl(0, 34, 14, R[3]); P.vl(w - 1, 34, 14, R[1]); for (let r = 0; r < 2; r++) for (let k = 0; k < 3; k++) { const hx = 7 + k * 11, hy = 37 + r * 6; P.rect(hx - 3, hy, 7, 3, 0x2a1a14); P.hl(hx - 3, hy, 7, R[1]); P.hl(hx - 2, hy + 3, 5, R[3]); }
  P.rect(0, 48, w, 14, 0xd8a83c); for (let x = 0; x < w; x += 6) { P.rect(x, 48, 3, 14, 0xf4ecd8); } P.hl(0, 48, w, GULD[4]); P.rect(0, 59, w, 3, GULD[0]); P.vl(w - 1, 48, 14, GULD[0]);
  P.rect(w - 9, 26, 2, 12, 0xfff8ec); for (let j = 0; j < 9; j++) P.px(w - 10 - (j >> 2), 22 + j, KORALL[3]), P.px(w - 8 + (j >> 2), 22 + j, KORALL[2]);   // fjädern i sitt ställ
  return P.flush(); });
export const vinstSprite = () => en('vinst', () => bild(K.VINST.x1 - K.VINST.x0 + 6, 86, K.VINST.x0 - 2, 42, (P) => { // vinstdisken: hyllor bakom, glasmonter framför
  const { x0, x1, top, y, fy } = K.VINST, w = x1 - x0;
  P.rect(x0, fy, w + 2, 2, SKUGGA, 0.45); for (let x = x0; x < x1; x++) P.vl(x, y, fy - y, LILA[x < x0 + 3 ? 3 : 2]); P.vl(x1 - 1, y, fy - y, LILA[0]); P.rect(x0 + 3, y + 3, w - 6, 8, 0x160c28); P.box(x0 + 3, y + 3, w - 6, 8, GULD[2]); text(P, SMALL, $t('VINSTER'), mitt(SMALL, $t('VINSTER'), (x0 + x1) / 2), y + 5, GULD[3]);
  P.rect(x0 - 1, top, w + 2, y - top, STAL[3]); P.hl(x0 - 1, top, w + 2, WHITE); P.hl(x0 - 1, y - 1, w + 2, STAL[1]); P.rect(x1 - 11, top - 6, 8, 7, STAL[1]); P.hl(x1 - 11, top - 6, 8, STAL[3]); P.rect(x1 - 10, top - 5, 6, 3, 0xffd84f); P.rect(x0 + 3, top - 3, 7, 4, 0xffb0d0); P.hl(x0 + 3, top - 3, 7, WHITE); P.vl(x0 + 6, top - 3, 4, KORALL[2]);
}));
export function vinstHyllor(ctx, x0, w) {
  // hyllorna på väggen bakom vinstdisken med riktiga leksaker (ritas i bakgrundsbilden en gång)
  for (const [y, ids] of [[62, ['badanka', 'figur-glod']], [82, ['nalle-liten', 'figur-hoa']]]) {
    ctx.fillStyle = css(LILA[4]); ctx.fillRect(x0, y, w, 1); ctx.fillStyle = css(LILA[2]); ctx.fillRect(x0, y + 1, w, 1); ctx.fillStyle = '#140a24'; ctx.fillRect(x0, y + 2, w, 1);
    ids.forEach((id, i) => { try { drawToy(ctx, id, x0 + 8 + i * 15, y, 0, { skugga: false }); } catch { /* saknas i katalogen */ } });
  }
}

export function neonText(ctx, s, cx, y, c) { const F = textW(BIG, s) > 112 ? SMALL : BIG; ctxText(ctx, F, s, mitt(F, s, cx), F === SMALL ? y + 1 : y, c); }

// ================= maten =================
const RATT = {
  nudelsoppa: ['..gg.r..w...', '.nnnnnnnnnn.', 'kwwwwwwwwwwk', 'kRRRRRRRRRRk', '.krrrrrrrrk.', '..kkrrrrkk..'],
  dumplings: ['............', '..ww..ww....', '.wwwwwwwwww.', '.wcwwcwwcww.', 'bbbbbbbbbbbb', '.BbBbBbBbBB.'],
  riswok: ['...g.o......', '..wgwowgww..', '.wowwgwwoww.', 'kTTTTTTTTTTk', '.kttttttttk.', '..kkttttkk..'],
  tacos: ['..rgr..grg..', '.yyyyy.yyyyy', 'yyYYyyyyYYyy', 'yYYYYyyYYYYy', 'yYYYYyyYYYYy', '............'],
  burrito: ['............', '..eeeeeeee..', '.eeedeeeedr.', '.eedeeeedeg.', '.ssssseeeee.', '.sSsSs......'],
  nachos: ['...y...y....', '..yYy.yYyrr.', '.yYYyyYYyrrr', '.yyYYyyYyrrr', 'wwwwwwwwwwww', '.cccccccccc.'],
  jordgubb: ['......R.....', '.....R......', '..wwwRwww...', '..wpppppw...', '..wpPPPpw...', '...wpPpw....', '...wpppw....', '...wwwww....'],
  mango: ['......G.....', '.....G......', '..wwwGwww...', '..woooooow..', '..woOOOow...', '...woOow....', '...wooow....', '...wwwww....'],
  yoghurt: ['....w.......', '...www.r....', '..wwwwwww...', '.wwcwwwbww..', 'LLLLLLLLLL..', '.LlLlLlLl...', '..LLLLLL....'],
};
const RF = { g: '#64aa3e', G: '#46a35a', r: '#e04848', R: '#d85a48', w: '#fff8ec', n: '#f4d890', k: '#5a1c18', c: '#dcc8a8', b: '#c48e54', B: '#744624', o: '#ff9a3a', O: '#ffc070', T: '#229090', t: '#16686a', y: '#f0c040', Y: '#c88a24', e: '#f4e4c4', d: '#d8b888', s: '#bcc6d0', S: '#8a96a4', p: '#ff7a98', P: '#ffb0c4', L: '#8a5ed0', l: '#c09cf4' };
export function ratt(ctx, id, x, y, kvar = 1) {
  // maten med botten på y och mitten på x; kvar 1 → 0 = det som är uppätet försvinner uppifrån
  const M = RATT[id]; if (!M) return;
  const h = M.length, bort = Math.floor((1 - kvar) * (h - 1));
  for (let j = bort; j < h; j++) for (let i = 0; i < M[j].length; i++) { const c = RF[M[j][i]]; if (c) { ctx.fillStyle = c; ctx.fillRect(x - 6 + i, y - h + j, 1, 1); } }
}
export function bricka(ctx, x, y) { ctx.fillStyle = css(KORALL[1]); ctx.fillRect(x - 9, y - 1, 18, 2); ctx.fillStyle = css(KORALL[4]); ctx.fillRect(x - 9, y - 2, 18, 1); }
export function mullvad(ctx, x, y, typ, glad) {
  // 🐾 mullvaden i spelet: 24 bred, fötterna på y. typ: 'van' | 'guld' | 'igel' (igelkotten som sover)
  const P = en(`mull${typ}${glad}`, () => {
    const Q = new Pix(28, 26), M = typ === 'guld' ? [0x7a5214, 0xb8842a, 0xe8b840, 0xffdc70] : typ === 'igel' ? [0x3a2a24, 0x5e463a, 0x846652, 0xb0907a] : [0x4a3630, 0x6e5248, 0x927062, 0xb89484];
    for (let j = 0; j < 25; j++) for (let i = 0; i < 26; i++) { const u = (i - 12.5) / 11.5, v = (j - 13) / 13, r = u * u + (j < 13 ? v * v : 0); if (r > 1) continue; const s = u + v; Q.px(i + 1, j, r > 0.86 ? M[0] : s < -0.7 ? M[3] : s < 0.35 ? M[2] : M[1]); }
    if (typ === 'igel') { for (let k = 0; k < 15; k++) { const a = Math.PI * (1.02 + k / 14.6), x = 13.5 + Math.cos(a) * 11, y2 = 13 + Math.sin(a) * 12; Q.line(x, y2, 13.5 + Math.cos(a) * 14, 13 + Math.sin(a) * 14.4, k % 2 ? 0xd8c0a0 : M[1]); } for (let j = 9; j < 25; j++) for (let i = 5; i < 23; i++) if (((i - 13.5) / 8.4) ** 2 + ((j - 17) / 8) ** 2 < 1) Q.px(i, j, 0xf0d4b4); Q.hl(8, 15, 4, 0x3a2420); Q.hl(16, 15, 4, 0x3a2420); Q.px(7, 14, 0x3a2420); Q.px(20, 14, 0x3a2420); Q.rect(12, 18, 3, 2, 0x2a1a18); }
    else {
      for (let j = 12; j < 25; j++) for (let i = 6; i < 22; i++) if (((i - 13.5) / 7.4) ** 2 + ((j - 19) / 7) ** 2 < 1) Q.px(i, j, typ === 'guld' ? 0xfff2b0 : 0xe4c8b4);
      if (glad) { for (const x0 of [7, 16]) { Q.px(x0, 10, 0x140c10); Q.px(x0 + 1, 9, 0x140c10); Q.px(x0 + 2, 9, 0x140c10); Q.px(x0 + 3, 10, 0x140c10); } Q.rect(10, 17, 7, 4, 0x7a2030); Q.rect(11, 19, 5, 2, 0xff8a9a); Q.hl(10, 17, 7, WHITE); }
      else { for (const x0 of [8, 17]) { Q.rect(x0, 8, 2, 3, 0x140c10); Q.px(x0, 8, WHITE); } Q.hl(12, 18, 4, 0x7a4a44); Q.px(11, 17, 0x7a4a44); Q.px(16, 17, 0x7a4a44); }
      Q.rect(12, 12, 4, 3, 0xf08a9a); Q.hl(12, 12, 3, 0xffc4cc); Q.rect(5, 12, 3, 2, 0xf0a0a0, 0.6); Q.rect(20, 12, 3, 2, 0xf0a0a0, 0.6); Q.hl(3, 15, 5, M[0]); Q.hl(20, 15, 5, M[0]);
    }
    return Q.flush();
  });
  ctx.drawImage(P, x - 14, y - 25);
}
