// HEMMEN INNE – golv, väggar, lister, fönster, gardiner och lampor för de finare bostäderna
// (Lägenheten, Radhuset, Villan, Gården och Takvåningen). Lilla rummet, husvagnen, Förortsettan och
// badrummen har egna målare i room.js och går inte hit.
//
// Samma hantverk som nya Landet (js/landet/*) och staden: platta ytor med en tonramp på 3–5 toner,
// ljuset uppifrån vänster (ljus kant uppe/vänster, mörk nere/höger), konturer i en mörkare ton av
// grannfärgen och inget brus – varje bräda, platta och tegelsten har EN ton, och mönstren i tapeterna
// är små ritade motiv. Allt målas en gång in i rummets bakgrund (buildBg i room.js cachar bilden per
// dag/kväll/natt), så inget av detta kostar något per bildruta.
//
// Varje delrum i PLANS (room.js) har ett stil-namn (stil: 'lag-vardag' …) som pekar hit. Möblerna,
// dörrarna, fönstrens lägen, klickytorna och gånghindren ändras inte – det här är bara bakgrunden.
import { mix, mul, hash } from '../core/floor-pix.js';

const CREAM = 0xfff4e0;
// ramp ur en färg: mörkast → ljusast (index 3 = färgen själv)
export const ramp = (c) => [mul(c, 0.6), mul(c, 0.76), mul(c, 0.88), c, mix(c, CREAM, 0.3)];

// ---------------------------------------------------------------- paletterna
const EK = [0x6a4424, 0x8e6034, 0xb07e48, 0xc89a5e, 0xdcb67c];          // ekparkett
const VALNOT = [0x5a3a24, 0x7a5232, 0x946840, 0xa87c4e, 0xc09662];      // honungsfärgad fiskben (villans sovrum)
const ASK = [0x8c7454, 0xae936c, 0xc6ab82, 0xd8c098, 0xeadab6];         // ljus laminat (radhuset)
const FURU = [0x7a4a22, 0x9c6430, 0xb87e42, 0xcc9656, 0xe0b274];        // breda furugolv (gården)
const EKLJUS = [0x9a8264, 0xb8a080, 0xcdb896, 0xdecaa8, 0xeee0c4];      // vitoljad ek (takvåningen)
const KALK = [0x9a8e7c, 0xbcb09a, 0xd2c8b2, 0xe0d8c2, 0xf0eada];        // kalksten (villan)
const MARMV = [0x9c988e, 0xc4c0b6, 0xdedad0, 0xeeebe2, 0xfbf8ef];       // vit marmor (schackrutor)
const MARMS = [0x2c3832, 0x3a4840, 0x4a5a50, 0x5a6c60, 0x7a8c7c];       // grön marmor
const TEGEL = [0x5e2414, 0x80361e, 0x9c4828, 0xb45c34, 0xca784c];       // tegelgolvet (lantköket)
const TEAK = [0x4e2e1c, 0x86552f, 0xa8713f, 0xbf8750, 0xd8a86c];        // teakdäck med svart drev (husbåten)
const FOG = [0x8a7e6a, 0x9e9482, 0xbab09c];                              // fogbruket
const TERR = [0x8e9494, 0xb2b6b4, 0xcacecb, 0xdadcd8, 0xeceee9];        // terrazzo (takvåningens kök)
const LIST = [0x8a8476, 0xb4ae9f, 0xd4cebf, 0xe9e5d8, 0xfaf6ea];        // vitmålade lister och karmar
const MASS = [0x5a3c0c, 0x8a6418, 0xc0922c, 0xe6be4c, 0xfff0a0];        // mässing
const JARN = [0x1c1e22, 0x2c3036, 0x40464e, 0x5a626c, 0x7a848e];        // smide
const ELEM = [0x9c988c, 0xc4c0b4, 0xdcd8cc, 0xeceae0, 0xfaf8f0];        // elementen
const KAKV = [0x9aa2a2, 0xc2c8c6, 0xdee2de, 0xeef0ec, 0xfcfdfa];        // vitt kakel
const BLAD = [0x1e3a1c, 0x2c5426, 0x3e7234, 0x569244, 0x7ab25a];
const KRUKA = [0x6a2a14, 0x8e3e1e, 0xb0582c, 0xc8744a, 0xdc9468];

