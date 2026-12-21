// DISCOTS GRAFIK – paviljongen på discokvällen, ritad en gång till cachade canvasar (js/scenes/disco.js).
//
// Stadens stil: platta ytor med en ramp på 3–5 toner, ljus uppifrån vänster, markskugga under allt som
// står på golvet och konturer i en mörkare ton av grannfärgen (aldrig svart). Inga gradienter eller brus.
//
//   paintDiscoBg(g)    hela bakgrunden: draperier med kappa, trägolv med ådring, väggsoffan, palmen,
//                      affischerna, guldskivorna, baren bakom disken, mattorna och konfettin
//   paintKaglor(g)     ljuskäglorna från taklamporna (läggs ovanpå figurerna, platta toner)
//   loungeSprite(x, y, S)   sammetssoffa bakom ett lågt glasbord (inom bordets gånghinder)
//   stabordSprite(x, y)     ståbord i krom med två pallar
//   barSprite(BAR)          saftbarens disk
import { Pix, SMALL, BIG, text, textW, mix, mul, hash } from '../core/floor-pix.js';

export const NEON = [0xff4fa3, 0x4fd8ff, 0xffe14f, 0x7cff6b, 0xb06bff];
const SKUGGA = 0x140a10;
const GULD = [0x6a4a1c, 0x8a6a30, 0xc8a050, 0xf0d080];
const KROM = [0x4a4e58, 0x6a7080, 0x8a909a, 0xc0c4d0, 0xe8ecf4];

// sammet: [kontur, skugga, mitt, ljus, glans]
export const SAMMET = {
  vin: [0x2a0816, 0x4a1028, 0x681a3a, 0x8a2a52, 0xb04a72],
  rosa: [0x3a0a24, 0x5a1438, 0x7a2050, 0x9a3a68, 0xc05888],
  teal: [0x0a2a2c, 0x124444, 0x1a6260, 0x287e78, 0x44a49a],
};

