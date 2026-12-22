// 🧸 DOCKSKÅPETS RUM – väggar och golv för de fem vanliga rummen (omritningen 2026-12-21, Carl: «gör om allting så det
// blir fint»). Grunden är bostädernas bakgrund (room.js buildBg): fönstren med utsikten, dörren UT och badrummets kakel
// och fasta detaljer behålls därifrån. Väggen och golvet målas om här i stadens stil, med platta ytor och tonramper på
// 3–5 toner, ljuset uppifrån vänster och mörka kanter i grannfärgens ton (aldrig svart):
//   • väggen: taklist, tapet med mönster (efter tapeten eller rummet), bröstlist, fyllningspanel och golvlist;
//     fönstren får fönsterbleck, gardinstång och gardiner (inte badrummet), och varje rum några egna småsaker på väggen
//   • golvet (andra varvet 2026-12-22, lugnare): brädor med sparsam ådring (sovrummet breda brädor), stora klinkerplattor,
//     sten, terrakotta, marmor med en mjuk åder, stora schackrutor eller gräs;
//     badrummet kakelgolv efter kakelstilen; skugga där golvet möter väggen och solfläckar under fönstren på dagen
// Allt målas EN gång per (rum, tema, dag/natt) och cachas som bild, precis som buildBg.
import { Pix, mix, mul, hash, SMALL, textW } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';
import { FW, FH, WALL_Y, DOOR } from './room.js';
import { dockBadBg } from './dockskap-bad.js';   // badrummet målas helt i en egen fil (omritat 2026-12-22)

const GRADDE = 0xfff8ec;           // gräddvitt i stället för vitt
const WIN_Y = [17, 49];            // fönstrens glas (som room.js)
// tapetens mönster: efter vald tapet, annars efter rummet
const MONSTER_TAPET = { sand: 'medaljong', mint: 'blommor', rosa: 'hjartan', himmel: 'rander', lavendel: 'prickar', solgul: 'blommor', persika: 'prickar',
  skog: 'rander', marin: 'stjarnor', korsbar: 'medaljong', kram: 'rander', grafit: 'rander' };
const MONSTER_RUM = { vardagsrum: 'medaljong', kok: 'rutor', barnrum: 'stjarnor', sovrum: 'rander' };
// golvets slag: efter valt golv, annars efter rummet
const GOLV_TEMA = { ek: 'planka', morkek: 'planka', furu: 'planka', gra: 'sten', marmor: 'marmor', rosa: 'planka', mint: 'planka', himmel: 'planka',
  terrakotta: 'terra', schack: 'schack', gras: 'gras', natt: 'planka' };
const GOLV_RUM = { vardagsrum: 'planka', kok: 'klinker', barnrum: 'planka', sovrum: 'bred' };
const GARDIN = { vardagsrum: 0x9a3a3e, kok: 0xd89a3a, barnrum: 0x5a9ad0, sovrum: 0x8a78b8 };
// badrummets kakelgolv (fogen som room.js BATH, plattorna lite större så att golvet blir lugnare)
const KAKELGOLV = { bla: { fw: 14, fh: 10, checker: true, grout: 0xb8c4c8 }, vit: { fw: 12, fh: 8, grout: 0x74787c }, marmor: { fw: 23, fh: 15, grout: 0xc4baa8, vein: 0xb0a898 },
  skiffer: { fw: 23, fh: 15, grout: 0x1e2024 }, '70tal': { fw: 10, fh: 8, grout: 0x3a2618 }, sliten: { fw: 9, fh: 6, grout: 0x5e584c } };

