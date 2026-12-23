// 🏖️ PIXELSTRANDEN – kartan och marken (Nanis önskan: "fler platser att besöka, som en strand …").
// Stadens egen badstrand väster om Linnéstaden: kajen slutar och sanden tar vid. Man går hit längs kajen (västra
// stadsgränsen, js/strand/vagen.js) eller åker strandbussen från vilken hållplats som helst.
// Uppifrån och ner: himlen och kullarna (scenen) → sanddynerna med strandråg → STRANDPROMENADEN i trä med kiosken,
// badhytterna och lyktorna → den torra sanden (sandslottet, volleybollplanen, handdukarna, badvakten) → den våta sanden
// med snäckorna → HAVET i söder, som går från knädjupt till simdjup. BADBRYGGAN går rakt ut med trampolinen längst ut.
// I öster syns stadens stenkaj. (Solön är ön med färjan – där vänder havet åt norr och där fiskar man.)
//
// Marken målas EN gång (paintGround) med Solöns markpennor (js/solon/mark-kit.js): ramper i platta toner, ljus uppifrån
// vänster, en kant där materialen möts och skugga under allt som står på marken.
import { Pix, mul, hash } from '../core/floor-pix.js';
import { use, put, get, shade, cn, vnoise, pick, clamp01, band, BSAND, VSAND, PLANKA, grassPx, sandIdx, stone, tuft, strandrag, snacka } from '../solon/mark-kit.js';

export const TW = 1480, TH = 470;
export const G = { BASE: 126, TOP: 129, GANG: [126, 168], BOTTOM: 448 };        // husens fot, promenaden, längst ut man får simma
export const KAJ_X = 1404;                                                        // här börjar stadens stenkaj
export const KAJ_Y = 262;                                                         // kajens framkant (sedan muren ner i vattnet)
export const KIOSK = { x: 236, y: G.BASE, w: 112, h: 52, lucka: { x0: 262, x1: 322 } };
export const HYTTER = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 560 + i * 46, y: G.BASE, w: 38, h: 40, f: i }));
export const TORN = { x: 930, y: 262 };                                         // badvaktens stol
export const NAT = { x: 700, y0: 200, y1: 262 };                               // volleybollnätet (går snett bort från en)
// planen och nätet lutar: bort från en = åt höger (så syns nätets maskor och inte bara kanten)
export const snett = (y) => Math.round((231 - y) * 0.46);
export const PLAN = { x0: 612, y0: 198, x1: 788, y1: 266, jag: [652, 236], hon: [750, 236] };
export const SLOTT = { x: 440, y: 256 };                                       // här bygger man sandslottet
export const BARNSLOTT = { x: 520, y: 284 };
export const BRYGGA = { x0: 1116, x1: 1150, y0: 292, y1: 430, plan: [1100, 404, 1166, 432] };      // badbryggan + plattformen längst ut
export const TRAMP = { x: 1100, y: 420 };                                      // trampolinen sticker ut åt väster
export const BOJ = { x: 560, y: 424 };
export const HALLPLATS = { x: 1330, y: 160 };
export const SKYLT = { x: 1250, y: 160 };
export const DUSCH = { x: 880, y: 158 };
export const HANDDUKAR = [                                                       // [x, y, färger, parasoll?, upptagen?]
  { x: 160, y: 236, f: [0xe04848, 0xf4f1ea], p: 0, folk: 1 }, { x: 300, y: 250, f: [0x3a7bd5, 0xf4f1ea], p: 1 },
  { x: 840, y: 226, f: [0xf0b429, 0xfff6dc], p: 2, folk: 1 }, { x: 1020, y: 240, f: [0x46a35a, 0xf4f1ea], p: 3 }, { x: 1220, y: 246, f: [0xe060a0, 0xffe6f2], p: 0 },
];
export const BANKAR = [[470, 146], [900 + 60, 146], [1096, 146]];
export const LYKTOR = [40, 200, 380, 520, 860, 1040, 1160, 1290, 1440];          // promenadens lyktstolpar (ljusslingan hänger mellan dem)
export const LYKT_Y = 168;
export const KORGAR = [[390, 160], [1010, 160]];
export const SNACKPLATSER = [[96, 292], [210, 300], [356, 296], [590, 304], [676, 296], [806, 306], [980, 298], [1070, 290], [1210, 300], [1300, 296], [1360, 288], [452, 304]];
export const STENAR = [[24, 330, 26, 17], [58, 356, 17, 11], [16, 372, 22, 14], [70, 322, 10, 7], [40, 396, 14, 9]];

