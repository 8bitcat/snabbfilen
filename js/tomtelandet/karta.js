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
// Samma hantverk som nya Landet (js/landet/karta.js): snön i fem toner (blå skugga → gräddvit) med ljuset uppifrån
// vänster. Marken är ett höjdfält – låga vågor, drivor vid granarna, mellan husen och längs staketet, plogkanter längs
// de skottade gångarna – och varje pixel får sin ton av lutningen mot ljuset: platta ytor, Bayer-dither bara i
// övergångarna. Ovanpå: fotspår, medarna efter släden, en snöängel, den frusna dammen, stenar och strån som sticker
// upp, eldstadens stenring, granens upptrampade ring och renhagens höhäck, vattenho och klövspår.
export const SNO = [0x7c8cb2, 0xa0b2d2, 0xc4d2e8, 0xe2eaf4, 0xf8fafc];
const PACK = [0x7a86a6, 0x949fbc, 0xaeb8cf, 0xc4cce0];                       // packad snö på gångarna
const IS = [0x4e6e9a, 0x6e92be, 0x96b8da, 0xc0daf0, 0xeaf6fe];               // dammens is
const GRANP = [0x0a2016, 0x123422, 0x1c4c30, 0x2a6642, 0x40825a];
const STENP = [0x46424e, 0x625e6a, 0x827e8c, 0xa4a0ae, 0xc6c4d0];
const HOP = [0x6a4e1c, 0x96742a, 0xc09c40, 0xe0c060, 0xf4e098];
const TRAP = [0x3a2414, 0x5a3a20, 0x7c5430, 0xa07446, 0xc4965e];
const ASKA = [0x241e22, 0x3a3238, 0x544a50];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
// snön: ditheret bara i ett smalt band mellan tonerna, så att ytorna blir platta
function tonS(pal, v, x, y) { const f = clamp(v, 0, 0.999) * (pal.length - 1); let i = Math.floor(f); if (f - i > 0.4 + bayer(x, y) * 0.2) i++; return pal[Math.min(pal.length - 1, i)]; }
function ton(pal, v, x, y) { const f = clamp(v, 0, 0.999) * (pal.length - 1); let i = Math.floor(f); if (f - i > 0.25 + bayer(x, y) * 0.5) i++; return pal[Math.min(pal.length - 1, i)]; }
const vnoise = (x, y, s, cell) => {
  const gx = Math.floor(x / cell), gy = Math.floor(y / cell), sm = (t) => t * t * (3 - 2 * t), u = sm(x / cell - gx), v = sm(y / cell - gy);
  const a = hash(gx, gy, s), b = hash(gx + 1, gy, s), c = hash(gx, gy + 1, s), d = hash(gx + 1, gy + 1, s);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
};
const GY0 = 190;                                                                // snön börjar vid skogsbrynet
const DAMM = { x: 545, y: 390, rx: 30, ry: 10 };                                // den frusna dammen (gåbar)
const ANGEL = { x: 722, y: 391 };                                               // snöängeln

// drivorna: [x, y, rx, ry, höjd]
function drivor() {
  const d = [[450, 268, 70, 7, 5], [810, 268, 34, 6, 4], [1040, 270, 40, 6, 4], [30, 268, 40, 8, 5], [1190, 380, 110, 6, 4], [1306, 330, 16, 40, 4],
    [180, 396, 50, 9, 4], [300, 360, 30, 7, 3], [640, 388, 40, 9, 4], [900, 384, 60, 10, 5], [1120, 404, 60, 8, 4], [40, 404, 40, 7, 3], [1088, 300, 10, 20, 3]];
  for (const g of GRANAR) d.push([g.x + 2, g.y + 1, 11, 4, 4]);
  for (const [x, y] of LYKTOR) d.push([x + 1, y + 1, 5, 2, 2]);
  return d;
}