// ---------- tapeten ----------
// en pixel av tapeten i (x, y): bakgrunden i väggens ton och mönstret i två toner till (mörkare mot panelens färg, ljusare mot grädde)
const HJARTA = ['.#.#.', '#####', '.###.', '..#..'];
function tapetMaler(m, W, D) {
  const lt = mix(W, GRADDE, 0.5), mo = mix(W, D, 0.5), m2 = mix(W, D, 0.22);
  const K = { r14: mix(W, D, 0.14), r34: mix(W, D, 0.34), r15: mix(W, D, 0.15), ml35: mix(mo, lt, 0.35), ml30: mix(mo, lt, 0.3), ml45: mix(mo, lt, 0.45), ml40: mix(mo, lt, 0.4),
    gul: mix(W, 0xf0c040, 0.55), gron: mix(W, 0x4a8a3a, 0.4), stj: mix(W, 0xf0d060, 0.45) };
  let lx = 0, ly = 0;
  const cell = (x, y, cw, ch, off) => { const r = Math.floor((y - 10) / ch), ox = r & 1 ? off : 0; lx = ((x - 4 + ox) % cw + cw) % cw; ly = (y - 10) - r * ch; };
  return (x, y) => tapetPx(m, x, y, W, lt, mo, m2, K, cell, () => lx, () => ly);
}
function tapetPx(m, x, y, W, lt, mo, m2, K, cell, LX, LY) {
  if (m === 'rander') {
    const s = (x - 4) % 14;
    if (s < 5) return s === 0 ? m2 : K.r14;
    if (s === 5) return lt;
    return s === 9 && (y - 10) % 6 === 2 ? m2 : W;
  }
  if (m === 'rutor') {   // köksrutigt
    const lx = (x - 4) % 8, ly = (y - 10) % 8, a = lx < 3, b = ly < 3;
    return a && b ? K.r34 : a || b ? K.r15 : W;
  }
  if (m === 'medaljong') {
    cell(x, y, 16, 14, 8); const lx = LX(), ly = LY(), d = Math.abs(lx - 8) + Math.abs(ly - 7);
    if (d === 0) return lt;
    if (d === 4) return lx < 8 && ly < 7 ? K.ml35 : mo;   // ljus kant uppe till vänster
    if (d === 2 && (lx === 8 || ly === 7)) return m2;
    return lx === 0 && ly === 0 ? m2 : W;
  }
  if (m === 'blommor') {
    cell(x, y, 14, 14, 7); const lx = LX(), ly = LY(), dx = lx - 7, dy = ly - 6;
    if (dx === 0 && dy === 0) return K.gul;
    if (Math.abs(dx) + Math.abs(dy) === 1) return dy < 0 || dx < 0 ? K.ml30 : mo;
    if ((dx === 1 && dy === 2) || (dx === 2 && dy === 2) || (dx === -1 && dy === 3)) return K.gron;
    return lx === 0 && ly === 0 ? m2 : W;
  }
  if (m === 'stjarnor') {
    cell(x, y, 20, 16, 10); const lx = LX(), ly = LY(), dx = lx - 10, dy = ly - 8, ad = Math.abs(dx) + Math.abs(dy);
    if (ad <= 1) return lt;
    if (ad === 2 && (dx === 0 || dy === 0)) return K.stj;
    return (lx === 2 && ly === 2) || (lx === 15 && ly === 13) ? m2 : W;
  }
  if (m === 'hjartan') {
    cell(x, y, 14, 12, 7); const lx = LX(), ly = LY(), hx = lx - 5, hy = ly - 4;
    if (hy >= 0 && hy < 4 && hx >= 0 && hx < 5 && HJARTA[hy][hx] === '#') return (hy === 1 && (hx === 0 || hx === 2)) ? K.ml45 : mo;
    return lx === 0 && ly === 0 ? m2 : W;
  }
  // prickar
  cell(x, y, 10, 10, 5); const lx = LX(), ly = LY();
  if (lx >= 4 && lx < 6 && ly >= 4 && ly < 6) return lx === 4 && ly === 4 ? K.ml40 : mo;
  return W;
}