// strandlinjen: där den torra världen slutar. Kajen har sin egen kant.
export const strandlinje = (x) => (x >= KAJ_X - 6 ? KAJ_Y + 24 : 314 + Math.round(Math.sin(x / 210 + 0.6) * 9 + Math.sin(x / 61) * 4 + Math.sin(x / 19 + 1) * 1.4));
export const paBryggan = (x, y) => (x >= BRYGGA.x0 && x <= BRYGGA.x1 && y >= BRYGGA.y0 && y <= BRYGGA.y1) || (x >= BRYGGA.plan[0] && x <= BRYGGA.plan[2] && y >= BRYGGA.plan[1] && y <= BRYGGA.plan[3]);
export const iVatten = (x, y) => y > strandlinje(x) && !paBryggan(x, y);
// hur många px av figuren som är under ytan: 0 vid kanten → 17 (huvud och axlar syns)
export const djup = (x, y) => (iVatten(x, y) ? Math.round(clamp01((y - strandlinje(x)) / 40) * 17) : 0);

// gånghinder: utan badkläder får man blöta fötterna men inte gå längre ut
export function hinder(bad) {
  const o = [];
  o.push([0, 0, TW, G.BASE + 1]);
  o.push([KIOSK.x, KIOSK.y - 20, KIOSK.x + KIOSK.w, KIOSK.y + 3]);
  for (let x = 0; x < TW; x += 8) {
    if (x + 8 > BRYGGA.x0 - 1 && x < BRYGGA.x1 + 1) continue;
    const l = strandlinje(x + 4);
    o.push([x, bad && x < KAJ_X - 8 && x > 86 ? G.BOTTOM : l + (x >= KAJ_X - 8 ? -26 : 7), x + 8, TH]);
  }
  o.push([BRYGGA.x0 - 1, BRYGGA.y1 + 1, BRYGGA.x1 + 1, TH]);
  // bryggans kanter (man går ut på den från stranden och hoppar i längst ut)
  o.push([BRYGGA.x0 - 3, strandlinje(BRYGGA.x0) - 2, BRYGGA.x0, BRYGGA.y1], [BRYGGA.x1, strandlinje(BRYGGA.x1) - 2, BRYGGA.x1 + 3, BRYGGA.y1]);
  for (const [x, y, rx, ry] of STENAR) o.push([x - rx, y - ry, x + rx, y + ry]);
  o.push([TORN.x - 12, TORN.y - 5, TORN.x + 12, TORN.y + 1], ...[0, 1, 2, 3, 4].map((k) => { const y = NAT.y0 + k * 15; return [NAT.x + snett(y) - 6, y - 8, NAT.x + snett(y) + 6, y + 8]; }));
  o.push([SLOTT.x - 17, SLOTT.y - 8, SLOTT.x + 17, SLOTT.y + 2], [BARNSLOTT.x - 11, BARNSLOTT.y - 5, BARNSLOTT.x + 11, BARNSLOTT.y + 1]);
  for (const [x, y] of BANKAR) o.push([x - 15, y - 4, x + 16, y + 1]);
  for (const [x, y] of KORGAR) o.push([x - 4, y - 4, x + 5, y + 1]);
  for (const h of HANDDUKAR) if (h.p != null) o.push([h.x + 21, h.y - 10, h.x + 24, h.y - 7]);
  for (const x of LYKTOR) o.push([x - 1, LYKT_Y - 1, x + 2, LYKT_Y + 1]);
  o.push([DUSCH.x - 3, DUSCH.y - 2, DUSCH.x + 3, DUSCH.y + 1], [SKYLT.x - 2, SKYLT.y - 2, SKYLT.x + 3, SKYLT.y + 1], [HALLPLATS.x - 2, HALLPLATS.y - 2, HALLPLATS.x + 3, HALLPLATS.y + 1]);
  return o;
}

