// 🎨 PIXEL GYM – grafiken (omritad v0.198, Carl 2026-12-21: «gör om allting så det blir fint»).
// Samma nivå som nya Landet: platta ytor med en ramp på 3–5 toner, ljuset uppifrån vänster, markskugga under allt som
// står på golvet, konturer i en mörkare ton av grannfärgen (aldrig svart), inga mjuka övergångar. Bakgrunden målas en
// gång till en cachad canvas; rekvisitan som rör sig eller står mellan figurerna är cachade bilder.
// Allt följer lokalens mått i shop-gym.js (G) – inga lägen, klickytor eller hinder ändras här.
import { Pix, SMALL, BIG, textW, text, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { tone, fyll, kontur, put } from '../core/pennor.js';
import { burk, hyllplan, eluttag, brandslackare, vaggklocka, taklampa } from '../tassbacken/inne-kit.js';

// ---------- paletter (mörk → ljus) ----------
const VAGG = [0x22272e, 0x2b3037, 0x353b43, 0x40464f, 0x4b525c];       // målad blockvägg
const PANEL = [0x181c22, 0x1e2329, 0x252a31, 0x2d333b, 0x363d46];      // den mörka nederdelen
const GUMMI = [0x1a1d22, 0x24282e, 0x2e3339, 0x393e45, 0x454b53];      // gummiplattorna
const EK = [0x3e2616, 0x5a3820, 0x7a4e2c, 0x966438, 0xb47e48];         // receptionens plankgolv
const LONN = [0x6e4e2c, 0x8c683c, 0xaa844e, 0xc49e64, 0xdab87e];       // studions lönngolv
const GRAS = [0x163a1c, 0x1e4e26, 0x276430, 0x32783a, 0x4a9450];       // konstgräsbanan
const JARN = [0x14161a, 0x1e2228, 0x30363e, 0x4a525c, 0x6e7884];
const STAL = [0x3e444c, 0x646c76, 0x8e98a2, 0xbcc4cc, 0xe6ecf0];
const SPEGEL = [0x34505e, 0x4c6c7c, 0x6a8e9e, 0x96bac8, 0xcce6ee];
const TURK = [0x0c464e, 0x166670, 0x228c96, 0x48bcc0, 0x98e6e2];
const ROD = [0x5e0e16, 0x9a1a24, 0xd4323a, 0xf06868, 0xffb4ac];
const BLA = [0x122656, 0x1c4086, 0x285ec0, 0x5890e8, 0xa8ccff];
const LILA = [0x381a58, 0x58288a, 0x8246c0, 0xae78e0, 0xd8b8f8];
const MINT = [0x1a5446, 0x2a7664, 0x469a86, 0x70c0a8, 0xa8e2cc];
const GUL = [0x845408, 0xc08c10, 0xeebc20, 0xffde5c, 0xfff6b4];
const GRON = [0x163e1c, 0x22602a, 0x34883c, 0x58b45a, 0x9ce08c];
const MASS = [0x5a3c0c, 0x8a6418, 0xc0922c, 0xe6be4c, 0xfff0a0];
const TRA = [0x35211a, 0x573822, 0x7c532e, 0xa37442, 0xc6975e];
const VIT = [0x8a867c, 0xb6b2a8, 0xd8d4ca, 0xefece3, 0xfffdf7];
const CYAN = 0x18c8e0, CYAN_M = 0x0a7a8c, CYAN_L = 0x9af0ff;
const KONTUR = 0x16181e;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ramp = (pal, i) => pal[clamp(i, 0, pal.length - 1)];

// ---------- små verktyg ----------
// en låda med ljus överkant och vänsterkant, skuggad högerkant och underkant
function lada(P, x, y, w, h, pal, base = 2) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let k = base;
    if (j === 0) k = base + 2; else if (i === 0) k = base + 1; else if (i === w - 1 || j === h - 1) k = base - 1;
    P.px(x + i, y + j, ramp(pal, k));
  }
}
// en platt skugga på golvet (multiplicerar det som redan är målat, två steg)
function golvskugga(P, x0, y0, w, h = 2) { P.darken(x0, y0, w, 1, 0.62); if (h > 1) P.darken(x0 + 1, y0 + 1, w - 2, h - 1, 0.8); }
// sprite med egen kontur – cachad
const S = new Map();
function bild(key, w, h, ax, ay, fn, dark = KONTUR, soft = 0x262a32) {
  let s = S.get(key); if (s) return s;
  const P = new Pix(w, h, -ax, -ay); fn(P); if (dark != null) kontur(P, dark, soft, 0.55);
  s = { img: P.flush(), ax, ay, w, h }; S.set(key, s); return s;
}
export const skugga = (ctx, x, y, w, a = 0.3) => { ctx.fillStyle = `rgba(10,12,24,${a})`; ctx.fillRect(Math.round(x - w / 2), Math.round(y) - 1, Math.round(w), 2); ctx.fillStyle = `rgba(10,12,24,${a * 0.55})`; ctx.fillRect(Math.round(x - w / 2) + 2, Math.round(y) + 1, Math.round(w) - 4, 1); };

// ================= väggen =================
function vagg(P, G) {
  const { W, WALL_Y } = G;
  const lysror = [40, 200, 340, 540, 650];
  for (let y = 0; y < WALL_Y; y++) for (let x = 0; x < W; x++) {
    let c;
    if (y < 3) c = 0x14171c;                                   // taket
    else if (y === 3) c = 0x0e1014;
    else if (y < 44) {                                         // målade betongblock, 16 × 8, förskjutna varannan rad
      const by = (y - 4) >> 3, ry = (y - 4) & 7, bx = (x + (by & 1) * 8) & 15;
      let k = ry === 7 || bx === 15 ? 1 : ry === 0 || bx === 0 ? 3 : 2;
      // lysrören tvättar väggen under sig (ett steg ljusare i en kon)
      for (const lx of lysror) if (Math.abs(x - lx) < 14 + (y - 8) * 0.6 && y < 30 && y > 7) { k++; break; }
      if (y === 4) k = 0;
      c = ramp(VAGG, k);
    } else if (y === 44) c = CYAN_M;                           // den turkosa listen
    else if (y === 45) c = CYAN_L;
    else if (y === 46) c = CYAN;
    else if (y === 47) c = CYAN_M;
    else if (y < 72) {                                         // nederdelen: mörkare målad
      const by = (y - 48) >> 3, ry = (y - 48) & 7, bx = (x + (by & 1) * 8) & 15;
      c = ramp(PANEL, y === 48 ? 0 : ry === 7 || bx === 15 ? 1 : ry === 0 ? 3 : 2);
    } else if (y === 72) c = 0x3a4048;                         // gummisockeln
    else if (y < 75) c = 0x1e2226;
    else c = 0x121418;
    P.px(x, y, c);
  }
}

