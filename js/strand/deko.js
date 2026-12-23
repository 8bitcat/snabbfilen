// 🏖️ PIXELSTRANDENS HUS OCH REKVISITA – ritas y-sorterat av scenen (js/scenes/strand.js): STRANDKIOSKEN med glasstruten
// på taket, de sex BADHYTTERNA, badvaktens stol, volleybollnätet och bollen, SANDSLOTTET som växer del för del, badbryggan
// med trampolinen, bojen, handdukarna, duschen, lyktorna med ljusslingan, måsarna, snäckorna och skyltarna.
// Cachade bilder (origo = foten), ett pixelkorn, ljuset uppifrån vänster, kontur i en mörk ton av grannfärgen.
import { Pix, SMALL, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { personSprite } from '../core/people.js';
import { KIOSK, HYTTER, TORN, NAT, BRYGGA, TRAMP, BOJ, DUSCH, HALLPLATS, SKYLT, LYKTOR, LYKT_Y, G, TW, strandlinje, snett } from './karta.js';
import { $t } from '../core/i18n.js';

const { fyll, spr } = PENNOR;
const { VIT, MASS, JARN, TRA } = FARGER;
const PL = [0x4a3220, 0x6e4c30, 0x92693e, 0xb08452, 0xcaa06a, 0xe2c08c];        // solblekt trä
const TURK = [0x145a6c, 0x1c7488, 0x2aa0b4, 0x5cc4cc, 0xa4e4e0];
const ROD = [0x6e141c, 0xa8242c, 0xd8343c, 0xf06a60, 0xffb0a0];
const GUL = [0x8a5e08, 0xc89018, 0xf0b428, 0xffd860, 0xfff0a8];
const S1 = [0x9a7848, 0xc2a068, 0xdcbe84, 0xf0d8a4, 0xfff0cc];                  // fuktig sand (slottet)
// badhytternas färger (mörk → ljus)
const HYTT = [
  [0x7a1c22, 0xb03038, 0xd84a4c, 0xf07a70], [0x8a6410, 0xc89420, 0xf0bc3c, 0xffdc78], [0x1c4a86, 0x2c6cb4, 0x4a92d8, 0x84bcf0],
  [0x1e6a58, 0x349280, 0x5cb8a0, 0x94dcc4], [0x8a2c5c, 0xc05088, 0xe67cae, 0xf8b0d0], [0x8e8a80, 0xc0bcb2, 0xe4e0d6, 0xfaf8f2],
];
const S = new Map();
function kontur(P) {
  const W = P.w, H = P.h, d = P.d, ny = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (d[i + 3]) continue;
    for (const [ax, ay] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const xx = x + ax, yy = y + ay;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      const j = (yy * W + xx) * 4;
      if (d[j + 3] < 255) continue;
      ny.push(i, mix(mul((d[j] << 16) | (d[j + 1] << 8) | d[j + 2], 0.34), 0x2a1c1e, 0.5)); break;
    }
  }
  for (let k = 0; k < ny.length; k += 2) { const i = ny[k], c = ny[k + 1]; d[i] = c >> 16; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = 255; }
}
// fn = bilden, efter = det som inte ska ha kontur (skuggor)
function bild(key, w, h, ax, ay, fn, efter) { if (S.has(key)) return S.get(key); const P = new Pix(w, h, -ax, -ay); fn(P); kontur(P); efter?.(P); const s = { img: P.flush(), ax, ay }; S.set(key, s); return s; }
const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
const R = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
export const ellSkugga = (ctx, cx, cy, rx, ry, a = 0.22) => { ctx.fillStyle = `rgba(58,36,30,${a})`; for (let j = -ry; j <= ry; j++) { const half = Math.round(rx * Math.sqrt(1 - (j / (ry + 0.5)) ** 2)); if (half > 0) ctx.fillRect(Math.round(cx) - half, Math.round(cy) + j, half * 2, 1); } };
const husSkugga = (P, w) => { for (let y = 1; y <= 4; y++) for (let x = 2 - y; x < w + 8 - y * 2; x++) if (y < 4 || bayer(x, y) < 0.5) P.px(x, y, 0x2a1c22, 0.3); };
function skylt(P, s, cx, y, bg, fg, ram = fg) { const tw = textW(SMALL, s); P.rect(cx - (tw >> 1) - 5, y, tw + 10, 11, bg); P.box(cx - (tw >> 1) - 5, y, tw + 10, 11, ram); text(P, SMALL, s, cx - (tw >> 1), y + 3, fg); }