// ---------------------------------------------------------------- stilarna
// golv: typ + palett · vagg: tapetens mönster (m = motivfärger) · panel: bröstpanelen · list: lister/karmar
// gardin: färg + typ · lampa: taklampan · element: radiatorer under fönstren · extra: en fast sak på väggen
const STIL = {
  // Lägenheten: sekelskifte – fiskbensparkett, randig tapet, vit bröstpanel med fyllningar, stuckatur och kristallkrona
  'lag-vardag': { golv: { typ: 'fisk', p: EK }, vagg: { typ: 'rand', m: [0x56708a] }, panel: { typ: 'ram', c: 0xe2ddd0 }, list: LIST, stuck: true,
    gardin: { c: 0xc89a3a, typ: 'drapa' }, lampa: 'krona', element: true, sill: 'kruka' },
  'lag-sov': { golv: { typ: 'plank', p: EK, h: 5, L: 46 }, vagg: { typ: 'blom', m: [0xd8a8c0, 0xf4e0a0, 0x6e8a62] }, panel: { typ: 'ram', c: 0xe2ddd0 }, list: LIST, stuck: true,
    gardin: { c: 0xd88a9a, typ: 'drapa' }, lampa: 'pendel', lampC: 0xe8c0c8, element: true },
  // Radhuset: ljus laminat, spaljétapet, enkla lister, rutiga gardiner, glob-lampor
  'rad-vardag': { golv: { typ: 'plank', p: ASK, h: 6, L: 58 }, vagg: { typ: 'romb', m: [0xb8a47e, 0x9c8a66] }, panel: { typ: 'slat', c: 0xece6d6 }, list: LIST,
    gardin: { c: 0x6a8a58, typ: 'rutig' }, lampa: 'glob', element: true, sill: 'kruka' },
  'rad-sov': { golv: { typ: 'plank', p: ASK, h: 6, L: 58 }, vagg: { typ: 'rand2', m: [0x8ea2b4] }, panel: null, list: LIST,
    gardin: { c: 0x3e5a86, typ: 'drapa' }, lampa: 'pendel', lampC: 0xe8e4d6, element: true },
  // Villan: kalksten, damasktapet, hög bröstpanel, mässingslampetter och kristallkrona
  'villa-vardag': { golv: { typ: 'kalk', p: KALK }, vagg: { typ: 'damask', m: [0xb09c7a] }, panel: { typ: 'ram', c: 0x8a7656 }, list: LIST, stuck: true,
    gardin: { c: 0x8a2a2a, typ: 'drapa' }, lampa: 'krona', lampetter: true, element: true, extra: 'tavla' },
  'villa-sov': { golv: { typ: 'fisk', p: VALNOT }, vagg: { typ: 'blom', m: [0xf0d8dc, 0xe8c870, 0x7a8a68] }, panel: { typ: 'ram', c: 0xe2d8d2 }, list: LIST, stuck: true,
    gardin: { c: 0xece2cc, typ: 'drapa' }, lampa: 'krona', element: true, sill: 'ljus' },
  'villa-kok': { golv: { typ: 'schack' }, vagg: { typ: 'slat0' }, panel: { typ: 'kakel', c: 0xeef0ec }, list: LIST,
    gardin: { c: 0x5a7a4a, typ: 'kafe' }, lampa: 'pendel', lampC: 0x3e5a4a, lampor: 2, element: false, extra: 'tallrikar', sill: 'kruka' },
  // Gården: breda furugolv med kvistar och spik, pärlspont, schablonmålad tapet, rutiga gardiner och lyktor
  'gard-vardag': { golv: { typ: 'plank', p: FURU, h: 7, L: 70, furu: true }, vagg: { typ: 'schablon', m: [0xa0602e, 0x5a7a44] }, panel: { typ: 'parspont', c: 0x7a9070 }, list: FURU,
    gardin: { c: 0xb83a2e, typ: 'rutig' }, lampa: 'lykta', element: false, extra: 'bonad', sill: 'pelargon' },
  'gard-sov': { golv: { typ: 'plank', p: FURU, h: 7, L: 70, furu: true }, vagg: { typ: 'blom', m: [0xf4f0e0, 0xe8b84a, 0x5a7a4a] }, panel: { typ: 'parspont', c: 0xe0d8c4 }, list: FURU,
    gardin: { c: 0x4a6aa0, typ: 'rutig' }, lampa: 'glob', element: false, sill: 'pelargon' },
  'gard-kok': { golv: { typ: 'tegel' }, vagg: { typ: 'parspont' }, panel: { typ: 'parspont', c: 0x6a8a90 }, list: FURU,
    gardin: { c: 0xb83a2e, typ: 'kafe' }, lampa: 'lykta', element: false, extra: 'tallrikar', sill: 'pelargon' },
  // Husbåten: teakdäck på golvet, liggande båtpanel, bröstpanel i mahogny eller pärlspont, mässingslyktor
  'bat-vardag': { golv: { typ: 'plank', p: TEAK, h: 5, L: 84 }, vagg: { typ: 'bord' }, panel: { typ: 'ram', c: 0x9a5c34 }, list: MASS,
    gardin: null, lampa: 'lykta', element: false, extra: 'ratt' },
  'bat-sov': { golv: { typ: 'plank', p: TEAK, h: 5, L: 84 }, vagg: { typ: 'bord' }, panel: { typ: 'parspont', c: 0xe6e0d0 }, list: LIST,
    gardin: null, lampa: 'lykta', element: false, extra: 'sjokort' },
  'bat-kok': { golv: { typ: 'plank', p: TEAK, h: 5, L: 84 }, vagg: { typ: 'bord' }, panel: { typ: 'kakel', c: 0xeef0ec }, list: LIST,
    gardin: null, lampa: 'lykta', lampor: 2, element: false, extra: 'livboj' },
  // Takvåningen: breda vitoljade ekplankor, slät puts, ribbpanel i ek, skuggfog i stället för list
  'tak-vardag': { golv: { typ: 'plank', p: EKLJUS, h: 8, L: 120 }, vagg: { typ: 'puts' }, panel: { typ: 'ribbor', c: 0xb8956a, hog: 22 }, list: null, modern: true,
    gardin: null, lampa: null, element: false, extra: 'konst' },
  'tak-sov': { golv: { typ: 'fisk', p: EKLJUS }, vagg: { typ: 'puts' }, panel: { typ: 'ribbor', c: 0x8a6a4a, hog: 26 }, list: null, modern: true,
    gardin: { c: 0xd8d0c0, typ: 'lin' }, lampa: null, element: false, extra: 'konst' },
  'tak-kok': { golv: { typ: 'terrazzo' }, vagg: { typ: 'puts' }, panel: { typ: 'storkakel', c: 0x5a6a66 }, list: null, modern: true,
    gardin: null, lampa: 'pendel', lampC: 0x2a2e36, lampor: 3, element: false },
};
export const hemStil = (namn) => STIL[namn] || null;

// ---------------------------------------------------------------- små pennor
const fyll = (P, x0, y0, x1, y1, fn) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const c = fn(x, y); if (c != null) P.px(x, y, c); } };
const pick = (pal, i) => pal[Math.max(0, Math.min(pal.length - 1, i))];
// sken i två platta steg (inga övergångar)
function sken(P, cx, cy, rx, ry, c, a) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const t = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (t < 1) P.px(x, y, c, t < 0.55 ? a : a * 0.5);
  }
}
function spr(P, x, y, rows, pal) { rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const k = r[i]; if (k !== '.') P.px(x + i, y + j, pal[k]); } }); }

