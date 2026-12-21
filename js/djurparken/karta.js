// 🦁 DJURPARKEN – kartan och marken (Carl 2026-11-18: stadsdelstabellen – "Djurparken: inhägnader, djurskötarjobb
// med matning, ponnyridning, souvenirkiosk, entré"). En egen plats som Pixelberg och Gamla stan: djurbussen går
// hit från vilken hållplats som helst i stan (city.js) och tillbaka från hållplatsen utanför grinden.
//
// Väster om parkstaketet (x < ENTRE.X): hållplatsen, biljettkassan och grinden under valvet DJURPARKEN. Innanför
// går HUVUDGÅNGEN (grus, y 236–332) genom hela parken. Norr om gången inhägnaderna: KLAPPZOO (getter och kaniner,
// man får gå in), APORNA (klätterställning), LEJONEN (savann bakom stenmur), ELEFANTERNA (lerpöl), GIRAFFERNA (höga
// akacior) och BJÖRNEN (skog med grotta), längst i öster personalhuset. Söder om gången: PINGVINERNA (is och bassäng),
// FLAMINGORNA (rosa damm), PONNYRIDNINGEN (ring med grind), PICKNICKÄNGEN med glasskiosken, SOUVENIRKIOSKEN och
// ANKDAMMEN med bron. Bakom parken skogen och kullarna (parallax). Påfågeln går fritt på gräset vid entrén.
//
// Scenen (js/scenes/djurparken.js) ritar: himlen + kullarna (parallax) → marken (paintGround, en gång: gräs, gång,
// inhägnadernas golv, bakre staket/murar) → staketens framsidor, kiosker, träd, djur, folk y-sorterade (deko.js,
// djur.js) → kvällens mörker och lyktornas sken.
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { hillsCanvas } from '../landet/karta.js';
import { use, put, get, shade, vnoise, cn, fbm, ellipse, pick, smooth, grassPx, gravel, rampPx, stone, tuft, markSkugga, tone, GR, STONE, SAND, HSAND, SAVANN, EARTH, SOIL, LERA, IS, WAT, P_TRA, GRADDE } from './pixkit.js';
import { lopa, sida } from './staket.js';
import { $t } from '../core/i18n.js';

export const TW = 2000, TH = 520;
export const G = { GANG: [236, 332], TOP: 40, BOTTOM: 512 };
export const ENTRE = { X: 140, GRIND: [250, 322], PRIS: 20, OPPET: [9, 18] };   // staketet längs x = 140, grinden y 250–322, entré 20 kr, öppet 9–18
export const HALLPLATS = { x: 54, y: 352 };
export const KASSA = { x: 84, y: 236 };          // biljettkassan (foten, mitten) – står strax norr om grinden utanför
export const PARKSKYLT = { x: 60, y: 300 };      // skylten DJURPARKEN med öppettider vid hållplatsen
// inhägnaderna: r = [x0, y0, x1, y1], golv styr markmålningen, staket framsidans/bakre stil, grind = öppning i
// framsidan (x-intervall), skylt = informationsskylten på gångsidan. norr = ligger norr om gången (framsidan = y1)
export const HAGN = {
  klapp: { id: 'klapp', r: [180, 80, 436, 222], golv: 'hage', staket: 'tra', grind: [290, 312], skylt: [250, 232], norr: true },
  apor: { id: 'apor', r: [466, 70, 706, 222], golv: 'djungel', staket: 'nat', skylt: [586, 232], norr: true },
  lejon: { id: 'lejon', r: [736, 70, 1016, 222], golv: 'savann', staket: 'mur', skylt: [876, 232], norr: true },
  elefant: { id: 'elefant', r: [1046, 70, 1366, 222], golv: 'lera', staket: 'mur', skylt: [1206, 232], norr: true },
  giraff: { id: 'giraff', r: [1396, 70, 1656, 222], golv: 'savann', staket: 'hog', skylt: [1526, 232], norr: true },
  bjorn: { id: 'bjorn', r: [1686, 70, 1926, 222], golv: 'skog', staket: 'mur', skylt: [1806, 232], norr: true },
  pingvin: { id: 'pingvin', r: [206, 346, 466, 500], golv: 'is', staket: 'rack', skylt: [336, 340], norr: false },
  flamingo: { id: 'flamingo', r: [506, 346, 766, 500], golv: 'damm', staket: 'rack', skylt: [636, 340], norr: false },
  ponny: { id: 'ponny', r: [806, 346, 1106, 500], golv: 'sand', staket: 'tra', grind: [944, 968], skylt: [900, 340], norr: false },
  damm: { id: 'damm', r: [1566, 346, 1966, 500], golv: 'sjo', staket: 'hack', skylt: [1766, 340], norr: false },
};
export const HAGNLISTA = Object.keys(HAGN);
export const PICKNICK = { r: [1146, 346, 1406, 500], bord: [[1200, 420], [1310, 460], [1370, 400]] };
export const GLASSKIOSK = { x: 1240, y: 386 };   // glasskiosken (foten, mitten) i picknickängens norra kant
export const SOUVENIR = { x: 1486, y: 392 };     // souvenirkiosken mellan ängen och dammen
export const PERSONALHUS = { x: 1964, y: 222, w: 44 };   // djurskötarnas hus längst i öster (dörren mot gången)
export const FODER = { x: 204, y: 208 };          // getfoderautomaten inne i klappzoo
export const LADA = { x: 214, y: 120 };           // lilla ladan längst bak i klappzoo (foten, mitten)
export const KLATTER = { x: 586, y: 150 };        // apornas klätterställning (foten, mitten)
export const GROTTA = { x: 1800, y: 120 };        // björnens grotta längst bak
export const AKACIOR = [[1446, 152], [1612, 142]];   // giraffernas akacior (fötterna – kronorna når upp till hagens bakre del)
export const LEJONKLIPPA = { x: 900, y: 130 };
export const LERPOL = { x: 1150, y: 170, rx: 50, ry: 16 };
export const BASSANG = { x: 376, y: 440, rx: 70, ry: 30 };      // pingvinernas vatten
export const RING = { x: 956, y: 428, rx: 120, ry: 48 };        // ponnyns bana
export const BRO = { x: 1766, y: 420 };                          // bron över ankdammen
export const BANKAR = [[452, 232], [1030, 232], [1380, 232], [1950, 338], [486, 340], [786, 340], [1126, 340], [1426, 340]];
export const PAPPERSKORGAR = [[470, 340], [1120, 340], [1700, 340], [1546, 232], [722, 232]];
export const LYKTOR = [220, 480, 740, 1000, 1260, 1520, 1780].map((x) => ({ x, y: 338 }));
export const TRAD = [
  ...[60, 160, 300, 440, 580, 720, 860, 1000, 1140, 1280, 1420, 1560, 1700, 1840, 1980].map((x, i) => ({ x, y: 56 + (i % 3) * 4, kind: ['gran', 'ek', 'bjork', 'lonn', 'gran'][i % 5] })),   // skogsbrynet längst bak
  { x: 1170, y: 470, kind: 'ek' }, { x: 1395, y: 490, kind: 'bjork' }, { x: 1520, y: 470, kind: 'lonn' }, { x: 110, y: 470, kind: 'bjork' }, { x: 170, y: 480, kind: 'ek' },
];
export const PAFAGELPLATS = { x0: 160, x1: 200, y0: 352, y1: 440 };   // påfågelns gräsmatta söder om grinden

