// 🎅 TOMTELANDETS HUS OCH REKVISITA – ritas y-sorterat av scenen (js/scenes/tomtelandet.js): TOMTEMORS BAGERI (knuttimrad
// stuga med polkagrisstolpar), TOMTENS VERKSTAD (stor röd lada med brutet tak, gröna kryssportar och kugghjul),
// TOMTENS STUGA (falröd med vita knutar, krans på dörren och en julbock), den stora JULGRANEN med blinkande ljus och
// klappar, brevlådan för önskelistor, släden, renarna i hagen, staketet, lyktorna, skylten, hållplatsen och norrskenet.
// Snögubben och elden lånas från Skidbacken (js/skidbacken/deko.js), granarna ritar scenen med Skidbackens ritaGran.
//
// Samma hantverk som nya Landet (js/landet/hus.js, deko.js, djur.js): tonramper [mörk … ljus] med Bayer-dither bara i
// övergångarna, ljuset uppifrån vänster, kontur i en mörkare ton av grannfärgen (aldrig svart) och slagskugga på snön.
// Husen har knutar, snötak med snökant och istappar, ljusslingor under takfoten, fönster med spröjs, gardiner,
// adventsljusstakar och fönsterlådor med granris. Allt är cachade bilder (origo = foten) som målas en gång.
import { Pix, SMALL, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { PENNOR, FARGER } from '../tassbacken/hus.js';
import { ritaSnogubbe as skidSnogubbe, ritaEld as skidEld } from '../skidbacken/deko.js';
import { SNOGUBBE as SKID_SNOGUBBE, ELD as SKID_ELD } from '../skidbacken/karta.js';
import { BAGERI, VERKSTAD, TOMTESTUGA, JULGRAN, BREVLADA, ELD, SNOGUBBE, SLADE, RENHAGE, SKYLT, HALLPLATS, SNO } from './karta.js';
import { $t } from '../core/i18n.js';

const { tone, fyll } = PENNOR;
const { VIT, FALU, SKIF, TAKR, MASS, JARN, ZINK, STEN, BLAD, RODT, GRONB, TERR } = FARGER;
const TIMMER = [0x3a2212, 0x5c3a1e, 0x7e5430, 0xa07244, 0xc4925c];
const TRAE = [0x35211a, 0x573822, 0x7c532e, 0xa37442, 0xc6975e];
const DORR = [0x4a1a12, 0x6e2a1a, 0x8e3a24, 0xac5032, 0xc86e4a];
const GRAN = [0x0a2016, 0x123422, 0x1c4c30, 0x2a6642, 0x40825a];
const MURT = [0x4e1e14, 0x74301e, 0x96462c, 0xb46040, 0xcc7e5a];
const GULD = [0x6a4a10, 0x9a7018, 0xd0a030, 0xf0c848, 0xfff0a0];
const HALM = [0x6a4e1c, 0x96742a, 0xc09c40, 0xe0c060, 0xf4e098];
const GLD = [0x26364e, 0x3a5274, 0x5a7ca4, 0x8eb2d6, 0xcce2f4];   // glas på dagen
const GLN = [0x7a3e14, 0xb06a28, 0xe09a44, 0xffcc78, 0xfff0c4];   // tänt fönster
const ISTAPP = [0x8ab0d4, 0xc8e0f4, 0xf2faff];
const SKUGGA = 0x24305a, INK = 0x2a1c1e, GRADDE = 0xfff8ec;
const LJUS = [0xff5a5a, 0xffd23f, 0x6ad06a, 0x6ab0ff];

// ---------------------------------------------------------------- grundverktyg
const C = new Map();
function bild(key, w, h, ax, ay, fn) { let s = C.get(key); if (s) return s; const P = new Pix(w, h, -ax, -ay); fn(P); s = { img: P.flush(), ax, ay, w, h }; C.set(key, s); return s; }
const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
const R = (ctx, c, x, y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
const tom = (P, x, y) => { const xx = x - P.ox, yy = y - P.oy; return xx >= 0 && yy >= 0 && xx < P.w && yy < P.h && !P.d[(yy * P.w + xx) * 4 + 3]; };
// konturen: varje tom pixel intill motivet får en mörk, varm ton av grannens färg (aldrig ren svart)
function kontur(P) {
  const { w, h, d } = P, src = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (src[i + 3]) continue;
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const xx = x + dx, yy = y + dy, k = (yy * w + xx) * 4;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h || src[k + 3] < 200) continue;
      const c = mix(mul((src[k] << 16) | (src[k + 1] << 8) | src[k + 2], 0.38), INK, 0.5);
      d[i] = (c >> 16) & 255; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = 255;
      break;
    }
  }
}
// mjuk dithrad markskugga på snön (bara på tomma pixlar – läggs efter konturen)
function skuggEll(P, cx, cy, rx, ry, a = 0.3) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t >= 1 || !tom(P, x, y)) continue;
    const q = Math.max(0, Math.min(3, Math.round((1 - t) * 3 + bayer(x, y) - 0.5))) / 3;
    if (q > 0) P.px(x, y, SKUGGA, a * (0.4 + 0.6 * q));
  }
}
// husens slagskugga: ett band under foten och en kil vid högra gaveln (ljuset uppifrån vänster)
function slagskugga(P, x0, x1, d) {
  for (let y = -d; y <= 5; y++) for (let x = x0; x <= x1 + d + 2; x++) {
    const k = x - x1, under = y > 0 && y <= 4 && x >= x0 + y + 2 && x <= x1 + d - (4 - y);
    const kil = k >= 1 && k <= d && y >= -d + k && y <= 4 - Math.max(0, k - d + 4);
    const rand = y === 4 || (kil && (y === -d + k || k === d));
    if ((under || kil) && tom(P, x, y) && (!rand || bayer(x, y) < 0.5)) P.px(x, y, SKUGGA, 0.32);
  }
}
const skuggaCache = new Map();
function skugga(ctx, x, y, rx, ry = 2.5, a = 0.3) {
  const k = `${rx}|${ry}|${a}`;
  let cv = skuggaCache.get(k);
  if (!cv) { const P = new Pix(Math.ceil(rx * 2) + 2, Math.ceil(ry * 2) + 2); for (let j = 0; j < P.h; j++) for (let i = 0; i < P.w; i++) { const t = Math.hypot((i + 0.5 - P.w / 2) / rx, (j + 0.5 - P.h / 2) / ry); if (t < 1 && (t < 0.7 || bayer(i, j) < (1 - t) / 0.3)) P.px(i, j, SKUGGA, a); } cv = P.flush(); skuggaCache.set(k, cv); }
  ctx.drawImage(cv, Math.round(x - cv.width / 2) + 1, Math.round(y - cv.height / 2));
}
// en snöhög som ligger an mot något (halv ellips på marken, ljus uppe till vänster)
function snohog(P, cx, by, rx, ry) {
  for (let y = Math.floor(by - ry); y <= by; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - by) / ry;
    if (dx * dx + dy * dy < 1) P.px(x, y, tone(SNO, 0.9 + dy * 0.34 - dx * 0.2, x, y));
  }
}
// en liggande/stående planka med ljus ovan-/vänsterkant
const planka = (P, x0, y0, x1, y1, pal, lodratt, s = 0) => fyll(P, x0, y0, x1, y1, (X, Y) => {
  const a = lodratt ? X - x0 : Y - y0, n = lodratt ? x1 - x0 : y1 - y0;
  return tone(pal, 0.82 - (n ? a / n : 0) * 0.42 + (hash(lodratt ? Y >> 2 : X >> 2, s, 7) - 0.5) * 0.1, X, Y);
});

