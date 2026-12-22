// HUSVAGNENS GÅRDSPLÄTT – det som syns utanför husvagnens gavel (room.js, outside: 'gard') och genom
// husvagnens fönster (utsikten 'tomt'). Ritad om 2026-12-22 i stadens stil (Carl: «gården ser ut som att ett barn
// har ritat den»): förortens skivhus med fönsterrader, balkonger, trapphus och takhus bortom ett riktigt
// nätstängsel, gräsremsa och gångväg, grusmark i tonramp med stenar, tuvor, en stig och betongplattor, och sakerna i
// rätt storlek med kontur och markskugga: gasoltuben, pantpåsen, tvättlinan med tvätt och korg, klotgrillen,
// campingstolen på en ölback, cykeln mot stängslet, däcket med blommor, vattenpölen och vagnens stödben.
//
// Pennorna är Landets och stadens (js/landet/karta.js, js/landet/deko.js, js/city/props.js): tonramper mörk → ljus,
// ljuset uppifrån vänster, kontur i en mörk ton av grannfärgen, markskugga under allt som står på marken.
// Allt målas EN gång in i rummets bakgrund (room.js cachar den per dag/kväll/natt).
// Kvällen: allt målas först i dagsljus och tonas sedan ner mot blått; sedan tänds fönstren i husen, natriumlyktan
// (orange sken och en ljuspöl på gruset) och glöden i grillen.
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { MARKPENNOR as MK } from '../landet/karta.js';
import { DEKOPENNOR as DK } from '../landet/deko.js';
import { propKit } from '../city/props.js';

const FW = 384, FH = 216;
const { tone, kontur, KONTUR, STAL, JARN, VIT, BLAD, TRA, STEN } = DK;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// ---------- paletter (mörk → ljus) ----------
const SKY = [0x4f94d8, 0x6aa8e4, 0x88bcec, 0xa8d0f2, 0xcae2f4];
const NSKY = [0x080c26, 0x0e1432, 0x161c40, 0x20244c, 0x2e2c58, 0x46385e];
const MOLN = [0xb8c8da, 0xdce6ee, 0xf4f8fa, 0xffffff];
const DIS = [0x8c9cb2, 0x9cabbf, 0xadbacb, 0xbcc8d6];                          // husen långt bort (dis)
const BET = [0x6a665e, 0x86817a, 0xa39d92, 0xbcb6a8, 0xd4cebf];                 // skivhusets betong
const OCK = [0x7a6446, 0x9a8058, 0xb89c6c, 0xd0b682, 0xe2cc9c];                 // det gula lamellhuset
const TRP = [0x2e5a5e, 0x3e7478, 0x548e90, 0x74aaaa];                           // trapphusets blågröna element
const GLAS = [0x2e4a6e, 0x4a6e96, 0x7ea4c8, 0xb6d2e8];
const BALK = [[0x6a2e22, 0x8e4430, 0xb05c40, 0xcc7a58], [0x7a5a1a, 0xa07a26, 0xc89c38, 0xe0bc5a], [0x2a4a62, 0x3a6684, 0x5486a6, 0x7aa8c4], [0x4a4a48, 0x6a6a66, 0x8e8e88, 0xb0b0a8]];
const GRUS = [0x6c6250, 0x847a64, 0x9c917a, 0xb3a78e, 0xc8bda2];
const STIG = [0x7a6c52, 0x948468, 0xac9e80, 0xc2b494, 0xd6caa8];
const PLATTA = [0x5e5b54, 0x7a776e, 0x96928a, 0xb2aea4, 0xccc8bc];
const ASF = [0x4a4c52, 0x5c5e64, 0x6e7076, 0x80828a];
const GASOL = [0x143a6a, 0x1f5590, 0x2d70b4, 0x4a90d2, 0x84baea];
const GRILL = [0x141418, 0x22222a, 0x33333d, 0x4a4a56, 0x6c6c7a, 0xa6a6b4];
const DUK = [0x1a3e7a, 0x2a5aa6, 0x3a78cc, 0x62a0e8];
const BACK = [0x1a4a26, 0x246034, 0x2f7a42, 0x4a9a58, 0x74b878];
const KORG = [0x2a6a72, 0x3a8a92, 0x52aab0, 0x84cccc];
const DACK = [0x141416, 0x222226, 0x323238, 0x46464e, 0x60606a, 0x7c7c86];
const JORD = [0x2e1e12, 0x46301e, 0x5e4228, 0x765636];
const CYKEL = [0x6a1a1a, 0x9a2626, 0xc83a32, 0xe86a58];
const ROST = [0x5a2a14, 0x7e3c1c, 0xa45428, 0xc4723a];
const PANT = [0xb8c0c4, 0xd8dee0, 0xf0f4f4];

// ---------- verktyg ----------
// en bild med eget nollställe (ax, ay = fotpunkten): fn målar runt (0, 0), sedan konturen. Cachas (målas i dagsljus).
const BILDER = new Map();
function bild(key, w, h, ax, ay, fn, kc = null) {
  let Q = BILDER.get(key);
  if (Q) return Q;
  Q = new Pix(w, h, -ax, -ay);
  fn(Q);
  if (kc !== false) kontur(Q, kc ? kc[0] : KONTUR, kc ? kc[1] : mix(KONTUR, 0x5a504a, 0.5), 0.55);
  Q.ax = ax; Q.ay = ay;
  BILDER.set(key, Q);
  return Q;
}
// en bild ritad med stadens canvas-pennor (träd, gatlyktan), utläst till pixlar en gång
function canvasBild(key, w, h, ax, ay, draw) {
  let Q = BILDER.get(key);
  if (Q) return Q;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingEnabled = false;
  draw(g, ax, ay);
  Q = { w, h, d: g.getImageData(0, 0, w, h).data, ax, ay };
  BILDER.set(key, Q);
  return Q;
}
// lägg en bild på rummets bakgrund med fotpunkten i (x, y)
function lagg(P, Q, x, y) {
  const d = Q.d, X = Math.round(x) - Q.ax, Y = Math.round(y) - Q.ay;
  for (let j = 0; j < Q.h; j++) for (let i = 0; i < Q.w; i++) {
    const k = (j * Q.w + i) * 4, a = d[k + 3];
    if (a) P.px(X + i, Y + j, (d[k] << 16) | (d[k + 1] << 8) | d[k + 2], a / 255);
  }
}
// markskugga: kvantiserad, dithrad ellips (som Landets)
function markskugga(P, cx, cy, rx, ry, a = 0.32) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t >= 1) continue;
    const q = clamp(Math.round((1 - t) * 3 + bayer(x, y) - 0.5), 0, 3) / 3;
    if (q > 0) P.px(x, y, 0x1a1210, a * (0.4 + 0.6 * q));
  }
}
const kc = (pal) => [mix(KONTUR, pal[0], 0.35), mix(KONTUR, pal[1], 0.5)];

// ================= himlen =================
// dag: fem platta band som ljusnar mot horisonten, moln i tre toner; kväll: mörkblått med stjärnor, månen och
// stadens orange skimmer nere vid horisonten
function himmel(x, y, y0, hz, night) {
  const t = (y - y0) / Math.max(1, hz - y0);
  if (night) {
    if (hash(x, y, 931) > 0.992 && t < 0.8) return hash(x, y, 932) > 0.5 ? 0xfff6d8 : 0xb8c8f0;
    return tone(NSKY, 0.05 + t * 0.95, x, y);
  }
  return tone(SKY, 0.08 + t * 0.9, x, y);
}
function molnMask(x0, x1, y0, y1) {
  const out = [];
  for (let cx = Math.floor(x0 / 52) * 52 - 52; cx < x1 + 52; cx += 52) {
    const h = hash(cx, 1, 941);
    if (h < 0.3) continue;
    const mx = cx + Math.round(hash(cx, 2, 941) * 30), my = y0 + 4 + Math.round(hash(cx, 3, 941) * Math.max(0, y1 - y0 - 8)), s = 3 + Math.round(h * 3);
    out.push([mx, my, s, cx]);
  }
  return out;
}
function molnPx(M, x, y) {
  for (const [mx, my, s, cx] of M) {
    // tre bubblor på en platt botten
    if (y > my + 1 || y < my - s * 2) continue;
    let inne = false, topp = 99;
    for (const [bx, by, r] of [[mx - s * 1.4, my - s * 0.4, s * 0.9], [mx, my - s * 0.9, s * 1.2], [mx + s * 1.5, my - s * 0.3, s * 0.8]]) {
      const d = Math.hypot(x + 0.5 - bx, (y + 0.5 - by) * 1.3);
      if (d < r) { inne = true; topp = Math.min(topp, (y + 0.5 - (by - r / 1.3))); }
    }
    if (!inne && !(y >= my - 1 && y <= my + 1 && x >= mx - s * 2.2 && x <= mx + s * 2.2)) continue;
    if (y >= my) return MOLN[0];
    if (y >= my - 1) return MOLN[1];
    return topp < 2 ? MOLN[3] : MOLN[2];
  }
  return null;
}