export function paintGround() {
  const P = new Pix(TW, TH), N = TW * TH;
  // ---- de skottade gångarna (mask med lite ojämna kanter)
  const M = new Uint8Array(N);
  const vag = (x0, y0, x1, y1, s) => { for (let x = x0; x < x1; x++) { const a = y0 + Math.round((vnoise(x, 0, s, 9) - 0.5) * 2.6), b = y1 + Math.round((vnoise(x, 1, s + 1, 11) - 0.5) * 2.6); for (let y = a; y < b; y++) if (y >= 0 && y < TH) M[y * TW + x] = 1; } };
  const lod = (x0, y0, x1, y1, s) => { for (let y = y0; y < y1; y++) { const a = x0 + Math.round((vnoise(0, y, s, 8) - 0.5) * 2), b = x1 + Math.round((vnoise(1, y, s + 1, 8) - 0.5) * 2); for (let x = a; x < b; x++) M[y * TW + x] = 1; } };
  vag(50, S.HUS + 10, 1090, S.HUS + 26, 31); vag(60, 332, 1080, 346, 33);
  [BAGERI, VERKSTAD, TOMTESTUGA].forEach((H, i) => lod(H.door.x0 - 3, S.HUS, H.door.x1 + 3, 340, 35 + i * 2));
  const m = (x, y) => x >= 0 && y >= 0 && x < TW && y < TH && M[y * TW + x] === 1;
  const iDamm = (x, y) => Math.hypot((x + 0.5 - DAMM.x) / DAMM.rx, (y + 0.5 - DAMM.y) / DAMM.ry) < 1 + (vnoise(x, y, 61, 6) - 0.5) * 0.12;
  // ---- höjdfältet
  const Hf = new Float32Array(N), D = drivor();
  for (let y = GY0 - 2; y < TH; y++) for (let x = 0; x < TW; x++) Hf[y * TW + x] = (vnoise(x, y, 3, 70) - 0.5) * 7 + (vnoise(x, y, 9, 26) - 0.5) * 2.2;
  for (const [cx, cy, rx, ry, h] of D) for (let y = Math.max(GY0, Math.floor(cy - ry)); y <= Math.min(TH - 1, cy + ry); y++) for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(TW - 1, cx + rx); x++) {
    const t = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (t < 1) Hf[y * TW + x] += h * (1 - t) * (1 - t);
  }
  const hf = (x, y) => Hf[clamp(y, 0, TH - 1) * TW + clamp(x, 0, TW - 1)];
  // ---- snön och gångarna
  for (let y = GY0; y < TH; y++) for (let x = 0; x < TW; x++) {
    let c;
    if (m(x, y)) {
      let v = 0.6 + (vnoise(x, y, 13, 34) - 0.5) * 0.34;
      if (!m(x, y - 1)) c = SNO[2];                                            // plogkantens framsida (i skugga)
      else if (!m(x, y - 2) || !m(x - 1, y)) c = PACK[1];
      else if (!m(x + 1, y)) c = SNO[3];
      else c = tonS(PACK, v, x, y);
    } else if (iDamm(x, y)) continue;                                         // isen målas för sig
    else {
      let v = 0.72 + (hf(x + 1, y + 1) - hf(x - 1, y - 1)) * 0.22 + (vnoise(x, y, 5, 90) - 0.5) * 0.24;
      if (y < 254) v -= (254 - y) / 64 * 0.34;                                 // skogens skugga
      if (m(x, y + 1) || m(x, y - 1)) v = 0.97;                                // plogkantens krön
      c = tonS(SNO, v, x, y);
      if (c === SNO[4] && hash(x, y, 5) > 0.996) c = 0xffffff;                // glitter
    }
    P.px(x, y, c);
  }
  // ---- skogen bakom husen: två rader granar, den bortre blånad av diset
  const gran = (bx, by, h, bort) => {
    const pal = bort ? GRANP.map((c) => mix(c, 0x8aa0c0, 0.32)) : GRANP, sno = bort ? [0xa8b8d4, 0xc8d4e8, 0xdde6f2] : [SNO[2], SNO[3], SNO[4]];
    const tier = 7;
    for (let j = 0; j < h; j++) {
      const k = j % tier, half = Math.round((j / h) * (bort ? 8 : 10)) + (k > tier - 3 ? 1 : 0) + (k === tier - 1 ? 1 : 0), Y = by - h + j;
      for (let i = -half; i <= half; i++) {
        const u = i / Math.max(1, half);
        let v = 0.6 - u * 0.32 - (k === tier - 1 ? 0.3 : 0) + (k === 0 ? 0.1 : 0) - (j / h) * 0.1;
        let c = ton(pal, v, bx + i, Y);
        if (k <= 1 && j > 2 && Math.abs(i) < half - (k === 0 ? 1 : 0) && hash(bx + i, Y, 23) > (i < 0 ? 0.25 : 0.6)) c = i < -1 ? sno[2] : i < 2 ? sno[1] : sno[0];   // snö på grenarna
        P.px(bx + i, Y, c);
      }
    }
    P.vl(bx, by - 2, 3, bort ? 0x4a5060 : TRAP[1]);
  };
  for (let x = -6; x < TW + 10; x += 11) gran(x + Math.round(hash(x, 2, 22) * 5), 224 + Math.round(hash(x, 3, 22) * 8), 30 + Math.round(hash(x, 1, 22) * 18), true);
  for (let x = -10; x < TW + 10; x += 13) gran(x + Math.round(hash(x, 2, 21) * 6), 234 + Math.round(hash(x, 3, 21) * 12), 42 + Math.round(hash(x, 1, 21) * 26), false);
  // snöbanken framför skogen (skuggan av träden, sedan krönet)
  for (let x = 0; x < TW; x++) { const y = 247 + Math.round((vnoise(x, 5, 71, 14) - 0.5) * 6); for (let j = 0; j < 4; j++) P.px(x, y + j, j === 0 ? SNO[3] : j === 1 ? SNO[2] : ton(SNO, 0.42 + j * 0.06, x, y + j)); }

  // ---- den frusna dammen: is med glans, skridskospår och en snökant
  for (let y = DAMM.y - DAMM.ry - 2; y <= DAMM.y + DAMM.ry + 2; y++) for (let x = DAMM.x - DAMM.rx - 2; x <= DAMM.x + DAMM.rx + 2; x++) {
    if (!iDamm(x, y)) { if (iDamm(x, y - 1)) P.px(x, y, SNO[4]); else if (iDamm(x, y + 1)) P.px(x, y, SNO[2]); continue; }
    const u = (y - (DAMM.y - DAMM.ry)) / (DAMM.ry * 2);
    let v = 0.4 + u * 0.24 - ((x - DAMM.x) / DAMM.rx) * 0.06;
    if (!iDamm(x, y - 1) || !iDamm(x, y - 2)) v = 0.16;                       // kantens skugga
    const st = (((x + y * 2) % 29) + 29) % 29; if (st < 2 && hash((x + y * 2) / 29 | 0, 1, 62) > 0.4) v += 0.3;   // glansen
    P.px(x, y, ton(IS, v, x, y));
  }
  for (const [ax, ay, rx, ry, a0, a1] of [[540, 392, 18, 5, 0.3, 4.6], [552, 388, 12, 4, 2.4, 6.0], [536, 386, 9, 3, -0.6, 2.8]]) for (let a = a0; a < a1; a += 0.02) {
    const x = Math.round(ax + Math.cos(a) * rx), y = Math.round(ay + Math.sin(a) * ry); if (iDamm(x, y) && iDamm(x, y - 2)) P.px(x, y, IS[3]);
  }
  for (const [x, y] of [[520, 385], [566, 395], [548, 398]]) for (let k = 0; k < 6; k++) { const xx = x + Math.round((hash(k, x, 63) - 0.5) * 8), yy = y + Math.round((hash(k, y, 64) - 0.5) * 3); if (iDamm(xx, yy)) { P.px(xx, yy, SNO[3]); P.px(xx + 1, yy, SNO[2]); } }   // snödamm på isen

  // ---- fotspår, i den lösa snön (gropar) och på gångarna (avtryck)
  const grop = (x, y) => { P.px(x, y, SNO[1]); P.px(x + 1, y, SNO[2]); P.px(x, y + 1, SNO[2]); P.px(x + 1, y + 1, SNO[4]); };
  const tryck = (x, y) => { P.px(x, y, PACK[0]); P.px(x + 1, y, PACK[1]); };
  const spar = (pts, steg = 5) => {
    for (let k = 0; k + 1 < pts.length; k++) {
      const [x0, y0] = pts[k], [x1, y1] = pts[k + 1], L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
      for (let d = 0, i = 0; d < L; d += steg, i++) {
        const s = i % 2 ? 1.6 : -1.6, x = Math.round(x0 + (x1 - x0) * d / L + nx * s), y = Math.round(y0 + (y1 - y0) * d / L + ny * s);
        if (iDamm(x, y)) continue;
        m(x, y) ? tryck(x, y) : grop(x, y);
      }
    }
  };
  spar([[506, 346], [516, 362], [530, 380]]); spar([[792, 346], [796, 362], [806, 378]]); spar([[700, 346], [708, 366], [716, 384]]);
  spar([[60, 346], [40, 370], [24, 400]], 6); spar([[1060, 346], [1080, 364], [1110, 382], [1160, 392]], 6); spar([[380, 296], [372, 316], [366, 332]]);
  for (const [y0, x0, x1] of [[S.HUS + 15, 70, 1080], [S.HUS + 21, 90, 1060], [337, 80, 1070], [342, 100, 1060]]) for (let x = x0, i = 0; x < x1; x += 7, i++) if (hash(x / 70 | 0, y0, 52) > 0.45) tryck(x, y0 + (i % 2 ? 1 : -1));

  // ---- medarna efter släden: två spår som svänger ner från släden och in mot verkstaden
  const medar = [[1004, 334], [984, 348], [940, 357], [860, 360], [770, 358], [728, 352], [700, 342]];
  for (const off of [0, 5]) for (let k = 0; k + 1 < medar.length; k++) {
    const [x0, y0] = medar[k], [x1, y1] = medar[k + 1], n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n) + off; if (m(x, y)) P.px(x, y, PACK[0]); else { P.px(x, y, SNO[1]); P.px(x, y + 1, SNO[4]); } }
  }

  // ---- snöängeln
  for (let y = ANGEL.y - 13; y <= ANGEL.y + 10; y++) for (let x = ANGEL.x - 13; x <= ANGEL.x + 13; x++) {
    const inne = (X, Y) => { const dx = X - ANGEL.x, dy = Y - ANGEL.y; return Math.hypot(dx / 3.2, (dy + 8.5) / 3.2) < 1 || Math.hypot(dx / 3.4, (dy + 1) / 5.4) < 1 || Math.hypot(dx / 11.5, (dy + 4 - Math.abs(dx) * 0.28) / 3.4) < 1 || (dy > 2 && dy < 9 && Math.abs(dx) < 2 + dy * 0.7 && Math.abs(dx) > (dy - 3) * 0.3); };
    if (!inne(x, y)) continue;
    P.px(x, y, !inne(x, y - 1) || !inne(x - 1, y) ? SNO[1] : !inne(x, y + 1) || !inne(x + 1, y) ? SNO[4] : SNO[2]);
  }

  // ---- stenar som sticker upp ur snön (med snömössa) och torra strån
  for (const [cx, cy, rx] of [[26, 306, 5], [258, 402, 6], [660, 370, 4], [992, 402, 5], [1222, 406, 6], [478, 404, 4], [128, 376, 3]]) {
    const ry = rx * 0.6;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, t = dx * dx + dy * dy;
      if (t >= 1) { if (t < 1.7 && dx > -0.2 && dy > -0.2) P.px(x + 1, y + 1, SNO[1]); continue; }
      const top = dy < -0.15 + (hash(x, 1, 81) - 0.5) * 0.4;
      P.px(x, y, top ? ton(SNO, 0.95 - dx * 0.2, x, y) : ton(STENP, 0.62 - dy * 0.3 - dx * 0.26, x, y));
    }
  }
  for (let k = 0; k < 34; k++) {
    const x = Math.round(hash(k, 1, 91) * (TW - 20)) + 10, y = 300 + Math.round(hash(k, 2, 91) * 108);
    if (m(x, y) || m(x, y + 2) || iDamm(x, y) || (x > RENHAGE[0] - 4 && y > RENHAGE[1] - 4 && y < RENHAGE[3] + 6)) continue;
    const n = 3 + Math.floor(hash(k, 3, 91) * 3);
    for (let i = 0; i < n; i++) { const sx = x + i * 2 - n, h = 2 + Math.floor(hash(k, i, 92) * 3), lut = hash(k, i, 93) > 0.5 ? 1 : 0; for (let j = 0; j < h; j++) P.px(sx + (j === h - 1 ? lut : 0), y - j, j === h - 1 ? HOP[3] : j === 0 ? HOP[0] : HOP[1]); P.px(sx + 1, y + 1, SNO[1]); }
  }

  // ---- granens upptrampade ring
  for (let y = JULGRAN.y - 14; y < JULGRAN.y + 18; y++) for (let x = JULGRAN.x - 46; x < JULGRAN.x + 46; x++) {
    const t = Math.hypot((x - JULGRAN.x) / 44, (y - JULGRAN.y - 2) / 14) + (vnoise(x, y, 66, 5) - 0.5) * 0.14;
    if (t >= 1 || m(x, y)) continue;
    P.px(x, y, t > 0.93 ? SNO[2] : ton(PACK, 0.72 + (vnoise(x, y, 67, 12) - 0.5) * 0.3, x, y));
  }
  for (let k = 0; k < 26; k++) { const a = hash(k, 1, 68) * Math.PI * 2, r = 0.5 + hash(k, 2, 68) * 0.42, x = Math.round(JULGRAN.x + Math.cos(a) * 44 * r), y = Math.round(JULGRAN.y + 2 + Math.sin(a) * 14 * r); tryck(x, y); tryck(x + 2, y + 2); }

  // ---- eldstaden: smält ring, stenar runt om, aska och glöd
  for (let y = ELD.y - 9; y <= ELD.y + 9; y++) for (let x = ELD.x - 19; x <= ELD.x + 19; x++) {
    const t = Math.hypot((x - ELD.x) / 18, (y - ELD.y) / 8.5);
    if (t < 1) P.px(x, y, t > 0.86 ? PACK[1] : ton(PACK, 0.3 + t * 0.4, x, y));
  }
  for (let y = ELD.y - 4; y <= ELD.y + 4; y++) for (let x = ELD.x - 10; x <= ELD.x + 10; x++) { const t = Math.hypot((x - ELD.x) / 10.5, (y - ELD.y) / 4.5); if (t < 1) P.px(x, y, ASKA[clamp(Math.round((1 - t) * 1.2 + hash(x, y, 71) * 0.9), 0, 2)]); }
  for (let k = 0; k < 11; k++) {
    const a = k / 11 * Math.PI * 2 + 0.2, sx = ELD.x + Math.cos(a) * 13.5, sy = ELD.y + Math.sin(a) * 6.2, rx = 2.6 + hash(k, 1, 72) * 0.8;
    for (let y = Math.floor(sy - 2); y <= sy + 2; y++) for (let x = Math.floor(sx - rx); x <= sx + rx; x++) { const dx = (x + 0.5 - sx) / rx, dy = (y + 0.5 - sy) / 2; if (dx * dx + dy * dy < 1) P.px(x, y, ton(STENP, 0.66 - dy * 0.34 - dx * 0.22, x, y)); }
    P.px(Math.round(sx) + 2, Math.round(sy) + 2, PACK[0]);
  }

  // ---- renhagen: upptrampad snö, klövspår, höhäcken och vattenhon (bakom renarnas stråk)
  const [hx0, hy0, hx1, hy1] = RENHAGE;
  for (let y = hy0; y < hy1; y++) for (let x = hx0 + 4; x < hx1; x++) {
    const v = 0.62 + (vnoise(x, y, 75, 18) - 0.5) * 0.4 + (hf(x + 1, y + 1) - hf(x - 1, y - 1)) * 0.16;
    if (v < 0.6) P.px(x, y, v < 0.47 ? PACK[3] : SNO[2]);
  }
  for (const ly of [hy0 + 26, hy0 + 48, hy0 + 70]) for (let x = hx0 + 30, i = 0; x < hx1 - 20; x += 5, i++) if (hash(x >> 4, ly, 76) > 0.3) { const y = ly + (i % 2 ? 1 : -2); P.px(x, y, PACK[0]); P.px(x + 2, y, PACK[0]); P.px(x, y + 1, PACK[1]); }
  const hack = { x: 1150, y: 302 }, ho = { x: 1240, y: 302 };
  for (let k = 0; k < 40; k++) { const a = hash(k, 1, 77) * Math.PI * 2, r = 4 + hash(k, 2, 77) * 14, x = Math.round(hack.x + Math.cos(a) * r), y = Math.round(hack.y + 2 + Math.sin(a) * r * 0.4); P.px(x, y, HOP[2 + (k % 2)]); P.px(x + (k % 3) - 1, y + (k % 2), HOP[1]); }
  for (let y = hack.y - 15; y <= hack.y; y++) for (let x = hack.x - 13; x <= hack.x + 13; x++) {   // höhäcken: ram av trä, spjälor, hö
    const X = x - hack.x, Y = y - hack.y, ben = Math.abs(X) >= 11 && Math.abs(X) <= 12, ram = Y <= -13 || (Y >= -5 && Y <= -4);
    if (ben) P.px(x, y, ton(TRAP, X < 0 ? 0.7 : 0.4, x, y));
    else if (Math.abs(X) < 11 && ram) P.px(x, y, ton(TRAP, Y === -15 || Y === -5 ? 0.85 : 0.5, x, y));
    else if (Math.abs(X) < 11 && Y > -13 && Y < -5) P.px(x, y, X % 4 === 0 ? TRAP[1] : ton(HOP, 0.7 - (Y + 12) * 0.05 - X * 0.012 + (hash(x, y, 78) - 0.5) * 0.3, x, y));
  }
  for (let x = hack.x - 12; x <= hack.x + 12; x++) { P.px(x, hack.y - 16, SNO[4]); if (hash(x, 1, 79) > 0.5) P.px(x, hack.y - 17, SNO[3]); P.px(x + 2, hack.y + 1, SNO[1]); }
  for (let y = ho.y - 6; y <= ho.y; y++) for (let x = ho.x - 11; x <= ho.x + 11; x++) {   // vattenhon: plankor runt, is i mitten
    const X = x - ho.x, Y = y - ho.y;
    if (Y === -6) P.px(x, y, Math.abs(X) < 11 ? SNO[4] : TRAP[3]);
    else if (Y <= -4 && Math.abs(X) < 9) P.px(x, y, ton(IS, Y === -5 ? 0.3 : 0.62, x, y));
    else P.px(x, y, ton(TRAP, 0.72 - (Y + 6) * 0.08 - X * 0.012 - (Math.abs(X) === 11 ? 0.2 : 0), x, y));
  }
  for (let x = ho.x - 10; x <= ho.x + 13; x++) P.px(x, ho.y + 1, SNO[1]);
  return P.flush();
}

