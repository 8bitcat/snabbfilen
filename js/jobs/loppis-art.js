// 🧸 GARAGELOPPISEN – bilden (js/jobs/jobb-loppis.js ritar spelet, den här filen målar bakgrunden och sakerna).
// Omritat i stadens kvalitet som Landet i 0.196.0 (Carl 2026-12-21: "gör om allting så det blir fint"):
//   det rosa huset på Äppelvägen 9 (liggande panel, tegeltak, fönster med gardiner och blomlådor, dörr med
//   skärmtak och lykta) med det öppna garaget: uppvikt port, lysrör, hyllor med burkar, verktygstavla,
//   arbetsbänk, gräsklippare och kartonger. Uppfarten är asfalt med ramp, sprickor, oljefläck och hjulspår,
//   betongtröskel och kantsten; gräset vid sidorna har Landets gräsramp. Trädgården har en häck, ett träd och
//   en hängmatta. Klädställningen, gunghästen, fåtöljen, skylten med ballonger, vimplarna över porten och två
//   bord: ett med blommig duk och ett tapetbord i trä, med småsaker på och kartonger under.
//   Allt målas EN gång med Pix (ett pixelkorn), platta tonramper, ljuset uppifrån vänster, kontur i en
//   mörkare ton av grannfärgen och markskugga under allt som står på marken.
//   paintLoppisBg({ FW, FH, skylt, BORD }) → canvas (cachas)
//   sakBild(id) → { img, ax, ay }   sakerna till salu, 14 × 14 med kontur (cachas)
import { Pix, SMALL, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { propKit } from '../city/props.js';

// ---------- paletter (mörk → ljus) ----------
const KONTUR = 0x2a1c1e;
const WHITE = 0xffffff;
const SKY = [0x4e94d8, 0x6aaae6, 0x8cc2f0, 0xb4dcf8];
const SKOG = [0x2e5446, 0x3a6450, 0x4a7658, 0x5e8a64, 0x7aa47a];
const HACK = [0x274f24, 0x356a2c, 0x467f35, 0x5e9a40, 0x80bc52];
const GR = [0x2d5a28, 0x3a7131, 0x49863a, 0x5a9a42, 0x6daf4b, 0x88c458];
const WEED = [0x2a4f22, 0x3a6c2c, 0x528a38, 0x72aa48];
const ASF = [0x3c3d43, 0x48494f, 0x54555b, 0x606167, 0x6e6f75];
const BET = [0x7e7a72, 0x9a968c, 0xb2aea4, 0xc8c4ba, 0xdcd8ce];
const STEN = [0x6e685c, 0x928c7c, 0xb6b09e, 0xd6d0be];
const TRA = [0x35211a, 0x573822, 0x7c532e, 0xa37442, 0xc6975e, 0xe0ba84];
const KART = [0x6e5230, 0x8a6a3c, 0xb08a52, 0xceaa70, 0xe4c890];
const VIT = [0x6c6658, 0x989080, 0xc2baa6, 0xe0d8c4, 0xf4ecd8, 0xfff8ec];
const STAL = [0x2e3238, 0x464c54, 0x646c76, 0x8e98a2, 0xbcc4cc];
const INNE = [0x2a2628, 0x353033, 0x413b3d, 0x4e4749, 0x5c5456];
const SOIL = [0x3a2616, 0x523822, 0x6a4a2e, 0x86633e];
const VAGG = 0xe8a0b8, TAK = 0xb4553c, TRIM = 0xf4f4ee, TRIM2 = 0xe2e2da, TRIM3 = 0xc4c4bc, K = 0x2a1c1e;
const FL = [[0x7a1018, 0xcc2a34, 0xff6a62], [0x8a2058, 0xe0609e, 0xffb0d2], [0x9a6c0c, 0xf0c020, 0xfff088], [0x8e8e9c, 0xe6e4de, 0xffffff], [0x40206c, 0x8446cc, 0xc49aff]];

// ---------- grundverktyg (som i staden och på Landet) ----------
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
function tone(pal, v, x, y) {
  const f = clamp(v, 0, 0.999) * (pal.length - 1);
  let i = Math.floor(f);
  if (f - i > 0.25 + bayer(x, y) * 0.5) i++;
  return pal[Math.min(pal.length - 1, i)];
}
// platt ton: ingen dither, bara närmaste steg i rampen
const flat = (pal, v) => pal[clamp(Math.round(clamp(v, 0, 1) * (pal.length - 1)), 0, pal.length - 1)];
function vnoise(x, y, s, seed) {
  const fx = x / s, fy = y / s, ix = Math.floor(fx), iy = Math.floor(fy);
  let tx = fx - ix, ty = fy - iy;
  tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
  const a = hash(ix, iy, seed), b = hash(ix + 1, iy, seed), c = hash(ix, iy + 1, seed), d = hash(ix + 1, iy + 1, seed);
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
}
const fbm = (x, y, s, seed) => vnoise(x, y, s, seed) * 0.58 + vnoise(x, y, s / 2.3, seed + 1) * 0.28 + vnoise(x, y, s / 5.1, seed + 2) * 0.14;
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
// slagskugga på marken – bara på tomma pixlar (läggs sist i lagret)
function markskugga(P, cx, cy, rx, ry, a = 0.3) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t >= 1 || !tom(P, x, y)) continue;
    const q = clamp(Math.round((1 - t) * 3 + bayer(x, y) - 0.5), 0, 3) / 3;
    if (q > 0) P.px(x, y, 0x0a0c18, a * (0.4 + 0.6 * q));
  }
}
function ellipse(cx, cy, rx, ry, fn) {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t < 1) fn(x, y, t);
  }
}
// ett lager i scenens koordinater: målas, får kontur och ritas på bilden
function lager(g, x0, y0, w, h, fn, k = null) {
  const P = new Pix(w, h, x0, y0);
  fn(P);
  if (k) k(P);
  g.drawImage(P.flush(), x0, y0);
  return P;
}
// en rundad yta med ljus uppe till vänster (platta toner)
const rund = (pal, cx, cy, r, x, y, t, bias = 0) => flat(pal, 0.62 - ((x + 0.5 - cx) / r) * 0.3 - ((y + 0.5 - cy) / r) * 0.3 - (t > 0.82 ? 0.16 : 0) + bias);
// en bräda/ribba: ljus ovansida, mörkare underkant
function brada(P, x, y, w, h, pal, seed, sh = 0) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) P.px(x + i, y + j, flat(pal, 0.74 - (j / Math.max(1, h - 1)) * 0.36 - (i / w) * 0.1 + (hash((x + i) >> 3, y, seed) - 0.5) * 0.1 + sh));
}
function blomma(P, x, y, c, kind = 0) {
  if (kind === 1) { P.px(x, y - 1, c[2]); P.px(x - 1, y, c[1]); P.px(x + 1, y, c[0]); P.px(x, y + 1, c[0]); P.px(x, y, 0xf8e070); }
  else if (kind === 2) { P.px(x, y, c[1]); P.px(x + 1, y, c[0]); P.px(x, y - 1, c[2]); P.px(x + 1, y - 1, c[1]); }
  else { P.px(x, y, c[2]); P.px(x + 1, y, c[1]); P.px(x, y + 1, c[1]); P.px(x + 1, y + 1, c[0]); }
}

