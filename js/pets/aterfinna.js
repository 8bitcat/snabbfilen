// 🐾 BORTTAPPADE DJUR (spelarbugg 18 dec: «I had one dog and 7 cats! And they all disappeared and I even had bought a
// new dog to start over but he disappeared too!»). Förut delade alla figurer samma djur. Ett byte till en ny figur,
// eller till en figur med tidigare klocka, fick djurlagret (sim.js) att tro att ett nytt spel börjat: djuren lades
// undan under snabbfilen_pets1_undanlagd_<tid> och hemmet blev tomt. Det är rättat i js/core/menu.js (djuren följer
// figuren). Den här rutan hämtar hem djuren som lades undan, till figuren som spelar nu:
//   • i menyn frågar den en gång av sig själv när det finns sådana djur, och raden «🐾 Borttappade djur» finns
//     i Inställningar så länge några är kvar
//   • ett djur som redan finns hemma (samma art, namn och tecken) hämtas inte två gånger
//   • högst MAX_PETS djur; resten väntar kvar tills det finns plats
//   • djur som lades undan vid «Börja om» eller när en figur togs bort (…_undanlagd_omstart_…) erbjuds inte
// Test: tools/djur-figurbyte-test.mjs
import { petStore, createPetStore, PETS_SAVE_KEY, MAX_PETS } from './sim.js';
import { openModal, closeModal, esc, toast } from '../core/ui.js';
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';

const PREFIX = `${PETS_SAVE_KEY}_undanlagd_`, FRAGAT = 'snabbfilen_pets_aterfinna';
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* fullt */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* ok */ } },
  keys() { try { return Object.keys(localStorage); } catch { return []; } },
};
const ARTIKON = { katt: '🐱', hund: '🐶', kanin: '🐰' };
const tecken = (p) => `${p.species}|${String(p.name || '').toLowerCase()}|${p.seed | 0}`;

// → [{ key, t, data, pets: [rådjur] }] nyast först, utan djur som redan finns hemma eller i ett nyare gömställe
export function borttappade() {
  let store = null;
  try { store = petStore(); } catch { store = null; }
  const finns = new Set((store?.pets || []).map(tecken));
  const ut = [];
  const nycklar = ls.keys().filter((k) => k.startsWith(PREFIX) && !k.includes('omstart')).sort((a, b) => (+b.slice(PREFIX.length) || 0) - (+a.slice(PREFIX.length) || 0));
  for (const key of nycklar) {
    let data = null;
    try { data = JSON.parse(ls.get(key) || 'null'); } catch { data = null; }
    if (!data || data.v !== 1 || !Array.isArray(data.pets)) continue;
    const pets = data.pets.filter((p) => p && ARTIKON[p.species] && !finns.has(tecken(p)));
    pets.forEach((p) => finns.add(tecken(p)));
    if (pets.length) ut.push({ key, t: +key.slice(PREFIX.length) || 0, data, pets });
  }
  return ut;
}
export const antalBorttappade = () => borttappade().reduce((n, g) => n + g.pets.length, 0);

// hämtar hem djuren till det spel som är igång → { hemma, kvar }
export function hamtaHem(home, store = petStore()) {
  let hemma = 0, kvar = 0;
  for (const g of borttappade()) {
    const tmp = createPetStore({ storage: null });
    tmp.load(g.data);
    const visa = new Set(g.pets.map(tecken));
    const tagna = new Set();
    for (const p of tmp.pets) {
      if (!visa.has(tecken(p))) continue;
      if (store.pets.length >= MAX_PETS) { kvar++; continue; }
      const snap = tmp.snapshot(p.id);
      if (!snap) continue;
      snap.happy = Math.max(80, snap.happy | 0);   // (glad att vara hemma igen)
      if (store.importPet(snap, home)) { hemma++; tagna.add(tecken(p)); } else kvar++;
    }
    // sakerna (skålar, säckar, koppel) följer med första gången: tillbaka i förrådet
    if (!g.data.sakerHemma && tagna.size) {
      const saker = { ...(g.data.inventory || {}) };
      for (const it of g.data.items || []) if (it && it.k) saker[it.k] = (saker[it.k] | 0) + 1;
      for (const [k, n] of Object.entries(saker)) if ((n | 0) > 0) store.buyItem(k, n | 0);
      g.data.sakerHemma = true;
    }
    const rest = (g.data.pets || []).filter((p) => p && !tagna.has(tecken(p)) && visa.has(tecken(p)));
    if (rest.length) ls.set(g.key, JSON.stringify({ ...g.data, pets: rest }));
    else ls.del(g.key);
  }
  store.save();
  return { hemma, kvar };
}

const fragat = () => { try { return JSON.parse(ls.get(FRAGAT) || '{}'); } catch { return {}; } };
// menyn frågar själv en gång per gömställe
export function skaFraga() { const f = fragat(); return borttappade().some((g) => !f[g.key]); }
function markeraFragat() { const f = fragat(); for (const g of borttappade()) f[g.key] = 1; ls.set(FRAGAT, JSON.stringify(f)); }

// A = appen (A.game.home: bostaden djuren flyttar till), namn = figuren som spelar
export function openBorttappade(A, { namn = '', klar = null } = {}) {
  const grupper = borttappade();
  if (!grupper.length) return null;
  markeraFragat();
  const alla = grupper.flatMap((g) => g.pets);
  const plats = Math.max(0, MAX_PETS - (petStore().pets.length | 0));
  const lista = alla.map((p) => `<li>${ARTIKON[p.species]} <b>${esc(p.name || '')}</b></li>`).join('');
  return openModal($t('🐾 Dina djur är hittade!'), `
    <p style="font-size:var(--f2);margin-top:0">${$t('Ett fel i spelet fick djur att försvinna när man bytte figur eller började ett nytt spel. Felet är rättat – och djuren fanns kvar.')}</p>
    <ul style="columns:2;font-size:var(--f2);margin:6px 0 10px;padding-left:18px">${lista}</ul>
    <p style="font-size:var(--f2)">${namn ? $t`Vill du att de flyttar hem till ${esc(namn)}?` : $t('Vill du ha hem dem?')}</p>
    ${alla.length > plats ? `<p style="font-size:var(--f2);color:var(--red2)">${$t`Det får plats ${plats} djur till hemma. De andra väntar kvar här tills det finns plats.`}</p>` : ''}`, [
    { label: $t('🐾 Hämta hem dem'), cls: 'btn-go', disabled: !A?.game?.home || plats < 1, onClick: () => {
      const r = hamtaHem(A.game.home);
      closeModal(); play('coin');
      toast(r.kvar ? $t`🐾 ${r.hemma} djur är hemma igen! ${r.kvar} väntar kvar tills det finns plats.` : $t`🐾 ${r.hemma} djur är hemma igen!`);
      klar?.(r);
    } },
    { label: $t('Inte nu'), onClick: () => { closeModal(); klar?.(null); } },
  ]);
}