// ---------------------------------------------------------------- väggarna och taken
// liggtimmer: stockar om fem rader (ljus översida → skuggad undersida), skarvar och kvistar
function timmer(P, x0, y0, x1, y1, s) {
  fyll(P, x0, y0, x1, y1, (X, Y) => {
    const r = (((Y - y0) % 5) + 5) % 5, stock = Math.floor((Y - y0) / 5);
    if (r === 4 || ((X - x0 + Math.floor(hash(stock, 0, s) * 64)) % 64) === 0) return TIMMER[0];
    let v = [0.88, 0.74, 0.62, 0.44][r] - (X - x0) / (x1 - x0 + 1) * 0.12 + (hash(stock, X >> 4, s + 1) - 0.5) * 0.12;
    if (r > 0 && r < 3 && hash(X >> 1, stock, s + 2) > 0.96) v -= 0.24;
    return tone(TIMMER, v, X, Y);
  });
}
// knuttimret: stockändarna som sticker ut i hörnen, med årsringar
function knuttimmer(P, x, y0, y1, s) {
  for (let Y = y0, k = 0; Y + 4 <= y1; Y += 5, k++) {
    if (k % 2) continue;
    for (let j = 0; j < 4; j++) for (let i = -3; i <= 3; i++) {
      const dx = i / 3.4, dy = (j - 1.5) / 2.2, t = dx * dx + dy * dy;
      if (t >= 1) continue;
      P.px(x + i, Y + j, t > 0.55 ? tone(TIMMER, 0.5 - dy * 0.3 - dx * 0.2, x + i, Y + j) : t < 0.12 ? TIMMER[2] : (hash(i, Y, s) > 0.5 ? 0xd8b07a : 0xc49a64));
    }
  }
}
// stående lockpanel (bräder med lock), lite väderbiten nertill
function lockpanel(P, x0, y0, x1, y1, pal, s, per = 7) {
  fyll(P, x0, y0, x1, y1, (x, y) => {
    const k = (((x - x0) % per) + per) % per, bord = Math.floor((x - x0) / per), u = (y - y0) / Math.max(1, y1 - y0);
    let v = 0.62 - u * 0.12 + (hash(bord, 0, s) - 0.5) * 0.12 - (x - x0) / (x1 - x0 + 1) * 0.06;
    if (k === per - 2) v += 0.24; else if (k === per - 1) v += 0.06; else if (k === 0) v -= 0.22;
    if (k > 0 && k < per - 2 && hash(bord, y >> 2, s + 1) > 0.92) v -= 0.1;
    if (y1 - y < 5 && hash(x, y, s + 3) > 0.55) v -= 0.1;
    return tone(pal, v, x, y);
  });
}
const knut = (P, kx, y0, y1) => fyll(P, kx, y0, kx + 3, y1, (X, Y) => tone(VIT, X === kx ? 0.97 : X === kx + 3 ? 0.42 : 0.76 - (Y - y0) / (y1 - y0 + 1) * 0.1, X, Y));
// grund i natursten med mörka fogar och snö som har fastnat på stenarna
function natursten(P, x0, x1, y0, y1, s) {
  fyll(P, x0, y0, x1, y1, (x, y) => {
    const rad = Math.floor((y - y0) / 3), ry = (y - y0) % 3, off = Math.floor(hash(rad, 0, s) * 6), bx = ((x - x0 + off) % 7 + 7) % 7, sten = Math.floor((x - x0 + off) / 7);
    if (bx === 6 || ry === 2) return mul(STEN[0], 0.62);
    let v = 0.5 + (hash(sten, rad, s + 2) - 0.5) * 0.4 + (ry === 0 ? 0.18 : 0) + (bx === 0 ? 0.1 : 0) - (bx === 5 ? 0.14 : 0);
    if (ry === 0 && hash(sten, rad, s + 3) > 0.6) return SNO[3];
    const c = tone(STEN, v, x, y); return hash(sten, rad, s + 4) > 0.75 ? mix(c, 0x8a7a9a, 0.2) : c;
  });
}
// taket täckt av snö, sett från takfoten: rad j = 0 vid takfoten (yb) och uppåt, ins(j) = indraget i gavlarna.
// o.fn(j, X, Y) kan ge en egen färg (takets material där snön har glidit av). Sist snökanten, takfotsbrädan och istapparna.
function snotak(P, xl, xr, yb, rows, ins, s, o = {}) {
  for (let j = 0; j < rows; j++) {
    const i0 = Math.round(ins(j)), Y = yb - j, u = j / (rows - 1);
    for (let X = xl + i0; X <= xr - i0; X++) {
      const egen = o.fn && o.fn(j, X, Y);
      if (egen != null) { P.px(X, Y, egen); continue; }
      const r = (j + Math.floor(hash(X >> 3, 0, s) * 3)) % 5;
      let v = 0.62 + u * 0.24 - (X - xl) / (xr - xl) * 0.14 + (hash(X >> 4, j >> 2, s + 1) - 0.5) * 0.1;
      if (r === 0) v -= 0.14; else if (r === 1) v += 0.06;
      if (j === rows - 1) v = 0.99; else if (j === rows - 2) v = 0.86;
      P.px(X, Y, tone(SNO, v, X, Y));
    }
    P.px(xl + i0 - 1, Y, VIT[3]); P.px(xr - i0 + 1, Y, VIT[1]);                                  // vindskivorna
    if (j < rows - 1 && j % 2 === 0) { P.px(xl + i0 - 1, Y - 1, SNO[4]); P.px(xr - i0 + 1, Y - 1, SNO[2]); }   // snö på vindskivorna
  }
  for (let X = xl - 1; X <= xr + 1; X++) {
    const bula = hash(X >> 2, 3, s) > 0.62;
    P.px(X, yb + 1, tone(SNO, 0.66 - (X - xl) / (xr - xl) * 0.12, X, yb + 1));
    P.px(X, yb + 2, bula ? SNO[2] : (o.bord || VIT)[3]);
    P.px(X, yb + 3, bula && hash(X, 4, s) > 0.5 ? SNO[1] : (o.bord || VIT)[1]);
  }
  P.darken(xl + 7, yb + 4, xr - xl - 13, 1, 0.72); P.darken(xl + 7, yb + 5, xr - xl - 13, 1, 0.86);   // skuggan under takfoten
  for (let X = xl + 2; X <= xr - 2; X++) if (hash(X, 5, s) > 0.84 && hash(X - 1, 5, s) <= 0.84) {
    const L = 2 + Math.floor(hash(X, 6, s) * 6);
    for (let k = 0; k < L; k++) { P.px(X, yb + 4 + k, k === L - 1 ? ISTAPP[1] : ISTAPP[2]); if (k < L - 2) P.px(X + 1, yb + 4 + k, ISTAPP[0]); }
  }
}
// skorsten i tegel med stenkrage, snömössa och skugga åt höger på taket
function skorsten(P, x, y0, w, h) {
  fyll(P, x, y0, x + w - 1, y0 + h - 1, (X, Y) => {
    const rad = Math.floor((Y - y0) / 3), ry = (Y - y0) % 3, bx = (X - x + (rad & 1) * 3) % 6;
    if (ry === 2 || bx === 5) return MURT[0];
    return tone(MURT, 0.62 + (hash(Math.floor((X - x + (rad & 1) * 3) / 6), rad, 7) - 0.5) * 0.3 - (X - x) / w * 0.3 + (ry === 0 ? 0.1 : 0), X, Y);
  });
  P.vl(x, y0, h, MURT[4]); P.vl(x + w - 1, y0, h, MURT[0]);
  P.rect(x - 1, y0 - 3, w + 2, 3, STEN[2]); P.hl(x - 1, y0 - 3, w + 2, STEN[4]); P.hl(x - 1, y0 - 1, w + 2, STEN[0]);
  P.rect(x - 1, y0 - 5, w + 2, 2, SNO[3]); P.hl(x, y0 - 6, w, SNO[4]); P.px(x - 1, y0 - 5, SNO[4]); P.px(x + w, y0 - 4, SNO[2]); P.px(x + 2, y0 - 2, SNO[3]);
  P.rect(x + 2, y0 - 7, w - 4, 1, JARN[2]);
  for (let i = 0; i < 5; i++) P.darken(x + w + i, y0 + h - 6 + i * 2, 1, 6 - i, 0.74);
}
// vägglykta på smidd arm (tänd på kvällen), med snö på locket
function vagglykta(P, x, y, natt) {
  P.rect(x - 1, y - 14, 3, 4, JARN[2]); P.px(x - 1, y - 14, JARN[4]);
  P.hl(x - 2, y - 9, 7, JARN[1]); P.hl(x - 1, y - 10, 5, JARN[2]); P.px(x + 1, y - 11, JARN[4]); P.hl(x - 1, y - 11, 4, SNO[4]);
  fyll(P, x - 1, y - 8, x + 3, y - 3, (X, Y) => (natt ? (X === x - 1 ? GLN[4] : Y > y - 5 ? GLN[3] : GLN[4]) : X === x - 1 ? 0xf4f6ee : Y > y - 5 ? 0xb8c2bc : 0xdce2d6));
  P.px(x + 1, y - 5, natt ? 0xffffff : 0xf0d070); P.px(x + 1, y - 4, natt ? 0xfff0c4 : 0xd0a040);
  P.vl(x - 2, y - 8, 6, JARN[3]); P.vl(x + 4, y - 8, 6, JARN[0]);
  P.hl(x - 2, y - 2, 7, JARN[1]); P.hl(x - 1, y - 1, 5, JARN[2]); P.px(x + 1, y, JARN[3]);
}
// fönster med foder, spröjs, gardiner, snö på brädan och fönsterlåda med granris; o.inne ritar det som står i fönstret
function fonster(P, x, y, w, h, natt, o = {}) {
  const Rm = o.ram || VIT;
  P.rect(x - 1, y - 1, w + 2, h + 2, mul(Rm[0], 0.6));
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => tone(Rm, X === x || Y === y ? 0.97 : X === x + w - 1 || Y === y + h - 1 ? 0.42 : 0.76, X, Y));
  const gx0 = x + 2, gy0 = y + 2, gx1 = x + w - 3, gy1 = y + h - 3, gw = gx1 - gx0 + 1, gh = gy1 - gy0 + 1;
  fyll(P, gx0, gy0, gx1, gy1, (X, Y) => {
    const u = (Y - gy0) / Math.max(1, gh - 1);
    if (natt) return tone(GLN, 0.9 - u * 0.4, X, Y);
    let v = 0.8 - u * 0.5; if ((((X * 2 - Y * 3) % 19) + 19) % 19 < 2) v += 0.26;
    return tone(GLD, v, X, Y);
  });
  if (o.gardin != null) {
    const G = natt ? mix(o.gardin, 0xffd890, 0.3) : o.gardin;
    P.hl(gx0, gy0, gw, mul(G, 0.8)); P.hl(gx0, gy0 + 1, gw, G);
    for (let Y = gy0 + 2; Y <= gy1; Y++) { const u = (Y - gy0) / gh, b = Math.max(1, Math.round(1 + Math.abs(u - 0.55) * 2.6)); for (let i = 0; i < b; i++) { P.px(gx0 + i, Y, i === b - 1 ? mul(G, 0.74) : G); P.px(gx1 - i, Y, i === b - 1 ? mul(G, 0.74) : mix(G, 0xffffff, 0.2)); } }
  }
  if (o.inne) o.inne(gx0, gy0, gx1, gy1);
  const S = natt ? Rm.map((c) => mul(mix(c, 0x8a5a30, 0.35), 0.62)) : Rm, [nk, nr] = o.sp || [2, 2];
  P.darken(gx0, gy0, gw, 1, 0.8);
  for (let k = 1; k < nk; k++) P.vl(gx0 + Math.round(gw * k / nk - 0.5), gy0, gh, S[3]);
  for (let r = 1; r < nr; r++) P.hl(gx0, gy0 + Math.round(gh * r / nr - 0.5), gw, S[3]);
  P.hl(x - 2, y - 3, w + 4, Rm[4]); P.hl(x - 2, y - 2, w + 4, Rm[2]);                                    // krönlisten
  for (let X = x - 2; X < x + w + 2; X++) { P.px(X, y - 4, SNO[hash(X, y, 9) > 0.3 ? 4 : 3]); if (hash(X >> 1, y, 10) > 0.6) P.px(X, y - 5, SNO[3]); }
  P.hl(x - 2, y + h, w + 4, Rm[4]); P.hl(x - 2, y + h + 1, w + 4, Rm[1]);                                  // fönsterbrädan
  for (let X = x - 2; X < x + w + 2; X++) if (hash(X, y, 11) > 0.25) P.px(X, y + h - 1, SNO[hash(X, y, 12) > 0.5 ? 4 : 3]);
  if (o.lada !== false) granlada(P, x - 1, y + h + 2, w + 2);
}
// fönsterlåda med granris, lingonris och snö på
function granlada(P, x, y, w) {
  fyll(P, x, y + 1, x + w - 1, y + 4, (X, Y) => tone(TRAE, 0.66 - (Y - y) * 0.1 - ((X - x) % 7 === 6 ? 0.18 : 0), X, Y));
  P.hl(x, y + 1, w, TRAE[4]);
  for (let X = x; X < x + w; X++) {
    const hh = 1 + Math.floor(hash(X, y, 31) * 3);
    for (let j = 0; j < hh; j++) P.px(X, y - j, tone(GRAN, 0.36 + hash(X, j, 32) * 0.55 - (X - x) / w * 0.15, X, y - j));
    if (hash(X, y, 33) > 0.8) P.px(X, y - hh, RODT[hash(X, y, 34) > 0.5 ? 2 : 3]);
    else if (hash(X, y, 35) > 0.55) P.px(X, y - hh, SNO[4]);
    if (hash(X, y, 36) > 0.86) { P.px(X, y + 2, tone(GRAN, 0.5, X, y)); P.px(X, y + 3, tone(GRAN, 0.3, X, y)); }
  }
}
// adventsljusstaken: en trätriangel med sju ljus på kanten
function adventsstake(P, cx, by, natt) {
  for (let i = -7; i <= 7; i++) { const y = by - 1 - (7 - Math.abs(i)); P.px(cx + i, y + 1, TRAE[i < 0 ? 3 : 1]); P.px(cx + i, by, TRAE[2]); }
  for (let i = -6; i <= 6; i += 2) { const y = by - 1 - (7 - Math.abs(i)); P.px(cx + i, y, VIT[4]); P.px(cx + i, y - 1, natt ? 0xffffff : 0xffe28a); P.px(cx + i, y - 2, natt ? GLN[4] : 0xffc850); }
}
// pappersstjärna som hänger i fönstret
function stjarna(P, cx, cy, natt) {
  P.vl(cx, cy - 7, 4, 0xe8e0d0);
  const S = ['...r...', '..rrr..', 'rrrrrrr', '.rrlrr.', '..rrr..', '.rr.rr.', 'r.....r'];
  S.forEach((r, j) => { for (let i = 0; i < 7; i++) if (r[i] !== '.') P.px(cx - 3 + i, cy - 3 + j, r[i] === 'l' ? (natt ? 0xffffff : 0xfff0a0) : (natt ? 0xff8a5a : i < 3 ? RODT[3] : RODT[2])); });
}
// en liten pepparkaksgubbe
function pepparkaka(P, x, y) {
  const S = ['.bb.', 'bwwb', '.bb.', 'bbbb', '.bb.', 'b..b'];
  S.forEach((r, j) => { for (let i = 0; i < 4; i++) if (r[i] !== '.') P.px(x + i, y + j, r[i] === 'w' ? 0xfff8ec : j < 2 && i < 2 ? 0xd08a44 : 0xa8642a); });
}
// en klapp: ramp med ljus ovansida, snöre i kors och rosett
function paket(P, x, y, w, h, pal, band) {
  fyll(P, x, y, x + w - 1, y + h - 1, (X, Y) => tone(pal, (Y - y < 2 ? 0.86 : 0.6) - (X - x) / w * 0.24, X, Y));
  const mx = x + (w >> 1);
  P.vl(mx, y, h, band); P.hl(x, y + 1, w, mix(band, 0xffffff, 0.3));
  P.px(mx - 1, y - 1, band); P.px(mx + 1, y - 1, band); P.px(mx, y - 1, mix(band, 0xffffff, 0.4));
}
// ljusslingan under takfoten: tråden hänger i bågar, lamporna sitter var fjärde pixel. Lägena sparas för blinket.
const SLINGOR = new Map();
function slinga(P, w, h, key, natt) {
  const pts = [], y0 = -h + 3;
  for (let X = 1; X < w - 1; X++) {
    const f = (X % 14) / 14, Y = y0 + Math.round(Math.sin(f * Math.PI) * 2.4);
    P.px(X, Y, 0x1e3a28);
    if (X % 4 === 2) { const c = LJUS[(X >> 2) % 4]; P.px(X, Y + 1, natt ? mix(c, 0xffffff, 0.35) : c); P.px(X, Y + 2, natt ? c : mul(c, 0.78)); pts.push([X, Y + 1]); }
  }
  SLINGOR.set(key, pts);
}
// trälåda med leksaker, och en spark (sparkstötting)
function lada(P, x, y, w, h) {
  planka(P, x, y - h, x + w - 1, y - 1, TRAE, false, x);
  for (let Y = y - h + 3; Y < y; Y += 4) P.hl(x, Y, w, TRAE[0]);
  P.vl(x, y - h, h, TRAE[4]); P.vl(x + w - 1, y - h, h, TRAE[1]);
}
function spark(P, x, y) {
  for (let X = x - 2; X <= x + 16; X++) P.px(X, y - 1, ZINK[X < x + 2 ? 4 : 2]);
  P.px(x - 3, y - 2, ZINK[3]); P.px(x - 3, y - 3, ZINK[2]);
  for (const X of [x + 2, x + 12]) P.vl(X, y - 8, 7, ZINK[1]);
  planka(P, x + 1, y - 10, x + 9, y - 8, DORR, false, 3); P.hl(x + 1, y - 10, 9, SNO[4]);
  P.vl(x + 1, y - 20, 11, DORR[3]); P.vl(x + 2, y - 20, 11, DORR[1]); P.vl(x + 8, y - 20, 11, DORR[2]);
  P.hl(x, y - 21, 11, JARN[2]); P.hl(x, y - 22, 11, SNO[4]);
  P.hl(x + 2, y - 15, 6, DORR[2]);
}
// julbocken av halm med röda band
function julbock(P, x, y) {
  for (const [bx, d] of [[x + 1, 1], [x + 3, 0], [x + 9, 1], [x + 11, 0]]) { P.vl(bx, y - 6, 6, HALM[d ? 3 : 1]); P.px(bx, y - 1, RODT[1]); }
  fyll(P, x, y - 10, x + 12, y - 6, (X, Y) => tone(HALM, 0.82 - (Y - y + 10) * 0.12 - (X - x) * 0.012 + ((X + Y) % 3 === 0 ? -0.12 : 0), X, Y));
  for (const bx of [x + 3, x + 9]) for (let Y = y - 10; Y <= y - 6; Y++) P.px(bx, Y, RODT[Y === y - 10 ? 3 : 2]);
  fyll(P, x + 11, y - 15, x + 13, y - 10, (X, Y) => tone(HALM, X === x + 11 ? 0.86 : 0.55, X, Y));
  P.rect(x + 12, y - 17, 4, 3, HALM[3]); P.px(x + 15, y - 15, HALM[1]); P.px(x + 13, y - 16, INK);
  P.px(x + 12, y - 12, RODT[3]); P.px(x + 13, y - 12, RODT[2]);
  for (const [dx, dy] of [[0, 0], [-1, -1], [-2, -1], [-3, 0], [-3, 1]]) P.px(x + 12 + dx, y - 18 + dy, HALM[dx > -2 ? 4 : 2]);   // hornet
  P.px(x - 1, y - 9, HALM[2]); P.px(x - 2, y - 8, HALM[1]);                                                            // svansen
  P.hl(x + 1, y - 11, 10, SNO[4]);
}
// liten gran i kruka med ljus
function krukgran(P, x, y) {
  fyll(P, x - 3, y - 4, x + 3, y - 1, (X, Y) => tone(TERR, 0.75 - (X - x + 3) * 0.08, X, Y)); P.hl(x - 4, y - 5, 9, TERR[4]);
  for (let j = 0; j < 13; j++) { const half = Math.round(j / 13 * 4.5) + (j % 4 === 3 ? 1 : 0), Y = y - 18 + j; for (let i = -half; i <= half; i++) P.px(x + i, Y, j % 4 === 0 && i < 1 ? SNO[i < 0 ? 4 : 3] : tone(GRAN, 0.62 - i / Math.max(1, half) * 0.3, x + i, Y)); }
  for (const [i, j, c] of [[-2, 8, 0], [1, 5, 1], [2, 10, 2], [-1, 3, 3], [0, 11, 1]]) P.px(x + i, y - 18 + j, LJUS[c]);
  P.px(x, y - 19, GULD[4]);
}
// vedtrave: stockändar i rader med snö ovanpå
function vedtrave(P, x0, x1, y) {
  for (let r = 0; r < 3; r++) for (let X = x0 + (r & 1) * 2; X + 4 <= x1; X += 5) {
    const Y = y - 4 - r * 4;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) { const dx = (i - 2) / 2.5, dy = (j - 1.5) / 2.1, t = dx * dx + dy * dy; if (t < 1) P.px(X + i, Y + j, t > 0.5 ? tone(TIMMER, 0.45 - dy * 0.3, X + i, Y + j) : (hash(X, Y, 3) > 0.5 ? 0xd8b07a : 0xc8a068)); }
    if (r === 2) { P.hl(X, Y - 1, 5, SNO[4]); P.px(X + 1, Y - 2, SNO[3]); }
  }
}
// skylt på väggen: ram, platta i ramp, text och snö på överkanten
function skylt(P, cx, y, s, bg, fg, ram) {
  const tw = textW(SMALL, s), x = cx - (tw >> 1) - 6, w = tw + 12;
  fyll(P, x, y, x + w - 1, y + 10, (X, Y) => (X === x || Y === y || X === x + w - 1 || Y === y + 10) ? tone(ram, X === x || Y === y ? 0.85 : 0.3, X, Y) : tone(bg, 0.78 - (Y - y) * 0.03, X, Y));
  text(P, SMALL, s, cx - (tw >> 1) + 1, y + 4, fg[0]); text(P, SMALL, s, cx - (tw >> 1), y + 3, fg[3]);
  for (let X = x; X < x + w; X++) { P.px(X, y - 1, SNO[hash(X, 1, 4) > 0.3 ? 4 : 3]); if (hash(X >> 1, 2, 4) > 0.7) P.px(X, y - 2, SNO[3]); }
  P.px(x + 3, y + 11, JARN[2]); P.px(x + w - 4, y + 11, JARN[2]);
}

