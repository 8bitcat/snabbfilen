// ❄️ SNÖKITET – gemensamma penslar för Skidbacken och Liftvärden (omritningen 2026-12-21, «gör om allting så det blir fint»).
// Samma regler som Landet i v0.196.0: platta ytor med en ramp på 3–6 toner (ingen gradient, inget brus i stället för toner),
// ljuset uppifrån vänster, en kontur i en mörkare ton av grannfärgen (aldrig svart) och en blå slagskugga på snön åt höger
// och neråt. Snön är blåvit: ljusa ovansidor, blå skuggsidor.
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';

// snöns ramp (mörk skugga → glänsande topp)
export const SNO = [0x8a9fc4, 0xa8bcdc, 0xc4d4ea, 0xdce6f3, 0xeef3fa, 0xfcfdff];
export const IS = [0x8aa4c4, 0xa8c0d8, 0xc8dcec, 0xe4f0f8];                       // blankis, istappar
export const BARR = [0x0c2418, 0x143424, 0x1e4830, 0x2a5e3c, 0x3c764c, 0x56905e];  // granens barr (stadens gran)
export const BARK = [0x22160e, 0x3a2818, 0x563c26, 0x6e5034];
export const STENR = [0x3e4454, 0x5a6274, 0x7a8294, 0x9aa2b2, 0xbcc2ce];          // blågrå sten
export const SKUGGA = 0x26386e;                                                    // slagskuggan på snö är blå

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export function tone(pal, v, x, y) {
  const f = clamp(v, 0, 0.999) * (pal.length - 1);
  let i = Math.floor(f);
  if (f - i > 0.25 + bayer(x, y) * 0.5) i++;
  return pal[Math.min(pal.length - 1, i)];
}
// tonen utan dithring: värdet avrundas till närmaste steg i rampen
export const steg = (pal, v) => pal[clamp(Math.round(v * (pal.length - 1)), 0, pal.length - 1)];
export const tom = (P, x, y) => { const xx = Math.floor(x) - P.ox, yy = Math.floor(y) - P.oy; return xx >= 0 && yy >= 0 && xx < P.w && yy < P.h && !P.d[(yy * P.w + xx) * 4 + 3]; };

// kontur: en pixel runt siluetten i en mörk ton av grannfärgen (som Landets hus)
export function kontur(P, styrka = 0.34) {
  const W = P.w, HH = P.h, d = P.d, kant = [];
  for (let y = 0; y < HH; y++) for (let x = 0; x < W; x++) {
    if (d[(y * W + x) * 4 + 3] > 40) continue;
    for (const [ax, ay] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const xx = x + ax, yy = y + ay;
      if (xx < 0 || yy < 0 || xx >= W || yy >= HH || d[(yy * W + xx) * 4 + 3] < 200) continue;
      const i = (yy * W + xx) * 4, c = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
      kant.push(x, y, mix(mul(c, styrka), 0x1c2238, 0.45)); break;
    }
  }
  for (let i = 0; i < kant.length; i += 3) P.px(kant[i] + P.ox, kant[i + 1] + P.oy, kant[i + 2]);
}
// slagskugga på snön: en blå ellips åt höger, bara på tomma pixlar (läggs sist), kvantiserad i tre steg
export function markskugga(P, cx, cy, rx, ry, a = 0.3) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t >= 1 || !tom(P, x, y)) continue;
    const q = clamp(Math.round((1 - t) * 3 + bayer(x, y) - 0.5), 0, 3) / 3;
    if (q > 0) P.px(x, y, SKUGGA, a * (0.45 + 0.55 * q));
  }
}
// lägg en målad bild (Pix) i en annan Pix vid (x, y) = bildens origo
export function blit(dst, src, x, y) {
  const { w, h, d, ox, oy } = src;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = (j * w + i) * 4, a = d[k + 3];
    if (!a) continue;
    dst.px(x + i + ox, y + j + oy, (d[k] << 16) | (d[k + 1] << 8) | d[k + 2], a / 255);
  }
}