// ================= golvet =================
function golvLjus(x, y) {
  let L = 0;
  for (const lx of [120, 420]) {
    const d = ((x - lx) / 60) ** 2 + ((y - 146) / 24) ** 2;
    if (d < 1) L = Math.max(L, d > 0.86 ? (bayer(x, y) < 0.5 ? 1 : 0) : 1);
  }
  for (const lx of [40, 200, 340, 650]) {
    const d = ((x - lx) / 36) ** 2 + ((y - 106) / 12) ** 2;
    if (d < 1) L = Math.max(L, d > 0.8 ? (bayer(x, y) < 0.5 ? 1 : 0) : 1);
  }
  return L;
}
function golv(P, G) {
  const { W, H, WALL_Y } = G;
  for (let y = WALL_Y; y < H; y++) for (let x = 0; x < W; x++) {
    const fy = y - WALL_Y, L = golvLjus(x, y), kontakt = fy < 2 ? -2 : fy < 4 ? -1 : 0;
    let pal, k;
    if (x < 138) {                                             // receptionen: plankor
      const row = (fy / 6) | 0, ry = fy % 6, bx = (x + ((hash(row, 1, 41) * 44) | 0)) % 44;
      pal = EK; k = ry === 5 ? 1 : bx === 0 ? 1 : ry === 0 ? 3 : 2;
      if (k === 2 && ry === 3 && ((x * 7 + row * 13) % 23) < 4) k = 1;   // ådring
    } else if (x < 140 || (x >= 598 && x < 600)) {             // skarvlisten i metall
      pal = STAL; k = x === 138 || x === 598 ? 2 : 1;
    } else if (x >= 600) {                                     // studion: lönnplankor
      const row = (fy / 6) | 0, ry = fy % 6, bx = (x + ((hash(row, 2, 43) * 52) | 0)) % 52;
      pal = LONN; k = ry === 5 ? 1 : bx === 0 ? 1 : ry === 0 ? 3 : 2;
      if (k === 2 && ry === 2 && ((x * 5 + row * 11) % 29) < 5) k = 3;
    } else {                                                   // gummiplattor 24 × 12 med små korn
      const tx = (x - 140) % 24, ty = fy % 12;
      pal = GUMMI; k = ty === 11 || tx === 23 ? 1 : ty === 0 || tx === 0 ? 3 : 2;
      if (k === 2) { const h = hash(x, y, 9); if (h < 0.012) k = 3; else if (h > 0.99) k = 1; }
    }
    // konstgräsbanan längst fram (släden), vita linjer var 38:e pixel
    if (y >= 194 && y <= 212 && x >= 142 && x <= 486) {
      pal = GRAS;
      if (y === 194 || x === 142) k = 4; else if (y === 212 || x === 486) k = 0;
      else if ((x - 142) % 38 === 19) { P.px(x, y, (y & 1) ? 0xe8ecdc : 0xd0d6c4); continue; }
      else k = ((x * 3 + y * 5) % 7 === 0) ? 3 : ((x * 5 + y * 2) % 11 === 0) ? 1 : 2;
    }
    P.px(x, y, ramp(pal, k + (k === 2 ? L : 0) + kontakt));
  }
}

