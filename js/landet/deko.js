// LANDET – rekvisitan som står på marken och ritas y-sorterat av scenen (js/scenes/landet.js):
//   staketBitar(pen, stil, grind, sten) → [{ fy, draw(ctx) }]   hagarnas staket ('tra' = slanstaket i trä, 'vit' = vitmålat)
//     pen = [x0, y0, x1, y1]; grind = [gx0, gx1] lucka i norra staketet; sten = södra sidan är fårhagens stenmur (marken)
//   ritaHinder(ctx, h)          ridbanans hinder (HINDER i karta.js: x, y, typ bom|oxer|mur, färg c)
//   ritaOrtsskylt(ctx)          ortsskylten PIXELSTADEN med rött streck (ORTSSKYLT)
//   ritaHallplats(ctx)          busshållplatsen LANDET med bänk (HALLPLATS)
//   ritaButik(ctx, oppen)       gårdsbutiken vid vägen (BUTIK); oppen = man äger gården (ägg och mjölk på disken)
//   ritaDomartorn(ctx)          domartornet vid ridbanan (HUS.domartorn)
//   ritaTrad(ctx, x, y, sort, t) lövträd ('lov') och granar ('gran'), fötterna i (x, y) – stadens träd (propKit)
//   dekoBitar() → [{ fy, draw(ctx) }]   småsaker: vägpinnar, brevlådor, mjölkpall, vattenkar, plastbalar, buskar, stenar
// Allt ritas med fotpunkten i världens koordinater (scenen har redan flyttat ctx med kameran).
// Samma teknik som staden (js/city/props.js): allt målas EN gång med Pix (ett pixelkorn), tonramper med
// Bayer-dither, mörk varm kontur, slagskugga, ljuset uppifrån vänster – och cachas som bilder.
import { Pix, SMALL, BIG, text, textW, mix, hash, bayer } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';
import { L, HALLPLATS, ORTSSKYLT, KOHAGE, HASTHAGE, BRO, LW } from './karta.js';
import { husBild, husPos } from './hus.js';
import { propKit } from '../city/props.js';

export const BUTIK = { x: 660, y: 206 };   // gårdsbutiken vid vägen (norra renen, väster om gården)

// ---------- paletter (mörk → ljus) ----------
const TRA = [0x35211a, 0x573822, 0x7c532e, 0xa37442, 0xc6975e, 0xe0ba84];
const GRA = [0x3a342e, 0x5a5146, 0x7c7262, 0x9e9480, 0xbeb49e, 0xd8d0ba];   // grånat trä (gärdsgårdens slanor)
const VIT = [0x6c6658, 0x989080, 0xc2baa6, 0xe0d8c4, 0xf4ecd8, 0xfff8ec];
const STAL = [0x3e444c, 0x646c76, 0x8e98a2, 0xbcc4cc, 0xe6ecf0];
const JARN = [0x101216, 0x1e2228, 0x30363e, 0x4a525c, 0x6e7884];
const STEN = [0x4c4840, 0x6e685c, 0x928c7c, 0xb6b09e, 0xd6d0be];
const TEGEL = [0x5a2a1e, 0x7e3c28, 0xa24e32, 0xc0663e, 0xd88456];
const BLAD = [0x10260f, 0x1c3e18, 0x2c5a22, 0x40782c, 0x5e9a3a, 0x86bc52];
const KONTUR = 0x2a1c1e;

// ---------- grundverktyg (som i staden) ----------
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function tone(pal, v, x, y) {
  const f = clamp(v, 0, 0.999) * (pal.length - 1);
  let i = Math.floor(f);
  if (f - i > 0.25 + bayer(x, y) * 0.5) i++;
  return pal[Math.min(pal.length - 1, i)];
}
const S = new Map();
function bild(key, w, h, ax, ay, fn) { let s = S.get(key); if (s) return s; const P = new Pix(w, h, -ax, -ay); fn(P); s = { img: P.flush(), ax, ay, w, h }; S.set(key, s); return s; }
const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
const tom = (P, x, y) => { const xx = x - P.ox, yy = y - P.oy; return xx >= 0 && yy >= 0 && xx < P.w && yy < P.h && !P.d[(yy * P.w + xx) * 4 + 3]; };
// mörk kontur runt allt som är målat: hård nedtill/höger, mjukare upptill/vänster
function kontur(P, dark = KONTUR, soft = dark, softA = 0.6) {
  const { w, h, d } = P;
  const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 200;
  const add = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3]) continue;
    const hard = A(x, y - 1) || A(x - 1, y), sft = A(x, y + 1) || A(x + 1, y);
    if (hard || sft) add.push(x, y, hard ? 1 : 0);
  }
  for (let i = 0; i < add.length; i += 3) P.px(add[i] + P.ox, add[i + 1] + P.oy, add[i + 2] ? dark : soft, add[i + 2] ? 1 : softA);
}
// slagskugga på marken – bara på tomma pixlar (läggs sist)
function markskugga(P, cx, cy, rx, ry, a = 0.3) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t >= 1 || !tom(P, x, y)) continue;
    const q = clamp(Math.round((1 - t) * 3 + bayer(x, y) - 0.5), 0, 3) / 3;
    if (q > 0) P.px(x, y, 0x0a0c18, a * (0.4 + 0.6 * q));
  }
}
const skuggpx = (P, x, y, a) => { if (tom(P, x, y)) P.px(x, y, 0x0a0c18, a); };
// en liggande bräda/slana: h rader, ljus ovansida → skuggad undersida, ådring längs med
function brada(P, x, y, w, h, pal, seed = 0, lyft = 0) {
  for (let i = 0; i < w; i++) {
    const g = (hash((x + i) >> 2, y + seed, 5) - 0.5) * 0.16 + (hash(x + i, y, seed + 9) > 0.93 ? -0.18 : 0) + lyft;
    for (let j = 0; j < h; j++) P.px(x + i, y + j, tone(pal, (h === 1 ? 0.7 : 0.92 - (j / (h - 1)) * 0.5) + g, x + i, y + j));
  }
}
// en stående stolpe: bredd w, från y0 (topp) till y1 (fot); ljus vänsterkant, skuggad högerkant, ljus topp
function stolpe(P, x, y0, y1, w, pal, seed = 0) {
  for (let y = y0; y <= y1; y++) for (let i = 0; i < w; i++) {
    let v = (w === 1 ? 0.62 : 0.86 - (i / (w - 1)) * 0.52) + (hash(x + i, y >> 1, seed) - 0.5) * 0.14 - ((y - y0) / Math.max(1, y1 - y0)) * 0.1;
    if (y === y0) v += 0.2;
    P.px(x + i, y, tone(pal, v, x + i, y));
  }
}

