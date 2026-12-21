// HINDERBANAN och KANINHOPPNINGEN – grafiken (Carl 2026-12-21: «gör om allting så det blir fint»).
// Samma teknik som nya Landet (js/landet/deko.js, karta.js) och staden: allt målas EN gång med Pix,
// platta ytor med en ramp på 3–5 toner (Bayer-dither bara i övergången), ljus uppifrån vänster,
// konturer i en mörkare ton av grannfärgen, markskugga under allt som står på marken – och cachas.
//   hoppBak(FW, FH)    ridbanans bakgrund: läktaren med publik under tak, domartornet, träden, staketet
//   hoppSand(FW, y0, gy) ridbanans sand med hovspår (rullar med hästen)
//   kaninBak(FW, FH)   utställningshallen: tegelväggen med fönster och girlanger, läktaren med publik
//   kaninGolv(FW, y0, gy) gräsmattan med klippränder (rullar med kaninen)
//   hinderStod / hinderBom / malFlaggor   hindren (stöd, bommar) och mållinjens flaggor, cachade per utseende
// Bakgrunderna är periodiska i x (FW): scenerna rullar dem med drawImage(off) där off ∈ (−FW, 0].
// Publiken på läktarna är riktiga figurer (js/core/people.js) som sitter i rader: nästa rads bänk täcker benen.
import { Pix, mix, hash, bayer } from '../core/floor-pix.js';
import { personSprite, makeLook } from '../core/people.js';
import { HUS } from '../landet/karta.js';
import { husBild, husPos } from '../landet/hus.js';
import { propKit } from '../city/props.js';

// ---------- paletter (mörk → ljus), samma som Landet ----------
const KONTUR = 0x2a1c1e;
const TRA = [0x35211a, 0x573822, 0x7c532e, 0xa37442, 0xc6975e, 0xe0ba84];
const GRA = [0x3a342e, 0x5a5146, 0x7c7262, 0x9e9480, 0xbeb49e, 0xd8d0ba];
const VIT = [0x6c6658, 0x989080, 0xc2baa6, 0xe0d8c4, 0xf4ecd8, 0xfff8ec];
const STAL = [0x3e444c, 0x646c76, 0x8e98a2, 0xbcc4cc, 0xe6ecf0];
const STEN = [0x4c4840, 0x6e685c, 0x928c7c, 0xb6b09e, 0xd6d0be];
const TEGEL = [0x5a2a1e, 0x7e3c28, 0xa24e32, 0xc0663e, 0xd88456];
const BLAD = [0x10260f, 0x1c3e18, 0x2c5a22, 0x40782c, 0x5e9a3a, 0x86bc52];
const FALU = [0x3e1412, 0x5c1c16, 0x7e281e, 0x9c3426, 0xb84432];
const TAK = [0x22252c, 0x2e323b, 0x3c414c, 0x4e5461, 0x666d7c];
const GR = [0x2d5a28, 0x3a7131, 0x49863a, 0x5a9a42, 0x6daf4b, 0x88c458];
const SAND = [0xb89e72, 0xcbb287, 0xdac59a, 0xe6d4ac, 0xf0e2c0];
const TRAMP = [0x9a7c4c, 0xb08e58, 0xc4a26a, 0xd4b47e, 0xe0c694];   // upptrampad, fuktigare sand i spåret
const HO = [0x8a6a2a, 0xb89040, 0xd8b860, 0xeed890];                // hötussar
export const FARG = [0xd8343c, 0x3a7bd5, 0xf0b429, 0x46a35a, 0xc65fa0, 0xe87a2a];

