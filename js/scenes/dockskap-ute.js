// 🌳 TRÄDGÅRDEN – Dockskåpets första köpbara rum (v0.172, Carl 2026-11-22: "det ska även finnas ingame purchables för
// dockskåpet … du kan sätta priserna"). Ett sjätte rum till höger om badrummet: husets baksida med fönster och dörr,
// gräsmattan, och utesaker som inte finns i möbelarket utan ritas här pixel för pixel (Pix): poolen, gungan,
// studsmattan, grillen, äppelträdet, sandlådan, parasollet, staketet, rabatten och hundkojan. Varje sak har en
// reaktion i Leka (re) och några är säten (seat: gungan, studsmattan). Rummet är låst (🔒) tills Trädgården är köpt i
// Butiken (kop.js 'dock.tradgard', 29 kr); låst ritas det ändå, med startmöbleringen, så att man ser vad man får.
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { $t, $n } from '../core/i18n.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { propKit } from '../city/props.js';

export const FW = 384, FH = 216, WALL_Y = 86;
const tone = (pal, v, x, y) => { const t = Math.max(0, Math.min(0.999, v)) * (pal.length - 1), i = Math.floor(t); return pal[Math.min(pal.length - 1, i + (t - i > bayer(x, y) ? 1 : 0))]; };

// rummet (samma fält som RUM i dockskap.js): ute = egen bakgrund (tradgardBg), kop = varan som låser upp det
export const TRADGARD_RUM = { id: 'tradgard', ik: '🌳', name: $n('TRÄDGÅRDEN'), ute: true, kop: 'tradgard', wall: 0x9ad0ff, wallDk: 0x5a8ab8, floorA: 0x5aa84a, floorB: 0x4e9a40, windows: [], view: 'tradgard' };
export const ARSTIDER = [{ id: 'sommar', namn: $t('Sommar'), ik: '☀️' }, { id: 'host', namn: $t('Höst'), ik: '🍂' }, { id: 'vinter', namn: $t('Vinter'), ik: '❄️' }];

