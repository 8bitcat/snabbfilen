// 🎨 Huvudmenyns pixelgrafik (grafikgranskningen 21 dec: «knapparna har telefonens vanliga emoji … rubriken säger
// SNABBFILEN, inte Pixelcity»):
//   • ikonerna på knapparna – samma 16×16-ikoner som mobilen (js/core/pixikon.js), plus sex nya i samma stil
//     (mörk kontur, 3–4 toner, ljus uppifrån vänster): nytt spel, önskemål, fler spel, börja om, ta bort och notiser
//   • loggan PIXELCITY ritad i kod med spelets stora pixeltypsnitt (js/core/floor-pix.js BIG): PIXEL i röd ramp,
//     CITY i blå, kontur i en mörkare ton av bokstavens färg och en skugga nere till höger
// Texterna är desamma som förut: emojin först i en översatt text byts bara mot bilden när den visas.
import { PAL, KARTOR, ikonURL } from './pixikon.js';
import { BIG } from './floor-pix.js';

const EGNA = {
  nytt: [
    '................',
    '..kkkkkkkkkkkk..',
    '.klllllllllllnk.',
    '.klnnnnkknnnnNk.',
    '.klnnnkWWknnnNk.',
    '.klnnnkWWknnnNk.',
    '.klnkkkWWkkknNk.',
    '.klkWWWWWWWWkNk.',
    '.klkWWWWWWWWkNk.',
    '.klnkkkWWkkknNk.',
    '.knnnnkWWknnnNk.',
    '.knnnnkWWknnnNk.',
    '.knnnnnkknnnnNk.',
    '.kNNNNNNNNNNNNk.',
    '..kkkkkkkkkkkk..',
    '................'],
  brev: [
    '................',
    '................',
    '.kkkkkkkkkkkkkk.',
    '.kGWwwwwwwwwwGk.',
    '.kwGwwwwwwwwGgk.',
    '.kwwGkkwwkkGwgk.',
    '.kwwkprkkrrkwgk.',
    '.kwwkrrrrrrkwgk.',
    '.kwwwkrrrRkwwgk.',
    '.kwwwwkrRkwwwgk.',
    '.kwwwwwkkwwwwgk.',
    '.kgggggggggggGk.',
    '.kkkkkkkkkkkkkk.',
    '................',
    '................',
    '................'],
  spel: [
    '................',
    '................',
    '................',
    '................',
    '..kkkkkkkkkkkk..',
    '.kggggggggggggk.',
    'kgGGdGGGGGGGyGdk',
    'kgGdddGwwGGnGrdk',
    'kgGGdGGGGGGGbGdk',
    'kgGGGGdkkdGGGGdk',
    '.kddddk..kddddk.',
    '..kkkk....kkkk..',
    '................',
    '................',
    '................',
    '................'],
  omstart: [
    '..kkkkkkkkkkkk..',
    '.kcccccccccccck.',
    '.kbbbbbbbbbbbbk.',
    '.kbbbbWWWWbbbbk.',
    '.kbbbWWbbWWbbbk.',
    '.kbbWWbbbbWWbbk.',
    '.kbbWbbbbWWWWWk.',
    '.kbbbbbbbbWWWbk.',
    '.kbbWbbbbbbWbbk.',
    '.kbWWWbbbbbbWbk.',
    '.kWWWWWbbbbbWbk.',
    '.kbbWWbbbbbWWbk.',
    '.kbbbWWWWWWWbbk.',
    '.kbbbbbbbbbbbbk.',
    '.kBBBBBBBBBBBBk.',
    '..kkkkkkkkkkkk..'],
  soptunna: [
    '................',
    '......kkkk......',
    '......kGGk......',
    '..kkkkkkkkkkkk..',
    '..kwggggggggGk..',
    '..kkkkkkkkkkkk..',
    '...kwgGggGggdk..',
    '...kwgGggGggdk..',
    '...kwgGggGggdk..',
    '...kwgGggGggdk..',
    '...kwgGggGggdk..',
    '...kwgGggGggdk..',
    '...kggGGGGGGdk..',
    '...kkkkkkkkkkk..',
    '................',
    '................'],
  notis: [
    '................',
    '.......kk.......',
    '......kyyk......',
    '.....kyyyYk.....',
    '....kywyyyYk....',
    '....kwyyyyYk....',
    '....kyyyyyYk....',
    '....kyyyyyYk....',
    '...kyyyyyyyYk...',
    '..kyyyyyyyyyYk..',
    '..kYYYYYYYYYYk..',
    '...kkkkkkkkkk...',
    '......kook......',
    '.......kk.......',
    '................',
    '................'],
};
const CACHE = new Map();
function url(namn) {
  if (KARTOR[namn]) return ikonURL(namn);
  if (CACHE.has(namn)) return CACHE.get(namn);
  const m = EGNA[namn];
  if (!m || typeof document === 'undefined') return '';
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const g = c.getContext('2d');
  m.forEach((rad, y) => { for (let x = 0; x < 16; x++) { const col = PAL[rad[x]]; if (col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); } } });
  const u = c.toDataURL();
  CACHE.set(namn, u);
  return u;
}
// en emoji (med variantväljare och sammanfogning) och mellanslag först i texten
const LEDANDE = /^\s*(?:[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F195}][\uFE0F\u200D]*)+\s*/u;
export const utanEmoji = (s) => String(s).replace(LEDANDE, '');
// <img> + texten utan sin emoji – ikonen är bara bild (alt=""), texten står kvar för skärmläsare och tester
export function mik(namn, text = '') {
  const u = url(namn);
  return (u ? `<img class="pix-ik meny-ik" src="${u}" alt="">` : '') + utanEmoji(text);
}