// ---------- grundverktyg (som i Landet) ----------
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function tone(pal, v, x, y) {
  const f = clamp(v, 0, 0.999) * (pal.length - 1);
  let i = Math.floor(f);
  if (f - i > 0.25 + bayer(x, y) * 0.5) i++;
  return pal[Math.min(pal.length - 1, i)];
}
const tom = (P, x, y) => { const xx = x - P.ox, yy = y - P.oy; return xx >= 0 && yy >= 0 && xx < P.w && yy < P.h && !P.d[(yy * P.w + xx) * 4 + 3]; };
function kontur(P, dark = KONTUR, soft = dark, softA = 0.6) {
  const { w, h, d } = P;
  const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 200;
  const add = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3]) continue;
    const hard = A(x, y - 1) || A(x - 1, y), sft = A(x, y + 1) || A(x + 1, y);
    if (hard || sft) add.push(x, y, hard ? 1 : 0);
  }
  for (let i = 0; i < add.length; i += 3) P.px(add[i] + P.ox, add[i + 1] + P.oy, add[i + 2] ? dark : soft, add[i + 2] ? 1 : softA);
}
function markskugga(P, cx, cy, rx, ry, a = 0.3, bara = true) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t >= 1 || (bara && !tom(P, x, y))) continue;
    const q = clamp(Math.round((1 - t) * 3 + bayer(x, y) - 0.5), 0, 3) / 3;
    if (q > 0) P.px(x, y, 0x0a0c18, a * (0.4 + 0.6 * q));
  }
}
function brada(P, x, y, w, h, pal, seed = 0, lyft = 0) {
  for (let i = 0; i < w; i++) {
    const g = (hash((x + i) >> 2, y + seed, 5) - 0.5) * 0.16 + (hash(x + i, y, seed + 9) > 0.93 ? -0.18 : 0) + lyft;
    for (let j = 0; j < h; j++) P.px(x + i, y + j, tone(pal, (h === 1 ? 0.7 : 0.92 - (j / (h - 1)) * 0.5) + g, x + i, y + j));
  }
}
function stolpe(P, x, y0, y1, w, pal, seed = 0) {
  for (let y = y0; y <= y1; y++) for (let i = 0; i < w; i++) {
    let v = (w === 1 ? 0.62 : 0.86 - (i / (w - 1)) * 0.52) + (hash(x + i, y >> 1, seed) - 0.5) * 0.14 - ((y - y0) / Math.max(1, y1 - y0)) * 0.1;
    if (y === y0) v += 0.2;
    P.px(x + i, y, tone(pal, v, x + i, y));
  }
}
// värdebrus som går runt i x efter w (bakgrunderna rullar och ska gå ihop i kanten); minns senaste rutan, eftersom
// marken målas rad för rad och de flesta punkter delar ruta med den förra
function vnc(s, seed, w) {
  const n = Math.max(1, Math.round(w / s)), cw = w / n;
  let lx = NaN, ly = NaN, a = 0, b = 0, c = 0, d = 0;
  return (x, y) => {
    const fx = (((x % w) + w) % w) / cw, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
    if (ix !== lx || iy !== ly) { lx = ix; ly = iy; const i1 = (ix + 1) % n; a = hash(ix, iy, seed); b = hash(i1, iy, seed); c = hash(ix, iy + 1, seed); d = hash(i1, iy + 1, seed); }
    let tx = fx - ix, ty = fy - iy;
    tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
    return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
  };
}
const wrapPx = (P, x, y, c, a = 1) => P.px(((x % P.w) + P.w) % P.w, y, c, a);
// en period → dubbla bredden (scenerna ritar bilden vid off och off + 2·FW)
function dubbel(cv) {
  const c = document.createElement('canvas'); c.width = cv.width * 2; c.height = cv.height;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0); g.drawImage(cv, cv.width, 0);
  return c;
}
const lagg = (dst, P) => { dst.getContext('2d').drawImage(P.flush(), P.ox, P.oy); };

// ---------- publiken: riktiga figurer som sitter i rader ----------
// Figurerna läggs med drawImage (att läsa ut varje figurs pixlar är långsamt): nästa rads band ritas över benen.
const FOLK = [];
function folk() {
  if (FOLK.length) return FOLK;
  for (let i = 0; i < 22; i++) {
    let n = 0;
    const L = makeLook(() => hash(i, n++, 511));
    if (L.hat && (L.style === 'afro' || L.style === 'curly')) L.hat = null;   // mössa på stort hår blir en klump i den lilla storleken
    const dir = i === 6 || i === 16 ? 'left' : 'down', frame = i % 6 === 3 ? 10 : 5;   // två tittar mot hästen, några hejar
    FOLK.push({ cv: personSprite(L, dir, frame), w: 24, h: 40, top: L.kid ? 11 : 4, kid: !!L.kid });
  }
  return FOLK;
}
// rader: banden (bänk + sättsteg) målas av band(B, k, yb) i EN Pix för hela läktaren och läggs ut rad för rad;
// figurerna sitter på bänken och nästa rads band täcker benen. ledstang = ledstängernas x. wrap = bilden går runt i x.
function lakare(g, FW, { x0, x1, y0, T, rader, seed, band, gang = [], ledstang = [], glest = 0.2, steg = 11, wrap = false }) {
  const pool = folk(), B = new Pix(FW, T * rader, 0, y0);
  for (let k = 0; k < rader; k++) band(B, k, y0 + k * T);
  const bv = B.flush();
  for (let k = 0; k < rader; k++) {
    const yb = y0 + k * T;
    g.drawImage(bv, 0, k * T, FW, T, 0, yb, FW, T);
    for (const gx of ledstang) { g.fillStyle = '#bcc4cc'; g.fillRect(gx, yb - 6, 1, T + 6); g.fillStyle = '#e6ecf0'; g.fillRect(gx, yb - 6, 1, 1); }
    let forra = -1;
    for (let x = x0 + (wrap ? 0 : 7) + (k & 1) * (steg >> 1); x < x1 - (wrap ? 0 : 6); x += steg) {
      if (gang.some((q) => Math.abs(x - q) < 9)) continue;
      if (hash(x, k, seed) < glest) { forra = -1; continue; }
      let fi = Math.floor(hash(x, k, seed + 1) * pool.length) % pool.length;
      if (fi === forra) fi = (fi + 7) % pool.length;   // inte samma figur två gånger i rad
      forra = fi;
      const f = pool[fi];
      const dx = x + Math.round((hash(x, k, seed + 2) - 0.5) * 3) - (f.w >> 1);
      const sy = yb - 2 - f.top + (f.kid ? 1 : 0) + (hash(x, k, seed + 3) > 0.7 ? 1 : 0), hv = Math.min(f.h, yb + T - sy);
      if (hv <= 0) continue;
      for (const ox of wrap ? [0, -FW, FW] : [0]) if (dx + ox > -f.w && dx + ox < FW) g.drawImage(f.cv, 0, 0, f.w, hv, dx + ox, sy, f.w, hv);
    }
  }
}
// platt skugga (multiplicera med f) över en rektangel som redan är målad
function skugga(g, x, y, w, h, f) {
  const v = Math.round(f * 255);
  g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, w, h); g.restore();
}

