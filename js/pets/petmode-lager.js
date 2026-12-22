// 🐾 PET MODE – sparfilen och det som hemmet (js/scenes/petmode.js) och affären (js/scenes/petaffar.js) delar:
// en enda butik i minnet (pmStore), spara (pmSpara), adoption med hem och startpaket (pmAdoptera) och små ritare.
import * as PM from './petmode-sim.js';
import { SPECIES } from './sprite-data.js';
import { SAKER, HEM_SAK, sakAv } from './petmode-saker.js';
import { SMALL, textW, ctxText } from '../core/floor-pix.js';
import { kopdjurIn, arKopRas } from './kopdjur.js';   // 🐴 engångsköpta djur (apprapportens s8)

let S = null;
const finnsArt = (sp, br) => !!SPECIES[sp]?.breeds.some((b) => b.id === br);
export function pmStore() {
  if (!S) {
    let txt = null;
    try { txt = localStorage.getItem(PM.PM_KEY); } catch { /* ingen lagring → nytt ställe i minnet */ }
    S = txt ? PM.franText(txt, Date.now(), finnsArt, (id) => !!SAKER[id]) : PM.nyStore(Date.now());
  }
  return S;
}
export function pmSpara() { if (!S) return; try { localStorage.setItem(PM.PM_KEY, PM.tillText(S)); } catch { /* fullt eller avstängt */ } }
export function pmLaddaOm() { S = null; return pmStore(); }   // (testerna byter sparfil under körning)

export const rasAv = (sp, br) => SPECIES[sp]?.breeds.find((b) => b.id === br) || null;
export const prisFor = (sp, br) => PM.hjartPris(pmStore(), rasAv(sp, br)?.pris || 500);

// en ledig plats längs väggen för ett kar (akvarium, terrarium, bur) som är w brett
function ledigKarPlats(w) {
  const kar = S.rum.filter((r) => (sakAv(r.id)?.kar || sakAv(r.id)?.hus) && !r.i);   // (🐴 och inte framför ponnystallet)
  for (let x = 110; x < PM.RUM_W - 40; x += 12) {
    if (kar.every((r) => Math.abs(r.x - x) > (sakAv(r.id).w + w) / 2 + 6)) return x;
  }
  return 110 + Math.floor(Math.random() * (PM.RUM_W - 220));
}
// det kar djuret bor i (fiskar måste ha ett; bur- och terrariedjur sover i sitt)
export function hemKar(sp) {
  const hem = SPECIES[sp]?.hem; if (!hem) return null;
  return S.rum.find((r) => sakAv(r.id)?.hem === hem && !r.i) || null;
}
// arten får sitt hem om det inte redan står ett i rummet (akvarium, terrarium, bur) och djuret flyttar in. Svar: [sakId] som följde med
export function pmHem(p) {
  pmStore();
  const hem = SPECIES[p.species]?.hem, fick = [];
  if (!hem) return fick;
  let k = hemKar(p.species);
  if (!k) { const id = HEM_SAK[hem]; PM.ge(S, id); k = PM.stall(S, id, ledigKarPlats(sakAv(id).w), PM.GOLV_Y0 + 12); fick.push(id); }
  if (k) { p.kar = k.u; p.x = k.x; p.y = k.y; }
  return fick;
}
// ADOPTERA: drar hjärtan, ger arten dess hem första gången (ställs ut direkt) och ett startpaket till det allra
// första djuret. Svar: { p, fick: [sakId] } | null
export function pmAdoptera({ species, breed, sex, namn }) {
  pmStore();
  if (arKopRas(species, breed)) return null;   // (🐴 de engångsköpta raserna går inte att adoptera för hjärtan)
  const forsta = S.djur.every((q) => q.kop);   // (ett engångsköpt djur räknas inte – det första adopterade får startpaketet)
  const p = PM.adoptera(S, { species, breed, sex, namn, nu: Date.now() }, prisFor(species, breed));
  if (!p) return null;
  const fick = pmHem(p);
  if (forsta) for (const id of species === 'fisk' ? ['sjogras', 'snacka'] : ['skal_mat', 'skal_vatten', 'boll_rod']) { PM.ge(S, id); fick.push(id); }
  pmSpara();
  return { p, fick };
}

// 🛍️ köpta paket (js/core/kop.js djurKo ger varorna): hjärtan och saker rakt in i stället. Svar: varorna som lämnades ut
// 🐴 och de engångsköpta djuren (js/pets/kopdjur.js) som inte bor hemma än: { namn, tack, p, fick } (tack = hela beskedet)
export function pmKopIn(L) {
  pmStore();
  const ut = Array.isArray(L) ? [...L] : [];
  for (const v of ut) { S.hjartan = Math.min(99999, S.hjartan + (+v.hj || 0)); for (const [id, n] of v.saker || []) if (SAKER[id]) PM.ge(S, id, n); }
  const stallUt = (id) => PM.stall(S, id, ledigKarPlats(sakAv(id).w), PM.GOLV_Y0 + 12);
  for (const d of kopdjurIn(S, pmHem, { stallUt })) ut.push({ namn: d.p.namn, tack: d.tack, p: d.p, fick: d.fick });
  if (ut.length) pmSpara();
  return ut;
}

// ---------------------------------------------------------------- små ritare som båda scenerna använder
// emoji på duken (skarp också uppskalad, eftersom duken ritas med skaltransform)
export function emo(ctx, ch, x, y, px = 10) {
  ctx.font = `${px}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
  ctx.fillText(ch, x, y);
}
// litet pixelhjärta (7×6) med övre vänstra hörnet i (x, y)
export function hjarta(ctx, x, y, c = '#ff5a7a') {
  ctx.fillStyle = c;
  ctx.fillRect(x + 1, y, 2, 1); ctx.fillRect(x + 4, y, 2, 1); ctx.fillRect(x, y + 1, 7, 2); ctx.fillRect(x + 1, y + 3, 5, 1); ctx.fillRect(x + 2, y + 4, 3, 1); ctx.fillRect(x + 3, y + 5, 1, 1);
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x + 1, y + 1, 1, 1);
}
// knapp på duken: mörk platta med emoji. r = { x, y, w, h }. Med etikett står emojin överst och ordet under
// (apprapporten u6: skötselknapparna hade bara ikoner)
export function knapp(ctx, r, ch, { on = false, dim = false, px = 10, etikett = null } = {}) {
  ctx.fillStyle = on ? '#ffd23f' : 'rgba(23,21,26,.82)'; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = on ? '#b8860b' : 'rgba(255,255,255,.25)'; ctx.fillRect(r.x, r.y, r.w, 1); ctx.fillRect(r.x, r.y, 1, r.h);
  ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(r.x, r.y + r.h - 1, r.w, 1); ctx.fillRect(r.x + r.w - 1, r.y, 1, r.h);
  if (dim) ctx.globalAlpha = 0.35;
  emo(ctx, ch, r.x + Math.round((r.w - px * 1.25) / 2), etikett ? r.y + 3 : r.y + Math.round((r.h - px) / 2), px);
  if (etikett) {
    const tw = textW(SMALL, etikett);
    ctx.save(); ctx.beginPath(); ctx.rect(r.x + 1, r.y, r.w - 2, r.h); ctx.clip();
    ctxText(ctx, SMALL, etikett, r.x + Math.max(2, Math.round((r.w - tw) / 2)), r.y + r.h - 8, on ? '#2a2530' : '#fffdf4');
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}
export const traff = (r, x, y) => !!r && x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