// gånghinder (fotavtryck). betalt = grinden öppen (annars står staketet hela vägen)
export function hinder(betalt) {
  const o = [];
  o.push([0, 0, TW, 66]);                                                      // skogsbrynet bakom hagarna
  o.push([ENTRE.X - 3, 0, ENTRE.X + 3, ENTRE.GRIND[0]], [ENTRE.X - 3, ENTRE.GRIND[1], ENTRE.X + 3, TH]);   // parkstaketet
  if (!betalt) o.push([ENTRE.X - 3, ENTRE.GRIND[0] - 2, ENTRE.X + 3, ENTRE.GRIND[1] + 2]);
  for (const id of HAGNLISTA) {
    const H = HAGN[id], [x0, y0, x1, y1] = H.r;
    if (id === 'klapp' || id === 'ponny') {   // man får gå in genom grinden – bara staketet är hinder
      const gy = H.norr ? y1 : y0, [gx0, gx1] = H.grind;
      o.push([x0 - 2, y0 - 2, x0 + 2, y1 + 2], [x1 - 2, y0 - 2, x1 + 2, y1 + 2]);
      o.push([x0, (H.norr ? y0 : y1) - 2, x1, (H.norr ? y0 : y1) + 2]);
      o.push([x0, gy - 2, gx0, gy + 2], [gx1, gy - 2, x1, gy + 2]);
      continue;
    }
    o.push([x0 - 2, y0 - 2, x1 + 2, y1 + 2]);
  }
  o.push([KASSA.x - 16, KASSA.y - 20, KASSA.x + 16, KASSA.y + 2]);
  o.push([GLASSKIOSK.x - 22, GLASSKIOSK.y - 16, GLASSKIOSK.x + 22, GLASSKIOSK.y + 2], [SOUVENIR.x - 22, SOUVENIR.y - 16, SOUVENIR.x + 22, SOUVENIR.y + 2]);
  o.push([PERSONALHUS.x - PERSONALHUS.w / 2, PERSONALHUS.y - 40, PERSONALHUS.x + PERSONALHUS.w / 2, PERSONALHUS.y - 2]);
  o.push([FODER.x - 5, FODER.y - 4, FODER.x + 5, FODER.y + 1], [LADA.x - 30, LADA.y - 30, LADA.x + 30, LADA.y + 1]);
  for (const [x, y] of PICKNICK.bord) o.push([x - 18, y - 8, x + 18, y + 2]);
  for (const [x, y] of BANKAR) o.push([x - 15, y - 4, x + 16, y + 1]);
  for (const [x, y] of PAPPERSKORGAR) o.push([x - 4, y - 4, x + 4, y + 1]);
  for (const l of LYKTOR) o.push([l.x - 2, l.y - 2, l.x + 3, l.y + 1]);
  for (const t of TRAD) o.push([t.x - 4, t.y - 3, t.x + 5, t.y + 2]);
  o.push([PARKSKYLT.x - 14, PARKSKYLT.y - 4, PARKSKYLT.x + 14, PARKSKYLT.y + 1]);
  return o;
}

// ---------------------------------------------------------------- kullarna och skogen bakom parken (parallax)
// Landets blå berg långt bort (hillsCanvas lager 0) och framför dem parkens skogsbryn: granar och lövträd i en
// tonramp med ljus från vänster, mörkare och blåare ju längre bort. Remsan går runt i x utan skarv.
const BACK = new Map();
export function kullCanvas(night) {
  if (BACK.has(night)) return BACK.get(night);
  const berg = hillsCanvas(0, night), w = berg.width, h = 90, P = new Pix(w, h);
  use(P);
  const TAU = Math.PI * 2, FJ = [0x2e5a4a, 0x3a6a56, 0x4a7a62, 0x5e8c70], NA = [0x163a1e, 0x1e4a24, 0x2a5e2c, 0x3a7434, 0x52903e, 0x6aa84a];
  const kr = (x) => 64 + 5 * Math.sin(TAU * 3 * x / w + 1) + 3 * Math.sin(TAU * 7 * x / w);   // skogens fot (bortre raden)
  // den bortre raden: tät blågrön skog med tandad kant
  for (let x = 0; x < w; x++) {
    const top = kr(x) - 12 - Math.abs(Math.sin(x * 0.9 + Math.sin(x * 0.13) * 3)) * 5 - (hash(x >> 1, 0, 801) > 0.7 ? 2 : 0);
    for (let y = Math.max(0, Math.floor(top)); y < h; y++) { const d = y - top; put(x, y, pick(FJ, Math.round(2.4 - d * 0.12 + (bayer(x, y) - 0.5) * 0.9 + (hash(x >> 2, y >> 2, 802) - 0.5) * 0.8))); }
  }
  // den nära raden: enskilda granar och lövträd med ljus vänstersida
  const trad = [];
  for (let k = 0; k < 90; k++) trad.push({ x: Math.round((k + hash(k, 1, 803) * 0.8) * w / 90), gran: hash(k, 2, 803) > 0.4, hg: 14 + ((hash(k, 3, 803) * 12) | 0), yb: 84 + ((hash(k, 4, 803) * 6) | 0) });
  trad.sort((a, b) => a.yb - b.yb);
  for (const t of trad) for (const ox of [-w, 0, w]) {
    const cx = t.x + ox; if (cx < -20 || cx > w + 20) continue;
    if (t.gran) {
      for (let j = 0; j < t.hg; j++) { const half = Math.round(j * 0.36) + (j % 4 === 3 ? 1 : 0); for (let i = -half; i <= half; i++) { const x = cx + i, y = t.yb - t.hg + j; if (x < 0 || x >= w) continue; put(x, y, pick(NA, Math.round(2.6 - (i / (half + 1)) * 1.6 - (j % 4 === 3 ? 0.8 : 0) + (bayer(x, y) - 0.5) * 0.8))); } }
    } else {
      const r = t.hg * 0.42;
      ellipse(cx, t.yb - r - 3, r + 1, r, (x, y, q) => { if (x < 0 || x >= w) return; const l = -(x - cx) / r * 0.7 - (y - (t.yb - r - 3)) / r * 0.7 + (hash(x >> 1, y >> 1, 804) - 0.5) * 0.9; put(x, y, pick(NA, Math.round(2.6 + l * 1.4 - (q > 0.85 ? 0.8 : 0)))); });
      for (let y = t.yb - 4; y < t.yb; y++) { put(cx, y, 0x3a2818); put(cx + 1, y, 0x2a1c12); }
    }
  }
  if (night) for (let i = 0; i < P.d.length; i += 4) if (P.d[i + 3]) { P.d[i] *= 0.36; P.d[i + 1] *= 0.42; P.d[i + 2] *= 0.6; }
  const cv = P.flush(), c = cv.getContext('2d');
  c.globalCompositeOperation = 'destination-over'; c.drawImage(berg, 0, h - berg.height - 14); c.globalCompositeOperation = 'source-over';
  BACK.set(night, cv); return cv;
}

