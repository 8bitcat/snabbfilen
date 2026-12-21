// 🍋 LEMONADSTÅNDET – bilden (js/jobs/jobb-lemonad.js ritar spelet, den här filen målar bakgrunden och glaset).
// Omritat i stadens kvalitet som Landet i 0.196.0 (Carl 2026-12-21: "gör om allting så det blir fint"):
//   himlen i band, skogsbrynet, häcken och gräsmattan med Landets gräsramp och klippränder,
//   det riktiga huset på Äppelvägen 1 (Villaområdets målare, js/city/buildings-villa.js), äppelträden
//   (stadens träd, propKit) med äpplen, stenplattorna till grinden, spjälstaketet, brevlådan, cykeln,
//   trottoarens plattor med kritteckningar (hopphage, sol och hjärta), parasollet, gatupratarens tavla och själva ståndet:
//   rutig duk med veck och fåll, ben, skylten, glaskannan, glasen på brickan, kassaskrinet, citronskålen,
//   ishinken och sockerburken. Allt målas EN gång med Pix (ett pixelkorn), tonramper med Bayer-dither,
//   ljuset uppifrån vänster, kontur i en mörkare ton av grannfärgen och markskugga under allt som står.
//   paintLemonadBg({ FW, FH, BORD, skylt }) → canvas (scenen cachar den)
//   glasBild(socker, is) → { img, ax, ay }      det byggda glaset (cachas per recept)
//   sockerbit(ctx, x, y) / isbit(ctx, x, y)       ikonerna i kundens bubbla (6 × 6)
import { Pix, BIG, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { propKit } from '../city/props.js';
import { BUILDING_ART } from '../city/buildings-villa.js';
import { ALL_BUILDINGS, ART_OVER, artBox, baseOf } from '../city/map.js';

// ---------- paletter (mörk → ljus) ----------
const KONTUR = 0x2a1c1e;
const SKY = [0x4e94d8, 0x6aaae6, 0x8cc2f0, 0xb4dcf8];
const SKOG = [0x2e5446, 0x3a6450, 0x4a7658, 0x5e8a64, 0x7aa47a];
const HACK = [0x274f24, 0x356a2c, 0x467f35, 0x5e9a40, 0x80bc52];
const GR = [0x2d5a28, 0x3a7131, 0x49863a, 0x5a9a42, 0x6daf4b, 0x88c458];
const WEED = [0x2a4f22, 0x3a6c2c, 0x528a38, 0x72aa48];
const TRA = [0x35211a, 0x573822, 0x7c532e, 0xa37442, 0xc6975e, 0xe0ba84];
const VIT = [0x6c6658, 0x989080, 0xc2baa6, 0xe0d8c4, 0xf4ecd8, 0xfff8ec];
const STAL = [0x3e444c, 0x646c76, 0x8e98a2, 0xbcc4cc, 0xe6ecf0];
const STEN = [0x6e685c, 0x928c7c, 0xb6b09e, 0xd6d0be];
const ROD = [0x6a1220, 0x9a2230, 0xc8343c, 0xe85a56, 0xff8a7a];
const CIT = [0x8a6a08, 0xc8a014, 0xf0cc2c, 0xf8e46a, 0xfff6b8];
const LEM = [0xb8860e, 0xe0ac22, 0xf2cc3e, 0xf8e27a, 0xfff4c0];
const GLAS = [0x4a6a78, 0x7aa8c0, 0xa8ccdc, 0xd4ecf6, 0xf4fcff];
const KART = [0x8a6a3c, 0xb08a52, 0xceaa70, 0xe4c890, 0xf2dcae];
const PLATTA = [0xb8b4aa, 0xaeaaa0, 0xc0bcb2, 0xa6a298];
const SOIL = [0x3a2616, 0x523822, 0x6a4a2e, 0x86633e];
const FL = [[0x7a1018, 0xcc2a34, 0xff6a62], [0x8a2058, 0xe0609e, 0xffb0d2], [0x9a6c0c, 0xf0c020, 0xfff088], [0x8e8e9c, 0xe6e4de, 0xffffff], [0x40206c, 0x8446cc, 0xc49aff]];

// ---------- grundverktyg (som i staden och på Landet) ----------
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function tone(pal, v, x, y) {
  const f = clamp(v, 0, 0.999) * (pal.length - 1);
  let i = Math.floor(f);
  if (f - i > 0.25 + bayer(x, y) * 0.5) i++;
  return pal[Math.min(pal.length - 1, i)];
}
function vnoise(x, y, s, seed) {
  const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy;
  tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
const fbm = (x, y, s, seed) => vnoise(x, y, s, seed) * 0.58 + vnoise(x, y, s / 2.3, seed + 1) * 0.28 + vnoise(x, y, s / 5.1, seed + 2) * 0.14;
// samma brus, men minns senaste rutan (marken målas rad för rad, som på Landet)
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
const tom = (P, x, y) => { const xx = x - P.ox, yy = y - P.oy; return xx >= 0 && yy >= 0 && xx < P.w && yy < P.h && !P.d[(yy * P.w + xx) * 4 + 3]; };
// mörk kontur runt allt som är målat: hård nedtill/höger, mjukare upptill/vänster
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
// slagskugga på marken – bara på tomma pixlar (läggs sist)
function markskugga(P, cx, cy, rx, ry, a = 0.3) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t >= 1 || !tom(P, x, y)) continue;
    const q = clamp(Math.round((1 - t) * 3 + bayer(x, y) - 0.5), 0, 3) / 3;
    if (q > 0) P.px(x, y, 0x0a0c18, a * (0.4 + 0.6 * q));
  }
}
function ellipse(cx, cy, rx, ry, fn) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t < 1) fn(x, y, t);
  }
}
// ett lager i scenens koordinater: målas, får kontur och ritas på bilden
function lager(g, x0, y0, w, h, fn, k = null) {
  const P = new Pix(w, h, x0, y0);
  fn(P);
  if (k) k(P);
  g.drawImage(P.flush(), x0, y0);
  return P;
}
// en bild med fotpunkten (0, 0) i (ax, ay)
function bild(w, h, ax, ay, fn) { const P = new Pix(w, h, -ax, -ay); fn(P); return { img: P.flush(), ax, ay, w, h }; }
const put = (g, s, x, y) => g.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
// en bräda/ribba: ljus ovansida, mörkare underkant
function brada(P, x, y, w, h, pal, seed, sh = 0) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.px(x + i, y + j, tone(pal, 0.78 - (j / Math.max(1, h - 1)) * 0.4 - (i / w) * 0.12 + (hash((x + i) >> 2, y, seed) - 0.5) * 0.12 + sh, x + i, y + j));
}
// en blomma: 0 = rund 2×2, 1 = stjärna med gult öga, 2 = tulpan
function blomma(P, x, y, c, kind = 0) {
  if (kind === 1) { P.px(x, y - 1, c[2]); P.px(x - 1, y, c[1]); P.px(x + 1, y, c[0]); P.px(x, y + 1, c[0]); P.px(x, y, 0xf8e070); }
  else if (kind === 2) { P.px(x, y, c[1]); P.px(x + 1, y, c[0]); P.px(x, y - 1, c[2]); P.px(x + 1, y - 1, c[1]); }
  else { P.px(x, y, c[2]); P.px(x + 1, y, c[1]); P.px(x, y + 1, c[1]); P.px(x + 1, y + 1, c[0]); }
}
// en citron (liggande, 6 × 4) med ljus uppe till vänster och en blank prick
function citron(P, x, y, blad = false) {
  ellipse(x + 3, y + 2, 3.4, 2.2, (px, py, t) => {
    const v = 0.72 - ((px - x) / 6) * 0.35 - ((py - y) / 4) * 0.35 + (t > 0.8 ? -0.12 : 0);
    P.px(px, py, tone(CIT, v, px, py));
  });
  P.px(x - 1, y + 2, CIT[2]); P.px(x + 6, y + 2, CIT[1]);   // spetsarna
  P.px(x + 1, y + 1, CIT[4]);
  if (blad) { P.px(x + 4, y - 1, 0x46a35a); P.px(x + 5, y - 1, 0x2e7a3a); P.px(x + 5, y - 2, 0x62b86a); }
}
// en halv citron sedd uppifrån: skal, vitt, fruktkött med klyftor
function halvCitron(P, cx, cy, r) {
  ellipse(cx, cy, r + 0.4, r * 0.62 + 0.4, (x, y, t) => {
    let c;
    if (t > 0.84) c = t > 0.93 ? CIT[1] : CIT[2];
    else if (t > 0.72) c = 0xfff8e0;
    else { const a = Math.atan2((y + 0.5 - cy) / 0.62, x + 0.5 - cx); c = (Math.round(a / (Math.PI / 4) * 2) % 2 === 0 && t > 0.15) ? 0xf8e8a0 : (x < cx ? 0xfff2a8 : 0xf6dc6a); }
    P.px(x, y, c);
  });
  P.px(cx, cy, 0xfff8e0);
}