// ================= väggen =================
function draperier(P, W, y0, y1) {
  // mörklila sammet i veck: varje veck 14 px, ljus från vänster, ett steg mörkare närmast golvet
  const T = [0x24103a, 0x34184c, 0x44225e, 0x562c74];
  const F = [0, 1, 2, 3, 3, 3, 2, 2, 2, 1, 1, 1, 1, 0];
  for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) {
    let k = F[x % 14];
    if (y >= y1 - 10) k = Math.max(0, k - 1);
    P.px(x, y, T[k]);
  }
  // fållen och fotlisten
  P.hl(0, y1 - 3, W, 0x1c0c2e);
  P.rect(0, y1 - 2, W, 2, 0x2a1a14); P.hl(0, y1 - 2, W, 0x4a3020);
}
function kappa(P, W) {
  // kappan under taklisten: vinröd sammet i svängar med guldfrans och tofsar
  const V = SAMMET.vin;
  for (let x = 0; x < W; x++) {
    const s = x % 32, bot = 16 + Math.round(4 * Math.sin((Math.PI * s) / 32));
    for (let y = 10; y <= bot; y++) {
      let c = V[2];
      if (y <= 11) c = V[3];
      else if (y >= bot - 1) c = V[1];
      else if (s > 4 && s < 12 && y < bot - 2) c = V[3];
      if (s === 0) c = V[0];
      P.px(x, y, c);
    }
    P.px(x, bot + 1, GULD[2]);
    if (x % 2 === 0) P.px(x, bot + 2, GULD[1]);
  }
  for (let x = 0; x <= W; x += 32) {
    P.rect(x - 1, 16, 2, 6, GULD[2]); P.px(x - 1, 16, GULD[3]);
    P.rect(x - 2, 22, 4, 2, GULD[1]); P.hl(x - 2, 22, 2, GULD[2]); P.hl(x - 2, 24, 4, GULD[0]);
  }
}
function stolpe(P, sx, y0, y1) {
  // vit stolpe med ramp, kapitäl och fot
  P.rect(sx - 3, y0, 6, y1 - y0, 0xe8e3d6);
  P.vl(sx - 3, y0, y1 - y0, 0xfff8ec); P.vl(sx + 1, y0, y1 - y0, 0xc8c0b0); P.vl(sx + 2, y0, y1 - y0, 0xa8a090);
  P.rect(sx - 4, y0, 8, 3, 0xe8e3d6); P.hl(sx - 4, y0, 8, 0xfff8ec); P.hl(sx - 4, y0 + 2, 8, 0xa8a090);
  P.rect(sx - 4, y1 - 5, 8, 5, 0xe8e3d6); P.hl(sx - 4, y1 - 5, 8, 0xfff8ec); P.vl(sx + 3, y1 - 5, 5, 0xa8a090); P.hl(sx - 4, y1 - 1, 8, 0x8a8274);
}
function oppning(P, D, wallY) {
  // öppningen UT: kvällshimmel i platta band, stjärnor, träd, gräs och en parklykta
  const x0 = D.x0, x1 = D.x1, w = x1 - x0;
  const band = [[12, 0x0e1534], [28, 0x131c40], [42, 0x18264c], [52, 0x1e3052]];
  for (const [y, c] of band) P.rect(x0, y, w, wallY - y, c);
  for (let i = 0; i < 10; i++) {
    const sx = x0 + 2 + ((hash(i, 2, 5) * (w - 4)) | 0), sy = 14 + ((hash(i, 7, 3) * 30) | 0);
    P.px(sx, sy, i % 3 ? 0xc8d0e8 : 0xfff8ec);
    if (i % 4 === 0) { P.px(sx - 1, sy, 0x6a7aa8); P.px(sx + 1, sy, 0x6a7aa8); P.px(sx, sy - 1, 0x6a7aa8); P.px(sx, sy + 1, 0x6a7aa8); }
  }
  // trädkronor i två toner
  for (let x = x0; x < x1; x++) {
    const top = 50 + Math.round(3 * Math.sin(x * 0.45) + hash(x >> 2, 1, 4) * 3);
    for (let y = top; y < wallY - 8; y++) P.px(x, y, y === top ? 0x1c3a2a : 0x14281e);
  }
  for (let x = x0; x < x1; x++) for (let y = wallY - 8; y < wallY; y++) P.px(x, y, y === wallY - 8 ? 0x2a5a34 : 0x1a3a22);
  for (let i = 0; i < 6; i++) { const tx = x0 + 3 + ((hash(i, 3, 9) * (w - 6)) | 0); P.vl(tx, wallY - 10, 2, 0x2a5a34); P.px(tx + 1, wallY - 9, 0x2a5a34); }
  // parklyktan med ljus i två platta steg
  const lx = x0 + 26;
  P.rect(lx - 7, 27, 15, 12, 0xffc870, 0.1); P.rect(lx - 4, 29, 9, 8, 0xffc870, 0.16);
  P.vl(lx, 34, wallY - 34, 0x2a2a34); P.vl(lx + 1, 34, wallY - 34, 0x3a3a46); P.rect(lx - 1, wallY - 3, 4, 3, 0x2a2a34);
  P.rect(lx - 2, 31, 5, 4, 0xffe6a8); P.hl(lx - 2, 30, 5, 0x2a2a34); P.px(lx - 1, 32, 0xfff8ec);
  // karmen
  P.box(x0 - 1, 11, w + 2, wallY - 11, 0x1a0a24);
  P.vl(x0 - 2, 11, wallY - 11, 0x2a1a34);
}
export function bigSign(P, lbl, cx, y, board, trim, neon) {
  // neonskylt med sken i två platta steg
  const tw = textW(BIG, lbl), w = tw + 16, x0 = Math.round(cx - w / 2), h = 13;
  P.rect(x0 - 6, y + 2, w + 12, h - 4, trim, 0.1); P.rect(x0 - 3, y - 2, w + 6, h + 4, trim, 0.14);
  P.rect(x0, y, w, h, board); P.box(x0, y, w, h, trim); P.hl(x0 + 1, y + 1, w - 2, mix(board, trim, 0.25));
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) text(P, BIG, lbl, x0 + 8 + dx, y + 3 + dy, trim, 0.35);
  text(P, BIG, lbl, x0 + 8, y + 3, neon);
}
function neonHjarta(P, cx, cy, c) {
  const M = ['.##...##.', '#..#.#..#', '#...#...#', '#.......#', '.#.....#.', '..#...#..', '...#.#...', '....#....'];
  const ljus = mix(c, 0xfff8ec, 0.55);
  M.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch !== '#') return;
    const x = cx - 4 + i, y = cy - 4 + j;
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) P.px(x + dx, y + dy, c, 0.3);
  }));
  M.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') P.px(cx - 4 + i, cy - 4 + j, j < 3 ? ljus : c); }));
}
function affisch(P, x, y, w, h, c, k) {
  // inramad discoaffisch: färgfält, en discokula och tre rader «text»
  P.rect(x, y, w, h, 0x1a0a24); P.box(x - 1, y - 1, w + 2, h + 2, 0xd8d0c0); P.hl(x - 1, y - 1, w + 2, 0xfff8ec); P.vl(x + w, y, h + 1, 0x8a8274);
  P.rect(x + 1, y + 1, w - 2, h - 9, mul(c, 0.55)); P.rect(x + 1, y + 1, w - 2, 4, mul(c, 0.8));
  const bx = x + (w >> 1), by = y + 9;
  for (let j = -4; j <= 4; j++) {
    const hw = Math.round(Math.sqrt(16 - j * j));
    for (let i = -hw; i <= hw; i++) P.px(bx + i, by + j, i + j < -2 ? 0xe8ecf4 : (i + j) % 2 ? KROM[3] : KROM[2]);
  }
  P.px(bx - 2, by - 2, 0xfff8ec);
  for (let i = 0; i < 4; i++) P.px(bx - 7 + i * 5, by + 6 - (i % 2) * 9, NEON[(k + i) % 5]);
  for (let i = 0; i < 3; i++) P.hl(x + 3, y + h - 7 + i * 2, w - 6 - i * 4, i ? mul(c, 0.7) : c);
}
function guldskiva(P, x, y) {
  P.rect(x, y, 22, 16, 0x1a0a24); P.box(x, y, 22, 16, GULD[2]); P.hl(x, y, 22, GULD[3]); P.vl(x + 21, y + 1, 15, GULD[1]); P.hl(x + 1, y + 15, 21, GULD[0]);
  const cx = x + 11, cy = y + 8;
  for (let j = -6; j <= 6; j++) {
    const hw = Math.round(Math.sqrt(36 - j * j));
    for (let i = -hw; i <= hw; i++) {
      const r = Math.hypot(i, j);
      P.px(cx + i, cy + j, r < 2 ? 0xd9433b : (r | 0) % 2 ? GULD[1] : GULD[2]);
    }
  }
  P.px(cx - 3, cy - 4, GULD[3]); P.px(cx - 4, cy - 3, GULD[3]); P.px(cx, cy, 0x1a0a24);
}
function hangare(P, x, wallY) {
  P.rect(x - 4, wallY + 6, 9, 2, SKUGGA, 0.4);
  P.vl(x, 40, wallY + 7 - 40, 0x6a4428); P.vl(x + 1, 40, wallY + 7 - 40, 0x4a2e1a);
  P.rect(x - 3, wallY + 6, 8, 1, 0x4a2e1a); P.hl(x - 3, wallY + 5, 8, 0x6a4428);
  P.hl(x - 3, 42, 3, 0x6a4428); P.hl(x + 2, 42, 3, 0x4a2e1a); P.px(x - 3, 41, 0x8a5a34); P.px(x + 4, 41, 0x4a2e1a);
  // en jacka och en halsduk
  const J = [0x1e2a4a, 0x2a3a64, 0x3a5084];
  P.rect(x - 7, 44, 7, 15, J[1]); P.vl(x - 7, 44, 15, J[2]); P.vl(x - 1, 45, 14, J[0]); P.hl(x - 7, 58, 7, J[0]); P.px(x - 4, 47, 0xc8a050);
  P.rect(x + 2, 43, 3, 12, 0xd9433b); P.vl(x + 2, 43, 12, 0xf06a5a); P.hl(x + 2, 55, 3, 0x8a2a24);
}
function palm(P, x, by) {
  // palm i blank kruka, med markskugga
  P.rect(x - 9, by - 1, 19, 2, SKUGGA, 0.45);
  for (let y = by - 13; y < by; y++) {
    const ins = ((y - (by - 13)) / 5) | 0, l = x - 7 + ins, r = x + 7 - ins;
    for (let i = l; i <= r; i++) P.px(i, y, i === l ? 0x4a4852 : i === r ? 0x17151a : i < x - 2 ? 0x3a3842 : 0x2a2830);
  }
  P.rect(x - 8, by - 14, 17, 2, 0x5a5866); P.hl(x - 8, by - 14, 17, 0x7a7884); P.hl(x - 8, by - 12, 17, 0x17151a);
  P.rect(x - 1, by - 30, 3, 16, 0x6a4428); P.vl(x - 1, by - 30, 16, 0x8a5a34);
  for (let y = by - 28; y < by - 14; y += 3) P.hl(x - 1, y, 3, 0x4a2e1a);
  const G = [0x1a5028, 0x2f8f46, 0x5ab060];
  const blad = [[-16, -6], [-12, -14], [-4, -18], [6, -17], [13, -11], [16, -3], [-9, -2], [9, 0]];
  for (const [dx, dy] of blad) {
    const n = Math.max(Math.abs(dx), Math.abs(dy));
    for (let s = 0; s <= n; s++) {
      const f = s / n, px = Math.round(x + dx * f), py = Math.round(by - 30 + dy * f + 5 * f * f);
      P.px(px, py, G[1]); P.px(px, py + 1, G[0]);
      if (s % 2 === 0 && s > 2) { P.px(px + (dx < 0 ? 1 : -1), py + 2, G[0]); }
      if (dy < -8) P.px(px, py - 1, G[2]);
    }
  }
  P.rect(x - 1, by - 32, 3, 3, G[2]); P.px(x - 1, by - 32, 0x8ad080);
}
function bakbar(P, x0, x1, y0, y1) {
  // baren bakom disken: spegelvägg i träskåp, två hyllor med flaskor, burkar och saftkranar, skåpluckor
  P.rect(x0, y0, x1 - x0, y1 - y0, 0x3a2416);
  P.hl(x0, y0, x1 - x0, 0x8a5a34); P.hl(x0, y0 + 1, x1 - x0, 0x6a4428); P.vl(x0, y0, y1 - y0, 0x6a4428); P.vl(x1 - 1, y0, y1 - y0, 0x2a1a10);
  const m0 = x0 + 3, m1 = x1 - 3, s1 = y0 + 11, s2 = y0 + 21;
  P.rect(m0, y0 + 2, m1 - m0, s2 - y0 - 2, 0x18223a);
  for (let k = 0; k < 6; k++) { const sx = m0 + 6 + k * 18; P.line(sx, y0 + 3, sx + 6, s2 - 1, 0x26304c); P.line(sx + 1, y0 + 3, sx + 7, s2 - 1, 0x26304c); }
  for (const sy of [s1, s2]) {
    P.rect(m0, sy, m1 - m0, 2, 0xc89a60); P.hl(m0, sy, m1 - m0, 0xe8c080); P.hl(m0, sy + 2, m1 - m0, 0x2a1a10);
  }
  // flaskor på övre hyllan
  for (let x = m0 + 2, i = 0; x < m1 - 4; x += 6, i++) {
    const c = [0xff4fa3, 0xffe14f, 0x7cff6b, 0x4fd8ff, 0xff9d0e][i % 5], hgt = 6 + ((hash(i, 4, 11) * 3) | 0), top = s1 - hgt;
    P.rect(x, top, 4, hgt, c); P.vl(x + 3, top, hgt, mul(c, 0.62)); P.vl(x, top + 1, hgt - 2, mix(c, 0xfff8ec, 0.5));
    P.hl(x, top + 2, 4, 0xfff8ec); P.hl(x, top + 3, 4, mul(c, 0.8));
    P.rect(x + 1, top - 3, 2, 3, mul(c, 0.45)); P.px(x + 1, top - 3, mul(c, 0.7));
  }
  // nedre hyllan: saftkranar och glas
  for (const [dx, c] of [[4, 0xff4fa3], [16, 0xffe14f], [m1 - m0 - 14, 0x7cff6b]]) {
    const x = m0 + dx, y = s2 - 7;
    P.rect(x, y, 9, 7, 0xc8d0dc); P.rect(x + 1, y + 2, 7, 5, c); P.vl(x + 7, y + 2, 5, mul(c, 0.7)); P.vl(x + 1, y + 1, 6, 0xe8ecf4);
    P.hl(x, y, 9, 0x8a909a); P.px(x + 8, y + 5, 0x6a7080);
  }
  for (let x = m0 + 30; x < m1 - 20; x += 5) { P.rect(x, s2 - 5, 3, 5, 0xb8c4d0); P.vl(x, s2 - 5, 5, 0xe8ecf4); P.hl(x, s2 - 1, 3, 0x8a909a); }
  // skåpluckorna
  const ly = s2 + 3, lh = y1 - ly - 1;
  for (let x = x0 + 3; x < x1 - 6; x += 17) {
    const w = Math.min(15, x1 - 3 - x);
    P.rect(x, ly, w, lh, 0x5a3a24); P.hl(x, ly, w, 0x7a5232); P.vl(x, ly, lh, 0x7a5232); P.vl(x + w - 1, ly + 1, lh - 1, 0x3a2416); P.hl(x + 1, ly + lh - 1, w - 1, 0x3a2416);
    P.rect(x + w - 4, ly + 2, 1, 3, GULD[2]);
  }
}
function lampa(P, ax, c) {
  P.vl(ax, 12, 7, 0x2a2830);
  P.rect(ax - 3, 18, 7, 5, 0x2a2830); P.hl(ax - 3, 18, 7, 0x4a4852); P.vl(ax - 3, 19, 4, 0x3a3842); P.hl(ax - 2, 22, 5, c); P.px(ax - 1, 22, mix(c, 0xfff8ec, 0.6));
}

