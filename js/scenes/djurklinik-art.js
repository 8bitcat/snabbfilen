// 🩺 DJURKLINIKENS GRAFIK (omritad 2026-12-21, Carl: «gör om allting så det blir fint»). Samma nivå som nya Landet:
// platta ytor med en ramp på 3–5 toner, ljus uppifrån vänster, markskugga under allt som står på golvet och konturer
// i en mörkare ton av grannfärgen. Rummet (vägg, lister, kakel, golv, disken, hyllorna, skåpen) målas EN gång till
// bakgrunden; det som står bland figurerna (britsen med lampan, stolarna, kattburen, vågen, papegojburen,
// vattenautomaten) är cachade småbilder som bara klistras in varje bildruta.
// Alla mått i klinikens koordinater (480 × 216, y växer nedåt). Inga texter här: skyltarnas ord skickas in.
import { Pix, SMALL, BIG, text, textW, mix, mul, hash } from '../core/floor-pix.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { affisch, anslagstavla, eluttag, brandslackare, flaska, burk, hyllplan, vaggklocka, tavla } from '../tassbacken/inne-kit.js';

const { VIT, ZINK, TRA, SAND, BLAP, ROSP, MASS, BLAD, STEN, GULP, RODT, BLA, TERR, FALU } = FARGER;
const STAL = ZINK;
// klinikens egna ramper (mörk → ljus)
const VAGG = [0x9dbab2, 0xbcd6ce, 0xd3e7e1, 0xe5f2ee, 0xf4faf8];   // väggfärgen, ljust mintgrå
const KAK = [0x24604f, 0x34806a, 0x4fa48a, 0x76c0a6, 0xa6dcc6];    // kaklet under listen
const GOLV = [0x84989c, 0xa2b6b8, 0xc2d2d2, 0xd5e2e1, 0xecf4f3];   // plastmattan i plattor
const GUMMI = [0x2a4650, 0x365a66, 0x45707c, 0x5a8894, 0x7ca6b0];  // gummimattan under britsen
const GRN = [0x134a2a, 0x1e6c3e, 0x2a9a5a, 0x48bc74, 0x8ce0a8];    // klinikens gröna
const STOL = [0x1c3466, 0x26478a, 0x3462ac, 0x4f82cc, 0x7aa6e4];   // väntrummets stolar
const GLAS = [0x5f8ea8, 0x8ab6cc, 0xb6d8e6, 0xd6ecf4, 0xf0fafd];
const SKUGGA = 0x1e1620;

// ---------------------------------------------------------------- pennorna
// en kloss: ljus överkant och vänsterkant, mörk underkant och högerkant, kontur i rampens mörkaste ton
function kloss(P, x, y, w, h, pal, kant = true) {
  for (let Y = y; Y < y + h; Y++) for (let X = x; X < x + w; X++) {
    let c = pal[2];
    if (Y === y) c = pal[4]; else if (Y === y + h - 1) c = pal[1]; else if (X === x) c = pal[3]; else if (X === x + w - 1) c = pal[1];
    P.px(X, Y, c);
  }
  if (kant) P.box(x - 1, y - 1, w + 2, h + 2, pal[0]);
}
// platt markskugga (en ton, ingen avtoning)
function skuggEll(P, cx, cy, rx, ry, a = 0.26) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
    if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) P.px(x, y, SKUGGA, a);
}
function morkEll(P, cx, cy, rx, ry, f = 0.82) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
    if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) P.darken(x, y, 1, 1, f);
}
// kastskugga på väggen till höger och under en sak som hänger där
const vaggskugga = (P, x, y, w, h) => { P.darken(x + w, y + 1, 1, h, 0.88); P.darken(x + 1, y + h, w, 1, 0.88); };
// skylt med ramp och text med mörk skuggkant
function skylt(P, lbl, cx, y, pal, fg, big = false) {
  const F = big ? BIG : SMALL, tw = textW(F, lbl), w = tw + 10, x0 = Math.round(cx - w / 2), h = F.h + 6;
  kloss(P, x0, y, w, h, pal);
  vaggskugga(P, x0 - 1, y - 1, w + 2, h + 2);
  text(P, F, lbl, x0 + 5, y + 4, pal[0]);
  text(P, F, lbl, x0 + 5, y + 3, fg);
}
const tass = (P, x, y, c) => { for (const [i, j] of [[1, 0], [3, 0], [0, 1], [4, 1], [2, 2], [1, 3], [2, 3], [3, 3], [1, 4], [2, 4], [3, 4]]) P.px(x + i, y + j, c); };