// ---------- marken: himlen, skogsbrynet, häcken, gräsmattan, gången och trottoaren ----------
const gA = cn(30, 101), gB = cn(30 / 2.3, 102), gC = cn(30 / 5.1, 103), gD = cn(9, 102), gE = cn(3.4, 105), gF = cn(3.4, 105);
function grassPx(x, y, bias) {
  const emb = gE(x, y) - gF(x + 0.7, y + 1.6);
  const n = (gA(x, y) * 0.58 + gB(x, y) * 0.28 + gC(x, y) * 0.14) * 0.6 + gD(x, y) * 0.24 + emb * 0.7 + (hash(x, y, 103) - 0.5) * 0.1 + 0.1 + bias;
  const i = n < 0.3 ? 0 : n < 0.41 ? 1 : n < 0.53 ? 2 : n < 0.65 ? 3 : n < 0.77 ? 4 : 5;
  return mul(GR[i], 0.97 + hash(x, y, 104) * 0.05);
}
// ett sommarmoln: runda tussar med platt botten, vitt uppåt-vänster, blågrå skugga nedtill
function moln(P, cx, cy, w) {
  const tussar = [[0, -0.32, 0.5], [-0.5, -0.1, 0.36], [0.5, -0.06, 0.4], [-0.86, 0.08, 0.22], [0.9, 0.1, 0.24]];
  for (let y = Math.floor(cy - w * 0.9); y <= cy; y++) for (let x = Math.floor(cx - w * 1.2); x <= cx + w * 1.2; x++) {
    let ljus = -9;
    for (const [bx, by, br] of tussar) {
      const dx = (x + 0.5 - (cx + bx * w)) / (br * w), dy = (y + 0.5 - (cy + by * w)) / (br * w * 0.8);
      if (dx * dx + dy * dy < 1) ljus = Math.max(ljus, -dx * 0.45 - dy * 0.8);
    }
    if (ljus === -9) continue;
    const v = ljus - ((y - (cy - w * 0.9)) / (w * 0.9)) * 0.5 + 0.3;
    P.px(x, y, y >= cy - 1 ? 0xc6d6ea : v > 0.35 ? 0xffffff : v > -0.05 ? 0xeef4fb : 0xd8e4f2);
  }
}
function paintMark(P, FW, FH) {
  // marken är helt täckande: skriv rakt i bildbufferten (snabbare än P.px)
  const D = P.d, put1 = (x, y, c) => { const i = (y * FW + x) << 2; D[i] = c >> 16; D[i + 1] = (c >> 8) & 255; D[i + 2] = c & 255; D[i + 3] = 255; };
  // himlen: fyra platta band med två rader dither i skarvarna, några moln
  const BAND = [16, 30, 44];
  for (let y = 0; y < 64; y++) for (let x = 0; x < FW; x++) {
    let i = 0;
    for (const b of BAND) if (y >= b || (y >= b - 2 && bayer(x, y) < (y - b + 3) / 3)) i++;
    put1(x, y, SKY[i]);
  }
  moln(P, 98, 30, 16); moln(P, 286, 24, 20); moln(P, 372, 38, 11); moln(P, 18, 40, 10);
  // skogsbrynet bakom villorna (blåare, ljusare i toppen)
  for (let x = 0; x < FW; x++) {
    const top = Math.round(58 - 6 - vnoise(x, 0, 16, 7) * 9 - vnoise(x, 0, 5, 8) * 4);
    for (let y = top; y < 64; y++) {
      const kant = y - top;
      const v = (kant === 0 ? 0.95 : 0.62 - kant * 0.025) + (vnoise(x, y, 4, 9) - 0.5) * 0.35 - ((x % 47) > 40 ? 0.1 : 0);
      put1(x, y, tone(SKOG, v, x, y));
    }
  }
  // häcken längs tomtgränsen bakom gräsmattan
  for (let x = 0; x < FW; x++) {
    const top = 52 + Math.round(vnoise(x, 0, 6, 60) * 2.4);
    for (let y = top; y < 64; y++) {
      const emb = vnoise(x, y, 2.5, 63) - vnoise(x + 1, y + 1, 2.5, 63);
      const n = fbm(x, y, 6, 61) * 0.55 + emb * 1.3 + (hash(x, y, 62) - 0.5) * 0.2 - (y - top) * 0.035 + 0.28 + (y === top ? 0.2 : 0);
      put1(x, y, tone(HACK, n, x, y));
    }
    if (hash(x, 3, 64) > 0.975) P.px(x, top + 2 + ((hash(x, 4, 64) * 5) | 0), 0xf4eef0);   // hagtornsblommor
  }
  // gräsmattan: Landets gräs, klippränder och lite skugga under häcken
  for (let y = 64; y < 100; y++) for (let x = 0; x < FW; x++) {
    const rand = (Math.floor((x - (y - 64) * 0.5) / 18) & 1) ? 0.05 : -0.04;
    let c = grassPx(x, y, rand + (y - 64) * 0.002);
    if (y < 67 && bayer(x, y) < (67 - y) / 3.4) c = mul(c, 0.74);
    put1(x, y, c);
    if (hash(x, y, 140) > 0.996) P.px(x, y, hash(x, y, 141) > 0.5 ? 0xfff8ec : 0xf2d23a);   // klöver och maskros
  }
  for (let i = 0; i < 26; i++) {   // tuvor
    const x = (hash(i, 1, 150) * FW) | 0, y = 68 + ((hash(i, 2, 150) * 30) | 0);
    P.px(x, y, WEED[0]); P.px(x, y - 1, WEED[1]); P.px(x - 1, y - 1, WEED[2]); P.px(x + 1, y - 2, WEED[3]);
  }
  // stenplattorna från trappan till grinden
  const rader = [[76, 4, 186, 198], [81, 5, 184, 200], [87, 5, 183, 201], [93, 7, 181, 203]];
  rader.forEach(([y0, h, x0, x1], r) => {
    const mitt = Math.round((x0 + x1) / 2 + (hash(r, 1, 160) - 0.5) * 6);
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x1; x++) {
      const lx = x < mitt ? x - x0 : x - mitt, w = x < mitt ? mitt - x0 : x1 - mitt, ly = y - y0;
      if (lx === w - 1 || ly === h - 1) { P.px(x, y, hash(x, y, 161) > 0.6 ? WEED[1] : 0x5a5246); continue; }
      let v = 0.55 + (hash(x < mitt ? 0 : 1, r, 162) - 0.5) * 0.25 + (ly === 0 ? 0.3 : 0) + (lx === 0 ? 0.15 : 0) - (ly === h - 2 ? 0.2 : 0) - (lx === w - 2 ? 0.12 : 0);
      let c = tone(STEN, v, x, y);
      if (hash(x, y, 163) > 0.93) c = mul(c, 0.88);
      P.px(x, y, c);
    }
  });
  // trottoaren: granitplattor i rader (högre rader närmare), fogar, ljus överkant
  const RY = [100, 109, 119, 130, 142, 155, 169, 184];
  for (let r = 0; r < RY.length - 1; r++) {
    const y0 = RY[r], h = RY[r + 1] - y0, W = 28, sk = (r & 1) * 14;
    for (let y = y0; y < Math.min(FH, y0 + h); y++) for (let x = 0; x < FW; x++) {
      const xx = x + sk, k = Math.floor(xx / W), lx = xx - k * W, ly = y - y0;
      if (lx === W - 1 || ly === h - 1) {
        let c = mul(0x6e6a62, 0.9 + hash(x, y, 170) * 0.14);
        if (hash(x, y, 171) > 0.965) c = hash(x, y, 172) > 0.5 ? WEED[1] : WEED[2];   // lite mossa i fogarna
        put1(x, y, c); continue;
      }
      let c = PLATTA[(hash(k, r, 173) * PLATTA.length) | 0];
      if (ly === 0) c = mix(c, 0xffffff, 0.18); else if (ly === h - 2) c = mul(c, 0.86);
      else if (lx === 0) c = mix(c, 0xffffff, 0.08); else if (lx === W - 2) c = mul(c, 0.92);
      else if (hash(k, r, 175) > 0.7 && ly > 1 && lx > 2 && lx < W - 4 && ((lx + ly * 2 + k) % 11) === 0) c = mul(c, 0.9);   // enstaka kornprickar
      put1(x, y, c);
    }
  }
  // ogräs och en maskros i fogarna närmast staketet
  for (const [x, y, s] of [[27, 108, 1], [139, 118, 2], [251, 108, 3], [353, 118, 4], [83, 129, 5]]) {
    P.px(x, y, WEED[0]); P.px(x, y - 1, WEED[1]); P.px(x - 1, y - 1, WEED[2]); P.px(x + 1, y - 2, WEED[3]); if (s % 2) P.px(x, y - 3, 0xf2d23a);
  }
  // staketets skugga på trottoarens första rad
  for (let x = 0; x < FW; x++) for (let y = 100; y < 103; y++) if (bayer(x, y) < (103 - y) / 3.3) P.px(x, y, 0x0a0c18, 0.22);
  // kritteckningar som ett barn har ritat: ett hopphage till vänster, en sol och ett hjärta till höger om parasollet.
  // Kritlinjerna är 1 bildpunkt breda i några få klara färger, med små luckor där kritan hoppade och ett
  // hack i linjen här och där (ojämn hand). Inga halvgenomskinliga toner.
  const KRITA = { rosa: 0xf2589a, bla: 0x3c8ee0, gul: 0xffbe1a, rod: 0xe8343e, orange: 0xf07a1e };
  const krita = (x, y, c) => { if (hash(x, y, 180) > 0.08) P.px(x, y, c); };
  const bit = (x, y, c) => P.px(x, y, c);   // små figurer (siffror, ansikten) ritas utan luckor, så att de går att läsa
  // ett streck: följer linjen, men glider en bildpunkt i sidled ibland
  const streck = (x0, y0, x1, y1, c, s) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), ligg = Math.abs(x1 - x0) >= Math.abs(y1 - y0);
    for (let i = 0; i <= n; i++) {
      const t = n ? i / n : 0, hack = vnoise(i, s, 7, 181) > 0.8 ? 1 : 0;
      const x = Math.round(x0 + (x1 - x0) * t) + (ligg ? 0 : hack), y = Math.round(y0 + (y1 - y0) * t) + (ligg ? hack : 0);
      krita(x, y, c);
    }
  };
  const SIFFROR = { 1: '.#.##..#..#.###', 2: '##...#.#.#..###', 3: '##...#.#...###.', 4: '#.##.####..#..#', 5: '####..##...###.', 6: '.###..####.####', 7: '###..#.#..#..#.' };
  const siffra = (x, y, s, c) => { const m = SIFFROR[s]; for (let i = 0; i < 15; i++) if (m[i] === '#') bit(x + (i % 3), y + ((i / 3) | 0), c); };
  // hopphaget liggande längs trottoaren: 1, 2, 3/4, 5, 6/7 och himlen som en halvcirkel
  const HX = [3, 12, 21, 30, 39, 48], HY0 = 105, HY1 = 123, HM = 114;
  streck(HX[0], HY0, HX[5], HY0, KRITA.rosa, 1); streck(HX[0], HY1, HX[5], HY1, KRITA.rosa, 2);
  HX.forEach((x, i) => streck(x, HY0, x, HY1, KRITA.rosa, 3 + i));
  streck(HX[2], HM, HX[3], HM, KRITA.rosa, 10); streck(HX[4], HM, HX[5], HM, KRITA.rosa, 11);
  for (let i = 0; i <= 24; i++) {   // himlen
    const a = -Math.PI / 2 + (i / 24) * Math.PI, x = Math.round(HX[5] + Math.cos(a) * 7.5), y = Math.round(HM + Math.sin(a) * 9);
    krita(x, y, KRITA.rosa);
  }
  siffra(6, 112, 1, KRITA.bla); siffra(15, 112, 2, KRITA.bla); siffra(24, 116, 3, KRITA.bla); siffra(24, 107, 4, KRITA.bla);
  siffra(33, 112, 5, KRITA.bla); siffra(42, 116, 6, KRITA.bla); siffra(42, 107, 7, KRITA.bla);
  krita(50, 112, KRITA.gul); krita(51, 113, KRITA.gul); krita(50, 114, KRITA.gul); krita(49, 113, KRITA.gul);   // en stjärna i himlen
  // solen: en ring med åtta strålar (G), ögon och en glad mun (o)
  const SOL = [
    '.......#.......',
    '.#.....#.....#.',
    '..#.........#..',
    '......###......',
    '....##...##....',
    '....#.o.o.#....',
    '...#.......#...',
    '##.#.......#.##',
    '...#.o...o.#...',
    '....#.ooo.#....',
    '....##...##....',
    '......###......',
    '..#.........#..',
    '.#.....#.....#.',
    '.......#.......',
  ];
  SOL.forEach((rad, j) => { for (let i = 0; i < rad.length; i++) if (rad[i] !== '.') bit(368 + i, 101 + j, rad[i] === 'o' ? KRITA.orange : KRITA.gul); });
  // hjärtat: två bågar och en spets, ritat med en linje
  const HJ = ['.##...##.', '#..#.#..#', '#...#...#', '#.......#', '.#.....#.', '..#...#..', '...#.#...', '....#....'];
  HJ.forEach((rad, j) => { for (let i = 0; i < rad.length; i++) if (rad[i] === '#') bit(370 + i, 124 + j, KRITA.rod); });
  bit(375, 132, KRITA.rod);   // spetsen drogs lite för långt
}