// ================= rekvisita i bakgrunden =================
// lysröret i taket: armatur, plexi, upphängning
function lysror(P, cx) {
  const x = cx - 17, w = 34;
  P.vl(x + 4, 0, 4, JARN[3]); P.vl(x + w - 5, 0, 4, JARN[3]);
  lada(P, x, 4, w, 4, STAL, 1);
  P.hl(x + 2, 6, w - 4, 0xfff8e0); P.hl(x + 2, 7, w - 4, 0xd8f4ff);
  P.hl(x + 1, 8, w - 2, 0xa0e8ff, 0.35);
}
// neonskylten PIXEL GYM: mörk kant, turkost sken på väggen i två steg, ljus kärna och glans uppe till vänster
function neon(P, s, cx, y) {
  const tw = textW(BIG, s, 2), x = cx - (tw >> 1), Wm = P.w;
  const pix = []; text({ px: (px, py) => pix.push(px, py) }, BIG, s, x, y, 0, 1, 2);
  const mask = new Uint8Array(P.w * P.h), on = (X, Y) => X >= 0 && Y >= 0 && X < P.w && Y < P.h && mask[Y * Wm + X] === 1;
  for (let i = 0; i < pix.length; i += 2) if (pix[i] >= 0 && pix[i + 1] >= 0) mask[pix[i + 1] * Wm + pix[i]] = 1;
  // skenet på väggen: två steg (ytterst svagast), varje väggpixel får bara ett steg
  for (const [r, a, m] of [[2, 0.22, 2], [4, 0.14, 3]]) for (let i = 0; i < pix.length; i += 2) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.abs(dx) + Math.abs(dy) > r) continue;
    const X = pix[i] + dx, Y = pix[i + 1] + dy; if (X < 0 || Y < 0 || X >= P.w || Y >= P.h || mask[Y * Wm + X]) continue;
    mask[Y * Wm + X] = m; P.px(X, Y, CYAN, a);
  }
  for (let i = 0; i < pix.length; i += 2) { const X = pix[i] + 1, Y = pix[i + 1] + 1; if (!on(X, Y)) P.px(X, Y, 0x0a3a44); }
  for (let i = 0; i < pix.length; i += 2) {
    const X = pix[i], Y = pix[i + 1], lu = !on(X, Y - 1) || !on(X - 1, Y);
    P.px(X, Y, lu ? 0xe8fdff : CYAN_L);
  }
}
// en affisch i ram med skugga på väggen
function affisch(P, x, y, c, r1, r2) {
  const pal = [mul(c, 0.35), mul(c, 0.6), c, mix(c, 0xffffff, 0.35), mix(c, 0xffffff, 0.65)];
  P.darken(x + 1, y + 30, 44, 1, 0.6); P.darken(x + 44, y + 1, 1, 30, 0.6);
  lada(P, x, y, 44, 30, JARN, 2);
  P.rect(x + 2, y + 2, 40, 26, 0x1a1d24);
  P.box(x + 2, y + 2, 40, 26, pal[1]); P.hl(x + 2, y + 2, 40, pal[2]);
  text(P, BIG, r1, x + 22 - (textW(BIG, r1) >> 1) + 1, y + 6, pal[0]);
  text(P, BIG, r1, x + 22 - (textW(BIG, r1) >> 1), y + 5, pal[3]);
  text(P, SMALL, r2, x + 22 - (textW(SMALL, r2) >> 1), y + 17, VIT[3]);
  P.hl(x + 6, y + 24, 32, pal[1]); P.hl(x + 6, y + 25, 20, pal[2]);
  for (const [px, py] of [[x + 3, y + 3], [x + 40, y + 3]]) { P.px(px, py, 0xe0e4ea); P.px(px + 1, py + 1, 0x5a626c); }
}
// skåpen: sex tvåvånings plåtskåp med ventiler, nummerskylt och handtag, list överst och sockel
function skap(P, G) {
  const { SKAP } = G;
  lada(P, SKAP.x0 - 3, SKAP.y0 - 4, SKAP.x1 - SKAP.x0 + 6, 4, JARN, 2);
  for (let k = 0; k < 6; k++) {
    const x = SKAP.x0 + k * 11, mid = SKAP.y0 + 27;
    P.vl(x - 1, SKAP.y0, SKAP.y1 - SKAP.y0, 0x0a3036);
    for (const [y0, y1] of [[SKAP.y0, mid - 1], [mid + 1, SKAP.y1 - 3]]) {
      fyll(P, x, y0, x + 9, y1, (X, Y) => (Y === y0 ? TURK[4] : X === x ? TURK[3] : X === x + 9 || Y === y1 ? TURK[1] : TURK[2]));
      for (let j = 0; j < 3; j++) { P.hl(x + 2, y0 + 3 + j * 2, 6, TURK[0]); P.hl(x + 2, y0 + 4 + j * 2, 6, TURK[3]); }
      P.vl(x + 7, y0 + 13, 4, STAL[3]); P.px(x + 7, y0 + 17, STAL[1]);
    }
    P.hl(x, mid, 10, 0x0a3036);
    P.rect(x + 2, SKAP.y0 + 12, 4, 5, VIT[3]); P.hl(x + 2, SKAP.y0 + 16, 4, VIT[1]);
    text(P, SMALL, String(k + 1), x + 3, SKAP.y0 + 12, 0x1a1d24);
  }
  P.px(SKAP.x0 + 3 * 11 + 8, SKAP.y0 + 3, 0xffd23f); P.px(SKAP.x0 + 11 + 2, SKAP.y0 + 22, 0xff4ab0);
  // en handduk hänger på skåp 5:s handtag
  fyll(P, SKAP.x0 + 4 * 11 + 6, SKAP.y0 + 41, SKAP.x0 + 4 * 11 + 9, SKAP.y0 + 49, (X, Y) => (X === SKAP.x0 + 4 * 11 + 6 ? VIT[4] : Y % 3 === 0 ? VIT[2] : VIT[3]));
  lada(P, SKAP.x0 - 2, SKAP.y1 - 2, SKAP.x1 - SKAP.x0 + 4, 3, JARN, 1);
}
// bänk på kromben (trä eller svart dyna), foten på y
function bank(P, x, y, w, pal, dyna = false) {
  for (const lx of [x + 3, x + w - 4]) { P.vl(lx, y - 5, 5, STAL[2]); P.px(lx, y - 5, STAL[3]); P.px(lx + 1, y - 1, STAL[1]); }
  fyll(P, x, y - 9, x + w - 1, y - 5, (X, Y) => {
    const j = Y - (y - 9);
    if (dyna) return j === 0 ? pal[3] : j === 4 ? pal[0] : X === x ? pal[3] : X === x + w - 1 ? pal[1] : pal[2];
    return j === 0 ? pal[4] : j === 2 ? pal[1] : j === 4 ? pal[0] : X === x ? pal[4] : pal[j < 2 ? 3 : 2];
  });
  golvskugga(P, x + 1, y, w);
}
// speglarna: ram, ljus överkant, reflekterat golv nertill, snedstrimmor av glans
function spegel(P, x0, y0, x1, y1, golvY) {
  lada(P, x0 - 2, y0 - 2, x1 - x0 + 5, y1 - y0 + 5, STAL, 2);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    let k = y >= golvY ? 1 : y >= golvY - 2 ? 0 : 2;
    if (y === golvY - 6 || y === golvY - 5) k = y === golvY - 6 ? 3 : 2;   // listen i spegeln
    const d = ((x - x0) + (y - y0)) % 44;
    if (d >= 8 && d <= 11) k += 1; else if (d === 15 || d === 16) k += 2;
    if (y === y0) k = Math.max(k, 3);
    P.px(x, y, ramp(SPEGEL, k));
  }
  for (let x = x0 + 4; x < x1 - 4; x += 30) P.hl(x, y0 + 3, 12, 0xe8fbff);   // lysrören i spegeln
  for (let y = y0; y <= y1; y++) P.px(x1 + 1, y, STAL[0]);
}
// hantelstället: två hyllor med hexhantlar i stigande storlek framför spegeln, foten på golvet
function hantelstall(P, x0, x1) {
  for (const ux of [x0, x1 - 3]) fyll(P, ux, 50, ux + 2, 81, (X, Y) => (X === ux ? JARN[3] : X === ux + 2 ? JARN[1] : JARN[2]));
  for (const [ry, n, s0] of [[60, 6, 5], [74, 5, 7]]) {
    lada(P, x0, ry, x1 - x0, 3, JARN, 2);
    const step = (x1 - x0 - 6) / n;
    for (let k = 0; k < n; k++) {
      const s = s0 + (k >> 1), cx = Math.round(x0 + 4 + step * (k + 0.5)), cy = ry - (s >> 1) - 1;
      fyll(P, cx - (s >> 1), cy - (s >> 1), cx + (s >> 1), cy + (s >> 1), (X, Y) => {
        const dx = X - cx, dy = Y - cy, r = s >> 1;
        if (Math.abs(dx) + Math.abs(dy) > r + (r >> 1)) return null;   // hexagonformen
        return dx + dy < -r * 0.6 ? JARN[4] : dx + dy > r * 0.6 ? JARN[1] : JARN[3];
      });
      P.px(cx, cy, STAL[3]);
      P.hl(cx - 1, ry - 1, 3, [ROD, BLA, GUL, GRON][k % 4][2]);   // viktfärgen
    }
  }
  golvskugga(P, x0, 82, x1 - x0);
}
// viktskiveträdet: stolpe med bumperskivor (röd, blå, gul)
function skivtrad(P, cx) {
  fyll(P, cx - 1, 50, cx + 1, 80, (X) => (X === cx - 1 ? STAL[3] : X === cx ? STAL[2] : STAL[1]));
  lada(P, cx - 8, 80, 17, 2, JARN, 2);
  for (const [py, r, pal] of [[70, 8, ROD], [58, 6, BLA]]) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy); if (d > r + 0.4) continue;
      const lys = dx + dy < -r * 0.5;
      P.px(cx + dx, py + dy, d > r - 1.6 ? (lys ? pal[3] : dx + dy > r * 0.5 ? pal[1] : pal[2]) : d < 2 ? STAL[2] : (lys ? JARN[3] : JARN[2]));
    }
    P.px(cx - 1, py - 1, STAL[4]);
  }
  golvskugga(P, cx - 8, 82, 17);
}
// kettlebells på golvet vid väggen
function kettlebell(P, cx, y, pal) {
  fyll(P, cx - 3, y - 5, cx + 3, y, (X, Y) => { const dx = X - cx, dy = Y - (y - 2.5); if (dx * dx / 12 + dy * dy / 9 > 1.1) return null; return dx + dy < -2 ? pal[3] : dx > 1 || Y === y ? pal[1] : pal[2]; });
  P.hl(cx - 2, y - 8, 5, JARN[3]); P.vl(cx - 2, y - 7, 2, JARN[3]); P.vl(cx + 2, y - 7, 2, JARN[2]);
  P.darken(cx - 3, y + 1, 7, 1, 0.6);
}
// dansgolvet: blanka plattor 18 × 13 med fasad kant och kromlist
function dansgolv(P, D) {
  for (let y = D.y0; y < D.y1; y++) for (let x = D.x0; x < D.x1; x++) {
    const gx = (x - D.x0) % 18, gy = (y - D.y0) % 13;
    let c = gx === 0 || gy === 0 ? 0x101218 : gx === 1 || gy === 1 ? 0x343a52 : gx === 17 || gy === 12 ? 0x161a26 : 0x1e2232;
    if (c === 0x1e2232 && ((x - D.x0) - (y - D.y0) * 2 + 400) % 60 < 5) c = 0x272c40;   // glansen
    P.px(x, y, c);
  }
  P.box(D.x0 - 2, D.y0 - 2, D.x1 - D.x0 + 4, D.y1 - D.y0 + 4, 0x14181c);
  P.box(D.x0 - 1, D.y0 - 1, D.x1 - D.x0 + 2, D.y1 - D.y0 + 2, STAL[2]);
  P.hl(D.x0 - 1, D.y0 - 1, D.x1 - D.x0 + 2, STAL[4]); P.hl(D.x0, D.y1, D.x1 - D.x0, STAL[1]);
  golvskugga(P, D.x0 - 1, D.y1 + 2, D.x1 - D.x0 + 2, 1);
}
// yogamatta med hoprullad ände överst
function yogamatta(P, x, y, w, h, pal) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let k;
    if (j < 4) k = j === 0 ? 3 : j === 1 ? 4 : j === 2 ? 2 : 0;          // rullen
    else k = j === h - 1 ? 1 : i === 0 ? 3 : i === w - 1 ? 1 : (j - 4) % 4 === 3 ? 1 : 2;
    P.px(x + i, y + j, pal[k]);
  }
  golvskugga(P, x, y + h, w, 1);
}
// lyftplattformen: gummisidor och liggande ekplankor i mitten, platt på golvet med en ljus överkant och skugga
function plattform(P, x, y, w, h) {
  const sida = 9;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const tra = i >= sida && i < w - sida;
    let c;
    if (j === 0) c = tra ? TRA[4] : JARN[4];
    else if (j === h - 1) c = tra ? TRA[1] : JARN[1];
    else if (tra) {
      const row = ((j - 1) / 5) | 0, rj = (j - 1) % 5, ii = i - sida, skarv = (ii + row * 11) % 19 === 0;
      c = rj === 4 || skarv ? TRA[1] : rj === 0 ? TRA[3] : (ii * 3 + row * 7) % 17 === 0 ? TRA[3] : TRA[2];
      if (i === sida) c = JARN[0];
      if (i === w - sida - 1) c = TRA[1];
    } else c = i === 0 ? JARN[3] : i === w - 1 ? JARN[1] : (i + j) % 5 === 0 && j % 3 === 1 ? JARN[3] : JARN[2];
    P.px(x + i, y + j, c);
  }
  // krita på plankorna
  for (const [dx, dy] of [[20, 9], [21, 9], [22, 10], [34, 15], [35, 15], [30, 6]]) P.px(x + dx, y + dy, VIT[2]);
  golvskugga(P, x + 1, y + h, w, 1);
}
// en ring av gul golvtejp under boxsäcken
function tejpring(P, cx, cy, rx, ry) {
  for (let y = -ry - 1; y <= ry + 1; y++) for (let x = -rx - 1; x <= rx + 1; x++) {
    const d = Math.hypot(x / rx, y / ry);
    if (d > 1 || d < 1 - 2.2 / ry) continue;
    const a = Math.atan2(y, x * ry / rx), seg = Math.floor((a + Math.PI) / (Math.PI / 10)) % 2;
    if (seg) P.px(cx + x, cy + y, y < 0 ? GUL[2] : GUL[1]);
  }
}
// podiet där Mia står: ovansida i gummi, framsida med turkos list
function podium(P, cx, y) {
  const x = cx - 16, w = 32;
  for (let j = 0; j < 12; j++) for (let i = 0; i < w; i++) {
    let c;
    if (j < 6) c = j === 0 ? JARN[4] : i === 0 ? JARN[3] : JARN[2] + 0;            // ovansidan
    else c = j === 6 ? CYAN : j === 7 ? CYAN_M : j === 11 ? JARN[0] : i === 0 ? JARN[2] : JARN[1];
    P.px(x + i, y - 6 + j, c);
  }
  for (let i = 3; i < w - 3; i += 6) P.px(x + i, y - 3, JARN[3]);
  golvskugga(P, x + 1, y + 6, w);
}
// whiteboarden: aluminiumram, vit yta med glans, pennhylla med pennor och magneter
function whiteboard(P, x, y, w, h, rubrik, rader) {
  lada(P, x - 2, y - 2, w + 4, h + 4, STAL, 2);
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => { const d = (X - x + (Y - y) * 2) % 50; return d >= 30 && d < 33 ? VIT[4] : Y === y ? VIT[4] : VIT[3]; });
  text(P, SMALL, rubrik, x + 4, y + 3, 0x1a1d24);
  rader.forEach((r, i) => text(P, SMALL, r, x + 4, y + 11 + i * 6, [0x168ca0, 0xd83a8a, 0x2a9a4a][i]));
  lada(P, x - 1, y + h + 2, w + 2, 2, STAL, 2);
  P.rect(x + w - 22, y + h + 1, 6, 1, 0xd83a3a); P.rect(x + w - 14, y + h + 1, 6, 1, 0x285ec0); P.rect(x + w - 30, y + h + 1, 5, 1, 0x2a9a4a);
  for (const [mx, c] of [[x + w - 8, 0xffd23f], [x + w - 16, 0xff4ab0]]) { P.rect(mx, y + 2, 3, 3, c); P.px(mx, y + 2, 0xffffff); }
  P.darken(x - 1, y + h + 4, w + 4, 1, 0.65);
}
// gummiband på krokar
function gummiband(P, x, y) {
  [ROD, GUL, GRON, BLA].forEach((pal, i) => {
    const bx = x + i * 9;
    P.rect(bx, y, 3, 2, STAL[2]); P.px(bx, y, STAL[4]);
    for (let j = 2; j < 16 + (i % 2) * 3; j++) { P.px(bx - 1, y + j, pal[3]); P.px(bx + 3, y + j, pal[1]); }
    P.hl(bx, y + 16 + (i % 2) * 3, 3, pal[2]);
  });
}
// boxhandskar på en krok och ett hopprep
function handskar(P, x, y) {
  P.rect(x + 6, y - 2, 2, 2, STAL[2]);
  for (const [gx, gy] of [[x, y + 2], [x + 8, y + 4]]) {
    fyll(P, gx, gy, gx + 6, gy + 7, (X, Y) => { if ((X === gx || X === gx + 6) && (Y === gy || Y === gy + 7)) return null; return Y >= gy + 6 ? VIT[3] : X === gx || Y === gy ? ROD[3] : X === gx + 6 ? ROD[1] : ROD[2]; });
    P.px(gx + 1, gy + 2, ROD[4]);
  }
  P.line(x + 7, y, x + 3, y + 2, JARN[3]); P.line(x + 7, y, x + 11, y + 4, JARN[3]);
  // hopprepet
  for (let a = 0; a < 26; a++) { const t = a / 26 * Math.PI * 2; P.px(x + 22 + Math.round(Math.cos(t) * 4), y + 8 + Math.round(Math.sin(t) * 7), a < 13 ? GUL[2] : GUL[1]); }
  P.rect(x + 20, y, 2, 4, JARN[3]); P.rect(x + 23, y, 2, 4, JARN[3]);
}
// väggtimern med röda siffror
function timer(P, x, y) {
  lada(P, x, y, 26, 11, JARN, 1);
  P.rect(x + 2, y + 2, 22, 7, 0x1a0c10);
  text(P, SMALL, '1:30', x + 5, y + 3, 0xff4a4a);
  P.px(x + 21, y + 3, 0x46e07a);
}
// högtalare högt på väggen, på ett fäste
function vagghogtalare(P, x, y) {
  P.rect(x + 5, y - 3, 4, 3, JARN[3]);
  lada(P, x, y, 14, 16, JARN, 2);
  for (const [cy, r] of [[y + 5, 3], [y + 11, 3]]) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const d = Math.hypot(dx, dy); if (d <= r) P.px(x + 7 + dx, cy + dy, d > r - 1 ? JARN[0] : d < 1 ? JARN[4] : JARN[1]); }
  P.darken(x + 1, y + 16, 14, 1, 0.65);
}
// discokulan: facetter i ett rutmönster, ljus uppe till vänster
function discokula(P, cx, cy) {
  P.vl(cx, 3, cy - 7, STAL[1]);
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) {
    if (x * x + y * y > 26) continue;
    const f = ((x + 6) >> 1) + ((y + 6) >> 1), lys = x + y < -3, skugg = x + y > 3;
    P.px(cx + x, cy + y, lys ? (f % 2 ? 0xffffff : SPEGEL[4]) : skugg ? (f % 2 ? SPEGEL[1] : SPEGEL[0]) : (f % 2 ? SPEGEL[3] : SPEGEL[2]));
  }
  P.px(cx - 2, cy - 3, 0xffffff); P.px(cx - 3, cy - 2, 0xffffff);
}
// dörren UT: karm, turkos plåtdörr med glasruta, skylt, tryckstång och sparkplåt, nödutgångsskylt ovanför
function dorr(P, D, WALL_Y, ut) {
  lada(P, D.x0 - 3, 17, D.x1 - D.x0 + 6, WALL_Y - 17, JARN, 2);
  fyll(P, D.x0, 20, D.x1 - 1, WALL_Y - 1, (X, Y) => (X === D.x0 ? TURK[3] : X === D.x1 - 1 ? TURK[1] : Y === 20 ? TURK[4] : X === D.x0 + 16 ? TURK[1] : X === D.x0 + 17 ? TURK[3] : TURK[2]));
  // glasrutan
  lada(P, D.x0 + 5, 25, 22, 18, VIT, 2);
  fyll(P, D.x0 + 6, 26, D.x0 + 25, 41, (X, Y) => { const d = (X - D.x0 + Y) % 22; return d < 3 ? 0xe0f6ff : Y > 36 ? 0x8ac4dc : 0xb8e4f4; });
  // skylten UT
  P.rect(D.x0 + 8, 45, 16, 8, 0x0a3036); P.hl(D.x0 + 8, 45, 16, TURK[1]);
  text(P, SMALL, ut, D.x0 + 16 - (textW(SMALL, ut) >> 1), 47, 0xf4f1ea);
  // tryckstången
  lada(P, D.x0 + 2, 56, D.x1 - D.x0 - 4, 3, STAL, 2); P.rect(D.x0 + 2, 59, 2, 2, STAL[1]); P.rect(D.x1 - 4, 59, 2, 2, STAL[1]);
  // sparkplåten
  fyll(P, D.x0 + 1, 66, D.x1 - 2, WALL_Y - 2, (X, Y) => (Y === 66 ? STAL[4] : (X + Y) % 6 === 0 ? STAL[1] : STAL[2]));
  // nödutgång: grön skylt med en springande figur och en pil
  lada(P, D.x0 + 7, 8, 18, 8, GRON, 2);
  const fx = D.x0 + 11, fy = 9;
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [0, 3], [2, 3], [-1, 4], [3, 4]]) P.px(fx + dx, fy + dy, 0xffffff);
  for (const [dx, dy] of [[0, 2], [1, 2], [2, 2], [3, 2], [2, 1], [2, 3]]) P.px(D.x0 + 17 + dx, 9 + dy, 0xffffff);
}
// hyllan bakom receptionen: proteinburkar och en pokal
function receptionHylla(P, x, y) {
  hyllplan(P, x, y, 40, TRA);
  [0xe04848, 0x18c8e0, 0xffd23f, 0x2a2e36, 0xff4ab0].forEach((c, i) => burk(P, x + 2 + i * 6, y - 1, c, 6 + (i % 2), 0xf4f1ea));
  // pokalen
  const px = x + 34;
  fyll(P, px - 3, y - 11, px + 3, y - 7, (X, Y) => (Math.abs(X - px) > 3 - (Y - (y - 11)) * 0.5 ? null : X < px ? MASS[4] : MASS[2]));
  P.vl(px, y - 6, 3, MASS[2]); P.hl(px - 2, y - 3, 5, MASS[1]); P.hl(px - 2, y - 2, 5, MASS[3]);
  P.px(px - 4, y - 10, MASS[3]); P.px(px + 4, y - 10, MASS[1]);
}
// rullade skummattor och skumrullar vid studioväggen
function skumrullar(P, x, y) {
  for (const [rx, ry, pal] of [[x, y, LILA], [x + 1, y - 5, MINT], [x + 14, y, BLA]]) {
    fyll(P, rx, ry - 4, rx + 11, ry, (X, Y) => (X === rx + 11 ? (Y === ry - 2 ? pal[4] : pal[3]) : Y === ry - 4 ? pal[4] : Y === ry ? pal[0] : Y === ry - 1 ? pal[1] : pal[2]));
  }
  P.darken(x, y + 1, 26, 1, 0.62);
}