// ---------------------------------------------------------------- fjällen bakom (parallax)
// Toner i trappsteg (inga övergångar): snöfälten överst med ljuset på de västvända sluttningarna, berget i blått under,
// med snörännor ner i branterna.
const BACK = new Map();
export function fjallCanvas(night) {
  if (BACK.has(night)) return BACK.get(night);
  const w = 900, h = 120, P = new Pix(w, h);
  const N = (c) => (night ? mix(c, 0x101634, 0.5) : c);
  const BERG = [0x44567a, 0x56698e, 0x6c82a6, 0x869cbe], SNOF = [0xaabcd8, 0xccdaec, 0xe8f0f8, 0xf8fbff];
  const Hr = (x) => 60 + Math.sin(x / 90 * Math.PI * 2 / 3.3) * 22 + Math.sin(x / 37 + 2) * 9, H1 = (x) => Math.round(Hr(x));
  for (let x = 0; x < w; x++) {
    const h1 = H1(x), lut = (Hr(x + 3) - Hr(x - 3)) / 6, top = h - h1;
    const linje = 0.24 + (vnoise(x, 0, 41, 18) - 0.5) * 0.16;
    for (let y = top; y < h; y++) {
      const u = (y - top) / h1, ranna = u > linje && u < linje + 0.4 && vnoise(x, 0, 42, 40) > 0.5 && Math.sin((x + (y - top) * 0.9) / 2.6) > 0.9 - u * 0.3;
      let c;
      if (u < linje || ranna) c = tonS(SNOF, (ranna ? 0.45 : 0.78) + lut * 0.5 - u * 0.5, x, y);
      else c = tonS(BERG, 0.72 - (u - linje) * 0.9 + lut * 0.35, x, y);
      if (y === top) c = SNOF[3];
      P.px(x, y, N(c));
    }
  }
  const cv = P.flush(); BACK.set(night, cv); return cv;
}