// ---------- villan, äppelträden och rabatterna ----------
function ritaVilla(g, dorrX, base) {
  const b = ALL_BUILDINGS.find((x) => x.id === 'v_hus5'), art = b && BUILDING_ART[b.id];
  if (!art) return;
  const img = art.paint(b, false), top = artBox(b).y, dc = Math.round((b.door.x0 + b.door.x1) / 2 - b.x + ART_OVER);
  g.drawImage(img, dorrX - dc, base - (baseOf(b) - top));
}
function ritaApplen(g, x, y) {
  // äpplen i kronan: bara där kronan är tät runt omkring. Trädet ritas en gång till på en liten
  // canvas i minnet och läses där (att läsa själva bakgrunden tvingar fram en långsam GPU-läsning).
  const x0 = x - 22, y0 = Math.max(0, y - 74), w = 44, h = 40;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const c2 = cv.getContext('2d', { willReadFrequently: true });
  c2.translate(-x0, -y0); propKit().tree(c2, 'lind', x, y);
  const d = c2.getImageData(0, 0, w, h).data;
  const lov = (i, j) => { if (i < 0 || j < 0 || i >= w || j >= h) return false; const k = (j * w + i) * 4; return d[k + 3] === 255 && d[k + 1] > d[k] + 10; };
  let n = 0;
  for (let k = 0; k < 160 && n < 14; k++) {
    const i = 3 + ((hash(k, x, 190) * (w - 6)) | 0), j = 3 + ((hash(k, y, 191) * (h - 8)) | 0);
    let ok = true;
    for (let a = -1; a <= 2 && ok; a++) for (let b = -1; b <= 2 && ok; b++) if (!lov(i + a, j + b)) ok = false;
    if (!ok) continue;
    const ax = x0 + i, ay = y0 + j;
    g.fillStyle = '#e85a56'; g.fillRect(ax, ay, 1, 1); g.fillStyle = '#c8343c'; g.fillRect(ax + 1, ay, 1, 1); g.fillRect(ax, ay + 1, 1, 1);
    g.fillStyle = '#7a1820'; g.fillRect(ax + 1, ay + 1, 1, 1); g.fillStyle = '#5a3a20'; g.fillRect(ax + 1, ay - 1, 1, 1);
    n++;
  }
}
function ritaTrad(g, x, y) {
  propKit().tree(g, 'lind', x, y);
  ritaApplen(g, x, y);
  // nedfallna äpplen i gräset
  lager(g, x - 16, y - 6, 34, 10, (P) => {
    for (let k = 0; k < 3; k++) { const ax = x - 12 + ((hash(k, x, 192) * 26) | 0), ay = y - 3 + ((hash(k, x, 193) * 5) | 0); P.px(ax, ay, ROD[3]); P.px(ax + 1, ay, ROD[2]); P.px(ax, ay + 1, ROD[2]); P.px(ax + 1, ay + 1, ROD[1]); P.px(ax + 2, ay + 1, 0x1a2a14, 0.35); }
  });
}
function ritaRabatter(g, base) {
  for (const [x0, x1, s] of [[134, 176, 1], [208, 252, 2]]) {
    lager(g, x0 - 2, base - 8, x1 - x0 + 4, 14, (P) => {
      for (let x = x0; x < x1; x++) { P.px(x, base, tone(SOIL, 0.7 + (hash(x, 1, s) - 0.5) * 0.4, x, base)); P.px(x, base + 1, tone(SOIL, 0.3 + (hash(x, 2, s) - 0.5) * 0.3, x, base + 1)); P.px(x, base + 2, SOIL[0], 0.5); }
      for (let x = x0 + 1; x < x1 - 1; x += 2) {
        const hh = 2 + ((hash(x, 3, s) * 4) | 0);
        for (let j = 1; j <= hh; j++) P.px(x + (j === hh && hash(x, 4, s) > 0.5 ? 1 : 0), base - j, j === hh ? WEED[3] : WEED[1 + (j & 1)]);
      }
      for (let x = x0 + 2; x < x1 - 2; x += 3 + ((hash(x, 5, s) * 2) | 0)) blomma(P, x, base - 3 - ((hash(x, 6, s) * 3) | 0), FL[(hash(x, 7, s) * FL.length) | 0], (hash(x, 8, s) * 3) | 0);
    }, (P) => kontur(P, WEED[0], WEED[0], 0.35));
  }
}