// ---------- STRANDKIOSKEN ----------
// bakdelen (väggen, hyllan i luckan) → biträdet (ritas av scenen, klippt till luckan) → framdelen (disken, markisen)
const LX = KIOSK.lucka.x0 - KIOSK.x, LW = KIOSK.lucka.x1 - KIOSK.lucka.x0;
const kioskBak = (natt, oppen) => bild(`kiosk|${natt}|${oppen}`, KIOSK.w + 40, 122, 16, 114, (P) => {
  const w = KIOSK.w, h = KIOSK.h;
  fyll(P, 0, -h, w - 1, 0, (X, Y) => {                                                       // stående panel i vitt och turkos
    if (Y > -5) return Y === -4 ? PL[4] : Y === 0 ? PL[0] : PL[2];                             // träsockeln
    const k = X % 8, tur = ((X >> 3) & 1) === 0;
    const r = tur ? TURK : [VIT[0], VIT[1], VIT[2], VIT[3], VIT[4]];
    let i = tur ? 2 : 3; if (k === 7) i -= 2; else if (k === 0) i += 1; else if (X > w - 5) i -= 1; if (Y < -h + 3) i -= 1;
    return r[Math.max(0, Math.min(4, i))];
  });
  // taket: lågt sadeltak med spån, och en list med tandad kant
  for (let j = 0; j < 13; j++) for (let x = -9 + j; x < w + 9 - j; x++) {
    const kx = x + 9 - j, last = w + 17 - j * 2; let i = 2;
    if (j === 12) i = 4; else if (kx === 0) i = 3; else if (kx === last) i = 0; else if (j % 3 === 0) i = 1; else if ((x + ((j / 3) | 0) * 4) % 8 === 0) i = 1; else if (j % 3 === 2) i = 3;
    P.px(x, -h - 1 - j, ROD[i]);
  }
  P.hl(-9, -h, w + 18, ROD[0]);
  // glasstruten på taket
  const cx = 19, ty = -h - 13;
  for (let j = 0; j < 19; j++) { const hw = Math.round((18 - j) * 0.42) + 1; for (let x = -hw; x <= hw; x++) P.px(cx + x, ty - 19 + j + 2, ((x + j) % 4 === 0 || (x - j + 40) % 4 === 0) ? 0xb87830 : x < -1 ? 0xf0c078 : 0xdca050); }
  const kula = (kx, ky, r, c) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 1) P.px(kx + x, ky + y, -x - y > r * 0.7 ? mix(c, 0xffffff, 0.5) : x + y > r * 0.6 ? mul(c, 0.78) : c); };
  kula(cx - 6, ty - 21, 6, 0xf8b4c8); kula(cx + 6, ty - 21, 6, 0xfff4d8); kula(cx, ty - 29, 6, 0x8a5434);
  P.rect(cx - 1, ty - 38, 3, 3, ROD[2]); P.px(cx - 1, ty - 38, ROD[4]);
  // skylten på taket
  const s = $t('STRANDKIOSKEN'), tw = textW(SMALL, s), sx = 38;
  for (const q of [sx + 6, sx + tw + 2]) P.rect(q, -h - 16, 2, 6, PL[1]);
  P.rect(sx, -h - 27, tw + 12, 13, VIT[3]); P.hl(sx, -h - 27, tw + 12, VIT[4]); P.hl(sx, -h - 15, tw + 12, VIT[1]); P.box(sx + 1, -h - 26, tw + 10, 11, TURK[2]); text(P, SMALL, s, sx + 6, -h - 23, ROD[2]);
  // luckan: mörkt inne, hylla med strutar, saftflaskor och en lampa
  P.rect(LX - 3, -44, LW + 6, 30, PL[1]); P.hl(LX - 3, -44, LW + 6, PL[3]); P.rect(LX, -42, LW, 27, oppen ? (natt ? 0xe8b868 : 0x6a4a34) : TURK[1]);
  if (oppen) {
    for (let x = 0; x < LW; x++) for (let y = 0; y < 27; y++) if (bayer(x, y) < 0.35 && x > 2) P.px(LX + x, -42 + y, natt ? 0xf4d088 : 0x5a3c2a);
    P.hl(LX, -31, LW, PL[3]); P.hl(LX, -30, LW, PL[0]);
    for (let k = 0; k < 9; k++) { const x = LX + 3 + k * 6; if (k > 2 && k < 6) continue; const c = [0xf8b4c8, 0x9ad66a, 0xffe08a, 0, 0, 0, 0x4a92d8, 0xf07e24, 0xd8343c][k]; if (k < 3) { P.rect(x, -37, 4, 3, c); P.px(x, -37, 0xffffff); P.rect(x + 1, -34, 2, 3, 0xdca050); } else { P.rect(x, -37, 3, 6, c); P.px(x, -36, 0xffffff); P.rect(x + 1, -39, 1, 2, VIT[3]); } }
  } else { for (let y = -40; y < -16; y += 4) P.hl(LX, y, LW, TURK[0]); text(P, SMALL, $t('STÄNGT'), LX + ((LW - textW(SMALL, $t('STÄNGT'))) >> 1), -31, VIT[4]); }
  // griffeltavlan till höger om luckan
  const bx = LX + LW + 5; P.rect(bx, -40, w - bx - 3, 26, PL[1]); P.rect(bx + 1, -39, w - bx - 5, 24, 0x26302c);
  spr(P, bx + 3, -37, ['.pp.', 'pppp', '.oo.', '.oo.', '..o.'], { p: 0xf8b4c8, o: 0xdca050 }); for (let k = 0; k < 4; k++) { P.hl(bx + 9, -36 + k * 6, w - bx - 15, 0xd8d4c8); P.hl(bx + 9, -34 + k * 6, w - bx - 18, 0x8a948c); }
  spr(P, bx + 3, -30, ['rrrr', 'rrrr', '.rr.'], { r: 0xf06a60 }); spr(P, bx + 3, -25, ['yyyy', 'yyyy', 'yyyy'], { y: 0xffd860 });
  // livbojen på väggen till vänster
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const q = Math.hypot(x, y); if (q <= 6.3 && q > 2.7) P.px(11 + x, -28 + y, ((Math.atan2(y, x) + Math.PI) / (Math.PI / 2) + 0.5 | 0) % 2 ? VIT[4] : ROD[2]); }
}, (P) => husSkugga(P, KIOSK.w));
const kioskFram = () => bild('kioskfram', KIOSK.w + 40, 70, 16, 66, (P) => {
  P.rect(LX - 6, -17, LW + 12, 5, PL[3]); P.hl(LX - 6, -17, LW + 12, PL[5]); P.hl(LX - 6, -13, LW + 12, PL[1]);                       // disken
  for (let k = 0; k < 3; k++) { P.rect(LX + 4 + k * 5, -21, 3, 4, [0xf8b4c8, 0xfff4d8, 0x9ad66a][k]); P.px(LX + 4 + k * 5, -21, 0xffffff); }          // smakburkarna
  P.rect(LX + LW - 11, -23, 7, 6, 0xa8dce8); P.rect(LX + LW - 11, -23, 7, 1, 0xe8f8fc); P.rect(LX + LW - 10, -20, 5, 3, 0xe85a5a);                 // melonskålen
  // randig markis med rundad volang
  for (let j = 0; j < 12; j++) for (let x = LX - 9; x < LX + LW + 9; x++) {
    const q = x - LX + 9, rand = ((q / 6) | 0) & 1, k = q % 6; if (j > 9 && (k === 0 || k === 5)) continue; if (j > 10 && (k < 2 || k > 3)) continue;
    const r = rand ? VIT : ROD; P.px(x, -53 + j, j === 0 ? r[4] : j === 8 ? r[1] : j > 8 ? r[rand ? 2 : 1] : r[rand ? 3 : 2]);
  }
});
export function ritaKiosk(ctx, natt, oppen, bitrade) {
  put(ctx, kioskBak(natt, oppen), KIOSK.x, KIOSK.y);
  if (oppen && bitrade) { ctx.save(); ctx.beginPath(); ctx.rect(KIOSK.lucka.x0, KIOSK.y - 42, LW, 26); ctx.clip(); bitrade(ctx, (KIOSK.lucka.x0 + KIOSK.lucka.x1) / 2, KIOSK.y - 3); ctx.restore(); }
  put(ctx, kioskFram(), KIOSK.x, KIOSK.y);
}

