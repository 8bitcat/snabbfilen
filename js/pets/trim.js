// ✂️ DJURENS FRISYRER (djurtrimmaren i Tassbacken, js/scenes/shop-trimmare.js – Carl 2026-10-12:
// "kan vi ha olika frisyrer för våra katter och ha kattutställning?").
//
// Frisyren läggs på djurets bildruta EFTER att kroppen är målad men före den yttre konturen
// (pet-art.js paintPet → trimma). Den jobbar på pixelbufferten med grupperna (G.head, G.body …):
//   fluff   – fönad: pälsen växer 1 px runt kropp, hals och svans (färgen ger en pastellton)
//   lejon   – lejonklipp: kroppen och benen rakade, stor man runt huvudet, tofs på svansen, "stövlar"
//   pudel   – pompomklipp: rakade ben med pompoms vid tassarna, pompom på svansen och en topp
//   tupp    – tuppkam: en kam rakt upp över huvudet (och lite längs nacken)
//   rosett  – en rosett mitt på huvudet
//   slingor – färgslingor: ränder i svansen, färgade öron och en slinga på hjässan
//   gepard, zebra, tiger, giraff – exotiska pälsmönster över kroppen (spelarönskemål 18 dec), med djurets skuggning kvar
//   teddy   – nallebjörnsklipp: jämn kort päls (mönstret tonas ner), runda kinder och rundade kattöron
//   mohikan – lång mohikan: en hög bakåtstruken kam från pannan längs nacken och ryggen
//   flator  – flätor: två små flätor vid öronen/huvudets sidor med en färgad snodd och en tofs
//   krona   – kronfrisyr: en uppfönad topp med tre spetsar och ett guldband (med en sten)
//   lockar  – lockigt: små lockar över päls och huvud, och en bucklig kant runt kroppen
// (de sex första visas i bokväggen i salongen – nya stilar läggs till sist i listan)
// pet.frisyr = { s: stil, f: färg ('natur' | FARGER-id), d: dagen den gjordes }.
// Allt är deterministiskt (hash per pixel) så att bildrutorna inte flimrar.
import { BW, BH, G, AX, GY } from './pet-canvas.js';
import { mix, mul, hash } from '../core/floor-pix.js';
import { $t } from '../core/i18n.js';