// ---------- marken: himlen, skogsbrynet, häcken, gräset, uppfarten ----------
const DRIVE_L = (y) => Math.round(140 - (y - 94) * 0.36);   // uppfartens vänsterkant (vidgar sig mot betraktaren)
const DRIVE_R = (y) => Math.round(296 + (y - 94) * 0.28);   // högerkant
function grassPx(x, y, bias) {
  const emb = vnoise(x, y, 3.4, 105) - vnoise(x + 0.7, y + 1.6, 3.4, 105);
  const n = fbm(x, y, 30, 101) * 0.6 + vnoise(x, y, 9, 102) * 0.24 + emb * 0.7 + (hash(x, y, 103) - 0.5) * 0.1 + 0.1 + bias;
  const i = n < 0.3 ? 0 : n < 0.41 ? 1 : n < 0.53 ? 2 : n < 0.65 ? 3 : n < 0.77 ? 4 : 5;
  return mul(GR[i], 0.97 + hash(x, y, 104) * 0.05);
}
function asfalt(x, y) {
  // stora platta fläckar i tre toner, hjulspår mot garaget, gles ballast (inte salt-och-peppar)
  const f = vnoise(x, y, 16, 301) * 0.62 + vnoise(x, y, 6, 302) * 0.38;
  let i = f < 0.36 ? 1 : f < 0.64 ? 2 : 3;
  const sp = (x > 196 && x < 214) || (x > 252 && x < 270);
  if (sp && vnoise(x, y, 7, 303) > 0.42) i = Math.min(4, i + 1);
  const h = hash(x, y, 304);
  if (h < 0.035) i = Math.max(0, i - 1);
  else if (h > 0.988) return 0x8e8a84;
  else if (h > 0.972) i = Math.min(4, i + 1);
  return ASF[i];
}
function moln(P, cx, cy, w) {
  const tussar = [[0, -0.32, 0.5], [-0.5, -0.1, 0.36], [0.5, -0.06, 0.4], [-0.86, 0.08, 0.22], [0.9, 0.1, 0.24]];
  for (let y = Math.floor(cy - w * 0.9); y <= cy; y++) for (let x = Math.floor(cx - w * 1.2); x <= cx + w * 1.2; x++) {
    let ljus = -9;
    for (const [bx, by, br] of tussar) {
      const dx = (x + 0.5 - (cx + bx * w)) / (br * w), dy = (y + 0.5 - (cy + by * w)) / (br * w * 0.8);
      if (dx * dx + dy * dy < 1) ljus = Math.max(ljus, -dx * 0.45 - dy * 0.8);
    }
    if (ljus === -9) continue;
    const v = ljus - ((y - (cy - w * 0.9)) / (w * 0.9)) * 0.5 + 0.3;
    P.px(x, y, y >= cy - 1 ? 0xc6d6ea : v > 0.35 ? 0xffffff : v > -0.05 ? 0xeef4fb : 0xd8e4f2);
  }
}
function paintMark(P, FW, FH) {
  const D = P.d, put1 = (x, y, c) => { const i = (y * FW + x) << 2; D[i] = c >> 16; D[i + 1] = (c >> 8) & 255; D[i + 2] = c & 255; D[i + 3] = 255; };
  // himlen i fyra band
  const BAND = [14, 26, 38];
  for (let y = 0; y < 60; y++) for (let x = 0; x < FW; x++) {
    let i = 0;
    for (const b of BAND) if (y >= b || (y >= b - 2 && bayer(x, y) < (y - b + 3) / 3)) i++;
    put1(x, y, SKY[i]);
  }
  moln(P, 330, 24, 14); moln(P, 8, 30, 9); moln(P, 372, 14, 9);
  // skogsbrynet bakom tomterna
  for (let x = 0; x < FW; x++) {
    const top = Math.round(52 - vnoise(x, 0, 16, 7) * 10 - vnoise(x, 0, 5, 8) * 4);
    for (let y = top; y < 94; y++) {
      const kant = y - top;
      const v = (kant === 0 ? 0.95 : 0.62 - kant * 0.02) + (vnoise(x, y, 4, 9) - 0.5) * 0.35;
      put1(x, y, tone(SKOG, v, x, y));
    }
  }
  // häcken längs tomtgränsen
  for (let x = 0; x < FW; x++) {
    const top = 64 + Math.round(vnoise(x, 0, 6, 60) * 3);
    for (let y = top; y < 94; y++) {
      const emb = vnoise(x, y, 2.5, 63) - vnoise(x + 1, y + 1, 2.5, 63);
      const n = fbm(x, y, 6, 61) * 0.55 + emb * 1.3 + (hash(x, y, 62) - 0.5) * 0.2 - (y - top) * 0.03 + 0.3 + (y === top ? 0.2 : 0);
      put1(x, y, tone(HACK, n, x, y));
    }
    if (hash(x, 3, 64) > 0.975) P.px(x, top + 2 + ((hash(x, 4, 64) * 5) | 0), 0xf4eef0);
  }
  // marken: gräset vid sidorna, uppfarten i mitten
  for (let y = 94; y < 176; y++) {
    const L = DRIVE_L(y), R = DRIVE_R(y);
    for (let x = 0; x < FW; x++) {
      if (x >= L && x < R) { put1(x, y, asfalt(x, y)); continue; }
      let c = grassPx(x, y, (y - 94) * 0.0015);
      if (y < 98 && bayer(x, y) < (98 - y) / 4.5) c = mul(c, 0.76);   // skuggan under häcken och huset
      put1(x, y, c);
      if (hash(x, y, 140) > 0.996) P.px(x, y, hash(x, y, 141) > 0.5 ? 0xfff8ec : 0xf2d23a);   // klöver och maskros
    }
    // kantsten (granit, 2 px) längs uppfarten
    for (const [a, ljus] of [[L - 2, true], [R, false]]) for (let k = 0; k < 2; k++) {
      const seg = Math.floor(y / 9), ly = y % 9;
      let c = flat(STEN, (ljus ? 0.7 : 0.5) - k * 0.25 + (hash(seg, a > 200 ? 1 : 0, 310) - 0.5) * 0.2);
      if (ly === 8) c = STEN[0];
      put1(a + k, y, c);
    }
  }
  // tuvor i gräset
  for (let i = 0; i < 40; i++) {
    const y = 100 + ((hash(i, 2, 150) * 74) | 0), x = (hash(i, 1, 150) * FW) | 0;
    if (x >= DRIVE_L(y) - 3 && x < DRIVE_R(y) + 3) continue;
    P.px(x, y, WEED[0]); P.px(x, y - 1, WEED[1]); P.px(x - 1, y - 1, WEED[2]); P.px(x + 1, y - 2, WEED[3]);
  }
  // betongtröskeln framför garaget: plattor med fogar, ljus framkant
  for (let y = 94; y < 101; y++) for (let x = 172; x < 290; x++) {
    const lx = (x - 172) % 30, ly = y - 94;
    let c = flat(BET, 0.62 - ly * 0.04 + (hash((x - 172) / 30 | 0, 0, 320) - 0.5) * 0.16);
    if (lx === 29) c = BET[0];
    if (ly === 6) c = BET[4];
    if (ly === 0) c = BET[1];
    put1(x, y, c);
  }
  // trappstenen framför ytterdörren
  for (let y = 94; y < 99; y++) for (let x = 114; x < 146; x++) {
    const ly = y - 94;
    put1(x, y, ly === 0 ? STEN[3] : ly === 4 ? STEN[0] : flat(STEN, 0.55 - ly * 0.06 + (x - 114 < 16 ? 0.08 : 0)));
  }
}
// sprickor i asfalten (mörk spricka med ljus kant nedtill), ogräs i några av dem, oljefläck och löv
function sprickor(g) {
  lager(g, 100, 94, 240, 82, (P) => {
    const spricka = (x, y, n, dx, seed) => {
      for (let k = 0; k < n; k++) {
        P.px(x, y, 0x26272c); if (hash(k, seed, 330) > 0.4) P.px(x + 1, y + 1, 0x6a6b70, 0.7);
        if (hash(k, seed, 331) > 0.93) { P.px(x - 1, y - 1, WEED[2]); P.px(x, y - 1, WEED[3]); P.px(x - 1, y - 2, WEED[1]); }
        if (hash(k, seed, 333) > 0.9 && k > 4) spricka(x, y, (n - k) >> 1, -dx, seed + 7);
        x += hash(k, seed, 332) < 0.5 ? dx : 0; y++;
      }
    };
    spricka(156, 122, 26, 1, 1); spricka(300, 108, 18, -1, 2); spricka(206, 150, 22, -1, 3); spricka(268, 140, 14, 1, 4);
    // oljefläcken framför garaget
    ellipse(230, 106, 12, 4, (x, y, t) => { if (hash(x, y, 340) < 1.15 - t) P.px(x, y, 0x1e1d24, t < 0.5 ? 0.55 : 0.35); });
    P.px(226, 105, 0x6a5a8a, 0.55); P.px(227, 105, 0x5a7a8a, 0.5); P.px(233, 107, 0x7a5a6a, 0.45);
    ellipse(248, 111, 4, 1.6, (x, y) => P.px(x, y, 0x1e1d24, 0.3));
    // en brunn vid kanten
    for (let y = 154; y < 160; y++) for (let x = 284; x < 296; x++) { const e = y === 154 || y === 159 || x === 284 || x === 295; P.px(x, y, e ? 0x5a5a60 : ((x + y) & 1 ? 0x1e1f24 : 0x3a3b42)); }
    P.hl(284, 154, 12, 0x8a8a90);
    // löv som blåst in
    for (let i = 0; i < 12; i++) {
      const x = 110 + ((hash(i, 1, 345) * 220) | 0), y = 100 + ((hash(i, 2, 345) * 70) | 0);
      const c = [0xc8782a, 0xe0a030, 0x9a4a20, 0x7a8a2a][i % 4];
      P.px(x, y, c); P.px(x + 1, y, mul(c, 0.8)); P.px(x + 1, y + 1, 0x0a0c18, 0.25);
    }
    // kritteckningar: en sol och en hage nära framkanten
    const krita = (x, y, c) => { if (hash(x, y, 350) > 0.08) P.px(x, y, c, 0.75); };
    ellipse(176, 162, 3.6, 2.6, (x, y, t) => { if (t > 0.6) krita(x, y, 0xffe050); });
    for (const [dx, dy] of [[-6, 0], [6, 0], [0, -4], [0, 4], [-5, -3], [5, -3], [-5, 3], [5, 3]]) krita(176 + dx, 162 + dy, 0xffe050);
    const ruta = (x0, y0, w, h, c) => { for (let i = 0; i < w; i++) { krita(x0 + i, y0, c); krita(x0 + i, y0 + h - 1, c); } for (let j = 0; j < h; j++) { krita(x0, y0 + j, c); krita(x0 + w - 1, y0 + j, c); } };
    ruta(248, 166, 10, 5, 0xffb0d2); ruta(258, 166, 10, 5, 0xffb0d2); ruta(253, 161, 10, 5, 0xffb0d2);
  });
}