// golvmärket i receptionen: en turkos ring med en hantel (perspektiv: ellips)
function golvmarke(P, cx, cy) {
  for (let y = -9; y <= 9; y++) for (let x = -20; x <= 20; x++) {
    const d = Math.hypot(x / 20, y / 9);
    if (d <= 1 && d > 0.8) P.px(cx + x, cy + y, y < 0 ? CYAN : CYAN_M);
  }
  P.rect(cx - 9, cy - 3, 3, 6, CYAN); P.rect(cx + 7, cy - 3, 3, 6, CYAN_M); P.hl(cx - 6, cy, 13, CYAN_L); P.px(cx - 9, cy - 3, CYAN_L);
}
// sportväskan vid skåpbänken
function sportvaska(P, x, y) {
  fyll(P, x, y - 6, x + 13, y, (X, Y) => { if ((X === x || X === x + 13) && (Y === y - 6)) return null; return Y === y - 6 ? LILA[3] : Y === y ? LILA[0] : X === x ? LILA[3] : X === x + 13 ? LILA[1] : Y === y - 3 ? LILA[1] : LILA[2]; });
  P.hl(x + 3, y - 8, 8, JARN[3]); P.px(x + 3, y - 7, JARN[3]); P.px(x + 10, y - 7, JARN[3]); P.rect(x + 5, y - 5, 4, 2, VIT[3]);
  P.darken(x + 1, y + 1, 14, 1, 0.6);
}
// släden på konstgräset
function slade(P, x, y) {
  fyll(P, x - 9, y - 3, x + 9, y, (X, Y) => (Y === y - 3 ? STAL[3] : Y === y ? STAL[0] : X === x - 9 ? STAL[3] : STAL[1]));
  P.rect(x - 1, y - 10, 3, 7, STAL[2]); P.px(x - 1, y - 10, STAL[4]);
  for (const [py, r] of [[y - 6, 4]]) for (let dy = -r; dy <= r; dy++) for (let dx = -1; dx <= 1; dx++) P.px(x - 4 + dx, py + dy, dx === -1 ? ROD[3] : ROD[1]);
  for (let dy = -4; dy <= 4; dy++) for (let dx = -1; dx <= 1; dx++) P.px(x + 6 + dx, y - 6 + dy, dx === -1 ? ROD[3] : ROD[1]);
  P.line(x - 9, y - 2, x - 18, y - 4, GUL[2]);
  P.darken(x - 8, y + 1, 18, 1, 0.6);
}
// en liten träningskon
function kon(P, x, y) { fyll(P, x - 3, y - 6, x + 3, y, (X, Y) => (Math.abs(X - x) > (Y - (y - 6)) * 0.5 + 0.5 ? null : Y === y ? 0xa84a10 : X < x ? 0xffa040 : X === x && Y === y - 3 ? 0xfff0e0 : 0xe07020)); P.darken(x - 2, y + 1, 6, 1, 0.65); }
// ett par hantlar som ligger på golvet
function hantelpar(P, x, y) {
  for (const dy of [0, 8]) {
    const yy = y + dy;
    P.hl(x + 5, yy - 2, 6, STAL[3]); P.hl(x + 5, yy - 1, 6, STAL[1]);
    for (const hx of [x, x + 11]) fyll(P, hx, yy - 5, hx + 4, yy + 1, (X, Y) => {
      if ((X === hx || X === hx + 4) && (Y === yy - 5 || Y === yy + 1)) return null;
      return Y === yy - 5 ? JARN[4] : X === hx ? JARN[3] : X === hx + 4 || Y === yy + 1 ? JARN[1] : JARN[2];
    });
    P.darken(x + 1, yy + 2, 15, 1, 0.6);
  }
}
// vattenflaskan vid lyftplattformen
function flaska(P, x, y) { fyll(P, x, y - 7, x + 2, y, (X, Y) => (Y < y - 5 ? VIT[3] : X === x ? 0x9af0ff : X === x + 2 ? CYAN_M : CYAN)); P.px(x + 1, y - 8, JARN[3]); P.darken(x, y + 1, 4, 1, 0.6); }

