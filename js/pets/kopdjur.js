// 🐴🦜🌸 SÄRSKILDA DJUR SOM ENGÅNGSKÖP (apprapportens s8, 22 dec: «Nya djur som engångsköp»): ponnyn Pärla, hyacintaran
// Kapten och blomstersköldpaddan Blomma. Tre djur som inte finns i Djurhörnan och inte går att få med hjärtan – bara som
// engångsköp i Butiken (js/core/kop.js, typ 'husdjur', sku …djur.ponny/.ara/.skoldpadda). Köpet följer Apple-kontot.
//   • kopdjurIn(S, pmHem): körs av pmKopIn (js/pets/petmode-lager.js) hemma i Pet mode och i djuraffären. Varje ägt djur
//     som inte finns bland djuren (p.kop = köpets id) flyttar in, med sina saker. Finns det redan händer ingenting – så
//     ges det aldrig två gånger, inte heller vid Återställ köp. Har det försvunnit (ny telefon, tömd lagring) flyttar det
//     in igen. Köpta djur får plats utöver PM_MAX (PM_KOP_PLATS), så de flyttar alltid in.
//   • Arterna och raserna står i sprite-data.js (kop: köpets id = syns inte i Djurhörnan, se utanKop) och målas av
//     sma-djur.js. Sakerna (ponnystall, hoppbommar, morotshink, maskrosäng) står i saker-fler-h.js.
//   • Araan lär sig ett nytt ord för varje bandnivå och säger dem när man klappar, gosar, leker och matar (araPrat).
//   • Skylten i djuraffären (sarskilda*): en liten skylt under hjärtana, bara i appen, bara i Djurhörnan och bara så länge
//     något av djuren inte är köpt. Trycket öppnar Butikens Djur-flik med de tre först. Ingen ruta dyker upp, ingen
//     nedräkning och ingen figur säger «köp» (regeln överst i core/kop.js).
// Test: tools/kopdjur-test.mjs
import { SPECIES } from './sprite-data.js';
import * as PM from './petmode-sim.js';
import { SAKER } from './petmode-saker.js';
import { $t } from '../core/i18n.js';
import { SMALL, ctxText, textW } from '../core/floor-pix.js';
import { husdjurAgda, agerHusdjur } from '../core/kop.js';

// köpets id → djuret och sakerna som följer med (hemmet – bur, terrarium – kommer av pmHem som för alla djur)
export const KOPDJUR = {
  'djur-ponny': { species: 'ponny', breed: 'shetland', sex: 'hona', namn: () => $t('Pärla'), saker: ['ponnystall', 'hoppbom', 'morotshink'], ut: ['ponnystall'] },
  'djur-ara': { species: 'papegoja', breed: 'hyacint', sex: 'hane', namn: () => $t('Kapten'), saker: ['c_lektrad'] },
  'djur-skoldpadda': { species: 'skoldpadda', breed: 'blomster', sex: 'hona', namn: () => $t('Blomma'), saker: ['maskrosor'] },
};
export const KOPDJUR_IDS = Object.keys(KOPDJUR);

// arten utan köpraserna (Djurhörnan, planscherna och burarna visar bara det som går att adoptera för hjärtan;
// gammal: en ras som har blivit en egen art – den som redan har djuret behåller det)
const UTAN = new Map();
export function utanKop(Sp) {
  if (!Sp || !Sp.breeds.some((b) => b.kop || b.gammal)) return Sp;
  let u = UTAN.get(Sp);
  if (!u) UTAN.set(Sp, (u = { ...Sp, breeds: Sp.breeds.filter((b) => !b.kop && !b.gammal) }));
  return u;
}

const finns = (K) => !!SPECIES[K.species]?.breeds.some((b) => b.id === K.breed);
const sagtFullt = new Set();
// de ägda djuren in i Pet mode-stället S. Svar: [{ id, p, fick: [sakId], tack }] för dem som flyttade in nu.
// stallUt(sakId) ställer ut en sak i rummet (ponnystallet står vid väggen direkt, så att ponnyn har ett hem att sova i).
export function kopdjurIn(S, pmHem, { agda = null, nu = Date.now(), stallUt = null } = {}) {
  let L = agda;
  if (!L) { try { L = husdjurAgda(); } catch { L = []; } }
  const ut = [];
  for (const id of L || []) {
    const K = KOPDJUR[id];
    if (!K || !finns(K) || S.djur.some((p) => p.kop === id)) continue;   // finns redan hemma: aldrig dubbelt
    if (S.djur.length >= PM.PM_MAX + PM.PM_KOP_PLATS) { sagtFullt.add(id); continue; }   // (köpta djur får plats utöver PM_MAX, se PM_KOP_PLATS)
    const p = PM.nyttDjur(S, { species: K.species, breed: K.breed, sex: K.sex, namn: K.namn(), stage: 'ung', nu, kop: true });   // (ett köpt djur kommer som ungdjur, inte som nyfödd unge)
    if (!p) continue;
    p.kop = id;
    const fick = typeof pmHem === 'function' ? pmHem(p) : [];
    for (const sid of K.saker) if (SAKER[sid] && !PM.antalSaker(S, sid)) { PM.ge(S, sid); fick.push(sid); if (stallUt && (K.ut || []).includes(sid)) stallUt(sid); }   // (sakerna en gång)
    ut.push({ id, p, fick, tack: $t`🐾 ${p.namn} har flyttat in hos dig!` });
  }
  return ut;
}
// djur som väntar på plats (hemmet är fullt)
export const kopdjurVantar = () => { try { return husdjurAgda().filter((id) => sagtFullt.has(id)); } catch { return []; } };