// ---------- BADHYTTERNA ----------
export function ritaHytt(ctx, H, natt, opp = false) {
  put(ctx, bild(`hytt|${H.f}|${natt}|${opp}`, H.w + 20, 76, 8, 70, (P) => {
    const w = H.w, h = H.h, F = HYTT[H.f], cx = w >> 1;
    fyll(P, 0, -h, w - 1, 0, (X, Y) => {
      const k = X % 6, vit = ((X / 6) | 0) & 1;
      if (Y > -4) return Y === -3 ? PL[4] : PL[1];
      let i = k === 5 ? 1 : k === 0 ? 3 : 2; if (X > w - 4) i = Math.max(0, i - 1); if (Y < -h + 3) i = Math.max(0, i - 1);
      return vit && H.f !== 5 ? [VIT[1], VIT[2], VIT[3], VIT[4]][i] : F[i];
    });
    // gaveln och det brutna taket
    for (let j = 0; j < 17; j++) { const hw = Math.round((17 - j) * (w / 2 + 3) / 17); for (let x = -hw; x <= hw; x++) { const kant = Math.abs(x) > hw - 3; P.px(cx + x, -h - j, kant ? (x < 0 ? VIT[4] : VIT[1]) : j < 2 ? F[1] : (x + 60) % 6 === 5 ? F[1] : F[2]); } }
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y < 12) P.px(cx + x, -h - 5 + y, x * x + y * y > 6 ? VIT[4] : natt ? 0xffe080 : 0x5a86a8);   // rundfönstret
    P.rect(cx - 1, -h - 21, 2, 5, VIT[3]); P.rect(cx + 1, -h - 21, 6, 4, HYTT[(H.f + 2) % 5][2]); P.hl(cx + 1, -h - 21, 6, HYTT[(H.f + 2) % 5][3]);          // vimpeln
    // dörren: persienn, hjärta och trappsteg (öppen = mörk springa och krok)
    P.rect(cx - 9, -30, 18, 28, VIT[1]); P.rect(cx - 8, -29, 16, 27, opp ? 0x3a2a24 : F[2]);
    if (opp) { P.rect(cx - 8, -29, 5, 27, F[1]); P.vl(cx - 8, -29, 27, F[3]); P.rect(cx + 1, -22, 5, 9, 0xf4f1ea); P.rect(cx + 1, -19, 5, 2, ROD[2]); }
    else { for (let y = -20; y < -5; y += 3) { P.hl(cx - 6, y, 12, F[3]); P.hl(cx - 6, y + 1, 12, F[1]); } spr(P, cx - 2, -27, ['w.w.w', 'wwwww', '.www.', '..w..'], { w: VIT[4] }); P.px(cx + 5, -15, MASS[3]); P.px(cx + 5, -14, MASS[1]); }
    P.rect(cx - 11, -2, 22, 4, PL[3]); P.hl(cx - 11, -2, 22, PL[5]); P.hl(cx - 11, 1, 22, PL[1]);
    P.rect(cx - 3, -h + 1, 7, 7, VIT[4]); text(P, SMALL, String(H.f + 1), cx - 1, -h + 2, F[0]);
  }, (P) => { husSkugga(P, H.w); }), H.x, H.y);
}

// ---------- badvaktens stol ----------
export function ritaTorn(ctx, natt) {
  ellSkugga(ctx, TORN.x + 5, TORN.y + 1, 20, 4);
  put(ctx, bild(`torn|${natt}`, 70, 96, 30, 90, (P) => {
    for (const [x0, x1] of [[-13, -9], [11, 7]]) for (let j = 0; j < 44; j++) { const x = Math.round(x0 + (x1 - x0) * j / 44); P.rect(x - 1, -j, 4, 1, j % 11 === 0 ? VIT[1] : VIT[3]); P.px(x - 1, -j, VIT[4]); P.px(x + 2, -j, VIT[1]); }
    for (let k = 0; k < 5; k++) { const y = -6 - k * 8; P.rect(-10 + k, y, 21 - k * 2, 2, VIT[2]); P.hl(-10 + k, y, 21 - k * 2, VIT[4]); }
    P.rect(-14, -48, 29, 5, ROD[2]); P.hl(-14, -48, 29, ROD[3]); P.hl(-14, -44, 29, ROD[0]);                                             // sitsen
    P.rect(-14, -66, 3, 18, VIT[3]); P.rect(12, -66, 3, 18, VIT[2]); P.rect(-11, -66, 23, 7, ROD[2]); P.hl(-11, -66, 23, ROD[3]);               // ryggen
    P.rect(-3, -65, 7, 5, VIT[4]); P.rect(0, -65, 1, 5, ROD[2]); P.rect(-2, -63, 5, 1, ROD[2]);                                         // korset
    P.rect(18, -86, 2, 88, JARN[3]); P.rect(20, -86, 14, 9, ROD[2]); P.rect(20, -81, 14, 4, GUL[2]); P.hl(20, -86, 14, ROD[3]);                 // badflaggan (röd och gul: badvakt på plats)
  }), TORN.x, TORN.y);
}

