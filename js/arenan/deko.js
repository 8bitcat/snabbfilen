// 🏟️ ARENANS HUS OCH REKVISITA – ritas y-sorterat av scenen (js/scenes/arenan.js): PIXEL ARENA (läktaren med valvbågar,
// tornen, storbildsskärmen, KBK-flaggorna och huvudentrén), SPORTAFFÄREN (skyltfönster med bollar och skridskor),
// SIMHALLEN (glasfasad, vågen på taket), biljettluckan, statyn av KBK-legendaren, fikakiosken, varmkorvsvagnen,
// flaggstängerna med vajande KBK-flaggor, skridskobanans sarg med grind och strålkastare, chokladkiosken, KBK-planens
// bur och mål, skridskor på fötterna, fotbollen och skylten. Cachade bilder (origo = foten), ett pixelkorn.
// Husen i Landets kvalitet (v0.196): tonramper i 4–6 toner, ljuset uppifrån vänster (ljus vänsterkant och överkant,
// skuggsida och skugga under listerna), kontur i en mörkare ton av grannfärgen, inga brusmattor. Arenan har betong i
// ramp, rusticerade pelare med KBK-vepor och lyktor, djupa valv med trappor och vändkors; simhallens glas speglar
// himlen i band och visar bassängen därinne.
import { Pix, SMALL, text, textW, ctxText, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { windowAt } from '../city/facade-kit.js';
import { HUS, KBK, BILJETT, STATY, FIKAT, KORV, RINK, PLAN, CHOKLAD, SKYLT, HALLPLATS } from './karta.js';
import { $t } from '../core/i18n.js';

const { tone, fyll, spr } = PENNOR;
const { VIT, MASS, JARN, ZINK, STEN, TRA, BLAD, BLA } = FARGER;
const GLD = [0x26364e, 0x3a5274, 0x5a7ca4, 0x8eb2d6, 0xcce2f4];   // glas på dagen
const GLN = [0x7a3e14, 0xb06a28, 0xe09a44, 0xffcc78, 0xfff0c4];   // tänt fönster
const GLM = [0x080c18, 0x0e1626, 0x162238, 0x22324e, 0x34486a];   // mörkt glas
function vn(x, y, cell, s) {
  const fx = x / cell, fy = y / cell, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, s), b = hash(ix + 1, iy, s), c = hash(ix, iy + 1, s), d = hash(ix + 1, iy + 1, s);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}

const BETONG = [0x5e6268, 0x767a80, 0x8e9298, 0xa6aab0, 0xbec2c8, 0xd6dae0];   // arenans betong, mörk → ljus
const GLAS = [0x2a4a6a, 0x3a6a94, 0x5a94c0, 0x8ab8dc, 0xb8dcf0, 0xe0f2fc];      // simhallens glas
const INNE = [0x14141a, 0x1c1c24, 0x26262f, 0x30303a, 0x3c3c48];               // mörkret i valven
const VATTEN = [0x1a6a9a, 0x2a88be, 0x48a6d6, 0x7ccaec, 0xb4e6f8];
const KAK = [0x9aaab0, 0xbccace, 0xd6e0e2, 0xecf2f2];
const BLAF = [0x12264a, 0x1e3a5a, 0x2a5080, 0x3a6aa8, 0x5a8ac8, 0x8ab4e0];     // sportaffärens blå panel
const S = new Map();
function bild(key, w, h, ax, ay, fn) { if (S.has(key)) return S.get(key); const P = new Pix(w, h, -ax, -ay); fn(P); const s = { img: P.flush(), ax, ay }; S.set(key, s); return s; }
const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
const skugga = (ctx, x, y, w, a = 0.24) => { ctx.fillStyle = `rgba(20,12,30,${a})`; ctx.fillRect(Math.round(x - w / 2), Math.round(y) - 1, Math.round(w), 3); };
const R = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
const T = (pal, i) => pal[Math.max(0, Math.min(pal.length - 1, i))];
// skylt med fas: ljus överkant, mörk underkant, ram och text med en mörk skuggpixel
function skylt(P, x, y, s, bg, fg) {
  const w = textW(SMALL, s) + 8, x0 = x - (w >> 1);
  P.rect(x0 - 1, y - 1, w + 2, 11, mul(bg, 0.45)); P.rect(x0, y, w, 9, bg); P.hl(x0, y, w, mix(bg, 0xffffff, 0.35)); P.hl(x0, y + 8, w, mul(bg, 0.72));
  text(P, SMALL, s, x0 + 5, y + 3, mul(bg, 0.55)); text(P, SMALL, s, x0 + 4, y + 2, fg);
}
// konturen: kantpixlarna mot det genomskinliga blir en mörkare ton av sin egen färg (aldrig svart)
function kontur(P, f = 0.6) {
  const { w, h, d } = P, A = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) A[i] = d[i * 4 + 3] > 250 ? 1 : 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (A[i] && (!A[i - 1] || !A[i + 1] || !A[i - w] || !A[i + w])) { const k = i * 4; d[k] *= f; d[k + 1] *= f; d[k + 2] *= f; }
  }
}
// fönster i stadens stil (spröjs, smyg, bänk) – facade-kit
const fonster = (P, x, y, w, h, natt, lit = true) => windowAt(P, x, y, w, h, { night: natt, lit, frame: 0xd8dce0, sill: 0xb8bcc2 });
// flagga som vajar: två ränder, ljusare där duken vänder sig mot ljuset, mörkare i vecken
function flagga(P, x, y, w, h, a, b) {
  for (let i = 0; i < w; i++) {
    const s = Math.sin(i / w * Math.PI * 2.2), dy = Math.round(s * 1.2), f = s > 0.45 ? 1.18 : s < -0.45 ? 0.78 : 1;
    for (let j = 0; j < h; j++) { const c = j < (h >> 1) ? a : b; P.px(x + i, y + j + dy, f === 1 ? c : f > 1 ? mix(c, 0xffffff, 0.2) : mul(c, f)); }
    if (i === w - 1) P.vl(x + i, y + dy, h, mul(a, 0.6));
  }
}
function stang(P, x, y0, y1) { for (let y = y0; y < y1; y++) { P.px(x, y, 0xd8dce2); P.px(x + 1, y, 0x8a8e96); } P.rect(x - 1, y0 - 3, 3, 3, MASS[3]); P.px(x - 1, y0 - 3, MASS[4]); P.px(x + 1, y0 - 1, MASS[1]); }
// planteringslåda i betong med en klotbuske (står vid fasadens fot)
function lada(P, x, w) {
  fyll(P, x, -9, x + w - 1, 0, (X, Y) => T(BETONG, Y === -9 ? 5 : X === x ? 4 : X === x + w - 1 ? 1 : Y === 0 ? 1 : (Y === -8 ? 2 : 3)));
  const cx = x + (w >> 1);
  for (let y = -22; y <= -9; y++) for (let X = x - 1; X <= x + w; X++) {
    const dx = (X + 0.5 - cx) / (w / 2 + 1), dy = (y + 0.5 + 15) / 7.5, t = dx * dx + dy * dy;
    if (t < 1) P.px(X, y, tone(BLAD, 0.62 - dx * 0.25 - dy * 0.4 + (hash(X, y, 61) - 0.5) * 0.22, X, y));
  }
}

