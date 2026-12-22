// 👶 Barnens grafik i pixlar (del s7, js/core/barn.js): vaggan med bebisen, Pixelskolan och appikonen «Familj».
// Spelets egen stadsstil (docs/PIXELGRAFIK.md): ett pixelkorn, ljuset uppifrån vänster, 3–4 toner per färg
// (ramp i js/core/people/util.js), mörk färgad kontur («sel-out», aldrig svart) och slagskugga i två pixelrader.
// Allt ritas i kod och cachas per utseende.
import { ramp, toInt } from './people/util.js';
import { KARTOR } from './pixikon.js';

const hex = (c) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
const R = (c) => { const r = ramp(toInt(c, 0x3a7bd5)); return { hi: hex(r.hi), base: hex(r.base), lo: hex(r.lo), dk: hex(r.dk) }; };

// en liten penna: rita i en duk och lägg sedan konturen runt allt som inte är genomskinligt
function duk(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  return { c, g, p: (x, y, f, bw = 1, bh = 1) => { g.fillStyle = f; g.fillRect(x, y, bw, bh); } };
}
// sel-out: varje genomskinlig pixel intill figuren får en mörk, lila-dragen ton av grannen (people.js gör likadant)
function kontur(c, utom = () => false) {
  const g = c.getContext('2d'), { width: w, height: h } = c;
  const src = g.getImageData(0, 0, w, h), d = new Uint8ClampedArray(src.data), s = src.data;
  const op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && s[(y * w + x) * 4 + 3] > 40;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (op(x, y) || utom(x, y)) continue;
    const n = [[x, y - 1], [x - 1, y], [x + 1, y], [x, y + 1]].find(([a, b]) => op(a, b));
    if (!n) continue;
    const j = (n[1] * w + n[0]) * 4, i = (y * w + x) * 4;
    d[i] = s[j] * 0.28 + 14; d[i + 1] = s[j + 1] * 0.24 + 10; d[i + 2] = s[j + 2] * 0.3 + 20; d[i + 3] = 255;
  }
  g.putImageData(new ImageData(d, w, h), 0, 0);
  return c;
}