// ---------------------------------------------------------------- husen (fasaden står på y)
function husBild(H, typ, natt) {
  const sp = typ === 'bageri' ? $t('TOMTEMORS BAGERI') : typ === 'verkstad' ? $t('TOMTENS VERKSTAD') : $t('TOMTEN');
  return bild(`hus|${typ}|${natt}|${sp}`, H.w + 44, H.h + 76, 16, H.h + 68, (P) => {
    const w = H.w, h = H.h, cx = w >> 1, dw = H.door.x1 - H.door.x0, dx = H.door.x0 - H.x;
    if (typ === 'bageri') {
      timmer(P, 0, -h, w - 1, -6, 3);
      knuttimmer(P, -1, -h, -6, 4); knuttimmer(P, w, -h, -6, 5);
      natursten(P, 0, w - 1, -5, -1, 6);
      snotak(P, -7, w + 6, -h - 3, 18, (j) => j * 0.45, 7, {
        bord: TIMMER,
        fn: (j, X) => (j < 3 + ((X >> 2) & 1) && X > w - 46 && X < w - 18 ? tone(TIMMER, 0.62 + j * 0.1 - ((X % 5) === 0 ? 0.25 : 0), X, j) : null),   // spånen syns där snön har rasat
      });
      skorsten(P, w - 34, -h - 29, 10, 18);
      slinga(P, w, h, 'bageri', natt);
      skylt(P, cx, -h + 8, sp, VIT, [0x5a1a12, 0, 0, 0xa83a2a], TIMMER);
      fonster(P, 14, -h + 24, 26, 20, natt, { gardin: 0xf4c8a0, inne: (x0, y0, x1, y1) => { P.hl(x0, y1 - 1, x1 - x0 + 1, TRAE[3]); for (let k = 0; k < 4; k++) pepparkaka(P, x0 + 2 + k * 5, y1 - 7); } });
      fonster(P, w - 40, -h + 24, 26, 20, natt, { gardin: 0xf4c8a0, inne: (x0, y0, x1, y1) => adventsstake(P, (x0 + x1) >> 1, y1, natt) });
      // dörren: plankdörr med ett hjärta, förstutak med snö och lykta, polkagrisstolpar
      fyll(P, dx, -32, dx + dw - 1, -1, (X, Y) => tone(DORR, 0.7 - ((X - dx) % 5 === 4 ? 0.3 : 0) - (X - dx) / dw * 0.2 + ((X - dx) % 5 === 0 ? 0.12 : 0), X, Y));
      P.vl(dx - 1, -32, 32, TIMMER[3]); P.vl(dx + dw, -32, 32, TIMMER[1]);
      for (const [hx, hy] of [[-2, 0], [-1, -1], [1, -1], [2, 0], [-2, 1], [-1, 1], [0, 1], [1, 1], [2, 1], [-1, 2], [0, 2], [1, 2], [0, 3], [0, 0]]) P.px(dx + (dw >> 1) + hx, -24 + hy, natt ? GLN[4] : GLN[2]);
      for (const Y of [-28, -8]) { P.hl(dx + 1, Y, 7, JARN[2]); P.px(dx + 1, Y, JARN[4]); }
      P.rect(dx + dw - 5, -17, 2, 3, MASS[3]); P.px(dx + dw - 5, -17, MASS[4]);
      planka(P, dx - 9, -38, dx + dw + 8, -35, TIMMER, false, 2);
      for (let X = dx - 10; X <= dx + dw + 9; X++) { P.px(X, -39, SNO[4]); P.px(X, -40, SNO[hash(X, 1, 8) > 0.4 ? 3 : 4]); if (hash(X >> 1, 2, 8) > 0.7) P.px(X, -41, SNO[3]); }
      P.px(dx + 2, -34, ISTAPP[2]); P.px(dx + 2, -33, ISTAPP[1]); P.px(dx + dw - 3, -34, ISTAPP[2]);
      const mid = dx + (dw >> 1); P.px(mid, -34, JARN[2]); P.rect(mid - 1, -33, 3, 3, natt ? GLN[4] : 0xf0e6b8); P.px(mid, -32, natt ? 0xffffff : 0xd8b040); P.hl(mid - 1, -30, 3, JARN[1]);
      for (const sx of [dx - 6, dx + dw + 3]) for (let Y = -36; Y <= -1; Y++) for (let i = 0; i < 3; i++) {
        const rand = Math.floor((Y + i + (sx > dx ? 2 : 0)) / 2) % 2 === 0;
        P.px(sx + i, Y, rand ? RODT[i === 0 ? 3 : i === 1 ? 2 : 1] : VIT[i === 0 ? 4 : i === 1 ? 3 : 1]);
      }
      fyll(P, dx - 3, -2, dx + dw + 2, -1, (X, Y) => tone(STEN, Y === -2 ? 0.9 : 0.5, X, Y));
      krukgran(P, dx - 14, -1);
      vedtrave(P, dx + dw + 9, w - 6, -1);
      snohog(P, -2, 0, 7, 4); snohog(P, w + 2, 0, 9, 5); snohog(P, 30, 0, 6, 2);
    } else if (typ === 'verkstad') {
      lockpanel(P, 0, -h, w - 1, -6, FALU, 11, 7);
      knut(P, 0, -h, -6); knut(P, w - 4, -h, -6);
      P.hl(-1, -6, w + 2, VIT[4]); P.hl(-1, -5, w + 2, VIT[1]);
      natursten(P, 0, w - 1, -4, -1, 12);
      // brutet tak: den branta nedre delen är plåt som snön glider av, den flacka övre ligger vit
      snotak(P, -8, w + 7, -h - 3, 24, (j) => (j < 11 ? j * 0.35 : 3.85 + (j - 11) * 1.6), 13, {
        fn: (j, X, Y) => {
          if (j === 10) return SNO[4]; if (j === 9) return SNO[2];
          if (j > 9) return null;
          const k = (((X + 8) % 8) + 8) % 8, bana = Math.floor((X + 8) / 8);
          if ((k === 2 || k === 3) && j < 9 && j > 1 + Math.floor(hash(bana, 1, 14) * 8)) return SNO[k === 2 ? 4 : 3];   // snö som fastnat vid falsarna
          if (j === 8 && hash(X >> 2, 2, 14) > 0.55) return SNO[3];
          return tone(SKIF, 0.42 + j / 9 * 0.22 - (X + 8) / (w + 16) * 0.12 + (k === 0 ? 0.3 : k === 1 ? -0.2 : 0) + (j === 0 ? 0.1 : 0), X, Y);
        },
      });
      skorsten(P, 36, -h - 37, 12, 24);
      slinga(P, w, h, 'verkstad', natt);
      skylt(P, cx, -h + 10, sp, GRONB, GULD, GULD);
      const leksaker = [
        (x0, y0, x1, y1) => { paket(P, x0 + 2, y1 - 6, 7, 6, RODT, GULD[4]); paket(P, x0 + 11, y1 - 8, 8, 8, BLAD, RODT[3]); },
        (x0, y0, x1, y1) => dalahast(P, x0 + 5, y1, RODT),
        (x0, y0, x1, y1) => { nalle(P, x0 + 3, y1); paket(P, x0 + 12, y1 - 6, 8, 6, GULD, RODT[2]); },
        (x0, y0, x1, y1) => { dalahast(P, x0 + 3, y1, [0x10305a, 0x1c4a86, 0x2c64b0, 0x5890e0, 0xa0c8ff]); paket(P, x0 + 14, y1 - 6, 6, 6, RODT, 0xfff8ec); },
      ];
      [16, 64, w - 92, w - 44].forEach((fx, k) => fonster(P, fx, -h + 34, 26, 22, natt, { inne: (...a) => { P.hl(a[0], a[3], a[2] - a[0] + 1, TRAE[2]); leksaker[k](...a); } }));
      // portarna: gröna plankor med vita kryss och foder, kugghjulet ovanför
      fyll(P, dx - 3, -43, dx + dw + 2, -1, (X, Y) => (X < dx || X >= dx + dw || Y < -40) ? tone(VIT, X < dx ? 0.92 : X >= dx + dw ? 0.42 : 0.8, X, Y) : null);
      for (const [x0, x1] of [[dx, dx + (dw >> 1) - 1], [dx + (dw >> 1), dx + dw - 1]]) {
        fyll(P, x0, -40, x1, -1, (X, Y) => tone(GRONB, 0.58 + ((X - x0) % 4 === 0 ? 0.14 : (X - x0) % 4 === 3 ? -0.18 : 0) - (Y + 40) / 40 * 0.1, X, Y));
        const W = x1 - x0, vit = (X, Y) => { P.px(X, Y, VIT[4]); P.px(X, Y + 1, VIT[2]); };
        for (let i = 0; i <= W; i++) { const Y = -38 + Math.round(i / W * 34); vit(x0 + i, Y); vit(x1 - i, Y); }
        fyll(P, x0, -40, x1, -1, (X, Y) => (X - x0 < 2 || x1 - X < 2 || Y < -38 || Y > -3) ? tone(VIT, X === x0 || Y === -40 ? 0.97 : X === x1 || Y === -1 ? 0.4 : 0.74, X, Y) : null);
      }
      P.px(dx + (dw >> 1) - 3, -20, MASS[4]); P.px(dx + (dw >> 1) + 2, -20, MASS[4]); P.rect(dx + (dw >> 1) - 3, -19, 1, 2, MASS[2]); P.rect(dx + (dw >> 1) + 2, -19, 1, 2, MASS[2]);
      { const gx = dx + (dw >> 1), gy = -52; for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const r = Math.hypot(x, y), a = Math.atan2(y, x), tand = Math.cos(a * 10) > 0.2; if (r < 3 || r > (tand ? 8.6 : 6.6)) continue; P.px(gx + x, gy + y, r < 4.2 ? GULD[0] : tone(GULD, 0.72 - (x + y) / 18 * 0.4, gx + x, gy + y)); } P.px(gx, gy, GULD[3]); for (let x = -8; x <= 8; x++) if (hash(x, 1, 15) > 0.3) P.px(gx + x, gy - 9 + Math.round(Math.abs(x) * 0.12), SNO[4]); }
      vagglykta(P, 52, -42, natt); vagglykta(P, w - 54, -42, natt);
      lada(P, 58, -1, 22, 11); paket(P, 60, -16, 8, 5, RODT, GULD[4]); paket(P, 69, -18, 9, 7, [0x10305a, 0x1c4a86, 0x2c64b0, 0x5890e0, 0xa0c8ff], 0xfff8ec); P.hl(58, -12, 22, SNO[4]); P.hl(61, -17, 6, SNO[4]);
      spark(P, w - 74, -1);
      fyll(P, dx - 4, -2, dx + dw + 3, -1, (X, Y) => tone(TRAE, Y === -2 ? 0.88 : 0.45, X, Y));   // körbron
      snohog(P, -2, 0, 8, 5); snohog(P, w + 2, 0, 10, 6); snohog(P, 40, 0, 8, 2); snohog(P, w - 30, 0, 7, 3);
    } else {
      lockpanel(P, 0, -h, w - 1, -6, FALU, 17, 7);
      knut(P, 0, -h, -6); knut(P, w - 4, -h, -6);
      P.hl(-1, -6, w + 2, VIT[4]); P.hl(-1, -5, w + 2, VIT[1]);
      natursten(P, 0, w - 1, -4, -1, 18);
      snotak(P, -7, w + 6, -h - 3, 18, (j) => j * 0.45, 19, {
        fn: (j, X, Y) => {
          if (!(X > 6 && X < 46 && j < Math.min(X - 6, 46 - X, 2 + Math.floor(hash(X >> 2, 7, 19) * 4)))) return null;
          const k = (((X + (Math.floor(j / 4) & 1) * 3) % 6) + 6) % 6;
          return tone(TAKR, 0.56 + (k === 0 ? -0.24 : k === 2 || k === 3 ? 0.12 : 0) - (j % 4 === 3 ? 0.26 : 0), X, Y);   // tegel där snön har rasat
        },
      });
      skorsten(P, 18, -h - 31, 12, 18);
      slinga(P, w, h, 'stuga', natt);
      skylt(P, cx, -h + 8, sp, VIT, [0x5a1418, 0, 0, RODT[2]], VIT);
      fonster(P, 12, -h + 26, 22, 18, natt, { gardin: 0xf6f0dc, inne: (x0, y0, x1, y1) => adventsstake(P, (x0 + x1) >> 1, y1, natt) });
      fonster(P, w - 34, -h + 26, 22, 18, natt, { gardin: 0xf4c8d0, inne: (x0, y0, x1) => stjarna(P, (x0 + x1) >> 1, y0 + 6, natt) });
      // grön spegeldörr med vita foder, kransen med röd rosett och en lykta
      fyll(P, dx - 2, -36, dx + dw + 1, -1, (X, Y) => (X < dx || X >= dx + dw || Y < -34) ? tone(VIT, X < dx ? 0.92 : X >= dx + dw ? 0.42 : 0.82, X, Y) : tone(GRONB, 0.62 - (X - dx) / dw * 0.18 + (X === dx ? 0.2 : 0) - (X === dx + dw - 1 ? 0.24 : 0), X, Y));
      for (const [y0, y1] of [[-31, -20], [-17, -5]]) for (const [px0, px1] of [[dx + 3, dx + (dw >> 1) - 2], [dx + (dw >> 1) + 1, dx + dw - 4]]) { P.hl(px0, y0, px1 - px0 + 1, GRONB[1]); P.vl(px0, y0, y1 - y0 + 1, GRONB[1]); P.hl(px0 + 1, y1, px1 - px0, GRONB[4]); P.vl(px1, y0 + 1, y1 - y0, GRONB[4]); }
      { const kx = dx + (dw >> 1), ky = -24; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const r = Math.hypot(x, y); if (r < 3.2 || r > 6.2) continue; P.px(kx + x, ky + y, hash(x, y, 21) > 0.82 ? RODT[2] : tone(GRAN, 0.7 - (x + y) / 12 * 0.4 + (hash(x, y, 22) - 0.5) * 0.3, kx + x, ky + y)); } P.rect(kx - 2, ky + 5, 5, 2, RODT[2]); P.px(kx - 1, ky + 5, RODT[3]); P.px(kx - 2, ky + 7, RODT[1]); P.px(kx + 2, ky + 7, RODT[1]); }
      P.rect(dx + dw - 5, -17, 2, 3, MASS[2]); P.px(dx + dw - 5, -17, MASS[4]);
      fyll(P, dx - 4, -2, dx + dw + 3, -1, (X, Y) => tone(STEN, Y === -2 ? 0.92 : 0.5, X, Y));
      vagglykta(P, dx - 8, -26, natt);
      julbock(P, dx - 18, -1);
      { const bx = dx + dw + 6; for (let k = 0; k < 18; k++) P.px(bx + (k >> 2), -24 + k, TRAE[k & 1 ? 2 : 3]); fyll(P, bx + 3, -6, bx + 9, -1, (X, Y) => tone(HALM, 0.8 - (Y + 6) * 0.08 - (X - bx - 3) * 0.06 + ((X + Y) % 2 ? -0.1 : 0), X, Y)); P.hl(bx + 3, -7, 6, RODT[2]); }   // kvasten mot väggen
      snohog(P, -2, 0, 7, 4); snohog(P, w + 2, 0, 9, 5); snohog(P, 22, 0, 7, 2);
    }
    kontur(P);
    slagskugga(P, 0, w - 1, 12);
  });
}
// dalahäst och nalle (i verkstadens fönster)
function dalahast(P, x, by, pal) {
  const S = ['......hh', '.....hhh', 'bbbbbhh.', 'bbbbbb..', 'b.bb.b..', 'b....b..'];
  S.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') P.px(x + i, by - 6 + j, tone(pal, j < 3 ? 0.75 - i * 0.03 : 0.5, x + i, j)); });
  P.px(x + 2, by - 4, GULD[4]); P.px(x + 4, by - 4, 0x6ad06a); P.px(x + 6, by - 5, 0xfff8ec);
}
function nalle(P, x, by) {
  const B = [0x4a2a16, 0x6e4224, 0x926034, 0xb48050];
  for (const [cx, cy, r] of [[3, -3, 3], [3, -7, 2.4]]) for (let y = -10; y <= 0; y++) for (let i = 0; i <= 7; i++) if (Math.hypot(i - cx, y - cy) < r) P.px(x + i, by + y, tone(B, 0.7 - (y - cy) / r * 0.3 - (i - cx) / r * 0.2, x + i, y));
  P.px(x + 1, by - 9, B[2]); P.px(x + 5, by - 9, B[2]); P.px(x + 2, by - 7, INK); P.px(x + 4, by - 7, INK); P.px(x + 3, by - 6, B[3]); P.px(x + 3, by - 4, RODT[2]);
}
export function ritaHus(ctx, typ, natt) { const H = typ === 'bageri' ? BAGERI : typ === 'verkstad' ? VERKSTAD : TOMTESTUGA; put(ctx, husBild(H, typ, natt), H.x, H.y); }
// ljusslingorna blinkar (över de målade lamporna)
export function ritaSlinga(ctx, t) {
  for (const [key, H] of [['bageri', BAGERI], ['verkstad', VERKSTAD], ['stuga', TOMTESTUGA]]) {
    const pts = SLINGOR.get(key); if (!pts) continue;
    pts.forEach(([x, y], k) => { if ((Math.floor(t * 3) + k) % 3 === 0) R(ctx, '#fff8d0', H.x + x, H.y + y, 1, 1); });
  }
}

