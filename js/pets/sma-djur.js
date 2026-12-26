// 🐾 SMÅDJUREN (pet mode, Carl 2026-12-02: "lägga till flera sorters husdjur"): hamster, marsvin, undulat,
// papegoja, fisk, sköldpadda, capybara, utter, bäver, igelkott, minipanda, minigris, salamander, orm,
// mini-ren, ekorre, tvättbjörn, koala, sengångare, axolotl, pingvin, alpacka, anka, groda, kameleont, surikat och iller. (Räv och varg är också nya men går på hundens rigg – sprite-data.js, rigg: 'hund'.)
// De har inget 3D-skelett som hund/katt/kanin (pet-art.js) utan målas direkt i pixelduken, en målare per art:
//   sida(k, P, C)  – djuret från sidan, vänt åt höger ('left' speglas av toCanvas)
//   fram(k, P, C, bak) – framifrån ('down') och bakifrån ('up', bak = true: inget ansikte)
// Koordinater i målarna: x framåt från fötternas mitt, y uppåt från marken (pixlar för ett vuxet djur;
// ungar skalas i mk). P är posen (poseOf): kroppens och huvudets förskjutning, steg, blink, sömn, glad.
// C är rasens färger (sprite-data.js: c, c2, c3, belly, eye). paintSmall ger samma svar som paintPet.
// Förhandsvisning: tools/smadjur-preview.html (alla arter × animationer × riktningar).
import { SPECIES } from './sprite-data.js';
import { AX, GY, G, newBuf, put, ell, thick, poly, outline, toCanvas } from './pet-canvas.js';
import { mul, hash } from '../core/floor-pix.js';

const INK = 0x1a1420, VIT = 0xffffff, ROSA = 0xf0a0a8;
const SKALA = { unge: 0.66, ung: 0.84, vuxen: 1 };
const fn = (c) => (typeof c === 'function' ? c : () => c);

// pixelduk med skala och lyft: E = ellips, T = tjock linje, Pg = polygon, P = en pixel, oga = öga (blundar i P.blink)
function mk(s, lyft) {
  const B = newBuf();
  const X = (x) => AX + x * s, Y = (y) => GY - y * s - lyft;
  const k = {
    B, s,
    E: (x, y, rx, ry, c, g = G.body, o = {}) => ell(B, X(x), Y(y), Math.max(0.9, rx * s), Math.max(0.9, ry * s), o.rot || 0, fn(c), { g, ...o }),
    T: (pts, rad, c, g = G.leg, o = {}) => thick(B, pts.map(([x, y]) => [X(x), Y(y)]), typeof rad === 'function' ? (t) => Math.max(0.6, rad(t) * s) : Math.max(0.6, rad * s), fn(c), { g, ...o }),
    Pg: (pts, c, g = G.ear, o = {}) => poly(B, pts.map(([x, y]) => [X(x), Y(y)]), fn(c), { g, ...o }),
    P: (x, y, c, g = G.face) => put(B, Math.round(X(x)), Math.round(Y(y)), c, g),
    px: (x, y) => [Math.round(X(x)), Math.round(Y(y))],
  };
  return k;
}
// öga: öppet = mörk pixel (+ vit glans ovanför på stora huvuden), stängt = mörkare ton av pälsen
const oga = (k, P, x, y, c, glans = false) => {
  if (P.blink) { k.P(x, y, mul(c, 0.55)); return; }
  k.P(x, y, INK); if (glans && k.s >= 0.9) k.P(x, y + 1, VIT);
};
// benens förskjutning i gång: nära ben och bortre ben går i otakt
const STEG = [0.9, 0, -0.9, 0];
const steg = (P, bortre) => (P.gar ? STEG[(P.step + (bortre ? 2 : 0)) % 4] : 0);

// ---------------------------------------------------------------- posen
export function poseOf(anim, f) {
  const P = { by: 0, hx: 0, hy: 0, blink: !!f.blink, step: f.step | 0, wag: f.wag | 0, gar: false, sleep: false, glad: false, lyft: 0, andas: f.breath | 0, tugg: f.chew | 0, alt: f.alt | 0 };
  switch (anim) {
    case 'walk': P.gar = true; P.by = P.step % 2 ? 0.6 : 0; break;
    case 'run': P.gar = true; P.lyft = P.step % 2 ? 1 : 0; break;
    case 'sleep': P.sleep = true; P.blink = true; P.hy = -1.2; P.by = -0.5; break;
    case 'eat': P.hx = 0.6; P.hy = -1.6 - P.tugg * 0.8; break;
    case 'play': P.glad = true; P.lyft = [0, 2, 3, 1][P.step]; P.gar = true; break;
    case 'happy': P.glad = true; P.lyft = [0, 1, 2, 1][P.step]; break;
    case 'love': P.glad = true; P.blink = true; P.hy = 0.4; break;
    case 'beg': P.hy = 1 + P.alt * 0.8; P.hx = -0.3; break;
    case 'poop': case 'pee': P.by = -0.6; P.hy = P.alt ? 0.4 : 0; break;
    case 'sit': P.hy = P.andas ? 0.3 : 0; break;
    case 'jump': P.glad = true; P.gar = true; P.lyft = [0, 3, 5, 3][P.step]; P.hy = P.step === 2 ? 0.6 : 0; break;   // 🦘 hoppar högt
    case 'hug': P.glad = true; P.blink = true; P.by = 0.8; P.hy = 1.4 + P.alt * 0.4; P.hx = 0.6; break;        // 🤗 sträcker sig upp i en kram
    case 'cuddle': P.glad = true; P.blink = true; P.hx = -0.8 + P.alt * 0.8; P.hy = -0.4; break;                   // 🥰 gnuggar huvudet mot en
    case 'think': P.hy = 0.8; P.hx = P.alt ? -0.5 : 0; break;                                                      // 💭 lägger huvudet på sned
    default: P.hy = P.andas ? 0.3 : 0;
  }
  return P;
}

// ---------------------------------------------------------------- allmän fram-/bakvy
// En rund kropp sedd framifrån med huvud, öron och ansikte. S: { bw, bh (kroppens radier), hr (huvudradie),
// hy (huvudets höjd över marken), oron: 'runda'|'spets'|'ingen', nos, buk, ben (antal synliga tassar), svans(k) }
function framBlob(k, P, C, bak, S) {
  const c = C.c, buk = C.belly ?? C.c2 ?? c;
  const by = P.by, hy = S.hy + P.hy + by;
  if (bak && S.svans) S.svans(k, P, C);
  if (S.ben) for (const sx of [-1, 1]) k.P(sx * S.bw * 0.55, -0.4 + (P.gar && (P.step % 2 === (sx > 0 ? 0 : 1)) ? 0.8 : 0), S.tass ?? ROSA, G.paw);
  k.E(0, S.bh + by + (S.lyft ?? 0), S.bw, S.bh, S.kropp ? (i, j, lu, lv) => S.kropp(lu, lv, bak) : (i, j, lu, lv) => (!bak && lv > 0.3 && Math.abs(lu) < 0.6 ? buk : c));
  if (S.oron === 'runda') for (const sx of [-1, 1]) k.E(sx * S.hr * 0.75, hy + S.hr * 0.85, S.or ?? 1.1, S.or ?? 1.1, S.oronC ?? mul(c, 0.8), G.ear);
  if (S.oron === 'spets') for (const sx of [-1, 1]) k.Pg([[sx * S.hr * 0.25, hy + S.hr * 0.6], [sx * S.hr * 1.0, hy + S.hr * 0.5], [sx * S.hr * 0.85, hy + S.hr * 1.5]], S.oronC ?? mul(c, 0.8), G.ear);
  k.E(0, hy, S.hr, S.hr * (S.hk ?? 0.92), S.huvud ? (i, j, lu, lv) => S.huvud(lu, lv, bak) : c, G.head, { ink: 'down' });
  if (bak) return;
  const ex = S.hr * 0.5;
  oga(k, P, -ex, hy + 0.4, c); oga(k, P, ex, hy + 0.4, c);
  if (S.nos !== false) k.P(0, hy - S.hr * 0.4, S.nos ?? ROSA);
  if (S.ansikte) S.ansikte(k, P, C, hy);
}

// 🌸 blomsterskalet (sköldpaddan i engångsköpet djur-skoldpadda): en liten blomma i var fjärde ruta – fyra kronblad i
// C.blom (eller C.blom2 varannan), en gul mitt – och mörkare fogar mellan skalets plattor. null = skalets egen färg.
function blomster(C, i, j, lu, lv) {
  const a = ((i % 5) + 5) % 5, d = ((j % 4) + 4) % 4, cell = Math.floor(i / 5) + Math.floor(j / 4);
  if (lv < -0.78 || Math.abs(lu) > 0.86) return null;
  if (a === 2 && d === 1) return C.mitt ?? 0xffe070;
  if ((a === 2 && (d === 0 || d === 2)) || (d === 1 && (a === 1 || a === 3))) return cell % 2 ? (C.blom2 ?? C.blom) : C.blom;
  if (a === 4 || d === 3) return mul(C.c, 0.82);
  return null;
}

