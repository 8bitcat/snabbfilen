// Pixelmätarna: en remsa (384×28 spelpixlar) direkt OVANFÖR spelbilden, på en egen canvas i
// exakt samma pixelkorn – porträtt, namn, pengar, dag och klocka, mat-, sömn- och lyckomätare,
// antal online. Den ligger utanför scenen och skymmer aldrig något i spelet. Växlas mot
// HUD-raden i inställningarna ("Mätare: pixel / rad"); valet sparas per webbläsare.
import { portrait } from './people.js';
import { SMALL, ctxText, textW } from './floor-pix.js';
import { clock, fmt } from '../game.js';
import { $t } from './i18n.js';
import { visadePengar, studs } from './planbok.js'; // 💰 plånboken rullar och studsar (apprapporten a5)

const KEY = 'snabbfilen_hud';
export const STRIP_H = 28;
const W = 384;
// dagens händelse i remsan (g.event.id → skylt)
const EV_TAG = { rea: $t('REA'), dubbel: $t('DUBBEL'), middag: $t('MIDDAG'), tjuga: $t('TJUGA'), regn: $t('REGN') };
const INK = '#17151a', PAPER = '#f1ebe0', PAPER2 = '#cfc7ba', GOLD = '#e8b230', RED = '#c9323a', GREEN = '#45b964';

let mode = null;
export function hudMode() {
  if (mode) return mode;
  try { mode = localStorage.getItem(KEY); } catch { /* ok */ }
  // testrobotar får raden (samma skärmdumpar som förut), spelare får pixelmätarna
  if (mode !== 'pix' && mode !== 'rad') mode = typeof navigator !== 'undefined' && navigator.webdriver ? 'rad' : 'pix';
  return mode;
}
export const isPixHud = () => hudMode() === 'pix';
export function setHudMode(m) {
  mode = m === 'pix' ? 'pix' : 'rad';
  try { localStorage.setItem(KEY, mode); } catch { /* ok */ }
  apply();
  return mode;
}
export function apply() {
  document.body.classList.toggle('hud-pix', isPixHud());
  window.dispatchEvent(new Event('resize')); // canvasen får plats som frigörs
}

// Telefonen i liggande läge (html.desk-mobil, index.html): en tunn remsa på en rad – namn, pengar,
// dag och klocka, mat- och sömnmätaren – och HUD-knapparna ligger ovanpå dess högra del (css).
// Mer höjd till spelet, så att figuren kan synas större (Carl 2026-09-30).
export const STRIP_PHONE = 14;
const phoneHud = () => typeof document !== 'undefined' && document.documentElement.classList.contains('desk-mobil');
// Remsans höjd i spelpixlar (0 = ingen remsa: raden överst, eller huvudmenyn)
export const stripHeight = (A) => (isPixHud() && !A?.attract ? (phoneHud() ? STRIP_PHONE : STRIP_H) : 0);
// Telefonen i liggande läge: passets tid och poäng står i remsan i stället för överst i scenen –
// där beskärs bilden upptill, och en mörk rad över scenen skymde disken (Carl 2026-09-30:
// "sakerna på disken … fastnar bakom"). Minispelen lämnar läget i A.shiftHud (drawShiftHud).
export const shiftInStrip = () => isPixHud() && phoneHud();

let strip = null;
function ensureStrip() {
  if (strip) return strip;
  const app = document.getElementById('app'), scene = document.getElementById('scene');
  if (!app || !scene) return null;
  strip = document.createElement('canvas');
  strip.id = 'hudpix';
  app.insertBefore(strip, scene);
  return strip;
}
// Skärmens säkra kant till vänster (kameran/rundade hörn på en telefon i liggande läge, i appen
// och i Safari): telefonremsans text börjar innanför den. Läses ur CSS env() via en osynlig sond.
let padL = 0, probe = null;
function safeLeftCss() {
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding-left:env(safe-area-inset-left,0px)';
    document.body.append(probe);
  }
  return parseFloat(getComputedStyle(probe).paddingLeft) || 0;
}
// Anropas från fit(): ger remsan samma skala som spelbilden (heltal device-pixlar per spelpixel)
export function layoutStrip(A, dpr, wLogical = W, cssW = 0) {
  const c = ensureStrip(); if (!c) return;
  const h = stripHeight(A);
  c.classList.toggle('hidden', h === 0);
  if (!h) return;
  padL = phoneHud() ? Math.ceil(safeLeftCss() * dpr / A.pxs) : 0;
  c.width = wLogical * A.pxs; c.height = h * A.pxs;
  c.style.width = (cssW || (wLogical * A.pxs / dpr)) + 'px';
  c.style.height = (h * A.pxs / dpr) + 'px';
}

