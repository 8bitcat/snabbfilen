// 🎅 TOMTELANDET – kartan och marken (Carl 2026-12-02: "lägga till tomtelandet att man kan åka dit, och arbeta i tomtens
// verkstad"). En egen plats som Skidbacken: TOMTEBUSSEN går hit från stadens hållplatser (city.js) under JULTIDEN
// (1 december–6 januari, tomtelandetOppet) och tillbaka från hållplatsen i byns västra ände.
//
// En snöig by längst i norr: överst skogen och fjällen (parallax) under norrskenet, sedan husraden – TOMTEMORS BAGERI
// (pepparkakor, glögg, julgröt), TOMTENS VERKSTAD (jobbet Tomtenissen, js/jobs/jobb-tomte.js) och TOMTENS STUGA – och
// framför dem torget: den stora julgranen med klappar, brevlådan för önskelistor, elden med bänkar, snögubben, släden
// och RENHAGEN längst i öster. Hela torget är gåbart.
//
// Scenen (js/scenes/tomtelandet.js) ritar: himlen + norrskenet + fjällen → marken (paintGround, en gång) → hus, granar,
// renar, nissar, spelaren y-sorterade (deko.js) → kvällens blå mörker och ljusen.
import { Pix, mix, hash, bayer } from '../core/floor-pix.js';

export const TW = 1320, TH = 420;
export const S = { TOP: 262, BOTTOM: 412, HUS: 270 };                                          // torget (gåbart) och husradens fot
export const HALLPLATS = { x: 70, y: 340 };
export const SKYLT = { x: 150, y: 276 };
export const BAGERI = { x: 210, y: S.HUS, w: 130, h: 72, door: { x0: 262, x1: 288 } };
export const VERKSTAD = { x: 560, y: S.HUS, w: 210, h: 96, door: { x0: 650, x1: 680 } };
export const TOMTESTUGA = { x: 850, y: S.HUS, w: 124, h: 76, door: { x0: 900, x1: 924 } };
export const JULGRAN = { x: 450, y: 338 };
export const BREVLADA = { x: 520, y: 300 };
export const ELD = { x: 360, y: 376 };
export const BANKAR = [[310, 396], [410, 396]];
export const SNOGUBBE = { x: 790, y: 384 };
export const TOMTEN = { x: 946, y: 296 };                                                      // tomten står utanför sin stuga
export const SLADE = { x: 1030, y: 330 };
export const RENHAGE = [1090, 286, 1290, 372];                                                 // x0, y0, x1, y1 (staketet)
export const RENGRIND = { x: 1090, y: 330 };                                                   // där man står och klappar
export const GRANAR = [
  [30, 286], [110, 400], [185, 300], [395, 290], [500, 284], [800, 284], [1010, 280], [1060, 400], [1300, 400], [1310, 280], [620, 404], [880, 404], [20, 398],
].map(([x, y]) => ({ x, y }));
export const LYKTOR = [[180, 330], [420, 300], [610, 330], [790, 318], [990, 372], [1070, 300]];

// jultiden: 1 december–6 januari (trettondagen). Provklocka: window.__presentNu (ms), som julkalendern och presenterna.
const nu = () => (typeof window !== 'undefined' && window.__presentNu) || Date.now();
export function tomtelandetOppet(t = nu()) { const d = new Date(t), m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() <= 6); }

export function hinder() {
  const o = [];
  for (const H of [BAGERI, VERKSTAD, TOMTESTUGA]) o.push([H.x, H.y - 30, H.door.x0 - 1, H.y - 2], [H.door.x1 + 1, H.y - 30, H.x + H.w, H.y - 2]);
  o.push([JULGRAN.x - 16, JULGRAN.y - 8, JULGRAN.x + 16, JULGRAN.y + 3], [BREVLADA.x - 5, BREVLADA.y - 3, BREVLADA.x + 5, BREVLADA.y + 1]);
  o.push([ELD.x - 12, ELD.y - 8, ELD.x + 12, ELD.y + 2], [SNOGUBBE.x - 8, SNOGUBBE.y - 6, SNOGUBBE.x + 8, SNOGUBBE.y + 1]);
  o.push([SLADE.x - 24, SLADE.y - 8, SLADE.x + 24, SLADE.y + 2], [TOMTEN.x - 6, TOMTEN.y - 4, TOMTEN.x + 6, TOMTEN.y + 1]);
  o.push([RENHAGE[0] + 4, RENHAGE[1] - 6, TW, RENHAGE[3] + 2]);                                // hagen (renarna går där, inte vi)
  for (const [x, y] of BANKAR) o.push([x - 15, y - 4, x + 16, y + 1]);
  for (const g of GRANAR) o.push([g.x - 4, g.y - 3, g.x + 5, g.y + 2]);
  for (const [x, y] of LYKTOR) o.push([x - 2, y - 2, x + 2, y + 1]);
  o.push([SKYLT.x - 8, SKYLT.y - 3, SKYLT.x + 8, SKYLT.y + 1]);
  return o;
}

