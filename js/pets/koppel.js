// 🦮 SAMMA DJUR I BÅDA LÄGENA (apprapporten 17 dec, förslag s4): djuret från Pet mode följer med i koppel i staden,
// till Tassbacken och de andra uteplatserna (js/pets/outdoors.js) och hem till vänner (js/scenes/room.js på besök).
// Det är SAMMA djur – samma objekt ur Pet modes sparfil (js/pets/petmode-lager.js), med samma namn, ras, frö och
// stadium – så det ser likadant ut. Pet mode väljer vilket djur som följer med (S.ute, knappen 🦮 i Pet mode).
// Stadsspelets egna husdjur (js/pets/sim.js) rörs inte.
//
//   koppelDjur()          → Pet mode-djuret som följer med ut, eller null
//   kanGaUt(p)            → arten kan gå i koppel (inte fiskar och fåglar)
//   koppelSatt(id|null)   → välj djuret som följer med (null = ingen). Sparar.
//   koppelFoljare(A, pet) → en följare (createPetFollower) i koppel med djurets namn ovanför
//   koppelGang(A, pet, sek, { visa }) – sekunder man gått tillsammans: varje hel minut ger promenad() i petmode-sim.js
import { createPetFollower } from './layer.js';
import { SPECIES } from './sprite-data.js';
import * as PM from './petmode-sim.js';
import { pmStore, pmSpara } from './petmode-lager.js';
import { toast } from '../core/ui.js';
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';

export const kanGaUt = (p) => { const s = SPECIES[p?.species]; return !!s && !s.vatten && s.hem !== 'fagelbur'; };

export function koppelDjur() {
  let S = null;
  try { S = pmStore(); } catch { return null; }
  if (!S?.ute) return null;
  const p = S.djur.find((q) => q.id === S.ute) || null;
  return p && kanGaUt(p) ? p : null;
}

export function koppelSatt(id) {
  const S = pmStore();
  const p = id ? S.djur.find((q) => q.id === id) : null;
  if (p && kanGaUt(p)) S.ute = p.id; else delete S.ute;
  pmSpara();
  try { window.stats8?.h(S.ute ? 'koppel_pa' : 'koppel_av', S.ute ? { text: p.species } : undefined); } catch { /* 📊 statistiken (js/core/stats8.js) */ }
  return S.ute || null;
}

// djurets egen fas för bildrutorna (fröet är en text i Pet mode – stadens följare räknade med ett tal)
const fasAv = (p) => { let h = 0; for (const ch of String(p.seed ?? p.id)) h = (h * 31 + ch.charCodeAt(0)) % 7000; return (h % 700) / 100; };
export const koppelFoljare = (A, pet) => createPetFollower(A, pet, { koppel: true, fas: fasAv(pet), namn: pet.namn });

// promenaden: sekunderna samlas per djur, och varje hel minut ger lek, kärlek, band och ett hjärta (högst 20 min/dag)
const gatt = new Map();   // djurets id → sekunder mot nästa minut
let halsat = -Infinity;
const dagNu = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export function koppelGang(A, pet, sek, { visa = true } = {}) {
  if (!pet || !(sek > 0)) return null;
  const s = (gatt.get(pet.id) || 0) + Math.min(0.5, sek);
  if (s < 60) { gatt.set(pet.id, s); return null; }
  gatt.set(pet.id, s - 60);
  const S = pmStore(), r = PM.promenad(S, pet, dagNu());
  if (!r.ok) return r;
  const nu = performance.now();
  if (visa) {
    if (r.vaxte) { toast($t`🌱 ${pet.namn} växte på promenaden!`, 'good'); try { play('fanfare'); } catch { /* ok */ } }
    else if (r.niva) { toast($t`💞 ${pet.namn} och du har kommit varandra närmare på promenaden!`, 'good'); try { play('ok'); } catch { /* ok */ } }
    else if (nu - halsat > 10 * 60000) { halsat = nu; toast($t`🦮 ${pet.namn} älskar promenaden. Bandet växer.`, 'good'); }
  }
  pmSpara();   // (en gång i minuten)
  return r;
}

// hälsningen när djuret kommer ut med en (högst en gång per djur och spelstart)
const halsade = new Set();
export function koppelHej(pet) {
  if (!pet || halsade.has(pet.id)) return;
  halsade.add(pet.id);
  toast($t`🦮 ${pet.namn} följer med dig ut.`, 'good');
}
