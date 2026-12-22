// HEMMENS BADRUM – alla bostäders badrum (och husvagnens toaskrubb), omritade 2026-12-22 i samma hantverk som
// dockskåpets badrum (js/scenes/dockskap-bad.js, som ritades om i omritningen) och de finare hemmen: platta ytor med
// 3–5 toner, ljuset uppifrån vänster, fogar och kanter i en mörkare ton av grannfärgen och lugna, större plattor.
// Kaklet, golvet, de frostade fönstren, handdukarna, ventilen, taklampan, glashyllan, morgonrocken, handdukstorken
// och golvbrunnen är dockskåpets egna bitar – här placeras de i hemmens badrum, som är smalare (RIGHT), har dörrar
// i bakväggen och egna taklampor (glödlampa, plafond, spotlights, lysrör).
//
// Allt målas in i rummets cachade bakgrund (room.js buildBg). Möblerna, dörrarna, fönstrens lägen, klickytorna och
// gånghindren ändras inte.
import { mix, mul } from '../core/floor-pix.js';
import { BAD_STIL, vaggen, fonstren, handdukar, handdukstork, glashylla, morgonrock, taklampa, ventil, slitet, golvMaler, golvbrunn } from './dockskap-bad.js';
import { glodlampa, sken, kont } from './hem-start.js';

const KROM = [0x5e6470, 0x8a919c, 0xb8bec6, 0xdfe3e8, 0xf6f7f8];
const nOf = (night) => (c) => (night ? mul(c, 0.8) : c);
const over = (x0, x1, a, b) => x0 < b && x1 > a;

// golvet: (x, fy) → färg, fy = raden under väggen
export function badGolv(def) {
  const S = BAD_STIL[def.tiles];
  return S ? golvMaler(S, def.floorA, def.floorB) : null;
}
// kaklet på bakväggen fram till RIGHT
export function badVagg(P, def, RIGHT, night) {
  vaggen(P, BAD_STIL[def.tiles], def, nOf(night), RIGHT);
}
// de frostade fönstren: målad karm, frostat glas i platta band, spröjs och en kaklad fönsterbänk
export function badFonster(P, def, wins, night) {
  fonstren(P, BAD_STIL[def.tiles], { ...def, windows: wins }, nOf(night), !!night, true);
}

// handdukarna flyttas in från en dörr om stången skulle hamna i karmen
const handdukX = (t, doors) => { for (const [a, b] of doors) if (over(t - 11, t + 11, a - 5, b + 5)) return t < (a + b) / 2 ? a - 16 : b + 16; return t; };
// taklampans plats: där taket är fritt från fönster och dörrar
function lampPlats(RIGHT, wins, doors, r = 12) {
  return [Math.round(RIGHT * 0.3), Math.round(RIGHT * 0.45), Math.round(RIGHT * 0.2), 40]
    .find((x) => !wins.some(([a, b]) => over(x - r, x + r, a - 4, b + 4)) && !doors.some(([a, b]) => over(x - r, x + r, a - 6, b + 6))) ?? 40;
}
// infällda spotlights i taket: en kromring med en lins, tända på kvällen (ljuskägla i två platta steg)
function spotlights(P, RIGHT, lit, n, WALL_Y) {
  for (let x = 40; x < RIGHT - 20; x += 64) {
    if (lit) { sken(P, x, 9, 14, 10, 0xfff0c8, 0.2); sken(P, x, WALL_Y + 12, 20, 6, 0xfff3d0, 0.06); }
    P.hl(x - 3, 5, 7, n(KROM[0])); P.hl(x - 3, 6, 7, n(KROM[3])); P.px(x - 3, 6, n(KROM[4])); P.px(x + 3, 6, n(KROM[1]));
    P.hl(x - 2, 7, 5, lit ? 0xfff6d8 : n(0xe8e6de)); P.px(x - 2, 7, n(KROM[2])); P.px(x + 2, 7, n(KROM[2]));
  }
}