// ---------------------------------------------------------------- marken (en gång)
const vnoise = (x, y, s, cell) => {
  const gx = Math.floor(x / cell), gy = Math.floor(y / cell), sm = (t) => t * t * (3 - 2 * t), u = sm(x / cell - gx), v = sm(y / cell - gy);
  const a = hash(gx, gy, s), b = hash(gx + 1, gy, s), c = hash(gx, gy + 1, s), d = hash(gx + 1, gy + 1, s);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
};
const SNO = [0xc8d8ec, 0xdce8f4, 0xeef4fa, 0xf8fbff];
export function paintGround() {
  const P = new Pix(TW, TH);
  // snön från skogsbrynet och ner: ljus med blå skuggor, glitter
  for (let y = 190; y < TH; y++) for (let x = 0; x < TW; x++) {
    const n = vnoise(x, y, 3, 60), k = Math.round(1.6 + (n - 0.5) * 2.2 + (hash(x >> 1, y >> 1, 4) - 0.5) * 0.6 + (bayer(x, y) - 0.5) * 0.5);
    let c = SNO[Math.min(3, Math.max(0, k))];
    if (hash(x, y, 5) > 0.985) c = 0xffffff;
    P.px(x, y, c);
  }
  // skogen bakom husen: mörka granar i rad, snö på grenarna
  for (let x = -10; x < TW + 10; x += 13) {
    const h = 44 + Math.round(hash(x, 1, 21) * 26), bx = x + Math.round(hash(x, 2, 21) * 6), by = 232 + Math.round(hash(x, 3, 21) * 14);
    for (let j = 0; j < h; j++) { const half = Math.round((j / h) * 9) + ((j % 7) < 2 ? 1 : 0); for (let i = -half; i <= half; i++) P.px(bx + i, by - h + j, (j % 7) < 2 && Math.abs(i) > half - 3 ? 0xe4eef8 : (i < 0 ? 0x24523a : 0x183a2a)); }
  }
  // skottade gångar: en längs husraden och en ner till hållplatsen, granen och hagen
  const gang = (x0, y0, x1, y1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) P.px(x, y, mix(0xd0dcea, 0xbccadc, hash(x >> 2, y >> 1, 11) * 0.5)); };
  gang(50, S.HUS + 10, 1090, S.HUS + 26); gang(60, 332, 1080, 346);
  for (const H of [BAGERI, VERKSTAD, TOMTESTUGA]) gang(H.door.x0 - 3, S.HUS, H.door.x1 + 3, 340);
  // eldstadens svarta ring och trampad snö runt granen
  for (let a = 0; a < 40; a++) { const an = a / 40 * Math.PI * 2; P.px(Math.round(ELD.x + Math.cos(an) * 13), Math.round(ELD.y + Math.sin(an) * 6), 0x6a6a72); }
  for (let y = ELD.y - 4; y <= ELD.y + 4; y++) for (let x = ELD.x - 10; x <= ELD.x + 10; x++) if (Math.hypot((x - ELD.x) / 11, (y - ELD.y) / 5) < 1) P.px(x, y, mix(0x2a2a30, 0x4a4a52, hash(x, y, 12)));
  for (let y = JULGRAN.y - 12; y < JULGRAN.y + 16; y++) for (let x = JULGRAN.x - 44; x < JULGRAN.x + 44; x++) if (Math.hypot((x - JULGRAN.x) / 44, (y - JULGRAN.y - 2) / 14) < 1 && hash(x >> 1, y >> 1, 14) > 0.3) P.px(x, y, 0xd0dcea);
  // renhagen: halm och klövspår
  for (let y = RENHAGE[1]; y < RENHAGE[3]; y++) for (let x = RENHAGE[0] + 6; x < RENHAGE[2]; x++) { const h = hash(x >> 1, y >> 1, 15); if (h > 0.9) P.px(x, y, 0xd8c88a); else if (h < 0.05) P.px(x, y, 0xb8c8dc); }
  return P.flush();
}

// ---------------------------------------------------------------- fjällen bakom (parallax)
const BACK = new Map();
export function fjallCanvas(night) {
  if (BACK.has(night)) return BACK.get(night);
  const w = 900, h = 120, P = new Pix(w, h);
  const N = (c) => (night ? mix(c, 0x101634, 0.5) : c);
  for (let x = 0; x < w; x++) {
    const h1 = 60 + Math.round(Math.sin(x / 90 * Math.PI * 2 / 3.3) * 22 + Math.sin(x / 37 + 2) * 9);
    for (let y = h - h1; y < h; y++) { const u = (y - (h - h1)) / h1; P.px(x, y, N(u < 0.22 ? mix(0xf8fbff, 0xe0ecf8, u / 0.22) : mix(0x8aa0c0, 0x5a6e90, u))); }
  }
  const cv = P.flush(); BACK.set(night, cv); return cv;
}
