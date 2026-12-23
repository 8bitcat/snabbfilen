// 🍎 LÄRAREN på Pixelskolan (Nanis önskan 22 dec) – reglerna utan grafik. Passet spelas i js/jobs/jobb-larare.js.
//   • Fem rätt i rad på lektionen = en guldstjärna till klassens stjärntavla. Den sparas i g.larare = { stjarnor, fester }.
//   • Full tavla (TAVLA stjärnor) = klassfest: +FEST_GLAD lycka, och tavlan börjar om.
//   • Har spelaren ett barn i skolåldern sitter barnet i klassen när det är skoldag (js/core/barn.js iSkolan), och blir
//     stolt över sin lärare efter passet (+1 lycka, en gång om dagen).
import { iSkolan, vardag } from './barn.js';

export const I_RAD = 5, TAVLA = 20, FEST_GLAD = 3;

const tal = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0));
// det sparade fältet (gamla sparfiler saknar det)
export function rensaLarare(p) {
  const Q = p && typeof p === 'object' ? p : {};
  return { stjarnor: tal(Q.stjarnor, TAVLA - 1), fester: tal(Q.fester, 9999) };
}
// nya guldstjärnor till tavlan → { nya, fest (antal klassfester), stjarnor }
export function laggStjarnor(g, n) {
  const L = g.larare = rensaLarare(g.larare);
  const alla = L.stjarnor + tal(n, 99), fest = Math.floor(alla / TAVLA);
  L.stjarnor = alla % TAVLA; L.fester += fest;
  return { nya: tal(n, 99), fest, stjarnor: L.stjarnor };
}
// spelarens eget barn, om det sitter i klassen just nu
export const barnIKlassen = (g) => (g?.barn && iSkolan(g.barn, g.day, g.min) ? g.barn : null);
// på helgen är det läxhjälp i stället för lektion
export const lektionsdag = (g) => vardag(g?.day || 1);

// ---------------------------------------------------------------- uppgifterna (rnd = slumptal 0–1, niva 1–5)
const ri = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
// ett räknetal efter nivån: plus och minus först, sedan gånger och delat
export function rakna(rnd, niva = 1) {
  const slag = niva <= 1 ? ['+', '+', '-'] : niva === 2 ? ['+', '-', '×'] : niva === 3 ? ['+', '-', '×', '×'] : ['+', '-', '×', '×', ':'];
  const op = slag[Math.floor(rnd() * slag.length)];
  let a, b, s;
  if (op === '+') { const m = niva <= 1 ? 9 : niva <= 3 ? 20 : 45; a = ri(rnd, 1, m); b = ri(rnd, 1, m); s = a + b; }
  else if (op === '-') { a = ri(rnd, 3, niva <= 1 ? 12 : niva <= 3 ? 25 : 60); b = ri(rnd, 1, a - 1); s = a - b; }
  else if (op === '×') { a = ri(rnd, 2, niva <= 2 ? 5 : niva <= 3 ? 7 : 9); b = ri(rnd, 2, niva <= 2 ? 5 : 9); s = a * b; }
  else { b = ri(rnd, 2, 6); s = ri(rnd, 2, 8); a = b * s; }
  return { a, b, op, s, text: `${a} ${op} ${b}` };
}
// två felaktiga svar nära det rätta (aldrig under noll, aldrig samma)
export function nara(rnd, s, n = 2) {
  const steg = [1, -1, 2, -2, 3, ...(s >= 12 ? [10, -10] : [])], ut = [];
  while (ut.length < n) { const v = s + steg[Math.floor(rnd() * steg.length)]; if (v >= 0 && v !== s && !ut.includes(v)) ut.push(v); }
  return ut;
}
export const blanda = (rnd, a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
// provet: tre rader där minst en stämmer och minst en är fel
export function nyttProv(rnd, niva = 1) {
  const fel = blanda(rnd, [true, false, rnd() < 0.5]), sedda = new Set();
  return fel.map((f) => {
    let r; do r = rakna(rnd, niva); while (sedda.has(r.text)); sedda.add(r.text);
    return { text: r.text, visat: f ? nara(rnd, r.s, 1)[0] : r.s, stammer: !f, svar: r.s, satt: null };
  });
}
