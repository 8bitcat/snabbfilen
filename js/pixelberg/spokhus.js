// 👻 SPÖKHUSET på Pixelberg: spöktåget och det man ser där inne (scenen: js/scenes/pixelberg.js, huset: karta.js).
//
// Vagnen går på KLOCKAN, precis som berg-och-dalbanan – var 30:e sekund – så alla ser samma vagn på samma ställe och
// den som åker med en kompis ser samma spöken i samma ögonblick:
//   0–7 s   vagnen står vid perrongen (man kliver på; två platser)
//   7–9 s   den rullar till ingången – munnen – och in i huset
//   9–27 s  INNE: en lång mörk korridor som glider förbi (fladdermöss, garderoben där spöket hoppar fram – BU!,
//           skelettet som dansar, spindeln som firar sig ner, spegelsalen där man blir bred och lång, spökkungen
//           som vinkar hej då) – ritas över hela skärmen för den som sitter i vagnen
//   27–30 s vagnen kommer ut genom utgången och rullar tillbaka till perrongen; då kliver man av
// Snällt läskigt – barnen spelar också.
import { drawPerson } from '../core/people.js';
import { Pix, SMALL, BIG, ctxText, textW, mix, hash } from '../core/floor-pix.js';
import { SPOK_SPAR } from './karta.js';
import { $t } from '../core/i18n.js';

export const SPOK_CYKEL = 30, SPOK_PASTIG = 7, SPOK_IN = 9, SPOK_UT = 27, SPOK_INNE = SPOK_UT - SPOK_IN;
export function spokLage(nuS) {
  const n = Math.floor(nuS / SPOK_CYKEL), u = nuS - n * SPOK_CYKEL;
  return { n, u, station: u < SPOK_PASTIG, inne: u >= SPOK_IN && u < SPOK_UT, i: u - SPOK_IN, kvar: SPOK_PASTIG - u };
}
// vagnens plats utanför huset (synlig = inte inne i huset)
const ease = (u) => (1 - Math.cos(Math.max(0, Math.min(1, u)) * Math.PI)) / 2;
function langs(pts, u) {   // en punkt längs en bruten linje, u 0–1 efter längden
  const L = []; let tot = 0;
  for (let k = 1; k < pts.length; k++) { const d = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); L.push(d); tot += d; }
  let s = u * tot;
  for (let k = 0; k < L.length; k++) { if (s <= L[k] || k === L.length - 1) { const f = L[k] ? Math.min(1, s / L[k]) : 0; return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f]; } s -= L[k]; }
  return pts[pts.length - 1];
}
export function spokVagn(L) {
  const { x0, x1, y0, y1, cx } = SPOK_SPAR;
  if (L.u < SPOK_PASTIG) return { x: cx, y: y1, synlig: true };
  if (L.u < SPOK_IN) { const [x, y] = langs([[cx, y1], [x0, y1], [x0, y0]], ease((L.u - SPOK_PASTIG) / (SPOK_IN - SPOK_PASTIG))); return { x, y, synlig: y > y0 + 2 }; }
  if (L.u < SPOK_UT) return { x: x0, y: y0, synlig: false };
  const [x, y] = langs([[x1, y0], [x1, y1], [cx, y1]], ease((L.u - SPOK_UT) / (SPOK_CYKEL - SPOK_UT)));
  return { x, y, synlig: y > y0 + 2 };
}

