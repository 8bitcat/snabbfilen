// 🏆 VECKANS DJURUTSTÄLLNING – apprapporten 17 dec (s6): «djuren tävlar i Tassbacken på skötsel och tricks, topp 10
// per vecka får en pokal i hyllan». Byggt ovanpå utställningshallen (js/scenes/utstallning.js), där djuren tävlar en
// gång om dagen i ringen (katt, hund) eller i hoppningen (kanin).
//
//   • Veckopoängen = tävlingens poäng (10–100) + 🧼 skötsel (0–30) + 🎩 tricks (0–30), högst 160:
//       skötsel – mätt och glad, nyklippt frisyr, hälsokoll senaste veckan och rent hemma (inga olyckor kvar)
//       tricks  – leka, apportera och klappar (djurets minne) och, för hundar, agilityträningen
//   • Spelarens bästa veckopoäng skickas till pushservern (server/kbk-push, POST /utst/poang). Servern sparar bara art,
//     ras, poängen och ett kort id. Inga namn och ingen fri text följer med, eftersom listan syns för alla (appen är 4+).
//   • Topplistan för veckan (GET /utst/topp) sitter som en tavla på väggen i hallen och öppnas med ett tryck. I listan står
//     ett djur som art och ras. Det egna djuret står med sitt namn («Du och Morris»), och en vän med sitt namn ur den egna
//     vänlistan. Andras djurnamn visas aldrig (de kan ha bytt namn till vad som helst).
//   • När veckan är slut får de tio bästa en veckopokal i troféskåpet (g.merit 'vecka': 🥇🥈🥉 och 🏅 för plats 4–10),
//     och 1–3 dessutom en pokal i förrådet och prispengar. Spelet frågar när det startar och när man går in i hallen.
//   • Utan nät: listan som hämtades senast visas med en rad om det, annars «kunde inte hämta». Ett resultat som inte gick
//     fram skickas igen nästa gång. Veckan är ISO-veckan i UTC, samma som serverns (ny vecka på måndag).
//   • Inga köp och inget att betala: anmälan i hallen kostar som förut.
// Sparas i webbläsaren per figur (vän-id:t): snabbfilen_utstvecka = { [vid]: { v, bast, skickad, h, hist, klar, topp } }.
import { $t } from '../core/i18n.js';
import { openModal, closeModal, toast, esc, modalOpen } from '../core/ui.js';
import { play } from '../core/sound.js';
import { fmt } from '../game.js';
import { pushPost, pushGet } from '../net/kbkpush.js';
import { vanEgen, vanLista } from '../net/vanner.js';
import { SPECIES } from './sprite-data.js';
import { klinikBonus } from '../scenes/shop-djurklinik.js';

export const VECKOPRIS = [1000, 600, 400, 200];   // 🥇 🥈 🥉 och plats 4–10
const NYCKEL = 'snabbfilen_utstvecka';
const nuT = () => (typeof window !== 'undefined' && window.__presentNu) || Date.now();
const EMO = { katt: '🐈', hund: '🐕', kanin: '🐇' };
const MEDALJ = ['🥇', '🥈', '🥉'];

// ISO-veckan (UTC) som "2026-W52" – samma räkning som servern (server/kbk-push/src/index.js vecka)
export function isoVecka(t = nuT(), forra = false) {
  const d = new Date(t - (forra ? 7 * 864e5 : 0)), dag = (d.getUTCDay() + 6) % 7;
  const tor = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dag + 3));
  const ar = tor.getUTCFullYear(), forsta = new Date(Date.UTC(ar, 0, 4));
  const v = 1 + Math.round(((tor - forsta) / 864e5 - 3 + ((forsta.getUTCDay() + 6) % 7)) / 7);
  return `${ar}-W${String(v).padStart(2, '0')}`;
}
export const veckoNr = (v) => +String(v).slice(6) || 0;

