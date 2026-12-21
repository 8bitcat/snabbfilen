// ⚽ Publiken på matchdagen (ritas av js/arenan/match.js): supportrarna på närmaste läktaren som stadens figurer i
// mindre skala, sedda bakifrån (hår, öron, nacke, tröja med ljus från vänster, byxor, skor och mörkare kontur),
// med KBK-halsdukar, mössor, tröjnummer och flaggor. Varje figur och pose ritas en gång till en egen liten canvas
// (cachad), så bildrutan bara klistrar in dem. Här finns också småfolket på bortre läktaren och sidoläktarna.
import { Pix, SMALL, text, mix, hash, hex } from '../core/floor-pix.js';
import { SKIN, HAIR, SHOES } from '../core/people.js';
import { KBK } from './karta.js';

export const LJUS = 0xfff0dc, MORK = 0x1a1020;
export const ramp = (c) => [mix(c, LJUS, 0.24), c, mix(c, MORK, 0.32)];
// sel-out: varje genomskinlig pixel som gränsar till figuren får en mörkare ton av grannen (aldrig svart)
export function kontur(P) {
  const { w, h, d } = P, ut = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3]) continue;
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
      const i = (yy * w + xx) * 4; if (!d[i + 3]) continue;
      ut.push([x, y, mix((d[i] << 16) | (d[i + 1] << 8) | d[i + 2], MORK, 0.62)]); break;
    }
  }
  for (const [x, y, c] of ut) P.px(x, y, c);
}

// ---------- supportrarnas utseende (bestäms en gång, ur hash) ----------
const STIL = ['short', 'short', 'short', 'long', 'ponytail', 'bun', 'curly', 'bald', 'bob', 'spiky', 'long', 'short'];
const BYXOR = [0x2d3a5c, 0x3f5f8f, 0x2b2b30, 0x4a3e34, 0x2d3a5c];
export function utseende(k, rad) {
  const h1 = hash(k, rad, 11), h2 = hash(k, rad, 12), h3 = hash(k, rad, 13), h4 = hash(k, rad, 14);
  const troja = h2 > 0.35 ? KBK.rod : h2 > 0.15 ? 0x2a2226 : KBK.vit;
  const hatt = h1 > 0.8 ? 'mossa' : h3 > 0.86 ? 'keps' : null;
  return {
    hud: hex(SKIN[(h1 * SKIN.length) | 0]), har: hex(HAIR[(h3 * HAIR.length) | 0]), stil: STIL[(h4 * STIL.length) | 0],
    troja, byxor: BYXOR[(h4 * 7 * BYXOR.length | 0) % BYXOR.length], skor: hex(SHOES[(h3 * 5 * SHOES.length | 0) % SHOES.length]),
    halsduk: h1 > 0.4, hall: h1 > 0.4 && h3 < 0.42, kid: h2 < 0.2, hatt, keps: [KBK.rod, 0x2a2226, KBK.vit][(h4 * 3) | 0],
    nr: troja === KBK.rod && h3 > 0.3 ? String(1 + ((h4 * 23) | 0)) : '', flagga: rad > 0 && hash(k, rad, 15) > 0.84 ? 1 + ((h1 * 3) | 0) : 0,
  };
}

