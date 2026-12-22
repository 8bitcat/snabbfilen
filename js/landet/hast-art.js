// HÄSTEN MED RYTTARE (landet.js när man rider, hopp.js på hinderbanan). En egen, detaljerad häst från sidan
// i samma stil som Landets djur (djur.js): tonramper [mörk, skugga, bas, ljus, högdager] med rund skuggning,
// ljuset uppifrån vänster (vänstervända bildrutor målas med ljuset från andra hållet och speglas), musklerna
// på bog, länd och lår markerade med toner, man och svans i egen ramp med lösa strån, ben med knän/hasor,
// kotor och hovar (strumpor och bläs per färg), sadel i läder med sadelgjord och stigbygel, schabrak med
// kant och träns. Konturen är en mörkare ton av grannfärgen (aldrig svart). Benen ritas som leder
// (axel/höft → knä → hov) så att gångarterna går att animera:
//   ga 'sta' (står) · 'trav' (bildruta 0–3) · 'galopp' (0–3) · 'hopp' (svävar: frambenen indragna)
// Ryttaren är spelarens figur (personSprite, sittande) med tyglarna i händerna och hjälm på.
//   drawHastRyttare(ctx, x, y, dir, ga, fr, farg, look, opts)   (x, y) = marken mitt under hästen
//   drawHastEnsam(ctx, x, y, dir, ga, fr, farg)                  utan ryttare (sadel på om sadel: true)
import { Pix, mix, mul, hash, bayer } from '../core/floor-pix.js';
import { personSprite } from '../core/people.js';
import { HASTFARG } from './djur.js';

const W = 73, H = 54, AX = 36, AY = 50;   // spriten: marken på rad AY, bålens mitt i kolumn AX (W = 2·AX + 1: speglingen står still)
const CACHE = new Map();
// benens vinklar (grader från lodrätt, + = framåt) per gångart och bildruta: [fram nära, fram bortre, bak nära, bak bortre] × [lår, underben]
const BEN = {
  sta: [[[2, 0], [-2, 0], [0, 0], [-4, 2]]],
  trav: [[[20, -14], [-12, 4], [-14, 6], [18, -12]], [[6, -2], [-2, 0], [-4, 2], [4, -2]], [[-12, 4], [20, -14], [18, -12], [-14, 6]], [[-2, 0], [6, -2], [4, -2], [-4, 2]]],
  galopp: [[[34, -24], [24, -14], [-26, 12], [-34, 16]], [[12, -44], [0, -34], [12, -24], [-10, 6]], [[-22, 10], [-30, 18], [28, -32], [20, -22]], [[-6, 2], [-14, 6], [6, -10], [0, -4]]],
  hopp: [[[64, -118], [56, -108], [-44, 22], [-50, 28]]],
};
const L1 = 10, L2 = 11;   // lårets/underarmens och skenans längd

