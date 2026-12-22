// ☕ KATTCAFÉ KURR INIFRÅN (Carl 2026-10-13: "jättetomt kafé – kan vi lägga till mycket mer saker?"; omritat
// 2026-12-22, Carl: «pixel city hade glömt göra om kattcaféet, det var fortfarande ritat på gamla sättet inomhus»).
// Samma hantverk som de omritade lokalerna i Tassbacken (djurhemmet, kliniken, gymmet, trimsalongen): platta ytor
// med en ramp på 3–5 toner, ljuset uppifrån vänster, markskugga under allt som står på golvet, kastskugga på väggen
// under allt som hänger där och konturer i en mörkare ton av grannfärgen (aldrig svart). Inget brus på ytorna.
// Rummet är 640 px brett och rullar med figuren. Väggen (y < 72): smörgul tapet med kattmönster, taklist, bröstlist
// och pärlspont i honungsek, dörren UT med glasruta och ÖPPET-skylt, kapphyllan, tavelväggen, hyllorna bakom disken,
// krittavlan MENY, KURR i träbokstäver, ADOPTERA-tavlan med polaroider, kattklockan, kattgången med hängmatta och
// tunnel, matskålarna och vattenfontänen, det stora fönstret med gatan utanför, gardiner, makraméampel och
// sughängmatta, bokhyllan och kakelugnen. Taklamporna kastar ljus på tapeten. Golvet: brädor i ek med fogar, ändskarvar,
// ådring och fönstrets glans, trasmattan, den runda mattan, dörrmattan och leksaker. Allt stillastående målas EN gång
// (paintKafeBg); det som rör sig (slingan, elden, klockan) ritas av ritaKafeLiv varje bildruta. Möblerna på golvet
// (klösträdet, disken, borden, soffan, växten, golvlampan, korgarna, fönsterbänken, akvariet, tunneln, tältet,
// hagen, golvskylten, garnnystanet) är cachade småbilder som scenen bara klistrar in, y-sorterade.
import { Pix, SMALL, BIG, text, textW, mix, mul, hash } from '../core/floor-pix.js';
import { FARGER } from './hus.js';
import { $t } from '../core/i18n.js';

const { VIT, MASS, JARN, ZINK, BLAD, ROSP, MINP } = FARGER;

// ---------------------------------------------------------------- paletterna (mörk → ljus)
const TAPET = [0xb08a4c, 0xcfa862, 0xe6c47c, 0xf3d898, 0xfbe8b8];   // smörgul tapet
const EK = [0x4e2c16, 0x74441f, 0x9a6230, 0xb87e44, 0xd49c5e];      // bröstpanel, lister, hyllor
const MORK = [0x2c1a12, 0x45291a, 0x623b24, 0x82522f, 0xa06a3c];    // mörkare trä: disken, ramar, möbelben
const GOLV = [0x5c3820, 0x7c4e2c, 0x9a6638, 0xb27c46, 0xc99456];    // ekgolvet
const PETR = [0x163a3a, 0x205252, 0x2c6a68, 0x408a84, 0x66aca2];    // dörren och skyltarna (petrol)
const SAMT = [0x4e1a2a, 0x72283c, 0x963a50, 0xb45468, 0xd07c88];    // soffans sammet
const LILA = [0x3a2446, 0x58386a, 0x76508c, 0x9670aa, 0xbc9cce];    // klösträdets mattbitar
const SISAL = [0x7a6440, 0x9e8658, 0xbea472, 0xd6c090, 0xecdcb4];
const PLYS = [0x8a7656, 0xac9670, 0xc8b48c, 0xdccaa4, 0xefe2c4];    // plysch på klösträdets fot
const KAK = [0x8a9aa4, 0xb0c0c8, 0xd2dee2, 0xe8f0f2, 0xf8fbfc];     // kakelugnens kakel
const KBLA = [0x1c3466, 0x26478a, 0x3462ac, 0x4f82cc, 0x7aa6e4];    // kaklets blå dekor
const LAMP = [0x7a4a10, 0xa8701a, 0xd49a26, 0xf0c040, 0xfce48a];    // taklampornas emalj
const KORK = [0x8a6440, 0xa87c52, 0xc29466, 0xd6ac7e, 0xe8c69a];
const GLAS = [0x6a9ab4, 0x90bcd0, 0xb4d6e4, 0xd4eaf2, 0xf0fafd];
const VATTEN = [0x2a6a9a, 0x3a84b4, 0x52a0cc, 0x74bce0, 0xa6d8f0];
const TERRA = [0x6a2a14, 0x8e3e20, 0xb4562e, 0xd07446, 0xe89a6a];
const SKUGGA = 0x2a1810;
const KONTUR = 0x2a1a1e;

export const KAFE = {
  W: 640, H: 216, WALL_Y: 72,
  DOOR: { x0: 14, x1: 46 },
  TRAD: { x: 90, y: 122 },                           // klösträdets fot (tre hyllor, två katter)
  DISK: { x: 124, y: 82, w: 86, h: 26 },
  BORD: [{ x: 240, y: 150 }, { x: 338, y: 178 }, { x: 410, y: 146 }, { x: 500, y: 172, rund: true }],
  KORGAR: [{ x: 206, y: 196 }, { x: 476, y: 204 }],
  FONSTER: { x0: 446, x1: 556, y: 104 },             // fönsterbänken (katterna ligger på den)
  GANG: { x0: 362, x1: 440, y: 36 },                 // kattgången högt uppe på väggen (höger om kattklockan)
  SOFFA: { x: 236, y: 100 },
  VAXT: { x: 206, y: 112 }, LAMPA: { x: 312, y: 104 },
  HYLLA: { x0: 566, x1: 602 },                       // bokhyllan (står mot väggen)
  UGN: { x0: 608, x1: 636, y: 112 },                 // kakelugnen i hörnet (foten)
  HAGE: { x0: 548, x1: 626, y0: 184, y1: 212 },      // kattungehagen
  AKVARIUM: { x: 150, y: 200, w: 44 },               // akvariet på skåpet (foten, mitten)
  TUNNEL: { x: 300, y: 208 },                        // tygtunneln på golvet (mitten, foten)
  TALT: { x: 50, y: 164 },                           // katt-tältet (mitten, foten)
  SKALAR: [334, 350, 366, 382],                      // matskålarna längs väggen
  FONTAN: { x: 402, y: 84 },                         // vattenfontänen för katterna
  LAMPOR: [250, 338, 410, 500],                      // taklamporna över borden
  HANGMATTA: { x: 500, y: 56 },                      // sughängmattan i fönstret (en katt)
  SKYLT: { x: 224, y: 116 },                         // golvskylten KATTER ÄR GRATIS
};
const { W, H, WALL_Y, DOOR, DISK, FONSTER, GANG, HYLLA, UGN, HAGE, SKALAR, FONTAN, LAMPOR, HANGMATTA, TRAD, SOFFA, VAXT, LAMPA, AKVARIUM, TUNNEL, TALT, SKYLT } = KAFE;
const KLOCKA_X = 350;   // kattklockan (mitten) – mellan ADOPTERA-tavlan och kattgången