// ---------- volleybollnätet ----------
// nätet ritas i NATBITAR lodräta remsor så att folk kan stå både framför och bakom det. bit 0 = längst bort (till höger)
export const NATBITAR = 4;
export const natFot = (k) => NAT.y1 - (NAT.y1 - NAT.y0) * (NATBITAR - 1 - k) / NATBITAR;
let NATBILD = null;
export function ritaNat(ctx, bit) {
  const { x, y0, y1 } = NAT, xa = snett(y1), xb = snett(y0), n = xb - xa, D = y1 - y0, ax = 8 - xa, ay = D + 50;
  if (!NATBILD) {   // (utan kontur – den skulle fylla maskorna)
    const P = new Pix(n + 16, D + 56, -ax, -ay), dy = (i) => -Math.round(D * i / n);
    for (let i = 0; i <= n; i++) {
      const X = xa + i, h = Math.max(1, dy(i) - dy(i + 1));
      for (let q = 0; q < h; q++) {
        const Y = dy(i) - q;
        for (let m = 3; m < 21; m++) if (m % 5 === 2 || i % 4 === 0) P.px(X, Y - 41 + m, m % 5 === 2 ? 0xf4f1ea : 0xc8ccce, 0.9);
        P.px(X, Y - 42, 0x5a5560); P.rect(X, Y - 41, 1, 3, 0xfffdf7); P.px(X, Y - 39, 0xb8c4ca); P.px(X, Y - 20, 0xfffdf7);
      }
    }
    for (const [X, Y] of [[xb, -D], [xa, 0]]) { P.rect(X - 3, Y - 43, 6, 44, 0x3a261c); P.rect(X - 2, Y - 42, 4, 42, PL[3]); P.vl(X - 2, Y - 42, 42, PL[5]); P.vl(X + 1, Y - 42, 42, PL[1]); P.rect(X - 2, Y - 43, 4, 4, ROD[2]); P.hl(X - 2, Y - 43, 4, ROD[3]); }
    NATBILD = P.flush();
  }
  const w = NATBILD.width, cut = (k) => (k <= 0 ? w : k >= NATBITAR ? 0 : Math.round(ax + xb - n * k / NATBITAR)), x1 = cut(bit), x0 = cut(bit + 1);
  if (bit === NATBITAR - 1) ellSkugga(ctx, x + xa + 5, y1 + 1, 7, 1, 0.2);
  if (!bit) ellSkugga(ctx, x + xb + 5, y0 + 1, 7, 1, 0.2);
  ctx.drawImage(NATBILD, x0, 0, x1 - x0, NATBILD.height, x - ax + x0, y1 - ay, x1 - x0, NATBILD.height);
}
// ett eget strandparasoll: kupol i sex våder med vågig kant, trästång och skuggan bredvid
const PARAS = [[0xd8343c, 0xfffdf7], [0x3a7bd5, 0xfffdf7], [0xf0b428, 0xfffdf7], [0x46a35a, 0xfffdf7]];
export function ritaStrandparasoll(ctx, x, y, i) {
  ellSkugga(ctx, x + 14, y + 3, 20, 5, 0.2);
  put(ctx, bild(`strandparasoll|${i}`, 56, 68, 28, 62, (P) => {
    P.rect(-1, -42, 3, 42, PL[3]); P.vl(-1, -42, 42, PL[5]); P.vl(1, -42, 42, PL[1]);
    const Hh = 17, B = 22;
    for (let xx = -B; xx <= B; xx++) {
      const e = Math.sqrt(1 - (xx / (B + 0.6)) ** 2), topp = -36 - Math.round(Hh * e), kant = -36 + Math.round(e * 4);
      for (let yy = topp; yy <= kant + 1; yy++) {
        const u = Math.min(1, Math.max(0.001, (yy - topp + (1 - e) * Hh) / (Hh + 4 * e))), a = Math.max(-1, Math.min(1, xx / (B * Math.sqrt(1 - (1 - u) ** 2) + 0.6)));
        const v = (Math.asin(a) + Math.PI / 2) / Math.PI * 6, k = Math.min(5, Math.floor(v)), fr = v - Math.floor(v);
        if (yy === kant + 1 && (fr < 0.28 || fr > 0.72)) continue;
        const c = PARAS[i][k & 1], l = -xx * 0.045 - (yy + 42) * 0.05;
        P.px(xx, yy, yy >= kant ? mul(c, 0.78) : l > 0.62 ? mix(c, 0xffffff, 0.32) : l < -0.5 ? mul(c, 0.82) : fr < 0.07 ? mul(c, 0.86) : c);
      }
    }
    P.rect(-1, -56, 3, 3, PL[5]); P.px(1, -55, PL[2]);
  }), x, y);
}
export function ritaBoll(ctx, x, y, markY, r = 0) {
  ellSkugga(ctx, x, markY, 5, 1, 0.26);
  put(ctx, bild(`boll|${(Math.floor(r) % 4 + 4) % 4}`, 14, 14, 7, 7, (P) => {
    const k = (Math.floor(r) % 4 + 4) % 4;
    for (let yy = -5; yy <= 5; yy++) for (let xx = -5; xx <= 5; xx++) {
      if (xx * xx + yy * yy > 27) continue;
      const a = ((Math.atan2(yy, xx) + Math.PI + k * Math.PI / 6) / (Math.PI / 3) | 0) % 3, c = [0xfff8ec, 0xffd03a, 0x3a86dc][a], l = -xx - yy;
      P.px(xx, yy, l > 5 ? mix(c, 0xffffff, 0.45) : l < -4 ? mul(c, 0.72) : c);
    }
  }), x, y);
}