// ---------- huset ----------
function boards(P, x, y, w, h, col, s) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const r = (y + j) % 4;
    let c = r === 0 ? mix(col, WHITE, 0.16) : r === 3 ? mul(col, 0.72) : r === 2 ? mul(col, 0.92) : col;
    const n = hash(x + i, y + j, s);
    if (n > 0.985) c = mul(c, 0.92);
    P.px(x + i, y + j, c);
  }
}
function knut(P, x, y, h) { P.vl(x, y, h, TRIM); P.vl(x + 1, y, h, TRIM2); P.vl(x + 2, y, h, TRIM3); }
function tiles(P, x, y, w, h, col, s) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const row = Math.floor(j / 3), rj = j % 3, ii = i + (row & 1 ? 2 : 0);
    let c = rj === 0 ? mix(col, WHITE, 0.14) : rj === 2 ? mul(col, 0.68) : col;
    if (ii % 4 === 3) c = mul(c, 0.8);
    if (hash(x + i, y + j, s) > 0.97) c = mix(c, 0x6a6a5a, 0.3);
    P.px(x + i, y + j, mix(c, WHITE, ((h - j) / h) * 0.08));
  }
}
function fonster(P, x, y, w, h) {
  P.box(x - 2, y - 2, w + 4, h + 4, mul(VAGG, 0.42));
  P.box(x - 1, y - 1, w + 2, h + 2, TRIM);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const d = i + j - Math.floor((w + h) / 2) + 2;
    P.px(x + i, y + j, d < 0 ? 0x9cc4e0 : d === 0 || d === 1 ? 0xc8e4f4 : 0x7fa8c8);
  }
  // gardiner med veck och en kappa upptill
  for (let j = 0; j < h; j++) for (const [cx, dir] of [[x, 1], [x + w - 1, -1]]) {
    const bred = 3 + (j > h - 5 ? 1 : 0);
    for (let k = 0; k < bred; k++) P.px(cx + k * dir, y + j, k === bred - 1 ? 0xd8d4c8 : k % 2 ? 0xeae6dc : TRIM);
  }
  for (let i = 0; i < w; i++) { P.px(x + i, y, 0xe06080); P.px(x + i, y + 1, i % 3 === 1 ? 0xb84060 : 0xe06080); }
  P.vl(x + (w >> 1), y, h, TRIM); P.hl(x, y + (h >> 1), w, TRIM);
  P.hl(x - 3, y + h + 1, w + 6, TRIM); P.hl(x - 3, y + h + 2, w + 6, 0x9a9a92);
  // en krukväxt i fönstret
  P.px(x + 4, y + h - 2, 0x3e7a32); P.px(x + 5, y + h - 3, 0x58a040); P.px(x + 3, y + h - 3, 0x58a040); P.hl(x + 3, y + h - 1, 3, 0xb8603a);
}
function blomlada(P, x, y, w, s) {
  for (let i = 0; i < w; i++) { P.px(x + i, y, TRA[4]); P.px(x + i, y + 1, TRA[3]); P.px(x + i, y + 2, TRA[3]); P.px(x + i, y + 3, TRA[1]); }
  for (let i = 0; i < w; i++) { P.px(x + i, y - 1, i % 2 ? WEED[2] : WEED[1]); if (hash(i, s, 4) > 0.4) P.px(x + i, y - 2, WEED[3]); }
  for (let i = 1; i < w - 1; i += 3) blomma(P, x + i, y - 3 + ((hash(i, s, 5) * 2) | 0), FL[(hash(i, s, 6) * FL.length) | 0], (hash(i, s, 7) * 3) | 0);
}
function ritaHus(g) {
  lager(g, 0, 0, 384, 100, (P) => {
    // ---- huvudhuset (x 18–166) ----
    const L = 18, R = 166, WT = 38, BASE = 94;
    tiles(P, L - 6, 6, R - L + 12, WT - 6, TAK, 11);
    P.hl(L - 6, 6, R - L + 12, mix(TAK, WHITE, 0.3)); P.hl(L - 6, 7, R - L + 12, mul(TAK, 0.6));
    // skorstenen
    for (let j = 0; j < 12; j++) for (let i = 0; i < 8; i++) {
      const row = j >> 1;
      P.px(46 + i, j, i === 7 ? mul(0x9a4a3a, 0.6) : (j & 1) ? mul(0x9a4a3a, 0.72) : ((i + (row & 1 ? 2 : 0)) % 3 === 2 ? 0xc8a088 : 0x9a4a3a));
    }
    P.rect(45, 0, 10, 2, 0x8a8a84); P.hl(45, 0, 10, 0xb8b8b0);
    // takkupan med ett litet fönster
    boards(P, 92, 16, 22, WT - 16, VAGG, 13); knut(P, 92, 16, WT - 16); knut(P, 111, 16, WT - 16);
    for (let k = 0; k < 7; k++) { const hw = 13 - k * 2; P.hl(103 - hw, 15 - k, hw * 2 + 1, k === 6 ? mix(TAK, WHITE, 0.3) : k === 0 ? mul(TAK, 0.55) : mul(TAK, 0.85)); }
    fonster(P, 99, 21, 10, 10);
    // hängrännan och väggen
    P.hl(L - 7, WT - 2, R - L + 14, 0xe0e0d8); P.hl(L - 7, WT - 1, R - L + 14, 0x9a9a94);
    boards(P, L, WT, R - L, BASE - 4 - WT, VAGG, 12);
    P.hl(L, WT, R - L, mul(VAGG, 0.58), 0.7); P.hl(L, WT + 1, R - L, mul(VAGG, 0.7), 0.4);   // skuggan under takfoten
    for (let i = L; i < R; i++) for (let j = BASE - 4; j < BASE; j++) P.px(i, j, j === BASE - 4 ? 0xa8a49c : hash(i, j, 14) > 0.8 ? 0x6e6e68 : 0x8a8a84);
    knut(P, L, WT, BASE - 4 - WT); knut(P, R - 3, WT, BASE - 4 - WT);
    // fönstren med blomlådor
    for (const fx of [32, 74]) { fonster(P, fx, 48, 22, 18); blomlada(P, fx - 2, 71, 26, fx); }
    // ytterdörren med glasruta, skärmtak, lykta och husnummer
    const dx = 124, dw = 15, dy = 68;
    P.box(dx - 1, dy - 1, dw + 2, BASE - 4 - dy + 1, mul(0xf4f4ee, 0.5));
    for (let j = dy; j < BASE - 4; j++) for (let i = 0; i < dw; i++) P.px(dx + i, j, i === 0 ? 0xffffff : i === dw - 1 ? 0xc8c8c0 : (j - dy) % 7 === 6 ? 0xd8d8d0 : 0xf0f0ea);
    P.rect(dx + 3, dy + 3, dw - 6, 6, 0x7fa8c8); P.hl(dx + 3, dy + 3, dw - 6, 0xc8e4f4); P.px(dx + 3, dy + 4, 0x9cc4e0);
    P.px(dx + dw - 4, dy + 13, 0xf0d050); P.px(dx + dw - 3, dy + 13, 0xa08020);
    for (let i = -6; i < dw + 6; i++) { P.px(dx + i, dy - 5, mix(TAK, WHITE, 0.25)); P.px(dx + i, dy - 4, TAK); P.px(dx + i, dy - 3, mul(TAK, 0.65)); }
    P.px(dx - 5, dy - 2, TRIM); P.px(dx - 4, dy - 1, TRIM); P.px(dx + dw + 4, dy - 2, TRIM); P.px(dx + dw + 3, dy - 1, TRIM);
    P.hl(dx + dw + 2, dy + 2, 3, 0x2a2a30); P.rect(dx + dw + 3, dy + 3, 3, 4, 0x2a2a30); P.px(dx + dw + 4, dy + 4, 0xd8e8f0); P.px(dx + dw + 4, dy + 5, 0xb8c8d8);
    P.rect(dx - 9, dy + 3, 7, 7, TRIM); P.box(dx - 9, dy + 3, 7, 7, 0x4a4a44); text(P, SMALL, '9', dx - 7, dy + 4, K);
    // stupröret
    P.vl(R - 6, WT, BASE - WT - 1, 0xc8c8c0); P.vl(R - 5, WT, BASE - WT - 1, 0x8a8a84); P.hl(R - 8, BASE - 2, 4, 0x8a8a84);
    // ---- garaget (x 166–296) ----
    const GL = 166, GR_ = 296, GT = 36, OL = 176, OR = 286, OT = 42;
    tiles(P, GL - 2, 24, GR_ - GL + 6, GT - 24, TAK, 15);
    P.hl(GL - 2, 24, GR_ - GL + 6, mix(TAK, WHITE, 0.3)); P.hl(GL - 2, 25, GR_ - GL + 6, mul(TAK, 0.6));
    P.hl(GL - 2, GT - 2, GR_ - GL + 7, 0xe0e0d8); P.hl(GL - 2, GT - 1, GR_ - GL + 7, 0x9a9a94);
    boards(P, GL, GT, GR_ - GL, BASE - 4 - GT, VAGG, 16);
    P.hl(GL, GT, GR_ - GL, mul(VAGG, 0.58), 0.7);
    for (let i = GL; i < GR_; i++) for (let j = BASE - 4; j < BASE; j++) P.px(i, j, j === BASE - 4 ? 0xa8a49c : hash(i, j, 17) > 0.8 ? 0x6e6e68 : 0x8a8a84);
    knut(P, GR_ - 3, GT, BASE - 4 - GT);
    P.vl(GL, GT, BASE - GT, mul(VAGG, 0.55));   // skarven mot huset
    // garageöppningen: mörkt inne, ljuset faller in framifrån
    for (let y = OT; y < BASE; y++) for (let x = OL; x < OR; x++) {
      const dj = (y - OT) / (BASE - OT);
      let c = flat(INNE, 0.3 + dj * 0.35 + ((x - OL) / (OR - OL) < 0.08 ? 0.25 : 0));
      if (y >= 84) c = flat(BET.map((b) => mul(b, 0.55)), 0.3 + (y - 84) * 0.07);   // golvet
      P.px(x, y, c);
    }
    // sidoväggen till vänster i perspektiv
    for (let y = OT; y < BASE; y++) for (let x = OL; x < OL + 6; x++) if (x - OL < 6 - ((y - OT) >> 3)) P.px(x, y, flat(INNE, 0.85 - (x - OL) * 0.06));
    // lysröret i taket
    P.hl(212, 52, 34, 0x8a8a90); P.hl(213, 53, 32, 0xf4f8ff); P.hl(213, 54, 32, 0xd8e4f0);
    for (let y = 55; y < 62; y++) for (let x = 206 + (y - 55); x < 252 - (y - 55); x++) if (bayer(x, y) < 0.5 - (y - 55) * 0.07) P.px(x, y, 0xfff8e0, 0.18);
    // hyllan till vänster med färgburkar, burkar och lådor
    for (const hy of [62, 72, 82]) { P.hl(180, hy, 22, TRA[3]); P.hl(180, hy + 1, 22, TRA[1]); }
    P.vl(180, 58, 28, TRA[2]); P.vl(201, 58, 28, TRA[1]);
    const burk = (x, y, c) => { P.rect(x, y - 5, 4, 5, c); P.vl(x, y - 5, 5, mix(c, WHITE, 0.3)); P.vl(x + 3, y - 5, 5, mul(c, 0.65)); P.hl(x, y - 5, 4, 0xbcc4cc); };
    burk(182, 62, 0xd8343c); burk(187, 62, 0x3a7bd5); burk(193, 62, 0xf0c030);
    P.rect(182, 66, 9, 6, KART[3]); P.hl(182, 66, 9, KART[4]); P.vl(190, 66, 6, KART[1]); P.rect(193, 67, 6, 5, 0x6a9a5a); P.hl(193, 67, 6, 0x8aba7a);
    burk(183, 82, 0xe8e4d8); burk(188, 82, 0x46a35a); P.rect(193, 77, 7, 5, KART[2]); P.hl(193, 77, 7, KART[4]);
    // verktygstavlan med verktyg
    for (let y = 58; y < 76; y++) for (let x = 206; x < 238; x++) P.px(x, y, (x - 206) % 3 === 1 && (y - 58) % 3 === 1 ? TRA[1] : y === 58 ? TRA[4] : TRA[3]);
    P.box(205, 57, 34, 20, TRA[1]);
    const verktyg = [[209, 60, [[0, 0, 4, 2, 0x8e98a2], [1, 2, 2, 10, TRA[2]]]], [216, 60, [[0, 0, 2, 9, 0xbcc4cc], [0, 9, 2, 4, 0xd8343c]]], [221, 60, [[0, 0, 7, 3, 0xbcc4cc], [1, 3, 3, 8, 0x8e98a2], [0, 9, 4, 3, TRA[3]]]], [230, 60, [[1, 0, 2, 2, 0x8e98a2], [0, 2, 4, 2, 0x8e98a2], [1, 4, 2, 9, 0x646c76]]]];
    for (const [vx, vy, delar] of verktyg) for (const [ix, iy, iw, ih, c] of delar) { P.rect(vx + ix, vy + iy, iw, ih, c); P.hl(vx + ix, vy + iy, iw, mix(c, WHITE, 0.35)); }
    // arbetsbänken med skruvstycke och en röd verktygslåda
    P.rect(244, 72, 38, 3, TRA[4]); P.hl(244, 72, 38, TRA[5]); P.hl(244, 75, 38, TRA[1]);
    for (const lx of [246, 278]) P.rect(lx, 76, 2, 18, TRA[1]);
    P.rect(248, 66, 12, 6, 0xc8343c); P.hl(248, 66, 12, 0xe85a56); P.hl(248, 71, 12, 0x7a1820); P.hl(252, 64, 4, 0x2a2a30); P.px(251, 65, 0x2a2a30); P.px(256, 65, 0x2a2a30);
    P.rect(270, 67, 6, 5, STAL[2]); P.hl(270, 67, 6, STAL[4]); P.hl(266, 69, 4, STAL[3]);
    // gräsklipparen och kartonger på golvet
    P.rect(252, 84, 16, 7, 0x46a35a); P.hl(252, 84, 16, 0x6ac07a); P.hl(252, 90, 16, 0x2e7a3a);
    P.line(266, 84, 274, 70, 0x2a2a30); P.line(267, 84, 275, 70, 0x646c76);
    ellipse(255, 92, 2.2, 2.2, (x, y) => P.px(x, y, 0x1e1f24)); ellipse(266, 92, 2.2, 2.2, (x, y) => P.px(x, y, 0x1e1f24));
    for (const [bx, by, bw, bh] of [[206, 82, 14, 12], [218, 86, 12, 8], [209, 76, 9, 6]]) {
      for (let y = by; y < by + bh; y++) for (let x = bx; x < bx + bw; x++) P.px(x, y, mul(flat(KART, 0.72 - (x - bx) / bw * 0.3 - (y === by ? -0.2 : 0)), 0.78));
      P.vl(bx + (bw >> 1), by, 3, mul(0xc8b890, 0.7));
    }
    // den uppvikta porten under taket: vita lameller sedda underifrån, med handtag
    for (let y = OT; y < OT + 8; y++) for (let x = OL; x < OR; x++) {
      const ly = y - OT;
      P.px(x, y, ly === 7 ? 0x9a9a92 : ly % 4 === 3 ? 0xc4c4bc : ly % 4 === 0 ? WHITE : 0xe8e8e0);
    }
    P.hl(OL + ((OR - OL) >> 1) - 3, OT + 6, 6, 0x4a4a44);
    for (let x = OL; x < OR; x++) P.px(x, OT + 8, 0x0a0c18, 0.35);
    // karmen runt öppningen
    for (let y = OT - 2; y < BASE; y++) { P.px(OL - 2, y, TRIM); P.px(OL - 1, y, TRIM3); P.px(OR, y, TRIM2); P.px(OR + 1, y, TRIM3); }
    P.hl(OL - 2, OT - 2, OR - OL + 4, TRIM); P.hl(OL - 2, OT - 1, OR - OL + 4, TRIM3);
    // ---- trädgården: hängmattans stolpe ----
    for (let y = 70; y < 98; y++) { P.px(306, y, TRA[3]); P.px(307, y, TRA[2]); P.px(308, y, TRA[1]); }
    P.hl(305, 70, 4, TRA[4]);
  }, (P) => {
    kontur(P, mul(VAGG, 0.32), mul(VAGG, 0.45), 0.5);
  });
}
// rabatten längs husgrunden
function ritaRabatt(g) {
  lager(g, 16, 86, 100, 16, (P) => {
    for (let x = 20; x < 112; x++) { P.px(x, 94, tone(SOIL, 0.7 + (hash(x, 1, 360) - 0.5) * 0.4, x, 94)); P.px(x, 95, tone(SOIL, 0.35 + (hash(x, 2, 360) - 0.5) * 0.3, x, 95)); P.px(x, 96, SOIL[0], 0.5); }
    for (let x = 21; x < 111; x += 2) {
      const hh = 2 + ((hash(x, 3, 361) * 4) | 0);
      for (let j = 1; j <= hh; j++) P.px(x + (j === hh && hash(x, 4, 361) > 0.5 ? 1 : 0), 94 - j, j === hh ? WEED[3] : WEED[1 + (j & 1)]);
    }
    for (let x = 22; x < 110; x += 3 + ((hash(x, 5, 362) * 2) | 0)) blomma(P, x, 91 - ((hash(x, 6, 362) * 3) | 0), FL[(hash(x, 7, 362) * FL.length) | 0], (hash(x, 8, 362) * 3) | 0);
  }, (P) => kontur(P, WEED[0], WEED[0], 0.35));
}
// trädet och hängmattan till höger, ett träd längst till vänster
function ritaTradgard(g) {
  propKit().tree(g, 'lind', 368, 97);
  propKit().tree(g, 'bjork', 2, 96);
  lager(g, 300, 68, 76, 34, (P) => {
    // hängmattan: en randig duk som hänger i en båge mellan två spridarpinnar, rep till stolpen och trädet
    const X0 = 317, X1 = 353, RAND = [0xd8343c, 0xd8343c, 0xf4ecd8, 0xf4ecd8, 0x3a7bd5, 0x3a7bd5];
    const topp = (x) => 80 + Math.round(Math.sin(((x - X0) / (X1 - X0)) * Math.PI) * 7);
    for (let x = X0; x <= X1; x++) {
      const t = (x - X0) / (X1 - X0), h = 5 + Math.round(Math.sin(t * Math.PI) * 2), y0 = topp(x);
      for (let j = 0; j < h; j++) {
        const c = RAND[Math.min(5, Math.floor((j / h) * 6))];
        P.px(x, y0 + j, j === 0 ? mix(c, WHITE, 0.35) : j === h - 1 ? mul(c, 0.6) : x - X0 < 3 || X1 - x < 3 ? mul(c, 0.85) : c);
      }
      if ((x & 1) === 0 && x > X0 + 1 && x < X1 - 1) P.px(x, y0 + h, 0xf4ecd8, 0.85);   // fransar
    }
    for (const sx of [X0 - 1, X1 + 1]) for (let j = 0; j < 7; j++) P.px(sx, 79 + j, j === 0 ? TRA[4] : TRA[2]);   // spridarpinnarna
    for (let k = 0; k < 3; k++) { P.line(309, 74, X0 - 1, 79 + k * 3, 0xc8b890); P.line(363, 74, X1 + 1, 79 + k * 3, 0xc8b890); }
    // en kudde i mattan
    ellipse(326, 84, 4, 2.2, (x, y, t) => P.px(x, y, rund([0xb88a1c, 0xf0c030, 0xf8e070], 326, 84, 4, x, y, t)));
  }, (P) => {
    kontur(P, 0x4a2a24, 0x6a4a3a, 0.4);
    markskugga(P, 335, 99, 20, 2.5, 0.26);
    markskugga(P, 307, 98, 4, 1.4, 0.3);
  });
}
// vimplarna över garageporten
function ritaVimplar(g) {
  lager(g, 172, 40, 118, 16, (P) => {
    const C = [[0xd8343c, 0x9a2230], [0x3a7bd5, 0x24508a], [0xf0c030, 0xb08a14], [0x46a35a, 0x2e7a3a], [0xf4ecd8, 0xc2baa6]];
    const yAt = (x) => 43 + Math.round(Math.sin(((x - 174) / 112) * Math.PI) * 5);
    for (let x = 174; x < 286; x++) P.px(x, yAt(x), 0x5a4a3a);
    for (let k = 0; k < 14; k++) {
      const x0 = 177 + k * 8, y0 = yAt(x0 + 2) + 1, c = C[k % C.length];
      for (let j = 0; j < 5; j++) for (let i = j >> 1; i < 5 - (j >> 1); i++) P.px(x0 + i, y0 + j, i < 2 ? c[0] : mix(c[0], c[1], 0.5));
    }
  }, (P) => kontur(P, 0x3a2a2a, 0x3a2a2a, 0.3));
}