// ---------------------------------------------------------------- arterna
const ARTER = {
  hamster: {
    sida(k, P, C) {
      const c = C.c, buk = C.belly ?? 0xf6efe2, b = P.by, hx = P.hx, hy = P.hy + b;
      k.E(-0.5, 3.4 + b, 4.6, 3.6 + P.andas * 0.2, (i, j, lu, lv) => (lv > 0.35 ? buk : c));
      k.E(3.4 + hx, 4.0 + hy, 3.1, 3.0, (i, j, lu, lv) => (lv > 0.3 && lu > -0.2 ? buk : c), G.head, { ink: 'down' });
      k.E(2.6 + hx, 7.0 + hy, 1.2, 1.2, ROSA, G.ear, { ink: true });
      oga(k, P, 4.6 + hx, 5 + hy, c, true); k.P(6.6 + hx, 3.6 + hy, ROSA);
      if (P.tugg) k.P(5.8 + hx, 2.8 + hy, buk);
      k.P(-2.5 + steg(P, true), -0.4, ROSA, G.paw); k.P(2.5 + steg(P), -0.4, ROSA, G.paw); k.P(3.5 + steg(P), -0.4, ROSA, G.paw);
    },
    fram: (k, P, C, bak) => framBlob(k, P, C, bak, { bw: 3.9, bh: 3.2, hr: 2.9, hy: 4.6, oron: 'runda', oronC: ROSA, ben: 2 }),
    skugga: [4, 1], hals: [2, 4],
  },
  marsvin: {
    sida(k, P, C) {
      const c = C.c, c2 = C.c2 ?? c, c3 = C.c3 ?? c, b = P.by, hx = P.hx, hy = P.hy + b;
      k.E(-0.5, 4.2 + b, 6.6, 4.2 + P.andas * 0.2, (i, j, lu) => (lu < -0.45 ? c3 : lu < 0.2 ? c2 : c));
      k.E(5.6 + hx, 4.6 + hy, 3.5, 3.4, (i, j, lu, lv) => (lu > 0.25 && Math.abs(lv) < 0.5 ? c2 : c), G.head, { ink: 'down' });
      k.E(4.2 + hx, 7.6 + hy, 1.4, 1.1, mul(c, 0.75), G.ear, { ink: true });
      oga(k, P, 6.6 + hx, 5.6 + hy, c, true); k.P(8.8 + hx, 4.2 + hy, ROSA);
      for (const [x, far] of [[-4, true], [-3, false], [3, true], [4, false]]) k.P(x + steg(P, far), -0.4, ROSA, G.paw);
    },
    fram: (k, P, C, bak) => framBlob(k, P, C, bak, { bw: 4.6, bh: 3.8, hr: 3.3, hy: 4.8, oron: 'runda', ben: 2, huvud: (lu, lv, bk) => (!bk && Math.abs(lu) < 0.3 ? (C.c2 ?? C.c) : C.c), kropp: (lu) => (lu < -0.2 ? (C.c3 ?? C.c) : lu < 0.3 ? (C.c2 ?? C.c) : C.c) }),
    skugga: [6, 1], hals: [4, 5],
  },
  undulat: {
    sida(k, P, C) {
      const c = C.c, hu = C.c2 ?? 0xf2dc4a, vinge = C.c3 ?? mul(c, 0.7), stj = C.stj ?? 0x3a78c8, b = P.by, hx = P.hx, hy = P.hy + b;
      const flax = P.glad && P.step % 2;
      k.T([[-1.5, 4 + b], [-5.5, 1 + b + (P.wag % 2) * 0.6]], (t) => 1.2 - 0.6 * t, stj, G.tail);
      k.E(0, 5.4 + b, 2.9, 4.0, c, G.body, { rot: -0.25 });
      if (flax) k.Pg([[-0.5, 6 + b], [-3, 6.5 + b], [-5, 11 + b], [-1, 9 + b]], vinge, G.thigh, { ink: true });
      else k.E(-1.0, 5.4 + b, 1.9, 3.1, (i, j) => ((i + j) % 2 ? vinge : 0x2c2a30), G.thigh, { rot: -0.25, ink: true });
      k.E(1.4 + hx, 9.8 + hy, 2.4, 2.4, hu, G.head, { ink: 'down' });
      k.P(3.8 + hx, 9.4 + hy, 0xf08a2a, G.snout); k.P(3.8 + hx, 8.4 + hy - P.tugg * 0.6, 0xd06a1a, G.snout);
      oga(k, P, 2.2 + hx, 10.4 + hy, hu); k.P(2.6 + hx, 8.4 + hy, 0x5a48c8);
      for (const [x, far] of [[0.2, true], [1.2, false]]) { k.P(x + steg(P, far) * 0.7, 0.6, ROSA, G.paw); k.P(x + steg(P, far) * 0.7, -0.4, ROSA, G.paw); }
    },
    fram(k, P, C, bak) {
      const c = C.c, hu = C.c2 ?? 0xf2dc4a, vinge = C.c3 ?? mul(c, 0.7), b = P.by, hy = 9.6 + P.hy + b;
      const flax = P.glad && P.step % 2;
      for (const sx of [-1, 1]) k.P(sx * 0.8, 0.2, ROSA, G.paw);
      if (flax) for (const sx of [-1, 1]) k.Pg([[sx * 1.5, 7 + b], [sx * 6, 10 + b], [sx * 5, 5.5 + b]], vinge, G.thigh);
      k.E(0, 5.0 + b, 3.0, 4.0, (i, j, lu, lv) => (bak ? ((i + j) % 2 ? vinge : 0x2c2a30) : Math.abs(lu) > 0.6 ? vinge : c));
      k.E(0, hy, 2.5, 2.4, hu, G.head, { ink: 'down' });
      if (bak) return;
      oga(k, P, -1.4, hy + 0.4, hu); oga(k, P, 1.4, hy + 0.4, hu);
      k.P(0, hy - 0.6, 0xf08a2a, G.snout); k.P(0, hy - 1.6, 0xd06a1a, G.snout);
    },
    skugga: [3, 1], hals: [1, 8],
  },
  papegoja: {
    sida(k, P, C) {
      const c = C.c, c2 = C.c2 ?? 0xf2c83a, c3 = C.c3 ?? 0x2f6ad0, b = P.by, hx = P.hx, hy = P.hy + b;
      const flax = P.glad && P.step % 2;
      k.T([[-1.5, 5 + b], [-7.5, 0.6 + b]], (t) => 1.6 - 0.8 * t, (i, j, t) => (t > 0.55 ? c3 : c), G.tail);
      k.E(0, 7.2 + b, 3.6, 5.2, c, G.body, { rot: -0.2 });
      if (flax) k.Pg([[-0.5, 8 + b], [-4, 8.5 + b], [-7, 15 + b], [-1.5, 12 + b]], c3, G.thigh, { ink: true });
      else k.E(-1.2, 7.0 + b, 2.4, 4.0, (i, j, lu, lv) => (lv < -0.35 ? c : lv < 0.1 ? c2 : c3), G.thigh, { rot: -0.2, ink: true });
      k.E(1.6 + hx, 13.2 + hy, 3.1, 3.0, c, G.head, { ink: 'down' });
      if (C.ring) {   // 🦜 hyacintaran (engångsköpet djur-ara): helblå med gul ring runt ögat, gul hake och en stor svart näbb
        k.E(2.8 + hx, 13.4 + hy, 1.1, 1.0, C.ring, G.face);
        k.E(5.0 + hx, 12.2 + hy - P.tugg * 0.4, 1.6, 2.0, 0x2a2630, G.snout, { ink: true }); k.P(5.3 + hx, 13.8 + hy, 0x5a5660, G.snout); k.P(4.0 + hx, 10.8 + hy - P.tugg * 0.4, C.ring, G.snout);
        oga(k, P, 2.8 + hx, 13.4 + hy, C.ring);
      } else {
        k.E(2.8 + hx, 13.0 + hy, 1.6, 1.5, 0xf4efe6, G.face);
        k.E(4.9 + hx, 12.2 + hy - P.tugg * 0.4, 1.4, 1.8, 0x3a3438, G.snout, { ink: true }); k.P(5.2 + hx, 13.6 + hy, 0xe8e0d0, G.snout);
        oga(k, P, 2.8 + hx, 13.4 + hy, 0xf4efe6);
      }
      for (const [x, far] of [[0.2, true], [1.4, false]]) { k.P(x + steg(P, far) * 0.7, 0.6, 0x5a5458, G.paw); k.P(x + steg(P, far) * 0.7, -0.4, 0x5a5458, G.paw); }
    },
    fram(k, P, C, bak) {
      const c = C.c, c2 = C.c2 ?? 0xf2c83a, c3 = C.c3 ?? 0x2f6ad0, b = P.by, hy = 12.6 + P.hy + b;
      const flax = P.glad && P.step % 2;
      for (const sx of [-1, 1]) k.P(sx * 1, 0.2, 0x5a5458, G.paw);
      if (bak) k.T([[0, 4 + b], [0, 0.4]], 1.3, c3, G.tail);
      if (flax) for (const sx of [-1, 1]) k.Pg([[sx * 2, 9 + b], [sx * 8, 13 + b], [sx * 6.5, 6.5 + b]], c3, G.thigh);
      k.E(0, 6.4 + b, 3.6, 5.0, (i, j, lu, lv) => (Math.abs(lu) > 0.55 ? (lv < -0.1 ? c2 : c3) : c));
      k.E(0, hy, 3.1, 3.0, (i, j, lu, lv) => (!bak && !C.ring && Math.abs(lu) > 0.35 && lv > -0.3 ? 0xf4efe6 : c), G.head, { ink: 'down' });
      if (bak) return;
      if (C.ring) { for (const sx of [-1, 1]) { k.E(sx * 1.8, hy + 0.4, 1.0, 0.9, C.ring, G.face); oga(k, P, sx * 1.8, hy + 0.4, C.ring); } k.E(0, hy - 1.3, 1.3, 1.8, 0x2a2630, G.snout, { ink: true }); k.P(0, hy - 2.8, C.ring, G.snout); return; }
      oga(k, P, -1.8, hy + 0.4, 0xf4efe6); oga(k, P, 1.8, hy + 0.4, 0xf4efe6);
      k.E(0, hy - 1.2, 1.1, 1.6, 0x3a3438, G.snout, { ink: true });
    },
    skugga: [4, 1], hals: [1, 11],
  },
  fisk: {   // simmar i akvariet: ritas svävande, ingen gång – "step" blir stjärtens slag
    sida(k, P, C) {
      const c = C.c, fena = C.c2 ?? 0xf6b04a, buk = C.belly ?? 0xfbd9a0, sloj = !!C.sloj, y0 = 6 + P.by + P.hy * 0.3;
      const sl = (P.wag % 2 ? 0.8 : -0.4);
      k.Pg(sloj ? [[-3.5, y0], [-10, y0 + 5 + sl], [-11, y0 - 5 + sl]] : [[-3.5, y0], [-8.5, y0 + 3.6 + sl], [-8.5, y0 - 3.6 + sl]], fena, G.tail);
      k.Pg([[-2, y0 + 2.4], [2.5, y0 + 2.4], [-1, y0 + (sloj ? 6 : 5)]], fena, G.ear);
      k.E(0.5, y0, 4.8, 3.2, (i, j, lu, lv) => (lv > 0.45 ? buk : c));
      k.Pg([[0, y0 - 1.5], [2.2, y0 - 1.5], [0.2, y0 - (sloj ? 5 : 4)]], fena, G.thigh, { ink: true });
      if (P.blink) k.P(3.6, y0 + 0.4, mul(c, 0.55)); else { k.P(3.4, y0 + 0.8, VIT); k.P(3.4, y0 - 0.2, VIT); k.P(4.0, y0 + 0.4, INK); }
      k.P(1.8, y0 + 0.2, fena, G.face); k.P(1.8, y0 - 0.8, fena, G.face);
      if (P.tugg) k.P(6, y0 + 2, 0xbfe4f4, G.fx);
    },
    fram(k, P, C, bak) {
      const c = C.c, fena = C.c2 ?? 0xf6b04a, y0 = 6 + P.by;
      k.Pg([[-1, y0 + 2], [1, y0 + 2], [0, y0 + 5]], fena, G.ear);
      for (const sx of [-1, 1]) k.Pg([[sx * 1.5, y0], [sx * 4.5, y0 + 1 + (P.wag % 2)], [sx * 4, y0 - 2]], fena, G.thigh);
      k.E(0, y0, 2.6, 3.2, c);
      if (bak) { k.Pg([[-0.6, y0 - 1], [0.6, y0 - 1], [0, y0 + 4]], fena, G.tail); return; }
      for (const sx of [-1, 1]) { k.P(sx * 1.4, y0 + 0.6, VIT); if (!P.blink) k.P(sx * 1.4, y0 + 0.6, INK); }
      k.P(0, y0 - 1.4, mul(c, 0.6));
    },
    skugga: [3, 1], hals: [2, 6], svavar: true,
  },
  skoldpadda: {
    sida(k, P, C) {
      const skal = C.c, hud = C.c2 ?? 0x9ab850, kant = C.c3 ?? 0xcdb26a, b = P.by, hx = P.sleep ? -3 : P.hx, hy = P.sleep ? -1 : P.hy + b;
      if (!P.sleep) { k.T([[-4 + steg(P, true), 1.6], [-4.6 + steg(P, true), 0]], 1.2, hud); k.T([[3.4 + steg(P), 1.6], [4.2 + steg(P), 0]], 1.2, hud); }
      k.P(-7.4, 1.4, hud, G.tail); k.P(-6.6, 1.6, hud, G.tail);
      k.E(7.4 + hx, 3.4 + hy, 2.4, 2.0, hud, G.head);
      k.E(0, 2.2 + b, 6.4, 4.6, (i, j, lu, lv) => (lv > 0.34 ? kant : C.blom ? blomster(C, i, j, lu, lv) ?? skal : ((i >> 1) + (j >> 1)) % 2 && Math.abs(lu) < 0.8 && lv > -0.7 ? mul(skal, 0.8) : skal), G.body, { clip: (i, j, lu, lv) => lv < 0.52, ink: true });
      if (!P.sleep) oga(k, P, 8.2 + hx, 4.0 + hy, hud);
    },
    fram(k, P, C, bak) {
      const skal = C.c, hud = C.c2 ?? 0x9ab850, kant = C.c3 ?? 0xcdb26a, b = P.by;
      for (const sx of [-1, 1]) k.T([[sx * 4, 1.6], [sx * 5, 0]], 1.1, hud);
      k.E(0, 2.4 + b, 5.2, 4.4, (i, j, lu, lv) => (lv > 0.34 ? kant : C.blom ? blomster(C, i, j, lu, lv) ?? skal : ((i >> 1) + (j >> 1)) % 2 && Math.abs(lu) < 0.75 ? mul(skal, 0.8) : skal), G.body, { clip: (i, j, lu, lv) => lv < 0.52 });
      if (bak || P.sleep) return;
      k.E(0, 2.4 + P.hy, 2.2, 2.0, hud, G.head, { ink: true });
      oga(k, P, -1.2, 3.0 + P.hy, hud); oga(k, P, 1.2, 3.0 + P.hy, hud);
    },
    skugga: [6, 2], hals: [6, 3],
  },
  capybara: {
    sida(k, P, C) {
      const c = C.c, mork = C.c2 ?? mul(c, 0.72), b = P.by, hx = P.hx, hy = P.hy * 1.4 + b, lig = P.sleep ? -3.2 : 0;
      if (!P.sleep) for (const x of [-5.5, 5.5]) k.T([[x + steg(P, true), 4 + b], [x + steg(P, true), 0.2]], 1.3, mork, G.far);
      k.E(-0.5, 7.6 + b + lig, 9.0, 5.2, c);
      if (!P.sleep) for (const x of [-3.5, 3.6]) k.T([[x + steg(P), 4 + b], [x + steg(P), 0.2]], 1.4, c, G.leg, { ink: true });
      k.E(9.2 + hx, 10.4 + hy + lig, 4.3, 3.5, c, G.head, { ink: 'down' });
      k.E(12.4 + hx, 9.6 + hy + lig - P.tugg * 0.4, 2.6, 2.8, c, G.snout);
      k.P(14.2 + hx, 10.6 + hy + lig, 0x3a2a20); k.P(13.6 + hx, 7.6 + hy + lig, mul(c, 0.55));
      k.E(7.0 + hx, 13.6 + hy + lig, 1.2, 1.1, mork, G.ear, { ink: true });
      oga(k, P, 10.4 + hx, 11.8 + hy + lig, c);
    },
    fram: (k, P, C, bak) => framBlob(k, P, C, bak, { bw: 6.2, bh: 5.2, hr: 4.2, hk: 0.95, hy: 9.4, oron: 'runda', or: 1.0, ben: 2, tass: mul(C.c, 0.6), nos: 0x3a2a20, kropp: () => C.c }),
    skugga: [9, 2], hals: [7, 9],
  },
  utter: {
    sida(k, P, C) {
      const c = C.c, ljus = C.belly ?? 0xe8d4b0, mork = mul(c, 0.72), b = P.by, hx = P.hx, hy = P.hy + b;
      k.T([[-7, 3 + b], [-15, 1 + (P.wag % 2) * 0.8]], (t) => 2.2 - 1.6 * t, c, G.tail);
      for (const [x, far] of [[-5.5, true], [4, false]]) k.T([[x + steg(P, far), 2 + b], [x + 0.6 + steg(P, far), 0.2]], 1.2, mork, G.leg);
      k.T([[-7, 3.4 + b], [0, 4 + b], [5, 4.4 + b]], 2.8, (i, j, t, s) => (s > 0.45 && t > 0.35 ? ljus : c), G.body);
      k.E(7.6 + hx, 6.2 + hy, 3.2, 2.8, (i, j, lu, lv) => (lv > 0.25 ? ljus : c), G.head, { ink: 'down' });
      k.P(10.6 + hx, 6.2 + hy, INK); k.P(5.6 + hx, 8.8 + hy, mork, G.ear);
      oga(k, P, 8.4 + hx, 7.2 + hy, c);
      k.P(10.2 + hx, 5.2 + hy, 0xf6efe2); k.P(11.2 + hx, 5.0 + hy, 0xf6efe2);
    },
    fram: (k, P, C, bak) => framBlob(k, P, C, bak, { bw: 3.8, bh: 3.4, hr: 3.2, hy: 6.2, oron: 'runda', or: 0.9, ben: 2, tass: mul(C.c, 0.6), nos: INK, huvud: (lu, lv, bk) => (!bk && lv > 0.2 ? (C.belly ?? 0xe8d4b0) : C.c), svans: (kk, PP, CC) => kk.T([[0, 3], [3 + (PP.wag % 2), 0.6]], 1.4, CC.c, G.tail) }),
    skugga: [7, 1], hals: [6, 5],
  },
  baver: {
    sida(k, P, C) {
      const c = C.c, mork = C.c2 ?? 0x4a3a34, b = P.by, hx = P.hx, hy = P.hy + b;
      k.E(-9.6, 1.5 + (P.wag % 2 && (P.glad || P.gar) ? 1 : 0), 4.2, 1.5, (i, j) => ((i + j) % 2 ? mork : mul(mork, 0.8)), G.tail);
      for (const [x, far] of [[-4, true], [4, false]]) k.T([[x + steg(P, far), 2 + b], [x + 0.6 + steg(P, far), 0.2]], 1.4, mul(c, 0.65), G.leg);
      k.E(0, 5.6 + b, 7.2, 5.2, c);
      k.E(7.0 + hx, 7.4 + hy, 3.8, 3.4, c, G.head, { ink: 'down' });
      k.E(9.6 + hx, 6.4 + hy, 1.8, 1.8, mul(c, 1.2), G.snout);
      k.P(11.0 + hx, 7.2 + hy, INK); k.P(10.0 + hx, 4.6 + hy, 0xf2a030); k.P(10.0 + hx, 3.6 + hy - P.tugg * 0.6, 0xf2a030);
      k.E(5.0 + hx, 10.4 + hy, 1.1, 1.0, mul(c, 0.65), G.ear, { ink: true });
      oga(k, P, 7.8 + hx, 8.6 + hy, c);
    },
    fram: (k, P, C, bak) => framBlob(k, P, C, bak, { bw: 5.4, bh: 4.8, hr: 3.7, hy: 7.4, oron: 'runda', or: 0.9, ben: 2, tass: mul(C.c, 0.6), nos: INK, kropp: () => C.c, ansikte: (kk, PP, CC, hy) => { kk.P(-0.4, hy - 2.6, 0xf2a030); kk.P(0.6, hy - 2.6, 0xf2a030); }, svans: (kk, PP, CC) => kk.E(0, 1.2, 2.6, 1.4, CC.c2 ?? 0x4a3a34, G.tail) }),
    skugga: [7, 2], hals: [5, 7],
  },
  igelkott: {
    sida(k, P, C) {
      const tagg = C.c, ljus = C.c2 ?? 0xd8c4a0, hud = C.belly ?? 0xe8d2b0, b = P.by, hx = P.hx, hy = P.hy * 0.6 + b;
      if (P.sleep) {   // ihoprullad till en taggboll
        k.E(0, 4.4, 5.6, 5.0, (i, j) => (hash(i, j, 7) > 0.62 ? ljus : hash(i, j, 3) > 0.7 ? mul(tagg, 0.7) : tagg), G.body, { clip: (i, j, lu, lv) => lv < 0.8 });
        for (let a = 0; a < 12; a++) { const t = Math.PI * (0.05 + a * 0.082); k.P(Math.cos(t) * 6.3, 4.4 + Math.sin(t) * 5.7, a % 2 ? ljus : tagg, G.body); }
        return;
      }
      k.E(5.4 + hx, 2.8 + hy, 3.2, 2.5, hud, G.head);
      k.Pg([[7 + hx, 4 + hy], [10.4 + hx, 2.6 + hy], [7 + hx, 1.2 + hy]], hud, G.snout);
      k.E(-0.6, 4.0 + b, 6.2, 4.6, (i, j) => (hash(i, j, 7) > 0.62 ? ljus : hash(i, j, 3) > 0.7 ? mul(tagg, 0.7) : tagg), G.body, { clip: (i, j, lu, lv) => lv < 0.62, ink: true });
      for (let a = 0; a < 9; a++) { const t = Math.PI * (0.12 + a * 0.1); k.P(-0.6 + Math.cos(t) * 7.0, 4.0 + b + Math.sin(t) * 5.3, a % 2 ? ljus : tagg, G.body); }
      k.P(10.4 + hx, 2.6 + hy, INK); oga(k, P, 6.6 + hx, 3.6 + hy, hud);
      k.P(4.4 + hx, 5.2 + hy, mul(hud, 0.85), G.ear);
      for (const [x, far] of [[-3, true], [3, false]]) k.P(x + steg(P, far), -0.4, mul(hud, 0.85), G.paw);
    },
    fram(k, P, C, bak) {
      const tagg = C.c, ljus = C.c2 ?? 0xd8c4a0, hud = C.belly ?? 0xe8d2b0, b = P.by;
      k.E(0, 4.2 + b, 5.2, 4.6, (i, j) => (hash(i, j, 7) > 0.62 ? ljus : hash(i, j, 3) > 0.7 ? mul(tagg, 0.7) : tagg), G.body, { clip: (i, j, lu, lv) => lv < 0.7 });
      for (let a = 0; a < 9; a++) { const t = Math.PI * (0.1 + a * 0.1); k.P(Math.cos(t) * 5.9, 4.2 + b + Math.sin(t) * 5.3, a % 2 ? ljus : tagg, G.body); }
      if (bak || P.sleep) return;
      k.E(0, 2.6 + P.hy * 0.6, 2.8, 2.3, hud, G.head, { ink: true });
      oga(k, P, -1.4, 3.2 + P.hy * 0.6, hud); oga(k, P, 1.4, 3.2 + P.hy * 0.6, hud); k.P(0, 1.8 + P.hy * 0.6, INK);
      for (const sx of [-1, 1]) k.P(sx * 2.4, -0.4, mul(hud, 0.85), G.paw);
    },
    skugga: [6, 2], hals: [4, 3],
  },
  minipanda: {   // två former: svartvit (form 'panda') och röd panda (form 'rod')
    sida(k, P, C) {
      const b = P.by, hx = P.hx, hy = P.hy + b;
      if (C.form === 'rod') {
        const c = C.c, vit = C.c2 ?? 0xf6efe4, sv = C.c3 ?? 0x2e2228;
        k.T([[-5.5, 6.5 + b], [-13.5, 5 + (P.wag % 2) * 1.2]], 2.3, (i, j, t) => (Math.floor(t * 7) % 2 ? 0xe8a868 : c), G.tail);
        for (const x of [-4.2, 4.2]) k.T([[x + steg(P, true), 3.4 + b], [x + steg(P, true), 0.3]], 1.5, sv, G.far);
        k.E(0, 6.0 + b, 6.4, 4.0, (i, j, lu, lv) => (lv > 0.55 ? sv : c));
        for (const x of [-2.8, 2.8]) k.T([[x + steg(P), 3.4 + b], [x + steg(P), 0.3]], 1.5, sv, G.leg);
        k.E(6.8 + hx, 8.6 + hy, 3.9, 3.4, (i, j, lu, lv) => ((lu > 0.3 && lv > -0.3) || lv > 0.45 ? vit : c), G.head, { ink: 'down' });
        k.Pg([[3.6 + hx, 10.6 + hy], [6 + hx, 11.4 + hy], [4.2 + hx, 13.6 + hy]], vit, G.ear); k.Pg([[7.6 + hx, 11.4 + hy], [10 + hx, 10.8 + hy], [9.6 + hx, 13.6 + hy]], vit, G.ear);
        k.P(10.4 + hx, 8.2 + hy, INK); oga(k, P, 7.8 + hx, 9.4 + hy, c); k.P(7.8 + hx, 8.4 + hy, mul(c, 0.7));
        return;
      }
      const vit = C.c, sv = C.c2 ?? 0x2a2630;
      for (const x of [-4.6, 4.6]) k.T([[x + steg(P, true), 4 + b], [x + steg(P, true), 0.3]], 1.7, sv, G.far);
      k.E(0, 6.6 + b, 6.6, 4.8, (i, j, lu) => (lu > 0.38 && lu < 0.86 ? sv : vit));
      for (const x of [-3, 3.2]) k.T([[x + steg(P), 4 + b], [x + steg(P), 0.3]], 1.8, sv, G.leg);
      k.E(-6.6, 7.4 + b, 1.4, 1.3, vit, G.tail);
      k.E(6.6 + hx, 9.6 + hy, 4.2, 3.9, vit, G.head, { ink: 'down' });
      k.E(3.8 + hx, 13.0 + hy, 1.5, 1.4, sv, G.ear); k.E(8.4 + hx, 13.4 + hy, 1.5, 1.4, sv, G.ear);
      k.E(7.6 + hx, 10.2 + hy, 1.5, 1.7, sv, G.face, { rot: 0.5 }); k.P(7.8 + hx, 10.4 + hy, P.blink ? sv : VIT);
      k.P(10.4 + hx, 8.8 + hy, INK); k.P(9.6 + hx, 7.6 + hy - P.tugg * 0.5, 0x6a6068);
    },
    fram(k, P, C, bak) {
      if (C.form === 'rod') {
        const vit = C.c2 ?? 0xf6efe4, sv = C.c3 ?? 0x2e2228;
        return framBlob(k, P, C, bak, { bw: 4.8, bh: 4.2, hr: 3.8, hy: 8.2, oron: 'spets', oronC: vit, ben: 2, tass: sv, nos: INK, kropp: (lu, lv) => (lv > 0.5 ? sv : C.c), huvud: (lu, lv, bk) => (!bk && (lv > 0.3 || (Math.abs(lu) > 0.45 && lv > -0.2)) ? vit : C.c), svans: (kk, PP, CC) => kk.T([[0, 5], [5, 2 + (PP.wag % 2)]], 2, (i, j, t) => (Math.floor(t * 5) % 2 ? 0xe8a868 : CC.c), G.tail) });
      }
      const sv = C.c2 ?? 0x2a2630, hy0 = 9.0 + P.hy + P.by;
      framBlob(k, P, C, bak, { bw: 5.4, bh: 4.6, hr: 4.2, hy: 9.0, oron: 'runda', or: 1.5, oronC: sv, ben: 2, tass: sv, nos: INK, kropp: (lu, lv) => (lv < -0.25 || Math.abs(lu) > 0.7 ? sv : C.c) });
      if (!bak) for (const sx of [-1, 1]) { k.E(sx * 2.1, hy0 + 0.4, 1.3, 1.5, sv, G.face); k.P(sx * 2.1, hy0 + 0.4, P.blink ? sv : VIT); }
    },
    skugga: [7, 2], hals: [5, 8],
  },
  minigris: {
    sida(k, P, C) {
      const c = C.c, mork = mul(c, 0.86), fl = C.c2, b = P.by, hx = P.hx, hy = P.hy + b;
      for (const x of [-4.6, 4.6]) k.T([[x + steg(P, true), 3.4 + b], [x + steg(P, true), 0.3]], 1.3, mork, G.far);
      k.E(0, 6.0 + b, 7.0, 4.7, (i, j, lu, lv) => (fl != null && lu < -0.1 && lu > -0.75 && lv < 0.2 ? fl : c));
      for (const x of [-3, 3.2]) k.T([[x + steg(P), 3.4 + b], [x + steg(P), 0.3]], 1.4, c, G.leg, { ink: true });
      const kn = P.wag % 2;
      k.P(-7.6, 8 + b, mork, G.tail); k.P(-8.6, 9 + b + kn, mork, G.tail); k.P(-7.6, 10 + b + kn, mork, G.tail);
      k.E(7.2 + hx, 7.2 + hy, 3.7, 3.4, c, G.head, { ink: 'down' });
      k.E(10.6 + hx, 6.4 + hy - P.tugg * 0.4, 1.7, 1.6, mul(c, 0.92), G.snout, { ink: true }); k.P(11.2 + hx, 6.6 + hy - P.tugg * 0.4, mul(c, 0.6));
      k.Pg([[5 + hx, 9.6 + hy], [8 + hx, 10.2 + hy], [6.8 + hx, 13 + hy]], mork, G.ear, { ink: true });
      oga(k, P, 8.2 + hx, 8.2 + hy, c);
    },
    fram: (k, P, C, bak) => framBlob(k, P, C, bak, { bw: 5.2, bh: 4.4, hr: 3.7, hy: 7.4, oron: 'spets', oronC: mul(C.c, 0.86), ben: 2, tass: mul(C.c, 0.7), nos: false, kropp: (lu, lv) => (C.c2 != null && lu < -0.1 && lv < 0 ? C.c2 : C.c), ansikte: (kk, PP, CC, hy) => { kk.E(0, hy - 1.4, 1.6, 1.2, mul(CC.c, 0.92), G.snout, { ink: true }); kk.P(-0.6, hy - 1.4, mul(CC.c, 0.6)); kk.P(0.6, hy - 1.4, mul(CC.c, 0.6)); } }),
    skugga: [7, 2], hals: [5, 7],
  },
  salamander: {   // form 'axolotl' = rosa med gälar
    sida(k, P, C) {
      const c = C.c, b = P.by * 0.5, hx = P.hx, hy = P.hy * 0.5 + b, ax = C.form === 'axolotl';
      const m = ax ? () => c : (i, j) => (hash(i >> 1, j, 11) > 0.6 ? (C.c2 ?? 0xf2c832) : c);
      const ben = ax ? mul(c, 0.9) : c, sv = (P.wag % 2) * 0.8;
      k.T([[-5, 1.9 + b], [-13, 0.9 + sv]], (t) => (ax ? 2.2 : 1.6) - (ax ? 1.4 : 1.1) * t, m, G.tail);
      k.T([[-4.4 + steg(P, true), 1.6], [-6.2 + steg(P, true), 0.2]], 0.9, ben, G.far); k.T([[3.6 + steg(P, true), 1.6], [5.6 + steg(P, true), 0.2]], 0.9, ben, G.far);
      k.T([[-5, 2.0 + b], [5, 2.2 + b]], ax ? 2.0 : 1.9, m, G.body);
      k.T([[-3.6 + steg(P), 1.2], [-4.6 + steg(P), -0.2]], 0.9, ben, G.leg); k.T([[4.4 + steg(P), 1.2], [5.4 + steg(P), -0.2]], 0.9, ben, G.leg);
      if (ax) for (const [dx, dy] of [[-1.5, 2.6], [-2.6, 1.2], [-2.8, -0.2]]) k.T([[5.2 + hx, 3.4 + hy + dy * 0.3], [5.2 + hx + dx, 4.6 + hy + dy]], 0.8, C.c2 ?? 0xe0607a, G.ear);
      k.E(7.1 + hx, 2.8 + hy, ax ? 3.2 : 2.8, ax ? 2.5 : 2.0, m, G.head, { ink: 'down' });
      if (ax) { oga(k, P, 8.2 + hx, 3.8 + hy, c); k.P(9.4 + hx, 2.4 + hy, mul(c, 0.8)); k.P(8.4 + hx, 2.4 + hy, mul(c, 0.8)); }
      else { k.P(8.0 + hx, 3.4 + hy, 0xf6efe2); if (!P.blink) k.P(8.8 + hx, 3.4 + hy, INK); }
    },
    fram(k, P, C, bak) {
      const c = C.c, ax = C.form === 'axolotl', m = ax ? () => c : (i, j) => (hash(i >> 1, j, 11) > 0.6 ? (C.c2 ?? 0xf2c832) : c);
      for (const sx of [-1, 1]) k.T([[sx * 2, 1.4], [sx * 4.2, 0 + (P.gar && (P.step % 2 === (sx > 0 ? 0 : 1)) ? 0.8 : 0)]], 0.9, ax ? mul(c, 0.9) : c);
      if (bak) { k.T([[0, 2], [2 + (P.wag % 2), 4.5]], 1.2, m, G.tail); k.E(0, 2.0, 2.6, 2.0, m); return; }
      k.E(0, 2.0, 2.6, 2.0, m);
      if (ax) for (const sx of [-1, 1]) for (const dy of [0.6, 1.8, 3]) k.T([[sx * 2.4, 2.6 + P.hy * 0.5], [sx * 4.2, 2.4 + dy + P.hy * 0.5]], 0.7, C.c2 ?? 0xe0607a, G.ear);
      k.E(0, 2.4 + P.hy * 0.5, 3.0, 2.2, m, G.head, { ink: true });
      oga(k, P, -1.6, 3.0 + P.hy * 0.5, c); oga(k, P, 1.6, 3.0 + P.hy * 0.5, c);
    },
    skugga: [7, 1], hals: [5, 2],
  },
  miniren: {
    sida(k, P, C) {
      const c = C.c, ljus = C.c2 ?? 0xf0e8d8, horn = C.c3 ?? 0xd8c4a0, mork = mul(c, 0.7), klov = 0x2e2228, b = P.by, hx = P.hx, hy = P.hy * 1.3 + b, lig = P.sleep ? -4.2 : 0;
      const ben = (x, far) => { const dx = steg(P, far); k.T([[x + dx, 5.4 + b], [x + dx, 0.6]], 1.0, far ? mork : c, far ? G.far : G.leg, far ? {} : { ink: true }); k.P(x + dx, -0.4, klov, G.paw); };
      if (!P.sleep) { ben(-4.6, true); ben(4.4, true); }
      k.E(-6.8, 9.6 + b + lig + (P.wag % 2 && P.glad ? 0.8 : 0), 1.2, 1.2, ljus, G.tail);
      k.E(0, 8.4 + b + lig, 6.6, 4.0, (i, j, lu, lv) => (lv > 0.5 ? ljus : c));
      if (!P.sleep) { ben(-3.2, false); ben(3.0, false); }
      k.T([[4.6, 9.2 + b + lig], [7.2 + hx, 13.0 + hy + lig]], 2.2, (i, j, t, s) => (s > 0.2 ? ljus : c), G.neck);
      // hornen: bortre först, sedan huvudet, sedan det närmre hornet
      const hornet = (ox, g) => { k.T([[6.6 + hx + ox, 15.4 + hy + lig], [5.6 + hx + ox, 19.2 + hy + lig], [3.8 + hx + ox, 21 + hy + lig]], 0.7, horn, g); k.T([[5.8 + hx + ox, 18.4 + hy + lig], [7.6 + hx + ox, 20.6 + hy + lig]], 0.7, horn, g); };
      if (k.s > 0.7) hornet(1.6, G.earFar);
      k.E(8.2 + hx, 14.0 + hy + lig, 3.0, 2.4, c, G.head, { ink: 'down' });
      k.E(10.6 + hx, 13.2 + hy + lig - P.tugg * 0.4, 1.9, 1.6, ljus, G.snout);
      k.P(12.2 + hx, 13.6 + hy + lig, C.nos ?? INK); if (C.nos != null) k.P(12.2 + hx, 12.6 + hy + lig, C.nos);
      k.Pg([[5.4 + hx, 15 + hy + lig], [6.8 + hx, 15.6 + hy + lig], [4.6 + hx, 17 + hy + lig]], mork, G.ear, { ink: true });
      if (k.s > 0.7) hornet(0, G.ear);
      oga(k, P, 8.8 + hx, 14.8 + hy + lig, c);
    },
    fram(k, P, C, bak) {
      const horn = C.c3 ?? 0xd8c4a0, klov = 0x2e2228, hy = 12.4 + P.hy + P.by;
      if (k.s > 0.7) for (const sx of [-1, 1]) { k.T([[sx * 1.4, hy + 2.4], [sx * 2.6, hy + 6], [sx * 4.4, hy + 7.6]], 0.7, horn, G.earFar); k.T([[sx * 2.2, hy + 5], [sx * 1.2, hy + 7.4]], 0.7, horn, G.earFar); }
      for (const sx of [-1, 1]) k.T([[sx * 2.6, 5 + P.by], [sx * 2.6, 0.6]], 1.0, mul(C.c, 0.8), G.leg);
      framBlob(k, P, C, bak, { bw: 4.6, bh: 3.9, lyft: 3.6, hr: 3.2, hk: 0.95, hy: 12.4, oron: 'spets', oronC: mul(C.c, 0.7), ben: 2, tass: klov, nos: C.nos ?? INK, kropp: (lu, lv, bk) => (!bk && lv > 0.1 && Math.abs(lu) < 0.5 ? (C.c2 ?? 0xf0e8d8) : C.c), huvud: (lu, lv, bk) => (!bk && lv > 0.35 ? (C.c2 ?? 0xf0e8d8) : C.c), svans: (kk, PP, CC) => kk.E(0, 8, 1.3, 1.2, CC.c2 ?? 0xf0e8d8, G.tail) });
    },
    skugga: [7, 2], hals: [6, 11],
  },
  ekorre: {
    sida(k, P, C) {
      const c = C.c, buk = C.belly ?? 0xf4e8d4, b = P.by, hx = P.hx, hy = P.hy + b, sv = (P.wag % 2) * 0.8;
      k.T([[-3.2, 3.6 + b], [-6.6, 5.6 + b], [-6.4 + sv, 10.2 + b], [-3.6 + sv, 11.6 + b]], 2.1, (i, j, t) => (t > 0.8 ? mul(c, 1.2) : c), G.tail);
      k.E(0, 3.8 + b, 3.9, 3.4, (i, j, lu, lv) => (lu > 0.1 && lv > 0.1 ? buk : c));
      k.P(-2.4 + steg(P, true), -0.4, mul(c, 0.7), G.paw); k.P(2.2 + steg(P), -0.4, mul(c, 0.7), G.paw);
      k.E(3.8 + hx, 6.6 + hy, 2.7, 2.5, (i, j, lu, lv) => (lu > 0.2 && lv > 0.2 ? buk : c), G.head, { ink: 'down' });
      k.Pg([[2.2 + hx, 8.4 + hy], [3.8 + hx, 8.6 + hy], [2.6 + hx, 11 + hy]], c, G.ear, { ink: true });
      oga(k, P, 4.6 + hx, 7.2 + hy, c, true); k.P(6.6 + hx, 6.2 + hy, INK);
      if (P.tugg) k.P(5.6 + hx, 4.6 + hy, 0x8a5a2a);
    },
    fram: (k, P, C, bak) => framBlob(k, P, C, bak, { bw: 3.2, bh: 3.2, hr: 2.7, hy: 6.4, oron: 'spets', oronC: C.c, ben: 2, tass: mul(C.c, 0.7), nos: INK, svans: (kk, PP, CC) => kk.T([[1, 3], [4.5, 6], [4 + (PP.wag % 2), 10.5]], 2, CC.c, G.tail) }),
    skugga: [4, 1], hals: [2, 5],
  },
  tvattbjorn: {
    sida(k, P, C) {
      const c = C.c, ljus = C.c2 ?? 0xe8e4dc, sv = C.c3 ?? 0x2e2a30, b = P.by, hx = P.hx, hy = P.hy + b;
      k.T([[-5.2, 6 + b], [-11.5, 5 + (P.wag % 2) * 1.2]], 2.0, (i, j, t) => (Math.floor(t * 6) % 2 ? sv : c), G.tail);
      for (const x of [-4, 4]) k.T([[x + steg(P, true), 3.2 + b], [x + steg(P, true), 0.3]], 1.3, sv, G.far);
      k.E(0, 5.8 + b, 5.8, 4.2, c);
      for (const x of [-2.6, 2.8]) k.T([[x + steg(P), 3.2 + b], [x + steg(P), 0.3]], 1.4, sv, G.leg);
      k.E(6.4 + hx, 8.0 + hy, 3.5, 3.1, (i, j, lu, lv) => (lu > 0.05 && Math.abs(lv) < 0.38 ? sv : lu > 0.05 ? ljus : c), G.head, { ink: 'down' });
      k.E(4.4 + hx, 11.0 + hy, 1.2, 1.2, c, G.ear, { ink: true });
      k.E(9.0 + hx, 7.0 + hy - P.tugg * 0.4, 1.4, 1.2, ljus, G.snout); k.P(10.0 + hx, 7.4 + hy, INK);
      if (P.blink) k.P(7.4 + hx, 8.4 + hy, c); else k.P(7.4 + hx, 8.4 + hy, VIT);
    },
    fram: (k, P, C, bak) => framBlob(k, P, C, bak, { bw: 4.6, bh: 4.2, hr: 3.5, hy: 7.8, oron: 'runda', or: 1.1, ben: 2, tass: C.c3 ?? 0x2e2a30, nos: INK, kropp: () => C.c, huvud: (lu, lv, bk) => (bk ? C.c : Math.abs(lv + 0.05) < 0.3 && Math.abs(lu) > 0.15 ? (C.c3 ?? 0x2e2a30) : lv > 0.1 ? (C.c2 ?? 0xe8e4dc) : C.c), svans: (kk, PP, CC) => kk.T([[0, 4], [5, 2 + (PP.wag % 2)]], 1.8, (i, j, t) => (Math.floor(t * 5) % 2 ? (CC.c3 ?? 0x2e2a30) : CC.c), G.tail) }),
    skugga: [6, 2], hals: [5, 7],
  },
  sengangare: { sida(k, P, C) { const c = C.c, b = P.by, hx = P.hx, hy = P.hy + b;
      k.T([[-3, 3 + b], [-4.6 + steg(P, true), 0.4]], 1.4, mul(c, 0.78), G.leg); k.T([[2.4, 4 + b], [5.4 + steg(P, true), 0.4]], 1.3, mul(c, 0.78), G.leg);
      k.E(-0.6, 5 + b, 5.6, 4.6, (i, j, lu, lv) => (((i * 3 + j * 5) % 11) < 2 ? mul(c, 0.86) : c));
      k.T([[-2, 3.4 + b], [-2.4 + steg(P), 0.4]], 1.5, c, G.leg, { ink: true }); k.T([[2.6, 5 + b], [4 + steg(P), 2.4], [7 + steg(P), 0.6]], 1.4, c, G.leg, { ink: true });
      k.P(8.4 + steg(P), 0, 0xf8ecd0, G.paw); k.P(8.4 + steg(P), 1, 0xf8ecd0, G.paw);
      k.E(5 + hx, 9.6 + hy, 3.8, 3.5, (i, j, lu, lv) => (lu > -0.15 && lv > -0.45 ? C.c2 : c), G.head, { ink: 'down' });
      k.T([[4.6 + hx, 9.6 + hy], [6.4 + hx, 10.2 + hy]], 0.8, C.c3, G.face); oga(k, P, 6.4 + hx, 10.2 + hy, c, true); k.E(8.4 + hx, 9 + hy, 0.9, 0.9, C.c3, G.snout); k.P(7 + hx, 7.6 + hy, C.c3); k.P(6 + hx, 8 + hy, C.c3); },
    fram: (k, P, C, bak) => framBlob(k, P, C, bak, { bw: 4.8, bh: 4.4, hr: 4, hy: 9, ben: 2, tass: 0xf8ecd0, nos: C.c3, huvud: (lu, lv, bk) => (bk ? C.c : Math.abs(lu) > 0.28 && Math.abs(lu) < 0.8 && Math.abs(lv + 0.1) < 0.26 ? C.c3 : lu * lu + lv * lv < 0.72 ? C.c2 : C.c) }), skugga: [6, 2], hals: [5, 7] },
  axolotl: { sida(k, P, C) { const c = C.c, b = P.by, hx = P.hx, hy = P.hy + b;
      k.Pg([[-4, 5 + b], [-12, 7 + b], [-13, 3.6 + b], [-4, 2 + b]], C.c2, G.tail); k.T([[-3, 3.2 + b], [-12, 4.6 + b]], (t) => 1.9 - 1.2 * t, c, G.tail);
      k.T([[-3, 2 + b], [-4 + steg(P, true), 0.2]], 0.9, mul(c, 0.85), G.leg);
      k.E(-0.6, 3.6 + b, 5.4, 2.8, (i, j, lu, lv) => (lv > 0.35 ? C.belly : c));
      k.T([[-2, 2 + b], [-2.6 + steg(P), 0.2]], 0.9, c, G.leg, { ink: true }); k.T([[2.6, 2 + b], [3.6 + steg(P), 0.2]], 0.9, c, G.leg, { ink: true });
      for (const [a, d] of [[-2.8, 4.6], [-4.2, 2.6], [-4.4, 0.4]]) { k.T([[4 + hx, 5 + hy], [5 + a + hx, 5.4 + d + hy]], 0.8, C.c2, G.earFar); k.P(4.4 + a + hx, 6 + d + hy, 0xff8aa8, G.earFar); }
      k.E(6 + hx, 5 + hy, 4, 3.3, (i, j, lu, lv) => (lv > 0.5 ? C.belly : c), G.head, { ink: 'down' });
      oga(k, P, 7.6 + hx, 6 + hy, c, true); k.P(9 + hx, 4 + hy, C.c2); k.P(8 + hx, 3.6 + hy, C.c2); k.P(6 + hx, 4.2 + hy, 0xff94ac); },
    fram: (k, P, C, bak) => { const hy = 5.4 + P.hy + P.by; for (const s of [-1, 1]) for (const [a, d] of [[5.6, 3.6], [6.6, 0.8], [5.8, -1.8]]) { k.T([[s * 3, hy], [s * a, hy + d]], 0.8, C.c2, G.earFar); k.P(s * a, hy + d + 0.6, 0xff8aa8, G.earFar); }
      framBlob(k, P, C, bak, { bw: 3.6, bh: 2.8, hr: 4.2, hk: 0.78, hy: 5.4, ben: 2, nos: false, ansikte: (kk, PP, CC, h) => { for (const x of [-1, 0, 1]) kk.P(x, h - 1.4 - (x ? 0 : 0.4), CC.c2); kk.P(-3, h - 0.8, 0xff94ac); kk.P(3, h - 0.8, 0xff94ac); } }); }, skugga: [8, 2], hals: [6, 5] },
  koala: {
    sida(k, P, C) {
      const c = C.c, ljus = C.c2 ?? 0xf2f0ec, b = P.by, hx = P.hx, hy = P.hy + b;
      k.E(-0.4, 4.4 + b, 4.6, 4.4, (i, j, lu, lv) => (lu > 0.2 && lv > -0.2 ? ljus : c));
      k.T([[-2.6 + steg(P, true), 1.6], [-1.6 + steg(P, true), 0.2]], 1.4, mul(c, 0.8), G.leg); k.T([[2.2 + steg(P), 3 + b], [3.6 + steg(P), 0.4]], 1.3, c, G.leg, { ink: true });
      k.E(0.8 + hx, 12.2 + hy, 1.9, 1.9, (i, j, lu, lv) => (lu * lu + lv * lv < 0.3 ? ljus : c), G.earFar);
      k.E(3.4 + hx, 9.2 + hy, 3.8, 3.5, c, G.head, { ink: 'down' });
      k.E(1.6 + hx, 12.0 + hy, 1.9, 1.9, (i, j, lu, lv) => (lu * lu + lv * lv < 0.3 ? ljus : c), G.ear, { ink: true });
      k.E(6.6 + hx, 8.6 + hy - P.tugg * 0.3, 1.0, 1.5, INK, G.snout);
      oga(k, P, 5.0 + hx, 10.0 + hy, c);
    },
    fram: (k, P, C, bak) => framBlob(k, P, C, bak, { bw: 4.4, bh: 4.2, hr: 3.8, hy: 8.8, oron: 'runda', or: 1.9, oronC: C.c, ben: 2, tass: mul(C.c, 0.7), nos: false, ansikte: (kk, PP, CC, hy) => kk.E(0, hy - 0.8, 1.0, 1.5, INK, G.snout) }),
    skugga: [5, 2], hals: [3, 7],
  },
  pingvin: {
    sida(k, P, C) {
      const c = C.c, vit = C.c2 ?? 0xf4f2ee, kind = C.c3, b = P.by, hx = P.hx, hy = P.hy + b, flax = (P.glad || P.gar) && P.step % 2;
      for (const [x, far] of [[-0.4, true], [1.0, false]]) k.E(x + steg(P, far) * 0.6 + 0.8, 0.4, 1.4, 0.8, 0xf08a2a, G.paw);
      k.E(0, 5.4 + b, 3.6, 5.2, (i, j, lu, lv) => (lu > 0.1 ? vit : c));
      if (flax) k.Pg([[-0.5, 8 + b], [-1.5, 7 + b], [-5, 4.5 + b], [-2, 4 + b]], c, G.thigh, { ink: true });
      else k.E(-0.6, 5.6 + b, 1.3, 3.3, c, G.thigh, { rot: 0.15, ink: true });
      k.E(0.8 + hx, 11.4 + hy, 2.8, 2.7, (i, j, lu, lv) => (lu > 0.25 && lv > -0.3 ? (kind ?? vit) : c), G.head, { ink: 'down' });
      k.P(3.6 + hx, 11.0 + hy, 0xf08a2a, G.snout); k.P(4.6 + hx, 10.8 + hy - P.tugg * 0.5, 0xd06a1a, G.snout);
      oga(k, P, 2.0 + hx, 12.0 + hy, c);
    },
    fram(k, P, C, bak) {
      const c = C.c, vit = C.c2 ?? 0xf4f2ee, kind = C.c3, b = P.by, hy = 11.2 + P.hy + b, flax = (P.glad || P.gar) && P.step % 2;
      for (const sx of [-1, 1]) k.E(sx * 1.6, 0.4, 1.3, 0.8, 0xf08a2a, G.paw);
      for (const sx of [-1, 1]) k.Pg(flax ? [[sx * 3, 8 + b], [sx * 6.5, 6.5 + b], [sx * 4, 4.5 + b]] : [[sx * 3, 8 + b], [sx * 4.6, 4 + b], [sx * 3, 3 + b]], c, G.thigh);
      k.E(0, 5.2 + b, 3.8, 5.2, (i, j, lu) => (!bak && Math.abs(lu) < 0.62 ? vit : c));
      k.E(0, hy, 2.9, 2.7, (i, j, lu, lv) => (!bak && lv > -0.1 && Math.abs(lu) < 0.75 ? (Math.abs(lu) > 0.4 && kind ? kind : vit) : c), G.head, { ink: 'down' });
      if (bak) return;
      oga(k, P, -1.4, hy + 0.4, c); oga(k, P, 1.4, hy + 0.4, c);
      k.P(0, hy - 0.8, 0xf08a2a, G.snout); k.P(0, hy - 1.8, 0xd06a1a, G.snout);
    },
    skugga: [4, 1], hals: [1, 9],
  },
  alpacka: {
    sida(k, P, C) {
      const c = C.c, ljus = C.c2 ?? mul(c, 1.15), mork = mul(c, 0.72), klov = 0x4a4048, b = P.by, hx = P.hx, hy = P.hy * 1.3 + b, lig = P.sleep ? -4.6 : 0;
      const ull = (i, j) => (hash(i, j, 5) > 0.72 ? ljus : c);
      const ben = (x, far) => { const dx = steg(P, far); k.T([[x + dx, 5.6 + b], [x + dx, 0.6]], 1.2, far ? mork : c, far ? G.far : G.leg, far ? {} : { ink: true }); k.P(x + dx, -0.4, klov, G.paw); };
      if (!P.sleep) { ben(-4.2, true); ben(4.0, true); }
      k.E(-6.2, 10.4 + b + lig, 1.3, 1.3, ull, G.tail);
      k.E(0, 8.8 + b + lig, 6.0, 4.2, ull);
      if (!P.sleep) { ben(-2.8, false); ben(2.8, false); }
      k.T([[4.2, 10 + b + lig], [5.6 + hx, 16.2 + hy + lig]], 2.3, ull, G.neck);
      k.E(6.4 + hx, 17.4 + hy + lig, 2.7, 2.3, ull, G.head, { ink: 'down' });
      k.E(5.6 + hx, 19.4 + hy + lig, 1.8, 1.2, ull, G.mane);
      k.E(8.4 + hx, 16.6 + hy + lig - P.tugg * 0.4, 1.6, 1.3, mul(c, 0.9), G.snout); k.P(9.6 + hx, 17.0 + hy + lig, INK);
      k.Pg([[4.2 + hx, 19 + hy + lig], [5.4 + hx, 19.4 + hy + lig], [4.0 + hx, 21.4 + hy + lig]], mork, G.ear, { ink: true });
      oga(k, P, 7.2 + hx, 18.0 + hy + lig, c);
    },
    fram(k, P, C, bak) {
      const c = C.c, ljus = C.c2 ?? mul(c, 1.15), klov = 0x4a4048, b = P.by;
      const ull = (i, j) => (hash(i, j, 5) > 0.72 ? ljus : c);
      for (const sx of [-1, 1]) { k.T([[sx * 2.6, 5.4 + b], [sx * 2.6, 0.6]], 1.2, mul(c, 0.8), G.leg); k.P(sx * 2.6, -0.4, klov, G.paw); }
      k.E(0, 8.4 + b, 4.4, 4.0, ull);
      k.T([[0, 10 + b], [0, 15.4 + b + P.hy]], 2.2, ull, G.neck);
      for (const sx of [-1, 1]) k.Pg([[sx * 1.2, 18.4 + b + P.hy], [sx * 2.6, 18.2 + b + P.hy], [sx * 2.4, 20.6 + b + P.hy]], mul(c, 0.72), G.ear);
      k.E(0, 17 + b + P.hy, 2.8, 2.4, ull, G.head, { ink: 'down' });
      k.E(0, 19 + b + P.hy, 1.9, 1.2, ull, G.mane);
      if (bak) return;
      oga(k, P, -1.4, 17.4 + b + P.hy, c); oga(k, P, 1.4, 17.4 + b + P.hy, c);
      k.E(0, 15.8 + b + P.hy, 1.4, 1.1, mul(c, 0.9), G.snout); k.P(0, 16.2 + b + P.hy, INK);
    },
    skugga: [6, 2], hals: [5, 13],
  },
  anka: {
    sida(k, P, C) {
      const c = C.c, hu = C.c2 ?? c, vinge = C.c3 ?? mul(c, 0.9), b = P.by, hx = P.hx, hy = P.hy + b, flax = P.glad && P.step % 2;
      for (const [x, far] of [[-0.6, true], [0.8, false]]) k.E(x + steg(P, far) * 0.7 + 0.6, 0.4, 1.4, 0.8, 0xf08a2a, G.paw);
      k.Pg([[-3.5, 4.6 + b], [-6.4, 6.6 + b + (P.wag % 2) * 0.6], [-4, 3 + b]], c, G.tail);
      k.E(-0.4, 3.9 + b, 4.6, 3.2, c);
      if (flax) k.Pg([[-0.5, 5 + b], [-3.5, 5 + b], [-5.5, 9.5 + b], [-1, 7.5 + b]], vinge, G.thigh, { ink: true });
      else k.E(-1.2, 4.2 + b, 2.8, 1.8, vinge, G.thigh, { ink: true });
      k.T([[2.6, 5 + b], [3.4 + hx, 7.4 + hy]], 1.4, hu === c ? c : 0xf4f2ee, G.neck);
      k.E(3.8 + hx, 8.2 + hy, 2.4, 2.3, hu, G.head, { ink: 'down' });
      k.E(6.4 + hx, 7.6 + hy - P.tugg * 0.4, 1.7, 0.9, 0xf08a2a, G.snout, { ink: true });
      oga(k, P, 4.4 + hx, 8.8 + hy, hu);
    },
    fram(k, P, C, bak) {
      const c = C.c, hu = C.c2 ?? c, vinge = C.c3 ?? mul(c, 0.9), b = P.by, hy = 8.2 + P.hy + b, flax = P.glad && P.step % 2;
      for (const sx of [-1, 1]) k.E(sx * 1.6, 0.4, 1.3, 0.8, 0xf08a2a, G.paw);
      if (flax) for (const sx of [-1, 1]) k.Pg([[sx * 2.5, 5 + b], [sx * 7, 8 + b], [sx * 5.5, 3.5 + b]], vinge, G.thigh);
      k.E(0, 3.8 + b, 3.8, 3.2, (i, j, lu) => (Math.abs(lu) > 0.6 ? vinge : c));
      k.E(0, hy, 2.5, 2.3, hu, G.head, { ink: 'down' });
      if (bak) return;
      oga(k, P, -1.4, hy + 0.4, hu); oga(k, P, 1.4, hy + 0.4, hu);
      k.E(0, hy - 1.0, 1.5, 0.9, 0xf08a2a, G.snout, { ink: true });
    },
    skugga: [5, 1], hals: [3, 6],
  },
  groda: {
    sida(k, P, C) {
      const c = C.c, buk = C.belly ?? 0xe8f0b0, prick = C.c2, b = P.by, hx = P.hx, hy = P.hy * 0.6 + b, hopp = P.lyft > 0;
      const m = (i, j, lu, lv) => (lv > 0.4 ? buk : prick != null && hash(i, j, 9) > 0.78 ? prick : c);
      if (hopp) k.T([[-3, 2.4 + b], [-6.5, 0.6], [-8.5, -0.4]], 1.0, mul(c, 0.8), G.leg);
      else { k.E(-2.8, 1.6, 2.6, 1.7, mul(c, 0.85), G.leg); k.P(-0.6, -0.4, mul(c, 0.7), G.paw); k.P(-1.6, -0.4, mul(c, 0.7), G.paw); }
      k.E(0, 2.8 + b, 4.2, 2.8, m, G.body, { rot: hopp ? -0.3 : -0.12 });
      k.T([[2.6, 1.8 + b], [3.6 + (hopp ? 1.5 : 0), 0.2 + (hopp ? 1 : 0)]], 0.9, mul(c, 0.85), G.leg);
      k.E(3.2 + hx, 3.8 + hy, 2.7, 2.2, m, G.head);
      k.E(3.4 + hx, 6.0 + hy, 1.3, 1.2, c, G.ear, { ink: true });
      if (P.blink) k.P(3.6 + hx, 6.0 + hy, mul(c, 0.55)); else k.P(3.6 + hx, 6.0 + hy, C.eye ?? INK);
      if (P.tugg) { k.P(6.2 + hx, 3.4 + hy, 0xe05a6a); k.P(7.2 + hx, 3.4 + hy, 0xe05a6a); }
    },
    fram(k, P, C, bak) {
      const c = C.c, buk = C.belly ?? 0xe8f0b0, prick = C.c2, b = P.by, hy = P.hy * 0.6 + b;
      for (const sx of [-1, 1]) { k.E(sx * 3.6, 1.4, 1.8, 1.5, mul(c, 0.85), G.leg); k.P(sx * 1.6, -0.4, mul(c, 0.7), G.paw); }
      k.E(0, 2.8 + b, 3.6, 2.9, (i, j, lu, lv) => (!bak && lv > 0.1 && Math.abs(lu) < 0.6 ? buk : prick != null && hash(i, j, 9) > 0.78 ? prick : c));
      for (const sx of [-1, 1]) { k.E(sx * 1.9, 5.6 + hy, 1.3, 1.2, c, G.ear, { ink: true }); if (!bak) k.P(sx * 1.9, 5.6 + hy, P.blink ? mul(c, 0.55) : (C.eye ?? INK)); }
      if (!bak) { k.P(-1, 3.0 + hy, mul(c, 0.6)); k.P(0, 2.8 + hy, mul(c, 0.6)); k.P(1, 3.0 + hy, mul(c, 0.6)); }
    },
    skugga: [4, 1], hals: [2, 3],
  },
  kameleont: {
    sida(k, P, C) {
      const c = C.c, band = C.c2 ?? mul(c, 0.75), b = P.by * 0.5, hx = P.hx, hy = P.hy * 0.6 + b;
      const m = (i, j, lu) => (Math.floor((lu + 1) * 3.2) % 2 ? band : c);
      k.T([[-4.4, 4.2 + b], [-7.6, 4.6 + b], [-8.6, 2.6 + b], [-7.2, 1.4 + b], [-6.2, 2.6 + b]], 0.9, c, G.tail);
      for (const x of [-3, 2.6]) k.T([[x + steg(P, true), 2.6 + b], [x + 0.6 + steg(P, true), 0.2]], 0.8, mul(c, 0.75), G.far);
      k.E(-0.4, 4.2 + b, 5.0, 3.2, m);
      for (const x of [-1.8, 3.6]) k.T([[x + steg(P), 2.4 + b], [x - 0.6 + steg(P), 0.2]], 0.8, c, G.leg, { ink: true });
      k.Pg([[3.4 + hx, 6.6 + hy], [6.6 + hx, 6.4 + hy], [3.6 + hx, 9.4 + hy]], c, G.ear);
      k.E(5.6 + hx, 5.2 + hy, 2.8, 2.3, c, G.head, { ink: 'down' });
      k.E(5.8 + hx, 5.6 + hy, 1.2, 1.2, mul(c, 1.25), G.face, { ink: true });
      if (!P.blink) k.P(6.0 + hx + (P.wag % 2 ? 0.6 : -0.2), 5.6 + hy, INK);
      if (P.tugg) k.T([[8.2 + hx, 4.4 + hy], [13 + hx, 4.2 + hy]], 0.6, 0xe05a6a, G.fx);
    },
    fram(k, P, C, bak) {
      const c = C.c, band = C.c2 ?? mul(c, 0.75), b = P.by * 0.5, hy = P.hy * 0.6 + b;
      for (const sx of [-1, 1]) k.T([[sx * 2, 2.4 + b], [sx * 3.8, 0.2]], 0.8, mul(c, 0.8), G.leg);
      k.E(0, 4.0 + b, 3.2, 3.2, (i, j, lu, lv) => (Math.floor((lv + 1) * 2.6) % 2 ? band : c));
      if (bak) { k.T([[0, 3], [2.5, 1.5], [1.6, 0.4]], 0.9, c, G.tail); return; }
      k.Pg([[-1.4, 6.6 + hy], [1.4, 6.6 + hy], [0, 9 + hy]], c, G.ear);
      k.E(0, 5.0 + hy, 2.8, 2.3, c, G.head, { ink: 'down' });
      for (const sx of [-1, 1]) { k.E(sx * 2.2, 5.6 + hy, 1.1, 1.1, mul(c, 1.25), G.face, { ink: true }); if (!P.blink) k.P(sx * 2.2, 5.6 + hy, INK); }
    },
    skugga: [6, 1], hals: [4, 4],
  },
  surikat: {   // står på bakbenen och spanar; går på alla fyra
    sida(k, P, C) {
      const c = C.c, buk = C.belly ?? 0xf0dcb8, mork = C.c2 ?? 0x3a2c24, b = P.by, hx = P.hx, hy = P.hy + b;
      if (P.gar || P.sleep) {
        k.T([[-5, 2.6 + b], [-10, 1 + (P.wag % 2)]], (t) => 1.1 - 0.5 * t, c, G.tail);
        for (const [x, far] of [[-3.4, true], [3.4, true], [-2.2, false], [4.2, false]]) k.T([[x + steg(P, far), 2 + b], [x + steg(P, far), 0.2]], 0.9, far ? mul(c, 0.75) : c, far ? G.far : G.leg);
        k.T([[-4.4, 3.2 + b], [4, 3.4 + b]], 2.1, (i, j, t, s) => (s > 0.5 ? buk : c), G.body);
        k.E(6.2 + hx, 4.6 + hy, 2.5, 2.2, c, G.head, { ink: 'down' });
        k.P(8.6 + hx, 4.2 + hy, INK); k.P(6.8 + hx, 5.0 + hy, P.blink ? c : mork); k.P(4.8 + hx, 6.4 + hy, mork, G.ear);
        return;
      }
      k.T([[-1.2, 1.6], [-5.2, 0.4 + (P.wag % 2) * 0.6]], (t) => 1.1 - 0.5 * t, c, G.tail);
      k.P(-0.4, -0.4, mork, G.paw); k.P(1.6, -0.4, mork, G.paw);
      k.T([[0.2, 1.4], [0.8, 8 + b]], 2.3, (i, j, t, s) => (s < -0.2 ? buk : c), G.body);
      k.T([[1.6, 6.4 + b], [3.0, 5 + b]], 0.7, mul(c, 0.8), G.leg);
      k.E(1.6 + hx, 10.6 + hy, 2.5, 2.3, c, G.head, { ink: 'down' });
      k.E(3.6 + hx, 10.0 + hy, 1.2, 1.0, buk, G.snout); k.P(4.6 + hx, 10.2 + hy, INK);
      k.P(2.4 + hx, 11.2 + hy, P.blink ? c : mork); if (!P.blink) k.P(2.4 + hx, 11.2 + hy, INK); k.P(1.6 + hx, 11.4 + hy, mork);
      k.P(0.2 + hx, 12.2 + hy, mork, G.ear);
    },
    fram(k, P, C, bak) {
      const c = C.c, buk = C.belly ?? 0xf0dcb8, mork = C.c2 ?? 0x3a2c24, b = P.by, hy = 10.4 + P.hy + b;
      for (const sx of [-1, 1]) k.P(sx * 1.2, -0.4, mork, G.paw);
      if (bak) k.T([[0, 2], [2.5, 0.4]], 0.9, c, G.tail);
      k.T([[0, 1.4], [0, 8 + b]], 2.4, (i, j, t, s) => (!bak && Math.abs(s) < 0.5 ? buk : c), G.body);
      for (const sx of [-1, 1]) k.P(sx * 1.4, 5.6 + b, mul(c, 0.8), G.leg);
      for (const sx of [-1, 1]) k.P(sx * 2.4, hy + 1.6, mork, G.ear);
      k.E(0, hy, 2.6, 2.3, c, G.head, { ink: 'down' });
      if (bak) return;
      for (const sx of [-1, 1]) { k.P(sx * 1.4, hy + 0.4, mork); if (!P.blink) k.P(sx * 1.4, hy + 0.4, INK); k.P(sx * 2.0, hy + 0.4, mork); }
      k.P(0, hy - 1.0, INK);
    },
    skugga: [3, 1], hals: [1, 8],
  },
  iller: {
    sida(k, P, C) {
      const c = C.c, mork = C.c2 ?? 0x3e2e26, buk = C.belly ?? 0xf2e8d4, b = P.by, hx = P.hx, hy = P.hy + b;
      const pucka = P.gar && P.step % 2 ? 0.8 : 0;   // illern skuttar med krum rygg
      k.T([[-6, 3 + b], [-12, 1.6 + (P.wag % 2)]], (t) => 1.5 - 0.6 * t, mork, G.tail);
      for (const [x, far] of [[-4.6, true], [4.6, true]]) k.T([[x + steg(P, far), 2 + b], [x + steg(P, far), 0.2]], 1.0, mork, G.far);
      k.T([[-6, 3.2 + b], [0, 3.8 + b + pucka], [5.4, 4.0 + b]], 2.3, (i, j, t, s) => (s > 0.5 ? buk : c), G.body);
      for (const [x, far] of [[-3.4, false], [5.4, false]]) k.T([[x + steg(P, far), 2 + b], [x + steg(P, far), 0.2]], 1.0, mork, G.leg);
      k.E(7.6 + hx, 5.6 + hy, 2.7, 2.4, (i, j, lu, lv) => (lu > 0.0 && Math.abs(lv) < 0.3 && C.c2 != null ? mork : lu > 0.3 ? buk : c), G.head, { ink: 'down' });
      k.E(5.8 + hx, 7.8 + hy, 1.0, 1.0, buk, G.ear, { ink: true });
      k.P(10.2 + hx, 5.4 + hy, C.eye != null ? ROSA : INK);
      if (P.blink) k.P(8.4 + hx, 6.0 + hy, mork); else k.P(8.4 + hx, 6.0 + hy, C.eye ?? VIT);
    },
    fram: (k, P, C, bak) => framBlob(k, P, C, bak, { bw: 3.4, bh: 3.0, hr: 2.8, hy: 5.6, oron: 'runda', or: 0.9, oronC: C.belly ?? 0xf2e8d4, ben: 2, tass: C.c2 ?? 0x3e2e26, nos: C.eye != null ? ROSA : INK, huvud: (lu, lv, bk) => (!bk && Math.abs(lv + 0.1) < 0.28 ? (C.c2 ?? C.c) : !bk && lv > 0.2 ? (C.belly ?? C.c) : C.c), svans: (kk, PP, CC) => kk.T([[0, 2.6], [4 + (PP.wag % 2), 1]], 1.3, CC.c2 ?? CC.c, G.tail) }),
    skugga: [6, 1], hals: [6, 4],
  },
  orm: {
    sida(k, P, C) {
      const c = C.c, band = C.c2 ?? mul(c, 0.7), buk = C.belly ?? 0xf4dcb0, hy = P.hy * 1.2, hx = P.hx;
      const m = (i, j, t, s) => (s > 0.55 ? buk : Math.floor(t * 16) % 3 === 0 ? band : c);
      const v = P.gar ? (P.step % 2 ? 1 : -1) : 0;   // slingrar: bukterna byter sida
      const rad = (t) => 0.7 + 1.0 * Math.min(1, t * 4);
      if (P.sleep) {   // ihopringlad
        k.T([[-6, 1.2], [4, 1.2], [6, 2.4], [3, 3.6], [-3, 3.6], [-5, 2.6], [-2, 1.6]], 1.5, m, G.body);
        k.E(-0.5, 4.4, 2.4, 1.6, c, G.head, { ink: 'down' }); k.P(0.6, 4.8, mul(c, 0.55));
        return;
      }
      k.T([[-11, 1.0], [-6, 1.3 + v * 0.6], [-3, 4.2 - v], [0.5, 1.4 + v * 0.6], [4.5, 1.4], [7, 4.2 + hy * 0.4], [8 + hx, 7.2 + hy]], rad, m, G.body);
      k.E(9.4 + hx, 8.0 + hy, 2.4, 1.6, c, G.head, { ink: 'down' });
      oga(k, P, 10.0 + hx, 8.6 + hy, c);
      if (P.wag % 2 || P.tugg) { k.P(12.2 + hx, 7.6 + hy, 0xd82838); k.P(13.2 + hx, 8.2 + hy, 0xd82838); k.P(13.2 + hx, 7.0 + hy, 0xd82838); }
    },
    fram(k, P, C, bak) {
      const c = C.c, band = C.c2 ?? mul(c, 0.7), hy = P.hy * 1.2;
      const m = (i, j, t) => (Math.floor(t * 12) % 3 === 0 ? band : c);
      k.T([[-5, 1.2], [5, 1.2], [5.5, 2.6], [-4, 3.2], [-3.5, 4.6], [2, 5]], 1.5, m, G.body);
      if (P.sleep) { k.E(1, 5.4, 2.2, 1.6, c, G.head, { ink: 'down' }); return; }
      k.T([[2, 5], [0, 7 + hy]], 1.4, m, G.neck);
      k.E(0, 8.2 + hy, 2.3, 1.9, c, G.head, { ink: 'down' });
      if (bak) return;
      oga(k, P, -1.2, 8.6 + hy, c); oga(k, P, 1.2, 8.6 + hy, c);
      if (P.wag % 2) { k.P(0, 6.4 + hy, 0xd82838); k.P(0, 5.4 + hy, 0xd82838); }
    },
    skugga: [8, 1], hals: [7, 5],
  },
  // 🐴 PONNYN (engångsköpet djur-ponny, js/pets/kopdjur.js): en shetlandsponny med ljus man och svans, bläs, vita
  // strumpor och mörka hovar. Går, travar, äter med mulen nere, lägger sig ner och sover, slänger med svansen.
  ponny: {
    sida(k, P, C) {
      const c = C.c, man = C.c2 ?? 0xf4e6c8, sock = C.c3 ?? 0xfaf4ea, mork = mul(c, 0.72), hov = 0x4a3a36, mule = C.mule ?? 0xe2c4b0;
      const b = P.by, hx = P.hx, hy = P.hy * 1.3 + b, lig = P.sleep ? -4.4 : 0, sv = (P.wag % 2) * 0.8;
      const har = (i, j) => (hash(i, j, 7) > 0.74 ? mul(man, 0.88) : man);
      const ben = (x, far, strumpa) => {
        const dx = steg(P, far);
        k.T([[x + dx * 0.8, 6.4 + b], [x + dx, 0.8]], 1.25, (i, j, t) => (strumpa && t > 0.6 ? sock : far ? mork : c), far ? G.far : G.leg, far ? {} : { ink: true });
        k.P(x + dx, -0.3, hov, G.paw);
      };
      if (!P.sleep) { ben(-4.4, true); ben(3.8, true, true); }
      k.T([[-6.0, 10.6 + b + lig], [-7.8 - sv * 0.5, 7.6 + b + lig], [-7.2 + sv, 3.0 + b + lig * 0.5]], (t) => 1.8 - 0.7 * t, har, G.tail);
      k.E(0, 9.0 + b + lig, 6.6, 3.9, (i, j, lu, lv) => (lv > 0.62 && Math.abs(lu) < 0.5 ? mul(c, 1.06) : c));
      if (!P.sleep) { ben(-3.0, false, true); ben(5.0, false); }
      k.T([[4.0, 10.6 + b + lig], [6.6 + hx, 15.0 + hy + lig]], 2.4, c, G.neck);
      k.T([[2.8, 12.2 + b + lig], [4.4 + hx * 0.6, 15.4 + hy + lig], [5.8 + hx, 17.6 + hy + lig]], (t) => 1.5 - 0.4 * t, har, G.mane);
      const hX = 7.8 + hx, hY = 16.0 + hy + lig;
      k.Pg([[hX - 1.4, hY + 1.6], [hX - 0.3, hY + 1.9], [hX - 1.1, hY + 3.8]], mork, G.ear, { ink: true });
      k.E(hX, hY, 2.5, 2.1, c, G.head, { ink: 'down' });
      k.E(hX + 2.1, hY - 1.0 - P.tugg * 0.4, 1.7, 1.4, mule, G.snout, { ink: true });
      k.P(hX + 3.3, hY - 0.7, mul(mule, 0.55), G.snout);
      k.P(hX + 0.9, hY + 1.3, sock, G.face); k.P(hX + 1.7, hY + 0.5, sock, G.face);   // bläsen
      k.E(hX - 0.4, hY + 2.1, 1.5, 0.9, har, G.mane);                                   // pannluggen
      oga(k, P, hX + 0.4, hY + 0.6, c, true);
    },
    fram(k, P, C, bak) {
      const c = C.c, man = C.c2 ?? 0xf4e6c8, sock = C.c3 ?? 0xfaf4ea, hov = 0x4a3a36, mule = C.mule ?? 0xe2c4b0;
      const b = P.by, hy = P.hy * 1.3 + b, lig = P.sleep ? -4.4 : 0, h0 = 14.8 + hy + lig;
      const har = (i, j) => (hash(i, j, 7) > 0.74 ? mul(man, 0.88) : man);
      if (!P.sleep) for (const sx of [-1, 1]) {
        const dy = P.gar && P.step % 2 === (sx > 0 ? 0 : 1) ? 0.8 : 0;
        k.T([[sx * 2.6, 6.0 + b], [sx * 2.6, 0.8 + dy]], 1.3, (i, j, t) => (t > 0.6 ? sock : c), G.leg);
        k.P(sx * 2.6, -0.3 + dy, hov, G.paw);
      }
      if (bak) k.T([[0, 10.4 + b + lig], [(P.wag % 2 ? 0.8 : -0.8), 3.2 + b + lig * 0.5]], (t) => 1.8 - 0.6 * t, har, G.tail);
      k.E(0, 8.6 + b + lig, 4.7, 4.1, c);
      k.T([[0, 10.6 + b + lig], [0, h0 - 1.4]], 2.4, c, G.neck);
      if (bak) k.T([[0, 11.4 + b + lig], [0, h0 + 1.4]], 1.3, har, G.mane);
      for (const sx of [-1, 1]) k.Pg([[sx * 0.9, h0 + 1.6], [sx * 2.3, h0 + 1.4], [sx * 1.9, h0 + 3.8]], mul(c, 0.72), G.ear);
      k.E(0, h0, 2.7, 2.6, c, G.head, { ink: 'down' });
      k.E(0, h0 + 1.9, 1.7, 1.0, har, G.mane);
      if (bak) return;
      k.E(0, h0 - 2.0 - P.tugg * 0.4, 1.9, 1.3, mule, G.snout, { ink: true });
      k.P(-0.8, h0 - 2.3, mul(mule, 0.55), G.snout); k.P(0.8, h0 - 2.3, mul(mule, 0.55), G.snout);
      k.P(0, h0, sock, G.face); k.P(0, h0 - 1.0, sock, G.face);
      oga(k, P, -1.5, h0 + 0.4, c); oga(k, P, 1.5, h0 + 0.4, c);
    },
    skugga: [7, 2], hals: [5, 13],
  },
};