// ================================================================ GOLVEN
// golvet målas från WALL_Y ner till FH över hela bredden
export function paintHemGolv(P, st, WALL_Y, FW, FH) {
  const g = st.golv, T = g.p;
  fyll(P, 0, WALL_Y, FW, FH, (x, y) => {
    const fy = y - WALL_Y;
    switch (g.typ) {
      case 'fisk': return golvFisk(x, fy, T);
      case 'plank': return golvPlank(x, fy, T, g.h, g.L, g.furu);
      case 'kalk': return golvKalk(x, fy, T);
      case 'schack': return golvSchack(x, fy);
      case 'tegel': return golvTegel(x, fy);
      case 'terrazzo': return golvTerrazzo(x, fy);
      default: return T[3];
    }
  });
}
// fiskben: kolumner 8 px breda, stavarna lutar åt var sitt håll i varannan kolumn
function golvFisk(x, fy, T) {
  const c = x >> 3, lx = x & 7;
  const v = fy * 2 + ((c & 1) ? lx : 7 - lx);
  const row = Math.floor(v / 12), k = v % 12;
  const h = hash(c, row, 41);
  const base = h < 0.3 ? 2 : 3;
  if (lx === 0) return k < 2 ? T[0] : T[1];   // fogen mellan kolumnerna
  if (k < 2) return T[1];                       // stavens ände (mörk fog)
  if (k < 4 && base === 3 && lx < 4) return T[4]; // ljus kant efter fogen (ljuset uppifrån vänster)
  return T[base];
}
// bräder i rader: h = brädans höjd, L = längden; furu = kvistar och spikhuvuden
function golvPlank(x, fy, T, h, L, furu) {
  const r = Math.floor(fy / h), ly = fy - r * h;
  const off = Math.floor(hash(r, 3, 42) * L);
  const bx = Math.floor((x + off) / L), lx = x + off - bx * L;
  const hv = hash(bx, r, 43);
  const base = hv < 0.34 ? 2 : 3;
  if (ly === h - 1) return T[0];                // fogen under brädan
  if (lx === 0) return T[1];                    // skarven
  if (ly === 0 || lx === 1) return pick(T, base + 1);
  if (furu) {
    if ((lx === 3 || lx === L - 3) && (ly === 1 || ly === h - 2)) return T[0];   // spikhuvudena vid skarven
    if (hash(bx, r, 44) > 0.72) {                // en kvist
      const kx = 8 + Math.floor(hash(bx, r, 45) * (L - 16)), ky = h >> 1;
      if (ly === ky && lx >= kx && lx <= kx + 2) return lx === kx + 1 ? T[0] : T[1];
      if (ly === ky - 1 && lx === kx + 1) return pick(T, base - 1);
    }
  }
  // ådring: korta streck i brädans mitt
  if (ly === (h >> 1) - (hash(bx, r, 46) > 0.5 ? 1 : 0) && hash(bx * 13 + (lx >> 3), r, 47) > 0.72) return pick(T, base - 1);
  return T[base];
}
// kalksten: stora plattor i förband, ljus överkant, en fossil eller ett ådrigt streck här och där
function golvKalk(x, fy, T) {
  const H = 21, W = 46;
  const r = Math.floor(fy / H), ly = fy - r * H;
  const off = (r & 1) ? 23 : 0;
  const bx = Math.floor((x + off) / W), lx = x + off - bx * W;
  const hv = hash(bx, r, 51);
  const base = hv < 0.3 ? 2 : 3;
  if (ly === H - 1 || lx === W - 1) return T[1];
  if (ly === 0 || lx === 0) return T[4];
  const fx = 6 + Math.floor(hash(bx, r, 52) * (W - 14)), fyy = 4 + Math.floor(hash(bx, r, 53) * (H - 9));
  if (hv > 0.55 && ((ly === fyy && lx >= fx && lx <= fx + 2) || (ly === fyy - 1 && lx === fx + 1))) return pick(T, base - 1);   // fossilen
  if (hv < 0.2 && ly - 2 === Math.floor((lx - fx) * 0.4) && lx > fx && lx < fx + 10) return pick(T, base - 1);                  // ådringen
  return T[base];
}
// schackrutigt marmorgolv (villans kök)
function golvSchack(x, fy) {
  const TW = 16, TH = 10;
  const tx = Math.floor(x / TW), ty = Math.floor(fy / TH), lx = x - tx * TW, ly = fy - ty * TH;
  const T = (tx + ty) & 1 ? MARMS : MARMV;
  if (lx === TW - 1 || ly === TH - 1) return T === MARMV ? MARMV[1] : MARMS[0];
  if (lx === 0 || ly === 0) return T[4];
  if (T === MARMV && hash(tx, ty, 54) > 0.4) { const v0 = Math.floor(hash(tx, ty, 55) * 8); if (lx - 2 === v0 + Math.floor(ly * 0.8)) return MARMV[2]; }
  if (T === MARMS && hash(tx, ty, 56) > 0.5) { const v0 = Math.floor(hash(tx, ty, 57) * 8); if (lx - 3 === v0 + Math.floor(ly * 0.6)) return MARMS[3]; }
  return T[3];
}
// tegelgolv i korgflätning: block om 12×8 med två liggande eller tre stående stenar
function golvTegel(x, fy) {
  const BW = 18, BH = 12;
  const bxi = Math.floor(x / BW), byi = Math.floor(fy / BH), lx = x - bxi * BW, ly = fy - byi * BH;
  let sten, sx, sy;
  if ((bxi + byi) & 1) { if (ly % 6 === 5 || lx === BW - 1) return FOG[0]; sten = Math.floor(ly / 6); sx = lx; sy = ly % 6; }
  else { if (lx % 6 === 5 || ly === BH - 1) return FOG[0]; sten = Math.floor(lx / 6) + 2; sx = lx % 6; sy = ly; }
  const hv = hash(bxi * 5 + sten, byi, 58);
  const base = hv < 0.25 ? 1 : hv < 0.9 ? 2 : 3;
  if (sy === 0) return TEGEL[base + 1];
  return TEGEL[base];
}
// terrazzo: stora plattor, ljus fog, små stenflisor
const FLIS = [0x7a6a5a, 0xb4a898, 0x5e686c, 0xc8a48a, 0x9aa6a0];
function golvTerrazzo(x, fy) {
  const W = 48, H = 24;
  const r = Math.floor(fy / H), ly = fy - r * H, bx = Math.floor(x / W), lx = x - bx * W;
  if (lx === W - 1 || ly === H - 1) return TERR[1];
  if (lx === 0 || ly === 0) return TERR[4];
  const h = hash(x >> 1, fy, 59);
  if (h > 0.982) return FLIS[Math.floor(hash(x >> 1, fy, 60) * FLIS.length)];
  return TERR[3];
}