// ---------- sakerna på marken ----------
function ritaKladstang(g) {
  lager(g, 20, 80, 76, 42, (P) => {
    // stången och benen (benen syns ner till bordet)
    for (let x = 26; x < 90; x++) { P.px(x, 86, STAL[4]); P.px(x, 87, STAL[2]); }
    for (const lx of [27, 88]) for (let y = 86; y < 120; y++) { P.px(lx, y, STAL[3]); P.px(lx + 1, y, STAL[1]); }
    // kläder på galgar: skjortor, en klänning, en jacka och en randig tröja
    const plagg = [[32, 0x3a7bd5, 'skjorta'], [43, 0xe0609e, 'klanning'], [55, 0x8a6a40, 'jacka'], [67, 0xf4ecd8, 'randig'], [78, 0x46a35a, 'skjorta']];
    for (const [px, col, typ] of plagg) {
      P.px(px + 4, 85, STAL[2]); P.px(px + 4, 84, STAL[3]); P.px(px + 5, 84, STAL[2]);   // galgkroken
      P.line(px + 1, 89, px + 4, 87, STAL[3]); P.line(px + 4, 87, px + 7, 89, STAL[2]);
      const h = typ === 'klanning' ? 26 : typ === 'jacka' ? 22 : 18;
      for (let j = 0; j < h; j++) {
        const yy = 89 + j, ut = typ === 'klanning' ? (j > 8 ? Math.min(3, (j - 8) >> 2) : 0) : 0;
        const x0 = px - (j < 4 ? 0 : 1) - ut, x1 = px + 9 + (j < 4 ? 0 : 1) + ut;
        for (let x = x0; x < x1; x++) {
          let c = col;
          if (typ === 'randig') c = ((yy >> 1) & 1) ? 0xd8343c : 0xf4ecd8;
          const v = (x - x0) / (x1 - x0);
          c = v < 0.25 ? mix(c, WHITE, 0.18) : v > 0.78 ? mul(c, 0.72) : c;
          if (j === h - 1) c = mul(c, 0.8);
          P.px(x, yy, c);
        }
      }
      if (typ === 'skjorta') { P.px(px + 4, 90, WHITE); P.px(px + 5, 90, 0xd8d8d0); for (let j = 92; j < 105; j += 3) P.px(px + 4, j, mul(col, 0.6)); }
      if (typ === 'jacka') { P.vl(px + 4, 90, 20, mul(col, 0.6)); P.px(px + 2, 96, 0xf0d050); P.px(px + 6, 96, 0xf0d050); }
    }
  }, (P) => kontur(P, 0x2a2236, 0x3a3446, 0.45));
}
function ritaGunghast(g) {
  lager(g, 180, 92, 30, 26, (P) => {
    // medarna
    for (let x = 183; x < 207; x++) { const y = 112 - Math.round(Math.sin(((x - 183) / 24) * Math.PI) * 2.4); P.px(x, y, TRA[2]); P.px(x, y + 1, TRA[1]); }
    for (const lx of [187, 191, 197, 201]) for (let y = 104; y < 111; y++) P.px(lx, y, lx < 195 ? TRA[3] : TRA[2]);
    // kroppen
    ellipse(194, 102, 8.5, 3.6, (x, y, t) => P.px(x, y, rund([0xd8d4cc, 0xf4f1ea, 0xfff8ec, 0xffffff], 192, 100, 8, x, y, t, -0.1)));
    for (const [x, y] of [[190, 101], [196, 103], [193, 104], [199, 100]]) P.px(x, y, 0x5a4a3a);
    // halsen och huvudet
    for (let j = 0; j < 7; j++) for (let i = 0; i < 4; i++) P.px(199 + i + (j >> 2), 99 - j, i === 0 ? WHITE : 0xe8e4dc);
    ellipse(204, 93, 3.6, 2.4, (x, y, t) => P.px(x, y, rund([0xd8d4cc, 0xf4f1ea, 0xffffff], 203, 92, 3.6, x, y, t)));
    P.px(203, 92, 0x1a1414); P.px(207, 94, 0x8a5a5a);
    for (let j = 0; j < 8; j++) { P.px(199 + (j >> 2), 92 + j, 0xb88448); P.px(198 + (j >> 2), 93 + j, 0x8a5a30); }   // manen
    P.line(186, 101, 184, 106, 0xb88448); P.line(185, 101, 183, 105, 0x8a5a30);   // svansen
    P.rect(191, 98, 5, 2, 0xd8343c); P.hl(191, 98, 5, 0xff6a62);   // sadeln
  }, (P) => { kontur(P, 0x3a2a24, 0x5a4a3a, 0.45); markskugga(P, 195, 114, 13, 2.4, 0.3); });
}
function ritaFatolj(g) {
  lager(g, 258, 88, 34, 28, (P) => {
    const G = [0x2a4a38, 0x386050, 0x4a7a62, 0x62967a, 0x80b094];
    // ryggen, armstöden och sitsen i grön sammet
    for (let y = 92; y < 104; y++) for (let x = 265; x < 285; x++) { const r = Math.abs(x - 275) > 8 && y < 94; if (!r) P.px(x, y, flat(G, 0.75 - (y - 92) * 0.03 - (x - 265) * 0.015)); }
    for (const [ax, dir] of [[262, 0], [283, 1]]) for (let y = 98; y < 110; y++) for (let i = 0; i < 5; i++) P.px(ax + i, y, flat(G, (dir ? 0.45 : 0.85) - (y - 98) * 0.02 - i * 0.06));
    for (let y = 104; y < 109; y++) for (let x = 266; x < 284; x++) P.px(x, y, flat(G, y === 104 ? 0.95 : 0.62 - (x - 266) * 0.015));
    for (let x = 266; x < 284; x++) P.px(x, 109, G[0]);
    for (const [x, y] of [[270, 96], [275, 96], [280, 96], [272, 100], [278, 100]]) P.px(x, y, G[1]);   // knappar i ryggen
    for (const lx of [264, 285]) { P.rect(lx, 110, 2, 3, TRA[1]); P.px(lx, 110, TRA[3]); }
  }, (P) => { kontur(P, 0x1e2a24, 0x2a3a30, 0.45); markskugga(P, 275, 113, 13, 2.2, 0.32); });
}
function ritaSkylt(g, skylt) {
  const w = textW(SMALL, skylt) + 10, x0 = 292, y0 = 100;
  lager(g, x0 - 8, 78, w + 26, 44, (P) => {
    // stolparna
    for (const sx of [x0 + 4, x0 + w - 6]) for (let y = y0 + 12; y < 120; y++) { P.px(sx, y, TRA[3]); P.px(sx + 1, y, TRA[1]); }
    // skivan: målad masonit med ram
    for (let y = y0; y < y0 + 12; y++) for (let x = x0; x < x0 + w; x++) {
      const kant = x === x0 || y === y0 || x === x0 + w - 1 || y === y0 + 11;
      P.px(x, y, kant ? 0xd8343c : flat(VIT, 0.92 - (y - y0) * 0.02 - (x - x0) / w * 0.06));
    }
    P.hl(x0 + 1, y0 + 1, w - 2, WHITE); P.hl(x0 + 1, y0 + 10, w - 2, 0xd8d0bc);
    text(P, SMALL, skylt, x0 + 6, y0 + 4, 0x7a1820);
    text(P, SMALL, skylt, x0 + 5, y0 + 3, 0xd8343c);
    // ballonger knutna i hörnet
    const bx = x0 + w;
    for (const [cx, cy, c] of [[bx + 5, 92, [0x9a2230, 0xd8343c, 0xff8a7a]], [bx + 12, 96, [0xb08a14, 0xf0c030, 0xfff088]]]) {
      ellipse(cx, cy, 3.4, 4.2, (x, y, t) => P.px(x, y, t > 0.78 ? c[0] : (x < cx && y < cy) ? c[2] : c[1]));
      P.px(cx - 1, cy - 2, WHITE); P.px(cx, cy + 4, c[0]);
      P.line(cx, cy + 5, bx - 1, y0 + 1, 0x8a8a84);
    }
  }, (P) => { kontur(P, 0x5a1a1a, 0x7a3a3a, 0.4); markskugga(P, x0 + (w >> 1), 120, (w >> 1) + 2, 2, 0.24); });
}