// ---------- bakgrunden: husets baksida och gräsmattan (per årstid, dag/natt) ----------
// Samma hantverk som nya Landet (js/landet/karta.js, hus.js) och stadens hus (js/tassbacken/hus.js): tonramper med
// Bayer-dither i övergångarna, ljuset uppifrån vänster, gräset i parkgräsets ramp med strån, klöver och blommor,
// en ljusgul liggande panel med vita knutar, takfot och hängränna, stensockel, stentrappa, fönster med foder,
// spröjs och gardiner, fönsterlådor med pelargoner, stuprör och en vägglykta. Allt målas en gång och cachas per
// årstid och dag/natt (dockskap.js uteBg).
const { fyll, kruka, blomlada } = PENNOR;
const { VIT, TAKR, ZINK, JARN, STEN, MASS, BLAD, BLOMMOR } = FARGER;
const PANEL = [0x8a6a3a, 0xb8955a, 0xd8b878, 0xecd496, 0xf8e8b8];   // ljusgul panel
const DORR = [0x14301e, 0x1e4a2e, 0x2a6a42, 0x3a8a56, 0x5aaa72];    // altandörrens gröna
const GLD = [0x26364e, 0x3a5274, 0x5a7ca4, 0x8eb2d6, 0xcce2f4];     // glas på dagen
const GLN = [0x7a3e14, 0xb06a28, 0xe09a44, 0xffcc78, 0xfff0c4];     // tänt fönster
const GR = [0x2d5a28, 0x3a7131, 0x49863a, 0x5a9a42, 0x6daf4b, 0x88c458];   // stadens och Landets parkgräs
const SNO = [0x8a9ab4, 0xaebcd2, 0xccd6e6, 0xe4eaf4, 0xf6f8fc];
const SINGEL = [0x6e6a62, 0x8a857a, 0xa49e90, 0xbcb6a6, 0xd2ccbc];
const LOV = [0xb84a2a, 0xd8782a, 0xe0a030, 0xc8562a, 0x9a6a2a];
function vnoise(x, y, s, seed) {
  const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy;
  tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
// gräset (som grassPx i js/landet/karta.js): fläckigt i flera skalor, små tuvor med ljus ovansida, kvantat till rampen
function grasPx(x, y, host) {
  const emb = vnoise(x, y, 3.4, 105) - vnoise(x + 0.7, y + 1.6, 3.4, 105);
  const n = (vnoise(x, y, 30, 101) * 0.58 + vnoise(x, y, 13, 102) * 0.28 + vnoise(x, y, 6, 103) * 0.14) * 0.6 + vnoise(x, y, 9, 104) * 0.24 + emb * 0.85 + (hash(x, y, 106) - 0.5) * 0.12 + 0.1;
  const i = n < 0.3 ? 0 : n < 0.41 ? 1 : n < 0.53 ? 2 : n < 0.65 ? 3 : n < 0.77 ? 4 : 5;
  let c = mul(GR[i], 0.97 + hash(x, y, 107) * 0.05);
  const dry = vnoise(x, y, 60, 108);
  if (host) c = mix(c, 0xa8a040, 0.3 + dry * 0.2);
  else if (dry > 0.6) c = mix(c, 0x9aa850, (dry - 0.6) * 0.6);
  return c;
}
function snoPx(x, y) {
  const emb = vnoise(x, y, 4, 115) - vnoise(x + 0.8, y + 1.4, 4, 115);
  const n = vnoise(x, y, 34, 111) * 0.6 + vnoise(x, y, 11, 112) * 0.25 + emb * 0.7 + (hash(x, y, 113) - 0.5) * 0.06 + 0.12;
  const i = n < 0.28 ? 1 : n < 0.42 ? 2 : n < 0.62 ? 3 : 4;
  return hash(x, y, 114) > 0.996 ? 0xffffff : SNO[i];
}
// fönster med foder, krönlist, spröjs, gardiner, fönsterbräda och blomlåda (som fonster i js/landet/hus.js)
function fonster(P, x, y, w, h, o) {
  const { natt, vinter, ljus } = o;
  P.rect(x - 4, y - 4, w + 8, h + 8, mul(VIT[0], 0.7));
  fyll(P, x - 3, y - 3, x + w + 2, y + h + 2, (X, Y) => tone2(VIT, X === x - 3 || Y === y - 3 ? 0.97 : X === x + w + 2 || Y === y + h + 2 ? 0.42 : 0.76, X, Y));
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => {
    const u = (Y - y) / (h - 1);
    if (natt) return tone2(GLN, 0.92 - u * 0.45, X, Y);
    let v = 0.84 - u * 0.55; if ((((X * 2 - Y * 3) % 23) + 23) % 23 < 3) v += 0.28;
    return tone2(GLD, v, X, Y);
  });
  if (natt) ljus.push([x, y, w, h]);
  // gardinerna i sidorna (draperade, smalast mitt på höjden)
  const G = natt ? mix(o.gardin, 0xffd890, 0.3) : o.gardin;
  P.hl(x, y, w, mul(G, 0.78)); P.hl(x, y + 1, w, G);
  for (let Y = y + 2; Y < y + h; Y++) { const u = (Y - y) / h, b = Math.max(2, Math.round(2 + Math.abs(u - 0.5) * 7)); for (let i = 0; i < b; i++) { P.px(x + i, Y, i === b - 1 ? mul(G, 0.74) : G); P.px(x + w - 1 - i, Y, i === b - 1 ? mul(G, 0.74) : mix(G, 0xffffff, 0.2)); } }
  P.darken(x, y + 2, w, 1, 0.8);
  // spröjsen (vita med skugga under och till höger)
  const mx = x + (w >> 1) - 1, my = y + (h >> 1) - 1, S = natt ? VIT.map((c) => mul(mix(c, 0x8a5a30, 0.35), 0.62)) : VIT;
  fyll(P, mx, y, mx + 1, y + h - 1, (X) => (X === mx ? S[4] : S[2])); P.darken(mx + 2, y, 1, h, 0.82);
  fyll(P, x, my, x + w - 1, my + 1, (X, Y) => (Y === my ? S[4] : S[2])); P.darken(x, my + 2, w, 1, 0.82);
  // krönlisten och fönsterbrädan
  P.hl(x - 6, y - 7, w + 12, VIT[4]); P.hl(x - 6, y - 6, w + 12, VIT[2]); P.hl(x - 5, y - 5, w + 10, VIT[1]);
  P.hl(x - 6, y + h + 3, w + 12, VIT[4]); P.hl(x - 6, y + h + 4, w + 12, VIT[1]); P.darken(x - 5, y + h + 5, w + 10, 2, 0.74);
  // blomlådan under brädan
  blomlada(P, x + 2, y + h + 8, w - 4, vinter ? [0xf6f8fc, 0xe4eaf4, 0xccd6e6] : o.lada);
  if (vinter) for (let X = x + 2; X < x + w - 2; X++) if (hash(X, 3, 9) > 0.25) P.px(X, y + h + 9 - Math.floor(hash(X, 4, 9) * 4), SNO[4]);
}
const tone2 = (pal, v, x, y) => { const f = Math.max(0, Math.min(0.999, v)) * (pal.length - 1); let i = Math.floor(f); if (f - i > 0.25 + bayer(x, y) * 0.5) i++; return pal[Math.min(pal.length - 1, i)]; };
// en sten i marken: ljus uppe till vänster, skugga nere till höger (som stone i karta.js)
function sten(P, cx, cy, rx, ry, base, seed) {
  for (let x = Math.floor(cx - rx) + 1; x <= Math.ceil(cx + rx); x++) P.darken(x, Math.round(cy + ry), 1, 1, 0.7);
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry); if (t >= 1) continue;
    const l = -((x + 0.5 - cx) / rx) * 0.55 - ((y + 0.5 - cy) / ry) * 0.75 + (hash(x, y, seed) - 0.5) * 0.3;
    P.px(x, y, l > 0.5 ? mix(base, 0xfff8ec, 0.38) : l > 0.05 ? mix(base, 0xfff8ec, 0.12) : l > -0.45 ? mul(base, 0.84) : mul(base, 0.62));
  }
}
// en buske vid husgrunden: klumpar i bladrampen, ljus uppe till vänster, mörk kant
function buske(P, cx, by, rx, ry, seed, host, vinter) {
  const pal = host ? [0x4a2a14, 0x7a3a18, 0xa85a26, 0xc87a3c, 0xe0a050] : BLAD;
  const cy = by - ry;
  for (let y = Math.floor(cy - ry) - 1; y <= by; y++) for (let x = Math.floor(cx - rx) - 1; x <= Math.ceil(cx + rx) + 1; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d = dx * dx + dy * dy + (vnoise(x, y, 3, seed) - 0.5) * 0.5;
    if (d > 1) continue;
    let v = 0.62 - dx * 0.22 - dy * 0.3 + (vnoise(x, y, 2.5, seed + 1) - 0.5) * 0.5;
    if (d > 0.8) v -= 0.25;
    P.px(x, y, vinter && dy < -0.2 && hash(x, y, seed + 2) > 0.25 ? SNO[dx < 0.2 ? 4 : 3] : tone2(pal, v, x, y));
  }
  for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx) + 3; x++) P.darken(x, by + 1, 1, 1, bayer(x, by) < 0.6 ? 0.72 : 0.84);
}
export function tradgardBg(arstid, night) {
  const P = new Pix(FW, FH), vinter = arstid === 'vinter', host = arstid === 'host', ljus = [];
  const SOCK = WALL_Y - 7, DX0 = 36, DX1 = 64, DY0 = 28;   // sockelns överkant, altandörren
  // ---- taket och hängrännan (y 0–8)
  for (let y = 0; y < 5; y++) for (let x = 0; x < FW; x++) {
    const k = (((x + (y >> 1 & 1) * 3) % 6) + 6) % 6;
    let v = 0.5 + y * 0.06 - x / FW * 0.08 + (hash((x + 3) / 6 | 0, 0, 3) - 0.5) * 0.16 + (k === 0 ? -0.24 : k === 2 || k === 3 ? 0.12 : 0);
    P.px(x, y, vinter && y < 3 ? SNO[y === 0 ? 4 : 3 - (k === 0 ? 1 : 0)] : tone2(TAKR, v, x, y));
  }
  P.hl(0, 5, FW, ZINK[4]); P.hl(0, 6, FW, ZINK[2]); P.hl(0, 7, FW, ZINK[0]);
  if (vinter) for (let x = 0; x < FW; x += 1) if (hash(x, 1, 21) > 0.82) { const n = 1 + Math.floor(hash(x, 2, 21) * 3); for (let j = 0; j < n; j++) P.px(x, 8 + j, j === n - 1 ? 0xd8eaf8 : 0xf0f8fc); }   // istappar
  // ---- väggen: liggande panel, skugga under takfoten, knutar i hörnen
  fyll(P, 0, 8, FW - 1, SOCK - 1, (x, y) => {
    const r = (y - 8) % 4, rad = (y - 8) >> 2;
    let v = 0.64 + (hash(rad, x >> 4, 31) - 0.5) * 0.08 - x / FW * 0.1;
    if (r === 3) v -= 0.3; else if (r === 0) v += 0.14;
    if (hash(x >> 1, rad, 32) > 0.985) v -= 0.12;
    return tone2(PANEL, v, x, y);
  });
  for (let i = 0; i < 4; i++) P.darken(0, 8 + i, FW, 1, 0.66 + i * 0.09);
  for (const kx of [0, FW - 4]) fyll(P, kx, 8, kx + 3, SOCK - 1, (X, Y) => tone2(VIT, X === kx ? 0.97 : X === kx + 3 ? 0.42 : 0.76 - (Y - 8) / 80 * 0.1, X, Y));
  // vattbrädan och sockeln i huggen sten
  P.hl(0, SOCK - 2, FW, VIT[4]); P.hl(0, SOCK - 1, FW, VIT[1]);
  fyll(P, 0, SOCK, FW - 1, WALL_Y - 1, (x, y) => {
    const rad = (y - SOCK) >= 4 ? 1 : 0, ry = (y - SOCK) - rad * 4, bx = x + rad * 7, blk = Math.floor(bx / 14), rx = bx % 14;
    if (ry === 3 || rx === 13) return STEN[0];
    let v = 0.56 + (hash(blk, rad, 41) - 0.5) * 0.24 + (rx === 0 ? 0.12 : 0) + (ry === 0 ? 0.14 : 0) - ry * 0.05;
    if (hash(x, y, 42) > 0.92) v += 0.1;
    return tone2(STEN, v, x, y);
  });
  P.darken(0, SOCK, FW, 1, 0.8);
  // ---- fönstren (samma ställen som förut) och altandörren
  fonster(P, 100, 20, 60, 40, { natt: night, vinter, ljus, gardin: 0xf4c8d0, lada: BLOMMOR.rod });
  fonster(P, 250, 20, 60, 40, { natt: night, vinter, ljus, gardin: 0xf6f0dc, lada: BLOMMOR.rosa });
  P.rect(DX0 - 5, DY0 - 7, DX1 - DX0 + 10, SOCK - DY0 + 7, mul(VIT[0], 0.7));
  fyll(P, DX0 - 4, DY0 - 6, DX1 + 3, SOCK - 1, (X, Y) => tone2(VIT, X === DX0 - 4 || Y === DY0 - 6 ? 0.97 : X === DX1 + 3 ? 0.42 : 0.76, X, Y));
  P.hl(DX0 - 7, DY0 - 9, DX1 - DX0 + 14, VIT[4]); P.hl(DX0 - 7, DY0 - 8, DX1 - DX0 + 14, VIT[2]);
  fyll(P, DX0, DY0, DX1 - 1, SOCK - 1, (X, Y) => tone2(DORR, 0.6 - (X - DX0) / (DX1 - DX0) * 0.16 + (X === DX0 ? 0.24 : 0) - (X === DX1 - 1 ? 0.26 : 0) - (Y - DY0) / 200, X, Y));
  const gx0 = DX0 + 4, gx1 = DX1 - 5, gy0 = DY0 + 4, gy1 = SOCK - 14;
  fyll(P, gx0, gy0, gx1, gy1, (X, Y) => { const u = (Y - gy0) / (gy1 - gy0); if (night) return tone2(GLN, 0.9 - u * 0.5, X, Y); let v = 0.82 - u * 0.5; if ((((X * 2 - Y * 3) % 19) + 19) % 19 < 3) v += 0.28; return tone2(GLD, v, X, Y); });
  if (night) ljus.push([gx0, gy0, gx1 - gx0 + 1, gy1 - gy0 + 1]);
  P.hl(gx0 - 1, gy0 - 1, gx1 - gx0 + 3, DORR[0]); P.vl(gx0 - 1, gy0, gy1 - gy0 + 1, DORR[0]); P.hl(gx0 - 1, gy1 + 1, gx1 - gx0 + 3, DORR[4]); P.vl(gx1 + 1, gy0, gy1 - gy0 + 1, DORR[4]);
  P.vl(gx0 + ((gx1 - gx0) >> 1), gy0, gy1 - gy0 + 1, night ? DORR[0] : DORR[3]);
  for (let k = 1; k < 4; k++) P.hl(gx0, gy0 + Math.round((gy1 - gy0) * k / 4), gx1 - gx0 + 1, night ? DORR[0] : DORR[3]);
  P.hl(gx0, SOCK - 10, gx1 - gx0 + 1, DORR[1]); P.hl(gx0, SOCK - 4, gx1 - gx0 + 1, DORR[4]);   // spegeln nertill
  P.rect(DX1 - 5, DY0 + 28, 2, 4, MASS[2]); P.px(DX1 - 5, DY0 + 28, MASS[4]); P.px(DX1 - 6, DY0 + 29, MASS[3]);   // handtaget
  // vägglyktan till höger om dörren
  const lx = DX1 + 10, ly = 40;
  P.rect(lx - 1, ly - 14, 3, 4, JARN[2]); P.px(lx - 1, ly - 14, JARN[4]);
  P.hl(lx - 2, ly - 9, 7, JARN[1]); P.hl(lx - 1, ly - 10, 5, JARN[2]);
  fyll(P, lx - 1, ly - 8, lx + 3, ly - 3, (X, Y) => (night ? (X === lx - 1 ? GLN[4] : GLN[3]) : X === lx - 1 ? 0xf4f6ee : Y > ly - 5 ? 0xb8c2bc : 0xdce2d6));
  P.vl(lx - 2, ly - 8, 6, JARN[3]); P.vl(lx + 4, ly - 8, 6, JARN[0]); P.hl(lx - 2, ly - 2, 7, JARN[1]); P.hl(lx - 1, ly - 1, 5, JARN[2]);
  if (night) ljus.push([lx - 1, ly - 8, 5, 6]);
  // stupröret i högra hörnet
  const sx = FW - 14;
  for (let y = 8; y <= SOCK + 2; y++) { P.px(sx, y, ZINK[4]); P.px(sx + 1, y, ZINK[2]); P.px(sx + 2, y, ZINK[0]); P.darken(sx + 3, y, 1, 1, 0.78); }
  P.rect(sx - 1, 7, 5, 2, ZINK[2]); P.hl(sx - 1, 7, 5, ZINK[4]);
  for (let y = 20; y < SOCK - 4; y += 16) { P.hl(sx - 1, y, 5, JARN[2]); P.px(sx - 1, y, JARN[4]); }
  // ---- gräsmattan (vinter: snö; höst: gulare med löv)
  for (let y = WALL_Y; y < FH; y++) for (let x = 0; x < FW; x++) P.px(x, y, vinter ? snoPx(x, y) : grasPx(x, y, host));
  if (!vinter) {
    // strån och tuvor (som paintGrassDeko i karta.js)
    for (let y = WALL_Y + 7; y < FH; y++) for (let x = 1; x < FW - 1; x++) {
      if (hash(x, y, 81) < 0.9) continue;
      const lean = hash(x, y, 82) < 0.3 ? -1 : hash(x, y, 82) > 0.7 ? 1 : 0;
      P.px(x, y, GR[1]); P.px(x, y - 1, host ? mix(GR[3], 0xa8a040, 0.3) : GR[3]);
      if (hash(x, y, 83) > 0.4) P.px(x + lean, y - 2, host ? 0xb8b060 : GR[hash(x, y, 84) > 0.6 ? 5 : 4]);
    }
    // klöverfläckar
    for (let y = WALL_Y + 8; y < FH - 2; y++) for (let x = 1; x < FW - 2; x++) {
      if (hash(x, y, 91) < 0.97 || vnoise(x, y, 14, 90) < 0.62) continue;
      P.px(x, y, 0x5aa662); P.px(x + 1, y, 0x4c9658); P.px(x, y + 1, 0x3e8048); P.px(x + 1, y + 1, 0x2e6a3a);
      if (!host && hash(x, y, 92) > 0.8) P.px(x, y - 1, 0xecdcec);
    }
    // blommor i gruppor (prästkrage, maskros, blåklocka, rödklöver, smörblomma)
    if (!host) for (let y = WALL_Y + 10; y < FH - 2; y++) for (let x = 2; x < FW - 3; x++) {
      const h = hash(x, y, 101), mv = vnoise(x, y, 30, 100);
      if (!(mv > 0.6 ? h > 0.994 - (mv - 0.6) * 0.022 : h > 0.9996)) continue;
      const q = hash(x, y, 102);
      if (q < 0.4) { P.px(x, y + 1, 0x3e7a34); if (q < 0.2) { P.px(x - 1, y, 0xf6f4ec); P.px(x, y, 0xf2c830); P.px(x + 1, y, 0xf6f4ec); P.px(x, y - 1, 0xf6f4ec); } else P.px(x, y, 0xf6f4ec); }
      else if (q < 0.62) { P.px(x, y, 0xf6d23a); P.px(x, y + 1, 0xc49a22); }
      else if (q < 0.76) { P.px(x, y, 0x9a7ae0); P.px(x, y + 1, 0x6a50b0); }
      else if (q < 0.88) { P.px(x, y, 0xe07aa2); P.px(x + 1, y, 0xc85a88); }
      else P.px(x, y, 0xfbe45a);
    }
    // höstlöven: små löv med mörkare underkant
    if (host) for (let k = 0; k < 140; k++) {
      const x = 2 + Math.floor(hash(k, 1, 91) * (FW - 4)), y = WALL_Y + 6 + Math.floor(hash(k, 2, 91) * (FH - WALL_Y - 8)), c = LOV[k % LOV.length];
      P.px(x, y, c); P.px(x + 1, y, mix(c, 0xfff0a0, 0.25)); P.px(x, y + 1, mul(c, 0.72)); if (k % 3 === 0) P.px(x + 1, y + 1, mul(c, 0.6));
    }
  } else {
    // vinter: grässtrån som sticker upp ur snön
    for (let k = 0; k < 60; k++) { const x = 2 + Math.floor(hash(k, 1, 95) * (FW - 4)), y = WALL_Y + 10 + Math.floor(hash(k, 2, 95) * (FH - WALL_Y - 12)); P.px(x, y, 0x5a6a3a); P.px(x, y - 1, 0x7a8a4a); if (k & 1) P.px(x + 1, y - 2, 0x8a9a5a); P.darken(x + 1, y + 1, 1, 1, 0.92); }
  }
  // singelkanten längs sockeln (gräset står högre: ljus kant, skugga från huset)
  for (let y = WALL_Y; y < WALL_Y + 4; y++) for (let x = 0; x < FW; x++) {
    if (y === WALL_Y + 3 && hash(x, 0, 51) > 0.55) continue;
    let c = vinter ? SNO[3 - (hash(x, y, 52) > 0.7 ? 1 : 0)] : tone2(SINGEL, 0.5 + (hash(x, y, 53) - 0.5) * 0.5 - (y === WALL_Y ? 0.2 : 0), x, y);
    P.px(x, y, c);
  }
  for (let x = 0; x < FW; x++) { const y = WALL_Y + 4 - (hash(x, 0, 51) > 0.55 ? 1 : 0); P.px(x, y, vinter ? SNO[4] : host ? mix(GR[5], 0xa8a040, 0.3) : GR[5]); }
  for (let i = 0; i < 3; i++) P.darken(0, WALL_Y + i, FW, 1, 0.74 + i * 0.08);
  // buskarna vid grunden (mellan fönstren och i hörnet)
  buske(P, 206, WALL_Y + 2, 13, 8, 61, host, vinter); buske(P, 226, WALL_Y + 3, 9, 6, 62, host, vinter);
  buske(P, 345, WALL_Y + 2, 12, 8, 63, host, vinter);
  // stentrappan framför altandörren, i två steg
  const t0 = DX0 - 6, t1 = DX1 + 5;
  fyll(P, t0, SOCK, t1, WALL_Y - 1, (X, Y) => tone2(STEN, Y === SOCK ? 0.95 : 0.6 - (Y - SOCK) * 0.06 + ((X - t0) % 11 === 0 ? -0.22 : 0) - (X === t1 ? 0.25 : 0), X, Y));
  fyll(P, t0 - 4, WALL_Y, t1 + 4, WALL_Y + 5, (X, Y) => tone2(STEN, Y === WALL_Y ? 0.92 : 0.56 - (Y - WALL_Y) * 0.06 + ((X - t0 + 5) % 13 === 0 ? -0.22 : 0) - (X >= t1 + 3 ? 0.25 : 0) + (X === t0 - 4 ? 0.12 : 0), X, Y));
  P.darken(t0 - 3, WALL_Y + 6, t1 - t0 + 9, 1, 0.66); P.darken(t0 - 2, WALL_Y + 7, t1 - t0 + 8, 1, 0.84); P.darken(t1 + 5, WALL_Y + 1, 1, 6, 0.74);
  if (vinter) { P.hl(t0 - 4, WALL_Y, t1 - t0 + 9, SNO[4]); P.hl(t0, SOCK, t1 - t0 + 1, SNO[4]); }
  P.hl(DX0 + 4, SOCK, DX1 - DX0 - 8, 0x9a5a3a); for (let X = DX0 + 4; X < DX1 - 4; X += 2) P.px(X, SOCK, 0xc88a5a);   // dörrmattan
  if (!vinter) { kruka(P, t0 - 10, WALL_Y + 4, 0xe04848); kruka(P, t1 + 7, WALL_Y + 4, 0xf0c030); }
  // stenplattorna från trappan
  for (let r = 0; r < 4; r++) for (let i = 0; i < 2; i++) {
    const x = 36 + i * 13 + (r & 1) * 4, y = WALL_Y + 10 + r * 9, w = 11, h = 6;
    P.darken(x + 1, y + h, w, 1, 0.68); P.darken(x + w, y + 1, 1, h, 0.8);
    fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => {
      if ((X === x || X === x + w - 1) && (Y === y || Y === y + h - 1)) return null;
      const v = X === x || Y === y ? 0.88 : X === x + w - 1 || Y === y + h - 1 ? 0.3 : 0.58 + (hash(X, Y, 71 + r) - 0.5) * 0.18;
      return vinter && Y < y + 3 && hash(X, Y, 72) > 0.2 ? SNO[Y === y ? 4 : 3] : tone2(STEN, v, X, Y);
    });
  }
  // några stenar i gräset
  for (const [x, y, r] of [[18, 200, 2.4], [372, 128, 1.8], [96, 212, 1.6], [168, 100, 1.4]]) sten(P, x, y, r + 0.4, r * 0.7 + 0.3, vinter ? 0xd4dce8 : 0xa8a296, x);
  // ---- natten: allt mörkare och blåare, utom de tända rutorna (och ett varmt sken på gräset under fönstren)
  if (night) {
    const lit = (x, y) => ljus.some(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h), d = P.d;
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      if (lit(x, y)) continue;
      const i = (y * FW + x) * 4, c = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2], n = mix(mul(c, 0.62), 0x101838, 0.12);
      d[i] = n >> 16; d[i + 1] = (n >> 8) & 255; d[i + 2] = n & 255;
    }
    for (const [cx, w] of [[130, 28], [280, 28], [50, 12]]) for (let y = WALL_Y + 2; y < WALL_Y + 26; y++) for (let x = cx - w; x <= cx + w; x++) {
      const t = Math.hypot((x - cx) / w, (y - WALL_Y - 6) / 18); if (t >= 1) continue;
      if (bayer(x, y) < (1 - t) * 0.7) { const i = (y * FW + x) * 4, c = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2], n = mix(c, 0xffd890, 0.12); d[i] = n >> 16; d[i + 1] = (n >> 8) & 255; d[i + 2] = n & 255; }
    }
  }
  return P.flush();
}