// porträttet cachas per utseende (portrait() ritar 80×96 = 4× av 20×24)
let faceKey = '', faceImg = null;
function face(av) {
  const k = JSON.stringify(av?.look || 0) + (av?.color || '');
  if (k !== faceKey) { faceKey = k; faceImg = portrait(av?.look || {}, '#3a3542'); }
  return faceImg;
}

function bar(ctx, x, y, w, v, icon) {
  icon(ctx, x, y - 1);
  const bx = x + 9;
  ctx.fillStyle = PAPER2; ctx.fillRect(bx - 1, y - 1, w + 2, 6);
  ctx.fillStyle = '#3a3542'; ctx.fillRect(bx, y, w, 4);
  const f = Math.round(Math.max(0, Math.min(1, v / 100)) * w);
  ctx.fillStyle = v <= 20 ? RED : v <= 45 ? GOLD : GREEN;
  if (f) ctx.fillRect(bx, y, f, 4);
  ctx.fillStyle = 'rgba(255,255,255,.25)'; if (f) ctx.fillRect(bx, y, f, 1);
  // skalstreck var fjärdedel
  ctx.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 1; i < 4; i++) ctx.fillRect(bx + Math.round(w * i / 4), y, 1, 4);
  if (v <= 20 && Math.floor(performance.now() / 400) % 2 === 0) { ctx.fillStyle = RED; ctx.fillRect(bx - 1, y - 1, w + 2, 1); ctx.fillRect(bx - 1, y + 4, w + 2, 1); }
}
// små ikoner (6×6)
function burger(ctx, x, y) {
  ctx.fillStyle = '#e0a44a'; ctx.fillRect(x + 1, y, 4, 1); ctx.fillRect(x, y + 1, 6, 1);
  ctx.fillStyle = '#5a9a3a'; ctx.fillRect(x, y + 2, 6, 1);
  ctx.fillStyle = '#7a3a1e'; ctx.fillRect(x, y + 3, 6, 1);
  ctx.fillStyle = '#e0a44a'; ctx.fillRect(x, y + 4, 6, 1); ctx.fillRect(x + 1, y + 5, 4, 1);
}
function zz(ctx, x, y) {
  ctx.fillStyle = '#8fd3ff';
  ctx.fillRect(x, y, 4, 1); ctx.fillRect(x + 2, y + 1, 1, 1); ctx.fillRect(x + 1, y + 2, 1, 1); ctx.fillRect(x, y + 3, 4, 1);
  ctx.fillRect(x + 4, y + 2, 2, 1); ctx.fillRect(x + 5, y + 3, 1, 1); ctx.fillRect(x + 4, y + 4, 2, 1);
}
// lyckan: en gul smiley som blir ledsen när lyckan är låg (v = g.lycka)
const smiley = (v) => (ctx, x, y) => {
  ctx.fillStyle = '#b07a12'; ctx.fillRect(x + 1, y, 4, 6); ctx.fillRect(x, y + 1, 6, 4);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 1, y + 1, 4, 4);
  ctx.fillStyle = '#5a3a08'; ctx.fillRect(x + 1, y + 1, 1, 1); ctx.fillRect(x + 4, y + 1, 1, 1);
  if (v < 30) { ctx.fillRect(x + 2, y + 3, 2, 1); ctx.fillRect(x + 1, y + 4, 1, 1); ctx.fillRect(x + 4, y + 4, 1, 1); }
  else { ctx.fillRect(x + 1, y + 3, 1, 1); ctx.fillRect(x + 4, y + 3, 1, 1); ctx.fillRect(x + 2, y + 4, 2, 1); }
};
// 🫧 hygienen: en såpbubbla med glans
function bubbla(ctx, x, y) {
  ctx.fillStyle = '#5a9ac8'; ctx.fillRect(x + 1, y, 4, 6); ctx.fillRect(x, y + 1, 6, 4);
  ctx.fillStyle = '#c8ecfa'; ctx.fillRect(x + 1, y + 1, 4, 4);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 1, y + 1, 2, 1); ctx.fillRect(x + 1, y + 2, 1, 1);
  ctx.fillStyle = '#e8b8e0'; ctx.fillRect(x + 4, y + 3, 1, 1); ctx.fillRect(x + 3, y + 4, 2, 1);
}
// 💰 plånbokens mynt i remsan: var det står (remsans spelpixlar) – mynten från lönerutan flyger dit (js/core/lonen.js)
let myntPos = null, remsPxs = 2;
export function planbokPunkt() {
  if (!strip || strip.classList.contains('hidden') || !strip.width || !myntPos || !isPixHud()) return null;
  const r = strip.getBoundingClientRect(); if (!r.width || !r.height) return null;
  const k = r.width / (strip.width / remsPxs);
  return { x: r.left + (myntPos.x + 2.5) * k, y: r.top + (myntPos.y + 2.5) * k, k };
}
// myntet hoppar upp 2 bildpunkter och beloppet lyser gult när plånboken studsar
function planbok(ctx, x, y, money) {
  const b = studs();
  myntPos = { x, y };
  coin(ctx, x, y - Math.round(b * 2));
  const moneyTxt = (money < 0 ? '-' : '') + fmt(Math.abs(money)).replace(/\s/g, ' ').toUpperCase();
  ctxText(ctx, SMALL, moneyTxt, x + 7, y, money < 0 ? '#ff6a6a' : b > 0.15 ? GOLD : PAPER);
  return moneyTxt;
}
function coin(ctx, x, y) {
  ctx.fillStyle = '#b07a12'; ctx.fillRect(x + 1, y, 3, 5); ctx.fillRect(x, y + 1, 5, 3);
  ctx.fillStyle = GOLD; ctx.fillRect(x + 1, y + 1, 3, 3);
  ctx.fillStyle = '#fff2b0'; ctx.fillRect(x + 1, y + 1, 1, 1);
}
function folkIcon(ctx, x, y) {
  ctx.fillStyle = PAPER2;
  ctx.fillRect(x + 1, y, 2, 2); ctx.fillRect(x, y + 2, 4, 3);
  ctx.fillRect(x + 5, y + 1, 2, 2); ctx.fillRect(x + 4, y + 3, 4, 3);
}

