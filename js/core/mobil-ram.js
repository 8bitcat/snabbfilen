// 📱 Mobilens ram och skärmbakgrund i pixlar (grafikgranskningen 21 dec: «skärmen är en mjuk gradient med svart
// ram … Telefonen ser inte ut som en telefon»). Allt ritas EN gång till små bilder (dataURL) som css/style.css
// skalar upp med heltal och image-rendering: pixelated (--mob-s = 2 på datorn, 3 på telefonen):
//   --mob-ram     ramen som 9-delad border-image: hörn i trappsteg, mörk kontur (inte svart), ljus kant uppe
//                 till vänster, skugga nere till höger och en liten glans i hörnet uppe till vänster
//   --mob-kamera  kamerahålet mitt i överkanten
//   --mob-knappar volymknapparna på vänster sida
//   --mob-tapet   skärmens bakgrund: fyra platta himmelsband, två moln och stadens siluett med tända fönster
// Bara grafik: mobilens mått, kolumner och knappar styrs som förut av css/style.css.

// rampen: en metallkant runt telefonen (ljus där ljuset kommer från, uppifrån vänster) och glasfronten innanför
const K = {
  kontur: '#121016', metallLjus: '#7c7590', metall: '#4f495e', metallMork: '#2e2a38', metallSkugga: '#221f2a',
  innerKontur: '#16131b', glas: '#2a2632', glasGlans: '#3a3546', glans: '#d2cbe2', glans2: '#a59fba',
};
const C = 8;                    // hörnets storlek i bildpunkter (border-image-slice)
const N = C * 2 + 1;            // bilden: hörn + 1 punkt i mitten som sträcks ut
const R = 6;                    // hörnets radie – ger trappstegen

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const px = (g, x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };

// ramen: lager 0 = kontur, 1–2 = metallkanten (ljus/mörk efter sidan), 3 = glasets kant, sedan glasets platta färg
function ram() {
  const [c, g] = canvas(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const p = x + 0.5, q = y + 0.5;
    const dx = Math.max(R - p, 0, p - (N - R)), dy = Math.max(R - q, 0, q - (N - R));
    const d = dx > 0 && dy > 0 ? R - Math.hypot(dx, dy) : Math.min(p, q, N - p, N - q);
    if (d < 0) continue;                       // utanför det rundade hörnet: genomskinligt
    const lag = Math.floor(d), ljus = q < N - p;   // ovanför diagonalen = vänd mot ljuset
    let col = K.glas;
    if (lag === 0) col = K.kontur;
    else if (lag === 1) col = ljus ? K.metallLjus : K.metallMork;
    else if (lag === 2) col = ljus ? K.metall : K.metallSkugga;
    else if (lag === 3) col = K.innerKontur;
    const tl = x < C && y < C;
    // glansen uppe till vänster: en kort båge på metallkanten, en prick innanför och ett streck på glaset
    if (tl && lag === 1 && x + y >= 4 && x + y <= 9) col = K.glans;
    if (tl && lag === 2 && x + y >= 6 && x + y <= 8) col = K.glans2;
    if (tl && lag === 4 && x + y >= 9 && x + y <= 10) col = K.glasGlans;
    px(g, x, y, col);
  }
  return c.toDataURL();
}

// små kartor: en bokstav per punkt, punkt = genomskinligt
function karta(rader, pal) {
  const [c, g] = canvas(rader[0].length, rader.length);
  rader.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) px(g, x, y, pal[ch]); }));
  return c.toDataURL();
}
const kamera = () => karta(['.kk.', 'kBck', 'kBBk', '.kk.'], { k: '#0b0a0f', B: '#1d2740', c: '#7d9be0' });
// två volymknappar som sticker ut 3 punkter till vänster; fjärde kolumnen ligger på ramens kontur
function knappar() {
  const en = ['kkkk', 'klmk', 'klmk', 'klmk', 'klmk', 'klmk', 'klmk', 'kmdk', 'kkkk'];
  return karta([...en, '....', '....', '....', ...en], { k: K.kontur, l: K.metallLjus, m: K.metall, d: K.metallMork });
}