// ---------- utesakerna (ritade i kod) ----------
// { icon, name, w, h, solidH?, seat?: { up }, bilder(): canvas[] (bildrutor), re: reaktionen i Leka
//   (anim, dur, ljud, fx: { slag, n, o }, toggle: 'lit' tänd/släck) }
const F = new Map();
const frames = (k, n, fn) => { let a = F.get(k); if (!a) { a = Array.from({ length: n }, (_, i) => { const P = new Pix(UTE[k].w, UTE[k].h); fn(P, i); return P.flush(); }); F.set(k, a); } return a; };
// markskugga (som i js/landet/deko.js): bara på tomma pixlar, förskjuten åt höger (ljuset uppifrån vänster), läggs sist
function markskugga(P, cx, cy, rx, ry, a = 0.34) {
  const d = P.d;
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    if (x < 0 || y < 0 || x >= P.w || y >= P.h || d[(y * P.w + x) * 4 + 3]) continue;
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry); if (t >= 1) continue;
    const q = Math.max(0, Math.min(3, Math.round((1 - t) * 3 + bayer(x, y) - 0.5))) / 3;
    if (q > 0) P.px(x, y, 0x0a0c18, a * (0.45 + 0.55 * q));
  }
}
// kontur i en mörk ton av grannfärgen (aldrig svart): hård nedtill/till höger, mjukare upptill/till vänster
function kontur(P, f = 0.42) {
  const { w, h, d } = P, add = [];
  const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 200;
  const C = (x, y) => { const i = (y * w + x) * 4; return (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3]) continue;
    const n = A(x, y - 1) ? [x, y - 1, 1] : A(x - 1, y) ? [x - 1, y, 1] : A(x, y + 1) ? [x, y + 1, 0] : A(x + 1, y) ? [x + 1, y, 0] : null;
    if (n) add.push(x, y, mul(C(n[0], n[1]), f), n[2]);
  }
  for (let i = 0; i < add.length; i += 4) P.px(add[i], add[i + 1], add[i + 2], add[i + 3] ? 1 : 0.75);
}
const TRAG = [0x3a2214, 0x5e3a20, 0x86562e, 0xae7640, 0xd29a5c];   // gungans trä
const ROD = [0x5e0e16, 0x9a1a24, 0xd4323a, 0xf06868, 0xffb4ac];
const SVART = [0x14161c, 0x22252e, 0x343844, 0x4c525e, 0x6e7684];    // grillens emalj
const POOLB = [0x1e4a8a, 0x2c66b0, 0x3a86d0, 0x5aa8ea, 0x9ad2fa];    // poolens sida
const VATTEN = [0x1e5a94, 0x2a76b4, 0x3a92d0, 0x5cb2e6, 0x9ad6f6, 0xd8f2fc];
// en sned stolpe (2–3 px bred) från (x0, y0) till (x1, y1): ljus vänsterkant, mörk högerkant
function stolpe(P, x0, y0, x1, y1, pal, bw = 2) {
  for (let y = y0; y <= y1; y++) { const x = Math.round(x0 + (x1 - x0) * (y - y0) / Math.max(1, y1 - y0)); for (let i = 0; i < bw; i++) P.px(x + i, y, tone(pal, (i === 0 ? 0.8 : i === bw - 1 ? 0.3 : 0.55) - (y - y0) / (y1 - y0 + 1) * 0.12 + (hash(x, y >> 2, 3) - 0.5) * 0.1, x + i, y)); }
}
// äppelträdet: stadens lind (propKit().tree, med markskugga och rotben) med äpplen i kronan och två i gräset
function appeltradBild() {
  let a = F.get('appeltrad');
  if (a) return a;
  const S = new Pix(64, 84);
  markskugga(S, 37, 80.5, 21, 3, 0.3);   // kronans skugga på gräset (under stadsträdets egen markskugga)
  const cv = S.flush(), ctx = cv.getContext('2d');
  propKit().tree(ctx, 'lonn', 31, 80);
  const im = ctx.getImageData(0, 0, 64, 84), d = im.data, A = (x, y) => d[(y * 64 + x) * 4 + 3] > 200;
  const put = (x, y, c) => { const i = (y * 64 + x) * 4; d[i] = c >> 16; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = 255; };
  const apple = (x, y) => { put(x, y, 0xff9a88); put(x + 1, y, 0xd02c30); put(x, y + 1, 0xb02028); put(x + 1, y + 1, 0x7a141c); };
  let n = 0;
  for (let k = 0; k < 200 && n < 12; k++) {
    const x = 12 + Math.floor(hash(k, 1, 43) * 38), y = 12 + Math.floor(hash(k, 2, 43) * 28);
    if (!(A(x, y) && A(x + 1, y) && A(x, y + 1) && A(x + 1, y + 1) && A(x - 1, y) && A(x + 2, y + 1))) continue;
    apple(x, y); n++;
  }
  apple(18, 80); apple(43, 81);
  ctx.putImageData(im, 0, 0);
  a = [cv]; F.set('appeltrad', a); return a;
}
export const UTE = {
  pool: { icon: '🏊', name: $t('Poolen'), w: 56, h: 22, solidH: 14, re: { anim: 'wiggle', dur: 0.5, ljud: 'splash', fx: { slag: 'bubbla', n: 8, o: { upp: 18, fart: 20, g: -3, dur: 1.2, bredd: 30 } } }, bilder: () => frames('pool', 3, (P, f) => {
    // en uppblåsbar pool sedd snett uppifrån: ringen (ljus uppe till vänster), sidan med en vit rand och vattnet med krusningar
    const cx = 27.5, cy = 8.5, rx = 26.5, ry = 6.8, SIDA = 5;
    for (let x = 0; x < 56; x++) {
      const dx = (x + 0.5 - cx) / rx; if (Math.abs(dx) >= 1) continue;
      const yb = Math.floor(cy + ry * Math.sqrt(1 - dx * dx));
      for (let j = 0; j <= SIDA; j++) { const y = yb + j; P.px(x, y, j === 2 ? tone(VIT, 0.9 - (dx + 1) * 0.3, x, y) : tone(POOLB, 0.78 - (dx + 1) * 0.26 - j * 0.07 + (j === 0 ? 0.12 : 0), x, y)); }
    }
    for (let y = 0; y < 18; y++) for (let x = 0; x < 56; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, e = Math.sqrt(dx * dx + dy * dy);
      if (e >= 1) continue;
      if (e > 0.82) { P.px(x, y, tone(POOLB, 0.74 - dx * 0.2 - dy * 0.26 + (e < 0.87 ? -0.3 : 0), x, y)); continue; }
      let v = 0.66 - (y - cy + ry) / (2 * ry) * 0.3;
      if (dy < 0 && e > 0.66) v -= 0.22;                                                   // ringens skugga på vattnet
      if ((((x + f * 3 + y * 5) % 13) + 13) % 13 < 2 && hash(x >> 2, y, 7 + f) > 0.4) v += 0.24;   // krusningarna
      P.px(x, y, tone(VATTEN, v, x, y));
    }
    for (let k = 0; k < 5; k++) { const x = 12 + k * 7 + f * 2, y = 6 + (k & 1) * 3; P.px(x, y, 0xffffff); P.px(x + 1, y, VATTEN[5]); }
    kontur(P); markskugga(P, cx + 3, 19.6, rx, 2.4);
  }) },
  gunga: { icon: '🪢', name: $t('Gungan'), w: 48, h: 44, solidH: 8, seat: { up: 16, dx: 24 }, re: { anim: 'sway', dur: 1.4, ljud: 'squeak', hopp: true }, bilder: () => frames('gunga', 3, (P, f) => {
    const sw = [0, -3, 3][f], BAK = TRAG.map((c) => mul(c, 0.78));
    stolpe(P, 5, 3, 1, 42, BAK); stolpe(P, 41, 3, 45, 42, BAK);                    // de bakre benen
    stolpe(P, 7, 3, 4, 42, TRAG, 3); stolpe(P, 38, 3, 41, 42, TRAG, 3);            // de främre
    for (const [x, y] of [[2, 28], [40, 28]]) { P.hl(x + 1, y, 6, TRAG[3]); P.hl(x + 1, y + 1, 6, TRAG[1]); }   // stagen
    for (const x of [0, 3, 40, 44]) { P.hl(x, 43, 4, JARN[2]); P.px(x, 43, JARN[4]); }   // fotplåtarna
    for (let x = 2; x < 46; x++) for (let j = 0; j < 4; j++) P.px(x, j, tone(TRAG, (x === 2 || x === 45 ? 0.96 : [0.92, 0.66, 0.48, 0.24][j]) + (hash(x >> 2, j, 5) - 0.5) * 0.12, x, j));   // överliggaren
    for (const x of [19, 29]) { P.px(x, 4, JARN[3]); P.px(x, 5, JARN[1]); }   // krokarna
    for (const x0 of [19, 29]) for (let y = 6; y < 26; y++) { const x = Math.round(x0 + sw * (y - 6) / 20); P.px(x, y, y % 3 === 0 ? ZINK[1] : y % 3 === 1 ? ZINK[4] : ZINK[2]); }   // kedjorna
    for (let x = 16 + sw; x < 32 + sw; x++) { const e = x === 16 + sw; P.px(x, 26, e ? ROD[4] : ROD[3]); P.px(x, 27, e ? ROD[3] : ROD[2]); P.px(x, 28, ROD[1]); P.px(x, 29, mul(ROD[0], 0.7)); }   // sätet
    P.vl(31 + sw, 26, 3, ROD[0]);
    markskugga(P, 27, 42.4, 23, 2, 0.4); markskugga(P, 27 + sw, 41.6, 9, 1.6, 0.3);
  }) },
  studsmatta: { icon: '🤸', name: $t('Studsmattan'), w: 50, h: 16, solidH: 6, seat: { up: 4, dx: 25 }, re: { anim: 'boing', dur: 0.6, ljud: 'boing', hopp: true }, bilder: () => frames('studsmatta', 2, (P, f) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 50; x++) { const dx = (x - 25 + 0.5) / 25, dy = (y - 6 - f) / 5, d = dx * dx + dy * dy; if (d <= 1) P.px(x, y, d > 0.72 ? 0x3a7ad8 : ((x + y) & 1 ? 0x1a1a22 : 0x2a2a34)); }
    for (const x of [8, 24, 40]) P.rect(x, 10, 2, 6, 0x8a8a94);
    markskugga(P, 27, 14.6, 23, 1.6);
  }) },
  grill: { icon: '🔥', name: $t('Grillen'), w: 26, h: 30, solidH: 8, re: { anim: 'wiggle', dur: 0.5, ljud: 'sizzle', toggle: 'lit', fx: { slag: 'rok', n: 6, o: { upp: 18, fart: 8, g: -6, glapp: 0.12, dur: 1.4, col: ['#f4f4f8', '#d8d8e0'] } } }, bilder: () => frames('grill', 2, (P, f) => {
    // klotgrill: lock och skål i svart emalj med blank fläck uppe till vänster, tre ben, asktråg och hjul
    for (const [x0, x1, b] of [[6, 4, 0], [19, 21, 0], [12, 12, 1]]) stolpe(P, x0, 15, x1, 27, b ? ZINK.map((c) => mul(c, 0.7)) : ZINK, 2);
    P.hl(5, 21, 16, ZINK[4]); P.hl(5, 22, 16, ZINK[1]);                                              // asktråget
    for (const x of [3, 20]) { P.rect(x, 26, 3, 3, SVART[1]); P.px(x, 26, SVART[3]); P.px(x + 1, 27, ZINK[3]); P.px(x + 2, 28, SVART[0]); }   // hjulen
    const cx = 12.5, cy = 9, rx = 10.5, ry = 8;
    for (let y = 1; y <= 17; y++) for (let x = 1; x < 24; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; if (dx * dx + dy * dy >= 1) continue;
      let v = 0.6 - dx * 0.3 - dy * 0.34;
      if (Math.hypot(dx + 0.42, dy + 0.5) < 0.2) v = 0.98;
      P.px(x, y, tone(SVART, v, x, y));
    }
    for (let x = 2; x < 23; x++) P.px(x, 9, f ? (x > 4 && x < 20 ? (x & 1 ? 0xffc040 : 0xff7a2a) : 0xc84a1a) : SVART[0]);   // fogen mellan lock och skål (glöder när den är tänd)
    if (f) for (let x = 4; x < 21; x++) if (hash(x, 1, 9) > 0.4) P.px(x, 10, 0xb8401a);
    P.hl(10, 0, 6, TRAG[3]); P.hl(10, 1, 6, TRAG[1]); P.px(12, 2, ZINK[2]); P.px(13, 2, ZINK[1]);   // lockets handtag
    P.hl(23, 11, 2, TRAG[3]); P.hl(23, 12, 2, TRAG[1]);                                              // sidohandtaget
    P.px(8, 5, ZINK[4]); P.px(9, 5, ZINK[2]);                                                         // ventilen
    kontur(P); markskugga(P, 15, 28.4, 11, 1.8);
  }) },
  appeltrad: { icon: '🍎', name: $t('Äppelträdet'), w: 64, h: 84, solidH: 6, re: { anim: 'wiggle', dur: 0.8, ljud: 'shake', fx: { slag: 'apple', n: 3, o: { upp: -4, fart: 14, g: 90, glapp: 0.15, dur: 0.9, bredd: 40, hojd: 20, dy: 30 } }, fx2: { slag: 'lov', n: 4, o: { upp: -8, fart: 14, g: 12, glapp: 0.1, dur: 1.1, bredd: 40, dy: 30 } } }, bilder: appeltradBild },
  sandlada: { icon: '🏖️', name: $t('Sandlådan'), w: 44, h: 18, solidH: 10, re: { anim: 'wiggle', dur: 0.4, ljud: 'shake', fx: { slag: 'rok', n: 4, o: { upp: 8, fart: 12, g: -2, dur: 0.8, col: ['#e8d8a0', '#f4e8c0'], bredd: 24 } } }, bilder: () => frames('sandlada', 1, (P) => {
    P.rect(0, 4, 44, 14, 0x8a5a30); P.hl(0, 4, 44, 0xb07a48); P.rect(3, 7, 38, 10, 0xe8d8a0);
    for (let k = 0; k < 40; k++) P.px(4 + hash(k, 1, 51) * 36, 8 + hash(k, 2, 51) * 8, 0xd8c080);
    P.rect(8, 6, 7, 7, 0xd84a3a); P.hl(8, 6, 7, 0xf07a6a); P.rect(9, 3, 5, 3, 0xd84a3a);                 // hinken
    P.rect(30, 2, 2, 10, 0x8a8a94); P.rect(28, 10, 6, 4, 0x3a7ad8);                                    // spaden
    P.ell(22, 17, 20, 2, 0x000000, 0.25, 2);
  }) },
  parasoll: { icon: '⛱️', name: $t('Parasollet'), w: 34, h: 44, solidH: 4, re: { anim: 'sway', dur: 0.8, ljud: 'shake' }, bilder: () => frames('parasoll', 1, (P) => {
    P.rect(16, 10, 2, 34, 0x8a8a94); P.rect(13, 42, 8, 2, 0x4a4a54);
    for (let j = 0; j < 12; j++) for (let i = 0; i < 34; i++) { const dx = (i - 17 + 0.5) / 17, dy = j / 12; if (dx * dx + (1 - dy) * 0.0 + (dy * dy) * 0 > 1) continue; if (Math.abs(dx) > 1 - dy * 0.1 || j > 11) continue; if (j < 12 - Math.round(Math.sqrt(1 - dx * dx) * 11)) continue; P.px(i, j, (Math.floor((i + j * 0.3) / 5) & 1) ? 0xd84a3a : 0xf4f1ea); }
    P.hl(0, 11, 34, 0x8a3a2a); P.px(17, 0, 0x8a8a94);
    markskugga(P, 19, 43.2, 10, 1.4);
  }) },
  staket: { icon: '🪵', name: $t('Staketet'), w: 48, h: 16, solidH: 4, re: { anim: 'wiggle', dur: 0.4, ljud: 'knock' }, bilder: () => frames('staket', 1, (P) => {
    for (let x = 0; x < 48; x += 8) { P.rect(x + 1, 2, 4, 14, 0xf4f1ea); P.px(x + 2, 0, 0xf4f1ea); P.px(x + 3, 0, 0xf4f1ea); P.rect(x + 1, 1, 4, 1, 0xf4f1ea); P.rect(x + 4, 2, 1, 14, 0xc8c4b8); }
    P.rect(0, 5, 48, 2, 0xe8e4d8); P.rect(0, 11, 48, 2, 0xe8e4d8);
  }) },
  blomrabatt: { icon: '🌷', name: $t('Rabatten'), w: 40, h: 14, solidH: 4, re: { anim: 'wiggle', dur: 0.6, ljud: 'shake', fx: { slag: 'lov', n: 5, o: { upp: 10, fart: 14, g: 6, glapp: 0.08, dur: 1, bredd: 30, col: ['#ff5a7a', '#ffd23f', '#ff9ec0', '#ffffff'] } } }, bilder: () => frames('blomrabatt', 1, (P) => {
    for (let y = 8; y < 14; y++) for (let x = 0; x < 40; x++) P.px(x, y, tone([0x3a2414, 0x4a2e1a, 0x5a3a22], 0.3 + hash(x, y, 7) * 0.6, x, y));
    P.hl(0, 8, 40, 0x7a5a36);
    for (let k = 0; k < 9; k++) { const x = 2 + k * 4 + (k & 1), h = 3 + (k % 3); P.rect(x + 1, 8 - h, 1, h, 0x3e8a32); P.rect(x, 7 - h, 3, 2, [0xff5a7a, 0xffd23f, 0xff9ec0, 0xd84a3a, 0xf4f1ea][k % 5]); P.px(x + 1, 7 - h, 0xffffff, 0.5); }
  }) },
  hundkoja: { icon: '🐶', name: $t('Hundkojan'), w: 28, h: 26, solidH: 10, re: { anim: 'boing', dur: 0.5, ljud: 'squeak', fx: { slag: 'hjarta', n: 2, o: { upp: 10, fart: 6, g: 0, dur: 1 } } }, bilder: () => frames('hundkoja', 1, (P) => {
    P.rect(2, 10, 24, 16, 0xd84a3a); P.rect(2, 10, 24, 1, 0xf07a6a); P.rect(2, 25, 24, 1, 0x8a2a1a);
    for (let j = 0; j < 10; j++) { const w = 28 - j * 2.6; P.rect(14 - w / 2, 10 - j, w, 1, j === 9 ? 0x4a2a1a : 0x6a4424); P.px(14 - w / 2, 10 - j, 0x8a5a30); }
    for (let j = 0; j < 12; j++) for (let i = 0; i < 10; i++) { const dx = (i - 4.5) / 5, dy = j < 5 ? (5 - j) / 5 : 0; if (dx * dx + dy * dy <= 1) P.px(9 + i, 14 + j, 0x1a1016); }
    P.rect(20, 22, 5, 2, 0xf4f1ea); P.px(20, 21, 0xf4f1ea); P.px(24, 21, 0xf4f1ea); P.px(20, 24, 0xf4f1ea); P.px(24, 24, 0xf4f1ea);   // benet
  }) },
};
// startmöbleringen i trädgården (x = vänsterkant, y = fotlinje)
export const TRADGARD_SEED = [{ k: 'appeltrad', x: 300, y: 150 }, { k: 'pool', x: 150, y: 190 }, { k: 'gunga', x: 60, y: 150 }, { k: 'grill', x: 240, y: 130 }, { k: 'sandlada', x: 110, y: 120 }, { k: 'staket', x: 320, y: 206 }, { k: 'blomrabatt', x: 200, y: 104 }];
export const uteBild = (k, f = 0) => { const a = UTE[k]?.bilder(); return a ? a[Math.min(f, a.length - 1)] : null; };
