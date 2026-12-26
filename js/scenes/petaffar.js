// 🏬 DJURAFFÄREN i pet mode (Carl 2026-12-02: "om man väljer pet mode så ska det finnas en affär att utgå från …
// en jättestor affär med alla sorters djurleksaker och möbler, olika avdelningar … jätteinredd med massa detaljer …
// man ska kunna gå dit för att hämta sitt första djur, för att skaffa ett nytt djur måste man gosa med det första").
// En lång butik man går genom i sidled: entrén med kassan, DJURHÖRNAN (alla arter i burar – här adopterar man) och
// sedan en avdelning per sorts djur (js/pets/petmode-saker.js AVDELNINGAR) med hyllor och golvytor. Tryck på en
// sak eller ett djur: figuren går dit och rutan öppnas. Allt kostar hjärtan (det första djuret är gratis).
//   makePetaffar(A, { forsta })     forsta = man har inget djur än (handlaren hälsar och pekar mot Djurhörnan)
import { BIG, SMALL, ctxText, textW, css, mix, mul, hash, Pix } from '../core/floor-pix.js';
import { ramp, ton, flat, fyll, morka, ljusa, skuggaPix, markskugga, tass } from './petmode-pensel.js';
import { drawPerson, makeLook, SHOPKEEPER } from '../core/people.js';
import { loadAvatar } from '../core/avatar.js';
import { openModal, closeModal, toast, esc, modalOpen } from '../core/ui.js';
import { taDjurStart, openForstaDjur, djurStartAdopterad } from '../core/startval.js';   // 🐾 husdjursstarten (apprapporten s1)
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';
import { SPECIES, drawPet } from '../pets/sprites.js';
import * as PM from '../pets/petmode-sim.js';
import { AVDELNINGAR, SAKER, sakerI, sakAv, sakBild, drawSakHel, sakIkon, karInre, ART_GRUPP } from '../pets/petmode-saker.js';
import { djurdagGjort, arLeksak } from '../pets/djurdag.js';
import { pmStore, pmSpara, pmAdoptera, prisFor, emo, hjarta, knapp, traff } from '../pets/petmode-lager.js';
import { oppnaDela, kollaInkorg } from '../pets/petmode-dela.js';
import { pmKopIn } from '../pets/petmode-lager.js';
import { gavoText } from '../pets/petmode-extra.js';
import { djurAdopterat } from '../core/matning.js';   // 📊 djur_adopterat (apprapporten p1)
import { hjTryck, hjPlus, skyltYta, skyltTryck, ritaSkylt } from '../pets/petmode-butik.js';
import { utanKop, sarskildaYta, sarskildaTryck, ritaSarskilda } from '../pets/kopdjur.js';   // 🐴 engångsköpta djur: inte i burarna, en tyst skylt i Djurhörnan (s8)   // 🛍️ ❤️-saldot och skylten för Djurvännens paket (p4/p6)

const FH = 216, GOLV = 126, GANG = 186;          // väggens nederkant, och raden figuren går på
const HYLLOR = [46, 74, 102];                    // hyllplanens y (sakernas fot)
const ENTRE_W = 170, BUR_W = 54;
const OVRE = ['hamster', 'marsvin', 'kanin', 'igelkott', 'iller', 'ekorre', 'undulat', 'papegoja', 'anka', 'fisk', 'skoldpadda', 'groda', 'salamander', 'axolotl', 'kameleont', 'orm'];
const NEDRE = ['katt', 'hund', 'rav', 'varg', 'surikat', 'tvattbjorn', 'minipanda', 'koala', 'sengangare', 'minigris', 'capybara', 'alpacka', 'miniren', 'utter', 'baver', 'pingvin'];
const NAMN = ['Nöt', 'Sigge', 'Bella', 'Molly', 'Charlie', 'Luna', 'Ludde', 'Maja', 'Sixten', 'Doris', 'Tusse', 'Pricken', 'Pyret', 'Olle', 'Stina', 'Morris'];
const BRUK_TEXT = () => ({
  sova: $t('Att sova på'), leka: $t('Att leka med'), ata: $t('Mat och godis'), dricka: $t('Att dricka ur'), klattra: $t('Att klättra och sitta på'),
  springa: $t('Att springa i'), gomma: $t('Att krypa in i'), hoppa: $t('Att hoppa på'), bada: $t('Att bada i'), kar: $t('Ett hem att bo i'), pynt: $t('Pynt'), aka: $t('Att åka med'),
});

// ---------------------------------------------------------------- planritningen (byggs en gång)
let PLAN = null;
function byggPlan() {
  const delar = [];
  let x = 0;
  delar.push({ id: 'entre', namn: $t('Djuraffären'), c: 0xc9323a, x0: x, w: ENTRE_W, platser: [], burar: [] }); x += ENTRE_W;
  // djurhörnan: två rader burar
  const dj = { id: 'djur', namn: $t('Djurhörnan'), c: 0xe85a8a, x0: x, w: 30 + OVRE.length * BUR_W + 30, platser: [], burar: [] };
  OVRE.forEach((sp, i) => { if (SPECIES[sp]) dj.burar.push({ sp, x: x + 30 + i * BUR_W + BUR_W / 2, y: 80, rad: 0 }); });
  NEDRE.forEach((sp, i) => { if (SPECIES[sp]) dj.burar.push({ sp, x: x + 30 + i * BUR_W + BUR_W / 2, y: 124, rad: 1 }); });
  delar.push(dj); x += dj.w;
  for (const avd of AVDELNINGAR) {
    const alla = sakerI(avd.id);
    const hylla = alla.filter((s) => s.h <= 24 && s.w <= 40 && !s.kar), golv = alla.filter((s) => !hylla.includes(s));
    const bredd = (s) => Math.max(s.w + 8, 22);
    const mal = Math.max(150, Math.ceil(hylla.reduce((n, s) => n + bredd(s), 0) / 3) + 16);
    const d = { id: avd.id, namn: avd.namn, c: avd.c, ikon: avd.ikon, x0: x, platser: [], burar: [] };
    let rad = 0, hx = 0, hw = 0;
    for (const s of hylla) {
      if (hx + bredd(s) > mal && rad < 2) { rad++; hx = 0; }
      d.platser.push({ id: s.id, x: x + 26 + hx + bredd(s) / 2, y: HYLLOR[rad], hylla: true }); hx += bredd(s); hw = Math.max(hw, hx);
    }
    d.hyllaX = x + 20; d.hyllaW = hw + 12;
    let gx = d.hyllaX + d.hyllaW + 18;
    d.golvX = gx - 8;
    for (const s of golv) { d.platser.push({ id: s.id, x: gx + s.w / 2, y: GOLV + 2, hylla: false }); gx += s.w + 12; }
    d.golvW = gx - d.golvX; d.w = gx + 14 - x;
    delar.push(d); x += d.w;
  }
  PLAN = { delar, W: x, bg: [], fram: [], golv: [] };
  // detaljerna (Carl 2026-12-02: "lite mer detaljer i djuraffären … planscher, växter, flera kunder som går runt"):
  // krukor och kartonger närmast kameran, och bord, säckar, korgar och skyltställ på golvet mellan hyllorna och gången
  const FRAM = ['vaxt_palm', 'kartong', 'vaxt_fikus', 'bambukruka', 'vaxt_blomma', 'kaktus', 'kartong', 'vaxt_palm'];
  for (let fx = 236, n = 0; fx < x - 40; fx += 150 + Math.floor(hash(n, 5, 2) * 90), n++) PLAN.fram.push({ id: FRAM[Math.floor(hash(n, 8, 3) * FRAM.length)], x: fx });
  for (let gx = 196, n = 0; gx < x - 50; gx += 78 + Math.floor(hash(n, 6, 4) * 46), n++) { const typ = Math.floor(hash(n, 2, 9) * 6); PLAN.golv.push({ typ, x: gx, y: typ === 3 || typ === 4 ? 165 : 157 + Math.floor(hash(n, 3, 1) * 8), n }); }   // (höga saker står längst fram så att de inte skymmer prislapparna)
  return PLAN;
}