// ---------------------------------------------------------------- julgranen
const GH = 96;
const granHalv = (j) => { const k = j % 12; return Math.round((j / GH) * 30) + (k >= 8 ? k - 7 : 0); };
export function ritaJulgran(ctx, t, natt) {
  const { x, y } = JULGRAN;
  put(ctx, bild('julgran', 100, 126, 50, 118, (P) => {
    fyll(P, -3, -10, 2, -1, (X, Y) => tone(TRAE, X < 0 ? 0.6 : 0.3, X, Y));
    for (let j = 0; j < GH; j++) {
      const half = granHalv(j), k = j % 12, Y = -8 - GH + j;
      for (let i = -half; i <= half; i++) {
        const u = i / Math.max(1, half), kant = Math.abs(i) >= half - 1;
        let v = 0.6 - u * 0.3 - (k === 11 ? 0.3 : 0) + (k < 2 ? 0.12 : 0) - j / GH * 0.08 + (hash(i >> 1, j >> 1, 3) - 0.5) * 0.16;
        let c = tone(GRAN, v, x + i, Y);
        if (kant && (k + i) % 3 === 0) c = GRAN[1];                                            // barren i kanten
        if (k < 2 && j > 4 && Math.abs(i) < half - 1 && hash(i, j, 5) > (i < 0 ? 0.3 : 0.65)) c = i < -2 ? SNO[4] : i < 3 ? SNO[3] : SNO[2];   // snö på grenarna
        P.px(i, Y, c);
      }
    }
    for (let j = 6; j < GH - 2; j += 12) { const half = granHalv(j + 4) - 2; for (let i = -half; i <= half; i++) { const Y = -8 - GH + j + 4 + Math.round((1 - (i / half) ** 2) * 2); P.px(i, Y, (i & 1) ? GULD[4] : GULD[2]); } }   // glittergirlanger
    for (let k = 0; k < 14; k++) {                                                                // kulorna
      const j = 14 + ((k * 37) % (GH - 20)), half = granHalv(j) - 4, i = Math.round((hash(k, 3, 31) - 0.5) * 2 * half), Y = -8 - GH + j, pal = [RODT, GULD, [0x10305a, 0x1c4a86, 0x2c64b0, 0x5890e0, 0xa0c8ff]][k % 3];
      P.px(i, Y - 2, GULD[1]);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (Math.abs(a) + Math.abs(b) < 2 || (a === 1 && b === 1)) P.px(i + a, Y + b, pal[a < 0 || b < 0 ? 3 : a + b > 1 ? 1 : 2]);
      P.px(i - 1, Y - 1, 0xffffff);
    }
    // klapparna under granen
    for (const [dx, w, h, pal, band] of [[-36, 12, 9, RODT, 0xfff8ec], [-22, 9, 12, BLAD, GULD[3]], [-30, 7, 5, GULD, RODT[2]], [14, 13, 8, [0x10305a, 0x1c4a86, 0x2c64b0, 0x5890e0, 0xa0c8ff], 0xfff8ec], [28, 9, 10, GULD, RODT[2]], [6, 7, 5, RODT, BLAD[3]]]) paket(P, dx, 4 - h, w, h, pal, band);
    kontur(P);
    skuggEll(P, 6, 3, 34, 6, 0.3);
  }), x, y);
  // stjärnan i toppen och ljusen blinkar
  const sx = x, sy = y - 8 - GH;
  R(ctx, '#b88a1c', sx - 1, sy - 8, 3, 9); R(ctx, '#b88a1c', sx - 5, sy - 5, 11, 3);
  R(ctx, '#ffd23f', sx - 1, sy - 7, 2, 7); R(ctx, '#ffd23f', sx - 4, sy - 4, 8, 1); R(ctx, '#fff0a0', sx - 1, sy - 6, 1, 3); R(ctx, '#fff8e0', sx - 3, sy - 4, 2, 1);
  for (let k = 0; k < 18; k++) { const j = 8 + ((k * 29) % (GH - 12)), half = granHalv(j) - 3, i = Math.round((hash(k, 5, 33) - 0.5) * 2 * half), on = (Math.floor(t * 2.5) + k) % 3 !== 0; if (on) { R(ctx, ['#ff5a5a', '#ffd23f', '#6ad06a', '#6ab0ff'][k % 4], x + i, y - 8 - GH + j, 2, 2); R(ctx, '#fff8e0', x + i, y - 8 - GH + j, 1, 1); } }
  if (natt) for (const [r, a] of [[30, 0.06], [21, 0.08], [12, 0.12]]) { ctx.fillStyle = `rgba(255,220,120,${a})`; ctx.fillRect(sx - r, sy - 3 - r + 3, r * 2, r * 2 - 6); ctx.fillRect(sx - r + 3, sy - 3 - r, r * 2 - 6, r * 2); }
}