// en rutig filt på asfalten med leksaker och serietidningar
function ritaFilt(g) {
  lager(g, 156, 126, 60, 30, (P) => {
    const RUT = [0x8a1c24, 0xb02a30, 0xc8443c, 0x2e5a3a, 0x3e7a4a, 0xe8d8a8];
    for (let y = 132; y < 150; y++) {
      const sk = Math.round((150 - y) * 0.35);   // filten ligger lite snett i perspektiv
      for (let x = 162 + sk; x < 206 + sk; x++) {
        const lx = x - 162 - sk, ly = y - 132;
        const a = (lx % 8) < 2, b = (ly % 6) < 2;
        let c = a && b ? RUT[3] : a || b ? RUT[4] : RUT[2];
        if ((lx % 8) === 4 || (ly % 6) === 4) c = a || b ? RUT[5] : mix(RUT[2], RUT[5], 0.5);
        if (ly === 0) c = mix(c, WHITE, 0.2); else if (ly === 17) c = mul(c, 0.7);
        P.px(x, y, c);
      }
      if (y % 2) { P.px(161 + sk, y, RUT[5]); P.px(206 + sk, y, RUT[5]); }   // fransar
    }
    // serietidningar i en hög
    for (let k = 0; k < 3; k++) { const c = [0xf0c030, 0x3a7bd5, 0xd8343c][k]; P.rect(170 + k, 140 - k * 2, 10, 2, c); P.hl(170 + k, 140 - k * 2, 10, mix(c, WHITE, 0.4)); }
    P.rect(173, 135, 6, 3, 0xd8343c); P.hl(173, 135, 6, 0xff8a7a); P.px(175, 136, WHITE); P.px(176, 136, 0x1a1414);
    // en plåtrobot
    P.rect(188, 134, 6, 8, STAL[3]); P.vl(188, 134, 8, STAL[4]); P.vl(193, 134, 8, STAL[1]);
    P.rect(189, 130, 4, 4, STAL[3]); P.hl(189, 130, 4, STAL[4]); P.px(190, 131, 0xd8343c); P.px(192, 131, 0xd8343c); P.px(191, 129, 0xf0c030);
    P.hl(189, 137, 4, 0xf0c030); P.px(187, 136, STAL[2]); P.px(194, 136, STAL[2]); P.px(189, 142, STAL[1]); P.px(192, 142, STAL[1]);
    // en badboll
    ellipse(200, 141, 3.4, 3.4, (x, y, t) => { const a = Math.atan2(y + 0.5 - 141, x + 0.5 - 200); let c = [0xd8343c, 0xf4ecd8, 0x3a7bd5, 0xf0c030][(((a + Math.PI) / (Math.PI / 2)) | 0) & 3]; if (t > 0.75 || (y > 141 && x > 200)) c = mul(c, 0.78); P.px(x, y, c); });
    P.px(199, 139, WHITE);
  }, (P) => {
    kontur(P, 0x3a1a1e, 0x5a2a2e, 0.3);
    for (const [x0, x1, y] of [[170, 182, 142], [188, 195, 143], [197, 204, 145]]) for (let x = x0; x < x1; x++) P.px(x, y, 0x0a0c18, 0.2);
  });
}

