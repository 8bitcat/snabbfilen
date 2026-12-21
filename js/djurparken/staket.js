// 🦁 DJURPARKENS STAKET – hagarnas staket, murar, räcken och häckar i Landets kvalitet (samma teknik som
// js/landet/deko.js: stolpar och slanor med tonramp, kontur i en mörkare ton, slagskugga på marken). Varje sträcka
// målas en gång och cachas som bild.
//   lopa(w, stil, gap, seed)  vågrät sträcka x 0..w med fotlinjen y = 0; gap = [g0, g1] (lokala x) är en öppning
//   sida(h, stil, seed)       lodrät sträcka sedd snett uppifrån, y 0..h (origo överst)
//   grindHalva(w, hoger)      en uppslagen grindhalva i trä (lutad mot staketet)
// stil: tra (slanstaket), hog (högt slanstaket, girafferna), nat (stolpar med nät, aporna), mur (stenmur),
//       rack (smidesräcke), hack (klippt häck)
import { mix, hash, bayer } from '../core/floor-pix.js';
import { P_TRA, P_GRA, P_JARN, P_STEN, P_HACK, tone, brada, stolpe, kontur, skuggpx, tom, bild } from './pixkit.js';

const STK = {
  tra: { H: 13, pw: 3, post: P_TRA, rail: P_GRA, rails: [[-11, 2], [-6, 2]] },
  hog: { H: 22, pw: 3, post: P_TRA, rail: P_GRA, rails: [[-20, 2], [-13, 2], [-6, 2]] },
  nat: { H: 22, pw: 3, post: P_TRA, rail: P_GRA, rails: [[-21, 2], [-3, 2]], nat: [-19, -4] },
  rack: { H: 11, pw: 2, post: P_JARN, rail: P_JARN, rails: [[-10, 2], [-3, 1]], spjal: true },
};
const STEG = 16, SIDSTEG = 27;
export const hojd = (stil) => (STK[stil] ? STK[stil].H : stil === 'mur' ? 9 : 10);

function stolpLagen(w, pw, gap, steg = STEG) {
  const out = [];
  const span = (a, b) => { const n = Math.max(1, Math.round((b - pw - a) / steg)); for (let k = 0; k <= n; k++) out.push(Math.round(a + ((b - pw - a) * k) / n)); };
  if (gap) { span(0, gap[0]); span(gap[1], w); } else span(0, w);
  return out;
}
const konturStaket = (P) => kontur(P, 0.5, 0.45);