// ================= golvet =================
function golv(P, W, y0, H) {
  // paviljongens trägolv: plankor i tre toner, ljus överkant, mörka fogar, ådring och kvistar
  const T = [0x5c3a22, 0x664128, 0x6e482c], FOG = 0x3a2414;
  for (let y = y0; y < H; y++) {
    const ry = y - y0, row = (ry / 7) | 0, iy = ry % 7, off = (hash(row, 1, 7) * 40) | 0;
    for (let x = 0; x < W; x++) {
      const xx = x + off, pl = (xx / 40) | 0, pin = xx % 40, base = T[(hash(pl, row, 9) * 3) | 0];
      let c = base;
      if (iy === 6 || pin === 0) c = FOG;
      else if (iy === 0 || pin === 1) c = mix(base, 0xc89060, 0.24);
      else {
        const gy = 2 + ((hash(pl, row, 3) * 2) | 0), gx = 3 + ((hash(pl, row, 4) * 18) | 0);
        if ((iy === gy && pin > gx && pin < gx + 12) || (iy === gy + 2 && pin > gx + 10 && pin < gx + 19)) c = mul(base, 0.82);
        const kx = 6 + ((hash(pl, row, 6) * 28) | 0);
        if (hash(pl, row, 8) > 0.7 && iy >= 2 && iy <= 3 && (pin === kx || pin === kx + 1)) c = iy === 2 ? mul(base, 0.6) : FOG;
      }
      P.px(x, y, c);
    }
  }
  P.darken(0, y0, W, 2, 0.58); P.darken(0, y0 + 2, W, 3, 0.8);
}
function matta(P, cx, cy, rx, ry, C) {
  // oval matta: [kant, botten, mönster, ljus]
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const t = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
    if (t >= 1) continue;
    let c = C[1];
    if (t > 0.78) c = y < cy ? C[3] : C[0];
    else if (t > 0.6 && t <= 0.68) c = C[2];
    else if (t < 0.3 && (x + y * 2) % 6 === 0) c = C[2];
    P.px(x, y, c);
  }
  for (let x = Math.floor(cx - rx * 0.7); x <= cx + rx * 0.7; x++) P.px(x, Math.round(cy + ry), SKUGGA, 0.35);
}
function konfetti(P, W, y0, H, skip) {
  for (let i = 0; i < 48; i++) {
    const x = (hash(i, 1, 21) * (W - 8) + 4) | 0, y = (y0 + 6 + hash(i, 2, 21) * (H - y0 - 10)) | 0;
    if (skip.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d)) continue;
    const c = NEON[i % 5];
    if (i % 3) { P.hl(x, y, 2, c); P.px(x + 1, y + 1, mul(c, 0.55)); } else { P.px(x, y, c); P.px(x, y + 1, mul(c, 0.55)); }
  }
  // två serpentiner
  for (const [sx, sy, c, n] of [[40, 150, 0xff4fa3, 14], [300, 204, 0x4fd8ff, 12]]) {
    for (let s = 0; s < n; s++) { const y = sy + Math.round(2 * Math.sin(s * 0.9)); P.px(sx + s, y, c); P.px(sx + s, y + 1, mul(c, 0.55)); }
  }
}