// ---------- RIDBANAN ----------
// läktaren x 4–228 (tak, fyra rader, trappa i mitten), sedan domartornet och träden; staketet framför
const ST = { x0: 4, x1: 228, tak: 44, y0: 70, T: 12, rader: 4, gang: 116 };
export const HOPP_SAND_Y = 146;
export function hoppBak(FW, FH) {
  const C = document.createElement('canvas'); C.width = FW; C.height = FH;
  const fram = ST.y0 + ST.rader * ST.T;   // läktarens framkant (118)
  // 1) marken bakom staketet där läktaren slutar: gräs med tuvor och blommor, häck
  let P = new Pix(FW, 30, 0, 98);
  const gA = vnc(3, 31, FW), gB = vnc(3, 31, FW), gC = vnc(24, 30, FW);
  for (let y = 100; y < 128; y++) for (let x = ST.x1 - 4; x < FW + ST.x0 + 2; x++) {
    const emb = gA(x, y) - gB(x + 0.7, y + 1.4);
    const n = gC(x, y) * 0.5 + emb * 0.8 + 0.3 + (y - 100) / 90;
    wrapPx(P, x, y, GR[clamp(Math.floor(n * 5), 1, 5)]);
  }
  for (let i = 0; i < 40; i++) {
    const x = ST.x1 + 2 + Math.floor(hash(i, 1, 33) * (FW - ST.x1 - 6)), y = 104 + Math.floor(hash(i, 2, 33) * 20);
    P.px(x, y, BLAD[1]); P.px(x, y - 1, BLAD[2]); if (hash(i, 3, 33) > 0.5) P.px(x + 1, y - 2, BLAD[3]);
    if (hash(i, 4, 33) > 0.72) P.px(x, y - 2, [0xf2d23a, 0xfff8ec, 0xe86a8a][i % 3]);
  }
  lagg(C, P);
  // 2) träden och domartornet (samma som i Landet)
  const g = C.getContext('2d'); g.imageSmoothingEnabled = false;
  // två av Landets egna träd (samma bild som i Landet, ritad en gång): granen vid skogen och lövträdet vid ladan
  const kit = propKit(), trad = (kind, lx, ly, x, y) => { g.save(); g.translate(x - lx, y - ly); kit.tree(g, kind, lx, ly); g.restore(); };
  trad('gran', 1780, 112, ST.x1 + 16, 112);
  trad(['ek', 'lonn', 'lind', 'bjork', 'ek', 'lind'][Math.floor(hash(1730, 110, 61) * 6) % 6], 1730, 110, FW - 20, 110);
  const H = HUS.domartorn, hp = husPos('domartorn');
  g.drawImage(husBild('domartorn', false), ST.x1 + 50 - (H.x - hp.x), 126 - (H.base - hp.y));
  // halmbalar vid staketet
  P = new Pix(80, 30, FW - 80, 104);
  for (const [bx, by, bw] of [[FW - 58, 126, 16], [FW - 46, 126, 14], [FW - 53, 118, 14]]) {
    for (let y = by - 8; y < by; y++) for (let x = bx; x < bx + bw; x++) {
      const v = 0.85 - ((x - bx) / bw) * 0.35 - ((y - by + 8) / 8) * 0.25 + (((x + y) % 3 === 0) ? -0.12 : 0);
      P.px(x, y, tone(HO, v, x, y));
    }
    P.hl(bx + 1, by - 5, bw - 2, HO[0]); P.hl(bx + 1, by - 2, bw - 2, HO[0]);   // snören
  }
  kontur(P, mix(KONTUR, HO[0], 0.4), HO[0], 0.6);
  markskugga(P, FW - 42, 126.5, 22, 2.4, 0.3);
  lagg(C, P);
  // 3) läktaren: taket, bakväggen, raderna med publik, stolparna och flaggorna
  P = new Pix(FW, 34, 0, ST.tak - 2);
  const { x0, x1, tak } = ST;
  for (let y = tak; y < ST.y0 + 4; y++) for (let x = x0; x < x1; x++) {
    let c;
    if (y < tak + 6) { const r = x % 4; c = y === tak ? TAK[4] : r === 0 ? TAK[3] : r === 1 ? TAK[2] : TAK[1]; if (y === tak + 5) c = TAK[0]; }
    else if (y < tak + 11) c = tone(VIT, 0.95 - (y - tak - 6) * 0.18, x, y);          // vit takfot
    else if (y === tak + 11) c = mix(VIT[1], KONTUR, 0.3);
    else { const pl = x % 7; c = pl === 6 ? FALU[0] : tone(FALU, 0.42 - (pl === 0 ? -0.12 : 0) + (hash(x / 7 | 0, y >> 3, 41) - 0.5) * 0.1, x, y); }   // bakväggen i falurött
    P.px(x, y, c);
  }
  // takfoten: en bård med vimplar (färgade trekanter)
  for (let x = x0 + 2; x < x1 - 4; x += 8) { const c = FARG[(x >> 3) % FARG.length]; for (let j = 0; j < 4; j++) P.hl(x + j, tak + 11 + j, 7 - j * 2, j ? c : mix(c, 0xfff8ec, 0.35)); P.px(x + 6 - 3, tak + 14, mix(c, KONTUR, 0.4)); }
  kontur(P, mix(KONTUR, TAK[0], 0.4), mix(KONTUR, TAK[1], 0.5), 0.5);
  lagg(C, P);
  lakare(g, FW, {
    x0, x1, y0: ST.y0, T: ST.T, rader: ST.rader, seed: 511, gang: [ST.gang], ledstang: [ST.gang - 7, ST.gang + 6], glest: 0.25,
    band(P, k, yb) {
      for (let x = x0; x < x1; x++) {
        const iGang = Math.abs(x - ST.gang) < 7;
        for (let j = 0; j < ST.T; j++) {
          const y = yb + j;
          let c;
          if (iGang) c = j === 0 || j === 6 ? STEN[4] : tone(STEN, 0.62 - (j % 6) * 0.06, x, y);                               // trappsteg i betong
          else if (j < 2) c = tone(TRA, j === 0 ? 0.92 : 0.66, x, y);                                                           // bänken
          else if (j === 2) c = TRA[1];
          else c = tone(GRA, 0.66 - (j - 3) * 0.05 + ((x + k * 5) % 24 === 0 ? -0.2 : 0), x, y);                               // sättsteget, grånat trä
          P.px(x, y, c);
        }
      }
    },
  });
  // skuggan under taket: de bakre raderna ligger mörkare (platta steg)
  skugga(g, x0, tak + 12, x1 - x0, ST.y0 - tak - 12 + 2, 0.72);
  skugga(g, x0, ST.y0 + 2, x1 - x0, ST.T, 0.8);
  skugga(g, x0, ST.y0 + 2 + ST.T, x1 - x0, ST.T, 0.9);
  skugga(g, x0, ST.y0 + 2 + ST.T * 2, x1 - x0, ST.T, 0.96);
  P = new Pix(FW, 106, 0, ST.tak - 19);
  // framkanten: falurött plank med vit list
  for (let y = fram; y < 127; y++) for (let x = x0; x < x1; x++) {
    const j = y - fram;
    P.px(x, y, j === 0 ? VIT[5] : j === 1 ? VIT[3] : j === 2 ? VIT[1] : j === 5 ? FALU[1] : tone(FALU, 0.72 - (j - 3) * 0.1 + ((x % 32) === 0 ? -0.3 : 0), x, y));
  }
  // stolparna (vita) med snedsträvor upp mot taket
  for (const sx of [x0, 78, 154, x1 - 3]) {
    stolpe(P, sx, tak + 10, 126, 3, VIT, sx);
    if (sx > x0 && sx < x1 - 3) for (let i = 0; i < 6; i++) { P.px(sx - 1 - i, tak + 16 - i, VIT[3]); P.px(sx + 3 + i, tak + 16 - i, VIT[2]); }
  }
  // flaggstänger på taket
  for (let fx = x0 + 18; fx < x1 - 10; fx += 52) {
    P.vl(fx, tak - 16, 16, VIT[3]); P.px(fx + 1, tak - 15, VIT[1]); P.px(fx, tak - 17, 0xf0c040);
    const c = FARG[(fx >> 4) % FARG.length];
    for (let j = 0; j < 6; j++) for (let i = 0; i < 8 - j - (j > 2 ? j - 2 : 0); i++) P.px(fx + 1 + i, tak - 15 + j, j < 2 ? mix(c, 0xfff8ec, 0.3) : j < 4 ? c : mix(c, KONTUR, 0.3));
  }
  kontur(P, mix(KONTUR, FALU[0], 0.3), mix(KONTUR, FALU[1], 0.5), 0.5);
  lagg(C, P);
  // 4) arenans sandkant bakom staketet och det vita staketet
  P = new Pix(FW, 24, 0, 122);
  const sA = vnc(2.8, 52, FW), sB = vnc(2.8, 52, FW), sC = vnc(34, 50, FW), sD = vnc(7, 51, FW);
  for (let y = 126; y < HOPP_SAND_Y; y++) for (let x = 0; x < FW; x++) {
    const emb = sA(x, y) - sB(x + 0.7, y + 1.5);
    const n = sC(x, y) * 0.5 + sD(x, y) * 0.22 + emb * 0.3 + 0.3 - (y < 128 ? 0.2 : 0);
    P.px(x, y, SAND[clamp(Math.floor(n * 5), 0, 4)]);
  }
  // staketets skugga (ljuset uppifrån vänster: skuggan faller nedåt höger)
  for (let x = 0; x < FW; x++) { if (bayer(x, 141) < 0.6) wrapPx(P, x + 1, 141, 0x3a2a18, 0.22); wrapPx(P, x + 1, 142, 0x3a2a18, 0.12); }
  for (let x = 0; x < FW; x += 16) markskugga(P, x + 3, 141, 4, 1.6, 0.3, false);
  for (let x = 0; x < FW; x += 16) stolpe(P, x, 123, 140, 3, VIT, x);
  for (const ry of [128, 134]) for (let x = 0; x < FW; x++) if (x % 16 > 2) { P.px(x, ry, VIT[5]); P.px(x, ry + 1, VIT[3]); P.px(x, ry + 2, VIT[1]); }
  lagg(C, P);
  return dubbel(C);
}