// verktygen och paletterna delas med andra scener i landets stil (agilitybanan, js/scenes/agility.js)
export { tone, kontur, markskugga, skuggpx, stolpe, brada, TRA, GRA, VIT, STAL, JARN, STEN, BLAD, KONTUR };

// ---------- staketen ----------
// stil: tra = slanstaket (bruna stolpar, grånade slanor), vit = vitmålat brädstaket, nat = vita stolpar med hönsnät
const STK = {
  tra: { H: 13, pw: 3, post: TRA, rail: GRA, rails: [[-11, 2], [-6, 2]] },
  vit: { H: 15, pw: 3, post: VIT, rail: VIT, rails: [[-13, 3], [-7, 3]] },
  nat: { H: 17, pw: 2, post: VIT, rail: VIT, rails: [[-16, 2], [-2, 2]] },
};
const STEG = 16, SIDSTEG = 27;   // sidorna ses i förkortning: glesare stolpar så att slanorna syns emellan
// stolparnas lägen längs en sträcka 0..w (jämnt fördelade, en i varje ände; grinden får egna stolpar)
function stolpLagen(w, pw, gap) {
  const out = [];
  const span = (a, b) => { const n = Math.max(1, Math.round((b - pw - a) / STEG)); for (let k = 0; k <= n; k++) out.push(Math.round(a + ((b - pw - a) * k) / n)); };
  if (gap) { span(0, gap[0]); span(gap[1], w); } else span(0, w);
  return out;
}
// vågrät sträcka: x 0..w, fotlinjen y = 0; gap = [g0, g1] (lokala x) är grindöppningen
function malaLopa(P, w, stil, seed, gap) {
  const K = STK[stil], posts = stolpLagen(w, K.pw, gap);
  const oppen = (x) => gap && x >= gap[0] && x < gap[1];
  // slanorna: en bit per fack, lite olika höjd och ton i varje fack (handhugget), sticker ut förbi stolpen
  for (let k = 0; k < posts.length - 1; k++) {
    const a = posts[k], b = posts[k + 1];
    if (oppen(a + K.pw + 1)) continue;
    K.rails.forEach(([ry, rh], r) => {
      const j = stil === 'tra' ? Math.round(hash(k, r, seed) * 1.4 - 0.2) : 0;
      brada(P, a + 1, ry + j, b - a + K.pw - 1 + (stil === 'tra' && k < posts.length - 2 && !oppen(b + K.pw + 1) ? 2 : 0), rh, K.rail, seed + r * 7 + k, (hash(k, r, seed + 3) - 0.5) * 0.16);
      if (stil === 'vit') for (let x = a + K.pw + 5; x < b - 3; x += 7 + Math.floor(hash(x, r, seed) * 5)) P.px(x, ry + 1, VIT[2]);   // spikar/flagad färg
    });
  }
  // stolparna (framför slanorna); grindstolparna är grövre och högre
  posts.forEach((x, k) => {
    const vidGrind = gap && (x + K.pw === gap[0] || x === gap[1]);
    const h = K.H + (vidGrind ? 3 : 0) + (stil === 'tra' ? Math.round(hash(k, 7, seed) * 2 - 0.6) : 0);
    stolpe(P, x, -h, 0, K.pw, K.post, seed + k);
    if (stil !== 'tra' || vidGrind) { P.hl(x - 1, -h - 1, K.pw + 2, K.post[5]); P.px(x + K.pw, -h - 1, K.post[3]); if (vidGrind) P.hl(x, -h - 2, K.pw, K.post[4]); }
    else P.px(x, -h, K.post[5]);
    if (hash(k, 11, seed) > 0.6) { P.px(x - 1, 0, 0x4a8a34); P.px(x + K.pw, 0, 0x2e6a26); if (hash(k, 12, seed) > 0.5) P.px(x - 1, -1, 0x5e9a3a); }   // grästuva vid foten
  });
  kontur(P, mix(KONTUR, K.post[0], 0.35), mix(KONTUR, K.post[1], 0.5), 0.55);
  if (stil === 'nat') {   // hönsnätet: rutmönster i tunn tråd mellan slanorna
    for (let x = 0; x < w; x++) for (let y = -13; y <= -4; y++) {
      if (!tom(P, x, y)) continue;
      const d1 = ((x + y) % 4 + 4) % 4 === 0, d2 = ((x - y) % 4 + 4) % 4 === 0;
      if (d1 || d2) P.px(x, y, d1 ? 0xd8dcd4 : 0x8a9088, 0.62);
    }
  }
  // slagskuggan på gräset: stolparna kastar en kort sned skugga, slanorna en tunn rand
  for (let x = 0; x < w + 6; x++) {
    if (oppen(x - 2)) continue;
    if (x < w + 2) { skuggpx(P, x + 1, 2, bayer(x, 2) > 0.3 ? 0.2 : 0.1); if (bayer(x, 3) > 0.55) skuggpx(P, x + 2, 3, 0.12); }
  }
  for (const x of posts) for (let i = 0; i < 6; i++) { skuggpx(P, x + K.pw + i, 1 + (i >> 1), 0.3 - i * 0.03); skuggpx(P, x + K.pw + i, 2 + (i >> 1), 0.2 - i * 0.02); }
}
// lodrät sträcka sedd snett uppifrån: slanorna löper "inåt" som ett smalt band, stolparna står med jämna mellanrum
function malaSida(P, h, stil, seed) {
  const K = STK[stil], n = Math.max(1, Math.round(h / SIDSTEG)), posts = [];
  for (let k = 0; k <= n; k++) posts.push(Math.round((h * k) / n));
  const [r0y] = K.rails[0];
  // slanorna: övre slanan syns som en ljus kant, den undre i skugga bredvid
  for (let y = r0y + 1; y <= h - 2; y++) {
    const k = Math.floor((y / h) * n), g = (hash(k, y >> 2, seed) - 0.5) * 0.14;
    if (stil === 'tra') { P.px(1, y, tone(K.rail, 0.92 + g, 1, y)); if (y > r0y + 5) P.px(2, y, tone(K.rail, 0.42 + g, 2, y)); continue; }   // smalare än stolparna
    P.px(0, y, tone(K.rail, 0.9 + g, 0, y));
    P.px(1, y, tone(K.rail, (stil === 'nat' ? 0.5 : 0.56) + g, 1, y));
    if (stil !== 'nat' && y > r0y + 5) P.px(2, y, tone(K.rail, 0.3 + g, 2, y));
  }
  posts.forEach((y, k) => {
    const hh = K.H + (stil === 'tra' ? Math.round(hash(k, 7, seed) * 2 - 0.6) : 0);
    stolpe(P, 0, y - hh, y, 3, K.post, seed + k * 3);
    if (stil !== 'tra') { P.hl(-1, y - hh - 1, 5, K.post[5]); P.px(3, y - hh - 1, K.post[3]); } else P.px(0, y - hh, K.post[5]);
    P.px(1, y - hh + 4, K.post[1]); P.px(1, y - hh + 9, K.post[1]);   // slanornas fästen
  });
  kontur(P, mix(KONTUR, K.post[0], 0.35), mix(KONTUR, K.post[1], 0.5), 0.55);
  // skuggan faller åt höger på gräset
  for (let y = r0y + 8; y <= h + 1; y++) { skuggpx(P, 4, y, bayer(4, y) > 0.3 ? 0.22 : 0.12); if (bayer(5, y) > 0.5) skuggpx(P, 5, y, 0.14); if (stil !== 'nat' && bayer(6, y) > 0.8) skuggpx(P, 6, y, 0.1); }
  for (const y of posts) for (let i = 0; i < 7; i++) { skuggpx(P, 4 + i, y + 1 + (i >> 1), 0.3 - i * 0.03); skuggpx(P, 4 + i, y + (i >> 1), 0.2 - i * 0.02); }
}
// grindhalvan: uppslagen och lutad mot staketet (ram, snedsträva, gångjärn)
function malaGrind(P, w, stil, hoger) {
  const pal = TRA, top = -13, bot = -1;
  brada(P, 0, top, w, 2, pal, 3, 0.05); brada(P, 0, bot - 1, w, 2, pal, 5, -0.05);
  for (let i = 2; i < w - 2; i++) { const y = top + 2 + Math.round(((hoger ? w - 5 - i + 2 : i - 2) / Math.max(1, w - 5)) * (bot - top - 4)); P.px(i, y, pal[3]); }   // snedsträvan
  stolpe(P, 0, top - 1, bot, 2, pal, 1); stolpe(P, w - 2, top - 1, bot, 2, pal, 2);
  const hx = hoger ? 0 : w - 1;
  P.px(hx, top + 1, JARN[3]); P.px(hx, bot - 2, JARN[3]); P.px(hoger ? w - 2 : 1, -7, JARN[4]);   // gångjärn och hasp
  kontur(P, mix(KONTUR, TRA[0], 0.35), mix(KONTUR, TRA[1], 0.5), 0.55);
  for (let x = 1; x < w + 3; x++) skuggpx(P, x, 1, bayer(x, 1) > 0.3 ? 0.24 : 0.14);
}
const STAKET = new Map();
export function staketBitar(pen, stil, gap = null, sten = false) {
  const key = pen.join(',') + '|' + stil + '|' + (gap ? gap.join(',') : '') + '|' + sten;
  let out = STAKET.get(key);
  if (out) return out;
  out = [];
  const [x0, y0, x1, y1] = pen, w = x1 - x0, h = y1 - y0;
  const st = stil === 'vit' ? (h < 40 ? 'nat' : 'vit') : 'tra', K = STK[st], seed = (x0 * 7 + y0 * 3) | 0;
  const lopa = (k, g) => bild(`lopa|${key}|${k}`, w + 12, K.H + 14, 2, K.H + 6, (P) => malaLopa(P, w, st, seed + k, g));
  // norra sidan (med grindöppningen) och södra sidan
  const norr = lopa(0, gap ? [gap[0] - x0, gap[1] - x0] : null);
  out.push({ fy: y0, draw: (ctx) => put(ctx, norr, x0, y0) });
  if (gap) {
    const gw = Math.min(22, ((gap[1] - gap[0]) >> 1) + 3);
    const gv = bild(`grind|${st}|${gw}|0`, gw + 6, 22, 1, 15, (P) => malaGrind(P, gw, st, false)), gh = bild(`grind|${st}|${gw}|1`, gw + 6, 22, 1, 15, (P) => malaGrind(P, gw, st, true));
    out.push({ fy: y0 + 0.2, draw: (ctx) => { put(ctx, gv, gap[0] - K.pw - gw, y0 + 3); put(ctx, gh, gap[1] + K.pw, y0 + 3); } });
  }
  if (!sten) { const syd = lopa(1, null); out.push({ fy: y1, draw: (ctx) => put(ctx, syd, x0, y1) }); }
  // sidorna: en bild per sida, ritad i skivor (en per stolpfack) så att djur och figur y-sorteras rätt mot staketet
  const ay = K.H + 4, n = Math.max(1, Math.round(h / SIDSTEG));
  [x0, x1 - 3].forEach((sx, si) => {
    const s = bild(`sida|${key}|${si}`, 14, h + ay + 8, 2, ay, (P) => malaSida(P, h, st, seed + 31 + si * 17));
    for (let k = 0; k < n; k++) {
      const a = k === 0 ? 0 : Math.round((h * k) / n) + ay, b = k === n - 1 ? s.h : Math.round((h * (k + 1)) / n) + ay;
      out.push({ fy: k === n - 1 ? y1 - 0.5 : y0 + b - ay, draw: (ctx) => ctx.drawImage(s.img, 0, a, s.w, b - a, sx - s.ax, y0 - s.ay + a, s.w, b - a) });
    }
  });
  STAKET.set(key, out);
  return out;
}

