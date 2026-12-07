// 🏆 GAME CENTER (v0.186, Carl 2026-12-07: "Game Center: påslaget, men utan prestationer och topplistor … fixa detta").
// Bara i iOS-appen Pixelcity 1.7+ (appens eget tillägg Pixel, app/ios/App/App/SceneDelegate.swift). På webben och i
// äldre appar finns inget tillägg, och då händer ingenting.
//   • Prestationerna räknas fram ur sparfilen (dagar, jobbade pass, intjänat, bostad, husdjur, kläder, meriter) – inga
//     krokar ute i spelet. Var 30:e sekund jämförs läget med det som redan är rapporterat (localStorage) och bara det
//     som har ökat skickas. Apple visar själv sin banderoll när en prestation blir klar.
//   • Två topplistor: flest dagar i staden och mest intjänat på jobbet (köpta pengar räknas inte – g.earned är lön).
//   • Spelaren loggas aldrig in med en ruta vid start: är hen inte inloggad i Game Center händer inget förrän hen
//     själv trycker på 🏆 Game Center (Mina meriter), och då visar Apple sin inloggning.
// ID:n i App Store Connect: app/tools/asc-gc.mjs (samma lista). Test: tools/gc-test.mjs (window.__gcTest).
import { petStore } from '../pets/sim.js';

const NYCKEL = 'snabbfilen_gc';   // { p: { id: procent }, t: { id: värde } } – det som redan är rapporterat
const PRE = 'pc.';
const del = (v, mal) => Math.max(0, Math.min(100, Math.floor((v / mal) * 100)));
// id, och hur många procent som är klart (100 = prestationen är tagen)
export const PRESTATIONER = [
  { id: 'jobb1', pct: (s) => del(s.pass, 1) },
  { id: 'jobb50', pct: (s) => del(s.pass, 50) },
  { id: 'yrken5', pct: (s) => del(s.yrken, 5) },
  { id: 'tjanat10k', pct: (s) => del(s.tjanat, 10000) },
  { id: 'tjanat100k', pct: (s) => del(s.tjanat, 100000) },
  { id: 'flytt', pct: (s) => (s.hem && s.hem !== 'husvagn' ? 100 : 0) },
  { id: 'djur1', pct: (s) => del(s.djur, 1) },
  { id: 'djur3', pct: (s) => del(s.djur, 3) },
  { id: 'klader10', pct: (s) => del(s.klader, 10) },
  { id: 'merit1', pct: (s) => del(s.meriter, 1) },
  { id: 'dag30', pct: (s) => del(s.dag, 30) },
  { id: 'dag100', pct: (s) => del(s.dag, 100) },
];
export const TOPPLISTOR = [
  { id: 'dagar', varde: (s) => s.dag },
  { id: 'tjanat', varde: (s) => s.tjanat },
];

const las = () => { try { const v = JSON.parse(localStorage.getItem(NYCKEL) || '{}'); return { p: v.p || {}, t: v.t || {} }; } catch { return { p: {}, t: {} }; } };
const spara = (v) => { try { localStorage.setItem(NYCKEL, JSON.stringify(v)); } catch { /* ok */ } };
const plugin = () => { try { const C = window.Capacitor; return (C?.isNativePlatform?.() ? C.Plugins?.Pixel || null : null) || window.__gcTest || null; } catch { return null; } };
export const gcFinns = () => !!plugin()?.gcVisa;

// läget ur sparfilen
export function gcLage(g) {
  const jobb = Object.values(g?.jobs || {}).map((n) => n | 0);
  let djur = 0;
  try { djur = petStore().pets.length; } catch { djur = 0; }
  return {
    dag: g?.day | 0, pass: jobb.reduce((a, b) => a + b, 0), yrken: jobb.filter((n) => n > 0).length, tjanat: Math.floor(g?.earned || 0),
    hem: g?.home || '', djur, klader: Array.isArray(g?.wardrobe) ? g.wardrobe.length : 0, meriter: Array.isArray(g?.meriter) ? g.meriter.length : 0,
  };
}

let inne = false, igang = false;
// Rapporterar det som har ökat sedan sist. Svarar med antalet skickade rader (testerna).
export async function gcSynka(A) {
  const P = plugin();
  if (!P || !inne || !A?.game) return 0;
  const s = gcLage(A.game), st = las();
  let n = 0;
  for (const a of PRESTATIONER) {
    const pct = a.pct(s);
    if (pct <= (st.p[a.id] | 0)) continue;
    try { const r = await P.gcPrestation({ id: PRE + a.id, procent: pct }); if (r?.ok) { st.p[a.id] = pct; n++; } } catch { /* nästa varv */ }
  }
  for (const t of TOPPLISTOR) {
    const v = t.varde(s) | 0;
    if (v <= (st.t[t.id] | 0)) continue;
    try { const r = await P.gcPoang({ id: PRE + t.id, varde: v }); if (r?.ok) { st.t[t.id] = v; n++; } } catch { /* nästa varv */ }
  }
  if (n) spara(st);
  return n;
}

// Vid start i appen: tyst inloggning (ingen ruta), sedan en avstämning var 30:e sekund.
export function startGc(A, { varv = 30000 } = {}) {
  const P = plugin();
  if (!P?.gcLogin || igang) return;
  igang = true;
  const logga = () => P.gcLogin().then((r) => { inne = !!r?.ok; return inne; }).catch(() => false);
  logga().then(() => gcSynka(A)).catch(() => {});
  setInterval(() => { (inne ? Promise.resolve(true) : logga()).then((ok) => (ok ? gcSynka(A) : 0)).catch(() => {}); }, varv);
}

// 🏆-knappen: Apples egen ruta med prestationer och topplistor (eller inloggningen om man inte är inne).
export async function openGameCenter(A) {
  const P = plugin();
  if (!P?.gcVisa) return false;
  try { const r = await P.gcVisa(); if (r?.ok) { inne = true; gcSynka(A).catch(() => {}); } return !!r?.ok; } catch { return false; }
}