// ---------------------------------------------------------------- rummet (en gång)
export function paintRoom(P, o) {
  const { W, H, WALL_Y, DOOR, LJUS, SKAP, lampor, ord } = o;
  // --- väggen: platt färg, smala tapetränder och ljuset från lysrören i ett trappsteg
  for (let y = 0; y < WALL_Y; y++) for (let x = 0; x < W; x++) P.px(x, y, x % 12 === 0 && y < 45 ? VAGG[2] : VAGG[3]);
  for (const lx of lampor) for (let y = 6; y < 34; y++) { const hw = Math.round(26 - (y - 6) * 0.8); for (let x = lx - hw; x <= lx + hw; x++) if (x >= 0 && x < W) P.px(x, y, x % 12 === 0 ? VAGG[3] : VAGG[4]); }
  // taklisten
  P.hl(0, 0, W, STAL[2]); P.hl(0, 1, W, VIT[2]); P.hl(0, 2, W, VIT[4]); P.hl(0, 3, W, VIT[3]); P.hl(0, 4, W, VIT[2]); P.hl(0, 5, W, VAGG[1]);
  for (let x = 1; x < W; x += 4) P.px(x, 3, VIT[2]);
  // stollisten och kaklet under den
  P.hl(0, 44, W, VAGG[2]); P.hl(0, 45, W, VIT[4]); P.hl(0, 46, W, VIT[3]); P.hl(0, 47, W, VIT[1]);
  for (let y = 48; y < 66; y++) for (let x = 0; x < W; x++) {
    const tx = x % 10, ty = (y - 48) % 6;
    P.px(x, y, ty === 5 ? KAK[1] : tx === 9 ? KAK[2] : ty === 0 || tx === 0 ? KAK[4] : KAK[3]);
  }
  P.hl(0, 48, W, KAK[1]);   // skuggan under listen
  // golvlisten
  P.hl(0, 66, W, STAL[4]); P.hl(0, 67, W, STAL[3]); P.hl(0, 68, W, STAL[3]); P.hl(0, 69, W, STAL[2]); P.hl(0, 70, W, STAL[2]); P.hl(0, 71, W, STAL[1]);

  // --- golvet: plastmatta i plattor med fas (ljus upptill/vänster, fog nedtill/höger)
  for (let y = WALL_Y; y < H; y++) for (let x = 0; x < W; x++) {
    const ty = (y - WALL_Y) % 12, tx = x % 16, alt = (((x / 16) | 0) + (((y - WALL_Y) / 12) | 0)) & 1;
    P.px(x, y, ty === 11 ? GOLV[1] : tx === 15 ? GOLV[2] : ty === 0 || tx === 0 ? GOLV[4] : alt ? GOLV[3] : 0xe0eae9);
  }
  // lysrörens spegling i golvet: smala ljusa stråk rakt under lamporna
  for (const lx of lampor) for (let y = WALL_Y + 6; y < WALL_Y + 40; y++) { const hw = Math.round(7 - (y - WALL_Y - 6) / 5.5); for (let x = lx - hw; x <= lx + hw; x++) { const ty = (y - WALL_Y) % 12, tx = x % 16; if (ty !== 11 && tx !== 15) P.px(x, y, GOLV[4]); } }
  // tassar i golvet från dörren till britsen, och några skrapmärken
  const tc = mix(KAK[3], GOLV[3], 0.5);
  for (let i = 0; i < 20; i++) {
    const u = i / 19, x = Math.round(36 + u * 220), y = Math.round(90 + Math.max(0, u - 0.45) * 90 + (i & 1 ? 3 : -2));
    if (x > 52 && x < 140 && y > 112) continue;
    tass(P, x, y, tc);
  }
  for (let i = 0; i < 16; i++) { const x = (hash(i, 1, 77) * (W - 10)) | 0, y = WALL_Y + 12 + ((hash(i, 2, 77) * (H - WALL_Y - 18)) | 0); P.hl(x, y, 2 + ((hash(i, 3, 77) * 3) | 0), GOLV[2]); }
  // klinikens tass inlagd i golvet (en rund intarsia) och gummimattan under britsen
  inlagg(P, 252, 194, 30, 14);
  // lekmattan (pusselmatta i skumgummi) med leksaker, och mat- och vattenskålarna
  for (let y = 186; y < 210; y++) for (let x = 14; x < 110; x++) {
    const i = ((x - 14) / 12) | 0, j = ((y - 186) / 12) | 0, tx = (x - 14) % 12, ty = (y - 186) % 12, c = [GULP, BLAP, GRN, ROSP][(i + j * 3) % 4];
    P.px(x, y, ty === 0 || tx === 0 ? c[4] : ty === 11 || tx === 11 ? c[1] : (tx === 5 || tx === 6) && ty === 1 ? c[1] : c[3]);
  }
  P.box(13, 185, 98, 26, TRA[1]); P.darken(14, 211, 97, 1, 0.82);
  P.hl(30, 198, 12, SAND[4]); P.hl(31, 199, 10, SAND[2]); for (const [kx, kc] of [[28, RODT[2]], [42, BLAP[2]]]) { P.rect(kx, 197, 3, 4, kc); P.px(kx, 197, mix(kc, 0xffffff, 0.4)); }   // repleksaken
  P.hl(65, 191, 4, RODT[3]); P.rect(64, 192, 6, 3, RODT[2]); P.hl(65, 195, 4, RODT[1]); P.px(65, 192, 0xffffff); P.darken(65, 196, 5, 1, 0.8);   // bollen
  P.rect(86, 201, 9, 2, 0xf4ecd8); P.px(85, 200, 0xf4ecd8); P.px(85, 203, 0xd8ccb4); P.px(95, 200, 0xf4ecd8); P.px(95, 203, 0xd8ccb4); P.hl(86, 203, 9, 0xd8ccb4);   // tuggbenet
  { const sx = 434, sy = 198; kloss(P, sx, sy, 34, 10, GUMMI); for (const [bx, bc] of [[sx + 4, BLAP], [sx + 19, RODT]]) { P.darken(bx + 1, sy + 7, 11, 1, 0.8); P.hl(bx + 1, sy + 2, 9, bc[4]); P.rect(bx, sy + 3, 11, 3, bc[2]); P.hl(bx + 1, sy + 6, 9, bc[1]); P.hl(bx + 2, sy + 3, 7, bc === BLAP ? GLAS[3] : SAND[2]); P.px(bx + 3, sy + 3, bc === BLAP ? 0xffffff : SAND[4]); } }
  { const mx = 260, my = 110, mw = 72, mh = 28;
    for (let y = my; y < my + mh; y++) for (let x = mx; x < mx + mw; x++) { const e = x === mx || y === my, f = x === mx + mw - 1 || y === my + mh - 1; P.px(x, y, e ? GUMMI[4] : f ? GUMMI[1] : (y - my) % 3 === 0 ? GUMMI[2] : GUMMI[3]); }
    P.box(mx - 1, my - 1, mw + 2, mh + 2, GUMMI[0]); }
  // väggens kontaktskugga på golvet
  [0.7, 0.8, 0.87, 0.93, 0.97].forEach((f, i) => P.darken(0, WALL_Y + i, W, 1, f));

  // --- lysrören i taket
  for (const lx of lampor) { kloss(P, lx - 20, 2, 41, 5, STAL); P.hl(lx - 18, 3, 37, 0xfffbe8); P.hl(lx - 18, 4, 37, 0xfff2c8); P.hl(lx - 18, 5, 37, STAL[3]); }

  // --- dörren UT: stålkarm, glas med utsikt (himmel, ett hus, häck, trottoar) och tryckstänger
  const dx0 = DOOR.x0 - 3, dx1 = DOOR.x1 + 2, dy0 = 16;
  kloss(P, dx0, dy0, dx1 - dx0 + 1, WALL_Y - dy0, STAL);
  for (let y = dy0 + 3; y < WALL_Y; y++) for (let x = DOOR.x0; x < DOOR.x1; x++) {
    let c;
    if (y < 34) c = (y - 24) ** 2 / 4 + (x - 22) ** 2 / 16 < 4 || (y - 26) ** 2 / 3 + (x - 27) ** 2 / 10 < 3 ? VIT[4] : BLAP[4];
    else if (y < 46 && x >= 33 && x < 46) c = y === 34 ? FALU[1] : (x === 37 || x === 38 || x === 41 || x === 42) && y > 37 && y < 42 ? VIT[4] : x === 33 ? FALU[4] : FALU[3];
    else if (y < 40) c = BLAP[4];
    else if (y < 56) c = y < 42 + ((x * 7) % 5 > 2 ? 0 : 2) ? BLAP[4] : y < 44 + (x % 3) ? BLAD[4] : y < 50 ? BLAD[3] : BLAD[2];
    else c = (x + 2 * y) % 9 === 0 || y === 60 ? STEN[2] : STEN[3];
    P.px(x, y, mix(c, 0xe8f6fb, 0.28));
  }
  for (const s of [DOOR.x0 + 3, DOOR.x0 + 19]) for (let k = 0; k < 14; k++) { P.px(s + (k >> 1), dy0 + 6 + k, 0xffffff, 0.45); P.px(s + 1 + (k >> 1), dy0 + 6 + k, 0xffffff, 0.45); }
  P.vl(DOOR.x0 + 15, dy0 + 3, WALL_Y - dy0 - 3, STAL[1]); P.vl(DOOR.x0 + 16, dy0 + 3, WALL_Y - dy0 - 3, STAL[3]); P.vl(DOOR.x0 + 17, dy0 + 3, WALL_Y - dy0 - 3, STAL[2]);
  for (const [bx, bw] of [[DOOR.x0 + 2, 11], [DOOR.x0 + 19, 11]]) { P.hl(bx, 58, bw, STAL[4]); P.hl(bx, 59, bw, STAL[1]); P.px(bx, 60, STAL[1]); P.px(bx + bw - 1, 60, STAL[1]); }
  tass(P, DOOR.x0 + 24, 24, mix(GRN[3], 0xffffff, 0.2));
  P.rect(DOOR.x0 + 5, 43, 22, 11, STAL[1]); P.rect(DOOR.x0 + 6, 44, 20, 9, 0x1d2b1f); text(P, SMALL, ord.ut, DOOR.x0 + 12, 46, 0x6fe08a);
  P.hl(dx0, WALL_Y, dx1 - dx0 + 1, STAL[3]); P.hl(dx0, WALL_Y + 1, dx1 - dx0 + 1, STAL[1]);   // tröskeln

  // --- affischer, skyltar och korset
  affisch(P, 54, 8, 18, 26, 'vaccin'); vaggskugga(P, 54, 8, 18, 26);
  affisch(P, 116, 8, 18, 26, 'mat'); vaggskugga(P, 116, 8, 18, 26);
  skylt(P, ord.klinik, 196, 8, GRN, 0xffffff, true);
  skylt(P, ord.vantrum, 96, 24, STOL, 0xffffff);
  // ljuslådan med korset
  kloss(P, 250, 7, 17, 17, VIT); vaggskugga(P, 249, 6, 19, 19);
  kloss(P, 256, 9, 5, 13, GRN, false); kloss(P, 252, 13, 13, 5, GRN, false); P.rect(256, 14, 5, 3, GRN[2]);
  for (const [i, j] of [[0, 1], [1, 1], [0, 2], [1, 2], [-1, 0], [2, 0], [-1, -2], [2, -2]]) P.px(257 + i, 16 + j, 0xffffff);
  // väggklockan och brandsläckaren
  vaggklocka(P, 212, 32, 6); P.darken(219, 28, 1, 9, 0.88);
  brandslackare(P, 238, 56); P.darken(242, 47, 1, 10, 0.88);
  eluttag(P, 130, 62); eluttag(P, 344, 62);

  // --- hyllorna vid britsen: flaskor, burkar, foderpåsar, bandage och handdukar
  tavla(P, 274, 6, 18, 15, 'tass', 0xd8ecf8, VIT); vaggskugga(P, 274, 6, 18, 15);
  for (const hy of [32, 43]) { hyllplan(P, 246, hy, 48, VIT); for (const kx of [250, 289]) { P.px(kx, hy + 3, STAL[2]); P.px(kx, hy + 4, STAL[1]); } P.darken(246, hy + 3, 48, 1, 0.86); }
  for (let i = 0; i < 4; i++) flaska(P, 249 + i * 6, 32, [0xa8603a, 0x62c8a0, 0x6ab4f0, 0xf4f1ea][i], 8 + (i % 2));
  for (let i = 0; i < 3; i++) burk(P, 275 + i * 6, 32, [0xf4f1ea, 0xe0a030, 0x8ad8ff][i], 6 - (i % 2));
  for (let i = 0; i < 3; i++) {   // foderpåsar med tass
    const px = 248 + i * 8, c = [RODT, GULP, BLAP][i];
    kloss(P, px, 35, 6, 8, c, false); P.hl(px, 34, 6, c[1]); P.px(px + 2, 38, 0xffffff); P.px(px + 3, 38, 0xffffff); P.px(px + 2, 40, 0xffffff); P.px(px + 4, 39, 0xffffff); P.px(px + 1, 39, 0xffffff);
  }
  for (let i = 0; i < 2; i++) { const bx = 273 + i * 5; P.rect(bx, 39, 4, 4, VIT[3]); P.hl(bx, 39, 4, VIT[4]); P.px(bx + 3, 41, VIT[1]); P.px(bx + 1, 41, VIT[2]); }
  for (let i = 0; i < 3; i++) { const c = [ROSP, BLAP, GRN][i]; P.rect(283, 41 - i * 2, 9, 2, c[3]); P.hl(283, 41 - i * 2, 9, c[4]); P.px(291, 42 - i * 2, c[1]); }

  // --- anslagstavlan och ljusskåpet med röntgenbilden av en hund
  anslagstavla(P, 298, 8, 44, 32, 3); vaggskugga(P, 298, 8, 44, 32);
  kloss(P, LJUS.x - 2, LJUS.y - 2, 48, 34, STAL); vaggskugga(P, LJUS.x - 3, LJUS.y - 3, 50, 36);
  P.rect(LJUS.x, LJUS.y, 44, 30, 0x24406a); P.rect(LJUS.x + 2, LJUS.y + 2, 40, 26, 0x2e5488); P.rect(LJUS.x + 6, LJUS.y + 5, 32, 20, 0x3664a0);
  const BEN = ['............', '..#.....##..', '.###...####.', '#############', '.###########.', '..#..#..#..#.', '..#..#..#..#.', '.##.##.##.##.'];
  BEN.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') { P.px(LJUS.x + 8 + i * 2, LJUS.y + 6 + j * 2, 0xe8f0ff); P.px(LJUS.x + 9 + i * 2, LJUS.y + 6 + j * 2, 0xb8cef0); P.px(LJUS.x + 8 + i * 2, LJUS.y + 7 + j * 2, 0xb8cef0); } });
  for (const cx of [LJUS.x + 10, LJUS.x + 32]) { P.rect(cx, LJUS.y - 1, 3, 2, STAL[4]); P.px(cx + 1, LJUS.y + 1, STAL[1]); }
  P.rect(LJUS.x + 40, LJUS.y + 34, 3, 4, VIT[3]); P.px(LJUS.x + 41, LJUS.y + 35, GRN[3]);   // strömbrytaren

  // --- medicinskåpet: glasskåp på väggen, pappershållaren och bänkskåpet med diskhon
  kloss(P, SKAP.x0, 8, SKAP.x1 - SKAP.x0, 32, VIT); vaggskugga(P, SKAP.x0 - 1, 7, SKAP.x1 - SKAP.x0 + 2, 34);
  P.hl(SKAP.x0 - 2, 6, SKAP.x1 - SKAP.x0 + 4, VIT[4]); P.hl(SKAP.x0 - 2, 7, SKAP.x1 - SKAP.x0 + 4, VIT[1]);
  const mid = (SKAP.x0 + SKAP.x1) >> 1;
  for (const [gx0, gx1] of [[SKAP.x0 + 3, mid - 1], [mid + 2, SKAP.x1 - 3]]) {
    P.rect(gx0, 11, gx1 - gx0, 26, GLAS[3]);
    for (const sy of [20, 29]) { P.hl(gx0, sy, gx1 - gx0, VIT[4]); P.hl(gx0, sy + 1, gx1 - gx0, VIT[1]); }
    P.box(gx0 - 1, 10, gx1 - gx0 + 2, 28, VIT[1]);
  }
  const fl = [0xd8343c, 0x3a7bd5, 0xf0b429, 0x46a35a, 0xa87ae8, 0xf4f1ea, 0xe07a30];
  for (let i = 0; i < 4; i++) flaska(P, SKAP.x0 + 5 + i * 6, 20, fl[i], 7 + (i % 2));
  for (let i = 0; i < 4; i++) flaska(P, mid + 4 + i * 6, 20, fl[(i + 3) % 7], 6 + ((i + 1) % 2) * 2);
  for (let i = 0; i < 3; i++) { const bx = SKAP.x0 + 5 + i * 9; kloss(P, bx, 24, 7, 5, [VIT, BLAP, GULP][i], false); P.hl(bx + 1, 26, 5, [RODT[2], VIT[4], VIT[4]][i]); }
  for (let i = 0; i < 5; i++) burk(P, mid + 4 + i * 5, 29, [0xf4f1ea, 0xd8ecf8, 0xf4f1ea, 0xf8e4a0, 0xf4f1ea][i], 4, [RODT[2], BLA[3], GRN[2], RODT[2], BLA[3]][i]);
  for (const [gx0, gx1] of [[SKAP.x0 + 3, mid - 1], [mid + 2, SKAP.x1 - 3]]) for (let k = 0; k < 10; k++) { P.px(gx0 + 3 + k, 12 + k * 2, 0xffffff, 0.5); P.px(gx0 + 4 + k, 12 + k * 2, 0xffffff, 0.5); P.px(gx0 + 4 + k, 13 + k * 2, 0xffffff, 0.3); }
  P.rect(mid - 3, 21, 1, 5, STAL[1]); P.rect(mid + 4, 21, 1, 5, STAL[1]);
  P.vl(mid, 9, 30, VIT[1]); P.vl(mid + 1, 9, 30, VIT[4]);
  kloss(P, SKAP.x0 + 4, 41, 11, 8, VIT); P.hl(SKAP.x0 + 6, 47, 7, STAL[1]); P.rect(SKAP.x0 + 7, 48, 5, 4, VIT[4]); P.px(SKAP.x0 + 11, 51, VIT[2]);   // pappershållaren
  kloss(P, SKAP.x1 - 9, 40, 5, 8, BLAP); P.rect(SKAP.x1 - 8, 38, 3, 2, STAL[2]);   // tvålen
  // bänkskåpet (står på golvet, fötterna vid y 79)
  const bx0 = SKAP.x0 - 2, bx1 = SKAP.x1 + 2, bw = bx1 - bx0 + 1;
  P.darken(bx0 + 2, 79, bw, 2, 0.78);
  for (let y = 58; y < 77; y++) for (let x = bx0; x <= bx1; x++) P.px(x, y, VIT[3]);
  P.vl(bx0, 58, 19, VIT[4]); P.vl(bx1, 58, 19, VIT[1]);
  const cx1 = bx0 + 22, cx2 = bx0 + 46;
  for (const lx of [cx1, cx2]) { P.vl(lx, 58, 19, VIT[1]); P.vl(lx + 1, 58, 19, VIT[4]); }
  for (const ly of [64, 70]) { P.hl(bx0 + 1, ly, cx1 - bx0 - 1, VIT[1]); P.hl(bx0 + 1, ly + 1, cx1 - bx0 - 1, VIT[4]); }
  for (const ly of [60, 66, 72]) { P.hl(bx0 + 8, ly, 7, STAL[1]); P.hl(bx0 + 8, ly + 1, 7, STAL[3]); }
  P.vl(cx2 - 4, 62, 6, STAL[1]); P.vl(cx2 + 5, 62, 6, STAL[1]); P.vl(cx2 - 3, 62, 6, STAL[3]); P.vl(cx2 + 6, 62, 6, STAL[3]);
  P.hl(bx0, 77, bw, STAL[1]); P.hl(bx0, 78, bw, STAL[0]);
  P.box(bx0 - 1, 54, bw + 2, 26, VIT[0]);
  // bänkskivan i stål med diskho och kran, en ask handskar och en burk bomull
  P.hl(bx0 - 1, 54, bw + 2, STAL[4]); P.hl(bx0 - 1, 55, bw + 2, STAL[3]); P.hl(bx0 - 1, 56, bw + 2, STAL[2]); P.hl(bx0 - 1, 57, bw + 2, STAL[1]);
  P.rect(bx1 - 24, 55, 18, 2, STAL[1]); P.hl(bx1 - 24, 55, 18, STAL[0]); P.px(bx1 - 15, 56, STAL[0]);
  P.vl(bx1 - 15, 47, 8, STAL[2]); P.vl(bx1 - 14, 47, 8, STAL[3]); P.hl(bx1 - 19, 46, 6, STAL[3]); P.hl(bx1 - 19, 47, 2, STAL[2]); P.px(bx1 - 12, 51, BLA[3]); P.px(bx1 - 12, 52, RODT[3]);
  kloss(P, bx0 + 4, 49, 10, 5, BLAP); P.hl(bx0 + 7, 49, 4, 0xffffff);
  P.rect(bx0 + 17, 48, 6, 6, GLAS[3]); P.hl(bx0 + 17, 47, 6, BLA[3]); P.rect(bx0 + 18, 50, 4, 3, 0xfaf8f2); P.vl(bx0 + 22, 48, 6, GLAS[1]);

  // --- disken (mottagningen) med datorn, broschyrer, ringklockan, pennor, godisburken och en växt
  disk(P, 164, 234, 54);

  // --- golvsakerna: dörrmattan, väntrumsmattan, sidobordet med tidningar och kattsängen i hörnet
  { const mx = DOOR.x0 - 4, mw = DOOR.x1 - DOOR.x0 + 8; kloss(P, mx, 77, mw, 9, [0x2e3e48, 0x3e5462, 0x4e6878, 0x5e7a8a, 0x7896a6]); for (let y = 79; y < 84; y += 2) P.hl(mx + 2, y, mw - 4, 0x3e5462); tass(P, mx + (mw >> 1) - 2, 79, GULP[3]); }
  matta(P, 56, 116, 76, 30);
  sidobord(P, 126, 108);
  kattsang(P, 443, 139);
  // leksaker vid sängen
  P.darken(417, 150, 6, 1, 0.8); P.hl(418, 146, 3, RODT[3]); P.rect(417, 147, 5, 2, RODT[2]); P.hl(418, 149, 3, RODT[1]); P.px(418, 147, 0xffffff); P.px(421, 148, RODT[1]);
  P.darken(404, 158, 8, 1, 0.82); P.rect(405, 155, 6, 3, 0x9a9aa4); P.hl(405, 155, 6, 0xb8b8c4); P.px(411, 156, 0xf0a0b0); P.px(406, 156, 0x2a2430); for (let k = 0; k < 5; k++) P.px(404 - k, 157 + (k & 1), 0x7a7a84);
}