// ================= skivhusen =================
// Ett skivhus (eller lamellhus) i förorten sett rakt framifrån: betongelement med fogar, fönsterrader, balkonger i
// en färg per hus (med tvätt, paraboler och blommor), trapphuset i blågröna element med smala fönster, entrén nere,
// plåtkrön och takhus med antenner uppe, gaveln i skugga till höger. Tända fönster på kvällen läggs i `lit`.
// o: { pal, bal, seed, fh, bay, gavel, stair, takhus, lit, natt }
function skivhus(P, x, top, w, base, o) {
  const pal = o.pal, fh = o.fh || 10, bay = o.bay || 12, g = o.gavel ?? 6, s = o.seed;
  const bot = base - 9;                         // bottenvåningen (entré och källarfönster)
  const floors = Math.floor((bot - top - 3) / fh), ftop = bot - floors * fh;
  // takhuset och antennerna (bakom krönet)
  if (o.takhus) {
    const tx = x + o.takhus, tw = 16;
    for (let y = ftop - 8; y < ftop - 1; y++) for (let i = 0; i < tw; i++) P.px(tx + i, y, tone(pal, (y === ftop - 8 ? 0.95 : 0.62) - (i / tw) * 0.25, tx + i, y));
    P.rect(tx + 4, ftop - 6, 4, 5, pal[0]); P.px(tx + 4, ftop - 6, pal[1]);
    P.vl(tx + tw - 4, ftop - 16, 9, JARN[3]); P.hl(tx + tw - 7, ftop - 14, 7, JARN[3]); P.hl(tx + tw - 6, ftop - 12, 5, JARN[3]);
  }
  for (let k = 0; k < 2; k++) { const vx = x + 8 + Math.floor(hash(k, s, 3) * (w - 20)); P.rect(vx, ftop - 4, 4, 3, pal[2]); P.hl(vx, ftop - 4, 4, pal[4]); }
  P.vl(x + w - 10, ftop - 9, 7, STAL[1]); P.px(x + w - 11, ftop - 9, STAL[2]); P.px(x + w - 9, ftop - 9, STAL[2]);
  // fasaden: element med fogar, ljus vänsterkant
  for (let y = ftop; y < base; y++) for (let i = 0; i < w; i++) {
    const X = x + i, fy = (y - ftop) % fh, pan = Math.floor(i / bay), rad = Math.floor((y - ftop) / fh);
    let v = 0.64 + (hash(pan, rad, s) - 0.5) * 0.12;
    if (i % bay === bay - 1 || fy === fh - 1) v = 0.34;
    else if (fy === 0) v += 0.12;
    if (i === 0) v = 0.95;
    if (y >= bot) v = y === bot ? 0.4 : 0.48;     // sockelvåningen
    if (hash(X, y >> 2, s + 1) > 0.985 && y > ftop + fh) v -= 0.18; // rinnränder under fogarna
    P.px(X, y, tone(pal, v, X, y));
  }
  // gaveln i skugga
  for (let y = ftop; y < base; y++) for (let i = 0; i < g; i++) {
    let v = 0.26 + (i === 0 ? -0.1 : 0) + ((y - ftop) % (fh * 2) === fh * 2 - 1 ? -0.1 : 0);
    P.px(x + w + i, y, tone(pal, v, x + w + i, y));
  }
  // krönet: plåt i två toner, mörk rad under
  P.hl(x - 1, ftop - 2, w + g + 1, STAL[4]); P.hl(x - 1, ftop - 1, w + g + 1, STAL[2]); P.hl(x, ftop, w + g, pal[0]);
  P.px(x - 1, ftop - 1, STAL[1]);
  // våningarna: fönster och balkonger per fack
  const nb = Math.floor(w / bay);
  for (let f = 0; f < floors; f++) {
    const fy = ftop + f * fh;
    for (let b = 0; b < nb; b++) {
      const bx = x + b * bay;
      if (b === o.stair) { // trapphuset: blågröna element och ett smalt fönster förskjutet en halv våning
        for (let y = fy; y < fy + fh; y++) for (let i = 0; i < bay - 1; i++) P.px(bx + i, y, tone(TRP, (y === fy ? 0.9 : 0.55) - (i / bay) * 0.2, bx + i, y));
        fonster(P, bx + 4, fy + 3, 3, 6, o, hash(b, f, s + 9), 0);
        continue;
      }
      const balk = o.bal && ((b + (o.balOff || 0)) % 3 !== 2);
      if (balk) {
        // balkongdörren och fönstret bakom balkongen, balkongplattan och fronten
        fonster(P, bx + 2, fy + 1, 3, 7, o, hash(b, f, s + 9), 1);
        fonster(P, bx + 6, fy + 2, 4, 4, o, hash(b, f, s + 19), 0);
        const B = o.bal, by = fy + fh - 5;
        for (let y = by; y < by + 4; y++) for (let i = -1; i < bay; i++) P.px(bx + i, y, B[y === by ? 3 : y === by + 3 ? 0 : (i + y) % 3 === 0 && o.galler ? 1 : 2]);
        P.hl(bx - 1, by - 1, bay + 1, mix(B[3], 0xffffff, 0.3));
        P.vl(bx + bay - 1, by, 4, B[0]);
        P.darken(bx, by + 4, bay, 1, 0.72);   // skuggan under plattan
        // grejer på balkongen
        const sak = hash(b, f, s + 30);
        if (sak > 0.82) { P.px(bx + 7, by - 2, 0xd8d8d8); P.px(bx + 8, by - 2, 0xd8d8d8); P.px(bx + 7, by - 3, 0xeeeeee); P.px(bx + 9, by - 2, 0x8a8a8a); }   // parabol
        else if (sak > 0.62) for (let i = 1; i < 9; i += 2) P.px(bx + i, by - 1, [0xf0ece4, 0x3a7bd5, 0xe8443a, 0xffd23f][(i + f) & 3]);   // tvätt på räcket
        else if (sak > 0.48) { P.px(bx + 2, by - 1, 0x4a8a34); P.px(bx + 3, by - 2, 0x6aaa44); P.px(bx + 4, by - 1, 0x4a8a34); P.px(bx + 3, by - 1, 0xe8443a); } // blommor
      } else {
        fonster(P, bx + 2, fy + 2, 8, 5, o, hash(b, f, s + 9), 0);
      }
    }
  }
  // bottenvåningen: entrén under trapphuset, källarfönster, ett skärmtak
  for (let b = 0; b < nb; b++) {
    const bx = x + b * bay;
    if (b === o.stair) {
      P.rect(bx + 1, bot + 1, bay - 3, base - bot - 1, 0x2a2e34);
      P.rect(bx + 2, bot + 2, bay - 5, base - bot - 2, GLAS[1]); P.hl(bx + 2, bot + 2, bay - 5, GLAS[2]); P.vl(bx + (bay >> 1) - 1, bot + 2, base - bot - 2, 0x2a2e34);
      P.hl(bx - 1, bot - 1, bay + 1, STAL[3]); P.hl(bx - 1, bot, bay + 1, STAL[1]);
    } else if (hash(b, 3, s) > 0.4) { P.rect(bx + 3, bot + 3, 5, 2, pal[0]); P.hl(bx + 3, bot + 3, 5, mul(pal[0], 0.8)); }
  }
  // klotter på sockeln
  for (let k = 0; k < 2; k++) {
    const gx = x + 4 + Math.floor(hash(k, s, 41) * (w - 16)), c = [0xe8443a, 0x3a9bff, 0x6fdc4c, 0xff5dc8][Math.floor(hash(k, s, 42) * 4)];
    for (let i = 0; i < 7; i++) { const yy = base - 3 - ((i * 3 + k) % 4 === 0 ? 1 : 0) - (i & 1); P.px(gx + i, yy, c); }
  }
}
// ett fönster i fasaden: smyg, karm, glaset i toner (speglar himlen på dagen), fönsterbleck.
// dorr = balkongdörr. På kvällen tänds en del (läggs i o.lit och målas efter nedtoningen).
function fonster(P, x, y, w, h, o, r, dorr) {
  P.rect(x - 1, y - 1, w + 2, h + 2, mul(o.pal[1], 0.8));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = x + i, Y = y + j;
    let c = GLAS[j < h * 0.35 ? 3 : j < h * 0.7 ? 2 : 1];
    if ((((X * 2 - Y * 3) % 17) + 17) % 17 < 2) c = GLAS[3];
    P.px(X, Y, c);
  }
  const tant = o.natt && r > 0.42;
  if (tant) tand(P, o.lit, x, y, w, h, r > 0.9 ? 1 : 0, r);
  else if (r > 0.6) P.vl(x, y, h, [0xd8544a, 0xe8d8a8, 0xf0ece0, 0x8ac07a][Math.floor(r * 40) & 3]);   // gardinen
  if (w >= 6) P.vl(x + (w >> 1), y, h, tant ? 0x8a6a4a : 0xe8e2d4);
  P.hl(x - 1, y + h, w + 2, o.pal[4]);
}
// hus långt bort i diset (punkthus och skivor), med svaga fönsterrader
function disHus(P, x0, x1, base, seed, o) {
  for (let bx = x0 - 20, k = 0; bx < x1; k++) {
    const w = 16 + Math.round(hash(k, 1, seed) * 22), h = 22 + Math.round(hash(k, 2, seed) * 26);
    for (let y = base - h; y < base; y++) for (let x = bx; x < bx + w; x++) {
      let c = DIS[x === bx ? 3 : x >= bx + w - 3 ? 0 : 1];
      if (y === base - h) c = DIS[3];
      if ((x - bx) % 4 === 2 && (y - base + h) % 5 === 3 && x < bx + w - 3) c = DIS[0];
      P.px(x, y, c);
      if (o.natt && (x - bx) % 4 === 2 && (y - base + h) % 5 === 3 && x < bx + w - 3 && hash(x, y, seed + 7) > 0.6) tand(P, o.lit, x, y, 1, 1, 3);
    }
    bx += w + 4 + Math.round(hash(k, 3, seed) * 16);
  }
}