// ---------- ridbanans hinder ----------
// stöd i vitmålat trä med färgade band, randiga bommar, tegelmur och blomlådor vid foten
function malaHinder(P, typ, c) {
  const ljus = mix(c, 0xfff8ec, 0.4), mork = mix(c, KONTUR, 0.38);
  const bom = (y, x0 = -11, x1 = 11) => { for (let x = x0; x <= x1; x++) { const f = ((x - x0) >> 2) & 1; P.px(x, y, f ? ljus : VIT[5]); P.px(x, y + 1, f ? c : VIT[4]); P.px(x, y + 2, f ? mork : VIT[2]); } };
  const stod = (x, h) => {
    stolpe(P, x, -h, 0, 3, VIT, x);
    P.hl(x, -h, 3, c); P.px(x, -h, ljus); P.hl(x, -h + 6, 3, c); P.px(x + 2, -h + 6, mork); P.px(x + 2, -h, mork);
    P.hl(x - 2, 0, 7, VIT[3]); P.hl(x - 2, 1, 7, VIT[1]); P.px(x - 2, 0, VIT[5]);   // foten
  };
  if (typ === 'oxer') { for (const x of [-15, 11]) stod(x + 2, 17); bom(-14, -12, 12); }   // bakre paret och bommen
  for (const x of [-15, 12]) stod(x, typ === 'mur' ? 17 : 20);
  if (typ === 'mur') {
    for (let y = -11; y <= 0; y++) for (let x = -11; x <= 11; x++) {
      const row = (y + 11) >> 1, fog = (y + 11) % 2 === 1 && ((x + 11 + row * 3) % 6 === 0);
      let v = 0.74 - ((x + 11) / 22) * 0.3 + (hash((x + 11 + row * 3) / 6 | 0, row, 4) - 0.5) * 0.3 - (y === 0 ? 0.25 : 0);
      if (fog || ((y + 11) % 4 === 3 && hash(x, y, 2) > 0.6)) v -= 0.3;
      P.px(x, y, tone(TEGEL, v, x, y));
    }
    P.hl(-12, -13, 25, STEN[4]); P.hl(-12, -12, 25, STEN[2]); P.px(12, -13, STEN[2]);   // murkrönet
    bom(-17);
  } else if (typ === 'oxer') { bom(-11); P.hl(-11, -3, 23, VIT[4]); P.hl(-11, -2, 23, VIT[2]); }
  else { bom(-15); bom(-9); for (let x = -11; x <= 11; x++) { const f = ((x + 11) >> 2) & 1; P.px(x, -1, f ? c : VIT[4]); P.px(x, 0, f ? mork : VIT[2]); } }
  // blomlådor vid stöden
  for (const [x, s] of [[-19, 3], [14, 8]]) {
    P.hl(x, 2, 6, TRA[3]); P.hl(x, 3, 6, TRA[1]); P.px(x, 2, TRA[4]);
    for (let i = 0; i < 6; i++) { P.px(x + i, 1, BLAD[2 + ((i + s) % 3)]); if ((i + s) % 2) P.px(x + i, 0, i % 3 ? ljus : 0xfff088); else if (hash(i, s, 3) > 0.4) P.px(x + i, 0, BLAD[4]); }
  }
  kontur(P, mix(KONTUR, 0x4a3a30, 0.3), 0x5a4a40, 0.5);
  markskugga(P, 2, 3, 20, 2.6, 0.3);
}
export const ritaHinder = (ctx, h) => put(ctx, bild(`hinder|${h.typ}|${h.c}`, 48, 36, 24, 28, (P) => malaHinder(P, h.typ, h.c)), h.x, h.y);