// ---------------------------------------------------------------- pennorna
const fyll = (P, x0, y0, x1, y1, fn) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = fn(x, y); if (c != null) P.px(x, y, c); } };
const spr = (P, x, y, rows, pal) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c != null) P.px(x + i, y + j, c); } });
// en ramp ur en grundfärg: djup, skugga, bas, ljus, högdager (ljust mot varmt vitt, mörkt mot blålila)
const ramp = (c) => [mix(mul(c, 0.5), 0x1a1426, 0.2), mix(mul(c, 0.74), 0x2a1f3a, 0.12), c, mix(mul(c, 1.12), 0xfff4e0, 0.12), mix(c, 0xfff4e0, 0.42)];
// en kloss i ljuset uppifrån vänster: ljus överkant, ljus vänsterkant, mörk underkant och högerkant, kontur runt
function kloss(P, x, y, w, h, pal, kant = pal[0]) {
  for (let Y = y; Y < y + h; Y++) for (let X = x; X < x + w; X++) {
    let c = pal[2];
    if (Y === y) c = pal[4]; else if (Y === y + h - 1) c = pal[1]; else if (X === x) c = pal[3]; else if (X === x + w - 1) c = pal[1];
    P.px(X, Y, c);
  }
  if (kant != null) P.box(x - 1, y - 1, w + 2, h + 2, kant);
}
// kastskugga på väggen till höger och under en sak som hänger där
const vskugga = (P, x, y, w, h, f = 0.84) => { P.darken(x + w, y + 2, 1, h - 1, f); P.darken(x + 2, y + h, w - 1, 1, f); P.darken(x + w + 1, y + 3, 1, h - 1, 0.93); };
// platt markskugga (en ton) – en ellips under det som står på golvet, förskjuten åt höger (ljuset från vänster)
function markskugga(P, cx, cy, rx, ry, a = 0.3) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
    if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) P.px(x, y, SKUGGA, a);
}
// en tavla i ram: ram i trä med fas, passepartout, motiv på platt bakgrund
function tavla(P, x, y, w, h, motiv, bg, ram = MORK) {
  vskugga(P, x - 1, y - 1, w + 2, h + 2);
  kloss(P, x, y, w, h, ram, KONTUR);
  const b = ramp(bg);
  fyll(P, x + 2, y + 2, x + w - 3, y + h - 3, (X, Y) => (X === x + 2 || Y === y + 2) ? b[1] : Y > y + h - 6 ? b[3] : b[2]);
  const mx = x + (w >> 1), my = y + (h >> 1), k = 0x3a2a2e;
  if (motiv === 'katt') spr(P, mx - 3, my - 3, ['k...k', 'kk.kk', 'kkkkk', 'kgkgk', 'kkpkk', '.kkk.'], { k, g: 0x9ad860, p: 0xf07a9a });
  else if (motiv === 'tass') spr(P, mx - 2, my - 2, ['k.k.k', '.....', '.kkk.', 'kkkkk', '.kkk.'], { k: 0x8a4a3a });
  else if (motiv === 'fisk') spr(P, mx - 4, my - 2, ['....bb.', 'b.bbbbb', 'bbbbwbk', 'b.bbbbb', '....bb.'], { b: 0x3a7bd5, w: 0xffffff, k: 0x1a2a4a });
  else if (motiv === 'hjarta') spr(P, mx - 3, my - 2, ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'], { r: 0xd8384a, w: 0xffb0b8 });
  else spr(P, mx - 3, my - 3, ['b.....b', 'bb...bb', 'bbbbbbb', 'bkbbbkb', 'bbbnbbb', '.lllll.', '..lll..'], { b: 0x8a5a30, k: 0x1a1414, n: 0x2a1a14, l: 0xc89a5a });
}
// en mugg (4×4 med öra), en glasburk med lock, en tekanna
const mugg = (P, x, y, c) => { const r = ramp(c); P.rect(x, y, 3, 4, r[2]); P.vl(x, y, 4, r[3]); P.hl(x, y + 3, 3, r[1]); P.px(x + 3, y + 1, r[1]); P.px(x + 3, y + 2, r[1]); P.hl(x, y - 1, 3, r[4]); };
function burk(P, x, y, c, h = 6) {
  const g = [0x9ab4bc, 0xc4dadf, 0xe0eef0];
  fyll(P, x, y - h + 1, x + 4, y, (X, Y) => (X === x ? g[2] : X === x + 4 ? g[0] : Y > y - h + 2 ? c : g[1]));
  P.hl(x + 1, y - 1, 3, mul(c, 0.8)); P.px(x + 1, y - h + 3, 0xffffff);
  P.hl(x, y - h, 5, ZINK[2]); P.hl(x, y - h - 1, 5, ZINK[4]);
}

// ================= bakgrunden =================
let BG = null;
export function paintKafeBg() {
  if (BG) return BG;
  const P = new Pix(W, H);
  malaVagg(P);
  malaVaggSaker(P);
  malaGolv(P);
  malaGolvSaker(P);
  P.box(0, 0, W, H, 0x0e0d12);
  BG = P.flush();
  return BG;
}

// ---- väggen: taklist, tapet med kattmönster, lampornas ljus, bröstlist, pärlspont och golvlist
function malaVagg(P) {
  const KATTM = ['#...#', '##.##', '#####', '#.#.#', '#####', '.###.'];
  for (let y = 0; y < WALL_Y; y++) for (let x = 0; x < W; x++) {
    let c;
    if (y === 0) c = MORK[0];
    else if (y < 6) c = [EK[4], EK[3], EK[2], EK[1], MORK[1]][y - 1];
    else if (y === 6) c = TAPET[1];
    else if (y < 52) {
      c = TAPET[3];
      const row = ((y - 9) / 14) | 0, ox = (x + (row & 1 ? 12 : 0)) % 24, oy = (y - 9) % 14;
      if (y >= 9 && oy < 6 && ox < 5 && KATTM[oy][ox] === '#') c = TAPET[2];
      else if (x % 24 === 18) c = mix(TAPET[3], TAPET[2], 0.45);   // smal rand mellan mönstret
    }
    else if (y === 52) c = EK[4];
    else if (y === 53) c = EK[3];
    else if (y === 54) c = EK[2];
    else if (y === 55) c = MORK[1];
    else if (y < 68) {
      const m = x % 7;
      c = y === 56 ? EK[1] : m === 0 ? EK[1] : m === 1 ? EK[4] : m === 4 ? EK[2] : EK[3];
      if (y === 67 && m !== 0) c = EK[2];
    }
    else c = [EK[4], EK[2], EK[2], MORK[1]][y - 68];
    P.px(x, y, c);
  }
  // taklisten: tandsnitt
  for (let x = 2; x < W; x += 6) { P.px(x, 4, EK[1]); P.px(x + 1, 4, EK[1]); }
  // ljuset från taklamporna på tapeten: ett trappsteg ljusare under varje skärm
  for (const lx of LAMPOR) for (let y = 34; y < 52; y++) {
    const hw = Math.round(8 + (y - 34) * 1.1), hi = Math.round(hw * 0.5);
    for (let x = lx - hw; x <= lx + hw; x++) {
      const c = P.get(x, y), inner = Math.abs(x - lx) <= hi && y < 48;
      if (c === TAPET[3]) P.px(x, y, inner ? TAPET[4] : mix(TAPET[3], TAPET[4], 0.5));
      else if (c === TAPET[2]) P.px(x, y, TAPET[3]);
    }
  }
}

function malaVaggSaker(P) {
  // ---- dörren UT: karm i ek, petrolmålad dörr med glasruta, ÖPPET-skylt, UT-skylt, handtag, sparkplåt, dörrklocka
  fyll(P, DOOR.x0 - 4, 14, DOOR.x1 + 3, WALL_Y - 1, (X, Y) => (X === DOOR.x0 - 4 || Y === 14) ? EK[4] : X === DOOR.x1 + 3 ? MORK[1] : (X === DOOR.x0 - 1 || Y === 17) ? EK[1] : EK[3]);
  P.vl(DOOR.x0 - 5, 14, WALL_Y - 14, MORK[1]); P.hl(DOOR.x0 - 5, 13, DOOR.x1 - DOOR.x0 + 10, MORK[1]); P.darken(DOOR.x1 + 4, 15, 1, WALL_Y - 15, 0.84);
  fyll(P, DOOR.x0, 18, DOOR.x1 - 1, WALL_Y - 1, (X) => X === DOOR.x0 ? PETR[3] : X === DOOR.x1 - 1 ? PETR[0] : PETR[2]);
  const gx0 = DOOR.x0 + 5, gx1 = DOOR.x1 - 6;
  fyll(P, gx0 - 1, 21, gx1 + 1, 41, (X, Y) => {
    if (X === gx0 - 1 || Y === 21) return PETR[0];
    if (X === gx1 + 1 || Y === 41) return PETR[4];
    return Y < 26 ? 0x9ccaee : Y < 31 ? 0xb8dcf4 : Y < 35 ? 0xe07a5a : Y < 37 ? 0xc85a44 : 0x8a8a90;   // himmel, huset mittemot, gatan
  });
  for (let x = gx0 + 2; x < gx1; x += 5) P.rect(x, 32, 2, 2, 0xfff0c0);
  P.line(gx0 + 1, 22, gx0 + 6, 32, 0xffffff, 0.4); P.line(gx0 + 3, 22, gx0 + 8, 32, 0xffffff, 0.22);
  // ÖPPET-skylten innanför glaset, i ett snöre
  P.line(DOOR.x0 + 11, 22, DOOR.x0 + 15, 25, MORK[3]); P.line(DOOR.x0 + 20, 22, DOOR.x0 + 16, 25, MORK[3]);
  fyll(P, DOOR.x0 + 9, 26, DOOR.x0 + 22, 33, (X, Y) => (Y === 26 || Y === 33 || X === DOOR.x0 + 9 || X === DOOR.x0 + 22) ? 0xa8242c : Y === 27 ? 0xffffff : 0xfaf4e6);
  spr(P, DOOR.x0 + 11, 28, ['.r.r..ss', 'rrrrr...', '.rrr..ss', '..r.....'], { r: 0xd8343c, s: 0xc8303a });
  // spegeln nertill och UT-skylten
  fyll(P, DOOR.x0 + 4, 55, DOOR.x1 - 5, 64, (X, Y) => (X === DOOR.x0 + 4 || Y === 55) ? PETR[1] : (X === DOOR.x1 - 5 || Y === 64) ? PETR[3] : PETR[2]);
  fyll(P, DOOR.x0 + 2, 66, DOOR.x1 - 3, WALL_Y - 1, (X, Y) => Y === 66 ? MASS[4] : X === DOOR.x0 + 2 ? MASS[3] : MASS[2]);
  P.box(DOOR.x0 + 5, 43, 22, 11, MASS[2]); P.hl(DOOR.x0 + 5, 43, 22, MASS[4]); P.rect(DOOR.x0 + 6, 44, 20, 9, 0x1d2b1f); text(P, SMALL, $t('UT'), DOOR.x0 + 12, 46, 0x6fe08a);
  P.rect(DOOR.x1 - 4, 45, 2, 7, MASS[2]); P.vl(DOOR.x1 - 4, 45, 7, MASS[4]); P.px(DOOR.x1 - 3, 51, MASS[0]);
  // dörrklockan i mässing på sin bygel
  P.hl(DOOR.x0 + 10, 11, 12, MORK[2]); P.px(DOOR.x0 + 16, 12, MORK[2]);
  fyll(P, DOOR.x0 + 13, 13, DOOR.x0 + 19, 17, (X, Y) => (Y === 13 && (X === DOOR.x0 + 13 || X === DOOR.x0 + 19)) ? null : X <= DOOR.x0 + 14 ? MASS[4] : X >= DOOR.x0 + 18 ? MASS[1] : Y === 17 ? MASS[1] : MASS[3]);
  P.px(DOOR.x0 + 16, 18, MASS[1]);

  // ---- kapphyllan: list med krokar, jackan, den randiga halsduken och paraplyet
  vskugga(P, 51, 23, 15, 4);
  kloss(P, 52, 24, 13, 3, EK, MORK[0]);
  for (const kx of [54, 58, 62]) { P.px(kx, 27, MASS[3]); P.px(kx, 28, MASS[1]); }
  const jb = ramp(0x3a6ab8);
  fyll(P, 51, 28, 57, 46, (X, Y) => { const w = Y < 31 ? 2 + (Y - 28) : 6; if (Math.abs(X - 54) > w / 2 + 0.5) return null; return X <= 52 ? jb[3] : X >= 56 ? jb[1] : Y > 43 ? jb[1] : jb[2]; });
  P.vl(54, 30, 15, jb[0]); P.px(53, 33, 0xf0c030); P.px(53, 38, 0xf0c030); P.darken(58, 30, 1, 17, 0.84);
  for (let y = 28; y < 47; y++) { const sx = 58 + (y > 40 ? 1 : 0); P.px(sx, y, ((y >> 1) & 1) ? 0xc8303a : 0xf4ecdc); P.px(sx + 1, y, ((y >> 1) & 1) ? 0x8a1e26 : 0xd8cdb8); }
  P.hl(57, 46, 4, 0xc8303a); P.px(57, 47, 0xf4ecdc); P.px(59, 47, 0xf4ecdc);
  P.vl(62, 29, 13, JARN[3]); P.px(63, 29, JARN[3]); P.px(63, 28, JARN[4]);
  fyll(P, 60, 41, 64, 46, (X, Y) => Math.abs(X - 62) > (Y - 40) * 0.6 + 0.5 ? null : X <= 61 ? 0x4a4a58 : 0x24242e);
  P.px(62, 47, MASS[3]);

  // ---- tavelväggen: sex ramar med motiv
  tavla(P, 68, 14, 14, 12, 'katt', 0xf4c8d0); tavla(P, 86, 10, 20, 16, 'hund', 0xc8d4f4); tavla(P, 68, 30, 20, 14, 'fisk', 0xb8e0d0, ramp(0xe8e0d0));
  tavla(P, 92, 30, 12, 10, 'tass', 0xf8e4a0); tavla(P, 70, 47, 16, 12, 'hjarta', 0xf4efe2, ramp(0xe8e0d0)); tavla(P, 90, 44, 16, 15, 'katt', 0xe8c8f0);

  // ---- krittavlan MENY: ram i ek med fas, svart tavla, kritrader, ritningar och krithyllan
  const mx = 112, mw = 44;
  vskugga(P, mx - 1, 9, mw + 2, 43);
  kloss(P, mx, 10, mw, 40, EK, MORK[0]);
  fyll(P, mx + 3, 13, mx + mw - 4, 46, (X, Y) => (X === mx + 3 || Y === 13) ? 0x1a2620 : 0x24342c);
  P.line(mx + 6, 15, mx + 16, 45, 0x3a4c42); P.line(mx + 26, 15, mx + 36, 45, 0x2e4036);   // kritsudd
  text(P, SMALL, $t('MENY'), mx + (mw >> 1) - (textW(SMALL, $t('MENY')) >> 1), 15, 0xf8d860);
  for (let i = 0; i < 4; i++) { P.hl(mx + 5, 24 + i * 5, 12 + (i % 3) * 3, 0xe8e4dc); P.hl(mx + 31, 24 + i * 5, 6, 0xf0c030); P.px(mx + 25, 24 + i * 5, 0x8a9a90); }
  spr(P, mx + 34, 13, ['.ww.', 'w..ww', 'w..w.', '.ww..'], { w: 0xf4f0e8 });
  P.rect(mx + 2, 47, mw - 4, 2, EK[3]); P.hl(mx + 2, 47, mw - 4, EK[4]); P.rect(mx + 8, 46, 3, 1, 0xf4f0e8); P.rect(mx + 14, 46, 2, 1, 0xf07a9a);

  // ---- hyllorna bakom disken: koppar i färger, burkar med kakor, tekannan och en kattfigur
  for (const hy of [16, 30, 44]) {
    P.darken(161, hy + 3, 56, 1, 0.82); P.darken(162, hy + 4, 55, 1, 0.92);
    P.hl(160, hy, 56, EK[4]); P.hl(160, hy + 1, 56, EK[2]); P.hl(160, hy + 2, 56, MORK[1]);
    for (const kx of [163, 211]) { P.px(kx, hy + 3, MORK[2]); P.px(kx, hy + 4, MORK[1]); P.px(kx + 1, hy + 3, MORK[1]); }
  }
  [0xd84a6a, 0xf0c030, 0x3a7bd5, 0x46a35a, 0xf4f1ea, 0xf08a2a, 0x8a5ad0].forEach((c, i) => mugg(P, 162 + i * 6, 12, c));
  [0x8a5ad0, 0xd84a6a, 0x3a7bd5, 0xf0c030, 0x46a35a, 0xf4f1ea, 0xf08a2a].forEach((c, i) => mugg(P, 162 + i * 6, 26, c));
  burk(P, 204, 15, 0xc89a5a, 6); burk(P, 210, 15, 0xf0d8a0, 7);
  { const tx = 204, c = ramp(0xf06aa0);   // tekannan
    fyll(P, tx, 22, tx + 8, 29, (X, Y) => { const d = Math.hypot((X + 0.5 - tx - 4.5) / 4.6, (Y + 0.5 - 26) / 4); return d > 1 ? null : d > 0.82 && (X > tx + 4 || Y > 27) ? c[1] : (X < tx + 3 && Y < 25) ? c[4] : c[2]; });
    P.hl(tx + 3, 21, 3, c[1]); P.px(tx + 4, 20, c[3]); P.px(tx + 9, 24, c[2]); P.px(tx + 10, 23, c[2]); P.px(tx - 1, 25, c[1]); P.px(tx - 1, 26, c[1]); P.px(tx - 2, 25, c[1]); }
  spr(P, 164, 37, ['k...k', 'kk.kk', 'kgkgk', 'kkkkk', '.kkk.', 'kkkkk'], { k: 0x2a2630, g: 0x9ad860 });
  burk(P, 176, 43, 0xf4ecd8, 7); burk(P, 184, 43, 0xd8a050, 6); burk(P, 192, 43, 0x8a5a30, 5); mugg(P, 202, 40, 0xf4f1ea); mugg(P, 208, 40, 0xd84a6a);

  // ---- KURR i träbokstäver över soffan, med skugga på tapeten och ett hjärta
  const ks = 'KURR', kw = textW(BIG, ks), kx = 268 - (kw >> 1);
  text(P, BIG, ks, kx + 2, 16, TAPET[1]); text(P, BIG, ks, kx + 1, 15, MORK[1]); text(P, BIG, ks, kx, 14, EK[3]);
  { const top = new Map(); text({ px: (x, y) => { if (!top.has(x) || y < top.get(x)) top.set(x, y); } }, BIG, ks, kx, 14, 0); for (const [x, y] of top) P.px(x, y, EK[4]); }
  spr(P, kx - 9, 15, ['.r.r.', 'rwrrr', 'rrrrr', '.rrr.', '..r..'], { r: 0xd8384a, w: 0xffb0b8 });

  // ---- ADOPTERA-tavlan: korkskiva i röd ram, rubrik, fyra polaroider med nålar och en tass
  vskugga(P, 289, 11, 39, 51);
  kloss(P, 290, 12, 37, 49, ramp(0xa8382a), KONTUR);
  fyll(P, 292, 14, 324, 58, (X, Y) => (X === 292 || Y === 14) ? KORK[1] : (hash(X, Y, 4) > 0.86 ? KORK[2] : hash(X, Y, 5) > 0.93 ? KORK[4] : KORK[3]));
  text(P, SMALL, $t('ADOPTERA'), 294, 16, 0x8a2420);
  [[294, 24, 0xe08a3a], [310, 25, 0x8a5a30], [294, 42, 0x3a3438], [310, 41, 0xf4f1ea]].forEach(([px, py, c], i) => {
    P.darken(px + 1, py + 14, 12, 1, 0.8); P.darken(px + 12, py + 1, 1, 14, 0.8);
    P.rect(px, py, 12, 14, 0xfaf8f2); P.hl(px, py + 13, 12, 0xd8d2c4); P.vl(px + 11, py, 14, 0xe4ded2);
    const r = ramp(c); P.rect(px + 2, py + 2, 8, 8, 0xc8e0f0); P.rect(px + 2, py + 7, 8, 3, 0xa8c890);
    spr(P, px + 3, py + 3, ['k....k', 'kk..kk', 'kkkkkk', 'kekkek', '.kkkk.'], { k: r[2], e: r[0] }); P.px(px + 5, py + 7, r[1]); P.px(px + 6, py + 7, r[1]);
    P.hl(px + 3, py + 11, 6, 0x9a9a8a);
    P.px(px + 5, py - 1, [0xd8343c, 0x3a7bd5, 0xf0c030, 0x46a35a][i]); P.px(px + 5, py, mul([0xd8343c, 0x3a7bd5, 0xf0c030, 0x46a35a][i], 0.6));
  });
  spr(P, 319, 17, ['.r.r', 'r.r.', '.rr.', 'rrrr', '.rr.'], { r: 0x8a2420 });

  // ---- kattklockan: svart katt med urtavla på magen (ögonen och svansen rör sig i ritaKafeLiv)
  const KX = KLOCKA_X, kk = 0x24202c, kh = 0x3e3848;
  P.darken(KX + 6, 12, 1, 20, 0.84); P.darken(KX - 3, 31, 9, 1, 0.84);
  spr(P, KX - 5, 10, ['.k.......k.', '.kp.....pk.', '.kkkkkkkkk.', 'kkwwwkwwwkk', 'kkwwwkwwwkk', '.kkkkkkkkk.', '.kkwwwwwkk.', '..kkkkkkk..'], { k: kk, w: 0xf4f1ea, p: 0xd87a8a });
  fyll(P, KX - 5, 18, KX + 5, 29, (X, Y) => (Math.abs(X + 0.5 - KX) / 5.5 > 1 - Math.max(0, (Y - 26) * 0.2) ? null : (X === KX - 4 && Y < 26) ? kh : kk));
  fyll(P, KX - 3, 20, KX + 3, 26, (X, Y) => { const d = Math.hypot(X + 0.5 - KX, Y + 0.5 - 23); return d < 3.6 ? (d > 2.8 ? MASS[3] : 0xfaf6ea) : null; });
  P.vl(KX, 21, 2, kk); P.hl(KX, 23, 2, kk); P.px(KX - 4, 12, kh); P.px(KX + 2, 12, kh);

  // ---- kattgången: hylla med fas och konsoler, trappsteg upp från klockan, hängmattan och tunneln
  P.darken(GANG.x0 + 1, GANG.y + 3, GANG.x1 - GANG.x0, 1, 0.8); P.darken(GANG.x0 + 2, GANG.y + 4, GANG.x1 - GANG.x0 - 1, 1, 0.9);
  for (let x = GANG.x0 - 1; x <= GANG.x1 + 1; x++) { P.px(x, GANG.y - 1, MORK[1]); P.px(x, GANG.y, EK[4]); P.px(x, GANG.y + 1, EK[2]); P.px(x, GANG.y + 2, MORK[1]); }
  for (let x = GANG.x0 + 6; x < GANG.x1; x += 24) { P.vl(x, GANG.y + 3, 5, EK[2]); P.vl(x + 1, GANG.y + 3, 5, MORK[1]); for (let j = 0; j < 4; j++) P.px(x - 1 - j, GANG.y + 3 + j, EK[3]); P.darken(x + 2, GANG.y + 4, 1, 5, 0.86); }
  for (let i = 0; i < 3; i++) { const sx = GANG.x0 - 6 - i * 5, sy = GANG.y + 8 + i * 7; P.darken(sx + 1, sy + 3, 6, 1, 0.82); P.hl(sx - 1, sy - 1, 8, MORK[1]); P.hl(sx, sy, 6, EK[4]); P.hl(sx, sy + 1, 6, EK[2]); P.hl(sx, sy + 2, 6, MORK[1]); P.px(sx - 1, sy, MORK[1]); P.px(sx + 6, sy, MORK[1]); P.px(sx - 1, sy + 1, MORK[1]); P.px(sx + 6, sy + 1, MORK[1]); }
  fyll(P, GANG.x0 + 8, GANG.y + 3, GANG.x0 + 38, GANG.y + 12, (X, Y) => { const u = (X - GANG.x0 - 8) / 30, d = Math.sin(u * Math.PI) * 6, yy = Y - GANG.y - 3; return yy > d + 1 ? null : yy > d ? ROSP[0] : yy > d - 2 ? ROSP[1] : yy === 0 ? ROSP[4] : ((X >> 1) & 1) ? ROSP[3] : ROSP[2]; });
  for (const hx of [GANG.x0 + 7, GANG.x0 + 39]) { P.px(hx, GANG.y + 2, JARN[3]); P.px(hx, GANG.y + 3, JARN[2]); }
  const tx0 = GANG.x1 - 32, tx1 = GANG.x1 - 2, ty0 = GANG.y - 12, ty1 = GANG.y - 1;
  fyll(P, tx0 - 1, ty0 - 1, tx1 + 1, ty1, (X, Y) => {
    const u = (Y - ty0) / (ty1 - ty0), rx = (X - tx0) % 6;
    if (X === tx0 - 1 || X === tx1 + 1 || Y === ty0 - 1) return MINP[0];
    if (X === tx0 || X === tx1) return MINP[1];
    if (rx === 0) return MINP[1];
    return u < 0.2 ? MINP[4] : u < 0.55 ? MINP[3] : u < 0.85 ? MINP[2] : MINP[1];
  });
  fyll(P, tx0, ty0 + 2, tx0 + 4, ty1, (X, Y) => (X === tx0 + 4 ? 0x2a1a20 : 0x14100e));

  // ---- matskålarnas träskylt (skålarna och fontänen står på golvet – målas efter det)
  vskugga(P, SKALAR[0] - 9, WALL_Y - 15, SKALAR[3] - SKALAR[0] + 18, 10);
  kloss(P, SKALAR[0] - 8, WALL_Y - 14, SKALAR[3] - SKALAR[0] + 16, 8, EK, MORK[0]);
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, -2], [1, -3], [3, -2], [-2, 0], [3, 0]]) P.px((SKALAR[1] + SKALAR[2]) / 2 + dx, WALL_Y - 9 + dy, MASS[3]);
  for (const sx of [SKALAR[0] - 6, SKALAR[3] + 5]) P.px(sx, WALL_Y - 11, MASS[2]);

  // ---- fönstret: vit karm, gatan utanför (himmel, husen mittemot, träden), spröjs, glans och gardinerna
  const fx0 = FONSTER.x0, fx1 = FONSTER.x1, gy0 = 11, gy1 = 70;
  fyll(P, fx0 - 4, 7, fx1 + 3, gy1 + 2, (X, Y) => (X === fx0 - 4 || Y === 7) ? VIT[4] : (X === fx1 + 3 || Y === gy1 + 2) ? VIT[1] : (X === fx0 - 1 || Y === gy0 - 1) ? VIT[1] : (X === fx1 || Y === gy1) ? VIT[4] : VIT[3]);
  P.box(fx0 - 5, 6, fx1 - fx0 + 10, gy1 - 3, MORK[1]);
  fyll(P, fx0, gy0, fx1 - 1, gy1 - 1, (X, Y) => (Y < 20 ? 0x94c4ec : Y < 28 ? 0xaad2f2 : Y < 36 ? 0xc2e0f6 : 0xd8ecf8));
  // husen på andra sidan gatan: fasader i olika färger med tak, fönster och en dörr
  const HUS = [[0, 18, 0xc85a44, 0x5e2418], [18, 22, 0xe8b850, 0x6e4a1e], [40, 18, 0x8ab4d8, 0x2e4a6e], [58, 24, 0xf0b4c0, 0x6e3a48], [82, 28, 0xd88a4a, 0x5a2e18]];
  for (const [ox, w, c, tak] of HUS) {
    const x0 = fx0 + ox, h = 18 + ((hash(ox, 1, 3) * 8) | 0), yb = 58, yt = yb - h, r = ramp(c);
    fyll(P, x0, yt, Math.min(fx1 - 1, x0 + w - 1), yb, (X, Y) => (X === x0 ? r[3] : X === x0 + w - 1 ? r[1] : r[2]));
    for (let j = 0; j < 4; j++) P.hl(x0 - 1 + j, yt - 4 + j, Math.min(w + 2 - j * 2, fx1 - x0 + 1 - j), j === 0 ? mix(tak, 0xffffff, 0.25) : tak);
    for (let wy = yt + 4; wy < yb - 6; wy += 8) for (let wx = x0 + 3; wx < x0 + w - 4; wx += 6) if (wx + 2 < fx1) { P.rect(wx, wy, 3, 4, 0x3a5a7a); P.hl(wx, wy, 3, 0xd8ecf8); P.px(wx, wy + 1, 0xb8d8f0); P.hl(wx - 1, wy + 4, 5, r[3]); }
  }
  fyll(P, fx0, 58, fx1 - 1, 62, (X, Y) => (Y === 58 ? 0xb4aea4 : Y < 61 ? 0x969088 : 0x76716a));
  // träden i rabatten framför: runda kronor i lager med ljus ovansida
  for (let k = 0; k < 6; k++) {
    const cx = fx0 + 8 + k * 19 + ((hash(k, 2, 7) * 6) | 0), cy = 60 + ((hash(k, 3, 7) * 4) | 0), r = 9 + ((hash(k, 4, 7) * 4) | 0);
    fyll(P, cx - r, cy - r, cx + r, gy1 - 1, (X, Y) => {
      if (X < fx0 || X >= fx1) return null;
      const d = Math.hypot((X + 0.5 - cx) / r, (Y + 0.5 - cy) / (r * 0.85));
      if (d > 1 && Y < cy) return null;
      const l = (cx - X) * 0.5 + (cy - Y);
      return d > 0.9 && Y < cy ? BLAD[1] : l > r * 0.55 ? BLAD[4] : l > 0 ? BLAD[3] : l > -r * 0.5 ? BLAD[2] : BLAD[1];
    });
  }
  // spröjs, glansen i rutorna
  P.vl((fx0 + fx1) >> 1, gy0, gy1 - gy0, VIT[3]); P.vl(((fx0 + fx1) >> 1) + 1, gy0, gy1 - gy0, VIT[1]);
  P.hl(fx0, 38, fx1 - fx0, VIT[3]); P.hl(fx0, 39, fx1 - fx0, VIT[1]);
  for (const [x, y, n] of [[fx0 + 4, 30, 9], [fx0 + 7, 30, 6], [fx0 + 60, 30, 9], [fx0 + 63, 30, 6], [fx0 + 8, 62, 6], [fx0 + 64, 62, 6]]) for (let k = 0; k < n; k++) P.px(x + k, y - k, 0xffffff, 0.55);
  // gardinstången och gardinerna med veck (ljust veck, bas, skuggveck), uppknutna med ett band
  P.hl(fx0 - 14, 5, fx1 - fx0 + 28, MASS[2]); P.hl(fx0 - 14, 4, fx1 - fx0 + 28, MASS[4]); P.rect(fx0 - 16, 3, 3, 4, MASS[3]); P.rect(fx1 + 13, 3, 3, 4, MASS[3]);
  for (const [gx, s] of [[fx0 - 4, 1], [fx1 + 3, -1]]) {
    for (let y = 6; y < gy1 + 3; y++) {
      const knut = Math.abs(y - 44) < 2, w = y < 44 ? 9 - Math.round((y - 6) * 0.06) : y < 50 ? 6 : 7 + Math.round((y - 50) * 0.12);
      for (let i = 0; i < w; i++) {
        const X = gx + s * (i - 3), v = (i + (y > 44 ? 1 : 0)) % 3;
        let c = v === 0 ? ROSP[3] : v === 1 ? ROSP[2] : ROSP[1];
        if (i === w - 1) c = ROSP[0];
        if (v === 1 && (y % 6) === 2) c = 0xd84a6a;
        if (knut) c = i === 0 ? 0x8a3a52 : y === 43 ? 0xf0c030 : 0xc89a20;
        P.px(X, y, c);
      }
    }
  }
  // makraméampeln med hängväxten
  for (let y = 6; y < 22; y++) { P.px(fx0 + 14 - Math.round((y - 6) * 0.2), y, 0xe0d0b0); P.px(fx0 + 14 + Math.round((y - 6) * 0.2), y, 0xc8b898); }
  fyll(P, fx0 + 9, 22, fx0 + 19, 27, (X, Y) => Y === 22 ? TERRA[4] : X <= fx0 + 10 ? TERRA[3] : X >= fx0 + 18 ? TERRA[1] : TERRA[2]);
  P.box(fx0 + 8, 21, 13, 8, TERRA[0]);
  for (let k = 0; k < 4; k++) { const bx = fx0 + 9 + k * 3; for (let j = 0; j < 8 + k * 3; j++) { const X = bx + Math.round(Math.sin(j / 2 + k) * 1), Y = 28 + j; P.px(X, Y, j % 3 === 0 ? BLAD[4] : BLAD[2]); if (j % 3 === 1) P.px(X + 1, Y, BLAD[3]); } }
  // ÖPPET-skylten med baksidan in
  fyll(P, fx1 - 30, 12, fx1 - 6, 20, (X, Y) => (X === fx1 - 30 || X === fx1 - 6 || Y === 12 || Y === 20) ? 0xa8242c : Y === 13 ? 0xffffff : 0xfaf4e6);
  P.px(fx1 - 18, 11, JARN[2]); P.px(fx1 - 18, 10, JARN[2]); P.hl(fx1 - 27, 15, 18, 0xd8343c); P.hl(fx1 - 25, 17, 14, 0xe88a8a);
  // sughängmattan (katten ritas av scenen)
  fyll(P, HANGMATTA.x - 15, HANGMATTA.y, HANGMATTA.x + 15, HANGMATTA.y + 8, (X, Y) => { const u = (X - HANGMATTA.x + 15) / 30, d = Math.sin(u * Math.PI) * 6, yy = Y - HANGMATTA.y; return yy > d + 1 ? null : yy > d ? MORK[2] : yy > d - 2 ? EK[2] : yy === 0 ? EK[4] : EK[3]; });
  for (const sx of [HANGMATTA.x - 16, HANGMATTA.x + 16]) { P.rect(sx - 1, HANGMATTA.y - 3, 3, 2, 0xe8eef4); P.px(sx - 1, HANGMATTA.y - 3, 0xffffff); P.px(sx, HANGMATTA.y - 1, ZINK[2]); }

  // ---- bokhyllan: skåp i ek med fas, fyra hyllplan, böcker, kattfigur, kruka och burk
  const hx0 = HYLLA.x0, hx1 = HYLLA.x1;
  P.darken(hx1 + 1, 10, 1, WALL_Y - 7, 0.82);
  kloss(P, hx0, 8, hx1 - hx0 + 1, WALL_Y - 4, EK, MORK[0]);
  fyll(P, hx0 + 2, 11, hx1 - 2, WALL_Y - 2, () => MORK[2]);
  for (const hy of [22, 36, 50, 64]) { P.hl(hx0 + 2, hy, hx1 - hx0 - 3, EK[4]); P.hl(hx0 + 2, hy + 1, hx1 - hx0 - 3, EK[2]); P.hl(hx0 + 2, hy + 2, hx1 - hx0 - 3, MORK[0]); }
  for (let r = 0; r < 3; r++) {
    const hy = [22, 36, 50][r]; let bx = hx0 + 3, i = 0;
    while (bx < hx1 - 4) {
      if (r === 1 && i === 4) { spr(P, bx, hy - 7, ['k.k', 'kkk', 'kek', 'kkk', 'kkk'], { k: 0xe08a3a, e: 0x1a1414 }); bx += 5; i++; continue; }
      const w = 2 + ((hash(i, r, 11) * 2) | 0), hh = 8 + ((hash(i, r, 12) * 4) | 0), c = ramp([0xd84a6a, 0x3a7bd5, 0x46a35a, 0xf0c030, 0x8a5ad0, 0xf08a2a, 0x228c96, 0xf4f1ea, 0x5a3a28][(i + r * 3) % 9]);
      if (hash(i, r, 14) > 0.85 && bx < hx1 - 9) { fyll(P, bx, hy - hh + 1, bx + 1, hy - 1, (X) => X === bx ? c[3] : c[1]); fyll(P, bx + 2, hy - hh + 2, bx + 3, hy - 1, (X, Y) => Y === hy - hh + 2 ? c[4] : c[2]); bx += 5; i++; continue; }
      fyll(P, bx, hy - hh, bx + w - 1, hy - 1, (X, Y) => (Y === hy - hh ? c[4] : X === bx ? c[3] : X === bx + w - 1 ? c[1] : c[2]));
      if (hh > 9) P.hl(bx, hy - hh + 3, w, c[4]);
      bx += w + (hash(i, r, 13) > 0.8 ? 1 : 0); i++;
    }
  }
  { const k = ramp(0xf06aa0); fyll(P, hx0 + 4, 59, hx0 + 9, 63, (X, Y) => Y === 59 ? TERRA[4] : X === hx0 + 4 ? TERRA[3] : X === hx0 + 9 ? TERRA[1] : TERRA[2]); spr(P, hx0 + 3, 54, ['.g.p.', 'gpggp', '.gggg', '..g..', '..g..'], { g: BLAD[3], p: k[3] }); }
  spr(P, hx0 + 15, 57, ['.ww.', 'wwww', 'wkwk', 'wwww', 'w..w'], { w: 0xf4f1ea, k: 0x2a2630 });
  burk(P, hx0 + 25, 63, 0x8ad8ff, 6);

  // ---- taklamporna: sladd, mässingshatt, emaljskärm med ramp och glödlampan
  for (const lx of LAMPOR) {
    P.vl(lx, 5, 21, 0x3a2a2a); P.rect(lx - 1, 23, 3, 3, MASS[2]); P.px(lx - 1, 23, MASS[4]);
    for (let j = 0; j < 7; j++) { const x0 = lx - 3 - j, w = 7 + j * 2; for (let i = 0; i < w; i++) P.px(x0 + i, 26 + j, j === 6 ? LAMP[0] : i === 0 ? LAMP[1] : i < 2 + (j >> 1) ? LAMP[4] : i > w - 3 ? LAMP[1] : i > w * 0.6 ? LAMP[2] : LAMP[3]); }
    P.hl(lx - 9, 33, 19, LAMP[1]); P.hl(lx - 8, 34, 17, 0xfff6d0); P.hl(lx - 2, 35, 5, 0xfffbe8);
  }
}