// sanden i spåret: ramp med krattränder, upptrampat där hästen springer, hovspår, småsten och hö
export function hoppSand(FW, y0, gy) {
  const H = 216 - y0, P = new Pix(FW, H);
  const nA = vnc(2.8, 62, FW), nB = vnc(2.8, 62, FW), nC = vnc(32, 60, FW), nD = vnc(8, 61, FW);
  for (let y = 0; y < H; y++) for (let x = 0; x < FW; x++) {
    const Y = y0 + y, lane = Math.exp(-(((Y - gy - 4) / 10) ** 2));
    const emb = nA(x, Y) - nB(x + 0.7, Y + 1.5);
    const yy = Y + Math.round(Math.sin((x / FW) * Math.PI * 8) * 1.5);
    const krat = (1 - lane) * ((yy & 3) === 0 ? -0.05 : (yy & 3) === 1 ? 0.035 : 0);
    const slit = lane * (0.2 + nC(x, Y) * 1.4);   // upptrampat: mörkare där hästarna springer, med mjuka fläckiga kanter
    const n = nC(x, Y) * 0.5 + nD(x, Y) * 0.22 + emb * 0.32 + (hash(x, Y, 63) - 0.5) * 0.05 + 0.2 + krat - slit * 0.16 - (y < 2 ? 0.12 : 0);
    const i = clamp(Math.floor(n * 5), 0, 4);
    P.px(x, y, slit > 0.95 && i < 3 ? TRAMP[i + 1] : SAND[i]);
  }
  // hovspår: par av små halvmånar (gropen mörk upptill, upptrampad ljus kant nedtill)
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(hash(i, 1, 71) * FW), y = gy - y0 + Math.floor((hash(i, 2, 71) - 0.4) * 16);
    for (const [dx, dy] of [[0, 0], [5, 2]]) {
      const X = x + dx, Y = y + dy;
      if (Y < 3 || Y > H - 2) continue;
      wrapPx(P, X, Y, TRAMP[0]); wrapPx(P, X + 1, Y, TRAMP[0]); wrapPx(P, X + 2, Y, TRAMP[1]);
      wrapPx(P, X, Y + 1, TRAMP[1]); wrapPx(P, X + 2, Y + 1, TRAMP[2]);
      wrapPx(P, X, Y + 2, SAND[4]); wrapPx(P, X + 1, Y + 2, SAND[4]); wrapPx(P, X + 2, Y + 2, SAND[3]);
    }
  }
  // småsten (ljus ovansida, skugga under) och hötussar
  for (let i = 0; i < 30; i++) {
    const x = Math.floor(hash(i, 3, 72) * FW), y = 3 + Math.floor(hash(i, 4, 72) * (H - 6));
    wrapPx(P, x, y, STEN[4]); wrapPx(P, x + 1, y, STEN[2]); wrapPx(P, x, y + 1, STEN[1]); wrapPx(P, x + 1, y + 1, 0x8a7050, 0.6);
  }
  for (let i = 0; i < 14; i++) {
    const x = Math.floor(hash(i, 5, 73) * FW), y = 2 + Math.floor(hash(i, 6, 73) * (H - 4)), l = 3 + ((hash(i, 7, 73) * 3) | 0);
    for (let k = 0; k < l; k++) wrapPx(P, x + k, y - ((k + i) % 3 === 0 ? 1 : 0), HO[k === 0 ? 1 : 2 + (k & 1)]);
  }
  return dubbel(P.flush());
}