// ================= nätstängslet =================
// galvade stolpar med lock och en överliggare, maskor i två toner (ljus åt ena hållet, mörk åt andra) och en
// skuggrand på gruset. Ett hörn har bänts upp nertill (någon har krupit under).
function stangsel(P, x0, x1, top, fot, seed) {
  const step = 26, posts = [];
  for (let x = x0 + 10; x < x1 - 2; x += step) posts.push(x);
  const hal = [posts[1] + 4, posts[1] + 20];
  const iHal = (x, y) => x >= hal[0] && x <= hal[1] && fot - 1 - y < (x - hal[0]) * 0.55 && fot - 1 - y < (hal[1] - x) * 0.9;
  // skuggan på marken: maskornas mönster förskjutet nedåt höger, tonar ut
  for (let y = fot; y < fot + 7; y++) for (let x = x0; x < x1; x++) {
    const m = (((x - 3 + y) & 3) === 0 || ((x - 3 - y) & 3) === 0);
    if (m && bayer(x, y) < 1 - (y - fot) / 7) P.darken(x, y, 1, 1, 0.86);
  }
  for (const px of posts) for (let i = 0; i < 7; i++) P.darken(px + 2 + i, fot + 1 + (i >> 1), 1, 1, 0.74 + i * 0.03);
  // maskorna
  for (let y = top + 2; y < fot; y++) for (let x = x0; x < x1; x++) {
    if (iHal(x, y)) continue;
    const a = ((x + y) & 3) === 0, b = ((x - y) & 3) === 0;
    if (a && b) P.px(x, y, STAL[4], 0.95);
    else if (a) P.px(x, y, STAL[3], 0.85);
    else if (b) P.px(x, y, STAL[1], 0.8);
  }
  // det uppbända hörnet: den rullade kanten
  for (let x = hal[0]; x <= hal[1]; x++) {
    const y = Math.round(fot - 1 - Math.min((x - hal[0]) * 0.55, (hal[1] - x) * 0.9));
    P.px(x, y, STAL[4]); P.px(x, y + 1, STAL[1]);
  }
  // spännträden nere och överliggaren uppe
  P.hl(x0, fot - 1, x1 - x0, STAL[2], 0.9);
  P.hl(x0, top - 1, x1 - x0, mix(KONTUR, STAL[0], 0.4)); P.hl(x0, top, x1 - x0, STAL[3]); P.hl(x0, top + 1, x1 - x0, STAL[1]); P.hl(x0, top + 2, x1 - x0, mix(KONTUR, STAL[0], 0.4), 0.7);
  // stolparna med lock
  for (const px of posts) {
    for (let y = top - 2; y <= fot; y++) { P.px(px - 1, y, mix(KONTUR, STAL[0], 0.4)); P.px(px, y, STAL[3]); P.px(px + 1, y, STAL[1]); P.px(px + 2, y, mix(KONTUR, STAL[0], 0.4)); }
    P.hl(px - 1, top - 3, 4, STAL[4]); P.hl(px - 2, top - 2, 5, STAL[2]); P.px(px - 2, top - 2, STAL[3]); P.px(px + 2, top - 2, STAL[0]); P.hl(px - 2, top - 4, 5, mix(KONTUR, STAL[0], 0.4));
    P.px(px, fot + 1, STEN[1]); P.px(px + 1, fot + 1, STEN[0]);   // betongfoten
  }
  return posts;
}