// ---- golvet: ekbrädor med fogar, ändskarvar, ådring och glans, mattorna, leksakerna
function malaGolv(P) {
  for (let y = WALL_Y; y < H; y++) {
    const row = ((y - WALL_Y) / 7) | 0, ly = (y - WALL_Y) % 7, off = (hash(row, 1, 7) * 40) | 0;
    for (let x = 0; x < W; x++) {
      const px = x + off, plank = (px / 40) | 0, lx = px % 40, hv = hash(plank, row, 9);
      let c = hv < 0.3 ? GOLV[2] : hv < 0.82 ? GOLV[3] : mix(GOLV[3], GOLV[4], 0.45);
      if (ly === 6) c = GOLV[0];
      else if (lx === 0) c = GOLV[1];
      else if (ly === 0) c = mix(c, GOLV[4], 0.55);
      else if (lx === 1) c = mix(c, GOLV[4], 0.35);
      else if ((ly === 2 || ly === 4) && hash(plank, row * 7 + ly, 10) > 0.45) {   // ådringen: en kort mörk streck per bräda
        const a = (hash(plank, row + ly, 11) * 26) | 0;
        if (lx > a + 4 && lx < a + 12 + ((hash(plank, ly, 12) * 6) | 0)) c = mix(c, GOLV[1], 0.32);
      }
      P.px(x, y, c);
    }
  }
  // kontaktskuggan mot väggen (trappsteg)
  for (const [i, f] of [[0, 0.62], [1, 0.74], [2, 0.84], [3, 0.92]]) P.darken(0, WALL_Y + i, W, 1, f);
  // fönstrets glans i golvet: ljusa stråk i fönstrets bredd, och solfläcken snett nedåt
  for (let y = WALL_Y + 4; y < WALL_Y + 44; y++) for (let x = FONSTER.x0 - 14; x < FONSTER.x1 + 6; x++) {
    const k = (x - FONSTER.x0 + 14) - (y - WALL_Y) * 0.6, ly = (y - WALL_Y) % 7;
    if (k <= 0 || k >= 104 || ly === 6) continue;
    const inner = k > 8 && k < 96 && y < WALL_Y + 36 && (k % 52 > 4);
    P.px(x, y, 0xfff0c8, inner ? 0.26 : 0.13);
  }
  for (const lx of LAMPOR) for (let y = WALL_Y + 6; y < WALL_Y + 22; y++) { const hw = Math.round(5 - (y - WALL_Y - 6) / 4); if ((y - WALL_Y) % 7 !== 6) for (let x = lx - hw; x <= lx + hw; x++) P.px(x, y, 0xfff0c8, 0.12); }

  // trasmattan: randig väv i fyra färger med bård och fransar i ändarna
  const RAND = [ramp(0xe8d4a8), ramp(0xd89a4a), ramp(0xc8505a), ramp(0xe8d4a8), ramp(0x5a9a96), ramp(0xd89a4a)];
  const mx0 = 216, mx1 = 445, my0 = 128, my1 = 195;
  P.darken(mx0 + 2, my1 + 1, mx1 - mx0, 1, 0.72); P.darken(mx1 + 1, my0 + 2, 2, my1 - my0, 0.78);
  for (let y = my0; y <= my1; y++) for (let x = mx0; x <= mx1; x++) {
    const kant = y - my0 < 2 || my1 - y < 2 || x - mx0 < 3 || mx1 - x < 3;
    let c;
    if (kant) c = (y === my0 || x === mx0) ? 0xc8484a : (y === my1 || x === mx1) ? 0x6a1a22 : 0xa8323a;
    else { const band = ((y - my0 - 2) / 5) | 0, r = RAND[band % RAND.length], ly = (y - my0 - 2) % 5; c = ly === 4 ? r[1] : ly === 0 ? r[3] : (ly === 2 && (x + band * 3) % 8 === 0) ? r[1] : r[2]; }
    P.px(x, y, c);
  }
  for (let y = my0 + 1; y < my1; y += 2) { P.px(mx0 - 1, y, 0xf4ead4); P.px(mx0 - 2, y, 0xd8c8a8); P.px(mx1 + 1, y, 0xf4ead4); P.px(mx1 + 2, y, 0xd8c8a8); }
  // den runda mattan vid fönsterbordet: ringar med ljus överkant och mörk underkant (tjockleken)
  const rr = [ramp(0xd84a6a), ramp(0xf4ecd8)];
  for (let y = -17; y <= 17; y++) for (let x = -35; x <= 35; x++) {
    const d = Math.hypot(x / 34, y / 16);
    if (d > 1.04) continue;
    if (d > 1) { if (y > 0) P.px(500 + x, 180 + y, rr[0][0]); continue; }
    const ring = Math.floor(d * 5), r = rr[ring % 2], ed = d * 5 - ring;
    P.px(500 + x, 180 + y, ed < 0.16 && y < 0 ? r[3] : ed > 0.84 && y > 0 ? r[1] : r[2]);
  }
  P.darken(536, 182, 2, 6, 0.78); P.darken(502, 197, 30, 1, 0.78);
  // dörrmattan i kokos med bård och en tass
  for (let y = 78; y < 90; y++) for (let x = DOOR.x0 - 4; x < DOOR.x1 + 4; x++) {
    const e = y === 78 || y === 89 || x === DOOR.x0 - 4 || x === DOOR.x1 + 3;
    P.px(x, y, e ? (y === 78 ? 0x8a5a30 : 0x3a2414) : ((x + (y >> 1)) & 1) ? 0x8a5a30 : 0x6e4424);
  }
  P.darken(DOOR.x0 - 2, 90, DOOR.x1 - DOOR.x0 + 6, 1, 0.74);
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, -2], [1, -3], [3, -2], [-2, 0], [3, 0]]) P.px(29 + dx, 84 + dy, 0xf0c030);
  // leksakerna på golvet: tygmöss, bollar och en fjäder – med kontur och skugga
  for (const [tx, ty, typ] of [[120, 150, 'mus'], [392, 206, 'boll'], [560, 140, 'mus'], [250, 206, 'boll'], [448, 128, 'mus'], [180, 120, 'fjader']]) {
    if (typ === 'mus') { P.hl(tx, ty + 3, 6, SKUGGA, 0.3); spr(P, tx - 1, ty - 1, ['.kkkk..', 'kgggpk.', 'kgdggkp', '.kkkk..'], { k: 0x4a4a58, g: 0xa8a8b4, d: 0x1a1a20, p: 0xf0a0b0 }); P.px(tx, ty, 0xd0d0da); for (let k = 0; k < 5; k++) P.px(tx - 2 - k, ty + 1 + (k & 1), 0x7a7a88); }
    else if (typ === 'boll') { P.hl(tx, ty + 3, 6, SKUGGA, 0.3); spr(P, tx - 1, ty - 2, ['.kkk.', 'klrrk', 'krrdk', 'krddk', '.kkk.'], { k: 0x6a1a32, l: 0xf8a0c8, r: 0xd84a6a, d: 0x9a2a4a }); }
    else { P.vl(tx, ty, 6, 0xc8a060); P.px(tx + 1, ty + 6, SKUGGA, 0.3); spr(P, tx - 1, ty - 3, ['.y.', 'rbr', 'r.b'], { y: 0xf0c030, r: 0xd8343c, b: 0x3a7bd5 }); }
  }
}