// ---------- UTSTÄLLNINGSHALLEN ----------
const KS = { y0: 80, T: 12, rader: 4, gang: [96, 288] };
export const KANIN_GOLV_Y = 134;
export function kaninBak(FW, FH) {
  const P = new Pix(FW, FH);
  const pil = (x) => { const m = ((x % 96) + 96) % 96; return m < 4 || m > 91; };   // pelarna i teglet vid x = 0, 96, 192, 288
  // tegelväggen: skift med fogar, varje sten en platt ton ur rampen
  for (let y = 0; y < 96; y++) for (let x = 0; x < FW; x++) {
    const r = (y + 2) >> 2, row = (y + 2) & 3, xx = x + (r & 1) * 5, bx = Math.floor(xx / 10);
    let c;
    if (row === 3 || xx % 10 === 9) c = 0xc8b8a4;                                                         // fogen
    else {
      let v = 0.48 + (hash(bx, r, 81) - 0.5) * 0.3 + (row === 0 ? 0.12 : 0) - (y < 22 ? 0.18 : 0);
      if (pil(x)) { const m = ((x % 96) + 96) % 96; v += m > 91 ? 0.18 : m < 2 ? -0.06 : -0.18; }
      c = tone(TEGEL, v, x, y);
    }
    P.px(x, y, c);
  }
  // takbalken
  for (let x = 0; x < FW; x++) { P.px(x, 18, TRA[3]); P.px(x, 19, TRA[2]); P.px(x, 20, TRA[1]); P.px(x, 21, 0x2a1a14, 0.5); }
  for (let bx = 0; bx < FW; bx += 96) for (let i = 0; i < 6; i++) { P.px(bx - 3 + i, 22 + (i < 3 ? i : 5 - i), TRA[2]); }
  // rundbågade fönster med spröjs, fönsterbleck och en ljusreflex
  for (let wx = 48; wx < FW; wx += 96) {
    const w = 22, h = 40, x0 = wx - (w >> 1), y0 = 30;
    for (let j = -2; j < h + 2; j++) for (let i = -2; i < w + 2; i++) {
      const dy = j - 10, dx = i - (w - 1) / 2, ut = j < 10 && Math.hypot(dx, dy) > w / 2 + 1.5;
      if (ut) continue;
      const kant = i < 0 || i >= w || j < 0 || j >= h || (j < 10 && Math.hypot(dx, dy) > w / 2 - 0.5);
      let c;
      if (kant) c = i < 0 || j < 2 ? VIT[5] : i >= w ? VIT[2] : VIT[4];
      else if (i === (w >> 1) || i === (w >> 1) - 1) c = i === (w >> 1) ? VIT[2] : VIT[4];                        // mittposten
      else if (j === 20 || j === 21) c = j === 20 ? VIT[4] : VIT[2];                                               // tvärposten
      else { const t = j / h; c = t < 0.35 ? 0xcfe6f4 : t < 0.7 ? 0x9cc4e2 : 0x7aa6cc; if ((i + j) % 9 === 0 && j < 18 && i < (w >> 1)) c = 0xeef8fc; if ((i - j * 0.6 | 0) % 11 === 3) c = mix(c, 0xffffff, 0.35); }
      P.px(x0 + i, y0 + j, c);
    }
    P.hl(x0 - 4, y0 + h + 2, w + 8, STEN[4]); P.hl(x0 - 4, y0 + h + 3, w + 8, STEN[2]); P.hl(x0 - 3, y0 + h + 4, w + 7, 0x3a1a14, 0.4);   // blecket och dess skugga
  }
  // rosettbanderoller på pelarna (tyg i färg, rosett med band, ingen text)
  for (let bx = 0; bx < FW; bx += 96) {
    const c = FARG[(bx / 96) % FARG.length], X = (x) => (((bx + x) % FW) + FW) % FW;
    for (let j = 0; j < 30; j++) for (let i = -5; i <= 5; i++) {
      if (j > 25 && Math.abs(i) < j - 25) continue;   // tygets V-skuren nederkant
      const v = 0.75 - (i + 5) / 10 * 0.35 - (j % 6 === 5 ? 0.1 : 0);
      P.px(X(i), 26 + j, v > 0.6 ? mix(c, 0xfff8ec, 0.25) : v > 0.48 ? c : mix(c, KONTUR, 0.3));
    }
    for (let i = -6; i <= 6; i++) P.px(X(i), 25, TRA[i < 0 ? 3 : 2]);   // stången
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
      const r = Math.hypot(i, j);
      if (r > 4.4) continue;
      P.px(X(i), 36 + j, r < 1.5 ? 0xf0c040 : r < 3 ? (Math.atan2(j, i) * 4 | 0) & 1 ? 0xfff8ec : VIT[3] : 0xf0c040);
    }
    for (let j = 0; j < 7; j++) { P.px(X(-2 - (j >> 2)), 41 + j, 0xd8343c); P.px(X(2 + (j >> 2)), 41 + j, 0x3a7bd5); }
  }
  // girlanderna: små trekantiga flaggor som hänger mellan pelarna
  for (let x = 0; x < FW; x++) {
    const m = ((x % 96) + 96) % 96, y = 23 + Math.round(Math.sin((m / 96) * Math.PI) * 6);
    P.px(x, y, VIT[1]);
    if (m > 4 && m < 92 && m % 6 === 0) {
      const c = FARG[(x / 6 | 0) % FARG.length];
      for (let j = 1; j < 5; j++) for (let i = 0; i < 6 - j * 1.2; i++) P.px(x + i + (j >> 1), y + j, j === 1 ? mix(c, 0xfff8ec, 0.3) : j < 4 ? c : mix(c, KONTUR, 0.35));
    }
  }
  // läktaren med publik
  const C = document.createElement('canvas'); C.width = FW; C.height = FH;
  const g = C.getContext('2d'); g.imageSmoothingEnabled = false;
  lagg(C, P);
  lakare(g, FW, {
    x0: 0, x1: FW, y0: KS.y0, T: KS.T, rader: KS.rader, seed: 733, gang: KS.gang, ledstang: KS.gang.flatMap((q) => [q - 7, q + 6]), wrap: true, glest: 0.3,
    band(P, k, yb) {
      for (let x = 0; x < FW; x++) {
        const iGang = KS.gang.some((g) => Math.abs(x - g) < 7);
        for (let j = 0; j < KS.T; j++) {
          const y = yb + j;
          let c;
          if (iGang) c = j === 0 || j === 6 ? STEN[4] : tone(STEN, 0.6 - (j % 6) * 0.06, x, y);
          else if (j < 2) c = tone(TRA, j === 0 ? 0.95 : 0.7, x, y);
          else if (j === 2) c = TRA[1];
          else c = tone(TRA, 0.42 - (j - 3) * 0.04 + ((x + k * 7) % 32 === 0 ? -0.18 : 0), x, y);
          P.px(x, y, c);
        }
      }
    },
  });
  // framkanten: vit sarg med färgade fält
  const F = new Pix(FW, KANIN_GOLV_Y - KS.y0 - KS.rader * KS.T, 0, KS.y0 + KS.rader * KS.T), fy = KS.y0 + KS.rader * KS.T;
  for (let y = fy; y < KANIN_GOLV_Y; y++) for (let x = 0; x < FW; x++) {
    const j = y - fy, f = (x % 48);
    let c = j === 0 ? VIT[5] : j === 1 ? VIT[3] : j === KANIN_GOLV_Y - fy - 1 ? VIT[0] : f < 2 ? VIT[1] : tone(VIT, 0.7 - j * 0.04, x, y);
    if (j > 1 && j < KANIN_GOLV_Y - fy - 1 && f > 8 && f < 40) { const c2 = FARG[(x / 48 | 0) % FARG.length]; c = j === 2 ? mix(c2, 0xfff8ec, 0.3) : c2; }
    F.px(x, y, c);
  }
  lagg(C, F);
  return dubbel(C);
}

