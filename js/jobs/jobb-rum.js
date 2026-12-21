// Ritverktyg för jobbens rum (Datorbygget och Polisen, omritningen 21 dec: «gör om allting så det blir fint»).
// Samma regler som nya Landet och Söderkyrkan: platta ytor med en ramp på 3–5 toner (mörk → ljus), ljuset
// uppifrån vänster, markskugga under allt som står på golvet och konturer i en mörkare ton av grannfärgen –
// aldrig svart. Allt målas EN gång i scenens cachade bakgrund.
import { mul } from '../core/floor-pix.js';

// ---------- rampar (mörk → ljus) ----------
export const STAL = [0x3e444c, 0x646c76, 0x8e98a2, 0xbcc4cc, 0xe6ecf0];          // galvaniserat stål
export const KART = [0x6e4a2a, 0x8e6238, 0xae7e48, 0xca9c62, 0xe2ba82];          // wellpapp
export const TEJP = [0xa48a5c, 0xc4aa78, 0xdcc698];
export const BOK = [0x5e4028, 0x86603c, 0xaa8456, 0xc8a472, 0xe0c290];           // ljust trä (bänkskivan, pallen)
export const BLA = [0x14305e, 0x1e4a8a, 0x2a62b0, 0x3a7bd5, 0x6a9ae5];           // blå plast (lådorna)
export const ROD = [0x5a1214, 0x8e1e20, 0xc0302e, 0xe2524a, 0xf48a7a];           // brandsläckaren
export const GUL = [0x8a6414, 0xc89a28, 0xf0c040, 0xf8d860];                     // varningstejp
export const KANT = 0x1e2028;                                                    // kontur mot mörka ytor (inte svart)

// ---------- grundverktyg ----------
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const pick = (pal, i) => pal[clamp(i, 0, pal.length - 1)];
// fyll en rektangel (x0..x1, y0..y1 inklusive) med fn(X, Y) → färg (null = hoppa över)
export function fyll(P, x0, y0, x1, y1, fn) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const c = fn(x, y); if (c != null) P.px(x, y, c); }
}
// markskugga: en platt ellips i tre steg som mörknar det som redan är målat
export function markskugga(P, cx, cy, rx, ry, f = 0.62) {
  const steg = [f, f + (1 - f) * 0.4, f + (1 - f) * 0.7];
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t < 1) P.darken(x, y, 1, 1, steg[t < 0.55 ? 0 : t < 0.8 ? 1 : 2]);
  }
}
// skuggan under en sak som står mot golvet: tre rader som ljusnar nedåt och glider åt höger (ljuset från vänster)
export function golvskugga(P, x0, x1, y, f = 0.6) {
  for (let i = 0; i < 3; i++) P.darken(x0 + i, y + i, x1 - x0, 1, f + i * 0.13);
}
// en stående metallprofil: ljus vänsterkant, skuggad högerkant
export function profil(P, x, y0, y1, w, pal = STAL) {
  fyll(P, x, y0, x + w - 1, y1, (X) => pal[w === 1 ? 2 : X === x ? 3 : X === x + w - 1 ? 1 : 2]);
  P.hl(x, y0, w, pal[4]);
}
// en liggande metallbalk: ljus ovansida, mörk undersida och slagskugga under
export function balk(P, x0, x1, y, pal = STAL, skugga = 0.72) {
  P.hl(x0, y, x1 - x0, pal[4]); P.hl(x0, y + 1, x1 - x0, pal[3]); P.hl(x0, y + 2, x1 - x0, pal[1]);
  if (skugga) P.darken(x0, y + 3, x1 - x0, 1, skugga);
}

// ---------- kartongen ----------
// sett framifrån och lite uppifrån: locket (3 rader) i ljus ton, framsidan i mellanton, skuggsidan till höger och
// mörk botten. Tejpen går över locket och en bit ner. etikett = vit fraktsedel, pil = «denna sida upp».
export function kartong(P, x, y, w, h, { etikett = false, pil = false, tejp = true, s = 0 } = {}) {
  const K = KART;
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => {
    const i = X - x, j = Y - y;
    if (j === 0) return K[4];
    if (j <= 2) return i >= w - 2 ? K[2] : K[3];
    if (j === 3) return K[1];                                    // lockets kant
    if (j === h - 1) return K[0];
    if (i === 0) return K[3];
    if (i >= w - 3) return i === w - 1 ? K[0] : K[1];            // skuggsidan
    return K[2];
  });
  if (tejp) {
    const tx = x + (w >> 1) - 1;
    for (let j = 0; j < Math.min(h - 1, 8); j++) { P.px(tx, y + j, j === 0 ? TEJP[2] : j <= 2 ? TEJP[2] : TEJP[1]); P.px(tx + 1, y + j, j <= 2 ? TEJP[1] : TEJP[0]); }
  }
  if (etikett && w >= 16 && h >= 11) {
    const ex = x + 2, ey = y + 5;
    P.rect(ex, ey, 9, 5, 0xf4efe2); P.hl(ex, ey + 4, 9, 0xcfc6b2); P.vl(ex + 8, ey, 5, 0xcfc6b2);
    P.hl(ex + 1, ey + 1, 6, 0x5a5048); P.hl(ex + 1, ey + 3, 4, 0x8a8070);
  }
  if (pil && w >= 14 && h >= 10) {   // två små pilar uppåt
    const px0 = x + w - 8, py0 = y + 6, ink = mul(K[0], 0.8);
    for (const dx of [0, 3]) { P.vl(px0 + dx + 1, py0 + 1, 3, ink); P.px(px0 + dx, py0 + 1, ink); P.px(px0 + dx + 2, py0 + 1, ink); P.px(px0 + dx + 1, py0, ink); }
  }
  if (s) { const k = (s * 7) % Math.max(1, w - 6); P.px(x + 3 + k, y + h - 3, K[1]); P.px(x + 4 + k, y + h - 3, K[1]); }   // en buckla
  // konturen: hård nedtill/höger, mjukare upptill/vänster (mörk ton av wellpappen)
  const ytt = mul(K[0], 0.62);
  P.hl(x, y + h, w + 1, ytt); P.vl(x + w, y, h, ytt);
  P.hl(x, y - 1, w, ytt, 0.55); P.vl(x - 1, y, h, ytt, 0.55);
}