// ---------- husen (fasaden står på BASE) ----------
function ritaArena(P, Hs, natt) {
  const w = Hs.w, h = Hs.h, cx = w >> 1;
  const ARK = (k) => 28 + k * 86, AW = 56;                       // valvbågarna (k = 4 är entrén)
  const iValv = (k, X, Y) => { const ax = ARK(k), r = AW / 2, ccx = ax + r, ccy = -h + 60 + r; if (X < ax || X > ax + AW || Y > -1) return false; return Y >= ccy || Math.hypot(X - ccx, Y - ccy) <= r; };
  // fasaden: prefabpaneler i övre bandet, rusticerade pelare mellan valven, gesims med KBK-rand, sockel i granit
  fyll(P, 0, -h, w - 1, 0, (X, Y) => {
    const yy = Y + h;
    if (Y >= -8) { const sx = (X % 24); return T(STEN, Y === -8 ? 4 : sx === 23 ? 0 : sx === 0 ? 3 : Y === 0 ? 1 : 2); }
    if (yy < 2) return T(BETONG, 1);                                // skugga under taklisten
    if (yy >= 50 && yy < 56) return yy === 50 ? T(BETONG, 5) : yy === 51 ? T(BETONG, 4) : yy === 52 ? KBK.rodL : yy === 53 ? KBK.rod : yy === 54 ? 0x4a1018 : T(BETONG, 1);
    if (yy < 50) {
      const pr = yy < 25 ? 0 : 1, py = pr ? yy - 25 : yy, pc = Math.floor(X / 38), pxx = X % 38;
      if (py === 24 || pxx === 37) return T(BETONG, 1);
      let i = 3 + (hash(pc, pr, 3) > 0.7 ? 1 : 0) - (hash(pc, pr, 4) > 0.8 ? 1 : 0);
      if (py === 0 || pxx === 0) i++; else if (py === 23) i--;
      return T(BETONG, i);
    }
    let i = 3; const ry = (yy - 56) % 12;                           // pelarna: kvaderfogar var tolfte rad
    if (yy < 58) i = 1;                                              // skugga under gesimsen
    else if (ry === 11) i = 1; else if (ry === 0) i = 4;
    else if (hash(Math.floor(X / 28), Math.floor((yy - 56) / 12), 5) > 0.8) i = 2;
    return T(BETONG, i);
  });
  // valven: ljus båge runt, skuggad smyg till vänster och upptill, ljus smyg till höger, mörk entréhall inne
  for (let k = 0; k < 9; k++) {
    if (k === 4) continue;
    const ax = ARK(k), r = AW / 2, ccx = ax + r, ccy = -h + 60 + r;
    for (let Y = -h + 56; Y <= -1; Y++) for (let X = ax - 3; X <= ax + AW + 3; X++) {
      if (X >= w + 6) continue;
      const inne = iValv(k, X, Y);
      if (!inne) {                                               // bågens omfattning (3 px)
        const dd = Y < ccy ? Math.hypot(X - ccx, Y - ccy) - r : Math.max(ax - X, X - ax - AW);
        if (dd > 0 && dd <= 3 && Y < -8) P.px(X, Y, T(BETONG, dd <= 1 ? (X < ccx ? 5 : 2) : dd <= 2 ? 4 : 3));
        continue;
      }
      const dl = X - ax, dr = ax + AW - X, dt = Y < ccy ? r - Math.hypot(X - ccx, Y - ccy) : 99;
      let c;
      if (dl < 4) c = T(BETONG, dl < 1 ? 0 : 1);                    // vänster smyg i skugga
      else if (dt < 4) c = T(BETONG, dt < 1 ? 0 : 1);               // valvets undersida i skugga
      else if (dr < 3) c = T(BETONG, 3);                            // höger smyg i ljus
      else {
        const u = (Y - (-h + 60)) / (h - 60);
        c = T(INNE, Math.floor(u * 3.2 + bayer(X, Y) * 0.6));
        if (Y === -h + 98 || Y === -h + 99) c = Y === -h + 98 ? 0x4a4a56 : 0x2a2a34;                     // takbalken
        const sx = (X - ax - 8), step = Math.floor((Y + 40) / 4);                                       // trappan upp till läktaren
        if (Y > -40 && Y < -8 && sx > 0 && sx < 40 && sx > step * 4 + 4 && sx < step * 4 + 22) c = (Y + 40) % 4 === 0 ? 0x5a5a68 : (Y + 40) % 4 === 1 ? 0x44444f : 0x34343e;
        if (Y >= -6) c = Y === -6 ? 0x56565f : 0x40404a;            // golvet
        if ((k === 0 || k === 8) && Y > -34 && Y < -1 && (X - ax) % 4 === 2) c = Y === -33 ? 0x8a929e : 0x4a525e;   // stängda grindar
        if (Y > -h + 100 && Y < -h + 104 && (X - ax === 18 || X - ax === 38)) c = natt ? 0xfff0b8 : 0x9a8a62;   // taklampor
        if (k !== 0 && k !== 8 && Y >= -20 && Y < -6) { const t = X - ax - 22; if (t >= 0 && t < 12) c = Y === -20 ? 0x9aa2ae : t % 6 === 0 ? 0x6a727e : Y === -14 ? 0x8a929e : c; }   // vändkors
      }
      P.px(X, Y, c);
    }
    if (!natt) continue;
    for (const lx of [ax + 18, ax + 38]) P.ell(lx, -h + 104, 7, 4, 0xffe0a0, 0.35, 3);
  }
  // pelarna: KBK-vepor på varannan, vägglyktor på de andra
  for (let k = 0; k < 8; k++) {
    const px = ARK(k) + AW + 15, fy = -h + 60;
    if (k === 3 || k === 4) continue;
    if (k % 2 === 0) {
      for (let j = 0; j < 44; j++) for (let i = 0; i < 14; i++) {
        const cut = j >= 40 && Math.abs(i - 6.5) < (j - 39) * 1.6; if (cut) continue;
        let c = ((i >> 1) & 1) ? KBK.svart : KBK.rod;
        if (j < 2) c = 0x3a3a42; else if (j > 8 && j < 20 && Math.hypot(i - 6.5, j - 14) < 5) c = Math.hypot(i - 6.5, j - 14) < 4 ? (j < 13 ? 0xffffff : 0xf4f1ea) : 0xe6be4c;
        if (i === 0) c = mix(c, 0xffffff, 0.18); else if (i === 13) c = mul(c, 0.72);
        P.px(px - 7 + i, fy + j, c);
      }
      for (let j = 2; j < 44; j++) P.darken(px + 7, fy + j, 2, 1, 0.8);   // vepans skugga på pelaren
      text(P, SMALL, 'KBK', px - 5, fy + 26, 0xf4f1ea);
    } else {
      P.rect(px - 2, fy + 6, 5, 8, 0x22242a); P.rect(px - 1, fy + 7, 3, 5, natt ? 0xfff0b8 : 0xd8dce2); P.px(px - 1, fy + 7, 0xffffff); P.rect(px - 3, fy + 5, 7, 1, 0x3a3e46); P.vl(px, fy + 14, 3, 0x3a3e46);
      P.darken(px + 3, fy + 7, 1, 8, 0.82);
    }
  }
  // huvudentrén: glasparti med reflexband, baldakin i KBK-rött med skugga under, stag upp till väggen
  const dx = Hs.door.x0 - Hs.x, dw = Hs.door.x1 - Hs.door.x0, g0 = dx - 16, g1 = dx + dw + 15;
  fyll(P, g0, -47, g1, -1, (X, Y) => {
    if (X <= g0 + 1 || X >= g1 - 1 || Y === -1) return X === g0 ? 0x4a525c : 0x22262c;
    const m = (X - g0 - 2) % 12;
    if (m === 0) return 0x8a96a4; if (m === 1) return 0x3a4048;
    if (Y === -24) return 0x8a96a4; if (Y === -23) return 0x3a4048;
    if (natt) return T(GLN, Y < -40 ? 2 : Y < -24 ? 3 : 4);
    const s = (((X + Y * 1) % 34) + 34) % 34;
    return T(GLD, (Y < -24 ? 3 : 2) + (s < 3 ? 2 : s < 6 ? 1 : 0));
  });
  for (const hx of [dx + (dw >> 1) - 3, dx + (dw >> 1) + 2]) { P.vl(hx, -30, 12, MASS[3]); P.vl(hx + 1, -30, 12, MASS[1]); }
  P.darken(g0 + 2, -46, g1 - g0 - 3, 2, 0.7); P.darken(g0 + 2, -44, g1 - g0 - 3, 1, 0.85);
  fyll(P, dx - 24, -56, dx + dw + 23, -48, (X, Y) => (Y === -56 ? KBK.rodL : Y === -48 ? 0x4a1018 : Y === -49 ? 0x5e1420 : X === dx - 24 ? KBK.rodL : KBK.rod));
  text(P, SMALL, $t('ENTRÉ'), dx + (dw >> 1) - (textW(SMALL, $t('ENTRÉ')) >> 1) + 1, -53, 0x4a1018); text(P, SMALL, $t('ENTRÉ'), dx + (dw >> 1) - (textW(SMALL, $t('ENTRÉ')) >> 1), -54, 0xf4f1ea);
  for (const [a, b] of [[dx - 20, dx - 6], [dx + dw + 19, dx + dw + 5]]) P.line(a, -57, b, -76, 0x3a3e46);
  lada(P, g0 - 22, 16); lada(P, g1 + 7, 16);
  // tornen i ändarna: betong med ljus vänstersida, fönsterband, rött tak med utsprång
  for (const tx of [-6, w - 30]) {
    fyll(P, tx, -h - 30, tx + 35, 0, (X, Y) => { const u = X - tx; if (Y >= -8) return T(STEN, Y === -8 ? 4 : u > 32 ? 1 : 2); return T(BETONG, (u < 3 ? 5 : u > 31 ? 1 : 3) + ((Y + h) % 16 === 15 ? -2 : (Y + h) % 16 === 0 ? 1 : 0)); });
    for (let fy = -h - 20; fy < -20; fy += 24) fonster(P, tx + 12, fy, 12, 12, natt, hash(tx, fy, 7) > 0.35);
    fyll(P, tx - 1, -h - 38, tx + 36, -h - 31, (X, Y) => (Y === -h - 38 ? KBK.rodL : Y === -h - 31 ? 0x4a1018 : X === tx - 1 ? KBK.rodL : X === tx + 36 ? 0x5e1420 : KBK.rod));
    P.darken(tx, -h - 30, 36, 2, 0.75);
  }
  // taklisten över hela fasaden
  fyll(P, -2, -h - 5, w + 1, -h - 1, (X, Y) => T(BETONG, Y === -h - 5 ? 5 : Y === -h - 1 ? 0 : X < 2 ? 4 : 3));
  // storbildsskärmen: ram med fas, lysdioder i rutnät, fästen och skugga på väggen
  const sx0 = cx - 90, sy0 = -h + 8;
  P.darken(sx0 + 3, sy0 + 46, 180, 3, 0.78); P.darken(sx0 + 180, sy0 + 3, 3, 43, 0.78);
  P.rect(sx0, sy0, 180, 46, 0x16161c); P.hl(sx0 + 1, sy0 + 1, 178, 0x6a6a76); P.vl(sx0 + 1, sy0 + 1, 44, 0x5a5a66); P.hl(sx0 + 1, sy0 + 44, 178, 0x2a2a32); P.vl(sx0 + 178, sy0 + 2, 43, 0x2a2a32);
  const LED = natt ? [0x163050, 0x1e3e64] : [0x1c3a5c, 0x26486e];
  for (let y = 0; y < 38; y++) for (let x = 0; x < 172; x++) P.px(cx - 86 + x, sy0 + 4 + y, (x & 1) || (y & 1) ? LED[0] : LED[1]);
  { const s = 'KBK', tw = textW(SMALL, s); text(P, SMALL, s, cx - 60 - (tw >> 1), -h + 22, 0xf4f1ea); text(P, SMALL, '2 – 1', cx - (textW(SMALL, '2 – 1') >> 1), -h + 22, 0xf0c030); text(P, SMALL, 'FC PIX', cx + 56 - (textW(SMALL, 'FC PIX') >> 1), -h + 22, 0xf4f1ea); text(P, SMALL, $t('MATCHDAG'), cx - (textW(SMALL, $t('MATCHDAG')) >> 1), -h + 36, 0xf4f1ea); }
  for (const bx of [sx0 + 30, sx0 + 146]) { P.rect(bx, sy0 + 46, 4, 3, 0x3a3e46); P.hl(bx, sy0 + 46, 4, 0x6a6e78); }
  // skylten PIXEL ARENA på taklisten, med två små strålkastare
  { const s = $t('PIXEL ARENA'), tw = textW(SMALL, s), x0 = cx - (tw >> 1) - 10, y0 = -h - 19;
    P.rect(x0 + 6, y0 + 14, 3, 1 + 4, 0x3a3e46); P.rect(x0 + tw + 11, y0 + 14, 3, 5, 0x3a3e46);
    P.rect(x0, y0, tw + 20, 14, KBK.rod); P.hl(x0, y0, tw + 20, KBK.rodL); P.vl(x0, y0, 14, KBK.rodL); P.hl(x0, y0 + 13, tw + 20, 0x4a1018); P.vl(x0 + tw + 19, y0 + 1, 13, 0x4a1018);
    P.rect(x0 + 2, y0 + 2, tw + 16, 10, 0x1a1414); P.hl(x0 + 2, y0 + 2, tw + 16, 0x0e0a0a);
    text(P, SMALL, s, cx - (tw >> 1) + 1, y0 + 5, 0x5a1220); text(P, SMALL, s, cx - (tw >> 1), y0 + 4, 0xf4f1ea);
    for (const lx of [x0 - 6, x0 + tw + 22]) { P.rect(lx, y0 + 10, 5, 3, 0x2a2c32); P.px(lx + 1, y0 + 10, natt ? 0xfff0b8 : 0xb8bcc4); P.vl(lx + 2, y0 + 13, 6, 0x3a3e46); } }
  kontur(P);
  // flaggorna på taket (efter konturen: tunna saker ska inte bli mörka rakt igenom)
  for (let k = 0; k < 7; k++) { const fx = 60 + k * 100; if (Math.abs(fx - cx) < 70) continue; stang(P, fx, -h - 30, -h - 5); flagga(P, fx + 2, -h - 29, 15, 10, k % 2 ? KBK.rod : KBK.svart, k % 2 ? KBK.svart : KBK.rod); }
}