// ---------------------------------------------------------------- småsaker
export function ritaBrevlada(ctx) {
  put(ctx, bild('brevlada', 26, 44, 13, 40, (P) => {
    planka(P, -1, -19, 1, -1, TRAE, true, 1);
    fyll(P, -6, -31, 6, -19, (X, Y) => {
      if (Y === -31 && Math.abs(X) > 4) return null; if (Y === -30 && Math.abs(X) > 5) return null;
      return tone(RODT, 0.7 - (X + 6) / 12 * 0.32 + (Y <= -29 ? 0.16 : 0) - (Y >= -21 ? 0.14 : 0), X, Y);
    });
    P.hl(-6, -22, 13, RODT[0]); P.hl(-3, -27, 7, JARN[0]); P.hl(-3, -26, 7, RODT[3]);
    P.rect(-2, -29, 5, 2, 0xf4ecd8); P.px(-2, -29, 0xfff8ec); P.px(2, -29, RODT[2]);          // ett brev i springan
    for (const [i, j] of [[-1, 0], [0, 0], [1, 0], [2, -1], [-2, -1], [0, 1]]) P.px(i, -24 + j, GULD[i < 0 ? 4 : 3]);   // posthornet
    P.hl(-5, -32, 11, SNO[4]); P.hl(-3, -33, 6, SNO[3]); P.px(5, -31, SNO[3]); P.px(6, -30, SNO[2]);
    snohog(P, 0, -1, 5, 2);
    kontur(P);
    skuggEll(P, 3, 1, 8, 2.5, 0.3);
  }), BREVLADA.x, BREVLADA.y);
}
export function ritaSlade(ctx) {
  put(ctx, bild('slade', 70, 52, 34, 46, (P) => {
    // medarna med den uppsvängda framänden
    for (let X = -27; X <= 22; X++) { P.px(X, -1, ZINK[X < -10 ? 4 : 3]); P.px(X, 0, ZINK[1]); }
    for (const [i, j] of [[23, -1], [24, -2], [25, -3], [26, -5], [26, -7], [25, -9], [24, -10], [23, -9]]) { P.px(i, j, ZINK[3]); P.px(i + 1, j, ZINK[1]); }
    for (const X of [-20, -6, 10]) { P.vl(X, -8, 7, JARN[3]); P.vl(X + 1, -8, 7, JARN[1]); }
    // korgen: röd med svängd front och högt ryggstöd, guldlist och snirklar
    fyll(P, -26, -34, 24, -8, (X, Y) => {
      const front = X > 14 ? -22 + Math.round(((X - 14) / 10) ** 2 * -8) : -22, back = X < -18 ? -34 + Math.round(((X + 26) / 8) ** 2 * 2) : -22;
      const top = X < -18 ? back : front;
      if (Y < top || (X > 22 && Y > -12) || (X > 18 && Y > -10 + (X - 18))) return null;
      const u = (Y - top) / Math.max(1, -8 - top);
      return tone(RODT, 0.7 - u * 0.32 - (X + 26) / 50 * 0.14 + (Y === top ? 0.2 : 0), X, Y);
    });
    P.hl(-26, -10, 46, GULD[2]); P.hl(-26, -11, 46, GULD[4]);
    for (const [cx, cy] of [[-14, -16], [2, -16]]) for (let a = 0; a < 6.2; a += 0.3) { const r = 1 + a * 0.55; P.px(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.7), GULD[3]); }
    // pläden över kanten, säcken och klapparna
    fyll(P, -18, -24, -6, -17, (X, Y) => ((Math.floor((X + 18) / 3) + Math.floor((Y + 24) / 3)) % 2 ? 0x2a6a42 : 0xc9323a));
    P.hl(-18, -24, 13, 0x3a8a56);
    for (let y = -38; y <= -21; y++) for (let x = -6; x <= 14; x++) { const t = Math.hypot((x - 4) / 10.5, (y + 28) / 8.5); if (t < 1 && !(y < -34 && Math.abs(x - 4) > 4)) P.px(x, y, tone(TRAE, 0.82 - (y + 38) / 18 * 0.4 - (x - 4) / 10 * 0.2, x, y)); }
    P.hl(2, -36, 5, TRAE[0]); P.px(4, -37, TRAE[1]); P.px(3, -38, TRAE[2]); P.px(5, -38, TRAE[2]);
    paket(P, -4, -42, 7, 6, BLAD, RODT[2]); paket(P, 4, -44, 7, 7, [0x10305a, 0x1c4a86, 0x2c64b0, 0x5890e0, 0xa0c8ff], GULD[4]); paket(P, 11, -39, 6, 5, GULD, RODT[2]);
    for (let X = -26; X <= -18; X++) P.px(X, -35 + Math.round(((X + 26) / 8) ** 2 * 2), SNO[4]);
    for (let X = 15; X <= 21; X++) if (hash(X, 1, 3) > 0.3) P.px(X, -23 - Math.round(((X - 14) / 10) ** 2 * 8), SNO[4]);
    kontur(P);
    for (let X = -26; X <= 30; X++) { if (tom(P, X, 2)) P.px(X, 2, SKUGGA, 0.3); if (tom(P, X + 2, 3) && bayer(X, 3) < 0.5) P.px(X + 2, 3, SKUGGA, 0.22); }
  }), SLADE.x, SLADE.y);
}