// ================= marken =================
const MG = 0, MGR = 1, MS = 2, MP = 3, MV = 4;     // grus, gräs, stig, platta, vatten
const MARK = new Map();   // markens grundfärger per gårdsbredd (samma dag, kväll och natt – räknas en gång)
function mark(P, x0, y0, plattor, stig, gras, pol) {
  const W = FW - x0, H = FH - y0, key = x0 + ':' + y0;
  let G = MARK.get(key);
  if (!G) { G = markGrund(x0, y0, plattor, stig, gras, pol); MARK.set(key, G); }
  const MM = G.MM;
  for (let y = y0; y < FH; y++) for (let x = x0; x < FW; x++) P.px(x, y, G.C[(y - y0) * W + x - x0]);
  const at = (x, y) => (x < x0 || y < y0 || x >= FW || y >= FH ? MG : MM[(y - y0) * W + x - x0]);
  return markDetaljer(P, x0, y0, W, H, at, plattor, pol);
}
function markGrund(x0, y0, plattor, stig, gras, pol) {
  const W = FW - x0, H = FH - y0, MM = new Uint8Array(W * H), C = new Uint32Array(W * H);
  const [px0, py0, px1, py1] = plattor;
  for (let y = y0; y < FH; y++) for (let x = x0; x < FW; x++) {
    let m = MG;
    for (const [cx, cy, rx, ry, sd] of gras) {
      const d = Math.hypot((x - cx) / rx, (y - cy) / ry) + (hash(x >> 2, y >> 1, sd) - 0.5) * 0.35;
      if (d < 1) m = MGR;
    }
    if (y < y0 + 3 + Math.round(hash(x >> 2, 0, 951) * 4)) m = MGR;   // gräset vid stängslets fot
    for (let k = 0; k < stig.length - 1; k++) {
      const [ax, ay] = stig[k], [bx, by] = stig[k + 1], dx = bx - ax, dy = by - ay;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
      if (Math.hypot(x - ax - dx * t, (y - ay - dy * t) * 1.6) < 7 + hash(x >> 2, y >> 2, 952) * 2) { if (m !== MGR) m = MS; }
    }
    if (x >= px0 && x < px1 && y >= py0 && y < py1) m = MP;
    if (pol && Math.hypot((x - pol[0]) / pol[2], (y - pol[1]) / pol[3]) < 1 + (hash(x >> 1, y, 953) - 0.5) * 0.25) m = MV;
    MM[(y - y0) * W + x - x0] = m;
    let c;
    if (m === MGR) c = MK.grassPx(x + 400, y + 260, 0.02, 2);
    else if (m === MS) c = MK.rampPx(x, y, STIG, 960, 0.02, 0.4);
    else if (m === MV) c = 0;
    else if (m === MP) c = 0;
    else c = MK.rampPx(x, y, GRUS, 961, 0.02, 0.32);
    C[(y - y0) * W + x - x0] = c;
  }
  return { MM, C };
}
function markDetaljer(P, x0, y0, W, H, at, plattor, pol) {
  const [px0, py0, px1, py1] = plattor;
  // betongplattorna 16×8: ljus överkant och vänsterkant, mörk under- och högerkant, en sprucken, fogar med mossa
  for (let y = py0; y < py1; y++) for (let x = px0; x < px1; x++) {
    const rx = (x - px0) % 16, ry = (y - py0) % 8, col = Math.floor((x - px0) / 16), rad = Math.floor((y - py0) / 8);
    if (rx === 15 || ry === 7) { P.px(x, y, hash(x >> 1, y, 962) > 0.82 ? MK.GR[2] : hash(x, y, 966) > 0.6 ? mix(PLATTA[0], 0x3a4a2a, 0.3) : PLATTA[0]); continue; }
    const sank = hash(col, rad, 964) > 0.85;
    let v = 0.56 + (hash(col, rad, 963) - 0.5) * 0.18 + (ry === 0 ? 0.24 : 0) + (rx === 0 ? 0.12 : 0) - (ry === 6 ? 0.22 : 0) - (rx === 14 ? 0.16 : 0) - (sank ? 0.14 : 0);
    if (hash(x, y, 965) > 0.97) v -= 0.16;
    P.px(x, y, tone(PLATTA, v, x, y));
  }
  { const cx = px0 + 16 * 3 + 4, cy = py0 + 9; for (let i = 0; i < 9; i++) P.px(cx + i, cy + Math.round(Math.sin(i * 1.3) * 1.2) + (i >> 2), PLATTA[0]); }   // sprickan
  // vattenpölen: himlen speglas (ljus överkant), mörk kant
  if (pol) for (let y = pol[1] - pol[3] - 1; y <= pol[1] + pol[3] + 1; y++) for (let x = pol[0] - pol[2] - 1; x <= pol[0] + pol[2] + 1; x++) {
    if (at(x, y) !== MV) continue;
    const u = (y - (pol[1] - pol[3])) / (pol[3] * 2);
    let c = u < 0.3 ? 0xc6e0f2 : u < 0.7 ? 0x92bee0 : 0x6c9cc6;
    if (at(x, y - 1) !== MV) c = mix(GRUS[0], 0x3a3a40, 0.4);
    else if (at(x - 1, y) !== MV || at(x + 1, y) !== MV) c = 0x6c8aa6;
    if (((x * 2 + y) % 11) === 0 && u > 0.2) c = 0xeaf4fa;
    P.px(x, y, c);
  }
  // kanterna: gräset står högre (mörk underkant och skugga nedåt på gruset, ljus kant upptill)
  for (let y = y0 + 1; y < FH - 1; y++) for (let x = x0 + 1; x < FW - 1; x++) {
    const m = at(x, y);
    if (m === MGR) {
      const dn = at(x, y + 1), up = at(x, y - 1);
      if (dn !== MGR) P.px(x, y, MK.GR[hash(x, y, 970) > 0.5 ? 0 : 1]);
      else if (up !== MGR && hash(x, y, 971) > 0.3) P.px(x, y, MK.GR[hash(x, y, 972) > 0.5 ? 5 : 4]);
    } else if (at(x, y - 1) === MGR) P.darken(x, y, 1, 1, 0.78);
    else if (m === MS && at(x, y - 1) === MG && hash(x, y, 973) > 0.5) P.darken(x, y, 1, 1, 0.92);
  }
  // stenar i gruset (ljus uppe till vänster, skugga nere till höger), färre på stigen och plattorna
  for (let k = 0; k < Math.round(W * 0.9); k++) {
    const x = x0 + 3 + Math.floor(hash(k, 1, 980) * (W - 6)), y = y0 + 6 + Math.floor(hash(k, 2, 980) * (H - 8));
    const m = at(x, y);
    if (m === MP || m === MV || (m === MS && hash(k, 3, 980) > 0.3) || (m === MGR && hash(k, 3, 980) > 0.15)) continue;
    const big = hash(k, 4, 980) > 0.8, b = STEN[1 + Math.floor(hash(k, 5, 980) * 3)];
    P.px(x, y, mix(b, 0xfff8ec, 0.25)); P.px(x + 1, y, b);
    if (big) { P.px(x - 1, y + 1, b); P.px(x, y + 1, mul(b, 0.82)); P.px(x + 1, y + 1, mul(b, 0.7)); P.darken(x + 2, y + 1, 1, 1, 0.8); P.darken(x - 1, y + 2, 3, 1, 0.82); }
    else P.darken(x, y + 1, 2, 1, 0.82);
  }
  // tuvor och maskrosor: tätast vid kanterna, plattfogarna och stängslet
  const tuva = (x, y, s, stor) => {
    P.px(x, y, MK.WEED[0]); P.px(x, y - 1, MK.WEED[1]);
    if (hash(x, y, s) > 0.4) P.px(x - 1, y - 1, MK.WEED[2]);
    if (hash(x, y, s + 1) > 0.5) P.px(x + 1, y - 2, MK.WEED[2]);
    if (stor) { P.px(x - 1, y - 2, MK.WEED[1]); P.px(x, y - 3, MK.WEED[3]); P.px(x + 1, y - 1, MK.WEED[2]); P.px(x + 2, y - 2, MK.WEED[1]); P.px(x - 2, y - 1, MK.WEED[2]); }
    if (hash(x, y, s + 2) > 0.82) P.px(x, y - (stor ? 4 : 2), 0xf2d23a);
    P.darken(x + 1, y + 1, 2, 1, 0.84);
  };
  for (let k = 0; k < Math.round(W * 0.5); k++) {
    const x = x0 + 3 + Math.floor(hash(k, 1, 990) * (W - 6)), y = y0 + 6 + Math.floor(hash(k, 2, 990) * (H - 8));
    const m = at(x, y), kant = at(x, y - 3) !== m || at(x + 4, y) !== m || at(x - 4, y) !== m;
    if (m === MV || (m === MP && !kant) || (!kant && hash(k, 3, 990) > 0.4)) continue;
    tuva(x, y, 991 + k, hash(k, 4, 990) > 0.6);
  }
  for (let x = x0 + 2; x < FW - 2; x += 5 + Math.floor(hash(x, 1, 992) * 6)) tuva(x, y0 + 4 + Math.floor(hash(x, 2, 992) * 3), 993, hash(x, 3, 992) > 0.5);
  return at;
}