// ---------- SANDSLOTTET ----------
// del = betyget (1–3) på varje byggsteg: muren, tornen, borgen, vallgraven, flaggan. Högre betyg = fler detaljer.
export function ritaSlott(ctx, x, y, del) {
  const nyckel = del.join('');
  if (!del.length) {   // bara en påbörjad sandhög med hink och spade
    put(ctx, bild('slott0', 50, 30, 25, 24, (P) => { for (let j = 0; j < 7; j++) { const hw = 15 - Math.round(j * j * 0.28); for (let xx = -hw; xx <= hw; xx++) P.px(xx - 3, -j, xx < -hw + 3 || j === 6 ? S1[4] : xx > hw - 4 ? S1[1] : hash(xx, j, 5) > 0.8 ? S1[2] : S1[3]); } hink(P, 14, 0); spade(P, -17, 0); }), x, y); return;
  }
  put(ctx, bild(`slott|${nyckel}`, 70, 74, 35, 66, (P) => {
    const [mur = 0, torn = 0, borg = 0, grav = 0, flagga = 0] = del;
    if (grav) for (let j = -5; j <= 6; j++) for (let xx = -31; xx <= 31; xx++) { const e = (xx / 31) ** 2 + (j / 6.4) ** 2; if (e < 1 && e > 0.56) P.px(xx, j, e > 0.92 ? S1[0] : grav > 1 ? (hash(xx, j, 7) > 0.82 ? 0xdff4f2 : j < 0 ? 0x3c9eba : 0x52b4c6) : S1[0]); }
    const block = (x0, w, h, y0 = 0, tinnar = 1) => {
      fyll(P, x0, y0 - h, x0 + w - 1, y0, (X, Y) => { const q = X - x0; let i = q < 2 ? 4 : q > w - 3 ? 1 : q > w - 6 ? 2 : 3; if (Y === y0) i = 0; if ((Y - y0) % 5 === 0 && q > 1) i = Math.max(1, i - 1); if (hash(X, Y, 9) > 0.93) i = Math.max(0, i - 1); return S1[i]; });
      if (tinnar) for (let q = 0; q < w; q++) if (q % 4 < 2) P.rect(x0 + q, y0 - h - 2, 1, 2, q < 2 ? S1[4] : q > w - 4 ? S1[2] : S1[3]);
    };
    if (borg) { const h = 20 + borg * 5; block(-8, 17, h, -4); if (borg > 1) { for (let j = 0; j < 9; j++) P.hl(-7 + Math.round(j * 0.8), -4 - h - 3 - j, 15 - Math.round(j * 1.6), j < 1 ? S1[1] : S1[3]); P.vl(-6, -4 - h - 3, 1, S1[4]); } P.rect(-1, -h + 2, 3, 5, S1[0]); if (borg > 2) { P.rect(-5, -h + 9, 2, 4, S1[0]); P.rect(5, -h + 9, 2, 4, S1[0]); snack(P, 0, -h + 11); } }
    if (mur) { block(-19, 39, 8 + mur * 2, 0); P.rect(-3, -8, 7, 8, S1[0]); P.rect(-2, -9, 5, 1, S1[0]); if (mur > 1) for (let q = -15; q < 17; q += 6) if (Math.abs(q) > 4) snack(P, q, -6); if (mur > 2) for (let yy = -7; yy < 0; yy += 2) P.hl(-2, yy, 5, 0x6e4c30); }
    if (torn) for (const x0 of [-23, 14]) { const h = 15 + torn * 4; block(x0, 10, h, 1); if (torn > 1) for (let j = 0; j < 8; j++) P.hl(x0 + 1 + Math.round(j * 0.55), 1 - h - 3 - j, Math.max(1, 8 - Math.round(j * 1.1)), j ? S1[3] : S1[1]); P.rect(x0 + 4, -h + 7, 2, 4, S1[0]); if (torn > 2) { P.px(x0 + 3, -h + 13, 0xf8b4c8); P.px(x0 + 6, -h + 13, 0xf8b4c8); P.px(x0 + 4, -h + 14, 0xfff8ec); } }
    if (flagga) { const h = 24 + borg * 5 + (borg > 1 ? 8 : 0); P.rect(0, -h - 13, 1, 14, 0x6e4c30); P.rect(1, -h - 13, 7 + flagga, 5, ROD[2]); P.hl(1, -h - 13, 7 + flagga, ROD[3]); if (flagga > 1) P.rect(3, -h - 12, 3, 3, GUL[3]); if (flagga > 2) for (const x0 of [-19, 18]) { const q = 15 + torn * 4 + (torn > 1 ? 9 : 0); P.vl(x0, -q - 8, 9, 0x6e4c30); P.rect(x0 + 1, -q - 8, 5, 3, TURK[3]); } }
  }, (P) => { for (let j = 1; j < 5; j++) for (let xx = -14; xx < 30 - j * 2; xx++) if (!del[3] && P.d[((j + 66) * P.w + xx + 35) * 4 + 3] === 0) P.px(xx, j, 0x3a241e, 0.24); }), x, y);
}
const snack = (P, x, y) => { P.px(x, y, 0xfff8ec); P.px(x + 1, y, 0xf0bcb0); P.px(x, y + 1, 0xe8a898); };
function hink(P, x, y) { P.rect(x - 4, y - 8, 9, 8, ROD[2]); P.vl(x - 4, y - 8, 8, ROD[3]); P.vl(x + 4, y - 8, 8, ROD[0]); P.hl(x - 5, y - 9, 11, ROD[4]); P.rect(x - 2, y - 6, 4, 3, GUL[3]); for (let k = -4; k <= 4; k++) P.px(x + k, y - 9 - Math.round(Math.sqrt(16 - k * k)), VIT[2]); }
function spade(P, x, y) { P.rect(x, y - 13, 2, 9, GUL[2]); P.rect(x - 1, y - 14, 4, 2, GUL[3]); P.rect(x - 1, y - 5, 4, 5, TURK[2]); P.px(x - 1, y - 5, TURK[4]); }
export function ritaHink(ctx, x, y) { ellSkugga(ctx, x + 2, y, 7, 1); put(ctx, bild('hink', 24, 26, 12, 22, (P) => hink(P, 0, 0)), x, y); }
export function ritaSpade(ctx, x, y) { put(ctx, bild('spade', 14, 24, 6, 20, (P) => spade(P, 0, 0)), x, y); }