// ---------------------------------------------------------------- vaggan (spjälsängen) med bebisen
// 28×22, fötterna (benen) längst ner. look = barnets look (hud, hår, tröja = filten). sover = slutna ögon.
export const VAGGA_W = 28, VAGGA_H = 22;
const VAGG_CACHE = new Map();
export function vaggaBild(look = {}, sover = false) {
  const key = `${look.skin}|${look.hair}|${look.shirt}|${sover ? 1 : 0}`;
  if (VAGG_CACHE.has(key)) return VAGG_CACHE.get(key);
  if (typeof document === 'undefined') return null;
  const { c, p } = duk(VAGGA_W, VAGGA_H);
  const tra = R('#c8925a'), hud = R(look.skin || '#eec3a0'), har = R(look.hair || '#3b2619'), filt = R(look.shirt || '#3a7bd5');
  const lakan = R('#f1e8d6');
  // hörnstolparna (med knopp) och bakre ribban
  for (const x of [1, 24]) { p(x, 3, tra.hi, 1, 17); p(x + 1, 3, tra.base, 1, 17); p(x + 2, 3, tra.lo, 1, 17); p(x, 2, tra.hi, 3, 1); p(x + 1, 1, tra.base); }
  p(4, 5, tra.hi, 20, 1); p(4, 6, tra.base, 20, 1);
  for (let x = 6; x < 24; x += 3) p(x, 7, tra.lo, 1, 2);   // bakre spjälorna syns ovanför madrassen
  // madrassen och lakanet
  p(4, 9, lakan.hi, 20, 1); p(4, 10, lakan.base, 20, 2); p(4, 12, lakan.lo, 20, 1);
  // kudden
  p(5, 8, lakan.hi, 6, 1); p(5, 9, '#fffaf0', 6, 2); p(10, 9, lakan.lo, 1, 2);
  // huvudet (5×5) med hårtofs, ögon (öppna/slutna), rosiga kinder
  p(6, 4, hud.hi, 1, 4); p(7, 3, hud.base, 3, 1); p(7, 4, hud.base, 4, 4); p(10, 5, hud.lo, 1, 3); p(7, 8, hud.lo, 3, 1);
  p(7, 3, har.base, 3, 1); p(8, 2, har.hi, 1, 1); p(9, 2, har.lo, 1, 1); p(6, 4, har.lo, 1, 1);
  if (sover) { p(7, 5, hud.dk, 1, 1); p(9, 5, hud.dk, 1, 1); } else { p(7, 5, '#2a1f3a', 1, 1); p(9, 5, '#2a1f3a', 1, 1); p(7, 4, '#fff4e0', 1, 1); }
  p(6, 6, '#f2a0a8', 1, 1); p(10, 6, '#e48890', 1, 1); p(8, 7, sover ? hud.lo : '#c8545e', 1, 1);
  // filten (barnets färg) med ett vik vid halsen och ett litet hjärta
  p(10, 7, filt.hi, 13, 1); p(10, 8, filt.base, 13, 3); p(22, 8, filt.lo, 1, 3); p(10, 11, filt.lo, 13, 1);
  p(10, 7, '#fff4e0', 2, 1); p(10, 8, filt.hi, 2, 3);
  p(16, 8, '#fff4e0', 1, 1); p(18, 8, '#fff4e0', 1, 1); p(16, 9, '#fff4e0', 3, 1); p(17, 10, '#fff4e0', 1, 1);
  // främre ribban, spjälorna och den nedre ribban
  p(3, 13, tra.hi, 22, 1); p(3, 14, tra.base, 22, 1); p(3, 15, tra.lo, 22, 1);
  for (let x = 5; x < 24; x += 3) { p(x, 16, tra.base, 1, 3); p(x + 1, 16, 'rgba(20,12,28,.28)', 2, 3); }
  p(4, 16, 'rgba(20,12,28,.28)', 1, 3);
  p(3, 19, tra.lo, 22, 1); p(3, 20, tra.dk, 22, 1);
  kontur(c, (x, y) => y >= 16 && y <= 18 && x > 3 && x < 24);
  VAGG_CACHE.set(key, c);
  return c;
}
// vaggan på golvet: (x, y) = mitten av fötterna. Slagskuggan i två pixelrader som figurerna.
export function ritaVagga(ctx, x, y, look, sover) {
  const img = vaggaBild(look, sover);
  if (!img) return;
  const x0 = Math.round(x - VAGGA_W / 2), y0 = Math.round(y - VAGGA_H + 1);
  ctx.fillStyle = 'rgba(20,12,28,.22)'; ctx.fillRect(x0 + 2, y0 + VAGGA_H - 1, VAGGA_W - 4, 2); ctx.fillRect(x0 + 4, y0 + VAGGA_H + 1, VAGGA_W - 8, 1);
  ctx.drawImage(img, x0, y0);
}

