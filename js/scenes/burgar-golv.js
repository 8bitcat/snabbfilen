// Burgarbarens golv och markskuggor (omritningen 2026-12-21, «gör om allting så det blir fint»).
// Delas av Burgarbaren (js/scenes/shop-burgarbar.js) och jobbet där (js/jobs/jobb-burgare.js), så
// att det röd-kräm-rutiga golvet ser likadant ut på båda ställena.
//
// Stilen som i nya Landet: platta ytor med en ramp på fem toner i stället för brus. Ljuset kommer
// uppifrån vänster, så varje platta har en ljus överkant och en mörkare underkant mot fogen. Scenen
// ger en ljusfunktion (nivå 0–4 per pixel): ljust mitt i rummet och under lamporna, mörkare mot
// kanterna. Glansen är korta diagonala blänk på de ljusa plattorna, slitaget är matta fläckar, repor
// och en och annan kantstött eller sprucken platta där folk går mest. Allt målas en gång i den
// cachade bakgrunden.
import { hash } from '../core/floor-pix.js';

// tonerna, mörk → ljus (nivå 0–4); fogen följer plattornas nivå
const ROD = [0x5c1218, 0x7a1a22, 0x98242a, 0xb42e30, 0xcc3c38];
const KRAM = [0x82796f, 0x9e9689, 0xb8b0a2, 0xd0c9bb, 0xe6e0d3];
const FOG = [0x34262a, 0x423232, 0x523c3a, 0x624844, 0x725450];
const BLANK = { rod: 0xe0645a, kram: 0xf8f4ea };   // glansens blänk
export const SKUGGA = 0x24141a;                      // markskuggans ton (blandas med golvet under)

const ci = (v) => (v < 0 ? 0 : v > 4 ? 4 : v | 0);

