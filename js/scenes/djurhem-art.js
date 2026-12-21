// 🎨 TASSARNAS HEM inne – grafiken (Carl 2026-12-21: «gör om allting så det blir fint»). Samma hantverk som det
// omritade Landet: platta ytor med en ramp på 3–5 toner, ljuset uppifrån vänster, markskugga under allt som står på
// golvet och konturer i en mörkare ton av grannfärgen. Allt målas EN gång till cachade bilder:
//   bg        – väggen (puts, pärlspont, list, fönster med gardiner, kattrummets tapet), golvet (linoleum med fasade
//               plattor, gummigolv i hundgårdarna, trägolv i kattrummet, halm i kaninhagen), mattorna, burarna och
//               korgarna längs väggen, klösträdet och kaninernas bo
//   boxFram   – hundgårdarnas galler (ritas över hundarna)
//   glas      – kattrummets glasvägg med aluminiumram (ritas över katterna)
//   disk      – receptionsdisken med insamlingsbössan
//   mat       – matstationen, hageFram – kaninhagens främre staket, hobal – höbalarna
// Geometrin (G) och texterna (L) kommer från scenen, så koordinater och översättningar ligger kvar där.
import { Pix, SMALL, BIG, text, textW, mix, mul, hash } from '../core/floor-pix.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { tavla, affisch, vaggklocka, hyllplan, burkrad, eluttag, brandslackare, dorrmatta, lysror, fonster, gardiner } from '../tassbacken/inne-kit.js';
import { drawPetItem } from '../pets/items.js';

const { fyll } = PENNOR;
const { VIT, MINP, ZINK, JARN, TRA, SAND, GULP, BLAP, RODT, MASS, ROSP } = FARGER;

// ---------------------------------------------------------------- paletterna (mörk → ljus)
const PUTS = [0x8fb6a0, 0xa8cab6, 0xc0dcca, 0xd4eadb, 0xe4f4e8];     // väggens mintputs
const GOLV = [0x98b898, 0xb0ceae, 0xc4dcc0, 0xd4e8cf, 0xe4f1df];     // linoleummattan
const GUMMI = [0x7c6448, 0x9c805c, 0xb89c74, 0xceb68c, 0xe2cea6];    // hundgårdarnas gummigolv
const LJTRA = [0x8a5a34, 0xae7a48, 0xc89660, 0xdcb07a, 0xecca98];    // kattrummets ljusa trägolv
const TAPET = [0xbc8c7c, 0xd6a898, 0xeac4b4, 0xf6d8ca, 0xfde9e0];    // kattrummets tapet (persika)
const HALM = [0x94701e, 0xb89034, 0xd6b04c, 0xeacb6c, 0xf8e49c];     // halm och hö
const GRON = [0x1e4232, 0x2c5a44, 0x3a6e54, 0x4e8668, 0x6aa282];     // dörren
const LILA = [0x4a2a5a, 0x6a3e7e, 0x8a5a9e, 0xa87abc, 0xc8a0d8];     // klösträdets mattbitar
const TERRM = [0x6e2a1e, 0x9a3e2a, 0xbe5a3a, 0xd87c52, 0xeca274];    // gångmattan framför hundgårdarna

// ---------------------------------------------------------------- små pennor
// en ramp-fyllning: ljus överkant/vänsterkant, mörk underkant/högerkant (som en låda i ljuset uppifrån vänster)
function kloss(P, x, y, w, h, pal, kant = true) {
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => {
    if (kant && (Y === y + h - 1 || X === x + w - 1)) return pal[1];
    if (Y === y || X === x) return pal[4];
    if (Y === y + h - 2 || X === x + w - 2) return pal[2];
    return pal[3];
  });
}
// en tass (3 tår + trampdyna) med en färg, eller mörkare golvton (f = darken-faktor)
function tass(P, x, y, c, f) {
  const pts = [[0, 0], [2, -1], [4, 0], [1, 2], [2, 2], [3, 2], [1, 3], [2, 3], [3, 3]];
  for (const [dx, dy] of pts) { if (f) P.darken(x + dx, y + dy, 1, 1, f); else P.px(x + dx, y + dy, c); }
}
// skylten: platta med fasad kant, två skruvar och en skugga i väggens ton (aldrig svart)
function skylt(P, lbl, cx, y, bg, fg, big = false) {
  const F = big ? BIG : SMALL, w = textW(F, lbl) + 10, x0 = Math.round(cx - w / 2), h = F.h + 5;
  P.darken(x0 + 1, y + h, w, 1, 0.82); P.darken(x0 + w, y + 1, 1, h, 0.82);
  fyll(P, x0, y, x0 + w - 1, y + h - 1, (X, Y) => (X === x0 || X === x0 + w - 1 || Y === y || Y === y + h - 1) ? mul(bg, 0.62) : Y === y + 1 ? mix(bg, 0xffffff, 0.28) : Y === y + h - 2 ? mul(bg, 0.84) : bg);
  for (const sx of [x0 + 2, x0 + w - 3]) P.px(sx, y + (h >> 1), mix(bg, 0xffffff, 0.55));
  text(P, F, lbl, x0 + 5, y + 4, mul(bg, 0.6));
  text(P, F, lbl, x0 + 5, y + 3, fg);
}
// en transportbur sedd framifrån: plastskal, gallerdörr och handtag
function transportbur(P, x, yFot, w, h, pal) {
  const y = yFot - h;
  P.darken(x + 1, yFot, w, 1, 0.8);
  fyll(P, x, y, x + w - 1, yFot - 1, (X, Y) => {
    const horn = (X === x || X === x + w - 1) && (Y === y || Y === yFot - 1);
    if (horn) return null;
    if (X === x || X === x + w - 1 || Y === y || Y === yFot - 1) return mul(pal[1], 0.85);
    if (Y === y + 1 || X === x + 1) return pal[4];
    if (X === x + w - 2 || Y === yFot - 2) return pal[2];
    return Y === y + (h >> 1) ? pal[2] : pal[3];
  });
  const dx0 = x + 3, dx1 = x + w - 4, dy0 = y + 3, dy1 = yFot - 3;
  fyll(P, dx0, dy0, dx1, dy1, (X, Y) => (X === dx0 || X === dx1 || Y === dy0 || Y === dy1) ? ZINK[1] : ((X - dx0) % 2 === 0 ? ZINK[3] : JARN[2]));
  P.px(dx1 - 1, (dy0 + dy1) >> 1, MASS[3]);
  P.hl(x + (w >> 1) - 3, y - 2, 6, pal[1]); P.px(x + (w >> 1) - 3, y - 1, pal[1]); P.px(x + (w >> 1) + 2, y - 1, pal[1]); P.hl(x + (w >> 1) - 2, y - 2, 4, pal[3]);
}