function ritaSimhall(P, Hs, natt) {
  const w = Hs.w, h = Hs.h, cx = w >> 1, gy1 = -10;
  // glasfasaden: profiler i ljus metall (ljus vänsterkant, skugga till höger), himlen speglas i band upptill,
  // simhallen syns genom glaset nertill (kakel, bassängen med banlinor och simmare, kanten)
  fyll(P, 0, -h, w - 1, gy1, (X, Y) => {
    const m = X % 20, t = (Y + h) % 20;
    if (m === 18 || m === 19 || X === 0) return t === 18 ? ZINK[2] : X === 0 || m === 18 ? ZINK[4] : ZINK[2];
    if (t === 18) return ZINK[4]; if (t === 19) return ZINK[1];
    const diag = (((X + (Y + h) * 0.8) % 74) + 74) % 74;
    let c;
    if (natt) {
      if (Y < -48) c = T(GLM, 1 + ((Y + h) > 30 ? 1 : 0)); else c = inneSim(X, Y, true);
      if (Y < -48 && (Y + h) % 20 === 4 && m % 9 === 3) c = 0xfff0c0;   // taklamporna därinne
      return c;
    }
    if (Y < -48) {                                                  // speglingen: himmel, moln och stan
      let i = 4 - Math.floor((Y + h) / 18);
      if (vn(X, (Y + h) * 2.2, 22, 7) > 0.66) i += 1;
      if (diag < 6) i += 2; else if (diag < 10) i += 1;
      c = T(GLAS, i);
    } else {
      c = inneSim(X, Y, false);
      if (diag < 5) c = mix(c, 0xe0f2fc, 0.45); else if (diag < 9) c = mix(c, 0xe0f2fc, 0.22);
    }
    return c;
  });
  // takkanten (attika) i vit betong och dess skugga på glaset
  fyll(P, -4, -h - 8, w + 3, -h - 1, (X, Y) => T(VIT, Y === -h - 8 ? 4 : Y === -h - 1 ? 0 : Y === -h - 2 ? 1 : X < 0 ? 4 : (X % 40 === 39 ? 1 : 3)));
  P.darken(0, -h, w, 2, 0.72); P.darken(0, -h + 2, w, 1, 0.86);
  // sockeln
  fyll(P, -2, gy1 + 1, w + 1, 0, (X, Y) => T(VIT, Y === gy1 + 1 ? 4 : Y === 0 ? 0 : (X % 30 === 29 ? 1 : X < 0 ? 3 : 2)));
  // entrén: blå dörrar med glasruta och handtag, ett vitt skärmtak
  const dx = Hs.door.x0 - Hs.x, dw = Hs.door.x1 - Hs.door.x0;
  fyll(P, dx - 2, -38, dx + dw + 1, 0, (X, Y) => {
    if (X < dx || X >= dx + dw) return X < dx ? ZINK[4] : ZINK[1];
    const u = X - dx, half = dw >> 1, uu = u < half ? u : u - half;
    if (u === half || u === half - 1) return u === half ? 0x5890e8 : 0x12264a;
    if (Y > -32 && Y < -18 && uu > 3 && uu < half - 4) return natt ? T(GLN, 3) : T(GLD, Y < -27 ? 4 : 2);
    return T(BLA, Y === -38 ? 4 : uu === 0 ? 3 : uu === half - 2 ? 1 : 2);
  });
  for (const hx of [dx + (dw >> 1) - 5, dx + (dw >> 1) + 3]) { P.rect(hx, -20, 3, 1, MASS[3]); P.rect(hx, -19, 3, 1, MASS[1]); }
  fyll(P, dx - 10, -43, dx + dw + 9, -39, (X, Y) => T(VIT, Y === -43 ? 4 : Y === -39 ? 0 : 3));
  P.darken(dx - 8, -38, dw + 18, 2, 0.75);
  // dekalerna på glaset (badhjälpar-ikonerna)
  spr(P, 30, -h + 60, ['...kk...', '..kkkk..', '.kkkkkk.', 'kkkkkkkk', '..kkkk..', '.kk..kk.'], { k: 0xf4f1ea }); spr(P, w - 40, -h + 60, ['.......k', '....kkkk', '.kkkkkkk', 'kkkkkkk.', '.kkkk...', '..kk....'], { k: 0xf4f1ea });
  lada(P, dx - 34, 18); lada(P, dx + dw + 16, 18);
  // vågen på taket i tre toner med skumkrona, skylten SIMHALLEN
  for (let x = 0; x < 64; x++) {
    const yy = -h - 15 - Math.round(Math.sin((x / 64) * Math.PI * 2) * 6), X = cx - 32 + x;
    P.px(X, yy, BLA[4]); P.px(X, yy + 1, BLA[3]); P.px(X, yy + 2, BLA[2]); P.px(X, yy + 3, BLA[2]); P.px(X, yy + 4, BLA[1]);
    if (x % 16 === 3) P.px(X, yy - 1, 0xffffff);
  }
  for (const sx of [cx - 20, cx + 20]) { P.vl(sx, -h - 18, 10, ZINK[1]); P.vl(sx + 1, -h - 18, 10, ZINK[0]); }
  skylt(P, cx, -h - 31, $t('SIMHALLEN'), 0x3a7bd5, 0xf4f1ea);
  kontur(P);
}
// det som syns genom simhallens glas: kakelväggen, bassängen och kanten
function inneSim(X, Y, natt) {
  let c;
  if (Y < -36) { const kt = (Y & 3) === 3 || (X & 3) === 3; c = kt ? KAK[1] : KAK[Y < -44 ? 3 : 2]; if (Y >= -40 && Y < -37) c = (X >> 2) & 1 ? 0x2a6ab0 : KAK[3]; }   // kakel med en blå bård
  else if (Y < -16) {
    const r = Y + 36;
    c = T(VATTEN, 3 - (r > 10 ? 1 : 0) - (r > 16 ? 1 : 0) + ((X + (r & 1) * 3) % 11 === 0 ? 1 : 0));
    if (Y === -29 || Y === -22) c = ((X >> 1) & 1) ? 0xd8343c : 0xf4f1ea;   // banlinorna
    for (const [sx, sy, kc] of [[46, -26, 0xf0c030], [118, -33, 0xd8343c], [212, -25, 0x3a7bd5], [256, -32, 0xf4f1ea]]) if ((X === sx || X === sx + 1) && (Y === sy || Y === sy + 1)) c = Y === sy ? kc : 0xe0a97f;
    if (Y === -36) c = VATTEN[4];
  } else c = Y === -16 ? KAK[3] : (X & 7) === 7 ? KAK[0] : KAK[2];   // bassängkanten
  if (X > 60 && X < 64 && Y > -50 && Y < -16) c = 0x9aa2ae;          // stegen
  if (X >= 236 && X < 246 && Y > -54 && Y < -38) c = (Y === -53 || X === 236) ? 0xf4f1ea : X === 245 ? 0xb4bcc4 : c;   // badvaktsstolen
  c = mix(c, 0x3a6a94, natt ? 0.12 : 0.32);                         // glaset tonar det blågrönt
  return natt ? mix(c, 0xfff0c0, 0.08) : c;
}

