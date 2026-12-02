// 🏠 PET MODE: HÄLSA PÅ (Carl 2026-12-02: "att man kan träffas med sina djur tillsammans förutom att äga ihop …
// så man kan ta sitt djur till andras hus"). Mitt hem (djuren, sakerna i rummet och min figurs utseende) sparas på
// servern (server/kbk-push /van/djurhem/spara). Vänner åt båda hållen får hämta det (…/hamta) och går in i en kopia
// av rummet med sin figur och ett av sina egna djur. Besöket ändrar ingenting hemma hos vännen.
// Utan server eller utan vänner svarar allt null.
import { pushPost } from './kbkpush.js';
import { delaAuth } from './djurdela.js';
import { pmStore } from '../pets/petmode-lager.js';

const HASH = 'snabbfilen_petmode_hem';   // { h, t }: det som senast skickades, så att samma hem inte skickas om
const post = async (A, vad, data = {}) => { const a = delaAuth(A); return a ? pushPost('/van/djurhem/' + vad, { ...a, ...data }) : null; };
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };

export function hemBild(look) {
  const S = pmStore();
  return {
    djur: S.djur.map((p) => ({ namn: p.namn, species: p.species, breed: p.breed, sex: p.sex, stage: p.stage, seed: p.seed, fodd: p.fodd, drag: p.drag, behov: p.behov, band: p.band, omsorg: p.omsorg, x: Math.round(p.x), y: Math.round(p.y), ...(p.kar ? { kar: p.kar } : {}), ...(p.kan ? { kan: p.kan } : {}) })),
    rum: S.rum.map((r) => ({ u: r.u, id: r.id, x: r.x, y: r.y, ...(r.i ? { i: r.i } : {}) })),
    look: look || null,
  };
}
// skicka mitt hem om det har ändrats (högst var tionde minut). Svar: true om det skickades
export async function hemSpara(A, look, { tvinga = false } = {}) {
  const S = pmStore(); if (!S.djur.length || !delaAuth(A)) return false;
  const hem = hemBild(look), h = hash(JSON.stringify({ d: hem.djur.map((p) => [p.namn, p.species, p.breed, p.stage, p.kan]), r: hem.rum, l: hem.look }));
  let sist = null; try { sist = JSON.parse(localStorage.getItem(HASH) || 'null'); } catch { /* ok */ }
  if (!tvinga && sist && (sist.h === h || Date.now() - sist.t < 10 * 60000)) return false;
  const r = await post(A, 'spara', { hem });
  if (r?.ok) { try { localStorage.setItem(HASH, JSON.stringify({ h, t: Date.now() })); } catch { /* ok */ } return true; }
  return false;
}
// vännerna som har ett hem att hälsa på i: [{ vid, namn, djur (antal), stamp }] | null (ingen server)
export async function hemLista(A) { const r = await post(A, 'lista'); return r?.ok ? r.hem || [] : null; }
// hämta en väns hem (med = namnet på djuret jag tar med: vännen får en notis om besöket). Svar: { ok, namn, hem } | { ok: false, fel } | null
export async function hemHamta(A, hos, med = '') { return post(A, 'hamta', { hos, med }); }
export const hemKan = (A) => !!delaAuth(A);