// ---------- en supporter bakifrån: 18×32, fötterna vid (9, 32) ----------
export const SW = 18, SH = 32, FOT = 32;
// Alla figurer delar en arbetsbuffert och läggs i ark om 32 figurer (en canvas per ark), så att det går fort.
const RITAD = new Map(), ARK = [];
let ARB = null, nasta = 0;
function rita(u, pose) {
  if (!ARB) ARB = new Pix(SW, SH);
  const P = ARB; P.d.fill(0);
  const cx = 9, kid = u.kid;
  const lh = kid ? 3 : 4, th = kid ? 7 : 9, hh = kid ? 6 : 7, bw = kid ? 8 : 10, hw = 8;
  const sko = FOT - 1, b0 = sko - lh, tT = b0 - th, hT = tT - hh;
  const bx0 = cx - bw / 2, bx1 = cx + bw / 2 - 1, hx0 = cx - hw / 2, hx1 = cx + hw / 2 - 1;
  const [tL, tB, tM] = ramp(u.troja), [hL, hB, hM] = ramp(u.hud), [rL, rB, rM] = ramp(u.har), [pL, pB, pM] = ramp(u.byxor);
  const [kL, kB, kM] = ramp(KBK.rod), vit = KBK.vit, vitM = mix(vit, MORK, 0.2);
  // ben och skor
  for (let y = b0; y < sko; y++) { P.rect(bx0 + 1, y, bw / 2 - 1, 1, y === b0 ? pM : pB); P.rect(cx + 1, y, bw / 2 - 1, 1, y === b0 ? pM : pB); P.px(bx0 + 1, y, pL); P.px(bx1 - 1, y, pM); }
  P.rect(bx0 + 1, sko, bw / 2 - 1, 1, u.skor); P.rect(cx + 1, sko, bw / 2 - 1, 1, mix(u.skor, MORK, 0.25));
  // tröjan (ljus uppe till vänster, skugga till höger och nertill)
  for (let y = tT; y < b0; y++) {
    const x0 = y === tT ? bx0 + 1 : bx0, x1 = y === tT ? bx1 - 1 : bx1;
    for (let x = x0; x <= x1; x++) P.px(x, y, y === tT || x === x0 ? tL : x >= x1 - 1 || y === b0 - 1 ? tM : tB);
  }
  P.hl(bx0 + 2, b0 - 2, bw - 4, mix(tB, MORK, 0.15));   // vecket vid midjan
  if (u.nr && !u.halsduk && !kid && u.stil !== 'long') { const n = u.nr.slice(-1); text(P, SMALL, n, cx - 1, tT + 2, vit); }
  // huvudet: hud, öron, nacke – sedan håret
  for (let y = hT; y < tT; y++) for (let x = hx0; x <= hx1; x++) { if (y === hT && (x === hx0 || x === hx1)) continue; P.px(x, y, x === hx1 ? hM : hB); }
  P.px(hx0 - 1, hT + 3, hB); P.px(hx0 - 1, hT + 4, hM); P.px(hx1 + 1, hT + 3, hM); P.px(hx1 + 1, hT + 4, hM);
  const harRad = (y, x0, x1) => { for (let x = x0; x <= x1; x++) P.px(x, y, y <= hT + 1 && x <= cx - 1 ? rL : x >= x1 || y === hT + hh - 2 ? rM : rB); };
  const st = u.hatt === 'mossa' ? 'short' : u.stil;
  if (st === 'bald') { P.px(hx0 + 1, hT + 1, hL); P.px(hx0 + 2, hT + 1, hL); P.px(hx0 + 1, hT + 2, hL); }
  else if (st === 'curly') { for (let y = hT - 1; y < hT + hh - 1; y++) harRad(y, hx0 - (y > hT ? 1 : 0), hx1 + (y > hT ? 1 : 0)); for (let x = hx0; x <= hx1; x += 2) P.px(x, hT - 1, rL); }
  else {
    for (let y = hT; y < hT + hh - 1; y++) harRad(y, y === hT ? hx0 + 1 : hx0, y === hT ? hx1 - 1 : hx1);
    if (st === 'long' || st === 'bob') for (let y = hT + hh - 1; y < tT + (st === 'long' ? 5 : 1); y++) harRad(y, hx0, hx1);
    if (st === 'ponytail') { for (let y = hT + hh - 1; y < tT + 4; y++) { P.px(cx - 1, y, rB); P.px(cx, y, rM); } P.px(cx - 1, hT + hh - 2, KBK.rod); P.px(cx, hT + hh - 2, KBK.rod); }
    if (st === 'bun') { P.rect(cx - 2, hT - 2, 4, 2, rB); P.px(cx - 2, hT - 2, rL); P.px(cx + 1, hT - 1, rM); }
    if (st === 'spiky') for (let x = hx0 + 1; x <= hx1 - 1; x += 2) P.px(x, hT - 1, x < cx ? rL : rB);
  }
  if (u.hatt === 'mossa') {
    for (let y = hT - 1; y <= hT + 2; y++) for (let x = hx0; x <= hx1; x++) { if (y === hT - 1 && (x === hx0 || x === hx1)) continue; P.px(x, y, y === hT + 2 ? (x & 1 ? vit : vitM) : x <= cx - 2 && y < hT + 1 ? kL : x >= hx1 - 1 ? kM : kB); }
    P.rect(cx - 1, hT - 3, 2, 2, vit); P.px(cx, hT - 2, vitM);
  } else if (u.hatt === 'keps') {
    const [cL, cB, cM] = ramp(u.keps);
    for (let y = hT - 1; y <= hT + 1; y++) for (let x = hx0; x <= hx1; x++) { if (y === hT - 1 && (x === hx0 || x === hx1)) continue; P.px(x, y, x <= cx - 2 && y < hT + 1 ? cL : x >= hx1 - 1 ? cM : cB); }
    P.hl(cx - 2, hT + 2, 4, cM); P.px(cx - 1, hT - 2, cM);   // remmen bak och knappen
  }
  // halsduken: runt halsen och en flik nerför ryggen, randig i KBK-rött och vitt
  const halsdukUpp = u.hall && (pose === 'jubel' || pose === 'klappB');
  if (u.halsduk && !halsdukUpp) {
    for (let x = hx0; x <= hx1; x++) { const r = ((x - hx0) >> 1) & 1; P.px(x, tT - 1, r ? vit : kB); P.px(x, tT, r ? vitM : kM); }
    for (let y = tT + 1; y <= tT + 4; y++) { const c = (y - tT) % 3 === 0 ? vit : kB; P.px(cx, y, c); P.px(cx + 1, y, c === vit ? vitM : kM); }
    P.px(cx, tT + 5, vit); P.px(cx + 1, tT + 5, vitM);
  }
  // armarna (2 px, ärm i tröjans färg och händer i hud) efter posen
  const arm = (x0, y0, x1, y1, ljus) => { P.line(x0, y0, x1, y1, ljus ? tB : tM); P.line(x0 + 1, y0, x1 + 1, y1, tM); };
  const hand = (x, y) => { P.px(x, y, hB); P.px(x + 1, y, hM); P.px(x, y + 1, hM); P.px(x + 1, y + 1, hM); };
  const L = bx0 - 2, R = bx1 + 1;
  let handR = null;
  if (pose === 'rest' || pose === 'flagga') {
    arm(L, tT + 1, L, b0 - 1, true); hand(L, b0 - 1);
    if (pose === 'flagga') { arm(R, tT + 1, R + 1, tT - 4, false); hand(R + 1, tT - 5); handR = { x: R + 1, y: tT - 5 }; }
    else { arm(R, tT + 1, R, b0 - 1, false); hand(R, b0 - 1); }
  } else if (pose === 'klappA') { arm(L, tT + 1, L - 1, hT + 2, true); hand(L - 1, hT); arm(R, tT + 1, R + 1, hT + 2, false); hand(R + 1, hT); }
  else if (pose === 'klappB' && !halsdukUpp) { arm(L, tT + 1, cx - 2, hT - 2, true); arm(R, tT + 1, cx, hT - 2, false); hand(cx - 1, hT - 4); }
  else if (pose === 'jubel' || pose === 'klappB') {
    arm(L, tT + 1, L - 2, hT - 2, true); hand(L - 2, hT - 4); arm(R, tT + 1, R + 2, hT - 2, false); hand(R + 2, hT - 4); handR = { x: R + 2, y: hT - 4 };
    if (halsdukUpp) for (let x = L - 1; x <= R + 3; x++) { const r = ((x - L) >> 1) & 1; P.px(x, hT - 5, r ? vit : kL); P.px(x, hT - 4, r ? vitM : kM); }
  } else if (pose === 'suck') { arm(L, tT + 1, hx0 - 2, hT + 1, true); hand(hx0 - 2, hT); arm(R, tT + 1, hx1, hT + 1, false); hand(hx1, hT); }
  kontur(P);
  const sida = (nasta / 32) | 0, plats = nasta++ % 32;
  if (!ARK[sida]) { const c = document.createElement('canvas'); c.width = SW * 32; c.height = SH; ARK[sida] = c.getContext('2d'); }
  ARK[sida].putImageData(P.img, plats * SW, 0);
  return { c: ARK[sida].canvas, sx: plats * SW, hand: handR };
}
// { c, sx, hand }: figuren ligger i c vid (sx, 0), SW×SH; hand = handen som håller flaggan (lokala koordinater)
export function publikBild(i, u, pose) {
  const key = i + pose; let b = RITAD.get(key);
  if (!b) { b = rita(u, pose); RITAD.set(key, b); }
  return b;
}