// gräsmattan: rampen från Landet, klippränder, tuvor, klöver och sargens skugga
export function kaninGolv(FW, y0, gy) {
  const H = 216 - y0, P = new Pix(FW, H);
  const nA = vnc(3.2, 92, FW), nB = vnc(3.2, 92, FW), nC = vnc(30, 90, FW), nD = vnc(9, 91, FW);
  for (let y = 0; y < H; y++) for (let x = 0; x < FW; x++) {
    const Y = y0 + y, emb = nA(x, Y) - nB(x + 0.7, Y + 1.6);
    const rand = ((x / 48) | 0) & 1 ? 0.1 : -0.07;
    const slit = Math.exp(-(((Y - gy - 3) / 7) ** 2)) * (0.2 + nC(x, Y) * 1.3);   // banan där kaninerna skuttar: kortare, ljusare gräs
    const n = nC(x, Y) * 0.32 + nD(x, Y) * 0.18 + emb * 0.36 + 0.36 + rand + slit * 0.12 - (y < 3 ? 0.22 - y * 0.06 : 0);
    let c = GR[clamp(Math.floor(n * 6), 0, 5)];
    if (slit > 0.8) c = mix(c, 0x9aa850, 0.3);
    P.px(x, y, c);
  }
  for (let i = 0; i < 110; i++) {
    const x = Math.floor(hash(i, 1, 95) * FW), y = 6 + Math.floor(hash(i, 2, 95) * (H - 8)), s = hash(i, 3, 95);
    if (s < 0.6) { wrapPx(P, x, y, GR[1]); wrapPx(P, x, y - 1, GR[2]); wrapPx(P, x + 1, y - 2, GR[4]); wrapPx(P, x - 1, y - 1, GR[3]); if (s < 0.25) { wrapPx(P, x + 2, y - 1, GR[2]); wrapPx(P, x - 1, y - 3, GR[5]); } }   // tuva
    else if (s < 0.85) { wrapPx(P, x, y, 0xfff8ec); wrapPx(P, x + 1, y, VIT[3]); wrapPx(P, x, y + 1, GR[1]); }                                // klöver
    else { wrapPx(P, x, y, 0xf2d23a); wrapPx(P, x + 1, y, 0xd8a820); wrapPx(P, x, y + 1, GR[1]); }                                             // maskros
  }
  return dubbel(P.flush());
}