function disk(P, x0, x1, top) {
  const w = x1 - x0 + 1, bot = 77;
  P.darken(x0 + 2, bot + 1, w + 1, 2, 0.78);
  // fronten: ljust trä i paneler
  for (let y = top + 4; y < bot - 1; y++) for (let x = x0; x <= x1; x++) { const s = (x - x0) % 8; P.px(x, y, y === top + 4 ? SAND[1] : s === 0 ? SAND[4] : s === 7 ? SAND[2] : SAND[3]); }
  P.hl(x0, bot - 1, w, TRA[1]); P.hl(x0, bot, w, TRA[0]);
  P.vl(x0 - 1, top + 4, bot - top - 3, TRA[1]); P.vl(x1 + 1, top + 4, bot - top - 3, TRA[1]);
  // skivan
  P.hl(x0 - 2, top, w + 4, VIT[4]); P.hl(x0 - 2, top + 1, w + 4, VIT[3]); P.hl(x0 - 2, top + 2, w + 4, VIT[3]); P.hl(x0 - 2, top + 3, w + 4, VIT[1]);
  P.box(x0 - 3, top - 1, w + 6, 6, VIT[0]);
  // klinikens märke mitt på fronten
  const lx = ((x0 + x1) >> 1) - 10; kloss(P, lx, top + 8, 21, 12, VIT);
  P.rect(lx + 9, top + 10, 3, 8, GRN[2]); P.rect(lx + 6, top + 12, 9, 3, GRN[2]); P.px(lx + 9, top + 10, GRN[3]); P.px(lx + 6, top + 12, GRN[3]); P.hl(lx + 12, top + 14, 3, GRN[1]); P.vl(lx + 11, top + 15, 3, GRN[1]);
  // på skivan (fötterna vid top + 2)
  const b = top + 2;
  kloss(P, x0 + 4, b - 13, 16, 11, STAL); P.rect(x0 + 6, b - 11, 12, 1, STAL[3]); P.rect(x0 + 10, b - 2, 4, 2, STAL[1]); P.hl(x0 + 8, b, 8, STAL[1]);   // datorn bakifrån
  P.px(x0 + 17, b - 4, GRN[4]);
  for (let i = 0; i < 3; i++) { const c = [RODT, BLAP, GRN][i]; P.rect(x0 + 24 + i * 2, b - 9 + i, 3, 8 - i, c[3]); P.vl(x0 + 24 + i * 2, b - 9 + i, 8 - i, c[4]); }
  P.hl(x0 + 23, b - 1, 9, GLAS[1]);
  const kx = x0 + 37; P.px(kx + 2, b - 5, MASS[3]); P.hl(kx + 1, b - 4, 3, MASS[3]); P.px(kx + 1, b - 4, MASS[4]); P.hl(kx, b - 3, 5, MASS[2]); P.px(kx, b - 3, MASS[3]); P.hl(kx - 1, b - 2, 7, MASS[1]); P.hl(kx - 1, b - 1, 7, STAL[1]);
  kloss(P, x0 + 47, b - 5, 4, 5, BLAP, false); P.vl(x0 + 47, b - 9, 4, RODT[2]); P.vl(x0 + 49, b - 8, 3, BLA[3]); P.px(x0 + 48, b - 7, GULP[3]); P.px(x0 + 48, b - 6, GULP[3]);
  const jx = x0 + 54; P.rect(jx, b - 10, 8, 10, GLAS[3]); P.vl(jx, b - 10, 10, GLAS[4]); P.vl(jx + 7, b - 10, 10, GLAS[1]); P.rect(jx + 1, b - 5, 6, 4, SAND[4]); P.px(jx + 2, b - 4, SAND[2]); P.px(jx + 5, b - 3, SAND[2]); P.px(jx + 3, b - 2, SAND[2]);
  P.rect(jx - 1, b - 12, 10, 2, RODT[2]); P.hl(jx - 1, b - 12, 10, RODT[3]); P.hl(jx, b, 8, GLAS[0]);
  PENNOR.kruka(P, x0 + 65, b, 0xf06aa0);
}