// ---------------------------------------------------------------- bakgrunden
export function djurhemArt(G, L) {
  return { bg: paintBg(G, L), disk: paintDisk(G), boxFram: paintBoxFram(G), glas: paintGlas(G), mat: paintMat(G), hageFram: paintHageFram(G), hobal: paintHobal() };
}

function paintBg(G, L) {
  const { W, H, WALL_Y, DOOR, DISK, BOXAR, MAT, KATTRUM: K, KANINHAGE: KH } = G;
  const P = new Pix(W, H);
  const RAIL = 47, SOCKEL = WALL_Y - 5;
  // ---- väggen: taklist, mintputs, ljuset under lysrören, bröstlist, pärlspont och sockel
  for (let y = 0; y < WALL_Y; y++) for (let x = 0; x < W; x++) {
    let c;
    if (y === 0) c = MINP[0];
    else if (y < 5) c = [VIT[4], VIT[3], VIT[2], VIT[1]][y - 1];
    else if (y < 7) c = PUTS[2];
    else if (y < RAIL) c = PUTS[3];
    else if (y < RAIL + 4) c = [VIT[4], VIT[3], VIT[2], VIT[1]][y - RAIL];
    else if (y === RAIL + 4) c = MINP[0];
    else if (y < SOCKEL) { const m = x % 6; c = m === 0 ? MINP[1] : m === 1 ? MINP[3] : y === RAIL + 5 ? MINP[1] : MINP[2]; }
    else c = [VIT[4], VIT[3], VIT[3], VIT[2], VIT[1]][y - SOCKEL];
    P.px(x, y, c);
  }
  for (const lx of [100, 250, 420]) for (let y = 7; y < 20; y++) { const hw = 14 + ((y - 7) >> 1) * 2; for (let x = lx - hw; x <= lx + hw; x++) if (P.get(x, y) === PUTS[3]) P.px(x, y, PUTS[4]); }
  // barnens målade tassar längs pärlsponten
  const TF = [0xd84a6a, 0x3a7bd5, 0xf0b429, 0x46a35a, 0x8e5bd1];
  for (let x = 8, i = 0; x < W - 8; x += 15, i++) if (x < K.x0 - 6 || x > K.x1 + 2) tass(P, x, 56 + (i & 1) * 3, TF[i % TF.length]);
  for (const lx of [100, 250, 420]) lysror(P, lx - 20, 4, 40);

  // ---- dörren UT: vit karm, grön dörr med speglar, fönster mot gatan, skylt, handtag och sparkplåt
  fyll(P, DOOR.x0 - 4, 14, DOOR.x1 + 3, WALL_Y - 1, (X, Y) => (X === DOOR.x0 - 4 || Y === 14) ? VIT[4] : X === DOOR.x1 + 3 ? VIT[1] : (X === DOOR.x0 - 1 || Y === 17) ? VIT[2] : VIT[3]);
  fyll(P, DOOR.x0, 18, DOOR.x1 - 1, WALL_Y - 1, (X) => X === DOOR.x0 ? GRON[3] : X === DOOR.x1 - 1 ? GRON[0] : GRON[2]);
  const fx0 = DOOR.x0 + 5, fx1 = DOOR.x1 - 6;
  fyll(P, fx0 - 1, 21, fx1 + 1, 40, (X, Y) => (X === fx0 - 1 || Y === 21) ? GRON[0] : (X === fx1 + 1 || Y === 40) ? GRON[4] : Y < 24 ? BLAP[3] : Y < 31 + ((X >> 1) & 1) ? BLAP[4] : Y < 35 ? 0x52983a : 0x387628);
  P.vl((fx0 + fx1) >> 1, 22, 18, VIT[3]); P.line(fx0 + 2, 24, fx0 + 7, 34, 0xffffff, 0.45); P.line(fx0 + 4, 24, fx0 + 9, 34, 0xffffff, 0.25);
  fyll(P, DOOR.x0 + 4, 54, DOOR.x1 - 5, 63, (X, Y) => (X === DOOR.x0 + 4 || Y === 54) ? GRON[1] : (X === DOOR.x1 - 5 || Y === 63) ? GRON[3] : GRON[2]);
  fyll(P, DOOR.x0 + 2, 64, DOOR.x1 - 3, WALL_Y - 1, (X, Y) => Y === 64 ? ZINK[4] : X === DOOR.x0 + 2 ? ZINK[3] : ZINK[2]);
  P.box(DOOR.x0 + 5, 43, 22, 11, ZINK[3]); P.rect(DOOR.x0 + 6, 44, 20, 9, 0x1d2b1f); text(P, SMALL, L.ut, DOOR.x0 + 12, 46, 0x6fe08a);
  P.rect(DOOR.x1 - 4, 44, 2, 8, ZINK[3]); P.vl(DOOR.x1 - 4, 44, 8, ZINK[4]); P.px(DOOR.x1 - 3, 51, ZINK[1]);
  dorrmatta(P, DOOR.x0 - 4, 76, DOOR.x1 - DOOR.x0 + 8, 10, 0x6a8a6a, 0x4a6a4a);

  // ---- anslagstavlan med djuren som fått nya hem
  const ax = DISK.x + 4;
  fyll(P, ax, 12, ax + 61, 41, (X, Y) => (X === ax || Y === 12) ? TRA[4] : (X === ax + 61 || Y === 41) ? TRA[1] : (X === ax + 1 || Y === 13 || X === ax + 60 || Y === 40) ? TRA[2] : (hash(X, Y, 4) > 0.9 ? SAND[2] : SAND[3]));
  P.darken(ax + 1, 42, 62, 1, 0.84);
  text(P, SMALL, L.nyaHem, ax + 6, 16, 0xa8382a);
  for (let k = 0; k < 4; k++) {
    const x = ax + 5 + k * 14, y = 24 + (k & 1);
    fyll(P, x, y, x + 10, y + 12, (X, Y) => (Y === y + 12 || X === x + 10) ? VIT[1] : Y > y + 8 ? VIT[3] : VIT[4]);
    P.rect(x + 1, y + 1, 9, 7, [0xf4c8d0, 0xb8e0d0, 0xc8d4f4, 0xf8e4a0][k]);
    P.rect(x + 3, y + 4, 5, 4, [0x9a7650, 0x2a2630, 0xe2bc78, 0xf2efe8][k]); P.px(x + 3, y + 3, [0x9a7650, 0x2a2630, 0xe2bc78, 0xf2efe8][k]); P.px(x + 7, y + 3, [0x9a7650, 0x2a2630, 0xe2bc78, 0xf2efe8][k]);
    P.px(x + 5, y, [0xd8343c, 0x3a7bd5, 0xf0c030, 0x46a35a][k]); P.px(x + 4, y + 10, 0xd8343c);
  }

  // ---- skyltarna, efterlysningen, kopplen på sin hängare, foderhyllorna
  skylt(P, L.titel, 280, 4, 0xa8382a, 0xf4f1ea, true);
  skylt(P, L.hund, BOXAR.x0 + 100, 22, 0x3a6a4a, 0xf4f1ea);
  skylt(P, L.katt, (K.x0 + K.x1) / 2, 22, 0x3a6a4a, 0xf4f1ea);
  affisch(P, 128, 10, 16, 30, 'hitta'); P.darken(129, 40, 16, 1, 0.84);
  fyll(P, 150, 34, 245, 37, (X, Y) => Y === 34 ? TRA[4] : Y === 37 ? TRA[1] : TRA[2 + ((X >> 3) & 1)]);
  P.darken(151, 38, 95, 1, 0.84);
  [0xd8343c, 0x3a7bd5, 0xf0c030, 0x46a35a, 0xa87ae8, 0xf07ab8].forEach((c, i) => {
    const hx = 156 + i * 15; P.px(hx, 38, ZINK[1]); P.px(hx, 39, ZINK[3]);
    for (let j = 0; j < 20 + (i % 3) * 3; j++) { const sx = hx + Math.round(Math.sin(j / 5 + i) * 1.5); P.px(sx, 40 + j, j % 7 === 6 ? mul(c, 0.7) : c); P.px(sx + 1, 40 + j, mul(c, 0.72)); }
    const by = 58 + (i % 3) * 3; P.rect(hx - 2, by, 5, 2, mul(c, 0.8)); P.hl(hx - 2, by, 5, mix(c, 0xffffff, 0.3)); P.px(hx, by + 2, ZINK[3]);
  });
  hyllplan(P, 258, 44, 84); burkrad(P, 262, 43, 5, 2);
  for (const [x, w, c] of [[300, 9, 0xc8a870], [312, 9, 0xd8b888], [324, 12, 0xb88858]]) { fyll(P, x, 37, x + w - 1, 43, (X, Y) => Y === 37 ? mix(c, 0xffffff, 0.3) : X === x + w - 1 ? mul(c, 0.75) : c); P.px(x + (w >> 1), 40, 0xa8382a); }
  hyllplan(P, 258, 60, 84);
  for (let i = 0; i < 4; i++) { const c = [0xd8343c, 0x3a7bd5, 0x46a35a, 0xf0c030][i], x = 262 + i * 20; P.rect(x, 56, 12, 4, c); P.hl(x + 1, 56, 10, mix(c, 0xffffff, 0.4)); P.hl(x + 2, 57, 8, 0xf0d8a0); P.vl(x + 11, 57, 3, mul(c, 0.7)); }
  // fönstret med gardiner mellan foderhyllorna och kattrummet
  fonster(P, 352, 12, 35, 28);
  gardiner(P, 349, 389, 10, 46, GULP, 0xe06a2a);
  // kattrummet: persikotapet, en liten glugg, hyllsteg för katterna
  fyll(P, K.x0, 35, K.x1 - 1, WALL_Y - 1, (X, Y) => Y >= WALL_Y - 2 ? TAPET[1] : Y === 35 ? TAPET[2] : ((X - K.x0) % 8 < 2 ? TAPET[3] : TAPET[4]));
  for (let y = 40; y < WALL_Y - 4; y += 10) for (let x = K.x0 + 5 + ((y / 10) & 1) * 4; x < K.x1 - 4; x += 8) P.px(x, y, TAPET[2]);
  fonster(P, K.x0 + 52, 42, 16, 12, { hus: false });
  for (const [x, y, w] of [[K.x0 + 4, 52, 16], [K.x0 + 26, 44, 14]]) { fyll(P, x, y, x + w - 1, y + 2, (X, Y) => Y === y ? LJTRA[4] : Y === y + 1 ? LJTRA[2] : LJTRA[1]); P.darken(x + 1, y + 3, w, 1, 0.85); P.px(x + 2, y + 3, ZINK[2]); P.px(x + w - 3, y + 3, ZINK[2]); }
  // tavlor, affischer, klockan, brandsläckaren och eluttagen
  tavla(P, 400, 8, 14, 12, 'katt', 0xf4c8d0); tavla(P, 418, 6, 12, 10, 'tass', 0xf8e4a0); tavla(P, 458, 8, 14, 12, 'hjarta', 0xf4f1ea, 0xf4f1ea);
  affisch(P, 484, 10, 26, 36, 'adoptera'); vaggklocka(P, 532, 22, 7); affisch(P, 520, 36, 28, 22, 'vaccin');
  for (const [x, y, w, h] of [[400, 8, 14, 12], [418, 6, 12, 10], [458, 8, 14, 12], [484, 10, 26, 36], [520, 36, 28, 22]]) { P.darken(x + 1, y + h, w, 1, 0.84); P.darken(x + w, y + 1, 1, h, 0.88); }
  brandslackare(P, 52, 60); eluttag(P, 250, 62); eluttag(P, 480, 64);

  // ---- golvet: linoleum i fasade plattor (ljus överkant och vänsterkant, mörk fog)
  for (let y = WALL_Y; y < H; y++) for (let x = 0; x < W; x++) {
    const ry = y - WALL_Y, lx = x % 20, ly = ry % 12, alt = (((x / 20) | 0) + ((ry / 12) | 0)) & 1;
    let c = alt ? GOLV[2] : GOLV[3];
    if (lx === 19 || ly === 11) c = GOLV[1];
    else if (ly === 0 || lx === 0) c = alt ? GOLV[3] : GOLV[4];
    P.px(x, y, c);
  }
  // ljuset från fönstret faller in på golvet framför matstationen
  for (let y = WALL_Y; y < WALL_Y + 26; y++) { const s = (y - WALL_Y) >> 1; for (let x = 344 - s; x < 392 - s; x++) P.px(x, y, 0xffffff, 0.16); }
  // gummigolvet i hundgårdarna
  for (let i = 0; i < BOXAR.n; i++) {
    const x0 = BOXAR.x0 + i * BOXAR.w + 2, x1 = x0 + BOXAR.w - 5;
    fyll(P, x0, WALL_Y, x1, BOXAR.y - 1, (X, Y) => { const lx = (X - x0) % 12, ly = (Y - WALL_Y) % 6; return Y < WALL_Y + 3 ? GUMMI[1 + (Y - WALL_Y > 0 ? 1 : 0)] : (lx === 11 || ly === 5) ? GUMMI[2] : ly === 0 ? GUMMI[4] : GUMMI[3]; });
    // en filt att ligga på (olika färg i varje gård) och en skål i rostfritt med vatten
    const F = [RODT, BLAP, GULP, LILA][i], fx = x0 + 4, fy = 90;
    P.darken(fx + 1, fy + 7, 20, 1, 0.82);
    fyll(P, fx, fy, fx + 19, fy + 6, (X, Y) => Y === fy ? F[4] : Y === fy + 6 || X === fx + 19 ? F[1] : X === fx ? F[3] : ((X - fx) % 5 === 4 ? F[2] : F[3]));
    P.hl(fx + 2, fy + 2, 3, F[4]); P.hl(fx + 12, fy + 4, 4, F[4]);
    const sx = x0 + 34, sy = 96;
    P.darken(sx, sy + 3, 9, 1, 0.8);
    fyll(P, sx, sy, sx + 8, sy + 2, (X, Y) => (Y === sy + 2) ? ZINK[1] : (X === sx || X === sx + 8) ? (Y === sy ? null : ZINK[2]) : Y === sy ? ZINK[4] : (X < sx + 3 ? 0xa8d8f8 : 0x6ab4e8));
  }
  // kattrummet: ljust trägolv i stavar
  fyll(P, K.x0, WALL_Y, K.x1 - 1, K.y + 1, (X, Y) => {
    const ry = Y - WALL_Y, rad = (ry / 4) | 0, ly = ry % 4, sx = (X - K.x0 + rad * 9) % 26;
    if (ly === 3 || sx === 0) return LJTRA[1];
    if (ly === 0) return LJTRA[4];
    return hash((X - K.x0 + rad * 9) / 26 | 0, rad, 9) > 0.6 ? LJTRA[2] : LJTRA[3];
  });
  // skuggan där golvet möter väggen
  P.darken(0, WALL_Y, W, 1, 0.82); P.darken(0, WALL_Y + 1, W, 1, 0.9);

  // ---- mattorna: gångmattan framför hundgårdarna och den stora mattan i hörnet
  fyll(P, 146, 115, 391, 127, (X, Y) => {
    if (Y === 115 || Y === 127) return TERRM[0];
    if (Y === 116) return TERRM[3];
    if (Y === 126) return TERRM[1];
    if (Y === 117 || Y === 125) return GULP[3];
    return TERRM[2];
  });
  for (let x = 156, i = 0; x < 386; x += 14, i++) tass(P, x, 119 + (i & 1), TERRM[4]);
  P.darken(147, 128, 245, 1, 0.86);
  // hörnmattan (rutmönster i rött och grädde med fransar)
  const r0 = 64, r1 = 127, q0 = 152, q1 = 197;
  fyll(P, r0, q0, r1, q1, (X, Y) => {
    const ix = Math.min(X - r0, r1 - X), iy = Math.min(Y - q0, q1 - Y), e = Math.min(ix, iy);
    if (e === 0) return RODT[0];
    if (e < 3) return Y === q0 + 1 && ix > 0 ? RODT[3] : RODT[2];
    if (e === 3) return GULP[3];
    if (e === 5) return RODT[2];
    const u = X - r0, v = Y - q0;
    if ((u + v) % 12 === 0 || (u - v + 120) % 12 === 0) return SAND[2];
    return e < 5 ? SAND[3] : SAND[4];
  });
  for (let y = q0 + 1; y < q1; y += 2) { P.hl(r0 - 3, y, 3, VIT[3]); P.hl(r1 + 1, y, 3, VIT[2]); }
  P.darken(r0 + 1, q1 + 1, r1 - r0 + 1, 1, 0.86);
  // en tasskorg av tassavtryck från dörren (någon har gått in med blöta tassar)
  for (let k = 0; k < 7; k++) tass(P, 52 + k * 11, 128 + Math.round(Math.sin(k * 0.9) * 3) + (k & 1) * 4, 0, 0.86);
  // torkmattan i gummi runt golvbrunnen
  fyll(P, 322, 132, 359, 145, (X, Y) => (X === 322 || Y === 132) ? ZINK[3] : (X === 359 || Y === 145) ? ZINK[0] : ((X - 322) % 3 === 2 && (Y - 132) % 3 === 2) ? ZINK[1] : ZINK[2]);
  P.darken(323, 146, 37, 1, 0.86);
  // golvbrunnen vid hundgårdarna
  fyll(P, 336, 136, 345, 141, (X, Y) => (X === 336 || Y === 136) ? ZINK[1] : (X === 345 || Y === 141) ? ZINK[4] : ((X + Y) & 1 ? ZINK[2] : JARN[3]));

  // hundvågen: en låg stålplatta med en liten display
  fyll(P, 150, 146, 189, 155, (X, Y) => (Y === 155 || X === 189) ? ZINK[1] : (Y === 146 || X === 150) ? ZINK[4] : Y === 154 ? ZINK[2] : ((X + Y) % 4 === 0 ? ZINK[2] : ZINK[3]));
  P.darken(151, 156, 39, 1, 0.8);
  fyll(P, 176, 148, 186, 152, (X, Y) => (X === 176 || Y === 148 || X === 186 || Y === 152) ? JARN[2] : 0x1d2b1f);
  for (const dx of [0, 4]) { P.hl(178 + dx, 149, 2, 0x6fe08a); P.px(178 + dx, 150, 0x6fe08a); P.hl(178 + dx, 151, 2, 0x6fe08a); }
  // färgade tassdekaler som visar vägen till lekmattan och kaninhagen
  for (let k = 0; k < 10; k++) tass(P, 298 + k * 14 + (k & 1) * 2, 134 + k * 5 + (k & 1 ? 4 : -1), k % 2 ? 0xe8a03a : 0xd88a2a);
  // en stor rund hundkudde vid hagen
  for (let y = -6; y <= 7; y++) for (let x = -14; x <= 14; x++) {
    const d = Math.hypot(x / 14, y / 6.5);
    if (y === 7) { if (Math.abs(x) < 12) P.darken(418 + x, 184 + y, 1, 1, 0.82); continue; }
    if (d > 1) continue;
    P.px(418 + x, 184 + y, d > 0.82 ? (y < 0 ? BLAP[3] : BLAP[1]) : d > 0.62 ? BLAP[2] : (y < -1 && x < 2 ? BLAP[4] : BLAP[3]));
  }
  // ---- kaninhagen: halm, staketet bak och på sidorna, boet och vattenflaskan
  fyll(P, KH.x0, KH.y0, KH.x1 - 1, KH.y1 - 1, (X, Y) => Y < KH.y0 + 2 ? HALM[1] : Y < KH.y0 + 4 ? HALM[2] : HALM[3]);
  for (let y = KH.y0 + 4; y < KH.y1 - 1; y += 3) for (let x = KH.x0 + 1 + ((y * 7) % 5); x < KH.x1 - 3; x += 5) {
    const h = hash(x, y, 31), c = h > 0.6 ? HALM[4] : h > 0.25 ? HALM[2] : HALM[1];
    P.px(x, y, c); P.px(x + 1, y + (h > 0.5 ? 1 : -1), c); P.px(x + 2, y + (h > 0.5 ? 1 : -1), c);
  }
  staket(P, KH.x0, KH.x1, KH.y0);
  for (const sx of [KH.x0 - 1, KH.x1 - 2]) fyll(P, sx, KH.y0 - 8, sx + 2, KH.y1 - 2, (X, Y) => (Y - KH.y0) % 3 === 0 ? VIT[1] : X === sx ? VIT[4] : X === sx + 2 ? VIT[2] : VIT[3]);
  // kaninboet i bortre hörnet
  const bx = KH.x1 - 22, by = KH.y0 + 15;
  P.darken(bx, by, 19, 2, 0.8);
  fyll(P, bx, by - 11, bx + 17, by - 1, (X, Y) => X === bx ? LJTRA[4] : X === bx + 17 ? LJTRA[1] : (Y - by) % 3 === 0 ? LJTRA[2] : LJTRA[3]);
  for (let j = 0; j < 7; j++) P.hl(bx - 2 + j, by - 12 - j, 22 - j * 2, j === 0 ? 0x5e1810 : [0x9c3824, 0xc04c32, 0xc04c32, 0xdc7050][Math.min(3, j >> 1)]);
  fyll(P, bx + 5, by - 7, bx + 11, by - 1, (X, Y) => (Y === by - 7 && (X === bx + 5 || X === bx + 11)) ? null : Y === by - 7 ? LJTRA[1] : JARN[2]);
  P.hl(bx + 5, by - 1, 7, LJTRA[1]);
  fyll(P, KH.x0 + 10, KH.y0 - 13, KH.x0 + 13, KH.y0 - 4, (X, Y) => Y === KH.y0 - 16 ? 0x3a7bd5 : X === KH.x0 + 10 ? 0xd8f0ff : X === KH.x0 + 13 ? 0x5aa0d8 : 0x8ac8f0);
  P.vl(KH.x0 + 12, KH.y0 - 4, 3, ZINK[2]); P.hl(KH.x0 + 9, KH.y0 - 8, 6, ZINK[3]);
  // höet utanför hagen: strån som har fallit av balen
  for (let k = 0; k < 18; k++) { const x = 456 + ((hash(k, 2, 41) * 32) | 0), y = 188 + ((hash(k, 3, 41) * 18) | 0), c = HALM[2 + (k % 3)]; P.px(x, y, c); P.px(x + 1, y, c); P.px(x + 2, y + (k & 1 ? 1 : -1), c); }

  // ---- vid väggen: korgen med leksaker och transportburarna
  const kx = 130;
  P.darken(kx, 77, 15, 1, 0.78);
  fyll(P, kx, 68, kx + 14, 76, (X, Y) => Y === 68 ? TRA[4] : Y === 69 ? TRA[2] : X === kx ? TRA[3] : X === kx + 14 ? TRA[1] : (((X >> 1) + Y) & 1 ? TRA[3] : TRA[2]));
  P.rect(kx + 2, 64, 4, 4, 0xd84a6a); P.px(kx + 2, 64, 0xf07ab8); P.px(kx + 5, 67, 0x9a2a4a);
  for (let j = 0; j < 6; j++) P.px(kx + 8 + (j >> 2), 62 + j, j % 2 ? 0x3a7bd5 : 0xf4f1ea);
  P.rect(kx + 10, 65, 3, 3, 0xf0c030); P.px(kx + 10, 65, 0xfff08a);
  transportbur(P, 481, 77, 18, 13, BLAP);
  transportbur(P, 500, 77, 18, 13, [0x8a7a64, 0xa8987e, 0xc4b498, 0xd8caae, 0xece2cc]);
  transportbur(P, 490, 64, 18, 12, ROSP);

  // ---- kattrummets golvsaker (katterna ritas ovanpå i scenen)
  const tx = K.x0 + 46;
  P.darken(tx - 12, K.y - 1, 26, 2, 0.8);
  fyll(P, tx - 2, K.y - 29, tx + 1, K.y - 3, (X, Y) => X === tx - 2 ? SAND[4] : X === tx + 1 ? SAND[1] : (Y & 1 ? SAND[3] : SAND[2]));
  fyll(P, tx - 10, K.y - 32, tx + 9, K.y - 29, (X, Y) => Y === K.y - 32 ? LILA[4] : Y === K.y - 29 ? LILA[1] : X === tx - 10 ? LILA[3] : LILA[2]);
  fyll(P, tx - 12, K.y - 3, tx + 11, K.y - 1, (X, Y) => Y === K.y - 3 ? LILA[4] : Y === K.y - 1 ? LILA[1] : LILA[2]);
  P.vl(tx + 7, K.y - 28, 6, VIT[3]); P.rect(tx + 6, K.y - 22, 3, 3, 0xf06aa0); P.px(tx + 6, K.y - 22, 0xffb0d0);
  P.darken(K.x0, WALL_Y, K.x1 - K.x0, 2, 0.84);
  const bgCanvas = P.flush(), c = bgCanvas.getContext('2d');
  // husdjursprylarna (samma som hemma hos spelaren): korgar, skålar, kattlådan, leksakerna
  for (let i = 0; i < BOXAR.n; i++) {
    const x = BOXAR.x0 + i * BOXAR.w;
    drawPetItem(c, i & 1 ? 'leksak-boll' : 'leksak-ben', x + 10, 100, { rot: i });
  }
  drawPetItem(c, 'kattkorg', K.x0 + 16, K.y - 3, { layer: 'back' });
  drawPetItem(c, 'kattlada', K.x1 - 13, WALL_Y + 12, { dirt: 0 });
  drawPetItem(c, 'matskal', K.x1 - 12, K.y - 1, { food: 0.8, foodKind: 'katt' });
  drawPetItem(c, 'leksak-boll', K.x0 + 32, K.y - 1, { rot: 1 });
  drawPetItem(c, 'leksak-morot', KH.x0 + 22, KH.y0 + 16);
  drawPetItem(c, 'leksak-morot', KH.x0 + 40, KH.y1 - 14);
  // lekmattan mitt på golvet med leksakerna
  c.drawImage(lekmatta(), 214, 158);
  for (const [x, y, id] of [[240, 168, 'leksak-boll'], [262, 180, 'leksak-ben'], [282, 170, 'leksak-boll']]) drawPetItem(c, id, x, y, { rot: x & 3 });
  for (const [x, y, id] of [[440, 132, 'leksak-ben'], [72, 206, 'leksak-boll'], [372, 200, 'leksak-ben'], [424, 184, 'leksak-boll'], [208, 194, 'leksak-ben']]) drawPetItem(c, id, x, y, { rot: 2 });
  c.fillStyle = '#0e0d12'; c.fillRect(0, 0, W, 1); c.fillRect(0, H - 1, W, 1); c.fillRect(0, 0, 1, H); c.fillRect(W - 1, 0, 1, H);
  return bgCanvas;
}
// den runda lekmattan (flätad i ringar, platta toner)
function lekmatta() {
  const rx = 40, ry = 15, P = new Pix(rx * 2 + 2, ry * 2 + 3);
  const RING = [0x3a7bd5, 0xf4ecd8, 0xf0b429, 0xf4ecd8, 0xd84a6a, 0xf4ecd8];
  for (let y = -ry; y <= ry + 1; y++) for (let x = -rx; x <= rx; x++) {
    const d = Math.hypot(x / rx, (y - 0.5) / ry);
    if (y === ry + 1) { if (Math.hypot(x / rx, 0) < 0.9) P.px(x + rx + 1, y + ry + 1, 0x14101c, 0.22); continue; }
    if (d > 1) continue;
    const k = Math.min(RING.length - 1, Math.floor((1 - d) * 7.5)), c = RING[k];
    P.px(x + rx + 1, y + ry + 1, d > 0.93 ? mul(RING[0], 0.7) : y > ry * 0.4 && d > 0.8 ? mul(c, 0.86) : c);
  }
  return P.flush();
}
// kaninhagens staket (vita spjälor med spets, reglar bakom)
function staket(P, x0, x1, y) {
  P.hl(x0, y - 6, x1 - x0, VIT[2]); P.hl(x0, y - 2, x1 - x0, VIT[2]); P.hl(x0, y - 5, x1 - x0, VIT[1]); P.hl(x0, y - 1, x1 - x0, VIT[1]);
  for (let x = x0; x < x1 - 1; x += 4) {
    P.px(x + 1, y - 9, VIT[4]);
    fyll(P, x, y - 8, x + 2, y - 1, (X) => X === x ? VIT[4] : X === x + 1 ? VIT[3] : VIT[1]);
  }
  P.darken(x0, y, x1 - x0, 1, 0.82);
}