// spökvagnen: svart med lila list och en pumplykta längst fram; två åkande sida vid sida (vända mot oss)
export function ritaSpokVagn(ctx, x, y, sitt, t, rad = false) {
  x = Math.round(x); y = Math.round(y);
  for (let s = 0; s < 2; s++) {
    const r = sitt[s]; if (!r) continue;
    const px = x + (s ? 5 : -4), kid = !!r.look?.kid;
    ctx.save(); ctx.beginPath(); ctx.rect(px - 9, y - 46, 18, 41); ctx.clip();
    drawPerson(ctx, px, y + (kid ? 9 : 14), r.look, 'down', rad ? 10 : 5);
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(10,8,16,.35)'; ctx.fillRect(x - 12, y + 4, 25, 2);
  ctx.fillStyle = '#1e1a24'; ctx.fillRect(x - 12, y - 7, 25, 9);
  ctx.fillStyle = '#8a4ad8'; ctx.fillRect(x - 12, y - 7, 25, 1); ctx.fillStyle = '#5a2a98'; ctx.fillRect(x - 12, y - 1, 25, 1);
  ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(x - 11, y - 6, 23, 1);
  // pumplyktan fram (till vänster – vagnen åker åt vänster in i huset)
  ctx.fillStyle = '#e87a20'; ctx.fillRect(x - 17, y - 7, 7, 7); ctx.fillRect(x - 18, y - 6, 9, 5); ctx.fillStyle = '#c85a10'; ctx.fillRect(x - 14, y - 7, 1, 7);
  ctx.fillStyle = Math.sin(t * 9) > -0.6 ? '#fff070' : '#c8a030'; ctx.fillRect(x - 16, y - 5, 1, 1); ctx.fillRect(x - 12, y - 5, 1, 1); ctx.fillRect(x - 16, y - 2, 5, 1);
  ctx.fillStyle = '#4a7a2a'; ctx.fillRect(x - 14, y - 9, 2, 2);
  for (const hx of [x - 8, x + 8]) { ctx.fillStyle = '#2a2830'; ctx.fillRect(hx - 2, y + 1, 5, 4); ctx.fillStyle = '#8a8a98'; ctx.fillRect(hx, y + 2, 1, 2); }
}

// ---------- inne i huset ----------
const FART = 36;   // korridoren glider förbi så här många px/s
// vad som händer när (sekunder inne): ljuden spelas av scenen när tiden passerar
export const SPOK_LJUD = [[0.4, 'spok'], [2.2, 'chirp'], [6.0, 'bu'], [9.0, 'pling'], [11.9, 'spok'], [16.6, 'fanfare']];
const SKRAMD = [[6.0, 7.3], [11.9, 13.0]];   // då åker armarna upp
export const spokRadd = (i) => SKRAMD.some(([a, b]) => i >= a && i < b);

const SPOKE = ['...wwwww...', '..wwwwwww..', '.wwwwwwwww.', '.wwkkwkkww.', '.wwkkwkkww.', 'wwwwwwwwwww', 'wwwwkkkwwww', 'wwwwkkkwwww', 'wwwwwwwwwww', 'wwwwwwwwwww', 'ww.www.www.', 'w...w...w..'];
const SKELETT = ['...www...', '..wwwww..', '..wkwkw..', '..wwwww..', '...wkw...', '....w....', '..wwwww..', '.w.www.w.', '.w..w..w.', '...www...', '....w....', '...www...', '..w...w..', '..w...w..', '..w...w..', '.ww...ww.'];
const FLADDER = [['w.......w', 'ww.kkk.ww', '.wwkkkww.', '...kkk...'], ['.........', '...kkk...', '.wwkkkww.', 'ww.....ww']];
function sprite(ctx, rader, x, y, farg, skala = 1) {
  rader.forEach((rad, j) => { for (let i = 0; i < rad.length; i++) { const c = rad[i]; if (c === '.') continue; ctx.fillStyle = farg[c] || '#ffffff'; ctx.fillRect(Math.round(x + i * skala), Math.round(y + j * skala), skala, skala); } });
}
// speglingen: åkarna ritas i en liten bild som spegelsalen töjer ut
let spegelCv = null;
function spegelbild(sitt) {
  spegelCv ||= document.createElement('canvas'); spegelCv.width = 40; spegelCv.height = 44;
  const c = spegelCv.getContext('2d'); c.clearRect(0, 0, 40, 44);
  sitt.forEach((r, s) => { if (r) drawPerson(c, 13 + s * 14, 40, r.look, 'down', 0); });
  return spegelCv;
}

// ---------- grafiken inne i huset (ritad om efter omritningen, v0.199.0 tog inte med den) ----------
// Mysigt läskigt och snällt (barnen åker också): stadens stil med tonramper på 3–5 toner, ljus uppifrån vänster,
// kontur i en mörkare ton i stället för svart och ett pixelkorn överallt. Korridoren (tapet, boasering, golv, spår)
// målas EN gång till en bit på 150 px som rullar förbi; kandelabrarna, porträtten, garderoben, spökena, skelettet och
// fladdermössen är cachade bilder – bara lågorna, ögonen och det som rör sig ritas varje bildruta.
const PER = 150;
const LILA = [0x140a1e, 0x1e1030, 0x2a183e, 0x3a2452, 0x4c3268];          // tapeten
const EK = [0x1a0e0a, 0x2c1a12, 0x44281a, 0x5e3a24, 0x7a5032];            // boaseringen, golvet, garderoben
const MASS = [0x5a3a10, 0x8a6020, 0xc89a3a, 0xf0d070, 0xfff0b8];           // mässing och guld
const SPOK = [0x6a68a8, 0x9a98d0, 0xc8c8ec, 0xeef0ff, 0xffffff];          // spökets vita (blålila skuggor)
const BEN = [0x8a8270, 0xb8b09c, 0xe0d8c4, 0xf8f2e4];
const KANT = 0x241a34;
const CACHE = new Map();
function cv(key, w, h, ox, oy, fn) {
  let c = CACHE.get(key);
  if (!c) { const P = new Pix(w, h, ox, oy); fn(P); c = { img: P.flush(), ox, oy }; CACHE.set(key, c); }
  return c;
}
const put = (ctx, c, x, y) => ctx.drawImage(c.img, Math.round(x) + c.ox, Math.round(y) + c.oy);
// mörk kontur runt det som redan är målat i en bild (en ton mörkare än grannen, aldrig svart)
function kontur(P) {
  const { w, h, d } = P, A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 160, add = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3]) continue;
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) if (A(x + dx, y + dy)) { const o = ((y + dy) * w + x + dx) * 4; add.push(x, y, mix(((d[o] << 16) | (d[o + 1] << 8) | d[o + 2]), KANT, 0.72)); break; }
  }
  for (let i = 0; i < add.length; i += 3) P.px(add[i] + P.ox, add[i + 1] + P.oy, add[i + 2]);
}