// ================= sakerna på gården (bilder i dagsljus, konturerade) =================
const gasolBild = () => bild('hg-gasol', 18, 26, 6, 21, (Q) => {
  // P11-flaskan: rundade axlar, krage med handtag, ventilen, fotringen
  for (let y = -16; y <= -1; y++) for (let x = 0; x < 11; x++) {
    const axel = y < -13 ? (y === -16 ? 2 : 1) : 0;
    if (x < axel || x > 10 - axel) continue;
    let v = 0.78 - (x / 10) * 0.6 + (x === 1 ? 0.16 : 0) + (y === -16 ? 0.12 : 0) - (y === -9 ? 0.1 : 0);
    Q.px(x, y, tone(GASOL, v, x, y));
  }
  Q.hl(1, -9, 9, GASOL[1]);                                         // svetsfogen
  for (let x = 1; x < 10; x++) Q.px(x, 0, tone(STAL, 0.5 - x * 0.04, x, 0));   // fotringen
  Q.rect(2, -20, 7, 4, STAL[2]); Q.hl(2, -20, 7, STAL[4]); Q.vl(2, -19, 3, STAL[3]); Q.vl(8, -19, 3, STAL[0]); Q.rect(4, -19, 3, 2, 0x1a1a1e);   // kragen
  Q.rect(5, -22, 2, 3, STAL[3]); Q.px(6, -22, STAL[1]); Q.px(4, -21, 0x2a2a2e);   // ventilen
  Q.rect(3, -12, 4, 3, 0xf4f1ea); Q.px(4, -11, 0xd84a3a); Q.px(5, -11, 0xd84a3a);   // varningsetiketten
}, kc(GASOL));
const pantBild = () => bild('hg-pant', 18, 18, 7, 13, (Q) => {
  // en genomskinlig pantpåse med burkar
  for (let y = -11; y <= 0; y++) for (let x = 0; x < 13; x++) {
    const ins = y < -8 ? (-8 - y) : 0;
    if (x < ins || x > 12 - ins + (y < -9 ? 1 : 0)) continue;
    Q.px(x, y, tone(PANT, 0.8 - x * 0.04 - (y + 11) * 0.02, x, y));
  }
  for (const [cx, cy, c] of [[2, -3, 0x2a6ad8], [5, -2, 0xd8343c], [8, -3, 0xc8ccd0], [10, -2, 0x3aa04a], [4, -6, 0xc8ccd0], [7, -6, 0xffc830], [6, -9, 0x2a6ad8]]) {
    Q.rect(cx, cy, 2, 2, c); Q.px(cx, cy, mix(c, 0xffffff, 0.45));
  }
  Q.px(6, -12, PANT[0]); Q.px(7, -13, PANT[1]); Q.px(5, -13, PANT[1]);   // knuten
}, [mix(KONTUR, 0x8a9094, 0.4), 0x8a9094]);
// tvättlinans stolpe: galvat T med lina i båda armarna
const linStolpeBild = () => bild('hg-linstolpe', 22, 52, 10, 46, (Q) => {
  for (let y = -42; y <= 0; y++) { Q.px(0, y, STAL[4]); Q.px(1, y, STAL[2]); }
  for (let x = -8; x <= 9; x++) { Q.px(x, -43, STAL[4]); Q.px(x, -42, STAL[2]); }
  Q.px(-8, -41, STAL[1]); Q.px(9, -41, STAL[1]);
  Q.rect(-1, -1, 4, 2, STEN[2]); Q.hl(-1, -1, 4, STEN[3]);   // gjutfoten
}, kc(STAL));
// tvättkorgen i plast med tvätt i
const korgBild = () => bild('hg-korg', 24, 16, 10, 11, (Q) => {
  for (let y = -7; y <= 0; y++) { const ins = y > -2 ? 1 : 0; for (let x = ins; x < 19 - ins; x++) { let v = 0.72 - (x / 18) * 0.4 - (y + 7) * 0.02 + (y === -7 ? 0.2 : 0); if (y > -6 && y < -1 && x % 3 === 1) v -= 0.35; Q.px(x, y, tone(KORG, v, x, y)); } }
  for (let x = 2; x < 17; x++) Q.px(x, -8, [0xf0ece4, 0xf0ece4, 0xe8443a, 0x3a7bd5, 0xf0ece4, 0xffd23f][Math.floor(x / 3) % 6]);
  Q.px(4, -9, 0xf0ece4); Q.px(5, -9, 0xe0dcd4); Q.px(11, -9, 0x3a7bd5); Q.px(12, -9, 0x2a5aa6);
}, kc(KORG));
// klotgrillen: lock och skål i emalj med blank fläck, handtag i trä, tre ben, askfat och hjul
const grillBild = () => bild('hg-grill', 30, 34, 14, 28, (Q) => {
  const cy = -17;
  for (let y = -26; y <= -11; y++) for (let x = -10; x <= 10; x++) {
    const e = (x / 10.5) ** 2 + ((y - cy) / 8) ** 2;
    if (e > 1) continue;
    let v = 0.6 - (x / 10) * 0.25 - ((y - cy) / 8) * 0.3;
    if (e > 0.78) v -= 0.18;
    if (y === cy) v = 0.05;                                     // springan mellan lock och skål
    if (y === cy + 1) v += 0.15;
    Q.px(x, y, tone(GRILL, v, x, y));
  }
  for (const [x, y] of [[-6, -23], [-5, -23], [-7, -22], [-6, -22], [-4, -24]]) Q.px(x, y, GRILL[5]);   // blank fläck
  Q.px(-6, -13, GRILL[4]); Q.px(-5, -12, GRILL[4]);
  Q.rect(-2, -28, 5, 2, TRA[3]); Q.hl(-2, -28, 5, TRA[4]); Q.px(-1, -26, GRILL[3]); Q.px(1, -26, GRILL[3]);   // handtaget
  for (const vx of [-4, 0, 4]) Q.px(vx, -21, GRILL[1]);                                                        // ventilerna
  Q.rect(10, -17, 3, 2, TRA[3]); Q.px(10, -17, TRA[4]);                                                       // sidohandtaget
  // benen, askfatet och hjulen
  Q.line(-6, -10, -9, 0, STAL[3]); Q.line(-5, -10, -8, 0, STAL[1]);
  Q.line(6, -10, 8, -1, STAL[2]); Q.line(7, -10, 9, -1, STAL[0]);
  Q.vl(0, -10, 9, STAL[2]); Q.vl(1, -10, 9, STAL[0]);
  Q.hl(-6, -5, 13, STAL[3]); Q.hl(-5, -4, 11, STAL[1]);
  for (let j = -2; j <= 1; j++) for (let i = -2; i <= 1; i++) if (i * i + j * j <= 3) Q.px(9 + i, -1 + j, i + j < 0 ? JARN[3] : JARN[1]);
}, kc(GRILL));
// campingstolen: aluminiumram, randig duk, armstöd, sedd snett framifrån
const stolBild = () => bild('hg-stol', 26, 34, 11, 28, (Q) => {
  // ryggen
  for (let y = -25; y <= -12; y++) for (let x = -6; x <= 6; x++) {
    const rand = Math.floor((x + 6) / 3) & 1;
    let v = 0.7 - (x / 6) * 0.2 - (y + 25) * 0.015 + (y === -25 ? 0.2 : 0);
    Q.px(x, y, rand ? tone(VIT, 0.72 + v * 0.25, x, y) : tone(DUK, v, x, y));
  }
  Q.vl(-7, -26, 17, STAL[4]); Q.vl(7, -26, 17, STAL[1]); Q.hl(-7, -26, 15, STAL[3]);
  // sitsen (djupare skugga under ryggen) och armstöden
  for (let y = -11; y <= -8; y++) for (let x = -7; x <= 7; x++) {
    const rand = Math.floor((x + 7) / 3) & 1, v = 0.5 - (x / 7) * 0.15 - (y === -11 ? 0.22 : 0);
    Q.px(x, y, rand ? tone(VIT, 0.6 + v * 0.3, x, y) : tone(DUK, v, x, y));
  }
  Q.hl(-9, -14, 4, STAL[4]); Q.hl(6, -14, 4, STAL[2]); Q.px(-9, -13, STAL[2]); Q.px(9, -13, STAL[0]);
  // X-benen
  Q.line(-8, -8, -4, 0, STAL[3]); Q.line(-4, -8, -8, 0, STAL[2]);
  Q.line(8, -8, 4, 0, STAL[1]); Q.line(4, -8, 8, 0, STAL[2]);
  Q.hl(-9, 0, 3, STAL[1]); Q.hl(7, 0, 3, STAL[0]);
  // en kopp i mugghållaren
  Q.rect(8, -17, 3, 3, 0xe8e2d4); Q.px(8, -17, 0xfff8ec); Q.px(11, -16, 0xc8c0b0);
}, kc(STAL));
// ölbacken upp och ner, används som bord: en kaffekopp och en tidning på
const backBild = () => bild('hg-back', 24, 20, 10, 15, (Q) => {
  for (let y = -10; y <= 0; y++) for (let x = 0; x < 17; x++) {
    let v = 0.66 - (x / 16) * 0.35 + (y === -10 ? 0.25 : 0) - (y === 0 ? 0.2 : 0);
    if (y > -8 && y < -2 && (x % 4 === 2 || x % 4 === 3)) v -= 0.3;   // greppen/hålen
    Q.px(x, y, tone(BACK, v, x, y));
  }
  Q.rect(3, -12, 8, 2, 0xf0ece0); Q.hl(3, -12, 8, 0xfff8ec); Q.px(5, -12, 0x8a8478); Q.px(7, -12, 0x8a8478); Q.px(4, -11, 0xd8343c);   // tidningen
  Q.rect(12, -13, 3, 3, 0xd84a3a); Q.px(12, -13, 0xf07a6a); Q.px(15, -12, 0xa83a2a);   // koppen
}, kc(BACK));
// cykeln lutad mot stängslet
const cykelBild = () => bild('hg-cykel', 32, 22, 14, 16, (Q) => {
  const hjul = (cx) => { for (let j = -6; j <= 6; j++) for (let i = -6; i <= 6; i++) { const d = Math.hypot(i, j); if (d > 6.4 || d < 4.5) continue; Q.px(cx + i, -6 + j, d > 5.6 ? DACK[1] : STAL[i + j < 0 ? 3 : 1]); } Q.px(cx, -6, STAL[3]); Q.line(cx - 3, -9, cx + 3, -3, STAL[2]); Q.line(cx - 3, -3, cx + 3, -9, STAL[1]); };
  hjul(-7); hjul(9);
  Q.line(-7, -6, 0, -6, CYKEL[1]); Q.line(0, -6, -3, -13, CYKEL[2]); Q.line(-3, -13, 7, -13, CYKEL[3]); Q.line(7, -13, 0, -6, CYKEL[2]); Q.line(7, -13, 9, -6, CYKEL[1]);
  Q.line(-7, -6, -3, -13, CYKEL[1]);
  Q.rect(-6, -15, 5, 2, 0x2a2a2e); Q.hl(-6, -15, 5, 0x4a4a50);   // sadeln
  Q.vl(7, -16, 3, STAL[2]); Q.hl(5, -16, 5, 0x2a2a2e); Q.px(9, -16, 0x4a4a50);   // styret
  Q.rect(7, -11, 4, 2, STAL[3]); Q.hl(9, -13, 4, 0x4a3a2a);   // pakethållaren (bak åt höger) och korgen
}, kc(CYKEL));
// däcket med blommor: däcksidan med mönster, slitbanans ovansida, jorden och blommorna
const dackBild = () => bild('hg-dack', 34, 24, 15, 16, (Q) => {
  for (let y = -9; y <= 0; y++) for (let x = -13; x <= 13; x++) {
    const e = (x / 13.5) ** 2 + ((y + 5) / 5.4) ** 2;
    if (e > 1) continue;
    const inre = (x / 8.5) ** 2 + ((y + 6) / 3) ** 2;
    if (inre < 1) { Q.px(x, y, tone(JORD, 0.55 - (y + 9) * 0.04 + (hash(x, y, 7) - 0.5) * 0.2, x, y)); continue; }
    let v = y < -5 ? 0.75 - (x / 13) * 0.2 : 0.32 - (x / 13) * 0.15;
    if (inre < 1.35) v -= 0.25;
    if (y >= -5 && (x + 20) % 3 === 0) v -= 0.12;                    // mönstret i däcksidan
    Q.px(x, y, tone(DACK, v, x, y));
  }
  // blommorna: blad och kronor i flera färger
  for (const [x, y, c, h] of [[-6, -7, 0xd9433b, 4], [-3, -8, 0xf0c020, 6], [0, -7, 0xf28bb3, 5], [3, -8, 0xfff8ec, 4], [6, -7, 0xd9433b, 5], [-1, -9, 0x8a5ad8, 7]]) {
    for (let j = 1; j < h; j++) Q.px(x, y - j, BLAD[3]);
    Q.px(x - 1, y - 2, BLAD[4]); Q.px(x + 1, y - 3, BLAD[3]);
    Q.px(x, y - h, c); Q.px(x - 1, y - h, mix(c, 0xffffff, 0.3)); Q.px(x + 1, y - h, mul(c, 0.75)); Q.px(x, y - h - 1, mix(c, 0xffffff, 0.2));
    Q.px(x, y - h + 0, c === 0xf0c020 ? 0xa86a10 : 0xffe060);
  }
}, kc(DACK));
// två gamla däck på varandra
const dackHogBild = () => bild('hg-dackhog', 30, 24, 13, 18, (Q) => {
  for (const oy of [0, -6]) for (let y = -8; y <= 0; y++) for (let x = -12; x <= 12; x++) {
    const e = (x / 12.5) ** 2 + ((y + 4) / 4.6) ** 2, inre = (x / 6.5) ** 2 + ((y + 5) / 2.2) ** 2;
    if (e > 1) continue;
    if (oy === 0 && y < -4) continue;                                  // det undre däckets ovansida syns inte
    let v = y < -4 ? 0.95 - (x / 12) * 0.25 - (e > 0.8 ? 0.25 : 0) : 0.42 - (x / 12) * 0.2 - (y === 0 ? 0.2 : 0);
    if (y < -4 && inre < 1) v = 0.02;
    else if (y < -4 && inre < 1.5) v = 0.3;
    if (y >= -4 && (x + 20) % 3 === 0) v -= 0.14;                    // mönstret i däcksidan
    Q.px(x, y + oy, tone(DACK, v, x, y + oy));
  }
  Q.px(-4, -11, 0x3a7ab0); Q.px(-3, -11, 0x3a7ab0); Q.px(-3, -12, 0x8ac0e8);   // regnvatten i det översta
}, kc(DACK));
// en övergiven kundvagn: trådkorg i två toner, röd plasthandtag, barnsits, hjul
const vagnBild = () => bild('hg-vagn', 30, 26, 12, 20, (Q) => {
  for (let y = -16; y <= -7; y++) {
    const x0 = -9 + Math.round((y + 16) * 0.25), x1 = 9;
    for (let x = x0; x <= x1; x++) {
      const kant = y === -16 || y === -7 || x === x0 || x === x1;
      if (kant) Q.px(x, y, y === -16 ? STAL[4] : x === x1 ? STAL[1] : STAL[3]);
      else if ((x + y) % 3 === 0 || x % 3 === 0) Q.px(x, y, STAL[2], 0.8);
    }
  }
  Q.hl(-10, -18, 3, CYKEL[3]); Q.hl(-10, -17, 3, CYKEL[1]); Q.px(-9, -16, STAL[3]);          // handtaget
  Q.rect(-6, -15, 5, 2, CYKEL[2]); Q.hl(-6, -15, 5, CYKEL[3]);                                 // barnsitsens lucka
  Q.hl(-6, -6, 15, STAL[3]); Q.hl(-6, -5, 15, STAL[1]);                                        // underredet
  for (const [x, y] of [[-5, -3], [7, -3], [-3, -1], [9, -1]]) { Q.rect(x, y, 2, 2, DACK[1]); Q.px(x, y, DACK[4]); Q.vl(x + 1, y - 2, 2, STAL[2]); }
  Q.px(2, -9, 0xf0c830); Q.px(3, -9, 0xf0c830); Q.px(4, -8, 0xd84a3a); Q.px(-2, -8, 0x2a6ad8);  // skräp i korgen
}, kc(STAL));
// stödbenet: galvad vev-domkraft på ett betongblock
const stodBild = () => bild('hg-stod', 20, 22, 2, 16, (Q) => {
  // armen ut från vagnens ram, vevröret ner, fotplattan på ett betongblock
  Q.hl(0, -15, 8, STAL[4]); Q.hl(0, -14, 8, STAL[1]);
  Q.line(1, -13, 5, -9, STAL[2]);
  for (let y = -15; y <= -4; y++) { Q.px(6, y, STAL[3]); Q.px(7, y, STAL[1]); }
  Q.rect(5, -11, 4, 2, STAL[2]); Q.hl(5, -11, 4, STAL[4]); Q.px(9, -11, STAL[3]); Q.px(10, -12, STAL[4]);   // veven
  Q.hl(3, -3, 8, STAL[4]); Q.hl(3, -2, 8, STAL[1]);
  for (let y = -1; y <= 1; y++) for (let x = 2; x < 13; x++) Q.px(x, y, tone(STEN, 0.8 - (x - 2) * 0.04 - (y + 1) * 0.2, x, y));
}, kc(STAL));
// klädesplaggen på linan (y = linan)
const PLAGG = {
  handduk: () => bild('hg-handduk', 16, 20, 1, 1, (Q) => { for (let j = 0; j < 14; j++) for (let i = 0; i < 11; i++) { const rand = (j >> 2) & 1; let c = rand ? tone([0x8e2420, 0xb83430, 0xd9433b, 0xf0705e], 0.7 - i * 0.04 - (j === 13 ? 0.3 : 0) + (i === 0 ? 0.15 : 0), i, j) : tone(VIT, 0.86 - i * 0.03 - (j === 13 ? 0.3 : 0), i, j); if (i === 7 && j > 1) c = mul(c, 0.86); Q.px(i, j, c); } }, [mix(KONTUR, 0x8e2420, 0.4), 0x8e2420]),
  troja: () => bild('hg-troja', 18, 16, 1, 1, (Q) => {
    const rows = ['..XXXXXXXXX..', 'XXXXXXXXXXXXX', 'XXXXXXXXXXXXX', 'XX.XXXXXXXX.X', '...XXXXXXXX..', '...XXXXXXXX..', '...XXXXXXXX..', '...XXXXXXXX..', '...XXXXXXXX..', '...XXXXXXXX..'];
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === 'X') Q.px(i, j, tone(DUK, 0.78 - i * 0.04 - j * 0.02 + (j === 0 ? 0.15 : 0), i, j)); }));
    Q.hl(5, 0, 3, DUK[0]); Q.px(6, 1, DUK[0]);
    Q.rect(6, 4, 3, 3, 0xffd23f); Q.px(6, 4, 0xfff0a0);   // tryck på bröstet
  }, [mix(KONTUR, DUK[0], 0.4), DUK[0]]),
  lakan: () => bild('hg-lakan', 22, 22, 1, 1, (Q) => { for (let j = 0; j < 17; j++) for (let i = 0; i < 17; i++) { let c = tone([0xa8b4c4, 0xc8d2de, 0xe4eaf0, 0xf6f8fa], 0.86 - i * 0.025 - (j > 14 ? 0.3 : 0), i, j); if ((i + j * 2) % 9 === 0) c = 0x8ab0e0; if (i === 6 || i === 12) c = mul(c, 0.92); Q.px(i, j, c); } }, [mix(KONTUR, 0x8a96a6, 0.4), 0x8a96a6]),
  strumpa: (c) => bild('hg-strumpa' + c, 8, 12, 1, 1, (Q) => { const C = [mul(c, 0.6), mul(c, 0.8), c, mix(c, 0xffffff, 0.35)]; for (let j = 0; j < 6; j++) { Q.px(0, j, C[3]); Q.px(1, j, C[2]); } Q.px(1, 6, C[1]); Q.px(2, 6, C[1]); Q.px(2, 7, C[0]); Q.px(1, 7, C[1]); }, [mix(KONTUR, mul(c, 0.5), 0.4), mul(c, 0.5)]),
};