// ---------- flaggan på stång (två bilder som vajar), stången nertill vid (1, 27) ----------
const FLAGG = new Map();
export function flaggBild(design, fas) {
  const key = design * 2 + fas; let c = FLAGG.get(key); if (c) return c;
  const P = new Pix(17, 28), vit = KBK.vit, vitM = mix(vit, MORK, 0.2), [kL, kB, kM] = ramp(KBK.rod), [sL, sB, sM] = ramp(0x2a2226);
  for (let y = 0; y < 28; y++) { P.px(1, y, y < 2 ? 0xe8c050 : 0xb8aa98); P.px(2, y, y < 2 ? 0xb08820 : 0x7a7068); }
  for (let i = 0; i < 13; i++) {
    const x = 3 + i, dy = ((i + fas * 3) >> 2) & 1, veck = ((i + fas * 3) & 3) === 3;
    for (let j = 0; j < 8; j++) {
      let c2;
      if (design === 1) c2 = j === 3 || j === 4 ? vit : kB;                         // rött med vit rand
      else if (design === 2) c2 = i < 6 ? vit : kB;                                // vitt och rött
      else c2 = j + (12 - i) * 0.6 < 7 ? kB : vit;                                  // rött och vitt på snedden
      if (veck) c2 = c2 === vit ? vitM : c2 === kB ? kM : sM;
      else if (j === 0) c2 = c2 === vit ? vit : c2 === kB ? kL : sL;
      P.px(x, 2 + j + dy, c2);
    }
  }
  kontur(P);
  c = P.flush(); FLAGG.set(key, c); return c;
}