// ---------------------------------------------------------------- granen med snö
// foten i (0, 0); H = höjd (barren), R = halva bredden nederst. Våningar av hängande grenar, snö på varje våning
// (ljus till vänster, blå till höger), en snöhög vid foten. Utan kontur och skugga (se granPix).
export function malaGran(P, H, R, seed = 0) {
  const top = -H - 3, tierH = Math.max(4, Math.round(H / 6.2));
  for (let y = -4; y <= 0; y++) for (let x = -1; x <= 1; x++) P.px(x, y, BARK[x < 0 ? 3 : x === 0 ? 2 : 1]);
  for (let y = top; y <= -3; y++) {
    const dd = y - top, tier = dd % tierH, u = tier / tierH;
    const hw = 0.8 + (dd / H) * R * 0.74 + u * R * 0.3;
    for (let x = -Math.ceil(hw) - 1; x <= Math.ceil(hw) + 1; x++) {
      const e = Math.abs(x + 0.5) / hw;
      if (e > 1 + (hash(x, y, seed) - 0.5) * 0.28) continue;
      const lx = (x + 0.5) / hw;                                         // −1 vänster (ljus) … +1 höger (skugga)
      let v = 0.36 + u * 0.38 - lx * 0.24 + (hash(x >> 1, y, seed + 3) - 0.5) * 0.16;
      if (u > 0.78 && e > 0.5) v -= 0.12;                                // grenspetsarna hänger ner i skugga
      let c = tone(BARR, v, x, y);
      // snön ligger på våningens ovansida och i klumpar ut mot spetsarna
      const snoRad = tier === 0 || (tier === 1 && e < 0.7) || (tier === 2 && e > 0.55 && e < 0.95 && hash(x, y, seed + 5) > 0.55);
      if (snoRad && dd > 0 && hash(x >> 1, dd >> 2, seed + 7) > 0.12) c = lx < -0.25 ? SNO[5] : lx < 0.3 ? SNO[4] : lx < 0.7 ? SNO[3] : SNO[2];
      P.px(x, y, c);
    }
  }
  P.px(0, top - 1, SNO[5]); P.px(0, top, SNO[4]);
  // snöhögen vid foten
  for (let x = -Math.round(R * 0.55); x <= Math.round(R * 0.55); x++) { const k = Math.abs(x) / (R * 0.55); if (k < 0.9 || hash(x, 1, seed) > 0.5) P.px(x, 0, x < 0 ? SNO[4] : SNO[3]); if (k < 0.5) P.px(x, -1, x < -1 ? SNO[5] : SNO[4]); }
}
const GRANAR = new Map();
// en färdig gran (Pix, ej flushad) med kontur och slagskugga, origo vid foten
export function granPix(H, R, seed = 0) {
  const key = `${H}|${R}|${seed}`;
  if (GRANAR.has(key)) return GRANAR.get(key);
  const W = 2 * R + 22, HH = H + 14;
  const P = new Pix(W, HH, -(R + 8), -(H + 8));
  malaGran(P, H, R, seed);
  kontur(P);
  markskugga(P, R * 0.45, 1, R * 0.95, 3.2, 0.3);
  GRANAR.set(key, P);
  return P;
}

