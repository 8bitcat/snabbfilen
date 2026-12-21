// ⛷️ SKIDBACKEN – kartan och marken (Carl 2026-11-18: stadsdelstabellen – "Skidbacken: lift, slalom, pulka, värmestuga").
// En egen plats som Djurparken: skidbussen går hit från stadens hållplatser (city.js) och tillbaka från hållplatsen vid
// DALSTATIONEN. Här är det vinter året om.
//
// Nederst DALEN (gåbar): hållplatsen, VÄRMESTUGAN med rök ur skorstenen, SKIDUTHYRNINGEN, liftens dalstation, snögubben,
// eldstaden med bänkar och granarna. Uppåt BACKEN (inte gåbar – man åker!): till vänster PULKABACKEN med gupp, i mitten
// SLALOMBACKEN med portarna (röda och blå flaggor), till höger LIFTEN med stolarna som går upp och ner. Överst TOPPEN
// (gåbar när man åkt upp): toppstationen, TOPPSTUGAN, utsiktsskylten och starten på slalom och pulka. Bakom allt
// fjällen och himlen (parallax). Snökanoner, en skidpatrull och åkare som susar förbi.
//
// Scenen (js/scenes/skidbacken.js) ritar: himlen + fjällen → marken (paintGround, en gång: snön, pisterna, spåren,
// liftgatan, granskogen mellan nedfarterna) → stugor, träd, lift, portar, folk, spelaren y-sorterade (deko.js) → kvällens blå mörker och ljusen.
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { SNO, IS, STENR, granPix, blit, malaFjall } from './snokit.js';
import { $t } from '../core/i18n.js';

export const TW = 1800, TH = 560;
export const S = { TOPP: [96, 150], BACKE: [150, 430], DAL: [430, 552], TOP: 100, BOTTOM: 552 };
export const HALLPLATS = { x: 70, y: 480 };
export const VARMESTUGA = { x: 200, y: 452, w: 150, h: 84, door: { x0: 262, x1: 290 } };     // fasaden står på y (foten)
export const UTHYRNING = { x: 560, y: 452, w: 110, h: 70, door: { x0: 602, x1: 626 } };
export const TOPPSTUGA = { x: 1340, y: 140, w: 120, h: 66, door: { x0: 1390, x1: 1412 } };
export const LIFT = { x0: 1520, y0: 436, x1: 1600, y1: 116, stolar: 6, tid: 9 };               // dalstation → toppstation, stolarnas antal och turen i sekunder
export const LIFTKO = { x: 1480, y: 470 };                                                     // där man ställer sig för att åka upp
export const SLALOM = { x0: 780, x1: 1160, start: { x: 960, y: 150 }, mal: 418, portar: [] };  // slalombacken; portarna fylls nedan
for (let k = 0; k < 9; k++) SLALOM.portar.push({ x: 960 + (k % 2 ? 34 : -34) + Math.round(Math.sin(k * 1.7) * 12), y: 184 + k * 27, rod: k % 2 === 0 });   // omväxlande vänster/höger, 27 px mellan
export const PULKA = { x0: 260, x1: 700, start: { x: 480, y: 160 }, mal: 410, gupp: [230, 280, 330, 370] };   // pulkabacken med guppen (y)
export const TOPPSKYLT = { x: 1240, y: 128 };
export const SNOGUBBE = { x: 760, y: 500 };
export const ELD = { x: 930, y: 498 };
export const BANKAR = [[880, 520], [980, 520], [420, 508], [1240, 500]];
export const SNOKANONER = [[740, 200], [1200, 300]];
export const GRANAR = [
  [40, 420], [1240, 440], [720, 190], [1180, 170], [1230, 240], [1700, 300], [1740, 420], [1660, 520], [1120, 520], [1300, 530], [100, 540], [1660, 190],
  [740, 300], [1190, 390], [250, 180], [200, 260], [120, 330], [1720, 140], [1780, 230], [1760, 500],
].map(([x, y]) => ({ x, y }));
export const STENAR = [[1160, 250], [700, 240], [160, 390]];
export const SKYLT = { x: 130, y: 446 };   // välkomstskylten står i dalens överkant så den inte skymmer den som kliver av bussen
export const SKID_HYRA = 40, PULKA_HYRA = 20, LIFT_PRIS = 0;