// ---------- loggan ----------
const ROD = { ljus: '#f2705e', mitt: '#d8393d', mork: '#a8262e', kontur: '#5a1418', glans: '#ffd6c8' };
const BLA = { ljus: '#7fb8f4', mitt: '#3f86dc', mork: '#2a5aa8', kontur: '#16305e', glans: '#e2f0ff' };
const SKUGGA = '#2a1c1e';
let LOGGA = null;
export const LOGGA_W = 69, LOGGA_H = 10;
// PIXELCITY i fetstil (varje streck två bildpunkter brett), 69 × 10 bildpunkter med kontur och skugga
export function loggaURL() {
  if (LOGGA) return LOGGA;
  if (typeof document === 'undefined') return '';
  const W = LOGGA_W, H = LOGGA_H, X0 = 1, Y0 = 1;
  const fyll = new Int8Array(W * H).fill(-1);   // -1 = tomt, 0 = röd, 1 = blå (bokstavens rad sparas i rad[])
  const rad = new Int8Array(W * H);
  let cx = X0;
  [...'PIXELCITY'].forEach((ch, i) => {
    const G = BIG[ch], grupp = i < 5 ? 0 : 1;
    G.rows.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') for (const fx of [x, x + 1]) {
      const k = (Y0 + y) * W + cx + fx; fyll[k] = grupp; rad[k] = y;
    } });
    cx += G.w + 3;   // (fetstilen är en punkt bredare: två punkters mellanrum, där konturerna möts)
  });
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : fyll[y * W + x]);
  const dot = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  // skuggan: konturens form, en punkt ner och till höger
  const kontur = (x, y) => { if (at(x, y) >= 0) return -1; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) { const v = at(x + a, y + b); if (v >= 0) return v; } return -1; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x - 1, y - 1) >= 0 || kontur(x - 1, y - 1) >= 0) dot(x, y, SKUGGA);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = at(x, y);
    if (v < 0) { const k = kontur(x, y); if (k >= 0) dot(x, y, (k ? BLA : ROD).kontur); continue; }
    const P = v ? BLA : ROD, r = rad[y * W + x];
    let col = r <= 1 ? P.ljus : r <= 4 ? P.mitt : P.mork;
    if (r === 0 && at(x - 1, y) < 0) col = P.glans;      // glansen i varje streck uppe till vänster
    dot(x, y, col);
  }
  LOGGA = c.toDataURL();
  return LOGGA;
}