function matta(P, x, y, w, h) {
  // väntrumsmattan: senapsgul med terrakottakant och ljusa tassar
  for (let Y = y; Y < y + h; Y++) for (let X = x; X < x + w; X++) {
    const e = X === x || X === x + w - 1 || Y === y || Y === y + h - 1, e2 = X === x + 2 || X === x + w - 3 || Y === y + 2 || Y === y + h - 3;
    const inne = X > x + 2 && X < x + w - 3 && Y > y + 2 && Y < y + h - 3;
    P.px(X, Y, e ? TERR[1] : e2 ? TERR[2] : !inne ? GULP[3] : Y === y + 3 ? GULP[1] : GULP[2]);
  }
  for (let ty = y + 7; ty < y + h - 8; ty += 10) for (let tx = x + 8 + (((ty - y) / 10) & 1) * 8; tx < x + w - 10; tx += 16) tass(P, tx, ty, GULP[3]);
  for (let Y = y + 1; Y < y + h - 1; Y += 2) { P.px(x - 1, Y, VIT[3]); P.px(x + w, Y, VIT[3]); }
}
function inlagg(P, cx, cy, rx, ry) {
  for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
    const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (d > 1) continue;
    P.px(x, y, d > 0.9 ? KAK[1] : d > 0.8 ? (y < cy ? KAK[4] : KAK[3]) : d > 0.74 ? KAK[1] : GOLV[4]);
  }
  // en stor tass i mitten
  const tp = (x, y, rx, ry, c) => { for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) if ((i / (rx + 0.5)) ** 2 + (j / (ry + 0.5)) ** 2 <= 1) P.px(x + i, y + j, c); };
  tp(cx, cy + 3, 6, 4, KAK[2]); tp(cx, cy + 2, 5, 3, KAK[3]);
  for (const [dx, dy] of [[-9, -2], [-4, -6], [4, -6], [9, -2]]) { tp(cx + dx, cy + dy, 2, 2, KAK[2]); P.px(cx + dx - 1, cy + dy - 1, KAK[4]); }
}
function sidobord(P, x, y) {
  morkEll(P, x + 8, y, 11, 2, 0.8);
  for (const lx of [x + 1, x + 14]) { P.vl(lx, y - 8, 8, STAL[3]); P.vl(lx + 1, y - 8, 8, STAL[1]); }
  P.hl(x + 2, y - 3, 13, STAL[2]);
  kloss(P, x - 1, y - 11, 19, 3, VIT);
  P.rect(x + 2, y - 13, 7, 2, RODT[2]); P.hl(x + 2, y - 13, 7, RODT[3]); P.hl(x + 3, y - 12, 4, 0xffffff);
  P.rect(x + 7, y - 14, 7, 2, BLA[2]); P.hl(x + 7, y - 14, 7, BLA[3]); P.px(x + 8, y - 13, GULP[4]);
}
function kattsang(P, cx, cy) {
  const rx = 17, ry = 10;
  morkEll(P, cx + 1, cy + 3, rx + 1, ry - 1, 0.8);
  for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
    const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (d > 1) continue;
    let c;
    if (d > 0.66) c = d > 0.93 ? ROSP[0] : y < cy - 3 ? (x < cx ? ROSP[4] : ROSP[3]) : y > cy + 3 ? ROSP[1] : ROSP[2];
    else c = d > 0.58 ? ROSP[1] : (x * 3 + y * 5) % 23 === 0 ? ROSP[4] : ROSP[3];
    P.px(x, y, c);
  }
}