// ---------- staketet, grinden, brevlådan och cykeln ----------
function ritaStaket(g, FW) {
  const T = 80, B = 99, G0 = 176, G1 = 208;
  lager(g, 0, 74, FW, 28, (P) => {
    for (const ry of [84, 93]) for (let x = 0; x < FW; x++) { if (x > G0 + 2 && x < G1) continue; P.px(x, ry, VIT[3]); P.px(x, ry + 1, VIT[1]); }
    const spjale = (x, top, bot, d = 0) => {
      for (let y = top - 1; y < bot; y++) for (let i = 0; i < 4; i++) {
        if (y === top - 1 && (i === 0 || i === 3)) continue;
        let v = 0.98 - i * 0.16 - d - (y >= bot - 2 ? 0.25 : 0) + (y === top - 1 ? -0.05 : 0);
        P.px(x + i, y, tone(VIT, v, x + i, y));
      }
      P.px(x + 1, top - 2, VIT[4]); P.px(x + 2, top - 2, VIT[3]);
    };
    for (let x = 2; x < FW; x += 8) { if (x > G0 - 6 && x < G1 + 2) continue; spjale(x, T, B); }
    // grindstolparna med knopp
    for (const px of [G0 - 4, G1]) {
      for (let y = T - 3; y < B; y++) for (let i = 0; i < 5; i++) P.px(px + i, y, tone(VIT, 0.95 - i * 0.14 - (y >= B - 2 ? 0.25 : 0), px + i, y));
      for (let i = -1; i < 6; i++) { P.px(px + i, T - 4, VIT[i < 2 ? 5 : 3]); P.px(px + i, T - 5, VIT[4]); }
      for (let i = 1; i < 4; i++) P.px(px + i, T - 6, VIT[i === 1 ? 5 : 3]); P.px(px + 2, T - 7, VIT[4]);
    }
    // grinden står öppen inåt mot huset: kortare spjälor i skugga
    for (let k = 0; k < 4; k++) {
      const x = G1 - 3 - k * 3;
      for (let y = T + 1 - (k >> 1); y < B - 4 + (k >> 1); y++) { P.px(x, y, tone(VIT, 0.6 - k * 0.04, x, y)); P.px(x + 1, y, tone(VIT, 0.42, x + 1, y)); }
    }
    for (const ry of [85, 92]) for (let x = G1 - 13; x < G1; x++) P.px(x, ry, VIT[2]);
  }, (P) => kontur(P, mix(KONTUR, VIT[0], 0.45), VIT[1], 0.55));
}
function ritaBrevlada(g) {
  put(g, bild(20, 30, 8, 26, (P) => {
    brada(P, -1, -14, 2, 15, TRA, 3);
    for (let x = -1; x <= 1; x++) P.px(x, -14, TRA[4]);
    for (let y = -22; y <= -15; y++) for (let x = -5; x <= 5; x++) {
      const dome = y <= -21 && Math.abs(x) > 3;
      if (dome) continue;
      P.px(x, y, tone(ROD, 0.78 - ((x + 5) / 10) * 0.4 - ((y + 22) / 8) * 0.25 + (y === -22 ? 0.15 : 0), x, y));
    }
    P.vl(-5, -20, 5, ROD[1]); P.px(-4, -19, ROD[0]);   // locket i gaveln
    P.px(4, -24, 0xf0c030); P.px(4, -23, 0xf0c030); P.px(5, -24, 0xf8e070); P.vl(4, -22, 2, 0x3a3a40);   // flaggan
    kontur(P, mix(KONTUR, ROD[0], 0.4), ROD[0], 0.55);
    markskugga(P, 2, 1, 6, 1.6, 0.3);
  }), 216, 101);
}
function ritaCykel(g) {
  put(g, bild(46, 26, 22, 22, (P) => {
    const hjul = (cx) => {
      for (let y = -14; y <= 0; y++) for (let x = -8; x <= 8; x++) {
        const d = Math.hypot((x + 0.5) / 7, (y + 7.5) / 7);
        if (d > 0.82 && d < 1.06) P.px(cx + x, y, d > 0.96 ? 0x1e2228 : 0x30363e);
        else if (d > 0.7 && d <= 0.82) P.px(cx + x, y, STAL[3]);
        else if (d < 0.7 && (x === 0 || y === -7 || x === y + 7 || x === -(y + 7))) P.px(cx + x, y, STAL[2], 0.8);
      }
      P.px(cx, -7, STAL[4]);
    };
    hjul(-11); hjul(11);
    const ram = ROD;
    for (const [a, b, c, d] of [[-11, -7, -2, -7], [-2, -7, 6, -15], [6, -15, -5, -15], [-5, -15, -11, -7], [-2, -7, -5, -15], [6, -15, 11, -7]]) {
      P.line(a, b, c, d, ram[2]); P.line(a, b - 1, c, d - 1, ram[3]);
    }
    P.line(-5, -15, -6, -18, ram[1]); P.hl(-9, -19, 6, 0x2a2228); P.hl(-8, -20, 4, 0x4a3a40);   // sadeln
    P.line(6, -15, 7, -19, STAL[2]); P.hl(4, -20, 6, STAL[1]); P.px(4, -20, 0x2a2228); P.px(9, -20, 0x2a2228);   // styret
    P.rect(8, -24, 8, 5, 0xd8b878); P.hl(8, -24, 8, 0xf0dca8); for (let i = 0; i < 8; i += 2) P.vl(8 + i, -23, 4, 0xa88a50);   // korgen
    P.px(10, -25, 0xff6a62); P.px(13, -25, 0xffe050);
    kontur(P, mix(KONTUR, ROD[0], 0.3), 0x4a3a40, 0.45);
    markskugga(P, 2, 1, 20, 2, 0.3);
  }), 26, 101);
}