// ================================================================ VÄGGEN
// Raderna: taklist (5–8), tapeten, bröstlist, bröstpanel och golvlist (WALL_Y-5 … WALL_Y-1).
export function paintHemVagg(P, st, wall, wallDk, night, WALL_Y, FW) {
  const D = (c) => (night ? mul(c, 0.8) : c);
  const W = ramp(wall), x0 = 4, x1 = FW - 4;
  const L = (st.list || LIST).map(D);
  const pan = st.panel, PC = pan ? ramp(D(pan.c)) : null;
  const panTop = pan ? WALL_Y - (pan.hog || (pan.typ === 'kakel' ? 26 : 22)) : WALL_Y - 5;
  const v = st.vagg, M = (v.m || []).map(D);
  // tapeten (hela väggen – bröstpanelen målas över)
  fyll(P, x0, 5, x1, WALL_Y, (x, y) => tapet(v.typ, x, y, W, M));
  // taklisten (med stuckatur) och skuggan under den
  if (st.modern) { P.hl(x0, 5, x1 - x0, W[1]); P.hl(x0, 6, x1 - x0, W[2]); }
  else {
    P.hl(x0, 5, x1 - x0, L[2]); P.hl(x0, 6, x1 - x0, L[4]); P.hl(x0, 7, x1 - x0, L[3]); P.hl(x0, 8, x1 - x0, L[1]);
    if (st.stuck) for (let x = x0; x < x1; x++) { if (x % 4 === 0) P.px(x, 7, L[2]); if (x % 8 === 2) P.px(x, 6, L[3]); }
    if (st.stuck) { P.hl(x0, 9, x1 - x0, L[3]); P.hl(x0, 10, x1 - x0, L[1]); }
    P.hl(x0, st.stuck ? 11 : 9, x1 - x0, W[1]);
  }
  // bröstpanelen
  if (pan) {
    fyll(P, x0, panTop, x1, WALL_Y - 5, (x, y) => panel(pan.typ, x, y - panTop, WALL_Y - 5 - panTop, PC));
    if (pan.typ === 'ribbor' || pan.typ === 'storkakel') { P.hl(x0, panTop - 1, x1 - x0, PC[0]); }
    else { // bröstlisten: ljus ovansida, mörk underkant och en skugga på tapeten ovanför
      P.hl(x0, panTop - 3, x1 - x0, W[2]);
      P.hl(x0, panTop - 2, x1 - x0, L[4]); P.hl(x0, panTop - 1, x1 - x0, L[2]); P.hl(x0, panTop, x1 - x0, L[1]);
    }
  }
  // golvlisten
  if (st.modern) { P.hl(x0, WALL_Y - 3, x1 - x0, W[0]); P.hl(x0, WALL_Y - 2, x1 - x0, mul(W[0], 0.7)); P.hl(x0, WALL_Y - 1, x1 - x0, W[2]); }
  else { P.hl(x0, WALL_Y - 5, x1 - x0, L[4]); P.hl(x0, WALL_Y - 4, x1 - x0, L[3]); P.hl(x0, WALL_Y - 3, x1 - x0, L[3]); P.hl(x0, WALL_Y - 2, x1 - x0, L[2]); P.hl(x0, WALL_Y - 1, x1 - x0, L[0]); }
  return panTop;
}
// tapetens mönster: W = väggens ramp, M = motivfärgerna
const DAMASK = ['...1...', '..111..', '.1.1.1.', '11.1.11', '.11111.', '11.1.11', '.1.1.1.', '..111..', '...1...'];
const BLOM = ['.p.', 'pcp', '.p.', '..l', '.l.'];
const SCHABLON = ['..a..', '.a.a.', 'a.b.a', '.a.a.', '..a..', '..g..', '.g.g.'];
function tapet(typ, x, y, W, M) {
  switch (typ) {
    case 'rand': { const k = x % 14; if (k === 0 || k === 6) return M[0]; if (k < 6) return W[3]; return W[2]; }
    case 'rand2': { const k = x % 10; if (k === 0) return W[2]; if (k === 1) return M[0]; return k < 5 ? W[3] : mix(W[3], W[4], 0.5); }
    case 'romb': { const a = Math.abs(((x + 6) % 12) - 6), b = Math.abs(((y + 3) % 12) - 6); if (a + b === 6) return M[0]; if (a + b === 0) return M[1]; return W[3]; }
    case 'damask': {
      const r = Math.floor((y - 12) / 14), ox = (r & 1) ? 8 : 0, lx = ((x + ox) % 16 + 16) % 16 - 4, ly = (y - 12) - r * 14 - 2;
      if (lx >= 0 && lx < 7 && ly >= 0 && ly < 9 && DAMASK[ly][lx] === '1') return M[0];
      return W[3];
    }
    case 'blom': {
      const r = Math.floor((y - 10) / 10), ox = (r & 1) ? 6 : 0, lx = ((x + ox) % 12 + 12) % 12 - 4, ly = (y - 10) - r * 10 - 2;
      if (lx >= 0 && lx < 3 && ly >= 0 && ly < 5) { const k = BLOM[ly][lx]; if (k === 'p') return M[0]; if (k === 'c') return M[1]; if (k === 'l') return M[2]; }
      return W[3];
    }
    case 'schablon': { // schablonmålning: ett band med rankor under taklisten, glesa motiv nedanför
      if (y >= 12 && y < 20) { const lx = x % 10, ly = y - 12; if (ly === 3 && lx !== 4) return M[1]; if ((ly === 2 || ly === 4) && (lx === 2 || lx === 6)) return M[0]; if (ly === 7) return W[2]; return W[3]; }
      const r = Math.floor((y - 24) / 14), ox = (r & 1) ? 10 : 0, lx = ((x + ox) % 20 + 20) % 20 - 7, ly = (y - 24) - r * 14 - 3;
      if (y >= 24 && lx >= 0 && lx < 5 && ly >= 0 && ly < 7) { const k = SCHABLON[ly][lx]; if (k === 'a') return M[0]; if (k === 'b') return M[1]; if (k === 'g') return M[1]; }
      return W[3];
    }
    case 'parspont': { const k = x % 7; if (k === 0) return W[1]; if (k === 1) return W[4]; if (k === 6) return W[2]; return W[3]; }
    case 'bord': { const k = (y - 9) % 7, sk = (x + Math.floor((y - 9) / 7) * 53) % 96; if (k === 6) return W[1]; if (k === 0) return W[4]; if (sk === 0) return W[1]; if (k === 5) return W[2]; return (k === 3 && (sk === 2 || sk === 94)) ? W[1] : W[3]; }   // liggande båtpanel med skarvar och nitar
    case 'slat0': return W[3];
    case 'puts': default: return W[3];
  }
}
// bröstpanelen: ly = raden inne i panelen, H = panelens höjd, C = panelens ramp
function panel(typ, x, ly, H, C) {
  switch (typ) {
    case 'ram': { // fyllningar mellan ramstyckena: skugga uppe/vänster inne i fyllningen, ljus nere/höger
      const k = (x - 4) % 30;
      if (ly < 3 || ly >= H - 3 || k < 4) return ly === 0 ? C[4] : C[3];
      if (k === 4 || ly === 3) return C[1];
      if (k === 29 || ly === H - 4) return C[4];
      if (k === 5 || ly === 4) return C[2];
      return C[3];
    }
    case 'parspont': { const k = x % 6; if (ly === 0) return C[4]; if (k === 0) return C[1]; if (k === 1) return C[4]; if (k === 5) return C[2]; return C[3]; }
    case 'slat': { const k = x % 5; if (ly === 0) return C[4]; if (k === 0) return C[2]; if (k === 1) return C[4]; return C[3]; }
    case 'ribbor': { const k = x % 4; if (k === 3) return C[0]; if (k === 0) return C[4]; return hash(x >> 2, 0, 61) < 0.3 ? C[2] : C[3]; }
    case 'kakel': { // vita kakelplattor 8×4 i förband
      const r = Math.floor(ly / 4), lyy = ly - r * 4, lx = (x + ((r & 1) ? 4 : 0)) % 8;
      if (lyy === 3 || lx === 7) return C[1];
      if (lyy === 0 || lx === 0) return C[4];
      return C[3];
    }
    case 'storkakel': { // stora mörka plattor 16×8
      const r = Math.floor(ly / 8), lyy = ly - r * 8, lx = (x + ((r & 1) ? 8 : 0)) % 16;
      if (lyy === 7 || lx === 15) return C[0];
      if (lyy === 0 || lx === 0) return C[4];
      return lyy < 3 ? C[3] : C[2];
    }
    default: return C[3];
  }
}

