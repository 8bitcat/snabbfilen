// 🎁 Tomtens verkstad – bakgrunden till jobbet Tomtenissen (js/jobs/jobb-tomte.js), omritad 2026-12-21 (grafikgranskningen:
// «Verkstad med verktyg, ljusslingor, snö i fönstret och fler leksaker»). Allt ritas EN gång till en cachad canvas:
//   timmerväggen (ramp i fem toner, ljuset uppifrån vänster), golvplankor med trasmatta, verktygstavlan med verktyg och
//   bandrullar, hyllorna fulla av leksaker, fönstret med snöfall, månsken, adventsstjärna och adventsljusstake, kransen,
//   presentpappersrullarna, tomtens säck, granrisgirlangen och ljusslingorna, och paketbänken med transportbandet.
// Saker som hänger eller står (verktyg, leksaker, säck, krans) ritas i ett eget lager som får en kontur i en mörkare ton
// av sin egen färg och en markskugga ner åt höger. Varje bildruta ritas bara lamporna som blinkar och snön som faller.
import { Pix, mul, mix, hash, hex, css } from '../core/floor-pix.js';

// timmerväggen: en stock är 12 rader – ljus överkant, kropp, skugga, fog
const LOG = [0xd2a066, 0xb8834a, 0xb8834a, 0xb8834a, 0xb8834a, 0xb8834a, 0xa07038, 0xa07038, 0xa07038, 0x845a2c, 0x845a2c, 0x5c3c1e];
const MORK = 0x5c3c1e;
const LAMPF = [0xff5a5a, 0xffd23f, 0x6ad08a, 0x6ab0ff];   // (fyra färger: slingorna upprepar sig var 96:e punkt, som väggen)
const SNO = 0xf4f8fc;
// fönstret (glaset)
const GL = { x0: 289, y0: 25, x1: 352, y1: 66 };
const HIMMEL = [0x1a2648, 0x22325a, 0x2a3e6a];

// en hel rad i en färg, rakt in i bildbufferten (snabbare än en punkt i taget)
function rad(P, y, c) {
  const d = P.d, r = c >> 16, g = (c >> 8) & 255, b = c & 255;
  for (let i = y * P.w * 4, e = i + P.w * 4; i < e; i += 4) { d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; }
}

function vagg(P, W) {
  for (let y = 0; y < 146; y++) rad(P, y, LOG[y % 12]);
  // ådring och kvistar, utspridda över hela stocken
  for (let i = 0; i * 12 < 146; i++) {
    const y0 = i * 12;
    for (let k = 0; k < 16; k++) {
      const x0 = (k * 24 + hash(k, i, 7) * 24) | 0, len = 4 + ((hash(k, i, 8) * 9) | 0), r = 2 + ((hash(k, i, 9) * 7) | 0);
      P.hl(x0, y0 + r, len, r < 6 ? 0xa07038 : 0x845a2c);
    }
    if (hash(i, 3, 11) < 0.75) {
      for (let m = 0; m < 4; m++) { const x = m * 96 + ((hash(i, m, 12) * 90) | 0); P.hl(x + 1, y0 + 3, 2, 0x845a2c); P.px(x, y0 + 4, 0x845a2c); P.px(x + 3, y0 + 4, 0x845a2c); P.hl(x + 1, y0 + 4, 2, 0x6e4a24); P.hl(x + 1, y0 + 5, 2, 0xa07038); }
    }
  }
}

function golv(P, W) {
  P.hl(0, 146, W, 0x9a6634); P.rect(0, 147, W, 2, 0x7a4e28); P.hl(0, 149, W, 0x4e321a);   // golvlisten
  const rader = [[150, 4], [154, 5], [159, 6], [165, 7], [172, 4]];
  rader.forEach(([y0, h], r) => {
    const bas = r % 2 ? 0x86562c : 0x8e5c30;
    for (let y = y0; y < y0 + h; y++) rad(P, y, y === y0 ? 0xa06a38 : y === y0 + h - 1 ? 0x6a4222 : bas);
    for (let x = -96; x < W + 96; x += 48) {
      const sx = x + ((r * 29) % 48), gx = x + ((r * 29 + 27) % 48);
      P.vl(sx, y0 + 1, h - 1, 0x4e321a); P.vl(sx + 1, y0 + 1, h - 2, 0xa06a38);
      P.px(sx + 3, y0 + (h >> 1), 0x5a3a1e); P.px(sx - 3, y0 + (h >> 1), 0x5a3a1e);
      P.hl(gx, y0 + 1 + ((h - 2) >> 1), 7, mul(bas, 0.88));
    }
  });
}

function matta(P) {   // en trasmatta där man står
  const X0 = 64, X1 = 146, Y0 = 157, Y1 = 170;
  const R = [0xc9323a, 0xf2e6cf, 0x2f7d47, 0xf2e6cf, 0x3a6ab0, 0xf2e6cf, 0xe8b84a, 0xf2e6cf];
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const c = R[((y - Y0) >> 1) % R.length]; P.px(x, y, (x + ((y - Y0) >> 1) * 4) % 7 === 0 ? mul(c, 0.86) : c); }
  P.hl(X0, Y0, X1 - X0 + 1, 0xa02630); P.hl(X0, Y1, X1 - X0 + 1, 0x8e1e26); P.vl(X0, Y0, Y1 - Y0 + 1, 0xa02630); P.vl(X1, Y0, Y1 - Y0 + 1, 0x8e1e26);
  P.hl(X0, Y1 + 1, X1 - X0 + 1, 0x4e321a);
  for (let y = Y0; y <= Y1; y += 2) { P.hl(X0 - 3, y, 3, 0xe8dcc0); P.hl(X1 + 1, y, 3, 0xe8dcc0); }
}

