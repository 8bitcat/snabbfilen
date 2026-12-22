// ⛷️ SPORTLOVET I SKIDBACKEN (App Store-händelsen 15 februari – 14 mars 2027, de svenska sportlovsveckorna 7–10,
// app/tools/asc-event.mjs EVENTS.sportlov). Byggd som nyårsfesten (js/core/nyar.js + js/city/nyarsfest.js) men i
// Skidbacken (js/scenes/skidbacken.js), som bara anropar funktionerna här.
//
//   • Pågår 15 februari – 14 mars efter telefonens datum (?datum=2027-02-20 i adressen styr testklockan, se nyar.js).
//   • PYNTET: MÅLBÅGEN vid slalombackens fot med banderollen SPORTLOV och vimplar, vimpelsnören mellan värmestugan och
//     skiduthyrningen, och SPORTLOVSTÄLTET i dalen (blågul tältduk, stämpeltavla och en skidlärare).
//   • SPORTLOVSUTMANINGEN: åk ner tre gånger – slalom eller pulka – så får man SPORTLOVSMÖSSAN (hat-sportlov, gava:
//     'sportlov'). Den läggs i garderoben och ligger kvar där efter sportlovet. Den säljs aldrig, kostar ingenting,
//     och det finns ingen köpruta.
//   • Testrobotarna (navigator.webdriver) ser inget av det här, om inte provet ställer klockan (window.__presentNu,
//     ?datum=…) eller har ?sportlov i adressen – så att de gamla proven inte ändras om de körs under sportlovet.
// Sparas i localStorage 'pixelcity_sportlov' = { ar, ak } (åken räknas för enheten; mössan läggs i figurens garderob).
import { Pix, BIG, textW, ctxText, hash } from '../core/floor-pix.js';
import { SNO, kontur, markskugga } from './snokit.js';
import { SLALOM, VARMESTUGA, UTHYRNING } from './karta.js';
import { drawPerson, portrait } from '../core/people.js';
import { itemById, lookForItem } from '../data/wardrobe.js';
import { saveAvatar } from '../core/avatar.js';
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';

export const MAL = 3, GAVA = 'hat-sportlov';
const KEY = 'pixelcity_sportlov';
export const MALBAGE = { x: SLALOM.start.x, y: SLALOM.mal + 9 };   // vid slalombackens fot (960, 427)
export const TALT = { x: 1078, y: 478 };                            // sportlovstältet i dalen, öster om elden

// ---------- dagarna ----------
export const sportlovNu = () => (typeof window !== 'undefined' && window.__presentNu) || Date.now();
export function sportlovOppet(t = sportlovNu()) { const d = new Date(t), m = d.getMonth(), dag = d.getDate(); return (m === 1 && dag >= 15) || (m === 2 && dag <= 14); }
const robotOk = () => {
  try { return !navigator.webdriver || !!window.__presentNu || new URLSearchParams(location.search).has('sportlov'); } catch { return true; }
};
export const sportlovAktiv = (t = sportlovNu()) => sportlovOppet(t) && robotOk();

// ---------- sparat ----------
export function sportlovLas(t = sportlovNu()) {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* trasig → ny */ }
  const ar = new Date(t).getFullYear(), S = { ar, ak: 0 };
  if (o && typeof o === 'object' && +o.ar === ar) S.ak = Math.max(0, Math.min(MAL, Math.floor(+o.ak || 0)));
  return S;
}
const sportlovSpara = (S) => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* fullt */ } };

// ---------- mössan ----------
export const harMossan = (g) => !!g?.ownsWardrobe?.(GAVA);
export const barMossan = (A) => A?.avatar?.look?.hat === 'sportlov';
export function geMossan(g) {
  if (!g || !Array.isArray(g.wardrobe) || !itemById(GAVA) || g.wardrobe.includes(GAVA)) return false;
  g.wardrobe.push(GAVA);
  g.glad?.(3, $t('Sportlovsutmaningen'), 'sportlov', 3);
  g.save?.();
  try { window.stats8?.h('sportlov_mossa', {}); } catch { /* 📊 */ }
  return true;
}
const medMossan = (L) => lookForItem(itemById(GAVA), { ...(L || {}) }, { colors: true });
export function taPaMossan(A) { if (A?.avatar) A.avatar = saveAvatar({ ...A.avatar, look: medMossan(A.avatar.look) }); }

