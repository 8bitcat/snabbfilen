// 💕 ALLA HJÄRTANS DAG HOS DJUREN (js/core/hjartan.js): hjärtgosedjuret – gåvan, en leksak som läggs i katalogen av
// js/pets/petmode-saker.js med avdelningen 'gava' (den finns inte i djuraffären, så den kan aldrig köpas) – och pyntet
// i Pet modes rum 10–16 februari: en girlang med hjärtan under taklisten och två stora hjärtan på tapeten.
// Allt ritas i kod i stadens stil: ljus uppifrån vänster, ramp med 3–4 toner, mörk färgad kontur (aldrig svart).
import { $t } from '../core/i18n.js';
import { mix, mul, SV, VIT } from './petmode-duk.js';
import { hjartanAktiv } from '../core/hjartan.js';

// ---------------------------------------------------------------- hjärtgosedjuret (12×11, ritas på petmode-dukens Duk)
const ROSA_H = 0xe8436a;
export const FORMER_H = {
  hjartgose: [12, 11, (D, o, f) => {
    const c = o.c ?? ROSA_H, ljus = mix(c, 0xffffff, 0.42), skugga = mul(c, 0.78);
    D.e(3, 3.4, 2.9, 2.9, c); D.e(8, 3.4, 2.9, 2.9, c);
    D.tri(0, 4, 11, 4, 5.5, 10.4, c);
    D.r(2, 1, 2, 1, ljus); D.p(1, 2, ljus); D.p(2, 2, ljus); D.p(7, 1, ljus);            // blänket uppe till vänster
    D.r(9, 4, 2, 2, skugga); D.l(6, 9, 9, 6, skugga);                                     // skuggan nere till höger
    if (f % 2) { D.r(3, 5, 2, 1, SV); D.r(7, 5, 2, 1, SV); }                               // (kramas: blundar)
    else { D.p(4, 5, SV); D.p(7, 5, SV); D.p(4, 4, VIT); }
    D.p(5, 7, mul(c, 0.5)); D.p(6, 7, mul(c, 0.5));                                       // munnen
    D.p(2, 6, 0xffb8c8); D.p(9, 6, 0xffb8c8);                                             // kinderna
  }],
};
// [avd, id, namn, form, o, pris, bruk, grupper, extra] – samma rad som S(…) i petmode-saker.js
export const SAKER_H = [
  ['gava', 'hjartgose', $t('Hjärtgosedjur'), 'hjartgose', { c: ROSA_H }, 0, 'leka', 'A'],
];

// ---------------------------------------------------------------- pyntet i rummet
// liten hjärtform: [x, y, ton] – 0 blänk, 1 bas, 2 skugga, 3 kontur
const SMA = ['.33.33.', '3011123', '3111123', '.31123.', '..323..', '...3...'];
const STOR = ['..333...333..', '.30011.31123.', '3001111111223', '3011111111123', '3111111111123', '.31111111123.', '..311111123..', '...3111123...', '....31123....', '.....323.....', '......3......'];
const RAMPER = [
  ['#ffd0dc', '#e8436a', '#b02a4c', '#5e1a30'],
  ['#ffe0ec', '#f290c0', '#c25a8e', '#5e2050'],
  ['#fff8ec', '#f4e0e4', '#d2b4bc', '#6a4a56'],
];
const CACHE = new Map();
function hjartBild(rader, ramp) {
  const k = rader.length + ramp[1];
  if (CACHE.has(k)) return CACHE.get(k);
  const c = document.createElement('canvas'); c.width = rader[0].length; c.height = rader.length;
  const x = c.getContext('2d');
  rader.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') { x.fillStyle = ramp[+ch]; x.fillRect(i, j, 1, 1); } }));
  CACHE.set(k, c);
  return c;
}
const SNOR = '#8a5a3a', SPIK = '#c8b8a0';
// girlangen under taklisten och de två stora hjärtana på tapeten. cx = kamerans x (rummet är bredare än bilden),
// w = bildens bredd, rw = rummets bredd, t = tiden (hjärtana gungar lite). Ritas efter rummets bakgrund.
export function hjartPyntRum(ctx, cx, w, rw, t, { alltid = false } = {}) {
  if (!alltid && !hjartanAktiv()) return false;
  const STEG = 64, Y0 = 9, HANG = 7;
  for (let a = 0; a < rw; a += STEG) {
    const b = Math.min(rw, a + STEG);
    if (b - cx < -4 || a - cx > w + 4) continue;
    for (let x = a; x <= b; x++) {
      const u = (x - a) / (b - a), y = Math.round(Y0 + Math.sin(u * Math.PI) * HANG);
      ctx.fillStyle = SNOR; ctx.fillRect(x - cx, y, 1, 1);
      const i = Math.round(u * 8);
      if (x === Math.round(a + (b - a) * i / 8) && i > 0 && i < 8) {
        const sv = Math.round(Math.sin(t * 2 + x * 0.3)), ramp = RAMPER[(i + (a / STEG)) % 3];
        ctx.fillStyle = SNOR; ctx.fillRect(x - cx, y + 1, 1, 1);
        ctx.drawImage(hjartBild(SMA, ramp), x - cx - 3 + sv, y + 2);
      }
    }
    ctx.fillStyle = SPIK; ctx.fillRect(a - cx, Y0 - 1, 1, 2);                             // spiken i taklisten
  }
  // två stora hjärtan på tapeten mellan fönstren (gungar inte – de sitter fast med en tejpbit)
  for (const [hx, ramp] of [[412, RAMPER[0]], [460, RAMPER[1]]]) {
    if (hx - cx < -20 || hx - cx > w + 20) continue;
    ctx.drawImage(hjartBild(STOR, ramp), hx - cx - 6, 34);
    ctx.fillStyle = 'rgba(255,248,236,.75)'; ctx.fillRect(hx - cx - 1, 33, 3, 2);
  }
  return true;
}
// 💕-knappens märke (samma hjärta i liten storlek) – används inte av knappen själv, men av bilderna och proven
export const hjartIkon = () => hjartBild(SMA, RAMPER[0]);