// korridoren: en bit på PER px × VH (taket med bjälkar, tapet med damastmönster, boasering, golv, spår och syllar)
function korridor(VH) {
  return cv('korr' + VH, PER, VH, 0, 0, (P) => {
    const golv = Math.round(VH * 0.74), tak = Math.round(VH * 0.14), b0 = golv - 14;
    // taket: mörka bjälkar med ljus underkant
    P.rect(0, 0, PER, tak, 0x07040c);
    for (let x = 0; x < PER; x += 30) { P.rect(x + 2, 0, 10, tak, EK[1]); P.vl(x + 2, 0, tak, EK[2]); P.vl(x + 11, 0, tak, EK[0]); P.hl(x + 2, tak - 1, 10, EK[3]); }
    // taklisten
    P.hl(0, tak, PER, EK[4]); P.hl(0, tak + 1, PER, EK[3]); P.hl(0, tak + 2, PER, EK[1]); P.hl(0, tak + 3, PER, SKUGGA, 0.5);
    // tapeten: band i två toner och ett damastmönster (lilja) var 30:e px, mörkare upptill (platta steg)
    const LILJA = ['..#..', '.###.', '#.#.#', '..#..', '.#.#.', '#...#'];
    for (let y = tak + 3; y < b0; y++) for (let x = 0; x < PER; x++) {
      const u = x % 30, st = u === 0 || u === 15 ? 0 : 2;
      let c = st === 0 ? LILA[1] : LILA[2];
      const my = ((y - tak - 3) % 24 + 24) % 24, mx = (u + (((y - tak - 3) / 24 | 0) & 1 ? 15 : 0)) % 30;
      if (mx >= 5 && mx < 10 && my >= 6 && my < 12 && LILJA[my - 6][mx - 5] === '#') c = LILA[3];
      if (mx >= 5 && mx < 10 && my === 5 && mx === 7) c = LILA[4];
      if (y < tak + 3 + 6) c = mix(c, LILA[0], 0.35);
      P.px(x, y, c);
    }
    // boaseringen: ek med fasade fält, ledstång överst och fotlist
    P.rect(0, b0, PER, 14, EK[2]);
    P.hl(0, b0 - 1, PER, EK[0]); P.hl(0, b0, PER, EK[4]); P.hl(0, b0 + 1, PER, EK[3]); P.hl(0, b0 + 2, PER, EK[1]);
    for (let x = 0; x < PER; x += 30) {
      P.rect(x + 3, b0 + 4, 24, 7, EK[3]); P.hl(x + 3, b0 + 4, 24, EK[1]); P.vl(x + 3, b0 + 4, 7, EK[1]); P.hl(x + 4, b0 + 10, 23, EK[4]); P.vl(x + 26, b0 + 5, 6, EK[4]);
      P.vl(x, b0 + 3, 11, EK[1]);
    }
    P.hl(0, golv - 1, PER, EK[0]);
    // golvet: långa plankor längs korridoren (skarv var 75:e px, förskjuten per rad), ljus kant och en glansrad
    for (let y = golv; y < VH; y++) {
      const ry = y - golv, rad = (ry / 6) | 0, iy = ry % 6, off = (rad * 29) % 75;
      for (let x = 0; x < PER; x++) {
        const xx = (x + off) % 75, pl = ((x + off) / 75) | 0, base = hash(pl, rad, 8) > 0.5 ? EK[2] : mix(EK[1], EK[2], 0.55);
        let c = base;
        if (iy === 5 || xx === 0) c = EK[0]; else if (iy === 0) c = mix(base, EK[3], 0.5);
        else if (iy === 2 && xx > 8 && xx < 30 && hash(pl, rad, 9) > 0.5) c = mix(base, EK[3], 0.6);
        P.px(x, y, c);
      }
    }
    for (let i = 0; i < 4; i++) P.darken(0, golv + i, PER, 1, 0.55 + i * 0.12);
    // spåret: syllar i trä (ljus överkant, mörk högerkant) och två räler i stål med glans
    for (let x = 0; x < PER; x += 8) { P.rect(x, VH - 21, 4, 9, EK[2]); P.hl(x, VH - 21, 4, EK[4]); P.vl(x + 3, VH - 20, 8, EK[0]); P.hl(x, VH - 12, 5, SKUGGA, 0.5); }
    for (const ry of [VH - 20, VH - 14]) { P.hl(0, ry - 1, PER, 0x9a9aac); P.hl(0, ry, PER, 0x5a5a6c); P.hl(0, ry + 1, PER, 0x2a2834); }
  });
}
const SKUGGA = 0x0e0814;
// kandelabern med tre ljus (lågorna ritas levande)
function kandelaber() {
  return cv('kand', 21, 20, -10, -8, (P) => {
    for (let x = -7; x <= 7; x++) { const y = Math.round(Math.abs(x) > 4 ? 0 : 1 + (4 - Math.abs(x)) * 0.25); P.px(x, y, MASS[3]); P.px(x, y + 1, MASS[1]); }
    for (const x of [-7, 7]) { P.rect(x - 1, -1, 3, 1, MASS[2]); P.px(x - 1, -1, MASS[4]); }
    P.rect(-1, -1, 3, 2, MASS[2]); P.px(-1, -1, MASS[4]);
    P.vl(0, 2, 7, MASS[3]); P.vl(1, 2, 7, MASS[1]); P.px(0, 5, MASS[4]); P.rect(-1, 5, 3, 1, MASS[2]);
    P.rect(-3, 9, 7, 2, MASS[2]); P.hl(-3, 9, 7, MASS[4]); P.hl(-2, 11, 5, MASS[0]);
    for (const lx of [-7, 0, 7]) { P.rect(lx, -6, 1, 5, 0xf8f0dc); P.px(lx + 1, -6, 0xd8ccb0); P.vl(lx + 1, -5, 4, 0xc8bca0); P.px(lx - 1, -5, 0xf8f0dc, 0.8); P.px(lx, -7, 0x3a2a1a); }
    kontur(P);
  });
}
// en låga (två bildrutor) med ett litet sken i platta steg
function laga(f) {
  return cv('laga' + f, 9, 11, -4, -8, (P) => {
    P.ell(0.5, -3.5, 4.5, 5, 0xffc860, 0.16, 3);
    P.px(0, -3 - f, 0xff9a30); P.px(0, -2, 0xffd860); P.px(0, -1, 0xffd860); P.px(0, -4 - f, 0xffe8a0, 0.8);
    P.px(f ? 1 : -1, -2, 0xff9a30, 0.7); P.px(0, -2, 0xfff6c0);
  });
}
// porträttet med guldram (ögonen ritas levande och följer vagnen)
function portratt(k) {
  return cv('port' + (k & 1), 23, 28, -11, 0, (P) => {
    P.rect(-10, 0, 21, 26, MASS[2]); P.hl(-10, 0, 21, MASS[4]); P.vl(-10, 1, 25, MASS[3]); P.vl(10, 1, 25, MASS[0]); P.hl(-9, 25, 20, MASS[0]);
    for (const [x, y] of [[-10, 0], [10, 0], [-10, 25], [10, 25]]) P.px(x, y, MASS[4]);
    P.rect(-8, 2, 17, 22, 0x1e1428); P.hl(-8, 2, 17, 0x120a1a); P.vl(-8, 3, 21, 0x120a1a);
    const kl = k & 1 ? [0x3a5a4a, 0x4a7060, 0x6a9080] : [0x5a3a5a, 0x7a4a72, 0x9a6a90];   // dräkten
    for (let y = 16; y < 24; y++) for (let x = -6; x <= 6; x++) if (Math.abs(x) <= 3 + (y - 16) * 0.5) P.px(x, y, x < -2 ? kl[2] : x > 2 ? kl[0] : kl[1]);
    const hud = [0x9a8a78, 0xc8b8a0, 0xe0d0b8];
    for (let y = 6; y < 16; y++) for (let x = -4; x <= 4; x++) if ((x * x) / 18 + ((y - 10.5) ** 2) / 26 <= 1) P.px(x, y, x < -1 ? hud[2] : x > 2 ? hud[0] : hud[1]);
    if (k & 1) { P.rect(-5, 4, 11, 3, 0x2a2030); P.hl(-6, 6, 13, 0x2a2030); P.px(-3, 4, 0x4a4058); } else { for (let y = 4; y < 17; y++) { P.px(-5, y, 0x6a4a2a); P.px(5, y, 0x4a3018); } P.rect(-4, 4, 9, 2, 0x6a4a2a); }
    P.hl(-1, 14, 3, 0x8a5a4a);
    P.rect(-10, 26, 21, 1, SKUGGA, 0.5);
  });
}
// garderoben (stängd eller öppen) med fötter och skugga
function garderob(oppen) {
  return cv('gard' + (oppen ? 1 : 0), 31, 48, -13, -45, (P) => {
    P.rect(-12, 0, 26, 2, SKUGGA, 0.5);
    P.rect(-12, -44, 25, 44, EK[2]); P.hl(-13, -45, 27, EK[4]); P.rect(-13, -44, 27, 3, EK[3]); P.hl(-13, -42, 27, EK[1]);
    P.vl(-12, -41, 41, EK[3]); P.vl(12, -41, 41, EK[0]);
    for (const x of [-11, 9]) P.rect(x, -1, 3, 2, EK[0]);
    const dorr = (x0) => { P.rect(x0, -40, 11, 37, EK[2]); P.hl(x0, -40, 11, EK[4]); P.vl(x0, -39, 36, EK[3]); P.vl(x0 + 10, -39, 36, EK[1]); P.hl(x0 + 1, -4, 10, EK[1]);
      P.rect(x0 + 2, -37, 7, 14, EK[3]); P.hl(x0 + 2, -37, 7, EK[1]); P.vl(x0 + 2, -36, 13, EK[1]); P.rect(x0 + 2, -20, 7, 14, EK[3]); P.hl(x0 + 2, -20, 7, EK[1]); P.vl(x0 + 2, -19, 13, EK[1]); };
    dorr(-11);
    if (!oppen) { dorr(1); P.vl(0, -40, 37, EK[0]); P.px(-2, -22, MASS[3]); P.px(-2, -21, MASS[1]); P.px(2, -22, MASS[3]); P.px(2, -21, MASS[1]); }
    else {
      P.rect(1, -40, 11, 37, 0x0e0a14); P.hl(1, -40, 11, 0x06040a); P.vl(1, -39, 36, 0x06040a);
      P.hl(2, -36, 9, EK[2]); P.px(6, -35, MASS[2]); P.px(6, -34, MASS[2]);                                     // hängaren
      P.rect(13, -41, 4, 40, EK[3]); P.vl(13, -41, 40, EK[4]); P.vl(16, -40, 39, EK[1]);                        // den öppna dörren
      P.px(14, -22, MASS[3]);
    }
    kontur(P);
  });
}
// spöket: runt huvud och vågig fåll i spökvitt med blålila skuggor, stora ögon med glans och rosa kinder;
// ritas om i varje storlek (aldrig förstorat) – s = 1, 2 eller 3
function spoke(s, f = 0, kung = false) {
  const w = 11 * s, h = 12 * s;
  return cv(`spoke${s}|${f}|${kung ? 1 : 0}`, w + 4, h + 4, -2, -2, (P) => {
    const cx = w / 2, r = w / 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const px = x + 0.5, py = y + 0.5;
      let in_ = false;
      if (py < r) in_ = (px - cx) ** 2 + (py - r) ** 2 <= r * r;
      else { const fall = h - 1.5 * s + Math.sin((px / w) * Math.PI * 3 + f * Math.PI) * 1.4 * s; in_ = py <= fall; }
      if (!in_) continue;
      const l = (-(px - cx) / r) * 0.55 - (py / h) * 0.6 + 0.55;
      P.px(x, y, l > 0.75 ? SPOK[4] : l > 0.3 ? SPOK[3] : l > -0.05 ? SPOK[2] : SPOK[1]);
    }
    // ögonen, glansen, kinderna och munnen
    const ey = Math.round(h * 0.36), ew = Math.max(1, Math.round(s * 1.5)), eh = Math.max(2, Math.round(s * 2.2));
    for (const ex of [Math.round(cx - w * 0.22) - (ew >> 1), Math.round(cx + w * 0.12) - (ew >> 1)]) {
      P.rect(ex, ey, ew, eh, 0x2a2048); P.px(ex, ey, 0xffffff);
      if (s > 1) { P.px(ex + 1, ey, 0xffffff); P.hl(ex, ey + eh - 1, ew, 0x4a3a78); }
      P.rect(ex - Math.round(s * 0.6), ey + eh + Math.round(s * 0.4), Math.max(1, s), Math.max(1, Math.round(s * 0.6)), 0xf8a0c0, 0.8);
    }
    const my = ey + eh + Math.round(s * 1.3), mw = Math.max(1, s);
    if (kung) { P.hl(Math.round(cx - mw), my, mw * 2, 0x2a2048); P.px(Math.round(cx - mw) - 1, my - 1, 0x2a2048); P.px(Math.round(cx + mw), my - 1, 0x2a2048); }
    else { P.rect(Math.round(cx - mw / 2) - 1, my, mw + 1, Math.max(2, s + 1), 0x2a2048); P.hl(Math.round(cx - mw / 2) - 1, my + Math.max(2, s + 1) - 1, mw + 1, 0xd05a7a); }
    kontur(P);
  });
}
// skelettet (dansar snällt): ben i fyra toner med kontur
function skelett(arm) {
  return cv('skel' + arm, 15, 22, -7, -1, (P) => {
    sprite({ fillRect: (x, y) => P.px(x - 4, y, BEN[2]), set fillStyle(_) {} }, SKELETT, 0, 0, {}, 1);
    for (let y = 0; y < 16; y++) for (let x = -4; x < 5; x++) { const o = ((y - P.oy) * P.w + (x - P.ox)) * 4; if (P.d[o + 3]) { const v = x < -1 ? BEN[3] : x > 1 ? BEN[1] : BEN[2]; P.px(x, y, v); } }
    P.px(-1, 2, 0x3a2e58); P.px(1, 2, 0x3a2e58); P.px(0, 4, 0x6a5a78);   // ögonhålen och näsan
    if (arm) { P.vl(-5, 3, 3, BEN[2]); P.vl(5, 4, 3, BEN[1]); } else { P.vl(-6, 6, 3, BEN[2]); P.vl(6, 3, 3, BEN[1]); }
    kontur(P);
  });
}
// fladdermusen (två bildrutor) – ritad i sin egen storlek, lila med mörkare vingar och röda ögon
function fladdermus(f) {
  return cv('flad' + f, 22, 12, -11, -5, (P) => {
    const V = [0x2a1e3e, 0x3e2e5a, 0x5a4680, 0x7a68a2];
    for (let x = -9; x <= 9; x++) {
      const ax = Math.abs(x); if (ax < 2) continue;
      const top = f ? Math.round(-4 + ax * 0.35) : Math.round(ax * 0.4 - 1), bot = f ? top + 2 + (ax < 6 ? 1 : 0) : top + 3 - (ax > 7 ? 1 : 0);
      for (let y = top; y <= bot; y++) P.px(x, y, y === top ? V[3] : y === bot ? V[0] : V[2]);
      if (ax % 3 === 0) P.px(x, bot + 1, V[1]);
    }
    P.rect(-2, -2, 5, 5, V[1]); P.hl(-2, -2, 5, V[2]); P.px(-2, -3, V[2]); P.px(2, -3, V[1]);
    P.px(-1, -1, 0xff6a7a); P.px(1, -1, 0xff6a7a); P.px(0, 1, 0xfff0f0);
    kontur(P);
  });
}
// spindeln: rund lila kropp med glans, snälla ögon och åtta ben
function spindel(v) {
  return cv('spind' + v, 25, 18, -12, -3, (P) => {
    for (let k = 0; k < 4; k++) { P.hl(-10 + k, 2 + k * 2 - v, 4, 0x3a2a4a); P.vl(-10 + k, 3 + k * 2 - v, 2, 0x3a2a4a); P.hl(7 - k, 2 + k * 2 - v, 4, 0x2a1e38); P.vl(10 - k, 3 + k * 2 - v, 2, 0x2a1e38); }
    for (let y = -1; y < 12; y++) for (let x = -5; x <= 5; x++) if ((x * x) / 30 + ((y - 5) ** 2) / 42 <= 1) P.px(x, y, x + y < 2 ? 0x5a4678 : x + y < 9 ? 0x3e2e58 : 0x2a1e40);
    P.px(-3, 1, 0x8a78b0); P.px(-2, 0, 0x8a78b0);
    P.rect(-3, 2, 3, 3, 0xf4f1ea); P.rect(1, 2, 3, 3, 0xf4f1ea); P.px(-2, 3, 0x1e1a24); P.px(2, 3, 0x1e1a24); P.px(-3, 2, 0xffffff); P.px(1, 2, 0xffffff);
    P.hl(-1, 7, 3, 0xd06080); P.px(-4, 6, 0xf8a0c0, 0.7); P.px(4, 6, 0xf8a0c0, 0.7);
    kontur(P);
  });
}
// mörkret runt pumplyktan: platta steg med Bayer-dither i stället för en mjuk toning (en bild per skärmstorlek)
function morker(VW, VH, CX) {
  return cv(`mork${VW}|${VH}|${CX}`, VW, VH, 0, 0, (P) => {
    const cy = VH - 30, R = VW * 0.62;
    for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {
      const d = Math.hypot(x + 0.5 - CX, y + 0.5 - cy);
      if (d < 24) continue;
      const u = Math.min(1, (d - 24) / (R - 24)), a = u < 0.55 ? (u / 0.55) * 0.45 : 0.45 + ((u - 0.55) / 0.45) * 0.41;
      const q = Math.floor(a * 6) / 6;                                   // platta ringar
      if (q > 0) P.px(x, y, 0x06030c, Math.min(0.9, q));
    }
    P.ell(CX - 14, VH - 12, 34, 16, 0xff9a40, 0.1, 3);   // pumplyktans varma sken på golvet
  });
}