// stadens träd och gatlykta, utlästa till pixlar
const tradBild = (kind) => canvasBild('hg-trad-' + kind, 90, 110, 45, 104, (g, x, y) => propKit().tree(g, kind, x, y));
const lyktBild = () => canvasBild('hg-lykta', 34, 76, 17, 70, (g, x, y) => propKit().lamp(g, x, y, -1));

// ================= nedtoningen till kväll =================
// allt som redan är målat tonas mot mörkblått (en kanal i taget, så att färgerna finns kvar)
function kvall(P, x0, y0, x1, y1) {
  const d = P.d;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * P.w + x) * 4;
    if (!d[i + 3]) continue;
    d[i] = d[i] * 0.34 + 6; d[i + 1] = d[i + 1] * 0.38 + 9; d[i + 2] = d[i + 2] * 0.5 + 28;
  }
}
// natriumljus: varm ljuspöl, kvantiserad i tre ringar med dithrade kanter
function ljuspol(P, cx, cy, rx, ry, k, [bx0, by0, bx1, by1]) {
  const d = P.d;
  for (let y = Math.max(by0, Math.floor(cy - ry)); y <= Math.min(by1 - 1, cy + ry); y++) for (let x = Math.max(bx0, Math.floor(cx - rx)); x <= Math.min(bx1 - 1, cx + rx); x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t >= 1) continue;
    const q = clamp(Math.round((1 - t) * 3 + bayer(x, y) - 0.5), 0, 3) / 3;
    if (q <= 0) continue;
    const i = (y * P.w + x) * 4, f = k * q;
    d[i] = Math.min(255, d[i] * (1 + 1.9 * f) + 30 * f); d[i + 1] = Math.min(255, d[i + 1] * (1 + 1.05 * f) + 12 * f); d[i + 2] = d[i + 2] * (1 - 0.25 * f);
  }
}
// tända fönster målas direkt i sina kvällsfärger och minns pixel för pixel: det som sedan täcks av träd, stängsel
// eller lyktan släcks inte av nedtoningen, resten sätts tillbaka efter den.
// sort: 0 varmt, 1 tv-blått, 2 trapphusets lysrör, 3 litet ljus långt bort
function tand(P, lit, x, y, w, h, sort, r = 0.5) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let c = sort === 3 ? 0xe8b868 : sort === 1 ? (j < h / 2 ? 0x9ac4ff : 0x5a86d8) : sort === 2 ? (j === 0 ? 0xfff4d0 : 0xe8d8a8) : (j < h * 0.4 ? 0xffe2a0 : j < h * 0.8 ? 0xf4b866 : 0xd89448);
    if (sort === 0 && r > 0.75 && i === 0) c = 0xc8603a;   // gardinen
    P.px(x + i, y + j, c);
    lit.push(x + i, y + j, c);
  }
}
const synligaLjus = (P, lit) => { const out = []; for (let k = 0; k < lit.length; k += 3) if (P.get(lit[k], lit[k + 1]) === lit[k + 2] && P.d[(lit[k + 1] * P.w + lit[k]) * 4 + 3] === 255) out.push(lit[k], lit[k + 1], lit[k + 2]); return out; };
const tandIgen = (P, lit) => { for (let k = 0; k < lit.length; k += 3) P.px(lit[k], lit[k + 1], lit[k + 2]); };