// ---------- skyltarna ----------
// ortsskylten: vit skylt med svart kant, PIXEL / STADEN och rött snedstreck (orten slutar) på två stålstolpar
export const ritaOrtsskylt = (ctx) => {
  const a = $t('PIXEL'), b = $t('STADEN');
  put(ctx, bild(`ort|${a}|${b}`, 72, 56, 36, 50, (P) => {
    const w = Math.max(textW(BIG, a), textW(BIG, b), 34) + 10, x0 = -(w >> 1), y0 = -46, h = 23;
    for (const x of [x0 + 5, x0 + w - 7]) { for (let y = y0 + h; y <= 0; y++) { P.px(x, y, STAL[3]); P.px(x + 1, y, STAL[1]); } P.hl(x - 1, 0, 4, STAL[0]); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) P.px(x0 + x, y0 + y, tone([0xd8d0bc, 0xece4d0, 0xfff8ec], 0.8 - (y / h) * 0.35 - (x / w) * 0.15, x, y));
    P.box(x0, y0, w, h, 0x1e1a1e); P.box(x0 + 1, y0 + 1, w - 2, h - 2, 0x1e1a1e);
    for (const [cx, cy] of [[x0, y0], [x0 + w - 1, y0], [x0, y0 + h - 1], [x0 + w - 1, y0 + h - 1]]) P.erase(cx, cy, 1, 1);
    // rött snedstreck från nedre vänstra till övre högra hörnet
    for (let x = 3; x < w - 3; x++) { const y = y0 + h - 4 - Math.round(((x - 3) / (w - 7)) * (h - 7)); P.px(x0 + x, y - 1, 0xf0605a); P.px(x0 + x, y, 0xd8343c); P.px(x0 + x, y + 1, 0xa82030); }
    text(P, BIG, a, -(textW(BIG, a) >> 1), y0 + 4, 0x1e1a1e); text(P, BIG, b, -(textW(BIG, b) >> 1), y0 + 13, 0x1e1a1e);
    P.px(x0 + 6, y0 + h, STAL[4]); P.px(x0 + w - 6, y0 + h, STAL[4]);   // fästena
    kontur(P, KONTUR, 0x3a3038, 0.5);
    markskugga(P, 3, 1, w * 0.45, 2, 0.3);
  }), ORTSSKYLT.x, ORTSSKYLT.y);
};
// busshållplatsen: stolpe med gul BUSS-skylt, grön namnskylt LANDET, tidtabell och en träbänk
export const ritaHallplats = (ctx) => {
  const namn = $t('LANDET');
  put(ctx, bild(`hpl|${namn}`, 96, 72, 40, 64, (P) => {
    // bänken (till höger om stolpen): ryggstöd och sits av ribbor, ben i trä
    for (const x of [7, 25]) { stolpe(P, x, -17, -11, 2, TRA, x); }
    for (const y of [-17, -14]) brada(P, 6, y, 22, 2, TRA, y);
    brada(P, 5, -10, 24, 2, TRA, 2, 0.1); brada(P, 5, -8, 24, 2, TRA, 4);
    P.hl(5, -6, 24, TRA[0]);
    for (const x of [7, 25]) { stolpe(P, x, -5, 0, 2, TRA, x + 3); P.px(x - 1, 0, TRA[1]); }
    // stolpen
    for (let y = -46; y <= 0; y++) { P.px(0, y, STAL[3]); P.px(1, y, STAL[1]); }
    P.hl(-1, 0, 4, STAL[0]);
    // gul skylt BUSS som i staden
    const x0 = -13, w = 27;
    P.rect(x0, -60, w, 13, 0xf4d020); P.box(x0, -60, w, 13, 0x1a1a1e); P.hl(x0 + 1, -59, w - 2, 0xfff08a); P.hl(x0 + 1, -49, w - 2, 0xc8a010);
    text(P, BIG, $t('BUSS'), x0 + 2, -57, 0x1a1a1e);
    // grön namnskylt
    const nw = textW(SMALL, namn) + 6, nx = -(nw >> 1) + 1;
    P.rect(nx, -46, nw, 9, 0x1f7a3a); P.box(nx, -46, nw, 9, 0xe8f0e8); P.hl(nx + 1, -45, nw - 2, 0x2e9a4c); text(P, SMALL, namn, nx + 3, -44, 0xfff8ec);
    // tidtabellen
    P.rect(-4, -34, 9, 12, 0xf4f0e4); P.box(-4, -34, 9, 12, 0x5a626c);
    P.hl(-2, -32, 5, 0x1f5ab0); for (let y = -30; y <= -24; y += 2) P.hl(-2, y, y % 4 ? 4 : 5, 0x8a929a);
    kontur(P, KONTUR, 0x3a3038, 0.5);
    for (let x = -3; x <= 3; x++) if (hash(x, 0, 77) > 0.45) P.px(x, 1, hash(x, 1, 77) > 0.5 ? 0x4a8a34 : 0x2e6a26);
    markskugga(P, 3, 1, 5, 1.8, 0.3); markskugga(P, 19, 1, 15, 2.6, 0.3);
  }), HALLPLATS.x, HALLPLATS.y);
};