// Skidbacken: ett åk ner är klart (typ 'slalom' | 'pulka'). Svar: { ak, ny (mössan lades i garderoben nu) } | null
export function sportlovAk(A, typ = 'slalom', { tyst = false } = {}) {
  if (!sportlovAktiv() || A?.attract) return null;
  const g = A?.game, S = sportlovLas(), fore = S.ak;
  S.ak = Math.min(MAL, S.ak + 1);
  sportlovSpara(S);
  try { if (S.ak > fore) window.stats8?.h('sportlov_ak', { text: typ, antal: S.ak }); } catch { /* 📊 */ }
  const ny = S.ak >= MAL ? geMossan(g) : false;
  if (!tyst) {
    if (ny) { setTimeout(() => play('fanfare'), 600); toast($t('⛷️ Sportlovsutmaningen är klar! Sportlovsmössan är din – den ligger i garderoben.'), 'good'); }
    else if (S.ak > fore) toast($t`⛷️ Sportlovsutmaningen: ${S.ak} av ${MAL} åk.`, 'good');
  }
  return { ak: S.ak, ny };
}

// ---------- rutan i sportlovstältet ----------
export function openSportlov(A) {
  const g = A?.game, S = sportlovLas(), klar = S.ak >= MAL;
  if (klar && g && !harMossan(g)) geMossan(g);   // (en annan figur på samma enhet: mössan väntar i tältet)
  const har = harMossan(g), bar = barMossan(A);
  const stamplar = Array.from({ length: MAL }, (_, i) => `<span class="sl-stampel${i < S.ak ? ' sl-klar' : ''}" style="display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;margin:0 4px;border:2px dashed ${i < S.ak ? '#f0c030' : 'rgba(255,255,255,.3)'};background:${i < S.ak ? 'rgba(42,90,208,.45)' : 'rgba(255,255,255,.05)'};font-size:24px">${i < S.ak ? '⛷️' : `<small style="opacity:.6">${i + 1}</small>`}</span>`).join('');
  const text = har
    ? (bar ? $t('Du har på dig sportlovsmössan. Snyggt i backen!') : $t('Sportlovsmössan är din. Den ligger i garderoben – också efter sportlovet.'))
    : $t('Åk ner tre gånger – slalom eller pulka – så får du sportlovsmössan. Den kostar ingenting och ligger kvar i garderoben efter sportlovet.');
  const dlg = openModal($t('⛷️ Sportlovet i Skidbacken'), `<p style="margin-top:0">${$t('Det är sportlov i Skidbacken 15 februari – 14 mars!')}</p>
    <div class="sl-kort" style="text-align:center;margin:8px 0">${stamplar}<br><small>${esc($t`${S.ak} av ${MAL} åk`)}</small></div>
    <div style="display:flex;gap:12px;align-items:center"><span class="sl-bild"></span><p style="font-size:var(--f2);margin:0">${esc(text)}</p></div>
    ${har ? '' : `<p><small>${esc($t('Hyr skidor eller pulka i skiduthyrningen och ta liften upp till toppen.'))}</small></p>`}`, [
    { label: har && !bar ? $t('Inte nu') : $t('Stäng'), cls: har && !bar ? '' : 'btn-go', onClick: closeModal },
    { label: $t('⛷️ Ta på mössan'), cls: 'btn-go', hidden: !har || bar, onClick: () => { closeModal(); taPaMossan(A); play('ok'); toast($t('⛷️ Nu har du på dig sportlovsmössan.'), 'good'); } },
  ]);
  try { const c = portrait(medMossan(A?.avatar?.look), '#2a5aa8'); c.style.cssText = 'width:80px;height:96px;image-rendering:pixelated;border-radius:6px;flex:none'; dlg?.querySelector('.sl-bild')?.append(c); } catch { /* utan bild */ }
}