// ---------- småfolket på bortre läktaren och sidoläktarna (3×4, framifrån) ----------
// v: { hud, har, troja }, plus läget: 0 sitter/står, 1 armarna upp, 2 halsduken upp
export function smaFolk(P, x, y, v, lage = 0, mork = 0) {
  const m = (c) => (mork ? mix(c, 0x1a1428, mork) : c);
  const [tL, tB, tM] = ramp(v.troja);
  P.px(x, y, m(mix(v.har, LJUS, 0.15))); P.px(x + 1, y, m(v.har));
  P.px(x, y + 1, m(v.hud)); P.px(x + 1, y + 1, m(mix(v.hud, MORK, 0.25)));
  P.px(x, y + 2, m(tL)); P.px(x + 1, y + 2, m(tB)); P.px(x + 2, y + 2, m(tM));
  P.px(x, y + 3, m(tB)); P.px(x + 1, y + 3, m(tM)); P.px(x + 2, y + 3, m(mix(tM, MORK, 0.2)));
  if (lage === 1) { P.px(x - 1, y, m(v.hud)); P.px(x + 2, y, m(v.hud)); P.px(x - 1, y + 1, m(tL)); P.px(x + 2, y + 1, m(tM)); }
  if (lage === 2) { for (let i = -1; i <= 3; i++) P.px(x + i, y - 1, m(((i + 1) >> 1) & 1 ? KBK.vit : KBK.rodL)); P.px(x - 1, y, m(v.hud)); P.px(x + 3, y, m(v.hud)); }
}
export function smaUtseende(x, y, s, bort) {
  const h1 = hash(x, y, s), h2 = hash(x, y, s + 1), h3 = hash(x, y, s + 2);
  const troja = bort ? (h1 > 0.3 ? bort.troja : bort.byxor ?? 0x5a5a66) : h1 > 0.42 ? KBK.rod : h1 > 0.2 ? 0x2a2226 : h1 > 0.07 ? KBK.vit : [0x3a5a8a, 0x5f7f99][(h2 * 2) | 0];
  return { hud: hex(SKIN[(h2 * SKIN.length) | 0]), har: hex(HAIR[(h3 * 10) | 0]), troja, lage: h3 > 0.9 ? 2 : h3 > 0.84 ? 1 : 0, tom: h2 > 0.95 };
}