// ---------- väggen ----------
function vaggen(P, def, m, night, fri) {
  const W = night ? mul(def.wall, 0.8) : def.wall, D = night ? mul(def.wallDk, 0.8) : def.wallDk;
  const yRail = WALL_Y - 23, yPanel = WALL_Y - 20, ySockel = WALL_Y - 5;
  const rail = def.lyx ? [0xf4d060, 0xd8a830, 0x8a6a20] : [mix(D, GRADDE, 0.45), mix(D, GRADDE, 0.2), mul(D, 0.72)];
  const S = night ? mul(mix(0xf2ead8, D, 0.2), 0.8) : mix(0xf2ead8, D, 0.2);
  const sockel = [mix(S, GRADDE, 0.5), S, S, mul(S, 0.86), mul(D, 0.55)];
  const taklist = [mul(W, 0.62), mix(W, GRADDE, 0.6), mix(W, GRADDE, 0.3), mul(W, 0.8), mul(W, 0.9)], tapet = tapetMaler(m, W, D), takSk = mul(W, 0.86);
  const pan = [mul(D, 0.85), mix(D, GRADDE, 0.24), mul(D, 0.8), mix(D, W, 0.14), mul(D, 0.9)];
  for (let y = 5; y < WALL_Y; y++) for (let x = 4; x < FW - 4; x++) {
    if (!fri(x, y)) continue;
    let c;
    if (y < 10) c = taklist[y - 5];
    else if (y < yRail) {
      c = tapet(x, y);
      if (y === 10) c = mix(c, takSk, 0.6);   // skuggan under taklisten
    } else if (y < yPanel) c = rail[y - yRail];
    else if (y < ySockel) {   // fyllningspanelen: upphöjda speglar med ljus kant uppe till vänster och skugga nere till höger
      const lx = (x - 4) % 26, ly = y - yPanel, inne = lx >= 3 && lx <= 22 && ly >= 3 && ly <= 12;
      c = D;
      if (ly === 0) c = pan[0];
      else if (inne) c = lx === 3 || ly === 3 ? pan[1] : lx === 22 || ly === 12 ? pan[2] : pan[3];
      else if ((lx === 23 && ly >= 3 && ly <= 13) || (ly === 13 && lx >= 4 && lx <= 23)) c = pan[4];
    } else c = sockel[y - ySockel];
    P.px(x, y, c);
  }
}

// gardinstång, gardiner och fönsterbleck vid varje fönster
function fonstren(P, def, night, gardin) {
  const [wy0, wy1] = def.winY || WIN_Y, W = night ? mul(def.wall, 0.8) : def.wall;
  const skugga = mul(W, 0.8);
  for (const [wx0, wx1] of def.windows || []) {
    // fönsterblecket: ljus ovansida, mörkare framkant och en skugga på väggen under (åt höger)
    const by = wy1 + 3, ble = night ? 0xc8c0ae : 0xf4f0e4;
    P.hl(wx0 - 4, by, wx1 - wx0 + 8, mix(ble, GRADDE, 0.5)); P.hl(wx0 - 4, by + 1, wx1 - wx0 + 8, mul(ble, 0.84));
    P.px(wx0 - 4, by + 1, mul(ble, 0.7)); P.px(wx1 + 3, by + 1, mul(ble, 0.7));
    P.hl(wx0 - 3, by + 2, wx1 - wx0 + 8, skugga);
    if (!gardin) continue;
    const g = night ? mul(gardin, 0.8) : gardin, G = [mul(g, 0.58), mul(g, 0.78), g, mix(g, GRADDE, 0.32)];
    // stången: trä med ljus ovansida och knoppar i ändarna
    const sy = wy0 - 6;
    P.hl(wx0 - 12, sy, wx1 - wx0 + 24, 0x8a5a32); P.hl(wx0 - 12, sy + 1, wx1 - wx0 + 24, 0x5a3a22); P.hl(wx0 - 11, sy + 2, wx1 - wx0 + 24, skugga);
    for (const kx of [wx0 - 14, wx1 + 12]) { P.rect(kx, sy - 1, 2, 3, 0xc8963a); P.px(kx, sy - 1, 0xf0c060); P.px(kx + 1, sy + 1, 0x8a5a22); }
    // gardinerna: veck i fyra toner (ljus sida till vänster i varje veck), ett band som håller upp dem och en fåll
    const hy = Math.round(wy0 + (wy1 - wy0) * 0.62), VECK = [3, 2, 1, 0, 2, 1, 1];
    for (const [x0, vanster] of [[wx0 - 11, true], [wx1 + 4, false]]) {
      for (let y = sy + 2; y <= wy1 + 7; y++) {
        const smal = y > hy - 3 && y < hy + 4 ? 1 : 0;   // midjan vid bandet
        for (let i = 0; i < 7; i++) {
          if (smal && (vanster ? i === 6 : i === 0)) continue;
          let t = VECK[i];
          if (y === wy1 + 7) t = 0;
          P.px(x0 + i, y, G[t]);
        }
        P.px(vanster ? x0 + 7 - smal : x0 + 7, y, skugga);   // skuggan på väggen till höger
      }
      P.hl(x0, hy, 7, mix(g, 0xd8b24a, 0.6)); P.hl(x0, hy + 1, 7, mul(mix(g, 0xd8b24a, 0.6), 0.75));
    }
  }
}