// ---------- parasollet och tavlan ----------
function ritaParasoll(g) {
  put(g, bild(64, 104, 30, 92, (P) => {
    // foten (betong) och stången
    for (let y = -3; y <= 0; y++) for (let x = -6; x <= 6; x++) { if (Math.abs(x) > 6 - (y === -3 ? 1 : 0)) continue; P.px(x, y, tone(STEN, 0.85 - ((x + 6) / 12) * 0.5 - (y + 3) * 0.08, x, y)); }
    for (let y = -78; y < -3; y++) { P.px(0, y, STAL[4]); P.px(1, y, STAL[2]); }
    P.hl(-1, -30, 4, STAL[1]); P.px(-1, -30, STAL[3]);   // vredet
    // duken: en låg kon i gula och gräddvita våder, ljus till vänster, vågig kant
    const AX = 0, AY = -90, EY = -76, HW = 28;
    for (let y = AY; y <= EY + 2; y++) {
      const t = (y - AY) / (EY - AY), half = Math.round(4 + t * (HW - 4));
      for (let x = -half; x <= half; x++) {
        const u = x / Math.max(1, half), vad = Math.floor((u + 1) * 4) % 2;
        if (y > EY) { const sc = Math.floor((u + 1) * 8 * 2) % 2; if (y === EY + 2 && !sc) continue; if (y === EY + 1 && Math.abs(u) > 0.98) continue; }
        const v = 0.78 - (u + 1) * 0.22 - (y > EY ? 0.18 : 0) + (y === AY ? 0.1 : 0);
        P.px(AX + x, y, vad ? tone([0x9a6c0c, 0xd8a818, 0xf0c832, 0xf8e070], v, x, y) : tone([0xb8b09c, 0xd8d0bc, 0xf0e8d4, 0xfff8ec], v, x, y));
      }
    }
    P.px(0, AY - 1, STAL[3]); P.px(0, AY - 2, STAL[4]); P.px(1, AY - 1, STAL[1]);
    kontur(P, mix(KONTUR, 0x9a6c0c, 0.3), 0x8a7a5a, 0.5);
    // skuggan av duken på trottoaren (bakom bordet) och fotens skugga
    markskugga(P, 3, 1, 8, 1.6, 0.32);
    markskugga(P, 6, -8, 26, 5, 0.22);
  }), 362, 162);
}
function ritaTavla(g) {
  put(g, bild(34, 44, 14, 38, (P) => {
    // gatupratare: två träben, svart tavla med krita: ett glas med citron, ett hjärta och fem streck
    P.line(-11, 0, -8, -32, TRA[1]); P.line(10, 0, 7, -32, TRA[0]);
    for (let y = -32; y <= -6; y++) for (let x = -10; x <= 9; x++) {
      const kant = y === -32 || y === -6 || x === -10 || x === 9;
      P.px(x, y, kant ? tone(TRA, 0.75 - ((x + 10) / 20) * 0.35 - (y === -6 ? 0.2 : 0), x, y) : tone([0x1a2420, 0x26302c, 0x30403a], 0.5 + (hash(x, y, 200) - 0.5) * 0.25, x, y));
    }
    const k = (x, y, c = 0xf4f0e0, a = 0.9) => P.px(x, y, c, a);
    for (let y = -26; y <= -16; y++) { k(-6, y); k(1, y); } for (let x = -6; x <= 1; x++) k(x, -16);
    for (let x = -5; x <= 0; x++) for (let y = -22; y <= -17; y++) k(x, y, 0xf8e070, 0.7);
    k(1, -28, 0xe85a56); k(2, -29, 0xe85a56); k(3, -30, 0xe85a56);   // sugröret
    k(-7, -27, 0xf8e070); k(-8, -26, 0xf8e070); k(-7, -25, 0xf8e070);
    for (const [x, y] of [[4, -24], [5, -25], [6, -24], [7, -25], [8, -24], [5, -23], [6, -22], [7, -23]]) k(x - 1, y, 0xffb0d2);
    for (let i = 0; i < 4; i++) { k(-6 + i * 3, -12); k(-6 + i * 3, -11); k(-6 + i * 3, -10); } k(-7, -11); k(-6, -10); k(-4, -12); k(-1, -12); k(3, -10);
    kontur(P, mix(KONTUR, TRA[0], 0.3), 0x4a3428, 0.5);
    markskugga(P, 3, 1, 13, 2, 0.32);
  }), 20, 172);
}