// ---------- gårdsbutiken ----------
// ett självbetjäningsstånd i trä: disk av plank, randig markis, skylten ÄGG på taket, betalburk; öppen = varor
export const ritaButik = (ctx, oppen) => {
  const s = $t('ÄGG');
  put(ctx, bild(`butik|${!!oppen}|${s}`, 64, 68, 32, 58, (P) => {
    // bakväggen (mörk, så att varorna syns) och hyllan
    for (let y = -30; y <= -15; y++) for (let x = -16; x <= 16; x++) P.px(x, y, tone(TRA, 0.2 - ((x + 16) / 32) * 0.1 + ((x + 16) % 5 === 0 ? -0.12 : 0) + (y < -27 ? -0.1 : 0), x, y));
    brada(P, -15, -24, 31, 2, TRA, 12, -0.15);
    // hörnstolparna
    stolpe(P, -18, -31, 0, 2, TRA, 1); stolpe(P, 17, -31, 0, 2, TRA, 2);
    // disken: stående plank med ljus skiva
    for (let y = -12; y <= 0; y++) for (let x = -18; x <= 18; x++) {
      const pl = Math.floor((x + 18) / 5), kant = (x + 18) % 5 === 4;
      P.px(x, y, tone(TRA, 0.66 - ((x + 18) / 36) * 0.22 + (hash(pl, y >> 2, 8) - 0.5) * 0.18 - (kant ? 0.3 : 0) - (y === -12 ? 0.25 : 0) - (y === 0 ? 0.2 : 0), x, y));
    }
    brada(P, -20, -15, 40, 3, TRA, 3, 0.12);
    // liten svart tavla på disken med ett ägg och en flaska
    P.rect(-9, -10, 18, 8, 0x26302c); P.box(-9, -10, 18, 8, TRA[4]); P.hl(-8, -3, 16, TRA[2]);
    P.px(-5, -7, 0xfff8ec); P.px(-4, -7, 0xfff8ec); P.hl(-6, -6, 4, 0xfff8ec); P.hl(-5, -5, 2, 0xe0d8c4); P.px(-5, -8, 0xfff8ec);
    P.px(0, -6, 0xc8d0c8); P.px(-1, -6, 0xc8d0c8); P.px(1, -6, 0xc8d0c8);
    P.vl(4, -8, 4, 0xfff8ec); P.vl(5, -7, 3, 0xe0d8c4); P.px(4, -9, 0x4a8ae0);
    // betalburken (alltid framme): glasburk med rött lock och mynt
    P.rect(13, -20, 4, 5, 0xb8dcec, 0.85); P.px(13, -20, 0xe8f8ff); P.vl(16, -19, 4, 0x7aa8c0); P.hl(13, -16, 3, 0xf0c030); P.px(14, -17, 0xf8e070); P.hl(13, -21, 4, 0xd8343c); P.px(13, -21, 0xf0605a);
    if (oppen) {
      // äggkartonger (två staplade) och en korg med ägg
      for (const [x, y] of [[-15, -18], [-14, -21]]) { P.hl(x, y, 9, 0xd8c8a4); P.hl(x, y + 1, 9, 0xb8a47c); P.hl(x, y + 2, 9, 0x8e7a56); for (let i = 0; i < 4; i++) { P.px(x + 1 + i * 2, y - 1, 0xfff8ec); P.px(x + 2 + i * 2, y, 0xe8dcc0); } }
      P.hl(-4, -17, 7, 0xa87a40); P.hl(-3, -16, 5, 0x7c5a2e); P.px(-4, -18, 0xc69a5e); P.px(2, -18, 0x7c5a2e);
      P.hl(-3, -18, 5, 0xfff8ec); P.px(-2, -19, 0xf4e4c8); P.px(0, -19, 0xfff8ec); P.px(1, -19, 0xe8c8a0); P.px(-1, -18, 0xe8c8a0);
      // mjölkflaskor: glas med gräddvit mjölk och blå kapsyl
      for (let i = 0; i < 3; i++) { const x = 4 + i * 3; P.vl(x, -20, 5, 0xfff8ec); P.vl(x + 1, -20, 5, 0xd8d4c8); P.px(x, -21, 0xe8f4f8); P.px(x + 1, -21, 0xb8d0dc); P.hl(x, -22, 2, 0x3a7bd5); P.px(x, -22, 0x6aa0f0); }
      // på hyllan: syltburkar och en kruka
      for (let i = 0; i < 4; i++) { const x = -12 + i * 4; P.rect(x, -27, 2, 3, [0xc83a4a, 0xe8a030, 0x8a3a8a, 0xc83a4a][i]); P.hl(x, -28, 2, 0xe8e0d0); P.px(x, -27, [0xf07a80, 0xffd070, 0xc07ac0, 0xf07a80][i]); }
      P.rect(7, -27, 4, 3, 0xb86a3a); P.px(7, -27, 0xd88a56); P.hl(7, -29, 4, BLAD[4]); P.px(8, -30, 0xff6a62); P.px(10, -30, 0xfff088);
    } else {
      // stängt: en tom back på disken
      P.rect(-12, -19, 11, 4, TRA[2]); P.hl(-12, -19, 11, TRA[4]); P.hl(-12, -17, 11, TRA[1]); P.vl(-12, -19, 4, TRA[4]); P.vl(-2, -19, 4, TRA[1]);
    }
    // markisen: röda och gräddvita ränder, lutar utåt, vågig nederkant
    for (let j = 0; j < 9; j++) for (let x = -19 - (j >> 1); x <= 19 + (j >> 1); x++) {
      const rand = Math.floor((x + 40) / 4) % 2, sk = j < 1 ? 0.22 : j > 6 ? -0.2 : 0, skx = -((x + 20) / 40) * 0.2;
      if (j === 8 && ((x + 40) % 4 === 0 || (x + 40) % 4 === 3)) continue;
      P.px(x, -40 + j, rand ? tone([0x8a1a26, 0xb82a34, 0xd8343c, 0xf0605a], 0.62 + sk + skx, x, j) : tone([0xb8b09c, 0xd8d0bc, 0xf0e8d4, 0xfff8ec], 0.72 + sk + skx, x, j));
    }
    for (let x = -18; x <= 18; x++) if (tom(P, x, -31) || true) P.px(x, -31, 0x1a0e10, 0.35);   // markisens skugga på bakväggen
    // skylten på taket
    const w = textW(BIG, s) + 10, x0 = -(w >> 1);
    P.vl(x0 + 3, -43, 3, TRA[1]); P.vl(x0 + w - 4, -43, 3, TRA[1]);
    for (let y = -57; y <= -44; y++) for (let x = x0; x < x0 + w; x++) P.px(x, y, tone([0xd8c8a0, 0xf0e4c4, 0xfff8ec], 0.75 - ((y + 57) / 14) * 0.3, x, y));
    P.box(x0, -57, w, 14, TRA[1]); P.hl(x0 + 1, -56, w - 2, 0xfff8ec);
    text(P, BIG, s, x0 + 5, -53, 0x7a2a1e);
    kontur(P, mix(KONTUR, TRA[0], 0.3), 0x4a3428, 0.5);
    for (let x = -20; x <= 20; x++) if (hash(x, 3, 91) > 0.6) P.px(x, 1, hash(x, 4, 91) > 0.5 ? 0x4a8a34 : 0x2e6a26);
    markskugga(P, 3, 1, 23, 3.2, 0.32);
  }), BUTIK.x, BUTIK.y);
};
export const ritaDomartorn = (ctx) => { const p = husPos('domartorn'); ctx.drawImage(husBild('domartorn', false), p.x, p.y); };