// ================= poängen (rena funktioner – proven räknar på dem) =================
// S = djurbutiken (petStore) eller null: olyckor hemma som djuret har gjort drar ner skötseln
export function skotselPoang(pet, day, S = null) {
  const mattGlad = Math.round(Math.max(0, Math.min(200, (+pet?.hunger || 0) + (+pet?.happy || 0))) / 200 * 16);
  const fr = pet?.frisyr, frisyr = fr ? (day - (fr.d | 0) <= 7 ? 4 : 2) : 0;
  const klinik = klinikBonus(pet, day) > 0 ? 4 : 0;
  const rent = (S?.messes || []).some((m) => m.by === pet?.species && m.home === pet?.home) ? 0 : 6;
  return Math.max(0, Math.min(30, mattGlad + frisyr + klinik + rent));
}
export function trickPoang(pet) {
  const m = pet?.minne || {}, hund = pet?.species === 'hund';
  const lek = Math.round(((m.lek | 0) * 2 + (m.boll | 0) * 2 + (m.klapp | 0)) / (hund ? 6 : 4));
  const agil = hund ? Math.round(Math.max(0, Math.min(20, pet.agil | 0)) * 0.8) : 0;
  return Math.max(0, Math.min(30, Math.min(hund ? 14 : 30, lek) + agil));
}
// kaninhoppningen: fel och tid → 10–100 (felfritt på 18 s eller fortare = 100)
export const hoppPoang = (fel, tid) => Math.max(10, Math.min(100, Math.round(100 - (fel | 0) * 5 - Math.max(0, (+tid || 0) - 18) * 4)));
export function veckoPoang(pet, tavling, day, S = null) {
  const show = Math.max(10, Math.min(100, Math.round(+tavling || 0))), skotsel = skotselPoang(pet, day, S), tricks = trickPoang(pet);
  return { p: show + skotsel + tricks, show, skotsel, tricks };
}