// ---------------------------------------------------------------- Pixelskolan (bilden i barnets ruta under skoltid)
// 72×44. Tegelhuset med vita fönster, klockan på gaveln, flaggan och skolgården med barnet som vinkar.
const SKOL_CACHE = new Map();
export function skolaBild(look = {}) {
  const key = `${look.skin}|${look.hair}|${look.shirt}`;
  if (SKOL_CACHE.has(key) || typeof document === 'undefined') return SKOL_CACHE.get(key) || null;
  const W = 72, H = 44, { c, g, p } = duk(W, H);
  // himlen i tre dithrade band, gräset och skolgårdens grus
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bay = (x, y) => (BAY[((y & 3) << 2) | (x & 3)] + 0.5) / 16;
  const himmel = ['#6aaee6', '#8cc2ea', '#b4d8ee', '#d8ecf2'];
  for (let y = 0; y < 30; y++) for (let x = 0; x < W; x++) { const t = y / 30 * 3 + bay(x, y) - 0.5; p(x, y, himmel[Math.max(0, Math.min(3, Math.round(t)))]); }
  p(0, 30, '#6fb24e', W, 2); p(0, 32, '#5a9a3e', W, 12);
  for (let x = 0; x < W; x += 3) p(x + (x % 2), 33 + (x % 4), '#7cc25a');
  p(8, 35, '#d8c49a', 46, 9); p(8, 35, '#e8d8b0', 46, 1); for (let x = 10; x < 54; x += 5) p(x, 38 + (x % 3), '#c4ae84');
  // huset: tegel med skugga till höger, gavel i mitten, vitt tak-list
  const teg = R('#b8503c'), tak = R('#5a4a5a');
  p(6, 14, teg.base, 50, 21); p(6, 14, teg.hi, 1, 21); p(54, 14, teg.lo, 2, 21);
  for (let y = 16; y < 35; y += 3) for (let x = 7 + ((y / 3) % 2) * 2; x < 54; x += 5) p(x, y, teg.lo, 3, 1);
  p(4, 11, tak.base, 54, 3); p(4, 11, tak.hi, 54, 1); p(4, 13, tak.dk, 54, 1);
  // gaveln med klockan
  for (let i = 0; i < 8; i++) p(22 + i, 11 - i, teg.base, 18 - i * 2, 1);
  p(22, 11, teg.hi, 18, 1);
  p(29, 5, '#fff4e0', 4, 4); p(30, 4, '#fff4e0', 2, 1); p(30, 9, '#e8dcc0', 2, 1); p(30, 6, '#2a1f3a', 1, 2); p(31, 7, '#2a1f3a', 1, 1);
  // fönstren (vita spröjsar, blått glas) och dörren
  for (const fx of [9, 17, 39, 47]) for (const fy of [16, 25]) { p(fx, fy, '#f4f1ea', 6, 6); p(fx + 1, fy + 1, '#7ab0d8', 4, 4); p(fx + 1, fy + 1, '#a8d0ec', 2, 1); p(fx + 3, fy + 1, '#f4f1ea', 1, 4); p(fx + 1, fy + 3, '#f4f1ea', 4, 1); }
  p(27, 22, '#6a3a24', 8, 13); p(28, 23, '#8a5230', 6, 12); p(28, 23, '#a06a40', 1, 12); p(33, 29, '#ffd23f', 1, 1);
  p(25, 20, '#e8b230', 12, 2); p(25, 20, '#ffd23f', 12, 1);   // skylten ovanför dörren (utan text – namnet står i rutan)
  // flaggstången och flaggan
  p(62, 6, '#d8d4cc', 1, 29); p(62, 5, '#ffd23f', 1, 1);
  p(63, 7, '#3a7bd5', 6, 4); p(63, 7, '#5a9be5', 6, 1); p(65, 7, '#ffd23f', 1, 4); p(63, 9, '#ffd23f', 6, 1);
  // ett träd till vänster
  p(1, 26, '#6a4424', 2, 8); const lov = R('#4a9a3e');
  p(0, 18, lov.base, 5, 8); p(0, 18, lov.hi, 2, 3); p(3, 22, lov.lo, 2, 4);
  kontur(c, (x, y) => y < 31 || x < 1);
  // barnet på skolgården som vinkar (litet: 5×9)
  const hud = R(look.skin || '#eec3a0'), har = R(look.hair || '#3b2619'), tr = R(look.shirt || '#3a7bd5');
  const bx = 44, by = 34;
  p(bx + 1, by - 9, har.base, 3, 1); p(bx, by - 8, har.lo, 1, 2);
  p(bx + 1, by - 8, hud.base, 3, 3); p(bx + 1, by - 8, hud.hi, 1, 3); p(bx + 2, by - 7, '#2a1f3a', 1, 1);
  p(bx, by - 5, tr.hi, 1, 3); p(bx + 1, by - 5, tr.base, 3, 3); p(bx + 4, by - 6, tr.lo, 1, 2); p(bx + 5, by - 8, hud.base, 1, 2);   // armen upp
  p(bx + 1, by - 2, '#2d3a5c', 1, 2); p(bx + 3, by - 2, '#2d3a5c', 1, 2);
  g.fillStyle = 'rgba(20,12,30,.28)'; g.fillRect(bx, by, 5, 1);
  SKOL_CACHE.set(key, c);
  return c;
}

// ---------------------------------------------------------------- appikonen «Familj» (16×16, js/core/pixikon.js)
// En vuxen och ett barn hand i hand, med ett litet hjärta ovanför. Läggs in i pixikonernas karta här, så att
// pixikon.js inte behöver ändras.
KARTOR.familj = [
  '..........kk.kk.',
  '...kkkk..krrkrRk',
  '..kHHHHk.krrrrRk',
  '..kHssSk..krrRk.',
  '..kssssk...kRk..',
  '...kSSk..kkkk...',
  '..kbbbbk.kHHHk..',
  '.kbbbbbBkkssSk..',
  '.kbkbbkBk.kSk...',
  '.kskbbkskkppPk..',
  '..kkbbkkkspppsk.',
  '...kBBk..kkppkk.',
  '...kBkBk..kPPk..',
  '...kBkBk..kPkPk.',
  '...kdkdk..kdkdk.',
  '...kkkkk..kkkkk.',
];