// ---------- borden ----------
// vänster: fällbord med blommig duk; höger: tapetbord i trä med bockar
function ritaDukbord(g, bx, by, w) {
  const YT = by - 12, YF = by + 1, YH = by + 16, YB = by + 30;   // ovansida, framkant, fåll, golv
  lager(g, bx - 4, YT - 2, w + 8, YB - YT + 8, (P) => {
    // benen (metall)
    for (const lx of [bx + 4, bx + w - 6]) for (let y = YH; y < YB; y++) { P.px(lx, y, STAL[3]); P.px(lx + 1, y, STAL[1]); }
    // kartonger med prylar under bordet
    const kartong = (x, y, bw, bh, s) => {
      for (let j = 0; j < bh; j++) for (let i = 0; i < bw; i++) P.px(x + i, y + j, flat(KART, 0.72 - i / bw * 0.3 - (j === 0 ? -0.25 : 0) + (hash(i >> 2, s, 370) - 0.5) * 0.06));
      P.vl(x + (bw >> 1), y, bh, mul(KART[2], 0.85)); P.hl(x, y + bh - 1, bw, KART[0]);
    };
    kartong(bx + 14, YB - 11, 22, 11, 1);
    P.px(bx + 18, YB - 13, 0xf0d0b0); P.px(bx + 19, YB - 13, 0xf0d0b0); P.px(bx + 18, YB - 12, 0xe8b890); P.px(bx + 19, YB - 14, 0x8a5a30);   // dockhuvud
    ellipse(bx + 28, YB - 12, 2.6, 2.6, (x, y, t) => P.px(x, y, t > 0.7 ? 0x9a2230 : x < bx + 28 ? 0xff8a7a : 0xd8343c));   // boll
    kartong(bx + 62, YB - 9, 18, 9, 2);
    for (let i = 0; i < 6; i++) P.px(bx + 64 + i * 2, YB - 10, [0x3a7bd5, 0xd8343c, 0xf0c030][i % 3]);
    // duken: ovansidan med blomkvistar, ljus vikkant och den hängande fållen med veck
    const duk = (x, y) => {
      const lx = x - bx, ly = y - YT;
      const kvist = ((lx + (ly >> 2) * 5) % 10 === 0) && (ly % 4 === 1);
      return kvist;
    };
    for (let y = YT; y < YF; y++) for (let x = bx; x < bx + w; x++) {
      let c = flat(VIT, 0.86 - (x - bx) / w * 0.12 + (y === YT ? -0.2 : 0));
      if (duk(x, y)) { c = 0xd85a6a; P.px(x + 1, y, 0x5a9a42); }
      if (!duk(x - 1, y) || x === bx) P.px(x, y, c); else P.px(x, y, 0x5a9a42);
    }
    for (let x = bx; x < bx + w; x++) P.px(x, YF, VIT[5]);
    for (let y = YF + 1; y <= YH; y++) for (let x = bx - 1; x <= bx + w; x++) {
      const f = (((x - bx) % 22) + 22) % 22, sc = Math.abs(f - 11) < 9 || y < YH;
      if (!sc) continue;
      let v = 0.7 - (y - YF) * 0.012;
      if (f < 3) v += 0.12; else if (f > 18) v -= 0.18;
      if (x === bx - 1 || x === bx + w) v -= 0.25;
      let c = flat(VIT, v);
      if ((x - bx + (y - YF) * 3) % 11 === 0 && (y - YF) % 5 === 2) c = 0xd85a6a;
      if (y >= YH - 1) c = mix(0x3a7bd5, WHITE, y === YH - 1 ? 0.15 : 0);   // blå bård i fållen
      P.px(x, y, c);
    }
  }, (P) => {
    kontur(P, mix(KONTUR, VIT[0], 0.3), 0x8a8270, 0.5);
    for (let y = YH + 1; y < YB + 3; y++) for (let x = bx - 2; x < bx + w + 4; x++) {
      if (!tom(P, x, y)) continue;
      const q = 1 - (y - YH - 1) / (YB + 3 - YH - 1);
      if (bayer(x, y) < q * 0.85 + 0.15) P.px(x, y, 0x0a0c18, 0.26);
    }
  });
}
function ritaTapetbord(g, bx, by, w) {
  const YT = by - 10, YF = by - 1, YA = by + 2, YB = by + 30;
  lager(g, bx - 4, YT - 2, w + 8, YB - YT + 8, (P) => {
    // bockarna (kryssade ben) och en back med vinylskivor
    for (const lx of [bx + 6, bx + w - 20]) {
      P.line(lx, YA, lx + 12, YB - 1, TRA[2]); P.line(lx + 1, YA, lx + 13, YB - 1, TRA[1]);
      P.line(lx + 12, YA, lx, YB - 1, TRA[3]); P.line(lx + 13, YA, lx + 1, YB - 1, TRA[2]);
    }
    const bx2 = bx + 40, by2 = YB - 13;
    for (let j = 0; j < 13; j++) for (let i = 0; i < 24; i++) P.px(bx2 + i, by2 + j, j < 2 ? TRA[4] : (j % 4 === 3) ? TRA[1] : flat(TRA, 0.6 - i / 24 * 0.25));
    for (let i = 0; i < 7; i++) { const c = [0x2a2a30, 0xd8343c, 0x1a1414, 0x3a7bd5, 0x2a2a30, 0xf0c030, 0x1a1414][i]; P.vl(bx2 + 2 + i * 3, by2 - 4, 5, c); P.vl(bx2 + 3 + i * 3, by2 - 4, 5, mul(c, 0.7)); }
    // skivan: tre plankor med fogar, ljus ovankant
    for (let y = YT; y < YF; y++) for (let x = bx; x < bx + w; x++) {
      const pl = Math.floor((y - YT) / 3), ly = (y - YT) % 3;
      let c = flat(TRA, 0.82 - ly * 0.08 - (x - bx) / w * 0.12 + (hash(x >> 4, pl, 380) - 0.5) * 0.12);
      if (ly === 2 && y < YF - 1) c = TRA[2];
      if (hash(x, y, 381) > 0.985) c = TRA[3];   // kvist
      P.px(x, y, c);
    }
    for (let x = bx; x < bx + w; x++) { P.px(x, YF, TRA[5]); for (let y = YF + 1; y < YA; y++) P.px(x, y, flat(TRA, 0.5 - (y - YF) * 0.1)); }
    // en pappskylt med pris tejpad på kanten
    for (let y = YF + 1; y < YF + 6; y++) for (let x = bx + w - 22; x < bx + w - 8; x++) P.px(x, y, flat(KART, 0.9 - (y - YF) * 0.06));
    text(P, SMALL, '5:-', bx + w - 20, YF + 1, 0x7a1820);
  }, (P) => {
    kontur(P, mix(KONTUR, TRA[0], 0.4), TRA[1], 0.5);
    for (let y = YA + 2; y < YB + 3; y++) for (let x = bx - 2; x < bx + w + 4; x++) {
      if (!tom(P, x, y)) continue;
      const q = 1 - (y - YA - 2) / (YB + 3 - YA - 2);
      if (bayer(x, y) < q * 0.7 + 0.15) P.px(x, y, 0x0a0c18, 0.22);
    }
  });
}
// småsakerna mellan sakerna till salu (står kvar när något säljs)
function smasaker(g) {
  lager(g, 30, 110, 344, 20, (P) => {
    // kopp på fat
    P.hl(36, 126, 9, VIT[3]); P.hl(37, 127, 7, VIT[1]);
    for (let y = 120; y < 126; y++) for (let x = 38; x < 43; x++) P.px(x, y, x === 38 ? WHITE : x === 42 ? VIT[2] : VIT[4]);
    P.px(43, 121, VIT[2]); P.px(44, 122, VIT[2]); P.px(43, 123, VIT[2]); P.hl(38, 121, 5, 0x3a7bd5); P.hl(38, 120, 5, VIT[3]);
    // en trave tallrikar
    for (let k = 0; k < 4; k++) { P.hl(62, 126 - k * 2, 10, k % 2 ? VIT[4] : VIT[3]); P.hl(63, 127 - k * 2, 8, VIT[1]); P.px(62, 126 - k * 2, WHITE); }
    P.hl(64, 120, 6, 0x3a7bd5);
    // en leksaksbil
    P.rect(87, 122, 9, 3, 0xf0c030); P.rect(89, 120, 5, 2, 0xf8e070); P.px(90, 120, 0x9cc4e0); P.hl(87, 122, 9, 0xf8e070); P.hl(87, 124, 9, 0xb08a14);
    P.px(88, 125, 0x1a1414); P.px(89, 125, 0x1a1414); P.px(94, 125, 0x1a1414); P.px(93, 125, 0x1a1414);
    // en trave LP-skivor
    for (let k = 0; k < 4; k++) { P.hl(272, 125 - k, 11, [0x2a2a30, 0xd8343c, 0x3a7bd5, 0xf0c030][k]); P.px(272, 125 - k, mix([0x2a2a30, 0xd8343c, 0x3a7bd5, 0xf0c030][k], WHITE, 0.3)); }
    // en kruka med pelargon
    P.rect(301, 121, 6, 5, 0xb8603a); P.hl(301, 121, 6, 0xd8804a); P.hl(300, 120, 8, 0xc8703a); P.vl(306, 121, 5, 0x8a4020);
    for (const [x, y, c] of [[301, 117, 0x46a35a], [303, 116, 0x58a040], [305, 117, 0x46a35a], [302, 115, 0xe04848], [304, 114, 0xff6a62], [306, 115, 0xe04848]]) P.px(x, y, c);
    P.px(303, 118, 0x2e7a3a); P.px(304, 119, 0x2e7a3a);
    // en tekanna
    ellipse(333, 122, 4, 3.4, (x, y, t) => P.px(x, y, rund([0x9a5a7a, 0xc87aa0, 0xe8a8c8, 0xf8d0e4], 333, 122, 4, x, y, t)));
    P.hl(331, 118, 4, 0xc87aa0); P.px(332, 117, 0x9a5a7a); P.px(338, 120, 0xc87aa0); P.px(339, 119, 0xc87aa0); P.px(328, 121, 0x9a5a7a); P.px(328, 123, 0x9a5a7a);
    // en ljusstake i mässing
    P.hl(357, 126, 7, 0xb08a14); P.vl(360, 119, 7, 0xf0c030); P.vl(361, 119, 7, 0xb08a14); P.hl(358, 119, 5, 0xf0c030); P.vl(360, 115, 4, 0xf4ecd8); P.px(360, 114, 0xf0c030);
  }, (P) => {
    kontur(P, 0x3a2e2e, 0x5a4a4a, 0.4);
    for (const [x0, x1] of [[36, 46], [61, 73], [86, 97], [271, 284], [300, 309], [328, 340], [356, 365]]) for (let x = x0; x < x1; x++) if (tom(P, x, 128)) P.px(x, 128, 0x0a0c18, 0.22);
  });
}