// ================================================================ FÖNSTRENS DETALJER
// Fönsterbänken, gardinerna, krukväxten på bänken och elementet under fönstret. wins = [[x0, x1]] (glaset).
export function paintHemFonster(P, st, wins, wy0, wy1, wall, night, steel, WALL_Y, panTop) {
  const D = (c) => (night ? mul(c, 0.8) : c);
  const W = ramp(wall), L = (st.list || LIST).map(D);
  wins.forEach(([wx0, wx1], i) => {
    const ww = wx1 - wx0;
    // fönsterbänken: ljus ovansida, kant och skugga på väggen
    if (!steel) {
      P.hl(wx0 - 4, wy1 + 2, ww + 8, L[4]); P.hl(wx0 - 4, wy1 + 3, ww + 8, L[2]); P.hl(wx0 - 4, wy1 + 4, ww + 8, L[1]);
      P.hl(wx0 - 3, wy1 + 5, ww + 7, W[1]);
    }
    // elementet under fönstret
    if (st.element && !steel) {
      const ew = Math.min(ww - 4, 44), ex = Math.round((wx0 + wx1) / 2 - ew / 2), ey0 = wy1 + 8, ey1 = Math.min(WALL_Y - 9, ey0 + 12);
      if (ey1 - ey0 >= 5) {
        const E = ELEM.map(D);
        for (let y = ey0; y < ey1; y++) for (let x = ex; x < ex + ew; x++) {
          const k = (x - ex) % 3;
          let c = k === 0 ? E[4] : k === 1 ? E[3] : E[2];
          if (y === ey0) c = E[4]; else if (y === ey1 - 1) c = E[1];
          P.px(x, y, c);
        }
        P.vl(ex - 1, ey0 + 1, ey1 - ey0 - 2, E[1]); P.vl(ex + ew, ey0 + 1, ey1 - ey0 - 2, E[0]);
        P.vl(ex + ew + 1, ey0 + 2, ey1 - ey0 - 1, W[1]);                  // skuggan på väggen
        P.vl(ex + ew - 3, ey1, WALL_Y - 5 - ey1, E[2]); P.vl(ex + ew - 2, ey1, WALL_Y - 5 - ey1, E[1]); P.rect(ex + ew - 4, ey1 + 1, 4, 2, E[1]); P.hl(ex + ew - 4, ey1 + 1, 4, E[3]);   // röret och ventilen
      }
    }
    // gardinerna
    const g = st.gardin;
    if (g) gardiner(P, g, wx0, wx1, wy0, wy1, D, steel);
    // något på fönsterbänken (varannat fönster)
    if (st.sill && !steel && i % 2 === 0) bankSak(P, st.sill, wx1 - 9, wy1 + 2, D, i);
  });
}
function gardiner(P, g, wx0, wx1, wy0, wy1, D, steel) {
  const C = ramp(D(g.c));
  const ty = wy0 - 6, by = wy1 + (g.typ === 'kafe' ? 1 : 9);
  // stången med knoppar
  const rod = g.typ === 'lin' || steel ? JARN.map(D) : MASS.map(D);
  P.hl(wx0 - 10, ty, wx1 - wx0 + 20, rod[3]); P.hl(wx0 - 10, ty + 1, wx1 - wx0 + 20, rod[1]);
  P.rect(wx0 - 12, ty - 1, 2, 3, rod[2]); P.rect(wx1 + 10, ty - 1, 2, 3, rod[2]); P.px(wx0 - 12, ty - 1, rod[4]); P.px(wx1 + 10, ty - 1, rod[4]);
  const tyg = (x, y, lx) => {
    if (g.typ === 'rutig') { const a = ((x >> 1) & 1) === 0, b = ((y >> 1) & 1) === 0; return a && b ? C[1] : a || b ? C[3] : mix(C[4], 0xfff8ec, 0.7); }
    if (g.typ === 'lin') { const k = lx % 5; return k === 0 ? C[4] : k === 4 ? C[2] : C[3]; }
    const k = lx % 4; return k === 0 ? C[4] : k === 3 ? C[1] : C[3];
  };
  if (g.typ === 'kafe') { // kafégardin: över nedre halvan av glaset, på en egen stång
    const my = Math.round((wy0 + wy1) / 2);
    P.hl(wx0 - 2, my - 1, wx1 - wx0 + 4, rod[2]);
    for (let y = my; y < wy1 + 1; y++) for (let x = wx0; x < wx1; x++) P.px(x, y, tyg(x, y, x - wx0));
    P.hl(wx0, wy1, wx1 - wx0, C[0]);
    // kappan upptill
    for (let y = ty + 2; y < ty + 7; y++) for (let x = wx0 - 6; x < wx1 + 6; x++) P.px(x, y, y === ty + 6 ? C[0] : tyg(x, y, x - wx0));
    return;
  }
  // två längder som hänger vid sidorna, uppknutna en bit ner
  const gw = g.typ === 'lin' ? 10 : 8, knyt = Math.round(wy0 + (wy1 - wy0) * 0.62);
  for (const side of [0, 1]) {
    const gx0 = side ? wx1 + 9 - gw : wx0 - 9;
    for (let y = ty + 2; y < by; y++) {
      // midjan vid knytet: tyget dras in mot fönsterkanten
      const nip = Math.abs(y - knyt) <= 1 ? 2 : Math.abs(y - knyt) <= 3 ? 1 : 0;
      const a = side ? gx0 + nip : gx0, b = side ? gx0 + gw : gx0 + gw - nip;
      for (let x = a; x < b; x++) {
        let c = tyg(x, y, x - gx0);
        if (x === a && !side) c = C[4]; else if (x === b - 1) c = C[1];
        if (y === by - 1) c = C[0];
        P.px(x, y, c);
      }
      P.px(side ? a - 1 : b, y, g.typ === 'lin' ? C[1] : mix(C[0], 0x2a1c1e, 0.3));   // konturen mot fönstret/väggen
    }
    if (g.typ !== 'lin') { const M = MASS.map(D); P.hl(gx0 + (side ? 1 : 0), knyt, gw - 1, M[2]); P.px(gx0 + (side ? 1 : 0), knyt, M[4]); }
  }
}
function bankSak(P, typ, x, y, D, i) {
  const K = KRUKA.map(D), B = BLAD.map(D);
  if (typ === 'ljus') { // en ljusstake i mässing med ett vitt ljus
    const M = MASS.map(D);
    P.rect(x + 2, y - 2, 4, 2, M[2]); P.hl(x + 2, y - 2, 4, M[4]); P.vl(x + 3, y - 7, 5, 0xf4eee0); P.vl(x + 4, y - 7, 5, 0xd8d0c0); P.px(x + 3, y - 8, 0xffd26a);
    return;
  }
  // kruka med växt (pelargon = röda blommor)
  P.rect(x + 1, y - 4, 6, 4, K[2]); P.hl(x, y - 5, 8, K[3]); P.vl(x + 1, y - 4, 4, K[3]); P.vl(x + 6, y - 4, 4, K[1]);
  spr(P, x - 1, y - 11, ['..34.3.', '.3443..', '323432.', '.2321..', '..1.1..', '...1...'], B);
  if (typ === 'pelargon') { P.px(x + 1, y - 11, 0xd8323a); P.px(x + 2, y - 12, 0xf06868); P.px(x + 5, y - 10, 0xd8323a); P.px(x + 6, y - 11, 0xf06868); }
  else if (i % 4 === 2) { P.px(x + 2, y - 11, 0xf4e0a0); }
}

