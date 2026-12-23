// Klassrummets grafik till lärarjobbet (js/jobs/jobb-larare.js): rummet (målas en gång), elevernas bänkar, katederns
// skiva och klistermärkena. Samma regler som jobb-rum.js: platta toner i ramper, ljuset uppifrån vänster, markskugga
// under allt som står på golvet och aldrig svart kontur.
import { Pix, SMALL, BIG, text, textW, hash } from '../core/floor-pix.js';
import { fyll, markskugga, golvskugga, BOK, STAL } from './jobb-rum.js';

export const FW = 384, FH = 216, GOLV = 82, KAT = 166;   // golvet börjar vid GOLV, katederns skiva vid KAT (telefonen visar bara raderna 36–216, och de 18 översta av dem täcks av passets topplist)
const VAGG = [0xb8a888, 0xd2c4a2, 0xe6dabc, 0xf0e6cc];    // varmt vit vägg
const PANEL = [0x3e6a66, 0x548680, 0x6a9e96, 0x86b8ae];   // målad bröstpanel, blågrön
const PLANK = [0x7e5834, 0xa07444, 0xb68850, 0xc69a60, 0xd8b078];
const TAVLA = [0x14305e, 0x1e4a8a, 0x2a62b0];
const VITA = [0x9a958a, 0xc8c2b4, 0xe6e2d6, 0xfaf7ee];
const KATED = [0x4e3018, 0x764a26, 0x96622f, 0xb07a40, 0xcc985a];
export const STJARNPLATS = (i) => ({ x: 8 + (i % 5) * 10, y: 66 + Math.floor(i / 5) * 9 });

// ---------------------------------------------------------------- klistermärkena (15×15): k = kontur, a/b/c = färgens toner, v = vitt, o = öga
const KARTOR = {
  stjarna: ['.......k.......', '......kck......', '......kbk......', '.....kcbbk.....', 'kkkkkkcbbkkkkkk', 'kccccccbbbbbbak', '.kccbbbbbbbbak.', '..kcbbobbobak..', '...kbbobbobk...', '...kcbbbbbak...', '..kcbbbbbbbak..', '..kcbbakkbbak..', '.kcbakk..kkbak.', '.kkkk.....kkkk.', '...............'],
  hjarta: ['...............', '..kkkk...kkkk..', '.kccbbk.kcbbbk.', 'kcvvbbbkcbbbbak', 'kcvcbbbbbbbbbak', 'kccbbbbbbbbbbak', 'kcbbbobbbobbaak', '.kbbbobbbobbak.', '.kcbbbbbbbbbak.', '..kbbbbbbbbak..', '...kbbbbbbak...', '....kbbbbak....', '.....kbbak.....', '......kak......', '.......k.......'],
  // (blomman ritas av ritaBlomma: fem runda kronblad kring en gul mitt)
  fisk: ['...............', '......kkk......', '.....kcbbk.....', '...kkkcbbkkk...', '.kkcccbbbbbakk.', 'kccccbbbbbbbbakk', 'kcovcbbabbabbbk', 'kcoobbbbabbbakb', 'kccbbbbabbabbkb', 'kbbbbbbbabbbbbk', '.kkbbbbbbbbakka', '...kkkbbbkkk..k', '......kbak.....', '.......kk......', '...............'],
  mane: ['.....kkkkk.....', '...kkccbkk.....', '..kccbbk.......', '.kccbbk........', '.kcbbk.........', 'kccbbk.........', 'kcbobbk........', 'kcbobbk......k.', 'kcbbbbbk....kbk', 'kbbbbbbbkkkkbbk', '.kbbbbbbbbbbak.', '.kkbbbbbbbbaak.', '...kbbbbbaakk..', '....kkaaakk....', '......kkk......'],
  glad: ['....kkkkkkk....', '..kkcccbbbbkk..', '.kccccbbbbbbbk.', '.kcvcbbbbbbbak.', 'kccvbbbbbbbbbak', 'kcbbbobbbobbbak', 'kcbbbobbbobbbak', 'kcbbbobbbobbbak', 'kcbbbbbbbbbbbak', 'kbbobbbbbbbobak', 'kbbbobbbbbobbak', '.kbbbooooobbak.', '.kabbbbbbbbaak.', '..kkaaaaaaakk..', '....kkkkkkk....'],
};
export const FARG = {
  rod: { k: '#5e1420', a: '#b8303a', b: '#e85050', c: '#ff8a7a' }, bla: { k: '#14305e', a: '#2a62b0', b: '#4a90e0', c: '#90c4ff' },
  gul: { k: '#6e4a10', a: '#d09a20', b: '#f6c838', c: '#ffec90' }, gron: { k: '#174a26', a: '#33904a', b: '#58bc64', c: '#a4e694' },
};
function ritaBlomma(P, c, farg) {
  const blad = [0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return [7 + Math.sin(a) * 4.3, 7.4 - Math.cos(a) * 4.3]; });
  const till = (x, y, extra) => { let n = -1, d0 = 99; blad.forEach(([bx, by], i) => { const d = Math.hypot(x - bx, y - by); if (d < d0) { d0 = d; n = i; } }); return d0 <= 2.7 + extra ? [n, x - blad[n][0], y - blad[n][1], d0] : null; };
  for (let y = 0; y < 15; y++) for (let x = 0; x < 15; x++) {
    const i = till(x, y, 0), u = till(x, y, 1);
    if (i) P.px(x, y, i[3] > 2.1 && i[1] + i[2] > 1.4 ? c.a : i[1] + i[2] < -1 ? c.c : c.b); else if (u) P.px(x, y, c.k);
    const r = Math.hypot(x - 7, y - 7.4), M = farg === 'gul' ? [0xb8501a, 0xf08a2a, 0xffb86a] : [0xb87a14, 0xffd23f, 0xfff0a0];
    if (r < 2.7) P.px(x, y, r > 1.9 ? M[0] : x + y < 14 ? M[2] : M[1]);
  }
}
const MARKEN = {};
export function marke(figur, farg) {
  const key = figur + ':' + farg;
  if (MARKEN[key]) return MARKEN[key];
  const P = new Pix(15, 15), F = FARG[farg], n = (s) => parseInt(s.slice(1), 16);
  const pal = { k: n(F.k), a: n(F.a), b: n(F.b), c: n(F.c), v: 0xffffff, o: n(F.k), g: 0xfff0b0 };
  if (figur === 'blomma') ritaBlomma(P, pal, farg); else KARTOR[figur].forEach((r, y) => [...r].slice(0, 15).forEach((ch, x) => { if (pal[ch] != null) P.px(x, y, pal[ch]); }));
  return (MARKEN[key] = P.flush());
}
// den lilla guldstjärnan på stjärntavlan (7×7)
const LITEN = ['...c...', '..cbb..', 'ccbbbba', '.cbbba.', '.bbbbb.', '.ba.ba.', '.......'];
export function litenStjarna(P, x, y, tom = false) {
  LITEN.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') P.px(x + i, y + j, tom ? 0x3a72c0 : { c: 0xfff0a0, b: 0xffd23f, a: 0xd19a1c }[ch]); }));
}

