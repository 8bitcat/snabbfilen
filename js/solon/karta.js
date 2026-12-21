// ⛴️ SOLÖN – kartan, marken och byggnaderna ("bygg allting inklusive stadsdelarna" 2026-10-12: färja, strand, fiske,
// båt, sommarstuga). Ön ligger ute i havet; färjan går från bryggan vid Sjöboden i Linnéstaden (js/city/pir.js).
// Ett pixelkorn, ljuset uppifrån vänster, samma ramper som nya Landet (js/solon/mark-kit.js).
//
// Från norr (överst) till söder: HIMLEN med fastlandet långt borta (Pixelstadens siluett vid horisonten) → HAVET med
// vågor och FÄRJELÄGET (en träbrygga ut i vattnet där färjan ligger förtöjd) → det GRUNDA vattnet där man kan vada och
// bada → strandkanten med skum → SANDSTRANDEN (parasoller, handdukar, sandslott, livräddartornet, beachvolleynätet och
// SOLÖ-KIOSKEN) → DYNERNA med strandråg och två spänger → ängen med tre SOMMARSTUGOR (röd, gul, blå) och grusvägen
// framför dem. Längst i öster: KLIPPORNA ut i vattnet med FYREN och en fiskare.
//
// Scenen (js/scenes/solon.js) ritar: himlen (skyCanvas) → marken (paintGround, en gång; genomskinlig ovanför
// horisonten) → byggnader, parasoller och folk y-sorterade → kvällsljuset och fyrens sken.
import { Pix, SMALL, BIG, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { use, put, shade, cn, vnoise, pick, clamp01, smooth, band, GR, STONE, BSAND, VSAND, PLANKA, grassPx, sandIdx, gravel, stone, tuft, strandrag, snacka } from './mark-kit.js';
import { $t } from '../core/i18n.js';

export const TW = 1440, TH = 440;
export const S = {
  HORISONT: 24,           // ovanför: himmel (genomskinligt i marken)
  HAV: 40,                // fjärran hav 24–40, havet 40–112
  GRUNT: [112, 138],      // det grunda vattnet – man kan vada ut och bada
  KANT: [138, 150],       // våt sand och skum
  STRAND: [150, 300],     // sandstranden
  DYN: [300, 332],        // dynerna med strandråg
  BASE: 380,              // sommarstugornas fasader står här (ängen 332–380 bakom dem)
  VAG: [380, 432],        // grusvägen och ängen framför stugorna
  TOP: 113, BOTTOM: 432,
};
export const BRYGGA = { x0: 70, x1: 100, y0: 46, y1: 150 };        // färjeläget (träbrygga ut i havet)
export const FARJA = { x: 104, y: 52, w: 100, h: 42 };              // färjan förtöjd öster om bryggans yttersta del
export const KLIPPOR = { x0: 1236, y0: 26, y1: 304 };               // klipporna i öster (fyren och fiskaren)
export const FYR = { x: 1372, y: 150 };                             // fyrens fot (mitten)
export const FISKARE = { x: 1268, y: 132 };
export const KIOSK = { x: 470, y: 298, w: 72 };                     // Solö-kiosken (fasaden står på y, längst bak på stranden)
export const TORN = { x: 830, y: 214 };                             // livräddartornet (fötterna)
export const NAT = { x0: 1030, x1: 1112, y: 252 };                  // beachvolleynätet
export const SLOTT = { x: 646, y: 246 };                            // sandslottet
export const STUGOR = [
  { id: 'rod', x: 600, w: 112, h: 54, vagg: 0xa8382a, dorr: 0x5a2a1e, namn: $t('RÖDA STUGAN') },
  { id: 'gul', x: 770, w: 104, h: 50, vagg: 0xe8c060, dorr: 0x3a6aa8, namn: $t('GULA STUGAN') },
  { id: 'bla', x: 932, w: 108, h: 52, vagg: 0x8ab8d8, dorr: 0xa8382a, namn: $t('BLÅA STUGAN') },
];
export const SPANG = [[300, 326], [1184, 1210]];                    // spängerna över dynerna (x0, x1)
export const PARASOLLER = [
  { x: 214, y: 210, f: [0xe04848, 0xf4f1ea] }, { x: 330, y: 244, f: [0x3a7bd5, 0xf4f1ea] }, { x: 560, y: 196, f: [0xf0b429, 0xe04848] },
  { x: 726, y: 268, f: [0x46a35a, 0xf4f1ea] }, { x: 952, y: 204, f: [0xd060a0, 0xf4f1ea] }, { x: 1176, y: 236, f: [0x3a7bd5, 0xf0b429] },
];
export const HANDDUKAR = [
  { x: 226, y: 222, f: [0xe04848, 0xf4f1ea] }, { x: 344, y: 256, f: [0x3a9ad5, 0xf0e070] }, { x: 572, y: 208, f: [0xf0a030, 0xf4f1ea] },
  { x: 740, y: 280, f: [0x9a6ad8, 0xf4f1ea] }, { x: 966, y: 216, f: [0x46a35a, 0xf0e070] }, { x: 1150, y: 262, f: [0xe04848, 0x3a7bd5] },
  { x: 430, y: 180, f: [0xf0e070, 0x46a35a] },
];
export const SKYLT = { x: 128, y: 166 };                            // ortsskylten SOLÖN vid bryggans fot
export const BANKAR = [{ x: 520, y: 412 }, { x: 1100, y: 412 }];


// klippornas form: vänsterkanten för varje rad (ojämn, rundad)
export const klippKant = (y) => KLIPPOR.x0 + 30 - Math.round(Math.sin(y / 23) * 14 + Math.sin(y / 7) * 4) + (y < 90 ? Math.round((90 - y) * 0.6) : 0) + (y > 250 ? Math.round((y - 250) * 1.1) : 0);

// ---------- hindren (rektanglar [x0, y0, x1, y1]) ----------
export function hinder() {
  const o = [];
  o.push([0, 0, BRYGGA.x0, S.GRUNT[0]], [BRYGGA.x1, 0, TW, S.GRUNT[0]]);            // havet (bryggan går att gå på)
  for (let y = KLIPPOR.y0; y < KLIPPOR.y1; y += 4) o.push([klippKant(y), y, TW, y + 4]);   // klipporna
  o.push([KIOSK.x, KIOSK.y - 26, KIOSK.x + KIOSK.w, KIOSK.y - 1]);
  o.push([TORN.x - 11, TORN.y - 4, TORN.x + 12, TORN.y + 1]);
  o.push([NAT.x0 - 2, NAT.y - 3, NAT.x0 + 2, NAT.y + 1], [NAT.x1 - 2, NAT.y - 3, NAT.x1 + 2, NAT.y + 1]);
  o.push([SLOTT.x - 10, SLOTT.y - 5, SLOTT.x + 11, SLOTT.y + 1]);
  for (const st of STUGOR) o.push([st.x, S.BASE - 40, st.x + st.w, S.BASE - 1]);
  for (const p of PARASOLLER) o.push([p.x - 1, p.y - 2, p.x + 2, p.y + 1]);
  for (const b of BANKAR) o.push([b.x - 15, b.y - 4, b.x + 16, b.y + 1]);
  o.push([SKYLT.x - 2, SKYLT.y - 2, SKYLT.x + 3, SKYLT.y + 1]);
  return o;
}

// ---------- marken (en gång) ----------
// Ritad som nya Landet (v0.196.0): varje material har en ramp med platta toner (js/solon/mark-kit.js), ljuset uppifrån
// vänster, kanter där materialen möts (vattenlinjen med skum och mörk våt sand, klippornas tångbälte, gräset som står
// högre än sanden och gruset) och markskugga under allt som står på marken (bryggan, spängerna, stugorna, kiosken).
const HAV_R = [0x1d527c, 0x24638f, 0x2d76a4, 0x3a8cb8, 0x52a4cc, 0x7cc0de, 0xc8eaf6];   // havet, mörk → ljus
const DIS = [0x8ec2dc, 0xa4cfe4, 0xbadcec, 0xd0e8f2];                                    // disigt hav vid horisonten
const TURK = [0x2c86a2, 0x3a9cb6, 0x50b2c4, 0x6cc4cc, 0x90d6d2, 0xbae8da, 0xeefaf4];     // det grunda vattnet
const GRAN = [0x45454f, 0x5a5a65, 0x70707b, 0x888892, 0xa2a2aa, 0xc0c0c6];               // klippornas granit
const TANG = [0x2a3a1a, 0x3e5224, 0x56702e, 0x74883c];                                    // tång och blåstång
const LAV = [0x8a7a3a, 0xb09a48, 0xccb660];                                               // gula lavar
const GRUS = 0xc2b494;
const [SEA, SHL, WET, SND, GRS, VAG, KLP] = [1, 2, 3, 4, 5, 6, 7];
// kanterna (en rad per x): vattenlinjen, den våta sandens slut, gräsets början, grusvägen
const vattenlinje = (x) => S.GRUNT[1] + Math.round(Math.sin(x / 37) * 1.2 + Math.sin(x / 11 + 2) * 0.7);
const grundKant = (x) => S.GRUNT[0] + Math.round((vnoise(x, 0, 34, 51) - 0.5) * 8 + Math.sin(x / 9) * 0.8);
const vatKant = (x) => S.KANT[1] - 1 + Math.round(Math.sin(x / 29 + 1) * 2 + (vnoise(x, 0, 12, 52) - 0.5) * 3);
const grasKant = (x) => S.DYN[1] - 2 + Math.round((vnoise(x, 0, 22, 53) - 0.5) * 12 + (vnoise(x, 0, 6, 54) - 0.5) * 4);
const vagKant = (x, n) => S.VAG[0] + (n ? 29 : 10) + Math.round((vnoise(x, n, 26, 55) - 0.5) * 2.4);
// gångstigarna över stranden (fotspår, ingen vindvåg): bryggan → spängerna och kiosken
const SKIVA = []; for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) { const d = Math.round(Math.hypot(dx, dy)); if (d <= 8) SKIVA.push(dx, dy, d); }   // avstånden runt en punkt
const STIGAR = [[86, 152, 313, 292], [96, 156, 506, 304], [506, 304, 760, 230], [760, 230, 1197, 292], [313, 292, 506, 304]];
const nnA = cn(3, 41), nnB = cn(6, 42), ruA = cn(60, 43), duA = cn(26, 44), duB = cn(11, 45), klL = cn(5, 49), toA = cn(18, 50);