// gånghinder: lage 'dal' (nere) eller 'topp' (uppe) – backen är aldrig gåbar
export function hinder(lage = 'dal') {
  const o = [];
  if (lage === 'topp') {
    o.push([0, 0, TW, S.TOPP[0] - 4], [0, S.TOPP[1] + 2, TW, TH], [0, 0, 1180, TH], [1640, 0, TW, TH]);
    o.push([TOPPSTUGA.x, TOPPSTUGA.y - 30, TOPPSTUGA.door.x0 - 1, TOPPSTUGA.y - 2], [TOPPSTUGA.door.x1 + 1, TOPPSTUGA.y - 30, TOPPSTUGA.x + TOPPSTUGA.w, TOPPSTUGA.y - 2]);
    o.push([TOPPSKYLT.x - 6, TOPPSKYLT.y - 4, TOPPSKYLT.x + 6, TOPPSKYLT.y + 1]);
    for (const g of GRANAR) if (g.y < 200) o.push([g.x - 4, g.y - 3, g.x + 5, g.y + 2]);
    return o;
  }
  o.push([0, 0, TW, S.DAL[0] - 6]);
  for (const H of [VARMESTUGA, UTHYRNING]) o.push([H.x, H.y - 30, H.door.x0 - 1, H.y - 2], [H.door.x1 + 1, H.y - 30, H.x + H.w, H.y - 2]);
  o.push([LIFT.x0 - 20, LIFT.y0 - 20, LIFT.x0 + 20, LIFT.y0 + 4]);
  o.push([SNOGUBBE.x - 8, SNOGUBBE.y - 6, SNOGUBBE.x + 8, SNOGUBBE.y + 1], [ELD.x - 12, ELD.y - 8, ELD.x + 12, ELD.y + 2]);
  for (const [x, y] of BANKAR) o.push([x - 15, y - 4, x + 16, y + 1]);
  for (const g of GRANAR) if (g.y > S.DAL[0]) o.push([g.x - 4, g.y - 3, g.x + 5, g.y + 2]);
  o.push([SKYLT.x - 8, SKYLT.y - 3, SKYLT.x + 8, SKYLT.y + 1]);
  return o;
}

// ---------------------------------------------------------------- fjällen bakom (parallax)
// Omritad 2026-12-21: två lager fjäll med upplysta västsidor och blå östsidor i en ramp (malaFjall i snokit.js),
// skogsbälte med små snöiga granar i stället för 4×4-klumpar.
const BACK = new Map();
export function fjallCanvas(night) {
  if (BACK.has(night)) return BACK.get(night);
  const w = 1200, h = 140, P = new Pix(w, h);
  const N = (c) => (night ? mix(mul(c, 0.5), 0x101634, 0.4) : c);
  malaFjall(P, w, h, N);
  const cv = P.flush(); BACK.set(night, cv); return cv;
}