function ritaSport(P, Hs, natt) {
  const w = Hs.w, h = Hs.h, cx = w >> 1;
  fyll(P, 0, -h, w - 1, 0, (X, Y) => {
    if (Y >= -7) return T(STEN, Y === -7 ? 4 : X % 22 === 21 ? 0 : Y === 0 ? 1 : 2);
    const pan = X % 22, i = 3 - (X / w > 0.6 ? 1 : 0) + (pan === 0 ? 1 : pan === 21 ? -2 : 0) + ((Y + h) % 12 === 11 ? -1 : 0);
    return T(BLAF, (Y + h) < 3 ? 1 : i);
  });
  fyll(P, -4, -h - 7, w + 3, -h - 1, (X, Y) => T(VIT, Y === -h - 7 ? 4 : Y === -h - 1 ? 0 : X < 0 ? 4 : 3));
  for (const fx of [12, w - 92]) {
    fyll(P, fx - 3, -h + 29, fx + 82, -h + 86, (X, Y) => T(VIT, X === fx - 3 || Y === -h + 29 ? 4 : X === fx + 82 || Y === -h + 86 ? 1 : 3));
    fyll(P, fx, -h + 32, fx + 79, -h + 83, (X, Y) => { if (natt) return T(GLN, 3); const s = (((X + Y) % 40) + 40) % 40; return T(GLD, (Y < -h + 50 ? 4 : 3) + (s < 3 ? 1 : 0)); });
    P.rect(fx, -h + 76, 80, 8, VIT[2]); P.hl(fx, -h + 76, 80, VIT[4]);     // hyllan
    for (let k = 0; k < 4; k++) { const bx = fx + 8 + k * 18, c1 = k === 1 ? 0xf0c030 : 0xf4f1ea; for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const t = Math.hypot(x, y); if (t > 5.3) continue; let c = t > 4.4 ? mul(c1, 0.55) : (x + y < -3 ? mix(c1, 0xffffff, 0.5) : c1); if ((Math.abs(x) + Math.abs(y)) < 2 || (Math.abs(x - 3) + Math.abs(y + 3) < 2 && k !== 1)) c = 0x1a1414; P.px(bx + 5 + x, -h + 70 + y, c); } P.hl(bx, -h + 76, 11, 0x000000, 0.2); }   // bollar
    for (let k = 0; k < 3; k++) { const c1 = [KBK.rod, 0x3a7bd5, 0x46a35a][k], tx = fx + 10 + k * 22; P.rect(tx, -h + 42, 12, 10, c1); P.rect(tx - 3, -h + 42, 3, 5, c1); P.rect(tx + 12, -h + 42, 3, 5, c1); P.hl(tx - 3, -h + 42, 18, mix(c1, 0xffffff, 0.3)); P.vl(tx + 11, -h + 43, 9, mul(c1, 0.7)); P.rect(tx + 4, -h + 42, 4, 2, mul(c1, 0.6)); P.vl(tx + 6, -h + 36, 6, 0x8a8e96); }   // tröjor på galge
    P.rect(fx + 56, -h + 52, 18, 4, 0x3a3a42); P.rect(fx + 56, -h + 56, 18, 2, 0xc8ccd4); P.rect(fx + 58, -h + 46, 14, 6, 0xf4f1ea); P.hl(fx + 58, -h + 46, 14, 0xffffff);   // skridskor
    P.darken(fx, -h + 32, 80, 2, 0.8);
  }
  const dx = Hs.door.x0 - Hs.x, dw = Hs.door.x1 - Hs.door.x0;
  fyll(P, dx - 2, -36, dx + dw + 1, -1, (X, Y) => { if (X < dx || X >= dx + dw || Y === -36) return X < dx || Y === -36 ? VIT[4] : VIT[1]; if (X === dx + (dw >> 1)) return 0x1a2a4a; return natt ? T(GLN, 3) : T(GLD, ((X + Y) % 24 + 24) % 24 < 3 ? 4 : 3); });
  P.px(dx + (dw >> 1) - 3, -18, MASS[3]); P.px(dx + (dw >> 1) + 2, -18, MASS[3]);
  for (let i = -(dw >> 1) - 3; i < (dw >> 1) + 3; i++) for (let j = 0; j < 6; j++) P.px(dx + (dw >> 1) + i, -44 + j + (j === 5 && ((i + 24) % 6 < 3) ? 1 : 0), ((i + 24) / 6 | 0) % 2 ? (j === 0 ? 0xffffff : 0xf4f1ea) : (j === 0 ? 0x5a8ac8 : 0x3a6aa8));   // markis
  P.darken(dx - 2, -38, dw + 4, 2, 0.75);
  skylt(P, cx, -h + 10, $t('SPORTAFFÄREN'), 0xf4f1ea, 0x1e3a5a);
  const boll = ['..kk..', '.kwwk.', 'kwkkwk', 'kwwwwk', '.kwwk.', '..kk..'];
  spr(P, cx - 32 - 6, -h + 11, boll, { k: 0x1a1414, w: 0xf4f1ea }); spr(P, cx + 32, -h + 11, boll, { k: 0x1a1414, w: 0xf4f1ea });
  lada(P, 8, 14); lada(P, w - 22, 14);
  kontur(P);
}
export function husBild(id, natt) {
  const Hs = HUS[id];
  return bild(`hus|${id}|${natt}`, Hs.w + 20, Hs.h + 70, 10, Hs.h + 66, (P) => {
    if (Hs.typ === 'sport') ritaSport(P, Hs, natt);
    else if (Hs.typ === 'arena') ritaArena(P, Hs, natt);
    else if (Hs.typ === 'simhall') ritaSimhall(P, Hs, natt);
  });
}
export function ritaHus(ctx, id, natt, baseY) { const Hs = HUS[id]; put(ctx, husBild(id, natt), Hs.x + 10, baseY + 4); }


