// 🔔 PET MODE: notiser utifrån hur djuren mår (Carl 2026-12-02: "skapa notiser utifrån hur djuret mår, så appen kan
// säga om djuret blir leksuget eller hungrigt"). Telefonen visar notiserna själv (js/core/notiser.js, ingen server):
// varje gång spelet startar, pet mode lämnas eller appen läggs i bakgrunden räknas det ut NÄR något djur blir
// hungrigt, leksuget eller vill gosa (petmode-sim.js narBehovs), och en notis läggs på den tiden. Ingen notis
// mellan kl. 21 och 8 – den kommer på morgonen i stället. Dessutom: sviten (🔥) kl. 18 om dagen inte är räknad,
// och en ny lucka i julkalendern kl. 9 i december.
// 🐾 Djurets dag (apprapporten s2): kl. 8 säger notisen vad djuret önskar sig i dag (js/pets/djurdag.js) – den tar
// platsen för en behovsnotis runt samma tid, så att det inte blir fler notiser än förut.
// Notis-id 150–155 (notiser.js lägger på 7000). Följer spelets vanliga val PÅ/AV för notiser.
import { $t } from '../core/i18n.js';
import * as PM from './petmode-sim.js';
import { morgonNotis } from './djurdag.js';

const ID = { mat: 150, leka: 151, gosa: 152, streak: 153, jul: 154, dag: 155 };
export function djurNotiser(nu = new Date()) {
  let txt = null;
  try { txt = localStorage.getItem(PM.PM_KEY); } catch { /* ingen lagring */ }
  if (!txt) return [];
  const t0 = nu.getTime(), S = PM.franText(txt, t0);
  if (!S.djur.length) return [];
  PM.tickStore(S, t0);   // (behoven som de är just nu – kopian sparas aldrig)
  const TEXT = {
    mat: (n) => $t`🍖 ${n} börjar bli hungrig. Kom och mata!`,
    leka: (n) => $t`🎾 ${n} är leksugen och vill leka med dig!`,
    gosa: (n) => $t`🥰 ${n} längtar efter dig och vill gosa.`,
  };
  const ut = [], title = $t('🐾 Dina djur i Pixelcity');
  let morgon = false;
  for (const b of PM.narBehovs(S)) {
    const at = new Date(t0 + Math.max(20, b.min) * 60000), h = at.getHours();
    if (h >= 21 || h < 8) {   // natt: en enda notis på morgonen
      if (morgon) continue; morgon = true;
      if (h >= 21) at.setDate(at.getDate() + 1);
      at.setHours(8, 0, 0, 0);
    }
    if (ut.some((n) => Math.abs(n.schedule.at - at) < 90 * 60000)) continue;   // (inte flera notiser tätt inpå varandra)
    ut.push({ id: ID[b.vad], title, body: TEXT[b.vad](b.namn), schedule: { at } });
  }
  // 🐾 djurets dag: nästa morgon kl. 8 (en behovsnotis inom 90 minuter från den stryks)
  try {
    const d = morgonNotis(S, t0);
    if (d) { for (let i = ut.length - 1; i >= 0; i--) if (Math.abs(ut[i].schedule.at - d.at) < 90 * 60000) ut.splice(i, 1); ut.push({ id: ID.dag, title, body: d.body, schedule: { at: d.at } }); }
  } catch { /* utan önskningar */ }
  // 🔥 sviten: påminn kl. 18 den dag som ännu inte är räknad (i dag om klockan inte är 18, annars i morgon)
  const svit = PM.streakNu(S, t0);
  if (svit >= 2) {
    const at = new Date(t0); at.setHours(18, 0, 0, 0);
    if (PM.streakKlar(S, t0)) at.setDate(at.getDate() + 1);
    if (at.getTime() > t0 + 60000) ut.push({ id: ID.streak, title, body: $t`🔥 Din svit är ${svit} dagar! Sköt om ett djur i dag så fortsätter den.`, schedule: { at } });
  }
  // 🎄 julkalendern: nästa lucka kl. 9 i morgon (1–24 december)
  const im = new Date(t0); im.setDate(im.getDate() + 1); im.setHours(9, 0, 0, 0);
  if (im.getMonth() === 11 && im.getDate() <= 24) ut.push({ id: ID.jul, title, body: $t('🎄 En ny lucka i djurens julkalender väntar på dig!'), schedule: { at: im } });
  return ut;
}
