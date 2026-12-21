// Golvkit för jobbens bakgrunder (Bensinmacken, Bilverkstaden – omritade efter nya Landet, v0.197):
// platta ytor med en ramp på 3–5 toner, fogar med ljus kant uppe till vänster, gles ballast, sprickor,
// oljefläckar, ljuspölar och markskuggor. Inget brus och inga gradienter: varje punkt får en ton ur rampen.
// Mönstren upprepar sig med en fast period (plattans bredd), så att telefonens sidband (main.js byggKanter)
// kan fortsätta golvet och väggen rent.
import { hash, mul, mix } from '../core/floor-pix.js';

// varje punkt i en hårdkantad ellips: fn(x, y, t) där t = avståndet från mitten (0 … 1)
export function eachEll(cx, cy, rx, ry, fn) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t < 1) fn(x, y, t);
  }
}
const dk = (P, x, y, f) => P.darken(x, y, 1, 1, f);

// markskugga: marken i en mörkare ton (inte svart), hårdkantad, med en mörkare kärna
export function shadowEll(P, cx, cy, rx, ry, f = 0.74, core = 0.84) {
  eachEll(cx, cy, rx, ry, (x, y, t) => dk(P, x, y, t < 0.62 ? f * core : f));
}
// rundad rektangel som skugga (under bilar, lyftar och hyllor): kärnan ett steg mörkare
export function shadowBox(P, x, y, w, h, f = 0.74, core = 0.86) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const edge = i === 0 || i === w - 1 || j === 0 || j === h - 1;
    if ((i === 0 || i === w - 1) && (j === 0 || j === h - 1)) continue;          // rundade hörn
    dk(P, x + i, y + j, edge ? f : f * core);
  }
}
// ljuspöl på golvet: två platta ringar
export function lightEll(P, cx, cy, rx, ry, c, a) {
  eachEll(cx, cy, rx, ry, (x, y, t) => P.px(x, y, c, t < 0.58 ? a : a * 0.5));
}

// betongplattor: fog (mörk) i höger- och nederkanten, ljus kant uppe och till vänster, gles ballast i två toner
//   o: { w, h, ox, oy, base, lit, seam, agg: [mörk, ljus], n (andel ballast), seed, alt (fasta toner per platta, cykel) }
export function slabs(P, x0, y0, x1, y1, o) {
  const { w, h, ox = 0, oy = 0, base, lit, seam, agg, n = 0.03, seed = 7, alt = null } = o;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const lx = (((x - ox) % w) + w) % w, ly = (((y - oy) % h) + h) % h;
    const si = Math.floor((x - ox) / w), sj = Math.floor((y - oy) / h);
    const b = alt ? alt[(((si + sj * 2) % alt.length) + alt.length) % alt.length] : base;
    let c = b;
    if (lx === w - 1 || ly === h - 1) c = seam;
    else if (lx === 0 || ly === 0) c = lit;
    else {
      const q = hash(lx, ly, seed + (si & 1) * 13);
      if (q > 1 - n) c = hash(lx, ly, seed + 5) > 0.45 ? agg[0] : agg[1];
    }
    P.px(x, y, c);
  }
}

// en hårfin spricka: mörk linje med en ljus punkt under (ljuset kommer uppifrån vänster)
export function crack(P, x, y, len, seed, vert = false) {
  let px = x, py = y;
  for (let i = 0; i < len; i++) {
    dk(P, px, py, 0.66);
    if (hash(i, seed, 3) > 0.55) P.px(vert ? px + 1 : px, vert ? py : py + 1, 0xffffff, 0.14);
    if (vert) { py++; if (hash(i, seed, 4) < 0.38) px += hash(i, seed, 5) < 0.5 ? -1 : 1; }
    else { px++; if (hash(i, seed, 4) < 0.34) py += hash(i, seed, 5) < 0.5 ? -1 : 1; }
  }
}

// oljefläck: ojämn kant, tre platta toner mot mitten, en regnbågsglans och några droppar runt om
export function oilStain(P, cx, cy, rx, ry, seed, sheen = true) {
  const R = rx * 1.3, Ry = ry * 1.3;
  for (let y = Math.floor(cy - Ry); y <= Math.ceil(cy + Ry); y++) for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
    const a = Math.atan2(dy, dx), k = Math.round((a + Math.PI) / (Math.PI * 2) * 7) % 7;
    const wob = 0.82 + hash(k, 1, seed) * 0.36;                       // kanten bubblar i sju lober
    const t = Math.hypot(dx, dy) / wob;
    if (t >= 1) continue;
    dk(P, x, y, t < 0.42 ? 0.52 : t < 0.74 ? 0.64 : 0.8);
  }
  if (sheen && rx >= 3) {
    P.px(Math.round(cx - rx * 0.3), Math.round(cy - 1), 0x8a6ab0, 0.45);
    P.px(Math.round(cx - rx * 0.3) + 1, Math.round(cy - 1), 0x5aa0a0, 0.45);
    P.px(Math.round(cx + rx * 0.2), Math.round(cy), 0xb89a4a, 0.35);
  }
  for (let i = 0; i < 3; i++) {
    const an = hash(i, 2, seed) * Math.PI * 2, d = 1.15 + hash(i, 3, seed) * 0.5;
    const x = Math.round(cx + Math.cos(an) * rx * d), y = Math.round(cy + Math.sin(an) * ry * d);
    dk(P, x, y, 0.68); if (hash(i, 4, seed) > 0.5) dk(P, x + 1, y, 0.8);
  }
}

// ett platt lövverk (häck eller skogsbryn): rundade klumpar med ljus överkant, mellanton och skuggad nederdel
//   top(x) = klumparnas överkant, y1 = nederkant; ramp = [ljus, mellan, mörk, djup]
export function leafBand(P, x0, x1, top, y1, ramp, seed, lump = 8) {
  for (let x = x0; x < x1; x++) {
    const t0 = top(x);
    for (let y = t0; y < y1; y++) {
      const d = y - t0, lx = ((x % lump) + lump) % lump, ly = (y + ((Math.floor(x / lump) & 1) ? lump >> 1 : 0)) % lump;
      // varje klump: ljus i övre vänstra hörnet, mörk i nedre högra
      const r = Math.hypot(lx - lump * 0.35, ly - lump * 0.35) / lump;
      let c = d === 0 ? ramp[0] : d < 2 ? ramp[1] : r < 0.28 ? ramp[1] : r < 0.62 ? ramp[2] : ramp[3];
      if (d > 1 && lx === 1 && ly === 1 && hash(Math.floor(x / lump), Math.floor(y / lump), seed) > 0.4) c = ramp[0];
      P.px(x, y, c);
    }
  }
}

// tona en färg ett steg (för rampar): f < 1 mörkare, f > 1 ljusare mot gräddvitt
export const step = (c, f) => (f < 1 ? mul(c, f) : mix(c, 0xfff8ec, f - 1));