// ---------- stenmuren: kallmurade stenar i tre skift under en ljus täckhäll, mossa i fogarna ----------
function malaMur(P, w, seed) {
  for (let x = 0; x < w; x++) {
    P.px(x, -9, tone(P_STEN, 0.96 + (hash(x >> 2, 0, seed) - 0.5) * 0.1, x, -9));
    P.px(x, -8, tone(P_STEN, 0.74 + (hash(x >> 2, 1, seed) - 0.5) * 0.1, x, -8));
    for (let y = -7; y <= 0; y++) {
      const rad = Math.floor((y + 7) / 3), yy = (y + 7) % 3, off = rad * 3 + ((seed + rad * 5) % 4);
      const sw = 5 + ((hash((x + off) / 6 | 0, rad, seed) * 3) | 0), sx = (x + off) % sw;
      let v = 0.66 - (yy / 2) * 0.22 - (sx / sw) * 0.14 + (hash(((x + off) / sw) | 0, rad, seed + 3) - 0.5) * 0.24 - (y === 0 ? 0.12 : 0);
      if (yy === 2 && hash(x, y, seed + 4) > 0.3) v -= 0.36;                                   // fogen under stenen
      if (sx === 0) v -= 0.42;
      let c = tone(P_STEN, v, x, y);
      if ((sx === 0 || yy === 2) && hash(x, y, seed + 5) > 0.8) c = mix(c, 0x4a6a2a, 0.6);      // mossa
      P.px(x, y, c);
    }
  }
  konturStaket(P);
  for (let x = 0; x < w + 2; x++) { skuggpx(P, x + 1, 1, bayer(x, 1) > 0.25 ? 0.3 : 0.16); if (bayer(x, 2) > 0.5) skuggpx(P, x + 2, 2, 0.16); }
}
function malaMurSida(P, h, seed) {
  for (let y = 0; y <= h; y++) {
    const k = Math.floor((y + (seed & 3)) / 5), fog = (y + (seed & 3)) % 5 === 0;
    for (let x = 0; x < 4; x++) {
      let v = [0.96, 0.8, 0.6, 0.42][x] + (hash(k, x, seed) - 0.5) * 0.16 - (fog ? 0.3 : 0);
      P.px(x, y, tone(P_STEN, v, x, y));
    }
    if (fog && hash(k, 9, seed) > 0.6) P.px(1, y, mix(P_STEN[2], 0x4a6a2a, 0.5));
  }
  konturStaket(P);
  for (let y = 2; y <= h + 1; y++) { skuggpx(P, 5, y, bayer(5, y) > 0.3 ? 0.26 : 0.14); if (bayer(6, y) > 0.55) skuggpx(P, 6, y, 0.14); }
}
// ---------- häcken: klippt överyta, bladklumpar i framsidan, mörk fot ----------
function hackPx(x, y, top, seed) {
  const n = (hash(x >> 1, y >> 1, seed) + hash(x, y, seed + 1) * 0.5) / 1.5, cl = hash((x + 1) >> 2, (y + 1) >> 2, seed + 2);
  return top ? 0.78 + (n - 0.5) * 0.3 + (cl > 0.7 ? 0.1 : 0) : 0.52 + (n - 0.5) * 0.36 + (cl > 0.72 ? 0.14 : cl < 0.2 ? -0.12 : 0);
}
function malaHack(P, w, seed) {
  for (let x = 0; x < w; x++) {
    const top = -10 + (hash(x >> 3, 0, seed) > 0.8 ? -1 : 0);
    for (let y = top; y <= 0; y++) {
      const ovan = y < top + 3;
      let v = hackPx(x, y, ovan, seed) - (y > -2 ? 0.2 + (y + 2) * 0.1 : 0);
      if (y === top) v = Math.max(v, 0.88);
      P.px(x, y, tone(P_HACK, v, x, y));
    }
    if (hash(x, 3, seed) > 0.93) P.px(x, top + 3, [0xf4f0e4, 0xf0c8d8][(x >> 1) & 1]);             // små blommor
  }
  konturStaket(P);
  for (let x = 0; x < w + 3; x++) { skuggpx(P, x + 1, 1, bayer(x, 1) > 0.2 ? 0.32 : 0.18); skuggpx(P, x + 2, 2, bayer(x, 2) > 0.5 ? 0.18 : 0.1); }
}
function malaHackSida(P, h, seed) {
  for (let y = 0; y <= h; y++) for (let x = 0; x < 6; x++) P.px(x, y, tone(P_HACK, hackPx(x, y, true, seed) - x * 0.06 - (x === 5 ? 0.2 : 0), x, y));
  konturStaket(P);
  for (let y = 2; y <= h + 1; y++) { skuggpx(P, 7, y, bayer(7, y) > 0.3 ? 0.28 : 0.15); if (bayer(8, y) > 0.5) skuggpx(P, 8, y, 0.14); }
}
// ---------- stolpar med slanor (tra/hog/nat/rack) ----------
function malaLopa(P, w, stil, seed, gap) {
  if (stil === 'mur') return malaMur(P, w, seed);
  if (stil === 'hack') return malaHack(P, w, seed);
  const K = STK[stil], posts = stolpLagen(w, K.pw, gap, stil === 'rack' ? 24 : STEG);
  const oppen = (x) => gap && x >= gap[0] && x < gap[1];
  for (let k = 0; k < posts.length - 1; k++) {
    const a = posts[k], b = posts[k + 1];
    if (oppen(a + K.pw + 1)) continue;
    K.rails.forEach(([ry, rh], r) => {
      const j = stil === 'tra' || stil === 'hog' ? Math.round(hash(k, r, seed) * 1.4 - 0.2) : 0;
      brada(P, a + 1, ry + j, b - a + K.pw - 1 + ((stil === 'tra' || stil === 'hog') && k < posts.length - 2 && !oppen(b + K.pw + 1) ? 2 : 0), rh, K.rail, seed + r * 7 + k, (hash(k, r, seed + 3) - 0.5) * 0.16);
    });
    if (K.spjal) for (let x = a + K.pw + 1; x < b - 1; x += 3) { P.px(x, -8, P_JARN[3]); for (let y = -7; y <= -4; y++) P.px(x, y, P_JARN[y === -7 ? 3 : 2]); P.px(x, -6, P_JARN[4]); }
  }
  posts.forEach((x, k) => {
    const vidGrind = gap && (x + K.pw === gap[0] || x === gap[1]);
    const h = K.H + (vidGrind ? 3 : 0) + (stil === 'tra' || stil === 'hog' ? Math.round(hash(k, 7, seed) * 2 - 0.6) : 0);
    stolpe(P, x, -h, 0, K.pw, K.post, seed + k);
    if (stil === 'rack') { P.hl(x - 1, -h - 1, K.pw + 2, P_JARN[4]); P.px(x, -h - 2, P_JARN[4]); P.hl(x - 1, 0, K.pw + 2, P_JARN[2]); }
    else if (vidGrind) { P.hl(x - 1, -h - 1, K.pw + 2, K.post[5]); P.px(x + K.pw, -h - 1, K.post[3]); P.hl(x, -h - 2, K.pw, K.post[4]); }
    else P.px(x, -h, K.post[5]);
    if (hash(k, 11, seed) > 0.6) { P.px(x - 1, 0, 0x4a8a34); P.px(x + K.pw, 0, 0x2e6a26); if (hash(k, 12, seed) > 0.5) P.px(x - 1, -1, 0x5e9a3a); }   // grästuva vid foten
  });
  konturStaket(P);
  if (K.nat) {   // nätet: rutmönster i tunn tråd mellan slanorna (aporna klättrar inte ut)
    for (let x = 0; x < w; x++) for (let y = K.nat[0]; y <= K.nat[1]; y++) {
      if (!tom(P, x, y) || oppen(x)) continue;
      const d1 = ((x + y) % 4 + 4) % 4 === 0, d2 = ((x - y) % 4 + 4) % 4 === 0;
      if (d1 || d2) P.px(x, y, d1 ? 0xc8ccc4 : 0x7a8078, 0.6);
    }
  }
  for (let x = 0; x < w + 6; x++) {
    if (oppen(x - 2)) continue;
    if (x < w + 2) { skuggpx(P, x + 1, 2, bayer(x, 2) > 0.3 ? 0.2 : 0.1); if (bayer(x, 3) > 0.55) skuggpx(P, x + 2, 3, 0.12); }
  }
  for (const x of posts) for (let i = 0; i < 6; i++) { skuggpx(P, x + K.pw + i, 1 + (i >> 1), 0.3 - i * 0.03); skuggpx(P, x + K.pw + i, 2 + (i >> 1), 0.2 - i * 0.02); }
}
function malaSida(P, h, stil, seed) {
  if (stil === 'mur') return malaMurSida(P, h, seed);
  if (stil === 'hack') return malaHackSida(P, h, seed);
  const K = STK[stil], n = Math.max(1, Math.round(h / SIDSTEG)), posts = [];
  for (let k = 0; k <= n; k++) posts.push(Math.round((h * k) / n));
  const [r0y] = K.rails[0];
  for (let y = r0y + 1; y <= h - 2; y++) {
    const k = Math.floor((y / h) * n), g = (hash(k, y >> 2, seed) - 0.5) * 0.14;
    if (stil === 'rack') { P.px(0, y, tone(K.rail, 0.8 + g, 0, y)); P.px(1, y, tone(K.rail, 0.4 + g, 1, y)); continue; }
    P.px(1, y, tone(K.rail, 0.92 + g, 1, y)); if (y > r0y + 5) P.px(2, y, tone(K.rail, 0.42 + g, 2, y));
    if (K.nat && (y & 1) && y > r0y + 3) P.px(3, y, 0x9aa098, 0.5);
  }
  posts.forEach((y, k) => {
    const hh = K.H + (stil === 'rack' ? 0 : Math.round(hash(k, 7, seed) * 2 - 0.6));
    stolpe(P, 0, y - hh, y, K.pw, K.post, seed + k * 3);
    P.px(0, y - hh, K.post[K.post.length - 1]);
  });
  konturStaket(P);
  for (let y = r0y + 8; y <= h + 1; y++) { skuggpx(P, 4, y, bayer(4, y) > 0.3 ? 0.22 : 0.12); if (bayer(5, y) > 0.5) skuggpx(P, 5, y, 0.14); }
  for (const y of posts) for (let i = 0; i < 7; i++) { skuggpx(P, 4 + i, y + 1 + (i >> 1), 0.3 - i * 0.03); skuggpx(P, 4 + i, y + (i >> 1), 0.2 - i * 0.02); }
}
function malaGrind(P, w, hoger) {
  const pal = P_TRA, top = -13, bot = -1;
  brada(P, 0, top, w, 2, pal, 3, 0.05); brada(P, 0, bot - 1, w, 2, pal, 5, -0.05);
  for (let i = 2; i < w - 2; i++) { const y = top + 2 + Math.round(((hoger ? w - 5 - i + 2 : i - 2) / Math.max(1, w - 5)) * (bot - top - 4)); P.px(i, y, pal[3]); }
  stolpe(P, 0, top - 1, bot, 2, pal, 1); stolpe(P, w - 2, top - 1, bot, 2, pal, 2);
  const hx = hoger ? 0 : w - 1;
  P.px(hx, top + 1, P_JARN[3]); P.px(hx, bot - 2, P_JARN[3]); P.px(hoger ? w - 2 : 1, -7, P_JARN[4]);
  kontur(P, 0.5, 0.45);
  for (let x = 1; x < w + 3; x++) skuggpx(P, x, 1, bayer(x, 1) > 0.3 ? 0.24 : 0.14);
}

export function lopa(w, stil, gap = null, seed = 0) {
  const H = hojd(stil);
  return bild(`lopa|${w}|${stil}|${gap ? gap.join(',') : ''}|${seed}`, w + 12, H + 14, 2, H + 6, (P) => malaLopa(P, w, stil, seed, gap));
}
export function sida(h, stil, seed = 0) {
  const H = hojd(stil);
  return bild(`sida|${h}|${stil}|${seed}`, 16, h + H + 10, 2, H + 4, (P) => malaSida(P, h, stil, seed));
}
export function grindHalva(w, hoger) { return bild(`grind|${w}|${hoger}`, w + 6, 22, 1, 15, (P) => malaGrind(P, w, hoger)); }