// ---------------------------------------------------------------- renarna
// Som djuren i nya Landet: bildrutan målas vänd åt höger med ljuset från vänster; den vänstervända målas med ljuset
// från höger och speglas, så att ljuset alltid kommer från vänster. Brun päls, gräddvit hals och spegel, ljusa strumpor
// ovanför klövarna, horn i bast, rött halsband med bjällra.
const REN = [0x2e1c12, 0x4a2e1c, 0x6c462a, 0x8e6440, 0xb08658];
const RENL = [0x8a7e6e, 0xb4a892, 0xd8ceba, 0xeee6d4, GRADDE];
const HORN = [0x4e3c2a, 0x7a6248, 0xa88e6a, 0xd0b88e];
let LX = 1;
const tn = (pal, u, x, y, d = 0.7) => { const n = pal.length - 1; return pal[Math.max(0, Math.min(n, Math.round(u * n + (bayer(x, y) - 0.5) * d)))]; };
function ell(P, cx, cy, rx, ry, pal, lift = 0.6) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dd = dx * dx + dy * dy;
    if (dd < 1) P.px(x, y, tn(pal, lift - dy * 0.44 - LX * dx * 0.14 - dd * 0.14, x, y));
  }
}
function lem(P, x0, y0, w0, x1, y1, w1, pal, lift = 0.55) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) {
    const k = i / n, w = Math.max(1, Math.round(w0 + (w1 - w0) * k)), y = Math.round(y0 + (y1 - y0) * k), xa = Math.round(x0 + (x1 - x0) * k - w / 2);
    for (let j = 0; j < w; j++) P.px(xa + j, y, tn(pal, lift + (w > 1 ? 0.5 - j / (w - 1) : 0) * 0.44 * LX, xa + j, y));
  }
}
const mork = (pal) => pal.map((c) => mix(mul(c, 0.74), INK, 0.14));
const NOS = (ater) => (ater ? [17, -3] : [18, -21]);
// hornen: stången i en båge bakåt-uppåt och fram i toppen, taggar framåt och en skovel över pannan
function horn(P, A, ox, pal, kort) {
  const f = kort ? 0.8 : 1.3, q = ([i, j]) => [Math.round(i * f), Math.round(j * f)];
  const st = [[0, -1], [-1, -2], [-2, -4], [-3, -6], [-3, -8], [-2, -10], [0, -11], [2, -12]].map(q);
  const tg = [[[-2, -4], [-1, -5], [0, -6]], [[-3, -8], [-1, -8], [0, -9]], [[-3, -6], [-5, -7]], [[0, -1], [2, -2], [3, -2], [4, -1]]].map((t) => t.map(q));
  const X = (p) => A[0] + ox + p[0], Y = (p) => A[1] + p[1];
  for (let k = 0; k + 1 < st.length; k++) P.line(X(st[k]), Y(st[k]), X(st[k + 1]), Y(st[k + 1]), pal[k > 4 ? 3 : 2]);
  for (const t of tg) for (let k = 0; k + 1 < t.length; k++) P.line(X(t[k]), Y(t[k]), X(t[k + 1]), Y(t[k + 1]), pal[k === t.length - 2 ? 3 : 1]);
}
function malaRen(P, ben, ater, rodnos) {
  const benet = (x, pal, steg) => {
    for (let y = -11; y <= -1; y++) { const xa = x + (y > -6 ? steg : 0); for (let j = 0; j < 2; j++) P.px(xa + j, y, y > -4 ? RENL[j === (LX > 0 ? 0 : 1) ? 3 : 1] : tn(pal, 0.5 + (0.5 - j) * 0.4 * LX, xa + j, y, 0.4)); }
    P.rect(x + steg, 0, 2, 1, 0x2a201c); P.px(x + steg + (LX > 0 ? 0 : 1), 0, 0x6a5a50);
  };
  const s = ben ? 1 : -1, A = ater ? [12, -9] : [11, -25], N = NOS(ater);
  { const H2 = mork(HORN); for (const [i, j] of ater ? [[3, -2], [5, -3]] : [[3, -2], [5, -3], [6, -4]]) P.px(A[0] + i, A[1] + j, H2[2]); }   // det bortre hornet skymtar
  benet(-7, mork(REN), -s); benet(7, mork(REN), s);
  ell(P, -1, -14.5, 10.6, 4.8, REN, 0.6);
  ell(P, -10, -14.5, 1.8, 2.6, RENL, 0.62); P.px(-12, -17, RENL[3]); P.px(-12, -18, REN[2]);  // spegeln och svansen
  for (let x = -6; x <= 6; x += 3) P.px(x, -10, REN[1]);                                      // bukens skugga
  benet(-10, REN, s); benet(5, REN, -s);
  if (ater) { lem(P, 6, -16, 6, 11, -8, 4, REN, 0.6); lem(P, 11, -9, 4, 16, -3, 3, REN, 0.62); ell(P, 7.6, -10.6, 1.3, 2, RENL, 0.66); }
  else { lem(P, 6, -16, 6, 10, -23, 4, REN, 0.62); lem(P, 10, -24, 4, 17, -21, 3, REN, 0.64); ell(P, 9.6, -16.4, 1.3, 2.2, RENL, 0.66); }   // den ljusa halsmanen
  P.px(N[0], N[1], rodnos ? 0xe8343a : 0x2a1c14); P.px(N[0] - 1, N[1] + 1, REN[1]);
  if (rodnos) P.px(N[0], N[1] - 1, 0xff8a7a);
  const oga = ater ? [13, -7] : [13, -24]; P.px(oga[0], oga[1], 0x1a1216); P.px(oga[0] - LX, oga[1] - 1, GRADDE);
  P.px(A[0] - 2, A[1], REN[2]); P.px(A[0] - 3, A[1], REN[1]); P.px(A[0] - 3, A[1] + 1, REN[3]);    // örat
  horn(P, A, 0, HORN, ater);
  // halsbandet med bjällran
  const hb = ater ? [[8, -15], [9, -14], [10, -13]] : [[8, -21], [8, -20], [9, -19]];
  hb.forEach(([i, j], q) => P.px(i, j, RODT[q === 0 ? 3 : 1 + (q & 1)]));
  P.px(hb[2][0] + 1, hb[2][1], GULD[3]); P.px(hb[2][0] + 1, hb[2][1] + 1, GULD[1]);
}
const RENC = new Map();
function renBild(ben, ater, rodnos, dir) {
  const left = dir === 'left', k = `${ben}${ater ? 1 : 0}${rodnos ? 1 : 0}${left ? 'L' : 'R'}`;
  let s = RENC.get(k); if (s) return s;
  const W = 46, H = 46, ox = -22, oy = -42, P = new Pix(W, H, ox, oy);
  LX = left ? -1 : 1;
  try { malaRen(P, ben, ater, rodnos); } finally { LX = 1; }
  kontur(P);
  let cv = P.flush();
  if (left) { const m = document.createElement('canvas'); m.width = W; m.height = H; const c = m.getContext('2d'); c.translate(W, 0); c.scale(-1, 1); c.drawImage(cv, 0, 0); cv = m; }
  s = { cv, dx: left ? -(ox + W - 1) : ox, dy: oy }; RENC.set(k, s); return s;
}
// en ren: kropp, hals, huvud med horn; rodnos = röd nos som lyser
export function ritaRen(ctx, x, y, dir, t, rodnos = false, ater = false) {
  const ben = Math.floor(t * 5) % 2, s = renBild(ben, ater, rodnos, dir);
  skugga(ctx, x, y, 13, 2.5, 0.3);
  ctx.drawImage(s.cv, Math.round(x) + s.dx, Math.round(y) + s.dy);
  if (rodnos && Math.floor(t * 2) % 2) { const [nx, ny] = NOS(ater); R(ctx, '#ffd0c0', Math.round(x) + (dir === 'left' ? -nx : nx), Math.round(y) + ny, 1, 1); }
}