// ---------- pyntet (cachade bilder, origo = foten; samma pensel som js/skidbacken/deko.js) ----------
const BLA = [0x1c3a7a, 0x2a5aa8, 0x4a7ad0, 0x80a8ec];
const GUL = [0x8a6410, 0xc89420, 0xf0c030, 0xf8e080];
const ROD = [0x7a1a22, 0xa8282e, 0xd8343c, 0xf07a7a];
const VITT = [0x8a867c, 0xb6b2a8, 0xd8d4ca, 0xefece3, 0xfffdf7];
const TRA = [0x4a2e18, 0x6e4626, 0x8e5e32, 0xb07c44, 0xcc9a5a];
const VIMPEL = [[BLA[2], BLA[1]], [GUL[2], GUL[1]], [ROD[2], ROD[1]], [VITT[4], VITT[2]]];
const C = new Map();
function bild(key, w, h, ax, ay, fn) { if (C.has(key)) return C.get(key); const P = new Pix(w, h, -ax, -ay); fn(P); const s = { img: P.flush(), ax, ay }; C.set(key, s); return s; }
const put = (ctx, s, x, y) => ctx.drawImage(s.img, Math.round(x) - s.ax, Math.round(y) - s.ay);
const css = (c) => '#' + c.toString(16).padStart(6, '0');

// målbågen: två rödvita stolpar och en blå banderoll med gul kant (texten ritas ovanpå, efter språket)
function bageBild(bw) {
  const H = 44, half = (bw >> 1) + 3;
  return bild('slbage|' + bw, bw + 20, H + 6, half + 4, H + 2, (P) => {
    for (const sx of [-half, half - 2]) {
      for (let y = -H; y <= 0; y++) { const rand = Math.floor((y + H) / 5) % 2; P.px(sx, y, rand ? ROD[3] : VITT[4]); P.px(sx + 1, y, rand ? ROD[2] : VITT[3]); P.px(sx + 2, y, rand ? ROD[1] : VITT[1]); }
      P.rect(sx - 1, -H - 2, 5, 2, GUL[2]); P.hl(sx - 1, -H - 2, 5, GUL[3]);                // knoppen
      for (let xx = -2; xx <= 4; xx++) P.px(sx + xx, 1, xx < 1 ? SNO[5] : SNO[3]);         // snövallen vid foten
    }
    const by = -H + 2, bh = 15, bx = -half + 3, bwi = half * 2 - 4;
    P.rect(bx, by, bwi, bh, BLA[1]); P.hl(bx, by, bwi, BLA[3]); P.hl(bx, by + 1, bwi, GUL[2]); P.hl(bx, by + bh - 2, bwi, GUL[1]); P.hl(bx, by + bh - 1, bwi, BLA[0]);
    P.vl(bx, by, bh, BLA[2]); P.vl(bx + bwi - 1, by, bh, BLA[0]);
    for (let xx = bx + 2; xx < bx + bwi - 2; xx += 4) P.px(xx, by + bh, VITT[2]);        // snörena som håller banderollen
    // vimplarna under banderollen
    for (let i = 0, xx = bx + 2; xx < bx + bwi - 4; xx += 6, i++) {
      const [c, s] = VIMPEL[i % VIMPEL.length], y0 = by + bh + 1 + Math.round(Math.sin(((xx - bx) / bwi) * Math.PI) * 3);
      P.hl(xx - 1, y0, 7, TRA[1]);
      for (let j = 0; j < 4; j++) for (let k = j; k < 5 - j; k++) P.px(xx + k, y0 + 1 + j, k === j ? c : s);
    }
    kontur(P);
    for (const sx of [-half, half - 2]) markskugga(P, sx + 4, 1.5, 5, 2, 0.26);
  });
}
// bilderna till App Store (app/tools/event-snap-sportlov.mjs): banderollen utan text – Apple visar händelsens namn själv
let utanText = false;
export const sportlovUtanText = (v) => { utanText = !!v; };
function ritaMalbage(ctx) {
  const s = $t('SPORTLOV'), tw = textW(BIG, s), bw = Math.max(64, tw + 18 + (tw % 2));
  const B = bageBild(bw), { x, y } = MALBAGE;
  put(ctx, B, x, y);
  const ty = y - 44 + 2 + 4;
  if (utanText) {   // tre snöflingor i stället för ordet
    for (const dx of [-18, 0, 18]) for (const [a, b] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1], [-2, -2], [2, -2], [-2, 2], [2, 2], [-3, 0], [3, 0], [0, -3], [0, 3]]) { ctx.fillStyle = css(a === 0 && b === 0 ? GUL[2] : GUL[3]); ctx.fillRect(x + dx + a, ty + 4 + b, 1, 1); }
    return;
  }
  ctxText(ctx, BIG, s, x - (tw >> 1) + 1, ty + 1, css(BLA[0]));
  ctxText(ctx, BIG, s, x - (tw >> 1), ty, css(GUL[3]));
}
const bagenHalv = () => { const tw = textW(BIG, $t('SPORTLOV')); return (Math.max(64, tw + 18 + (tw % 2)) >> 1) + 3; };