// Badrummets fasta saker. o: def (rummets utseende), RIGHT, wins (fönstren som ritas), doors ([x0, x1] i bakväggen),
// lit (tänd på kvällen), night, WALL_Y
export function badDetaljer(P, o) {
  const { def, RIGHT, wins, doors, lit, night, WALL_Y } = o;
  const S = BAD_STIL[def.tiles], n = nOf(night);
  const towels = (def.towels || []).map((t) => handdukX(t, doors));
  // (x 40–72 hålls fri: där hänger spegeln eller badrumsskåpet över handfatet i startmöbleringen)
  const fri = (x0, x1) => x0 >= 6 && x1 <= RIGHT - 6 && !over(x0, x1, 40, 72) && !wins.some(([a, b]) => over(x0, x1, a - 7, b + 7))
    && !towels.some((t) => over(x0, x1, t - 11, t + 11)) && !doors.some(([a, b]) => over(x0, x1, a - 6, b + 6));
  ventil(P, def.wallDk, n);
  const lx = lampPlats(RIGHT, wins, doors);
  if (def.lamp === 'glodlampa') glodlampa(P, lx, 24, lit, !!night, WALL_Y);
  else if (def.lamp === 'spots') spotlights(P, RIGHT, lit, n, WALL_Y);
  else taklampa(P, lx, lit, n);
  for (const t of towels) handdukar(P, t, S, n);
  // handdukstorken längst till höger, morgonrocken till vänster och glashyllan mellan dem – där det är fritt
  const torkX = [RIGHT - 40, RIGHT - 70, RIGHT - 100, 200].find((x) => fri(x - 2, x + 18));
  const hyllaX = [76, 90, 120, 150].find((x) => fri(x, x + 34) && (torkX == null || x + 34 < torkX - 4));
  const rockX = S.rock ? [12, 120, 160, 200, 240].find((x) => fri(x - 5, x + 22) && (torkX == null || x + 22 < torkX - 4) && (hyllaX == null || x - 5 > hyllaX + 36 || x + 22 < hyllaX - 2)) : null;
  if (torkX != null) handdukstork(P, torkX, S, n, def.wallDk);
  if (rockX != null) morgonrock(P, rockX, S.rock, n);
  if (hyllaX != null) glashylla(P, hyllaX, 58, n);
  if (S.sliten) slitet(P, def, n, RIGHT);
  golvbrunn(P, Math.round(RIGHT * 0.46), WALL_Y + 88, n);
}

// Husvagnens toaskrubb (plastväggarna målas av husvagnen, js/scenes/hem-start.js): lysröret, takluckan,
// toapappret på väggen och en handduksstång.
export function toaDetaljer(P, o) {
  const { def, RIGHT, doors, lit, night, WALL_Y } = o;
  const n = nOf(night);
  const lx = Math.round(RIGHT / 2) - 18;
  if (lit) { sken(P, lx + 11, 12, 30, 12, 0xf0f8ff, 0.18); sken(P, lx + 11, WALL_Y + 14, 34, 9, 0xf0f8ff, 0.07); }
  P.rect(lx, 6, 22, 4, n(0xd8d4c8)); P.hl(lx, 6, 22, n(0xeeeae0)); P.hl(lx, 9, 22, n(0x9a968a)); P.hl(lx + 1, 8, 20, lit ? 0xfffbe8 : n(0xf4f0e4));
  P.px(lx - 1, 7, kont(0xd8d4c8)); P.px(lx + 22, 7, kont(0xd8d4c8));
  // takluckan
  const vx = Math.round(RIGHT / 2) + 10, K = KROM.map(n);
  P.rect(vx, 6, 14, 4, K[2]); P.hl(vx, 6, 14, K[4]); P.hl(vx, 9, 14, K[0]); P.vl(vx + 13, 6, 4, K[1]);
  for (let x = vx + 2; x < vx + 13; x += 3) { P.px(x, 7, K[0]); P.px(x, 8, K[1]); }
  // toapappret på en hållare
  const PA = [n(0xc8c0ac), n(0xe4dccc), n(0xf6f0e2), n(0xfffaf0)];
  P.rect(26, 65, 7, 2, K[2]); P.hl(26, 65, 7, K[4]); P.px(32, 66, K[0]);
  P.rect(27, 67, 5, 5, PA[2]); P.vl(27, 67, 5, PA[3]); P.vl(31, 67, 5, PA[0]); P.vl(29, 72, 3, PA[2]); P.px(29, 74, PA[1]);
  P.darken(32, 67, 1, 6, 0.82); P.darken(30, 75, 1, 1, 0.84);
  for (const t of (def.towels || []).map((tt) => handdukX(tt, doors))) handdukar(P, t, { handduk: [0xc9423a, 0xf0e8d8] }, n);
}