// ================= möbler =================
export function soffa(P, x0, x1, by, S) {
  // sammetssoffa mot betraktaren: rygg med knappning, sits med dynor, armstöd, guldben och markskugga
  const w = x1 - x0;
  P.rect(x0 - 4, by - 1, w + 8, 3, SKUGGA, 0.45);
  // ryggen
  P.rect(x0, by - 22, w, 12, S[2]);
  P.hl(x0 + 1, by - 22, w - 2, S[0]); P.hl(x0 + 1, by - 21, w - 2, S[4]); P.hl(x0 + 1, by - 20, w - 2, S[3]);
  P.vl(x0, by - 21, 11, S[0]); P.vl(x0 + w - 1, by - 21, 11, S[0]);
  for (let x = x0 + 6; x < x1 - 4; x += 8) { P.vl(x, by - 18, 6, S[1]); P.px(x - 1, by - 16, S[4]); P.px(x, by - 16, S[0]); }
  // sitsen i dynor
  P.rect(x0, by - 10, w, 5, S[3]); P.hl(x0, by - 10, w, S[4]); P.hl(x0, by - 11, w, S[1]);
  const n = Math.max(1, Math.round(w / 16));
  for (let k = 1; k < n; k++) { const sx = x0 + Math.round((w * k) / n); P.vl(sx, by - 10, 5, S[1]); P.px(sx + 1, by - 10, S[4]); }
  // fronten
  P.rect(x0, by - 5, w, 4, S[1]); P.hl(x0, by - 5, w, S[2]); P.hl(x0, by - 2, w, S[0]);
  // armstöden: ljus vänstersida, mörk högersida
  for (const ax of [x0 - 4, x1]) {
    P.rect(ax, by - 15, 4, 13, S[2]); P.hl(ax, by - 15, 4, S[4]); P.vl(ax, by - 14, 12, S[3]); P.vl(ax + 3, by - 14, 12, S[1]);
    P.px(ax, by - 15, S[0]); P.px(ax + 3, by - 15, S[0]); P.hl(ax, by - 2, 4, S[0]);
  }
  for (const lx of [x0 - 3, x1 + 1]) { P.rect(lx, by - 1, 2, 1, GULD[2]); P.px(lx, by, GULD[1]); }
}
function lagtBord(P, cx, by, k) {
  P.rect(cx - 9, by, 19, 2, SKUGGA, 0.45);
  P.vl(cx - 6, by - 4, 5, KROM[2]); P.vl(cx + 6, by - 4, 5, KROM[1]); P.px(cx - 6, by, KROM[0]); P.px(cx + 6, by, KROM[0]);
  P.rect(cx - 9, by - 6, 19, 3, 0x2a2830); P.hl(cx - 8, by - 6, 17, 0x6a6878); P.hl(cx - 9, by - 4, 19, 0x17151a); P.px(cx - 9, by - 6, 0x3a3842); P.px(cx + 9, by - 6, 0x3a3842);
  P.px(cx - 6, by - 5, 0xa8a8b8);
  // två glas och ett värmeljus
  for (const [dx, c] of [[-5, NEON[k % 5]], [4, NEON[(k + 2) % 5]]]) {
    P.rect(cx + dx, by - 11, 3, 5, 0xc8d0dc); P.rect(cx + dx, by - 9, 3, 2, c); P.vl(cx + dx, by - 11, 4, 0xe8ecf4); P.px(cx + dx + 2, by - 13, 0xfff8ec); P.px(cx + dx + 2, by - 12, 0xfff8ec);
  }
  P.rect(cx - 1, by - 8, 3, 2, 0xe8e0d0); P.hl(cx - 1, by - 7, 3, 0xb8b0a0);
}
export function loungeSprite(x, y, S, k) {
  // soffan bakom ett lågt glasbord – ryms i bordets gånghinder (x ±18, y −8…+2)
  const P = new Pix(48, 40, x - 24, y - 34);
  soffa(P, x - 14, x + 14, y - 7, S);
  lagtBord(P, x, y, k);
  return { c: P.flush(), x: x - 24, y: y - 34 };
}
function pall(P, x, y) {
  P.rect(x - 4, y, 9, 2, SKUGGA, 0.4);
  P.vl(x, y - 8, 8, KROM[2]); P.hl(x - 2, y - 1, 5, KROM[1]); P.hl(x - 2, y - 4, 5, KROM[3]);
  P.rect(x - 3, y - 11, 7, 3, 0xd03080); P.hl(x - 3, y - 11, 7, 0xffc0e0); P.hl(x - 3, y - 9, 7, 0x8a1a50); P.px(x - 3, y - 10, 0xff4fa3);
}
export function stabordSprite(x, y) {
  const P = new Pix(40, 32, x - 20, y - 28);
  P.rect(x - 17, y - 1, 35, 3, SKUGGA, 0.4);
  pall(P, x - 13, y); pall(P, x + 13, y);
  P.rect(x - 4, y - 1, 9, 2, KROM[1]); P.hl(x - 4, y - 1, 9, KROM[3]);
  P.rect(x, y - 15, 2, 14, KROM[2]); P.vl(x, y - 15, 14, KROM[4]);
  P.rect(x - 8, y - 18, 18, 3, 0x2a2830); P.hl(x - 8, y - 18, 18, 0x5a5866); P.px(x - 8, y - 18, 0x3a3842); P.px(x + 9, y - 18, 0x3a3842);
  P.rect(x + 3, y - 23, 3, 5, 0xc8d0dc); P.vl(x + 3, y - 23, 5, 0xe8ecf4); P.rect(x + 3, y - 21, 3, 2, NEON[(x >> 4) % 5]); P.px(x + 5, y - 25, 0xfff8ec); P.px(x + 5, y - 24, 0xfff8ec);
  P.rect(x - 5, y - 21, 3, 3, 0xc8d0dc); P.rect(x - 5, y - 20, 3, 2, NEON[((x >> 4) + 3) % 5]); P.vl(x - 5, y - 21, 3, 0xe8ecf4);
  return { c: P.flush(), x: x - 20, y: y - 28 };
}
export function barSprite(B) {
  // saftbarens disk (x B.x…B.x+B.w, y B.y+4…B.y+B.h): neonkant, skiva, panelad front, fotstång i mässing
  const x0 = B.x, w = B.w, top = B.y + 4, bot = B.y + B.h;
  const P = new Pix(w + 8, B.h + 4, x0 - 4, B.y);
  P.rect(x0 - 3, bot, w + 6, 3, SKUGGA, 0.45);
  P.hl(x0, top, w, 0x8ae8d4); P.hl(x0, top + 1, w, 0x46c8b0);
  P.rect(x0, top + 2, w, 2, 0x2a6a60); P.hl(x0, top + 4, w, 0x0e1a1a);
  P.rect(x0, top + 5, w, bot - top - 5, 0x1a2a2a);
  const pw = 20;
  for (let px = x0; px < x0 + w; px += pw) {
    P.rect(px + 2, top + 7, pw - 4, 7, 0x203634); P.hl(px + 2, top + 7, pw - 4, 0x2c4a46); P.vl(px + 2, top + 8, 6, 0x2c4a46); P.hl(px + 3, top + 13, pw - 5, 0x0e1a1a);
    P.vl(px, top + 5, bot - top - 8, 0x0e1a1a);
  }
  P.vl(x0, top + 2, bot - top - 2, 0x2c4a46); P.vl(x0 + w - 1, top + 2, bot - top - 2, 0x0e1a1a);
  P.hl(x0, bot - 5, w, GULD[2]); P.hl(x0, bot - 4, w, GULD[1]);
  for (let px = x0 + 6; px < x0 + w; px += pw) P.vl(px, bot - 6, 1, GULD[1]);
  P.rect(x0, bot - 3, w, 3, 0x0e1a1a); P.hl(x0, bot - 3, w, 0x14201f);
  return { c: P.flush(), x: x0 - 4, y: B.y };
}

