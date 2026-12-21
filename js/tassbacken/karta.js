// TASSBACKEN – kartan, marken och husen (Carl 2026-10-12: "bygg allting inklusive stadsdelarna").
// Djurens stadsdel väster om Linnéstaden: man går västerut på Pixelgatan förbi stadsgränsen
// (city.js) och kommer in i Tassbacken från ÖSTER – gatan (TASSGATAN) ligger på samma höjd som
// Pixelgatan (trottoarer 186–218 och 276–306, körbanan 218–276). Ett pixelkorn, ljuset från sydväst.
//
// Norr om gatan, från väster: DJURHEMMET Tassarnas hem, DJURKLINIKEN, UTSTÄLLNINGSHALLEN,
// KATTCAFÉ KURR, DJURTRIMMAREN Klipp & Klo och två bostadshus. Bakom husen stiger själva backen
// med små pastellhus (parallax). Söder om gatan: djurhemmets rastgård, DAMMEN med änderna,
// HUNDPARKEN med agilitybanan och TASSTORGET med kattstatyn som sprutar vatten; busshållplatsen
// TASSBACKEN (linjen till Marknadstorget). Tassavtryck i övergångsställena och på trottoarerna.
//
// Scenen (js/scenes/tassbacken.js) ritar: himlen + backen (parallax) → marken (paintGround, en gång)
// → husen, staketen, träden, djuren och folket y-sorterade → ljuset.
import { Pix, SMALL, BIG, text, textW, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { paintMark } from './mark.js';
import { $t } from '../core/i18n.js';

export const TW = 1680, TH = 520;
export const T = {
  BASE: 186, SIDEWALK_N: [186, 218], ROAD: [218, 276], SIDEWALK_S: [276, 306],
  LANES: [244, 271], TOP: 182, BOTTOM: 512,
};
// husen på norra sidan (fasaden står på BASE, dörren x0–x1); open = går att gå in i
export const HUS = {
  hem: { id: 'hem', namn: $t('DJURHEMMET'), x: 70, w: 210, h: 86, door: { x0: 166, x1: 188 } },
  klinik: { id: 'klinik', namn: $t('DJURKLINIKEN'), x: 310, w: 150, h: 78, door: { x0: 372, x1: 398 } },
  hall: { id: 'hall', namn: $t('UTSTÄLLNINGSHALLEN'), x: 490, w: 310, h: 104, door: { x0: 628, x1: 662 } },
  kafe: { id: 'kafe', namn: $t('KATTCAFÉ KURR'), x: 830, w: 160, h: 86, door: { x0: 900, x1: 920 } },
  trim: { id: 'trim', namn: $t('DJURTRIMMAREN'), x: 1020, w: 160, h: 96, door: { x0: 1088, x1: 1110 } },
  bo1: { id: 'bo1', x: 1210, w: 170, h: 104, door: { x0: 1286, x1: 1302 } },
  bo2: { id: 'bo2', x: 1410, w: 120, h: 92, door: { x0: 1462, x1: 1476 } },
};
export const HUSLISTA = ['hem', 'klinik', 'hall', 'kafe', 'trim', 'bo1', 'bo2'];
// söder om gatan
export const RASTGARD = [60, 330, 270, 452];             // djurhemmets rastgård (staket, hundkojor)
export const DAMM = { x: 450, y: 404, rx: 128, ry: 50 };  // dammen (ellips)
export const PARK = [740, 326, 1290, 492];                // hundparken (vitt staket, grind mot gatan)
export const GRIND = [1000, 1036];                        // hundparkens grind (norra staketet)
export const TORG = { x: 1450, y: 384, r: 66 };           // Tasstorget (rund stenläggning)
export const STATY = { x: 1450, y: 384 };                 // kattstatyn med fontänen
export const HALLPLATS = { x: 1572, y: 300 };             // busshållplatsen TASSBACKEN (södra trottoaren)
export const SKYLT = { x: 1640, y: 212 };                 // ortsskylten TASSBACKEN (norra trottoaren, östra kanten)
export const OVERGANG = [600, 1120];                      // övergångsställena (tassar i stället för ränder)
// agilitybanan i hundparken: hinder (x, y, typ)
export const AGILITY = [
  { x: 800, y: 380, typ: 'hopp' }, { x: 860, y: 430, typ: 'tunnel' }, { x: 940, y: 372, typ: 'slalom' },
  { x: 1060, y: 446, typ: 'vipp' }, { x: 1140, y: 380, typ: 'ring' }, { x: 1210, y: 440, typ: 'hopp' },
];
// träden (stadens träd ur props.js propKit): i gräset söder om gatan, och i galler längs södra trottoaren
export const TRAD = [
  [1612, 178, 'ek'], [1556, 174, 'bjork'],
  [30, 322, 'lind'], [292, 470, 'korsbar'], [700, 330, 'bjork'], [712, 478, 'ek'], [1320, 340, 'lonn'], [1330, 470, 'korsbar'], [1560, 350, 'lind'], [1600, 476, 'bjork'], [1660, 340, 'korsbar'], [1250, 506, 'ek'], [40, 496, 'lonn'], [620, 500, 'lind'],
].map(([x, y, kind]) => ({ x, y, kind }));
export const GALLERTRAD = [120, 360, 560, 820, 1180, 1360].map((x, i) => ({ x, y: T.SIDEWALK_S[1] - 6, kind: i % 2 ? 'korsbar' : 'lind' }));
export const BANKAR = [{ x: 380, y: 470 }, { x: 520, y: 470 }, { x: 1400, y: 440 }, { x: 1500, y: 440 }, { x: 1290, y: 300 }];
// gatlyktorna (norra trottoaren vid kantstenen) och småsakerna på trottoarerna
export const LYKTOR = [40, 300, 560, 820, 1060, 1320, 1600].map((x) => ({ x, y: T.SIDEWALK_N[1] - 3 }));
// södra sidan i full prakt (v0.133, js/tassbacken/park.js): parklyktor, buskar, andhuset, påsautomaten, hundfontänen,
// picknickkorgen och rastgårdens vattenho och däck; rabatterna runt torget och bryggan målas i marken
export const PARKLAMPOR = [[292, 322], [694, 462], [1380, 368], [1530, 334], [880, 318]].map(([x, y]) => ({ x, y }));
export const BUSKAR = [[600, 382, 'rosa'], [520, 500, 'bla'], [1372, 330, 'rodo'], [1528, 452, 'rosa'], [1640, 420, 'rodo'], [240, 488, 'bla'], [880, 502, 'rodo']].map(([x, y, typ]) => ({ x, y, typ }));
export const PARKPRYL = [{ typ: 'ankhus', x: 512, y: 400 }, { typ: 'pasar', x: 1048, y: 318 }, { typ: 'hundfontan', x: 1100, y: 345 }, { typ: 'korg', x: 1336, y: 421 }, { typ: 'ho', x: 120, y: 352 }, { typ: 'dack', x: 180, y: 430 }];
export const RABATTER = [[1395, 350], [1505, 350], [1395, 420], [1505, 420]].map(([x, y]) => ({ x, y }));
export const SMATT = [
  { typ: 'brandpost', x: 250, y: T.SIDEWALK_N[1] - 4 }, { typ: 'brandpost', x: 1250, y: T.SIDEWALK_N[1] - 4 },
  { typ: 'korg', x: 700, y: T.SIDEWALK_S[1] - 3 }, { typ: 'korg', x: 1500, y: T.SIDEWALK_N[1] - 4 }, { typ: 'korg', x: 470, y: T.SIDEWALK_N[1] - 4 },
  { typ: 'kafebord', x: 858, y: T.BASE + 16 }, { typ: 'kafebord', x: 962, y: T.BASE + 16 },
  { typ: 'pudel', x: 1083, y: T.BASE + 4 }, { typ: 'pudel', x: 1116, y: T.BASE + 4 },   // pudelbuskarna vid trimmarens dörr (hus.js)
  { typ: 'tavla', x: 889, y: T.BASE + 7 },                                              // kattcaféets gatupratare
  { typ: 'blomlada', x: 120, y: T.BASE + 4, w: 28, cols: ['red', 'white', 'yellow'] }, { typ: 'blomlada', x: 236, y: T.BASE + 4, w: 28, cols: ['red', 'white', 'yellow'] },
  { typ: 'skal', x: 930, y: T.BASE + 8 },
];

// gånghinder (fotavtryck)
export function hinder() {
  const o = [];
  for (const id of HUSLISTA) { const h = HUS[id]; o.push([h.x, T.BASE - 34, h.door.x0 - 1, T.BASE - 2], [h.door.x1 + 1, T.BASE - 34, h.x + h.w, T.BASE - 2]); }
  // gränderna mellan husen: backen (inte gåbar)
  o.push([0, 0, TW, T.BASE - 6]);
  // dammen (ellipsen som rader)
  for (let y = DAMM.y - DAMM.ry; y < DAMM.y + DAMM.ry; y += 4) { const w = DAMM.rx * Math.sqrt(Math.max(0, 1 - ((y + 2 - DAMM.y) / DAMM.ry) ** 2)); if (w > 2) o.push([DAMM.x - w, y, DAMM.x + w, y + 4]); }
  // staketen: rastgården (helt stängd tills djurhemmet öppnar) och hundparken (grind mot gatan)
  const fence = ([x0, y0, x1, y1], gap) => { for (const [ax, ay, bx, by] of [[x0, y0, x1, y0 + 3], [x0, y1 - 2, x1, y1 + 1], [x0, y0, x0 + 3, y1], [x1 - 3, y0, x1, y1]]) { if (gap && ay === y0) o.push([ax, ay, gap[0], by], [gap[1], ay, bx, by]); else o.push([ax, ay, bx, by]); } };
  fence(RASTGARD); fence(PARK, GRIND);
  for (const a of AGILITY) o.push([a.x - 12, a.y - 3, a.x + 12, a.y + 2]);
  o.push([STATY.x - 26, STATY.y - 8, STATY.x + 26, STATY.y + 9]);
  for (const t of TRAD) o.push([t.x - 4, t.y - 3, t.x + 5, t.y + 2]);
  for (const t of GALLERTRAD) o.push([t.x - 4, t.y - 3, t.x + 5, t.y + 2]);
  for (const b of BANKAR) o.push([b.x - 15, b.y - 4, b.x + 16, b.y + 1]);
  for (const l of LYKTOR) o.push([l.x - 2, l.y - 2, l.x + 3, l.y + 1]);
  for (const l of PARKLAMPOR) o.push([l.x - 2, l.y - 2, l.x + 3, l.y + 1]);
  for (const b of BUSKAR) o.push([b.x - 7, b.y - 3, b.x + 8, b.y + 1]);
  for (const p of PARKPRYL) if (p.typ !== 'ankhus' && p.typ !== 'korg' && p.typ !== 'dack') o.push([p.x - 4, p.y - 3, p.x + 5, p.y + 1]);
  for (const r of RABATTER) o.push([r.x - 11, r.y - 4, r.x + 12, r.y + 4]);
  for (const s of SMATT) o.push(s.typ === 'kafebord' ? [s.x - 8, s.y - 4, s.x + 9, s.y + 1] : s.typ === 'blomlada' ? [s.x - (s.w >> 1), s.y - 5, s.x + (s.w >> 1), s.y + 1] : [s.x - 3, s.y - 3, s.x + 4, s.y + 1]);
  return o;
}

// ---------------------------------------------------------------- backen (parallax bakom husen)
// En sluttning i tre terrasser (gråstensmurar) med små pastellhus: trä eller puts, tak med pannrader, skorstenar,
// fönster med vita bågar (tända på kvällen), dörrar med trappsteg, staket och grindar, träd, buskar, tvättlinor,
// växthus och gungor i trädgårdarna – och kyrktornet med urtavla, ljudluckor och en tass på flöjeln.
const BACKE = new Map();
export function backeCanvas(night) {
  if (BACKE.has(night)) return BACKE.get(night);
  const w = 1400, h = 120, P = new Pix(w, h);
  const N = (c) => (night ? mix(mul(c, 0.42), 0x101634, 0.3) : c);
  const px = (x, y, c) => { if (c != null) P.px(x, y, N(c)); }, rect = (x, y, ww, hh, c) => P.rect(x, y, ww, hh, N(c));
  const skugg = (x, y, f) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const i = (y * w + x) * 4, d = P.d; if (d[i + 3]) { d[i] *= f; d[i + 1] *= f; d[i + 2] *= f; } };   // (2026-12-21) slagskugga på gräset
  for (let x = 0; x < w; x++) {
    const ridge = 26 + Math.sin(x / 110) * 10 + Math.sin(x / 37) * 3;
    for (let y = Math.round(ridge); y < h; y++) {
      let c = mix(0x5a9a46, 0x4a8a3a, hash(x >> 1, y >> 1, 3));
      if (y - ridge < 2) c = mix(c, 0x9ad07a, 0.4);
      else if (((x >> 3) + (y >> 2)) % 2 === 0) c = mix(c, 0x6aaa52, 0.22);   // klippta gräsmattor i ränder
      px(x, y, c);
    }
  }
  // terrassmurarna (gråsten med fogar och en ljus avtäckning) under varje husrad
  for (let row = 0; row < 3; row++) for (let x = 0; x < w; x++) { const y0 = 55 + row * 24; for (let j = 0; j < 4; j++) px(x, y0 + j, j === 0 ? 0xd0cabe : j === 3 ? 0x4e5a3e : (x + (j & 1) * 3) % 6 === 0 ? 0x6a665e : mix(0x9a948a, 0xb4aea2, hash(x >> 1, j, 51))); }
  // trapporna upp mellan terrasserna
  for (const sx of [120, 410, 690, 980, 1250]) for (let y = 34; y < h; y++) { rect(sx, y, 5, 1, (y >> 1) & 1 ? 0xc8c0b2 : 0x9a9488); px(sx - 1, y, 0x6a665e); }
  const PAST = [0xf4c8d0, 0xf8e4a0, 0xb8e0d0, 0xc8d4f4, 0xf4d8b8, 0xe8c8f0, 0xf4f1ea, 0xc85a4a];
  const TAK = [0xb84a3a, 0x5a5a66, 0x8a4a3a, 0x3a5a7a, 0x4a7a5a];
  const trad = (x, yb, r, s) => {
    for (let i = -r + 1; i <= r + 2; i++) skugg(x + i, yb, 0.78);
    px(x, yb - 1, 0x4a3420); px(x, yb - 2, 0x5a3a20); px(x, yb - 3, 0x5a3a20);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j * 1.15); if (d > r + 0.3) continue; const v = 0.5 - i * 0.06 - j * 0.07 + (hash(x + i, j, s) - 0.5) * 0.3; px(x + i, yb - 3 - r + j, v > 0.62 ? 0x8ac85a : v > 0.42 ? 0x58a03a : v > 0.25 ? 0x3e7e2a : 0x2a5a1e); }
    if (hash(x, yb, s + 1) > 0.6) { const bc = [0xf4a8c8, 0xffffff, 0xd84a6a, 0xf8f0a0][(hash(x, s, 2) * 4) | 0]; for (let k = 0; k < 4; k++) px(x - r + 1 + ((hash(k, x, s) * r * 2) | 0), yb - 3 - r * 2 + 2 + ((hash(k, yb, s) * r * 1.6) | 0), bc); }
  };
  for (let row = 0; row < 3; row++) {
    const yb = 54 + row * 24;
    for (let x = 6 + row * 23; x < w - 40;) {
      const steg = 58 + ((hash(x, row, 5) * 30) | 0);
      const hw = 22 + ((hash(x, row, 6) * 14) | 0), hh = 12 + ((hash(x, row, 7) * 6) | 0), c = PAST[(hash(x, row, 8) * PAST.length) | 0], tc = TAK[(hash(x, row, 9) * TAK.length) | 0];
      const tra = hash(x, row, 12) > 0.45, top = yb - hh;
      // slagskuggan åt höger på gräset (ljuset uppifrån vänster) – husen står på marken i stället för att sväva
      for (let j = 2; j < hh + 1; j++) { skugg(x + hw, top + j, 0.7); skugg(x + hw + 1, top + j + 1, 0.8); if ((j & 1) === 0) skugg(x + hw + 2, top + j + 1, 0.88); }
      // väggen: trä (stående panel med vita knutar) eller puts; skuggsidan till höger, skugga under takfoten
      for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) { let k = c; if (tra && i % 3 === 2) k = mul(c, 0.9); if (i === hw - 1) k = mul(c, 0.78); if (j < 2) k = mul(k, 0.86); if (tra && (i === 0 || i === hw - 2)) k = 0xf4f1ea; px(x + i, top + j, k); }
      // taket: pannrader, takfot, skorsten (och ibland en takkupa)
      for (let j = 0; j < 8; j++) { const ww = hw + 4 - j * 2; if (ww <= 0) break; for (let i = 0; i < ww; i++) { const X = x - 2 + j + i; let k = tc; if (j % 2 === 1) k = mul(tc, 0.85); if ((X + j) % 4 === 0) k = mul(k, 0.9); if (i === 0) k = mix(k, 0xffffff, 0.15); if (i === ww - 1) k = mul(k, 0.7); px(X, top - 1 - j, j === 0 ? mul(tc, 0.62) : k); } }
      const sx = x + hw - 7; rect(sx, top - 7, 3, 5, 0x8a5a4a); px(sx, top - 7, 0xa87a6a); rect(sx - 1, top - 8, 5, 1, 0x5a4a44);
      if (hw > 30 && hash(x, row, 13) > 0.5) { const kx = x + 6, lit = night && hash(kx, row, 3) > 0.4; rect(kx, top - 5, 6, 4, c); px(kx + 5, top - 5, mul(c, 0.8)); for (let i = 0; i < 8; i++) px(kx - 1 + i, top - 6, mul(tc, 0.75)); P.px(kx + 2, top - 4, lit ? 0xf8d878 : N(0x4a6a90)); P.px(kx + 3, top - 4, lit ? 0xf8d878 : N(0x6a8ab0)); }
      // fönstren: vita bågar med mittpost och fönsterbänk – blomlådor under en del
      const dorrX = x + (hw >> 1) - 1;
      for (let i = x + 3; i < x + hw - 5; i += 7) {
        if (Math.abs(i + 2 - (dorrX + 1)) < 4) continue;
        const lit = night && hash(i, row, 4) > 0.42;
        rect(i, top + 3, 5, 6, 0xf4f1ea);
        for (let jj = 0; jj < 4; jj++) for (let ii = 0; ii < 3; ii++) P.px(i + 1 + ii, top + 4 + jj, lit ? (jj < 2 ? 0xffe8a0 : 0xf0b860) : night ? 0x1c2a44 : (jj === 0 ? 0x9ab8d8 : ii === 0 && jj === 1 ? 0xd0e4f4 : 0x5a7ca4));
        for (let jj = 0; jj < 4; jj++) px(i + 2, top + 4 + jj, 0xf4f1ea);
        rect(i - 1, top + 9, 7, 1, 0xd8d2c4);
        if (hash(i, row, 14) > 0.6) for (let ii = 0; ii < 5; ii++) px(i + ii, top + 10, (ii & 1) ? [0xd84a6a, 0xf8f0a0, 0xffffff][(hash(i, ii, 2) * 3) | 0] : 0x3e7e2a);
      }
      // dörren med karm och trappsteg (ibland ett litet skärmtak)
      rect(dorrX - 1, yb - 7, 5, 7, 0xf4f1ea); rect(dorrX, yb - 6, 3, 6, mul(c, 0.5)); px(dorrX + 2, yb - 3, 0xe8c050); rect(dorrX - 1, yb, 5, 1, 0xb0aa9e);
      if (hash(x, row, 15) > 0.5) for (let i = 0; i < 7; i++) px(dorrX - 2 + i, yb - 8, mul(tc, 0.8));
      // staketet framför (vitt eller brunt) med en öppning vid dörren
      const fc = hash(x, row, 16) > 0.5 ? 0xf4f1ea : 0x8a5a30;
      for (let i = x - 4; i < x + hw + 4; i++) { if (Math.abs(i - dorrX - 1) < 3) continue; px(i, yb - 2, fc); if (i % 2 === 0) { px(i, yb - 3, fc); px(i, yb - 1, fc); } }
      // trädgården fram till nästa hus: ett träd och en tvättlina, ett växthus, en gunga eller buskar
      const gx = x + hw + 6, ledigt = steg - hw - 10, g = hash(x, row, 17);
      if (ledigt > 10) {
        trad(gx + 4, yb, 4 + ((hash(x, row, 18) * 3) | 0), x + row);
        if (g < 0.3 && ledigt > 24) { const lx = gx + 11; for (let yy = yb - 6; yy < yb - 1; yy++) { px(lx, yy, 0x8a7a6a); px(lx + 10, yy, 0x8a7a6a); } for (let i = 1; i < 10; i++) px(lx + i, yb - 6, 0xd8d4ca); [0xf06aa0, 0x3a7bd5, 0xffffff].forEach((cc, k) => rect(lx + 2 + k * 3, yb - 5, 2, 2 + (k & 1), cc)); }
        else if (g < 0.5 && ledigt > 22) { const vx = gx + 12; for (let j = 0; j < 5; j++) for (let i = 0; i < 8; i++) px(vx + i, yb - 6 + j, j === 0 || i === 0 || i === 7 ? 0xd8e8e0 : (i + j) % 3 === 0 ? 0xc8e4d8 : 0x8ac8a8); for (let i = 1; i < 7; i++) px(vx + i, yb - 7 - (i < 4 ? i - 1 : 6 - i), 0xd8e8e0); }
        else if (g < 0.65 && ledigt > 20) { const s2 = gx + 12; for (let j = 0; j < 7; j++) { px(s2 + (j >> 1), yb - 1 - j, 0x3a7bd5); px(s2 + 8 - (j >> 1), yb - 1 - j, 0x3a7bd5); } for (let i = 3; i < 6; i++) px(s2 + i, yb - 7, 0x3a7bd5); px(s2 + 4, yb - 6, 0x8a7a6a); px(s2 + 4, yb - 5, 0x8a7a6a); rect(s2 + 3, yb - 4, 3, 1, 0xd84a3a); }
        else if (ledigt > 18) for (let k = 0; k < 3; k++) { const bx2 = gx + 11 + k * 4; for (let j = 0; j < 3; j++) for (let i = -1; i <= 1; i++) if (!(j === 2 && i)) px(bx2 + i, yb - 2 - j, hash(bx2 + i, j, 9) > 0.5 ? 0x3e7e2a : 0x58a03a); px(bx2, yb - 4, [0xd84a6a, 0xf8f0a0, 0xf4a8c8][k]); }
      }
      rect(x, yb + 1, hw, 1, 0x3a6a2e);
      x += steg;
    }
  }
  // kyrktornet på krönet: vit puts, urtavla, ljudluckor, ärgad kopparspira och en tass på flöjeln
  const kx = 820, ky = 40;
  for (let j = 0; j < 34; j++) for (let i = 0; i < 14; i++) px(kx + i, ky + j, i === 13 ? 0xc8c4b8 : i === 0 ? 0xffffff : j % 8 === 7 ? 0xe0dcd2 : 0xf4f1ea);
  for (let j = 0; j < 3; j++) rect(kx - 1, ky + j, 16, 1, j === 0 ? 0xffffff : 0xd8d4ca);
  for (let j = 0; j < 18; j++) { const half = Math.max(0, 8 - (j >> 1)); for (let i = -half; i < half; i++) px(kx + 7 + i, ky - 1 - j, (i + 20) % 3 === 0 ? 0x2a6a5a : i < -half + 2 ? 0x7ac8b0 : 0x4a8a7a); }
  for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const d = Math.hypot(i - 2, j - 2); if (d < 2.6) px(kx + 5 + i, ky + 5 + j, d > 1.8 ? 0x2a2a30 : 0xfaf6ea); }
  px(kx + 7, ky + 6, 0x2a2a30); px(kx + 8, ky + 7, 0x2a2a30);
  for (const sx of [kx + 3, kx + 8]) for (let j = 0; j < 6; j++) for (let i = 0; i < 3; i++) px(sx + i, ky + 14 + j, j % 2 ? 0x2a3448 : 0x5a5a66);
  P.rect(kx + 5, ky + 24, 4, 6, night ? 0xf8d878 : N(0x6a8ab0)); px(kx + 7, ky + 24, 0xf4f1ea);
  rect(kx + 4, ky + 30, 6, 4, 0x6a4a2a);
  P.vl(kx + 7, ky - 24, 6, N(0x3a3a3e)); px(kx + 7, ky - 25, 0xd8b040);
  for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [-2, -2], [0, -3], [2, -2]]) px(kx + 7 + dx, ky - 28 + dy, 0xd8b040);   // tassen
  const cv = P.flush(); BACKE.set(night, cv); return cv;
}

