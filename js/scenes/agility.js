// AGILITY i hundparken i Tassbacken (Carl 2026-10-12: "bygg allting inklusive stadsdelarna"). Sidovy som
// kaninhoppningen: hunden springer banan av sig själv, och man styr den vid hindren:
//   🟥 HINDER och 🛞 DÄCK  – tryck precis före för att hoppa (för sent/tidigt = rivning, 5 fel)
//   🟦 TUNNEL               – tryck INTE (hoppar hunden över tunneln blir det 5 fel)
//   🟨 SLALOM               – tryck så snabbt du kan medan hunden vävar mellan pinnarna (annars går det långsamt)
//   🟩 VIPPBRÄDA            – vänta! Hunden måste stanna på brädan tills den tippat (trycker man = 5 fel)
// Varje lopp tränar hunden (pet.agil, upp till 20): en vältränad hund springer fortare.
//   makeAgility(A, { petId, onDone(res) })   res = { fel, tid }
import { Pix, SMALL, BIG, ctxText, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { drawPerson, makeLook } from '../core/people.js';
import { play } from '../core/sound.js';
import { drawPet } from '../pets/sprites.js';
import { petStore } from '../pets/sim.js';
import { $t } from '../core/i18n.js';
import { GR, WEED, STONE, HSAND, vnoiseP, skyCanvas, hillsCanvas } from '../landet/karta.js';
import { tone, kontur, markskugga, skuggpx, stolpe, brada, malaBuske, TRA, VIT, STAL, KONTUR } from '../landet/deko.js';
import { propKit } from '../city/props.js';

const FW = 384, FH = 216, GY = 168;
const DX = 104;                               // hundens plats på skärmen
const V = 150, G = 640;                       // hoppet: topp ≈ 17 px efter 0,23 s
export const AGIL_TOPP_S = V / G;
const BANA = ['hopp', 'tunnel', 'hopp', 'slalom', 'dack', 'vipp', 'hopp', 'tunnel', 'dack', 'hopp'];

// ---------------------------------------------------------------- grafiken (i landets stil, js/landet/)
// Allt målas en gång till cachade bilder. Bakgrunden är fyra remsor som rullar i olika fart:
// himlen står still, landets kullar (hillsCanvas) rullar långsamt, parken bakom staketet i halv fart
// (som publiken) och marken med stigen i hundens fart, så att hindren står stilla på marken.
const RW = 768;                                // remsornas bredd: de går runt i x utan skarv
const PY = 8, MY = 124, SY = 102;              // parkens, markens och staketets översta rad på skärmen
const GUL = [0x5e3c12, 0x9a6a18, 0xd89a22, 0xf0b429, 0xf8d468, 0xfff0b0];
const ROD = [0x4a1418, 0x7a2028, 0xb02a32, 0xd8343c, 0xf0605a, 0xf8a090];
const BLA = [0x101c40, 0x1a3070, 0x24489a, 0x3a7bd5, 0x6a9ee6, 0xa8c8f4];
const GRON = [0x143a1e, 0x22582c, 0x2e7a3e, 0x46a35a, 0x70c47c, 0xa8e0a8];
const SVART = [0x101216, 0x1e2228, 0x30363e, 0x4a525c, 0x6e7884];
const SACK = [0x4a3a22, 0x6e5a34, 0x94804e, 0xb8a46c, 0xd8c890];
const FLAGG = [ROD, GUL, BLA, GRON, VIT, [0x5a2a0e, 0x8a4214, 0xc8641c, 0xf08a30, 0xf8b060, 0xffd8a0]];

const SPR = new Map();
function spr(key, w, h, ax, ay, fn) { let s = SPR.get(key); if (!s) { const P = new Pix(w, h, -ax, -ay); fn(P); s = { img: P.flush(), ax, ay }; SPR.set(key, s); } return s; }
const sett = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
const wx = (x) => ((Math.round(x) % RW) + RW) % RW;
const pn = (x, y, s, seed) => vnoiseP(x, y, s, seed, RW);
const hx = (x, y, s) => hash(wx(x), y, s);
// landets gräs (samma ramp och trösklar som js/landet/karta.js grassPx), men med brus som går runt i x
function gras(x, y, bias = 0) {
  const emb = pn(x, y, 3.4, 105) - pn(x + 0.7, y + 1.6, 3.4, 105);
  const n = (pn(x, y, 30, 101) * 0.58 + pn(x, y, 13, 102) * 0.28 + pn(x, y, 6, 103) * 0.14) * 0.6 + pn(x, y, 9, 104) * 0.24 + emb * 0.85 + (hx(x, y, 103) - 0.5) * 0.12 + 0.08 + bias;
  const i = n < 0.3 ? 0 : n < 0.41 ? 1 : n < 0.53 ? 2 : n < 0.65 ? 3 : n < 0.77 ? 4 : 5;
  let c = mul(GR[i], 0.97 + hx(x, y, 106) * 0.05);
  const dry = pn(x, y, 96, 160);
  if (dry > 0.55) c = mix(c, 0x9aa850, (dry - 0.55) * 0.6);
  return c;
}
// ridbanans sand (landets HSAND-ramp): mjuka fläckar och små gropar med ljus kant
function sand(x, y, bias = 0) {
  const emb = pn(x, y, 2.8, 212) - pn(x + 0.7, y + 1.5, 2.8, 212);
  const n = pn(x, y, 34, 210) * 0.5 + pn(x, y, 7, 211) * 0.22 + emb * 0.6 + (hx(x, y, 213) - 0.5) * 0.06 + 0.16 + bias;
  const i = n < 0.3 ? 0 : n < 0.43 ? 1 : n < 0.6 ? 2 : n < 0.74 ? 3 : 4;
  return mul(HSAND[i], 0.97 + hx(x, y, 214) * 0.05);
}
// strån, klöver och blommor på gräset (som landets paintGrassDeko); ok(x, y) = gräs där
function grasDeko(P, y0, y1, ok, seed) {
  const put = (x, y, c) => { if (y >= 0 && y < P.h) P.px(wx(x), y, c); };
  for (let y = y0; y < y1; y++) for (let x = 0; x < RW; x++) {
    if (!ok(x, y) || !ok(x, y - 2)) continue;
    const h = hx(x, y, seed);
    if (h > 0.9) {                                                               // grässtrån med ljus topp
      const lean = hx(x, y, seed + 1) < 0.3 ? -1 : hx(x, y, seed + 1) > 0.7 ? 1 : 0;
      put(x, y, GR[1]); put(x, y - 1, GR[3]);
      if (hx(x, y, seed + 2) > 0.4) put(x + lean, y - 2, GR[hx(x, y, seed + 3) > 0.6 ? 5 : 4]);
    } else if (h < 0.006 && ok(x + 1, y + 1)) {                                    // klöver
      put(x, y, 0x5aa662); put(x + 1, y, 0x4c9658); put(x, y + 1, 0x3e8048); put(x + 1, y + 1, 0x2e6a3a);
      if (hx(x, y, seed + 4) > 0.7) put(x, y - 1, 0xecdcec);
    } else if (h > 0.012 && h < 0.0185 && pn(x, y, 34, seed + 5) > 0.45 && ok(x + 1, y + 1)) {   // blommor i små sjok
      const q = hx(x, y, seed + 6);
      if (q < 0.3) { put(x, y + 1, 0x3e7a34); put(x - 1, y, 0xf6f4ec); put(x, y, 0xf2c830); put(x + 1, y, 0xf6f4ec); put(x, y - 1, 0xf6f4ec); }   // prästkrage
      else if (q < 0.52) { put(x, y, 0xf6d23a); put(x, y + 1, 0xc49a22); }                           // maskros
      else if (q < 0.68) { put(x, y, 0x9a7ae0); put(x, y + 1, 0x6a50b0); }                           // blåklocka
      else if (q < 0.84) { put(x, y, 0xe07aa2); put(x + 1, y, 0xc85a88); }                           // rödklöver
      else put(x, y, 0xfbe45a);                                                                      // smörblomma
    }
  }
}
// en grästuva (mörk fot, ljusare strån)
function tuva(P, x, y, s, big) {
  const put = (xx, yy, c) => { if (yy >= 0 && yy < P.h) P.px(wx(xx), yy, c); };
  put(x, y, WEED[0]); put(x, y - 1, WEED[1]);
  if (hx(x, y, s) > 0.4) put(x - 1, y - 1, WEED[2]);
  if (hx(x, y, s + 1) > 0.5) put(x + 1, y - 2, WEED[2]);
  if (big) { put(x - 1, y - 2, WEED[1]); put(x, y - 3, WEED[3]); put(x + 1, y - 1, WEED[2]); put(x + 2, y - 2, WEED[1]); put(x - 2, y - 1, WEED[2]); }
}

// ---- marken: gräs i landets ramp och den upptrampade sandstigen med kanter där banan går
function malaMark() {
  const H = FH - MY, P = new Pix(RW, H), gy = GY - MY;
  const top = new Int16Array(RW), bot = new Int16Array(RW);
  for (let x = 0; x < RW; x++) {
    const c = gy + 1 + (pn(x, 0, 128, 201) - 0.5) * 3;
    top[x] = Math.round(c - 9 + (pn(x, 1, 9, 202) - 0.5) * 2.6);
    bot[x] = Math.round(c + 10 + (pn(x, 2, 9, 203) - 0.5) * 2.6);
  }
  const stig = (x, y) => { const i = wx(x); return y >= top[i] && y < bot[i]; };
  const gron = (x, y) => { const i = wx(x); return y < top[i] - 1 || y > bot[i]; };
  for (let y = 0; y < H; y++) for (let x = 0; x < RW; x++) {
    if (stig(x, y)) {
      // hundens spår mitt i stigen är hårdare packat (en ton mörkare), kanterna lösare
      let c = sand(x, y, y >= gy - 3 && y <= gy + 1 ? -0.1 : y > bot[x] - 4 ? 0.06 : 0);
      if (y === top[x]) c = mul(c, 0.7);                       // gräskanten skuggar stigen (ljuset uppifrån vänster)
      else if (y === top[x] + 1) c = mul(c, 0.86);
      else if (y === bot[x] - 1) c = mix(c, 0xfff8ec, 0.2);   // ljus kant mot gräset nedanför
      P.px(x, y, c);
    } else {
      let c = gras(x, y + 300, y < 4 ? -0.05 : 0);
      if (y === bot[x]) c = mul(c, 0.8);                       // gräskanten nedanför stigen
      else if (y === top[x] - 1) c = mix(c, GR[5], 0.35);      // gräsets ljusa läpp mot stigen
      P.px(x, y, c);
    }
  }
  grasDeko(P, 3, H, gron, 110);
  // tuvor som hänger in över stigens kanter
  for (let x = 0; x < RW; x++) {
    if (hx(x, 1, 120) > 0.8) { P.px(x, top[x], WEED[2]); P.px(wx(x + 1), top[x], GR[2]); if (hx(x, 2, 120) > 0.5) P.px(x, top[x] + 1, WEED[1]); }
    if (hx(x, 3, 120) > 0.82) { P.px(x, bot[x] - 1, GR[2]); P.px(x, bot[x] - 2, GR[4]); }
  }
  // tassavtryck i hundens spår och småsten i sanden
  for (let x = 0; x < RW; x += 2) if (hx(x, 7, 130) > 0.84) { const y = gy - 1 + ((x >> 1) & 1); P.px(x, y, HSAND[0]); P.px(wx(x + 1), y, HSAND[1]); }
  for (let k = 0; k < 26; k++) {
    const x = (hash(k, 1, 140) * RW) | 0, y = top[x] + 3 + ((hash(k, 2, 140) * (bot[x] - top[x] - 6)) | 0), b = STONE[(hash(k, 3, 140) * STONE.length) | 0];
    P.px(x, y, mix(b, 0xfff8ec, 0.35)); P.px(wx(x + 1), y, b);
    P.px(x, y + 1, mul(P.get(x, y + 1), 0.72)); P.px(wx(x + 1), y + 1, mul(P.get(wx(x + 1), y + 1), 0.72)); P.px(wx(x + 2), y + 1, mul(P.get(wx(x + 2), y + 1), 0.86));
  }
  // grästuvor (större längst fram)
  for (let k = 0; k < 70; k++) {
    const x = (hash(k, 4, 150) * RW) | 0, y = 3 + ((hash(k, 5, 150) * (H - 4)) | 0);
    if (gron(x, y) && gron(x, y - 3) && gron(x - 2, y) && gron(x + 2, y)) tuva(P, x, y, 150 + k, y > 60 || hash(k, 6, 150) > 0.7);
  }
  return P.flush();
}

// ---- parken bakom staketet: gräsbacken, träd och buskar, domartältet, en bänk, publik och flaggspelet
function malaPark() {
  const H = MY + 6 - PY, P = new Pix(RW, H);
  const bk = new Int16Array(RW);
  for (let x = 0; x < RW; x++) bk[x] = Math.round(95 - PY + (pn(x, 0, 96, 301) - 0.5) * 5 + (pn(x, 0, 24, 302) - 0.5) * 2);
  for (let x = 0; x < RW; x++) for (let y = bk[x]; y < H; y++) {
    let c = gras(x, y + 700, -0.05);
    if (y === bk[x]) c = mix(c, 0xc8dcc0, 0.3);               // krönet mot kullarna bakom
    else if (y === bk[x] + 1) c = mix(c, 0xc8dcc0, 0.12);
    P.px(x, y, c);
  }
  grasDeko(P, 0, H, (x, y) => y > bk[wx(x)] + 2, 310);
  const cv = P.flush(), ctx = cv.getContext('2d');
  // sakerna ritas en gång på en bredare duk och läggs sedan ut tre gånger, så att remsan går runt utan skarv
  const M = 120, wide = document.createElement('canvas');
  wide.width = RW + 2 * M; wide.height = H;
  const w = wide.getContext('2d');
  w.imageSmoothingEnabled = false;
  w.translate(M, -PY);                                          // rita i skärmens y
  const items = [];
  const kit = propKit();
  for (const [x, kind, y] of [[36, 'lind', 101], [120, 'gran', 99], [206, 'bjork', 102], [330, 'lonn', 100], [446, 'korsbar', 101], [546, 'gran', 99], [640, 'ek', 102], [724, 'bjork', 100]]) items.push({ fy: y, draw: () => kit.tree(w, kind, x, y) });
  for (const [x, rx, ry, blom] of [[78, 9, 6, 0], [164, 7, 5, 0xf0a0c0], [262, 11, 7, 0], [392, 8, 5, 0xfbe45a], [500, 10, 6, 0], [596, 7, 5, 0], [690, 9, 6, 0xf6f4ec]]) {
    const y = bk[wx(x)] + PY + 6, s = spr(`buske|${rx}|${ry}|${x}`, 2 * rx + 8, 2 * ry + 6, rx + 3, 2 * ry + 1, (Q) => malaBuske(Q, rx, ry, x, blom));
    items.push({ fy: y, draw: () => sett(w, s, x, y) });
  }
  // domartältet med en domare bakom bordet
  items.push({ fy: 109, draw: () => sett(w, spr('talt', 48, 54, 24, 47, malaTalt), 278, 109) });
  const domare = makeLook(((k) => () => hash(k++, 43, 9))(0));
  items.push({ fy: 109.1, draw: () => drawPerson(w, 278, 108, domare, 'down', 0) });
  items.push({ fy: 109.2, draw: () => sett(w, spr('bord', 34, 14, 16, 10, malaBord), 278, 110) });
  items.push({ fy: 110, draw: () => kit.bench(w, 600, 110) });
  // publik som står och tittar (de tre som hejar ritas av scenen)
  [[392, 0], [410, 1], [562, 2], [700, 3], [716, 4]].forEach(([x, i]) => { const L = makeLook(((k) => () => hash(i, k++, 23))(0)); items.push({ fy: 111.5, draw: () => drawPerson(w, x, 112, L, 'down', 0) }); });
  // flaggspelet: vita stänger med linor och vimplar emellan
  const STANG = [], sv = 128;
  for (let k = 0; k < RW / sv; k++) STANG.push(52 + k * sv);
  for (const x of STANG) items.push({ fy: 112, draw: () => sett(w, spr('stang', 10, 60, 3, 54, malaStang), x, 112) });
  for (let k = 0; k < STANG.length; k++) items.push({ fy: 100, draw: () => sett(w, spr(`lina|${k % 3}`, sv + 4, 18, 0, 1, (Q) => malaLina(Q, sv, k % 3)), STANG[k] + 1, 62) });   // bakom publiken
  items.sort((a, b) => a.fy - b.fy).forEach((it) => it.draw());
  for (const o of [-RW, 0, RW]) ctx.drawImage(wide, o - M, 0);
  return cv;
}
// det vita brädstaketet (landets 'vit'-stil): stolpar var 16:e punkt, två breda reglar, slagskugga åt höger
function malaStaket() {
  const H = 26, cv = document.createElement('canvas');
  cv.width = RW; cv.height = H;
  const ctx = cv.getContext('2d'), fot = MY - 2 - SY;
  const bit = (k) => spr(`staket|${k}`, 76, 24, 2, 18, (P) => {
    for (const [ry, rh] of [[-13, 3], [-7, 3]]) brada(P, 1, ry, 66, rh, VIT, k * 7 + ry);
    for (let x = 4; x < 64; x += 7 + Math.floor(hash(x, k, 3) * 5)) P.px(x, -12, VIT[2]);      // spikar och flagad färg
    for (let i = 0; i < 4; i++) {
      const x = i * 16;
      stolpe(P, x, -15, 0, 3, VIT, k * 4 + i);
      P.hl(x - 1, -16, 5, VIT[5]); P.px(x + 3, -16, VIT[3]);
      if (hash(i, k, 11) > 0.5) { P.px(x - 1, 0, 0x4a8a34); P.px(x + 3, 0, 0x2e6a26); if (hash(i, k, 12) > 0.5) P.px(x - 1, -1, 0x5e9a3a); }   // grästuva vid foten
    }
    kontur(P, mix(KONTUR, VIT[0], 0.35), mix(KONTUR, VIT[1], 0.5), 0.55);
    for (let x = 0; x < 66; x++) { skuggpx(P, x + 1, 2, bayer(x, 2) > 0.3 ? 0.2 : 0.1); if (bayer(x, 3) > 0.55) skuggpx(P, x + 2, 3, 0.12); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { skuggpx(P, i * 16 + 3 + j, 1 + (j >> 1), 0.3 - j * 0.03); skuggpx(P, i * 16 + 3 + j, 2 + (j >> 1), 0.2 - j * 0.02); }
  });
  for (const o of [-RW, 0, RW]) for (let k = 0; k < RW / 64; k++) sett(ctx, bit(k % 3), o + k * 64, fot);
  return cv;
}
function malaStang(P) {
  stolpe(P, 0, -50, 0, 2, VIT, 5);
  P.hl(-1, -52, 4, GUL[4]); P.hl(-1, -51, 4, GUL[2]); P.px(-1, -52, GUL[5]);   // knoppen
  P.hl(-1, 0, 4, VIT[2]);
  kontur(P, mix(KONTUR, VIT[0], 0.35), mix(KONTUR, VIT[1], 0.5), 0.5);
  markskugga(P, 2, 1, 4, 1.4, 0.3);
}
// linan hänger i en båge mellan två stänger, vimplarna i sex färger hänger tätt
function malaLina(P, sv, v) {
  const y = (x) => Math.round(Math.sin((x / sv) * Math.PI) * 8);
  for (let x = 0; x < sv; x++) P.px(x, y(x), 0x6a5a4a);
  for (let k = 0, x = 4; x < sv - 4; x += 7, k++) {
    const pal = FLAGG[(k + v * 2) % FLAGG.length], y0 = y(x) + 1;
    for (let j = 0; j < 5; j++) { const hw = 2 - (j >> 1); for (let i = -hw; i <= hw; i++) P.px(x + i, y0 + j, j === 4 ? pal[2] : i === -hw ? pal[5] : i === hw ? pal[2] : pal[4]); }
  }
}
// domartältet: randigt tak med kappa, fyra ben; bordet med vit duk och papper ritas framför domaren
function malaTalt(P) {
  for (const x of [-18, 17]) for (let y = -32; y <= 0; y++) { P.px(x, y, STAL[3]); P.px(x + 1, y, STAL[1]); }
  for (const x of [-14, 13]) for (let y = -30; y <= -6; y++) P.px(x, y, STAL[2]);
  for (let j = 0; j < 7; j++) {                                   // taket: bredare nedåt, ljus vänstersida
    const half = 12 + j * 1.2 | 0;
    for (let x = -half; x <= half; x++) {
      const blue = (((x + 40) / 5) | 0) & 1, pal = blue ? BLA : VIT;
      P.px(x, -42 + j, tone(pal, 0.92 - (x + half) / (2 * half) * 0.4 - j * 0.03, x, j));
    }
  }
  for (let x = -21; x <= 21; x++) {                               // kappan med bågad underkant
    const blue = (((x + 40) / 5) | 0) & 1, pal = blue ? BLA : VIT, d = ((x + 40) % 5);
    for (let y = -35; y <= -33 + (d > 0 && d < 4 ? 1 : 0); y++) P.px(x, y, tone(pal, 0.62 - (y + 35) * 0.1, x, y));
  }
  P.hl(-2, -43, 5, VIT[5]); P.px(0, -44, ROD[3]); P.px(1, -44, ROD[4]); P.px(0, -45, STAL[2]);   // toppen med en liten flagga
  kontur(P, mix(KONTUR, BLA[0], 0.3), mix(KONTUR, BLA[1], 0.5), 0.5);
  markskugga(P, 2, 1, 22, 2.4, 0.26);
}
function malaBord(P) {
  for (let x = -13; x <= 13; x++) { P.px(x, -8, VIT[5]); P.px(x, -7, VIT[4]); for (let y = -6; y <= -2; y++) P.px(x, y, tone(VIT, 0.7 - (x + 13) / 26 * 0.3 - (y + 6) * 0.04, x, y)); }
  for (const x of [-12, 11]) { P.px(x, -1, STAL[1]); P.px(x, 0, STAL[1]); }
  P.hl(-8, -9, 4, 0xfff8ec); P.hl(-3, -9, 3, GUL[4]); P.px(5, -9, ROD[3]); P.px(5, -10, ROD[4]); P.px(9, -9, STAL[2]); P.px(9, -10, STAL[3]);   // protokoll, tidtagarur och muggar
  kontur(P, mix(KONTUR, VIT[0], 0.35), mix(KONTUR, VIT[1], 0.5), 0.5);
}

// ---- hindren (en bild per sort, ankare = hindrets plats på marken)
const SKUGG = 0.3, KONT = mix(KONTUR, 0x4a3a30, 0.3);
function malaHopp(P) {
  for (const s of [-1, 1]) {
    const X = (x) => (s < 0 ? x : -x);                          // höger sida speglas
    stolpe(P, Math.min(X(-7), X(-6)), -17, 0, 2, VIT, 3 + s);
    P.px(X(-7), -17, ROD[4]); P.px(X(-6), -17, ROD[3]); P.px(X(-7), -16, ROD[3]); P.px(X(-6), -16, ROD[2]);
    // vingen: vita spjälor i en ram med röd överram, snett upp mot stolpen
    for (const sx of [-12, -10]) for (let y = -8 - Math.round((sx + 14) * 4 / 6); y <= -1; y++) P.px(X(sx), y, sx === -12 ? VIT[4] : VIT[3]);
    for (let y = -9; y <= 0; y++) P.px(X(-14), y, tone(VIT, 0.75, X(-14), y));
    for (let i = 0; i <= 6; i++) { const x = X(-14 + i), y = -10 - Math.round(i * 4 / 6); P.px(x, y, ROD[4]); P.px(x, y + 1, ROD[2]); }
    for (let x = -13; x <= -8; x++) { P.px(X(x), -5, ROD[3]); P.px(X(x), -4, ROD[1]); }
    P.hl(Math.min(X(-16), X(-10)), 0, 7, VIT[3]); P.hl(Math.min(X(-16), X(-10)), 1, 7, VIT[1]);   // fötterna
    P.hl(Math.min(X(-9), X(-4)), 0, 6, VIT[3]); P.hl(Math.min(X(-9), X(-4)), 1, 6, VIT[1]);
    P.px(X(-5), -9, SVART[3]);                                   // bomhållaren
  }
  kontur(P, KONT, 0x5a4a40, 0.5);
  markskugga(P, 1, 2, 18, 2.4, SKUGG);
}
function malaBom(P) {
  for (let x = -6; x <= 6; x++) { const r = (((x + 6) / 3) | 0) & 1; P.px(x, 0, r ? ROD[4] : VIT[5]); P.px(x, 1, r ? ROD[2] : VIT[3]); }
  kontur(P, mix(KONTUR, ROD[0], 0.4), mix(KONTUR, ROD[1], 0.5), 0.5);
}
function malaDack(P) {
  for (const px of [-10, 9]) { stolpe(P, px, -30, 0, 2, VIT, px + 3); P.hl(px - 2, 0, 6, VIT[3]); P.hl(px - 2, 1, 6, VIT[1]); }
  brada(P, -10, -31, 21, 2, VIT, 4);
  for (const x of [-3, 3]) P.px(x, -29, TRA[2]);                 // repen som håller däcket
  for (const x of [-8, -7, 7, 8]) P.px(x, -20, TRA[x < 0 ? 3 : 2]);
  for (let y = -29; y <= -11; y++) for (let x = -9; x <= 9; x++) {
    const dx = x + 0.5, dy = y + 0.5 + 20, to = Math.hypot(dx / 7.5, dy / 8.6), ti = Math.hypot(dx / 4.2, dy / 5.2);
    if (to >= 1 || ti < 1) continue;
    const seg = Math.floor(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2)) * 10) & 1;
    const v = 0.56 - (dx / 7.5) * 0.24 - (dy / 8.6) * 0.3 + (to > 0.86 ? -0.16 : 0) + (ti < 1.2 ? -0.12 : 0);
    P.px(x, y, tone(seg ? GUL : SVART, v, x, y));
  }
  kontur(P, mix(KONTUR, 0x3a3a40, 0.3), 0x4a4a50, 0.5);
  markskugga(P, 1, 2, 16, 2.4, SKUGG);
}
function malaTunnel(P, L) {
  for (let x = 0; x < L; x++) for (let y = -14; y <= -1; y++) {
    if ((x === 0 || x === L - 1) && y === -14) continue;          // rundade hörn
    let v = 0.94 - ((y + 14) / 13) * 0.66 + (y === -14 ? 0.08 : 0);   // cylinder: ljus ovansida, skuggad undersida
    if (x % 6 === 3) v -= 0.22; else if (x % 6 === 4) v += 0.08;   // ringarna i tyget
    P.px(x, y, tone(BLA, v, x, y));
  }
  for (let y = -11; y <= -2; y++) { P.px(1, y, 0x14182a); P.px(L - 2, y, 0x14182a); P.px(0, y, tone(BLA, 0.75 - (y + 11) * 0.05, 0, y)); P.px(L - 1, y, BLA[1]); }   // öppningarna
  for (const bx of [Math.round(L * 0.2), Math.round(L * 0.66)]) {   // sandsäckarna som håller tunneln på plats
    for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) { const y = -16 + j + (i === 0 || i === 6 ? 1 : 0); P.px(bx + i, y, tone(SACK, 0.88 - j * 0.2 - i * 0.04, bx + i, y)); }
    for (let y = -13; y <= -9; y++) { P.px(bx + 1, y, SACK[2]); P.px(bx + 2, y, SACK[1]); }
    P.px(bx + 3, -15, SACK[1]);
  }
  kontur(P, mix(KONTUR, BLA[0], 0.4), mix(KONTUR, BLA[1], 0.5), 0.55);
  markskugga(P, L / 2 + 2, 2, L / 2 + 6, 2.6, SKUGG);
}
function malaSlalom(P) {
  for (let x = 2; x <= 91; x++) { P.px(x, -1, STAL[3]); P.px(x, 0, STAL[1]); }   // skenan i marken
  for (let i = 0; i < 6; i++) {
    const px = 6 + i * 16, pal = i % 2 ? GUL : VIT;
    stolpe(P, px, -22, -2, 2, pal, px);
    P.px(px, -23, pal[5]); P.px(px + 1, -23, pal[3]);
    P.px(px - 1, -1, STAL[4]); P.px(px + 2, -1, STAL[2]);       // fästet
  }
  kontur(P, mix(KONTUR, STAL[0], 0.35), mix(KONTUR, STAL[1], 0.5), 0.5);
  markskugga(P, 49, 2, 48, 2.2, SKUGG);
}
function malaVipp(P, L, T) {
  const c = L / 2;
  for (let y = -6; y <= 0; y++) { const half = Math.round((y + 6) * 0.5) + 1; for (let x = c - half; x < c + half; x++) P.px(x, y, tone(STAL, 0.86 - ((x - c + half) / (2 * half)) * 0.55, x, y)); }
  P.hl(c - 5, 0, 10, STAL[1]); P.px(c - 5, 0, STAL[3]);
  for (let i = 0; i <= L; i++) {
    const yy = -6 + Math.round(((i - c) / c) * T * -1), zon = i < 10 || i > L - 10, pal = zon ? GUL : GRON, ribba = !zon && i % 5 === 0;
    P.px(i, yy - 2, tone(pal, 0.86 - (ribba ? 0.3 : 0), i, yy - 2));
    P.px(i, yy - 1, tone(pal, 0.42, i, yy - 1));
  }
  kontur(P, mix(KONTUR, STAL[0], 0.35), mix(KONTUR, STAL[1], 0.5), 0.5);
  markskugga(P, c + 2, 2, c + 5, 2.4, SKUGG);
}
function malaMal(P) {
  // målporten: två stänger med en rutig banderoll emellan och en vimpel på varje topp
  for (const x of [-10, 9]) { stolpe(P, x, -32, 0, 2, STAL, x + 9); P.hl(x, -33, 2, GUL[4]); P.px(x + 1, -33, GUL[2]); P.hl(x - 1, 0, 4, STAL[1]); }
  for (let x = -8; x <= 8; x++) for (let y = -30; y <= -25; y++) {
    const r = ((x + 8) >> 1) + ((y + 30) >> 1), v = y === -30 ? 1 : y === -25 ? -1 : 0;
    P.px(x, y, r & 1 ? SVART[1 + (v > 0 ? 2 : v < 0 ? -1 : 1)] : VIT[v > 0 ? 5 : v < 0 ? 2 : 4]);
  }
  for (const [x0, d, pal] of [[-10, -1, ROD], [10, 1, ROD]]) for (let i = 0; i < 6; i++) for (let j = 0; j <= 2 - (i >> 1); j++) {
    P.px(x0 + d * (i + 1), -32 + j + (i >> 1) * 0, pal[j === 0 ? 4 : j === 2 - (i >> 1) ? 2 : 3]);
  }
  kontur(P, KONT, 0x5a4a40, 0.5);
  for (let y = -9; y <= 10; y++) for (let x = -1; x <= 0; x++) if (!P.get(x, y)) P.px(x, y, (x + y) & 1 ? VIT[4] : SVART[2]);   // mållinjen över stigen
  markskugga(P, 1, 2, 14, 2.2, SKUGG);
}
function malaNr(P, w) {
  for (let y = 0; y < 9; y++) for (let x = 0; x < w; x++) if (!((x === 0 || x === w - 1) && (y === 0 || y === 8))) P.px(x, y, y === 0 ? VIT[5] : y > 6 ? VIT[3] : VIT[4]);
  kontur(P, mix(KONTUR, VIT[0], 0.35), mix(KONTUR, VIT[1], 0.5), 0.5);
}