// ================= hela bakgrunden =================
export function paintGymBg(G, T) {
  const { W, H, WALL_Y, DOOR, SKAP, HANTLAR, BOX, DANS, KLASS } = G;
  const P = new Pix(W, H);
  vagg(P, G);
  neon(P, T.namn, 300, 14);
  for (const lx of [40, 200, 340, 540, 650]) lysror(P, lx);
  for (const lx of [120, 420]) taklampa(P, lx, 6, 26, [0x0a4a58, 0x0a7a8c, 0x18c8e0, 0x6ae0f0, 0xc8f8ff]);
  // receptionen: affischen och hyllan
  affisch(P, 56, 8, 0xff4ab0, T.svett, T.glitter);
  receptionHylla(P, 102, 50);
  eluttag(P, 136, 66);
  skap(P, G);
  // väggen mellan skåpen och hantlarna: klockan, brandsläckaren, två affischer
  vaggklocka(P, 228, 22, 6);
  brandslackare(P, 218, 66);
  affisch(P, 236, 38, 0x46e07a, T.trana, T.ihop);
  affisch(P, 286, 38, 0xffd23f, T.kor, T.hart);
  eluttag(P, 330, 66);
  // hantlarna: spegeln bakom stället
  spegel(P, 360, 8, 410, 48, 42);
  // boxhörnan: timern, handskarna; säckens fäste i taket
  timer(P, 426, 10);
  handskar(P, 426, 34);
  lada(P, BOX.x - 8, 3, 17, 4, JARN, 2); P.rect(BOX.x - 2, 7, 5, 4, JARN[2]); P.px(BOX.x - 2, 7, JARN[4]);
  // dansgolvet: spegelväggen med balettstång, högtalarna högt upp, discokulan
  spegel(P, DANS.x0, 8, DANS.x1, WALL_Y - 5, WALL_Y - 16);
  for (const bx of [DANS.x0 + 6, (DANS.x0 + DANS.x1) >> 1, DANS.x1 - 6]) { P.rect(bx, 57, 2, 4, STAL[1]); }
  lada(P, DANS.x0 + 2, 55, DANS.x1 - DANS.x0 - 3, 2, TRA, 3);
  vagghogtalare(P, DANS.x0 - 20, 14); vagghogtalare(P, DANS.x1 + 6, 14);
  discokula(P, 544, 13);
  // studion: whiteboarden, gummibanden, skumrullarna
  whiteboard(P, 626, 12, 68, 30, T.pass, T.rader);
  gummiband(P, 630, 50);
  eluttag(P, 604, 66);
  // golvet och det som står vid väggfoten eller ligger på golvet
  golv(P, G);
  bank(P, SKAP.x0 + 2, 84, SKAP.x1 - SKAP.x0 - 4, TRA);
  bank(P, 416, 84, 28, JARN, true);
  hantelstall(P, HANTLAR.stall.x0, HANTLAR.stall.x1);
  skivtrad(P, HANTLAR.stall.x0 - 7);
  kettlebell(P, 296, 82, GUL); kettlebell(P, 305, 82, GRON); kettlebell(P, 314, 82, BLA);
  skumrullar(P, 664, 83);
  dansgolv(P, DANS);
  [BLA, LILA, MINT].forEach((pal, k) => yogamatta(P, KLASS.x0 + k * 26, KLASS.y - 6, 22, 24, pal));
  plattform(P, HANTLAR.x - 28, HANTLAR.y - 10, 56, 24);
  tejpring(P, BOX.x, BOX.fot + 1, 22, 9);
  // dörrmattan
  for (let y = 78; y < 88; y++) for (let x = DOOR.x0 - 4; x < DOOR.x1 + 4; x++) {
    const e = y === 78 || y === 87 || x === DOOR.x0 - 4 || x === DOOR.x1 + 3;
    P.px(x, y, e ? (y === 78 ? TURK[3] : TURK[1]) : ((x >> 1) + y) % 3 === 0 ? 0x22262c : 0x2c3138);
  }
  P.hl(DOOR.x0 + 10, 82, 12, CYAN_M); P.hl(DOOR.x0 + 10, 83, 12, CYAN);
  golvskugga(P, DOOR.x0 - 3, 88, DOOR.x1 - DOOR.x0 + 6, 1);
  podium(P, KLASS.podium.x, KLASS.podium.y);
  golvmarke(P, 70, 170);
  sportvaska(P, 212, 84);
  slade(P, 168, 206); kon(P, 250, 204); kon(P, 288, 204); kon(P, 326, 204);
  hantelpar(P, 424, 160);
  flaska(P, HANTLAR.x + 22, HANTLAR.y + 6);
  dorr(P, DOOR, WALL_Y, T.ut);
  P.box(0, 0, W, H, 0x0e0d12);
  return P.flush();
}