export const FRISYRER = [
  { id: 'fluff', namn: $t('Fönad och fluffig'), icon: '☁️', pris: 180, farg: true, text: $t('Bad, fön och borste – pälsen blir dubbelt så yvig.') },
  { id: 'lejon', namn: $t('Lejonklipp'), icon: '🦁', pris: 260, farg: true, text: $t('Kort på kroppen, stor man runt huvudet och en tofs på svansen.') },
  { id: 'pudel', namn: $t('Pompomklipp'), icon: '🎀', pris: 280, farg: true, text: $t('Pompoms vid tassarna och på svansen – och en topp på huvudet.') },
  { id: 'tupp', namn: $t('Tuppkam'), icon: '🤘', pris: 220, farg: true, text: $t('En kam rakt upp över huvudet. Rock!') },
  { id: 'rosett', namn: $t('Rosett'), icon: '🎀', pris: 120, farg: true, text: $t('En söt rosett mitt på huvudet.') },
  { id: 'slingor', namn: $t('Färgslingor'), icon: '🌈', pris: 240, farg: true, maste: true, text: $t('Färgade ränder i svansen, färgade öron och en slinga på hjässan.') },
  // 🐆 exotiska pälsmönster (spelarönskemål 18 dec: «gepard och zebra») – färgen tonar grundfärgen
  { id: 'gepard', namn: $t('Gepardmönster'), icon: '🐆', pris: 320, farg: true, text: $t('Gyllene päls med svarta prickar över hela kroppen.') },
  { id: 'zebra', namn: $t('Zebramönster'), icon: '🦓', pris: 320, farg: true, text: $t('Vit päls med svarta ränder – ränder runt benen också.') },
  { id: 'tiger', namn: $t('Tigermönster'), icon: '🐯', pris: 320, farg: true, text: $t('Orange päls med mörka ränder och ljus nos.') },
  { id: 'giraff', namn: $t('Giraffmönster'), icon: '🦒', pris: 320, farg: true, text: $t('Bruna fläckar med ljusa linjer emellan, som en giraff.') },
  { id: 'teddy', namn: $t('Nallebjörnsklipp'), icon: '🧸', pris: 200, farg: true, text: $t('Kort och jämn päls, runda kinder och runda öron – som en nallebjörn.') },
  { id: 'mohikan', namn: $t('Lång mohikan'), icon: '⚡', pris: 270, farg: true, text: $t('En hög, bakåtstruken kam från pannan hela vägen ner längs ryggen.') },
  { id: 'flator', namn: $t('Flätor'), icon: '🪢', pris: 230, farg: true, text: $t('Två små flätor vid öronen med en färgad snodd längst ner.') },
  { id: 'krona', namn: $t('Kronfrisyr'), icon: '👑', pris: 250, farg: true, text: $t('En uppfönad topp formad som en liten krona, med ett guldband runt.') },
  { id: 'lockar', namn: $t('Lockigt'), icon: '🌀', pris: 210, farg: true, text: $t('Permanent! Små lockar över hela pälsen och en lockig kant.') },
];
export const FARGER = [
  { id: 'natur', namn: $t('Naturlig'), c: null },
  { id: 'rosa', namn: $t('Rosa'), c: 0xf07ab8 },
  { id: 'bla', namn: $t('Himmelsblå'), c: 0x6ab4f0 },
  { id: 'mint', namn: $t('Mintgrön'), c: 0x62dca8 },
  { id: 'lila', namn: $t('Lila'), c: 0xa87ae8 },
  { id: 'guld', namn: $t('Guld'), c: 0xf0c040 },
  { id: 'rod', namn: $t('Röd'), c: 0xe0484a },
];
export const FARG_PRIS = 80;          // färgen kostar lite extra (utom Naturlig)
export const NATUR_PRIS = 90;         // "tillbaka till naturlig": klipp och borste
export const frisyrById = (id) => FRISYRER.find((f) => f.id === id) || null;
export const fargById = (id) => FARGER.find((f) => f.id === id) || FARGER[0];
// frisyrens nyckel (sprites.js cachar bildrutorna per utseende)
export const frisyrKey = (pet) => (pet?.frisyr?.s ? pet.frisyr.s + ':' + (pet.frisyr.f || 'natur') : '');
// sparfilens frisyr (sim.js load): bara kända stilar och färger följer med
export function rensaFrisyr(q) {
  if (!q || typeof q !== 'object' || !frisyrById(q.s)) return null;
  const f = FARGER.some((x) => x.id === q.f) ? q.f : 'natur';
  return { s: q.s, f: frisyrById(q.s).maste && f === 'natur' ? 'rosa' : f, d: Math.max(0, q.d | 0) };
}
// pris för stil + färg
export const trimPris = (s, f) => (frisyrById(s)?.pris || NATUR_PRIS) + (f && f !== 'natur' ? FARG_PRIS : 0);

// ---------------------------------------------------------------- ritningen
const SKIN = 0xf0c4b4;   // rakad hud skymtar igenom
const HEADG = new Set([G.head, G.ear, G.earFar, G.snout, G.face]);
const BODYG = new Set([G.body, G.thigh, G.neck, G.mane]);
const TAILG = new Set([G.tail, G.tailNear]);
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], N8 = [...N4, [1, 1], [-1, 1], [1, -1], [-1, -1]];
const inb = (i, j) => i >= 0 && j >= 0 && i < BW && j < BH;