// ---------------------------------------------------------------- färger
const INK = 0x2a1c1e, GRADDE = 0xfff8ec, OGA = 0x1a1216;
const VITT = [0x9a8c84, 0xc8bcb0, 0xe8e0d2, 0xf6f0e2, GRADDE];
const SVBEN = [0x141014, 0x201a1e, 0x2e2628, 0x403638, 0x544a4a];
const GRA = [0x5e5a58, 0x86827c, 0xa8a49c, 0xc4c0b8, 0xdcd8d0];
const HOV = [0x1e1614, 0x2e2422, 0x4a3c36, 0x6e5e54];
const LADER = [0x2e1608, 0x4e2812, 0x6e3c1c, 0x8e5428, 0xb07440];      // sadeln
const TRANS = [0x24120a, 0x42261a, 0x6a4228];                          // tränset och tyglarna
const STAL = [0x5a5e68, 0x9aa0aa, 0xd8dce2, 0xf4f6f8];                 // bett och stigbygel
const GJORD = [0x26201e, 0x3e3430, 0x5a4e48];                          // sadelgjorden
const SCHABRAK = [0x142a52, 0x1c3e74, 0x26548f, 0x3670b0, 0x5290cc];
const KANT = [0xb8ae9c, 0xe0d8c8, 0xf4f1ea];
// pälsens ramp (5 toner), manens ramp (4 toner) och mulen per färg
function palett(farg) {
  const [bas, lo, man] = HASTFARG[farg] || HASTFARG.fux, ljus = farg === 'svart' ? 0xa8a0c0 : GRADDE;
  const K = farg === 'skimmel'
    ? [0x7a766e, 0xaaa69c, 0xd2cec4, 0xece8e0, GRADDE]
    : [mix(mul(lo, 0.6), INK, 0.3), lo, bas, mix(bas, ljus, farg === 'svart' ? 0.16 : 0.2), mix(bas, ljus, farg === 'svart' ? 0.32 : 0.42)];
  const M = farg === 'fux' ? [0x8a5a24, 0xb8863c, man, 0xf6dea0]
    : farg === 'skimmel' ? [0x5e5a56, 0x7c7872, man, 0xc4c0b8]
    : farg === 'brun' ? [0x0e0a08, man, 0x3e2a1c, 0x5a4232]
    : [0x0e0a0e, 0x1e1820, man, 0x6a5a66];
  const MULE = farg === 'skimmel' ? [0x5e5254, 0x7e7072, 0x9c8e8e, 0xbcaeaa, 0xd8ccc6]
    : farg === 'svart' ? K : K.map((c, i) => mix(c, [0x1e1818, 0x2e2626, 0x463c3a, 0x5e5250, 0x786a66][i], 0.55));
  return { K, M, MULE };
}

// ---------------------------------------------------------------- målarverktyg (samma som djur.js)
let LX = 1;   // ljusets sida medan en bildruta målas: 1 = från vänster, −1 = från höger (rutan speglas sedan)
const ton = (pal, u, x, y, d = 0.12) => { const n = pal.length - 1; return pal[Math.max(0, Math.min(n, Math.round(u * n + (bayer(x, y) - 0.5) * d)))]; };
const mork = (pal, f = 0.74) => pal.map((c) => mix(mul(c, f), INK, 0.14));   // benen på bortre sidan
const fylld = (P, x, y) => { x = Math.floor(x) - P.ox; y = Math.floor(y) - P.oy; return x >= 0 && y >= 0 && x < P.w && y < P.h && P.d[(y * P.w + x) * 4 + 3] > 0; };
// fylld ellips med rund skuggning: ljus upptill mot ljuset, mörk nertill
function ell(P, cx, cy, rx, ry, pal, lift = 0.6, d) {
  const f = typeof pal === 'function' ? pal : null;
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
    const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dd = dx * dx + dy * dy;
    if (dd >= 1) continue;
    P.px(x, y, ton(f ? f(x, y) : pal, lift - dy * 0.44 - LX * dx * 0.14 - dd * 0.14, x, y, d));
  }
}
// avsmalnande lem längs en linje (vågräta spann); skuggas tvärs över, ljus mot ljuset
function lem(P, x0, y0, w0, x1, y1, w1, pal, lift = 0.55, d) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), f = typeof pal === 'function' ? pal : null;
  for (let i = 0; i <= n; i++) {
    const k = i / n, w = Math.max(1, Math.round(w0 + (w1 - w0) * k)), y = Math.round(y0 + (y1 - y0) * k), xa = Math.round(x0 + (x1 - x0) * k - w / 2);
    for (let j = 0; j < w; j++) P.px(xa + j, y, ton(f ? f(xa + j, y) : pal, lift + (w > 1 ? 0.5 - j / (w - 1) : 0) * 0.44 * LX, xa + j, y, d));
  }
}
// en rak linje pixel för pixel; c kan vara en funktion (i, n) → färg
function linje(P, x0, y0, x1, y1, c) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) P.px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), typeof c === 'function' ? c(i, n) : c);
}
// konturen: varje tom pixel intill motivet får en mörkare, varm ton av grannens färg (aldrig ren svart)
function kontur(P) {
  const { w, h, d } = P, src = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4;
    if (src[i + 3]) continue;
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
      const xx = x + dx, yy = y + dy, k = (yy * w + xx) * 4;
      if (xx < 0 || yy < 0 || xx >= w || yy >= h || !src[k + 3]) continue;
      const c = mix(mul((src[k] << 16) | (src[k + 1] << 8) | src[k + 2], 0.4), INK, 0.5);
      d[i] = (c >> 16) & 255; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = 255;
      break;
    }
  }
}