// ---------------------------------------------------------------- marken (en gång)
const GRUNT = [0xeefaf4, 0xbfeadc, 0x96dad4, 0x70c8ce, 0x52b4c6, 0x3c9eba, 0x2e88ac, 0x25719a, 0x1d5c86];   // ljust och grunt → simdjupt
const KAJS = [0x5c5850, 0x7c776d, 0x98938a, 0xb2ada2, 0xccc7bb];                // stadens kajsten
export const HAVSTON = GRUNT;
const nA = cn(3, 141), nB = cn(6, 142), torA = cn(18, 150), dyA = cn(26, 144), dyB = cn(11, 145), ruA = cn(60, 143);
export function paintGround() {
  const P = new Pix(TW, TH);
  use(P);
  const YW = new Int16Array(TW), YV = new Int16Array(TW), YD = new Int16Array(TW);
  for (let x = 0; x < TW; x++) {
    YW[x] = strandlinje(x);
    YV[x] = YW[x] - 17 + Math.round(Math.sin(x / 31 + 1) * 3 + (vnoise(x, 0, 12, 152) - 0.5) * 4);           // den våta sandens kant
    YD[x] = 88 + Math.round((vnoise(x, 0, 46, 153) - 0.5) * 22 + (vnoise(x, 0, 14, 154) - 0.5) * 7);          // dynernas krön
  }
  // ---- sanddynerna bakom promenaden: kullar av sand med gräs på krönen
  for (let x = 0; x < TW; x++) for (let y = YD[x]; y < G.GANG[0]; y++) {
    const dep = y - YD[x], gr = dep < Math.min(5 + vnoise(x, y, 9, 155) * 16, (vnoise(x, 0, 40, 156) - 0.3) * 70);   // (gräset tunnas ut mot kanterna)
    if (gr) { put(x, y, dep < 1 ? mul(grassPx(x, y, 0.2, 1), 1.08) : grassPx(x, y, dep > 9 ? -0.12 : 0.06, 1)); continue; }
    const l = (dyA(x - 1, y) - dyA(x + 1, y)) * 9 + (dyB(x, y - 1) - dyB(x, y + 1)) * 4;
    put(x, y, BSAND[Math.max(0, Math.min(4, sandIdx(x, y, dep < 2 ? 0.25 : 0.02, 0.3) + Math.round(Math.max(-1, Math.min(1, l)))))]);
  }
  for (let k = 0; k < 90; k++) { const x = 6 + Math.floor(hash(k, 1, 157) * (TW - 12)), y = YD[x] + 2 + Math.floor(hash(k, 2, 157) * 20); if (y < G.GANG[0] - 4) strandrag(x, y, 158 + k, 5 + ((hash(k, 3, 157) * 4) | 0)); }
  // ---- strandpromenaden: ett trädäck av långa bräder längs vattnet (smalare längre bort), skarvar i förband med spikar
  const RAD = [], BR = [4, 5, 5, 6, 6, 7, 7]; { let y = G.GANG[0]; BR.forEach((h, r) => { for (let q = 0; q < h; q++) RAD[y++] = [r, q, h]; }); }
  for (let y = G.GANG[0]; y < G.GANG[1]; y++) for (let x = 0; x < TW; x++) {
    if (x >= KAJ_X - 6) continue;
    const [r, q, h] = RAD[y] || [6, 6, 7], L = 58 + r * 4, xx = x + r * 37 + (r & 1) * 19, b = Math.floor(xx / L), lx = xx - b * L, n = hash(b, r, 160);
    let i = n > 0.7 ? 2 : n < 0.2 ? 4 : 3;
    if (q === h - 1) i = 1; else if (q === 0) i = Math.min(4, i + 1); else if (lx === 0) i = 1; else if (lx === 1) i = Math.min(4, i + 1);
    else if (hash((x + r * 5) >> 3, q, 161 + r) > 0.86) i -= 1;                        // ådringen ligger längs brädan
    let c = pick(PLANKA, i);
    if (q === (h >> 1) - 0 && (lx === 3 || lx === L - 3)) c = mul(c, 0.55);              // spikarna vid skarven
    if (y >= G.GANG[1] - 3) c = pick(PLANKA, y === G.GANG[1] - 3 ? 4 : y === G.GANG[1] - 2 ? 1 : 0);   // framkanten
    if (y < G.GANG[0] + 3) c = mul(c, 0.86);                                          // skuggan av dynen
    put(x, y, c);
  }
  // ---- torr sand: ramp, vindvågor i fläckar
  const STIG = (x, y) => { const g = (ax, ay, bx, by) => { const L = Math.hypot(bx - ax, by - ay), u = clamp01(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / (L * L)); return Math.hypot(x - ax - (bx - ax) * u, y - ay - (by - ay) * u); }; return Math.min(g(1133, 168, 1133, 300), g(292, 168, 300, 300)) + (vnoise(x, y, 13, 178) - 0.5) * 13 + (vnoise(x, y, 5, 179) - 0.5) * 5; };
  for (let y = G.GANG[1]; y < TH; y++) for (let x = 0; x < TW; x++) {
    if (x >= KAJ_X - 6 || y >= YV[x]) continue;
    let i = sandIdx(x, y, 0.1, 0.3);
    const sd = STIG(x, y), ph = ((y + Math.sin(x / 23) * 3 + Math.sin(x / 9)) % 6 + 6) % 6;
    if (sd > 9 && ruA(x, y) > 0.46) { if (ph < 1) i += 1; else if (ph < 2) i -= 1; }
    if (sd < 5 && i > 2 && hash(x, y, 180) > (sd > 2 ? 0.55 : 0.25)) i -= 1;                                                  // nött där folk går
    if (y < G.GANG[1] + 3) i = y === G.GANG[1] ? 0 : Math.min(i, 1);                  // skuggan under promenadens kant
    put(x, y, pick(BSAND, i));
  }
  // fotspår
  for (const [ax, ay, bx, by] of [[1133, 176, 1133, 292], [694, 174, 756, 300], [292, 174, 300, 298], [300, 290, 520, 298], [860, 180, 1010, 296]]) {
    const len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len;
    for (let s = 3, k = 0; s < len; s += 7, k++) {
      if (hash(k, ax, 164) < 0.16) continue;
      const q = k & 1 ? 2.4 : -2.4, fx = Math.round(ax + (bx - ax) * s / len + nx * q), fy = Math.round(ay + (by - ay) * s / len + ny * q);
      if (fy > YV[fx] - 3) continue;
      put(fx, fy, BSAND[0]); put(fx + 1, fy, BSAND[1]); put(fx, fy + 1, BSAND[1]); put(fx + 1, fy + 1, BSAND[2]); put(fx, fy + 2, BSAND[4]); put(fx + 1, fy + 2, BSAND[3]);
    }
  }
  // volleybollplanen: krattad sand med blå band runt om
  for (let y = PLAN.y0; y <= PLAN.y1; y++) for (let x = PLAN.x0; x <= PLAN.x1; x++) {
    const X = x + snett(y), kant = y <= PLAN.y0 + 1 || y >= PLAN.y1 - 1 || x <= PLAN.x0 + 1 || x >= PLAN.x1 - 1;
    if (kant) { put(X, y, y === PLAN.y0 || x === PLAN.x0 ? 0x6aa2e8 : 0x3a7bd5); if (y === PLAN.y1) shade(X, y + 1, 0.86); continue; }
    put(X, y, BSAND[Math.max(1, Math.min(4, sandIdx(X, y, 0.12, 0.16) + ((x + (y >> 1)) % 7 === 0 ? -1 : 0)))]);
  }
  // ---- våt sand: mörk vid vattnet, himlen speglas, ljusare uppåt
  for (let x = 0; x < KAJ_X - 6; x++) for (let y = YV[x]; y <= YW[x]; y++) {
    const v = (YW[x] - y) / Math.max(1, YW[x] - YV[x]);
    let c = VSAND[Math.min(3, band(0.5 + v * 2.9, x, y))];
    if (v < 0.5 && hash(x >> 1, y, 165) > 0.9 && vnoise(x, y, 8, 166) > 0.45) c = 0xc4dce0;
    else if (hash(x, y, 167) > 0.988) c = VSAND[0];
    put(x, y, c);
  }
  // tånglinjen där högvattnet slutade
  for (let x = 90; x < KAJ_X - 14; x++) {
    const y = YV[x] - 2 + Math.round(Math.sin(x / 50));
    if (torA(x, 0) < 0.6 || hash(x, 1, 168) < 0.35 || Math.abs(x - 1133) < 26) continue;
    put(x, y, hash(x, 2, 168) > 0.5 ? 0x3e5224 : 0x56702e); if (hash(x, 3, 168) > 0.7) put(x, y - 1, 0x74883c); shade(x, y + 1, 0.84);
  }
  for (let k = 0; k < 26; k++) { const x = 100 + Math.floor(hash(k, 4, 169) * 1280); snacka(x, YV[x] + 2 + Math.floor(hash(k, 5, 169) * 7), 2); }
  // ---- havet: från ljust turkos till simdjupt i platta band, sandribbor på botten, krusningar med skugga under
  const kr = (x, y) => nA(x * 0.36, y * 1.5) * 0.65 + nB(x * 0.15, y) * 0.35;
  for (let x = 0; x < TW; x++) for (let y = YW[x] + 1; y < TH; y++) {
    const d = y - YW[x], kaj = x >= KAJ_X - 6;
    let i = kaj ? 7 : band(0.5 + clamp01((d + clamp01((x - 1310) / 88) ** 2 * 112) / 118) * 7.2 + (vnoise(x, y * 2, 40, 170) - 0.5) * 1.1, x, y);
    const r = kr(x, y), r1 = kr(x, y - 1);
    if (d > 7 && d < 44 && (y + Math.round(Math.sin(x / 17) * 2 + Math.sin(x / 5.3) * 0.6)) % 6 === 0) i -= 1;   // ribborna på botten
    if (d > 4) { if (r > 0.7) i -= r > 0.8 ? 3 : 2; else if (r1 > 0.7) i += 1; else if (r < 0.26) i += 1; }
    if (d <= 2) i = Math.min(i, 1);
    put(x, y, pick(GRUNT, Math.max(d < 6 ? 0 : 1, Math.min(8, i))));
  }
  // ---- stenkajen i öster: samma gatsten som i Linnéstaden, sedan muren ner i vattnet
  for (let y = G.GANG[0]; y < KAJ_Y + 26; y++) for (let x = KAJ_X - 6; x < TW; x++) {
    const mur = y >= KAJ_Y;
    if (!mur) {
      const r = Math.floor(y / 9), o = (r & 1) * 8, b = Math.floor((x + o) / 16), lx = (x + o) % 16, ly = y % 9;
      let i = hash(b, r, 171) > 0.6 ? 2 : 3;
      if (lx === 15 || ly === 8) i = 0; else if (ly === 0 || lx === 0) i = Math.min(4, i + 1); else if (hash(x, y, 172) > 0.96) i -= 1;
      if (y >= KAJ_Y - 5) i = y === KAJ_Y - 5 ? 1 : 4; if (x < KAJ_X - 1) i = x === KAJ_X - 6 ? 1 : 4;
      put(x, y, KAJS[i]);
    } else {
      const r = Math.floor((y - KAJ_Y) / 7), o = (r & 1) * 9, lx = (x + o) % 18, ly = (y - KAJ_Y) % 7;
      let i = lx === 17 || ly === 6 ? 0 : ly === 0 ? 2 : 1;
      let c = KAJS[i]; if (y > KAJ_Y + 19) c = i ? 0x3e5224 : 0x2a3a1a;                    // tång vid vattenlinjen
      put(x, y, c);
    }
  }
  for (let y = G.GANG[1]; y < KAJ_Y + 20; y++) for (let k = 1; k <= 3; k++) shade(KAJ_X - 6 - k, y, k === 1 ? 0.7 : 0.86);     // kajens skugga på sanden
  // ---- stenarna i väster (udden) och deras skum
  for (const [x, y, rx, ry] of STENAR) { stone(x, y, rx, ry, 0x8c8c92, 173 + x); for (let k = -rx; k <= rx; k++) { const yy = Math.round(y + ry * Math.sqrt(Math.max(0, 1 - (k / rx) ** 2))) + 1; if (yy > YW[Math.max(0, x + k)] && hash(x + k, 3, 174) > 0.3) put(x + k, yy, 0xdff4f2); } }
  // gräset kryper ut vid promenadens kant och kajen
  for (let k = 0; k < 40; k++) { const x = 10 + Math.floor(hash(k, 6, 175) * 1380), y = G.GANG[1] + 4 + Math.floor(hash(k, 7, 175) * 9); if (Math.abs(x - 1133) > 20 && Math.abs(x - 720) > 60) (hash(k, 8, 175) > 0.5 ? strandrag(x, y, 176 + k, 4) : tuft(x, y, 177 + k, true)); }
  // bryggans skugga i vattnet och på sanden
  for (let y = BRYGGA.y0; y < BRYGGA.y1 + 5; y++) for (let x = BRYGGA.x0 + 3; x < BRYGGA.x1 + 6; x++) if (get(x, y)) shade(x, y, y > YW[x] ? 0.72 : 0.8);
  for (let y = BRYGGA.plan[1] + 4; y < BRYGGA.plan[3] + 6; y++) for (let x = BRYGGA.plan[0] + 3; x < BRYGGA.plan[2] + 6; x++) if (x < BRYGGA.x0 + 3 || x >= BRYGGA.x1 + 6) shade(x, y, 0.72);
  return P.flush();
}
