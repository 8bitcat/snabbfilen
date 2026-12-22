// 🏆 KOCKDUELLEN – sparfältet g.kockduell (game.js load() tvättar det här, utan att dra in resten av duellen).
// Se js/core/kockduell.js för själva händelsen.
//   g.kockduell = {
//     dagar:   { 'YYYY-MM-DD': { r, s, fel, st } }   – min bästa duell per dag (r = rättens id, s = sekunder med
//                                                     straffet för felen, fel = antal fel, st = stjärnor 1–3)
//     mot:     [{ dag, r, namn, vi, key, s, fel, slag, t }] – andra spelares tider (slag: 'ihop' | 'van' | 'stad')
//     utmanat: { <vän-id>: 'YYYY-MM-DD' }        – vilka vänner jag utmanat med SMS i dag (en gång per vän och dag)
//     tips:    'YYYY-MM-DD'                  – dagen då lappen «Kockduellen pågår» senast visades (en gång i veckan)
//     arkiv:   n                             – stjärnorna från dagar äldre än de KD_MAX_DAGAR som sparas
//   }
// En gammal sparfil (utan fältet) eller ett trasigt fält blir en tom duell. Okänd data från en nyare version
// som inte går att läsa kastas bara i just den raden.
export const KD_MAX_DAGAR = 60, KD_MAX_MOT = 30;
const DAG_RE = /^\d{4}-\d{2}-\d{2}$/, ID_RE = /^[a-z]{1,24}$/, VID_RE = /^[0-9a-f]{16}$/;
const SLAG = new Set(['ihop', 'van', 'stad']);
const tal = (v, max) => { const n = +v; return Number.isFinite(n) && n > 0 && n <= max ? Math.round(n * 10) / 10 : 0; };
const heltal = (v, max) => Math.max(0, Math.min(max, v | 0));

export const tomKockduell = () => ({ dagar: {}, mot: [], utmanat: {}, tips: '', arkiv: 0 });
// märkningen sist i en SMS-utmaning (#kd:<rätt>:<tiondelar>:<fel>) – SMS-appen visar texten utan den
export const KD_MARK_RE = /\s*#kd:([a-z]{1,24}):(\d{1,5}):(\d{1,3})/;
export const utanMarkning = (t) => String(t ?? '').replace(KD_MARK_RE, '');

export function rensaKockduell(o) {
  const ut = tomKockduell();
  if (!o || typeof o !== 'object') return ut;
  ut.arkiv = heltal(o.arkiv, 99999);
  const dagar = o.dagar && typeof o.dagar === 'object' ? Object.entries(o.dagar) : [];
  for (const [d, v] of dagar.filter(([d]) => DAG_RE.test(d)).sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (!v || typeof v !== 'object' || typeof v.r !== 'string' || !ID_RE.test(v.r)) continue;
    const s = tal(v.s, 3600);
    if (!s) continue;
    ut.dagar[d] = { r: v.r, s, fel: heltal(v.fel, 999), st: Math.max(1, Math.min(3, v.st | 0)) };
  }
  for (const d of Object.keys(ut.dagar).slice(0, -KD_MAX_DAGAR)) { ut.arkiv += ut.dagar[d].st; delete ut.dagar[d]; }
  for (const m of (Array.isArray(o.mot) ? o.mot : []).slice(-KD_MAX_MOT)) {
    if (!m || typeof m !== 'object' || !DAG_RE.test(String(m.dag)) || typeof m.r !== 'string' || !ID_RE.test(m.r)) continue;
    const s = tal(m.s, 3600);
    if (!s) continue;
    ut.mot.push({ dag: m.dag, r: m.r, namn: String(m.namn || '?').slice(0, 16), vi: VID_RE.test(String(m.vi || '')) ? m.vi : '', key: typeof m.key === 'string' ? m.key.slice(0, 40) : '',
      s, fel: heltal(m.fel, 999), slag: SLAG.has(m.slag) ? m.slag : 'stad', t: Math.max(0, +m.t || 0) });
  }
  if (DAG_RE.test(String(o.tips))) ut.tips = o.tips;
  const um = o.utmanat && typeof o.utmanat === 'object' ? o.utmanat : {};
  for (const [vid, d] of Object.entries(um)) if (VID_RE.test(vid) && DAG_RE.test(String(d))) ut.utmanat[vid] = d;
  return ut;
}