// Telefonens remsa: allt på en rad (knapparna ligger ovanpå högerdelen, se css html.desk-mobil)
function drawPhoneStrip(ctx, A, g, Wv) {
  const H = STRIP_PHONE, y = 5;
  ctx.fillStyle = INK; ctx.fillRect(0, 0, Wv, H);
  ctx.fillStyle = PAPER2; ctx.fillRect(0, H - 1, Wv, 1);
  let x = 4 + padL;
  const name = String(A.avatar?.name || '').toUpperCase().slice(0, 12);
  ctxText(ctx, SMALL, name, x, y, GOLD); x += textW(SMALL, name) + 8;
  const moneyTxt = planbok(ctx, x, y, visadePengar(g)); x += 7 + textW(SMALL, moneyTxt) + 8;
  // mitt i ett pass: jobbet, poängen och tiden kvar (klockan står still under passet och
  // mat/sömn ändras först när det är slut)
  const sh = A.shiftHud;
  if (sh && performance.now() - sh.at < 600) {
    ctxText(ctx, SMALL, sh.title, x, y, GOLD); x += textW(SMALL, sh.title) + 8;
    const sc = `+${sh.ok} -${sh.fel}`;
    ctxText(ctx, SMALL, sc, x, y, PAPER); x += textW(SMALL, sc) + 8;
    const bw = 64, left = Math.max(0, 1 - sh.t / sh.dur);
    ctx.fillStyle = PAPER2; ctx.fillRect(x - 1, y - 1, bw + 2, 6);
    ctx.fillStyle = '#3a3542'; ctx.fillRect(x, y, bw, 4);
    ctx.fillStyle = left < 0.2 ? RED : GREEN; ctx.fillRect(x, y, Math.round(bw * left), 4);
    return;
  }
  const day = `${String(g.dayName || '').slice(0, 3).toUpperCase()} ${clock(g.min)}`;
  ctxText(ctx, SMALL, day, x, y, PAPER2); x += textW(SMALL, day) + 10;
  const mb = 24, ms = mb + 9 + 5;   // fyra mätare: lite smalare så att de får plats bredvid knapparna
  bar(ctx, x, y, mb, g.hunger, burger); x += ms;
  bar(ctx, x, y, mb, g.energy, zz); x += ms;
  bar(ctx, x, y, mb, g.lycka ?? 60, smiley(g.lycka ?? 60)); x += ms;
  bar(ctx, x, y, mb, g.hygien ?? 85, bubbla);
}