// ---------------------------------------------------------------- marken (en gång)
// Omritad 2026-12-21 (Carl: «gör om allting så det blir fint»): snön är en blåvit ramp i sex toner med drivor som
// får ljus uppe till vänster och blå skugga nere till höger, vindrippel och glitter. Backen har en snökant (krönet)
// under toppen, pistade nedfarter med räfflor, plogkanter och skärande skidspår, pulkabacken har rännor och gupp,
// liftgatan har pistmaskinens band, och granskogen står tät mellan nedfarterna. Dalen har trampad snö, en skottad
// och sandad gång mellan plogvallarna, fotspår och en stenring runt elden.
let D = null, GW = 0;
const put = (x, y, c) => { if (x < 0 || y < 0 || x >= GW || y >= TH) return; const i = (y * GW + x) << 2; D[i] = c >> 16; D[i + 1] = (c >> 8) & 255; D[i + 2] = c & 255; D[i + 3] = 255; };
const get = (x, y) => { if (x < 0 || y < 0 || x >= GW || y >= TH) return 0; const i = (y * GW + x) << 2; return (D[i] << 16) | (D[i + 1] << 8) | D[i + 2]; };
const ton = (i) => SNO[i < 0 ? 0 : i > 5 ? 5 : i];
// värdebrus som minns senaste rutan (marken målas rad för rad)
function cn(s, seed) {
  let lx = NaN, ly = NaN, a = 0, b = 0, c = 0, d = 0;
  return (x, y) => {
    const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
    if (ix !== lx || iy !== ly) { lx = ix; ly = iy; a = hash(ix, iy, seed); b = hash(ix + 1, iy, seed); c = hash(ix, iy + 1, seed); d = hash(ix + 1, iy + 1, seed); }
    let tx = fx - ix, ty = fy - iy;
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}
// kanterna: krönet under toppen och plogvallen mot dalen
export const KRON = (x) => 151 + Math.round(Math.sin(x / 57) * 2 + Math.sin(x / 23 + 1) * 1.2);
const FOT = (x) => S.DAL[0] + 1 + Math.round(Math.sin(x / 41) * 1.5);
const GANG = [S.DAL[0] + 20, S.DAL[0] + 40, 60, 1520];   // den skottade gången: y0, y1, x0, x1
// nedfarterna med lite vågiga kanter
const PISTER = [
  { x0: SLALOM.x0, x1: SLALOM.x1, typ: 'slalom', f: 1 },
  { x0: PULKA.x0, x1: PULKA.x1, typ: 'pulka', f: 2 },
];
const pistKant = (P, y) => [P.x0 + Math.round(Math.sin(y / 31 + P.f) * 2 + Math.sin(y / 13 + P.f) * 0.8), P.x1 + Math.round(Math.sin(y / 29 + P.f + 1) * 2 + Math.sin(y / 11) * 0.8)];
const liftX = (y) => LIFT.x0 + (LIFT.x1 - LIFT.x0) * (LIFT.y0 - y) / (LIFT.y0 - LIFT.y1);
// granskogen mellan nedfarterna (bakad i marken; backen är aldrig gåbar): [x, y, höjd]
const SKOG = [
  [22, 176, 24], [60, 168, 20], [96, 190, 26], [150, 172, 22], [200, 196, 28], [30, 232, 30], [82, 244, 26], [140, 226, 30], [236, 226, 24],
  [18, 300, 34], [62, 290, 30], [170, 300, 32], [226, 318, 30], [30, 370, 36], [80, 350, 34], [200, 372, 36], [100, 412, 38], [214, 420, 34],
  [760, 250, 22], [716, 350, 26], [762, 392, 30], [722, 420, 22],
  [1290, 186, 26], [1340, 176, 22], [1400, 190, 28], [1450, 182, 24], [1280, 260, 30], [1330, 236, 26], [1386, 252, 32], [1440, 240, 28],
  [1300, 330, 34], [1360, 310, 30], [1420, 330, 36], [1470, 300, 26], [1270, 400, 36], [1340, 390, 34], [1400, 410, 38], [1456, 380, 30],
  [1650, 250, 26], [1620, 330, 28], [1600, 400, 30], [1700, 240, 24], [1760, 300, 30], [1680, 370, 34], [1780, 370, 32], [1700, 424, 30],
];

export function paintGround() {
  const P = new Pix(TW, TH); D = P.d; GW = TW;
  const Y0 = S.TOPP[0] - 10;
  const bA = cn(90, 31), bB = cn(37, 32), eA = cn(24, 33), eB = cn(24, 33), rA = cn(16, 34), rB = cn(16, 34), wA = cn(30, 35), tA = cn(40, 36);
  const [gy0, gy1, gx0, gx1] = GANG;
  // 1. snön överallt: drivor (präglat brus), vindrippel, glitter
  // brusen varierar långsamt: de stora drivorna räknas var fjärde pixel och präglingen/ripplen varannan, och
  // däremellan interpoleras det (halverar tiden för första ritningen)
  const KR = new Int16Array(TW), FT = new Int16Array(TW), EM = new Float32Array(TW * TH);
  for (let x = 0; x < TW; x++) { KR[x] = KRON(x); FT[x] = FOT(x); }
  const DD = P.d, BIG = new Float32Array(TW + 8), EMB = new Float32Array(TW + 4), RIP = new Float32Array(TW + 4);
  for (let y = Y0; y < TH; y++) {
    for (let x = 0; x <= TW + 4; x += 4) BIG[x] = (bA(x, y) - 0.5) * 0.3 + (bB(x, y) - 0.5) * 0.14;
    for (let x = 0; x <= TW + 2; x += 2) { EMB[x] = eA(x + 2, y + 2) - eB(x - 2, y - 2); RIP[x] = rA(x + 1, y * 3 + 2) - rB(x, y * 3); }
    let o = y * TW * 4;
    // pisternas och gångens inre målas helt över senare: där behövs bara präglingen
    let h0 = -1, h1 = -1, h2 = -1, h3 = -1;
    if (y > KRON(1000) + 6 && y < S.DAL[0]) { h0 = PULKA.x0 + 5; h1 = PULKA.x1 - 5; h2 = SLALOM.x0 + 5; h3 = SLALOM.x1 - 5; }
    else if (y > GANG[0] + 1 && y < GANG[1] - 1) { h0 = GANG[2] + 2; h1 = GANG[3] - 2; }
    for (let x = 0; x < TW; x++, o += 4) {
      const x2 = x & ~1, emb = x & 1 ? (EMB[x2] + EMB[x2 + 2]) * 0.5 : EMB[x];
      EM[y * TW + x] = emb;
      if ((x >= h0 && x < h1) || (x >= h2 && x < h3)) continue;
      const kr = KR[x], fot = FT[x], dal = y > fot, topp = y < kr;
      const x4 = x & ~3, f4 = (x - x4) / 4;
      const big = BIG[x4] + (BIG[x4 + 4] - BIG[x4]) * f4;
      const rip = x & 1 ? (RIP[x2] + RIP[x2 + 2]) * 0.5 : RIP[x];
      let v = 0.64 + big + emb * (dal ? 0.8 : 1.5) + rip * (dal ? 0.2 : 0.55) + (hash(x, y, 37) - 0.5) * 0.05;
      if (topp) v += 0.07;
      else if (!dal) v -= 0.02 + ((y - 150) / 280) * 0.06;
      else { v -= 0.05; if (tA(x & ~1, y) > 0.62) v -= 0.1; }                    // trampade fläckar i dalen
      let i = v < 0.2 ? 0 : v < 0.36 ? 1 : v < 0.5 ? 2 : v < 0.66 ? 3 : v < 0.84 ? 4 : 5;
      if (y < Y0 + 2) i = Math.min(i, 3);                                    // bortre kanten mot fjällen
      else if (y === Y0 + 2) i = 5;
      let c = SNO[i];
      if (i >= 4 ? hash(x, y, 38) > 0.994 : i <= 2 && hash(x, y, 39) > 0.996) c = i >= 4 ? 0xffffff : SNO[4];   // glitter
      DD[o] = c >> 16; DD[o + 1] = (c >> 8) & 255; DD[o + 2] = c & 255; DD[o + 3] = 255;
    }
  }
  // 2. krönet under toppen: en ljus snökant (överhäng) med blå skugga under
  for (let x = 0; x < TW; x++) {
    const kr = KRON(x), iPist = PISTER.some((p) => x >= p.x0 && x < p.x1);
    put(x, kr - 2, SNO[5]); put(x, kr - 1, SNO[5]); put(x, kr, SNO[4]);
    if (iPist) { put(x, kr + 1, SNO[3]); put(x, kr + 2, SNO[3]); continue; }
    put(x, kr + 1, SNO[1]); put(x, kr + 2, SNO[1]); put(x, kr + 3, SNO[2]);
    if (bayer(x, kr + 4) < 0.5) put(x, kr + 4, SNO[2]);
    if (hash(x >> 2, 3, 40) > 0.7) put(x, kr + 3, SNO[1]);                    // istappar/snöklumpar under kanten
  }
  // 3. liftgatan: pistad gata under linan med pistmaskinens band
  for (let y = LIFT.y1 + 6; y < LIFT.y0; y++) {
    const lx = Math.round(liftX(y));
    for (let dx = -17; dx <= 17; dx++) {
      const x = lx + dx, a = Math.abs(dx);
      let c = SNO[4];
      if (a >= 5 && a <= 10) c = (y + (dx < 0 ? 0 : 1)) % 3 === 0 ? SNO[3] : SNO[4];    // banden
      if (a === 15) c = dx < 0 ? SNO[5] : SNO[5];                                      // kantvallen, ljus ovansida
      if (a === 16) c = dx < 0 ? SNO[3] : SNO[2];
      if (a === 17) c = dx < 0 ? SNO[4] : SNO[3];
      put(x, y, c);
    }
  }
  // 4. nedfarterna
  for (const Pi of PISTER) {
    const yA = KRON((Pi.x0 + Pi.x1) >> 1) + 3, yB = S.DAL[0] + 4;
    for (let y = yA; y < yB; y++) {
      const [xl, xr] = pistKant(Pi, y);
      for (let x = xl - 3; x <= xr + 3; x++) {
        let c;
        if (x < xl) c = x === xl - 1 ? SNO[5] : SNO[5];                                   // vänstra plogkanten: ljus
        else if (x < xl + 2) c = x === xl ? SNO[2] : SNO[3];                              // ... och skuggan ner i pisten
        else if (x >= xr + 1) c = x === xr + 1 ? SNO[1] : x === xr + 2 ? SNO[2] : SNO[3]; // högra kanten: skuggsidan
        else if (x >= xr - 1) c = SNO[5];
        else if (Pi.typ === 'slalom') {
          const lane = (x - Pi.x0) % 46, slit = wA(x, y) > 0.56;                          // pistmaskinens körfält, nedåkta fläckar
          if (lane === 0) c = SNO[3]; else if (lane === 1) c = SNO[5];
          else if (!slit && (x - xl) % 3 === 0) c = SNO[3];                               // räfflorna
          else c = slit && EM[y * TW + x] > 0.06 ? SNO[5] : SNO[4];
        } else {
          const e = EM[y * TW + x] * 0.7;
          c = e > 0.05 ? SNO[5] : e < -0.07 ? SNO[3] : SNO[4];
        }
        put(x, y, c);
      }
    }
  }
  // slalom: isiga, skrapade svängar vid portarna och snöplymer på yttersidan
  SLALOM.portar.forEach((po, k) => {
    const sid = po.x < 960 ? -1 : 1;
    for (let y = po.y - 3; y <= po.y + 6; y++) for (let x = po.x - 12; x <= po.x + 12; x++) {
      const t = Math.hypot((x - po.x - sid * 2) / 12, (y - po.y - 1.5) / 4.5);
      if (t >= 1) continue;
      put(x, y, t > 0.82 ? SNO[3] : hash(x >> 1, y, 41 + k) > 0.7 ? IS[2] : IS[3]);
      if (hash(x, y, 42 + k) > 0.92) put(x, y, 0xffffff);
    }
    const hx = po.x + sid * 15, hy = po.y + 4;                                             // snöplymen (en liten hög)
    for (let j = -2; j <= 1; j++) for (let i = -4 + Math.abs(j); i <= 4 - Math.abs(j); i++) put(hx + i, hy + j, j < 0 ? (i < 1 ? SNO[5] : SNO[4]) : j === 0 ? SNO[3] : SNO[2]);
  });
  // skidspåren i slalombacken: par av spår som skär mellan portarna (skugga i spåret, ljus på högerkanten)
  const spar = (pts, bredd = 3) => {
    for (let k = 0; k + 1 < pts.length; k++) {
      const [xa, ya] = pts[k], [xb, yb] = pts[k + 1];
      let px = null;
      for (let y = Math.round(ya); y < Math.round(yb); y++) {
        const u = (y - ya) / (yb - ya), x = Math.round(xa + (xb - xa) * (1 - Math.cos(u * Math.PI)) / 2);
        const fr = px == null ? x : px;
        for (let xx = Math.min(fr, x); xx <= Math.max(fr, x); xx++) for (const o of [0, bredd]) { put(xx + o, y, SNO[2]); if (get(xx + o + 1, y) !== SNO[2]) put(xx + o + 1, y, SNO[5]); }
        px = x;
      }
    }
  };
  for (const [o, lag] of [[-7, 0], [-2, 4], [4, -3], [8, 2]]) {
    const pts = [[SLALOM.start.x + o, KRON(SLALOM.start.x) + 3]];
    for (const po of SLALOM.portar) pts.push([po.x + o + (po.x < 960 ? 6 : -6), po.y + lag]);
    pts.push([960 + o * 3, S.DAL[0] + 2]);
    spar(pts);
  }
  // målet och starten: färgade linjer i snön
  for (let x = SLALOM.x0 + 6; x < SLALOM.x1 - 6; x++) if ((x >> 2) % 2 === 0) { put(x, SLALOM.mal, 0xc84a52); put(x, SLALOM.mal + 1, 0xe08088); }
  for (let x = SLALOM.start.x - 30; x <= SLALOM.start.x + 30; x++) put(x, SLALOM.start.y + 4, (x >> 2) % 2 ? 0x4a74c0 : 0x7c9cd8);
  // pulkabacken: guppen (ljus ovansida, blå undersida) och rännorna
  for (const gy of PULKA.gupp) {
    for (let x = PULKA.x0 + 3; x < PULKA.x1 - 3; x++) {
      const wob = Math.sin(x / 17 + gy) * 2.5;
      for (let y = gy - 10; y <= gy + 10; y++) {
        const d = (y - gy - wob) / 9;
        if (d < -1 || d >= 1) continue;
        put(x, y, d < -0.4 ? SNO[5] : d < 0.1 ? SNO[4] : d < 0.5 ? SNO[2] : SNO[3]);
      }
    }
  }
  for (let k = 0; k < 4; k++) {
    const sx = PULKA.x0 + 70 + k * 100;
    let px = null;
    for (let y = PULKA.start.y - 4; y < S.DAL[0] + 4; y++) {
      const x = Math.round(sx + Math.sin(y / 26 + k) * 7 + Math.sin(y / 9 + k * 2) * 1);
      for (const xx of px == null ? [x] : [...new Set([px, x])]) {
        put(xx - 3, y, SNO[2]); put(xx - 2, y, IS[2]); put(xx - 1, y, IS[3]); put(xx, y, IS[3]); put(xx + 1, y, hash(xx, y, 43) > 0.85 ? 0xffffff : IS[3]); put(xx + 2, y, SNO[5]);
      }
      px = x;
    }
  }
  // fotspår uppför pulkabackens vänsterkant (barnen går upp igen)
  for (let y = KRON(PULKA.x0) + 6; y < S.DAL[0]; y += 3) { const x = PULKA.x0 + 12 + ((y / 3) & 1 ? 2 : -1) + Math.round(Math.sin(y / 40) * 2); put(x, y, SNO[1]); put(x + 1, y, SNO[2]); put(x, y - 1, SNO[5]); }
  // 5. toppen: skidspår från liften till starterna
  const toppspar = (xa, xb, ya, amp, per) => { for (let x = xa; x < xb; x++) for (const o of [0, 3]) { const y = ya + o + Math.round(Math.sin(x / per) * amp); put(x, y, SNO[2]); put(x, y + 1, SNO[5]); } };
  toppspar(1000, 1240, 139, 2, 30); toppspar(520, 1180, 127, 3, 40);
  // 6. utanför pisterna: harspår, kvistar och stenar som sticker upp
  for (const [hx0, hy0, len, s] of [[40, 160, 80, 1], [1250, 200, 70, 2], [1640, 170, 80, 3], [720, 230, 50, 4]]) {
    for (let k = 0; k < len; k++) {
      const x = Math.round(hx0 + k * 2.2 + Math.sin(k / 6 + s) * 8), y = Math.round(hy0 + k * 3);
      if (k % 3 || PISTER.some((p) => x > p.x0 - 6 && x < p.x1 + 6)) continue;
      put(x, y, SNO[1]); put(x + 2, y, SNO[1]); put(x + 1, y + 2, SNO[2]); put(x + 1, y + 4, SNO[2]); put(x, y - 1, SNO[5]); put(x + 2, y - 1, SNO[5]);
    }
  }
  for (let k = 0; k < 70; k++) {
    const x = Math.floor(hash(k, 1, 44) * TW), y = Math.floor(170 + hash(k, 2, 44) * 250);
    if (PISTER.some((p) => x > p.x0 - 8 && x < p.x1 + 8) || Math.abs(x - liftX(y)) < 22) continue;
    if (hash(k, 3, 44) > 0.5) { for (let j = 0; j < 3 + (k % 3); j++) put(x + (j & 1 ? (k & 1 ? 1 : -1) : 0), y - j, j === 0 ? 0x4a3424 : 0x6e5034); put(x, y + 1, SNO[2]); }   // kvist
    else { for (let j = -2; j <= 1; j++) for (let i = -3; i <= 3; i++) { if (Math.abs(i) + Math.max(0, -j) * 1.5 > 3.5) continue; put(x + i, y + j, j === -2 || (j === -1 && i < 1) ? SNO[5] : i < 0 ? STENR[3] : STENR[1]); } put(x + 4, y + 1, SNO[2]); put(x - 2, y + 2, SNO[2]); for (let i = -2; i <= 3; i++) put(x + i, y + 2, SNO[2]); }   // sten med snömössa
  }
  // 7. plogvallen mellan backen och dalen (öppen där nedfarterna och liftgatan slutar)
  for (let x = 0; x < TW; x++) {
    if (PISTER.some((p) => x > p.x0 - 2 && x < p.x1 + 2) || Math.abs(x - LIFT.x0) < 20) continue;
    const f = FOT(x);
    put(x, f - 2, SNO[5]); put(x, f - 1, SNO[5]); put(x, f, SNO[4]); put(x, f + 1, SNO[2]); put(x, f + 2, bayer(x, 0) < 0.5 ? SNO[2] : SNO[3]);
  }
  // 8. dalen: den skottade och sandade gången mellan två plogvallar
  for (let x = gx0; x < gx1; x++) {
    const a = gy0 + Math.round(Math.sin(x / 37) * 1), b = gy1 + Math.round(Math.sin(x / 29 + 1) * 1);
    put(x, a - 4, SNO[5]); put(x, a - 3, SNO[5]); put(x, a - 2, SNO[4]); put(x, a - 1, SNO[2]);
    for (let y = a; y < b; y++) {
      const ruta = (y - a) === 0 ? SNO[2] : null;
      let c = ruta ?? (wA(x, y * 2) > 0.6 ? IS[3] : tA(x * 2, y) > 0.55 ? SNO[3] : 0xd2dcea);
      const h = hash(x, y, 45);
      if (h > 0.965) c = h > 0.988 ? 0x8a7458 : 0xb09878;                                   // sanden
      else if (h < 0.02) c = SNO[2];
      if (c === IS[3] && hash(x, y, 46) > 0.93) c = 0xffffff;
      put(x, y, c);
    }
    put(x, b, SNO[4]); put(x, b + 1, SNO[5]); put(x, b + 2, SNO[5]); put(x, b + 3, SNO[3]); put(x, b + 4, SNO[2]);
  }
  for (const ex of [gx0, gx1]) for (let y = gy0 - 4; y < gy1 + 5; y++) for (let k = 0; k < 4; k++) put(ex + (ex === gx0 ? -k : k), y, k === 0 ? SNO[3] : SNO[5 - (k & 1)]);
  // trampade platser: hållplatsen, liftkön, bänkarna, snögubben
  const platt = (cx, cy, rx, ry, s) => { for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) { const t = Math.hypot((x - cx) / rx, (y - cy) / ry) + (hash(x >> 1, y >> 1, s) - 0.5) * 0.25; if (t < 1) put(x, y, t > 0.85 ? SNO[3] : hash(x, y, s + 1) > 0.9 ? SNO[2] : 0xd2dcea); } };
  platt(HALLPLATS.x + 6, HALLPLATS.y - 2, 26, 9, 47); platt(LIFTKO.x + 14, LIFTKO.y - 10, 34, 18, 48); platt(SNOGUBBE.x, SNOGUBBE.y + 1, 16, 5, 49);
  for (const [bx, by] of BANKAR) platt(bx, by + 1, 20, 5, 50 + bx);
  // lastplatsen vid dalstationen: blå linje där man ställer sig
  for (let x = LIFT.x0 - 16; x <= LIFT.x0 + 16; x++) { put(x, LIFT.y0 + 8, (x >> 1) & 1 ? 0x3a64b8 : 0x5a84d0); put(x, LIFT.y0 + 9, SNO[2]); }
  // fotspår mellan platserna i dalen
  const steg = (xa, ya, xb, yb, s) => { const n = Math.round(Math.hypot(xb - xa, yb - ya) / 4); for (let k = 1; k < n; k++) { const u = k / n, x = Math.round(xa + (xb - xa) * u + Math.sin(u * 9 + s) * 3 + (k & 1 ? 1 : -1)), y = Math.round(ya + (yb - ya) * u + (k & 1 ? 1 : 0)); put(x, y, SNO[1]); put(x + 1, y, SNO[2]); put(x, y - 1, SNO[5]); } };
  steg(HALLPLATS.x + 10, HALLPLATS.y, 270, 474, 1); steg(ELD.x - 20, ELD.y + 4, 640, 474, 2); steg(ELD.x + 20, ELD.y + 2, LIFTKO.x - 10, LIFTKO.y + 6, 3); steg(SNOGUBBE.x - 10, SNOGUBBE.y + 3, 300, 520, 4); steg(1100, 474, 1240, 540, 5); steg(500, 474, 420, 512, 6);
  // 9. elden: smält, blöt mark och en ring av stenar med snö på
  for (let y = ELD.y - 9; y <= ELD.y + 9; y++) for (let x = ELD.x - 21; x <= ELD.x + 21; x++) {
    const t = Math.hypot((x - ELD.x) / 21, (y - ELD.y) / 9) + (hash(x >> 1, y >> 1, 51) - 0.5) * 0.2;
    if (t >= 1) continue;
    put(x, y, t > 0.8 ? (hash(x, y, 52) > 0.5 ? SNO[2] : 0xb4b8c4) : t > 0.6 ? (hash(x >> 1, y, 53) > 0.5 ? 0x8a8478 : 0x6e685e) : hash(x, y, 54) > 0.5 ? 0x3a3640 : 0x4e4a52);
  }
  for (let a = 0; a < 12; a++) {
    const an = (a / 12) * Math.PI * 2, sx = Math.round(ELD.x + Math.cos(an) * 14), sy = Math.round(ELD.y + Math.sin(an) * 6);
    for (let j = -2; j <= 1; j++) for (let i = -2; i <= 2; i++) { if (Math.abs(i) + Math.abs(j + 0.5) > 3) continue; put(sx + i, sy + j, j === -2 ? SNO[4] : (i < 0 || j < 0) ? STENR[3] : j === 1 || i === 2 ? STENR[0] : STENR[2]); }
  }
  // 10. granskogen (bakad, y-sorterad inbördes)
  for (const [x, y, h] of [...SKOG].sort((a, b) => a[1] - b[1])) blit(P, granPix(h, Math.round(h * 0.4), (x * 7 + y) % 5), x, y);
  D = null;
  return P.flush();
}
export const OPPETTEXT = () => $t`Skidor ${SKID_HYRA} kr, pulka ${PULKA_HYRA} kr – liften är gratis`;