// ett eget lager för saker som hänger eller står: kontur + markskugga läggs på när allt är ritat
function lager(W, H) { return new Pix(W, H); }
function laggIn(P, O, W, H) {
  const d = O.d, a0 = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) a0[i] = d[i * 4 + 3] > 0 ? 1 : 0;
  // konturen: en mörkare ton av grannens färg
  const kont = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (a0[i]) continue;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const j = ny * W + nx; if (!a0[j]) continue;
      kont.push(i, mul((d[j * 4] << 16) | (d[j * 4 + 1] << 8) | d[j * 4 + 2], 0.52)); break;
    }
  }
  for (let k = 0; k < kont.length; k += 2) { const i = kont[k], c = kont[k + 1]; d[i * 4] = c >> 16; d[i * 4 + 1] = (c >> 8) & 255; d[i * 4 + 2] = c & 255; d[i * 4 + 3] = 255; }
  // markskuggan: ljuset kommer uppifrån vänster
  for (let y = H - 1; y > 0; y--) for (let x = W - 1; x > 0; x--) {
    if (d[(y * W + x) * 4 + 3] || !d[((y - 1) * W + x - 1) * 4 + 3]) continue;
    P.darken(x, y, 1, 1, 0.72);
  }
  for (let i = 0; i < W * H; i++) if (d[i * 4 + 3]) { const pi = i * 4; P.d[pi] = d[pi]; P.d[pi + 1] = d[pi + 1]; P.d[pi + 2] = d[pi + 2]; P.d[pi + 3] = 255; }
}
// leksakerna från jobbet ritas med ctx.fillStyle/fillRect – en låtsas-ctx skriver dem rakt in i lagret (ingen läsning från en canvas)
function ctxTillLager(O, rita) {
  let c = 0;
  rita({ set fillStyle(v) { c = hex(v, 0x888888); }, get fillStyle() { return css(c); }, fillRect(x, y, w, h) { O.rect(x, y, w, h, c); } });
}

// en färg med ljus vänsterkant och skuggad högerkant
function kropp(O, c, x, y, w, h) { O.rect(x, y, w, h, c); O.vl(x, y, h, mix(c, 0xfff8ec, 0.35)); O.vl(x + w - 1, y, h, mul(c, 0.74)); }

function verktygstavla(P, O) {
  const X0 = 4, Y0 = 112, X1 = 146, Y1 = 144;
  P.darken(X0 + 2, Y0 + 2, X1 - X0 + 1, Y1 - Y0 + 1, 0.72);
  P.box(X0, Y0, X1 - X0 + 1, Y1 - Y0 + 1, MORK);
  P.rect(X0 + 1, Y0 + 1, X1 - X0 - 1, Y1 - Y0 - 1, 0x93602f);
  P.hl(X0 + 1, Y0 + 1, X1 - X0 - 1, 0xc08a4c); P.vl(X0 + 1, Y0 + 1, Y1 - Y0 - 1, 0xc08a4c);
  P.hl(X0 + 2, Y1 - 1, X1 - X0 - 2, 0x7a4e28); P.vl(X1 - 1, Y0 + 2, Y1 - Y0 - 2, 0x7a4e28);
  // hålskivan
  for (let y = Y0 + 2; y < Y1 - 1; y++) for (let x = X0 + 2; x < X1 - 1; x++) P.px(x, y, (x - X0) % 4 === 2 && (y - Y0) % 4 === 2 ? 0x8a6236 : 0xd0a46c);
  P.hl(X0 + 2, Y0 + 2, X1 - X0 - 3, 0xb88a52); P.vl(X0 + 2, Y0 + 3, Y1 - Y0 - 5, 0xb88a52);
  const R = (c, x, y, w = 1, h = 1) => O.rect(x, y, w, h, c);
  // fogsvansen
  R(0xb8743a, 8, 117, 6, 8); R(0xd89a5a, 8, 117, 6, 1); R(0xd89a5a, 8, 117, 1, 8); R(0x8a5228, 13, 118, 1, 7); O.erase(10, 119, 2, 4);
  for (let i = 0; i < 19; i++) { const x = 14 + i, top = 118 + Math.round(i * 2 / 18); R(0xe4e8ee, x, top); R(0xc0c6d0, x, top + 1, 1, 123 - top - 1); R(0xa8aeb8, x, 123); if (i % 2 === 0) R(0x8a909a, x, 124); }
  // hammaren
  R(0xc8ccd4, 36, 117, 8, 1); R(0x9aa0aa, 36, 118, 8, 1); R(0x6a6e78, 36, 119, 8, 1); R(0x9aa0aa, 43, 120);
  R(0xd89a5a, 39, 120, 1, 10); R(0xa86a34, 40, 120, 1, 10); R(0xe0525a, 39, 125, 1, 5); R(0xa02630, 40, 125, 1, 5);
  // tången
  R(0xc8ccd4, 48, 117, 1, 5); R(0x9aa0aa, 49, 117, 1, 5); R(0xc8ccd4, 51, 117, 1, 5); R(0x9aa0aa, 52, 117, 1, 5); R(0x9aa0aa, 48, 122, 5, 2); R(0x6a6e78, 50, 122);
  for (let j = 0; j < 6; j++) { const lx = 49 - Math.round(j * 2 / 5), rx = 51 + Math.round(j * 2 / 5); R(0xe0525a, lx, 124 + j); R(0xa02630, lx + 1, 124 + j); R(0xe0525a, rx, 124 + j); R(0xa02630, rx + 1, 124 + j); }
  // skruvmejslar
  [[58, 0xd8343c], [63, 0xe8b84a], [68, 0x3a7bd5]].forEach(([x, c]) => { kropp(O, c, x - 1, 117, 3, 5); R(mul(c, 0.6), x - 1, 122, 3, 1); R(0xc0c6d0, x, 123, 1, 5); R(0x8a909a, x, 128); });
  // skiftnyckeln
  R(0x9aa0aa, 73, 117, 7, 4); O.erase(75, 117, 3, 2); R(0xc8ccd4, 73, 117, 2, 1); R(0xc8ccd4, 78, 117, 2, 1); R(0xc0c6d0, 75, 121, 1, 7); R(0x8a909a, 76, 121, 1, 7); R(0x9aa0aa, 74, 128, 4, 2); R(0x6a6e78, 75, 128, 2, 1);
  // saxen till pappret
  for (let j = 0; j < 9; j++) { const a = 84 + (j >> 1), b = 93 - (j >> 1); R(0xd8dce4, a, 117 + j); R(0x9aa0aa, a + 1, 117 + j); R(0xd8dce4, b - 1, 117 + j); R(0x9aa0aa, b, 117 + j); }
  for (const rx of [84, 89]) { R(0xe0782a, rx, 126, 5, 4); O.erase(rx + 1, 127, 3, 2); R(0xf0a060, rx, 126, 5, 1); R(0xb0541a, rx + 4, 127, 1, 3); }
  // tumstocken
  R(0xf0d060, 99, 117, 1, 13); R(0xc8a030, 100, 117, 1, 13); for (let k = 0; k < 4; k++) R(0x5a4a20, 100, 118 + 3 * k); R(0x9aa0aa, 99, 122, 2, 1); R(0x9aa0aa, 99, 126, 2, 1);
  // penslar
  [[105, 0xd8343c], [110, 0x2f9e5a]].forEach(([x, c]) => { R(0xd8a060, x, 117, 1, 6); R(0xa87038, x + 1, 117, 1, 6); R(0xc0c6d0, x, 123, 2, 2); R(c, x, 125, 2, 3); R(mul(c, 0.7), x + 1, 126, 1, 2); });
  // bandrullarna på en pinne – rosettbanden
  P.hl(116, 120, 28, 0xc08a4c); P.hl(116, 121, 28, 0x845a2c); P.vl(115, 118, 5, MORK); P.vl(144, 118, 5, MORK);
  [[118, 0xd8343c], [127, 0xe8b84a], [136, 0xf4f1ea]].forEach(([x, c]) => {
    R(0xc08a4c, x, 119, 7, 1); kropp(O, c, x + 1, 120, 5, 6); R(0x8a5a2e, x, 126, 7, 1);
    R(c, x + 3, 127, 1, 3); R(c, x + 4, 129); R(mul(c, 0.8), x + 5, 130);
  });
  // en hylla längst ner med burkar
  P.hl(6, 136, 139, 0xd8a868); P.hl(6, 137, 139, 0xa86e38); P.hl(6, 138, 139, 0x7a4e28); P.darken(7, 139, 138, 2, 0.75);
  kropp(O, 0xd8343c, 9, 130, 6, 6); R(0xc0c6d0, 9, 130, 6, 1); R(0xfff8ec, 11, 132, 2, 2);
  kropp(O, 0x2f9e5a, 16, 131, 6, 5); R(0xc0c6d0, 16, 131, 6, 1); R(0xffd23f, 18, 133, 2, 1);
  kropp(O, 0xf4f1ea, 25, 131, 5, 5); R(0xd8343c, 25, 131, 5, 1); R(0x3a7bd5, 26, 133, 3, 1);
  kropp(O, 0xa8d0e0, 60, 130, 5, 6); R(0xc0c6d0, 60, 130, 5, 1); R(0x6a6e78, 61, 133); R(0x6a6e78, 63, 134); R(0x6a6e78, 62, 132);
  R(0xc8a070, 84, 132, 7, 4); O.erase(86, 133, 3, 2); R(0xe0c090, 84, 132, 7, 1);
  R(0xe8dcc0, 105, 131, 5, 5); R(0xb8a888, 109, 132, 1, 4); R(0xb8a888, 106, 133, 3, 1); R(0xfff8ec, 105, 131);
  R(0x3a7bd5, 126, 132, 8, 4); R(0x8ab4f0, 126, 132, 8, 1); R(0xf4f1ea, 129, 132, 2, 4);   // en liten klapp som väntar
}