// ---------------------------------------------------------------- elevens bänk: skivan sedd snett uppifrån, framstycket med namnlappen, stålben
export const BANK = { w: 50, h: 25 };
export function malaBank(namn, n, egen = false) {
  const P = new Pix(BANK.w + 4, BANK.h + 3), W = BANK.w;
  fyll(P, 0, 0, W - 1, 9, (X, Y) => (Y === 0 ? BOK[4] : Y === 9 ? BOK[1] : X === 0 ? BOK[4] : X === W - 1 ? BOK[2] : (Y === 3 || Y === 6) && hash(X >> 3, Y, n) > 0.45 ? BOK[2] : BOK[3]));
  fyll(P, 1, 10, W - 2, 19, (X, Y) => (Y === 10 ? BOK[0] : X === 1 ? BOK[2] : X === W - 2 || Y === 19 ? BOK[0] : BOK[1]));
  for (const x of [2, W - 5]) fyll(P, x, 20, x + 2, 24, (X, Y) => (Y === 24 ? 0x2a2c34 : X === x ? STAL[4] : X === x + 1 ? STAL[2] : STAL[0]));
  // boken eller pappret, pennan och suddet
  const c = [[0x2a62b0, 0x6a9ae5], [0xb8303a, 0xf08a7a], [0x33904a, 0x90d890], [0x8a4ab8, 0xc89af0]][n % 4];
  if (n % 3 === 1) { P.rect(5, 2, 12, 6, VITA[3]); P.hl(5, 7, 12, VITA[1]); P.vl(16, 2, 6, VITA[1]); for (const y of [3, 5]) P.hl(7, y, 7, 0x8ea6c8); }
  else { P.rect(5, 2, 11, 6, c[0]); P.hl(5, 2, 11, c[1]); P.vl(5, 2, 5, c[1]); P.hl(6, 7, 10, VITA[2]); P.rect(8, 4, 5, 1, c[1]); }
  P.hl(33, 6, 9, 0xf0c040); P.hl(33, 7, 9, 0xc08a20); P.px(42, 6, 0x4a4452); P.px(32, 6, 0xf08a9a);
  // namnlappen
  const s = textW(SMALL, namn) <= W - 10 ? namn : namn.slice(0, 7), w = textW(SMALL, s) + 6, x = (W - w) >> 1;
  P.rect(x, 11, w, 7, egen ? 0xffe08a : VITA[3]); P.hl(x, 17, w, egen ? 0xd8a838 : VITA[1]);
  text(P, SMALL, s, x + 3, 12, 0x3a3450);
  return P.flush();
}