// ---- det som står på golvet mot väggen: matskålarna, fontänen, bokhyllans fot, kakelugnen
function malaGolvSaker(P) {
  SKALAR.forEach((sx, i) => {
    const r = ramp([0xd84a6a, 0x3a7bd5, 0x46a35a, 0xf0c030][i]);
    markskugga(P, sx + 1, WALL_Y + 9, 7, 2);
    fyll(P, sx - 6, WALL_Y + 3, sx + 6, WALL_Y + 8, (X, Y) => { const w = Y === WALL_Y + 8 ? 4 : 6; if (Math.abs(X - sx) > w) return null; return Y === WALL_Y + 3 ? r[4] : (X === sx - w) ? r[3] : (X === sx + w) ? r[1] : Y === WALL_Y + 8 ? r[1] : r[2]; });
    P.hl(sx - 4, WALL_Y + 4, 9, i % 2 ? 0xc89a5a : 0x7a4a24); P.px(sx - 2, WALL_Y + 4, 0xf0d8a0); P.px(sx + 2, WALL_Y + 4, mul(0xc89a5a, 0.8));
  });
  { const fx = FONTAN.x, fy = FONTAN.y;
    markskugga(P, fx + 1, fy + 1, 9, 2);
    fyll(P, fx - 7, fy - 8, fx + 7, fy, (X, Y) => (Y === fy - 8 ? ZINK[4] : Y === fy ? ZINK[0] : X === fx - 7 ? ZINK[4] : X === fx + 7 ? ZINK[1] : Y < fy - 5 ? ZINK[3] : ZINK[2]));
    fyll(P, fx - 5, fy - 7, fx + 5, fy - 6, (X, Y) => (Y === fy - 7 ? VATTEN[2] : VATTEN[3]));
    P.rect(fx - 2, fy - 13, 4, 6, ZINK[2]); P.vl(fx - 2, fy - 13, 6, ZINK[4]); P.vl(fx + 1, fy - 13, 6, ZINK[1]);
    P.px(fx, fy - 14, VATTEN[4]); P.px(fx - 1, fy - 15, VATTEN[3]); P.px(fx + 1, fy - 15, VATTEN[3]); P.px(fx - 2, fy - 14, VATTEN[2]); P.px(fx + 2, fy - 14, VATTEN[2]);
    P.box(fx - 8, fy - 9, 17, 10, ZINK[0]); }
  markskugga(P, (HYLLA.x0 + HYLLA.x1) / 2 + 3, WALL_Y + 4, (HYLLA.x1 - HYLLA.x0) / 2 + 2, 2, 0.34);
  // kakelugnen i hörnet: vitt kakel med fas och blå dekor, krönet, mässingsluckan (elden i ritaKafeLiv), vedluckan
  const u0 = UGN.x0, u1 = UGN.x1;
  P.darken(u0 - 3, UGN.y - 1, 3, 3, 0.7);
  fyll(P, u0, 12, u1, UGN.y, (X, Y) => {
    const tx = (X - u0) % 8, ty = (Y - 12) % 8;
    if (tx === 7 || ty === 7) return KAK[1];
    if (tx === 0 || ty === 0) return KAK[4];
    if (tx === 6 || ty === 6) return KAK[2];
    if (tx >= 2 && tx <= 4 && ty >= 2 && ty <= 4 && (tx === 3 || ty === 3)) return (tx === 3 && ty === 3) ? KBLA[3] : KBLA[2];
    return X > u1 - 6 ? KAK[2] : KAK[3];
  });
  P.vl(u0 - 1, 10, UGN.y - 9, KAK[0]); P.vl(u1 + 1, 10, UGN.y - 9, KAK[0]);
  for (let j = 0; j < 6; j++) P.hl(u0 - 3 + j, 4 + j, u1 - u0 + 7 - j * 2, j === 0 ? KAK[0] : j === 1 ? KAK[4] : j === 5 ? KAK[1] : KAK[3]);
  P.hl(u0 - 2, 10, u1 - u0 + 5, KBLA[2]); P.hl(u0 - 2, 11, u1 - u0 + 5, KAK[1]);
  fyll(P, u0 + 6, UGN.y - 35, u1 - 6, UGN.y - 15, (X, Y) => (X === u0 + 6 || Y === UGN.y - 35) ? MASS[4] : (X === u1 - 6 || Y === UGN.y - 15) ? MASS[1] : (X === u0 + 7 || X === u1 - 7 || Y === UGN.y - 34 || Y === UGN.y - 16) ? MASS[2] : 0x1a0c08);
  P.px(u1 - 9, UGN.y - 25, MASS[4]); P.px(u1 - 9, UGN.y - 24, MASS[1]);
  fyll(P, u0 + 4, UGN.y - 9, u1 - 4, UGN.y - 2, (X, Y) => (Y === UGN.y - 9 ? MASS[4] : Y === UGN.y - 2 ? MASS[0] : (X - u0) % 3 === 0 ? MASS[1] : MASS[2]));
  fyll(P, u0 - 2, UGN.y + 1, u1 + 2, UGN.y + 3, (X, Y) => Y === UGN.y + 1 ? 0xb4aea4 : Y === UGN.y + 2 ? 0x969088 : 0x56524c);
}