// ---------------------------------------------------------------- bakgrunden (målas i bitar om 1024 px)
const rc = (ctx, x, y, w, h, c) => { ctx.fillStyle = typeof c === 'number' ? css(c) : c; ctx.fillRect(x, y, w, h); };
function prislapp(ctx, x, y, pris) {
  const t = String(pris), w = textW(SMALL, t) + 11;
  rc(ctx, Math.round(x - w / 2), y, w, 7, '#fffdf4'); rc(ctx, Math.round(x - w / 2), y + 6, w, 1, '#c8c0a8');
  hjarta(ctx, Math.round(x - w / 2) + 1, y + 1, '#e8436a');
  ctxText(ctx, SMALL, t, Math.round(x - w / 2) + 9, y + 1, '#2a2530');
}
function malaAllt(ctx) {
  const P = PLAN;
  // taklamporna (skärm med ljus underkant; ljuset på väggen och blänket i golvet målas i malaBas)
  for (let x = 48; x < P.W; x += 96) {
    rc(ctx, x, 10, 1, 5, 0x2a2530); rc(ctx, x - 1, 10, 1, 5, 0x4a4450);
    rc(ctx, x - 7, 15, 14, 1, 0xfffaf0); rc(ctx, x - 7, 16, 14, 1, 0xe2d8c4); rc(ctx, x - 7, 17, 14, 1, 0xc6bca8); rc(ctx, x - 7, 15, 1, 3, 0xf2eada); rc(ctx, x + 6, 15, 1, 3, 0x9e9282);
    rc(ctx, x - 5, 18, 10, 1, 0xfff0a0); rc(ctx, x - 3, 19, 6, 1, 0xffe08a);
  }
  for (const d of P.delar) {
    const mitt = d.x0 + d.w / 2;
    // skylten som hänger från taket
    const t = d.namn.toUpperCase(), tw = textW(BIG, t), sw = tw + 16, sx = Math.round(mitt - sw / 2);
    rc(ctx, sx + 6, 10, 1, 6, 0x8a8490); rc(ctx, sx + sw - 7, 10, 1, 6, 0x8a8490);
    rc(ctx, sx, 16, sw, 15, d.c); rc(ctx, sx, 16, sw, 1, mix(d.c, 0xffffff, 0.45)); rc(ctx, sx, 30, sw, 1, mul(d.c, 0.65)); rc(ctx, sx - 1, 17, 1, 13, mul(d.c, 0.65)); rc(ctx, sx + sw, 17, 1, 13, mul(d.c, 0.65));
    ctxText(ctx, BIG, t, sx + 8, 20, '#fffdf4');
    if (d.id === 'entre') malaEntre(ctx, d);
    else if (d.id === 'djur') malaBurar(ctx, d);
    else malaAvdelning(ctx, d);
    // krukan vid skiljeväggen mellan avdelningarna (pelaren målas i malaBas)
    if (d.x0 > 0) { ctx.drawImage(sakBild(['vaxt_palm', 'vaxt_fikus', 'bambu', 'vaxt_blomma'][Math.floor(hash(d.x0, 3) * 4)]), d.x0 - 8, GOLV + 14 - 28); }
  }
  malaDetaljer(ctx);
}
// ---- detaljerna
const AVD_DJUR = { mys: ['katt', 'kanin', 'hund', 'hamster'], lek: ['hund', 'kanin', 'katt', 'minigris'], alla: ['kanin', 'hund', 'katt', 'hamster'], hund: ['hund', 'rav', 'varg'], katt: ['katt'], sma: ['hamster', 'marsvin', 'kanin', 'igelkott', 'iller'], fagel: ['undulat', 'papegoja', 'anka'], akvarium: ['fisk'], terrarium: ['skoldpadda', 'groda', 'axolotl', 'kameleont', 'salamander'], gard: ['alpacka', 'minigris', 'capybara', 'koala', 'sengangare', 'pingvin', 'utter'] };
const PL_FARG = [0xffd98a, 0xbfe3f5, 0xf8c4d4, 0xc9ecc0, 0xe2d0f5, 0xffe9b8];
// plansch på väggen: ett djur, och ibland en röd remsa med text
function plansch(ctx, mx, y, sp, txt, n) {
  const Sp = utanKop(SPECIES[sp]), tw = txt ? textW(SMALL, txt) : 0, w = Math.max(28, tw + 6), h = txt ? 35 : 26, x = Math.round(mx - w / 2);
  const bg = Sp?.vatten ? 0x8fd0f2 : PL_FARG[n % PL_FARG.length];
  rc(ctx, x + 1, y + 2, w + 1, h + 1, 'rgba(60,40,30,.22)');
  rc(ctx, x - 1, y - 1, w + 2, h + 2, 0x5a4a3a); rc(ctx, x, y, w, h, bg); rc(ctx, x, y, w, 1, mix(bg, 0xffffff, 0.6));
  if (Sp?.vatten) { rc(ctx, x, y + 21, w, 5, 0xe2c98c); rc(ctx, x + 4, y + 14, 1, 7, 0x4aa35a); rc(ctx, x + w - 6, y + 16, 1, 5, 0x4aa35a); rc(ctx, x + 6, y + 5, 2, 2, 'rgba(255,255,255,.7)'); rc(ctx, x + 9, y + 9, 1, 1, 'rgba(255,255,255,.7)'); }
  else { rc(ctx, x, y + 19, w, 7, mix(bg, 0x6fae5a, 0.6)); rc(ctx, x + w - 8, y + 3, 4, 4, 0xfff3b0); rc(ctx, x + 3, y + 5, 5, 2, 'rgba(255,255,255,.75)'); }
  if (Sp) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, 26); ctx.clip();
    drawPet(ctx, Math.round(mx), y + (Sp.vatten ? 17 : 24), { id: 'pl-' + sp + n, species: sp, breed: Sp.breeds[n % Sp.breeds.length].id, stage: n % 2 ? 'ung' : 'vuxen', sex: 'hona' }, Sp.vatten ? 'walk' : n % 3 ? 'sit' : 'happy', 0, n % 2 ? 'left' : 'right');
    ctx.restore();
  }
  if (txt) { rc(ctx, x, y + 26, w, 9, 0xd8433c); rc(ctx, x, y + 26, w, 1, 0xa82a28); ctxText(ctx, SMALL, txt, Math.round(mx - tw / 2), y + 28, '#fffdf4'); }
  rc(ctx, Math.round(mx) - 1, y - 3, 2, 2, 0x8a8490);
}
// ampel i taket med hängande rankor
function hangvaxt(ctx, x, n) {
  const G = [0x4aa35a, 0x3a8a4a, 0x6cc070];
  rc(ctx, x, 12, 1, 6, 0x8a8490); rc(ctx, x - 3, 14, 1, 4, 0x8a8490); rc(ctx, x + 3, 14, 1, 4, 0x8a8490);
  rc(ctx, x - 4, 18, 9, 2, 0xd8843c); rc(ctx, x - 3, 20, 7, 4, 0xb05a2c); rc(ctx, x - 3, 20, 7, 1, 0x8c4420);
  for (let i = -5; i <= 5; i++) {
    const c = G[(i + 5 + n) % 3], l = 2 + Math.floor(hash(x, i + 9, n) * 10);
    rc(ctx, x + i, 16 - (Math.abs(i) < 4 ? 1 + ((i + n) & 1) : 0), 1, 3, c);
    if (Math.abs(i) > 3 || hash(i + 7, x, 2) > 0.45) for (let k = 0; k < l; k++) rc(ctx, x + i + (k > 4 && (k & 2) ? Math.sign(i || 1) : 0), 19 + k, 1, 1, k % 3 ? c : mul(c, 0.78));
    if (hash(i + 3, x, 5) > 0.8) rc(ctx, x + i, 18 + l, 1, 1, n % 2 ? 0xff8ab0 : 0xffe070);
  }
}
function sack(ctx, x, y, c) {
  rc(ctx, x - 7, y - 10, 14, 10, 0x4a3a30); rc(ctx, x - 6, y - 9, 12, 8, c); rc(ctx, x - 6, y - 9, 12, 1, mix(c, 0xffffff, 0.45)); rc(ctx, x - 6, y - 2, 12, 1, mul(c, 0.72)); rc(ctx, x - 6, y - 8, 1, 6, mix(c, 0xffffff, 0.25)); rc(ctx, x + 5, y - 8, 1, 6, mul(c, 0.82)); rc(ctx, x - 6, y - 3, 12, 1, mul(c, 0.86));
  rc(ctx, x - 2, y - 7, 4, 3, '#fffdf4'); rc(ctx, x - 3, y - 8, 1, 1, '#fffdf4'); rc(ctx, x + 2, y - 8, 1, 1, '#fffdf4'); rc(ctx, x - 1, y - 9, 2, 1, '#fffdf4');
}
const skugga = (ctx, x, y, w) => markskugga(ctx, x, y, w / 2, 2.5, 0.3);
function malaGolvsak(ctx, g, d) {
  const { x, y, n } = g, c = d.c;
  if (g.typ === 0 || g.typ === 5) {            // bord med varor ur avdelningen (eller blandat i djurhörnan)
    const sma = (d.platser.length ? d.platser.map((p) => p.id) : ['boll_rod', 'gose_kanin', 'boll_bla', 'gose_nalle', 'boll_stjarna']).filter((id) => SAKER[id].w <= 13 && SAKER[id].h <= 13 && !SAKER[id].vagg);
    skugga(ctx, x, y, 40);
    rc(ctx, x - 17, y - 9, 2, 9, 0x6a4426); rc(ctx, x + 15, y - 9, 2, 9, 0x6a4426);
    rc(ctx, x - 19, y - 13, 38, 4, 0x4a3a30); rc(ctx, x - 18, y - 12, 36, 2, 0xe8cfa0); rc(ctx, x - 18, y - 9, 36, 6, mix(0xfffdf4, c, 0.55)); rc(ctx, x - 18, y - 4, 36, 1, mul(c, 0.7));
    for (let i = -16; i < 18; i += 4) rc(ctx, x + i, y - 3, 2, 1, mix(0xfffdf4, c, 0.55));
    if (sma.length) for (let i = 0; i < 3; i++) drawSakHel(ctx, sma[Math.floor(hash(n, i, 7) * sma.length)], x - 12 + i * 12, y - 12, 0);
  } else if (g.typ === 1) {                    // fodersäckar i en trave
    const F = [0xd8433c, 0x3a7bd5, 0x46a35a, 0xe8a030, 0x9a5ac8];
    skugga(ctx, x, y, 34);
    sack(ctx, x - 8, y, F[n % 5]); sack(ctx, x + 7, y, F[(n + 1) % 5]); sack(ctx, x, y - 9, F[(n + 2) % 5]);
  } else if (g.typ === 2) {                    // korgar och hinkar
    const K = ['appelkorg', 'morotskorg', 'fiskhink', 'kartong'];
    skugga(ctx, x, y, 34);
    drawSakHel(ctx, K[n % 4], x - 8, y, 0); drawSakHel(ctx, K[(n + 1) % 4], x + 9, y + 1, 0);
  } else if (g.typ === 3) {                    // kruka
    skugga(ctx, x, y, 16); drawSakHel(ctx, ['vaxt_fikus', 'vaxt_blomma', 'kaktus', 'vaxt_palm', 'kattgras'][n % 5], x, y, 0);
  } else {                                     // skyltställ
    const txt = [$t('REA'), $t('NYHET!'), $t('NYTT')][n % 3], tw = textW(SMALL, txt), w = tw + 8;
    skugga(ctx, x, y, 14);
    rc(ctx, x - 1, y - 12, 2, 12, 0x5a5460); rc(ctx, x - 5, y - 1, 10, 1, 0x5a5460);
    rc(ctx, x - (w >> 1) - 1, y - 25, w + 2, 13, 0x4a3a30); rc(ctx, x - (w >> 1), y - 24, w, 11, n % 2 ? 0xffd23f : 0xd8433c); rc(ctx, x - (w >> 1), y - 24, w, 1, 'rgba(255,255,255,.5)');
    ctxText(ctx, SMALL, txt, x - (w >> 1) + 4, y - 21, n % 2 ? '#2a2530' : '#fffdf4');
  }
}
function malaDetaljer(ctx) {
  const P = PLAN;
  // skyltarnas platser (ampeln får inte hänga i en skylt)
  const skyltar = P.delar.map((d) => { const sw = textW(BIG, d.namn.toUpperCase()) + 16; return [d.x0 + d.w / 2 - sw / 2 - 12, d.x0 + d.w / 2 + sw / 2 + 12]; });
  for (let x = 96, n = 0; x < P.W - 20; x += 96, n++) if (!skyltar.some(([a, b]) => x > a && x < b)) hangvaxt(ctx, x, n);
  for (const d of P.delar) {
    if (d.id === 'entre') continue;
    if (d.id === 'djur') {
      // vimplar ovanför burarna och små tavlor mellan dem
      for (let x = d.x0 + 30, n = 0; x + 42 < d.x0 + d.w - 20; x += 76, n++) if (!skyltar.some(([a, b]) => x + 42 > a && x < b)) ctx.drawImage(sakBild('girlang'), x, 36);
      continue;
    }
    // planscher ovanför golvytan
    const djur = (AVD_DJUR[d.id] || ['katt']).filter((sp) => SPECIES[sp]), T = [$t('NYHET!'), null, $t('REA'), null, $t('NYTT'), null];
    for (let x = d.golvX + (d.golvW > 60 ? 76 : 20), n = 0; x < d.golvX + d.golvW - 14; x += 64, n++) {
      const k = Math.floor(hash(d.x0, n, 6) * 6);
      if (n % 3 === 2) ctx.drawImage(sakBild(['tavla_tass', 'tavla_ang', 'tavla_ben', 'tavla_fisk'][k % 4]), x - 9, 44);
      else plansch(ctx, x, 38, djur[(n + k) % djur.length], T[k], n + k);
    }
  }
  for (const g of P.golv) malaGolvsak(ctx, g, P.delar.find((d) => g.x >= d.x0 && g.x < d.x0 + d.w) || P.delar[0]);
}
function malaEntre(ctx, d) {
  const x = d.x0;
  // glasdörrarna ut (hem) och skyltfönstret
  // (karmen, glaset och utsikten målas i malaBas) – handtagen
  for (const hx of [x + 31, x + 37]) { rc(ctx, hx, 84, 2, 8, 0xd8b030); rc(ctx, hx, 84, 1, 8, 0xf4d458); rc(ctx, hx + 1, 91, 1, 1, 0x7a5a10); }
  { const ht = $t('HEM'), hw = Math.max(26, textW(SMALL, ht) + 6); rc(ctx, x + 35 - (hw >> 1), 36, hw, 8, 0x46a35a); ctxText(ctx, SMALL, ht, x + 35 - textW(SMALL, ht) / 2 | 0, 38, '#fffdf4'); }
  { const ot = $t('ÖPPET'), ow = textW(SMALL, ot) + 6, ox = x + 35 - (ow >> 1); rc(ctx, x + 34, 62, 1, 6, 0x8a8490); rc(ctx, ox - 1, 67, ow + 2, 10, 0x4a3a30); rc(ctx, ox, 68, ow, 8, 0xfffdf4); ctxText(ctx, SMALL, ot, ox + 3, 69, '#46a35a'); }
  ctx.drawImage(sakBild('klocka'), x + 63, 44);
  for (let i = 0; i < 4; i++) { const ky = GOLV + 12 - i * 4; rc(ctx, x + 62, ky - 5, 16, 5, 0x4a3a30); rc(ctx, x + 63, ky - 4, 14, 3, i % 2 ? 0xd8433c : 0xe85a52); rc(ctx, x + 63, ky - 4, 14, 1, 0xff8a80); }
  rc(ctx, x + 66, GOLV - 9, 1, 5, 0x5a5460); rc(ctx, x + 73, GOLV - 9, 1, 5, 0x5a5460); rc(ctx, x + 66, GOLV - 10, 8, 1, 0x5a5460);
  // kassadisken
  ctx.drawImage(diskBild(), x + 84, 86);
  ctx.drawImage(sakBild('godisburk'), x + 88, 87); ctx.drawImage(sakBild('gose_nalle'), x + 102, 88);
  // tavlan bakom kassan
  const r1 = $t('ALLT KOSTAR HJÄRTAN'), r2 = $t('GOSA MED DITT DJUR');
  const tw = Math.max(78, textW(SMALL, r1) + 8, textW(SMALL, r2) + 8), tx = x + 119 - (tw >> 1);   // (tavlan växer med texten på andra språk)
  rc(ctx, tx - 2, 38, tw + 4, 38, 0x5a3820); rc(ctx, tx - 1, 39, tw + 2, 1, 0xd8a470); rc(ctx, tx - 1, 39, 1, 35, 0xb9824e); rc(ctx, tx, 40, tw, 34, 0x2f4a3a); rc(ctx, tx, 40, tw, 1, 0x1e3428); rc(ctx, tx, 41, 1, 33, 0x1e3428); rc(ctx, tx + 6, 70, 8, 1, 0xe2ddd0); rc(ctx, tx + tw - 12, 70, 5, 1, 0xd8e8f0); rc(ctx, tx + 2, 76, tw + 2, 1, 'rgba(60,40,30,.25)');
  ctxText(ctx, SMALL, r1, x + 119 - textW(SMALL, r1) / 2 | 0, 46, '#fffdf4'); ctxText(ctx, SMALL, r2, x + 119 - textW(SMALL, r2) / 2 | 0, 56, '#ffd98a');
  hjarta(ctx, x + 109, 64, '#ff7a9a'); hjarta(ctx, x + 119, 64, '#ff7a9a'); hjarta(ctx, x + 129, 64, '#ff7a9a');
}
function malaBurar(ctx, d) {
  for (const b of d.burar) {
    const S = SPECIES[b.sp], x = b.x - BUR_W / 2 + 2, w = BUR_W - 4, topp = b.y - 30, hem = S.hem;
    const bak = S.vatten ? 0x6fc0ee : hem === 'terrarium' ? 0xe8d8a8 : hem === 'fagelbur' ? 0xd8eef8 : b.rad ? 0xf0e0c0 : 0xf4e8d0;
    rc(ctx, x - 1, topp - 1, w + 2, 33, 0x5a4a3a); rc(ctx, x, topp, w, 31, bak);
    if (S.vatten) { rc(ctx, x, b.y - 2, w, 3, 0xe2c98c); rc(ctx, x + 5, b.y - 10, 2, 8, 0x4aa35a); rc(ctx, x + w - 8, b.y - 8, 2, 6, 0x4aa35a); }
    else { rc(ctx, x, b.y - 2, w, 3, hem === 'terrarium' ? 0xd8b078 : 0xe0c060); for (let i = 2; i < w - 2; i += 3) rc(ctx, x + i, b.y - 2 + (i % 2), 1, 1, 0xc0a040); }
    const t = S.namn.toUpperCase(), tw = textW(SMALL, t);
    rc(ctx, Math.round(b.x - tw / 2) - 2, b.y + 3, tw + 4, 7, '#fffdf4'); ctxText(ctx, SMALL, t, Math.round(b.x - tw / 2), b.y + 4, '#2a2530');
  }
}
function malaAvdelning(ctx, d) {
  // hyllstället
  // (hyllstället med hålplattan och podiet målas i malaBas) – vimplar och prislappar
  if (d.golvW > 60) ctx.drawImage(sakBild('girlang'), d.golvX + 8, 32);
  for (const p of d.platser) prislapp(ctx, p.x, p.hylla ? p.y + 1 : GOLV + 8, SAKER[p.id].pris);
}
// ---- grunden, pixel för pixel (omritad 2026-12-21 i Landets och Söderkyrkans stil): taket, väggen med panelskarvar,
// bröstpanelen och golvlisten, golvets plattor med fogar, fasad kant och blänk, tassavtryck, gångmattan med bård,
// skarvar och skugga, hyllställen med hålplatta, podierna, pelarna mellan avdelningarna, glasdörrarna och dörrmattan
const TAK = [0x2a2430, 0x3a3440, 0x4a4452, 0x5a5462, 0x6e6878];
const PLA = [0xb8aa90, 0xcfc2a8, 0xe0d4bc, 0xece2cc, 0xf8f0e0];   // ljusa plattor
const PLB = [0xa89880, 0xbfb096, 0xd2c4aa, 0xe2d6be, 0xeee6d4];   // mörkare plattor
const TRA = [0x5a3820, 0x7a4c2a, 0x9a6638, 0xb9824e, 0xd8a470];
const HAL = [0xa88a60, 0xc0a478, 0xd8bc90, 0xe8d0a8, 0xf4e2c0];   // hålplattan
const VIT = [0x9e9282, 0xc6bca8, 0xe2d8c4, 0xf2eada, 0xfffaf0];
const BANK = [0xb8a888, 0xd0c2a4, 0xe8d8b8, 0xf4e8cc, 0xfffaf0];
const MET = [0x2e2a34, 0x443e4c, 0x5a5464, 0x7a7486, 0xa09aac];
const HIMMEL = [0x6a9ad8, 0x88b4e6, 0xa8ccf0, 0xc8e2f8, 0xe4f2fc];
const HACK = [0x2a5a24, 0x3a7a2e, 0x4e963a, 0x6ab44c, 0x8ecc66];
const GATA = [0x7a7468, 0x96907e, 0xb2ac98, 0xcac4b0, 0xe0dac6];
const KOKOS = [0x6a3e1e, 0x8a5a30, 0xb07a48, 0xc89a62, 0xe0ba84];
const DISP = [0x2e5a3c, 0x4a8a5a, 0x6ab87a, 0x9ae8a8, 0xd0f8d8];
const RAMPER = new Map();
const rampAv = (k, c) => { let r = RAMPER.get(k); if (!r) RAMPER.set(k, (r = ramp(c))); return r; };
function malaBas(P, a, b) {
  const PL = PLAN, G0 = 170, G1 = 193;
  for (const d of PL.delar) {
    const x0 = Math.max(a, d.x0), x1 = Math.min(b, d.x0 + d.w) - 1; if (x0 > x1) continue;
    const vb = mix(0xf2e8d6, d.c, 0.13), V = rampAv('v' + d.id, vb), BR = rampAv('b' + d.id, mix(vb, d.c, 0.25)), LI = rampAv('l' + d.id, mul(d.c, 0.85)), GM = rampAv('g' + d.id, mix(0xd8c8b0, d.c, 0.35));
    // taket med takbjälkar
    fyll(P, x0, 0, x1, 11, (x, y) => (y === 9 ? TAK[4] : y === 10 ? TAK[2] : y === 11 ? TAK[0] : x % 48 === 0 ? TAK[0] : x % 48 === 1 ? TAK[3] : TAK[y < 3 ? 1 : 2]));
    // väggen: paneler om 12 med skarv (mörk) och kant mot ljuset (ljus), mörkare närmast taket
    fyll(P, x0, 12, x1, GOLV - 15, (x, y) => {
      if (y === 12) return V[0]; if (y === 13) return V[1];
      const k = (x - d.x0) % 12;
      return k === 0 ? V[1] : k === 1 ? V[3] : y < 24 ? ton(V, 0.5 - (24 - y) * 0.022, x, y) : V[2];
    });
    // bröstpanelen och golvlisten
    fyll(P, x0, GOLV - 14, x1, GOLV - 1, (x, y) => {
      const r = y - GOLV + 14, k = (x - d.x0) % 20;
      if (r === 0) return BR[4]; if (r === 1) return BR[3]; if (r === 2) return BR[0];
      if (r >= 11) return r === 11 ? LI[4] : r === 12 ? LI[2] : LI[0];
      return k === 0 ? BR[1] : k === 1 ? BR[3] : r === 3 ? BR[1] : BR[2];
    });
    // golvet: plattor om 16 med fog, fasad kant (ljus uppe/vänster, mörk nere/höger) och ett blänk – och gångmattan
    fyll(P, x0, GOLV, x1, FH - 1, (x, y) => {
      if (y >= G0 && y <= G1) {
        const r = y - G0;
        if (r === 0 || r === 23 || (d.x0 > 0 && x === d.x0)) return GM[0];
        if (r === 1) return GM[4]; if (r === 2 || r === 21) return GM[3]; if (r === 3 || r === 20 || r === 22) return GM[1];
        if (d.x0 > 0 && x === d.x0 + 1) return GM[3];
        return ((x - y) % 8 + 8) % 8 === 0 ? GM[1] : GM[2];
      }
      const lx = x & 15, ly = (y - GOLV) & 15, T = (((x >> 4) + ((y - GOLV) >> 4)) & 1) ? PLB : PLA, bas = T === PLA ? 3 : 2;
      if (lx === 0 || ly === 0) return T[0];
      if (lx === 1 || ly === 1) return T[bas + 1];
      if (lx === 15 || ly === 15) return T[bas - 1];
      const g = lx + ly; if ((g === 7 || g === 8) && lx < 9 && lx > 2) return T[bas + 1];
      return T[bas];
    });
    // mattans tassar
    for (let x = d.x0 + 8; x < d.x0 + d.w - 8; x += 26) {
      if (x < a - 8 || x > b + 8) continue;
      for (const [dx, dy, w, h] of [[0, 181, 3, 2], [-2, 178, 2, 2], [1, 177, 2, 2], [4, 178, 2, 2]]) { P.rect(x + dx, dy, w, h, GM[4]); P.hl(x + dx + 1, dy + h, w, GM[1]); }
    }
    // hyllstället: stolpar, krön, hålplatta, hyllplan med skugga under och sockel
    if (d.hyllaX) {
      const hx = d.hyllaX, hw = d.hyllaW, H = new Set(HYLLOR.flatMap((y) => [y, y + 1, y + 2]));
      fyll(P, Math.max(x0, hx - 4), 32, Math.min(x1, hx + hw + 3), 107, (x, y) => {
        if (H.has(y)) { const r = HYLLOR.reduce((n, h) => (y >= h ? y - h : n), 0); return x === hx + hw + 3 ? TRA[0] : x === hx - 4 ? TRA[3] : TRA[[4, 3, 1][r]]; }
        if (x === hx - 4 || x === hx + hw + 3) return null;
        if (x === hx - 3) return TRA[1]; if (x === hx - 2) return TRA[4]; if (x === hx - 1) return TRA[3];
        if (x === hx + hw) return TRA[2]; if (x === hx + hw + 1) return TRA[1]; if (x === hx + hw + 2) return TRA[0];
        if (y === 32) return TRA[1]; if (y === 33) return TRA[4]; if (y === 34) return TRA[2];
        if (y >= 105) return y === 105 ? TRA[2] : y === 107 ? TRA[0] : TRA[1];
        const skugga = y <= 36 || HYLLOR.some((h) => y >= h + 3 && y <= h + 4);
        const lx = (x - hx) % 6, ly = (y - 35) % 6;
        if (lx === 3 && ly === 3) return HAL[0];
        if (lx === 4 && ly === 4) return HAL[skugga ? 3 : 4];
        return HAL[skugga ? 1 : 2];
      });
      for (let y = 33; y <= 107; y++) { morka(P, hx + hw + 4, y, 0.8); morka(P, hx + hw + 5, y, 0.9); }
    }
    // podiet med markskuggor under sakerna
    if (d.golvX != null && d.golvW > 0) {
      const gx0 = d.golvX, gx1 = d.golvX + d.golvW - 1, PO = rampAv('p' + d.id, mix(0xfffdf4, d.c, 0.25)), FR = rampAv('f' + d.id, mul(d.c, 0.7));
      fyll(P, Math.max(x0, gx0), GOLV - 1, Math.min(x1, gx1), GOLV + 6, (x, y) => {
        const r = y - GOLV + 1;
        if (r === 0) return PO[4]; if (r === 6) return FR[x === gx0 ? 3 : 2]; if (r === 7) return FR[0];
        return x === gx0 ? PO[4] : x === gx1 ? PO[1] : PO[2];
      });
      for (let x = gx0 + 1; x <= gx1 + 2; x++) { morka(P, x, GOLV + 7, 0.72); morka(P, x, GOLV + 8, 0.86); }
      for (let y = GOLV; y <= GOLV + 6; y++) morka(P, gx1 + 1, y, 0.8);
      for (const q of d.platser) if (!q.hylla && q.x > a - 60 && q.x < b + 60) skuggaPix(P, q.x + 1, GOLV + 2, SAKER[q.id].w / 2 + 1, 2, 0.8);
    }
  }
  // pelarna mellan avdelningarna (vita, ljus från vänster, skugga på väggen till höger)
  for (const d of PL.delar) {
    if (!(d.x0 > 0) || d.x0 < a - 6 || d.x0 > b + 6) continue;
    const X = d.x0;
    fyll(P, X - 3, 12, X + 2, GOLV - 1, (x, y) => {
      const kapit = y <= 15 || y >= GOLV - 5;
      if (!kapit && (x === X - 3 || x === X + 2)) return null;
      if (y === 12 || y === GOLV - 5) return VIT[4]; if (y === 15 || y === GOLV - 1) return VIT[1];
      return VIT[[4, 4, 3, 2, 1, 0][x - X + 3]];
    });
    for (let y = 16; y < GOLV - 5; y++) { morka(P, X + 2, y, 0.78); morka(P, X + 3, y, 0.9); }
  }
  // ljuset från taklamporna: en kägla på väggen och ett blänk i golvet
  for (let lx = 48; lx < PL.W; lx += 96) {
    if (lx < a - 70 || lx > b + 70) continue;
    for (let y = 20; y < GOLV - 15; y++) { const hw = 6 + (y - 20) * 0.45; for (let x = Math.ceil(lx - hw); x <= lx + hw; x++) ljusa(P, x, y, (1 - Math.abs(x - lx) / hw) * (1.1 - (y - 20) / 80), 0xfff4c8, 0.1); }
    for (let y = GOLV + 12; y < GOLV + 36; y++) for (let x = lx - 18; x <= lx + 18; x++) { const t = Math.hypot((x - lx) / 18, (y - GOLV - 24) / 7); if (t < 1) ljusa(P, x, y, (1 - t) * 1.6, 0xffffff, 0.2); }
  }
  // skuggorna på golvet: väggen, mattans kant och kassadisken
  for (let x = a; x < b; x++) { morka(P, x, GOLV, 0.7); morka(P, x, GOLV + 1, 0.8); morka(P, x, GOLV + 2, 0.9); morka(P, x, G1 + 1, 0.72); morka(P, x, G1 + 2, 0.87); }
  for (let x = 85; x <= 156; x++) { morka(P, x, GOLV + 14, 0.68); morka(P, x, GOLV + 15, 0.8); morka(P, x, GOLV + 16, 0.92); }
  for (let y = 106; y < GOLV + 14; y++) morka(P, 154, y, 0.78);
  // tassavtryck över golvet: små spår som går åt höger, ovanför och nedanför gångmattan
  for (let k = 0, tx = 220; tx < PL.W - 40; k++, tx += 170 + Math.floor(hash(k, 1, 41) * 90)) {
    const y0 = hash(k, 2, 41) < 0.55 ? GOLV + 31 : 200, n = 5 + Math.floor(hash(k, 3, 41) * 5);
    for (let j = 0; j < n; j++) { const px = tx + j * 11; if (px >= a - 4 && px < b + 4) tass(P, px, y0 + (j & 1) * 5, 0.86); }
  }
  // entrén: glasdörrarna med utsikten (himmel, häck och trottoar) och dörrmattan
  if (a < ENTRE_W) {
    fyll(P, 12, 44, 57, GOLV - 1, (x, y) => {
      const glas = ((x >= 14 && x <= 33) || (x >= 36 && x <= 55)) && y >= 46;
      if (!glas) return x === 12 || y === 44 ? MET[1] : x === 57 || x === 35 ? MET[0] : x === 13 || y === 45 || x === 34 ? MET[4] : MET[2];
      let c;
      const hack = 96 + (((x * 7) % 5) < 2 ? 0 : 1) + (x % 9 === 0 ? -1 : 0);
      if (y >= GOLV - 8) c = flat(GATA, y === GOLV - 8 ? 1 : (x + (y >> 1)) % 12 === 0 ? 0.25 : 0.5);
      else if (y >= hack) c = flat(HACK, y === hack ? 1 : ((x * 3 + y * 5) % 7 === 0 ? 0.25 : 0.5) + (y > 112 ? -0.25 : 0));
      else c = ton(HIMMEL, 0.95 - (y - 46) / 50 * 0.6, x, y);
      if (((x - y + 300) % 23) < 2 && y < hack) c = mix(c, 0xffffff, 0.45);   // glasets blänk
      if (x === 14 || x === 36 || y === 46) c = mul(c, 0.82);                // (karmens skugga på glaset)
      return c;
    });
    fyll(P, 10, GOLV + 4, 59, GOLV + 13, (x, y) => {
      if (x === 10 || y === GOLV + 4) return KOKOS[1]; if (x === 59 || y === GOLV + 13) return KOKOS[0];
      if (x === 11 || x === 58 || y === GOLV + 5 || y === GOLV + 12) return KOKOS[1];
      return flat(KOKOS, ((x >> 1) + y) & 1 ? 0.75 : 0.5);
    });
    tass(P, 33, GOLV + 6, 0.7);
    for (let x = 11; x <= 60; x++) morka(P, x, GOLV + 14, 0.78);
  }
}
// kassadisken med kassaapparaten (en bild – ritas i bakgrunden och framför handlaren varje bildruta)
let DISK = null;
function diskBild() {
  if (DISK) return DISK;
  const P = new Pix(70, 54, 84, 86);
  // kassaapparaten
  fyll(P, 132, 88, 147, 96, (x, y) => (x === 132 || y === 88 ? MET[3] : x === 147 ? MET[0] : MET[1]));
  fyll(P, 134, 90, 145, 94, (x, y) => (y === 90 ? DISP[4] : y === 94 ? DISP[2] : (y === 92 && x >= 136 && x <= 141 && x !== 139) ? DISP[1] : DISP[3]));
  fyll(P, 130, 97, 149, 99, (x, y) => (y === 97 ? MET[4] : x === 149 || y === 99 ? MET[0] : y === 98 && x > 131 && x < 148 && x % 2 === 0 ? VIT[3] : MET[2]));
  // bänkskivan
  fyll(P, 84, 100, 153, 105, (x, y) => (x === 153 ? BANK[0] : [BANK[4], BANK[3], BANK[3], BANK[2], BANK[1], TRA[0]][y - 100]));
  // disken: ljus vänsterkant, skugga under skivan, fyra infällda speglar och sockeln
  fyll(P, 84, 106, 153, 139, (x, y) => {
    if (x === 153 || y === 139) return TRA[0];
    if (y <= 107) return TRA[1];
    if (y >= 134) return y === 134 ? TRA[1] : x === 84 ? TRA[3] : TRA[2];
    for (let i = 0; i < 4; i++) {
      const p0 = 90 + i * 17, p1 = p0 + 11;
      if (x >= p0 && x <= p1 && y >= 112 && y <= 131) return y === 112 || x === p0 ? TRA[1] : y === 131 || x === p1 ? TRA[4] : ((x * 5 + (y >> 2)) % 9 === 0 ? TRA[1] : TRA[2]);
    }
    if (x === 84) return TRA[4];
    return (x * 3 + (y >> 3)) % 13 === 0 ? TRA[2] : TRA[3];
  });
  DISK = P.flush();
  return DISK;
}
function bgBit(i) {
  let cv = PLAN.bg[i];
  if (!cv) {
    const a = i * 1024, b = Math.min(PLAN.W, a + 1024), P = new Pix(b - a, FH, a, 0);
    malaBas(P, a, b); cv = P.flush();
    const ctx = P.ctx; ctx.imageSmoothingEnabled = false; ctx.translate(-a, 0);
    malaAllt(ctx); PLAN.bg[i] = cv;
  }
  return cv;
}