export const SMA_ARTER = Object.keys(ARTER);
export const arSmadjur = (sp) => !!ARTER[sp];
export const svavar = (sp) => !!ARTER[sp]?.svavar;

// Samma svar som paintPet (pet-art.js): { cv, ox, oy, w, h, neck, lift, shadow }
export function paintSmall(pet, anim, dir, f) {
  const A = ARTER[pet.species];
  const S = SPECIES[pet.species];
  const C = S.breeds.find((b) => b.id === pet?.breed) || S.breeds[0];
  const s = (SKALA[pet?.stage] ?? 1) * (C.stor ?? 1);
  const P = poseOf(anim, f);
  const k = mk(s, P.lyft);
  if (dir === 'down' || dir === 'up') A.fram(k, P, C, dir === 'up'); else A.sida(k, P, C);
  outline(k.B);
  const spr = toCanvas(k.B, dir === 'left');
  const side = dir === 'left' || dir === 'right';
  const hx = side ? A.hals[0] * s : 0;
  spr.neck = { x: Math.round(dir === 'left' ? -hx : hx), y: -Math.round(A.hals[1] * s) };
  spr.lift = P.lyft;
  spr.shadow = side ? { rx: Math.max(2, Math.round(A.skugga[0] * s)), ry: Math.max(1, Math.round(A.skugga[1] * s)) }
    : { rx: Math.max(2, Math.round(A.skugga[0] * s * 0.6)), ry: Math.max(1, Math.round(A.skugga[1] * s)) };
  return spr;
}