// ---------------------------------------------------------------- 🦜 araan som lär sig ord
// ett nytt ord för varje bandnivå (främling, bekant, kompis, bästis, själsfrände) – två på de högsta
const ORD = () => [
  [$t('HALLÅ HALLÅ!')],
  [$t('GOD MORGON!')],
  [$t('MER FRÖN!'), $t('TITTUT!')],
  [$t('DU ÄR BÄST!'), $t('HURRA HURRA!')],
  [$t('JAG ÄLSKAR DIG!'), $t('BÄSTA VÄNNER!')],
];
export const arAra = (p) => p?.species === 'papegoja' && SPECIES.papegoja?.breeds.find((b) => b.id === p.breed)?.ring != null;
export function araOrd(p) { const n = PM.bandNiva(p), L = ORD(); return L.slice(0, n + 1).flat(); }
// efter en lyckad handling h (res = PM.gor): { bub: { e, txt, t }, nytt: toasttext | null } eller null
export function araPrat(p, h, res) {
  if (!arAra(p) || !res?.ok || !['klappa', 'gosa', 'krama', 'leka', 'mata', 'godis'].includes(h)) return null;
  const L = araOrd(p);
  if (res.niva) { const nya = ORD()[res.niva] || []; const ord = nya[nya.length - 1] || L[L.length - 1]; return { bub: { e: '🦜', txt: ord, t: 2.6 }, nytt: $t`🦜 ${p.namn} har lärt sig ett nytt ord: «${ord}»` }; }
  if (Math.random() < 0.6) return { bub: { e: '🦜', txt: L[Math.floor(Math.random() * L.length)], t: 2.2 }, nytt: null };
  return null;
}

// ---------------------------------------------------------------- ljuden
// ponnyn gnäggar och araan kraxar när man gör något med dem (js/core/sound.js 'gnagg' och 'kraa'); null = det vanliga
export function kopLjud(p, h) {
  if (!p || !['klappa', 'gosa', 'krama', 'leka', 'mata', 'godis'].includes(h)) return null;
  if (p.species === 'ponny') return 'gnagg';
  if (arAra(p)) return 'kraa';
  return null;
}
// en ras som bara finns som engångsköp (kan inte adopteras, delas eller tas emot från någon annan)
export const arKopRas = (sp, br) => !!SPECIES[sp]?.breeds.find((b) => b.id === br)?.kop;

// ---------------------------------------------------------------- skylten i djuraffären
export const SARSKILDA = KOPDJUR_IDS;
const butik = (A) => { try { return !!A?.openButik && !!A.butikFinns?.(); } catch { return false; } };
let txt = null;
const texter = () => {
  const t1 = $t('Särskilda djur'), t2 = $t('Ponny, ara, sköldpadda');   // (språket kan bytas medan spelet går)
  if (!txt || txt.t1 !== t1 || txt.t2 !== t2) txt = { t1, t2, w: Math.max(textW(SMALL, t1), textW(SMALL, t2)) };
  return txt;
};
// ytan under hjärtrutan hj, högerställd – bara i appen, bara i Djurhörnan och bara så länge något djur inte är köpt
export function sarskildaYta(A, hj, iDjurhornan) {
  if (!hj || !iDjurhornan || !butik(A)) return null;
  try { if (KOPDJUR_IDS.every((id) => agerHusdjur(id))) return null; } catch { return null; }
  const T = texter(), w = T.w + 21;
  return { x: hj.x + hj.w - w, y: hj.y + hj.h + 2, w, h: 16 };
}
export function sarskildaTryck(A, r, x, y) {
  if (!r || x < r.x || y < r.y || x >= r.x + r.w || y >= r.y + r.h) return false;
  A.openButik({ bara: 'djur', visa: SARSKILDA, plats: 'petaffar_sarskilda' });
  return true;
}
// hästsko (5×5) i pixlar
const SKO = ['#...#', '#...#', '#...#', '#...#', '.###.'];
export function ritaSarskilda(ctx, r) {
  if (!r) return;
  const T = texter();
  ctx.fillStyle = '#2a1c1e'; ctx.fillRect(r.x, r.y, r.w, r.h);
  ctx.fillStyle = '#fff8ec'; ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
  ctx.fillStyle = '#e8dcc4'; ctx.fillRect(r.x + 1, r.y + r.h - 2, r.w - 2, 1);
  ctx.fillStyle = '#3550c0'; ctx.fillRect(r.x + 1, r.y + 1, 13, r.h - 2);              // blått fält med hästskon
  ctx.fillStyle = '#26389a'; ctx.fillRect(r.x + 13, r.y + 1, 1, r.h - 2);
  ctx.fillStyle = '#6a86e8'; ctx.fillRect(r.x + 1, r.y + 1, 12, 1);
  ctx.fillStyle = '#f2c83a';
  SKO.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === '#') ctx.fillRect(r.x + 5 + i, r.y + 5 + j, 1, 1); });
  ctxText(ctx, SMALL, T.t1, r.x + 17, r.y + 3, '#2a1c1e');
  ctxText(ctx, SMALL, T.t2, r.x + 17, r.y + 9, '#3550c0');
}