function hylla(P, y, x0 = 154, x1 = 278) {
  const w = x1 - x0 + 1;
  P.darken(x0 + 1, y + 6, w, 1, 0.7); P.darken(x0 + 1, y + 7, w, 1, 0.84);
  P.hl(x0, y, w, 0xe0b070); P.hl(x0, y + 1, w, 0xc8955a);
  P.hl(x0, y + 2, w, 0xa86e38); P.hl(x0, y + 3, w, 0x93602f); P.hl(x0, y + 4, w, 0x7a4e28); P.hl(x0, y + 5, w, MORK);
  P.vl(x0, y, 5, 0xe0b070); P.vl(x1, y, 6, MORK);
  for (const bx of [x0 + 6, x1 - 12]) {
    for (let j = 0; j < 7; j++) { P.hl(bx, y + 6 + j, 7 - j, 0x93602f); P.px(bx, y + 6 + j, 0xb8834a); P.px(bx + 6 - j, y + 6 + j, MORK); P.darken(bx + 7 - j, y + 7 + j, 1, 1, 0.72); }
  }
}

function hyllLeksaker(O) {
  const R = (c, x, y, w = 1, h = 1) => O.rect(x, y, w, h, c);
  // klossar med bokstäver
  kropp(O, 0xd8343c, 186, 52, 6, 6); R(0xf07a7a, 186, 52, 6, 1); R(0xfff8ec, 188, 54, 2, 2);
  kropp(O, 0x3a7bd5, 192, 52, 6, 6); R(0x8ab4f0, 192, 52, 6, 1); R(0xfff8ec, 194, 54, 1, 2); R(0xfff8ec, 195, 55);
  kropp(O, 0xe8b84a, 189, 46, 6, 6); R(0xf8dc8a, 189, 46, 6, 1); R(0xd8343c, 191, 48, 2, 2);
  // dalahästen
  const D = 0xd8343c, DL = 0xf07a7a, DS = 0xa02630;
  R(D, 231, 49, 9, 4); R(D, 238, 45, 3, 5); R(D, 239, 43, 4, 3); R(D, 243, 44, 1, 2); R(D, 231, 53, 2, 5); R(D, 238, 53, 2, 5); R(D, 230, 49, 1, 4);
  R(DL, 231, 49, 7, 1); R(DL, 238, 45, 1, 4); R(DL, 239, 43, 3, 1); R(DS, 232, 52, 8, 1); R(DS, 239, 53, 1, 5); R(DS, 232, 53, 1, 5);
  R(0x3a7bd5, 233, 50, 3, 2); R(0xffd23f, 234, 50); R(0xfff8ec, 236, 51); R(0x2f9e5a, 232, 51); R(0x7a1a24, 237, 44, 1, 4); R(0xfff8ec, 241, 44);
  // nötknäpparen
  kropp(O, 0x2a3a6a, 269, 38, 5, 4); R(0xe8b84a, 269, 42, 5, 1); R(0xf1c7a3, 269, 43, 5, 3); R(0x2a2430, 270, 44); R(0x2a2430, 272, 44);
  R(0xfff8ec, 269, 46, 5, 2); kropp(O, 0xd8343c, 268, 48, 7, 4); R(0xe8b84a, 271, 49); R(0xe8b84a, 271, 51); R(0x2a2430, 268, 52, 7, 1);
  R(0x2a3a6a, 269, 53, 2, 4); R(0x2a3a6a, 272, 53, 2, 4); R(0x1c1a28, 269, 57, 2, 1); R(0x1c1a28, 272, 57, 2, 1);
  // trumman med pinnar
  R(0xf8eedc, 157, 82, 10, 1); R(0xe8b84a, 156, 83, 12, 1); kropp(O, 0xd8343c, 156, 84, 12, 7); R(0xe8b84a, 156, 91, 12, 1);
  for (let i = 0; i < 5; i++) { R(0xfff8ec, 157 + i * 2, 85 + (i % 2) * 2, 1, 2); R(0xfff8ec, 158 + i * 2, 86, 1, 2); }
  for (let j = 0; j < 4; j++) { R(0xd8a060, 158 + j, 78 + j); R(0xd8a060, 166 - j, 78 + j); } R(0xf4f1ea, 157, 77); R(0xf4f1ea, 167, 77);
  // staplingstornet
  R(0xb8834a, 193, 90, 13, 2); R(0xd8a060, 193, 90, 13, 1); R(0xd8a060, 199, 74, 2, 2);
  [[12, 0xd8343c], [10, 0xf07a2a], [8, 0xe8b84a], [6, 0x2f9e5a], [4, 0x3a7bd5]].forEach(([w, c], i) => {
    const y = 87 - i * 3, x = 200 - (w >> 1);
    R(c, x, y, w, 3); R(mix(c, 0xfff8ec, 0.38), x, y, w, 1); R(mul(c, 0.74), x, y + 2, w, 1); R(mul(c, 0.74), x + w - 1, y, 1, 3);
  });
  R(0xd8343c, 198, 72, 4, 3); R(0xf07a7a, 198, 72, 3, 1);
  // gunghästen
  for (let x = 236; x <= 254; x++) { const u = (x - 245) / 9, y = 90 - Math.round(2 * u * u); R(0x8a5a2e, x, y, 1, 2); R(0xb8834a, x, y); }
  R(0xc08a4c, 239, 84, 2, 6); R(0xc08a4c, 250, 84, 2, 5); R(0x93602f, 240, 84, 1, 6); R(0x93602f, 251, 84, 1, 5);
  const V = 0xf4ecdc;
  R(V, 239, 79, 13, 5); R(V, 249, 74, 3, 6); R(V, 250, 72, 5, 3); R(0xd8ccb8, 239, 83, 13, 1); R(0xd8ccb8, 251, 74, 1, 5);
  R(0xb8a890, 242, 80); R(0xb8a890, 245, 81); R(0xb8a890, 247, 80);
  R(0xd8343c, 248, 72, 1, 7); R(0xd8343c, 243, 78, 4, 2); R(0xffd23f, 244, 78); R(0x8a5a2e, 238, 79, 1, 4); R(0x2a2430, 253, 73);
}