export function paintGround() {
  const P = new Pix(TW, TH);
  use(P);
  // fastlandet långt borta: Pixelstadens siluett vid horisonten (hus, höghus, kyrktornet, bron) i två platta toner
  for (let x = 260; x < 1120; x++) {
    const hus = Math.floor(x / 9), h = 3 + Math.floor(hash(hus, 1, 31) * 9) + (hash(hus, 2, 31) > 0.86 ? 8 : 0) + (x > 640 && x < 652 ? 12 : 0);
    const c = hash(hus, 3, 31) > 0.5 ? 0x8098b8 : 0x8aa2c0;
    for (let y = S.HORISONT - h; y < S.HORISONT; y++) P.px(x, y, (x % 9 === 0) ? 0x7088a8 : y === S.HORISONT - h ? 0x9cb0cc : c);
    if (x % 3 === 1 && h > 6 && hash(x, 7, 31) > 0.6) P.px(x, S.HORISONT - 3 - Math.floor(hash(x, 8, 31) * (h - 4)), 0xa8bcd4);
  }
  for (let x = 860; x < 980; x++) { P.px(x, S.HORISONT - 6 - Math.round(Math.sin((x - 860) / 120 * Math.PI) * 5), 0x7088a8); if (x % 12 === 0) for (let y = S.HORISONT - 10; y < S.HORISONT; y++) P.px(x, y, 0x7088a8); }   // hängbron

  // ---- materialkartan
  const M = new Uint8Array(TW * TH);
  const YW = new Int16Array(TW), YG = new Int16Array(TW), YD = new Int16Array(TW), YS = new Int16Array(TW), R0 = new Int16Array(TW), R1 = new Int16Array(TW);
  for (let x = 0; x < TW; x++) { YW[x] = vattenlinje(x); YG[x] = grasKant(x); YD[x] = vatKant(x); YS[x] = grundKant(x); R0[x] = vagKant(x, 0); R1[x] = vagKant(x, 1); }
  for (let y = S.HORISONT; y < TH; y++) {
    const kk = y >= KLIPPOR.y0 && y < KLIPPOR.y1 ? klippKant(y) : TW;
    for (let x = 0; x < TW; x++) {
      let m;
      if (x >= kk) m = KLP;
      else if (y < YW[x]) m = y < YS[x] ? SEA : SHL;
      else if (y < YD[x]) m = WET;
      else if (y < YG[x]) m = (y > YG[x] - 12 && vnoise(x, y, 9, 56) > 0.64 + (YG[x] - y) * 0.035) ? GRS : SND;   // gräsöar som kryper ut i sanden
      else if (y >= R0[x] && y <= R1[x]) m = VAG;
      else m = GRS;
      M[y * TW + x] = m;
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= TW || y >= TH ? 0 : M[y * TW + x]);
  // avstånd till närmaste gångstig (fotspåren och den nötta sanden)
  const SD = new Uint8Array(TW * TH).fill(99);
  for (const [ax, ay, bx, by] of STIGAR) {
    const len = Math.hypot(bx - ax, by - ay);
    for (let s = 0; s <= len; s += 3) { const cx = Math.round(ax + (bx - ax) * s / len), cy = Math.round(ay + (by - ay) * s / len); for (let k = 0; k < SKIVA.length; k += 3) { const x = cx + SKIVA[k], y = cy + SKIVA[k + 1], i = y * TW + x; if (SKIVA[k + 2] < SD[i]) SD[i] = SKIVA[k + 2]; } }
  }
  const stigD = (x, y) => SD[y * TW + x];

  // ---- havet: platta band, disigt vid horisonten, avlånga krusningar med en mörk skuggrad under varje kam
  // krusningarna räknas en gång per punkt (rad för rad); raden ovanför ger skuggan under kammen
  const KY0 = S.HAV - 1, KR = new Float32Array((S.GRUNT[1] + 4 - KY0) * TW);
  for (let y = KY0; y < S.GRUNT[1] + 4; y++) { const k = 0.22 + clamp01((y - S.HAV) / (S.GRUNT[0] - S.HAV)) * 0.18, o = (y - KY0) * TW; for (let x = 0; x < TW; x++) KR[o + x] = nnA(x * k, y * 1.5) * 0.65 + nnB(x * k * 0.4, y) * 0.35; }
  const krus = (x, y) => KR[(y - KY0) * TW + x];
  for (let y = S.HORISONT; y < S.GRUNT[1] + 3; y++) {
    const u = clamp01((y - S.HAV) / (S.GRUNT[0] - S.HAV));
    for (let x = 0; x < TW; x++) {
      const m = M[y * TW + x];
      if (m !== SEA && m !== SHL) continue;
      let c;
      if (y < S.HAV) {                                                                     // disigt långt bort
        const i = band((S.HAV - y) / (S.HAV - S.HORISONT) * 3.4, x, y);
        c = DIS[Math.min(3, i)];
        if (hash(x >> 3, y, 57) > 0.9 && y > S.HORISONT + 3) c = DIS[Math.min(3, i + 1)];   // ljusa strimmor
      } else if (m === SEA) {
        let i = band(1.6 + u * 2.2, x, y);
        const r = krus(x, y), r1 = krus(x, y - 1);
        if (r > 0.7) i += r > 0.8 && hash(x, y, 58) > 0.55 ? 3 : 2;                         // vågkammen
        else if (r1 > 0.7) i -= 1;                                                          // skuggan under kammen
        else if (r < 0.26) i -= 1;
        c = HAV_R[Math.max(0, Math.min(6, i))];
      } else {                                                                              // det grunda: sandbotten skymtar
        const v = clamp01((y - YS[x]) / Math.max(4, YW[x] - YS[x]));
        let i = band(0.6 + v * 3.2, x, y);
        if (v > 0.25 && (y + Math.round(Math.sin(x / 17) * 2 + Math.sin(x / 5.3) * 0.6)) % 5 === 0) i += 1;   // sandribbor på botten
        const r = krus(x, y), r1 = krus(x, y - 1);
        if (r > 0.72) i += 2; else if (r1 > 0.72) i -= 1;
        if (YW[x] - y <= 2) i = Math.max(i, 5);                                              // ljust grunt närmast stranden
        if (YW[x] - y === 1) i = hash(x, y, 59) > 0.35 || vnoise(x, 0, 5, 60) > 0.55 ? 6 : 5; // skumkanten
        c = TURK[Math.max(0, Math.min(6, i))];
        if (y < YS[x] + 2) c = TURK[Math.max(0, Math.min(i, 1))];                                     // kanten där det blir djupt
      }
      put(x, y, c);
    }
  }
  // ---- våt sand: mörk rand vid vattnet, glans av himlen, sedan ljusare mot den torra sanden
  for (let x = 0; x < TW; x++) for (let y = YW[x]; y < YD[x]; y++) {
    if (M[y * TW + x] !== WET) continue;
    const v = (y - YW[x]) / Math.max(1, YD[x] - YW[x]);
    let i = y === YW[x] ? 0 : band(0.6 + v * 2.6, x, y);
    let c = VSAND[Math.min(3, i)];
    if (v < 0.45 && hash(x, y, 61) > 0.93 && vnoise(x, y, 8, 62) > 0.45) c = 0xc4dce0;        // himlen speglas i den blöta sanden
    else if (hash(x, y, 63) > 0.985) c = VSAND[0];                                           // små hål efter sandmaskar
    put(x, y, c);
  }
  // dynernas höjd (en gång per punkt; ljuset räknas ur grannarna)
  const DY0 = S.DYN[0] - 32, DY1 = S.DYN[1] + 16, DH = new Float32Array((DY1 - DY0) * TW);
  const VV = new Float32Array(TW); for (let x = 0; x < TW; x++) VV[x] = Math.sin(x / 23) * 3 + Math.sin(x / 9) * 1.1;   // vindvågornas slingor
  for (let y = DY0; y < DY1; y++) for (let x = 0; x < TW; x++) DH[(y - DY0) * TW + x] = duA(x, y) * 0.7 + duB(x, y) * 0.3;
  // ---- torr sand: ramp, vindvågor i fläckar, sanddyner med ljus ovansida och skugga nedåt höger
  for (let y = S.KANT[0]; y < TH; y++) for (let x = 0; x < TW; x++) {
    if (M[y * TW + x] !== SND) continue;
    let i = sandIdx(x, y, 0.1, 0.3);
    const sd = stigD(x, y), dyn = y < S.DYN[0] - 30 ? 0 : smooth(S.DYN[0] - 30, S.DYN[0] + 10, y);
    if (dyn > 0 && x > 0 && x < TW - 1 && y > DY0 && y < DY1 - 1) {                                                                           // dynerna: kullar
      const l = (DH[(y - DY0) * TW + x - 1] - DH[(y - DY0) * TW + x + 1]) * 7 + (DH[(y - DY0 - 1) * TW + x] - DH[(y - DY0 + 1) * TW + x]) * 9;
      i += Math.round(Math.max(-1, Math.min(1, l * dyn * 2.2)));
    } else if (sd > 7 && y > YD[x] + 5 && ruA(x, y) > 0.44) {                                // vindvågor
      const ph = ((y + VV[x]) % 6 + 6) % 6;
      if (ph < 1) i += 1; else if (ph < 2) i -= 1;
    }
    if (sd < 5) i = Math.min(i, 2);                                                          // nött där folk går
    put(x, y, BSAND[Math.max(0, Math.min(4, i))]);
  }
  // fotspår längs stigarna: små gropar, skugga i överkanten och ljus nederkant
  for (const [ax, ay, bx, by] of STIGAR) {
    const len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len;
    for (let s = 4, k = 0; s < len - 4; s += 7, k++) {
      if (hash(k, ax, 64) < 0.15) continue;
      const side = k & 1 ? 2.2 : -2.2, fx = Math.round(ax + (bx - ax) * s / len + nx * side), fy = Math.round(ay + (by - ay) * s / len + ny * side);
      if (at(fx, fy) !== SND || at(fx + 1, fy + 2) !== SND) continue;
      put(fx, fy, BSAND[0]); put(fx + 1, fy, BSAND[1]); put(fx, fy + 1, BSAND[1]); put(fx + 1, fy + 1, BSAND[2]); put(fx, fy + 2, BSAND[4]); put(fx + 1, fy + 2, BSAND[3]);
    }
  }
  // tånglinjen (där högvattnet slutade): tång, drivved, snäckor och musslor
  for (let x = 2; x < TW - 2; x++) {
    const y = YD[x] + 3 + Math.round(Math.sin(x / 50) * 2);
    if (at(x, y) !== SND || toA(x, 0) < 0.55) continue;
    if (hash(x, 1, 65) > 0.45) { put(x, y, TANG[1 + ((hash(x, 2, 65) * 2) | 0)]); if (hash(x, 3, 65) > 0.6) put(x, y - 1, TANG[3]); if (hash(x, 4, 65) > 0.5) shade(x, y + 1, 0.86); }
  }
  for (const [dx, dy, w] of [[384, 0, 16], [902, 1, 12], [1110, -1, 10]]) {                // drivved, gråblekt
    const y = YD[dx] + 5 + dy;
    for (let i = 0; i < w; i++) { const t = i / w, o = Math.round(Math.sin(t * 3) * 0.6); put(dx + i, y + o, 0xd8d0c0); put(dx + i, y + 1 + o, 0xb0a48c); put(dx + i, y + 2 + o, 0x8a7c66); shade(dx + i + 1, y + 3 + o, 0.78); }
    put(dx - 1, y + 1, 0x8a7c66); put(dx + w, y + 1, 0xb0a48c); put(dx + 4, y - 1 + Math.round(Math.sin(4 / w * 3) * 0.6), 0x8a7c66); put(dx + 3, y - 2, 0x8a7c66);
  }
  for (let k = 0; k < 240; k++) {
    const x = Math.floor(hash(k, 1, 35) * TW), near = hash(k, 4, 35) < 0.55;
    const y = near ? YD[x] + 2 + Math.floor(hash(k, 2, 35) * 9) : S.KANT[1] + 10 + Math.floor(hash(k, 2, 35) * (S.STRAND[1] - S.KANT[1] - 20));
    if (at(x, y) !== SND || at(x + 2, y + 2) !== SND) continue;
    const s = hash(k, 3, 35);
    if (s > 0.55) snacka(x, y, (k >> 1) % 4);
    else if (s > 0.35) stone(x + 1, y, 1.4 + hash(k, 5, 35), 1, pick(STONE, hash(k, 6, 35) * 5), 70 + k);
    else if (s > 0.25) { put(x, y, 0xfff8ec); shade(x + 1, y + 1, 0.85); }
  }
  // fågelspår vid vattnet (fiskmåsarna)
  for (let k = 0; k < 6; k++) { let x = 180 + k * 190 + ((hash(k, 1, 66) * 60) | 0), y = YD[x] + 1; for (let j = 0; j < 7; j++, x += 3) { y = YD[x] + 1 + (j & 1); if (at(x, y) !== SND && at(x, y) !== WET) continue; put(x, y, VSAND[0]); put(x - 1, y - 1, VSAND[1]); put(x + 1, y - 1, VSAND[1]); } }

  // ---- gräset: Landets gräs, ängen bakom stugorna högre och gulare
  for (let y = S.DYN[0] - 16; y < TH; y++) for (let x = 0; x < TW; x++) if (M[y * TW + x] === GRS) put(x, y, grassPx(x, y, y > R1[x] ? 0.02 : 0, y < S.BASE ? 1 : 0));
  // ---- grusvägen: grus, två hjulspår och en grässträng i mitten
  for (let x = 0; x < TW; x++) for (let y = R0[x]; y <= R1[x]; y++) {
    if (M[y * TW + x] !== VAG) continue;
    let c = gravel(x, y, GRUS, 67);
    const mid = (R0[x] + R1[x]) / 2;
    if (Math.abs(y - (mid - 5)) < 1.5 || Math.abs(y - (mid + 5)) < 1.5) c = mul(c, 0.88);                            // hjulspåren
    else if (Math.abs(y - mid) < 1.2 && vnoise(x, 0, 14, 68) > 0.45 && hash(x, y, 69) > 0.35) c = GR[2 + ((hash(x, y, 70) * 3) | 0)];   // gräs i mitten
    put(x, y, c);
  }
  // ---- kanterna: gräset står högre än sand och grus (ljus kant uppåt, skugga nedåt), strån som sticker ut
  const lost = (m) => m === SND || m === VAG || m === WET;
  for (let y = S.DYN[0] - 16; y < TH - 2; y++) for (let x = 1; x < TW - 1; x++) {
    const i = y * TW + x;
    if (M[i] !== GRS) continue;
    if (lost(M[i + TW])) { put(x, y, GR[hash(x, y, 500) > 0.5 ? 0 : 1]); shade(x, y + 1, 0.8); if (hash(x, y, 501) > 0.72) { put(x, y + 1, GR[1]); shade(x, y + 2, 0.86); } }
    else if (lost(M[i - TW])) { if (hash(x, y, 502) > 0.3) put(x, y, GR[hash(x, y, 503) > 0.5 ? 5 : 4]); if (hash(x, y, 504) > 0.6) put(x, y - 1, GR[3]); if (hash(x, y, 505) > 0.86) tuft(x, y - 1, 506); }
    else if (lost(M[i - 1])) { if (hash(x, y, 507) > 0.5) put(x, y, GR[4]); }
    else if (lost(M[i + 1])) { if (hash(x, y, 507) > 0.4) put(x, y, GR[1]); shade(x + 1, y, 0.86); }
  }
  // ---- gräsets detaljer: strån, klöver, blommor och stenar (som Landet)
  for (let y = S.DYN[0]; y < TH; y++) for (let x = 1; x < TW - 1; x++) {
    const i = y * TW + x;
    if (M[i] !== GRS || M[i - TW] !== GRS || M[i - 2 * TW] !== GRS || hash(x, y, 110) < (y < S.BASE ? 0.86 : 0.9)) continue;
    const lean = hash(x, y, 111) < 0.3 ? -1 : hash(x, y, 111) > 0.7 ? 1 : 0;
    put(x, y, GR[1]); put(x, y - 1, GR[3]);
    if (hash(x, y, 112) > 0.4) put(x + lean, y - 2, GR[hash(x, y, 113) > 0.6 ? 5 : 4]);
    if (y < S.BASE && hash(x, y, 114) > 0.5) put(x + lean, y - 3, hash(x, y, 115) > 0.86 ? 0xd0cc84 : 0xa8b860);
  }
  for (let y = S.DYN[0]; y < TH - 2; y++) for (let x = 1; x < TW - 3; x++) {
    const i = y * TW + x;
    if (M[i] !== GRS || M[i + 2] !== GRS || M[i + TW] !== GRS) continue;
    const h = hash(x, y, 131);
    if (h > 0.985 && vnoise(x, y, 14, 120) > 0.62) { put(x, y, 0x5aa662); put(x + 1, y, 0x4c9658); put(x, y + 1, 0x3e8048); put(x + 1, y + 1, 0x2e6a3a); continue; }   // klöver
    const mv = vnoise(x, y, 34, 130) + (y < S.BASE ? 0.12 : 0);
    if (!(mv > 0.55 ? h > 0.99 - (mv - 0.55) * 0.03 : h > 0.9994)) continue;
    const q = hash(x, y, 132);
    if (q < 0.4) { put(x, y + 1, 0x3e7a34); if (q < 0.2) { put(x - 1, y, 0xf6f4ec); put(x, y, 0xf2c830); put(x + 1, y, 0xf6f4ec); put(x, y - 1, 0xf6f4ec); } else put(x, y, 0xf6f4ec); }   // prästkrage
    else if (q < 0.6) { put(x, y, 0xf6d23a); put(x, y + 1, 0xc49a22); }                       // maskros
    else if (q < 0.74) { put(x, y, 0x9a7ae0); put(x, y + 1, 0x6a50b0); }                       // blåklocka
    else if (q < 0.88) { put(x, y, 0xe07aa2); put(x + 1, y, 0xc85a88); }                       // rödklöver
    else { put(x, y, 0xfbe45a); }                                                             // smörblomma
  }
  for (let k = 0; k < 40; k++) {                                                              // stenar i gräset
    const x = 10 + ((hash(k, 1, 170) * (TW - 20)) | 0), y = S.DYN[1] + 8 + ((hash(k, 2, 170) * (TH - S.DYN[1] - 12)) | 0);
    if (at(x - 4, y) !== GRS || at(x + 4, y) !== GRS || at(x, y + 3) !== GRS || at(x, y - 3) !== GRS) continue;
    stone(x, y, 1.6 + hash(k, 3, 170) * 1.6, 1.1 + hash(k, 3, 170), pick(STONE, hash(k, 4, 170) * 5), 171 + k);
  }
  // ---- strandrågen på dynerna: tuvor som blir tätare närmare gräset (inte på spängerna)
  for (let k = 0; k < 760; k++) {
    const x = Math.floor(hash(k, 4, 36) * TW), y = S.DYN[0] - 10 + Math.floor(hash(k, 5, 36) * (S.DYN[1] - S.DYN[0] + 10));
    if (at(x, y) !== SND || hash(k, 7, 36) > 0.25 + (y - S.DYN[0] + 10) / 50) continue;
    if (SPANG.some(([a, b]) => x > a - 5 && x < b + 4) || (x > KIOSK.x - 4 && x < KIOSK.x + KIOSK.w + 2 && y < KIOSK.y + 4)) continue;
    strandrag(x, y, k, 3 + ((hash(k, 6, 36) * 4) | 0));
  }
  // ---- klipporna: rundade granithällar (ljus uppe till vänster), sprickor, gula lavar, tångbälte och skum vid vattnet
  // rundade block och hällar (celler kring utspridda mittpunkter): ljusa mot ljuset uppe till vänster, mörka nere till höger,
  // mörka skrevor där två block möts, kornen i graniten och gula lavar på solsidan
  const G = 30;
  for (let y = KLIPPOR.y0; y < KLIPPOR.y1; y++) {
    const x0 = klippKant(y), vatten = y < S.GRUNT[1] + 2, gy = Math.floor(y / (G * 0.8));
    for (let x = x0; x < TW; x++) {
      const kant = x - x0, gx = Math.floor(x / G);
      let d1 = 1e9, d2 = 1e9, ex = 0, ey = 0, id = 0;
      for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
        const cx = gx + k, cy = gy + j, dx = x - (cx + 0.2 + hash(cx, cy, 81) * 0.6 + (cy & 1) * 0.5) * G, dy = (y - (cy + 0.2 + hash(cx, cy, 82) * 0.6) * G * 0.8) * 1.25, d = Math.sqrt(dx * dx + dy * dy);
        if (d < d1) { d2 = d1; d1 = d; ex = dx; ey = dy; id = (gx + k) * 31 + gy + j; } else if (d < d2) d2 = d;
      }
      const l = -(ex * 0.6 + ey * 0.8) / (G * 0.62) + (hash(id, 1, 83) - 0.5) * 0.3;
      let i = 3 + (l > 0.3 ? 1 : 0) + (l > 0.68 ? 1 : 0) - (l < -0.25 ? 1 : 0) - (l < -0.62 ? 1 : 0) - (hash(id, 2, 83) > 0.7 ? 1 : 0);
      if (d2 - d1 < 1.1) i = 0;                                                             // skrevan mellan blocken
      else if (d2 - d1 < 2.6 && l < 0.2) i = Math.min(i, 1);
      else if (hash(x, y, 40) > 0.965) i -= 1;                                              // kornen i graniten
      let c = GRAN[Math.max(0, Math.min(5, i))];
      const lv = klL(x, y);
      if (d2 - d1 > 2.6 && l > -0.3 && lv > 0.74 && hash(x, y, 42) > 0.3) c = LAV[lv > 0.82 ? (l > 0.3 ? 2 : 1) : hash(x, y, 47) > 0.6 ? 0 : 1];   // lavarna i fläckar
      if (kant === 0) c = GRAN[0];                                                          // konturen
      else if (kant < 3) c = GRAN[Math.min(5, i + 1)];                                      // solsidan mot väster
      if (vatten && kant < 6) c = kant < 3 ? TANG[(hash(x, y, 43) * 3) | 0] : mul(c, 0.72);   // tångbältet och den våta stenen
      put(x, y, c);
    }
    if (vatten) for (let d = 1; d <= 3; d++) { const x = x0 - d; if (at(x, y) === SEA || at(x, y) === SHL) put(x, y, d === 1 || (d === 2 && hash(x, y, 44) > 0.45) ? 0xeaf8f6 : TURK[5]); }   // skum mot klippan
    else if (y > S.GRUNT[1] + 4 && hash(y, 1, 45) > 0.78) stone(x0 - 2, y, 1.4 + hash(y, 2, 45), 1, pick(STONE, hash(y, 3, 45) * 5), 46 + y);   // småsten vid klippfoten
  }
  for (let x = klippKant(KLIPPOR.y1 - 1); x < TW; x++) { shade(x, KLIPPOR.y1, 0.7); shade(x, KLIPPOR.y1 + 1, 0.84); if (bayer(x, 0) < 0.5) shade(x, KLIPPOR.y1 + 2, 0.92); }   // klippornas skugga

  // ---- färjeläget: bryggan på pålar, längsgående plankor med spik, skugga på vattnet
  const B = BRYGGA;
  for (let y = B.y0; y < B.y1; y++) {
    for (let x = B.x0; x < B.x1; x++) {
      const bx = x - B.x0, bord = Math.floor(bx / 6), lx = bx % 6, skarv = (y - B.y0 + bord * 9) % 26;
      let i = 2 + (hash(bord, Math.floor((y - B.y0 + bord * 9) / 26), 44) > 0.5 ? 1 : 0);
      if (lx === 0) i += 1; else if (lx === 4) i -= 1;
      if (lx === 2 && hash(bord, (y + bord * 3) >> 3, 45) > 0.62) i -= 1;                    // ådringen
      let c = lx === 5 ? PLANKA[0] : PLANKA[Math.max(0, Math.min(4, i))];
      if (skarv === 0 && lx < 5) c = PLANKA[0]; else if (skarv === 1 && lx < 5) c = PLANKA[4];
      if ((skarv === 3 || skarv === 24) && lx === 2) c = 0x3a3434;                          // spikarna
      if (y === B.y0) c = PLANKA[4];
      put(x, y, c);
    }
    put(B.x0, y, PLANKA[1]); put(B.x1 - 1, y, PLANKA[0]);
    for (let d = 0; d < 4; d++) { const m = at(B.x1 + d, y + 2); if (m === SEA || m === SHL) shade(B.x1 + d, y + 2, d < 2 ? 0.72 : 0.86); else if (m === WET || m === SND) shade(B.x1 + d, y + 2, d < 2 ? 0.8 : 0.9); }
  }
  for (const py of [52, 74, 96, 118, 140]) for (const px of [B.x0 - 2, B.x1 - 1]) {           // pålarna
    for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) put(px + i, py - 2 + j, i === 0 ? 0x6a4a2e : i === 2 ? 0x2e2016 : 0x4a3422);
    put(px, py - 2, 0x9a7a54); put(px + 1, py - 2, 0x8a6a48); put(px + 2, py - 2, 0x6a4a2e);
    if (at(px + 1, py + 4) === SEA) { put(px - 1, py + 4, HAV_R[5]); put(px + 3, py + 4, HAV_R[5]); put(px + 1, py + 4, HAV_R[1]); }
  }
  // ---- spängerna över dynerna: tvärgående brädor med spik, ljus framkant, skugga åt höger och nedåt
  for (const [a, b] of SPANG) {
    const y0 = S.STRAND[1] - 6, y1 = S.VAG[0] + 12;
    for (let y = y0; y < y1; y++) {
      const r = Math.floor((y - y0) / 4), ry = (y - y0) % 4, e0 = hash(r, a, 71) > 0.7 ? 1 : 0, e1 = hash(r, a, 72) > 0.7 ? 1 : 0;
      for (let x = a - e0; x < b + e1; x++) {
        let i = 2 + (hash(r, a, 73) > 0.5 ? 1 : 0);
        if (ry === 0) i += 1; else if (ry === 2 && hash(x >> 1, r, 74) > 0.75) i -= 1;
        let c = ry === 3 ? PLANKA[0] : PLANKA[Math.max(0, Math.min(4, i))];
        if (ry === 1 && (x === a + 2 || x === b - 3)) c = 0x3a3434;                          // spikarna
        if (ry === 0 && (x === a + 2 || x === b - 3)) c = PLANKA[4];
        if (x === a - e0 && ry !== 3) c = PLANKA[Math.min(4, i + 1)];
        if (x === b + e1 - 1) c = PLANKA[ry === 3 ? 0 : 1];
        put(x, y, c);
      }
      shade(b + e1, y, 0.7); shade(b + e1 + 1, y + 1, 0.84);                                // skuggan åt höger
    }
    for (let x = a; x < b + 2; x++) { shade(x + 1, y1, 0.72); shade(x + 1, y1 + 1, 0.86); }
  }
  // ---- stenplattor från stugornas trappsteg ut till grusvägen
  for (const st of STUGOR) { const cx = st.x + (st.w >> 1); stone(cx - 1, S.BASE + 3, 3.4, 1.6, STONE[3], 80 + st.x, true); stone(cx + 2, S.BASE + 7, 3.2, 1.5, STONE[1], 81 + st.x, true); }
  // ---- markskugga under det som står på marken (ljuset uppifrån vänster: skuggan faller åt höger och nedåt)
  const husSkugga = (x0, x1, base, h) => {
    for (let x = x0 + 2; x < x1 + 6; x++) { shade(x, base, 0.7); shade(x, base + 1, x < x1 + 3 ? 0.8 : 0.9); if (bayer(x, 0) < 0.5) shade(x, base + 2, 0.92); }
    for (let d = 0; d < 5; d++) for (let y = base - h + 6 + d * 2; y < base; y++) shade(x1 + d, y, d < 3 ? 0.76 : 0.88);
  };
  for (const st of STUGOR) husSkugga(st.x, st.x + st.w, S.BASE, st.h);
  husSkugga(KIOSK.x, KIOSK.x + KIOSK.w, KIOSK.y, 44);
  return P.flush();
}