// ---------- ståndet: bordet med duk, skylten och sakerna ----------
function ging(x, y, dim) {
  const a = (((x - 40) % 6) + 6) % 6 < 3, b = (((y - 128) % 6) + 6) % 6 < 3;
  let c = a && b ? 0xe2a218 : a || b ? 0xf4d05a : 0xfff8ec;
  if (hash(x, y, 210) < 0.05) c = mul(c, 0.95);
  return mul(c, dim);
}
function ritaBord(g, BORD, skylt) {
  const X0 = BORD.x, X1 = BORD.x + BORD.w, YT = BORD.y - 2, YF = BORD.y + BORD.h - 5, YH = BORD.y + BORD.h + 4, YB = BORD.y + BORD.h + 16;
  lager(g, X0 - 6, YT - 2, BORD.w + 12, YB - YT + 6, (P) => {
    // benen (bakom duken), sedan duken: ovansidan, den främre kanten och fållen med veck
    for (const lx of [X0 + 5, X1 - 9]) for (let y = YF; y < YB; y++) for (let i = 0; i < 4; i++) P.px(lx + i, y, tone(TRA, 0.78 - i * 0.18 - (y > YB - 2 ? 0.2 : 0), lx + i, y));
    for (let y = YT; y < YF; y++) for (let x = X0; x < X1; x++) {
      let dim = 1 - ((x - X0) / BORD.w) * 0.06;
      if (y <= YT + 1) dim *= y === YT ? 0.8 : 0.9;   // bakre kanten
      P.px(x, y, ging(x, y, dim));
    }
    for (let x = X0; x < X1; x++) P.px(x, YF, mix(ging(x, YF, 1), 0xffffff, 0.35));   // ljus vikkant
    for (let y = YF + 1; y <= YH; y++) for (let x = X0 - 1; x <= X1; x++) {
      const f = (((x - X0) % 26) + 26) % 26, sc = f > 3 && f < 23;
      if (y === YH && !sc) continue;
      let dim = 0.86 - (y - YF) * 0.01;
      if (f < 3) dim += 0.1; else if (f > 21) dim -= 0.12;
      if (x === X0 - 1 || x === X1) dim -= 0.18;
      P.px(x, y, ging(x, y + (y - YF), dim));
    }
  }, (P) => {
    kontur(P, mix(KONTUR, 0x9a6c0c, 0.35), 0x8a7a5a, 0.5);
    // skuggan under bordet och duken (bara på marken mellan benen)
    for (let y = YH + 1; y < YB + 2; y++) for (let x = X0 - 2; x < X1 + 4; x++) {
      if (!tom(P, x, y)) continue;
      const q = 1 - (y - YH - 1) / (YB + 2 - YH - 1);
      if (bayer(x, y) < q * 0.9 + 0.1) P.px(x, y, 0x0a0c18, 0.26);
    }
  });
  // skylten är en pappskiva tejpad på duken
  const w = textW(BIG, skylt) + 10, x0 = X0 + 8, y0 = YF - 4;
  lager(g, x0 - 2, y0 - 2, w + 6, 18, (P) => {
    for (let y = y0; y < y0 + 13; y++) for (let x = x0; x < x0 + w; x++) P.px(x, y, tone(KART, 0.8 - ((y - y0) / 13) * 0.3 - ((x - x0) / w) * 0.15 + (hash(x >> 1, y, 220) - 0.5) * 0.1, x, y));
    text(P, BIG, skylt, x0 + 5, y0 + 4, 0x6a1220);
    text(P, BIG, skylt, x0 + 5 - 1, y0 + 3, 0xc8343c);
    for (const tx of [x0 - 1, x0 + w - 4]) { P.rect(tx, y0 - 1, 5, 2, 0xf4f0e0, 0.75); P.px(tx, y0, 0xffffff, 0.6); }
  }, (P) => kontur(P, mix(KONTUR, KART[0], 0.4), KART[0], 0.5));
}
// glaskannan med lemonad, citronskivor och is
function kanna() {
  return bild(34, 34, 14, 30, (P) => {
    const hw = (y) => (y < -22 ? 6 : y < -19 ? 7 : 8);
    for (let y = -26; y <= 0; y++) for (let x = -hw(y); x <= hw(y); x++) {
      const kant = x === -hw(y) || x === hw(y) || y === 0;
      if (kant) { P.px(x, y, x < 0 ? GLAS[4] : y === 0 ? GLAS[2] : GLAS[1]); continue; }
      if (y < -20) { P.px(x, y, GLAS[3], 0.35); continue; }
      const v = (y === -20 ? 0.98 : 0.72) - ((x + 8) / 16) * 0.42 + (y > -4 ? -0.08 : 0);
      P.px(x, y, tone(LEM, v, x, y));
    }
    for (let x = -5; x <= 5; x++) P.px(x, -27, x < 0 ? GLAS[4] : GLAS[2]);   // mynningen
    P.px(-7, -27, GLAS[3]); P.px(-8, -26, GLAS[4]); P.px(-9, -26, GLAS[3]);   // pipen
    for (const [cx, cy] of [[-3, -12], [3, -6]]) ellipse(cx, cy, 3.2, 3.2, (x, y, t) => P.px(x, y, t > 0.78 ? CIT[2] : t > 0.62 ? 0xfff8e0 : ((x + y) & 1 ? 0xfff2a8 : 0xf6dc6a)));
    for (const [cx, cy] of [[-4, -19], [2, -18], [5, -14]]) { P.rect(cx, cy, 3, 3, 0xe4f4fc, 0.9); P.px(cx, cy, 0xffffff); P.px(cx + 2, cy + 2, 0x9cc8e0); }
    for (let y = -24; y <= -4; y++) P.px(-6, y, 0xffffff, y < -20 ? 0.8 : 0.55);   // glansen
    P.px(-5, -24, 0xffffff); P.px(-4, -9, 0xffffff, 0.6);
    for (let y = -21; y <= -7; y++) { const o = Math.round(Math.sin(((y + 21) / 14) * Math.PI) * 4); P.px(9 + o, y, o > 1 ? GLAS[1] : GLAS[2]); P.px(8 + o, y, GLAS[3], 0.7); }   // handtaget
    for (let k = 0; k < 6; k++) P.px(-5 + ((hash(k, 1, 230) * 12) | 0), -3 - ((hash(k, 2, 230) * 14) | 0), 0xfffbe0, 0.7);   // imma
    kontur(P, GLAS[0], GLAS[1], 0.55);
    markskugga(P, 4, 1, 11, 2, 0.28);
  });
}
// ett tomt glas (7 × 12) med glans; vardagsglasen står på en bricka
function tomtGlas(P, x, y) {
  for (let j = -11; j <= 0; j++) for (let i = 0; i < 7; i++) {
    if (i === 0) P.px(x + i, y + j, GLAS[4]);
    else if (i === 6) P.px(x + i, y + j, GLAS[1]);
    else if (j >= -1) P.px(x + i, y + j, j === 0 ? GLAS[2] : GLAS[3]);
    else P.px(x + i, y + j, i === 1 ? 0xffffff : GLAS[3], i === 1 ? 0.75 : 0.32);
  }
  for (let i = 1; i < 6; i++) P.px(x + i, y - 12, i < 3 ? GLAS[4] : GLAS[2]);
}
function glasBricka() {
  return bild(50, 22, 2, 16, (P) => {
    for (let x = -1; x <= 42; x++) { P.px(x, 0, STAL[x < 20 ? 3 : 2]); P.px(x, 1, STAL[1]); }
    P.px(-1, -1, STAL[4]); P.px(42, -1, STAL[2]);
    for (let k = 0; k < 4; k++) tomtGlas(P, 2 + k * 10, -1);
    kontur(P, mix(KONTUR, STAL[0], 0.5), GLAS[1], 0.5);
    markskugga(P, 24, 2, 22, 1.4, 0.26);
  });
}
function kassa() {
  return bild(28, 18, 10, 13, (P) => {
    for (let y = -8; y <= 0; y++) for (let x = -8; x <= 8; x++) P.px(x, y, tone(ROD, 0.8 - ((x + 8) / 16) * 0.35 - ((y + 8) / 8) * 0.3 + (y === -8 ? 0.15 : 0), x, y));
    P.hl(-8, -5, 17, ROD[1]); P.hl(-3, -8, 6, 0x2a1418); P.rect(-1, -4, 3, 2, 0xf0c030); P.px(-1, -4, 0xf8e070);   // springan och låset
    for (const [cx, cy] of [[11, -1], [14, 0], [12, -2]]) { P.px(cx, cy, 0xf0c030); P.px(cx + 1, cy, 0xc89a1c); P.px(cx, cy - 1, 0xf8e070); }
    kontur(P, mix(KONTUR, ROD[0], 0.4), ROD[0], 0.5);
    markskugga(P, 4, 1, 12, 1.6, 0.28);
  });
}
function citronskal() {
  return bild(40, 24, 18, 18, (P) => {
    for (const [x, y, b] of [[-11, -9, false], [-4, -10, true], [3, -9, false], [-8, -13, false], [0, -14, true], [-1, -6, false], [6, -6, false]]) citron(P, x, y, b);
    for (let y = -5; y <= 0; y++) { const half = 14 - Math.round((y + 5) * 0.9); for (let x = -half; x <= half; x++) P.px(x, y, tone(TRA, 0.85 - ((x + half) / (2 * half)) * 0.45 - (y + 5) * 0.06 + (y === -5 ? 0.15 : 0), x, y)); }
    P.hl(-13, -5, 27, TRA[5]);
    halvCitron(P, 11, -1, 3);
    kontur(P, mix(KONTUR, TRA[0], 0.3), 0x5a4420, 0.5);
    markskugga(P, 3, 1, 16, 1.8, 0.28);
  });
}
function ishink() {
  return bild(24, 26, 10, 20, (P) => {
    for (let y = -11; y <= 0; y++) { const half = 7 - Math.round((y + 11) / 6); for (let x = -half; x <= half; x++) P.px(x, y, tone(STAL, 0.82 - ((x + half) / (2 * half)) * 0.55 + (y === -11 || y === -10 ? 0.12 : 0) + (y === -4 ? -0.15 : 0), x, y)); }
    for (const [x, y] of [[-5, -14], [-1, -15], [3, -14], [-3, -12], [1, -12], [5, -12]]) { P.rect(x, y, 3, 3, 0xd4eefa); P.px(x, y, 0xffffff); P.px(x + 2, y + 2, 0x8ac0e0); P.px(x + 1, y + 1, 0xeef8ff); }
    P.line(6, -13, 10, -18, STAL[3]); P.line(7, -13, 11, -18, STAL[1]);   // skopan
    P.line(-7, -11, -5, -17, STAL[2]); P.line(-5, -17, 5, -17, STAL[2]); P.line(5, -17, 7, -11, STAL[1]);   // hänklet
    kontur(P, mix(KONTUR, STAL[0], 0.5), STAL[1], 0.5);
    markskugga(P, 3, 1, 9, 1.6, 0.28);
  });
}
function sockerburk() {
  return bild(24, 26, 8, 20, (P) => {
    for (let y = -12; y <= 0; y++) for (let x = -5; x <= 5; x++) {
      if (x === -5) { P.px(x, y, GLAS[4]); continue; } if (x === 5) { P.px(x, y, GLAS[1]); continue; }
      const k = (((x + 5) >> 1) + ((y + 12) >> 1)) & 1;
      P.px(x, y, y < -10 ? GLAS[3] : ((x + 5) % 3 === 2 || (y + 12) % 3 === 2) ? 0xd8d0bc : k ? 0xfff8ec : 0xf0e8d4);
    }
    for (let x = -6; x <= 6; x++) { P.px(x, -13, x < 0 ? 0xe85a56 : 0xc8343c); P.px(x, -14, ((x + 6) >> 1) & 1 ? 0xfff8ec : 0xe85a56); }   // rutigt tyglock
    P.px(-6, -12, 0xc8343c); P.px(6, -12, 0x9a2230);
    P.line(7, -3, 11, -16, STAL[3]); P.px(11, -17, STAL[4]); P.px(12, -17, STAL[2]);   // skeden
    for (let y = -9; y <= -2; y++) P.px(-4, y, 0xffffff, 0.6);
    kontur(P, mix(KONTUR, GLAS[0], 0.5), GLAS[1], 0.5);
    markskugga(P, 3, 1, 8, 1.6, 0.28);
  });
}
function skarbrada() {
  return bild(28, 14, 12, 8, (P) => {
    for (let y = -3; y <= 0; y++) for (let x = -10; x <= 10; x++) P.px(x, y, tone(TRA, 0.9 - ((x + 10) / 20) * 0.3 - (y + 3) * 0.12, x, y));
    P.px(11, -2, TRA[3]); P.px(12, -2, TRA[2]);
    halvCitron(P, -4, -3, 3); halvCitron(P, 3, -3, 3);
    kontur(P, mix(KONTUR, TRA[0], 0.3), 0x5a4420, 0.5);
    markskugga(P, 3, 1, 12, 1.4, 0.26);
  });
}