let BG = null;
function paintBg() {
  BG = { sky: skyCanvas(FW, false, false), park: malaPark(), mark: malaMark(), staket: malaStaket() };
  return BG;
}

export function makeAgility(A, { petId, onDone } = {}) {
  if (!BG) paintBg();
  const S = petStore(), pet = S.petById(petId) || { id: 'hund', species: 'hund', breed: 'collie', stage: 'vuxen' };
  const agil = Math.max(0, Math.min(20, pet.agil | 0)), FART = 82 + agil * 1.5;
  const hinder = [];
  let x = 280;
  for (let i = 0; i < BANA.length; i++) {
    const typ = BANA[i], len = typ === 'slalom' ? 90 : typ === 'vipp' ? 60 : typ === 'tunnel' ? 40 : 0;
    hinder.push({ typ, x, len, h: typ === 'dack' ? 14 : 10, nr: i + 1, klar: false, fel: false, fall: 0, tryck: 0 });
    x += len + 120 + ((i * 31) % 40);
  }
  const mal = x + 20;
  const st = { fel: 0, tid: 0 };
  let t = 0, dist = 0, hoppT = -1, hojd = 0, start = 2.4, slut = false, slutT = 0, reported = false, puff = null, vippStopp = 0;
  const publik = Array.from({ length: 3 }, (_, i) => makeLook(() => hash(i, 11, 7)));
  const pop = (txt, c) => { puff = { txt, c, t: 0 }; };
  const inne = (typ) => hinder.find((h) => h.typ === typ && dist >= h.x && dist < h.x + h.len);
  function tryck() {
    if (start > 0 || slut) return;
    const sl = inne('slalom');
    if (sl) { sl.tryck++; play('click'); return; }                 // slalom: varje tryck = snabbare vävning
    const vp = inne('vipp');
    if (vp && !vp.fel) { vp.fel = true; st.fel += 5; pop($t('HOPPADE AV! +5'), '#ff6a5a'); play('fel'); return; }
    if (hoppT >= 0) return;
    hoppT = 0; play('slide');
  }
  return {
    update(dt) {
      dt = Math.min(0.1, Math.max(0, dt));
      t += dt;
      if (puff) { puff.t += dt; if (puff.t > 1.1) puff = null; }
      for (const h of hinder) if (h.fel && h.fall < 1) h.fall = Math.min(1, h.fall + dt * 3);
      if (start > 0) { start -= dt; if (start <= 0) play('fanfare'); return; }
      if (slut) { slutT += dt; if (slutT > 1.4 && !reported) { reported = true; pet.agil = Math.min(20, (pet.agil | 0) + 1); S.save(); onDone?.({ fel: st.fel, tid: Math.round(st.tid * 10) / 10 }); } return; }
      st.tid += dt;
      // farten: slalom går långsamt om man inte trycker, vippbrädan stannar en stund
      const sl = inne('slalom'), vp = inne('vipp');
      let f = FART;
      if (sl) f = 26 + Math.min(1, sl.tryck / ((dist - sl.x) / 10 + 1)) * 70;
      if (vp) { const u = (dist - vp.x) / vp.len; if (u > 0.45 && vippStopp < 0.9) { vippStopp += dt; f = 0; } else f = FART * 0.6; } else vippStopp = 0;
      dist += f * dt;
      if (hoppT >= 0) { hoppT += dt; hojd = Math.max(0, V * hoppT - G * hoppT * hoppT / 2); if (hoppT > 2 * V / G) { hoppT = -1; hojd = 0; } }
      for (const h of hinder) {
        if (h.klar) continue;
        if ((h.typ === 'hopp' || h.typ === 'dack') && dist >= h.x) {
          h.klar = true;
          if (hojd < h.h - 2) { h.fel = true; st.fel += 5; pop($t('RIV! +5'), '#ff6a5a'); play('fel'); }
          else { pop(hojd - h.h > 5 ? $t('PERFEKT!') : $t('BRA!'), '#7ee07e'); play('ok'); }
        } else if (h.typ === 'tunnel' && dist >= h.x) {
          h.klar = true;
          if (hojd > 3) { h.fel = true; st.fel += 5; pop($t('MISSADE TUNNELN! +5'), '#ff6a5a'); play('fel'); }
          else pop($t('GENOM TUNNELN!'), '#7ee07e');
        } else if ((h.typ === 'slalom' || h.typ === 'vipp') && dist >= h.x + h.len) {
          h.klar = true;
          if (!h.fel) { pop(h.typ === 'slalom' ? $t('SNABB SLALOM!') : $t('SNYGGT VÄNTAT!'), '#7ee07e'); play('ok'); }
        }
      }
      if (dist >= mal) { slut = true; play('coin'); }
    },
    down() { tryck(); },
    key(k) { if (k === ' ' || k === 'Enter' || k === 'ArrowUp') tryck(); },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
      ctx.imageSmoothingEnabled = false;
      // himlen, landets kullar, parken (halv fart, som publiken) och marken (hundens fart)
      const lag = (img, k, y) => { const w = img.width, off = -(Math.round(dist * k) % w); for (let x = off; x < FW; x += w) ctx.drawImage(img, x, y); };
      ctx.drawImage(BG.sky, 0, 0);
      lag(hillsCanvas(0, false), 0.08, 34); lag(hillsCanvas(1, false), 0.18, 48);
      lag(BG.park, 0.5, PY); lag(BG.mark, 1, MY);
      // publiken står bakom staketet
      publik.forEach((L, i) => drawPerson(ctx, 280 + i * 24 - ((dist * 0.5) % 40), 112, L, 'down', Math.floor(t * 3 + i) % 2 ? 10 : 0));
      lag(BG.staket, 0.5, SY);
      for (const h of hinder) {
        const sx = Math.round(DX + h.x - dist);
        if (sx + h.len < -40 || sx > FW + 40) continue;
        if (h.typ === 'hopp') {
          const top = GY - h.h, fall = h.fel ? h.fall : 0, yy = Math.round(top + (GY - 2 - top) * fall);
          sett(ctx, spr('hopp', 40, 26, 20, 21, malaHopp), sx, GY);
          sett(ctx, spr('bom', 17, 4, 7, 1, malaBom), sx, yy);
        } else if (h.typ === 'dack') {
          sett(ctx, spr('dack', 40, 40, 20, 34, malaDack), sx, GY);
        } else if (h.typ === 'tunnel') {
          sett(ctx, spr(`tunnel|${h.len}`, h.len + 16, 24, 4, 19, (P) => malaTunnel(P, h.len)), sx, GY);
        } else if (h.typ === 'slalom') {
          sett(ctx, spr('slalom', 104, 32, 4, 27, malaSlalom), sx, GY);
        } else if (h.typ === 'vipp') {
          const u = Math.max(0, Math.min(1, (dist - h.x) / h.len)), tilt = u > 0.5 ? 6 : u > 0.45 ? Math.round((1 - Math.max(0, 0.9 - vippStopp) / 0.9) * 6) : -6;
          sett(ctx, spr(`vipp|${h.len}|${tilt}`, h.len + 16, 26, 6, 21, (P) => malaVipp(P, h.len, tilt)), sx, GY);
        }
        const nr = String(h.nr), nw = textW(SMALL, nr) + 4;
        sett(ctx, spr(`nr|${nw}`, nw + 2, 11, 1, 1, (P) => malaNr(P, nw)), sx - 4, GY - 46);
        ctxText(ctx, SMALL, nr, sx - 2, GY - 44, '#1e1a24');
      }
      const mx = Math.round(DX + mal - dist);
      if (mx < FW + 30) { sett(ctx, spr('mal', 36, 48, 18, 35, malaMal), mx, GY); ctxText(ctx, SMALL, $t('MÅL'), mx - 6, GY - 36, '#1e1a24'); }
      // hunden: på vippbrädan och i tunneln syns den (i tunneln bara svagt)
      const iTunnel = hinder.some((h) => h.typ === 'tunnel' && dist > h.x + 4 && dist < h.x + h.len - 4 && hojd < 3);
      const vp = inne('vipp'), lyft = vp ? Math.round(Math.max(0, 6 - Math.abs((dist - vp.x) - vp.len / 2) / (vp.len / 12))) : 0;
      const anim = start > 0 ? 'idle' : slut ? 'happy' : (vp && vippStopp > 0 && vippStopp < 0.9) ? 'idle' : 'run';
      ctx.globalAlpha = iTunnel ? 0.25 : 1;
      drawPet(ctx, DX, GY - Math.round(hojd) - lyft, pet, anim, t, 'right');
      ctx.globalAlpha = 1;
      // föraren springer bredvid (figuren)
      drawPerson(ctx, DX - 26, GY + 14, A.avatar?.look || {}, 'right', start > 0 || slut ? 0 : [1, 3, 2, 3][Math.floor(t * 9) % 4]);
      if (puff) { const w = textW(BIG, puff.txt) + 10, y = 64 - Math.round(puff.t * 10); ctx.globalAlpha = Math.max(0, 1 - puff.t / 1.1); ctx.fillStyle = 'rgba(20,18,26,.85)'; ctx.fillRect(DX - w / 2 | 0, y, w, 13); ctxText(ctx, BIG, puff.txt, (DX - w / 2 | 0) + 5, y + 3, puff.c); ctx.globalAlpha = 1; }
      // tips vid slalom och vippbräda
      const tip = inne('slalom') ? $t('TRYCK SNABBT!') : inne('vipp') ? $t('VÄNTA …') : '';
      if (tip) { const w = textW(BIG, tip) + 10; ctx.fillStyle = 'rgba(20,18,26,.85)'; ctx.fillRect(FW / 2 - w / 2 | 0, 90, w, 13); ctxText(ctx, BIG, tip, (FW / 2 - w / 2 | 0) + 5, 93, '#ffd23f'); }
      ctx.fillStyle = 'rgba(23,21,26,0.85)'; ctx.fillRect(0, 0, FW, 18);
      ctxText(ctx, BIG, `${$t('AGILITY')} - ${String(pet.name || '').toUpperCase()}`, 4, 5, '#f4f1ea');
      const s = $t`TID ${st.tid.toFixed(1).replace('.', ',')}  FEL ${st.fel}`;
      ctxText(ctx, BIG, s, FW - textW(BIG, s) - 6, 5, st.fel ? '#ff9a7a' : '#7ee07e');
      if (start > 0) {
        const n = Math.ceil(start - 0.6), txt = n > 0 ? String(n) : $t('KÖR!'), w = textW(BIG, txt, 3);
        ctx.fillStyle = 'rgba(20,18,26,.8)'; ctx.fillRect((FW - w) / 2 - 10 | 0, 56, w + 20, 34); ctxText(ctx, BIG, txt, (FW - w) / 2 | 0, 62, '#ffd23f', 3);
        const tp = $t('HOPPA ÖVER HINDREN - INTE ÖVER TUNNELN!'), tw = textW(SMALL, tp) + 10;
        ctx.fillRect((FW - tw) / 2 | 0, 96, tw, 11); ctxText(ctx, SMALL, tp, (FW - tw) / 2 + 5 | 0, 99, '#f4f1ea');
      }
      if (slut) { const txt = st.fel ? $t`${st.fel} FEL` : $t('FELFRITT!'), w = textW(BIG, txt, 3); ctx.fillStyle = 'rgba(20,18,26,.85)'; ctx.fillRect((FW - w) / 2 - 10 | 0, 56, w + 20, 34); ctxText(ctx, BIG, txt, (FW - w) / 2 | 0, 62, st.fel ? '#ff9a7a' : '#7ee07e', 3); }
    },
    exit() {},
    _debug: {
      st: () => ({ ...st, dist: Math.round(dist), start, slut }),
      nasta: () => { const h = hinder.find((q) => !q.klar); return h ? { typ: h.typ, rel: h.x - dist, len: h.len } : null; },
      tryck: () => tryck(),
      skipStart: () => { start = 0.01; },
      fart: () => FART,
    },
  };
}

// ---------------------------------------------------------------- tävlingen (agilitycupen i hundparken)
// De andra hundarna i cupen (samma för alla en viss dag): fel och tid mot ens eget lopp.
const CUPHUNDAR = [['Rex', 'schafer'], ['Bella', 'golden'], ['Flash', 'collie'], ['Kaxe', 'jack'], ['Majken', 'corgi']];
export function agilityPlacering(day, fel, tid) {
  const andra = CUPHUNDAR.map(([namn], i) => ({ namn, fel: hash(i, day, 15) < 0.4 ? 5 : 0, tid: 24 + Math.round(hash(i, day, 16) * 80) / 10 }));
  const alla = [...andra, { namn: $t('Du'), fel, tid, du: true }].sort((a, b) => a.fel - b.fel || a.tid - b.tid);
  return { plats: alla.findIndex((x) => x.du) + 1, alla };
}