// ================= gården =================
// x0 = gavelns innerkant (rummets partition). Gården är 200 px bred bakom husvagnen och 260 bakom toan:
// sakerna till vänster hänger ihop med gaveln (x0), lyktan, däcket och pölen med högerkanten.
export function paintHemGard(P, x0, night) {
  const W = FW - x0, Y0 = 5, HB = 94, FT = 84, FB = 106;
  const L = (u) => x0 + u, R = (v) => FW - v;
  const cl = P.cl;
  P.clip(x0, Y0, FW, FH);
  P.erase(x0, Y0, W, FH - Y0);
  const lit = [];
  const o = { natt: !!night, lit };
  // långt bort: hus i diset
  disHus(P, x0, FW, HB, 1201, o);
  // det gula lamellhuset till höger (längre bort) och det stora skivhuset till vänster
  skivhus(P, R(100), 46, 84, HB, { ...o, pal: OCK, bal: BALK[0], seed: 1211, fh: 9, bay: 12, gavel: 5, stair: 3, takhus: 20, balOff: 1 });
  skivhus(P, L(4), 26, 96, HB + 1, { ...o, pal: BET, bal: BALK[W > 230 ? 2 : 1], seed: 1221, fh: 10, bay: 12, gavel: 6, stair: 5, takhus: 14, galler: true });
  if (W > 230) skivhus(P, L(130), 58, 48, HB, { ...o, pal: BET, bal: BALK[1], seed: 1231, fh: 9, bay: 12, gavel: 4, stair: 1 });
  // gräset och gångvägen framför husen
  for (let y = HB - 1; y < FB + 2; y++) for (let x = x0; x < FW; x++) {
    if (y >= 98 && y <= 100) P.px(x, y, ASF[y === 98 ? 3 : y === 100 ? 0 : 1 + (hash(x >> 2, y, 1241) > 0.7 ? 1 : 0)]);
    else P.px(x, y, MK.grassPx(x + 400, y + 120, y < 98 ? 0.05 : -0.02, 0));
  }
  // buskar längs husfoten och träden
  for (let x = L(2); x < FW - 4; x += 9 + Math.floor(hash(x, 1, 1251) * 8)) {
    const rx = 5 + Math.floor(hash(x, 2, 1251) * 3), ry = 3;
    for (let y = -2 * ry; y <= 0; y++) for (let i = -rx; i <= rx; i++) {
      const dd = Math.hypot(i / rx, (y + ry) / ry) + (hash((x + i) >> 1, y >> 1, 1252) - 0.5) * 0.3;
      if (dd >= 1) continue;
      P.px(x + i, HB + 2 + y, tone(BLAD, 0.6 - (i / rx) * 0.22 - ((y + ry) / ry) * 0.3, x + i, y));
    }
  }
  lagg(P, tradBild('bjork'), L(112), 101);
  if (W > 230) lagg(P, tradBild('lind'), R(38), 102);
  // marken på gården
  const plattor = [L(34), 174, L(34 + 16 * 6), 206];
  const pol = [R(54), 166, 9, 3];
  const at = mark(P, x0, FB, plattor,
    [[x0, 158], [L(20), 162], [L(34), 176], [L(60), 158], [L(96), 152]],
    [[R(30), 206, 30, 12, 1261], [L(6), 212, 22, 8, 1262], [L(62), 148, 7, 3, 1263], [L(130), 148, 7, 3, 1264]].filter(([cx]) => cx < FW + 20), pol);
  void at;
  // stängslet med stolpar, maskor och skugga
  stangsel(P, x0, FW, FT, FB, 1271);
  // sakerna, bakifrån och fram
  const S = [];
  S.push([108, () => { markskugga(P, R(60), 109, 13, 2.2, 0.3); lagg(P, cykelBild(), R(64), 108); }]);
  S.push([112, () => { markskugga(P, R(30) + 2, 113, 5, 1.6, 0.34); lagg(P, lyktBild(), R(30), 112); }]);
  if (W > 230) S.push([130, () => { markskugga(P, L(178), 131, 14, 3, 0.32); lagg(P, dackHogBild(), L(176), 130); }]);
  S.push([146, () => { markskugga(P, L(30), 147, 8, 2, 0.3); lagg(P, pantBild(), L(30), 146); }]);
  S.push([148, () => {
    // tvättlinan: två T-stolpar, två linor som hänger, tvätten med klädnypor
    const p1 = L(62), p2 = L(130), py = 148;
    for (const px of [p1, p2]) { markskugga(P, px + 2, py + 1, 5, 1.6, 0.3); lagg(P, linStolpeBild(), px, py); }
    const lina = (a, b, off) => { const out = []; for (let x = a; x <= b; x++) { const t = (x - a) / (b - a); out.push([x, Math.round(py - 41 + off + Math.sin(t * Math.PI) * 4)]); } return out; };
    const l1 = lina(p1 - 7, p2 - 7, 0), l2 = lina(p1 + 8, p2 + 8, 0);
    for (const [x, y] of l2) P.px(x, y, VIT[2]);
    for (const [x, y] of l1) { P.px(x, y, VIT[4]); P.px(x, y + 1, VIT[1], 0.5); }
    const yAt = (l, x) => l.find((q) => q[0] === x)?.[1] ?? py - 40;
    const haeng = (Q, l, x) => { const y = yAt(l, x) + 1; lagg(P, Q, x, y); P.px(x + 1, y - 1, 0xffd23f); P.px(x + Q.w - 5, y - 1, 0x3aa04a); };
    haeng(PLAGG.lakan(), l2, p1 + 18);
    haeng(PLAGG.handduk(), l1, p1 + 4);
    haeng(PLAGG.troja(), l1, p1 + 22);
    haeng(PLAGG.strumpa(0xf0c020), l1, p1 + 40); haeng(PLAGG.strumpa(0xf0c020), l1, p1 + 44);
    haeng(PLAGG.strumpa(0xd9433b), l1, p1 + 50);
  }]);
  S.push([150, () => {
    markskugga(P, L(17), 151, 8, 2.2, 0.34); lagg(P, gasolBild(), L(14), 150);
    // slangen in till vagnen
    for (let i = 0; i <= 12; i++) P.px(L(19) - i, Math.round(129 + Math.sin(i / 12 * Math.PI) * 4 - i * 0.6), 0x26221e);
  }]);
  S.push([150.5, () => { markskugga(P, R(42), 151, 13, 2.4, 0.3); lagg(P, vagnBild(), R(44), 150); }]);
  S.push([158, () => { markskugga(P, L(100), 159, 11, 2.2, 0.3); lagg(P, korgBild(), L(100), 158); }]);
  S.push([176, () => lagg(P, stodBild(), x0, 176)]);
  S.push([188, () => { markskugga(P, L(58), 189, 12, 2.6, 0.36); lagg(P, grillBild(), L(56), 188); }]);
  S.push([192, () => { markskugga(P, L(98), 193, 11, 2.6, 0.34); lagg(P, stolBild(), L(96), 192); for (const [dx, dy] of [[-6, 4], [-3, 6], [8, 5]]) { P.px(L(96) + dx, 192 + dy, 0xf0ece0); P.px(L(96) + dx + 1, 192 + dy, 0xd8a060); } }]);
  S.push([194, () => { markskugga(P, L(122), 195, 10, 2.2, 0.32); lagg(P, backBild(), L(118), 194); }]);
  S.push([204, () => { markskugga(P, R(28), 205, 15, 3, 0.34); lagg(P, dackBild(), R(30), 204); }]);
  S.push([212, () => lagg(P, stodBild(), x0, 212)]);
  S.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
  // rostranden nere på gaveln (vagnens plåt)
  for (let i = 0; i < 9; i++) P.px(x0 + (hash(i >> 2, 3, 1281) > 0.7 ? 1 : 0), 108 + i, ROST[Math.max(0, 3 - (i >> 1))], 0.7 * (1 - i / 10));

  // kvällen: tona ner, lägg himlen under, tänd fönster, lykta och grill
  const ljus = night ? synligaLjus(P, lit) : null;
  if (night) kvall(P, x0, Y0, FW, FH);
  const M = night ? null : molnMask(x0, FW, 10, 44);
  const d = P.d;
  for (let y = Y0; y < FH; y++) for (let x = x0; x < FW; x++) {
    const i = (y * P.w + x) * 4, a = d[i + 3] / 255;
    if (a >= 1) continue;
    const s = (M && y < 50 ? molnPx(M, x, y) : null) ?? himmel(x, y, Y0, HB, !!night);
    const sr = (s >> 16) & 255, sg = (s >> 8) & 255, sb = s & 255;
    d[i] = d[i] * a + sr * (1 - a); d[i + 1] = d[i + 1] * a + sg * (1 - a); d[i + 2] = d[i + 2] * a + sb * (1 - a); d[i + 3] = 255;
  }
  if (night) {
    // månen
    const mx = R(40), my = 20;
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { if (i * i + j * j > 18) continue; const skugg = (i + 2) * (i + 2) + (j + 1) * (j + 1) <= 12; if (!skugg) P.px(mx + i, my + j, i + j < -1 ? 0xfff8e0 : 0xe8dcb0); }
    tandIgen(P, ljus);
    // natriumlyktan: tänt glas, skenet runt huvudet och ljuspölen på gruset
    const hx = R(30) - 8, hy = 112 - 59, B = [x0, Y0, FW, FH];
    ljuspol(P, hx, 100, 34, 30, 0.45, B);          // stängslet, trädet och cykeln närmast lyktan
    ljuspol(P, hx, 126, 56, 22, 0.8, B);
    ljuspol(P, hx, 124, 28, 10, 0.55, B);
    // ljuskäglan ner från huvudet (dithrad, svag)
    for (let y = hy + 2; y < 124; y++) { const w = 3 + (y - hy) * 0.55; for (let x = Math.round(hx - w); x <= hx + w; x++) if (bayer(x, y) < 0.5 - Math.abs(x - hx) / w * 0.4) P.px(x, y, 0xffb060, 0.1); }
    P.ell(hx, hy + 2, 16, 11, 0xffa040, 0.38, 4);
    P.hl(hx - 3, hy, 7, 0xfff0c0); P.hl(hx - 2, hy, 5, 0xffffff); P.hl(hx - 4, hy + 1, 9, 0xffc060, 0.7);
    // glöden i grillen: springan mellan lock och skål och ventilerna
    const gx = L(56), gy = 188 - 17;
    for (let x = gx - 8; x <= gx + 8; x++) if (hash(x, 1, 1291) > 0.35) P.px(x, gy, hash(x, 2, 1291) > 0.6 ? 0xffc040 : 0xe8602a);
    P.ell(gx, gy, 10, 4, 0xff7a30, 0.22, 3);
  }
  P.clip(...(cl || []));
}