// ---------- badbryggan (marklagret: ritas under allt som står på den) ----------
export function ritaBrygga(ctx) {
  const [px0, py0, px1, py1] = BRYGGA.plan, w = px1 - px0;
  put(ctx, bild('brygga', w + 30, BRYGGA.y1 - BRYGGA.y0 + 30, 24, 4, (P) => {
    const bx = BRYGGA.x0 - px0, bw = BRYGGA.x1 - BRYGGA.x0, dy = py0 - BRYGGA.y0, L = py1 - BRYGGA.y0;
    const bord = (x0, x1, y) => { const r = Math.floor(y / 7), ry = y % 7; for (let x = x0; x < x1; x++) { let i = hash(r, x0, 11) > 0.6 ? 3 : hash(r, x0, 11) < 0.15 ? 5 : 4; if (ry === 6) i = 0; else if (ry === 0) i = Math.min(5, i + 1); else if (ry === 5) i -= 1; else if (hash(x >> 3, y, 12) > 0.88) i -= 1; if (x === x0) i = 5; if (x === x1 - 1) i = 1; if ((x === x0 + 3 || x === x1 - 4) && ry === 3) i = 0; P.px(x, y, PL[i]); } };
    // pålarna sticker upp vid kanterna
    for (let y = 0; y < dy; y++) bord(bx, bx + bw, y);
    for (let y = dy; y < L; y++) bord(0, w, y);
    for (let x = 0; x < w; x++) for (let k = 0; k < 6; k++) P.px(x, L + k, k === 0 ? PL[1] : k === 5 ? PL[0] : (x % 16 < 5 ? PL[2] : mix(PL[0], 0x1d5c86, 0.45)));         // framkanten med pålar
    // trampolinen: vit bräda med blå matta på två stag
    const tx = TRAMP.x - px0, ty = TRAMP.y - BRYGGA.y0;
    P.rect(tx - 20, ty - 6, 38, 7, VIT[3]); P.hl(tx - 20, ty - 6, 38, VIT[4]); P.hl(tx - 20, ty, 38, VIT[0]); P.rect(tx - 18, ty - 5, 30, 4, TURK[2]); for (let x = tx - 17; x < tx + 11; x += 3) P.px(x, ty - 4, TURK[4]); P.rect(tx + 12, ty - 7, 4, 9, JARN[3]);
    // stegen ner i vattnet
    for (const q of [w - 12, w - 4]) { P.rect(q, L - 8, 2, 15, JARN[4]); P.px(q, L - 8, 0xffffff); } P.hl(w - 12, L - 2, 9, JARN[3]); P.hl(w - 12, L + 3, 9, JARN[3]);
  }), px0, BRYGGA.y0);
}
// pålarna med rep längs bryggan (i höjd med folk)
export function ritaPale(ctx, x, y) { put(ctx, bild('pale', 12, 24, 6, 18, (P) => { P.rect(-2, -14, 5, 16, PL[2]); P.vl(-2, -14, 16, PL[4]); P.vl(2, -14, 16, PL[0]); P.rect(-2, -15, 5, 2, PL[5]); P.rect(-2, -10, 5, 2, 0xe8dcc0); P.hl(-2, -8, 5, 0xa89878); }), x, y); }

// ---------- i vattnet ----------
export function ritaBoj(ctx, t, tagen) {
  const dy = Math.round(Math.sin(t * 1.8) * 1.4), x = BOJ.x, y = BOJ.y;
  put(ctx, bild(`boj|${tagen}`, 26, 44, 13, 38, (P) => {
    for (let j = 0; j < 12; j++) { const hw = Math.round(9 * Math.sqrt(1 - ((j - 5) / 7.4) ** 2)); for (let xx = -hw; xx <= hw; xx++) P.px(xx, -j, j > 4 && j < 8 ? (xx < 0 ? VIT[4] : VIT[2]) : xx < -hw + 3 ? ROD[3] : xx > hw - 4 ? ROD[0] : ROD[2]); }
    P.rect(-1, -28, 3, 17, JARN[3]); P.vl(-1, -28, 17, JARN[4]); P.rect(2, -28, 9, 7, tagen ? 0x46a35a : GUL[2]); P.hl(2, -28, 9, tagen ? 0x8ad49a : GUL[4]); if (tagen) spr(P, 4, -27, ['....w', 'w..w.', '.ww..'], { w: 0xffffff });
  }), x, y + dy);
  R(ctx, '#bfeadc', x - 13, y + 1 + dy, 7, 1); R(ctx, '#bfeadc', x + 7, y + 1 + dy, 6, 1); R(ctx, '#eefaf4', x - 8, y + 2 + dy, 16, 1);
}
// linan med flöten som visar hur långt ut man får simma
export function ritaBadlina(ctx, x0, x1, y, t) { for (let x = Math.ceil(x0 / 14) * 14; x < x1; x += 14) { const yy = y + Math.round(Math.sin(t * 1.4 + x * 0.05) * 1.2), k = (x / 14) & 1; R(ctx, '#e8dcc0', x - 7, yy + 1, 14, 1); R(ctx, k ? '#d8343c' : '#fffdf7', x - 3, yy - 1, 6, 4); R(ctx, k ? '#f06a60' : '#ffffff', x - 3, yy - 1, 6, 1); R(ctx, '#25719a', x - 3, yy + 3, 6, 1); } }
// vågorna: skumkanten som sköljer upp på sanden och drar sig tillbaka, långa krön som rullar in, och solglitter
export function ritaVagor(ctx, vx0, vx1, t, natt) {
  const x0 = Math.max(0, vx0 | 0), x1 = Math.min(1398, vx1 | 0);
  const sv = Math.sin(t * 0.75) * 0.5 + 0.5;
  for (let x = x0; x < x1; x++) {
    const l = strandlinje(x), up = Math.round(sv * 7 + Math.sin(x / 27 + t * 0.5) * 1.6 + Math.sin(x / 7) * 0.6);
    ctx.fillStyle = 'rgba(150,214,210,.55)'; ctx.fillRect(x, l - up + 1, 1, up + 1);                                                 // den tunna vattenhinnan
    ctx.fillStyle = hash(x, Math.floor(t * 2), 21) > 0.16 ? '#fffdf7' : '#dff4f2'; ctx.fillRect(x, l - up, 1, hash(x >> 1, 3, 22) > 0.55 ? 2 : 1);      // skummet
  }
  for (let k = 0; k < 5; k++) {                                                                                                     // krönen som rullar in mot land
    const u = (t * 0.055 + k / 5) % 1, d = Math.round((1 - u) * 104) + 6, a = Math.min(1, u * 4) * (u > 0.94 ? (1 - u) / 0.06 : 1);
    if (a <= 0.05) continue;
    for (let x = x0; x < x1; x += 1) {
      const n = hash(x >> 4, k + Math.floor(t * 0.055 + k / 5) * 7, 23); if (n < 0.34) continue;
      const y = strandlinje(x) + d + Math.round(Math.sin(x / 24 + k * 2) * 2);
      if (y > TH_SYN) continue;
      ctx.fillStyle = u > 0.72 ? `rgba(255,253,247,${(a * 0.95).toFixed(2)})` : `rgba(190,234,224,${(a * 0.8).toFixed(2)})`; ctx.fillRect(x, y, 1, u > 0.8 ? 2 : 1);
      ctx.fillStyle = `rgba(29,92,134,${(a * 0.4).toFixed(2)})`; ctx.fillRect(x, y + (u > 0.8 ? 2 : 1), 1, 1);
    }
  }
  const cyc = Math.floor(t * 4), n = Math.round((x1 - x0) / 9);
  for (let i = 0; i < n; i++) { const x = x0 + Math.floor(hash(i, cyc, 24) * (x1 - x0)), y = strandlinje(x) + 8 + Math.floor(hash(i, cyc, 25) * 130); if (hash(i, cyc, 26) < 0.55) continue; ctx.fillStyle = natt ? '#cfe0ff' : '#ffffff'; ctx.fillRect(x, y, hash(i, cyc, 27) > 0.6 ? 3 : 1, 1); }
}
const TH_SYN = 466;