// ---------- hela bakgrunden (målas en gång per skylttext) ----------
const BGC = new Map();
export function paintLoppisBg({ FW, FH, skylt, BORD }) {
  const key = `${FW}|${FH}|${skylt}`;
  if (BGC.has(key)) return BGC.get(key);
  const P = new Pix(FW, FH);
  paintMark(P, FW, FH);
  const C = P.flush(), g = C.getContext('2d');
  g.imageSmoothingEnabled = false;
  sprickor(g);
  ritaTradgard(g);
  ritaHus(g);
  ritaRabatt(g);
  ritaVimplar(g);
  ritaKladstang(g);
  ritaFatolj(g);
  ritaGunghast(g);
  ritaFilt(g);
  ritaSkylt(g, skylt);
  const [B1, B2] = BORD;
  ritaDukbord(g, B1.x, B1.y, B1.w);
  ritaTapetbord(g, B2.x, B2.y, B2.w);
  smasaker(g);
  // remsan med knapparna nederst
  g.fillStyle = '#17151a'; g.fillRect(0, 176, FW, FH - 176);
  BGC.set(key, C);
  return C;
}

// ---------- sakerna till salu (14 × 14, ritas med kontur, fotpunkt = övre vänstra hörnet) ----------
// kartor med bokstäver → färger; '.' = genomskinligt
function karta(P, rows, pal) {
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c != null) P.px(i, j, c); } });
}
const SAK = {
  lampa(P) {
    const S = [0x8a5a10, 0xc8961c, 0xf0c030, 0xf8e070, 0xfff4c0];
    for (let j = 0; j < 7; j++) { const hw = 3 + (j >> 1) + (j === 6 ? 0 : 0); for (let i = -hw; i < hw; i++) P.px(7 + i, j, flat(S, 0.8 - (i + hw) / (2 * hw) * 0.65 - (j === 0 ? -0.1 : 0))); }
    for (let i = 1; i < 13; i++) { P.px(i, 7, i % 2 ? 0xb8781c : 0xe0a830); if (i % 2) P.px(i, 8, 0xb8781c); }
    for (let j = 8; j < 12; j++) { P.px(6, j, 0x8a6a4a); P.px(7, j, 0x4a2e1c); }
    P.hl(5, 12, 4, 0x6a4a2e); P.hl(4, 13, 6, 0x3a2a1e); P.px(4, 13, 0x6a4a2e);
  },
  radio(P) {
    karta(P, [
      '..............',
      '..............',
      '....hhhhhh....',
      '...h......h...',
      'wwwwwwwwwwwwwW',
      'wWWWWWWWWWWWWd',
      'wSSSSSSWggggWd',
      'wssssssWgnGgWd',
      'wSSSSSSWGGGGWd',
      'wssssssWWWWWWd',
      'wSSSSSSWKkWKkd',
      'wWWWWWWWWWWWWd',
      'Wddddddddddddd',
      '.dd........dd.',
    ], { h: 0x2a1c14, w: 0xc08a50, W: 0x8a5a30, d: 0x5e3a20, S: 0x5a5244, s: 0xa89a80, g: 0xf0e2b8, G: 0xc8b88c, n: 0xd8343c, K: 0x8a8a94, k: 0x2a2a30 });
  },
  skridskor(P) {
    karta(P, [
      '...WwwwW......',
      '...wHwwW......',
      '...wwlwW......',
      '...wwwlW......',
      '...wwwwlW.....',
      '...wwwwwlW....',
      '..wwwwwwwlwW..',
      '..wHwwwwwwwwW.',
      '..wwwwwwwwwwwW',
      '..kkkkkkkkkkkk',
      '...S......S...',
      '...S......S...',
      '.ssssssssssss.',
      '..SSSSSSSSSSSS',
    ], { w: 0xf4f1ea, W: 0xc8c4bc, H: 0xffffff, l: 0x3a7bd5, k: 0x5a4a3a, s: 0xd8e0e8, S: 0x7a828e });
  },
  bocker(P) {
    karta(P, [
      '..............',
      '...rR.........',
      '...rRbB..gG...',
      '...rRbByYgG...',
      'KK.rRbByYgGrR.',
      '.KKrRbByYgGrRD',
      'KKKKKKKKKKKKkD',
      'KkkkkkkkkkkkkD',
      'KkkkkkkkkkkkkD',
      'KkkkDDDDkkkkkD',
      'KkkkkkkkkkkkkD',
      'KkkkkkkkkkkkkD',
      'kDDDDDDDDDDDDD',
      '..............',
    ], { K: 0xe4c890, k: 0xc09a60, D: 0x8a6a3c, r: 0xe85a56, R: 0x9a2230, b: 0x5a96e0, B: 0x24508a, y: 0xf8e070, Y: 0xb08a14, g: 0x6ac07a, G: 0x2e7a3a });
  },
  nalle(P) {
    const B = [0x6a4428, 0x8a5a30, 0xb88448, 0xd8a860, 0xecc488];
    const del = (cx, cy, rx, ry) => ellipse(cx, cy, rx, ry, (x, y, t) => P.px(x, y, rund(B, cx, cy, Math.max(rx, ry), x, y, t)));
    del(3.2, 2.2, 1.8, 1.8); del(10.8, 2.2, 1.8, 1.8);
    del(7, 10, 4.4, 3.6); del(2.6, 9.6, 1.6, 2.4); del(11.4, 9.6, 1.6, 2.4); del(4.4, 12.8, 2, 1.3); del(9.6, 12.8, 2, 1.3);
    del(7, 5, 4, 3.6);
    P.px(3, 2, 0xf0d098); P.px(10, 2, 0xd8a860);
    ellipse(7, 6.6, 2, 1.3, (x, y) => P.px(x, y, 0xf0d098));
    P.px(6, 6, 0x3a2418); P.px(7, 6, 0x3a2418); P.px(7, 7, 0x8a5a30);
    P.px(5, 4, 0x1a1414); P.px(5, 3, 0x4a3a30);   // ögat
    P.px(8, 3, 0x6a4428); P.px(9, 4, 0x6a4428); P.px(9, 3, 0x9a6a3a); P.px(8, 4, 0x9a6a3a);   // det lagade ögat (ett kryss)
    ellipse(7, 10.4, 2.2, 2, (x, y) => P.px(x, y, 0xe8c088));
    P.px(4, 13, 0xf0d098); P.px(10, 13, 0xf0d098);
  },
  vas(P) {
    const V = [0x16306a, 0x1e4a90, 0x2a5aa8, 0x4a7ccc, 0x8ab4e8];
    const hw = [2.6, 1.6, 1.6, 2.2, 3.2, 4.2, 4.8, 5.2, 5.2, 4.9, 4.4, 3.8, 3.2, 3.4];
    for (let j = 0; j < 14; j++) {
      const w = hw[j];
      for (let x = Math.round(7 - w); x < Math.round(7 + w); x++) {
        const u = (x + 0.5 - (7 - w)) / (2 * w);
        let c = flat(V, 0.86 - u * 0.75 + (j === 0 ? 0.1 : 0));
        if (u > 0.22 && u < 0.34 && j > 3 && j < 11) c = V[4];
        if (j === 8 && (x & 1)) c = 0xf4ecd8;
        if (j === 7 && (x & 1) === 0 && u > 0.4) c = 0xf0c030;
        if (j === 13) c = mul(c, 0.7);
        P.px(x, j, c);
      }
    }
    P.px(6, 0, 0x0e2048);
  },
  cykel(P) {
    const hjul = (cx, cy, r, small = false) => ellipse(cx, cy, r, r, (x, y, t) => {
      if (t > 0.66) P.px(x, y, t > 0.86 && y > cy ? 0x1a1414 : 0x3a3a42);
      else if (!small && (x === Math.floor(cx) || y === Math.floor(cy))) P.px(x, y, 0xbcc4cc);
    });
    hjul(3.5, 10.5, 3.5); hjul(10.5, 10.5, 3.5); hjul(1.2, 12.6, 1.5, true);
    P.px(3, 10, 0xe6ecf0); P.px(10, 10, 0xe6ecf0);
    P.line(3, 10, 6, 5, 0xd8343c); P.line(4, 10, 7, 5, 0x9a2230);
    P.line(6, 9, 10, 5, 0xd8343c); P.line(3, 10, 7, 9, 0x9a2230);
    P.line(10, 4, 10, 10, 0xd8343c); P.px(11, 7, 0x9a2230);
    P.hl(4, 4, 4, 0x2a2a30); P.hl(5, 3, 2, 0x4a4a52);   // sadeln
    P.hl(9, 3, 4, 0x8e98a2); P.px(12, 3, 0x2a2a30); P.px(12, 4, 0x2a2a30);   // styret
    P.px(1, 11, 0x8e98a2); P.px(2, 11, 0x8e98a2);
  },
  tavla(P) {
    karta(P, [
      '..............',
      'FFFFFFFFFFFFFf',
      'FffffffffffffD',
      'Ff11111111112D',
      'Ff12222222222D',
      'Ff2E22233322fD',
      'Ff3EEE234443fD',
      'FfEEEE344443fD',
      'Ff4E4E4444445D',
      'Ff666666666666',
      'Ff677666666776',
      'FfDDDDDDDDDDDD',
      'fDDDDDDDDDDDDD',
      '..............',
    ], { F: 0xf0cc5a, f: 0xc8961c, D: 0x7a5410, 1: 0xb8343c, 2: 0xe0602a, 3: 0xf09a30, 4: 0xf8cc58, 5: 0xfff0a0, 6: 0x3a2a1a, 7: 0x5a3a20, E: 0x2a1a14 });
    // fixa ramens högerkant och älgens horn
    for (let j = 1; j < 13; j++) P.px(13, j, 0x7a5410);
    P.px(3, 4, 0x2a1a14); P.px(5, 4, 0x2a1a14); P.px(2, 4, 0x2a1a14);
  },
};
const SAKC = new Map();
export function sakBild(id) {
  if (SAKC.has(id)) return SAKC.get(id);
  const P = new Pix(16, 16, -1, -1);
  (SAK[id] || SAK.bocker)(P);
  kontur(P, 0x2a1c1e, 0x4a3a3a, 0.5);
  const s = { img: P.flush(), ax: 1, ay: 1 };
  SAKC.set(id, s);
  return s;
}