// ---------- träden: stadens träd ----------
const LOV = ['ek', 'lonn', 'lind', 'bjork', 'ek', 'lind'];
export const ritaTrad = (ctx, x, y, sort, t) => {
  const kind = sort === 'gran' ? 'gran' : LOV[Math.floor(hash(x, y, 61) * LOV.length) % LOV.length];
  propKit().tree(ctx, kind, x, y, { vind: Math.sin(t * 0.8 + x * 0.37) * 1.2 + Math.sin(t * 0.31 + y * 0.2) * 0.5 });
};

// ---------- småsakerna ----------
export function malaBuske(P, rx, ry, seed, blom) {
  for (let y = -2 * ry; y <= 0; y++) for (let x = -rx; x <= rx; x++) {
    const d = Math.hypot(x / rx, (y + ry) / ry) + (hash(x >> 1, y >> 1, seed) - 0.5) * 0.3;
    if (d >= 1) continue;
    const v = 0.6 - (x / rx) * 0.22 - ((y + ry) / ry) * 0.3 + (hash(x >> 1, (y >> 1) + 9, seed) - 0.5) * 0.3;
    P.px(x, y, tone(BLAD, v, x, y));
    if (blom && hash(x, y, seed + 5) > 0.93 && d < 0.8) P.px(x, y, blom);
  }
  kontur(P, BLAD[0], mix(BLAD[0], BLAD[1], 0.5), 0.7);
  markskugga(P, 2, 0, rx + 1, 2.2, 0.28);
}
function malaSten(P, rx, ry, seed) {
  for (let y = -2 * ry; y <= 0; y++) for (let x = -rx; x <= rx; x++) {
    if (Math.hypot(x / rx, (y + ry) / (ry + 0.3)) >= 1) continue;
    P.px(x, y, tone(STEN, 0.62 - (x / rx) * 0.25 - ((y + ry) / ry) * 0.3 + (hash(x, y, seed) - 0.5) * 0.14, x, y));
  }
  if (hash(seed, 1, 2) > 0.4) { P.px(-rx + 1, 0, 0x5a7a34); P.px(-rx + 2, -1, 0x6e9a3e); }   // mossa
  kontur(P, mix(KONTUR, STEN[0], 0.4), STEN[0], 0.6);
  markskugga(P, 2, 0, rx + 1, 1.6, 0.26);
}
// inplastad rundbal sedd från gaveln
function malaBal(P, cx, cy, r, gron) {
  const pal = gron ? [0x5e7e62, 0x86a688, 0xaec8aa, 0xd0e4c8, 0xecf6e0] : [0x8a8474, 0xb4ae9c, 0xd6d0bc, 0xeee8d4, 0xfff8ec];
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = Math.hypot(x + 0.5, y + 0.5) / (r + 0.4);
    if (d >= 1) continue;
    P.px(cx + x, cy + y, tone(pal, 0.74 - (x / r) * 0.22 - (y / r) * 0.3 - (d > 0.8 ? 0.1 : 0) + (Math.abs(d - 0.5) < 0.06 ? -0.12 : 0), cx + x, cy + y));
  }
  P.px(cx, cy, pal[1]); P.px(cx - 1, cy, pal[2]);
}
const SMATT = {
  // vägpinne: vit kantstolpe med svart band och reflex
  pinne: () => bild('pinne', 10, 16, 3, 12, (P) => { stolpe(P, 0, -9, 0, 2, VIT, 4); P.hl(0, -7, 2, 0x1e1a1e); P.hl(0, -6, 2, 0x1e1a1e); P.px(0, -7, 0xf08a30); P.px(0, -6, 0xf8b050); kontur(P, KONTUR, 0x4a443c, 0.5); skuggpx(P, 3, 1, 0.3); skuggpx(P, 4, 1, 0.22); skuggpx(P, 5, 2, 0.14); }),
  // brevlådorna vid gårdens infart: två lådor på en bräda
  brev: () => bild('brev', 28, 30, 13, 24, (P) => {
    stolpe(P, -6, -12, 0, 2, TRA, 1); stolpe(P, 6, -12, 0, 2, TRA, 2); brada(P, -9, -13, 20, 2, TRA, 3);
    const lada = (x, pal) => { for (let y = -20; y <= -14; y++) for (let i = 0; i < 7; i++) P.px(x + i, y, tone(pal, 0.75 - (i / 6) * 0.35 - ((y + 20) / 6) * 0.2 + (y === -20 ? 0.2 : 0), x + i, y)); P.hl(x + 1, -18, 5, pal[0]); P.px(x + 5, -16, 0xf0c030); };
    lada(-9, [0x1c4a2a, 0x2a6a3a, 0x3e8a4c, 0x62ac68]); lada(1, [0x8a6a10, 0xc89a1c, 0xf0c030, 0xf8e070]);
    P.px(8, -21, 0xd8343c); P.px(8, -22, 0xd8343c); P.px(9, -22, 0xf0605a);   // flaggan uppe: post!
    kontur(P, KONTUR, 0x3a3028, 0.5); markskugga(P, 2, 1, 10, 1.8, 0.3);
  }),
  // mjölkpallen: träbrygga vid vägen med två mjölkkrukor
  pall: () => bild('pall', 36, 34, 16, 26, (P) => {
    for (const x of [-10, -1, 8]) stolpe(P, x, -7, 0, 2, TRA, x);
    P.line(-9, -1, -2, -6, TRA[1]); P.line(0, -6, 8, -1, TRA[1]);
    brada(P, -12, -10, 24, 3, GRA, 5, 0.05);
    for (const x of [-8, 0]) {
      for (let y = -19; y <= -11; y++) for (let i = 0; i < 6; i++) { const smal = y < -17 ? 1 : 0; if (i < smal || i > 5 - smal) continue; P.px(x + i, y, tone(STAL, 0.82 - (i / 5) * 0.5 + (y === -15 ? -0.15 : 0), x + i, y)); }
      P.hl(x + 1, -20, 4, STAL[4]); P.hl(x, -21, 6, STAL[2]); P.px(x, -21, STAL[4]); P.px(x - 1, -17, STAL[1]); P.px(x + 6, -17, STAL[0]);
    }
    kontur(P, KONTUR, 0x3a3028, 0.5); markskugga(P, 2, 1, 14, 2.2, 0.3);
  }),
  // vattenkar i galvad plåt
  kar: () => bild('kar', 34, 20, 15, 14, (P) => {
    for (let y = -8; y <= 0; y++) for (let x = -11; x <= 11; x++) { const ins = y > -3 ? Math.round((y + 3) / 2) : 0; if (Math.abs(x) > 11 - ins) continue; P.px(x, y, tone(STAL, 0.78 - ((x + 11) / 22) * 0.45 - ((y + 8) / 8) * 0.15 + ((x + 11) % 4 === 0 ? -0.12 : 0), x, y)); }
    P.hl(-11, -9, 23, STAL[4]); P.hl(-10, -8, 21, 0x3a7aa8); P.hl(-10, -7, 21, 0x4a9ad0); P.hl(-7, -7, 4, 0x9cd4f0); P.px(3, -8, 0x9cd4f0); P.px(-11, -8, STAL[3]); P.px(11, -8, STAL[1]); P.px(-11, -7, STAL[3]); P.px(11, -7, STAL[1]);
    kontur(P, KONTUR, 0x3a3a40, 0.5); markskugga(P, 2, 1, 13, 2, 0.3);
  }),
  // tre inplastade rundbalar i en hög
  balar: () => bild('balar', 48, 40, 22, 32, (P) => { malaBal(P, -8, -8, 8, false); malaBal(P, 9, -8, 8, true); malaBal(P, 0, -21, 8, false); kontur(P, KONTUR, 0x4a463e, 0.5); markskugga(P, 3, 1, 20, 2.6, 0.32); }),
  halm: () => bild('halm', 40, 30, 18, 24, (P) => {
    const HALM = [0x7a5a1e, 0xa8822e, 0xd0a844, 0xe8c864, 0xf8e08c];
    const bal = (x0, y0) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 15; x++) P.px(x0 + x, y0 + y, tone(HALM, (y < 2 ? 0.85 : 0.6) - (x / 15) * 0.2 - (y / 8) * 0.2 + (hash(x, y + y0, x0 + 40) - 0.5) * 0.3, x0 + x, y0 + y)); for (const sx of [4, 10]) P.vl(x0 + sx, y0, 8, 0x5a3a1e, 0.7); };
    bal(-15, -8); bal(1, -8); bal(-7, -17);
    kontur(P, mix(KONTUR, 0x5a3a1e, 0.4), 0x5a4420, 0.5); markskugga(P, 3, 1, 17, 2.4, 0.3);
  }),
};
// Trädgården bakom bostaden (js/scenes/tradgard.js) ritar staket, buskar och stenar med samma pennor.
export const DEKOPENNOR = { tone, bild, put, tom, kontur, markskugga, skuggpx, brada, stolpe, malaLopa, malaSida, malaBuske, malaSten, STK, TRA, GRA, VIT, STAL, JARN, STEN, TEGEL, BLAD, KONTUR };
let DEKO = null;
export function dekoBitar() {
  if (DEKO) return DEKO;
  const out = [], add = (s, x, y) => out.push({ fy: y, draw: (ctx) => put(ctx, s, x, y) });
  // vägpinnar längs landsvägens kanter (inte på bron och inte i stadens asfalt)
  for (let x = 110; x < LW - 20; x += 120) { if (x > BRO.x0 - 14 && x < BRO.x1 + 14) continue; add(SMATT.pinne(), x, L.ROAD[0] - 2); add(SMATT.pinne(), x + 60, L.ROAD[1] + 4); }
  add(SMATT.brev(), 742, L.ROAD[0] - 6);                         // brevlådorna vid gårdens infart
  add(SMATT.pall(), HALLPLATS.x + 52, HALLPLATS.y + 2);          // mjölkpallen vid hållplatsen
  add(SMATT.kar(), KOHAGE[2] - 22, KOHAGE[1] + 14);              // vattenkar i kohagens hörn
  add(SMATT.kar(), HASTHAGE[2] - 22, HASTHAGE[1] + 16);          // … och i hästhagen
  add(SMATT.balar(), 1119, 180);                                 // plastbalarna mellan silon och hönsgården
  // (halmbalarna vid ladugården ritas av ladans egen bild i hus.js)
  // buskar och stenar i kullkanten norr om hagarna (dit går man inte) och längs skogsbrynet
  const B = [[18, 108, 9, 5, 0], [84, 109, 7, 4, 0xffb0d2], [652, 109, 8, 5, 0], [688, 108, 6, 4, 0xfff088], [1108, 108, 9, 5, 0], [1222, 109, 7, 4, 0xffffff], [1712, 108, 8, 5, 0], [1990, 109, 9, 5, 0xffb0d2], [2090, 108, 7, 4, 0], [2330, 109, 9, 5, 0], [2376, 322, 8, 5, 0xfff088], [1344, 512, 8, 4, 0]];
  B.forEach(([x, y, rx, ry, blom], i) => add(bild(`buske|${i}`, rx * 2 + 8, ry * 2 + 8, rx + 3, ry * 2 + 3, (P) => malaBuske(P, rx, ry, i * 13 + 5, blom)), x, y));
  const ST = [[44, 109, 4, 2], [668, 110, 3, 2], [1128, 110, 5, 3], [1240, 110, 3, 2], [1722, 110, 4, 2], [2064, 110, 5, 3], [2150, 110, 3, 2], [2300, 110, 4, 3]];
  ST.forEach(([x, y, rx, ry], i) => add(bild(`sten|${i}`, rx * 2 + 8, ry * 2 + 7, rx + 3, ry * 2 + 3, (P) => malaSten(P, rx, ry, i * 7 + 2)), x, y));
  return (DEKO = out);
}