// ---------- handdukar, liggande folk, glass ----------
export function ritaHandduk(ctx, h, i) {
  put(ctx, bild(`handduk|${i}`, 52, 22, 26, 14, (P) => {
    fyll(P, -21, -9, 20, 4, (x, y) => { const k = Math.floor((x + 21) / 5) % 2; let c = h.f[k]; if (x < -19 || x > 18) c = (y & 1) ? h.f[0] : h.f[1]; if (y === -9) c = mix(c, 0xffffff, 0.35); if (y === 4) c = mul(c, 0.72); if ((x + y * 3) % 17 === 0) c = mul(c, 0.92); return c; });
    P.rect(-19, -8, 9, 10, mix(h.f[1], 0xffffff, 0.4)); P.hl(-19, -8, 9, 0xffffff); P.hl(-19, 1, 9, mul(h.f[1], 0.7)); P.vl(-10, -8, 10, mul(h.f[1], 0.8));     // kudden
  }, (P) => { for (let x = -19; x < 24; x++) P.px(x, 5, 0x3a241e, 0.26); }), h.x, h.y);
}
// en figur som ligger på rygg: samma sprite vriden ett kvarts varv (pixlarna står kvar i rutnätet)
export function ritaLiggande(ctx, x, y, look, glas = true) {
  const s = personSprite(glas ? { ...look, glasses: 'sun' } : look, 'down', 0);
  ctx.save(); ctx.translate(Math.round(x) - 21, Math.round(y) + 10); ctx.rotate(-Math.PI / 2); ctx.drawImage(s, 0, 0); ctx.restore();
}
export function ritaGlass(ctx, x, y, typ = 'glass') {
  if (typ === 'melon') { put(ctx, bild('melonbit', 12, 10, 6, 8, (P) => { for (let j = 0; j < 5; j++) P.hl(-4 + j, -1 - (4 - j) + 0, 9 - j * 2, 0); for (let j = 0; j < 5; j++) P.hl(-j, -6 + j, j * 2 + 1, 0xf05a5a); P.hl(-5, -1, 11, 0x3a9a4a); P.hl(-5, -2, 11, 0xd8f0c0); P.px(-1, -4, 0x2a1c1e); P.px(1, -3, 0x2a1c1e); }), x, y); return; }
  put(ctx, bild('strut', 12, 16, 6, 12, (P) => { for (let j = 0; j < 6; j++) { const hw = Math.max(0, 2 - (j >> 1)); P.hl(-hw, -5 + j, hw * 2 + 1, j % 2 ? 0xb87830 : 0xf0c078); } P.rect(-3, -8, 7, 3, 0xf8b4c8); P.rect(-2, -10, 5, 3, 0xfff4d8); P.px(-2, -10, 0xffffff); P.px(-3, -8, 0xffdce8); P.px(1, -11, ROD[2]); }), x, y);
}

// ---------- lyktorna och ljusslingan ----------
export function ritaLykta(ctx, x, tand) {
  ellSkugga(ctx, x + 3, LYKT_Y + 1, 5, 1);
  put(ctx, bild(`lykta|${tand}`, 20, 70, 10, 64, (P) => { P.rect(-1, -50, 3, 51, TURK[1]); P.vl(-1, -50, 51, TURK[3]); P.rect(-3, -3, 7, 4, TURK[0]); P.hl(-3, -3, 7, TURK[2]); P.rect(-4, -60, 9, 10, tand ? 0xffe8a0 : 0xd8e8ec); P.vl(-4, -60, 10, tand ? 0xfff8dc : 0xffffff); P.vl(4, -60, 10, tand ? 0xf0b850 : 0xa8c0c8); P.hl(-5, -61, 11, TURK[1]); P.hl(-3, -62, 7, TURK[2]); P.hl(-5, -50, 11, TURK[1]); }), x, LYKT_Y);
}
const LAMPF = ['#ffd860', '#f06a60', '#5cc4cc', '#f8b4d0', '#9ad66a'];
export function ritaSlinga(ctx, cx, vw, t, tand) {
  for (let k = 0; k < LYKTOR.length - 3; k++) {                                       // (längst i öster är det tomt: där står skylten och hållplatsen)
    const a = LYKTOR[k], b = LYKTOR[k + 1]; if (b < cx || a > cx + vw) continue;
    const y0 = LYKT_Y - 60, n = b - a, h = (x) => y0 + Math.round(Math.sin((x - a) / n * Math.PI) * 9 + Math.sin(t * 0.9 + k) * 0.8 * Math.sin((x - a) / n * Math.PI));
    for (let x = a; x < b; x++) R(ctx, '#3a3a3e', x, h(x));
    for (let x = a + 8, i = 0; x < b - 4; x += 12, i++) { const y = h(x), pa = tand && Math.floor(t * 1.5 + i) % 7 !== 0; R(ctx, '#3a3a3e', x, y + 1); R(ctx, pa || !tand ? LAMPF[i % 5] : '#7a6a5a', x - 1, y + 2, 3, 3); R(ctx, '#ffffff', x - 1, y + 2); if (pa) { ctx.fillStyle = 'rgba(255,230,160,.22)'; ctx.fillRect(x - 3, y, 7, 7); } }
  }
}