// ---------------------------------------------------------------- bilderna som ritas över djuren
function bild(x, y, w, h, fn) { const P = new Pix(w, h, x, y); fn(P); return { img: P.flush(), x, y }; }
export const putBild = (ctx, b) => ctx.drawImage(b.img, b.x, b.y);

// hundgårdarnas galler: stolpar, rör, spjälor, grind med gångjärn och regel, sparkplåt nertill
function paintBoxFram(G) {
  const { WALL_Y, BOXAR } = G, x0 = BOXAR.x0, x1 = BOXAR.x0 + BOXAR.n * BOXAR.w, y1 = BOXAR.y + 2;
  return bild(x0, WALL_Y - 2, x1 - x0 + 1, y1 - WALL_Y + 6, (P) => {
    for (let y = y1; y < y1 + 3; y++) P.hl(x0 + 1, y, x1 - x0, 0x14101c, y === y1 ? 0.28 : 0.14);
    for (let i = 0; i < BOXAR.n; i++) {
      const x = x0 + i * BOXAR.w;
      for (let gx = x + 5; gx < x + BOXAR.w - 2; gx += 5) { P.vl(gx, WALL_Y + 3, BOXAR.y - WALL_Y - 9, ZINK[3]); P.px(gx, WALL_Y + 3, ZINK[4]); P.vl(gx + 1, WALL_Y + 4, BOXAR.y - WALL_Y - 10, 0x1a1418, 0.18); }
      // grinden: ram, gångjärn och regel
      const gx0 = x + 9, gx1 = x + BOXAR.w - 9;
      P.vl(gx0, WALL_Y + 3, BOXAR.y - WALL_Y - 9, ZINK[2]); P.vl(gx1, WALL_Y + 3, BOXAR.y - WALL_Y - 9, ZINK[2]);
      for (const hy of [WALL_Y + 8, BOXAR.y - 12]) { P.rect(gx0 - 1, hy, 2, 3, JARN[3]); P.px(gx0 - 1, hy, ZINK[4]); }
      P.rect(gx1 - 3, 88, 5, 2, MASS[3]); P.hl(gx1 - 3, 88, 5, MASS[4]); P.px(gx1 + 1, 90, MASS[1]);
    }
    // överröret, sparkplåten och bottenröret
    P.hl(x0, WALL_Y, x1 - x0, ZINK[4]); P.hl(x0, WALL_Y + 1, x1 - x0, ZINK[3]); P.hl(x0, WALL_Y + 2, x1 - x0, ZINK[1]);
    fyll(P, x0, BOXAR.y - 6, x1, BOXAR.y - 1, (X, Y) => Y === BOXAR.y - 6 ? ZINK[4] : Y === BOXAR.y - 1 ? ZINK[1] : ((X - x0) % 25 === 0 ? ZINK[2] : ZINK[3]));
    P.hl(x0, BOXAR.y, x1 - x0 + 1, ZINK[2]); P.hl(x0, BOXAR.y + 1, x1 - x0 + 1, JARN[3]);
    // stolparna mellan gårdarna, med knopp överst
    for (let i = 0; i <= BOXAR.n; i++) {
      const x = Math.min(x0 + i * BOXAR.w, x1 - 2);
      fyll(P, x - 1, WALL_Y - 2, x + 1, BOXAR.y + 1, (X, Y) => Y === WALL_Y - 2 ? (X === x ? ZINK[4] : null) : X === x - 1 ? ZINK[4] : X === x ? ZINK[3] : ZINK[1]);
    }
  });
}
// kattrummets glasvägg: tonat glas med glansstrimmor och en aluminiumram
function paintGlas(G) {
  const K = G.KATTRUM;
  return bild(K.x0, 32, K.x1 - K.x0, K.y - 32 + 5, (P) => {
    P.rect(K.x0 + 2, 35, K.x1 - K.x0 - 4, K.y - 35, 0xdcecf8, 0.16);
    for (const sx of [K.x0 + 8, K.x0 + 56]) { P.line(sx, 38, sx + 14, 66, 0xffffff, 0.5); P.line(sx + 3, 38, sx + 17, 66, 0xffffff, 0.28); P.line(sx + 4, 74, sx + 10, 86, 0xffffff, 0.3); }
    fyll(P, K.x0, 32, K.x1 - 1, 34, (X, Y) => Y === 32 ? ZINK[4] : Y === 33 ? ZINK[3] : ZINK[1]);
    fyll(P, K.x0, 35, K.x0 + 1, K.y + 1, (X) => X === K.x0 ? ZINK[4] : ZINK[2]);
    fyll(P, K.x1 - 2, 35, K.x1 - 1, K.y + 1, (X) => X === K.x1 - 2 ? ZINK[3] : ZINK[1]);
    fyll(P, K.x0, K.y, K.x1 - 1, K.y + 2, (X, Y) => Y === K.y ? ZINK[4] : Y === K.y + 1 ? ZINK[2] : ZINK[1]);
    for (let y = K.y + 3; y < K.y + 5; y++) P.hl(K.x0 + 1, y, K.x1 - K.x0 - 1, 0x14101c, y === K.y + 3 ? 0.26 : 0.12);
    tass(P, K.x1 - 14, 92, 0xffffff);
  });
}
// receptionsdisken: träskiva, mintfärgad front med tre fyllningar och tassar, sockel, bössan, ringklockan och broschyrerna
function paintDisk(G) {
  const d = G.DISK;
  return bild(d.x - 2, d.y - 8, d.w + 4, d.h + 11, (P) => {
    const y0 = d.y + 5, yb = d.y + d.h - 1;
    for (let y = yb + 1; y < yb + 3; y++) P.hl(d.x + 1, y, d.w, 0x14101c, y === yb + 1 ? 0.3 : 0.14);
    fyll(P, d.x, y0 + 4, d.x + d.w - 1, yb, (X, Y) => {
      if (Y >= yb - 2) return Y === yb - 2 ? MINP[1] : MINP[0];
      if (X === d.x) return MINP[4];
      if (X === d.x + d.w - 1) return MINP[1];
      const px = (X - d.x - 3) % 22, py = Y - (y0 + 7);
      if (X > d.x + 2 && X < d.x + d.w - 3 && px >= 0 && px < 19 && py >= 0 && py < 11) {
        if (px === 0 || py === 0) return MINP[1];
        if (px === 18 || py === 10) return MINP[4];
        return MINP[2];
      }
      return MINP[3];
    });
    for (let k = 0; k < 3; k++) tass(P, d.x + 10 + k * 22, y0 + 11, 0xa8382a);
    fyll(P, d.x - 1, y0, d.x + d.w, y0 + 3, (X, Y) => Y === y0 ? TRA[4] : Y === y0 + 3 ? TRA[1] : X === d.x + d.w ? TRA[1] : Y === y0 + 2 ? TRA[2] : TRA[3]);
    // broschyrställ
    fyll(P, d.x + 4, y0 - 7, d.x + 11, y0 - 1, (X, Y) => (X === d.x + 4 || X === d.x + 11) ? 0xd8f0ff : Y === y0 - 1 ? 0xb8d8e8 : null);
    for (let k = 0; k < 3; k++) P.rect(d.x + 5 + k * 2, y0 - 6 + k, 2, 6 - k, [0xf0c030, 0x46a35a, 0xd84a6a][k]);
    // ringklockan
    P.rect(d.x + 40, y0 - 1, 7, 1, JARN[3]); P.rect(d.x + 41, y0 - 3, 5, 2, ZINK[3]); P.hl(d.x + 42, y0 - 4, 3, ZINK[4]); P.px(d.x + 41, y0 - 3, ZINK[4]); P.px(d.x + 45, y0 - 2, ZINK[1]); P.px(d.x + 43, y0 - 5, JARN[3]);
    // insamlingsbössan (samma ställe och mått som förut)
    const bx = d.x + 54, by = d.y - 4;
    fyll(P, bx, by, bx + 9, by + 9, (X, Y) => (X === bx || Y === by) ? RODT[3] : (X === bx + 9 || Y === by + 9) ? RODT[0] : X === bx + 8 ? RODT[1] : RODT[2]);
    P.rect(bx + 3, by, 4, 1, JARN[1]);
    P.rect(bx + 1, by + 3, 8, 4, 0xf4f1ea); P.hl(bx + 1, by + 6, 8, VIT[2]);
    P.px(bx + 3, by + 4, 0xd8343c); P.px(bx + 5, by + 4, 0xd8343c); P.rect(bx + 3, by + 5, 3, 1, 0xd8343c); P.px(bx + 4, by + 4, 0xd8343c);
    P.rect(bx + 3, by - 2, 3, 2, MASS[3]); P.px(bx + 3, by - 2, MASS[4]); P.px(bx + 5, by - 1, MASS[1]);
  });
}
// matstationen: två säckar foder och skålarna framför
function paintMat(G) {
  const { x, y } = G.MAT, P = new Pix(40, 34), c = P.flush().getContext('2d');
  c.translate(20 - x, 26 - y);
  c.fillStyle = 'rgba(20,12,30,.22)'; c.fillRect(x - 15, y - 1, 30, 3);
  drawPetItem(c, 'sack-hund', x - 7, y);
  drawPetItem(c, 'sack-katt', x + 7, y + 1);
  drawPetItem(c, 'matskal', x - 9, y + 4, { food: 1, foodKind: 'hund' });
  drawPetItem(c, 'vattenskal', x + 1, y + 5, { water: 1 });
  drawPetItem(c, 'matskal', x + 11, y + 4, { food: 0.7, foodKind: 'kanin' });
  return { img: P.canvas, x: x - 20, y: y - 26 };
}
// kaninhagens främre staket (ritas framför kaninerna)
function paintHageFram(G) {
  const { x0, x1, y1 } = G.KANINHAGE;
  return bild(x0 - 1, y1 - 10, x1 - x0 + 2, 12, (P) => staket(P, x0, x1, y1));
}
// höbalarna utanför hagen: en stor och en mindre ovanpå
function paintHobal() {
  return bild(462, 172, 26, 30, (P) => {
    for (const [x, y, w, h] of [[464, 186, 22, 14], [467, 176, 16, 10]]) {
      if (y === 186) for (let k = 0; k < 2; k++) P.hl(x + 1, y + h + k, w, 0x14101c, k ? 0.12 : 0.26);
      fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => {
        if (Y < y + 3) return Y === y ? HALM[4] : HALM[3];
        if (X === x) return HALM[3];
        if (X === x + w - 1 || Y === y + h - 1) return HALM[0];
        return (hash(X, (Y / 2) | 0, 7) > 0.78) ? HALM[1] : ((X + ((Y / 3) | 0)) % 4 === 0 ? HALM[1] : HALM[2]);
      });
      for (const bx of [x + 4, x + w - 5]) P.vl(bx, y, h, TRA[1]);
      P.hl(x, y + 3, w, HALM[1]);
    }
  });
}