// ---------- hindren och mållinjen (cachade per utseende) ----------
const S = new Map();
function bild(key, w, h, ax, ay, fn) { let s = S.get(key); if (s) return s; const P = new Pix(w, h, -ax, -ay); fn(P); s = { img: P.flush(), ax, ay }; S.set(key, s); return s; }
export const sattUt = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
// stöden, foten, blomlådorna och markskuggan; (0, 0) = hindrets mitt på marken. liten = kaninhindret
export function hinderStod(typ, c, h, liten = false) {
  return bild(`stod|${typ}|${c}|${h}|${liten}`, 56, h + 34, 28, h + 22, (P) => {
    const ljus = mix(c, 0xfff8ec, 0.4), mork = mix(c, KONTUR, 0.38);
    const stod = (x, w, top) => {
      stolpe(P, x, top, 0, w, VIT, x);
      P.hl(x, top, w, ljus); P.hl(x, top + 1, w, c); P.px(x + w - 1, top + 1, mork);
      if (!liten) { P.hl(x, top + 7, w, c); P.px(x + w - 1, top + 7, mork); }
      P.hl(x - (liten ? 1 : 2), 0, w + (liten ? 2 : 4), VIT[3]); P.px(x - (liten ? 1 : 2), 0, VIT[5]);
    };
    if (liten) { for (const x of [-6, 5]) stod(x, 2, -h - 4); }
    else {
      if (typ === 'oxer') for (const x of [-7, 11]) stod(x, 3, -h - 4);
      for (const x of [-10, 8]) stod(x, 3, -h - 6);
      if (typ === 'mur') {
        const mt = -h + 2;
        for (let y = mt; y <= 0; y++) for (let x = -7; x <= 7; x++) {
          const row = (y - mt) >> 1, fog = ((y - mt) & 1) === 1 && ((x + 7 + row * 3) % 6 === 0);
          let v = 0.74 - ((x + 7) / 14) * 0.3 + (hash((x + 7 + row * 3) / 6 | 0, row, 4) - 0.5) * 0.3 - (y === 0 ? 0.25 : 0);
          if (fog) v -= 0.3;
          P.px(x, y, tone(TEGEL, v, x, y));
        }
        P.hl(-8, mt - 1, 17, STEN[4]); P.px(8, mt - 1, STEN[2]);
      } else if (typ === 'bom') {
        for (let x = -7; x <= 8; x++) { const f = ((x + 7) >> 2) & 1; P.px(x, -1, f ? c : VIT[4]); P.px(x, 0, f ? mork : VIT[2]); }   // markbommen
      }
      for (const [x, s] of [[-16, 3], [12, 8]]) {   // blomlådorna
        P.hl(x, 1, 5, TRA[3]); P.hl(x, 2, 5, TRA[1]); P.px(x, 1, TRA[4]);
        for (let i = 0; i < 5; i++) { P.px(x + i, 0, BLAD[2 + ((i + s) % 3)]); if ((i + s) % 2) P.px(x + i, -1, i % 3 ? ljus : 0xfff088); }
      }
    }
    kontur(P, mix(KONTUR, 0x4a3a30, 0.3), 0x5a4a40, 0.5);
    markskugga(P, 2, 2, liten ? 10 : 18, liten ? 1.6 : 2.4, 0.3);
  });
}
// en bom: (0, 0) = vänstra änden, överkanten
export function hinderBom(c, liten = false) {
  const w = liten ? 10 : 17;
  return bild(`bom|${c}|${liten}`, w + 4, 6, 1, 1, (P) => {
    const ljus = mix(c, 0xfff8ec, 0.4), mork = mix(c, KONTUR, 0.38);
    for (let x = 0; x < w; x++) { const f = (x >> (liten ? 1 : 2)) & 1; P.px(x, 0, f ? ljus : VIT[5]); P.px(x, 1, f ? c : VIT[3]); if (!liten) P.px(x, 2, f ? mork : VIT[1]); }
    kontur(P, mix(KONTUR, mork, 0.3), mix(KONTUR, mork, 0.5), 0.5);
  });
}
// mållinjen: två stänger med röd och vit flagga; (0, 0) = mitten på marken
export function malFlaggor(hoj) {
  return bild(`mal|${hoj}`, 30, hoj + 10, 15, hoj + 4, (P) => {
    for (const fx of [-3, 2]) { stolpe(P, fx, -hoj, 0, 2, STAL, fx); P.px(fx, -hoj - 1, 0xf0c040); P.px(fx + 1, -hoj - 1, 0xc89820); P.hl(fx - 1, 0, 4, STEN[3]); }
    for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) {
      const vag = (i >> 1) & 1 ? 0 : 1;
      P.px(-10 + i, -hoj + 1 + j + vag, j === 0 ? 0xf06a6a : j < 4 ? 0xd8343c : 0x9a2028);
      P.px(4 + i, -hoj + 1 + j + vag, j === 0 ? VIT[5] : j < 4 ? VIT[4] : VIT[2]);
    }
    kontur(P, mix(KONTUR, 0x4a3a30, 0.3), 0x5a4a40, 0.5);
    markskugga(P, 0, 1, 8, 1.6, 0.3);
  });
}