// Schackgolvet. ljus(x, y, mx, my) → nivå 0–4 (mx, my = plattans mitt: rummets ramp tas per platta,
// så att varje platta är platt; ljusfläckar från lampor och fönster kan följa pixlarna). slit = rektanglar [x0, y0, x1, y1] där folk går mest.
// Plattan (tx, ty) är röd när tx + ty är jämnt (samma mönster som förut).
//
// takt = true: golvet går i takt varannan platta i sidled (bara ramp och glans; slitage bara i slit-rutorna,
// som då ska ligga en bit in från kanterna). Jobben på
// breda telefoner fortsätter golvet ut i banden på sidorna (js/main.js byggKanter mäter mönstrets period
// i bilden), och då måste varje rad upprepa sig – ljus(…) ska då bara bero på höjden.
export function schackGolv(P, { x0 = 0, y0, x1, y1, tw = 16, th = 12, ljus, slit = [], seed = 1, takt = false }) {
  const iSlit = (x, y) => slit.some((r) => x >= r[0] && x < r[2] && y >= r[1] && y < r[3]);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const lx = (x - x0) % tw, ly = (y - y0) % th, tx = ((x - x0) / tw) | 0, ty = ((y - y0) / th) | 0;
    const mitt = (x0 + tx * tw + (tw >> 1)), mittY = (y0 + ty * th + (th >> 1));
    const L = ci(ljus(x, y, mitt, mittY));
    if (lx === 0 || ly === 0) { P.px(x, y, FOG[L]); continue; }
    const rod = ((tx + ty) & 1) === 0, T = rod ? ROD : KRAM;
    const sliten = iSlit(mitt, mittY), jamn = takt && !sliten;   // (i takt: slitage bara inne i slit-rutorna)
    const h1 = jamn ? 0 : hash(tx, ty, seed), h2 = jamn ? 0.5 : hash(tx, ty, seed + 7), h3 = jamn ? 0.5 : hash(tx, ty, seed + 3);
    let t = L;
    // i takt: en och annan utbytt platta i en mattare ton (golvet blir inte helt mönsterlikt, och banden på
    // breda telefoner får lite spelrum när de letar en ren bit att fortsätta)
    if (takt && hash(tx, ty, seed + 11) < 0.22) t = L - 1;
    // plattans kanter: ljus överkant (ljuset uppifrån), mörkare underkant och högerkant mot fogen
    if (ly === 1) t = L + 1;
    else if (ly === th - 1 || lx === tw - 1) t = L - 1;
    // kantstött hörn (fogen syns igenom) – oftare där folk går
    if (h3 < (sliten ? 0.12 : 0.04) && lx + (ly - 1) <= 2 && lx >= 1) { P.px(x, y, FOG[L]); continue; }
    // spricka: en hackig diagonal över plattan
    if (h3 > 0.975) {
      const cy = 2 + Math.round(((tw - 2 - lx) * (th - 4)) / (tw - 2)) + ((lx >> 2) & 1);
      if (ly === cy && lx > 1 && lx < tw - 2) { P.px(x, y, FOG[ci(L + 1)]); continue; }
    }
    // slitage: matt, nött fläck mitt på plattan där folk går
    if (sliten && h2 < 0.38 && ly > 1 && ly < th - 1) {
      const ox = (h1 - 0.5) * 4, oy = (h2 - 0.2) * 2;
      const d = Math.hypot((lx - tw / 2 - ox) / (tw * 0.36), (ly - th / 2 - oy) / (th * 0.22));
      if (d < 1) t = Math.min(t, L - 1);
    }
    // repa: kort snett streck i en mörkare ton
    if (h2 > (sliten ? 0.78 : 0.95)) {
      const rx = 3 + ((h1 * 7) | 0), ry = 3 + ((h3 * (th - 6)) | 0);
      if ((lx === rx && ly === ry) || (lx === rx + 1 && ly === ry) || (lx === rx + 2 && ly === ry + 1) || (lx === rx + 3 && ly === ry + 1)) t = L - 1;
    }
    // glans: kort diagonalt blänk uppe till vänster på de ljusa plattorna
    if (L >= 2 && h1 < 0.62 && !sliten) {
      const g = (lx === 4 && ly === 2) || (lx === 3 && ly === 3) || (lx === 2 && ly === 4);
      const g2 = (lx === 5 && ly === 2) || (lx === 6 && ly === 2) || (lx === 4 && ly === 3);
      if (g) { P.px(x, y, L >= 3 ? (rod ? BLANK.rod : BLANK.kram) : T[ci(L + 2)]); continue; }
      if (g2) t = L + 1;
    }
    P.px(x, y, T[ci(t)]);
  }
}

// Markskugga: platt ellips i två toner (kärna och kant), ingen utjämning.
export function skugga(P, cx, cy, rx, ry, k = 1) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
    const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (d >= 1) continue;
    P.px(x, y, SKUGGA, (d < 0.7 ? 0.5 : 0.28) * k);
  }
}
// Markskugga under något rakt (bänk, disk): rektangel med rundade hörn och en ljusare kant.
export function rektSkugga(P, x0, y0, x1, y1, k = 1) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const kant = x === x0 || x === x1 - 1 || y === y0 || y === y1 - 1;
    const horn = (x === x0 || x === x1 - 1) && (y === y0 || y === y1 - 1);
    if (horn) continue;
    P.px(x, y, SKUGGA, (kant ? 0.28 : 0.5) * k);
  }
}
// samma skugga som egen liten bild (för möbler som ritas ovanpå bakgrunden varje bildruta)
export function skuggBild(rx, ry, k = 1) {
  const w = Math.ceil(rx * 2) + 2, h = Math.ceil(ry * 2) + 2;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'), cx = w / 2, cy = h / 2;
  const col = `${(SKUGGA >> 16) & 255},${(SKUGGA >> 8) & 255},${SKUGGA & 255}`;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (d >= 1) continue;
    g.fillStyle = `rgba(${col},${(d < 0.7 ? 0.5 : 0.28) * k})`;
    g.fillRect(x, y, 1, 1);
  }
  return c;
}