// rummens egna småsaker på väggen (bakgrund, inget att trycka på): köket en kryddhylla, barnrummet vimpelgirlanger,
// vardagsrummet vägglampor och en spegel, sovrummet en väggklocka, badrummet en glashylla med flaskor
function smasaker(P, def, night) {
  const W = night ? mul(def.wall, 0.8) : def.wall, sk = mul(W, 0.8), n = (c) => (night ? mul(c, 0.8) : c);
  const ramp = (c) => [mul(c, 0.62), mul(c, 0.82), c, mix(c, GRADDE, 0.35)].map(n);
  const TRA = ramp(0xa8703a), MASS = ramp(0xd8a840);
  if (def.id === 'kok') {   // kryddhyllan mellan fönstren med tre burkar
    const x0 = 206, y0 = 40, w = 28;
    for (const [x, c] of [[x0 + 3, 0xd8483a], [x0 + 11, 0xf0c040], [x0 + 19, 0x5a9a3a]]) {
      const C = ramp(c), G = ramp(0xe8eef0);
      P.rect(x, y0 - 7, 5, 1, TRA[1]); P.hl(x, y0 - 7, 3, TRA[2]);                       // locket
      for (let y = y0 - 6; y < y0; y++) for (let i = 0; i < 5; i++) P.px(x + i, y, y >= y0 - 4 ? (i === 0 ? C[3] : i === 4 ? C[0] : C[2]) : (i === 0 ? G[3] : i === 4 ? G[1] : G[2]));
      P.px(x + 1, y0 - 5, n(GRADDE)); P.vl(x + 5, y0 - 6, 6, sk);
    }
    P.hl(x0, y0, w, TRA[3]); P.hl(x0, y0 + 1, w, TRA[2]); P.hl(x0, y0 + 2, w, TRA[0]); P.hl(x0 + 1, y0 + 3, w, sk);
    for (const bx of [x0 + 3, x0 + w - 5]) { P.rect(bx, y0 + 3, 2, 1, TRA[1]); P.px(bx, y0 + 4, TRA[1]); P.px(bx + 2, y0 + 4, sk); }
  } else if (def.id === 'barnrum') {   // vimpelgirlanger i de fria väggbitarna högst upp
    const F = [0xe8505a, 0xf0c040, 0x5ab0e0, 0x7ac060, 0xc070d0];
    for (const [a, b] of [[14, 72], [156, 224], [302, 368]]) {
      const yAt = (x) => 13 + Math.round(Math.sin(Math.PI * (x - a) / (b - a)) * 5);
      for (let x = a; x <= b; x++) P.px(x, yAt(x), n(0x8a6a5a));
      let k = 0;
      for (let x = a + 4; x + 5 <= b - 2; x += 9, k++) {
        const C = ramp(F[(k + a) % F.length]), y = yAt(x + 2) + 1;
        for (let j = 0; j < 5; j++) for (let i = j >> 1; i < 5 - (j >> 1); i++) P.px(x + i, y + j, i === (j >> 1) ? C[3] : i === 4 - (j >> 1) ? C[1] : C[2]);
        P.px(x + 3, y + 5, sk);
      }
    }
  } else if (def.id === 'vardagsrum') {   // vägglampor mellan fönstren och en rund spegel till höger
    for (const lx of [152, 226]) {
      P.rect(lx, 34, 3, 2, MASS[1]); P.px(lx + 1, 33, MASS[3]); P.vl(lx + 1, 30, 3, MASS[1]);
      const S = ramp(0xf4e2b8);
      for (let j = 0; j < 5; j++) for (let i = -2 - (j >> 1); i <= 2 + (j >> 1); i++) P.px(lx + 1 + i, 25 + j, i < -1 ? S[3] : i > 1 ? S[1] : S[2]);
      P.hl(lx - 2, 30, 7, sk);
    }
    const cx = 344, cy = 34, r = 10;
    for (let y = -r - 2; y <= r + 2; y++) for (let x = -r - 2; x <= r + 2; x++) {
      const d = Math.hypot(x, y);
      if (d > r + 1.5) continue;
      if (d > r - 1) P.px(cx + x, cy + y, x + y < -3 ? MASS[3] : x + y > 3 ? MASS[1] : MASS[2]);
      else P.px(cx + x, cy + y, n(x - y > 2 && x - y < 6 ? 0xf4fbff : x + y < 0 ? 0xc8dce8 : 0xa8c0d0));
    }
    for (let y = -r + 2; y <= r + 2; y++) P.px(cx + r + 2, cy + y, sk);
  } else if (def.bath) {   // en glashylla med tre flaskor till vänster om handdukarna (och en rad små rutor ovanför det blå kaklet)
    if (!def.tiles || def.tiles === 'bla') for (let x = 22; x < FW - 8; x += 8) {
      if ((def.windows || []).some(([a, b]) => x > a - 8 && x < b + 6)) continue;
      const R = ramp(mix(def.wallDk, 0x3a6a9a, 0.4));
      P.px(x, 31, R[3]); P.px(x - 1, 32, R[3]); P.px(x, 32, R[2]); P.px(x + 1, 32, R[1]); P.px(x, 33, R[1]);
    }
    const x0 = 62, y0 = 58, w = 30, GL = ramp(0xc8e4ec);
    for (const [x, c, h] of [[x0 + 4, 0xe86a8a, 9], [x0 + 12, 0x5ab0e0, 7], [x0 + 20, 0x7ac060, 10]]) {
      const C = ramp(c);
      P.rect(x + 1, y0 - h - 2, 2, 2, C[0]);                                                   // korken
      for (let y = y0 - h; y < y0; y++) for (let i = 0; i < 4; i++) P.px(x + i, y, i === 0 ? C[3] : i === 3 ? C[1] : C[2]);
      P.hl(x, y0 - (h >> 1), 4, n(GRADDE)); P.vl(x + 4, y0 - h + 1, h - 1, sk);
    }
    P.hl(x0, y0, w, GL[3]); P.hl(x0, y0 + 1, w, GL[1]); P.hl(x0 + 1, y0 + 2, w, sk);
    for (const bx of [x0 + 2, x0 + w - 4]) { P.rect(bx, y0 + 2, 2, 2, n(0xb8bcc4)); P.px(bx, y0 + 2, n(0xe8ecf0)); }
  } else if (def.id === 'sovrum') {   // väggklockan mellan fönstren
    const cx = 236, cy = 32, r = 7, T = ramp(0x8a5a3a);
    for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) {
      const d = Math.hypot(x, y);
      if (d > r + 0.5) continue;
      P.px(cx + x, cy + y, d > r - 1.5 ? (x + y < -2 ? T[3] : x + y > 2 ? T[0] : T[1]) : n(0xf8f0dc));
    }
    for (const [dx, dy] of [[0, -5], [5, 0], [0, 5], [-5, 0]]) P.px(cx + dx, cy + dy, T[0]);
    P.vl(cx, cy - 4, 4, n(0x3a2a2a)); P.hl(cx, cy, 3, n(0x3a2a2a)); P.px(cx, cy, n(0xc84040));
    for (let y = -r + 2; y <= r + 1; y++) P.px(cx + r + 1, cy + y, sk);
  }
}