// ================================================================ LAMPOR OCH FASTA SAKER
// fri = är x0..x1 fritt från fönster (inkl. gardiner) och dörrar
export function paintHemDetaljer(P, st, o) {
  const { wins, RIGHT, doors, lit, night, WALL_Y, wall } = o;
  const D = (c) => (night ? mul(c, 0.8) : c);
  const W = ramp(wall);
  const busy = [...wins.map(([a, b]) => [a - 14, b + 14]), ...doors.map(([a, b]) => [a - 4, b + 4])];
  const fri = (a, b) => a >= 6 && b <= RIGHT - 6 && !busy.some(([p, q]) => b > p && a < q);
  // taklamporna: jämnt fördelade (hänger ovanför fönstren – de når inte ner till glaset)
  const n = st.lampor || (RIGHT > 250 ? 2 : 1);
  const lampsX = [];
  // (helst inte rakt ovanför ett fönster med gardinstång – då flyttas lampan till närmaste fria vägg)
  const rods = wins.map(([a, b]) => [a - 16, b + 16]);
  for (let i = 0; i < n; i++) {
    let x = Math.round(RIGHT * (i + 0.5) / n);
    const r = rods.find(([a, b]) => x > a && x < b);
    if (r) { const l = r[0], h = r[1]; const alt = [l, h].filter((v) => v > 12 && v < RIGHT - 12 && !rods.some(([a, b]) => v > a && v < b) && !lampsX.some((q) => Math.abs(q - v) < 30)); if (alt.length) x = alt.sort((p, q) => Math.abs(p - x) - Math.abs(q - x))[0]; }
    lampsX.push(x);
  }
  if (st.lampa) for (const lx of lampsX) taklampa(P, st.lampa, lx, D, lit, st.lampC, WALL_Y);
  // en fast sak i den fria väggbiten närmast mitten
  let tavlaX = null;
  if (st.extra) {
    const w = { bonad: 30, tavla: 32, konst: 44, ratt: 26, livboj: 24, sjokort: 36 }[st.extra] || 34;
    const pad = st.lampetter ? 10 : 0;   // plats för lampetterna bredvid tavlan
    let best = null;
    for (let x = 8; x + w + 2 * pad < RIGHT - 8; x += 2) if (fri(x, x + w + 2 * pad)) { const c = Math.abs(x + pad + w / 2 - RIGHT / 2); if (!best || c < best.c) best = { x: x + pad, c }; }
    if (best) {
      if (st.extra === 'bonad') bonad(P, best.x, 20, D);
      else if (st.extra === 'tavla') { tavla(P, best.x, 18, D); tavlaX = [best.x, best.x + w]; }
      else if (st.extra === 'konst') konst(P, best.x, 16, D, W);
      else if (BATSAK[st.extra]) BATSAK[st.extra](P, best.x, D, W);
      else tallrikshylla(P, best.x, 30, D);
    }
  }
  // lampetter: på var sida om tavlan, annars mellan fönstren
  if (st.lampetter) {
    if (tavlaX) for (const lx of [tavlaX[0] - 7, tavlaX[1] + 7]) { if (fri(lx - 3, lx + 3)) lampett(P, lx, 30, D, lit); }
    else for (let i = 0; i + 1 < wins.length; i++) {
      const a = wins[i][1] + 9, b = wins[i + 1][0] - 9;
      if (b - a >= 10) lampett(P, Math.round((a + b) / 2), 30, D, lit);
    }
  }
  // eluttag nere vid golvlisten och en strömbrytare bredvid ytterdörren
  for (let x = 20; x < RIGHT - 20; x += 96) {
    const ux = x + Math.floor(hash(x, 1, 62) * 30);
    if (fri(ux - 2, ux + 6)) { P.rect(ux, WALL_Y - 10, 5, 4, D(0xeeebe2)); P.hl(ux, WALL_Y - 7, 5, D(0xb8b2a4)); P.vl(ux + 4, WALL_Y - 10, 4, D(0xb8b2a4)); P.px(ux + 1, WALL_Y - 9, W[0]); P.px(ux + 3, WALL_Y - 9, W[0]); }
  }
  if (o.exit) { const sx = o.exit[1] + 4; P.rect(sx, 48, 4, 6, D(0xeeebe2)); P.vl(sx + 3, 48, 6, D(0xb8b2a4)); P.hl(sx, 53, 4, D(0xb8b2a4)); P.px(sx + 1, 50, D(0x8a8476)); P.px(sx + 1, 51, D(0xb8b2a4)); }
}
function taklampa(P, typ, x, D, lit, lampC, WALL_Y) {
  const M = MASS.map(D), J = JARN.map(D);
  if (lit) { sken(P, x, 14, 24, 12, 0xfff0c0, 0.22); sken(P, x, WALL_Y + 16, 38, 10, 0xfff3d0, 0.09); }
  if (typ === 'krona') { // kristallkrona i mässing med fem ljus
    P.vl(x, 5, 4, M[1]); P.rect(x - 1, 9, 3, 2, M[2]); P.px(x - 1, 9, M[4]);
    P.hl(x - 7, 12, 15, M[2]); P.hl(x - 6, 13, 13, M[1]); P.px(x - 7, 12, M[4]);
    for (const dx of [-7, -4, 0, 4, 7]) { P.rect(x + dx, 10, 1, 2, 0xf4eee0); P.px(x + dx, 9, lit ? 0xffe08a : 0xffd26a); }
    for (const dx of [-5, -2, 2, 5]) { P.px(x + dx, 14, 0xd8eef8); P.px(x + dx, 15, 0xa8c8d8); }
    P.px(x, 15, 0xd8eef8); P.px(x, 16, 0xa8c8d8);
    return;
  }
  if (typ === 'lykta') { // smideslykta
    P.vl(x, 5, 4, J[1]);
    P.hl(x - 3, 9, 7, J[2]); P.hl(x - 2, 8, 5, J[3]);
    P.rect(x - 3, 10, 7, 6, J[1]); P.rect(x - 2, 10, 5, 5, lit ? 0xffd88a : D(0xd8c89a)); P.vl(x, 10, 5, J[2]); P.px(x - 2, 10, lit ? 0xfff0c4 : D(0xece0c0));
    P.hl(x - 3, 16, 7, J[2]);
    return;
  }
  if (typ === 'glob') { // opalglob
    P.vl(x, 5, 6, J[2]);
    const O = lit ? [0xe8d8a8, 0xf8ecc4, 0xfffae4] : [D(0xc4c0b4), D(0xe0ddd2), D(0xf6f4ec)];
    spr(P, x - 2, 11, ['.111.', '12221', '12221', '11111', '.000.'], O);
    P.px(x - 1, 12, O[2]);
    return;
  }
  // pendel med skärm
  const S = ramp(D(lampC || 0xe8e4d6));
  P.vl(x, 5, 6, J[2]);
  const rows = [[11, 3], [12, 5], [13, 7], [14, 9]];
  for (const [y, w] of rows) for (let i = 0; i < w; i++) P.px(x - (w >> 1) + i, y, i === 0 ? S[4] : i === w - 1 ? S[1] : S[3]);
  P.hl(x - 4, 15, 9, S[0]);
  P.hl(x - 1, 16, 3, lit ? 0xfff0b0 : D(0xd8d0b8));
}
function lampett(P, x, y, D, lit) {
  const M = MASS.map(D);
  if (lit) sken(P, x, y - 2, 12, 9, 0xffe8b0, 0.16);
  P.rect(x - 1, y + 2, 3, 5, M[2]); P.px(x - 1, y + 2, M[4]); P.vl(x + 1, y + 2, 5, M[1]);
  P.vl(x, y, 2, M[1]);
  const S = lit ? [0xe8c880, 0xfff0c4, 0xfffae8] : [D(0xd8cfb8), D(0xece6d4), D(0xfaf6ea)];
  spr(P, x - 3, y - 5, ['..2..', '.232.', '12221', '00000'], S);
}
// lantlig bonad: ett broderat tygstycke på en stång
function bonad(P, x, y, D) {
  const w = 30, h = 26, T = ramp(D(0xe8dcc0)), R = D(0xb83a2e), G = D(0x4a7a44), J = JARN.map(D);
  P.hl(x - 2, y - 1, w + 4, J[2]); P.px(x - 2, y - 2, J[3]); P.px(x + w + 1, y - 2, J[3]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let c = T[3];
    if (i === 0 || j === 0) c = T[4]; else if (i === w - 1 || j === h - 1) c = T[1];
    else if (i === 2 || j === 2 || i === w - 3 || j === h - 3) c = R;
    P.px(x + i, y + j, c);
  }
  // ett hjärta och två tulpaner
  spr(P, x + 11, y + 6, ['.1.1.', '11111', '11111', '.111.', '..1..'], [null, R]);
  for (const tx of [x + 6, x + 21]) { spr(P, tx, y + 12, ['1.1', '111', '.2.', '22.', '.2.', '.2.'], [null, R, G]); }
  P.hl(x + 5, y + 19, w - 10, G);
  P.hl(x + 2, y + h, w - 2, T[1]);   // skuggan under
}
// oljemålning i förgylld ram: ett landskap med sjö och berg
function tavla(P, x, y, D) {
  const w = 32, h = 24, G = MASS.map(D);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let c;
    if (i < 3 || j < 3 || i >= w - 3 || j >= h - 3) { // ramen: ljus uppe/vänster, mörk nere/höger
      const inner = i === 2 || j === 2 || i === w - 3 || j === h - 3;
      c = i === 0 || j === 0 ? G[4] : i === w - 1 || j === h - 1 ? G[0] : inner ? G[1] : G[3];
    } else {
      const u = i - 3, v = j - 3, hz = 9;
      if (v < hz - Math.max(0, 4 - Math.abs(u - 8) * 0.6) - (u > 14 ? Math.max(0, 3 - Math.abs(u - 19) * 0.5) : 0)) c = v < 3 ? D(0xe8c890) : D(0xa8c4d4);
      else if (v < hz) c = D(0x5a6a7a);
      else if (v < hz + 5) c = (u + v) % 7 === 0 ? D(0xd8e4e8) : D(0x4a6a8a);
      else c = v < hz + 7 ? D(0x5a7a3a) : D(0x3e5a2a);
    }
    P.px(x + i, y + j, c);
  }
  P.hl(x + 1, y + h, w - 1, mul(D(0x8a7656), 0.6)); P.vl(x + w, y + 1, h, mul(D(0x8a7656), 0.6));   // skuggan på väggen
}
// 🛥️ husbåtens väggar: skeppsratten i mahogny och mässing, livbojen och sjökortet över hamninloppet
const BATSAK = {
  ratt(P, x, D, W) {
    const cx = x + 13, cy = 33, T = [0x4e2814, 0x743e20, 0x96542c, 0xb46c3c, 0xd0925c].map(D), M = MASS.map(D);
    for (let j = -13; j <= 14; j++) for (let i = -13; i <= 14; i++) { const d = Math.hypot(i - 1, j - 2); if (d < 9.6 && d > 6.4) P.px(cx + i, cy + j, W[1]); }   // skuggan på väggen
    for (let k = 0; k < 8; k++) { // åtta ekrar med handtag
      const a = k * Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a);
      for (let q = 2; q <= 13; q++) { const X = Math.round(cx + ca * q), Y = Math.round(cy + sa * q); P.px(X, Y, q > 9 ? T[3] : T[2]); if (q > 9 && q < 13) P.px(X + (Math.abs(sa) > 0.8 ? 1 : 0), Y + (Math.abs(sa) > 0.8 ? 0 : 1), T[1]); }
    }
    for (let j = -10; j <= 10; j++) for (let i = -10; i <= 10; i++) {
      const d = Math.hypot(i, j); if (d > 9.5 || d < 6.3) continue;
      const l = -(i + j) / (d * Math.SQRT2 + 0.01); P.px(cx + i, cy + j, d > 8.7 ? T[0] : d < 7.1 ? (l > 0 ? T[1] : T[4]) : l > 0.5 ? T[4] : l > -0.4 ? T[3] : T[2]);
    }
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < 7) P.px(cx + i, cy + j, i + j < -1 ? M[4] : i + j > 1 ? M[1] : M[3]);
  },
  livboj(P, x, D, W) {
    const cx = x + 12, cy = 34;
    for (let j = -11; j <= 13; j++) for (let i = -11; i <= 13; i++) { const d = Math.hypot(i - 1.5, j - 1.5); if (d < 10.8 && d > 5) P.px(cx + i, cy + j, W[1]); }
    for (let j = -11; j <= 11; j++) for (let i = -11; i <= 11; i++) {
      const d = Math.hypot(i, j); if (d > 10.6 || d < 5) continue;
      const seg = Math.floor((Math.atan2(j, i) + Math.PI + Math.PI / 8) / (Math.PI / 4)) % 2, l = -(i + j) / (d * Math.SQRT2), C = seg ? [0x8e1e22, 0xc02e2e, 0xdc4438, 0xf07a62] : [0xa8a498, 0xd8d4c8, 0xf2eee4, 0xfffdf6];
      P.px(cx + i, cy + j, D(d > 9.8 || d < 5.7 ? C[0] : l * (d > 7.8 ? 1 : -1) > 0.35 ? C[3] : l * (d > 7.8 ? 1 : -1) > -0.5 ? C[2] : C[1]));
    }
    for (const [i, j] of [[-10, -4], [-10, 4], [10, -4], [10, 4], [-4, -10], [4, -10], [-4, 10], [4, 10]]) { P.px(cx + i, cy + j, D(0xb89858)); P.px(cx + i + Math.sign(i), cy + j, D(0x8a6e3c)); }
    P.px(cx, cy - 12, JARN[1]); P.px(cx, cy - 13, JARN[3]);
  },
  sjokort(P, x, D, W) {
    const w = 36, h = 26, y = 20, M = [0x5a3018, 0x8a5230, 0xa86a40].map(D);
    P.rect(x + 2, y + h, w, 2, W[1]); P.rect(x + w, y + 2, 2, h, W[1]);
    P.rect(x, y, w, h, M[1]); P.hl(x, y, w, M[2]); P.vl(x, y, h, M[2]); P.hl(x, y + h - 1, w, M[0]); P.vl(x + w - 1, y, h, M[0]);
    for (let j = 2; j < h - 2; j++) for (let i = 2; i < w - 2; i++) {
      const kust = 9 + Math.sin(j * 0.5) * 2 + Math.sin(j * 1.3 + 1), o1 = ((i - 22) / 5) ** 2 + ((j - 9) / 3) ** 2, o2 = ((i - 27) / 3) ** 2 + ((j - 18) / 2.4) ** 2;
      let c = i < kust || o1 < 1 || o2 < 1 ? 0xe8d49a : i < kust + 2 || o1 < 1.9 || o2 < 2.2 ? 0x9cc8d8 : 0xc4e0e4;
      if (Math.abs(i - kust) < 0.6 || (o1 > 0.8 && o1 < 1.15) || (o2 > 0.75 && o2 < 1.2)) c = 0x8a744a;
      if (c === 0xc4e0e4 && (i % 9 === 4 || j % 8 === 5)) c = 0xb0d2da;   // rutnätet
      P.px(x + i, y + j, D(c));
    }
    for (const [i, j] of [[13, 21], [15, 20], [17, 19], [19, 18], [21, 16], [24, 14]]) P.px(x + i, y + j, D(0xc9323a));   // rutten
    P.vl(x + 30, y + 4, 5, D(0x2a4a6a)); P.hl(x + 28, y + 6, 5, D(0x2a4a6a)); P.px(x + 30, y + 3, D(0xc9323a));   // kompassrosen
  },
};
// modern konst: stora färgfält på duk, utan ram
function konst(P, x, y, D, W) {
  const w = 44, h = 28;
  const F = [D(0xd8603a), D(0xe8c070), D(0x2e4a6a), D(0xf2ece0)];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let c = F[3];
    if (Math.hypot(i - 15, j - 13) < 9) c = F[0];
    else if (i > 22 && i < 38 && j > 6 && j < 22) c = F[2];
    else if (j > 20 && i < 30) c = F[1];
    if (i === 0 || j === 0) c = mix(c, 0xffffff, 0.25); else if (i === w - 1 || j === h - 1) c = mul(c, 0.8);
    P.px(x + i, y + j, c);
  }
  P.hl(x + 2, y + h, w - 1, W[1]); P.vl(x + w, y + 2, h - 1, W[1]);
}
// tallrikshylla med fyra tallrikar på högkant och två koppar
function tallrikshylla(P, x, y, D) {
  const w = 34, T = FURU.map(D), V = [D(0xd8dcd8), D(0xf4f4ee), D(0x3a5a9a), D(0x8a9aba)];
  for (let i = 0; i < 4; i++) { // tallrikarna
    const cx = x + 4 + i * 7, cy = y - 4;
    spr(P, cx - 3, cy - 3, ['.111.', '12221', '12321', '12221', '.111.'], [null, V[0], V[1], V[2]]);
    P.px(cx - 2, cy - 2, V[1]);
  }
  P.hl(x, y + 1, w, T[4]); P.hl(x, y + 2, w, T[2]); P.hl(x, y + 3, w, T[0]);   // hyllplanet
  P.hl(x, y - 1, w, T[1]);                                                        // kanten som håller tallrikarna
  for (const kx of [x + 3, x + w - 5]) { P.vl(kx, y + 4, 4, T[1]); P.px(kx + 1, y + 4, T[0]); }   // konsolerna
  P.hl(x + 1, y + 4, w - 2, mix(T[0], 0x2a1c1e, 0.4), 0.25);
}

// golvets sista lager: skuggan längs väggen och solljuset från fönstren (platta band)
export function paintHemGolvLjus(P, wins, night, WALL_Y, RIGHT, skip) {
  if (!night) for (const [wx0, wx1] of wins) for (let y = WALL_Y + 3; y < WALL_Y + 30; y++) {
    const s = Math.round((y - WALL_Y) * 0.5), a = y < WALL_Y + 16 ? 0.12 : 0.06;
    for (let x = wx0 + s; x < wx1 + s && x < RIGHT; x++) P.px(x, y, 0xfff6dc, a);
  }
  for (let x = 0; x < RIGHT; x++) {
    if (skip && x >= skip[0] && x < skip[1]) continue;
    P.darken(x, WALL_Y, 1, 1, 0.72); P.darken(x, WALL_Y + 1, 1, 1, 0.84); P.darken(x, WALL_Y + 2, 1, 1, 0.93);
  }
}