// skärmens tapet: 96 × 56 punkter, upprepas i sidled och står på skärmens botten (ovanför ytan står band A)
export const TAPET_W = 96, TAPET_H = 56, TAPET_TOPP = '#3d7bd3';
function tapet() {
  const [c, g] = canvas(TAPET_W, TAPET_H);
  const band = [[0, TAPET_TOPP], [12, '#4a8de0'], [24, '#6aa5ea'], [35, '#a8d4ff']];
  band.forEach(([y0, col], i) => { g.fillStyle = col; g.fillRect(0, y0, TAPET_W, (band[i + 1]?.[0] ?? TAPET_H) - y0); });
  // molnen: platta, ljus ovansida och en skuggrad under – ingen kontur
  const moln = (x0, y0, rader) => rader.forEach((r, y) => [...r].forEach((ch, x) => {
    const col = { w: '#f4f1ea', W: '#ffffff', s: '#c9dcf2' }[ch]; if (col) px(g, (x0 + x) % TAPET_W, y0 + y, col);
  }));
  moln(8, 14, ['...WWw.....', '..WWwwww...', '.Wwwwwwwww.', 'wwwwwwwwwww', '.sssssssss.']);
  moln(58, 25, ['..Ww....', '.Wwwww..', 'wwwwwwww', '.ssssss.']);
  moln(82, 5, ['.Ww..', 'wwwww', '.sss.']);
  // stadens siluett: en ljusare rad långt bort, en mörkare rad nära med fönster
  const hus = (rad, col, topp, sida) => rad.forEach(([x, w, h]) => {
    const y = TAPET_H - h;
    g.fillStyle = col; g.fillRect(x, y, w, h);
    g.fillStyle = topp; g.fillRect(x, y, w, 1); g.fillRect(x, y, 1, h);       // ljus kant uppe och till vänster
    g.fillStyle = sida; g.fillRect(x + w - 1, y + 1, 1, h - 1);              // skuggsida till höger
  });
  hus([[0, 9, 17], [10, 7, 23], [18, 11, 14], [30, 6, 26], [37, 10, 19], [48, 8, 15], [57, 12, 22], [70, 7, 17], [78, 9, 25], [88, 8, 13]],
    '#86b4e6', '#9cc4ee', '#76a6dc');
  // spiran på det höga huset långt bort och en antenn
  g.fillStyle = '#86b4e6'; g.fillRect(33, TAPET_H - 30, 1, 4); g.fillRect(82, TAPET_H - 28, 1, 3);
  const nara = [[2, 8, 10], [11, 6, 14], [19, 9, 8], [29, 7, 12], [38, 10, 16], [50, 6, 9], [57, 8, 13], [67, 11, 10], [80, 7, 15], [89, 6, 8]];
  hus(nara, '#4e7fc4', '#6895d2', '#3f6db0');
  // tända och släckta fönster på de nära husen (fast mönster, inget brus)
  nara.forEach(([x, w, h], i) => {
    for (let yy = TAPET_H - h + 3; yy < TAPET_H - 2; yy += 3) for (let xx = x + 2; xx < x + w - 2; xx += 2) {
      const tand = ((xx * 7 + yy * 3 + i * 5) % 11) < 3;
      px(g, xx, yy, tand ? '#ffd23f' : '#3a64a4');
    }
  });
  // gatan längst ner: en mörk rad med en ljus kant
  g.fillStyle = '#35609e'; g.fillRect(0, TAPET_H - 2, TAPET_W, 2);
  g.fillStyle = '#5a88c8'; g.fillRect(0, TAPET_H - 2, TAPET_W, 1);
  return c.toDataURL();
}

let BILDER = null;
// sätter bilderna som css-variabler på mobilen (en gång – bilderna cachas)
export function mobilRam(el) {
  if (!el || typeof document === 'undefined') return;
  try {
    BILDER ||= { ram: ram(), kamera: kamera(), knappar: knappar(), tapet: tapet() };
    el.style.setProperty('--mob-ram', `url("${BILDER.ram}")`);
    el.style.setProperty('--mob-kamera', `url("${BILDER.kamera}")`);
    el.style.setProperty('--mob-knappar', `url("${BILDER.knappar}")`);
    el.style.setProperty('--mob-tapet', `url("${BILDER.tapet}")`);
  } catch (e) { console.error('mobilens ram', e); }
}