// sportlovstältet: blågul randig tältduk på fyra stolpar, ett bord med stämpeltavlan och skidor mot bordet
function taltBild() {
  return bild('sltalt', 52, 46, 26, 40, (P) => {
    for (const sx of [-20, 19]) { P.vl(sx, -26, 26, TRA[3]); P.vl(sx + 1, -26, 26, TRA[1]); }
    // taket: ränder blått/gult, ljust uppe till vänster, med en fransad kant
    for (let y = -36; y <= -24; y++) {
      const k = (y + 36) / 12, x0 = Math.round(-14 - k * 9), x1 = Math.round(14 + k * 9);
      for (let x = x0; x <= x1; x++) {
        const rand = Math.floor((x + 40) / 5) % 2, ljus = x < 0 && y < -30;
        P.px(x, y, rand ? (ljus ? GUL[3] : x > 8 ? GUL[1] : GUL[2]) : (ljus ? BLA[3] : x > 8 ? BLA[1] : BLA[2]));
      }
    }
    for (let x = -23; x <= 23; x++) { const rand = Math.floor((x + 40) / 5) % 2; P.px(x, -23, rand ? GUL[1] : BLA[1]); if (x % 2 === 0) P.px(x, -22, rand ? GUL[0] : BLA[0]); }
    for (let x = -14; x <= 14; x++) P.px(x, -37, SNO[5]);                                  // snö på taket
    for (let x = -16; x <= 16; x += 2) if (hash(x, 3, 17) > 0.4) P.px(x, -38, SNO[4]);
    P.rect(-1, -41, 2, 4, TRA[2]); P.rect(1, -41, 5, 3, ROD[2]); P.hl(1, -41, 5, ROD[3]);    // flaggan på toppen
    // bordet med duk och stämpeltavlan
    P.rect(-16, -12, 32, 3, VITT[4]); P.hl(-16, -12, 32, VITT[4]); P.rect(-16, -9, 32, 8, BLA[1]); P.hl(-16, -9, 32, BLA[2]); P.vl(15, -9, 8, BLA[0]);
    for (let x = -15; x < 16; x += 4) P.px(x, -2, GUL[2]);
    P.rect(-12, -21, 24, 9, TRA[3]); P.rect(-11, -20, 22, 7, VITT[4]);                      // tavlan
    for (let i = 0; i < 3; i++) { P.rect(-9 + i * 7, -19, 5, 5, i === 0 ? BLA[2] : GUL[2]); P.px(-9 + i * 7, -19, i === 0 ? BLA[3] : GUL[3]); }
    // ett par skidor lutade mot bordet
    for (let y = -20; y <= 0; y++) { P.px(18 + Math.round((y + 20) * 0.15), y, ROD[2]); P.px(20 + Math.round((y + 20) * 0.15), y, ROD[1]); }
    P.px(18, -21, ROD[3]); P.px(20, -21, ROD[3]);
    for (let xx = -22; xx <= 24; xx++) P.px(xx, 1, xx < 0 ? SNO[5] : SNO[3]);
    kontur(P);
    markskugga(P, 6, 1.5, 24, 3, 0.28);
  });
}
const LARARE = { skin: '#c68a5c', hair: '#3a2416', style: 'short', top: 'puffer', shirt: '#2a5ad0', accent: '#f0c030', bottom: 'pants', pants: '#1e2440', shoes: '#4a2e18', hat: 'sportlov', cap: '#2a5ad0', build: 4, kid: false };