// ---------------------------------------------------------------- småbilderna (cachade, origo = foten)
const CACHE = new Map();
function bild(key, w, h, ax, ay, fn) { if (CACHE.has(key)) return CACHE.get(key); const P = new Pix(w, h, -ax, -ay); fn(P); const s = { img: P.flush(), ax, ay }; CACHE.set(key, s); return s; }
const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);

// undersökningsbordet: stålskiva med gummimatta och pappersrulle, hydraulpelare och fotplatta (ytan vid y −20)
export function ritaBrits(ctx, x, y) {
  put(ctx, bild('brits', 60, 34, 30, 30, (P) => {
    skuggEll(P, 1, -1, 27, 3.5);
    P.hl(-11, -4, 23, STAL[4]); P.hl(-12, -3, 25, STAL[3]); P.hl(-12, -2, 25, STAL[2]); P.hl(-12, -1, 25, STAL[1]); P.box(-13, -5, 27, 6, STAL[0]);
    for (let Y = -17; Y < -5; Y++) for (let X = -3; X <= 3; X++) P.px(X, Y, X === -3 ? STAL[4] : X === -2 ? STAL[3] : X === 3 ? STAL[1] : (Y + 17) % 4 === 3 ? STAL[1] : STAL[2]);
    P.vl(-4, -17, 12, STAL[0]); P.vl(4, -17, 12, STAL[0]);
    P.rect(6, -4, 5, 2, STAL[1]); P.hl(6, -4, 5, STAL[3]);   // fotpedalen
    for (let Y = -25; Y <= -17; Y++) for (let X = -24; X <= 23; X++) {
      if ((Y === -25 || Y === -17) && (X === -24 || X === 23)) continue;
      P.px(X, Y, Y === -25 ? STAL[4] : Y <= -20 ? STAL[3] : Y === -19 ? STAL[2] : Y === -18 ? STAL[1] : STAL[0]);
    }
    for (let Y = -24; Y <= -21; Y++) for (let X = -21; X <= 13; X++) P.px(X, Y, Y === -24 ? BLAP[4] : Y === -21 ? BLAP[2] : X === -21 ? BLAP[4] : X === 13 ? BLAP[1] : BLAP[3]);
    kloss(P, 16, -27, 6, 6, VIT); P.px(21, -24, VIT[1]); P.hl(15, -21, 1, VIT[3]);   // pappersrullen
    P.vl(-25, -24, 7, STAL[0]); P.vl(24, -24, 7, STAL[0]); P.hl(-23, -26, 46, STAL[0]);
  }), x, y);
}
// undersökningslampan: hjulfot, stång och en arm med lampkupan över bordet
export function ritaLampa(ctx, x, y) {
  put(ctx, bild('lampa', 40, 64, 32, 60, (P) => {
    skuggEll(P, 0, -1, 9, 2);
    P.hl(-7, -2, 15, STAL[3]); P.hl(-7, -1, 15, STAL[1]); for (const wx of [-7, 0, 7]) P.px(wx, 0, STAL[0]);
    for (let Y = -50; Y < -2; Y++) { P.px(-1, Y, STAL[4]); P.px(0, Y, STAL[2]); P.px(1, Y, STAL[0]); }
    P.rect(-2, -30, 5, 3, STAL[3]); P.hl(-2, -30, 5, STAL[4]); P.hl(-2, -28, 5, STAL[1]);
    P.line(0, -51, -10, -56, STAL[3]); P.line(0, -50, -10, -55, STAL[1]);
    P.line(-10, -56, -18, -53, STAL[3]); P.line(-10, -55, -18, -52, STAL[1]);
    P.hl(-23, -54, 7, STAL[3]); P.px(-23, -54, STAL[4]); P.hl(-25, -53, 11, STAL[3]); P.hl(-25, -53, 3, STAL[4]); P.hl(-26, -52, 13, STAL[2]); P.hl(-26, -51, 13, STAL[1]);
    P.hl(-24, -50, 9, 0xfff6c8); P.hl(-23, -49, 7, 0xffe89a); P.px(-26, -51, STAL[0]); P.px(-14, -51, STAL[0]);
  }), x, y);
}
// lampans ljuskägla på bordet (en platt, genomskinlig form)
export function ritaLjuskagla(ctx, hx, hy, y1, w0, w1) {
  ctx.fillStyle = 'rgba(255,244,190,.16)';
  for (let y = hy; y < y1; y++) { const u = (y - hy) / (y1 - hy), w = Math.round(w0 + (w1 - w0) * u); ctx.fillRect(Math.round(hx - w / 2), y, w, 1); }
}
// väntrumsstolarna: tre stoppade stolar på en gemensam balk (origo = balkens vänstra fot)
export function ritaStolar(ctx, x, y) {
  put(ctx, bild('stolar', 72, 24, 2, 21, (P) => {
    P.rect(0, -1, 68, 2, SKUGGA, 0.24);
    for (const lx of [4, 58]) { P.vl(lx, -6, 6, STAL[3]); P.vl(lx + 1, -6, 6, STAL[1]); P.hl(lx - 2, -1, 6, STAL[1]); }
    P.hl(1, -7, 64, STAL[3]); P.hl(1, -6, 64, STAL[1]);
    for (let i = 0; i < 3; i++) {
      const cx = 2 + i * 22;
      kloss(P, cx, -18, 16, 8, STOL); P.hl(cx + 2, -14, 12, STOL[3]);
      kloss(P, cx - 1, -10, 18, 3, STOL); P.hl(cx, -10, 16, STOL[4]);
      P.vl(cx + 7, -7, 1, STOL[0]);
    }
  }), x, y);
}
// kattburen: skal, mörk öppning (katten ritas där) och gallret framför
export function ritaKattburBak(ctx, x, y) {
  put(ctx, bild('kattbur-bak', 24, 20, 2, 16, (P) => {
    P.rect(0, 0, 19, 2, SKUGGA, 0.26);
    kloss(P, 0, -12, 18, 12, VIT); for (let Y = -12; Y < -7; Y++) P.hl(0, Y, 18, Y === -12 ? BLAP[4] : Y === -8 ? BLAP[1] : BLAP[3]);
    P.hl(5, -15, 8, BLAP[1]); P.px(5, -14, BLAP[1]); P.px(12, -14, BLAP[1]); P.hl(6, -15, 6, BLAP[2]);
    P.rect(2, -10, 14, 9, 0x3e3446); P.hl(2, -10, 14, 0x2c2434);
  }), x, y);
}
export function ritaKattburFram(ctx, x, y) {
  put(ctx, bild('kattbur-fram', 24, 20, 2, 16, (P) => {
    for (let k = 2; k < 16; k += 3) { P.vl(k, -10, 9, STAL[3]); P.px(k, -10, STAL[4]); }
    P.box(1, -11, 16, 11, STAL[2]); P.px(16, -6, STAL[1]); P.px(16, -5, STAL[1]);
  }), x, y);
}
// vågen: stålram, räfflad gummimatta och en liten display i framkanten
export function ritaVag(ctx, x, y) {
  put(ctx, bild('vag', 32, 10, 15, 7, (P) => {
    P.rect(-13, 0, 28, 2, SKUGGA, 0.26);
    for (let Y = -6; Y <= -1; Y++) for (let X = -13; X <= 13; X++) {
      const kant = X === -13 || X === 13 || Y === -6;
      P.px(X, Y, Y >= -2 ? (Y === -1 ? STAL[1] : STAL[2]) : kant ? (X === 13 ? STAL[2] : STAL[4]) : (X + 13) % 3 === 0 ? 0x434b56 : 0x5a646e);
    }
    P.box(-14, -7, 29, 8, STAL[0]);
    P.rect(-4, -2, 9, 2, 0x1e3a2a); P.px(-2, -2, 0x7ee07e); P.px(0, -2, 0x7ee07e); P.px(2, -2, 0x7ee07e);
  }), x, y);
}
// papegojans bur: fäste, kupol, mässingsgaller, matskål och bricka (Kakan ritas framför)
export function ritaBur(ctx, x, y) {
  put(ctx, bild('bur', 26, 42, 13, 38, (P) => {
    P.rect(-1, -38, 3, 2, STAL[2]); P.px(-1, -38, STAL[4]);
    for (let Y = -36; Y < -27; Y++) P.px(0, Y, (Y & 1) ? MASS[2] : MASS[3]);
    for (let i = -8; i <= 8; i += 2) { const top = -24 + Math.round(Math.abs(i) / 2.5); for (let Y = top; Y < 0; Y++) P.px(i, Y, i < 0 ? MASS[3] : MASS[2]); }
    for (let i = -8; i <= 8; i++) { P.px(i, -24 + Math.round(Math.abs(i) / 2.5) - 1, i < 0 ? MASS[4] : MASS[3]); }
    P.px(0, -27, MASS[4]); P.px(0, -26, MASS[3]);
    P.hl(-8, -14, 17, MASS[3]); P.hl(-8, -13, 17, MASS[1]);
    P.rect(-6, -7, 3, 2, BLA[3]); P.px(-6, -7, BLA[4]);
    kloss(P, -10, 0, 21, 3, TRA); P.px(-4, 0, GULP[4]); P.px(3, 0, GULP[4]); P.px(6, 1, GULP[3]);
  }), x, y);
}
// vattenautomaten: flaskan i blått glas, kranar, droppbricka och muggar på sidan
export function ritaVattenautomat(ctx, x, y) {
  put(ctx, bild('vatten', 24, 46, 10, 42, (P) => {
    skuggEll(P, 1, 0, 9, 2);
    kloss(P, -5, -26, 11, 26, VIT);
    P.rect(-4, -9, 9, 8, VIT[2]); P.box(-4, -9, 9, 8, VIT[1]); P.hl(-3, -8, 7, VIT[3]);
    P.rect(-3, -20, 2, 3, BLA[2]); P.px(-3, -20, BLA[4]); P.rect(2, -20, 2, 3, RODT[2]); P.px(2, -20, RODT[4]);
    P.hl(-4, -14, 9, STAL[3]); P.hl(-4, -13, 9, STAL[1]);
    for (let Y = -39; Y < -26; Y++) for (let X = -4; X <= 4; X++) {
      if (Y === -39 && (X < -1 || X > 1)) continue;
      if (Y === -38 && (X < -3 || X > 3)) continue;
      P.px(X, Y, Y < -34 ? (X === -4 || X === -3 && Y === -38 ? GLAS[4] : X >= 3 ? GLAS[2] : GLAS[3]) : X === -4 ? BLAP[4] : X >= 3 ? BLAP[2] : BLAP[3]);
    }
    P.hl(-4, -35, 9, BLAP[4]); P.px(-3, -33, 0xffffff); P.px(-3, -32, 0xffffff);
    P.rect(6, -22, 3, 8, VIT[3]); P.vl(8, -22, 8, VIT[1]); P.box(6, -22, 3, 8, VIT[0]); P.rect(6, -14, 3, 2, VIT[4]);
  }), x, y);
}