// ---------------------------------------------------------------- marken (en gång)
// Omritad 2026-12-21 (js/tassbacken/mark.js): Landets gräsramp, tuvor, blommor och stigar, stadens trottoarer,
// kantsten, rännstenar och asfalt med lagningar, sprickor och brunnar, dammen med stenkant, vass och ljuskant.
// ett tassavtryck (trampdyna + fyra tår) centrerat i (x, y)
const TASS = ['.#.#.', '#...#', '.###.', '#####', '.###.'];
function tass(P, x, y, c, a = 1) { TASS.forEach((r, j) => { for (let i = 0; i < 5; i++) if (r[i] === '#') P.px(x - 2 + i, y - 2 + j, c, a); }); }
export function paintGround() {
  return paintMark({
    TW, TH, T, HUS, HUSLISTA, RASTGARD, DAMM, PARK, GRIND, TORG, OVERGANG, RABATTER, TRAD, BANKAR, AGILITY, HALLPLATS,
    TRAPPOR: [292, 474, 812, 1002, 1194, 1394, 1548],     // trapporna upp i backen mellan husen
    BRYGGA: [413, 348, 427, 381],                          // bryggan ut i dammen där grusgången slutar
    // grusgångarna [x0, y0, x1, y1, halva bredden]: från trottoaren till dammen, grinden och torget, runt dammen
    STIGAR: [[300, 330, 610, 330, 5], [610, 330, 680, 470, 5], [300, 330, 290, 470, 5], [290, 470, 680, 470, 5], [1300, 380, 1384, 384, 5],
      [420, 306, 420, 349, 7], [GRIND[0] + 18, 306, GRIND[0] + 18, 334, 15], [1450, 306, 1450, 340, 11]],
  });
}

// ---------------------------------------------------------------- husen
// Fasaderna målas i js/tassbacken/hus.js (v0.133: husen i full prakt – husBild, husLiv, husSken).
// husbildens övre vänstra hörn i världen
export const husPos = (id) => { const H = HUS[id]; return { x: H.x - 8, y: T.BASE + 4 - (H.h + 44) }; };
export { tass };