// ================= ljuskäglorna =================
export const KAGLOR = [
  { ax: 96, tx: 92, ty: 174, rx: 24, ry: 7, c: 0xff4fa3 },
  { ax: 150, tx: 192, ty: 132, rx: 18, ry: 6, c: 0xffe14f },
  { ax: 330, tx: 288, ty: 132, rx: 18, ry: 6, c: 0xb06bff },
  { ax: 384, tx: 394, ty: 178, rx: 24, ry: 7, c: 0x4fd8ff },
];
export function paintKaglor(W, H) {
  // platta toner: kägla (kant och kärna) och en ljusfläck i två steg där den träffar golvet
  const P = new Pix(W, H), ay = 23;
  for (const k of KAGLOR) {
    const x0 = Math.min(k.ax, k.tx) - k.rx - 2, x1 = Math.max(k.ax, k.tx) + k.rx + 2;
    for (let y = ay; y <= k.ty + k.ry; y++) for (let x = x0; x <= x1; x++) {
      const e = ((x + 0.5 - k.tx) / k.rx) ** 2 + ((y + 0.5 - k.ty) / k.ry) ** 2;
      let a = 0;
      if (e < 0.4) a = 0.3; else if (e < 1) a = 0.19;
      else if (y < k.ty) {
        const f = (y - ay) / (k.ty - ay), cx = k.ax + (k.tx - k.ax) * f, hw = 2 + (k.rx - 2) * f, d = Math.abs(x + 0.5 - cx);
        if (d < hw * 0.45) a = 0.15; else if (d < hw) a = 0.08;
      }
      if (a) P.px(x, y, k.c, a);
    }
  }
  return P.flush();
}