// ================= rekvisitan som står bland figurerna (cachade bilder) =================
// löpbandet: bakre delen (bandet, motorkåpan, konsolen, bortre räcket) och främre räcket som ritas efter löparen
export function lopbandBak() {
  return bild('gym-lopband-bak', 54, 54, 25, 47, (P) => {
    // sidan på bädden med en turkos list
    fyll(P, -21, -5, 17, 0, (X, Y) => (Y === -5 ? JARN[4] : Y === 0 ? JARN[1] : Y === -3 ? CYAN : Y === -2 ? CYAN_M : X === -21 ? JARN[3] : X === 17 ? JARN[1] : JARN[2]));
    // bandet (ovansidan) mellan två sidolister
    fyll(P, -21, -12, 9, -6, (X, Y) => (Y === -12 || Y === -6 ? STAL[Y === -12 ? 3 : 1] : X === -21 ? STAL[2] : (X + Y * 3) % 9 === 0 ? JARN[2] : JARN[1]));
    // motorkåpan längst fram
    fyll(P, 9, -14, 17, -6, (X, Y) => (Y === -14 ? JARN[4] : X === 9 ? JARN[3] : X === 17 ? JARN[1] : Y === -6 ? JARN[1] : JARN[3]));
    P.hl(11, -11, 4, CYAN_M);
    // stolparna och konsolen
    fyll(P, 11, -36, 14, -14, (X) => (X === 11 ? STAL[3] : X === 14 ? STAL[1] : STAL[2]));
    fyll(P, 4, -45, 23, -36, (X, Y) => (Y === -45 ? JARN[4] : X === 4 ? JARN[3] : X === 23 || Y === -36 ? JARN[1] : JARN[2]));
    P.rect(6, -43, 15, 5, 0x0a3a44); P.hl(7, -42, 6, CYAN_L); P.hl(14, -42, 5, CYAN); P.hl(7, -40, 9, CYAN_M); P.px(19, -40, 0xff4ab0);
    // bortre räcket
    P.hl(-4, -30, 16, STAL[2]); P.hl(-4, -29, 16, STAL[0]); P.vl(-4, -29, 6, STAL[1]);
  });
}
export function lopbandFram() {
  return bild('gym-lopband-fram', 32, 16, 6, 32, (P) => {
    P.hl(-2, -27, 15, STAL[4]); P.hl(-2, -26, 15, STAL[2]); P.hl(-2, -25, 15, STAL[0]);
    P.vl(-2, -24, 7, STAL[2]); P.vl(-1, -24, 7, STAL[1]); P.rect(-3, -28, 4, 3, JARN[3]); P.px(-3, -28, JARN[4]);
  }, KONTUR, 0x262a32);
}
// högtalartornet vid dansgolvet
export function hogtalarTorn() {
  return bild('gym-hogtalare', 22, 46, 11, 42, (P) => {
    fyll(P, -9, -38, 8, -2, (X, Y) => (Y === -38 ? JARN[4] : X === -9 ? JARN[3] : X === 8 ? JARN[1] : Y === -2 ? JARN[1] : JARN[2]));
    for (const [cy, r] of [[-28, 3], [-13, 7]]) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const d = Math.hypot(dx, dy); if (d > r + 0.3) continue;
      P.px(dx, cy + dy, d > r - 1 ? JARN[0] : d > r - 2.2 ? (dx + dy < 0 ? JARN[3] : JARN[1]) : d < 1.4 ? JARN[4] : JARN[2]);
    }
    P.px(5, -35, CYAN); P.hl(-6, -35, 6, JARN[3]);
    P.rect(-8, -1, 3, 2, JARN[1]); P.rect(5, -1, 3, 2, JARN[1]);
  });
}
// receptionsdisken (foten = diskens underkant): ovansida, framsida med upplyst list och hantelsymbol, saker på disken
export function diskBild(w, h) {
  return bild('gym-disk', w + 4, h + 34, 0, h + 30, (P) => {
    const y0 = -h - 4;                                     // ovansidans bakkant
    fyll(P, 0, y0, w - 1, y0 + 5, (X, Y) => (Y === y0 ? STAL[4] : Y === y0 + 5 ? STAL[1] : X === 0 ? STAL[3] : STAL[2]));
    fyll(P, 0, y0 + 6, w - 1, -1, (X, Y) => {
      const j = Y - y0 - 6;
      if (j === 0) return JARN[4]; if (j === 2 || j === 3) return j === 2 ? CYAN_L : CYAN; if (j === 4) return CYAN_M;
      if (Y >= -3) return JARN[0];
      if (X === 0) return JARN[3]; if (X === w - 1) return JARN[1];
      return (X % 16 === 15) ? JARN[1] : JARN[2];
    });
    // hantelsymbolen
    const cx = (w >> 1) - 1, cy = y0 + 17;
    P.rect(cx - 7, cy - 3, 3, 7, CYAN); P.rect(cx + 5, cy - 3, 3, 7, CYAN); P.rect(cx - 4, cy, 9, 1, CYAN_L); P.px(cx - 7, cy - 3, CYAN_L); P.px(cx + 5, cy - 3, CYAN_L);
    // datorn (baksidan, skärmen vänd mot Benke)
    fyll(P, 3, y0 - 11, 18, y0 + 1, (X, Y) => (Y === y0 - 11 ? JARN[4] : X === 3 ? JARN[3] : JARN[2]));
    P.rect(9, y0 + 2, 4, 2, JARN[1]); P.px(17, y0 - 9, 0x46e07a);
    // dagskorten i ett ställ, vattenflaskan, handdukstraven
    lada(P, 40, y0 - 1, 9, 4, GUL, 2); P.hl(41, y0 - 2, 7, VIT[4]);
    fyll(P, 51, y0 - 8, 54, y0 + 2, (X, Y) => (Y < y0 - 6 ? VIT[3] : X === 51 ? ROD[3] : ROD[2])); P.px(52, y0 - 4, VIT[4]);
    for (let k = 0; k < 3; k++) fyll(P, 56, y0 - 1 - k * 2, 63, y0 - k * 2, (X, Y) => (Y === y0 - 1 - k * 2 ? [VIT[4], 0x9af0ff, VIT[4]][k] : [VIT[2], 0x48bcc0, VIT[2]][k]));
  });
}
// boxsäcken: läder i en ramp, svarta läderkappor i båda ändar, sömmar och etikett – ritas rad för rad (svänger)
export function boxsack(len, r) {
  return bild('gym-boxsack', r * 2 + 2, len, r + 1, 0, (P) => {
    for (let y = 0; y < len; y++) {
      const kappa = y < 5 || y >= len - 5, pal = kappa ? JARN : ROD, rund = y === 0 || y === len - 1 ? 2 : y === 1 || y === len - 2 ? 1 : 0;
      for (let x = -r + rund; x < r - rund; x++) {
        const i = x + r;
        let k = i === 0 + rund ? 0 : i <= 2 + rund ? 4 : i <= 4 ? 3 : i >= r * 2 - 2 - rund ? 1 : i >= r * 2 - 4 ? 2 : 2;
        if (!kappa && i <= 2 + rund && i > rund) k = 3;
        if (kappa) k = i === rund ? 1 : i <= 3 ? 4 : i >= r * 2 - 3 - rund ? 1 : 3;
        if (i === r * 2 - 1 - rund) k = 0;
        if (y === 5 || y === len - 6) k = Math.max(0, k - 2);           // sömmen mot kappan
        if (!kappa && (y === 20 || y === 40) ) k = (i & 1) ? 3 : 1;     // stygnen
        P.px(x, y, pal[k]);
      }
    }
    // etiketten
    P.rect(-5, 12, 10, 6, VIT[3]); P.hl(-5, 12, 10, VIT[4]); P.hl(-3, 14, 6, JARN[2]); P.hl(-2, 16, 4, JARN[2]);
  }, null);
}
// ljuskäglan under de hängande lamporna (två steg, inga mjuka övergångar)
export function ljusKagla() {
  return bild('gym-kagla', 84, 60, 42, 0, (P) => {
    for (let y = 0; y < 56; y++) {
      const hw = 9 + y * 0.5, a = y < 34 ? 1 : y < 46 ? 0.6 : 0.3;
      for (let x = -Math.round(hw); x <= Math.round(hw); x++) {
        const inner = Math.abs(x) < hw * 0.55;
        P.px(x, y, 0xa8ecff, (inner ? 0.12 : 0.06) * a);
      }
    }
    P.hl(-8, 0, 17, 0xffffff, 0.9);
  }, null);
}