// ---------- hela bakgrunden ----------
// bilden ändras aldrig under ett pass, så den målas bara första gången (per språk på skylten)
const BGC = new Map();
export function paintLemonadBg({ FW, FH, BORD, skylt }) {
  const key = `${FW}|${FH}|${BORD.x}|${BORD.y}|${BORD.w}|${BORD.h}|${skylt}`;
  if (BGC.has(key)) return BGC.get(key);
  const C = malaBg(FW, FH, BORD, skylt);
  BGC.set(key, C);
  return C;
}
function malaBg(FW, FH, BORD, skylt) {
  const P = new Pix(FW, FH);
  paintMark(P, FW, FH);
  const C = P.flush(), g = C.getContext('2d');
  g.imageSmoothingEnabled = false;
  const BAS = 74;   // husets grund (dörren mitt för grinden i x 192)
  ritaVilla(g, 192, BAS);
  ritaRabatter(g, BAS);
  ritaTrad(g, 40, 78); ritaTrad(g, 330, 78);
  ritaStaket(g, FW);
  ritaCykel(g);
  ritaBrevlada(g);
  ritaParasoll(g);
  ritaTavla(g);
  ritaBord(g, BORD, skylt);
  const yb = BORD.y + 3;   // sakerna står längst bak på duken
  put(g, kanna(), 68, yb + 1);
  put(g, glasBricka(), 98, yb);
  put(g, skarbrada(), 172, yb + 2);
  put(g, kassa(), 220, yb + 1);
  put(g, citronskal(), 258, yb + 1);
  put(g, ishink(), 292, yb);
  put(g, sockerburk(), 314, yb);
  // HUD-remsan med knapparna nederst
  g.fillStyle = '#17151a'; g.fillRect(0, 176, FW, FH - 176);
  return C;
}