function fonster(P) {
  const { x0, y0, x1, y1 } = GL;
  // himlen i tre band, stjärnor och månen
  for (let y = y0; y <= y1; y++) P.hl(x0, y, x1 - x0 + 1, y < 36 ? HIMMEL[0] : y < 46 ? HIMMEL[1] : HIMMEL[2]);
  for (let k = 0; k < 22; k++) P.px(x0 + 1 + ((k * 37) % 62), y0 + 5 + ((k * 23) % 24), k % 3 ? 0x8aa0c8 : 0xfff8ec);
  for (const [sx, sy] of [[296, 40], [337, 42]]) { P.px(sx, sy, 0xfff8ec); P.px(sx - 1, sy, 0x8aa0c8); P.px(sx + 1, sy, 0x8aa0c8); P.px(sx, sy - 1, 0x8aa0c8); P.px(sx, sy + 1, 0x8aa0c8); }
  for (let y = 29; y <= 39; y++) for (let x = 338; x <= 350; x++) {
    const a = Math.hypot(x + 0.5 - 344, y + 0.5 - 34) < 4.4, b = Math.hypot(x + 0.5 - 346.5, y + 0.5 - 32.8) < 3.8;
    if (a && !b) P.px(x, y, x < 342 ? 0xfff8ec : 0xe8dcb0);
  }
  // snöiga kullar, granar och en stuga med ljus i fönstret
  const k1 = (x) => 53 + Math.round(2.5 * Math.sin(x / 9)), k2 = (x) => 59 + Math.round(1.5 * Math.sin(x / 6 + 1));
  for (let x = x0; x <= x1; x++) { P.px(x, k1(x), 0xd4e2f2); for (let y = k1(x) + 1; y <= y1; y++) P.px(x, y, 0xa8bcd8); }
  for (const tx of [294, 309, 338, 349]) {
    const b = k1(tx);
    for (let j = 0; j < 9; j++) { const w = 1 + (j >> 1); P.hl(tx - w + 1, b - 9 + j, w * 2 - 1, 0x1e3a4a); if (j % 3 === 1) P.hl(tx - w + 1, b - 9 + j, w, 0xd4e2f2); }
    P.px(tx, b - 10, 0xd4e2f2);
  }
  { const hx = 326, hb = k1(329); P.rect(hx, hb - 4, 7, 4, 0x9a2a2a); P.vl(hx + 6, hb - 4, 4, 0x6a1a1a); P.px(hx + 2, hb - 3, 0xffd23f); P.px(hx + 4, hb - 3, 0xffd23f); P.hl(hx - 1, hb - 5, 9, SNO); P.hl(hx, hb - 6, 7, SNO); P.hl(hx + 1, hb - 7, 5, 0xd4e2f2); P.px(hx + 3, hb - 2, 0xffd23f, 0.35); }
  for (let x = x0; x <= x1; x++) { P.px(x, k2(x), 0xffffff); for (let y = k2(x) + 1; y <= y1; y++) P.px(x, y, SNO); }
  // snödrivor i rutornas hörn och frost i de övre hörnen
  for (const [a, b] of [[x0, 319], [322, x1]]) {
    for (let x = a; x <= b; x++) {
      const d = Math.min(x - a, b - x), h = 2 + Math.max(0, 5 - d), h2 = 1 + Math.max(0, 2 - d);
      P.vl(x, y1 - h + 1, h, SNO); P.px(x, y1 - h + 1, 0xffffff); P.px(x, y1 - h + 2, 0xe4eef8);
      P.vl(x, 44 - h2 + 1, h2, SNO); P.px(x, 44 - h2 + 1, 0xffffff);
    }
    for (const [cy, nd] of [[30, 4], [47, 5]]) for (let i = 0; i < nd; i++) for (let j = 0; j < nd - i; j++) {
      if ((i + j) % 2 && i + j > 1) continue;
      P.px(a + i, cy + j, 0xc8dcf0, 0.85); P.px(b - i, cy + j, 0xc8dcf0, 0.85);
    }
  }
  // karmen: vitmålad, ljus uppe/vänster och skugga nere/höger, spröjsen
  const F0 = 0xfff8ec, F1 = 0xeae2d2, F2 = 0xc8bca6;
  P.darken(287, 71, 72, 1, 0.75);
  P.box(285, 21, 72, 50, MORK);
  for (let y = 22; y <= 69; y++) for (let x = 286; x <= 355; x++) { if (x >= x0 && x <= x1 && y >= y0 && y <= y1) continue; P.px(x, y, F1); }
  P.hl(286, 22, 70, F0); P.vl(286, 22, 48, F0); P.hl(287, 69, 69, F2); P.vl(355, 23, 47, F2);
  P.hl(288, 24, 66, F2); P.vl(288, 24, 43, F2); P.hl(288, 67, 66, F0); P.vl(353, 24, 44, F0);
  P.vl(320, y0, y1 - y0 + 1, F1); P.vl(321, y0, y1 - y0 + 1, F2); P.hl(x0, 45, x1 - x0 + 1, F1); P.hl(x0, 46, x1 - x0 + 1, F2); P.px(320, 45, F0);
  // fönsterbrädan
  P.darken(283, 75, 79, 1, 0.68); P.darken(283, 76, 79, 1, 0.84);
  P.box(281, 69, 80, 6, MORK); P.hl(282, 70, 78, F0); P.rect(282, 71, 78, 2, F1); P.hl(282, 73, 78, F2);
  // gardinstång och gardinkappa i rutigt tyg
  P.hl(282, 20, 78, 0xf0d060); P.hl(282, 21, 78, 0xb8862a); P.rect(280, 19, 3, 4, 0xe8b84a); P.rect(359, 19, 3, 4, 0xe8b84a); P.px(280, 19, 0xfff2a0); P.px(359, 19, 0xfff2a0); P.vl(282, 19, 4, 0x8a6420); P.vl(361, 19, 4, 0x8a6420);
  const BAG = [0, 1, 2, 2, 1, 0];
  for (let x = 286; x <= 355; x++) {
    const bot = 26 + BAG[(x - 286) % 6];
    for (let y = 22; y <= bot; y++) { const n = ((x >> 1) & 1) + ((y >> 1) & 1); P.px(x, y, n === 2 ? 0xc9323a : n === 1 ? 0xe0787a : 0xfbeee6); }
    P.px(x, 22, 0xa02630); P.px(x, bot + 1, 0x8e1e26); P.darken(x, bot + 2, 1, 1, 0.7);
  }
  // adventsstjärnan i vänstra rutan
  P.vl(302, 29, 3, 0xb8862a);
  for (const [dx, dy] of [[0, -3], [-1, -2], [0, -2], [1, -2], [-3, -1], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [3, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [-2, 2], [2, 2]]) P.px(302 + dx, 35 + dy, 0xd8343c);
  P.px(302, 34, 0xffd23f); P.px(302, 35, 0xfff2a0); P.px(301, 34, 0xf0a030); P.px(303, 34, 0xf0a030);
  for (const [dx, dy] of [[-4, -1], [4, -1], [0, -4], [-3, 2], [3, 2], [0, 2], [-2, -3], [2, -3]]) P.px(302 + dx, 35 + dy, 0xffd23f, 0.3);
  // adventsljusstaken på fönsterbrädan
  P.rect(309, 66, 25, 3, 0x7a3a20); P.hl(309, 66, 25, 0xa85a30); P.hl(309, 68, 25, 0x5a2a18);
  for (let i = 0; i < 7; i++) {
    const cx = 312 + 3 * i, hh = 1 + (3 - Math.abs(i - 3)) * 2, top = 66 - hh;
    P.rect(cx - 1, top, 3, hh, 0x8a4a28); P.vl(cx - 1, top, hh, 0xa85a30);
    P.px(cx - 1, top - 3, 0xfff8ec); P.px(cx - 1, top - 2, 0xfff8ec); P.px(cx - 1, top - 1, 0xfff8ec); P.px(cx, top - 3, 0xd8cfc0); P.px(cx, top - 2, 0xd8cfc0); P.px(cx, top - 1, 0xd8cfc0);
    P.px(cx - 1, top - 5, 0xfff2a0); P.px(cx, top - 5, 0xffd23f); P.px(cx - 1, top - 4, 0xffd23f); P.px(cx, top - 4, 0xe8a030);
    for (const [dx, dy] of [[-2, -5], [-2, -4], [1, -5], [1, -4], [-1, -6], [0, -6]]) P.px(cx + dx, top + dy, 0xffd23f, 0.3);
  }
}

// (sakerna vid högerkanten slutar sju punkter innan kanten, så att telefonens band där fortsätter timmerväggen)
function krans(O) {
  const cx = 367, cy = 36;
  for (let y = cy - 8; y <= cy + 8; y++) for (let x = cx - 8; x <= cx + 8; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, r = Math.hypot(dx, dy);
    if (r < 3.2 || r > 6.6) continue;
    const s = dx + dy;
    let c = s < -3 ? 0x5aa868 : s > 3 ? 0x1f5a36 : 0x2f7d47;
    if (hash(x, y, 31) > 0.8) c = s < 0 ? 0x7ac080 : 0x2f7d47;
    O.px(x, y, c);
  }
  for (const [dx, dy] of [[-5, -4], [3, -4], [-6, 2], [4, 1], [-1, -6], [1, 4]]) { O.rect(cx + dx, cy + dy, 2, 2, 0xd8343c); O.px(cx + dx, cy + dy, 0xf07a7a); O.px(cx + dx + 1, cy + dy + 1, 0xa02630); }
  O.rect(cx - 4, cy + 5, 3, 3, 0xd8343c); O.rect(cx + 1, cy + 5, 3, 3, 0xd8343c); O.rect(cx - 1, cy + 6, 2, 2, 0xa02630); O.px(cx - 4, cy + 5, 0xf07a7a);
  O.vl(cx - 2, cy + 8, 3, 0xc9323a); O.vl(cx + 1, cy + 8, 3, 0xc9323a);
}

function papperRullar(P, O) {
  // två konsoler med pinnar, fyra rullar presentpapper och ett ark som hänger ner
  const x0 = 361, w = 12;
  for (const bx of [x0, x0 + w - 2]) { P.darken(bx + 2, 51, 1, 37, 0.72); P.rect(bx, 50, 2, 37, 0x93602f); P.vl(bx, 50, 37, 0xc08a4c); P.hl(bx, 86, 2, MORK); }
  const rullar = [
    { y: 52, c: 0xd8343c, m: 0xfff8ec, typ: 0 }, { y: 61, c: 0x2f9e5a, m: 0xffd23f, typ: 1 },
    { y: 70, c: 0x3a7bd5, m: 0xfff8ec, typ: 2 }, { y: 79, c: 0xe8b84a, m: 0xd8343c, typ: 0 },
  ];
  for (const r of rullar) {
    O.rect(x0, r.y, w, 6, r.c); O.hl(x0, r.y, w, mix(r.c, 0xfff8ec, 0.4)); O.hl(x0, r.y + 4, w, mul(r.c, 0.8)); O.hl(x0, r.y + 5, w, mul(r.c, 0.64));
    for (let x = x0 + 3; x < x0 + w - 1; x++) {
      if (r.typ === 0 && (x - x0) % 4 === 1) { O.px(x, r.y + 2, r.m); O.px(x + 2, r.y + 4, mul(r.m, 0.85)); }
      if (r.typ === 1 && (x - x0) % 5 === 0) { O.px(x, r.y + 1, r.m); O.px(x + 1, r.y + 2, r.m); O.px(x + 2, r.y + 3, r.m); O.px(x + 3, r.y + 4, mul(r.m, 0.8)); }
      if (r.typ === 2 && (x - x0) % 6 === 2) { O.px(x, r.y + 2, r.m); O.px(x - 1, r.y + 3, r.m); O.px(x + 1, r.y + 3, r.m); O.px(x, r.y + 4, mul(r.m, 0.85)); }
    }
    O.rect(x0, r.y, 2, 6, 0xc8a070); O.px(x0, r.y, 0xe0c090); O.rect(x0, r.y + 2, 1, 2, 0x6a4626);
  }
  // arket som hänger ner från den gula rullen
  const a0 = x0 + 2, a1 = x0 + w - 2;
  for (let y = 85; y <= 95; y++) for (let x = a0; x <= a1; x++) {
    if (y === 95 && (x % 3 === 0)) continue;
    O.px(x, y, x === a0 ? 0xf8dc8a : x === a1 ? 0xb8862a : 0xe8b84a);
    if ((x - a0) % 4 === 1 && (y - 85) % 3 === 1) O.px(x, y, 0xd8343c);
  }
}

function sack(O) {
  // tomtens säck: öppen, med klappar som sticker upp, smal hals och bred buk
  const cx = 364;
  kropp(O, 0x2f9e5a, cx - 7, 99, 7, 8); O.rect(cx - 4, 99, 2, 8, 0xd8343c); O.hl(cx - 7, 99, 7, 0x6ad08a); O.rect(cx - 5, 97, 2, 2, 0xd8343c); O.rect(cx - 2, 97, 2, 2, 0xd8343c);
  kropp(O, 0x3a7bd5, cx + 1, 102, 6, 5); O.rect(cx + 3, 102, 1, 5, 0xf4f1ea); O.hl(cx + 1, 102, 6, 0x8ab4f0);
  O.rect(cx - 8, 105, 17, 2, 0x5a141c);
  O.hl(cx - 8, 107, 17, 0xf0d060); O.hl(cx - 8, 108, 17, 0xe8b84a); O.hl(cx - 8, 109, 17, 0xb8862a);
  for (let y = 110; y <= 149; y++) {
    const hw = 6 + Math.round(3 * Math.sin(Math.min(1, (y - 110) / 16) * Math.PI / 2)) - (y > 146 ? y - 146 : 0);
    const a = cx - hw, b = cx + hw;
    for (let x = a; x <= b; x++) {
      const rel = (x - a) / (b - a);
      O.px(x, y, rel < 0.22 ? 0xe0525a : rel < 0.7 ? 0xc9323a : rel < 0.9 ? 0xa02630 : 0x7a1a24);
    }
  }
  for (let y = 111; y <= 115; y++) O.hl(cx - 5, y, 11, y === 111 ? 0xa02630 : 0xc9323a);   // halsen under kanten
  O.px(cx - 5, 112, 0xe0525a); O.px(cx - 5, 113, 0xe0525a);
  for (let y = 114; y <= 134; y++) O.px(cx - 2 + Math.round(Math.sin(y / 5)), y, 0xa02630);
  for (let y = 117; y <= 142; y++) O.px(cx + 4 + Math.round(Math.sin(y / 6) * 0.8), y, 0x7a1a24);
  O.hl(cx - 8, 147, 17, 0x7a1a24);
}

function klocka(O) {   // väggklockan mellan klapparna
  const cx = 295, cy = 106;
  for (let y = cy - 7; y <= cy + 7; y++) for (let x = cx - 7; x <= cx + 7; x++) {
    const r = Math.hypot(x + 0.5 - cx - 0.5, y + 0.5 - cy - 0.5);
    if (r > 6.6) continue;
    O.px(x, y, r > 5.2 ? (x + y < cx + cy ? 0xc08a4c : 0x93602f) : 0xfff8ec);
  }
  for (const [dx, dy] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) O.px(cx + dx, cy + dy, 0x8a6a4a);
  O.vl(cx, cy - 3, 4, 0x2a2430); O.hl(cx, cy, 3, 0x2a2430); O.px(cx, cy, 0xd8343c);
}

// en lampa i en slinga (2×2 med glans, sockel och ett svagt sken)
function lampa(P, lampor, x, y, k) {
  const c = LAMPF[((k % LAMPF.length) + LAMPF.length) % LAMPF.length];
  P.px(x, y - 1, 0x1f3a28);
  for (const [dx, dy] of [[-2, 0], [-2, 1], [1, 0], [1, 1], [-1, 2], [0, 2]]) P.px(x + dx, y + dy, c, 0.28);
  P.rect(x - 1, y, 2, 2, c); P.px(x - 1, y, mix(c, 0xfff8ec, 0.55)); P.px(x, y + 1, mul(c, 0.72));
  lampor.push({ x, y, c, glans: css(mix(c, 0xfff8ec, 0.7)), fg: css(c), dim: css(mul(c, 0.5)), sken: css(c) });
}
// en slinga som hänger mellan krokar: sladden + lampor var `steg`:e punkt
function slinga(P, lampor, krokar, y0, sag, steg, k0 = 0) {
  const yAt = (x) => {
    for (let i = 0; i < krokar.length - 1; i++) {
      const a = krokar[i], b = krokar[i + 1];
      if (x >= a && x <= b) return y0 + Math.round(sag * Math.sin(Math.PI * (x - a) / (b - a)));
    }
    return y0;
  };
  let py = yAt(krokar[0]);
  for (let x = krokar[0]; x <= krokar[krokar.length - 1]; x++) { const y = yAt(x); P.vl(x, Math.min(y, py), Math.abs(y - py) + 1, 0x23402c); py = y; }
  for (const kx of krokar) { P.px(kx, y0 - 1, 0x9aa0aa); P.px(kx, y0 - 2, 0x6a6e78); }
  for (let x = krokar[0] + (steg >> 1); x < krokar[krokar.length - 1]; x += steg) lampa(P, lampor, x, yAt(x) + 2, Math.floor(x / steg) + k0);
}

function girlang(P, lampor, W) {   // granris med kulor, rosetter och lampor högst upp på väggen
  const sag = (x) => 4 + Math.round(4 * Math.sin(Math.PI * ((((x - 24) % 48) + 48) % 48) / 48));
  for (let x = 0; x < W; x++) P.darken(x, sag(x) + 4, 1, 1, 0.7);
  for (let x = 0; x < W; x++) {
    const yc = sag(x);
    for (let dy = -3; dy <= 3; dy++) {
      if (Math.abs(dy) === 3 && hash(x, dy, 21) < 0.5) continue;
      P.px(x, yc + dy, dy <= -2 ? 0x5aa868 : dy <= 0 ? 0x2f7d47 : dy <= 2 ? 0x246a3c : 0x1a4a2c);
    }
    if (x % 3 === 0) P.px(x, yc - 1, 0x7ac080);
  }
  for (let bx = 48; bx < W; bx += 48) {
    const by = sag(bx) + 3, c = (bx / 48 | 0) % 2 ? 0xe8b84a : 0xd8343c;
    P.px(bx, by - 1, 0xe8b84a); P.hl(bx - 1, by, 3, c); P.rect(bx - 2, by + 1, 5, 3, c); P.hl(bx - 1, by + 4, 3, mul(c, 0.7));
    P.px(bx - 1, by + 1, mix(c, 0xfff8ec, 0.6)); P.vl(bx + 2, by + 2, 2, mul(c, 0.7));
  }
  for (let hx = 24; hx < W; hx += 48) {
    P.rect(hx - 4, 1, 3, 3, 0xd8343c); P.rect(hx + 2, 1, 3, 3, 0xd8343c); P.rect(hx - 1, 2, 3, 2, 0xa02630); P.px(hx - 4, 1, 0xf07a7a); P.px(hx + 2, 1, 0xf07a7a);
    P.vl(hx - 2, 4, 4, 0xc9323a); P.vl(hx + 2, 4, 4, 0xc9323a);
  }
  for (let x = 4; x < W; x += 8) if ((x + 4) % 24) lampa(P, lampor, x, sag(x) + 1, x >> 3);
}

function bank(P, lampor, W) {   // paketbänken med transportbandet till säcken
  P.darken(150, 168, W - 150, 2, 0.66); P.darken(150, 170, W - 150, 1, 0.82);
  P.hl(150, 150, W - 150, 0x5e5660); P.rect(150, 151, W - 150, 2, 0x3e363e); P.hl(150, 153, W - 150, 0x2a242a);
  P.hl(150, 154, W - 150, 0xd8a868); P.hl(150, 155, W - 150, 0xa86e38);
  P.hl(150, 156, W - 150, 0xa86e38); P.rect(150, 157, W - 150, 8, 0x93602f); P.hl(150, 165, W - 150, 0x7a4e28);
  P.hl(150, 166, W - 150, 0x6a4222); P.hl(150, 167, W - 150, 0x4a2e18);
  for (let sx = 189; sx < W; sx += 48) { P.vl(sx, 157, 9, 0x6a4222); P.vl(sx + 1, 157, 9, 0xa86e38); P.px(sx + 4, 158, MORK); P.px(sx + 4, 163, MORK); P.px(sx - 3, 158, MORK); P.px(sx - 3, 163, MORK); }
  P.vl(150, 154, 13, 0xc08a4c);
  for (const lx of [160, 256, 352]) { P.rect(lx, 168, 4, 6, 0x7a4e28); P.vl(lx, 168, 6, 0x93602f); P.vl(lx + 3, 168, 6, MORK); P.hl(lx, 173, 4, 0x4e321a); P.darken(lx + 4, 169, 2, 5, 0.75); }
  // valsen i bandets vänstra ände
  for (let y = 148; y <= 156; y++) for (let x = 146; x <= 154; x++) {
    const r = Math.hypot(x + 0.5 - 150.5, y + 0.5 - 152.5);
    if (r > 3.9) continue;
    P.px(x, y, r > 3 ? 0x5a5e68 : r < 1.2 ? 0x4a4e58 : x + y < 302 ? 0xc8ccd4 : 0x9aa0aa);
  }
  slinga(P, lampor, [150, 198, 246, 294, 342, 390], 157, 3, 8, 2);
}

export function ritaVerkstad(W, H, ritaLeksak) {
  const P = new Pix(W, H), O = lager(W, H), lampor = [];
  vagg(P, W);
  golv(P, W);
  matta(P);
  verktygstavla(P, O);
  hylla(P, 58); hylla(P, 92);
  ctxTillLager(O, (g) => ['nalle', 'bil', 'docka', 'boll', 'tag', 'robot'].forEach((id, k) => ritaLeksak(g, id, 170 + (k % 3) * 44 + (k > 2 ? 8 : 0), k > 2 ? 92 : 58)));
  hyllLeksaker(O);
  krans(O);
  papperRullar(P, O);
  sack(O);
  klocka(O);
  // småbitar på golvet: ett papperstuss och en bandlock
  O.rect(22, 166, 6, 4, 0xd8343c); O.hl(22, 166, 5, 0xf07a7a); O.px(28, 167, 0xd8343c); O.px(27, 169, 0xa02630); O.px(21, 168, 0xd8343c);
  for (const [x, y] of [[36, 170], [37, 169], [38, 169], [39, 170], [40, 171], [41, 171], [42, 170]]) O.px(x, y, 0xe8b84a);
  O.rect(48, 163, 4, 3, 0x2f9e5a); O.hl(48, 163, 4, 0x6ad08a);
  fonster(P);
  laggIn(P, O, W, H);
  girlang(P, lampor, W);
  slinga(P, lampor, [4, 52, 100, 148, 196, 244, 292, 340, 358], 19, 5, 8, 1);
  bank(P, lampor, W);
  for (let y = 176; y < H; y++) rad(P, y, 0x17151a);
  const canvas = P.flush();
  // var snön får falla: bara på himlen och kullarna bakom glaset
  const tillat = new Set([...HIMMEL, 0xa8bcd8, 0xd4e2f2, 0x8aa0c8]);
  const mask = new Uint8Array(W * H);
  for (let y = GL.y0; y <= GL.y1; y++) for (let x = GL.x0; x <= GL.x1; x++) if (tillat.has(P.get(x, y))) mask[y * W + x] = 1;
  return { canvas, lampor, mask, W };
}

// varje bildruta: några lampor lyser starkare, några slocknar nästan
export function blinka(ctx, art, t) {
  const L = art.lampor;
  for (let i = 0; i < L.length; i++) {
    const p = L[i], v = Math.sin(t * 2.1 + i * 1.7) + Math.sin(t * 0.9 + i * 0.6) * 0.6;
    if (v > 0.95) {
      ctx.globalAlpha = 0.35; ctx.fillStyle = p.sken; ctx.fillRect(p.x - 2, p.y - 1, 4, 4); ctx.fillRect(p.x - 3, p.y, 6, 2); ctx.fillRect(p.x - 1, p.y - 2, 2, 6);
      ctx.globalAlpha = 1; ctx.fillStyle = p.fg; ctx.fillRect(p.x - 1, p.y, 2, 2); ctx.fillStyle = p.glans; ctx.fillRect(p.x - 1, p.y, 1, 1);
    } else if (v < -1.05) { ctx.fillStyle = p.dim; ctx.fillRect(p.x - 1, p.y, 2, 2); }
  }
  ctx.globalAlpha = 1;
}
// snön som faller utanför fönstret
export function snofall(ctx, art, t) {
  ctx.fillStyle = '#f4f8fc';
  for (let k = 0; k < 18; k++) {
    const fart = 4 + (k % 3) * 2.5, y = GL.y0 + Math.floor(((k * 13.7) + t * fart) % (GL.y1 - GL.y0 + 1));
    const x = GL.x0 + ((k * 37 + 11) % 62) + Math.round(Math.sin(t * 1.3 + k) * 1.5);
    if (art.mask[y * art.W + x]) ctx.fillRect(x, y, 1, 1);
  }
}