// ---------------------------------------------------------------- benen
// ett ben från fästet (x, y): överarm/lår → knä/has → skena → kota → kronrand → hov. pal = pälsen, nedre = benets
// nedre del (svarta ben, grå ben), strumpa = vit strumpa från mitten av skenan och nedåt.
function ben(P, x, y, a1, a2, pal, nedre, strumpa, bak) {
  if (bak) { a1 -= 10; a2 += 16; }   // bakbenet: låret bakåt, hasen pekar bakåt, skenan framåt
  const r1 = a1 * Math.PI / 180, kx = x + Math.sin(r1) * L1, ky = y + Math.cos(r1) * L1;
  const r2 = (a1 + a2) * Math.PI / 180, sx = Math.sin(r2), sy = Math.cos(r2);
  const at = (q) => [kx + sx * L2 * q, ky + sy * L2 * q];
  const [mx, my] = at(0.42), [kox, koy] = at(0.7), [px_, py_] = at(0.84), [fx, fy] = at(1);
  const lag = nedre || pal, st = strumpa || lag;
  lem(P, x, y, bak ? 5 : 4.2, kx, ky, 3, pal, 0.52);                  // överarm / lår
  if (bak) { P.px(Math.round(kx) - 2, Math.round(ky), lag[1]); P.px(Math.round(kx) - 2, Math.round(ky) - 1, pal[2]); }   // hasens udd
  else ell(P, kx + 0.3, ky, 1.7, 1.6, lag, 0.6);                     // knät
  lem(P, kx, ky + 1, 2.6, mx, my, 2.2, lag, 0.5);                      // skenan (övre)
  lem(P, mx, my, 2.2, kox, koy, 2.2, st, 0.5);                         // skenan (nedre)
  ell(P, kox + 0.2, koy + 0.3, 1.6, 1.5, st, 0.5);                     // kotan
  lem(P, kox + 0.5, koy + 1, 2, px_, py_, 2, st, 0.55);                // karleden
  // hoven: kronranden och en hov som smalnar uppåt, tån framåt
  const hx = Math.round(fx), hy = Math.round(fy) - 1;
  P.px(hx - 1, hy - 1, st[strumpa ? 4 : 1]); P.px(hx, hy - 1, st[strumpa ? 3 : 1]);
  P.px(hx - 1, hy, HOV[1]); P.px(hx, hy, HOV[2]); P.px(hx + 1, hy, HOV[1]);
  P.px(hx - 1, hy + 1, HOV[0]); P.px(hx, hy + 1, HOV[1]); P.px(hx + 1, hy + 1, HOV[1]); P.px(hx + 2, hy + 1, HOV[0]);
  P.px(hx + (LX > 0 ? -1 : 1), hy, HOV[3]);
}