// ================= det som rör sig (varje bildruta) =================
let GLOD = null;   // kakelugnens sken: en pixlig ljusfläck i steg, målad en gång
export function ritaKafeLiv(ctx, t) {
  const R = (c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  // ljusslingan: varannan lampa tänd, vandrar
  for (let x = 4; x < W; x += 10) { const on = (Math.floor(t * 2) + (x / 10)) % 3 !== 0; const y = 7 + Math.round(Math.sin(x / 5) * 1.5); R(on ? ['#ffe08a', '#ff9ac4', '#9ad8ff', '#a8ff9a'][(x / 10) % 4] : '#6a5644', x, y, 2, 2); if (on) R('#fffbe8', x, y, 1, 1); }
  // kattklockan: ögonen tittar fram och tillbaka, svansen pendlar
  const o = Math.round(Math.sin(t * 3.2)), kcx = KLOCKA_X;
  for (const ex of [kcx - 3, kcx + 2]) { R('#f4f1ea', ex - 1, 13, 3, 2); R('#22202a', ex + o, 13, 1, 2); }
  const sv = Math.sin(t * 3.2) * 2; for (let j = 0; j < 5; j++) R(j === 4 ? '#3e3848' : '#24202c', kcx + Math.round(sv * j / 5), 29 + j, 2, 1);
  // elden i kakelugnen: flammor bakom luckan, glöd och skenet
  const ux = (UGN.x0 + UGN.x1) >> 1, uy = UGN.y - 17;
  for (let k = 0; k < 6; k++) { const ph = t * 7 + k * 1.3, h = 4 + Math.round(Math.sin(ph) * 2 + Math.sin(ph * 2.3) * 1.5), x = ux - 5 + k * 2; for (let j = 0; j < h; j++) R(j < h - 3 ? '#ffe060' : j < h - 1 ? '#ff8a20' : '#d83a1a', x, uy - j, 2, 1); }
  R('#ff6a20', ux - 6, uy, 12, 1); R('#8a2a10', ux - 6, uy + 1, 12, 1); if (Math.floor(t * 9) % 4 === 0) R('#fff0a0', ux - 2 + (Math.floor(t * 5) % 3), uy - 9, 1, 1);
  if (!GLOD) { const P = new Pix(56, 56); P.ell(28, 28, 27, 27, 0xffa050, 0.34, 4); GLOD = P.flush(); }
  ctx.globalAlpha = 0.85 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.05; ctx.drawImage(GLOD, ux - 28, uy - 32); ctx.globalAlpha = 1;
}

// ================= möblerna på golvet (cachade bilder) =================
const S = new Map();
// en bild i rummets koordinater: (x0, y0) är bildens övre vänstra hörn; ritas med en förskjutning (dx, dy)
function bild(key, x0, y0, w, h, fn) { let s = S.get(key); if (!s) { const P = new Pix(w, h, x0, y0); fn(P); s = { img: P.flush(), x0, y0 }; S.set(key, s); } return s; }
const lagg = (ctx, s, dx = 0, dy = 0) => ctx.drawImage(s.img, Math.round(s.x0 + dx), Math.round(s.y0 + dy));

// 🐈 klösträdet: plyschfot, sisalpelare, fyra hyllor i lila matta och kojan högst upp
export function ritaTrad(ctx) {
  const { x, y } = TRAD;
  lagg(ctx, bild('trad', x - 20, y - 62, 42, 66, (P) => {
    markskugga(P, x + 2, y + 1, 17, 3);
    kloss(P, x - 14, y - 4, 28, 4, PLYS, PLYS[0]);
    for (let yy = y - 58; yy < y - 4; yy++) for (let i = -2; i <= 2; i++) P.px(x + i, yy, i === -2 ? SISAL[3] : i === 2 ? SISAL[0] : ((yy + i) % 3 === 0) ? SISAL[1] : i === -1 ? SISAL[4] : SISAL[2]);
    P.vl(x - 3, y - 58, 54, SISAL[0]); P.vl(x + 3, y - 58, 54, SISAL[0]);
    for (const [px, py, w] of [[x - 16, y - 18, 16], [x + 2, y - 32, 16], [x - 12, y - 44, 18], [x - 2, y - 58, 20]]) {
      P.darken(px + 2, py + 5, w - 2, 1, 0.7);
      kloss(P, px, py, w, 4, LILA, LILA[0]);
      for (let i = 2; i < w - 2; i += 3) P.px(px + i, py + 2, LILA[3]);
    }
    kloss(P, x + 10, y - 56, 7, 11, LILA, LILA[0]); fyll(P, x + 11, y - 53, x + 14, y - 47, (X, Y) => (Y === y - 53 && (X === x + 11 || X === x + 14)) ? LILA[2] : X === x + 11 ? 0x2a1a30 : 0x140c18);
    P.vl(x + 14, y - 31, 8, 0xf0c040); P.px(x + 14, y - 31, 0xfff0a0);
    spr(P, x + 12, y - 23, ['.k.', 'krk', 'krk', '.k.'], { k: 0x6a1420, r: 0xd8343c }); P.px(x + 13, y - 22, 0xf08a8a);
    P.vl(x - 8, y - 14, 5, 0xf06aa0); spr(P, x - 10, y - 9, ['kkkk', 'kyyk', '.kk.'], { k: 0x8a6418, y: 0xf0c030 });
  }));
}
// ☕ disken: fronten i pärlspont, bänkskivan, glasmontern med bakelser, espressomaskinen, kassan och dricksburken
// (Kerstin ritas av scenen innan disken, så att hon står bakom den; ångan från maskinen ritas också av scenen)
export function ritaDisk(ctx) {
  const d = DISK;
  lagg(ctx, bild('disk', d.x - 4, d.y - 10, d.w + 10, d.h + 14, (P) => {
    markskugga(P, d.x + d.w / 2 + 3, d.y + d.h, d.w / 2 + 2, 3, 0.32);
    // fronten
    fyll(P, d.x, d.y + 10, d.x + d.w - 1, d.y + d.h - 4, (X, Y) => { const m = (X - d.x) % 6; return X === d.x ? MORK[1] : X === d.x + d.w - 1 ? MORK[0] : Y === d.y + 10 ? MORK[1] : m === 0 ? MORK[1] : m === 1 ? EK[4] : m === 4 ? EK[2] : EK[3]; });
    fyll(P, d.x, d.y + d.h - 3, d.x + d.w - 1, d.y + d.h - 1, (X, Y) => Y === d.y + d.h - 3 ? MORK[3] : Y === d.y + d.h - 1 ? MORK[0] : MORK[2]);
    // tassen på fronten, i mässing
    spr(P, d.x + d.w / 2 - 3, d.y + 13, ['m.m.m', '.....', '.mmm.', 'mmmmm', '.mmm.'], { m: MASS[3] }); P.px(d.x + d.w / 2 - 1, d.y + 16, MASS[4]);
    // bänkskivan: ljus ovansida, framkant, skugga under
    P.hl(d.x - 3, d.y + 5, d.w + 6, MORK[1]);
    P.hl(d.x - 2, d.y + 6, d.w + 4, EK[4]); P.hl(d.x - 2, d.y + 7, d.w + 4, EK[3]); P.hl(d.x - 2, d.y + 8, d.w + 4, EK[2]); P.hl(d.x - 2, d.y + 9, d.w + 4, MORK[1]);
    P.px(d.x - 3, d.y + 6, MORK[1]); P.px(d.x - 3, d.y + 7, MORK[1]); P.px(d.x - 3, d.y + 8, MORK[1]); P.px(d.x + d.w + 2, d.y + 6, MORK[1]); P.px(d.x + d.w + 2, d.y + 7, MORK[1]); P.px(d.x + d.w + 2, d.y + 8, MORK[1]);
    // glasmontern med bakelser: prinsesstårta, chokladbollar, kanelbullar, kattkakor
    const gx = d.x + 4, gy = d.y - 5;
    fyll(P, gx, gy, gx + 36, gy + 11, (X, Y) => (Y === gy || X === gx || X === gx + 36) ? ZINK[3] : Y === gy + 11 ? ZINK[1] : Y === gy + 7 ? 0xe8eef0 : null);
    P.rect(gx + 1, gy + 1, 35, 6, GLAS[3], 0.45); P.rect(gx + 1, gy + 8, 35, 3, GLAS[3], 0.3);
    spr(P, gx + 3, gy + 2, ['.ggg.', 'gpggg', 'ggggg', 'wwwww'], { g: 0x8ad89a, p: 0xf06aa0, w: 0xfff6e8 }); P.hl(gx + 3, gy + 2, 3, 0xb8f0c0);
    for (let k = 0; k < 3; k++) spr(P, gx + 11 + k * 4, gy + 4, ['kwk', 'kkk'], { k: 0x5a3420, w: 0xf4f1ea });
    for (let k = 0; k < 2; k++) spr(P, gx + 23 + k * 6, gy + 3, ['.bbb.', 'bdlbb', 'bbbbb'], { b: k ? 0xc8803a : 0xd89a4a, d: 0x8a4a1e, l: 0xf0c890 });
    spr(P, gx + 22, gy + 1, ['y..y', 'yyyy'], { y: 0xe0a030 });
    for (let k = 0; k < 5; k++) P.px(gx + 2 + k, gy + 6 - k, 0xffffff, 0.7);
    // espressomaskinen i krom och svart, med rödgröna lampor och två koppar
    const ex = d.x + 48, ey = d.y - 8;
    kloss(P, ex, ey, 16, 14, ramp(0x3a3a46), KONTUR);
    fyll(P, ex + 1, ey + 1, ex + 14, ey + 3, (X, Y) => Y === ey + 1 ? ZINK[4] : X < ex + 4 ? ZINK[4] : ZINK[3]);
    P.px(ex + 2, ey + 5, 0xe04848); P.px(ex + 13, ey + 5, 0x46c35a);
    for (const cx of [ex + 3, ex + 10]) { P.rect(cx, ey + 6, 3, 2, ZINK[2]); P.px(cx, ey + 6, ZINK[4]); P.rect(cx, ey + 10, 3, 3, 0xf4f1ea); P.px(cx + 2, ey + 12, 0xc8c4bc); P.px(cx + 3, ey + 11, 0xf4f1ea); }
    // kassan
    const kx = d.x + 68;
    kloss(P, kx, d.y - 1, 10, 7, ramp(0x3a3a46), KONTUR); P.rect(kx + 2, d.y, 6, 3, 0x8ad8ff); P.hl(kx + 2, d.y, 6, 0xc8f0ff); P.hl(kx + 2, d.y + 4, 6, 0xf0c030);
    // dricksburken KATTMAT
    fyll(P, d.x + 80, d.y - 2, d.x + 84, d.y + 5, (X, Y) => Y === d.y - 2 ? EK[3] : X === d.x + 80 ? 0xf4fafc : X === d.x + 84 ? 0xa8c4cc : Y > d.y + 1 ? 0xf0c030 : 0xd8e8f0);
    P.px(d.x + 82, d.y + 3, 0xfff0a0);
  }));
}
// 🪑 bordet med två stolar (tygduk på de fyrkantiga, marmorskiva på det runda), en vas och menyn
export function ritaBord(ctx, B) {
  lagg(ctx, bild('bord|' + (B.rund ? 'r' : 'f'), -22, -22, 46, 26, (P) => {
    markskugga(P, 2, 1, 13, 2.5);
    for (const s of [-1, 1]) {   // bistrostolarna i böjträ med röd sits
      const cx = s * 15;
      P.darken(cx - 3, 0, 8, 1, 0.75);
      for (let j = 0; j < 8; j++) P.px(cx + (s < 0 ? -4 : 3), -16 + j, MORK[2]);
      P.px(cx + (s < 0 ? -5 : 4), -16, MORK[1]); P.px(cx + (s < 0 ? -3 : 2), -15, MORK[3]);
      P.hl(cx - 4, -10, 8, 0xe86a7a); P.hl(cx - 4, -9, 8, 0xc84a5a); P.hl(cx - 4, -8, 8, MORK[1]);
      P.vl(cx - 4, -7, 7, MORK[2]); P.vl(cx + 3, -7, 7, MORK[1]); P.vl(cx - 3, -7, 6, MORK[3]); P.hl(cx - 4, -3, 8, MORK[1]);
    }
    P.rect(-1, -10, 2, 10, MORK[1]); P.vl(-1, -10, 10, MORK[3]); P.hl(-5, -1, 10, MORK[0]); P.hl(-4, -2, 8, MORK[2]);
    if (B.rund) {
      const M = [0x9a9690, 0xc4c0b8, 0xe0dcd4, 0xf0ece6, 0xfcfaf6];
      for (let j = 0; j < 6; j++) { const w = [8, 11, 12, 12, 11, 8][j]; for (let i = -w; i < w; i++) P.px(i, -16 + j, j === 0 ? M[4] : j === 5 ? M[1] : i === -w ? M[3] : i === w - 1 ? M[1] : (i + j * 3) % 7 === 0 ? M[2] : M[3]); }
      for (let i = -11; i < 11; i++) P.px(i, -10, MASS[2]);
      P.hl(-8, -17, 16, KONTUR); P.px(-9, -16, KONTUR); P.px(8, -16, KONTUR);
    } else {
      fyll(P, -11, -15, 10, -10, (X, Y) => Y === -15 ? 0xffffff : Y === -14 ? 0xf4f1ea : Y === -10 ? 0xc8303a : X === -11 ? 0xf8f6f0 : ((X >> 1) + (Y >> 1)) & 1 ? 0xe8484a : 0xf4f1ea);
      for (let i = -11; i <= 10; i += 3) P.px(i, -9, 0xc8303a);
      P.hl(-11, -16, 22, KONTUR);
    }
    spr(P, -4, -20, ['.g.', 'rgr', '.w.', 'wbw', '.w.'], { g: BLAD[3], r: 0xd8343c, w: 0xf4f1ea, b: 0xb4c8d4 });
    spr(P, 4, -18, ['kkkk', 'kwwk', 'kkkk'], { k: 0x3a2a2a, w: 0xf4f1ea });
  }), B.x, B.y);
}
// 🛋️ sammetssoffan med knappar, armstöd, kuddar och en randig filt
export function ritaSoffa(ctx) {
  const { x, y } = SOFFA;
  lagg(ctx, bild('soffa', x - 5, y - 24, 74, 28, (P) => {
    markskugga(P, x + 34, y + 1, 34, 2.5, 0.32);
    fyll(P, x, y - 22, x + 63, y - 11, (X, Y) => Y === y - 22 ? SAMT[4] : Y === y - 21 ? SAMT[3] : Y === y - 11 ? SAMT[1] : ((X - x - 8) % 16 === 0 && Y === y - 18) ? SAMT[0] : SAMT[2]);
    for (let i = 0; i < 4; i++) { P.px(x + 8 + i * 16, y - 18, SAMT[0]); P.px(x + 9 + i * 16, y - 18, SAMT[3]); }
    for (const ax of [x - 3, x + 61]) fyll(P, ax, y - 16, ax + 5, y - 2, (X, Y) => Y === y - 16 ? SAMT[4] : Y === y - 15 ? SAMT[3] : X === ax ? SAMT[3] : X === ax + 5 ? SAMT[1] : SAMT[2]);
    for (const sx of [x + 2, x + 33]) fyll(P, sx, y - 11, sx + 28, y - 4, (X, Y) => Y === y - 11 ? SAMT[4] : Y === y - 4 ? SAMT[0] : X === sx ? SAMT[3] : X === sx + 28 ? SAMT[1] : Y > y - 7 ? SAMT[2] : SAMT[3]);
    P.hl(x + 2, y - 3, 60, SAMT[0]);
    P.box(x - 4, y - 23, 72, 22, KONTUR); P.erase(x - 4, y - 23, 1, 1); P.erase(x + 67, y - 23, 1, 1);
    for (const lx of [x + 1, x + 60]) { P.rect(lx, y - 2, 3, 3, MORK[1]); P.px(lx, y - 2, MORK[3]); }
    kloss(P, x + 6, y - 19, 8, 6, ramp(0xf0c040), mul(0xf0c040, 0.5)); kloss(P, x + 50, y - 19, 8, 6, ramp(0x62c8a0), mul(0x62c8a0, 0.5));
    fyll(P, x + 20, y - 21, x + 33, y - 14, (X, Y) => Y === y - 21 ? 0xffffff : Y === y - 14 ? 0xc8c4bc : (Y === y - 19 || Y === y - 16) ? (X === x + 33 ? 0x9a2a3a : 0xd84a6a) : X === x + 33 ? 0xc8c4bc : X === x + 20 ? 0xffffff : 0xece8de);
    for (let i = 0; i < 5; i++) P.px(x + 21 + i * 3, y - 13, 0xece8de);
  }));
}
// 🪴 krukväxten vid disken: terrakottakruka med kant och stora blad i tre toner
export function ritaVaxt(ctx, x, y) {
  lagg(ctx, bild('vaxt', -14, -32, 30, 36, (P) => {
    markskugga(P, 2, 1, 8, 2);
    fyll(P, -6, -10, 5, 0, (X, Y) => Y === -10 ? TERRA[4] : Y === -9 ? TERRA[3] : Y === 0 ? TERRA[0] : X === -6 ? TERRA[3] : X >= 4 ? TERRA[1] : TERRA[2]);
    P.box(-7, -11, 14, 12, TERRA[0]); P.hl(-5, -6, 2, TERRA[4]);
    for (let k = 0; k < 9; k++) {
      const a = -Math.PI / 2 + (k - 4) * 0.34, L = 12 + (k % 3) * 5;
      for (let s = 2; s < L; s++) {
        const X = Math.round(Math.cos(a) * s), Y = Math.round(-10 + Math.sin(a) * s * 0.9);
        if (s > L - 7) { for (let j = -2; j <= 1; j++) P.px(X + j, Y, j === -2 ? BLAD[4] : j === 1 ? BLAD[1] : BLAD[3]); P.px(X - 1, Y - 1, BLAD[2]); }
        else P.px(X, Y, k % 2 ? BLAD[1] : BLAD[2]);
      }
    }
  }), x, y);
}
// 💡 golvlampan med tygskärm vid soffan
export function ritaGolvlampa(ctx, x, y) {
  lagg(ctx, bild('golvlampa', -14, -54, 30, 58, (P) => {
    P.ell(0, -40, 14, 13, 0xfff0c0, 0.22, 3);
    markskugga(P, 2, 0, 6, 1.5);
    P.rect(-4, -2, 8, 2, JARN[2]); P.hl(-4, -2, 8, JARN[4]); P.hl(-5, 0, 10, JARN[0]);
    P.vl(0, -40, 38, JARN[2]); P.vl(1, -40, 38, JARN[0]); P.rect(-1, -22, 3, 1, MASS[3]);
    fyll(P, -6, -50, 6, -41, (X, Y) => { const w = 5 + (Y + 50) * 0.12; if (Math.abs(X) > w + 0.5) return null; return Y === -50 ? 0xfff6dc : Y === -41 ? 0xd8b880 : X < -w + 2 ? 0xfff2d0 : X > w - 2 ? 0xe0c088 : 0xf4e0b0; });
    for (let i = 0; i < 3; i++) P.vl(-4 + i * 4, -47, 4, 0xe8c890);
    P.hl(-5, -40, 11, 0xfffbe8);
  }), x, y);
}
// 🧺 kattkorgen i flätad vide med en rosa dyna
export function ritaKorg(ctx, K) {
  lagg(ctx, bild('korg', -12, -9, 26, 13, (P) => {
    markskugga(P, 2, 0, 11, 2);
    const V = [0x6a4420, 0x8a5a30, 0xb8894a, 0xd8a96a, 0xecc890];
    fyll(P, -10, -6, 9, -1, (X, Y) => Y === -6 ? V[4] : Y === -1 ? V[1] : X === -10 ? V[3] : X === 9 ? V[1] : ((X + Y * 2) % 4 < 2) ? V[3] : V[2]);
    P.box(-11, -7, 22, 7, V[0]);
    P.hl(-8, -8, 16, 0xf8d8e4); P.hl(-8, -7, 16, 0xe8b8c8); P.px(-9, -7, 0xc898a8); P.px(8, -7, 0xc898a8);
  }), K.x, K.y);
}
// 🧶 garnnystanet som rullar fram och tillbaka
export function ritaGarn(ctx, x, y, t) {
  lagg(ctx, bild('garn', -3, -5, 8, 6, (P) => { spr(P, -3, -5, ['.kkk.', 'klrrk', 'krdrk', 'krrdk', '.kkk.'], { k: 0x7a1a4a, l: 0xf8a0d0, r: 0xd84a8a, d: 0xa83068 }); P.hl(-2, 0, 6, SKUGGA, 0.3); }), x, y);
  ctx.fillStyle = '#d84a8a'; ctx.fillRect(Math.round(x) + 2, Math.round(y) - 1 + Math.round(Math.sin(t)), 8, 1);
}
// 🪟 fönsterbänken (en låg sittbänk under fönstret) med fyra sittdynor
export function ritaFonsterbank(ctx) {
  const x0 = FONSTER.x0 - 6, x1 = FONSTER.x1 + 6, y = FONSTER.y;
  lagg(ctx, bild('fbank', x0 - 2, y - 3, x1 - x0 + 6, 20, (P) => {
    P.darken(x0 + 2, y + 14, x1 - x0, 2, 0.7);
    P.hl(x0, y, x1 - x0, EK[4]); P.hl(x0, y + 1, x1 - x0, EK[3]); P.hl(x0, y + 2, x1 - x0, EK[3]); P.hl(x0, y + 3, x1 - x0, MORK[1]);
    fyll(P, x0 + 2, y + 4, x1 - 3, y + 13, (X, Y) => { const m = (X - x0 - 2) % 22; return Y === y + 13 ? MORK[0] : X === x0 + 2 ? EK[3] : X === x1 - 3 ? MORK[1] : (m === 0 || m === 21) ? MORK[2] : (Y === y + 5 || Y === y + 11) ? EK[1] : EK[2]; });
    P.box(x0 - 1, y - 1, x1 - x0 + 2, 5, MORK[0]); P.vl(x0 + 1, y + 4, 10, MORK[0]); P.vl(x1 - 2, y + 4, 10, MORK[0]);
    for (let i = 0; i < 4; i++) { const r = ramp(i % 2 ? 0xd84a6a : 0xf0c030), dx = FONSTER.x0 + 4 + i * 28; P.hl(dx, y - 2, 10, r[4]); P.hl(dx, y - 1, 10, r[2]); P.px(dx - 1, y - 1, r[0]); P.px(dx + 10, y - 1, r[0]); P.px(dx + 4, y - 1, r[1]); }
  }));
}
// 🐟 akvariet på skåpet: skåpet och vattnet med sand, sten och skattkista är cachade; växterna, fiskarna och
// bubblorna rör sig, glaset med reflexer läggs över
export function ritaAkvarium(ctx, A, t) {
  const R = (c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  const x0 = A.x - (A.w >> 1), y = A.y, ty0 = y - 32, ty1 = y - 15;
  lagg(ctx, bild('akv', x0 - 2, y - 38, A.w + 6, 42, (P) => {
    markskugga(P, A.x + 3, y + 1, A.w / 2 + 2, 2.5, 0.32);
    // skåpet med två luckor
    fyll(P, x0, y - 14, x0 + A.w - 1, y - 1, (X, Y) => Y === y - 14 ? EK[4] : Y === y - 13 ? EK[3] : Y === y - 1 ? MORK[0] : X === x0 ? EK[2] : X === x0 + A.w - 1 ? MORK[1] : X === A.x || X === A.x - 1 ? MORK[1] : (Y === y - 11 || Y === y - 3) ? MORK[3] : MORK[3 - ((X - x0) % 6 === 0 ? 1 : 0)]);
    P.box(x0 - 1, y - 15, A.w + 2, 15, KONTUR);
    P.rect(A.x - 4, y - 9, 2, 2, MASS[3]); P.rect(A.x + 2, y - 9, 2, 2, MASS[3]); P.px(A.x - 4, y - 9, MASS[4]); P.px(A.x + 2, y - 9, MASS[4]);
    // vattnet i fyra platta band, sanden, stenarna och skattkistan
    fyll(P, x0 + 2, ty0, x0 + A.w - 3, ty1 - 1, (X, Y) => { const u = (Y - ty0) / (ty1 - ty0); return u < 0.12 ? VATTEN[4] : u < 0.4 ? VATTEN[3] : u < 0.7 ? VATTEN[2] : VATTEN[1]; });
    fyll(P, x0 + 2, ty1 - 3, x0 + A.w - 3, ty1 - 1, (X, Y) => Y === ty1 - 3 ? ((X & 3) ? 0xf0d890 : null) : Y === ty1 - 2 ? 0xe8c070 : 0xc8a050);
    spr(P, x0 + 14, ty1 - 5, ['.ss.', 'sdds'], { s: 0x9a9aa4, d: 0x6a6a74 });
    const kx = x0 + A.w - 12; fyll(P, kx, ty1 - 7, kx + 6, ty1 - 3, (X, Y) => Y === ty1 - 7 ? MASS[3] : X === kx || X === kx + 6 ? MORK[0] : Y === ty1 - 5 ? MASS[2] : MORK[3]); P.px(kx + 3, ty1 - 5, 0xfff6c0);
    // locket med lampan
    P.rect(x0 + 1, ty0 - 2, A.w - 2, 2, 0x3a3a46); P.hl(x0 + 1, ty0 - 2, A.w - 2, 0x5a5a68); P.rect(x0 + 6, ty0 - 5, 10, 3, 0x2a2a34); P.hl(x0 + 6, ty0 - 5, 10, 0x4a4a58); P.px(x0 + 8, ty0 - 4, 0x8ad8ff);
  }));
  for (let j = 0; j < 9; j++) { R('#2e8a3a', x0 + 6 + Math.round(Math.sin(t * 2 + j * 0.6)), ty1 - 4 - j, 1, 1); R(j % 3 ? '#3ea848' : '#6ad070', x0 + 9 + Math.round(Math.sin(t * 2.3 + j * 0.5)), ty1 - 4 - j, 1, 1); }
  for (let k = 0; k < 3; k++) { const u = (t * 0.25 + k / 3) % 1, fx = x0 + 4 + (Math.sin(u * Math.PI * 2 + k) * 0.5 + 0.5) * (A.w - 12), fy = ty0 + 4 + k * 4 + Math.sin(t * 2 + k) * 1.5, dir = Math.cos(u * Math.PI * 2 + k) > 0 ? 1 : -1, c = ['#f08a2a', '#f0c030', '#e04848'][k], m = ['#b85a14', '#b88a14', '#a82830'][k]; R(c, fx, fy, 4, 2); R(m, fx, fy + 1, 4, 1); R(c, fx + (dir > 0 ? -1 : 4), fy, 1, 1); R(m, fx + (dir > 0 ? -1 : 4), fy + 1, 1, 1); R('#1a1a24', fx + (dir > 0 ? 3 : 0), fy, 1, 1); }
  for (let k = 0; k < 4; k++) { const u = (t * 0.6 + k / 4) % 1; R('rgba(255,255,255,.7)', x0 + A.w - 16 + (k % 2) * 2, ty1 - 4 - u * 13, 1, 1); }
  lagg(ctx, bild('akvglas', x0, ty0 - 1, A.w, ty1 - ty0 + 2, (P) => {
    P.hl(x0, ty0 - 1, A.w, 0x6a7a84); P.vl(x0, ty0 - 1, ty1 - ty0 + 1, 0x9aaab4); P.vl(x0 + 1, ty0, ty1 - ty0, 0xc8dce4, 0.6); P.vl(x0 + A.w - 1, ty0 - 1, ty1 - ty0 + 1, 0x4a5a64); P.vl(x0 + A.w - 2, ty0, ty1 - ty0, 0x6a8090, 0.6);
    P.hl(x0 + 2, ty0, A.w - 4, 0xffffff, 0.35);
    for (let k = 0; k < 6; k++) { P.px(x0 + 4 + k, ty0 + 8 - k, 0xffffff, 0.5); P.px(x0 + 7 + k, ty0 + 8 - k, 0xffffff, 0.3); }
  }));
}
// 🛖 tygtunneln på golvet (en katt tittar ut – ritas av scenen i öppningen)
export function ritaTunnel(ctx, T) {
  lagg(ctx, bild('tunnel', T.x - 26, T.y - 18, 54, 22, (P) => {
    markskugga(P, T.x + 3, T.y, 24, 2.5, 0.32);
    const B = [0x1c3466, 0x2a4a8a, 0x3a6ad0, 0x5a8ae8, 0x8aaef0];
    for (let j = 0; j < 16; j++) {
      const w = Math.round(Math.sqrt(1 - ((j - 8) / 8.5) ** 2) * 22);
      for (let i = -w; i < w; i++) { const ring = ((i + 22) % 7) === 0; P.px(T.x + i, T.y - 16 + j, i === -w || i === w - 1 || j === 0 ? B[0] : ring ? B[1] : j < 3 ? B[4] : j < 6 ? B[3] : j > 12 ? B[1] : B[2]); }
    }
    for (let j = 0; j < 12; j++) { const w = Math.round(Math.sqrt(1 - ((j - 6) / 6.5) ** 2) * 5); for (let i = -w; i < w; i++) P.px(T.x - 18 + i, T.y - 14 + j, i === -w ? B[0] : i === w - 1 ? B[2] : 0x0e0c14); }
  }));
}
// ⛺ katt-tältet i gul-vit rand (en katt sover inne i det – scenen ritar den i öppningen)
export function ritaTalt(ctx, T) {
  lagg(ctx, bild('talt', T.x - 18, T.y - 34, 38, 37, (P) => {
    markskugga(P, T.x + 3, T.y, 16, 2.5, 0.32);
    const Y = [0x8a6418, 0xc89a20, 0xf0c040, 0xf8dc80, 0xfff4c8];
    for (let j = 0; j < 30; j++) { const half = Math.round(j * 0.5) + 1; for (let i = -half; i <= half; i++) { const s = (i + half + j) % 6 < 3; P.px(T.x + i, T.y - 30 + j, i === -half || i === half ? Y[0] : i === -half + 1 ? (s ? Y[3] : Y[4]) : i >= half - 2 ? (s ? Y[1] : 0xd8ccb0) : s ? Y[2] : 0xf8f0d8); } }
    for (let j = 0; j < 14; j++) { const half = Math.max(0, Math.round((j - 2) * 0.4)); for (let i = -half; i <= half; i++) P.px(T.x + i, T.y - 14 + j, i === -half && half > 0 ? 0x3a2418 : 0x140e0c); }
    P.vl(T.x - 1, T.y - 34, 5, MORK[2]); spr(P, T.x, T.y - 34, ['rrrr.', 'rlrrr', 'rrr..'], { r: 0xd8343c, l: 0xf08a8a });
  }));
}
// 🧸 kattungehagen: ett lågt staket av vita spjälor (bak och fram – ungarna ritas emellan), en filt, en kudde och en boll
export function ritaHageBak(ctx, Hg) {
  lagg(ctx, bild('hagebak', Hg.x0 - 1, Hg.y0 - 11, Hg.x1 - Hg.x0 + 4, Hg.y1 - Hg.y0 + 12, (P) => {
    fyll(P, Hg.x0, Hg.y0 + 2, Hg.x1, Hg.y1 - 1, (X, Y) => (Y === Hg.y0 + 2 ? 0xc8b898 : ((X >> 2) + (Y >> 2)) & 1 ? 0xe0d0b0 : 0xd4c4a2));
    spjalor(P, Hg, Hg.y0);
    kloss(P, Hg.x0 + 8, Hg.y1 - 8, 10, 5, ramp(0xf06aa0), mul(0xf06aa0, 0.5));
    spr(P, Hg.x1 - 16, Hg.y1 - 7, ['.kk.', 'klbk', 'kbdk', '.kk.'], { k: 0x1c3466, l: 0x8ad8ff, b: 0x3a7bd5, d: 0x26478a });
  }));
}
export function ritaHageFram(ctx, Hg) {
  lagg(ctx, bild('hagefram', Hg.x0 - 1, Hg.y1 - 19, Hg.x1 - Hg.x0 + 4, 24, (P) => {
    P.darken(Hg.x0 + 1, Hg.y1 + 2, Hg.x1 - Hg.x0 + 2, 2, 0.72);
    spjalor(P, Hg, Hg.y1);
    const s = $t('KATTUNGAR'), tw = textW(SMALL, s);
    kloss(P, Hg.x0 + 20, Hg.y1 - 18, tw + 6, 9, ramp(0xa8382a), KONTUR);
    text(P, SMALL, s, Hg.x0 + 23, Hg.y1 - 15, 0x6a1a14); text(P, SMALL, s, Hg.x0 + 23, Hg.y1 - 16, 0xfff6e0);
  }));
}
function spjalor(P, Hg, y) {
  const V = [0x8a867c, 0xb6b2a8, 0xd8d4ca, 0xefece3, 0xfffdf7];
  for (const ry of [y - 8, y - 3]) { P.hl(Hg.x0, ry, Hg.x1 - Hg.x0 + 2, V[3]); P.hl(Hg.x0, ry + 1, Hg.x1 - Hg.x0 + 2, V[1]); }
  for (let x = Hg.x0; x <= Hg.x1; x += 4) { P.vl(x, y - 10, 12, V[4]); P.vl(x + 1, y - 10, 12, V[2]); P.px(x, y - 11, V[1]); P.px(x + 1, y - 11, V[1]); P.vl(x + 2, y - 9, 11, V[0], 0.5); }
}
// 🪧 golvskylten KATTER ÄR GRATIS – FIKAT KOSTAR (en liten A-skylt med krittavla)
export function ritaGolvskylt(ctx, S0) {
  lagg(ctx, bild('golvskylt', S0.x - 9, S0.y - 24, 20, 27, (P) => {
    markskugga(P, S0.x + 2, S0.y, 8, 2);
    for (let j = 0; j < 22; j++) { const half = 5 + Math.round(j * 0.2); P.px(S0.x - half - 1, S0.y - 22 + j, EK[3]); P.px(S0.x + half, S0.y - 22 + j, MORK[1]); for (let i = -half; i < half; i++) P.px(S0.x + i, S0.y - 22 + j, i === -half ? 0x34403a : 0x24302a); }
    P.hl(S0.x - 6, S0.y - 23, 12, EK[4]); P.hl(S0.x - 6, S0.y - 22, 12, EK[2]);
    for (const [dy, w] of [[-19, 8], [-16, 6], [-13, 9], [-9, 7]]) P.hl(S0.x - 4, S0.y + dy, w, 0xe8e4dc);
    P.rect(S0.x - 3, S0.y - 6, 2, 2, 0xf0c030); spr(P, S0.x + 1, S0.y - 6, ['p.p', 'ppp'], { p: 0xf06aa0 });
  }));
}
