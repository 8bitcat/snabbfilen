// 📊 Mätningen av djuren och figurskaparen (apprapporten 17 dec, förslag p1 «Mät butiken och köpen», Carl: «allt i
// rapporterna byggt»). Butiken och köpen mäts redan i js/core/kop.js (butik_oppnad med plats, kop_start/kop med sku);
// här finns de tre händelser som saknades, med samma mönster: window.stats8.h(namn, { plats }).
// stats.8bitcat.io sparar namnet och fältet `plats` (a–z 0–9 _ : . -, högst 40 tecken) per spelare och dag, och första
// gången per installation hamnar namnet i tratten. Andra fält tas emot men sparas inte, därför ligger art och ställe
// båda i plats («djurhem:hund»). stats8.js är 8bitcat-gemensam och ändras inte här (se dess första rad).
//   petmode_oppnad  plats = varifrån: hem (🐾 hemma), mobil, meny, lank (pixelcity://petmode), notis, djurdela
//   djur_adopterat  plats = <ställe>:<art>, ställe = petaffar (Pet modes djuraffär), djuraffar (stadens), djurhem, djurnet
//   figur_steg      plats = steg1 (Namn), steg2 (Utseende), steg3 (Kläder), klar (Spela! eller Fler detaljer → Klar)
// Statistiken får aldrig stoppa spelet: allt ligger i try/catch och skickas bara om stats8 finns.

const PLATS_RE = /[^a-z0-9_.-]+/g;
const ren = (s, def) => (String(s ?? '').toLowerCase().replace(PLATS_RE, '_').replace(/^_+|_+$/g, '').slice(0, 19) || def);
function h(namn, falt) { try { window.stats8?.h?.(namn, falt); } catch { /* 📊 statistiken (js/core/stats8.js) */ } }

// 🐾 Pet mode öppnat – varifrån
export function petmodeOppnad(fran) { h('petmode_oppnad', { plats: ren(fran, 'okand') }); }

// 🐾 ett nytt djur hemma – vilken art och var det kom ifrån
export function djurAdopterat(art, stalle) {
  const a = ren(art, 'okand'), v = ren(stalle, 'okand');
  h('djur_adopterat', { plats: v + ':' + a, art: a, stalle: v });
}

// 🧍 figurskaparen: ett steg per del (1–3) och klar. Varje del räknas en gång per figur (inte varje gång man bläddrar).
let sedda = new Set();
export function figurNy() { sedda = new Set(); }
export function figurSteg(steg) {
  const p = steg === 'klar' ? 'klar' : 'steg' + (Math.max(1, Math.min(3, steg | 0)));
  if (sedda.has(p)) return;
  sedda.add(p);
  h('figur_steg', { plats: p });
}