// ---------------------------------------------------------------- hela hästen
function paint(farg, ga, fr, sadel) {
  const { K, M, MULE } = palett(farg), F = mork(K);
  const P = new Pix(W, H, -AX, -AY);
  const set = BEN[ga] || BEN.sta, vin = set[fr % set.length];
  const lift = ga === 'galopp' ? [1, 0, 1, 2][fr % 4] : 0;   // kroppen gungar i galoppen
  const by = -31 - lift;   // ryggens överkant
  const strak = ga === 'galopp' || ga === 'hopp', trav = ga === 'trav';
  // tecken: fuxen har bläs och två vita strumpor, den bruna svarta ben, skimmeln grå ben, den svarta en vit strumpa och en stjärna
  const nedre = farg === 'brun' ? SVBEN : farg === 'skimmel' ? GRA : null;
  const strumpa = (i) => (farg === 'fux' && (i === 1 || i === 2)) || (farg === 'svart' && i === 2) ? VITT : null;
  const benet = (i, nara) => {
    const fram = i < 2, n = nedre, s = strumpa(i);
    ben(P, (fram ? 11 : -12) + (nara ? 0 : 2), by + 11, vin[i][0], vin[i][1], nara ? K : F, n && (nara ? n : mork(n)), s && (nara ? s : mork(s, 0.8)), !fram);
  };
  // ---- bortre benen bakom kroppen
  benet(1, false); benet(3, false);

  // ---- svansen: svansroten vid korset, håret faller (står), svänger (trav) eller fladdrar bakåt (galopp/hopp)
  const svans = [];
  for (let k = 0; k < 20; k++) {
    const x = strak ? -18 - k * 0.92 : trav ? -18.5 - Math.min(4, k * 0.42) - (k > 12 ? (k - 12) * 0.2 : 0) : -18.5 - Math.min(2.5, k * 0.5);
    const y = strak ? by + 2 + k * 0.4 + (k > 9 ? (k - 9) * 0.25 : 0) : trav ? by + 2 + k * 0.9 : by + 2 + k * 0.98;
    svans.push([x, y]);
  }
  for (let k = 0; k < svans.length; k++) {
    const [x, y] = svans[k], [x2, y2] = svans[Math.min(svans.length - 1, k + 1)], [x1, y1] = svans[Math.max(0, k - 1)];
    let tx = x2 - x1, ty = y2 - y1; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const nx = ty, ny = -tx;   // normalen åt ovansidan/utsidan
    const w = k < 2 ? 2 : k < 5 ? 3 : k < 15 ? 4 : 3;
    for (let j = 0; j < w; j++) {
      if (k >= 17 && (j + k) % 2) continue;                                       // lösa strån i tofsen
      const c = j === 0 ? M[3] : j === w - 1 ? M[0] : (k + j * 2) % 5 === 0 ? M[0] : (k + j) % 3 === 0 ? M[1] : M[2];
      P.px(Math.round(x + nx * (j - 1)), Math.round(y + ny * (j - 1)), k < 2 ? K[2] : c);
    }
  }
  if (strak) { P.px(Math.round(svans[19][0]) - 1, Math.round(svans[19][1]) + 1, M[1]); P.px(Math.round(svans[16][0]), Math.round(svans[16][1]) - 2, M[2]); }
  else { P.px(Math.round(svans[19][0]) - 1, Math.round(svans[19][1]) + 1, M[1]); P.px(Math.round(svans[18][0]) + 2, Math.round(svans[18][1]) + 1, M[0]); }

  // ---- bålen: länd/kors, tunna, manke, bog, bringa och lår – var muskel skuggas för sig så att formen syns
  ell(P, 0, by + 8.4, 15, 8.2, K, 0.56);                 // tunnan
  ell(P, -11, by + 7.6, 8.8, 7.8, K, 0.62);            // länden och korset
  ell(P, 8, by + 3.4, 5.2, 3.6, K, 0.66);                // manken
  ell(P, 10.8, by + 8, 7.6, 8, K, 0.6);              // bogen
  ell(P, 15, by + 9.4, 3.6, 5.6, K, 0.52);             // bringan
  ell(P, -12.4, by + 12.6, 5.6, 5.8, K, 0.5);              // låret
  ell(P, 11.4, by + 12.6, 3.8, 4.2, K, 0.48);            // underarmens överdel
  // muskellinjer: bogens bakkant, armbågen, flanken, knäveckets linje och lårets bakkant (en ton mörkare)
  const skugglinje = (pts, c = K[1]) => pts.forEach(([x, y]) => { if (fylld(P, x, by + y)) P.px(x, by + y, c); });
  skugglinje([[6, 3], [5, 4], [5, 5], [5, 6], [4, 7], [4, 8], [5, 9], [5, 10], [6, 11], [6, 12], [7, 13]]);          // bogens bakkant ner mot armbågen
  skugglinje([[-5, 6], [-5, 7], [-4, 8], [-4, 9], [-5, 10]]);                                // flanken
  skugglinje([[-7, 8], [-7, 9], [-7, 10], [-8, 11], [-8, 12], [-8, 13]]);                   // knäveckets linje (lårets framkant)
  skugglinje([[-17, 8], [-17, 9], [-16, 11], [-16, 12]], K[1]);                              // lårets bakkant
  skugglinje([[-3, 15], [-1, 15], [1, 15], [3, 15], [5, 15]], K[0]);                                   // bukens skugga
  // högdagrar: korset, höftknölen, mankens topp och bogleden
  const ljus = (pts, c = K[4]) => pts.forEach(([x, y]) => { if (fylld(P, x, by + y)) P.px(x, by + y, c); });
  ljus([[-14, 1], [-13, 1], [-12, 0], [-11, 0], [-10, 0], [-9, 1]]);
  ljus([[-9, 3], [-8, 3], [-8, 4]], K[3]);
  ljus([[6, 0], [7, 0], [8, 0]]);
  ljus([[13, 5], [14, 5], [14, 6], [12, 4]], K[3]);
  ljus([[-1, 2], [1, 2], [3, 2]], K[3]);
  if (farg === 'skimmel') for (let k = 0; k < 46; k++) {   // de grå prickarna
    const x = -19 + Math.floor(hash(k, 3, 7) * 38), y = by + 1 + Math.floor(hash(k, 5, 7) * 15);
    if (fylld(P, x, y)) P.px(x, y, hash(k, 9, 7) > 0.55 ? K[1] : GRA[2]);
  }

  // ---- halsen och huvudet
  const hals = strak ? [12.5, by + 4, 12, 22.5, by - 6, 7] : [12.5, by + 4, 12, 20, by - 9, 7.2];
  const huv = strak ? [24, by - 8.6, 7, 31.6, by + 0.8, 4.6] : [21.2, by - 11.6, 7, 27.6, by + 0.2, 4.6];
  // öronen (det bortre bakom huvudet)
  const ora = (x, y, pal, bak) => {
    const t = strak ? -1 : 0;   // i galoppen och hoppet ligger öronen lite bakåt
    P.px(x, y, pal[2]); P.px(x + 1, y, pal[1]); P.px(x + t, y - 1, pal[3]); P.px(x + 1 + t, y - 1, pal[1]);
    P.px(x + t, y - 2, pal[2]);
    if (!bak) P.px(x + 1 + t, y - 1, mix(pal[0], 0xd89090, 0.25));
  };
  ora(Math.round(huv[0]) + 1, Math.round(huv[1]) - 3, F, true);
  lem(P, ...hals, K, 0.62);
  ell(P, hals[3] - 1, hals[4] + 6, 3.4, 4.2, K, 0.46);                   // strupen
  // huvudet: pannan och nosryggen, ganaschen och mulen (en mörkare ramp längst fram)
  const hdx = huv[3] - huv[0], hdy = huv[4] - huv[1], hl = Math.hypot(hdx, hdy), ux = hdx / hl, uy = hdy / hl, nx = -uy, ny = ux;   // n pekar mot käken
  const hq = (x, y) => ((x + 0.5 - huv[0]) * ux + (y + 0.5 - huv[1]) * uy) / hl;
  const hp = (q, s) => { const w = (huv[2] + (huv[5] - huv[2]) * q) * 0.42; return [Math.round(huv[0] + hdx * q + nx * s * w), Math.round(huv[1] + hdy * q + ny * s * w)]; };
  const hpal = (x, y) => (hq(x, y) > 0.8 ? MULE : K);
  lem(P, ...huv, hpal, 0.64);
  ell(P, huv[0] + nx * 1.6 + ux * 1.4, huv[1] + ny * 1.6 + uy * 1.4, 3.3, 3.1, K, 0.5);   // ganaschen
  ell(P, ...hp(0.92, 0.1), 2.3, 2.1, MULE, 0.56);                    // mulen
  ora(Math.round(huv[0]) - 1, Math.round(huv[1]) - 3, K, false);
  // tecken i ansiktet: bläsen (fux) och stjärnan (svart)
  if (farg === 'fux') for (let q = 0.14; q < 0.86; q += 0.08) { const [x, y] = hp(q, -0.62); P.px(x, y, q < 0.3 || q > 0.7 ? VITT[3] : VITT[4]); if (q > 0.35 && q < 0.7) P.px(x + 1, y, VITT[3]); }
  if (farg === 'svart') { const [x, y] = hp(0.2, -0.5); P.px(x, y, VITT[4]); P.px(x + 1, y, VITT[3]); P.px(x, y + 1, VITT[2]); }
  // ögat med ögonbryn och glans, näsborren, munnen, käkens skugglinje
  { const [x, y] = hp(0.3, -0.2); P.px(x, y, OGA); P.px(x + 1, y, mix(OGA, K[1], 0.4)); P.px(x - (LX > 0 ? 0 : -1), y - 1, K[4]); P.px(x + 1, y - 1, K[1]); P.px(x, y + 1, K[1]); P.px(x + (LX > 0 ? 1 : 0), y, mix(K[4], GRADDE, 0.6)); }
  { const [x, y] = hp(0.93, -0.32); P.px(x, y, OGA); P.px(x - 1, y, MULE[1]); P.px(x, y - 1, MULE[3]); }
  { const [x, y] = hp(0.98, 0.62); P.px(x, y, MULE[0]); P.px(x - 1, y, MULE[0]); }
  { for (let q = 0.32; q < 0.72; q += 0.12) { const [x, y] = hp(q, 0.78); if (fylld(P, x, y)) P.px(x, y, K[1]); } }

  // ---- manen längs halsens kam (en ramp med lösa strån) och pannluggen
  {
    const [x0, y0, w0, x1, y1, w1] = hals, n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= n; i++) {
      const k = i / n, w = Math.max(1, Math.round(w0 + (w1 - w0) * k)), y = Math.round(y0 + (y1 - y0) * k), xa = Math.round(x0 + (x1 - x0) * k - w / 2);
      if (k < 0.12) continue;                                     // manken: manen börjar en bit upp
      const lang = 2 + (hash(i, 2, 11) > 0.6 ? 1 : 0);   // hur långt håret hänger ner på halsens sida
      P.px(xa - 1, y, i % 2 ? M[3] : M[2]);
      for (let j = 0; j < lang; j++) P.px(xa + j, y + (j > 1 ? 1 : 0), j === 0 ? M[(i % 3) ? 2 : 1] : j === lang - 1 ? M[0] : M[1]);
      if (strak && i % 3 === 0) { P.px(xa - 2, y + 1, M[2]); P.px(xa - 3, y + 2, M[1]); }   // manen fladdrar bakåt
      else if (i % 4 === 1) P.px(xa - 2, y + 1, M[1]);                                        // ett löst strå
    }
    const [fx, fy] = hp(0.06, -0.55);   // pannluggen mellan öronen och ner över pannan
    P.px(fx, fy, M[3]); P.px(fx + 1, fy, M[2]); P.px(fx + 1, fy + 1, M[1]);
  }

  // ---- tränset: nackstycket och kindstycket ner till bettet, pannbandet, nosgrimman, halsremmen och bettringen
  const bett = hp(0.84, 0.52);
  linje(P, ...hp(0.04, 0.45), ...bett, (i) => (i % 3 ? TRANS[1] : TRANS[2]));
  linje(P, ...hp(0.1, -0.95), ...hp(0.09, -0.1), TRANS[2]);
  linje(P, ...hp(0.64, -1), ...hp(0.64, 1), (i) => (i ? TRANS[1] : TRANS[2]));
  linje(P, ...hp(0.66, -1), ...hp(0.66, 0.9), TRANS[0]);
  linje(P, ...hp(0.08, 0.3), ...hp(0.28, 1.15), TRANS[0]);
  P.px(bett[0], bett[1], STAL[2]); P.px(bett[0] + 1, bett[1], STAL[1]); P.px(bett[0], bett[1] + 1, STAL[0]); P.px(bett[0] - 1, bett[1] - 1, STAL[3]);

  // ---- sadeln och schabraket
  if (sadel) {
    // schabraket: tygbit under sadeln med kant och stickning
    for (let y = by - 1; y <= by + 9; y++) for (let x = -9; x <= 6; x++) {
      const kant = y === by + 9 || x === -9 || x === 6, horn = (y === by + 9 && (x === -9 || x === 6)) || (y === by + 8 && (x === -9 || x === 6) && false);
      if (horn) continue;
      if (kant) { P.px(x, y, y === by + 9 ? KANT[1] : x === -9 ? (LX > 0 ? KANT[2] : KANT[0]) : (LX > 0 ? KANT[0] : KANT[2])); continue; }
      const u = 0.78 - (y - by + 1) / 10 * 0.6 - (LX * (x + 1.5) / 7.5) * 0.08;
      P.px(x, y, (x + y) % 4 === 0 && y > by + 1 && y < by + 8 ? SCHABRAK[1] : ton(SCHABRAK, u, x, y));
    }
    P.px(-9, by + 9, KANT[0]); P.px(6, by + 9, KANT[0]);
    // sadelgjorden runt buken med ett spänne
    for (let y = by + 7; y <= by + 15; y++) { P.px(2, y, GJORD[1]); P.px(3, y, GJORD[LX > 0 ? 0 : 2]); P.px(1, y, GJORD[LX > 0 ? 2 : 0]); }
    P.px(1, by + 9, STAL[2]); P.px(2, by + 9, STAL[1]); P.px(3, by + 9, STAL[0]);
    // sadelbladet med knäpuff
    for (let y = by + 1; y <= by + 8; y++) for (let x = -4; x <= 4; x++) {
      if (y === by + 8 && (x === -4 || x === 4)) continue;
      P.px(x, y, x === -4 ? LADER[LX > 0 ? 3 : 1] : y === by + 8 ? LADER[0] : x === 4 ? LADER[3] : ton(LADER, 0.62 - (y - by) * 0.05, x, y));
    }
    for (let y = by + 1; y <= by + 6; y++) P.px(5, y, y === by + 1 ? LADER[4] : LADER[2]);
    // sitsen: bakvalv (cantle), djup sits och framvalv (pommel)
    const topp = (x) => (x <= -7 ? by - 4 : x === -6 ? by - 3 : x <= 2 ? by - 2 : by - 3);
    for (let x = -8; x <= 5; x++) for (let y = topp(x); y <= by + 1; y++) {
      const r = y - topp(x);
      P.px(x, y, r === 0 ? LADER[4] : r === 1 ? LADER[3] : y === by + 1 ? LADER[0] : LADER[2]);
    }
    P.px(-8, by - 4, LADER[3]); P.px(5, by - 3, LADER[3]);
    // stigläder och stigbygel
    for (let y = by + 2; y <= by + 10; y++) P.px(0, y, y % 2 ? LADER[1] : LADER[0]);
    P.px(-1, by + 11, STAL[1]); P.px(0, by + 11, STAL[2]); P.px(1, by + 11, STAL[1]);
    P.px(-1, by + 12, STAL[2]); P.px(1, by + 12, STAL[0]);
    P.px(-1, by + 13, STAL[3]); P.px(0, by + 13, STAL[2]); P.px(1, by + 13, STAL[1]);
  }

  // ---- närmaste benen
  benet(0, true); benet(2, true);
  kontur(P);
  return { cv: P.flush(), ryggY: by, mule: bett };
}
function mirror(cv) { const m = document.createElement('canvas'); m.width = cv.width; m.height = cv.height; const c = m.getContext('2d'); c.translate(cv.width, 0); c.scale(-1, 1); c.drawImage(cv, 0, 0); return m; }
function sprite(farg, ga, fr, dir, sadel) {
  const key = `${farg}|${ga}|${fr}|${dir}|${sadel}`;
  if (CACHE.has(key)) return CACHE.get(key);
  const left = dir === 'left';
  LX = left ? -1 : 1;
  let r;
  try { r = paint(farg, ga, fr, sadel); } finally { LX = 1; }
  const s = left ? { ...r, cv: mirror(r.cv) } : r;
  if (CACHE.size > 300) CACHE.delete(CACHE.keys().next().value);
  CACHE.set(key, s);
  return s;
}
// markskuggan: en mjuk, dithrad ellips under hovarna (mindre när hästen svävar)
function skugga(ctx, x, y, rx) {
  const k = `sk|${rx}`;
  let cv = CACHE.get(k);
  if (!cv) {
    const ry = 2.6, P = new Pix(Math.ceil(rx * 2) + 2, Math.ceil(ry * 2) + 2);
    for (let j = 0; j < P.h; j++) for (let i = 0; i < P.w; i++) {
      const t = Math.hypot((i + 0.5 - P.w / 2) / rx, (j + 0.5 - P.h / 2) / ry);
      if (t < 1 && (t < 0.72 || bayer(i, j) < (1 - t) / 0.28)) P.px(i, j, 0x1a1420, 0.3);
    }
    cv = P.flush(); CACHE.set(k, cv);
  }
  ctx.drawImage(cv, Math.round(x - cv.width / 2), Math.round(y - cv.height / 2) + 1);
}