export function trimma(B, R, fr, view) {
  if (!fr?.s) return;
  const dye = fargById(fr.f).c;
  const col = B.col, grp = B.grp;
  const at = (i, j) => j * BW + i;
  const cells = (set) => { const o = []; for (let k = 0; k < col.length; k++) if (col[k] >= 0 && set.has(grp[k])) o.push(k); return o; };
  const head = cells(new Set([G.head])), heads = cells(HEADG), body = cells(BODYG), tail = cells(TAILG);
  const legs = cells(new Set([G.leg])), paws = cells(new Set([G.paw]));
  if (!head.length) return;
  const ij = (k) => [k % BW, (k / BW) | 0];
  const mean = (ks) => { let x = 0, y = 0; for (const k of ks) { const [i, j] = ij(k); x += i; y += j; } return [x / Math.max(1, ks.length), y / Math.max(1, ks.length)]; };
  const [bx, by] = body.length ? mean(body) : [AX, GY - 6];
  const [hx] = mean(head);
  const coat = R.C?.c ?? 0x9a7650;
  // svansspetsen: de svanspixlar som ligger längst från kroppens mitt
  const tip = (share) => { if (!tail.length) return []; const d = tail.map((k) => { const [i, j] = ij(k); return [k, Math.hypot(i - bx, j - by)]; }).sort((a, b) => b[1] - a[1]); return d.slice(0, Math.max(1, Math.round(d.length * share))).map((x) => x[0]); };
  // väx ut: tomma grannar till pixlarna ks får färgen fn(grannens färg, avstånd) med sannolikheten p
  const grow = (ks, steps, p, fn, g = null, n = N8) => {
    let front = new Set(ks);
    for (let s = 1; s <= steps; s++) {
      const add = new Map();
      for (const k of front) {
        const [i, j] = ij(k);
        for (const [dx, dy] of n) {
          const x = i + dx, y = j + dy;
          if (!inb(x, y) || y > GY) continue;
          const q = at(x, y);
          if (col[q] >= 0 || add.has(q)) continue;
          if (hash(x, y, 40 + s) > (typeof p === 'function' ? p(s) : p)) continue;
          add.set(q, [fn(col[k], s, x, y), g ?? grp[k]]);
        }
      }
      for (const [q, [c, gg]] of add) { col[q] = c; grp[q] = gg; }
      front = new Set(add.keys());
    }
  };
  const tint = (ks, amt, c) => { if (c == null) return; for (const k of ks) col[k] = mix(col[k], c, amt); };
  const shave = (ks, amt = 0.38) => { for (const k of ks) col[k] = mix(col[k], SKIN, amt); };
  const fluffy = (c, s, x, y) => { const v = mix(c, 0xffffff, 0.12); return hash(x, y, 9) < 0.3 ? mul(v, 0.9) : v; };
  // huvudets översta rad och mitt (där rosetten, toppen och kammen sitter)
  let top = BH; for (const k of head) top = Math.min(top, ij(k)[1]);
  const topRow = head.filter((k) => ij(k)[1] <= top + 1).map((k) => ij(k)[0]);
  const cx = Math.round(topRow.length ? (Math.min(...topRow) + Math.max(...topRow)) / 2 : hx);
  const stamp = (rows, x0, y0, pal, g = G.mane) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c == null || !inb(x0 + i, y0 + j)) continue; col[at(x0 + i, y0 + j)] = c; grp[at(x0 + i, y0 + j)] = g; } });

  switch (fr.s) {
    case 'fluff': {
      grow([...body, ...tail], 1, 0.8, fluffy);
      grow(heads.filter((k) => grp[k] === G.head), 1, 0.35, fluffy);
      if (dye != null) tint(cells(new Set([...BODYG, ...TAILG, G.head, G.ear, G.earFar, G.thigh, G.leg, G.paw])), 0.32, dye);
      break;
    }
    case 'lejon': {
      shave([...body.filter((k) => grp[k] !== G.neck && grp[k] !== G.mane), ...legs]);
      const tt = new Set(tip(0.3));
      shave(tail.filter((k) => !tt.has(k)));
      // manen: två varv runt huvudet och halsen, lite yvig
      const mc = dye != null ? mix(coat, dye, 0.55) : mix(coat, 0xf8e8c8, 0.18);
      const neck = body.filter((k) => grp[k] === G.neck || grp[k] === G.mane);
      for (const k of neck) col[k] = mix(col[k], mc, 0.6);
      grow([...head, ...neck], 2, (s) => (s === 1 ? 0.92 : 0.5), (c, s, x, y) => (hash(x, y, 7) < 0.35 ? mul(mc, 0.86) : s === 2 ? mul(mc, 0.94) : mc), G.mane, N4);
      grow([...tt], 1, 0.9, () => mc, G.tail);
      grow(paws, 1, 0.55, (c) => mix(c, 0xffffff, 0.08), G.paw, [[1, 0], [-1, 0]]);
      break;
    }
    case 'pudel': {
      shave(legs, 0.3);
      const pc = dye != null ? mix(0xfaf6f0, dye, 0.6) : mix(coat, 0xffffff, 0.2);
      const pom = (c, s, x, y) => (hash(x, y, 3) < 0.3 ? mul(pc, 0.9) : pc);
      for (const k of paws) col[k] = pc;
      grow(paws, 1, 0.95, pom, G.paw);
      const tt = tip(0.3);
      for (const k of tt) col[k] = pc;
      grow(tt, 2, (s) => (s === 1 ? 0.95 : 0.45), pom, G.tail, N4);
      // toppen på huvudet: en rund pompom
      const r = R.age === 0 ? ['.ab.', 'abba'] : ['.aba.', 'abbba', '.bbb.'];
      stamp(r, cx - (r[0].length >> 1), top - r.length + 1, { a: pc, b: mul(pc, 0.92) });
      break;
    }
    case 'tupp': {
      const kc = dye ?? mul(coat, 0.72), kc2 = mix(kc, 0xffffff, 0.3);
      const side = view === 'side';
      // kolumnerna överst på huvudet: framifrån/bakifrån en smal kam i mitten, från sidan längs hela hjässan
      const cols = new Map();
      for (const k of head) { const [i, j] = ij(k); if (!cols.has(i) || cols.get(i) > j) cols.set(i, j); }
      for (const [i, j] of cols) {
        if (!side && Math.abs(i - cx) > 0) continue;
        const hgt = side ? 2 + ((i & 1) ? 1 : 0) : 3 + (R.age === 2 ? 1 : 0);
        for (let y = 1; y <= hgt; y++) { if (!inb(i, j - y)) continue; const q = at(i, j - y); if (col[q] >= 0 && HEADG.has(grp[q]) && grp[q] !== G.head) continue; col[q] = y === hgt ? kc2 : kc; grp[q] = G.mane; }
      }
      // en låg kam längs nacken (från sidan)
      if (side) for (const k of body) { const [i, j] = ij(k); if (grp[k] !== G.neck && grp[k] !== G.mane) continue; if (inb(i, j - 1) && col[at(i, j - 1)] < 0) { col[at(i, j - 1)] = kc; grp[at(i, j - 1)] = G.mane; } }
      break;
    }
    case 'rosett': {
      const rc = dye ?? 0xe0484a, rk = mul(rc, 0.7), rl = mix(rc, 0xffffff, 0.35);
      const rows = R.age === 0 ? ['a.a', 'aka', 'a.a'] : ['ab.ba', 'aakaa', 'ab.ba'];
      // från sidan sitter den lite bakåt på hjässan (mellan öronen)
      const x0 = cx - (rows[0].length >> 1) - (view === 'side' ? 1 : 0);
      stamp(rows, x0, top - 2, { a: rc, b: rl, k: rk });
      break;
    }
    case 'gepard': case 'zebra': case 'tiger': case 'giraff': {
      // mönstret följer djurets egen skuggning: varje pixel behåller sin ljushet i förhållande till pälsen
      const lum = (c) => (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) || 1;
      const ref = lum(coat);
      const pals = cells(new Set([...BODYG, ...TAILG, G.leg, G.far, G.head, G.ear, G.earFar]));
      const ljus = (k, c) => mul(c, Math.max(0.62, Math.min(1.25, lum(col[k]) / ref)));
      const BAS = { gepard: 0xe8b450, zebra: 0xf4f1ea, tiger: 0xf08a2a, giraff: 0xf0d8a0 }[fr.s];
      const bas = dye != null ? mix(BAS, dye, 0.55) : BAS;
      const MORK = { gepard: 0x2a1c1e, zebra: 0x26222c, tiger: 0x3a2018, giraff: 0xa8602a }[fr.s];
      const benG = new Set([G.leg, G.far]);
      for (const k of pals) {
        const [i, j] = ij(k), g0 = grp[k];
        let mork = false;
        if (fr.s === 'gepard') {
          // en prick per ruta om 3×3 på ett slumpat ställe (inte på öronen)
          const ci = Math.floor(i / 3), cj = Math.floor(j / 3), ox = Math.floor(hash(ci, cj, 11) * 3), oy = Math.floor(hash(ci, cj, 12) * 3);
          mork = g0 !== G.ear && g0 !== G.earFar && i % 3 === ox && j % 3 === oy && hash(ci, cj, 13) < 0.75;
        } else if (fr.s === 'zebra' || fr.s === 'tiger') {
          const P = fr.s === 'zebra' ? 3 : 4;
          // ränder tvärs över kroppen (lite vågiga), runt benen och svansen
          mork = benG.has(g0) || TAILG.has(g0) ? j % P === 0 : (i + Math.round(Math.sin(j * 0.7 + i * 0.15) * 1.2)) % P === 0;
          if (fr.s === 'tiger' && mork && hash(i, j, 17) < 0.28) mork = false;   // (tigerns ränder bryts här och där)
          if (g0 === G.ear || g0 === G.earFar) mork = fr.s === 'zebra' && j % 2 === 0;
        } else {
          // giraffen: fläckar i rutor om 4×4 med ljusa linjer emellan (linjerna vickar lite)
          const vi = (i + Math.floor(hash(Math.floor(j / 4), 0, 21) * 2)) % 4, vj = (j + Math.floor(hash(Math.floor(i / 4), 1, 22) * 2)) % 4;
          mork = vi !== 0 && vj !== 0 && !benG.has(g0);
        }
        col[k] = ljus(k, mork ? MORK : bas);
      }
      // tigern: ljus nos och haka
      if (fr.s === 'tiger') tint(heads.filter((k) => grp[k] === G.snout), 0.6, 0xfff0d8);
      break;
    }
    case 'slingor': {
      const sc = dye ?? 0xf07ab8;
      // svansen: ränder (var tredje "ring" från kroppen)
      for (const k of tail) { const [i, j] = ij(k); if ((Math.round(Math.hypot(i - bx, j - by)) % 3) === 0) col[k] = mix(col[k], sc, 0.75); }
      tint(heads.filter((k) => grp[k] === G.ear || grp[k] === G.earFar), 0.65, sc);
      // en slinga på hjässan
      for (const k of head) { const [i, j] = ij(k); if (j <= top + 1 && Math.abs(i - cx) <= 1) col[k] = mix(col[k], sc, 0.7); }
      break;
    }
    case 'teddy': {
      // jämn kort päls: ränder och fläckar tonas ner mot grundfärgen (formens ljus och skugga finns kvar)
      const tc = dye != null ? mix(coat, dye, 0.45) : coat;
      for (const k of cells(new Set([...BODYG, ...TAILG, G.head, G.thigh, G.leg, G.ear, G.earFar]))) col[k] = mix(col[k], tc, 0.55);
      // runda kattöron: spetsen (översta raden på örat) klipps bort – bara om örat ändå sticker upp
      // minst en rad över hjässan efteråt (kattungens små öron får vara kvar)
      if (R.sp === 'katt') for (const g of [G.ear, G.earFar]) {
        const ear = cells(new Set([g]));
        let t0 = BH; for (const k of ear) t0 = Math.min(t0, ij(k)[1]);
        if (t0 < top - 1) for (const k of ear) if (ij(k)[1] === t0) { col[k] = -1; grp[k] = 0; }
      }
      // runda, gosiga kinder: huvudet växer en pixel åt sidorna och nedåt (inte uppåt – öronen ska synas)
      grow(head, 1, 1, (c) => mix(c, 0xfff4e2, 0.12), G.head, [[1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1]]);
      break;
    }
    case 'mohikan': {
      const mc = dye ?? mul(coat, 0.62), mt = mix(mc, 0xffffff, 0.35), md = mul(mc, 0.82);
      const side = view === 'side';
      const topOf = (ks) => { const m = new Map(); for (const k of ks) { const [i, j] = ij(k); if (!m.has(i) || m.get(i) > j) m.set(i, j); } return m; };
      // ett strå: stannar vid öron och ansikte (kaninens långa öron står kvar framför kammen)
      const put = (x, y, c) => { if (!inb(x, y)) return false; const q = at(x, y); if (col[q] >= 0 && grp[q] !== G.head && grp[q] !== G.body && grp[q] !== G.neck && grp[q] !== G.mane) return false; col[q] = c; grp[q] = G.mane; return true; };
      const H = [2, 3, 4][R.age] ?? 4;
      if (side) {
        // från sidan: kammen går från pannan (huvudets främre del) bakåt över hjässan, nacken och ryggen
        // och blir lägre mot svansen. Varje strå lutar bakåt (x minskar uppåt) – bakåtstruken.
        const ht = topOf(head), bt = topOf(body.filter((k) => grp[k] !== G.thigh));
        const hx0 = Math.min(...ht.keys()), hx1 = Math.max(...ht.keys());
        const bx0 = bt.size ? Math.min(...bt.keys()) : hx0;
        const x1 = hx1 - 1, x0 = bx0 + 1;
        for (let i = x1; i >= x0; i--) {
          const j = ht.has(i) ? ht.get(i) : bt.get(i);
          if (j == null) continue;
          const onHead = ht.has(i) && i >= hx0 + 1;
          const fall = onHead ? 0 : (hx0 - i) / Math.max(1, hx0 - x0);   // 0 vid nacken → 1 vid svansroten
          const h = onHead ? H : Math.max(1, Math.round(H * (1 - fall * 0.75)) - ((i & 1) ? 0 : 1));
          for (let y = 1; y <= h; y++) if (!put(i - ((y - 1) >> 1), j - y, y === h ? mt : (i & 1) ? mc : md)) break;
        }
      } else {
        // framifrån/bakifrån: en hög solfjäder mitt på huvudet (högre och bredare än tuppkammen)
        const ht = topOf(head);
        const hf = H + 1;
        for (const [dx, h] of [[0, hf], [-1, hf - 2], [1, hf - 2]]) {
          const i = cx + dx, j = ht.get(i);
          if (j == null || h < 1) continue;
          for (let y = 1; y <= h; y++) if (!put(i, j - y, y === h ? mt : dx ? md : mc)) break;
        }
        // bakifrån fortsätter kammen ner längs ryggen
        if (view === 'back') for (const k of body) { const [i] = ij(k); if (Math.abs(i - cx) === 0) col[k] = mix(col[k], mc, 0.8); }
      }
      break;
    }
    case 'flator': {
      const hc = dye != null ? mix(coat, dye, 0.45) : mix(coat, 0xfff4e2, 0.4), hd = mul(dye != null ? hc : coat, 0.62);
      const tie = dye ?? 0xe0484a;
      let y0 = BH; for (const k of head) y0 = Math.min(y0, ij(k)[1]);
      const L = R.age === 0 || R.sp === 'kanin' ? 1 : R.age === 1 ? 2 : 3;
      // en fläta: L rader omväxlande ljus/mörk (flätans "knutar"), snodden och en liten tofs
      const set = (x, y, c) => { if (!inb(x, y)) return; col[at(x, y)] = c; grp[at(x, y)] = G.mane; };
      // (bred = 2 px med rutmönster, från sidan där flätan ligger mot pälsen)
      const braid = (x, ya, bred = false) => {
        for (let y = 0; y < L; y++) { set(x, ya + y, (y & 1) ? hd : hc); if (bred) set(x - 1, ya + y, (y & 1) ? hc : hd); }
        set(x, ya + L, tie); if (bred) set(x - 1, ya + L, mul(tie, 0.8));
        set(x, ya + L + 1, hc);
      };
      if (view === 'side') {
        // från sidan syns den närmaste flätan: den hänger från örats bakkant ner över kinden
        const ear = cells(new Set([G.ear]));
        let ex = BW, ey = -1; for (const k of ear) { const [i, j] = ij(k); ex = Math.min(ex, i); ey = Math.max(ey, j); }
        if (!ear.length) { ex = cx - 1; ey = y0; }
        braid(ex, Math.max(ey, y0) + 1, L > 1);
      } else {
        // framifrån/bakifrån: en fläta på var sida från hjässans höjd, precis utanför huvudet och öronen
        const ya = y0;
        let lx = BW, rx = -1;
        for (const k of heads) { const [i, j] = ij(k); if (j >= ya && j <= ya + L + 1) { lx = Math.min(lx, i); rx = Math.max(rx, i); } }
        if (rx >= 0) { braid(lx - 1, ya); braid(rx + 1, ya); }
      }
      break;
    }
    case 'krona': {
      const kc = dye != null ? mix(coat, dye, 0.65) : mix(coat, 0xfff4e2, 0.25), kt = mix(kc, 0xffffff, 0.3);
      const gd = 0xf0c040, gk = 0xc8902a, sten = dye != null && dye !== 0xe0484a ? 0xe0484a : 0x6ab4f0;
      // ungar och kaniner: en liten krona (två spetsar + band), så att kaninens långa öron och ögat syns
      const liten = R.age === 0 || R.sp === 'kanin';
      const rows = liten ? ['t.t', 'gsg'] : ['t.t.t', 'aaaaa', 'gkskg'];
      // från sidan sitter den bakåt på hjässan (kaninen: bakom de stora ögonen)
      const x0 = cx - (rows[0].length >> 1) - (view === 'side' ? (R.sp === 'kanin' ? 2 : 1) : 0);
      stamp(rows, x0, top - rows.length + 1, { t: kt, a: kc, g: gd, k: gk, s: sten });
      break;
    }
    case 'lockar': {
      const lk = cells(new Set([...BODYG, ...TAILG, G.thigh, G.leg, G.head]));
      if (dye != null) tint(lk, 0.38, dye);
      else tint(lk, 0.12, 0xfff4e2);
      // bucklig kant: tomma grannar på var annan pixel (ett regelbundet mönster ger runda lockar, inte brus)
      const edge = new Map();
      for (const k of [...body, ...head]) {
        if (grp[k] === G.thigh) continue;
        const [i, j] = ij(k);
        for (const [dx, dy] of N4) {
          const x = i + dx, y = j + dy;
          if (!inb(x, y) || y >= GY - 1 || ((x + y) & 1)) continue;
          const q = at(x, y);
          if (col[q] >= 0 || edge.has(q)) continue;
          edge.set(q, [col[k], grp[k]]);
        }
      }
      for (const [q, [c, g]] of edge) { col[q] = mul(c, 0.94); grp[q] = g; }
      // lockarna: ljusa prickar med en mörk skugga snett under – ett rutmönster som förskjuts varannan rad
      for (const k of cells(new Set([...BODYG, ...TAILG, G.thigh, G.head]))) {
        const [i, j] = ij(k);
        const a = (i + ((j >> 1) & 1) * 2) & 3;
        if (!(j & 1) && a === 0) col[k] = mix(col[k], 0xfff4e2, 0.42);
        else if ((j & 1) && a === 1) col[k] = mul(col[k], 0.74);
      }
      break;
    }
  }
}