// vimpelsnöret mellan värmestugan och skiduthyrningen (ritas direkt, gungar lite i vinden)
function ritaVimplar(ctx, t) {
  const a = { x: VARMESTUGA.x + VARMESTUGA.w - 6, y: VARMESTUGA.y - 58 }, b = { x: UTHYRNING.x + 6, y: UTHYRNING.y - 50 };
  const n = Math.round(Math.hypot(b.x - a.x, b.y - a.y));
  let k = 0;
  for (let i = 0; i <= n; i++) {
    const u = i / n, x = Math.round(a.x + (b.x - a.x) * u), y = Math.round(a.y + (b.y - a.y) * u + Math.sin(u * Math.PI) * 16);
    ctx.fillStyle = css(TRA[1]); ctx.fillRect(x, y, 1, 1);
    if (i % 8 === 4 && i < n - 4) {
      const [c, s] = VIMPEL[k++ % VIMPEL.length], sv = Math.round(Math.sin(t * 2.4 + i * 0.4));
      for (let j = 0; j < 4; j++) for (let q = j; q < 5 - j; q++) { ctx.fillStyle = css(q === j ? c : s); ctx.fillRect(x - 2 + q + (j === 3 ? sv : 0), y + 1 + j, 1, 1); }
    }
  }
}

// Skidbacken ritar de här y-sorterat (fy = fotlinjen), bara under sportlovet
export function sportlovItems(ctx, t) {
  if (!sportlovAktiv()) return [];
  return [
    { fy: MALBAGE.y, draw: () => ritaMalbage(ctx) },
    { fy: TALT.y, draw: () => put(ctx, taltBild(), TALT.x, TALT.y) },
    { fy: TALT.y + 3, draw: () => drawPerson(ctx, TALT.x - 31, TALT.y + 3, LARARE, 'right', Math.floor(t * 0.8) % 4 === 0 ? 4 : 0) },   // skidläraren bredvid tältet
    { fy: VARMESTUGA.y + 0.5, draw: () => ritaVimplar(ctx, t) },
  ];
}
// dalens klickyta (sportlovstältet)
export function sportlovSpots(A) {
  if (!sportlovAktiv()) return [];
  return [{ id: 'sportlov', r: [TALT.x - 24, TALT.y - 42, TALT.x + 24, TALT.y + 2], go: [TALT.x, TALT.y + 10], label: $t('SPORTLOVSTÄLTET'), act: () => openSportlov(A) }];
}
// gånghinder i dalen: tältet och målbågens stolpar
export function sportlovHinder(lage = 'dal') {
  if (lage !== 'dal' || !sportlovOppet()) return [];
  const h = bagenHalv();
  return [[TALT.x - 21, TALT.y - 8, TALT.x + 21, TALT.y + 1], [TALT.x - 35, TALT.y - 1, TALT.x - 27, TALT.y + 4], [MALBAGE.x - h - 1, MALBAGE.y - 3, MALBAGE.x - h + 4, MALBAGE.y + 1], [MALBAGE.x + h - 3, MALBAGE.y - 3, MALBAGE.x + h + 2, MALBAGE.y + 1]];
}
// när man kommer till Skidbacken under sportlovet
export function sportlovHalsa(A) {
  if (!sportlovAktiv() || A?.attract) return;
  const S = sportlovLas();
  setTimeout(() => toast(S.ak >= MAL ? $t('⛷️ Sportlov i Skidbacken! Sportlovsmössan har du redan – åk så mycket du vill.') : $t`⛷️ Sportlov i Skidbacken! Åk ner tre gånger så får du sportlovsmössan (${S.ak} av ${MAL}).`, 'good'), 2600);
}

// ---------- 🔗 pixelcity://sportlov ----------
// Under sportlovet: till Skidbacken. Annars: bara staden, som vanligt.
export function sportlovLank(A) {
  let varv = 0;
  const iv = setInterval(() => {   // vänta tills spelaren har valt sin figur och står i rummet eller staden utan en ruta öppen (högst tio minuter)
    if (++varv > 800) { clearInterval(iv); return; }
    if (!A?.game || A.attract || !/^(room|city)$/.test(A.sceneName || '') || document.querySelector('#modal:not(.hidden)')) return;
    clearInterval(iv);
    if (sportlovAktiv()) { A.skidFran = { buss: '' }; A.go('skidbacken'); }
    else if (A.sceneName !== 'city') A.go('city');
  }, 750);
}