export function drawHastEnsam(ctx, x, y, dir = 'right', ga = 'sta', fr = 0, farg = 'fux', { sadel = false, hojd = 0 } = {}) {
  const s = sprite(farg, ga, fr, dir === 'left' ? 'left' : 'right', sadel);
  skugga(ctx, x, y, hojd > 4 ? 10 : 16);
  ctx.drawImage(s.cv, Math.round(x - AX), Math.round(y - AY - hojd));
}
// hjälmen (svart ridhjälm med skärm) ritas ovanpå figurens huvud
function hjalm(ctx, x, y, dir, kid) {
  const top = y + (kid ? 15 : 7) - 1;   // (sittande figurens huvudtopp, som i fordon-art.js)
  ctx.fillStyle = '#1e1e26'; ctx.fillRect(x + 6, top, 12, 3); ctx.fillRect(x + 5, top + 2, 14, 2);
  ctx.fillStyle = '#3a3a48'; ctx.fillRect(x + 8, top, 6, 1);
  ctx.fillStyle = '#1e1e26'; ctx.fillRect(dir === 'left' ? x + 2 : x + 17, top + 3, 5, 1);   // skärmen
}
export function drawHastRyttare(ctx, x, y, dir = 'right', ga = 'sta', fr = 0, farg = 'fux', look = {}, { hojd = 0 } = {}) {
  const d = dir === 'left' ? 'left' : 'right';
  const s = sprite(farg, ga, fr, d, true);
  skugga(ctx, x, y, hojd > 4 ? 10 : 16);
  const X = Math.round(x), Y = Math.round(y - hojd);
  ctx.drawImage(s.cv, X - AX, Y - AY);
  // ryttaren sitter i sadeln (sittande figur: höften på rad ≈ 29 i spriten), framåtlutad i galopp/hopp
  const ps = personSprite(look, d, 5), lean = ga === 'galopp' || ga === 'hopp' ? (d === 'right' ? 1 : -1) : 0;
  const rx = X - 12 + lean, ry = Y + s.ryggY - 27 - (ga === 'galopp' ? (fr % 2) : 0);
  ctx.drawImage(ps, rx, ry);
  hjalm(ctx, rx, ry, d, !!look?.kid);
  // tyglarna: från händerna till bettet, med en ljusare kant på ovansidan
  const sgn = d === 'right' ? 1 : -1;
  const hx = X + sgn * 4, hy = Y + s.ryggY - 6;
  const mx = X + sgn * s.mule[0], my = Y + s.mule[1];
  const n = Math.max(1, Math.ceil(Math.abs(mx - hx)));
  for (let i = 0; i <= n; i += 1) {
    const px = Math.round(hx + (mx - hx) * i / n), py = Math.round(hy + (my - hy) * i / n + Math.sin(i / n * Math.PI) * 2);
    ctx.fillStyle = '#42261a'; ctx.fillRect(px, py, 1, 1);
    if (i % 3 === 1) { ctx.fillStyle = '#6a4228'; ctx.fillRect(px, py - 1, 1, 1); }
  }
}