// ---------- torget ----------
export function ritaBiljett(ctx, natt) {
  const { x, y } = BILJETT;
  skugga(ctx, x, y, 34);
  put(ctx, bild('biljett|' + natt, 48, 60, 24, 56, (P) => {
    fyll(P, -15, -36, 15, 0, (X, Y) => (X === -15 || X === 15 ? 0x4a1414 : tone([0x4a1414, KBK.rod, KBK.rodL, 0xc04a58, 0xd87080], 0.5 - (X + 15) * 0.006 + (Y % 7 === 0 ? -0.15 : 0), X, Y)));
    for (let j = 0; j < 5; j++) P.hl(-18 + j, -41 + j, 37 - j * 2, j === 4 ? 0x1a1414 : j % 2 ? 0xf4f1ea : KBK.svart);
    P.rect(-10, -30, 20, 14, natt ? 0xffe8a0 : 0xb8e4f4); P.box(-10, -30, 20, 14, VIT[3]); P.hl(-10, -16, 20, TRA[3]);
    P.rect(-2, -27, 4, 5, 0x3a2a2a); P.px(-1, -27, 0xf0cfae); P.px(0, -27, 0xf0cfae); P.rect(-2, -24, 4, 2, KBK.rod);
    const s = $t('BILJETTER'), w = textW(SMALL, s) + 6; P.rect(-(w >> 1), -50, w, 9, 0xf4f1ea); P.box(-(w >> 1), -50, w, 9, KBK.rod); text(P, SMALL, s, -(w >> 1) + 3, -48, KBK.rod);
  }), x, y);
}
export function ritaStaty(ctx) {
  const { x, y } = STATY;
  skugga(ctx, x, y, 30);
  put(ctx, bild('staty', 40, 70, 20, 66, (P) => {
    P.rect(-14, -12, 28, 12, STEN[2]); P.hl(-14, -12, 28, STEN[4]); P.rect(-14, -1, 28, 1, STEN[0]); P.rect(-10, -8, 20, 5, MASS[2]); P.hl(-9, -7, 18, MASS[1]);   // sockeln med plaketten
    const B = [0x3a4a38, 0x4a5e48, 0x5a7258, 0x6e8a6a];   // ärgad brons
    P.rect(-3, -50, 7, 14, B[2]); P.rect(-3, -50, 2, 14, B[3]); P.rect(-5, -48, 2, 9, B[2]); P.rect(5, -52, 2, 11, B[2]); P.px(6, -53, B[2]);   // kroppen, armarna
    for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2; P.px(Math.round(Math.cos(an) * 4), -56 + Math.round(Math.sin(an) * 4), B[1]); } P.rect(-3, -59, 7, 6, B[2]); P.px(-2, -57, B[0]); P.px(2, -57, B[0]);   // huvudet
    P.rect(-3, -36, 3, 12, B[1]); P.rect(1, -36, 3, 10, B[2]); P.rect(3, -27, 5, 3, B[1]);   // benen, sparkande fot
    for (let a = 0; a < 12; a++) { const an = a / 12 * Math.PI * 2; P.px(10 + Math.round(Math.cos(an) * 3), -26 + Math.round(Math.sin(an) * 3), B[3]); } P.px(10, -26, B[0]);   // bollen
  }), x, y);
}
export function ritaKiosk(ctx, K, typ, natt) {
  const { x, y } = K;
  skugga(ctx, x, y, 44);
  put(ctx, bild('kiosk|' + typ + natt, 64, 66, 32, 62, (P) => {
    const A1 = typ === 'fika' ? 0x3a7bd5 : 0x8a4a2a, A2 = 0xf4f1ea;
    fyll(P, -20, -34, 20, 0, (X, Y) => (X === -20 || X === 20 ? 0x5a3a20 : tone([0x5a3a20, 0x86562e, 0xae7640, 0xd29a5c, 0xe8b880], 0.55 - (X + 20) * 0.004 + ((X % 6) === 0 ? -0.12 : 0), X, Y)));
    P.rect(-14, -28, 28, 12, natt ? 0xffe8a0 : 0xb8e4f4); P.box(-14, -28, 28, 12, VIT[3]); P.rect(-16, -16, 32, 3, TRA[3]); P.hl(-16, -16, 32, TRA[4]);
    for (let j = 0; j < 7; j++) for (let i = -24 + j; i < 24 - j; i++) P.px(i, -42 + j, ((i + 24) / 6 | 0) % 2 ? A2 : A1);
    P.hl(-24, -35, 48, mul(A1, 0.6)); for (let i = -24; i < 24; i += 6) P.px(i + 3, -34, A1);
    P.rect(-1, -30, 3, 4, 0x3a2a2a); P.px(0, -30, 0xf0cfae); P.px(1, -30, 0xf0cfae); P.rect(-2, -26, 5, 2, A1);
    const s = typ === 'fika' ? $t('FIKAT') : $t('VARM CHOKLAD'), w = textW(SMALL, s); P.rect(-(w >> 1) - 3, -50, w + 6, 8, 0xf4f1ea); text(P, SMALL, s, -(w >> 1), -48, A1);
    if (typ === 'fika') { P.rect(-10, -14, 5, 4, 0xf4f1ea); P.rect(-4, -14, 6, 3, 0xd8a050); P.rect(4, -14, 5, 4, 0x3a7bd5); } else { P.rect(-8, -14, 5, 4, 0xf4f1ea); P.px(-7, -15, 0xf4f1ea); P.rect(2, -14, 6, 4, 0x6a4a2a); P.hl(2, -15, 6, 0xf4f1ea); }
  }), x, y);
}
export function ritaKorvgubbe(ctx, t) {
  const { x, y } = KORV;
  skugga(ctx, x, y, 26);
  put(ctx, bild('korvvagn', 36, 40, 18, 36, (P) => { P.rect(-12, -18, 24, 12, 0xf4f1ea); P.hl(-12, -18, 24, 0xffffff); P.rect(-12, -7, 24, 2, 0xd8343c); for (const wx of [-9, 6]) { P.rect(wx, -4, 4, 4, 0x1c1a20); P.px(wx + 1, -3, 0x8a8a94); } P.rect(-10, -24, 20, 6, 0x3a3a42); P.hl(-10, -24, 20, 0x6a6a72); P.rect(-8, -23, 16, 4, 0xd8a050); for (let k = 0; k < 4; k++) P.rect(-7 + k * 4, -22, 3, 2, 0xc8663a); P.vl(-12, -34, 16, 0x3a3a42); P.vl(11, -34, 16, 0x3a3a42); for (let i = -14; i < 14; i++) P.rect(i, -36, 1, 3 + ((i + 14) % 4 === 0 ? 1 : 0), ((i + 14) / 4 | 0) % 2 ? 0xd8343c : 0xf4f1ea); }), x, y);
  if (Math.floor(t * 2) % 3 === 0) R(ctx, 'rgba(255,255,255,.5)', x + 2, y - 28 - (Math.floor(t * 4) % 3), 1, 2);
}
export function ritaFlagga(ctx, x, y, t) {
  skugga(ctx, x, y, 8);
  R(ctx, '#c8ccd4', x - 1, y - 70, 3, 70); R(ctx, '#f4f1ea', x, y - 70, 1, 68); R(ctx, '#e6be4c', x - 2, y - 73, 5, 3);
  for (let i = 0; i < 22; i++) { const sv = Math.round(Math.sin(t * 5 + i * 0.4) * 1.5), h = 12 - Math.round(i * 0.25); R(ctx, (i >> 2) % 2 ? hex(KBK.rod) : hex(KBK.svart), x + 2 + i, y - 66 + sv - (h >> 1) + 6, 1, h); }
}
// skridskobanans sarg: framsidan (södra) och kortsidorna ritas av scenen y-sorterat; norra sargen med grinden
export function ritaSarg(ctx, sida) {
  const { x0, y0, x1, y1, grind } = RINK;
  const rail = (xa, xb, y) => { R(ctx, '#f4f1ea', xa, y - 10, xb - xa, 10); R(ctx, '#ffffff', xa, y - 10, xb - xa, 1); R(ctx, '#d8343c', xa, y - 4, xb - xa, 2); R(ctx, '#2a5aa8', xa, y - 7, xb - xa, 1); R(ctx, '#c8ccd4', xa, y - 1, xb - xa, 1); for (let x = xa; x < xb; x += 16) R(ctx, '#8a8e94', x, y - 10, 1, 10); };
  if (sida === 'norr') { rail(x0, grind[0], y0 + 2); rail(grind[1], x1, y0 + 2); R(ctx, '#3a3a42', grind[0] - 1, y0 - 12, 2, 14); R(ctx, '#3a3a42', grind[1] - 1, y0 - 12, 2, 14); R(ctx, '#f4f1ea', grind[0] + 1, y0 - 10, 2, 8); }
  else if (sida === 'soder') rail(x0, x1, y1 + 2);
  else { for (let y = y0; y < y1; y++) { R(ctx, '#f4f1ea', x0 - 2, y, 3, 1); R(ctx, '#f4f1ea', x1 - 1, y, 3, 1); if (y % 16 === 0) { R(ctx, '#8a8e94', x0 - 2, y, 3, 1); R(ctx, '#8a8e94', x1 - 1, y, 3, 1); } } }
}
export function ritaStralkastare(ctx, x, y, natt) { skugga(ctx, x, y, 8); R(ctx, '#3a3a42', x - 1, y - 60, 3, 60); R(ctx, '#646e7a', x, y - 60, 1, 58); R(ctx, '#1c2026', x - 6, y - 68, 13, 8); for (let k = 0; k < 3; k++) R(ctx, natt ? '#fff0a0' : '#c8ccd4', x - 5 + k * 4, y - 66, 3, 4); R(ctx, '#1c2026', x - 4, y - 2, 9, 2); }
export function ritaBur(ctx, sida) {
  const { x0, y0, x1, y1, grind } = PLAN;
  const net = (xa, xb, y, h) => { for (let x = xa; x < xb; x += 3) R(ctx, 'rgba(140,150,160,.55)', x, y - h, 1, h); for (let yy = y - h; yy < y; yy += 3) R(ctx, 'rgba(140,150,160,.55)', xa, yy, xb - xa, 1); for (let x = xa; x <= xb; x += 24) R(ctx, '#3a4a3a', x - 1, y - h - 2, 2, h + 2); R(ctx, '#3a4a3a', xa, y - h - 2, xb - xa, 1); };
  if (sida === 'norr') { net(x0, grind[0], y0 + 2, 28); net(grind[1], x1, y0 + 2, 28); R(ctx, '#3a4a3a', grind[0] - 1, y0 - 28, 2, 30); R(ctx, '#3a4a3a', grind[1] - 1, y0 - 28, 2, 30); }
  else if (sida === 'soder') net(x0, x1, y1 + 2, 28);
  else { for (let y = y0; y < y1; y += 3) { R(ctx, 'rgba(140,150,160,.55)', x0 - 1, y, 1, 1); R(ctx, 'rgba(140,150,160,.55)', x1, y, 1, 1); } for (let y = y0 - 28; y < y0; y += 3) { R(ctx, 'rgba(140,150,160,.55)', x0 - 1, y, 1, 1); R(ctx, 'rgba(140,150,160,.55)', x1, y, 1, 1); } }
}
export function ritaMal(ctx) {
  const { x, y } = PLAN.mal;
  skugga(ctx, x, y + 22, 12, 0.15);
  R(ctx, '#f4f1ea', x - 1, y - 24, 3, 48); R(ctx, '#f4f1ea', x - 1, y - 24, 12, 3); R(ctx, '#f4f1ea', x - 1, y + 21, 12, 3); R(ctx, '#f4f1ea', x + 9, y - 24, 3, 48);
  for (let yy = y - 22; yy < y + 22; yy += 3) for (let xx = x + 2; xx < x + 10; xx += 3) R(ctx, 'rgba(244,241,234,.5)', xx, yy, 1, 1);
}
export function ritaBoll(ctx, x, y, h = 0, r = 0) {
  R(ctx, 'rgba(20,12,30,.25)', x - 3, y, 6, 1);
  const Y = y - 3 - h;
  for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2; R(ctx, '#f4f1ea', x + Math.round(Math.cos(an) * 3), Y + Math.round(Math.sin(an) * 3), 1, 1); }
  R(ctx, '#f4f1ea', x - 2, Y - 2, 5, 5); R(ctx, '#1a1414', x - 1 + Math.round(Math.cos(r) * 1), Y - 1 + Math.round(Math.sin(r) * 1), 2, 2); R(ctx, '#1a1414', x + 1 - Math.round(Math.cos(r)), Y + 1, 1, 1);
}
export function ritaSkridskor(ctx, x, y, dir) { const s = dir === 'left' ? -1 : 1; R(ctx, '#c8ccd4', x - 5, y, 4, 1); R(ctx, '#c8ccd4', x + 1, y, 4, 1); R(ctx, '#f4f1ea', x - 5 + (s < 0 ? 1 : 0), y - 1, 3, 1); R(ctx, '#f4f1ea', x + 2, y - 1, 3, 1); }
export function ritaIsspar(ctx, spar) { for (const s of spar) { ctx.fillStyle = `rgba(160,200,230,${(s.a * 0.6).toFixed(2)})`; ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 1); } }
export function ritaSkylt(ctx) {
  const { x, y } = SKYLT, s = $t('ARENATORGET'), w = textW(SMALL, s) + 16;
  skugga(ctx, x, y, 6); R(ctx, '#5a5e66', x - 1, y - 22, 2, 22); R(ctx, '#1a1414', x - (w >> 1) - 1, y - 37, w + 2, 16); R(ctx, '#f4ecd8', x - (w >> 1), y - 36, w, 14);
  ctxText(ctx, SMALL, s, x - (w >> 1) + 11, y - 33, '#1a1414'); R(ctx, hex(KBK.rod), x - (w >> 1) + 3, y - 33, 5, 8); R(ctx, '#1a1414', x - (w >> 1) + 3, y - 29, 5, 2);
}
export function ritaHallplats(ctx) { const { x, y } = HALLPLATS; R(ctx, '#1c2026', x, y - 26, 2, 26); R(ctx, '#2a5aa8', x - 6, y - 34, 14, 9); R(ctx, '#f4ecd8', x - 5, y - 33, 12, 7); R(ctx, '#2a5aa8', x - 3, y - 31, 8, 1); R(ctx, '#2a5aa8', x - 3, y - 29, 6, 1); R(ctx, '#2a5aa8', x - 3, y - 28, 8, 1); }
export function ritaChoklad(ctx, natt) { ritaKiosk(ctx, CHOKLAD, 'choklad', natt); }
export function ritaFikat(ctx, natt) { ritaKiosk(ctx, FIKAT, 'fika', natt); }
export const _p = { put, bild };