// Ritas varje bildruta från spelets loop (ctx-argumentet är spelbildens och används inte)
export function drawPixHud(_ctx, A) {
  const g = A.game; if (!g) return;
  const c = ensureStrip(); if (!c || stripHeight(A) === 0 || !c.width) return;
  const ctx = c.getContext('2d');
  ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
  ctx.imageSmoothingEnabled = false;
  remsPxs = A.pxs;
  if (phoneHud()) { drawPhoneStrip(ctx, A, g, Math.round(c.width / A.pxs)); return; }
  const H = STRIP_H, Wv = Math.max(W, Math.round(c.width / A.pxs)); // remsan kan vara bredare än 384 (mobilfyllning)
  ctx.fillStyle = INK; ctx.fillRect(0, 0, Wv, H);
  ctx.fillStyle = '#2b2733'; ctx.fillRect(0, 0, Wv, 1);
  ctx.fillStyle = PAPER2; ctx.fillRect(0, H - 1, Wv, 1);
  // porträtt 20×24 i ram
  const px = 3, py = 2;
  ctx.fillStyle = PAPER2; ctx.fillRect(px - 1, py - 1, 22, 26);
  const f = face(A.avatar);
  if (f) ctx.drawImage(f, 0, 0, 80, 96, px, py, 20, 24);
  // namn, pengar, dag + klocka
  const tx = 27;
  const name = String(A.avatar?.name || '').toUpperCase().slice(0, 16);
  ctxText(ctx, SMALL, name, tx, 3, GOLD);
  const money = visadePengar(g);
  planbok(ctx, tx, 10, money);
  const day = $t`${String(g.dayName || '').toUpperCase()} DAG ${g.day}  ${clock(g.min)}`;
  ctxText(ctx, SMALL, day, tx, 17, PAPER2);
  // mätare: mat, sömn och lycka (smalare när remsan bara är 384 bred – plats för ONLINE till höger)
  const bw = Wv >= 470 ? 50 : 32, step = bw + 9 + (Wv >= 470 ? 13 : 5);
  const mx = Math.max(Wv >= 470 ? 128 : 122, ((Wv / 2) | 0) - (step * 2)); // mätarna i mitten när remsan är bred
  const lycka = g.lycka ?? 60;
  ctxText(ctx, SMALL, $t('MAT'), mx, 3, PAPER2);
  bar(ctx, mx, 12, bw, g.hunger, burger);
  ctxText(ctx, SMALL, $t('SÖMN'), mx + step, 3, PAPER2);
  bar(ctx, mx + step, 12, bw, g.energy, zz);
  ctxText(ctx, SMALL, $t('LYCKA'), mx + step * 2, 3, PAPER2);
  bar(ctx, mx + step * 2, 12, bw, lycka, smiley(lycka));
  ctxText(ctx, SMALL, $t('HYGIEN'), mx + step * 3, 3, PAPER2);
  bar(ctx, mx + step * 3, 12, bw, g.hygien ?? 85, bubbla);
  // höger: online + skuld / dagens händelse
  const online = A.worldInfo?.().online || 1;
  const onTxt = online > 1 ? $t`${online} ONLINE` : $t('ENSAM I STAN');
  folkIcon(ctx, Wv - 4 - textW(SMALL, onTxt) - 10, 3);
  ctxText(ctx, SMALL, onTxt, Wv - 4 - textW(SMALL, onTxt), 3, PAPER2);
  if (money < 0) ctxText(ctx, SMALL, $t('SKULD!'), Wv - 4 - textW(SMALL, $t('SKULD!')), 17, RED);
  else if (g.event?.id) { const t = EV_TAG[g.event.id] || String(g.event.id).toUpperCase(); ctxText(ctx, SMALL, t, Wv - 4 - textW(SMALL, t), 17, GOLD); }
}