// ---------------------------------------------------------------- staketet runt renhagen
// slanstaket i brunt trä med snö på stolparna och slanorna; den bakre sträckan och sidorna ritas bakom renarna
function malaLopa(P, w, seed) {
  const posts = []; for (let x = 0; x <= w; x += 20) posts.push(Math.min(x, w - 3));
  for (const [ry, rh] of [[-11, 2], [-6, 2]]) {
    fyll(P, 0, ry, w, ry + rh - 1, (X, Y) => tone(TRAE, (Y === ry ? 0.88 : 0.48) + (hash(X >> 2, ry, seed) - 0.5) * 0.14, X, Y));
    for (let X = 0; X <= w; X++) if (hash(X >> 1, ry, seed + 1) > 0.25) { P.px(X, ry - 1, SNO[hash(X, ry, seed + 2) > 0.4 ? 4 : 3]); if (hash(X >> 2, ry, seed + 3) > 0.75) P.px(X, ry - 2, SNO[3]); }
  }
  for (const x of posts) {
    const h = 14 + Math.round(hash(x, 1, seed) * 2);
    fyll(P, x, -h, x + 2, 0, (X, Y) => tone(TRAE, (X === x ? 0.86 : X === x + 2 ? 0.34 : 0.6) - (Y + h) / h * 0.1, X, Y));
    P.hl(x - 1, -h - 1, 5, SNO[4]); P.hl(x, -h - 2, 3, SNO[3]); P.px(x + 3, -h, SNO[2]);
    P.px(x - 1, -1, SNO[4]); P.px(x + 3, -1, SNO[3]); P.hl(x - 2, 0, 7, SNO[3]);
  }
  kontur(P);
  for (let x = 0; x <= w + 3; x++) { if (tom(P, x + 1, 2)) P.px(x + 1, 2, SKUGGA, bayer(x, 2) > 0.3 ? 0.22 : 0.12); }
}
function malaSida(P, h, seed) {
  const n = Math.max(1, Math.round(h / 18));
  for (let y = -10; y <= h - 2; y++) { P.px(1, y, tone(TRAE, 0.9, 1, y)); P.px(2, y, tone(TRAE, 0.42, 2, y)); if (hash(1, y >> 1, seed) > 0.4) P.px(0, y, SNO[4]); }
  for (let k = 0; k <= n; k++) {
    const y = Math.round(h * k / n), hh = 14;
    fyll(P, 0, y - hh, 2, y, (X, Y) => tone(TRAE, (X === 0 ? 0.86 : X === 2 ? 0.34 : 0.6), X, Y));
    P.hl(-1, y - hh - 1, 5, SNO[4]); P.hl(0, y - hh - 2, 3, SNO[3]); P.hl(-1, y, 5, SNO[3]);
  }
  kontur(P);
  for (let y = -8; y <= h + 1; y++) if (tom(P, 4, y)) P.px(4, y, SKUGGA, bayer(4, y) > 0.3 ? 0.2 : 0.1);
}
export function ritaStaket(ctx, fram) {
  const [x0, y0, x1, y1] = RENHAGE, w = x1 - x0, h = y1 - y0;
  const lopa = (k) => bild(`stk|lopa|${k}`, w + 12, 32, 4, 22, (P) => malaLopa(P, w, 40 + k));
  if (fram) { put(ctx, lopa(1), x0, y1); return; }
  put(ctx, lopa(0), x0, y0);
  const sida = bild('stk|sida', 12, h + 30, 3, 22, (P) => malaSida(P, h, 50));
  put(ctx, sida, x0, y0); put(ctx, sida, x1 - 3, y0);
}