// ================= sparat i webbläsaren =================
const allaGet = () => { try { const v = JSON.parse(localStorage.getItem(NYCKEL) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const allaSet = (v) => { try { localStorage.setItem(NYCKEL, JSON.stringify(v)); } catch { /* ok */ } };
const egen = (A) => { try { return vanEgen(A?.avatar); } catch { return null; } };
// figurens post – en ny vecka flyttar förra veckans bästa till hist (där veckopokalen räknas när veckan är slut)
function rec(A, t = nuT()) {
  const e = egen(A);
  if (!e) return null;
  const alla = allaGet(), r = alla[e.vid] && typeof alla[e.vid] === 'object' ? alla[e.vid] : {};
  r.hist ||= {}; r.klar ||= {}; r.topp ||= {};
  const v = isoVecka(t);
  if (r.v !== v) {
    if (r.v && r.bast) r.hist[r.v] = { ...r.bast, skickad: (r.skickad | 0) > 0 };   // (ett lägre resultat som gick fram står också i listan)
    r.v = v; r.bast = null; r.skickad = 0;
  }
  for (const k of Object.keys(r.hist)) if (veckoNr(k) && k < isoVecka(t - 42 * 864e5)) { delete r.hist[k]; delete r.klar[k]; }
  for (const k of Object.keys(r.topp)) if (k < isoVecka(t - 21 * 864e5)) delete r.topp[k];
  return { e, r, spara: () => allaSet({ ...allaGet(), [e.vid]: r }) };
}
// kort id i listan: sha256("utst:" + vid), 12 hex – samma som servern (utHash)
const hashMinne = new Map();
async function utHash(vid) {
  if (hashMinne.has(vid)) return hashMinne.get(vid);
  let h = '';
  try { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('utst:' + vid))); h = [...d.slice(0, 6)].map((b) => b.toString(16).padStart(2, '0')).join(''); } catch { /* ok */ }
  hashMinne.set(vid, h);
  return h;
}

// ================= ett resultat i hallen =================
// Anropas när ringen eller hoppningen är klar (S = petStore). → { p, show, skotsel, tricks, bast, ny } (ny = nytt veckorekord)
export function utstResultat(A, pet, tavling, S = null) {
  const g = A?.game, R = rec(A);
  if (!g || !pet || !R) return null;
  const vp = veckoPoang(pet, tavling, g.day | 0, S);
  const { r } = R, ny = !r.bast || vp.p > r.bast.p;
  if (ny) r.bast = { ...vp, art: pet.species, ras: String(pet.breed || ''), namn: String(pet.name || '').slice(0, 16), petId: pet.id };
  R.spara();
  if (ny) utstSkicka(A);
  try { window.stats8?.h('utst_vecka', { antal: vp.p, text: ny ? 'rekord' : 'resultat' }); } catch { /* 📊 */ }
  return { ...vp, bast: r.bast.p, ny };
}
// skicka veckans bästa till servern (om det inte redan har gått fram)
let skickar = false;
export async function utstSkicka(A) {
  const R = rec(A);
  if (!R?.r.bast || (R.r.skickad | 0) >= R.r.bast.p || skickar) return false;
  const b = R.r.bast;
  skickar = true;
  try {
    const s = await pushPost('/utst/poang', { vid: R.e.vid, hemlig: R.e.hemlig, show: b.show, skotsel: b.skotsel, tricks: b.tricks, art: b.art, ras: b.ras });
    if (!s?.ok) return false;
    const R2 = rec(A);
    if (R2.r.bast && s.vecka === R2.r.v) { R2.r.skickad = Math.max(R2.r.skickad | 0, Math.min(R2.r.bast.p, s.bast | 0)); if (s.h) R2.r.h = s.h; R2.spara(); }
    hamtat.delete(s.vecka);
    return true;
  } finally { skickar = false; }
}

// ================= topplistan =================
// → { vecka, slut, antal, topp, min, t, gammal } eller null (aldrig hämtad och inget nät)
let senaste = null;            // veckans lista (tavlan i hallen ritar den)
const hamtat = new Map();      // vecka → tid för senaste hämtningen (inte oftare än en gång i minuten)
export async function hamtaTopp(A, v, { tvinga = false } = {}) {
  const R = rec(A);
  if (!R) return null;
  const h = await utHash(R.e.vid);
  const cache = R.r.topp[v];
  if (!tvinga && cache && nuT() - (hamtat.get(v) || 0) < 60000 && !cache.gammal) return { ...cache.d, t: cache.t };
  hamtat.set(v, nuT());
  const s = await pushGet(`/utst/topp?vecka=${encodeURIComponent(v)}${h ? `&h=${h}` : ''}`);
  const R2 = rec(A);
  if (s?.ok && Array.isArray(s.topp)) {
    const d = { vecka: s.vecka || v, slut: !!s.slut, antal: s.antal | 0, topp: s.topp.slice(0, 10), min: s.min || null };
    R2.r.topp[v] = { t: Date.now(), d }; R2.spara();
    if (v === R2.r.v) senaste = { ...d, t: Date.now(), h };
    return { ...d, t: Date.now() };
  }
  hamtat.delete(v);
  if (cache) { if (v === R2.r.v) senaste = { ...cache.d, t: cache.t, gammal: true, h }; return { ...cache.d, t: cache.t, gammal: true }; }
  return null;
}
// tavlan i hallen: de tre första och vem de är (för ritningen)
export function tavlaRader(A) {
  const L = senaste;
  if (!L) return null;
  const van = vanHashar(A);
  return L.topp.slice(0, 3).map((x) => ({ plats: x.plats, art: x.a, p: x.p, du: !!L.h && x.h === L.h, van: van.get(x.h) || '' }));
}
// vännernas id i listan (sha256 räknas en gång per vän)
const vanH = new Map();
function vanHashar(A) {
  const ut = new Map();
  for (const v of vanLista(A?.avatar)) {
    if (!v?.vid) continue;
    if (!vanH.has(v.vid)) { vanH.set(v.vid, ''); utHash(v.vid).then((h) => vanH.set(v.vid, h)); }
    const h = vanH.get(v.vid);
    if (h) ut.set(h, String(v.namn || '').slice(0, 16));
  }
  return ut;
}
// hallen: hämta veckans lista (och skicka ett resultat som inte gick fram), kolla förra veckans pokal
export function utstHall(A) {
  const R = rec(A);
  if (!R) return;
  const c = R.r.topp[R.r.v];
  if (c && !senaste) senaste = { ...c.d, t: c.t, gammal: true, h: '' };
  utHash(R.e.vid).then((h) => { if (senaste && !senaste.h) senaste.h = h; });
  utstSkicka(A).finally(() => hamtaTopp(A, R.r.v)).catch(() => {});
  kollaVeckopokal(A).catch(() => {});
}

// ================= veckopokalen =================
// för varje avslutad vecka med ett resultat som gick fram: hämta den slutgiltiga listan och dela ut pokalen en gång
let kollar = false;
export async function kollaVeckopokal(A) {
  const R = rec(A), g = A?.game;
  if (!R || !g || kollar) return [];
  kollar = true;
  const ut = [];
  try {
    for (const v of Object.keys(R.r.hist).sort()) {
      if (v >= R.r.v || R.r.klar[v] !== undefined) continue;
      const H = R.r.hist[v];
      if (!H?.skickad) { const R0 = rec(A); R0.r.klar[v] = 0; R0.spara(); continue; }   // (gick aldrig fram – inte med i listan)
      const L = await hamtaTopp(A, v, { tvinga: true });
      if (!L || L.gammal || !L.slut) continue;                                         // försök igen nästa gång
      const h = await utHash(R.e.vid), i = L.topp.findIndex((x) => x.h === h);
      const plats = i >= 0 ? L.topp[i].plats : 0, R2 = rec(A);
      R2.r.klar[v] = plats; R2.spara();
      if (plats >= 1 && plats <= 10) { belonaVecka(A, v, plats, H); ut.push({ v, plats }); }
    }
  } finally { kollar = false; }
  return ut;
}
function belonaVecka(A, v, plats, H) {
  const g = A.game, pris = VECKOPRIS[Math.min(3, plats - 1)];
  g.money += pris; g.earned = (g.earned || 0) + pris;
  if (plats <= 3) g.storage.push({ k: 'pokal', v: plats - 1 });
  g.merit?.('vecka', plats <= 3 ? plats : 4, { klass: v, vem: H.namn || '' });
  g.save?.();
  try { window.stats8?.h('utst_pokal', { antal: plats }); } catch { /* 📊 */ }
  const nr = veckoNr(v), vem = H.namn || $t('Ditt djur');
  const rubrik = plats <= 3 ? [$t('🥇 Guldpokal!'), $t('🥈 Silverpokal!'), $t('🥉 Bronspokal!')][plats - 1] : $t('🏅 Topp 10-pokal!');
  const text = $t`${vem} kom på plats ${plats} i veckans djurutställning, vecka ${nr}!`;
  const mer = `${$t`💰 Prispengar: <b>${fmt(pris)}</b>`}<br>${$t('🏆 Veckopokalen står i troféskåpet hemma.')}${plats <= 3 ? `<br>${$t('Pokalen ligger också i förrådet – ställ ut den med 🛋️ Möblera!')}` : ''}`;
  play('fanfare');
  if (typeof document !== 'undefined' && !modalOpen()) openModal(`${rubrik}`, `<p style="font-size:var(--f2);margin-top:0" class="uv-pokal">${esc(text)}</p><p style="font-size:var(--f2);margin-bottom:0">${mer}</p>`, [{ label: $t('🎉 Härligt!'), cls: 'btn-go', onClick: closeModal }]);
  else toast(`${rubrik} ${text}`, 'good wrap');
}
// spelets start (main.js): skicka det som inte gick fram och kolla förra veckans pokal
export function utstVeckaStart(A) {
  if (!rec(A)) return;
  utstSkicka(A).catch(() => {});
  kollaVeckopokal(A).catch(() => {});
}

// ================= rutan med topplistan =================
const rasNamn = (art, ras) => { const S = SPECIES[art]; return (S?.breeds.find((b) => b.id === ras) || null)?.namn || S?.namn || ''; };
function radHtml(x, h, van, bast) {
  const du = !!h && x.h === h, vn = van.get(x.h), med = MEDALJ[x.plats - 1] || `${x.plats}.`;
  const vem = du ? (bast?.namn ? $t`Du och ${bast.namn}` : $t('Du')) : vn ? $t`${vn}s djur` : '';
  return `<div class="uv-rad${du ? ' uv-du' : ''}" data-plats="${x.plats}" style="display:flex;gap:8px;align-items:center;padding:4px 6px;margin:2px 0;${du ? 'background:rgba(126,224,126,.18);border:2px solid #46a35a' : vn ? 'background:rgba(255,210,63,.12)' : ''}">
    <span style="width:34px;text-align:center">${med}</span><span style="font-size:20px">${EMO[x.a] || '🐾'}</span>
    <span style="flex:1 1 auto">${vem ? `<b>${esc(vem)}</b> · ` : ''}${esc(rasNamn(x.a, x.r))}<br><small>${esc($t`Tävling ${x.s} · skötsel ${x.sk} · tricks ${x.tr}`)}</small></span><b>${esc($t`${x.p} p`)}</b></div>`;
}
const klockslag = (t) => { try { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; } catch { return ''; } };
export async function visaTopplista(A) {
  const R = rec(A);
  play('click');
  if (!R) return;
  const v = R.r.v, fv = isoVecka(nuT(), true);
  const titel = $t('🏆 Veckans djurutställning');
  const kropp = (L, F) => {
    const R2 = rec(A), b = R2.r.bast, van = vanHashar(A), h = hashMinne.get(R2.e.vid) || '';
    const lista = !L ? `<p class="uv-fel" style="font-size:var(--f2)">${$t('📡 Kunde inte hämta topplistan. Försök igen när du har nät.')}</p>`
      : `${L.gammal ? `<p class="uv-fel"><small>${esc($t`📡 Kunde inte hämta den nya listan. Det här är listan från kl. ${klockslag(L.t)}.`)}</small></p>` : ''}${L.topp.length ? L.topp.map((x) => radHtml(x, h, van, b)).join('') : `<p style="font-size:var(--f2)">${$t('Ingen har tävlat än den här veckan. Bli först!')}</p>`}`;
    const minPlats = L?.min?.plats;
    const mitt = b ? `<p class="uv-mitt" style="font-size:var(--f2)">${esc($t`Ditt bästa den här veckan: ${b.namn}, ${b.p} p`)} <small>(${esc($t`tävling ${b.show} + skötsel ${b.skotsel} + tricks ${b.tricks}`)})</small><br>${(R2.r.skickad | 0) < b.p ? esc($t('📡 Resultatet skickas när du har nät.')) : minPlats ? esc($t`Du ligger på plats ${minPlats} av ${L.antal}.`) : ''}</p>`
      : `<p class="uv-mitt" style="font-size:var(--f2)">${$t('Du har inte tävlat den här veckan än. Anmäl ditt djur vid disken!')}</p>`;
    const forra = F?.topp?.length ? `<p style="font-size:var(--f2);margin-bottom:0"><b>${esc($t`Förra veckan (vecka ${veckoNr(fv)})`)}</b><br>${F.topp.slice(0, 3).map((x) => `${MEDALJ[x.plats - 1]} ${EMO[x.a] || '🐾'} ${esc(x.h === h ? $t('Du') : van.get(x.h) || rasNamn(x.a, x.r))} · ${esc($t`${x.p} p`)}`).join('<br>')}${F.min?.plats ? `<br>${esc($t`Du kom på plats ${F.min.plats}.`)}` : ''}</p>` : '';
    return `<p style="font-size:var(--f2);margin-top:0">${esc($t`Vecka ${veckoNr(v)} · De tio bästa djuren i hela Pixelcity. Ny vecka börjar på måndag.`)}</p>
      <div class="uv-lista">${lista}</div>${mitt}
      <p style="font-size:var(--f15,18px)">${$t('Veckopoängen är tävlingen i ringen eller hoppningen + 🧼 skötsel (mätt, glad, frisyr, hälsokoll och rent hemma) + 🎩 tricks (lek, apport, klappar och agility). Bara ditt bästa resultat i veckan räknas.')}<br>${$t('🥇🥈🥉 och topp 10 får en veckopokal i troféskåpet när veckan är slut.')}</p>${forra}`;
  };
  const R0 = rec(A), c0 = R0.r.topp[v];
  openModal(titel, `<div class="uv-yta">${c0 ? kropp({ ...c0.d, t: c0.t }, R0.r.topp[fv]?.d) : `<p style="font-size:var(--f2)">${$t('Hämtar topplistan …')}</p>`}</div>`, [{ label: $t('Stäng'), cls: 'btn-go', onClick: closeModal }]);
  await utHash(R0.e.vid);
  await utstSkicka(A).catch(() => {});
  const [L, F] = await Promise.all([hamtaTopp(A, v, { tvinga: true }), hamtaTopp(A, fv)]);
  const yta = typeof document !== 'undefined' && document.querySelector('#modal:not(.hidden) .uv-yta');
  if (yta) yta.innerHTML = kropp(L, F);
}

// ================= tavlan på väggen (ritas varje bildruta ovanpå bakgrunden) =================
// x, y = tavlans övre vänstra hörn, w = bredd. Bakgrunden (ram, rubrikband) målas av utställningshallen.
const MINI = {   // små huvuden 5 × 4
  katt: ['#...#', '#####', '#.#.#', '.###.'],
  hund: ['##.##', '#####', '#.#.#', '.###.'],
  kanin: ['.#.#.', '.#.#.', '#####', '.###.'],
};
const MINI_F = { katt: ['#e0913c', '#b05a1e'], hund: ['#c89a5a', '#8a5a30'], kanin: ['#f2efe8', '#b8b0a8'] };
const PLATS_F = [['#f4d458', '#a88420'], ['#e4e8ee', '#8a929c'], ['#e8a060', '#8a4a20']];
export function ritaTavlaRader(ctx, x, y, w, rader, { SMALL, textW, ctxText }) {
  const fill = (X, Y, W, H, c) => { ctx.fillStyle = c; ctx.fillRect(X, Y, W, H); };
  if (!rader) {   // inte hämtad (eller inget nät): tre streckade rader
    for (let i = 0; i < 3; i++) for (let k = x + 6; k < x + w - 6; k += 3) fill(k, y + 2 + i * 7 + 2, 1, 1, '#3a5a7a');
    return;
  }
  if (!rader.length) { const s = $t('INGA ÄN'); ctxText(ctx, SMALL, s, Math.round(x + w / 2 - textW(SMALL, s) / 2), y + 9, '#8ab0d0'); return; }
  rader.forEach((r, i) => {
    const ry = y + 2 + i * 7, [ljus, mork] = PLATS_F[i];
    fill(x + 3, ry, 4, 5, mork); fill(x + 3, ry, 3, 4, ljus); fill(x + 4, ry + 1, 1, 2, mork);   // medaljen
    const M = MINI[r.art] || MINI.katt, [c, cm] = MINI_F[r.art] || MINI_F.katt;
    M.forEach((rad, j) => [...rad].forEach((ch, k) => { if (ch === '#') fill(x + 9 + k, ry + j + 1, 1, 1, j === M.length - 1 || k === 4 ? cm : c); }));
    const ps = String(r.p), pw = textW(SMALL, ps);
    ctxText(ctx, SMALL, ps, x + w - 3 - pw, ry, '#f8d860');
    let lbl = r.du ? $t('DU') : r.van ? r.van.toUpperCase() : '';
    const max = w - 3 - pw - 3 - (x + 16 - x);
    while (lbl && textW(SMALL, lbl) > max) lbl = lbl.slice(0, -1);
    if (lbl) ctxText(ctx, SMALL, lbl, x + 16, ry, r.du ? '#7ee07e' : '#ffd23f');
    else for (let k = x + 16; k < x + w - 4 - pw; k += 2) fill(k, ry + 4, 1, 1, '#3a5a7a');   // prickar fram till poängen
  });
}