// ---------- dusch, skylt, hållplats ----------
export function ritaDusch(ctx, pa, t) {
  const { x, y } = DUSCH; ellSkugga(ctx, x, y + 1, 12, 2);
  put(ctx, bild('dusch', 40, 74, 22, 68, (P) => { P.rect(-13, -1, 27, 4, PL[3]); for (let k = -13; k < 14; k += 5) P.vl(k, -1, 4, PL[1]); P.hl(-13, -1, 27, PL[5]); P.rect(0, -58, 4, 58, PL[2]); P.vl(0, -58, 58, PL[4]); P.vl(3, -58, 58, PL[0]); P.rect(-11, -58, 12, 2, JARN[4]); P.rect(-14, -57, 7, 4, JARN[3]); P.hl(-14, -57, 7, 0xe0e6ea); P.rect(-1, -34, 5, 5, TURK[2]); P.px(0, -33, 0xffffff); }), x, y);
  if (pa) for (let k = 0; k < 14; k++) { const u = (t * 2.2 + k / 14) % 1; R(ctx, `rgba(223,244,242,${(0.95 - u * 0.4).toFixed(2)})`, x - 14 + (k * 3) % 7, y - 52 + u * 50, 1, 3); }
}
export function ritaSkylt(ctx) {
  const { x, y } = SKYLT;
  put(ctx, bild('skylt', 120, 60, 60, 52, (P) => {
    const s = $t('PIXELSTRANDEN'), w = textW(SMALL, s) + 14, L = -(w >> 1);
    for (const q of [L + 4, L + w - 7]) { P.rect(q, -34, 3, 34, PL[2]); P.vl(q, -34, 34, PL[4]); }
    P.rect(L, -44, w, 22, TURK[1]); P.box(L, -44, w, 22, VIT[4]); P.hl(L + 1, -43, w - 2, TURK[3]); for (let q = 0; q < w - 4; q++) P.rect(L + 2 + q, -27 + (Math.sin(q / 4) > 0 ? 0 : 1), 1, 3, 0xf0d8a4);
    text(P, SMALL, s, L + 7, -38, 0xfff6dc);
  }), x, y);
}
export function ritaHallplats(ctx) { const { x, y } = HALLPLATS; ellSkugga(ctx, x + 2, y, 5, 1); put(ctx, bild('hpl', 24, 50, 12, 46, (P) => { P.rect(-1, -36, 2, 36, JARN[2]); P.vl(-1, -36, 36, JARN[4]); P.rect(-8, -42, 17, 12, 0x2a5aa8); P.hl(-8, -42, 17, 0x6a9ae0); P.rect(-6, -40, 13, 7, 0xf4ecd8); P.hl(-4, -38, 9, 0x2a5aa8); P.hl(-4, -36, 6, 0x2a5aa8); P.rect(-5, -24, 10, 10, 0xf4ecd8); for (let k = 0; k < 3; k++) P.hl(-3, -22 + k * 3, 6, 0x8a8478); }), x, y); }

// ---------- måsarna ----------
export function ritaMas(ctx, x, y, dir, flyg, t) {
  if (!flyg) {
    ellSkugga(ctx, x, y + 1, 5, 1);
    const pick = Math.sin(t * 2 + x) > 0.86;
    put(ctx, bild(`mas|${dir}|${pick}`, 24, 18, 12, 14, (P) => { const p = (xx, yy, c) => P.px(dir < 0 ? -xx : xx, yy, c); const rows = pick ? ['..........', '...gggg...', '.kgggggww.', '...wwwwwww', '....oo..wy'] : ['.......ww.', '...gggwwk y', '.kggggwww.', '...wwwww..', '....o.o...']; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = { w: 0xfffdf7, g: 0xa8b4c0, k: 0x2a2c34, y: GUL[2], o: 0xe08a30 }[r[i]]; if (c) p(i - 5, j - 5, c); } }); }), x, y);
    return;
  }
  const f = Math.floor(t * 7) % 2;
  put(ctx, bild(`masf|${f}`, 26, 14, 13, 7, (P) => { P.rect(-2, -1, 6, 3, 0xfffdf7); P.px(4, 0, GUL[2]); for (let k = 1; k < 9; k++) { const yy = f ? -Math.round(k * 0.6) : Math.round(k * 0.35) - 1; P.rect(-1 - k, yy, 1, 2, k > 6 ? 0x3a3c46 : 0xc4ced8); P.rect(1 + k, yy, 1, 2, k > 6 ? 0x3a3c46 : 0xc4ced8); } }), x, y);
}

// ---------- snäckorna man plockar (större än markens) ----------
export const SNACKART = {
  mussla: ['.rrr.', 'rprpr', 'prprp', '.ppp.'], bla: ['.bb..', 'bBBb.', 'bBBBb', '.bbb.'], strand: ['..w..', '.wsw.', 'wswsw', '.www.'],
  horn: ['w....', 'wo...', 'owoo.', '.oowo', '..oo.'], stjarna: ['..o..', '..o..', 'ooyoo', '.ooo.', '.o.o.'], parla: ['.lll.', 'lsssl', 'lsWsl', '.lll.'],
};
export const SNACKFARG = { r: 0xf8b4a8, p: 0xe88a80, b: 0x3a4868, B: 0x6a86b8, w: 0xfff8ec, s: 0xe0ccb0, o: 0xf09048, y: 0xffd060, l: 0xb8a4d8, W: 0xffffff };
export function ritaSnacka(ctx, x, y, typ, t) {
  put(ctx, bild(`snacka|${typ}`, 12, 12, 6, 8, (P) => spr(P, -2, -5, SNACKART[typ], SNACKFARG)), x, y);
  if (Math.sin(t * 2.4 + x) > 0.72) { R(ctx, '#ffffff', x + 3, y - 8, 1, 3); R(ctx, '#ffffff', x + 2, y - 7, 3, 1); }
}
export function snackBild(typ, k = 4) { const r = SNACKART[typ], c = document.createElement('canvas'); c.width = 7 * k; c.height = 7 * k; const x = c.getContext('2d'); r.forEach((q, j) => { for (let i = 0; i < q.length; i++) { const f = SNACKFARG[q[i]]; if (f != null) { x.fillStyle = hex(f); x.fillRect((i + 1) * k, (j + 1) * k, k, k); } } }); return c.toDataURL(); }
export { G, TW, HYTTER };