// ---------------------------------------------------------------- lyktorna, skylten och hållplatsen
export function ritaLykta(ctx, x, y, natt) {
  put(ctx, bild(`lykta|${natt ? 1 : 0}`, 20, 50, 9, 46, (P) => {
    fyll(P, -2, -3, 3, -1, (X, Y) => tone(JARN, Y === -3 ? 0.9 : 0.5 - (X + 2) * 0.06, X, Y));
    fyll(P, 0, -30, 1, -4, (X, Y) => tone(JARN, X === 0 ? 0.8 : 0.35, X, Y));
    fyll(P, -2, -31, 3, -30, (X, Y) => tone(JARN, Y === -31 ? 0.8 : 0.4, X, Y));
    fyll(P, -2, -37, 3, -32, (X, Y) => (X === -2 || X === 3 || Y === -37) ? tone(JARN, X === -2 ? 0.75 : 0.35, X, Y) : natt ? (Y > -34 ? GLN[3] : GLN[4]) : (X === -1 ? 0xf4f6ee : 0xc8d0ca));
    P.px(0, -34, natt ? 0xffffff : 0xf0d070); P.px(0, -33, natt ? GLN[4] : 0xd0a040);
    fyll(P, -3, -39, 4, -38, (X, Y) => tone(JARN, Y === -39 ? 0.85 : 0.45, X, Y)); P.px(0, -40, JARN[3]); P.px(1, -40, JARN[2]);
    P.hl(-3, -40, 8, SNO[4]); P.hl(-2, -41, 5, SNO[3]); P.px(0, -42, SNO[4]);
    for (let k = 0; k < 5; k++) { const yy = -27 + k * 5, xx = k % 2 ? 2 : -1; P.px(xx, yy, tone(GRAN, 0.7, xx, yy)); P.px(xx, yy + 1, tone(GRAN, 0.4, xx, yy)); P.px(xx + (k % 2 ? -1 : 1), yy + 2, k % 2 ? RODT[2] : GRAN[3]); }
    P.px(-1, -29, RODT[3]); P.px(2, -29, RODT[2]); P.px(0, -28, RODT[1]);                          // rosetten
    snohog(P, 0, -1, 4, 2);
    kontur(P);
    skuggEll(P, 3, 1, 6, 2, 0.28);
  }), x, y);
}
export function ritaSkylt(ctx) {
  const s1 = $t('TOMTELANDET'), s2 = $t('VERKSTAD · BAGERI · RENAR'), w = Math.max(textW(SMALL, s1), textW(SMALL, s2)) + 12;
  put(ctx, bild(`skylt|${s1}|${s2}`, w + 16, 60, (w >> 1) + 8, 54, (P) => {
    const x0 = -(w >> 1), x1 = x0 + w - 1;
    planka(P, -1, -25, 1, -1, TRAE, true, 4);
    fyll(P, x0, -45, x1, -24, (X, Y) => (X === x0 || X === x1 || Y === -45 || Y === -24) ? tone(TRAE, X === x0 || Y === -45 ? 0.85 : 0.3, X, Y) : (Y === -43 || Y === -26) ? RODT[2] : tone(VIT, 0.84 - (Y + 45) * 0.012 - (X - x0) / w * 0.1, X, Y));
    text(P, SMALL, s1, x0 + 6, -41, RODT[1]); text(P, SMALL, s2, x0 + 6, -33, GRONB[2]);
    for (let X = x0 - 1; X <= x1 + 1; X++) { P.px(X, -46, SNO[4]); if (hash(X >> 1, 1, 6) > 0.35) P.px(X, -47, SNO[hash(X, 2, 6) > 0.5 ? 4 : 3]); if (hash(X >> 2, 3, 6) > 0.8) P.px(X, -48, SNO[3]); }
    for (let k = 0; k < 9; k++) { const i = k % 3, j = (k / 3) | 0; P.px(x0 + 1 + i * 2, -46 + j, tone(GRAN, 0.4 + hash(k, 1, 7) * 0.4, k, j)); }   // granriset i hörnet
    P.px(x0 + 4, -46, RODT[3]); P.px(x0 + 5, -45, RODT[2]); P.px(x0 + 3, -45, RODT[2]);
    snohog(P, 0, -1, 5, 2);
    kontur(P);
    skuggEll(P, 3, 1, 6, 2, 0.28);
  }), SKYLT.x, SKYLT.y);
}
export function ritaHallplats(ctx) {
  put(ctx, bild('hallplats', 24, 46, 10, 42, (P) => {
    fyll(P, 0, -26, 1, -1, (X, Y) => tone(ZINK, X === 0 ? 0.85 : 0.35, X, Y));
    fyll(P, -6, -35, 7, -26, (X, Y) => (X === -6 || X === 7 || Y === -35 || Y === -26) ? tone(RODT, X === -6 || Y === -35 ? 0.8 : 0.35, X, Y) : tone(VIT, 0.9 - (Y + 35) * 0.03, X, Y));
    P.rect(-3, -33, 8, 4, RODT[2]); P.hl(-3, -33, 8, RODT[3]); P.px(-2, -32, 0xcce2f4); P.px(0, -32, 0xcce2f4); P.px(2, -32, 0xcce2f4); P.px(-2, -29, JARN[1]); P.px(3, -29, JARN[1]);   // bussen
    fyll(P, -2, -20, 3, -14, (X, Y) => (Y === -20 ? ZINK[4] : tone(VIT, 0.8, X, Y))); for (let Y = -18; Y <= -15; Y++) P.hl(-1, Y, 3 + (Y & 1), JARN[3]);   // tidtabellen
    P.hl(-7, -36, 15, SNO[4]); P.hl(-5, -37, 10, SNO[3]); P.hl(-2, -21, 6, SNO[4]);
    snohog(P, 1, -1, 4, 2);
    kontur(P);
    skuggEll(P, 4, 1, 6, 2, 0.28);
  }), HALLPLATS.x, HALLPLATS.y);
}
// snögubben och elden lånas från Skidbacken (de ritar på fasta platser där – flytta bilden hit)
export function ritaSnogubbe(ctx, t) { ctx.save(); ctx.translate(SNOGUBBE.x - SKID_SNOGUBBE.x, SNOGUBBE.y - SKID_SNOGUBBE.y); skidSnogubbe(ctx, t); ctx.restore(); }
export function ritaEld(ctx, t) { ctx.save(); ctx.translate(ELD.x - SKID_ELD.x, ELD.y - SKID_ELD.y); skidEld(ctx, t); ctx.restore(); }

// norrskenet: gröna och lila slöjor som böljar över himlen (styrka 0–1)
export function ritaNorrsken(ctx, VW, t, styrka) {
  if (styrka <= 0) return;
  for (let x = 0; x < VW; x += 3) {
    const a = Math.sin(x / 70 + t * 0.35) * 0.5 + Math.sin(x / 31 - t * 0.2) * 0.3, y0 = 26 + Math.round(a * 16), h = 26 + Math.round(Math.sin(x / 47 + t * 0.5) * 12);
    const al = (0.10 + 0.08 * Math.sin(x / 19 + t)) * styrka;
    ctx.fillStyle = `rgba(90,240,160,${Math.max(0, al).toFixed(3)})`; ctx.fillRect(x, y0, 3, h);
    ctx.fillStyle = `rgba(170,110,240,${Math.max(0, al * 0.6).toFixed(3)})`; ctx.fillRect(x, y0 - 8, 3, 10);
  }
}
// snöfallet över hela bilden
export function ritaSnofall(ctx, VW, VH, t) { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let k = 0; k < 46; k++) { const x = (hash(k, 1, 41) * VW + Math.sin(t * 0.7 + k) * 8 + VW) % VW, y = (hash(k, 2, 41) * VH + t * (14 + (k % 5) * 5)) % VH; ctx.fillRect(Math.round(x), Math.round(y), k % 7 === 0 ? 2 : 1, k % 7 === 0 ? 2 : 1); } }