// ---------------------------------------------------------------- scenen
export function makePetaffar(A, opts = {}) {
  const P = PLAN || byggPlan();
  const S = pmStore();
  const vw = () => A.W || 384;
  const look = (A.avatar?.look && Object.keys(A.avatar.look).length ? A.avatar.look : null) || loadAvatar()?.look || makeLook(() => 0.37);
  const jag = { x: opts.x ?? 96, y: GANG, dir: 'right', gar: false, mal: null, da: null, fart: 95 };
  let t = 0, cam = 0, hej = opts.forsta || !S.djur.length ? 7 : 0, puff = null;
  const snabb = !S.djur.length && taDjurStart();   // 🐾 man valde «Ett husdjur» i första rutan: visa djuren direkt
  // burarnas djur (en ras i taget, byts då och då) och avdelningarnas maskotar
  const burdjur = (b, n) => { const br = utanKop(SPECIES[b.sp]).breeds; return { id: 'bur-' + b.sp, species: b.sp, breed: br[n % br.length].id, stage: 'ung', sex: 'hona' }; };
  const maskot = [];
  const plats = (id) => { for (const d of P.delar) { const p = d.platser.find((q) => q.id === id); if (p) return p; } return null; };
  const lagg = (sak, species, breed, anim, o = {}) => { const p = plats(sak); if (p && SPECIES[species]) maskot.push({ pet: { id: 'mask-' + species, species, breed, stage: 'vuxen', sex: 'hane' }, p, anim, lyft: o.lyft ?? (sakAv(sak).topp || 0), dx: o.dx || 0, sim: o.sim }); };
  lagg('klostrad_stort', 'katt', 'rodkatt', 'sleep'); lagg('koja_rod', 'hund', 'corgi', 'sit', { lyft: 0, dx: 24 }); lagg('trampolin', 'kanin', 'vadur', 'jump', { lyft: 6 });
  lagg('lekstall', 'papegoja', 'ara', 'idle'); lagg('skjul', 'alpacka', 'vit', 'idle', { lyft: 0, dx: 28 }); lagg('eukalyptus', 'koala', 'gra', 'sit'); lagg('klattertrad', 'sengangare', 'brun', 'sit');
  lagg('akvarium_stort', 'fisk', 'clown', 'walk', { sim: 1 }); lagg('akvarium', 'fisk', 'guldfisk', 'walk', { sim: 1 }); lagg('terrarium_djungel', 'kameleont', 'gron', 'idle', { sim: 2 }); lagg('bur_stor', 'hamster', 'guld', 'run', { sim: 2 }); lagg('isflak', 'pingvin', 'kejsar', 'idle');
  // kunder som går runt (några med djur)
  const KUNDDJUR = ['hund', 'katt', 'minigris', 'kanin', 'rav', 'anka', 'hund', 'pingvin', 'katt', 'iller'].filter((sp) => SPECIES[sp]);
  const BUBBLA = ['❤', '🐾', '⭐', '🦴', '🐟', '❤', '💭', '🎾'];
  const ANTAL = Math.max(16, Math.round(P.W / 95));
  const kunder = Array.from({ length: ANTAL }, (_, i) => {
    let n = 0; const L = makeLook(() => hash(i, n++, 23));
    const sp = KUNDDJUR[i % KUNDDJUR.length], br = SPECIES[sp].breeds;
    return { L, x: 190 + ((i + hash(i, 1, 5)) / ANTAL) * (P.W - 260), y: 170 + (i * 7) % 23, mal: 0, vila: hash(i, 2, 8) * 4, dir: 'right', gar: false, fart: 18 + hash(i, 3, 9) * 16, bub: null,
      pet: i % 5 === 1 || i % 5 === 3 || i % 5 === 4 ? { id: 'kund' + i, species: sp, breed: br[Math.floor(hash(i, 9, 2) * br.length)].id, stage: i % 3 ? 'vuxen' : 'ung', sex: 'hona' } : null };
  });
  const nyttMal = (k) => { k.mal = Math.max(190, Math.min(P.W - 40, k.x + (Math.random() - 0.5) * 460)); };
  // en expedit till som fyller på hyllorna, och butikskatten som går där den vill
  const avd = P.delar.filter((d) => d.hyllaX);
  const expedit = { x: avd[0] ? avd[0].hyllaX + 30 : 400, y: 168, mal: null, vila: 2, dir: 'up', gar: false };
  const butikskatt = { pet: { id: 'butikskatt', species: 'katt', breed: SPECIES.katt?.breeds[0].id, stage: 'vuxen', sex: 'hona' }, x: 250, y: 202, mal: null, vila: 3, dir: 'right', anim: 'sit' };

  // ---- knapparna överst
  const rader = () => {
    const sf = A.view?.safe || { x0: 0, x1: vw(), y0: 0 };
    const y = (sf.y0 || 0) + 2;
    const chips = [{ id: 'djur', ikon: '🐾' }, ...AVDELNINGAR.map((a) => ({ id: a.id, ikon: a.ikon }))];
    const cw = 17, x0 = Math.round((sf.x0 + sf.x1) / 2 - chips.length * cw / 2);
    const yb = (sf.y1 || A.H || FH) - 18;   // avdelningsknapparna ligger nederst så att skyltarna i taket syns
    return { meny: { x: sf.x0 + 2, y, w: 18, h: 16 }, hem: { x: sf.x0 + 22, y, w: 18, h: 16 }, dela: { x: sf.x0 + 42, y, w: 18, h: 16 }, butik: A.butikFinns?.() ? { x: sf.x0 + 62, y, w: 18, h: 16 } : null, hj: { x: sf.x1 - 44, y, w: 42, h: 16 }, chips: chips.map((c, i) => ({ ...c, x: x0 + i * cw, y: yb, w: cw - 1, h: 16 })) };
  };
  const skylt = (R) => skyltYta(A, R.hj, S.djur.length, (R.butik || R.dela).x + R.dela.w + 4);   // (bara i appen, efter första djuret)
  const sarskilda = (R) => sarskildaYta(A, R.hj, delVid(jag.x).id === 'djur');                  // 🐴 skylten i Djurhörnan (bara i appen)
  const delVid = (x) => P.delar.find((d) => x >= d.x0 && x < d.x0 + d.w) || P.delar[0];
  const gaTill = (x, da = null, fart = 95) => { jag.mal = Math.max(14, Math.min(P.W - 14, x)); jag.da = da; jag.fart = fart; };
  let kopT = 0;
  const gaHem = () => { if (!S.djur.length) { toast($t('🐾 Välj ditt första djur i Djurhörnan först – det är gratis.')); return; } play('door'); pmSpara(); A.go('petmode'); };

  // 👫 någon delar ett djur med mig (en kod eller en väns inbjudan): det flyttar in → gå hem till det
  const flyttatIn = (ny) => { if (ny) { play('door'); A.go('petmode', { nytt: ny.id }); } };
  // ---- rutorna
  function oppnaSak(id) {
    const s = sakAv(id); if (!s) return;
    const har = PM.antalSaker(S, id), rad = S.hjartan >= s.pris;
    const passar = s.grupper.includes('A') ? (s.grupper.includes('V') ? $t('Alla djur') : $t('Alla djur utom fiskar'))
      : Object.keys(ART_GRUPP).filter((sp) => SPECIES[sp] && utanKop(SPECIES[sp]).breeds.length && [...ART_GRUPP[sp]].some((g) => s.grupper.includes(g))).map((sp) => SPECIES[sp].plural).join(', ');
    const dlg = openModal(esc(s.namn), `<div style="display:flex;gap:14px;align-items:center"><span data-ikon style="flex:0 0 auto;min-width:96px;text-align:center"></span>
      <div><p><b>${esc(s.ger ? $t('I paketet:') + ' ' + s.ger.map(([gid, n]) => n + ' × ' + sakAv(gid).namn).join(', ') : BRUK_TEXT()[s.bruk] || '')}</b></p>${s.id === 'rals' || s.ger ? `<p>${$t('Lägg rälsbitarna bredvid varandra hemma, så kopplar de ihop sig. Ställ ett lok på rälsen, så går tåget.')}</p>` : ''}<p>${$t('Passar:')} ${esc(passar)}</p>${s.i === 'V' ? `<p>${$t('Ställs i ett akvarium.')}</p>` : ''}
      <p>${$t('Pris:')} ❤ <b>${s.pris}</b> · ${$t('Du har:')} ❤ <b>${S.hjartan}</b></p>${har ? `<p>${$t`Du äger ${har} st.`}</p>` : ''}</div></div>`, [
      { label: rad ? $t`Köp för ❤ ${s.pris}` : $t`Du behöver ❤ ${s.pris - S.hjartan} till`, cls: 'btn-go', disabled: !rad, onClick: () => {
        if (!PM.kop(S, id, s.pris).ok) return;
        if (s.ger) { S.saker[id]--; if (!(S.saker[id] > 0)) delete S.saker[id]; for (const [gid, n] of s.ger) PM.ge(S, gid, n); }   // (ett paket: innehållet hamnar i lådan)
        play('buy'); pmSpara(); puff = { txt: '-' + s.pris, t: 0 }; toast($t`🧺 ${s.namn} ligger i din låda hemma.`, 'good'); oppnaSak(id);
        if (arLeksak(id)) djurdagGjort('leksak');   // 🐾 djurets dag: en ny leksak (apprapporten s2)
      } },
      { label: $t('Stäng'), onClick: closeModal },
    ]);
    const ik = sakIkon(id, 96); if (ik) dlg.querySelector('[data-ikon]')?.append(ik);
  }
  function oppnaArt(sp, vald = 0, namn = null, sex = 'hona') {
    const Sp = utanKop(SPECIES[sp]); if (!Sp) return;
    if (S.djur.length >= PM.PM_MAX) { toast($t`🐾 Du har redan ${PM.PM_MAX} djur – fler ryms inte hemma.`); return; }
    namn ??= NAMN[Math.floor(Math.random() * NAMN.length)];
    const ras = Sp.breeds[vald], pris = prisFor(sp, ras.id), rad = S.hjartan >= pris;
    const kort = Sp.breeds.map((b, i) => { const p = prisFor(sp, b.id); return `<button class="btn ${i === vald ? 'btn-gold' : ''}" data-ras="${i}" style="display:inline-flex;flex-direction:column;align-items:center;gap:2px;margin:3px;min-width:92px"><span data-bild="${i}"></span><span>${esc(b.namn)}</span><small>${p ? '❤ ' + p : $t('Gratis')}</small></button>`; }).join('');
    const dlg = openModal(`🐾 ${esc(Sp.plural)}`, `<div>${kort}</div>
      <p style="margin-top:8px">${esc(ras.beskr || '')}</p>
      <p><label>${$t('Namn:')} <input data-namn maxlength="12" value="${esc(namn)}" style="width:9em"></label>
      <button class="btn btn-small ${sex === 'hona' ? 'btn-go' : ''}" data-sex="hona">♀ ${$t('Hona')}</button> <button class="btn btn-small ${sex === 'hane' ? 'btn-go' : ''}" data-sex="hane">♂ ${$t('Hane')}</button></p>
      <p><small>${S.djur.length ? $t`Du har ❤ ${S.hjartan}. Hjärtan får du när du gosar, matar och leker med dina djur.` : $t('Ditt första djur är gratis. Personligheten märker du när ni lär känna varandra.')}</small></p>`, [
      { label: !rad ? $t`Du behöver ❤ ${pris - S.hjartan} till` : pris ? $t`Adoptera för ❤ ${pris}` : $t('Adoptera'), cls: 'btn-go', disabled: !rad, onClick: () => {
        const n = (dlg.querySelector('[data-namn]')?.value || '').trim().slice(0, 12) || namn;
        const r = pmAdoptera({ species: sp, breed: ras.id, sex, namn: n }); if (!r) return;
        djurStartAdopterad(sp);   // 📊 start_forsta_djur: sekunder från valet i första rutan
        djurAdopterat(sp, 'petaffar');
        play('fanfare'); hej = 0;
        const fick = r.fick.map((id) => sakAv(id)?.namn).filter(Boolean);
        openModal($t`🎉 ${esc(r.p.namn)} följer med dig hem!`, `<p>${$t`${esc(r.p.namn)} är en liten unge än och behöver mat, vatten, lek, sömn och massor av gos.`}</p>${fick.length ? `<p>${$t('Du får med dig:')} <b>${esc(fick.join(', '))}</b></p>` : ''}`, [
          { label: $t('🏠 Gå hem'), cls: 'btn-go', onClick: () => { closeModal(); play('door'); A.go('petmode', { nytt: r.p.id }); } },
          { label: $t('Handla lite först'), onClick: closeModal },
        ]);
      } },
      { label: $t('Stäng'), onClick: closeModal },
    ]);
    Sp.breeds.forEach((b, i) => {
      const cv = document.createElement('canvas'); cv.width = 132; cv.height = 108; cv.style.cssText = 'width:88px;height:72px;image-rendering:pixelated';
      const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.scale(3, 3);
      drawPet(x, 22, 32, { id: 'val-' + sp + b.id, species: sp, breed: b.id, stage: 'ung', sex }, 'idle', 0, 'right');
      dlg.querySelector(`[data-bild="${i}"]`)?.append(cv);
    });
    const nu = () => (dlg.querySelector('[data-namn]')?.value || namn);
    dlg.querySelectorAll('[data-ras]').forEach((el) => (el.onclick = () => { play('click'); oppnaArt(sp, +el.dataset.ras, nu(), sex); }));
    dlg.querySelectorAll('[data-sex]').forEach((el) => (el.onclick = () => { play('click'); oppnaArt(sp, vald, nu(), el.dataset.sex); }));
  }

  function tryck(x, y) {
    const R = rader();
    if (traff(R.meny, x, y)) { play('click'); pmSpara(); A.leavePetmode?.(); return; }
    if (traff(R.hem, x, y)) { gaHem(); return; }
    if (traff(R.butik, x, y)) { A.openButik?.({ bara: 'djur' }); return; }   // 🛍️ paketen som köps med riktiga pengar (bara i appen)
    if (traff(R.dela, x, y)) { play('click'); oppnaDela(A, null, flyttatIn); return; }
    if (traff(R.hj, x, y) && hjTryck(A, 'petaffar_hjartan')) return;   // ❤️-saldot → Butikens hjärtan
    if (skyltTryck(A, skylt(R), x, y)) return;                        // 🐾 skylten → Djurvännens paket
    if (sarskildaTryck(A, sarskilda(R), x, y)) return;                // 🐴 skylten → de särskilda djuren i Butiken
    for (const c of R.chips) if (traff(c, x, y)) { play('click'); const d = P.delar.find((q) => q.id === c.id); gaTill(d.x0 + Math.min(d.w / 2, 120), null, 520); return; }
    const wx = x + cam;
    if (wx < 64 && y < GOLV + 16 && y > 40) { gaTill(36, gaHem); return; }
    for (const d of P.delar) {
      if (wx < d.x0 - 20 || wx > d.x0 + d.w + 20) continue;
      for (const b of d.burar) if (Math.abs(wx - b.x) < BUR_W / 2 && y > b.y - 32 && y < b.y + 12) { play('click'); gaTill(b.x, () => oppnaArt(b.sp)); return; }
      for (const p of d.platser) { const s = SAKER[p.id]; if (Math.abs(wx - p.x) <= Math.max(s.w / 2 + 3, 10) && y > p.y - Math.max(s.h, 14) - 3 && y < p.y + 12) { play('click'); gaTill(p.x, () => oppnaSak(p.id)); return; } }
    }
    if (y > GOLV - 6) gaTill(wx);
  }

  return {
    dockskap: true,   // (spelklockan står still och pixelmätarna ritas inte – samma som i Dockskåpet)
    enter() {
      document.body.classList.add('dock-on'); kollaInkorg(A, flyttatIn).catch(() => {});
      // 🐾 husdjursstarten: «Välj ditt första djur» efter handlarens hälsning. Ett tryck → figuren springer till buren
      // och adoptionsrutan öppnas (gratis). «Titta runt i affären först» stänger, och burarna går att trycka på som vanligt.
      if (snabb) setTimeout(() => {
        if (A.sceneName !== 'petaffar' || S.djur.length || modalOpen()) return;
        openForstaDjur({ onVal: (sp) => { const b = P.delar.find((d) => d.id === 'djur')?.burar.find((q) => q.sp === sp); if (b) gaTill(b.x, () => oppnaArt(sp), 520); else oppnaArt(sp); } });
      }, 900);
    },
    exit() { document.body.classList.remove('dock-on'); pmSpara(); },
    update(dt) {
      dt = Math.min(0.1, Math.max(0, dt)); t += dt;
      if (hej > 0) hej -= dt;
      if (puff) { puff.t += dt; if (puff.t > 1.2) puff = null; }
      kopT += dt; if (kopT > 2) { kopT = 0; for (const v of pmKopIn(A.kopDjur?.() || [])) { play('fanfare'); toast(v.tack || $t`🎁 ${v.namn}: ${gavoText(v)}`, 'good'); } }
      jag.gar = false;
      if (jag.mal != null) {
        const dx = jag.mal - jag.x, steg = jag.fart * dt;
        if (Math.abs(dx) <= steg) { jag.x = jag.mal; jag.mal = null; jag.dir = jag.da ? 'up' : jag.dir; const f = jag.da; jag.da = null; f?.(); }
        else { jag.x += Math.sign(dx) * steg; jag.dir = dx < 0 ? 'left' : 'right'; jag.gar = true; }
      }
      for (const k of kunder) {
        if (k.bub) { k.bub.t -= dt; if (k.bub.t <= 0) k.bub = null; }
        if (k.vila > 0) { k.vila -= dt; k.gar = false; if (k.vila <= 0) nyttMal(k); continue; }
        const dx = k.mal - k.x;
        if (Math.abs(dx) < 2) { k.vila = 2 + Math.random() * 6; k.dir = Math.random() < 0.75 ? 'up' : 'down'; k.gar = false; if (Math.random() < 0.4) k.bub = { ch: BUBBLA[Math.floor(Math.random() * BUBBLA.length)], t: 2.2 }; continue; }
        k.x += Math.sign(dx) * k.fart * dt; k.dir = dx < 0 ? 'left' : 'right'; k.gar = true;
      }
      {
        const e = expedit;
        if (e.vila > 0) { e.vila -= dt; e.gar = false; if (e.vila <= 0 && avd.length) { const d = avd[Math.floor(Math.random() * avd.length)]; e.mal = d.hyllaX + 10 + Math.random() * Math.max(10, d.hyllaW - 20); } }
        else if (e.mal != null) { const dx = e.mal - e.x; if (Math.abs(dx) < 2) { e.mal = null; e.vila = 4 + Math.random() * 5; e.dir = 'up'; e.gar = false; } else { e.x += Math.sign(dx) * 34 * dt; e.dir = dx < 0 ? 'left' : 'right'; e.gar = true; } }
        const c = butikskatt;
        if (c.vila > 0) { c.vila -= dt; if (c.vila <= 0) c.mal = Math.max(180, Math.min(P.W - 30, (Math.random() < 0.5 ? jag.x : c.x) + (Math.random() - 0.5) * 300)); }
        else if (c.mal != null) { const dx = c.mal - c.x; if (Math.abs(dx) < 2) { c.mal = null; c.vila = 3 + Math.random() * 9; c.anim = Math.random() < 0.45 ? 'sleep' : 'sit'; } else { c.x += Math.sign(dx) * 30 * dt; c.dir = dx < 0 ? 'left' : 'right'; c.anim = 'walk'; } }
      }
      const mal = Math.max(0, Math.min(P.W - vw(), jag.x - vw() / 2));
      cam += (mal - cam) * Math.min(1, dt * 7); if (Math.abs(mal - cam) < 0.5) cam = mal;
    },
    down(x, y) { tryck(x, y); },
    key(k) {
      if (k === 'ArrowLeft' || k === 'a') gaTill(jag.x - 70); else if (k === 'ArrowRight' || k === 'd') gaTill(jag.x + 70);
      else if (k === 'Escape') { pmSpara(); A.leavePetmode?.(); }
    },
    draw(ctx) {
      ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0); ctx.imageSmoothingEnabled = false;
      const w = vw(), cx = Math.round(cam);
      for (let i = Math.floor(cx / 1024); i * 1024 < cx + w && i * 1024 < P.W; i++) ctx.drawImage(bgBit(i), i * 1024 - cx, 0);
      const f6 = Math.floor(t * 4);
      for (const d of P.delar) {
        if (d.x0 - cx > w + 40 || d.x0 + d.w - cx < -40) continue;
        // djuren i burarna
        d.burar.forEach((b, i) => {
          const sx = b.x - cx; if (sx < -30 || sx > w + 30) return;
          const pet = burdjur(b, Math.floor(t / 10));
          const an = SPECIES[b.sp].vatten ? 'walk' : ['idle', 'sit', 'idle', 'sleep', 'happy', 'idle', 'eat'][Math.floor((t + i * 2.3) / 3.5) % 7];
          const gung = SPECIES[b.sp].vatten ? Math.round(Math.sin(t * 1.2 + i) * 14) : 0;
          drawPet(ctx, sx + gung, b.y - (SPECIES[b.sp].vatten ? 10 : 2), pet, an, t + i, SPECIES[b.sp].vatten && Math.cos(t * 1.2 + i) < 0 ? 'left' : 'right');
          // glaset
          ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 6; k++) ctx.fillRect(sx - 21 + k, b.y - 12 - k, 1, 1);
          ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fillRect(sx - BUR_W / 2 + 2, b.y - 30, BUR_W - 4, 31);
        });
        // sakerna på hyllor och golv (kar: maskotarna simmar mellan lagren)
        for (const p of d.platser) {
          const sx = p.x - cx, s = SAKER[p.id]; if (sx < -60 || sx > w + 60) continue;
          const yy = p.hylla ? p.y : p.y + 1;
          if (s.kar) {
            drawSakHel.call(null, ctx, p.id, sx, yy, 0);
            const m = maskot.find((q) => q.p === p);
            if (m) { const I = karInre(s), bredd = I.x1 - I.x0 - 8, gx = Math.sin(t * (m.sim === 1 ? 0.8 : 0.5)) * bredd / 2; drawPet(ctx, sx + gx, yy - I.golv - (m.sim === 1 ? 8 + Math.sin(t * 1.7) * 3 : 0), m.pet, m.anim, t, Math.cos(t * (m.sim === 1 ? 0.8 : 0.5)) < 0 ? 'left' : 'right'); ctx.drawImage(sakBild(p.id, 0, 'fram'), Math.round(sx) - (s.w >> 1) - 1, Math.round(yy) - s.h - 1); }
          } else drawSakHel(ctx, p.id, sx, yy, s.fr > 1 ? f6 : 0);
        }
      }
      for (const m of maskot) { if (m.sim) continue; const sx = m.p.x - cx + m.dx; if (sx < -40 || sx > w + 40) continue; drawPet(ctx, sx, m.p.y + 1 - m.lyft - (m.anim === 'jump' ? 0 : 0), m.pet, m.anim, t, 'left'); }
      // ballongerna vid dörren
      if (cx < 110) {
        const B = [[0xe8436a, -5, 0], [0xffd23f, 3, -7], [0x4aa3e8, 9, 2]];
        B.forEach(([c, dx, dy], i) => {
          const bx = 70 - cx + dx + Math.round(Math.sin(t * 1.3 + i * 1.9) * 1.5), by = 78 + dy + Math.round(Math.sin(t * 0.9 + i) * 1.2);
          ctx.fillStyle = 'rgba(90,84,96,.8)'; for (let k = 0; k < 6; k++) ctx.fillRect(Math.round(bx + 3 + (70 - cx + 4 - bx - 3) * (k / 6)), by + 9 + k * 5, 1, 5);
          ctx.fillStyle = css(mul(c, 0.7)); ctx.fillRect(bx, by, 7, 9); ctx.fillRect(bx - 1, by + 2, 9, 5); ctx.fillRect(bx + 3, by + 9, 1, 1);
          ctx.fillStyle = css(c); ctx.fillRect(bx + 1, by + 1, 5, 7); ctx.fillRect(bx, by + 2, 7, 5);
          ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(bx + 1, by + 2, 1, 2);
        });
      }
      // handlaren bakom kassan, kunderna och jag (längst fram den som står lägst)
      drawPerson(ctx, 118 - cx, 104, SHOPKEEPER, 'down', hej > 0 && Math.floor(t * 3) % 2 ? 11 : 0);
      ctx.drawImage(diskBild(), 84 - cx, 86);
      ctx.drawImage(sakBild('godisburk'), 88 - cx, 87); ctx.drawImage(sakBild('gose_nalle'), 102 - cx, 88);
      const folk = [...kunder.map((k) => ({ y: k.y, k })), { y: jag.y, jag: true }, { y: expedit.y, exp: true }, { y: butikskatt.y, katt: true }].sort((a, b) => a.y - b.y);
      for (const q of folk) {
        if (q.jag) { drawPerson(ctx, jag.x - cx, jag.y, look, jag.dir, jag.gar ? (Math.floor(t * 9) % 2 ? 1 : 2) : 0); continue; }
        if (q.katt) { const c = butikskatt, sx = c.x - cx; if (sx > -30 && sx < w + 30 && c.pet.breed) drawPet(ctx, sx, c.y, c.pet, c.anim, t, c.dir); continue; }
        if (q.exp) {
          const e = expedit, sx = Math.round(e.x - cx); if (sx < -40 || sx > w + 40) continue;
          drawPerson(ctx, sx, e.y, SHOPKEEPER, e.dir, e.gar ? (Math.floor(t * 7) % 2 ? 1 : 2) : 0);
          if (e.gar) { const kx = sx + (e.dir === 'left' ? -11 : 4); ctx.fillStyle = '#4a3a30'; ctx.fillRect(kx, e.y - 17, 8, 7); ctx.fillStyle = '#c89a5a'; ctx.fillRect(kx + 1, e.y - 16, 6, 5); ctx.fillStyle = '#e8c890'; ctx.fillRect(kx + 1, e.y - 16, 6, 1); ctx.fillStyle = '#8c6436'; ctx.fillRect(kx + 3, e.y - 16, 2, 5); }
          continue;
        }
        const k = q.k, sx = Math.round(k.x - cx); if (sx < -40 || sx > w + 40) continue;
        if (k.pet) drawPet(ctx, sx + (k.dir === 'left' ? 16 : -16), k.y + 2, k.pet, k.gar ? 'walk' : 'sit', t, k.dir === 'up' || k.dir === 'down' ? 'right' : k.dir);
        drawPerson(ctx, sx, k.y, k.L, k.dir, k.gar ? (Math.floor(t * 6 + k.y) % 2 ? 1 : 2) : 0);
        if (k.bub) {
          const by = k.y - (k.L.kid ? 33 : 41) - (k.bub.t > 2 ? Math.round((k.bub.t - 2) * 10) : 0);
          ctx.globalAlpha = Math.min(1, k.bub.t * 2.5);
          ctx.fillStyle = '#2a2530'; ctx.fillRect(sx - 7, by - 1, 14, 13); ctx.fillStyle = '#fffdf4'; ctx.fillRect(sx - 6, by, 12, 11); ctx.fillRect(sx - 1, by + 11, 2, 2);
          emo(ctx, k.bub.ch, sx - 4, by + 2, 7); ctx.globalAlpha = 1;
        }
      }
      // närmast kameran: krukor och kartonger
      for (const g of P.fram) { const sx = g.x - cx; if (sx > -20 && sx < w + 20) drawSakHel(ctx, g.id, sx, FH + 1, 0); }
      // handlarens pratbubbla första gången
      if (hej > 0 && 118 - cx > -10) {
        const rad = S.djur.length ? [$t('VÄLKOMMEN TILLBAKA!')] : [$t('VÄLKOMMEN!'), $t('VÄLJ DITT FÖRSTA DJUR'), $t('I DJURHÖRNAN. DET ÄR GRATIS!')];
        const bw = Math.max(...rad.map((r) => textW(SMALL, r))) + 10, bx = Math.max(2, 122 - cx), by = 60 - rad.length * 8;
        ctx.fillStyle = '#fffdf4'; ctx.fillRect(bx, by, bw, rad.length * 8 + 5); ctx.fillRect(bx + 4, by + rad.length * 8 + 5, 3, 3);
        ctx.fillStyle = '#2a2530'; ctx.fillRect(bx, by - 1, bw, 1); ctx.fillRect(bx, by + rad.length * 8 + 5, bw, 1);
        rad.forEach((r, i) => ctxText(ctx, SMALL, r, bx + 5, by + 3 + i * 8, '#2a2530'));
      }
      // raden överst: meny, hem, avdelningarna och hjärtana
      const R = rader(), nu = delVid(jag.x).id;
      knapp(ctx, R.meny, '⬅'); knapp(ctx, R.hem, '🏠', { dim: !S.djur.length }); knapp(ctx, R.dela, '👫'); if (R.butik) knapp(ctx, R.butik, '🛍️');
      for (const c of R.chips) knapp(ctx, c, c.ikon, { on: c.id === nu, px: 9 });
      ctx.fillStyle = 'rgba(23,21,26,.82)'; ctx.fillRect(R.hj.x, R.hj.y, R.hj.w, R.hj.h); hjarta(ctx, R.hj.x + 4, R.hj.y + 5);
      ctxText(ctx, BIG, String(S.hjartan), R.hj.x + 14, R.hj.y + 4, '#fffdf4');
      hjPlus(ctx, A, R.hj, S.hjartan); ritaSkylt(ctx, skylt(R)); ritaSarskilda(ctx, sarskilda(R));
      if (puff) { ctx.globalAlpha = Math.max(0, 1 - puff.t / 1.2); ctxText(ctx, BIG, puff.txt, R.hj.x + 10, R.hj.y + 18 + Math.round(puff.t * 8), '#ff9aa8'); ctx.globalAlpha = 1; }
    },
    _debug: {
      plan: () => ({ W: P.W, delar: P.delar.map((d) => ({ id: d.id, x0: d.x0, w: d.w, saker: d.platser.length, burar: d.burar.length })) }),
      ga: (x) => { jag.x = x; jag.mal = null; cam = Math.max(0, Math.min(P.W - vw(), x - vw() / 2)); },
      tryckSak: (id) => oppnaSak(id), tryckArt: (sp) => oppnaArt(sp), jag: () => ({ ...jag }), store: () => S,
      rader: () => rader(), skylt: () => skylt(rader()), sarskilda: () => sarskilda(rader()), tryck: (x, y) => tryck(x, y),
    },
  };
}