// ---------------------------------------------------------------- rummet
function fonster(P, x, y, w, h) {
  fyll(P, x - 3, y - 3, x + w + 2, y + h + 2, (X, Y) => (X === x - 3 || Y === y - 3 ? VITA[3] : X === x + w + 2 || Y === y + h + 2 ? VITA[0] : VITA[2]));
  const mark = y + h - 11;
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => {                        // skolgården utanför: himmel, moln, häck, gräs
    if (Y < mark - 5) { const m = [[x + 9, y + 7, 8, 3], [x + w - 10, y + 12, 9, 3]].some(([a, b, r, s]) => ((X - a) / r) ** 2 + ((Y - b) / s) ** 2 < 1); return m ? 0xf6fafa : Y < y + h * 0.35 ? 0x86bcea : 0xa8d2f0; }
    if (Y < mark) return hash(X >> 1, Y >> 1, 5) > 0.62 ? 0x58a044 : 0x3e8038;
    return hash(X, Y, 8) > 0.9 ? 0x92cc66 : Y === mark ? 0x4e9040 : 0x74b850;
  });
  P.hl(x, y, w, 0x000000, 0.22); P.vl(x, y, h, 0x000000, 0.14);
  P.rect(x + (w >> 1) - 1, y, 2, h, VITA[2]); P.vl(x + (w >> 1), y, h, VITA[1]); P.hl(x, y + (h >> 1), w, VITA[2]); P.hl(x, y + (h >> 1) + 1, w, VITA[1]);
  P.rect(x - 5, y + h + 3, w + 10, 2, VITA[3]); P.hl(x - 5, y + h + 5, w + 10, VITA[0]); P.darken(x - 4, y + h + 6, w + 10, 1, 0.82);
  // krukväxten i fönstret
  const kx = x + w - 11, ky = y + h + 3;
  fyll(P, kx, ky - 5, kx + 6, ky - 1, (X, Y) => (Y === ky - 5 ? 0xf0a870 : X < kx + 2 ? 0xdc8048 : X > kx + 4 ? 0x9a4020 : 0xc0602e));
  for (const [i, j, c] of [[3, -6, 2], [2, -8, 3], [4, -8, 2], [1, -10, 3], [5, -10, 1], [3, -11, 3], [0, -8, 2], [6, -7, 1], [3, -9, 1]]) P.rect(kx + i, ky + j, 2, 2, [0, 0x387628, 0x52983a, 0x80c05a][c]);
}
// barnens teckningar på ett snöre med klädnypor
function teckningar(P, x0, y) {
  for (let i = 0; i < 74; i++) P.px(x0 + i, y + Math.round(Math.sin(i / 73 * Math.PI) * 3), 0x8a7a68);
  const rita = [
    (x, Y) => { P.rect(x + 1, Y + 9, 10, 3, 0x74b850); P.rect(x + 7, Y + 2, 3, 3, 0xf6c838); P.rect(x + 3, Y + 6, 4, 4, 0xe85050); P.hl(x + 2, Y + 5, 6, 0x8a3a2c); },   // huset och solen
    (x, Y) => { P.rect(x + 1, Y + 7, 10, 5, 0x4a90e0); P.hl(x + 3, Y + 7, 6, 0x8a5230); P.vl(x + 5, Y + 2, 5, 0x6a4424); P.rect(x + 6, Y + 3, 3, 3, 0xe85050); },         // båten
    (x, Y) => { P.vl(x + 5, Y + 6, 6, 0x33904a); P.rect(x + 3, Y + 3, 6, 3, 0xf06aa0); P.rect(x + 4, Y + 2, 4, 5, 0xf06aa0); P.rect(x + 5, Y + 4, 2, 1, 0xf6c838); },     // blomman
    (x, Y) => { P.rect(x + 3, Y + 5, 6, 5, 0xe8762a); P.px(x + 3, Y + 4, 0xe8762a); P.px(x + 8, Y + 4, 0xe8762a); P.px(x + 4, Y + 7, 0x3a2214); P.px(x + 7, Y + 7, 0x3a2214); },   // katten
  ];
  rita.forEach((f, i) => { const x = x0 + 4 + i * 18, Y = y + [2, 4, 4, 2][i]; P.rect(x, Y, 13, 14, VITA[3]); P.hl(x, Y + 13, 13, VITA[1]); P.vl(x + 12, Y, 14, VITA[1]); f(x, Y); P.rect(x + 5, Y - 2, 2, 4, 0xc08a4a); P.darken(x + 1, Y + 14, 13, 1, 0.84); });
}
// världskartan (24×11 rutor om 3 punkter vore grovt – konturerna är egna rader i 1 punkt)
const VARLD = [
  '..........######.......................####...........##........',
  '..######..#####..........###......##################........',
  '.##############..#......####.###########################....',
  '..############.........############################.##......',
  '....#########..........###########################..#.......',
  '.....#######..........####..######################..........',
  '.....#####............##...###.###################..........',
  '......###.............#########.###############.#...........',
  '.......##............##########..####.#######...............',
  '........###..........###########..###..####.................',
  '..........##.........############..##...###.#...............',
  '..........#####.......###########.......##.###..............',
  '..........#######........#######.........###..##............',
  '..........########.......######............#...##...........',
  '...........######........######................####.........',
  '...........#####.........#####.#.............#######........',
  '...........####...........####.#............########........',
  '...........###............###................######.........',
  '...........##..............#....................##....#.....',
  '...........##..........................................#....',
  '............#...............................................',
];
function karta(P, x, y) {
  const w = 68, h = 31;
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => (Y <= y + 1 || Y >= y + h - 2 ? (Y === y || Y === y + h - 2 ? 0x9a6a3a : 0x5e3a20) : (X - x) % 17 === 16 || (Y - y) % 9 === 8 ? 0x86bcdc : 0x9ccce6));
  VARLD.forEach((r, j) => [...r].slice(0, 62).forEach((ch, i) => { if (ch === '#') P.px(x + 4 + i, y + 5 + j, i < 20 ? (j < 8 ? 0x8cc26a : 0xf0c860) : i < 34 && j > 5 ? 0xe8a05a : i > 43 && j > 12 ? 0xd88ab8 : i < 33 ? 0xc89ae0 : 0x74b484); }));
  P.vl(x + 3, y - 4, 4, 0x8a7a68); P.vl(x + w - 4, y - 4, 4, 0x8a7a68); P.darken(x + 1, y + h, w, 1, 0.8);
}
// den låga bokhyllan med färgglada ryggar, en jordglob och ett pyssellåda
function hylla(P, x, w, sak) {
  const y = GOLV - 22, b = GOLV + 3, C = [0xd04848, 0x3a7bd5, 0x46a35a, 0xf0b429, 0x8e5bd1, 0xe07a2e, 0x2aa39a];
  golvskugga(P, x + 1, x + w + 1, b, 0.66);
  fyll(P, x, y, x + w - 1, b - 1, (X, Y) => (Y === y ? BOK[4] : Y === y + 1 ? BOK[3] : X === x ? BOK[3] : X === x + w - 1 || Y === b - 1 ? BOK[0] : Y === y + 12 ? BOK[3] : Y === y + 2 || Y === y + 13 ? 0x3e2818 : 0x5a3c26));
  for (const ry of [y + 3, y + 14]) for (let i = x + 2, n = 0; i < x + w - 5; n++) {
    const bw = 2 + Math.floor(hash(n, ry, x) * 2), bh = 7 + Math.floor(hash(n, ry, x + 1) * 3), c = C[Math.floor(hash(n, ry, x + 2) * C.length)];
    if (hash(n, ry, x + 3) > 0.1) { P.rect(i, ry + 9 - bh, bw, bh, c); P.vl(i, ry + 9 - bh, bh, 0xffffff, 0.28); P.vl(i + bw - 1, ry + 9 - bh, bh, 0x000000, 0.18); }
    i += bw;
  }
  if (sak === 'glob') {
    const cx = x + 12, cy = y - 8;
    for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const r = Math.hypot(i, j); if (r < 6.2) P.px(cx + i, cy + j, hash((i + 9) >> 2, (j + 9) >> 1, 3) > 0.55 ? (i + j < 0 ? 0x8cd070 : 0x4e9040) : i + j < -4 ? 0xa8d8f8 : i + j > 4 ? 0x2a62b0 : 0x4a90e0); }
    P.vl(cx + 7, cy - 4, 8, 0xc0922c); P.px(cx + 6, cy + 5, 0xc0922c); P.rect(cx - 3, cy + 6, 7, 2, 0x8a6418);
  } else {
    P.rect(x + w - 22, y - 7, 16, 7, 0xe07a2e); P.hl(x + w - 22, y - 7, 16, 0xf8a868); P.vl(x + w - 7, y - 6, 6, 0xa8501a); P.rect(x + w - 17, y - 5, 6, 3, VITA[3]);
    for (const [i, c] of [[4, 0xd04848], [7, 0x3a7bd5], [10, 0x46a35a]]) { P.vl(x + i, y - 9, 6, c); P.px(x + i, y - 10, 0xf0d0a0); } P.rect(x + 3, y - 5, 9, 5, 0x86b8ae); P.hl(x + 3, y - 5, 9, 0xb8dcd4);
  }
}
let RUM = null;
export function klassrum() {
  if (RUM) return RUM;
  const P = new Pix(FW, FH);
  // väggen, taklisten, bröstpanelen (pärlspont med period 8) och golvlisten
  fyll(P, 0, 0, FW - 1, GOLV - 1, (X, Y) => {
    if (Y < 3) return [0x8a7a60, VAGG[3], VAGG[1]][Y];
    if (Y < 58) return Y === 3 ? VAGG[1] : (X % 32) === 31 ? VAGG[2] : VAGG[3];
    if (Y === 58) return PANEL[3];
    if (Y === 59) return PANEL[0];
    if (Y > GOLV - 4) return Y === GOLV - 3 ? VITA[3] : Y === GOLV - 1 ? VITA[0] : VITA[2];
    const k = X % 8; return k === 7 ? PANEL[0] : k === 0 ? PANEL[3] : PANEL[2];
  });
  // golvet: breda furuplankor på längden, skarvar i förband
  fyll(P, 0, GOLV, FW - 1, KAT - 1, (X, Y) => {
    const r = Math.floor((Y - GOLV) / 8), ry = (Y - GOLV) % 8, rx = (X + r * 28) % 64;
    if (ry === 7 || rx === 63) return PLANK[1];
    if (ry === 0) return PLANK[4];
    if (rx === 0) return PLANK[4];
    return (ry === 3 || ry === 5) && (rx * 5 + r * 11 + ry) % 37 < 9 ? PLANK[2] : (r * 5 + Math.floor((X + r * 28) / 64)) % 3 === 0 ? PLANK[2] : PLANK[3];
  });
  for (let i = 0; i < 4; i++) P.darken(0, GOLV + i, FW, 1, 0.7 + i * 0.08);
  // solljuset från fönstren: sneda rutor på golvet
  for (const fx of [22, 322]) for (let y = GOLV + 6; y < GOLV + 42; y++) { const k = Math.floor((y - GOLV) * 0.6); if ((y - GOLV - 6) % 18 === 17) continue; for (let i = 0; i < 40; i++) if (i !== 19 && i !== 20) P.px(fx + i + k, y, 0xfff2c4, 0.26); }
  fonster(P, 22, 14, 40, 32); fonster(P, 322, 14, 40, 32);
  teckningar(P, 76, 18);
  // krittavlan med dagens lektion
  fyll(P, 158, 5, 222, 53, (X, Y) => (X === 158 || Y === 5 ? BOK[4] : X === 222 || Y === 53 ? BOK[0] : X === 159 || Y === 6 || X === 221 || Y === 52 ? BOK[2] : Y < 8 || X === 160 ? 0x173e34 : (X * 3 + Y * 7) % 41 < 3 ? 0x2c6654 : 0x24584a));
  P.darken(160, 54, 64, 1, 0.8);
  text(P, BIG, 'ABC', 166, 13, 0xf4f1e4); text(P, BIG, '1+2=3', 188, 13, 0xffe08a);
  P.hl(166, 25, 50, 0x8ab0a0);
  for (const [x, y, c] of [[172, 34, 0xf0a0b8], [190, 34, 0x9ad0f0], [208, 34, 0xf6dc78]]) for (let a = 0; a < 24; a++) P.px(x + Math.round(Math.cos(a / 24 * 6.283) * (x === 190 ? 6 : 5)), y + Math.round(Math.sin(a / 24 * 6.283) * 5), c);
  P.rect(166, 54, 48, 2, BOK[3]); P.hl(166, 56, 48, BOK[0]); P.hl(172, 53, 6, 0xffffff); P.hl(182, 53, 5, 0xf0a0b8); P.rect(200, 51, 9, 3, 0x4a4452); P.hl(200, 51, 9, 0x7d7689);
  karta(P, 238, 16);
  hylla(P, 74, 62, 'pennor'); hylla(P, 244, 58, 'glob');
  // den runda mattan i mitten under första raden
  for (let y = 118; y < 163; y++) for (let x = 100; x < 341; x++) {
    const r = Math.hypot((x + 0.5 - 220) / 120, (y + 0.5 - 140) / 22);
    if (r < 1) P.px(x, y, r > 0.95 ? 0x2e6460 : r > 0.88 ? 0xf0dca8 : r > 0.7 ? 0x4e928a : r > 0.65 ? 0xf0dca8 : 0x5ea49a);
  }
  // papperskorgen vid katedern
  markskugga(P, 84, 156, 9, 3);
  fyll(P, 78, 142, 89, 155, (X, Y) => (Y === 142 ? 0xa8d8f8 : Y === 143 ? 0x14305e : (X + Y) % 3 === 0 ? 0x2a62b0 : X < 81 ? 0x6aa4ea : 0x3a7bd5));
  P.rect(80, 140, 4, 3, VITA[3]); P.rect(84, 139, 4, 4, VITA[2]);
  // stjärntavlan på ett staffli till vänster: blå filt i träram (stjärnorna ritas av scenen – de är sparade)
  markskugga(P, 34, 116, 30, 3, 0.7);
  for (const [x0, x1] of [[14, 9], [54, 59]]) for (let y = 104; y < 117; y++) { const x = Math.round(x0 + (x1 - x0) * (y - 104) / 12); P.px(x, y, BOK[3]); P.px(x + 1, y, BOK[2]); P.px(x + 2, y, BOK[0]); }
  fyll(P, 3, 57, 63, 105, (X, Y) => (X === 3 || Y === 57 ? BOK[4] : X === 63 || Y === 105 ? BOK[0] : X < 6 || Y < 60 || X > 60 || Y > 102 ? BOK[2] : Y === 60 || X === 6 ? TAVLA[0] : TAVLA[1]));
  P.darken(4, 106, 61, 1, 0.76);
  for (let i = 0; i < 20; i++) { const q = STJARNPLATS(i); litenStjarna(P, q.x, q.y, true); }
  // katedern: skivan i mörkare trä med ljus framkant
  P.darken(0, KAT - 3, FW, 1, 0.84); P.darken(0, KAT - 2, FW, 1, 0.74); P.darken(0, KAT - 1, FW, 1, 0.64);
  fyll(P, 0, KAT, FW - 1, FH - 1, (X, Y) => {
    if (Y === KAT) return KATED[4]; if (Y === KAT + 1) return KATED[3];
    const r = Math.floor((Y - KAT) / 14), ry = (Y - KAT) % 14, rx = (X + r * 40) % 96;
    return ry === 13 || rx === 95 ? KATED[0] : (ry === 4 || ry === 9) && (rx * 3 + r * 17) % 48 < 22 ? KATED[1] : KATED[2];
  });
  RUM = P.flush();
  return RUM;
}
// äpplet och pennmuggen på katedern
let KSAK = null;
export function katederSaker() {
  if (KSAK) return KSAK;
  const P = new Pix(18, 18);
  markskugga(P, 9, 16, 8, 2);
  for (let y = 0; y < 11; y++) for (let x = 0; x < 13; x++) { const r = Math.hypot((x - 6) / 6.4, (y - 5.5) / 5.6); if (r < 1 && !(y === 0 && x > 4 && x < 8)) P.px(x + 2, y + 6, r > 0.86 ? 0x7a1a22 : x < 5 && y < 5 ? 0xff8a7a : x > 8 || y > 8 ? 0xb8303a : 0xe04848); }
  P.vl(8, 2, 5, 0x5e3a20); P.rect(9, 2, 5, 2, 0x58bc64); P.hl(10, 4, 3, 0x33904a); P.px(4, 8, 0xffffff); P.px(5, 8, 0xffffff);
  KSAK = P.flush();
  return KSAK;
}