// ---------------------------------------------------------------- marken (en gång, 2000 × 520)
// Som Landet: först en mask över vad marken är på varje punkt, sedan målas varje material med sin tonramp, och till
// sist detaljerna: strån, blommor, stenar, hovspår, sprickor och skuggor. Staketen bakom och vid sidorna av
// hagarna läggs på som bilder (staket.js) – framsidorna ritar scenen y-sorterat (deko.js).
const GRAS = 0, GRUS = 1, TORG = 2, BROM = 3, RABATT = 4, GOLV = 10;   // GOLV + index i HAGNLISTA = hagens golv
const MW = TW, MH = TH;
let M = null;
const at = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? GRAS : M[(y | 0) * MW + (x | 0)]);
const hagAt = (x, y) => { const m = at(x, y); return m >= GOLV ? HAGN[HAGNLISTA[m - GOLV]] : null; };
const inR = (x, y, r, g = 0) => x >= r[0] - g && x <= r[2] + g && y >= r[1] - g && y <= r[3] + g;
const inEll = (x, y, e) => ((x - e.x) / e.rx) ** 2 + ((y - e.y) / e.ry) ** 2 <= 1;
const ellD = (x, y, e) => Math.hypot((x + 0.5 - e.x) / e.rx, (y + 0.5 - e.y) / e.ry);
// dammarnas ellipser (samma mått som förut – scenen låter ankor och flamingor gå i dem)
const DAMM_E = (H) => { const [x0, y0, x1, y1] = H.r; return H.golv === 'sjo' ? { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + 4, rx: (x1 - x0) / 2 - 8, ry: (y1 - y0) / 2 - 10 } : { x: (x0 + x1) / 2, y: (y0 + y1) / 2 + 6, rx: (x1 - x0) / 2 - 12, ry: (y1 - y0) / 2 - 14 }; };
const GRENAR = () => [[GLASSKIOSK.x - 14, GLASSKIOSK.x + 14, G.GANG[1], GLASSKIOSK.y + 2], [SOUVENIR.x - 14, SOUVENIR.x + 14, G.GANG[1], SOUVENIR.y + 2], [HAGN.ponny.grind[0] - 6, HAGN.ponny.grind[1] + 6, G.GANG[1], HAGN.ponny.r[1]], [HAGN.klapp.grind[0] - 6, HAGN.klapp.grind[1] + 6, HAGN.klapp.r[3], G.GANG[0]], [PERSONALHUS.x - 8, PERSONALHUS.x + 8, PERSONALHUS.y - 2, G.GANG[0]], [BRO.x - 60, BRO.x + 60, G.GANG[1], HAGN.damm.r[1]]];
const RABATTER = [[180, 440], [1180, 480]];