// ================= utsikten genom husvagnens fönster =================
// Samma förort i liten skala: himlen, ett skivhus och lamellhuset med fönsterrader och balkonger, lyktan,
// nätstängslet och gruset med däcket. P.clip är glaset (x0..x1 × y0..y1); allt målas i dagsljus, tonas ner på
// kvällen och får himlen under sig – som gården.
export function paintTomtUtsikt(P, x0, x1, y0, y1, night) {
  const H = y1 - y0, hz = y0 + Math.round(H * 0.62);
  const lit = [];
  P.erase(x0, y0, x1 - x0, y1 - y0);
  // betong med fönsterrader (3×2-fönster) och balkongfronter
  const hus = (hx, top, w, pal, bal, s) => {
    for (let y = top; y < hz; y++) for (let x = hx; x < hx + w; x++) {
      const ly = y - top, lx = x - hx;
      let c = pal[lx === 0 ? 4 : lx >= w - 2 ? 1 : 3];
      if (ly === 0) c = STAL[4];
      else if (ly % 4 === 2 && lx % 4 !== 3 && lx > 0 && lx < w - 2) {
        c = GLAS[2];
        if (night && hash(lx >> 2, ly, s) > 0.45) { tand(P, lit, x, y, 1, 1, 0); continue; }
      } else if (ly % 4 === 3 && bal && (lx >> 2) % 3 !== 2 && lx > 0 && lx < w - 2) c = bal[2];
      P.px(x, y, c);
    }
  };
  hus(x0 + 18, hz - 9, 22, OCK, BALK[0], 1301);
  hus(x0 - 6, hz - 13, 26, BET, BALK[1], 1302);
  for (let y = hz - 1; y <= hz; y++) for (let x = x0; x < x1; x++) P.px(x, y, MK.grassPx(x + 400, y + 120, 0, 0));
  // gruset med stenar och tuvor
  for (let y = hz + 1; y < y1; y++) for (let x = x0; x < x1; x++) {
    let c = MK.rampPx(x, y, GRUS, 961, 0.02, 0.32);
    if (hash(x, y, 1311) > 0.94) c = STEN[3];
    else if (hash(x, y - 1, 1311) > 0.94) c = mul(c, 0.8);
    if (hash(x >> 1, y, 1312) > 0.93) c = MK.WEED[1 + ((x + y) & 1)];
    P.px(x, y, c);
  }
  // lyktan
  const lx = x1 - 9;
  for (let y = hz - 16; y < hz + 3; y++) { P.px(lx, y, STAL[3]); P.px(lx + 1, y, STAL[1]); }
  P.hl(lx - 4, hz - 17, 6, STAL[4]); P.hl(lx - 5, hz - 16, 4, STAL[2]); P.hl(lx - 5, hz - 15, 4, 0xcfd6cc);
  // nätstängslet
  const ft = hz - 5, fb = hz + 4;
  for (let y = ft + 1; y < fb; y++) for (let x = x0; x < x1; x++) {
    const a = ((x + y) & 3) === 0, b = ((x - y) & 3) === 0;
    if (a) P.px(x, y, STAL[3], 0.85); else if (b) P.px(x, y, STAL[1], 0.8);
  }
  P.hl(x0, ft, x1 - x0, STAL[4]); P.hl(x0, ft + 1, x1 - x0, STAL[2]);
  for (let x = Math.floor(x0 / 18) * 18 + 4; x < x1; x += 18) { P.vl(x, ft - 1, fb - ft + 2, STAL[4]); P.vl(x + 1, ft - 1, fb - ft + 2, STAL[1]); }
  // däcket med blommor i gruset
  const tx = x0 + 10, ty = y1 - 4;
  for (let y = ty - 3; y <= ty + 2; y++) for (let x = tx - 6; x <= tx + 6; x++) {
    const e = ((x - tx) / 6.4) ** 2 + ((y - ty) / 3) ** 2, inre = ((x - tx) / 3.4) ** 2 + ((y - ty + 0.5) / 1.4) ** 2;
    if (e > 1) continue;
    P.px(x, y, inre < 1 ? JORD[1] : DACK[y < ty ? 3 : 1]);
  }
  P.px(tx - 1, ty - 2, 0xd9433b); P.px(tx + 1, ty - 2, 0xf0c020); P.px(tx, ty - 1, BLAD[3]);
  // kvällen och himlen under
  const ljus = night ? synligaLjus(P, lit) : null;
  if (night) kvall(P, x0, y0, x1, y1);
  const M = night ? null : molnMask(x0, x1, y0, hz - 14);
  const d = P.d;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * P.w + x) * 4, a = d[i + 3] / 255;
    if (a >= 1) continue;
    const s = (M && molnPx(M, x, y)) ?? himmel(x, y, y0, hz, !!night);
    d[i] = d[i] * a + ((s >> 16) & 255) * (1 - a); d[i + 1] = d[i + 1] * a + ((s >> 8) & 255) * (1 - a); d[i + 2] = d[i + 2] * a + (s & 255) * (1 - a); d[i + 3] = 255;
  }
  if (night) {
    tandIgen(P, ljus);
    ljuspol(P, lx - 3, hz + 6, 18, 6, 0.8, [x0, y0, x1, y1]);
    P.ell(lx - 3, hz - 14, 7, 5, 0xffa040, 0.35, 3);
    P.hl(lx - 5, hz - 15, 4, 0xfff0c0);
  }
}