// ---------- golvet ----------
// Andra varvet (Carl 2026-12-22: «golvet … är för plottrigt»): lugna golv med stora ytor och få linjer. Varje golv har
// 3–4 toner: själva ytan (två–tre närliggande toner så att brädor och plattor skiljer sig lite), en ljus överkant och
// en mjuk fog. Ådring och kvistar sparsamt (högst en sak per bräda), ingen glans på snedden och inga prickar i fogkorsen.
// golvets målare för (slag, färger): tonerna räknas ut en gång, sedan en färg per pixel
const ljusna = (c, t) => mix(c, GRADDE, t);
// brädgolv: rader om rh px, brädor mellan lMin och lMax långa med skarvarna förskjutna rad för rad.
// En bräda får antingen en ådring (ett streck) eller en kvist – eller inget.
function bradgolv(A, B, rh, lMin, lMax, seed) {
  const T = [A, mix(A, B, 0.38), mix(A, B, 0.72)], L = T.map((c) => ljusna(c, 0.2));
  const morkt = mul(B, 0.78), G = T.map((c) => mix(c, morkt, 0.32)), fog = mix(B, morkt, 0.7), kvist = mix(B, morkt, 0.55);
  const rader = [];
  const rad = (r) => {   // skarvarnas lägen i raden (räknas en gång per rad)
    let s = -((hash(r, 0, seed) * lMax) | 0), k = 0;
    const b = [s];
    while (s < FW + 4) { s += lMin + ((hash(r, ++k, seed + 1) * (lMax - lMin)) | 0); b.push(s); }
    return (rader[r] = b);
  };
  return (x, yy) => {
    const r = Math.floor(yy / rh), ly = yy - r * rh, b = rader[r] || rad(r);
    let k = 0;
    while (b[k + 1] <= x) k++;
    const lx = x - b[k], len = b[k + 1] - b[k];
    if (ly === rh - 1 || lx === 0) return fog;                                   // fogen under brädan och skarven
    const ti = (hash(k + r * 7, r, seed + 2) * 3) | 0;
    if (ly === 0) return L[ti];                                                    // ljus överkant
    const h = hash(k, r, seed + 3);
    if (h < 0.5) {                                                                 // ådringen: ett streck
      const gy = 2 + ((hash(k, r, seed + 4) * (rh - 4)) | 0), ga = 6 + ((hash(k, r, seed + 5) * (len - 34)) | 0), gl = 12 + ((h * 30) | 0);
      if (ly === gy && lx >= ga && lx < ga + gl) return G[ti];
    } else if (h > 0.86) {                                                         // eller en kvist
      const kx = 10 + ((hash(k, r, seed + 6) * (len - 22)) | 0), ky = rh >> 1;
      if (ly === ky && (lx === kx || lx === kx + 1)) return kvist;
      if (ly === ky - 1 && lx === kx) return G[ti];
    }
    return T[ti];
  };
}
// plattor om w × h (förband: varannan rad förskjuten ox px). Fog uppe och till vänster, ljus kant innanför fogen och
// en mörkare nederkant, ytan i närliggande toner: rutigt (två toner) eller blandat (tre toner).
function plattgolv(A, B, w, h, ox, rutigt, seed, fogF = 0.78) {
  const T = rutigt ? [A, mix(A, B, 0.45)] : [A, mix(A, B, 0.4), mix(A, B, 0.75)];
  const L = T.map((c) => ljusna(c, 0.24)), S = T.map((c) => mix(c, B, 0.5)), fog = mul(B, fogF);
  return (x, yy) => {
    const ty = Math.floor(yy / h), o = ty & 1 ? ox : 0, tx = Math.floor((x + o) / w), lx = x + o - tx * w, ly = yy - ty * h;
    if (lx === 0 || ly === 0) return fog;
    const i = rutigt ? (tx + ty) & 1 : (hash(tx, ty, seed) * 3) | 0;
    if (ly === 1 || lx === 1) return L[i];
    if (ly === h - 1) return S[i];
    return T[i];
  };
}
function golvMaler(typ, A, B, golvId) {
  if (typ === 'planka') return bradgolv(A, B, 8, 56, 112, 51);                     // parkett: brädor om 8 px
  if (typ === 'bred') return bradgolv(A, B, 12, 104, 176, 71);                    // sovrummet: breda, långa brädor
  if (typ === 'klinker') return plattgolv(A, B, 24, 16, 0, true, 0, 0.9);       // köket: stora plattor i två närliggande toner
  if (typ === 'sten') return plattgolv(A, B, 28, 16, 14, false, 57);               // grå sten i förband
  if (typ === 'terra') return plattgolv(A, B, 20, 16, 0, false, 58, 0.74);        // terrakotta: kvadratiska plattor
  if (typ === 'schack') {   // stora rutor utan fog: de mörka får en ljus överkant, de ljusa en mjuk nederkant
    const LB = mix(B, A, 0.16), SA = mix(A, B, 0.1);
    return (x, yy) => {
      const tx = Math.floor(x / 24), ty = Math.floor(yy / 16), ly = yy - ty * 16, morkR = (tx + ty) & 1;
      if (morkR) return ly === 0 ? LB : B;
      return ly === 15 ? SA : A;
    };
  }
  if (typ === 'marmor') {   // stora plattor om 32 × 24 i två toner, en mjuk åder i varannan platta (guld i Vit marmor)
    const T = [A, B], vein = golvId === 'marmor' ? 0xd0a850 : mul(B, 0.72), fog = mul(B, 0.88);
    const L = T.map((c) => ljusna(c, 0.45)), V = T.map((c) => mix(c, vein, 0.42));
    return (x, yy) => {
      const tx = Math.floor(x / 32), ty = Math.floor(yy / 24), lx = x - tx * 32, ly = yy - ty * 24, i = (tx + ty) & 1;
      if (lx === 0 || ly === 0) return fog;
      if (lx === 1 || ly === 1) return L[i];
      if (hash(tx, ty, 61) < 0.55) {                                               // ådern: en lugn båge tvärs över plattan
        const h = hash(tx, ty, 59), a = 5 + h * 14, b = 5 + hash(tx, ty, 60) * 14;
        if (ly === Math.round(a + (b - a) * lx / 32 + Math.sin(lx * 0.2 + h * 6) * 1.5)) return V[i];
      }
      return T[i];
    };
  }
  if (typ === 'gras') {   // stora mjuka fläckar i tre toner, glesa tuvor (ljus ovansida) och någon enstaka blomma
    const ljus = ljusna(A, 0.14), mork = mix(A, B, 0.55), tuva = mul(B, 0.82), topp = ljusna(A, 0.3);
    return (x, yy) => {
      const cx = Math.floor(x / 14), cy = Math.floor(yy / 10), lx = x - cx * 14, ly = yy - cy * 10, h = hash(cx, cy, 62);
      if (h < 0.34) {                                                              // en tuva mitt i rutan
        const tx = 4 + ((hash(cx, cy, 63) * 6) | 0), tyy = 5 + ((hash(cx, cy, 64) * 3) | 0);
        if (ly === tyy && lx >= tx - 1 && lx <= tx + 1) return tuva;
        if (ly === tyy - 1 && (lx === tx - 1 || lx === tx + 1)) return topp;
      } else if (h > 0.95 && lx === 7 && (ly === 4 || ly === 5)) return ly === 4 ? 0xf4e070 : mork;   // en blomma
      const v = Math.sin(x * 0.03 + yy * 0.07) + Math.sin(yy * 0.05 - x * 0.021 + 1.3);
      return v > 0.85 ? ljus : v < -0.85 ? mork : A;
    };
  }
  return () => A;
}
// badrummets kakelgolv efter kakelstilen
function badGolvMaler(def) {
  const K = KAKELGOLV[def.tiles] || KAKELGOLV.bla, A = def.floorA, B = def.floorB;
  const T = K.checker ? [A, B] : [mix(A, B, 0.6), mix(A, B, 0.3), A];
  const L = T.map((c) => mix(c, GRADDE, 0.3)), S = T.map((c) => mul(c, 0.88)), GL = T.map((c) => mix(c, GRADDE, 0.5)), V = K.vein ? T.map((c) => mix(c, K.vein, 0.45)) : null;
  return (x, yy) => {
    const tx = Math.floor(x / K.fw), ty = Math.floor(yy / K.fh), lx = x - tx * K.fw, ly = yy - ty * K.fh;
    if (lx === 0 || ly === 0) return K.grout;
    const i = K.checker ? (tx + ty) & 1 : (hash(tx, ty, 63) * 3) | 0;
    if (lx === 1 || ly === 1) return L[i];
    if (lx === K.fw - 1 || ly === K.fh - 1) return S[i];
    if (K.fw >= 8 && ly >= 2 && lx - ly === 1 && lx <= 4) return GL[i];
    if (V) { const v = Math.round(2 + hash(tx, ty, 64) * 10 + lx * 0.4); if (ly === v % K.fh) return V[i]; }
    return T[i];
  };
}