// ---------- byggnaderna (cachade bilder, ritade med fasaden på y = h) ----------
const CACHE = new Map();
function bild(nyckel, w, h, fn) { if (CACHE.has(nyckel)) return CACHE.get(nyckel); const P = new Pix(w, h); fn(P); const c = P.flush(); CACHE.set(nyckel, c); return c; }

// sommarstugan: brädfodrad i röd/gul/blå med vita knutar och vindskivor, sadeltak med takpannor i rader, tegelskorsten,
// stensockel, dörr med trappsteg, två fönster med spröjs och blomlådor. Platta toner, ljuset uppifrån vänster.
const TAK = [0x2e2628, 0x433638, 0x584a4a, 0x6e5e5c, 0x86766e];
const GLAS = [0x2e4a6a, 0x46709a, 0x6a9cc8, 0xb4d8f0];
const GLAS_N = [0xb06a28, 0xe09a44, 0xf8c870, 0xffe8b0];
const TEGEL = [0x5a2418, 0x7e3424, 0x9a4630, 0xb85a3c];
export function stugaBild(st, natt) {
  return bild(`stuga${st.id}${natt}`, st.w, st.h + 26, (P) => {
    const W = st.w, H = st.h, Y0 = 26, vit = 0xf4f1ea, vitS = 0xd4d0c6, v = st.vagg;
    const VG = [mul(v, 0.62), mul(v, 0.78), v, mix(v, 0xfff8ec, 0.16)];
    // taket: takpannor i rader (ljus överkant, mörk underkant, förskjutna fogar), vita vindskivor längs gavlarna
    for (let y = 0; y < 26; y++) {
      const ind = Math.round((26 - y) * 1.6), ry = y % 4, rad = y >> 2;
      for (let x = ind; x < W - ind; x++) {
        let i = ry === 0 ? 4 : ry === 3 ? 1 : 2 + (hash(rad, (x + rad * 3) / 6 | 0, 91) > 0.7 ? 1 : 0);
        if ((x + rad * 3) % 6 === 0 && ry > 0) i = 1;
        if (x < W * 0.5 && ry === 1) i = Math.min(4, i + 1);                                  // ljuset från vänster
        P.px(x, y, TAK[i]);
      }
      P.px(ind, y, vit); P.px(ind + 1, y, vitS); P.px(W - ind - 1, y, vitS); P.px(W - ind - 2, y, TAK[0]);   // vindskivorna
    }
    { const ind = Math.round(26 * 1.6); P.hl(ind - 2, 0, W - ind * 2 + 4, TAK[4]); P.hl(ind - 2, 1, W - ind * 2 + 4, TAK[1]); }   // nocken
    for (let x = 0; x < W; x++) { P.px(x, 25, TAK[0]); }                                                                    // takfoten
    // skorstenen: tegel i förband med ljus vänsterkant och en plåtkrage
    for (let y = 0; y < 15; y++) for (let x = 0; x < 8; x++) { const sk = y % 3 === 2 || (x + (((y / 3) | 0) & 1) * 2) % 4 === 3; P.px(W - 30 + x, 2 + y, sk ? TEGEL[0] : x === 0 ? TEGEL[3] : x === 7 ? TEGEL[1] : TEGEL[2]); }
    P.rect(W - 31, 1, 10, 2, 0x4a4a52); P.hl(W - 31, 1, 10, 0x7a7a84); P.hl(W - 31, 16, 10, 0x6a6a72);
    // väggen: stående locklistpanel (ljus kant till vänster om varje list, skugga till höger), takfotens skugga
    for (let y = Y0; y < Y0 + H; y++) for (let x = 0; x < W; x++) {
      const b = x % 6, ry = y - Y0;
      let i = b === 0 ? 3 : b === 1 ? 0 : 2;
      if (ry < 3) i = Math.max(0, i - (ry < 2 ? 2 : 1));                                     // takfotens skugga
      if (i === 2 && hash(x, y >> 2, 92) > 0.97) i = 1;                                      // kvistar
      P.px(x, y, x < 4 || x >= W - 4 ? (x === 0 || x === W - 4 ? vit : x === 3 || x === W - 1 ? vitS : vit) : VG[i]);   // knutarna
    }
    for (let x = 0; x < W; x++) for (let j = 0; j < 4; j++) {                                                                 // stensockeln
      const y = Y0 + H - 4 + j, sk = j === 1 || (x + (j > 1 ? 3 : 0)) % 7 === 0;
      P.px(x, y, sk ? 0x56524c : j === 0 ? 0xb4aea4 : x % 7 < 2 ? 0x969088 : 0x7e7870);
    }
    const dx = (W >> 1) - 8;                                                                                                   // dörren
    P.rect(dx - 2, Y0 + H - 34, 20, 34, vit); P.vl(dx + 17, Y0 + H - 34, 34, vitS); P.hl(dx - 2, Y0 + H - 34, 20, 0xfffdf7);
    for (let y = 0; y < 32; y++) for (let x = 0; x < 16; x++) { const sp = (x === 2 || x === 13) && y > 2 && y < 30 || (y === 3 || y === 15 || y === 29) && x > 1 && x < 14; P.px(dx + x, Y0 + H - 32 + y, x === 0 ? mix(st.dorr, 0xfff8ec, 0.2) : sp ? mul(st.dorr, 0.72) : x === 15 ? mul(st.dorr, 0.6) : st.dorr); }
    P.rect(dx + 4, Y0 + H - 27, 8, 6, natt ? GLAS_N[2] : GLAS[1]); P.hl(dx + 4, Y0 + H - 27, 8, natt ? GLAS_N[1] : GLAS[0]); P.px(dx + 5, Y0 + H - 25, natt ? GLAS_N[3] : GLAS[3]);
    P.px(dx + 12, Y0 + H - 16, 0xe8c060); P.px(dx + 12, Y0 + H - 15, 0x9a7a30);
    P.rect(dx - 6, Y0 + H - 3, 28, 3, 0x8a8478); P.hl(dx - 6, Y0 + H - 3, 28, 0xc4beb2); P.hl(dx - 6, Y0 + H - 1, 28, 0x6a655d);   // trappsteget
    for (const fx of [10, W - 32]) {                                                                                           // fönstren
      P.rect(fx - 2, Y0 + 12, 26, 22, vit); P.hl(fx - 2, Y0 + 12, 26, 0xfffdf7); P.vl(fx + 23, Y0 + 12, 22, vitS);
      for (let y = 0; y < 18; y++) for (let x = 0; x < 22; x++) {
        const xx = x % 11, d = xx - (y % 9);
        let i = y % 9 === 0 ? 0 : (d >= 3 && d <= 4) ? 3 : y % 9 < 4 ? 1 : 2;                // skugga överst, en ljus reflex snett
        P.px(fx + x, Y0 + 14 + y, (natt ? GLAS_N : GLAS)[natt ? (i === 0 ? 1 : i === 3 ? 3 : 2) : i]);
      }
      P.vl(fx + 10, Y0 + 14, 18, vit); P.hl(fx, Y0 + 22, 22, vit); P.vl(fx + 11, Y0 + 14, 18, vitS);
      P.rect(fx - 3, Y0 + 34, 28, 4, 0x8a5a30); P.hl(fx - 3, Y0 + 34, 28, 0xb07a48); P.hl(fx - 3, Y0 + 37, 28, 0x5a3a20);
      for (let k = 0; k < 7; k++) { P.px(fx - 1 + k * 4, Y0 + 33, [0xe04848, 0xf0d040, 0xd060a0][k % 3]); P.px(fx - 1 + k * 4, Y0 + 32, mix([0xe04848, 0xf0d040, 0xd060a0][k % 3], 0xfff8ec, 0.4)); P.px(fx + k * 4, Y0 + 33, 0x2e6a3a); P.px(fx + k * 4, Y0 + 32, 0x46a35a); }
    }
  });
}
// Solö-kiosken: blåvitrandig träkiosk med markis, glassförsäljare i luckan och en stor glasstrut på taket
export function kioskBild(natt) {
  const W = KIOSK.w, H = 44;
  return bild(`kiosk${natt}`, W, H + 22, (P) => {
    const Y0 = 22;
    // glasstruten på taket
    for (let y = 0; y < 12; y++) { const w = Math.max(1, 6 - (y >> 1)); for (let x = -w; x <= w; x++) P.px(36 + x, 9 + y, (x + y) % 3 ? 0xd8a058 : 0xb07a38); }
    for (const [cx, cy, c] of [[33, 6, 0xf8c8d8], [39, 6, 0xf4f1ea], [36, 2, 0x8a5a3a]]) for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= 9) P.px(cx + x, cy + y, x + y < -2 ? 0xffffff : c);
    P.px(36, -1 + 2, 0xe04848);
    for (let y = Y0; y < Y0 + H; y++) for (let x = 0; x < W; x++) { const bl = Math.floor(x / 6) % 2, b = x % 6; P.px(x, y, bl ? (b === 0 ? 0x5a96e4 : b === 5 ? 0x2a62b0 : 0x3a7bd5) : (b === 0 ? 0xfffdf7 : b === 5 ? 0xcfcbc0 : 0xf4f1ea)); }   // väggen: blå och vita brädor
    P.rect(0, Y0 + H - 4, W, 4, 0x2a5aa8);
    P.rect(10, Y0 + 10, W - 20, 20, natt ? 0xf0c868 : 0x2a2830);                                                            // luckan
    P.rect(10, Y0 + 28, W - 20, 4, 0xd4a874); P.hl(10, Y0 + 28, W - 20, 0xf0d0a0);                                           // disken
    // glassförsäljaren i luckan (huvud och axlar)
    P.rect(30, Y0 + 14, 12, 14, 0xf4f1ea); P.rect(32, Y0 + 8, 8, 8, 0xe0a97f); P.rect(31, Y0 + 6, 10, 3, 0xe04848); P.px(34, Y0 + 11, 0x1e1a24); P.px(37, Y0 + 11, 0x1e1a24);
    for (let x = 0; x < 3; x++) { P.rect(14 + x * 5, Y0 + 24, 3, 4, [0xf8c8d8, 0xf0e0a0, 0x8a5a3a][x]); }                    // glasslådorna
    for (let k = 0; k < W + 6; k++) { const x = k - 3, rand = Math.floor(k / 6) % 2, R = rand ? [0x9e2a2e, 0xc83a3e, 0xe04848, 0xf07070] : [0xb8b2a6, 0xd8d4ca, 0xf4f1ea, 0xfffdf7]; for (let y = 0; y < 8; y++) P.px(x, Y0 - 2 + y, R[y === 0 ? 3 : y === 7 ? 1 : k % 6 === 0 ? 3 : 2]); if (k % 6 >= 2 && k % 6 <= 4) P.px(x, Y0 + 6, R[k % 6 === 3 ? 0 : 1]); }   // markisen
    for (let x = 0; x < W; x++) { P.px(x, Y0 + 6, mul(P.get(x, Y0 + 6) || 0x3a7bd5, 0.78)); P.px(x, Y0 + 7, mul(P.get(x, Y0 + 7) || 0x3a7bd5, 0.88)); }   // markisens skugga på väggen
    P.hl(-3, Y0 - 3, W + 6, 0x9e2a2e);
    const s = $t('GLASS'), sw = textW(BIG, s);
    P.rect((W - sw >> 1) - 3, Y0 + 32, sw + 6, 10, 0xfff8e0); text(P, BIG, s, (W - sw) >> 1, Y0 + 34, 0xe04848);
  });
}
// fyren: vit med röda band, räcke runt lanterninen, gult ljus, röd kupol; ett litet vaktarhus vid foten
export function fyrBild(natt) {
  return bild(`fyr${natt}`, 40, 120, (P) => {
    const cx = 20, fot = 118, topp = 22;
    for (let y = topp; y < fot; y++) {
      const u = (y - topp) / (fot - topp), hw = Math.round(6 + u * 4);
      const band = Math.floor((y - topp) / 16) % 2 === 1;
      for (let x = -hw; x <= hw; x++) {
        let c = band ? 0xd8343c : 0xf4f1ea;
        if (x <= -hw + 1) c = mix(c, 0xffffff, 0.3); else if (x >= hw - 2) c = mul(c, 0.78);
        P.px(cx + x, y, c);
      }
    }
    for (const fy of [48, 76, 100]) { P.rect(cx - 2, fy, 4, 6, natt ? 0xf0c868 : 0x2a3a5a); P.px(cx - 2, fy, 0xa8a8b0); }        // små fönster
    P.rect(cx - 3, fot - 10, 6, 10, 0x5a3a2a); P.px(cx + 1, fot - 5, 0xe8c060);                                             // dörren
    P.rect(cx - 9, topp - 2, 18, 3, 0x3a3a42); P.hl(cx - 9, topp - 2, 18, 0x6a6a72);                                        // balkongen
    for (let x = -9; x <= 9; x += 3) P.vl(cx + x, topp - 7, 5, 0x3a3a42); P.hl(cx - 9, topp - 7, 19, 0x3a3a42);                // räcket
    P.rect(cx - 5, topp - 14, 10, 10, natt ? 0xfff0a0 : 0xd8e8f0); P.rect(cx - 2, topp - 12, 4, 6, natt ? 0xffffff : 0xf0d060);   // lanterninen
    P.vl(cx - 5, topp - 14, 10, 0x3a3a42); P.vl(cx + 4, topp - 14, 10, 0x3a3a42);
    for (let y = 0; y < 6; y++) { const w = 6 - y; P.hl(cx - w, topp - 15 - y, w * 2, y === 0 ? 0xa8282e : 0xd8343c); }       // kupolen
    P.vl(cx, topp - 23, 3, 0x3a3a42);
  });
}
// färjan SOLÖ-FÄRJAN: vit med blå rand, röd vattenlinje, styrhytt, lejdare och en flagga
export function farjaBild() {
  return bild('farja', FARJA.w, FARJA.h, (P) => {
    const W = FARJA.w, H = FARJA.h;
    for (let y = 18; y < H; y++) { const ind = y > H - 8 ? (y - (H - 8)) * 2 : 0; for (let x = ind; x < W - ind - (y > 30 ? (y - 30) : 0); x++) P.px(x, y, y > H - 6 ? 0xa8282e : y > 30 && y < 34 ? 0x2a5aa8 : x < 3 ? 0xffffff : 0xe8ecf0); }   // skrovet
    P.hl(0, 18, W, 0xc8ccd4);
    text(P, SMALL, $t('SOLÖ-FÄRJAN'), 8, 23, 0x2a5aa8);
    P.rect(30, 6, 40, 12, 0xf4f1ea); P.rect(30, 6, 40, 2, 0x8a929c);                                                         // hytten
    for (let k = 0; k < 6; k++) P.rect(33 + k * 6, 9, 4, 5, 0x5a8ab8);
    P.rect(58, 0, 12, 7, 0xf4f1ea); P.rect(60, 2, 8, 3, 0x2a3a5a);                                                           // styrhytten
    P.vl(20, -1 + 4, 14, 0x5a5e66); P.rect(21, 4, 8, 5, 0x3a7bd5); P.hl(21, 6, 8, 0xf0d040); P.vl(23, 4, 5, 0xf0d040);         // flaggan
    for (let k = 0; k < 4; k++) P.rect(8 + k * 22, 15, 2, 3, 0xe04848);                                                      // livbojarna
  });
}