// ================= hela bakgrunden =================
export function paintDiscoBg(g) {
  const { W, H, WALL_Y, DOOR, FLOOR, DJ, BAR, BORD, SKYLT } = g;
  const P = new Pix(W, H);
  draperier(P, W, 10, WALL_Y);
  golv(P, W, WALL_Y, H);
  // mattorna: entrémattan, under loungerna och under ståbordet
  P.rect(DOOR.x0 + 1, WALL_Y + 1, DOOR.x1 - DOOR.x0 - 2, 10, 0x5a1a24); P.box(DOOR.x0 + 1, WALL_Y + 1, DOOR.x1 - DOOR.x0 - 2, 10, 0x8a2a34);
  for (let y = WALL_Y + 3; y < WALL_Y + 10; y += 2) P.hl(DOOR.x0 + 3, y, DOOR.x1 - DOOR.x0 - 6, 0x4a1420);
  P.hl(DOOR.x0 + 1, WALL_Y + 11, DOOR.x1 - DOOR.x0 - 2, SKUGGA, 0.4);
  // röda löparen från entrén till dansgolvet (ett L), guldkant och rutmönster
  const L = [[DOOR.x0 + 6, WALL_Y + 11, 24, 36], [DOOR.x0 + 6, WALL_Y + 33, FLOOR.x0 - 4 - DOOR.x0 - 6, 14]];
  for (const [lx, ly, lw, lh] of L) {
    P.rect(lx, ly, lw, lh, 0x7a1a24);
    for (let y = ly + 3; y < ly + lh - 3; y++) for (let x = lx + 3; x < lx + lw - 3; x++) if ((x + y) % 6 === 0 || (x - y + 600) % 6 === 0) P.px(x, y, 0x962a34);
  }
  for (const [lx, ly, lw, lh] of L) {
    P.hl(lx + 1, ly + 1, lw - 2, GULD[2]); P.hl(lx + 1, ly + lh - 2, lw - 2, GULD[1]); P.vl(lx + 1, ly + 1, lh - 2, GULD[2]); P.vl(lx + lw - 2, ly + 1, lh - 2, GULD[1]);
  }
  P.rect(DOOR.x0 + 8, WALL_Y + 34, 21, 11, 0x7a1a24);
  for (let y = WALL_Y + 34; y < WALL_Y + 45; y++) for (let x = DOOR.x0 + 8; x < DOOR.x0 + 29; x++) if ((x + y) % 6 === 0 || (x - y + 600) % 6 === 0) P.px(x, y, 0x962a34);
  P.hl(DOOR.x0 + 6, WALL_Y + 47, FLOOR.x0 - 10 - DOOR.x0, SKUGGA, 0.4);
  const [b0, b1, b2] = BORD;
  matta(P, b0[0], b0[1] - 3, 30, 10, [0x3a1430, 0x5a2048, 0x8a3a6a, 0x7a2e5c]);
  matta(P, b1[0], b1[1] - 3, 30, 10, [0x0e2a3a, 0x1a4458, 0x2e6a84, 0x285e76]);
  matta(P, b2[0], b2[1] - 2, 26, 7, [0x2a1a3a, 0x3e2a54, 0x6a4a8a, 0x56407a]);
  const f = FLOOR, fw = f.cols * f.tw, fh = f.rows * f.th;
  konfetti(P, W, WALL_Y, H, [[f.x0 - 4, f.y0 - 4, f.x0 + fw + 4, f.y0 + fh + 4], [BAR.x - 2, BAR.y - 2, BAR.x + BAR.w + 2, BAR.y + BAR.h + 2], ...BORD.map(([x, y]) => [x - 32, y - 14, x + 32, y + 8])]);
  // dansgolvets ram (plattorna ritas levande) med markskugga
  P.rect(f.x0 - 4, f.y0 + fh + 3, fw + 9, 2, SKUGGA, 0.5); P.vl(f.x0 + fw + 3, f.y0 - 1, fh + 4, SKUGGA, 0.5);
  P.rect(f.x0 - 3, f.y0 - 3, fw + 6, fh + 6, 0x1a0a24); P.box(f.x0 - 3, f.y0 - 3, fw + 6, fh + 6, KROM[3]); P.hl(f.x0 - 2, f.y0 - 2, fw + 4, 0xfff8ec); P.vl(f.x0 - 2, f.y0 - 2, fh + 4, 0xe8ecf4);
  P.hl(f.x0 - 2, f.y0 + fh + 2, fw + 4, KROM[1]); P.vl(f.x0 + fw + 2, f.y0 - 1, fh + 3, KROM[1]);
  // väggen: affischer, guldskivor, neonhjärtat, baren bakom disken
  neonHjarta(P, 87, 36, 0xff4fa3);
  affisch(P, 184, 32, 20, 28, 0xff4fa3, 0);
  affisch(P, 277, 32, 20, 28, 0x4fd8ff, 2);
  guldskiva(P, 328, 26); guldskiva(P, 328, 46);
  bakbar(P, 364, 467, 40, WALL_Y);
  // taket: kappan, plåthuven med list, de vita stolparna och lamporna
  oppning(P, DOOR, WALL_Y);
  kappa(P, W);
  P.rect(0, 0, W, 8, 0x5a1a14); P.hl(0, 2, W, 0x6a2a1e); P.hl(0, 8, W, 0xa4402c); P.hl(0, 9, W, 0xf4f1ea); P.hl(0, 10, W, 0x6a5a4e);
  for (let x = 12; x < W; x += 24) P.vl(x, 0, 8, 0x4a1410);
  for (const sx of [6, 120, 356, 470]) stolpe(P, sx, 10, WALL_Y);
  for (const k of KAGLOR) lampa(P, k.ax, k.c);
  P.rect(DOOR.x0 + 7, 15, 22, 9, 0x1d2b1f); P.box(DOOR.x0 + 7, 15, 22, 9, 0x2a4a2e); text(P, SMALL, SKYLT.ut, DOOR.x0 + 13, 17, 0x6fe08a);
  bigSign(P, SKYLT.disco, DJ.x + DJ.w / 2, 14, 0x1a0a24, 0xff4fa3, 0xffc0e0);
  bigSign(P, SKYLT.bar, BAR.x + BAR.w / 2, 24, 0x1a0a24, 0x46c8b0, 0xc8fff0);
  // golvsakerna mot väggen: klädhängaren, väggsoffan och palmen
  hangare(P, 60, WALL_Y);
  soffa(P, 70, 108, WALL_Y + 9, SAMMET.teal);
  palm(P, 140, WALL_Y + 9);
  P.box(0, 0, W, H, 0x0e0d12);
  return P.flush();
}