// ---------- hela bakgrunden ----------
// def = rummets utseende (dockskap.js rumDef), bas = buildBg(...) för samma rum, tapet/golv = valda tema-id (eller inga),
// dorr = rummet har dörren UT
export function dockRumBg(def, bas, { tapet, golv, dorr } = {}) {
  if (def.bath && !dorr) return dockBadBg(def, bas);
  const m = MONSTER_TAPET[tapet] || MONSTER_RUM[def.id] || 'prickar';
  const typ = GOLV_TEMA[golv] || GOLV_RUM[def.id] || 'planka';
  const d = { ...def, golvId: golv };
  const [wy0, wy1] = def.winY || WIN_Y;
  // det som behålls från buildBg: fönstren (karm, utsikt, spröjs) och dörren UT med skylt och dörrmatta
  const keep = (def.windows || []).map(([a, b]) => [a - 2, wy0 - 2, b + 2, wy1 + 3]);
  if (dorr) {
    const tw = textW(SMALL, $t('UT')) + 8, sx = Math.round((DOOR.x0 + DOOR.x1) / 2 - tw / 2);
    keep.push([DOOR.x0 - 1, 27, DOOR.x1 + 1, WALL_Y], [sx, 20, sx + tw, 29], [DOOR.cx - 13, WALL_Y + 1, DOOR.cx + 13, WALL_Y + 9]);
  }
  const mask = new Uint8Array(FW * FH);
  for (const r of keep) for (let y = Math.max(0, r[1]); y < Math.min(FH, r[3]); y++) for (let x = Math.max(0, r[0]); x < Math.min(FW, r[2]); x++) mask[y * FW + x] = 1;
  const fri = (x, y) => !mask[y * FW + x];
  const golvF = def.bath ? badGolvMaler(def) : golvMaler(typ, def.floorA, def.floorB, golv);   // (golvet är detsamma dag och natt)
  const cache = {};
  return (night) => {
    const key = night === 'dark' ? 'o' : night ? 'n' : 'd';
    if (cache[key]) return cache[key];
    // det omritade målas i ett eget lager (genomskinligt där buildBg ska synas) och läggs ovanpå bostadens bakgrund –
    // ingen getImageData, så att ingen bild behöver läsas tillbaka från grafikkortet
    const P = new Pix(FW, FH);
    if (!def.bath) vaggen(P, d, m, !!night, fri);
    // golvet (inte ramen runt bilden)
    for (let y = WALL_Y; y < FH - 2; y++) for (let x = 2; x < FW - 2; x++) if (fri(x, y)) P.px(x, y, golvF(x, y - WALL_Y));
    // skuggan där golvet möter väggen (tre platta steg)
    [0.7, 0.82, 0.92].forEach((f, j) => { for (let x = 2; x < FW - 2; x++) if (fri(x, WALL_Y + j)) P.darken(x, WALL_Y + j, 1, 1, f); });
    // solfläckarna under fönstren på dagen, med spröjsens skugga
    if (!night) for (const [wx0, wx1] of def.windows || []) {
      const mx = (wx0 + wx1) >> 1, h = Math.round((wy1 - wy0) * 0.75), my = WALL_Y + 3 + (h >> 1);
      for (let y = WALL_Y + 3; y < WALL_Y + 3 + h; y++) {
        const s = Math.round((y - WALL_Y) * 0.5);
        if (y === my) continue;
        for (let x = wx0 + s; x < wx1 + s; x++) if (x !== mx + s && fri(x, y)) P.px(x, y, 0xfff6dc, def.bath ? 0.1 : 0.12);
      }
    }
    fonstren(P, d, !!night, def.bath ? null : GARDIN[def.id] || null);
    smasaker(P, d, !!night);
    const c = document.createElement('canvas');
    c.width = FW; c.height = FH;
    const ctx = c.getContext('2d');
    ctx.drawImage(bas(night), 0, 0); ctx.drawImage(P.flush(), 0, 0);
    cache[key] = c;
    return c;
  };
}