// bygg bilderna i förväg (när man kliver på vagnen), så att första bildrutan inne i huset inte hackar
export function forberedSpokInne(VW, VH) {
  const CX = Math.round(VW * 0.36), golv = Math.round(VH * 0.74), tak = Math.round(VH * 0.14);
  korridor(VH); morker(VW, VH, CX); kandelaber(); laga(0); laga(1); portratt(0); portratt(1); garderob(false); garderob(true);
  for (const s of [1, 2, 3]) for (const f of [0, 1]) spoke(s, f);
  spoke(2, 0, true); spoke(2, 1, true); krona(); skelett(0); skelett(1); fladdermus(0); fladdermus(1); spindel(0); spindel(1);
  kagla(golv - tak); spegelram(); spegelglans();
}
// hela skärmen: korridoren, det som händer, vagnen med åkarna, mörkret runt lyktan
export function ritaSpokInne(ctx, VW, VH, i, sitt, t) {
  const CX = Math.round(VW * 0.36), golv = Math.round(VH * 0.74), tak = Math.round(VH * 0.14), sx = (X) => Math.round(X - i * FART + CX);
  ctx.fillStyle = '#0c0812'; ctx.fillRect(0, 0, VW, VH);
  // korridoren rullar förbi (samma fart som allt annat)
  const K = korridor(VH), off = ((Math.round(i * FART) % PER) + PER) % PER;
  for (let x = -off; x < VW; x += PER) ctx.drawImage(K.img, x, 0);
  for (let k = 0; k < 6; k++) { const x = ((k * 97 - Math.round(i * FART * 0.9)) % (VW + 60) + VW + 60) % (VW + 60) - 30; ctx.fillStyle = 'rgba(210,210,230,.35)'; for (let j = 0; j < 12; j++) { ctx.fillRect(x + j, tak + Math.round(Math.sin(j / 3) * 2) + 2, 1, 1); ctx.fillRect(x + 6, tak + j, 1, 1); } }   // spindelväv i taket
  // kandelabrar och porträtt med ögon som följer vagnen
  for (let k = -1; k < 12; k++) {
    const kx = sx(k * 150 + 40); if (kx < -30 || kx > VW + 30) continue;
    const ky = tak + Math.round((golv - tak) * 0.38);
    put(ctx, kandelaber(), kx, ky);
    for (const lx of [-7, 0, 7]) put(ctx, laga(Math.sin(t * 14 + lx + k) > 0 ? 1 : 0), kx + lx, ky - 6);
    const px = sx(k * 150 + 115); if (px < -30 || px > VW + 30) continue;
    const py = tak + 8;
    put(ctx, portratt(k), px, py);
    const ox = CX > px + 20 ? 1 : 0;
    ctx.fillStyle = '#f4f1ea'; ctx.fillRect(px - 3, py + 9, 2, 2); ctx.fillRect(px + 1, py + 9, 2, 2); ctx.fillStyle = '#1e1a24'; ctx.fillRect(px - 3 + ox, py + 10, 1, 1); ctx.fillRect(px + 1 + ox, py + 10, 1, 1);
  }
  // 1) skylten VÄLKOMMEN IN! hänger i kedjor från taket
  { const x = sx(1.2 * FART + 30), s = $t('VÄLKOMMEN IN!'), w = textW(SMALL, s) + 10; if (x > -w && x < VW + w) {
    const sw = Math.round(Math.sin(t * 2) * 2), x0 = x - (w >> 1) + sw, y0 = tak + 18;
    ctx.fillStyle = '#8a8a9a'; for (let j = 0; j < 18; j += 2) { ctx.fillRect(x - (w >> 2) + Math.round(sw * j / 18), tak + j, 1, 1); ctx.fillRect(x + (w >> 2) + Math.round(sw * j / 18), tak + j, 1, 1); }
    ctx.fillStyle = '#2c1a12'; ctx.fillRect(x0 - 1, y0 - 1, w + 2, 13); ctx.fillStyle = '#5e3a24'; ctx.fillRect(x0, y0, w, 11); ctx.fillStyle = '#7a5032'; ctx.fillRect(x0, y0, w, 1); ctx.fillRect(x0, y0, 1, 10); ctx.fillStyle = '#44281a'; ctx.fillRect(x0 + 1, y0 + 10, w - 1, 1); ctx.fillRect(x0 + w - 1, y0 + 1, 1, 9);
    ctxText(ctx, SMALL, s, x0 + 5, y0 + 4, '#1e4a1a'); ctxText(ctx, SMALL, s, x0 + 5, y0 + 3, '#a8ff78');
  } }
  // 2) fladdermössen sveper förbi
  if (i > 1.8 && i < 5.8) for (let k = 0; k < 7; k++) { const x = VW + 20 - (i - 1.8) * 170 + k * 26 + (k % 3) * 11, y = tak + 12 + (k % 4) * 12 + Math.sin(t * 8 + k) * 5; put(ctx, fladdermus(Math.floor(t * 10 + k) % 2), x + 9, y + 4); }
  // 3) garderoben – spöket hoppar fram: BU!
  { const gx = sx(6.2 * FART), gy = golv - 14; if (gx > -40 && gx < VW + 40) {
    const oppen = i >= 6.0;
    put(ctx, garderob(oppen), gx, gy);
    if (i >= 6.0 && i < 7.6) { const u = Math.min(1, (i - 6) / 0.35), sk = 1 + Math.round(u * 2), bx = gx + 6 - (11 * sk) / 2 + u * 10, by = gy - 34 - u * 22 + Math.sin(t * 7) * 2; put(ctx, spoke(sk, Math.floor(t * 4) & 1), bx, by); if (i < 7.2) { const s = $t('BU!'); ctxText(ctx, BIG, s, Math.round(bx + 11 * sk + 4), Math.round(by - 4), '#5a3a10', 2); ctxText(ctx, BIG, s, Math.round(bx + 11 * sk + 3), Math.round(by - 5), '#ffe060', 2); } }
  } }
  // 4) skelettet dansar på en liten scen i en ljuskägla
  { const x = sx(9.5 * FART), y = golv - 6; if (x > -40 && x < VW + 40) {
    put(ctx, kagla(golv - tak), x, tak);
    ctx.fillStyle = '#2a0e1a'; ctx.fillRect(x - 19, y - 2, 39, 7); ctx.fillStyle = '#5a2a3a'; ctx.fillRect(x - 18, y - 2, 37, 6); ctx.fillStyle = '#8a4a5a'; ctx.fillRect(x - 18, y - 2, 37, 1); ctx.fillStyle = '#3a1626'; ctx.fillRect(x - 18, y + 3, 37, 1);
    ctx.fillStyle = '#f0d070'; for (let k = -16; k <= 16; k += 4) ctx.fillRect(x + k, y, 1, 1);
    const hopp = Math.round(Math.abs(Math.sin(t * 6)) * 3), arm = Math.floor(t * 4) % 2;
    put(ctx, skelett(arm), x, y - 18 - hopp);
    for (let k = 0; k < 3; k++) { const nx = Math.round(x + 10 + k * 7), ny = Math.round(y - 30 - ((t * 12 + k * 9) % 20)); ctx.fillStyle = '#5a3a10'; ctx.fillRect(nx + 1, ny + 1, 2, 2); ctx.fillStyle = '#ffe060'; ctx.fillRect(nx, ny, 2, 2); ctx.fillRect(nx + 1, ny - 4, 1, 4); }
  } }
  // 5) spindeln firar sig ner framför vagnen
  if (i > 11.6 && i < 13.6) {
    const u = (i - 11.6) / 2, ner = u < 0.25 ? u / 0.25 : u < 0.7 ? 1 - Math.sin((u - 0.25) * 14) * 0.05 * (1 - u) : 1 - (u - 0.7) / 0.3;
    const x = CX + 22, y = tak + Math.round(ner * (golv - tak) * 0.52);
    ctx.fillStyle = 'rgba(230,230,240,.7)'; ctx.fillRect(x, tak, 1, y - tak);
    put(ctx, spindel(Math.sin(t * 10) > 0 ? 1 : 0), x, y);
  }
  // 6) spegelsalen: man blir bred, lång och vågig
  if (sitt.some(Boolean)) {
    const bild = spegelbild(sitt);
    [[13.7, 1.9, 0.7], [15.0, 0.7, 1.5], [16.3, 1.2, 1.2]].forEach(([T, ax, ay], k) => {
      const x = sx(T * FART + 20), w = 34, h = 40, y = tak + 8; if (x < -w || x > VW + w) return;
      put(ctx, spegelram(), x, y);
      ctx.save(); ctx.beginPath(); ctx.rect(x - (w >> 1), y, w, h); ctx.clip();
      if (k === 2) for (let r = 0; r < 44; r += 2) ctx.drawImage(bild, 0, r, 40, 2, Math.round(x - 20 + Math.sin(t * 6 + r / 5) * 3), Math.round(y + h - 44 * ay + r * ay), 40, Math.ceil(2 * ay));
      else ctx.drawImage(bild, Math.round(x - 20 * ax), Math.round(y + h - 44 * ay), Math.round(40 * ax), Math.round(44 * ay));
      ctx.restore();
      put(ctx, spegelglans(), x, y);
    });
  }
  // 7) spökkungen vinkar hej då – och ljuset i slutet av tunneln
  if (i > 15.8) {
    const x = sx(17.4 * FART), y = Math.round(tak + 6 + Math.sin(t * 3) * 3);
    put(ctx, spoke(2, Math.floor(t * 3) & 1, true), x - 11, y);
    put(ctx, krona(), x, y);
    if (i > 16.4) { const s = $t('HEJ DÅ – KOM SNART IGEN!'), w = textW(SMALL, s) + 8; ctx.fillStyle = 'rgba(20,18,26,.85)'; ctx.fillRect(x - (w >> 1), y + 28, w, 10); ctxText(ctx, SMALL, s, x - (w >> 1) + 4, y + 30, '#e8f0ff'); }
  }
  // vagnen i förgrunden
  ritaSpokVagn(ctx, CX, VH - 18 + (Math.sin(t * 11) > 0.6 ? 1 : 0), sitt, t, spokRadd(i));
  // mörkret runt pumplyktan (platta, dithrade steg); ljuset fladdrar ibland
  put(ctx, morker(VW, VH, CX), 0, 0);
  if (Math.sin(t * 13) > 0.85) { ctx.fillStyle = 'rgba(6,3,12,.08)'; ctx.fillRect(0, 0, VW, VH); }
  if (i < 0.6) { ctx.fillStyle = `rgba(0,0,0,${(1 - i / 0.6).toFixed(2)})`; ctx.fillRect(0, 0, VW, VH); }
  if (i > 17.2) { ctx.fillStyle = `rgba(255,250,235,${Math.min(1, (i - 17.2) / 0.8).toFixed(2)})`; ctx.fillRect(0, 0, VW, VH); }
}
// ljuskäglan över skelettets scen: platta toner som blir bredare nedåt
function kagla(h) {
  return cv('kagla' + h, 41, h, -20, 0, (P) => {
    for (let y = 0; y < h; y++) { const hw = 3 + (y / h) * 14; for (let x = Math.floor(-hw); x <= hw; x++) { const e = Math.abs(x + 0.5) / hw; P.px(x, y, 0xfff0b4, e < 0.5 ? 0.14 : e < 0.85 ? 0.09 : 0.05); } }
  });
}
// spegelns ram i guld och glasets reflex (spegelbilden ritas emellan)
function spegelram() {
  return cv('spegel', 40, 46, -19, -3, (P) => {
    P.rect(-19, -3, 38, 46, MASS[1]); P.rect(-18, -2, 36, 44, MASS[2]); P.hl(-18, -2, 36, MASS[4]); P.vl(-18, -1, 43, MASS[3]); P.vl(17, -1, 43, MASS[0]); P.hl(-17, 41, 35, MASS[0]);
    for (const [x, y] of [[-18, -2], [17, -2], [-18, 41], [17, 41], [0, -3]]) { P.px(x, y, MASS[4]); P.px(x, y + 1, MASS[3]); }
    for (let y = 0; y < 40; y++) for (let x = -17; x < 17; x++) P.px(x, y, y < 8 ? 0xa8c4d4 : y < 30 ? 0x8aaabc : 0x7a98ac);
  });
}
function spegelglans() {
  return cv('spegelglans', 34, 40, -17, 0, (P) => {
    for (let k = 0; k < 2; k++) for (let y = 0; y < 40; y++) { const x = -14 + k * 5 + Math.round(y * 0.25); if (x < 16) P.px(x, y, 0xffffff, k ? 0.18 : 0.3); if (!k && x + 1 < 16) P.px(x + 1, y, 0xffffff, 0.18); }
  });
}
// spökkungens krona i guld med en röd sten
function krona() {
  return cv('krona', 17, 9, -8, -8, (P) => {
    P.rect(-7, -5, 15, 5, MASS[2]); P.hl(-7, -5, 15, MASS[3]); P.hl(-7, -1, 15, MASS[0]);
    for (const k of [-7, -2, 3, 7]) { P.vl(k, -8, 3, MASS[2]); P.px(k, -8, MASS[4]); }
    P.rect(-1, -4, 2, 2, 0xe04848); P.px(-1, -4, 0xff9a9a);
    kontur(P);
  });
}

// utanför: spöket som tittar ut genom vindsfönstret då och då, och fladdermössen runt tornet
export function ritaSpoktitt(ctx, x, y, t) {
  const fas = (t * 0.45) % 6; if (fas > 2.2) return;
  const upp = fas < 0.4 ? fas / 0.4 : fas > 1.8 ? (2.2 - fas) / 0.4 : 1, yy = Math.round(y + 6 - upp * 7);
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, 6.5, 0, Math.PI * 2); ctx.clip();
  sprite(ctx, SPOKE.slice(0, 8), x - 5, yy, { w: '#f4f1ea', k: '#1e1a24' }, 1);
  ctx.restore();
}
export function ritaFladdermus(ctx, x, y, t, k) {
  sprite(ctx, FLADDER[Math.floor(t * 9 + k) % 2], x - 4, y - 2, { w: '#3a2a4a', k: '#1a1222' });
}