// värdebrus (mjukt) för fjällens fläckar och Liftvärdens snö
export function vn(fx, fy, seed) {
  const ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy;
  tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
// ---------------------------------------------------------------- fjällen
// två lager fjäll med upplysta västsidor och blå östsidor, snö upptill, sten och fjällbjörk/granskog nedtill.
// Bredden w går runt (sömlös) så bilden kan läggas bredvid sig själv. N(c) gör kvällsfärgerna.
export function malaFjall(P, w, h, N = (c) => c, skala = 1) {
  const TAU = Math.PI * 2;
  const prof = (x, lag) => lag === 0
    ? h * 0.72 * skala + Math.sin((x / w) * TAU * 3 + 0.6) * 20 * skala + Math.sin((x / w) * TAU * 7 + 2) * 9 * skala + Math.sin((x / w) * TAU * 17) * 3 * skala
    : h * 0.42 * skala + Math.sin((x / w) * TAU * 4 + 1.3) * 13 * skala + Math.sin((x / w) * TAU * 11 + 0.4) * 5 * skala + Math.sin((x / w) * TAU * 23 + 1) * 2 * skala;
  const FJ = [
    { snoL: 0xeef3fa, snoM: 0xd2deee, snoS: 0xaebfdc, stenL: 0x9aa6c0, stenS: 0x7482a4, dis: 0.42 },
    { snoL: 0xfafcff, snoM: 0xdce6f3, snoS: 0xa8bcdc, stenL: 0x7c88a2, stenS: 0x56627e, dis: 0.12 },
  ];
  const HIM = 0xc8e4f8;
  for (const lag of [0, 1]) {
    const F = FJ[lag], DIS = new Map(), dis = (c) => { let r = DIS.get(c); if (r === undefined) { r = N(mix(c, HIM, F.dis)); DIS.set(c, r); } return r; };
    const PR = new Float32Array(w), LUT = new Int8Array(w);                   // profilen och sidornas ljus, en gång per kolumn
    for (let x = 0; x < w; x++) PR[x] = prof(x, lag);
    for (let x = 0; x < w; x++) { const l = PR[(x + 4) % w] - PR[(x - 4 + w) % w]; LUT[x] = l > 1.4 ? 1 : l < -1.4 ? -1 : 0; }
    for (let x = 0; x < w; x++) {
      const ph = Math.round(PR[x]), y0 = h - ph;
      // ljuset: sidan som vetter åt vänster (profilen stiger åt höger) är ljus. Åsarna går snett ner och slingrar,
      // så gränsen mellan ljus och skugga följer dem i stället för att stå lodrätt.
      const ljusAt = (y) => { const ned = y - y0, xs = x + Math.round(Math.sin(y / 7 + x / 23 + lag) * 5 + Math.sin(y / 13 - x / 31) * 4 + ned * 0.45); return LUT[((xs % w) + w) % w]; };
      const snoGrans = y0 + ph * (0.42 + Math.sin((x / w) * Math.PI * 2 * 9 + lag) * 0.08) + (vn(x / 5, 0, 9 + lag) - 0.5) * 8;
      for (let y = y0; y < h; y++) {
        const ned = y - y0;
        const ranna = ned > 5 && vn((x + ned * 0.6) / 2.5, y / 10, 11 + lag) > 0.84;                    // rännor (smala, långa) nerför sidan
        const ljus = ljusAt(y);
        let c;
        if (ned === 0) c = ljus < 0 ? F.snoM : 0xffffff;
        else if (y < snoGrans) c = ranna ? (ljus > 0 ? F.snoM : F.stenS) : ljus > 0 ? F.snoL : ljus < 0 ? F.snoS : F.snoM;
        else c = ranna || vn(x / 7, y / 5, 13 + lag) > 0.6 ?   /* sten som sticker fram */ (ljus > 0 ? F.stenL : F.stenS) : ljus > 0 ? F.snoM : F.snoS;
        P.px(x, y, dis(c));
      }
    }
    // skogsbältet längst ner på det främre lagret: små granar i två toner med snö på
    if (lag === 1) {
      const gy = h - Math.round(h * 0.16);
      for (let x = 0; x < w; x++) {
        const bas = gy + Math.round(Math.sin((x / w) * TAU * 5) * 3);
        for (let y = bas; y < h; y++) P.px(x, y, dis(hash(x >> 1, y >> 1, 15) > 0.5 ? 0x2e4a52 : 0x3a5a5e));
      }
      for (let k = 0; k < w / 5; k++) {
        const gx = Math.floor(hash(k, 1, 16) * w), gh = 5 + Math.floor(hash(k, 2, 16) * 6), bas = gy + 2 + Math.round(Math.sin((gx / w) * TAU * 5) * 3) + Math.floor(hash(k, 3, 16) * 6);
        for (let j = 0; j < gh; j++) {
          const hw = Math.floor((j / gh) * 3);
          for (let i = -hw; i <= hw; i++) P.px((gx + i + w) % w, bas - gh + j, dis(j === 0 || (j % 3 === 0 && i < 0) ? 0xe4ecf6 : i <= 0 ? 0x2e5a4a : 0x1e3c36));
        }
      }
    }
  }
}