// ---------- glaset som byggs (cachas per recept) ----------
const GL = new Map();
export function glasBild(socker, is) {
  const key = socker + '|' + is;
  if (GL.has(key)) return GL.get(key);
  const s = bild(36, 40, 15, 33, (P) => {
    // väggarna, botten och det tomma glaset ovanför ytan
    for (let y = -26; y <= -1; y++) for (let x = -9; x <= 8; x++) {
      if (x === -9) { P.px(x, y, GLAS[4]); continue; }
      if (x === 8) { P.px(x, y, GLAS[1]); continue; }
      if (y >= -2) { P.px(x, y, y === -1 ? GLAS[1] : GLAS[2]); continue; }
      if (y < -18) { P.px(x, y, GLAS[3], 0.35); continue; }
      const v = (y === -18 ? 0.98 : 0.76) - ((x + 8) / 15) * 0.4 + (y > -6 ? -0.06 : 0);
      P.px(x, y, tone(LEM, v, x, y));
    }
    for (let x = -8; x <= 7; x++) P.px(x, -27, x < 0 ? GLAS[4] : GLAS[2]);   // kanten
    // sockret har lagt sig på botten
    for (let k = 0; k < socker; k++) for (let x = -7 + k; x <= 6 - k * 2; x++) P.px(x, -3 - k, hash(x, k, 240) > 0.3 ? (x < -2 ? 0xfff8ec : 0xf0e6cc) : 0xd8ccae);
    // isbitarna flyter i ytan
    for (let k = 0; k < is; k++) {
      const ix = -6 + k * 7, iy = -20 + (k % 2) * 2;
      for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) P.px(ix + i, iy + j, i + j < 2 ? 0xffffff : i > 3 || j > 3 ? 0x9cc8e0 : 0xd8f0fa);
      P.px(ix + 1, iy + 1, 0xffffff);
    }
    // sugröret, randigt rött och vitt (svagare under ytan)
    for (let y = -31; y <= -4; y++) for (const dx of [0, 1]) {
      let c = ((y + 31) >> 1) & 1 ? 0xd8343c : 0xfff8ec;
      if (dx) c = mul(c, 0.82);
      P.px(5 + dx, y, y > -18 ? mix(c, LEM[2], 0.55) : c);
    }
    // en citronskiva på kanten
    ellipse(-8, -28, 4.2, 4.2, (x, y, t) => { if (y > -27 && x > -9) return; P.px(x, y, t > 0.8 ? CIT[1] : t > 0.64 ? 0xfff8e0 : ((x + y) & 1 ? 0xfff2a8 : 0xf6dc6a)); });
    // glansen
    for (let y = -25; y <= -5; y++) P.px(-7, y, 0xffffff, y < -18 ? 0.85 : 0.5);
    P.px(-6, -25, 0xffffff, 0.8); P.px(-6, -10, 0xffffff, 0.5);
    kontur(P, GLAS[0], GLAS[1], 0.55);
    markskugga(P, 3, 1, 11, 2, 0.3);
  });
  GL.set(key, s);
  return s;
}

// ---------- ikonerna i kundens bubbla ----------
export function sockerbit(ctx, x, y) {
  ctx.fillStyle = '#a8987a'; ctx.fillRect(x, y, 6, 6);
  ctx.fillStyle = '#e8dcc0'; ctx.fillRect(x, y, 5, 5);
  ctx.fillStyle = '#fff8ec'; ctx.fillRect(x, y, 4, 4);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 2, 1);
  ctx.fillStyle = '#d8ccae'; ctx.fillRect(x + 2, y + 2, 1, 1);
}
export function isbit(ctx, x, y) {
  ctx.fillStyle = '#5a8aa8'; ctx.fillRect(x, y, 6, 6);
  ctx.fillStyle = '#9cc8e0'; ctx.fillRect(x, y, 5, 5);
  ctx.fillStyle = '#d8f0fa'; ctx.fillRect(x, y, 4, 4);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 2, 1); ctx.fillRect(x, y, 1, 2);
}