function maska() {
  M = new Uint8Array(MW * MH).fill(GRAS);
  const fyll = (x0, y0, x1, y1, m) => { for (let y = Math.max(0, y0); y < Math.min(MH, y1); y++) M.fill(m, y * MW + Math.max(0, x0), y * MW + Math.min(MW, x1)); };
  fyll(0, 200, ENTRE.X, 421, TORG);
  fyll(ENTRE.X - 22, G.GANG[0], MW, G.GANG[1], GRUS);
  for (const [a, b, c, d] of GRENAR()) for (let y = Math.max(0, c - 1); y < Math.min(MH, d); y++) for (let x = Math.max(0, Math.floor(a) - 3); x < Math.min(MW, Math.ceil(b) + 3); x++) {
    const nib = (vnoise(x, y, 5, 900) - 0.5) * 2.4;   // grenarnas kanter slingrar lite
    if (x + nib * 0.5 >= a && x - nib * 0.5 < b) M[y * MW + x] = GRUS;
  }
  for (let i = HAGNLISTA.length - 1; i >= 0; i--) { const r = HAGN[HAGNLISTA[i]].r; fyll(Math.ceil(r[0]), Math.ceil(r[1]), Math.floor(r[2]) + 1, Math.floor(r[3]) + 1, GOLV + i); }
  for (const [rx, ry] of RABATTER) for (let y = Math.floor(ry - 5); y <= ry + 5; y++) for (let x = Math.floor(rx - 12); x <= rx + 12; x++) if (Math.hypot((x - rx) / 11.5, (y - ry) / 4.5) <= 1) M[y * MW + x] = RABATT;
  for (let y = HAGN.damm.r[1] + 6; y < HAGN.damm.r[3] - 6; y++) for (let x = BRO.x - 10; x <= BRO.x + 10; x++) M[y * MW + x] = BROM;
}
// vattnet: djupt i mitten, ljust mot stranden, krusningar som långa vågräta streck, mörk kant under norra stranden
function vatten(x, y, E, seed, ramp = WAT) {
  const d = ellD(x, y, E), s = vnoise(x * 0.4, y * 2.2, 3, seed);
  let t = 1.1 + d * 2.1 + (s > 0.84 ? 1.6 : s > 0.68 ? 0.8 : s < 0.2 ? -0.6 : 0) + (bayer(x, y) - 0.5) * 0.5;
  if (y < E.y && d > 0.8) t -= 1.6 * smooth(0.8, 0.97, d);
  return pick(ramp, Math.round(t));
}
function strand(x, y, d, seed) {   // stranden runt en damm: våt mörk sand närmast vattnet, torr ljus längre ut
  if (d < 1.04) return mul(rampPx(x, y, SAND, seed, -0.15, 0.3), 0.72);
  return rampPx(x, y, SAND, seed, 0.05, 0.4);
}
function golv(x, y, H) {
  const [x0, y0, x1, y1] = H.r, e = Math.min(x - x0, x1 - x, y - y0, y1 - y);
  switch (H.golv) {
    case 'hage': return grassPx(x, y, 0, 2);
    case 'djungel': {
      const n = fbm(x, y, 40, 910) + (vnoise(x, y, 4, 911) - 0.5) * 0.08;
      if (n < 0.27) return rampPx(x, y, SOIL, 912, 0.14, 0.4);                                // barkmull i några få fläckar
      return grassPx(x, y, n < 0.4 ? -0.08 : 0, 4);
    }
    case 'savann': {
      const n = fbm(x, y, 40, 913);
      let c = rampPx(x, y, SAVANN, 914, (n - 0.5) * 0.3, 0.45);
      if (n < 0.34 && bayer(x, y) < (0.34 - n) * 6) c = rampPx(x, y, HSAND, 915, 0.05, 0.4);   // nött, sandigt
      return c;
    }
    case 'lera': {
      if (inEll(x, y, { x: LERPOL.x, y: LERPOL.y, rx: LERPOL.rx + 6, ry: LERPOL.ry + 4 })) {
        const d = ellD(x, y, LERPOL);
        if (d < 1) { const s = vnoise(x * 0.6, y * 1.8, 3, 916); let t = 0.6 + d * 2.2 + (s > 0.8 ? 1.2 : s < 0.25 ? -0.6 : 0) + (bayer(x, y) - 0.5) * 0.6; if (y < LERPOL.y && d > 0.75) t -= 1.2; return pick(LERA, Math.round(t)); }
        return mul(rampPx(x, y, EARTH, 917, -0.1, 0.4), 0.82);                                  // den blöta kanten
      }
      const g = fbm(x, y, 12, 918) + smooth(0, 9, 9 - e) * 0.5;                                 // gräs bara i kanten längs staketet
      if (g > 0.98) return grassPx(x, y, -0.04, 2);
      const n = fbm(x, y, 34, 919);
      return rampPx(x, y, EARTH, 919, (n - 0.5) * 0.25, 0.4);
    }
    case 'skog': return grassPx(x, y, 0, 3);
    case 'is': {
      if (inEll(x, y, { x: BASSANG.x, y: BASSANG.y, rx: BASSANG.rx + 4, ry: BASSANG.ry + 3 })) {
        const d = ellD(x, y, BASSANG);
        if (d < 0.94) return vatten(x, y, BASSANG, 920);
        if (d < 1) return y < BASSANG.y ? IS[1] : IS[3];                                         // iskanten: skuggad norrut, ljus söderut
        return y < BASSANG.y ? IS[5] : IS[4];
      }
      const fl = vnoise(x, y, 18, 921), c = rampPx(x, y, IS, 922, 0.12, 0.35);
      return Math.abs(fl - 0.5) < 0.02 ? IS[1] : c;                                              // sprickor mellan isflaken
    }
    case 'damm': case 'sjo': {
      const E = DAMM_E(H), d = ellD(x, y, E);
      if (d < 0.97) return vatten(x, y, E, H.golv === 'sjo' ? 923 : 924);
      if (H.golv === 'damm' || d < 1.08) return strand(x, y, d, 925);
      return grassPx(x, y, 0.02, 1);
    }
    case 'sand': {
      const d = Math.hypot((x - RING.x) / RING.rx, (y - RING.y) / RING.ry) + (vnoise(x, y, 9, 926) - 0.5) * 0.04;
      if (d < 0.66) return grassPx(x, y, 0, 2);
      const spar = Math.max(0, 1 - Math.abs(d - 0.84) / 0.1);
      return rampPx(x, y, HSAND, 927, (d < 0.7 ? -0.12 : 0) - 0.2 * Math.min(1, spar * 1.6) - (spar > 0 && vnoise(x, y, 2.4, 928) > 0.62 ? 0.1 : 0), 0.3);
    }
  }
  return grassPx(x, y, 0, 0);
}
function malaGrund() {
  const P = new Pix(TW, TH);
  use(P);
  const sk = cn(14, 930);
  for (let y = G.TOP - 8; y < TH; y++) for (let x = 0; x < TW; x++) {
    const m = M[y * MW + x];
    let c;
    if (m === GRAS) {
      const bryn = y < 82 ? smooth(82, 46, y + (sk(x, y) - 0.5) * 18) : 0;                           // skogsbrynet längst bak
      const sort = bryn > 0.5 ? 3 : inR(x, y, PICKNICK.r) ? 2 : (y > 470 || (y < 100 && bryn > 0.15) || (x < ENTRE.X + 30 && y > 420)) ? 1 : 0;
      c = grassPx(x, y, y < G.TOP ? -0.12 : 0, sort);
    } else if (m === GRUS) {
      c = gravel(x, y, 0xc2b08c, 931);
      const mitt = (G.GANG[0] + G.GANG[1]) / 2;
      if (y >= G.GANG[0] && y < G.GANG[1] && Math.abs(y - mitt) < 24 && vnoise(x, y, 26, 932) > 0.56) c = mul(c, 0.95);   // slitet mitt på
    } else if (m === TORG) {
      const lx = x % 12, ly = y % 8, id = hash((x / 12) | 0, (y / 8) | 0, 933);
      if (lx === 11 || ly === 7) c = hash(x, y, 934) > 0.65 ? mix(0x4a5a30, 0x5e7a3a, hash(x, y, 935)) : mul(0x6e6a62, 0.9 + hash(x, y, 936) * 0.16);
      else { c = mix(0xb0aca2, 0xa2a096, id); if (id > 0.85) c = mul(c, 0.88); if (ly === 0) c = mix(c, 0xffffff, 0.12); else if (ly === 6) c = mul(c, 0.9); if (lx === 0) c = mix(c, 0xffffff, 0.05); c = mul(c, 0.94 + hash(x, y, 937) * 0.1); c = mix(c, 0x8a8274, 0.08 + vnoise(x, y, 14, 938) * 0.22); }
    } else if (m === BROM) {
      const ly = (y - HAGN.damm.r[1]) % 5, lx = x - (BRO.x - 10);
      c = tone(P_TRA, (ly === 4 ? 0.12 : ly === 0 ? 0.86 : 0.62) - lx * 0.012 + (hash(x >> 2, (y / 5) | 0, 939) - 0.5) * 0.16, x, y);
      if (lx === 0 || lx === 20) c = P_TRA[1];
    } else if (m === RABATT) {
      c = rampPx(x, y, SOIL, 940, -0.05, 0.6);
    } else c = golv(x, y, HAGN[HAGNLISTA[m - GOLV]]);
    put(x, y, c);
  }
  return P;
}
// kanter: gräset står högre än grus, sand och jord (ljus kant uppåt, skugga nedåt) – och kantsten längs huvudgången
const los = (m) => m === GRUS || m === TORG || m === RABATT;
function malaKanter() {
  for (let y = G.TOP; y < TH - 2; y++) for (let x = 1; x < TW - 1; x++) {
    const i = y * MW + x, m = M[i];
    if (m !== GRAS) continue;
    if (los(M[i + MW])) { put(x, y, GR[hash(x, y, 950) > 0.5 ? 0 : 1]); shade(x, y + 1, 0.8); if (hash(x, y, 951) > 0.72) { put(x, y + 1, GR[1]); shade(x, y + 2, 0.86); } }
    else if (los(M[i - MW])) { if (hash(x, y, 952) > 0.3) put(x, y, GR[hash(x, y, 953) > 0.5 ? 5 : 4]); if (hash(x, y, 954) > 0.72) put(x, y - 1, GR[3]); }
    else if (los(M[i - 1])) { if (hash(x, y, 955) > 0.5) put(x, y, GR[4]); }
    else if (los(M[i + 1])) { if (hash(x, y, 955) > 0.4) put(x, y, GR[1]); shade(x + 1, y, 0.86); }
  }
  // kantstenen längs huvudgången (bryts där grenarna går ut)
  for (const [yk, ner] of [[G.GANG[0] - 1, false], [G.GANG[1], true]]) for (let x = ENTRE.X - 22; x < TW; x++) {
    if (at(x, yk + (ner ? 1 : -1)) !== GRAS || at(x, yk) !== GRUS && at(x, yk) !== GRAS) continue;
    const k = Math.floor(x / 7), lx = x % 7, b = pick(STONE, hash(k, yk, 956) * 5);
    put(x, yk, lx === 6 ? mul(b, 0.7) : mix(b, GRADDE, lx === 0 ? 0.3 : 0.16)); put(x, yk + (ner ? 1 : -1), lx === 6 ? mul(b, 0.6) : mul(b, ner ? 0.78 : 0.9));
    if (ner) shade(x + 1, yk + 2, 0.8); else shade(x, yk + 1, 0.86);
  }
}
// gräsets detaljer (Landets): strån, klöver, blommor, tuvor, stenar
function malaGras() {
  const gras = (x, y) => at(x, y) === GRAS;
  for (let y = G.TOP; y < TH; y++) for (let x = 1; x < TW - 1; x++) {
    if (!gras(x, y) || !gras(x, y - 1) || !gras(x, y - 2) || hash(x, y, 960) < 0.9) continue;
    const lean = hash(x, y, 961) < 0.3 ? -1 : hash(x, y, 961) > 0.7 ? 1 : 0;
    put(x, y, GR[1]); put(x, y - 1, GR[3]);
    if (hash(x, y, 962) > 0.4) put(x + lean, y - 2, GR[hash(x, y, 963) > 0.6 ? 5 : 4]);
  }
  for (let y = G.TOP + 4; y < TH - 2; y++) for (let x = 1; x < TW - 2; x++) {
    if (!gras(x, y) || hash(x, y, 964) < 0.96 || !gras(x + 1, y) || !gras(x, y + 1) || vnoise(x, y, 14, 965) < 0.7) continue;
    put(x, y, 0x5aa662); put(x + 1, y, 0x4c9658); put(x, y + 1, 0x3e8048); put(x + 1, y + 1, 0x2e6a3a);   // klöver
    if (hash(x, y, 966) > 0.88) put(x, y - 1, 0xecdcec);
  }
  for (let y = G.TOP + 6; y < TH - 1; y++) for (let x = 1; x < TW - 3; x++) {
    if (!gras(x, y) || !gras(x + 2, y) || !gras(x, y + 1)) continue;
    const h = hash(x, y, 967); if (h < 0.975) continue;
    const mv = vnoise(x, y, 34, 968) + (y > 470 ? 0.14 : 0);
    if (!(mv > 0.6 ? h > 0.994 - (mv - 0.6) * 0.022 : h > 0.9996)) continue;
    const q = hash(x, y, 969);
    if (q < 0.42) { put(x, y + 1, 0x3e7a34); if (q < 0.2) { put(x - 1, y, 0xf6f4ec); put(x, y, 0xf2c830); put(x + 1, y, 0xf6f4ec); put(x, y - 1, 0xf6f4ec); } else put(x, y, 0xf6f4ec); }
    else if (q < 0.64) { put(x, y, 0xf6d23a); put(x, y + 1, 0xc49a22); }
    else if (q < 0.76) { put(x, y, 0x9a7ae0); put(x, y + 1, 0x6a50b0); }
    else if (q < 0.88) { put(x, y, 0xe07aa2); put(x + 1, y, 0xc85a88); }
    else put(x, y, 0xfbe45a);
  }
  for (let k = 0; k < 90; k++) {
    const x = 20 + ((hash(k, 1, 970) * (TW - 40)) | 0), y = G.TOP + 30 + ((hash(k, 2, 970) * (TH - G.TOP - 40)) | 0), r = 1.2 + hash(k, 3, 970) * 1.8;
    let ok = true;
    for (let dy = -4; dy <= 4 && ok; dy += 2) for (let dx = -6; dx <= 6; dx += 2) if (!gras(x + dx, y + dy)) { ok = false; break; }
    if (!ok) continue;
    stone(x, y, r + 0.4, r * 0.7 + 0.3, pick(STONE, hash(k, 4, 970) * 5), 971 + k);
    if (hash(k, 5, 970) > 0.5) { put(x - r - 1, y + 1, GR[1]); put(x - r - 1, y, GR[4]); put(x + r + 1, y, GR[3]); }
  }
  // rabatterna: stenkant och blommor i tre färger (en blomma = ljus kronblad, mörkare mitt, ett grönt blad)
  for (const [rx, ry] of RABATTER) {
    for (let x = rx - 12; x <= rx + 12; x++) for (let y = ry - 5; y <= ry + 5; y++) { const d = Math.hypot((x - rx) / 11.5, (y - ry) / 4.5); if (d > 0.84 && d <= 1.06) put(x, y, d > 0.95 && y > ry ? STONE[2] : mix(STONE[3], GRADDE, y < ry ? 0.3 : 0)); }
    for (let k = 0; k < 16; k++) { const x = rx - 8 + ((k * 5) % 17), y = ry - 2 + ((k * 3) % 5), c = [[0xd82838, 0xf06a6a], [0xf2c830, 0xf8e070], [0xf6f4ec, 0xfff8ec], [0xb05ad0, 0xd08af0]][k % 4]; put(x, y + 1, 0x3e7a34); put(x, y, c[0]); put(x - 1, y, c[1]); put(x, y - 1, c[1]); }
    markSkugga(rx + 2, ry + 5, 12, 1.5, 0.82);
  }
  // picknickängen: en rutig filt, och slitna fläckar vid borden
  for (const [bx, by] of PICKNICK.bord) ellipse(bx, by + 4, 22, 7, (x, y, t) => { if (gras(x, y) && bayer(x, y) < (1 - t) * 1.2) put(x, y, rampPx(x, y, EARTH, 975, 0.1, 0.3)); });
  for (let y = 0; y < 12; y++) for (let x = 0; x < 22; x++) { const X = 1262 + x - (y >> 1), Y = 430 + y, ruta = ((x >> 2) + (y >> 1)) & 1; put(X, Y, y === 11 ? 0x8a1a1e : ruta ? (y & 1 ? 0xf0e8d8 : GRADDE) : (y & 1 ? 0xb82a2c : 0xd8383a)); }
  for (let x = 0; x < 22; x++) shade(1262 + x - 6, 442, 0.7);
}
// hagarnas detaljer: varje golv får sina egna saker
function malaHagar() {
  const inne = (x, y, id) => hagAt(x, y) === HAGN[id];
  const slitage = (cx, cy, rx, ry, seed, ramp, id) => ellipse(cx, cy, rx, ry, (x, y, t) => {
    if (!inne(x, y, id)) return;
    const q = 1 - t + (vnoise(x, y, 4, seed) - 0.5) * 0.5;
    if (q > 0.35 || bayer(x, y) < q * 2.2) put(x, y, rampPx(x, y, ramp, seed + 1, 0.05)); else if (q > 0) put(x, y, mix(get(x, y), 0xa8a860, 0.3));
  });
  const stig = (pts, wd, seed, id, ramp = EARTH) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.ceil(Math.hypot(bx - ax, by - ay)); for (let k = 0; k <= n; k++) { const cx = ax + (bx - ax) * k / n, cy = ay + (by - ay) * k / n; for (let d = -wd; d <= wd; d++) for (let e = -1; e <= 1; e++) { const x = Math.round(cx + e), y = Math.round(cy + d), q = 1 - Math.abs(d) / (wd + 0.6) + (vnoise(x, y, 5, seed) - 0.5) * 0.6; if (inne(x, y, id) && bayer(x, y) < q * 1.1) put(x, y, rampPx(x, y, ramp, seed + 1, -0.02, 0.4)); } } } };
  const tofs = (pal) => (x, y, s, big) => tuft(x, y, s, big, pal);
  const torrTuva = tofs([0x6a5424, 0x8a7030, 0xb89a48, 0xd8bc68]), morkTuva = tofs([0x163a1a, 0x225a24, 0x2e7430, 0x4a9a3e]);
  const stro = (id, n, seed, fn) => { const H = HAGN[id], [x0, y0, x1, y1] = H.r; for (let k = 0; k < n; k++) { const x = x0 + 6 + ((hash(k, 1, seed) * (x1 - x0 - 12)) | 0), y = y0 + 6 + ((hash(k, 2, seed) * (y1 - y0 - 12)) | 0); if (inne(x, y, id)) fn(x, y, k); } };
  // klappzoo: nött vid grinden, ladan och foderautomaten, en upptrampad stig, halm och getbajs
  { const g = HAGN.klapp.grind; slitage((g[0] + g[1]) / 2, HAGN.klapp.r[3] - 10, 34, 13, 980, EARTH, 'klapp'); slitage(LADA.x + 14, LADA.y + 10, 44, 13, 982, EARTH, 'klapp'); slitage(FODER.x + 6, FODER.y + 1, 18, 7, 984, EARTH, 'klapp');
    stig([[(g[0] + g[1]) / 2, HAGN.klapp.r[3] - 8], [300, 176], [250, 140], [LADA.x + 4, LADA.y + 6]], 2, 986, 'klapp');
    stig([[300, 176], [370, 150], [410, 120]], 1, 988, 'klapp');
    for (let k = 0; k < 90; k++) { const a = hash(k, 1, 990) * 6.28, r = hash(k, 2, 990) ** 1.4 * 26, x = Math.round(LADA.x - 16 + Math.cos(a) * r), y = Math.round(LADA.y + 6 + Math.sin(a) * r * 0.4); if (inne(x, y, 'klapp')) { const c = hash(k, 3, 990) > 0.5 ? 0xe0c870 : 0xc4a850; put(x, y, c); put(x + (k & 1 ? 1 : -1), y + (k % 3 ? 0 : 1), mul(c, 0.84)); } }
    stro('klapp', 14, 992, (x, y) => { put(x, y, 0x3a2a1a); put(x + 1, y, 0x4a3624); put(x + 1, y - 1, 0x5a4630); });
  }
  // aporna: ormbunkar, rötter, fallna löv och en sandig plätt under klätterställningen
  ellipse(KLATTER.x, KLATTER.y - 2, 46, 13, (x, y, t) => { if (inne(x, y, 'apor') && (t < 0.8 || bayer(x, y) < (1 - t) * 4)) put(x, y, rampPx(x, y, HSAND, 994, 0.05, 0.4)); });
  stro('apor', 70, 996, (x, y, k) => (k % 3 ? morkTuva(x, y, 997 + k, k % 4 === 0) : (put(x, y, [0xc86a2a, 0xd8a03a, 0x8a5a2a][k % 3]), put(x + 1, y, 0x6a4a2a))));
  // lejonen och girafferna: torra tuvor, sten, nött sand vid stängslet
  for (const [id, n, s] of [['lejon', 160, 1000], ['giraff', 180, 1002]]) {
    stro(id, n, s, (x, y, k) => { if (fbm(x, y, 40, 913) > 0.42) torrTuva(x, y, s + k, k % 3 === 0); });
    stro(id, 9, s + 1, (x, y, k) => stone(x, y, 1.6 + hash(k, 3, s) * 2.6, 1.2 + hash(k, 4, s) * 1.6, pick([0x9c7e58, 0xb09068, 0x8a7050], hash(k, 5, s) * 3), s + 10 + k));
    const [x0, , x1, y1] = HAGN[id].r;
    for (let x = x0 + 2; x < x1 - 2; x++) for (let y = y1 - 8; y < y1 - 1; y++) if (bayer(x, y) < (vnoise(x, y, 22, s + 3) - 0.42) * 3 - Math.abs(y - (y1 - 5)) * 0.25) put(x, y, rampPx(x, y, HSAND, s + 4, 0.06, 0.3));
  }
  // elefanterna: runda fotspår i leran, blöta stänk vid lerpölen, en hög hö vid tråget
  stro('elefant', 60, 1004, (x, y) => { if (!inEll(x, y, { x: LERPOL.x, y: LERPOL.y, rx: LERPOL.rx + 8, ry: LERPOL.ry + 6 }) && fbm(x, y, 30, 918) <= 0.6) ellipse(x, y, 2.4, 1.5, (px, py, t) => { if (t > 0.6) put(px, py, py < y ? EARTH[0] : EARTH[4]); else put(px, py, EARTH[1]); }); });
  for (let k = 0; k < 30; k++) { const a = hash(k, 1, 1006) * 6.28, x = Math.round(LERPOL.x + Math.cos(a) * (LERPOL.rx + 4 + hash(k, 2, 1006) * 8)), y = Math.round(LERPOL.y + Math.sin(a) * (LERPOL.ry + 3 + hash(k, 3, 1006) * 5)); if (inne(x, y, 'elefant')) { put(x, y, LERA[1]); put(x + 1, y, LERA[2]); } }
  for (let k = 0; k < 120; k++) { const a = hash(k, 1, 1008) * 6.28, r = hash(k, 2, 1008) ** 1.3 * 14, x = Math.round(1306 + Math.cos(a) * r), y = Math.round(206 + Math.sin(a) * r * 0.45); if (inne(x, y, 'elefant')) { const c = hash(k, 3, 1008) > 0.5 ? 0xd8c070 : hash(k, 3, 1008) > 0.2 ? 0xb89a48 : 0xf0dc90; put(x, y, c); put(x + 1, y - (k & 1), mul(c, 0.86)); } }
  // björnen: barr, ormbunkar, mossiga stenar, en fallen stock och blåbärsris
  stro('bjorn', 120, 1010, (x, y, k) => (k % 4 === 0 ? morkTuva(x, y, 1011 + k, true) : put(x, y, hash(x, y, 1012) > 0.5 ? 0x7a6238 : 0x4e4026)));
  stro('bjorn', 8, 1014, (x, y, k) => { stone(x, y, 2 + hash(k, 3, 1014) * 2.4, 1.4 + hash(k, 4, 1014) * 1.4, pick(STONE, hash(k, 5, 1014) * 5), 1015 + k); put(x - 1, y - 2, 0x5a8a3a); put(x, y - 2, 0x6a9a44); });
  for (const [sx, sy, len] of [[1712, 172, 34], [1858, 150, 28]]) {
    for (let x = sx; x < sx + len; x++) { shade(x + 1, sy + 3, 0.66); shade(x + 2, sy + 4, bayer(x, 0) < 0.5 ? 0.8 : 0.9); for (let j = -3; j <= 2; j++) put(x, sy + j, tone(P_TRA, 0.78 - (j + 3) * 0.14 + (hash(x >> 1, j, 1016) - 0.5) * 0.2 + ((x * 3 + j) % 7 === 0 ? -0.2 : 0), x, sy + j)); if (hash(x, 1, 1017) > 0.8) put(x, sy - 3, 0x5a8a3a); }
    for (let j = -3; j <= 2; j++) { put(sx + len, sy + j, j === -3 || j === 2 ? P_TRA[2] : j === 0 ? P_TRA[3] : P_TRA[4]); put(sx + len + 1, sy + j, P_TRA[1]); }
  }
  for (const [bx, by] of [[1700, 200], [1900, 120], [1760, 96], [1900, 196]]) { ellipse(bx, by, 7, 3.4, (x, y, t) => { if (!inne(x, y, 'bjorn')) return; const l = -(x - bx) * 0.12 - (y - by) * 0.3 + (hash(x, y, 1018) - 0.5) * 0.8; put(x, y, l > 0.5 ? 0x4a8a3a : t > 0.8 ? 0x1e4a22 : 0x2e6a2e); if (hash(x, y, 1019) > 0.82) put(x, y, 0x3a4ab0); }); markSkugga(bx + 2, by + 3, 7, 1.4, 0.75); }
  // pingvinerna: isflak med ljus överkant, snödrivor och fotspår, stenar vid bassängen
  stro('pingvin', 26, 1020, (x, y, k) => { if (!inEll(x, y, { x: BASSANG.x, y: BASSANG.y, rx: BASSANG.rx + 10, ry: BASSANG.ry + 8 })) { const w = 6 + ((hash(k, 3, 1020) * 8) | 0); for (let i = 0; i < w; i++) { put(x + i, y, IS[5]); put(x + i, y + 1, IS[4]); put(x + i, y + 2, IS[2]); } shade(x + w, y + 1, 0.86); } });
  stro('pingvin', 50, 1022, (x, y, k) => { if (!inEll(x, y, { x: BASSANG.x, y: BASSANG.y, rx: BASSANG.rx + 6, ry: BASSANG.ry + 5 })) { put(x, y, IS[1]); put(x + 2, y + 1, IS[1]); } });
  for (let k = 0; k < 10; k++) { const a = Math.PI * (0.1 + k / 10 * 0.8), x = Math.round(BASSANG.x + Math.cos(a) * (BASSANG.rx + 4)), y = Math.round(BASSANG.y - Math.sin(a) * (BASSANG.ry + 3)); stone(x, y, 2.4 + hash(k, 1, 1024) * 2, 1.6 + hash(k, 2, 1024), 0x8a96a2, 1025 + k); }
  for (let k = 0; k < 60; k++) { const x = BASSANG.x - BASSANG.rx + ((hash(k, 1, 1026) * BASSANG.rx * 2) | 0), y = BASSANG.y - BASSANG.ry + ((hash(k, 2, 1026) * BASSANG.ry * 2) | 0); if (ellD(x, y, BASSANG) < 0.85 && vnoise(x, y, 9, 1027) > 0.45) { put(x, y, 0xeaf8ff); put(x + 1, y, WAT[5]); } }
  // flamingodammen och ankdammen: vass längs stranden, näckrosor, glitter
  for (const id of ['flamingo', 'damm']) {
    const E = DAMM_E(HAGN[id]);
    for (let k = 0; k < 90; k++) { const x = Math.round(E.x - E.rx + hash(k, 1, 1030) * E.rx * 2), y = Math.round(E.y - E.ry + hash(k, 2, 1030) * E.ry * 2); if (ellD(x, y, E) < 0.85 && vnoise(x, y, 9, 1031) > 0.4) { put(x, y, 0xeaf8ff); put(x + 1, y, WAT[5]); } }
    for (let k = 0; k < 26; k++) {
      const a = hash(k, 1, 1032 + (id === 'damm' ? 1 : 0)) * 6.28, x = Math.round(E.x + Math.cos(a) * E.rx * 0.98), y0 = Math.round(E.y + Math.sin(a) * E.ry * 0.98);
      if (a > 3.6 && a < 5.8 && k % 3) continue;                                                // lite glesare mot norra stranden
      for (let j = 0; j < 4; j++) { const rx = x + ((hash(j, k, 1034) - 0.5) * 8) | 0, hgt = 5 + ((hash(j, k, 1035) * 6) | 0); shade(rx + 1, y0 + 1, 0.8); for (let q = 0; q < hgt; q++) put(rx, y0 - q, q < 2 ? 0x2f5a2a : q < hgt - 2 ? 0x4c8236 : 0x9ab050); if (hash(j, k, 1036) > 0.6) { put(rx, y0 - hgt, 0x6a4426); put(rx, y0 - hgt - 1, 0x543218); } }
    }
    if (id === 'damm') for (let k = 0; k < 22; k++) { const x = Math.round(E.x - E.rx * 0.8 + hash(k, 1, 1038) * E.rx * 1.6), y = Math.round(E.y - E.ry * 0.6 + hash(k, 2, 1038) * E.ry * 1.2); if (ellD(x, y, E) > 0.8 || Math.abs(x - BRO.x) < 16) continue; ellipse(x, y, 3, 1.8, (px, py, t) => { if (!(px === x + 1 && py <= y)) put(px, py, t > 0.7 ? 0x2e6a2e : py < y ? 0x5aa64a : 0x3e8a3a); }); if (k % 3 === 0) { put(x, y - 1, 0xf6c8dc); put(x - 1, y - 1, 0xf0a0c0); put(x, y - 2, GRADDE); } shade(x + 1, y + 2, 0.82); }
  }
  // ponnyringen: hovspår i spåret och en vattenbalja vid grinden
  for (let k = 0; k < 160; k++) { const a = k / 160 * 6.283, o = (k & 1 ? 0.04 : -0.04) + (hash(k, 1, 1040) - 0.5) * 0.06, x = Math.round(RING.x + Math.cos(a) * RING.rx * (0.84 + o)), y = Math.round(RING.y + Math.sin(a) * RING.ry * (0.84 + o)); put(x, y, HSAND[0]); put(x + 1, y, HSAND[0]); put(x + (k & 2 ? 1 : 0), y + 1, HSAND[4]); }
}
// staketen bakom och vid sidorna (framsidan ritar scenen)
function malaStaket(ctx) {
  for (const id of HAGNLISTA) {
    const H = HAGN[id], [x0, y0, x1, y1] = H.r, bak = H.norr ? y0 : y1, seed = (x0 * 7 + y0 * 3) | 0;
    const s = sida(y1 - y0, H.staket, seed + 31), s2 = sida(y1 - y0, H.staket, seed + 48);
    ctx.drawImage(s.img, x0 - s.ax, y0 - s.ay); ctx.drawImage(s2.img, x1 - 3 - s2.ax, y0 - s2.ay);
    const b = lopa(x1 - x0, H.staket, null, seed); ctx.drawImage(b.img, x0 - b.ax, bak - b.ay);
  }
  // parkstaketet: smidesräcke längs x = ENTRE.X, öppet vid grinden
  const r1 = sida(ENTRE.GRIND[0] - G.TOP, 'rack', 7), r2 = sida(TH - ENTRE.GRIND[1], 'rack', 9);
  ctx.drawImage(r1.img, ENTRE.X - 1 - r1.ax, G.TOP - r1.ay); ctx.drawImage(r2.img, ENTRE.X - 1 - r2.ax, ENTRE.GRIND[1] - r2.ay);
}
export function paintGround() {
  maska();
  const P = malaGrund();
  malaKanter(); malaGras(); malaHagar();
  const cv = P.flush();
  malaStaket(cv.getContext('2d'));
  M = null;
  return cv;
}
export const OPPETTEXT = () => $t`Öppet ${ENTRE.OPPET[0]}–${ENTRE.OPPET[1]}, entré ${ENTRE.PRIS} kr`;
