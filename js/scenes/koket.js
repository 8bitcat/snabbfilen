// KÖKET – matlagningen hemma (Carl 2026-10-01: "som när man gör pizzan: man väljer ett recept så
// hjälper spelet dig med hur du lagar allting … koka pastan, steka baconet och lägga allt på samma
// ställe och blanda ihop det. Man kan ha flera grytor och stekpannor, max fyra på spisen" +
// "samma scen för alla recept … storkok 5X och megakok 10X").
//
// En närbild av köksbänken. Samma scen för alla rätter – receptet (STEG) säger vad som ska göras:
//   väggen:   receptkortet (stegen, det aktuella i guld), grytlisten med två grytor och två
//             stekpannor, en hylla med ugnsformen och ingredienshyllan (receptets råvaror × n)
//   bänken:   skärbrädan (hacka), bunken (vispa/blanda), mixern, spishällen med fyra plattor
//             (vreden på fronten), diskhon med kranen (fyll vatten / häll av) och tallriken
//   under:    ugnen (formen in – den sätts på av sig själv)
// Man tar något i handen (klick) och klickar där det ska. En gul pil och textraden högst upp visar
// nästa steg; fel sak på fel ställe säger "inte nu" och visar steget. Plattorna värmer, vattnet
// kokar (bubblor och ånga), det som steks fräser – varje råvara har sin tid (KOK/STEK/UGN) och en
// liten mätare som blir ✓. När allt är upplagt ligger rätten (kok.js dishCanvas) på tallriken.
// Klockan står still här inne; Game.cook räknar tiden, råvarorna (× portionerna), matlådorna och
// kockvanan när man är klar. Avbryter man går inget åt.
import { Pix, SMALL, ctxText, textW, mix, mul, hash, bayer, css } from '../core/floor-pix.js';
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { receptOf, ravaraOf, portionOf, KOCK_TITLAR } from '../game.js';
import { ravaraIcon, choppedBits, ravaraPal } from '../core/ravara-art.js';
import { dishCanvas, dishFood, DW, DH, GARN, garnIcon, garnAt } from './kok.js';
import { play as snd } from '../core/sound.js';
import { $t } from '../core/i18n.js';
import { makeKocken, JUBEL } from './kocken.js';   // 👩‍🍳 spelarens händer (bara bild)
import { bjud, hemmaAttBjuda } from '../core/bjuda.js';   // 🍽️ bjud någon på maten (matlagningsrapporten s2)
import { FEL_S, total, tidText, motstandare, duellResultat, kdAktiv, kdDag } from '../core/kockduell.js';   // 🏆 Kockduellen (rapportförslag s4)

const FW = 384, FH = 216;

// ================= stegen per recept =================
// Typer: vatten (fyll grytan i diskhon) · stall (kärlet på en platta) · varme (vrid på plattan) ·
// i (råvaran i kärlet; hack = den hackade från skärbrädan) · hacka (på skärbrädan) · vanta (tills
// allt i kärlet är klart) · avrinn (häll av vattnet i diskhon) · hall (häll ett kärl i ett annat) ·
// vispa (klicka n gånger – vispa/röra/knåda) · ugn (formen in i ugnen) · mixa · upp (på tallriken).
// Kärlen är roller: gryta, panna, form, skal (bunken), mixer, tallrik – vilken av de två grytorna
// eller stekpannorna man tar spelar ingen roll (den första man använder blir "grytan").
const V = (v = 'gryta') => ({ t: 'vatten', v }), ST = (v) => ({ t: 'stall', v }), VA = (v) => ({ t: 'varme', v });
const I = (ing, v, hack = false) => ({ t: 'i', ing, v, hack }), H = (ing) => ({ t: 'hacka', ing });
const HI = (ing, v) => [H(ing), I(ing, v, true)], W = (v) => ({ t: 'vanta', v }), AV = (v = 'gryta') => ({ t: 'avrinn', v });
const HA = (from, to) => ({ t: 'hall', from, to }), VI = (v, n = 4) => ({ t: 'vispa', v, n }), UG = () => ({ t: 'ugn', v: 'form' });
const MX = () => ({ t: 'mixa', v: 'mixer' }), UP = (v) => ({ t: 'upp', v });
const KOKA = (ing) => [V('gryta'), ST('gryta'), VA('gryta'), I(ing, 'gryta')];   // vatten, på spisen, värme, i med det
const STEK = () => [ST('panna'), VA('panna')];
export const STEG = {
  fruktsallad: [...HI('applR', 'skal'), ...HI('banan', 'skal'), ...HI('apels', 'skal'), VI('skal', 3), UP('skal')],
  omelett: [I('agg', 'skal'), VI('skal', 4), ...STEK(), HA('skal', 'panna'), ...HI('tomat', 'panna'), I('ost', 'panna'), W('panna'), UP('panna')],
  ostmacka: [...HI('brod', 'tallrik'), I('smor', 'tallrik'), I('ost', 'tallrik'), ...HI('paprika', 'tallrik')],
  pannkakor: [I('mjol', 'skal'), I('agg', 'skal'), I('mjolk', 'skal'), VI('skal', 5), ...STEK(), HA('skal', 'panna'), W('panna'), UP('panna'), I('bar', 'tallrik')],
  grot: [...KOKA('havre'), I('mjolk', 'gryta'), W('gryta'), UP('gryta'), ...HI('applR', 'tallrik')],
  smoothie: [...HI('banan', 'mixer'), I('bar', 'mixer'), I('yoghurt', 'mixer'), MX(), UP('mixer')],
  pastapomodoro: [...KOKA('pasta'), ...STEK(), ...HI('lok', 'panna'), I('krossade', 'panna'), W('panna'), W('gryta'), AV(), HA('gryta', 'panna'), VI('panna', 3), UP('panna'), I('ost', 'tallrik')],
  potatissoppa: [V('gryta'), ST('gryta'), VA('gryta'), ...HI('potatis', 'gryta'), ...HI('morot', 'gryta'), ...HI('lok', 'gryta'), I('smor', 'gryta'), W('gryta'), VI('gryta', 4), UP('gryta')],
  tacos: [...STEK(), I('kottfars', 'panna'), W('panna'), I('tortilla', 'tallrik'), UP('panna'), ...HI('tomat', 'tallrik'), I('ost', 'tallrik')],
  kottbullar: [I('kottfars', 'skal'), I('agg', 'skal'), VI('skal', 5), ...KOKA('potatis'), ...STEK(), I('smor', 'panna'), HA('skal', 'panna'), W('panna'), W('gryta'), AV(), UP('gryta'), UP('panna')],
  kottfarssas: [...KOKA('pasta'), ...STEK(), ...HI('lok', 'panna'), I('kottfars', 'panna'), I('krossade', 'panna'), W('panna'), W('gryta'), AV(), UP('gryta'), UP('panna')],
  chili: [ST('gryta'), VA('gryta'), ...HI('lok', 'gryta'), I('kottfars', 'gryta'), I('krossade', 'gryta'), I('bonor', 'gryta'), W('gryta'), VI('gryta', 3), UP('gryta')],
  kycklingris: [...KOKA('ris'), ...STEK(), ...HI('kyckling', 'panna'), ...HI('paprika', 'panna'), W('panna'), W('gryta'), AV(), UP('gryta'), UP('panna')],
  ugnskyckling: [...HI('potatis', 'form'), I('kyckling', 'form'), ...HI('citron', 'form'), I('smor', 'form'), UG(), W('form'), UP('form')],
  kycklingwrap: [...STEK(), ...HI('kyckling', 'panna'), W('panna'), I('tortilla', 'tallrik'), UP('panna'), ...HI('tomat', 'tallrik'), I('ost', 'tallrik')],
  carbonara: [...KOKA('pasta'), ...STEK(), ...HI('bacon', 'panna'), I('agg', 'skal'), I('ost', 'skal'), VI('skal', 4), W('panna'), W('gryta'), AV(), HA('gryta', 'panna'), HA('skal', 'panna'), VI('panna', 3), UP('panna')],
  bonchili: [ST('gryta'), VA('gryta'), ...HI('lok', 'gryta'), ...HI('paprika', 'gryta'), I('krossade', 'gryta'), I('bonor', 'gryta'), W('gryta'), UP('gryta')],
  hempizza: [I('mjol', 'skal'), VI('skal', 5), HA('skal', 'form'), I('krossade', 'form'), I('ost', 'form'), ...HI('champ', 'form'), UG(), W('form'), UP('form')],
  fiskpotatis: [...KOKA('potatis'), I('fisk', 'form'), ...HI('citron', 'form'), I('smor', 'form'), UG(), W('form'), W('gryta'), AV(), UP('gryta'), UP('form')],
  svamprisotto: [...KOKA('ris'), ...STEK(), ...HI('lok', 'panna'), ...HI('champ', 'panna'), W('panna'), W('gryta'), AV(), HA('panna', 'gryta'), I('ost', 'gryta'), VI('gryta', 4), UP('gryta')],
  wok: [...KOKA('ris'), ...STEK(), ...HI('paprika', 'panna'), ...HI('morot', 'panna'), ...HI('aubergine', 'panna'), VI('panna', 3), W('panna'), W('gryta'), AV(), UP('gryta'), UP('panna')],
  guacamole: [...HI('avokado', 'skal'), ...HI('lime', 'skal'), ...HI('tomat', 'skal'), ...HI('rodlok', 'skal'), VI('skal', 4), I('tortilla', 'form'), UG(), W('form'), UP('skal'), UP('form')],
  appelkaka: [...HI('applG', 'form'), I('mjol', 'skal'), I('smor', 'skal'), I('agg', 'skal'), VI('skal', 4), HA('skal', 'form'), UG(), W('form'), UP('form')],
  tropisk: [...HI('ananas', 'skal'), ...HI('melon', 'skal'), ...HI('kiwi', 'skal'), ...HI('granat', 'skal'), VI('skal', 2), UP('skal')],
  // (rapportförslag s1, 22 dec: åtta nya rätter av råvaror som redan finns)
  lasagne: [...STEK(), I('kottfars', 'panna'), I('krossade', 'panna'), W('panna'), HA('panna', 'form'), I('pasta', 'form'), I('mjolk', 'form'), I('ost', 'form'), UG(), W('form'), UP('form')],
  tomatsoppa: [ST('gryta'), VA('gryta'), ...HI('lok', 'gryta'), I('krossade', 'gryta'), I('mjolk', 'gryta'), W('gryta'), VI('gryta', 3), UP('gryta'), ...HI('brod', 'tallrik')],
  pyttipanna: [...STEK(), ...HI('potatis', 'panna'), ...HI('lok', 'panna'), ...HI('bacon', 'panna'), W('panna'), VI('panna', 3), I('agg', 'panna'), W('panna'), UP('panna')],
  fiskgratang: [V('gryta'), ST('gryta'), VA('gryta'), ...HI('potatis', 'gryta'), I('fisk', 'form'), I('mjolk', 'form'), W('gryta'), AV(), HA('gryta', 'form'), I('ost', 'form'), UG(), W('form'), UP('form')],
  bananpannkakor: [I('mjol', 'skal'), I('agg', 'skal'), I('mjolk', 'skal'), VI('skal', 5), ...STEK(), HA('skal', 'panna'), W('panna'), UP('panna'), ...HI('banan', 'tallrik')],
  smoothiebowl: [...HI('banan', 'mixer'), I('bar', 'mixer'), I('yoghurt', 'mixer'), MX(), UP('mixer'), I('havre', 'tallrik')],
  kycklinggryta: [...KOKA('ris'), ...STEK(), ...HI('kyckling', 'panna'), ...HI('paprika', 'panna'), I('mjolk', 'panna'), W('panna'), VI('panna', 3), W('gryta'), AV(), UP('gryta'), UP('panna')],
  svampsoppa: [ST('gryta'), VA('gryta'), I('smor', 'gryta'), ...HI('lok', 'gryta'), ...HI('champ', 'gryta'), I('mjolk', 'gryta'), W('gryta'), VI('gryta', 4), UP('gryta')],
};
// sekunder på värmen innan råvaran är klar: i kokande vatten / i pannan (eller en torr gryta) / i ugnen
const KOK = { pasta: 7, ris: 8, potatis: 8, havre: 4, mjolk: 2, morot: 6, lok: 4, smor: 0 };
const STEKT = { bacon: 5, kyckling: 6, kottfars: 6, lok: 3, champ: 4, paprika: 3, morot: 4, aubergine: 4, agg: 4, mjol: 4, mjolk: 3, krossade: 3, bonor: 3, smor: 0, tomat: 1, ost: 1, potatis: 6 };
const UGN = { fisk: 7, kyckling: 8, potatis: 8, mjol: 7, applG: 6, tortilla: 4, krossade: 4, ost: 3, champ: 4 };
const RAW = new Set(['skal', 'mixer', 'tallrik']);   // här lagas inget (blanda, mixa, lägga upp)
// 🏆 Kockduellens mål i sekunder (js/core/kockduell.js): trycken som behövs (KLICK_S sekunder styck) och den längsta
// tiden något måste stå på värmen. Ett lugnt barn som följer pilen ska klara ★★★ (prövat i tools/kockduell-test.mjs).
const KLICK = { vatten: 2, stall: 1.5, varme: 1, i: 2, hacka: 1 + 2, vanta: 0, avrinn: 2, hall: 2, ugn: 2, mixa: 1, upp: 2 }, KLICK_S = 1.8;
export function duellPar(id) {
  const st = STEG[id] || STEG.fruktsallad;
  const klick = st.reduce((a, x) => a + (x.t === 'vispa' ? x.n : KLICK[x.t] ?? 1), 0);
  const tider = st.filter((x) => x.t === 'i').map((x) => (x.v === 'form' ? UGN[x.ing] : x.v === 'gryta' ? (KOK[x.ing] ?? STEKT[x.ing]) : x.v === 'panna' ? STEKT[x.ing] : 0) || 0);
  return Math.round(klick * KLICK_S + Math.max(0, ...tider) + (tider.some((x) => x > 0) ? 3 : 0) + 4);
}

// ================= namnen i texterna =================
const BEST = { pasta: $t('PASTAN'), ris: $t('RISET'), potatis: $t('POTATISEN'), havre: $t('HAVREGRYNEN'), mjolk: $t('MJÖLKEN'), morot: $t('MOROTEN'), lok: $t('LÖKEN'), rodlok: $t('RÖDLÖKEN'),
  smor: $t('SMÖRET'), bacon: $t('BACONET'), kyckling: $t('KYCKLINGEN'), kottfars: $t('KÖTTFÄRSEN'), champ: $t('CHAMPINJONERNA'), paprika: $t('PAPRIKAN'), aubergine: $t('AUBERGINEN'),
  agg: $t('ÄGGEN'), mjol: $t('MJÖLET'), krossade: $t('TOMATERNA'), bonor: $t('BÖNORNA'), tomat: $t('TOMATEN'), ost: $t('OSTEN'), fisk: $t('FISKEN'), bar: $t('BÄREN'), tortilla: $t('TORTILLAN'),
  brod: $t('LIMPAN'), yoghurt: $t('YOGHURTEN'), applR: $t('ÄPPLET'), applG: $t('ÄPPLET'), apels: $t('APELSINEN'), banan: $t('BANANEN'), citron: $t('CITRONEN'), lime: $t('LIMEN'),
  avokado: $t('AVOKADON'), ananas: $t('ANANASEN'), melon: $t('MELONEN'), kiwi: $t('KIWIN'), granat: $t('GRANATÄPPLET') };
const best = (ing) => BEST[ing] || (ravaraOf(ing)?.name || ing).toUpperCase();
const PLURAL = new Set(['champ', 'bonor', 'agg', 'bar', 'havre', 'krossade']);
const NEUTER = new Set(['bacon', 'applR', 'applG', 'granat', 'smor', 'mjol', 'ris']);   // «DET HACKADE ÄPPLET» (inte «DEN»)
const KARL = { gryta: $t('GRYTAN'), panna: $t('STEKPANNAN'), form: $t('FORMEN'), skal: $t('BUNKEN'), mixer: $t('MIXERN'), tallrik: $t('TALLRIKEN') };
const KORT = { gryta: $t('grytan'), panna: $t('pannan'), form: $t('formen'), skal: $t('bunken'), mixer: $t('mixern'), tallrik: $t('tallriken') };
const kort = (ing) => (ravaraOf(ing)?.name || ing).replace(/^Krossade tomater$/, $t('Tomater'));
function stepText(s, k) {
  switch (s.t) {
    case 'vatten': return $t`FYLL ${KARL[s.v]} MED VATTEN I DISKHON`;
    case 'stall': return $t`STÄLL ${KARL[s.v]} PÅ SPISEN`;
    case 'varme': return $t`VRID PÅ PLATTAN UNDER ${KARL[s.v]}`;
    case 'i': {
      const g = PLURAL.has(s.ing) ? 'de' : NEUTER.has(s.ing) ? 'det' : 'den';
      if (s.v === 'tallrik') return !s.hack ? $t`LÄGG ${best(s.ing)} PÅ TALLRIKEN` : g === 'det' ? $t`LÄGG DET HACKADE ${best(s.ing)} PÅ TALLRIKEN` : $t`LÄGG DEN HACKADE ${best(s.ing)} PÅ TALLRIKEN`;   // (på tallriken, inte i)
      return !s.hack ? $t`LÄGG ${best(s.ing)} I ${KARL[s.v]}` : g === 'de' ? $t`LÄGG DE HACKADE ${best(s.ing)} I ${KARL[s.v]}` : g === 'det' ? $t`LÄGG DET HACKADE ${best(s.ing)} I ${KARL[s.v]}` : $t`LÄGG DEN HACKADE ${best(s.ing)} I ${KARL[s.v]}`;
    }
    case 'hacka': return $t`HACKA ${best(s.ing)} PÅ SKÄRBRÄDAN`;
    case 'vanta': return $t`VÄNTA TILLS ${KARL[s.v]} ÄR KLAR`;
    case 'avrinn': return $t('HÄLL AV VATTNET I DISKHON');
    case 'hall': return $t`HÄLL ${KARL[s.from]} I ${KARL[s.to]}`;
    case 'vispa': return s.v === 'skal' ? (k?.knad ? $t`KNÅDA I ${KARL[s.v]} (${Math.min(s.n, k?.stirs || 0)}/${s.n})` : $t`VISPA I ${KARL[s.v]} (${Math.min(s.n, k?.stirs || 0)}/${s.n})`) : $t`RÖR OM I ${KARL[s.v]} (${Math.min(s.n, k?.stirs || 0)}/${s.n})`;
    case 'ugn': return $t('IN MED FORMEN I UGNEN');
    case 'mixa': return $t('TRYCK PÅ MIXERN');
    case 'upp': return $t`LÄGG UPP ${KARL[s.v]} PÅ TALLRIKEN`;
  }
  return '';
}
function cardText(s) {
  switch (s.t) {
    case 'vatten': return $t('Vatten i grytan');
    case 'stall': return $t`${KORT[s.v][0].toUpperCase() + KORT[s.v].slice(1)} på spisen`;
    case 'varme': return $t('Värme på');
    case 'i': return s.v === 'tallrik' ? $t`${kort(s.ing)} på tallriken` : $t`${kort(s.ing)} i ${KORT[s.v]}`;
    case 'hacka': return $t`Hacka: ${kort(s.ing).toLowerCase()}`;
    case 'vanta': return $t`Vänta på ${KORT[s.v]}`;
    case 'avrinn': return $t('Häll av vattnet');
    case 'hall': return $t`${KORT[s.from][0].toUpperCase() + KORT[s.from].slice(1)} i ${KORT[s.to]}`;
    case 'vispa': return s.v === 'skal' ? $t('Vispa i bunken') : $t`Rör om i ${KORT[s.v]}`;
    case 'ugn': return $t('Formen i ugnen');
    case 'mixa': return $t('Mixa');
    case 'upp': return $t`Lägg upp: ${KORT[s.v]}`;
  }
  return '';
}

// ================= geometrin =================
const BURN = [{ x: 166, y: 113 }, { x: 226, y: 113 }, { x: 166, y: 136 }, { x: 226, y: 136 }]; // bak v, bak h, fram v, fram h
const CHOPS = 2;   // tryck för att hacka en råvara (Carl 22 dec, rapportförslag u4: 3 var för många – guacamole tog 41 tryck)
const KNOB = [{ x: 152, b: 0 }, { x: 174, b: 2 }, { x: 214, b: 1 }, { x: 236, b: 3 }];      // vreden på fronten (y 155)
const RACK = { gryta1: { x: 142, y: 32 }, gryta2: { x: 178, y: 32 }, panna1: { x: 216, y: 30 }, panna2: { x: 256, y: 30 }, form: { x: 344, y: 55 } };
const BOARD = { x0: 8, x1: 70, y0: 106, y1: 140 };
const BOWL = { x: 92, y: 120 };
const MIXER = { x: 120, y: 132 };
const SINK = { x0: 262, x1: 318, y0: 104, y1: 142 };
const PLATE = { x: 350, y: 126 };
// garneringsrutan ovanför tallriken (rapportförslag s5): fyra garneringar och KLAR, knapparna 24×24 (48 pt på telefonen)
const GP = { x0: 240, y0: 62, w: 140, h: 40, by: 75, bw: 24, gap: 3 };
const GARN_WAIT = 6;   // sekunder: väljer man inget öppnas resultatrutan ändå
const OVEN = { x0: 142, x1: 246, y0: 164, y1: 212 };
const SHELF = { x0: 124, x1: 306, y: 74 };   // ingredienshyllan (hyllplanets ovansida)
const CARD = { x0: 4, x1: 112, y0: 4, y1: 94 };
const KIND = { gryta1: 'gryta', gryta2: 'gryta', panna1: 'panna', panna2: 'panna', form: 'form', skal: 'skal', mixer: 'mixer', tallrik: 'tallrik' };

// ================= målat en gång: väggen, bänken, spisen, ugnen =================
// (Carl 2026-12-21: «gör om allting så det blir fint» – omritat i Landets kvalitet: platta ytor med
// ramper i 3–5 toner, ljus uppifrån vänster, skuggor under det som står på bänken och hänger på väggen,
// luckor med ådring och mässingsknoppar, ugnen med glas och glans, plattorna med ringar i tre toner.)
const WOOD = [0x3e2412, 0x5e3a1c, 0x7a4c26, 0x96602f, 0xb27a40, 0xcc9658];
const BEECH = [0x7a4a20, 0xa86e34, 0xc48a48, 0xdaa462, 0xeec080];
const BRASS = [0x5a3a12, 0x9a6a22, 0xd09a38, 0xffe08a];
const STONE = [0x9a9282, 0xb8b0a0, 0xd2cbbb, 0xe4ddcf, 0xf4efe4];
const STEEL = [0x3a3e46, 0x6a707a, 0x9aa0aa, 0xc8ccd4, 0xeef0f4];
const GLASS = [0x16161c, 0x1e1e26, 0x2a2a34, 0x3a3a48, 0x5a5a6a];
const TILE = [0xc4bcae, 0xe2dccf, 0xf2ede2, 0xfffaf0];
let BG = null;
const shadeEll = (P, cx, cy, rx, ry, f) => { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) P.darken(x, y, 1, 1, f); };
// ådringen: vågiga fibrer längs virket. a = tvärs fibrerna, b = längs. -1 mörk fiber, +1 ljus strimma, 0 grundton
function grain(a, b, seed, mod = 23) {
  const off = Math.round(Math.sin(b * 0.12 + seed) * 1.4 + Math.sin(b * 0.045 + seed * 1.7) * 2.2);
  const m = (((a + off) * 5 + seed * 13) % mod + mod) % mod;
  if (m < 2) return -1;
  if (m === (mod >> 1) || (m === (mod >> 1) + 1 && ((b >> 3) + seed) % 2 === 0)) return 1;
  return 0;
}
// en skåplucka: ram (stilar lodrätt, reglar vågrätt) runt en infälld fyllning, ljus kant uppe/vänster
function lucka(P, x0, y0, w, h, seed, F = 4) {
  const x1 = x0 + w - 1, y1 = y0 + h - 1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const inP = x >= x0 + F && x <= x1 - F && y >= y0 + F && y <= y1 - F;
    const stile = !inP && (x < x0 + F || x > x1 - F);
    let ti = (inP ? 3 : 4) + (inP || stile ? grain(x, y, seed + (inP ? 3 : 0)) : grain(y, x, seed + 7));   // ramen ljusare än den infällda fyllningen
    if (y === y0 || x === x0) ti = 5;
    else if (y === y1 || x === x1) ti = 1;
    else if (inP) {
      if (y === y0 + F || x === x0 + F) ti = 1;                     // ramens skugga på fyllningen
      else if (y === y0 + F + 1 || x === x0 + F + 1) ti = Math.min(ti, 2);
      else if (y === y1 - F || x === x1 - F) ti = 4;                // fasen nere/höger fångar ljuset
    } else if (y === y1 - 1 || x === x1 - 1) ti = Math.min(ti, 2);
    P.px(x, y, WOOD[Math.max(0, Math.min(5, ti))]);
  }
  // en kvist i fyllningen
  if (F > 2) {
    const kx = x0 + F + 4 + Math.floor(hash(seed, 1, 5) * (w - 2 * F - 10)), ky = y0 + F + 5 + Math.floor(hash(seed, 2, 5) * (h - 2 * F - 12));
    for (const [dx, dy, c] of [[-1, -2, 2], [0, -2, 2], [-2, -1, 2], [-1, -1, 1], [0, -1, 1], [1, -1, 2], [-2, 0, 2], [-1, 0, 1], [0, 0, 0], [1, 0, 1], [-1, 1, 2], [0, 1, 1], [1, 1, 4], [-1, 2, 2], [0, 2, 4]]) P.px(kx + dx, ky + dy, WOOD[c]);
  }
}
// mässingsknopp 4×4 med ljuset uppe till vänster och skugga nere till höger
const KNOPP = ['.22.', '2321', '2210', '.10.'];
function knopp(P, cx, cy) {
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (KNOPP[j][i] !== '.') P.darken(cx - 1 + i, cy - 1 + j, 1, 1, 0.62);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const ch = KNOPP[j][i]; if (ch !== '.') P.px(cx - 2 + i, cy - 2 + j, BRASS[+ch]); }
}
// skåpraden under bänken: lådor överst, luckor under, sockel
function skap(P, x0, x1, seed) {
  P.rect(x0, 153, x1 - x0 + 1, 56, WOOD[0]);
  const n = 2, dw = Math.floor((x1 - x0 + 1) / n);
  for (let d = 0; d < n; d++) {
    const dx0 = x0 + d * dw, w = (d === n - 1 ? x1 - dx0 + 1 : dw) - 1;
    lucka(P, dx0, 155, w, 11, seed + d * 5, 2);
    knopp(P, dx0 + (w >> 1), 160);
    lucka(P, dx0, 167, w, 42, seed + d * 5 + 2);
    knopp(P, d === 0 ? dx0 + w - 7 : dx0 + 6, 175);
  }
  for (let x = x0; x <= x1; x++) { P.px(x, 153, 0x24160a); P.px(x, 154, WOOD[1]); }
}
// skärbrädan (bok med ådring, tjocklek, hål att hänga den i), med eller utan kniven, och skuggan på bänken
function paintBoard(P, knife) {
  P.darken(BOARD.x1, BOARD.y0 + 2, 2, BOARD.y1 - BOARD.y0, 0.8); P.darken(BOARD.x0 + 2, BOARD.y1, BOARD.x1 - BOARD.x0 - 2, 2, 0.8);
  for (let y = BOARD.y0; y < BOARD.y1; y++) for (let x = BOARD.x0; x < BOARD.x1; x++) {
    const e = Math.min(x - BOARD.x0, BOARD.x1 - 1 - x, y - BOARD.y0, BOARD.y1 - 1 - y);
    let c;
    if (e === 0) c = BEECH[0];
    else if (y >= BOARD.y1 - 3) c = BEECH[1];
    else if (y === BOARD.y0 + 1 || x === BOARD.x0 + 1) c = BEECH[4];
    else if (x === BOARD.x1 - 2) c = BEECH[2];
    else c = BEECH[Math.max(0, Math.min(4, 3 + grain(y, x, 4, 13)))];
    P.px(x, y, c);
  }
  for (const [dx, dy, c] of [[1, 0, 0], [2, 0, 0], [0, 1, 0], [1, 1, 1], [2, 1, 1], [3, 1, 2], [0, 2, 0], [1, 2, 1], [2, 2, 2], [3, 2, 3], [1, 3, 2], [2, 3, 3]]) P.px(BOARD.x0 + 4 + dx, BOARD.y0 + 13 + dy, c === 0 ? BEECH[0] : STONE[c - 1]);
  if (!knife) return;
  const KX = BOARD.x1 - 13;
  P.darken(KX + 3, BOARD.y0 + 6, 1, 28, 0.84);
  for (let y = BOARD.y0 + 4; y < BOARD.y0 + 26; y++) { const tip = y < BOARD.y0 + 7; P.px(KX, y, tip ? STEEL[3] : STEEL[4]); P.px(KX + 1, y, STEEL[3]); if (!tip || y === BOARD.y0 + 6) P.px(KX + 2, y, STEEL[1]); }
  P.hl(KX - 1, BOARD.y0 + 26, 5, STEEL[2]);
  P.rect(KX - 1, BOARD.y0 + 27, 5, 7, 0x2a2a32); P.vl(KX - 1, BOARD.y0 + 27, 7, 0x4a4a56); P.vl(KX + 3, BOARD.y0 + 27, 7, 0x1a1a20);
  for (const y of [BOARD.y0 + 29, BOARD.y0 + 32]) P.px(KX + 1, y, STEEL[3]);
}
let BOARDC = null;
const boardClean = () => BOARDC || (BOARDC = (() => { const P = new Pix(BOARD.x1 - BOARD.x0, BOARD.y1 - BOARD.y0, BOARD.x0, BOARD.y0); paintBoard(P, false); return P.flush(); })());
// receptkortet: papper med lätt struktur, ljus kant uppe/vänster, ett vikt hörn, röd linje under rubriken,
// linjer för stegen och en röd nål – med skugga på kaklet. (Texten skrivs varje bild i drawCard.)
function paintCard(P) {
  const { x0, x1, y0, y1 } = CARD;
  for (let y = y0 + 2; y <= y1 + 1; y++) for (let x = x0 + 2; x <= x1 + 1; x++) if (x >= x1 || y >= y1) P.darken(x, y, 1, 1, 0.8);
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const ex = x1 - 1 - x, ey = y1 - 1 - y;
    if (ex + ey < 5) { if (ex + ey === 4) P.darken(x, y, 1, 1, 0.8); continue; }                  // hörnet som är vikt
    if (ex <= 5 && ey <= 5) { P.px(x, y, ex + ey === 5 ? 0xc4b494 : ex + ey < 7 ? 0xe2d4b6 : 0xd8c9a8); continue; }   // fliken
    const h = hash(x, y, 21);
    P.px(x, y, y === y0 || x === x0 ? 0xfffcf4 : ex === 0 || ey === 0 ? 0xd8ccb0 : h > 0.95 ? 0xf0e6d0 : h < 0.02 ? 0xfffaf0 : 0xfaf4e4);
  }
  P.hl(x0 + 3, y0 + 19, x1 - x0 - 7, 0xe0a0a0);
  for (let k = 0; k < 8; k++) { const y = y0 + 28 + k * 8; if (y < y1 - 1) for (let x = x0 + 3; x < x1 - 4; x++) if (x1 - 1 - x + y1 - 1 - y > 6) P.px(x, y, 0xdcd8e6); }
  const px = (x0 + x1) >> 1, RED = [0x5a0e14, 0x9a1a24, 0xd83a3a, 0xff7a6a, 0xffc0b0];
  P.darken(px, y0 + 1, 4, 3, 0.8);
  ['.33.', '3442', '2332', '.11.'].forEach((r, j) => [...r].forEach((ch, i) => ch !== '.' && P.px(px - 2 + i, y0 - 2 + j, RED[+ch])));
  P.px(px - 1, y0 - 1, 0xfff0e8);
}
// små siffror till ugnens display (3×5)
const DIG = { 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 0: ['111', '101', '101', '101', '111'] };
function paintBg() {
  const P = new Pix(FW, FH);
  // kakelväggen: vitt tunnelbanekakel med fogar, varje platta med ljus kant uppe/vänster
  for (let y = 0; y < 96; y++) for (let x = 0; x < FW; x++) {
    const row = Math.floor(y / 6), off = row & 1 ? 6 : 0, fx = (x + off) % 12, fy = y % 6;
    P.px(x, y, fy === 5 || fx === 11 ? TILE[0] : fy === 0 || fx === 0 ? TILE[3] : fy === 4 || fx === 10 ? TILE[1] : TILE[2]);
  }
  paintCard(P);
  // grytlisten (stålrör med fästen och S-krokar) + skuggan på kaklet
  P.darken(125, 22, 168, 1, 0.84);
  P.hl(124, 20, 168, STEEL[4]); P.hl(124, 21, 168, STEEL[2]);
  for (const x of [122, 291]) { P.darken(x + 1, 18, 3, 7, 0.84); P.rect(x, 17, 3, 7, STEEL[1]); P.vl(x, 17, 7, STEEL[3]); P.hl(x, 23, 3, STEEL[0]); }
  for (const k of ['gryta1', 'gryta2', 'panna1', 'panna2']) { const x = RACK[k].x; P.vl(x, 22, 4, STEEL[1]); P.px(x + 1, 25, STEEL[0]); P.px(x - 1, 22, STEEL[3]); }
  // redskapslisten till höger: slev, visp, stekspade och en rutig grytlapp
  P.darken(301, 22, 62, 1, 0.84);
  P.hl(300, 20, 62, STEEL[4]); P.hl(300, 21, 62, STEEL[2]);
  for (const x of [298, 361]) { P.darken(x + 1, 18, 3, 7, 0.84); P.rect(x, 17, 3, 7, STEEL[1]); P.vl(x, 17, 7, STEEL[3]); P.hl(x, 23, 3, STEEL[0]); }
  //   slev
  P.darken(310, 24, 1, 16, 0.84); shadeEll(P, 311.5, 44, 3.5, 2.6, 0.84);
  P.vl(308, 22, 18, STEEL[3]); P.vl(309, 22, 18, STEEL[1]);
  for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++) if ((x / 3.5) ** 2 + (y / 2.6) ** 2 <= 1) P.px(309 + x, 42 + y, y < 0 ? (x < 0 ? STEEL[4] : STEEL[3]) : x < 1 ? STEEL[2] : STEEL[1]);
  P.hl(307, 41, 4, STEEL[0]);
  //   vispen
  P.darken(324, 24, 1, 8, 0.84); shadeEll(P, 325, 40, 3.6, 7.2, 0.9);
  P.vl(322, 22, 10, 0x4a4a56); P.vl(323, 22, 10, 0x2a2a32); P.px(322, 22, 0x8a8a98);
  for (let a = 0; a < 64; a++) { const th = a / 64 * Math.PI * 2, x = Math.round(322.5 + Math.cos(th) * 3.2), y = Math.round(39 + Math.sin(th) * 7); P.px(x, y, Math.cos(th) < -0.2 ? STEEL[4] : Math.cos(th) > 0.3 ? STEEL[1] : STEEL[3]); }
  P.vl(322, 33, 13, STEEL[3]); P.vl(323, 33, 13, STEEL[2]);
  //   stekspaden (trähandtag, svart blad med spår)
  P.darken(337, 24, 2, 22, 0.84);
  P.vl(335, 22, 14, WOOD[4]); P.vl(336, 22, 14, WOOD[2]); P.px(335, 23, WOOD[0]); P.px(336, 23, WOOD[0]);
  P.rect(333, 36, 6, 9, 0x2a2a32); P.vl(333, 36, 9, 0x5a5a66); P.hl(333, 36, 6, 0x4a4a56); P.hl(334, 44, 5, 0x1a1a20);
  for (const x of [335, 337]) P.vl(x, 38, 5, 0x14141a);
  //   grytlappen (röd och gräddvit ruta)
  P.darken(349, 26, 11, 11, 0.84);
  P.vl(352, 22, 3, 0xa82a2a); P.vl(354, 22, 3, 0xa82a2a); P.hl(352, 22, 3, 0xd84a4a);
  for (let y = 25; y < 35; y++) for (let x = 348; x < 358; x++) {
    const e = x === 348 || y === 25 ? 1 : x === 357 || y === 34 ? -1 : 0;
    const chk = ((x - 348) >> 1) + ((y - 25) >> 1) & 1;
    P.px(x, y, e < 0 ? 0x7a1e1e : e > 0 ? (chk ? 0xf06a5a : 0xfffaf0) : chk ? 0xc83a3a : 0xf4ead8);
  }
  // hyllan för formen (till höger) med konsoler och skugga på kaklet
  const hylla = (x0, x1, y) => {
    P.darken(x0 + 1, y + 3, x1 - x0, 2, 0.84);
    P.hl(x0, y, x1 - x0, WOOD[5]); P.hl(x0, y + 1, x1 - x0, WOOD[3]); P.hl(x0, y + 2, x1 - x0, WOOD[1]);
    P.px(x0, y + 1, WOOD[4]); P.px(x1 - 1, y + 1, WOOD[2]);
    for (let x = x0; x < x1; x += 7) P.px(x + (x * 3 % 5), y + 1, WOOD[2]);   // ådringen i hyllkanten
  };
  const konsol = (x, y) => {
    P.darken(x + 2, y + 1, 1, 6, 0.8);
    for (let k = 0; k < 6; k++) { P.px(x, y + k, STEEL[k < 1 ? 3 : 1]); P.px(x + 1, y + k, STEEL[0]); }
    for (let k = 0; k < 4; k++) P.px(x - 1 - k, y + 4 - k - 1, k === 3 ? STEEL[0] : STEEL[1]);
  };
  hylla(312, 380, 62); for (const x of [320, 374]) konsol(x, 65);
  // ingredienshyllan
  hylla(SHELF.x0, SHELF.x1, SHELF.y); for (const x of [SHELF.x0 + 8, SHELF.x1 - 8]) konsol(x, SHELF.y + 3);
  // eluttaget på stänkskyddet
  P.darken(334, 83, 12, 9, 0.86);
  P.rect(332, 81, 12, 9, 0xfff8ec); P.hl(332, 81, 12, 0xffffff); P.vl(332, 81, 9, 0xffffff); P.hl(333, 89, 11, 0xc8c0b2); P.vl(343, 82, 8, 0xc8c0b2);
  for (const sx of [334, 339]) { P.rect(sx, 83, 4, 4, 0xe2dccf); P.hl(sx, 83, 4, 0xb0a898); P.px(sx + 1, 85, 0x5a5048); P.px(sx + 2, 85, 0x5a5048); }

  // bänkskivan: ljus sten med kontaktskugga mot väggen, glesa korn och en framkant i tre toner
  for (let y = 96; y < 149; y++) for (let x = 0; x < FW; x++) {
    let c = y === 96 ? STONE[0] : y < 99 ? STONE[1] : STONE[2];
    const h = hash(x, y, 11);
    if (y > 98) { if (h > 0.972) c = STONE[1]; else if (h < 0.02) c = STONE[3]; else if (h > 0.955 && hash(x + 1, y, 11) > 0.6) c = STONE[1]; }
    P.px(x, y, c);
  }
  P.hl(0, 149, FW, STONE[4]); P.hl(0, 150, FW, STONE[3]); P.hl(0, 151, FW, STONE[2]); P.hl(0, 152, FW, STONE[0]);
  // skåpen under: lådor och luckor med ådring och mässingsknoppar, mörk sockel
  skap(P, 0, 137, 3); skap(P, 252, FW - 1, 11);
  for (let x = 0; x < FW; x++) { P.px(x, 209, 0x120a04); for (let y = 210; y < FH; y++) P.px(x, y, y === FH - 1 ? 0x1a100a : 0x2a1a0e); }

  // spishällen: svart glas i en stålram, reflexer i platta band, plattorna med ringar i tre toner
  for (let y = 100; y < 148; y++) for (let x = 138; x < 252; x++) {
    let c = GLASS[1];
    const u = (x - 140) + (y - 102) * 1.8;
    if (x < 214 && ((u >= 8 && u < 13) || (u >= 17 && u < 19))) c = GLASS[2];
    if (y === 100 || x === 138) c = STEEL[3];
    else if (y === 147 || x === 251) c = STEEL[1];
    else if (y === 101 || x === 139) c = GLASS[0];
    P.px(x, y, c);
  }
  for (let x = 141; x < 151; x++) P.px(x, 102, GLASS[3]);
  for (const b of BURN) {
    for (let y = -7; y <= 7; y++) for (let x = -18; x <= 18; x++) if ((x / 17) ** 2 + (y / 6.5) ** 2 <= 1) P.px(b.x + x, b.y + y, GLASS[0]);
    for (const [rx, ry, ton] of [[17, 6.5, 0], [16.2, 6, 0], [12.5, 4.6, 1], [6, 2.2, 2]]) {
      for (let a = 0; a < 160; a++) {
        const th = a / 160 * Math.PI * 2, lit = -(Math.cos(th) * 0.5 + Math.sin(th));
        const c = ton === 2 ? GLASS[2] : lit > 0.35 ? GLASS[4 - ton] : lit > -0.35 ? GLASS[3 - ton] : GLASS[2];
        P.px(Math.round(b.x + Math.cos(th) * rx), Math.round(b.y + Math.sin(th) * ry), c);
      }
    }
  }
  // panelen med vreden (vreden ritas varje bild) och en liten display i mitten
  P.hl(138, 152, 114, 0x6a6a78); P.rect(138, 153, 114, 10, 0x2e2e38); P.hl(138, 163, 114, 0x1c1c22); P.vl(138, 153, 10, 0x4a4a56); P.vl(251, 153, 10, 0x1c1c22);
  P.rect(186, 154, 21, 7, 0x0e1a14); P.hl(186, 154, 21, 0x1a1a20); P.vl(186, 154, 7, 0x1a1a20); P.hl(186, 160, 21, 0x5a5a66);
  [1, 2, ':', 0, 0].reduce((x, ch) => {
    if (ch === ':') { P.px(x, 156, 0x3ac070); P.px(x, 158, 0x3ac070); return x + 2; }
    DIG[ch].forEach((r, j) => [...r].forEach((b, i) => b === '1' && P.px(x + i, 155 + j, 0x3ac070))); return x + 4;
  }, 188);
  // ugnen: huset i stål, luckan med handtag, glasfönster med glans, galler och lampa, ventilationsspår
  P.rect(138, 164, 114, 45, 0x2a2a34); P.vl(138, 164, 45, 0x5a5a68); P.vl(251, 164, 45, 0x1c1c22);
  P.vl(139, 164, 3, 0x3a3a46);
  for (let y = 165; y < 209; y++) for (let x = OVEN.x0; x < OVEN.x1; x++) {
    P.px(x, y, y === 165 ? 0x7a7a88 : x === OVEN.x0 ? 0x5a5a68 : y === 208 || x === OVEN.x1 - 1 ? 0x22222a : 0x3e3e4a);
  }
  P.darken(149, 170, 92, 2, 0.7);
  P.hl(148, 167, 92, STEEL[4]); P.hl(148, 168, 92, STEEL[3]); P.hl(148, 169, 92, STEEL[1]); P.vl(148, 167, 3, STEEL[2]); P.vl(239, 167, 3, STEEL[0]);
  for (const x of [150, 236]) P.rect(x, 170, 2, 1, STEEL[0]);
  const WX0 = OVEN.x0 + 10, WX1 = OVEN.x1 - 10, WY0 = OVEN.y0 + 10, WY1 = OVEN.y0 + 40;
  P.box(WX0 - 1, WY0 - 1, WX1 - WX0 + 2, WY1 - WY0 + 2, 0x14141a); P.hl(WX0 - 1, WY1 + 1, WX1 - WX0 + 2, 0x5a5a68); P.vl(WX1 + 1, WY0 - 1, WY1 - WY0 + 3, 0x5a5a68);
  for (let y = WY0; y < WY1; y++) for (let x = WX0; x < WX1; x++) {
    const back = x >= WX0 + 5 && x < WX1 - 5 && y >= WY0 + 3 && y < WY1 - 3;
    let c = back ? GLASS[1] : GLASS[0];
    if (y === WY0 + 15 && x > WX0 + 1 && x < WX1 - 2) c = GLASS[3];         // gallret
    else if (y === WY0 + 16 && x > WX0 + 1 && x < WX1 - 2) c = GLASS[0];
    const u = (x - WX0) + (y - WY0) * 1.4;
    if ((u >= 3 && u < 7) || (u >= 10 && u < 12)) c = GLASS[3];             // glansen på glaset
    else if (u >= 108 && u < 111) c = GLASS[2];
    P.px(x, y, c);
  }
  for (let x = WX0 + 4; x < WX1 - 4; x += 6) P.vl(x, WY0 + 13, 2, GLASS[2]);
  P.rect(WX1 - 8, WY0 + 1, 3, 2, 0x8a7a4a); P.px(WX1 - 8, WY0 + 1, 0xe0c878);  // lampan
  for (let x = 150; x < 238; x += 6) { P.rect(x, 205, 3, 1, 0x14141a); P.rect(x, 206, 3, 1, 0x5a5a66); }
  for (let x = 138; x < 252; x++) { P.px(x, 209, 0x0e0e12); for (let y = 210; y < FH; y++) P.px(x, y, y === FH - 1 ? 0x16161c : 0x202028); }

  // diskhon: stålho i bänken – kant, skuggade väggar uppe/vänster, ljusa nere/höger, botten med silen
  for (let y = SINK.y0; y < SINK.y1; y++) for (let x = SINK.x0; x < SINK.x1; x++) {
    const ix = x - SINK.x0, iy = y - SINK.y0, rx = SINK.x1 - 1 - x, ry = SINK.y1 - 1 - y, e = Math.min(ix, iy, rx, ry);
    let c;
    if (e === 0) c = STONE[0];
    else if (e === 1) c = ix === 1 || iy === 1 ? STEEL[4] : STEEL[3];
    else if (e === 2) c = STEEL[3];
    else if (e < 6) c = iy === e ? STEEL[0] : ix === e ? STEEL[1] : ry === e ? STEEL[4] : STEEL[3];
    else c = iy < 9 || ix < 8 ? 0x868c96 : STEEL[2];
    P.px(x, y, c);
  }
  for (let y = -2; y <= 2; y++) for (let x = -4; x <= 4; x++) { const d = (x / 4.4) ** 2 + (y / 2.4) ** 2; if (d <= 1) P.px(290 + x, 133 + y, d > 0.55 ? (y < 0 ? STEEL[1] : STEEL[3]) : (x + y) & 1 ? 0x2e323a : 0x4a4e56); }
  // kranen: pelare och pip i fyra toner, spak, fot och skugga
  P.darken(291, 89, 2, 11, 0.82); P.darken(289, 88, 14, 1, 0.82); shadeEll(P, 292, 104.5, 7, 1.6, 0.8);
  for (let y = 86; y < 101; y++) [STEEL[4], STEEL[3], STEEL[2], STEEL[1]].forEach((c, i) => P.px(287 + i, y, c));
  for (let x = 287; x < 302; x++) [STEEL[4], STEEL[3], STEEL[2], STEEL[1]].forEach((c, j) => P.px(x, 84 + j, x === 287 && j === 0 ? TILE[2] : c));
  P.rect(299, 88, 3, 3, STEEL[2]); P.vl(299, 88, 3, STEEL[3]); P.vl(301, 88, 3, STEEL[1]); P.hl(299, 91, 3, STEEL[0]);
  P.darken(294, 98, 1, 2, 0.8); P.rect(291, 96, 3, 4, STEEL[2]); P.vl(291, 96, 4, STEEL[4]); P.vl(293, 96, 4, STEEL[1]); P.hl(291, 96, 3, STEEL[3]);   // spaken på foten
  P.hl(284, 100, 10, STEEL[4]); P.hl(283, 101, 12, STEEL[3]); P.hl(283, 102, 12, STEEL[2]); P.hl(284, 103, 10, STEEL[1]);

  paintBoard(P, true);
  // markskuggorna under bunken och tallriken (de ritas varje bild ovanpå)
  shadeEll(P, BOWL.x + 2, BOWL.y + 5, 15, 3, 0.8);
  shadeEll(P, PLATE.x + 2, PLATE.y + 2, 21, 9, 0.8);
  // mixerns fot: svart plast med kromrand, vred, röd knapp och en lampa (lyser när den mixar), skugga på bänken
  P.darken(MIXER.x - 7, MIXER.y + 1, 17, 2, 0.8); P.darken(MIXER.x + 8, MIXER.y - 6, 2, 7, 0.8);
  for (let y = MIXER.y - 8; y < MIXER.y; y++) for (let x = MIXER.x - 8; x < MIXER.x + 8; x++) {
    const top = y === MIXER.y - 8;
    if (top && (x === MIXER.x - 8 || x === MIXER.x + 7)) continue;
    P.px(x, y, top ? 0x6a6a78 : y === MIXER.y - 6 ? (x < MIXER.x - 4 ? STEEL[4] : STEEL[3]) : y === MIXER.y - 1 ? 0x1a1a20 : x === MIXER.x - 8 ? 0x4a4a56 : x === MIXER.x + 7 ? 0x1a1a20 : y === MIXER.y - 7 ? 0x3a3a46 : 0x2a2a32);
  }
  for (const [dx, dy, c] of [[-5, -5, 3], [-4, -5, 2], [-5, -4, 2], [-4, -4, 1], [-6, -4, 4], [-5, -3, 1]]) P.px(MIXER.x + dx, MIXER.y + dy, STEEL[c]);
  P.rect(MIXER.x - 1, MIXER.y - 4, 3, 2, 0xd84a3a); P.px(MIXER.x - 1, MIXER.y - 4, 0xff9a8a); P.hl(MIXER.x - 1, MIXER.y - 2, 3, 0x8a2a20);
  P.rect(MIXER.x + 4, MIXER.y - 4, 2, 1, 0x1a3a22);
  // salt- och pepparkvarnen mellan spisen och diskhon
  shadeEll(P, 258.5, 109, 4.5, 1.4, 0.8);
  for (const [x0, pal] of [[253, [0xfffaf0, 0xe4ddcf, 0xb0a898]], [257, [0xb27a40, 0x7a4c26, 0x4a2c14]]]) {
    for (let y = 99; y < 109; y++) pal.forEach((c, i) => P.px(x0 + i, y, y === 108 ? pal[2] : y === 101 ? STEEL[2] : c));
    P.px(x0 + 1, 98, pal[1]);
  }
  // olivoljan längst till höger
  shadeEll(P, 377.5, 113, 5, 1.5, 0.8);
  P.rect(375, 95, 2, 2, WOOD[3]); P.px(375, 95, WOOD[5]);
  for (let y = 97; y < 113; y++) {
    const w = y < 101 ? [375, 376] : [373, 374, 375, 376, 377, 378];
    w.forEach((x, i) => P.px(x, y, i === 0 ? 0x8aa84a : i === w.length - 1 ? 0x2a4210 : i === 1 && y > 101 ? 0xb8d070 : 0x5a7a2a));
  }
  P.rect(373, 104, 6, 4, 0xfff8ec); P.hl(373, 105, 6, 0xc83a3a); P.vl(378, 104, 4, 0xd8cfbe); P.hl(373, 112, 6, 0x2a4210);
  return P.flush();
}

// ================= kärlen och maten =================
// (Carl 2026-12-22: «rita om allt i köket» – kärlen är riktiga föremål i 3/4-vy med ljuset uppifrån vänster:
// emaljgrytor med stålkant och öron, en svart stekpanna med träskaft och en i koppar, en ugnsform i keramik,
// en stålbunke, en mixerkanna i glas och en tallrik med blå rand. Kroppen målas en gång och cachas. Maten
// läggs i öppningen mellan kroppen och den främre kanten: vatten som kokar, sås, smet och bitar som byter
// färg när de steks – i råvarans egna toner (ravaraPal), cachat per tillstånd så att varje bild är billig.)
const SO = 0x2a1f3a;
const selC = (c, f = 0.42) => mix(mul(c, f), SO, 0.3);              // sel-out: grannfärgen, mörk och lila-dragen
const MEMO = new Map();
const memo = (k, fn) => { let v = MEMO.get(k); if (v === undefined) { v = fn(); MEMO.set(k, v); } return v; };
// en liten bild med ankarpunkt (ax, ay): fn ritar i koordinater relativt ankaret
function spr(w, h, ax, ay, fn) { const P = new Pix(w, h, -ax, -ay); fn(P); const cv = P.flush(); cv.ax = ax; cv.ay = ay; return cv; }
const put = (c, cv, x, y) => c.drawImage(cv, Math.round(x) - cv.ax, Math.round(y) - cv.ay);
const NB4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// konturen: varje tom pixel bredvid något ritat får grannens mörka ton (keep(x, y) kan välja bort pixlar)
function contour(P, keep, f = 0.42) {
  const { w, h, d } = P, A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127, add = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (A(x, y)) continue;
    for (const [dx, dy] of NB4) if (A(x + dx, y + dy)) {
      if (!keep || keep(x + P.ox, y + P.oy)) { const i = ((y + dy) * w + x + dx) * 4; add.push((y * w + x) * 4, (d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); }
      break;
    }
  }
  for (let k = 0; k < add.length; k += 2) { const o = selC(add[k + 1], f), j = add[k]; d[j] = (o >> 16) & 255; d[j + 1] = (o >> 8) & 255; d[j + 2] = o & 255; d[j + 3] = 255; }
}
const ENAMEL = { gryta1: [0x5a0c16, 0x9a1a24, 0xcc3236, 0xee6454, 0xffac94], gryta2: [0x14245a, 0x22429c, 0x3262ca, 0x5c92ec, 0xaacdff] };
const CREAM = [0xa09682, 0xc8bea8, 0xe2dac8, 0xf3eee0, 0xfffaf0];
const IRON = [0x141418, 0x22222a, 0x32323c, 0x4a4a58, 0x6e6e7e];
const COPPER = [0x5a2810, 0x8e481e, 0xc06c2c, 0xe49850, 0xffd29c];
const BLUE = [0x1a3a7a, 0x2a5aa8, 0x3a7ad0, 0x6aa0e8, 0xa8c8ff];
const PLATEW = [0x9c98aa, 0xc8c8d6, 0xe4e4ee, 0xf4f4f8, 0xfffcf6];
const WATER = [0x1c4886, 0x2a66b2, 0x4686d2, 0x76b0ec, 0xc6e4ff];
const CLOUDY = WATER.map((c) => mix(c, 0xdfe6e8, 0.24));            // vatten med stärkelse i (pasta, ris, potatis)
const GOLD = [0x8a4a08, 0xc87a10, 0xf0b020, 0xffd848, 0xfff2b0];
const VSIZE = { gryta: { rx: 13, ry: 4.5, h: 15 }, panna: { rx: 15, ry: 5.5, h: 5 }, form: { rx: 15, ry: 5, h: 6 }, skal: { rx: 14, ry: 5, h: 10 }, mixer: { rx: 7, ry: 2.5, h: 26 }, tallrik: { rx: 20, ry: 8.5, h: 2 } };
const r1 = (c, x, y, w, h, col) => { c.fillStyle = typeof col === 'number' ? css(col) : col; c.fillRect(Math.round(x), Math.round(y), w, h); };
// en ton ur rampen: platta band, dither bara i en smal övergång mellan två toner (annars blir ytan brusig)
const tone = (pal, v, x, y) => { const t = Math.max(0, Math.min(0.999, v)) * (pal.length - 1), i = Math.floor(t), f = (t - i - 0.3) / 0.4; return pal[Math.min(pal.length - 1, i + (f > bayer(x, y) ? 1 : 0))]; };
const rimLit = (x, y, rx, ry) => 0.56 - (x / rx) * 0.24 - (y / ry) * 0.3;
function avgRamp(rs) {
  return [0, 1, 2, 3, 4].map((i) => { let r = 0, g = 0, b = 0; for (const p of rs) { r += (p[i] >> 16) & 255; g += (p[i] >> 8) & 255; b += p[i] & 255; } const n = rs.length; return (((r / n) | 0) << 16) | (((g / n) | 0) << 8) | ((b / n) | 0); });
}

// ---- kropparna (body ritas före maten, front = kanten framtill, efter maten) ----
// grytan: emalj i fem toner med glans till vänster, stålkant, vit emalj inuti, öron i stål
function potArt(id) {
  return memo('pot' + id, () => {
    const pal = ENAMEL[id], rx = 13, ry = 4.5, h = 14;
    const inTop = (x, y) => (x / (rx + 0.5)) ** 2 + (y / (ry + 0.5)) ** 2 <= 1, inIn = (x, y) => (x / (rx - 1.2)) ** 2 + (y / (ry - 1.1)) ** 2 <= 1;
    const EAR = ['3321', '2..0', '1100'];
    const paint = (P, front) => {
      for (let y = -6; y <= 20; y++) for (let x = -rx; x <= rx; x++) {
        const e = Math.sqrt(Math.max(0, 1 - (x / (rx + 0.5)) ** 2)), bot = h + Math.round(ry * 0.8 * e);
        if (inTop(x, y)) {
          if (!inIn(x, y)) { if (!front || y > 0) P.px(x, y, tone(STEEL, rimLit(x, y, rx, ry) + (y > 0 ? 0.12 : 0.1), x, y)); }
          else if (!front) P.px(x, y, tone(CREAM, 0.84 - (y + ry) / (2 * ry) * 0.62 + x / rx * 0.16, x, y));
        } else if (!front && y > 0 && y <= bot) {
          const nx = x / rx;
          let v = 0.62 - nx * 0.34 - y / h * 0.08;
          if (nx > -0.66 && nx < -0.44) v += 0.32;                  // glansen
          else if (nx > 0.52 && nx < 0.64) v += 0.1;                // reflex från höger
          if (y <= Math.ceil(ry * e) + 1) v -= 0.2;                 // kantens skugga på emaljen
          if (y >= bot - 1) v -= 0.24;
          P.px(x, y, tone(pal, v, x, y));
        }
      }
      if (front) return;
      EAR.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; P.px(rx + 1 + i, 2 + j, STEEL[+ch]); P.px(-rx - 1 - i, 2 + j, STEEL[Math.min(4, +ch + 1)]); }));
      contour(P);
    };
    return { body: spr(40, 30, 20, 7, (P) => paint(P, false)), front: spr(40, 30, 20, 7, (P) => paint(P, true)) };
  });
}
// grytan som hänger på listen: en tunn bygel från kroken till öronen
const bailArt = () => memo('bail', () => spr(36, 14, 18, 8, (P) => { P.line(0, -7, -15, 2, STEEL[3]); P.line(0, -7, 15, 2, STEEL[1]); P.px(0, -7, STEEL[4]); }));
// stekpannorna: svart stål med träskaft, koppar med mässingsskaft; låg kant, botten inuti
function panArt(id) {
  return memo('pan' + id, () => {
    const cu = id === 'panna2', ext = cu ? COPPER : IRON, inn = cu ? STEEL : [0x18181e, 0x24242c, 0x30303a, 0x444452, 0x62626f];
    const rx = 15, ry = 5.5;
    const inTop = (x, y) => (x / (rx + 0.5)) ** 2 + (y / (ry + 0.5)) ** 2 <= 1, inIn = (x, y) => (x / (rx - 1)) ** 2 + (y / (ry - 0.9)) ** 2 <= 1;
    const paint = (P, front) => {
      for (let y = -6; y <= 10; y++) for (let x = -rx; x <= rx; x++) {
        const e = Math.sqrt(Math.max(0, 1 - (x / (rx + 0.5)) ** 2)), eb = Math.sqrt(Math.max(0, 1 - (x / (rx - 1.5)) ** 2));
        const bot = Math.abs(x) < rx - 1.5 ? 3 + Math.round(4.6 * eb) : Math.round(ry * e) + 1;
        if (inTop(x, y)) {
          if (!inIn(x, y)) { if (!front || y > 0) P.px(x, y, tone(ext, rimLit(x, y, rx, ry) + 0.2, x, y)); }
          else if (!front) {
            const fl = (x / (rx - 3)) ** 2 + ((y - 2) / (ry - 1.8)) ** 2 <= 1;
            const v = fl ? (cu ? 0.5 : 0.34) - x / rx * 0.08 - y / ry * 0.06 + (!cu && hash(x, y, 3) > 0.93 ? 0.1 : 0) : 0.62 + x / rx * 0.24 - y / ry * 0.1;
            P.px(x, y, tone(inn, v, x, y));
          }
        } else if (!front && y > 0 && y <= bot) {
          const nx = x / rx;
          let v = 0.52 - nx * 0.3;
          if (nx > -0.68 && nx < -0.46) v += 0.3;
          if (y >= bot) v -= 0.22;
          P.px(x, y, tone(ext, v, x, y));
        }
      }
      if (front) return;
      // skaftet: stiger lite åt höger, med ett hål att hänga i längst ut
      for (let k = 0; k <= 14; k++) {
        const x = rx - 1 + k, y0 = -1 - Math.floor(k / 6), wood = !cu && k > 5;
        const col = wood ? [WOOD[5], WOOD[3], WOOD[1]] : cu ? [BRASS[3], BRASS[2], BRASS[1]] : k === 5 ? [STEEL[2], STEEL[1], STEEL[0]] : [STEEL[4], STEEL[2], STEEL[0]];
        for (let j = 0; j < 3; j++) { if ((k === 12 && j === 1) || (k === 14 && j !== 1)) continue; P.px(x, y0 + j, col[j]); }
      }
      P.px(rx, -1, cu ? BRASS[3] : STEEL[4]); P.px(rx + 2, -1, cu ? BRASS[3] : STEEL[4]);   // nitarna
      contour(P);
    };
    return { body: spr(50, 20, 18, 8, (P) => paint(P, false)), front: spr(50, 20, 18, 8, (P) => paint(P, true)) };
  });
}
// ugnsformen: rektangulär keramikform med rundade hörn, blå rand och små grepp på kortsidorna
const inRR = (x, y, hw, hh, r) => { const dx = Math.max(0, Math.abs(x) - (hw - r)), dy = Math.max(0, Math.abs(y) - (hh - r)); return dx * dx + dy * dy <= r * r + 0.4; };
function formArt() {
  return memo('form', () => {
    const topY = {}; for (let x = -16; x <= 16; x++) { topY[x] = -99; for (let y = -6; y <= 6; y++) if (inRR(x, y, 15, 5, 3)) topY[x] = y; }
    const paint = (P, front) => {
      for (let y = -6; y <= 12; y++) for (let x = -16; x <= 16; x++) {
        if (inRR(x, y, 15, 5, 3)) {
          if (!inRR(x, y, 13.6, 3.8, 2.2)) { if (!front || y > 0) P.px(x, y, tone(CREAM, rimLit(x, y, 15, 5) + 0.24, x, y)); }
          else if (!front) { const fl = inRR(x, y - 2, 12.6, 3.2, 1.8); P.px(x, y, tone(CREAM, fl ? 0.4 - x / 15 * 0.08 : 0.6 + x / 15 * 0.14, x, y)); }
        } else if (!front && y > 0 && topY[x] > -99) {
          const k = y - topY[x];
          if (k < 1 || k > 5 || Math.abs(x) > 15 - Math.floor((k - 1) / 2)) continue;
          const v = 0.62 - x / 15 * 0.26 - k * 0.04 - (k === 1 ? 0.12 : 0) - (k === 5 ? 0.25 : 0);
          P.px(x, y, tone(k === 3 || k === 4 ? BLUE : CREAM, v, x, y));
        }
      }
      if (front) return;
      for (const s of [-1, 1]) for (let j = -1; j <= 1; j++) for (let i = 0; i < 2; i++) P.px(s * (16 + i), j, tone(CREAM, 0.74 - j * 0.2 - (s > 0 ? 0.16 : 0), i, j));
      contour(P);
    };
    return { body: spr(40, 22, 20, 8, (P) => paint(P, false)), front: spr(40, 22, 20, 8, (P) => paint(P, true)) };
  });
}
// bunken: halvklot i blankt stål med ränder av reflexer och en rullad kant
function bowlArt() {
  return memo('skal', () => {
    const inTop = (x, y) => (x / 14.5) ** 2 + (y / 5.5) ** 2 <= 1, inIn = (x, y) => (x / 12.8) ** 2 + (y / 4) ** 2 <= 1;
    const paint = (P, front) => {
      for (let y = -6; y <= 13; y++) for (let x = -15; x <= 15; x++) {
        if (inTop(x, y)) {
          if (!inIn(x, y)) { if (!front || y > 0) P.px(x, y, tone(STEEL, rimLit(x, y, 14, 5) + 0.3, x, y)); }
          else if (!front) {
            const nx = x / 12.8, ny = y / 4;
            let v = 0.3 + nx * 0.2 - ny * 0.08;
            if (nx > 0.32 && nx < 0.5) v += 0.22;
            P.px(x, y, tone(STEEL, v, x, y));
          }
        } else if (!front && y > 0 && (x / 14.5) ** 2 + (y / 11.5) ** 2 <= 1) {
          const nx = x / 14;
          let v = 0.64 - nx * 0.3 - y / 11 * 0.16;
          if (nx > -0.7 && nx < -0.46) v += 0.3; else if (nx > 0.6) v += 0.08;
          P.px(x, y, tone(STEEL, v, x, y));
        } else if (!front && y === 12 && Math.abs(x) <= 5) P.px(x, y, x < -2 ? STEEL[2] : STEEL[1]);
      }
      if (!front) contour(P);
    };
    return { body: spr(36, 24, 18, 8, (P) => paint(P, false)), front: spr(36, 24, 18, 8, (P) => paint(P, true)) };
  });
}
// tallriken: vit med blå rand, en grund mitt med skugga uppe till vänster, kanten syns framtill
function plateArt() {
  return memo('tallrik', () => ({ body: spr(48, 24, 24, 11, (P) => {
    for (let y = -10; y <= 12; y++) for (let x = -21; x <= 21; x++) {
      if ((x / 20.5) ** 2 + (y / 9) ** 2 <= 1) {
        const wl = (x / 13) ** 2 + (y / 5.4) ** 2;
        let v, pal = PLATEW;
        if (wl <= 1) {
          v = 0.54;
          if (((x + 1.3) / 13) ** 2 + ((y + 1.1) / 5.4) ** 2 > 1) v -= 0.24;
          else if (((x - 1.2) / 13) ** 2 + ((y - 1) / 5.4) ** 2 > 1) v += 0.22;
        } else {
          const b = (x / 17) ** 2 + (y / 7.2) ** 2;
          v = 0.72 - (x / 20) * 0.16 - (y / 9) * 0.26;
          if (b <= 1 && b >= 0.84) { P.px(x, y, v > 0.72 ? BLUE[3] : v > 0.6 ? BLUE[2] : BLUE[1]); continue; }   // den blå randen
        }
        P.px(x, y, tone(pal, v, x, y));
      } else if (y > 0 && Math.abs(x) <= 20 && y <= Math.floor(9 * Math.sqrt(Math.max(0, 1 - (x / 20.5) ** 2))) + 1) P.px(x, y, PLATEW[1]);
    }
    contour(P);
  }), front: null }));
}
// mixerkannan: glas som man ser igenom (glest dither), lock, handtag och mätstreck
const jw = (y) => Math.round(7 - y * 1.5 / 25);
function jugArt() {
  return memo('jug', () => spr(26, 36, 11, 7, (P) => {
    for (let y = 0; y <= 25; y++) {
      const w = jw(y);
      for (let x = -w; x <= w; x++) {
        if (y >= 23) { P.px(x, y, x === -w ? 0xf0f8fc : x === w ? 0x7a96a8 : y === 23 ? 0xe4f2f8 : 0xb4ccd8); continue; }
        if (x === -w) P.px(x, y, 0xf4fbff);
        else if (x === w) P.px(x, y, 0x7a98ac);
        else if (x === -w + 2 && y > 2 && y < 21) P.px(x, y, 0xffffff, 0.85);
        else if (x === -w + 3 && y > 4 && y < 11) P.px(x, y, 0xffffff, 0.5);
        else if (x === w - 1 && y % 5 === 2 && y > 4 && y < 22) P.px(x, y, 0x7e9cb0);
        else if (bayer(x + 7, y) < 0.07) P.px(x, y, 0xdcecf4, 0.9);
      }
    }
    for (let x = -8; x <= 8; x++) { P.px(x, -3, x < -5 ? 0x6a6a7a : 0x4a4a58); P.px(x, -2, 0x2e2e38); P.px(x, -1, 0x1e1e26); }   // locket
    for (let x = -2; x <= 2; x++) { P.px(x, -5, x < 0 ? 0x6a6a7a : 0x5a5a6a); P.px(x, -4, 0x3a3a46); }
    for (let x = 8; x <= 10; x++) { P.px(x, 3, 0x4a4a58); P.px(x, 4, 0x2a2a34); P.px(x - (x === 8 ? 1 : 0), 17, 0x3a3a46); P.px(x, 18, 0x22222a); }   // handtaget
    P.px(7, 17, 0x3a3a46); P.px(7, 18, 0x22222a);
    for (let y = 5; y <= 16; y++) { P.px(9, y, 0x4a4a58); P.px(10, y, 0x22222a); }
    for (let x = -6; x <= 6; x++) { P.px(x, 26, x < -3 ? 0x7a7a88 : 0x3a3a46); P.px(x, 27, 0x22222a); }   // kragen mot foten
  }));
}
// mixerns kniv i botten (syns genom glaset när kannan är tom), och när den snurrar
const bladeArt = (spin) => memo('blad' + spin, () => spr(12, 4, 6, 1, (P) => {
  if (spin) { for (let x = -5; x <= 5; x++) if (bayer(x + 6, 0) < 0.6) P.px(x, 0, STEEL[3]); P.hl(-3, 1, 7, STEEL[2]); P.px(0, 0, STEEL[4]); }
  else { P.line(-4, -1, 4, 1, STEEL[3]); P.line(-4, 1, 4, -1, STEEL[2]); P.px(0, 0, STEEL[4]); P.vl(0, 1, 2, STEEL[1]); }
}));

// ---- maten ----
// öppningens insida per kärl (x, y relativt mitten). Ytan på djupet d syns där den och öppningen överlappar.
const SHAPE = { gryta: { rx: 11.8, ry: 3.4 }, panna: { rx: 13.6, ry: 4.4 }, skal: { rx: 12.6, ry: 3.9 }, form: { rx: 13.4, ry: 3.6, rr: 2 }, formi: { rx: 10.4, ry: 2.4, rr: 1.4 }, tallrik: { rx: 12, ry: 4.8 }, tallriki: { rx: 8.5, ry: 3.2 } };
const inS = (S, x, y) => (S.rr ? inRR(x, y, S.rx, S.ry, S.rr) : (x / S.rx) ** 2 + (y / S.ry) ** 2 <= 1);
function region(kind, d) {
  return memo(`rg${kind}:${d}`, () => {
    const S = SHAPE[kind], X = Math.ceil(S.rx), Y = Math.ceil(S.ry), ok = (x, y) => inS(S, x, y) && inS(S, x, y - d), px = [];
    for (let y = -Y; y <= Y; y++) for (let x = -X; x <= X; x++) if (ok(x, y)) px.push([x, y]);
    // platserna för bitarna: inte för nära kanten, i en blandad men fast ordning
    const slots = px.filter(([x, y]) => ok(x - 1, y) && ok(x + 2, y) && ok(x, y - 1) && ok(x, y + 1)).map(([x, y]) => [x, y, hash(x, y, 77)]).sort((a, b) => a[2] - b[2]);
    return { px, slots, ok, S, X, Y };
  });
}
// ytan (vatten, sås, smet, pasta, ris …): toner med ljus uppe till vänster, väggens skugga där ytan möter den
// bakre kanten, och ett mönster. pat: water/boil/simmer/gloss/flat/strands/grains/foam/mash/golden/swirl
function surface(kind, d, ramp, pat, fr = 0, r2 = null) {
  return memo(`sf${kind}:${d}:${ramp}:${pat}:${fr}:${r2}`, () => {
    const R = region(kind, d), S = R.S;
    return spr(2 * R.X + 3, 2 * R.Y + 3, R.X + 1, R.Y + 1, (P) => {
      for (const [x, y] of R.px) {
        const nx = x / S.rx, ny = (y - d) / S.ry, h = hash(x, y, 5 + fr);
        const edge = !inS(S, x, y - 1 - d);
        let v = 0.62 - nx * 0.16 - ny * 0.1, pal = ramp;
        if (edge) v -= 0.26; else if (!inS(S, x, y - 2 - d) && nx < 0.2) v -= 0.12;
        switch (pat) {
          case 'water': case 'boil':
            if ((y * 5 + (x >> 2) * 3 + fr) % 7 === 0 && h > 0.3) v += 0.24;
            if (!edge && nx > -0.64 && nx < -0.3 && ny < -0.1 && ny > -0.7 && (x + y) % 3 === 0) v = 0.95;
            break;
          case 'gloss': v += (h - 0.5) * 0.08; if (!edge && nx > -0.62 && nx < -0.22 && ny < 0 && ny > -0.62) v += 0.3; break;
          case 'simmer': v += (h - 0.5) * 0.12; break;
          case 'strands': { const s = Math.sin(x * 0.85 + y * 2.3 + Math.sin(x * 0.4 + y) * 1.5); v += s > 0.55 ? 0.26 : s < -0.7 ? -0.24 : 0; break; }
          case 'grains': v += h > 0.66 ? 0.26 : h < 0.14 ? -0.26 : 0; break;
          case 'foam': v += h > 0.82 ? 0.3 : h < 0.08 ? -0.16 : 0; break;
          case 'mash': { const m = hash(x >> 1, y, 9); v += m > 0.62 ? 0.16 : m < 0.2 ? -0.2 : 0; break; }
          case 'golden': { const b = hash(x >> 1, y, 31); v += b > 0.8 ? -0.42 : b < 0.2 ? 0.16 : 0; if (Math.abs(nx) > 0.8 || ny > 0.55) v -= 0.22; break; }
          case 'swirl': { const a = Math.atan2(ny, nx) * 2 + Math.hypot(nx, ny) * 5 + fr * 1.4; if (r2 && Math.sin(a) > 0.25) pal = r2; v += (h - 0.5) * 0.08; break; }
          default: v += (h - 0.5) * 0.08;
        }
        P.px(x, y, tone(pal, v, x, y));
      }
      // bubblorna: kokande vatten (många) eller en sås som puttrar (några)
      if (pat === 'boil' || pat === 'simmer') {
        const nb = pat === 'boil' ? (R.px.length > 90 ? 6 : 4) : 2, hi = pat === 'boil' ? 0xeef8ff : ramp[4];
        for (let k = 0; k < nb; k++) {
          const [x, y] = R.px[Math.floor(hash(k, fr, 13) * R.px.length)];
          const dot = (dx, dy, c) => { if (R.ok(x + dx, y + dy)) P.px(x + dx, y + dy, c); };
          if (hash(k, fr, 14) > 0.4) { dot(0, -1, hi); dot(1, -1, hi); dot(-1, 0, hi); dot(2, 0, ramp[3]); dot(0, 0, ramp[1]); dot(1, 0, ramp[1]); dot(0, 1, ramp[3]); dot(1, 1, ramp[2]); }
          else { dot(0, 0, hi); dot(1, 0, ramp[3]); }
        }
      }
    });
  });
}
// bitarna: små figurer i rampens toner (0 mörkast … 4 ljusast). s = skalet/skinnet, k = ben, w = äggvita,
// y/Y = äggula, b = brödets inkråm, c = brödets kant, d = kärnor. Konturen (sel-out) läggs på efteråt.
const BITS = {
  cube: [['443', '321'], ['44', '32', '21'], ['.43', '432', '21.']],
  skin: [['sss', '432', '321'], ['ss.', 's43', '321']],
  round: [['.44.', '4332', '.21.'], ['443', '321']],
  citrus: [['.ss.', 's43s', '.ss.'], ['sss', 's4s', 's3s']],
  kiwi: [['.33.', '3d43', '.32.']],
  mush: [['.444.', '44322', '..2..'], ['.43.', '4432', '.2..']],
  strip: [['22222', '44444', '11111'], ['2222', '4444', '1111']],
  stripC: [['.2222', '24441', '1....'], ['222.', '4442', '1112']],
  crumble: [['32', '21'], ['3.', '22', '.1'], ['232']],
  ball: [['.43.', '4432', '3321', '.21.']],
  grain: [['43', '.1']],
  flake: [['43', '2.']],
  strand: [['44..44', '113311', '..11..'], ['..44..', '441144', '11..11']],
  bean: [['432', '.21'], ['43', '32']],
  berry: [['43', '21']],
  shred: [['43.', '.32'], ['.43', '32.']],
  melt: [['.444.', '44344', '.343.']],
  potato: [['.443.', '44332', '23321', '.111.']],
  leg: [['.443..', '44332k', '33221k', '.221..']],
  fillet: [['..4444..', '.444433.', '44433322', '.222211.']],
  bread: [['.cccc.', 'cbbbbc', 'cbbbbc', 'cccccc']],
  yolk: [['.wwww.', 'wwYyww', 'wwyyww', '.wwww.']],
  heap: [['..44..', '.4443.', '444332', '333221']],
  pat: [['4443', '3332', '2221']],
  puddle: [['.444.', '43334', '.222.']],
  lump: [['.4433.', '443332', '333221', '.2211.']],
  chip: [['4..', '43.', '321'], ['.4', '43', '32']],
};
const NOOUT = new Set(['grain', 'flake', 'strand']);
const CNT = { cube: 6, skin: 6, round: 6, citrus: 3, kiwi: 4, mush: 5, strip: 7, stripC: 7, crumble: 10, ball: 4, grain: 16, flake: 12, strand: 7, bean: 8, berry: 7, shred: 8, melt: 6, potato: 3, leg: 3, fillet: 1, bread: 3, yolk: 2, heap: 1, pat: 1, puddle: 1, lump: 1, chip: 6 };
const ONE = new Set(['fillet', 'heap', 'pat', 'puddle', 'lump']);
const CH = { k: 0xeedcb4, w: 0xfaf4e8, Y: 0xffd448, y: 0xf0a420, b: 0xf0dcb0, d: 0x2a1e14 };
function bitSpr(st, ramp, j, sub, sk) {
  const shapes = BITS[st], vr = j % shapes.length;
  return memo(`b${st}:${ramp}:${vr}:${sub ? 1 : 0}:${sk}`, () => {
    const rows = shapes[vr], w = rows[0].length, h = rows.length, ax = (w >> 1) + 1, ay = (h >> 1) + 1;
    return spr(w + 2, h + 2, ax, ay, (P) => {
      rows.forEach((r, yy) => [...r].forEach((ch, xx) => {
        let c = ch === '.' ? null : ch >= '0' && ch <= '4' ? ramp[+ch] : ch === 's' ? sk : ch === 'c' ? ramp[1] : CH[ch];
        if (c == null) return;
        if (sub) c = mix(c, WATER[3], 0.35);                       // under vattenytan
        P.px(xx - ax + 1, yy - ay + 1, c);
      }));
      // de stora bitarna får en mjuk kontur; de små bara en skugga under sig (annars blir det grus av konturer)
      if (BIG_ST.has(st) || st === 'ball') contour(P, null, 0.6);
      else if (!NOOUT.has(st)) {
        const { w, h, d } = P, sh = [];
        for (let y = 1; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, u = ((y - 1) * w + x) * 4; if (!d[i + 3] && d[u + 3]) sh.push(i, (d[u] << 16) | (d[u + 1] << 8) | d[u + 2]); }
        for (let k = 0; k < sh.length; k += 2) { const c = selC(sh[k + 1], 0.55), i = sh[k]; d[i] = (c >> 16) & 255; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; d[i + 3] = 255; }
      }
    });
  });
}
// fruktköttet när något är hackat (insidan har en annan färg än skalet)
const INNE = {
  lok: [0xa08a5a, 0xd2c294, 0xeee4c4, 0xfaf4e2, 0xfffdf6], rodlok: [0x6a2a58, 0xa8608e, 0xd6a6c6, 0xeed6e6, 0xfff4fa],
  potatis: [0x9a8040, 0xd0b870, 0xead690, 0xf6eab8, 0xfffae0], avokado: [0x4a6a1a, 0x7c9e34, 0xb2cc60, 0xd8e894, 0xf4f8cc],
  applR: [0xa89060, 0xd8c08a, 0xf2e2b8, 0xfaf0d6, 0xfffaf0], applG: [0xa89060, 0xd8c08a, 0xf2e2b8, 0xfaf0d6, 0xfffaf0],
  aubergine: [0x9a8a60, 0xccbc8a, 0xe8dcb4, 0xf6eed4, 0xfffaf0], banan: [0xb8a050, 0xe0cc80, 0xf4e6a8, 0xfcf4d0, 0xfffcec],
  kiwi: [0x2a4a10, 0x4a7a1e, 0x7aaa34, 0xa8cc60, 0xd8ec9c], melon: [0x8a9a3a, 0xbccc6a, 0xdce89a, 0xeef4c4, 0xfcfee8],
  citron: [0xb8a020, 0xe8d050, 0xf8ec90, 0xfff8c4, 0xffffee], lime: [0x5a8a20, 0x8ab840, 0xbcdc78, 0xdcf0b0, 0xf4ffe4],
};
const SKAL = { applR: 0xc02a2e, applG: 0x6ab030, aubergine: 0x4a2260, citron: 0xe8c42c, lime: 0x3e7e1c, apels: 0xe0801c };
// färdiga färger: stekt/i ugnen (brynt) och kokt – resten blandas mot brunt
const BRUN = [0x2e160a, 0x5a2e12, 0x8a4c1e, 0xb8743a, 0xdca060];
const STEKT_C = {
  kottfars: [0x34180e, 0x5a2e1a, 0x7e4a2c, 0xa06a44, 0xc49068], bacon: [0x4a1008, 0x80261a, 0xb24a2a, 0xdc8250, 0xf8c89a],
  kyckling: [0x6a3a14, 0xa86a2e, 0xd8a058, 0xf0cc8c, 0xfff0d0], fisk: [0x8a6a4a, 0xccb08a, 0xeee0cc, 0xfaf4ea, 0xffffff],
  agg: [0x8a5a0a, 0xcc9418, 0xf0c438, 0xffe27a, 0xfff6c8], mjol: [0x7a3e10, 0xb46c26, 0xdca050, 0xf2c87e, 0xffe6b4],
  lok: [0x6a3a0e, 0xa8661e, 0xd8a048, 0xf0cc80, 0xfff0c8], champ: [0x4a3424, 0x7a5a40, 0xa88664, 0xccac8a, 0xeedcc4],
  potatis: [0x6a4418, 0xa87430, 0xdcae5a, 0xf4d488, 0xfff2c8], tortilla: [0x7a4a18, 0xb87e34, 0xe0b05c, 0xf4d690, 0xfff4d8],
  ost: [0x8a5a14, 0xcc9a2a, 0xf0c850, 0xffe48a, 0xfff6d0], krossade: [0x4a0a08, 0x841a12, 0xb8321e, 0xdc5a3a, 0xf48a6a],
};
const KOKT = {
  pasta: [0x9a7a30, 0xd0b060, 0xecd48c, 0xf8ecbc, 0xfffbe8], ris: [0xa8a69c, 0xd4d2ca, 0xf0eee8, 0xfbfaf6, 0xffffff],
  potatis: [0x8a6a30, 0xc8a456, 0xead08a, 0xf8e8bc, 0xfffbe8], havre: [0x8a6a3a, 0xc4a46c, 0xe2c896, 0xf2e2bc, 0xfff6e2],
};
const DEG = [0x9a7a4a, 0xccaa74, 0xe8d0a0, 0xf6e6c4, 0xfff6e4];   // mjölet som deg/smet (varmare än det torra mjölet)
const GROT_M = [0x9a8a6a, 0xd0c09e, 0xeee2c8, 0xf8f2e4, 0xfffcf4];
const AGGS = [0x9a6a10, 0xd8a830, 0xf2d060, 0xfae69a, 0xfff6d4];   // uppvispat ägg (gult, inte skalets färg)
function cookRamp(ing, how, prog, hack) {
  const st = how === 'raw' ? 0 : prog >= 1 ? 2 : prog >= 0.45 ? 1 : 0;
  return memo(`cr${ing}:${how}:${st}:${hack ? 1 : 0}`, () => {
    const raw = (hack && INNE[ing]) || (ing === 'mjol' && how !== 'raw' ? DEG : ing === 'agg' && how !== 'raw' ? AGGS : ravaraPal(ing));
    if (!st) return raw;
    const done = how === 'kok' ? (KOKT[ing] || raw.map((c) => mix(c, 0xfff4e0, 0.12))) : (STEKT_C[ing] || raw.map((c, i) => mix(c, BRUN[i], 0.42)));
    return raw.map((c, i) => mix(c, done[i], st === 2 ? 1 : 0.5));
  });
}
function styleOf(ing, hack) {
  switch (ing) {
    case 'pasta': return 'strand'; case 'ris': return 'grain'; case 'havre': return 'flake';
    case 'kottfars': return 'crumble'; case 'bacon': return 'strip'; case 'bonor': return 'bean';
    case 'bar': case 'granat': return 'berry'; case 'ost': return 'shred'; case 'smor': return 'pat';
    case 'mjol': return 'heap'; case 'agg': return 'yolk'; case 'fisk': return 'fillet'; case 'brod': return 'bread';
    case 'tortilla': return 'chip'; case 'kyckling': return hack ? 'cube' : 'leg'; case 'potatis': return hack ? 'cube' : 'potato';
    case 'citron': case 'lime': case 'apels': return 'citrus'; case 'kiwi': return 'kiwi';
    case 'banan': case 'morot': return 'round'; case 'champ': return 'mush';
    case 'applR': case 'applG': case 'aubergine': return 'skin';
    case 'mjolk': case 'yoghurt': case 'krossade': return null;     // vätskorna blir yta
  }
  return 'cube';
}
const SAUCE = new Set(['krossade', 'mjolk', 'yoghurt']);
const BLEND = new Set(['mjol', 'agg', 'mjolk', 'smor', 'yoghurt', 'ost', 'kottfars', 'avokado', 'lime', 'krossade']);   // vispas ihop till en smet
const depthOf = (v, kind) => { const n = v.n || 1; return kind === 'gryta' ? (v.water || v.items.length > 2 ? 1 : 2) : kind === 'skal' ? (v.items.length >= 3 || n >= 5 ? 1 : 2) : kind === 'form' ? 1 : kind === 'tallrik' ? 0 : 2; };
// vad syns i kärlet? { base: ytans ramp, pat, r2, top (ett lager ovanpå: pizzasåsen), d, bits, stick (rå spagetti) }
function compose(v, kind, mixN) {
  const its = v.items, n = v.n || 1, L = { base: null, pat: 'flat', r2: null, top: null, d: depthOf(v, kind), bits: [], stick: -1 };
  if (!its.length && !v.water) return L;
  const how = kind === 'gryta' && v.water ? 'kok' : kind === 'form' ? 'ugn' : kind === 'panna' || kind === 'gryta' ? 'stek' : 'raw';
  const hot = v.heat >= 1, mixed = Math.min(1, (v.stirs || 0) / mixN);
  const has = (ing) => its.some((i) => i.ing === ing), find = (ing) => its.find((i) => i.ing === ing);
  const R = (it) => cookRamp(it.ing, how, it.prog, it.hack);
  const skip = new Set(), keep = {};
  if (v.water) {
    L.base = its.some((i) => ['pasta', 'ris', 'potatis', 'havre'].includes(i.ing) && i.prog > 0.3) ? CLOUDY : WATER;
    L.pat = hot ? 'boil' : 'water';
    const hav = find('havre');
    if (hav) {   // gröten: havren (och mjölken) tjocknar vattnet
      const g = has('mjolk') ? GROT_M : KOKT.havre;
      L.base = WATER.map((c, k) => mix(c, g[k], Math.min(1, 0.3 + hav.prog * 0.8))); L.pat = hot ? 'simmer' : 'grains'; skip.add('mjolk');
      if (hav.prog >= 0.6) keep.havre = 0.4;
    } else {     // soppan: färdigkokta grönsaker som rörs om blir slät
      const veg = its.filter((i) => !['smor', 'mjolk', 'pasta', 'ris'].includes(i.ing));
      if (mixed > 0 && veg.length && !has('pasta') && !has('ris') && veg.every((i) => i.prog >= 1)) {
        const s = avgRamp(veg.map(R));
        L.base = mixed >= 1 ? s : WATER.map((c, k) => mix(c, s[k], 0.35 + mixed * 0.5)); L.pat = mixed >= 1 ? 'mash' : 'swirl'; L.r2 = s;
        for (const i of veg) keep[i.ing] = 1 - mixed * 0.8;
      }
    }
    const pa = find('pasta'); if (pa && pa.prog < 0.5) { L.stick = pa.prog; keep.pasta = 0.3; }
  } else if (kind === 'skal') {
    const bl = its.filter((i) => BLEND.has(i.ing));
    if (mixed > 0 && bl.length) {
      const s = avgRamp(bl.map((i) => (i.ing === 'mjol' ? DEG : i.ing === 'agg' ? AGGS : R(i))));
      L.base = s; L.r2 = R(bl[0]);
      L.pat = mixed >= 1 ? (has('kottfars') || has('avokado') || (has('mjol') && !has('mjolk')) ? 'mash' : 'foam') : 'swirl';
      for (const i of bl) keep[i.ing] = 1 - mixed;
    } else { const lq = its.filter((i) => SAUCE.has(i.ing)); if (lq.length) { L.base = R(lq[lq.length - 1]); L.pat = 'gloss'; } }
  } else if (kind === 'panna' || kind === 'gryta') {
    const pa = find('pasta'), ri = find('ris'), sauce = find('krossade'), egg = its.filter((i) => ['agg', 'mjol', 'mjolk'].includes(i.ing));
    if (pa) {          // pastan (avrunnen) med såsen den vänds i
      L.base = R(pa); L.pat = 'strands'; keep.pasta = 0.35;
      const coat = its.filter((i) => ['krossade', 'agg', 'ost', 'mjolk'].includes(i.ing));
      if (coat.length) { const s = avgRamp(coat.map(R)); L.base = L.base.map((c, k) => mix(c, s[k], 0.18 + mixed * 0.42)); for (const i of coat) skip.add(i.ing); }
    } else if (ri) {   // riset, krämigt när osten rörs i (risotton)
      L.base = R(ri); L.pat = 'grains'; skip.add('ris');
      if (has('ost')) { L.base = L.base.map((c) => mix(c, 0xf4e0a0, 0.15 + mixed * 0.3)); keep.ost = 1 - mixed; }
    } else if (sauce) {
      L.base = R(sauce); L.pat = hot ? 'simmer' : 'gloss'; skip.add('krossade');
      if (has('mjolk')) { L.base = L.base.map((c) => mix(c, 0xf8dcc0, 0.22 + mixed * 0.2)); skip.add('mjolk'); }   // tomatsoppan: mjölken gör den ljusare
    } else if (has('mjolk') && !has('mjol') && !has('agg')) {   // krämig sås eller soppa (kycklinggrytan, svampsoppan)
      L.base = R(find('mjolk')).map((c) => mix(c, 0xf2dcb0, 0.3)); L.pat = hot ? 'simmer' : 'gloss'; skip.add('mjolk');
      const veg = its.filter((i) => ['champ', 'lok'].includes(i.ing) && i.prog >= 1);
      if (kind === 'gryta' && mixed > 0 && veg.length) { const s = avgRamp(veg.map(R)); L.base = L.base.map((c, k) => mix(c, s[k], mixed * 0.4)); for (const i of veg) keep[i.ing] = 1 - mixed * 0.6; }
    }
    else if (egg.length && !has('kottfars') && !has('potatis')) {   // pannkakan och omeletten: smeten stelnar och får färg (pyttipannans ägg ligger för sig)
      const e = find('mjol') || egg[0];
      L.base = R(e); L.pat = e.prog >= 0.45 ? 'golden' : 'gloss'; for (const i of egg) skip.add(i.ing);
    }
    if (has('kottfars') && has('agg')) skip.add('agg');      // köttbullarna
  } else if (kind === 'form') {
    const m = find('mjol');
    if (m) { L.base = R(m); L.pat = m.prog >= 0.45 ? 'golden' : 'mash'; for (const x of ['mjol', 'smor', 'agg']) skip.add(x); if (has('applG')) keep.applG = 0.3; }
    else if (has('smor') && hot) { L.base = cookRamp('smor', 'stek', 1).map((c) => mix(c, BRUN[3], 0.3)); L.pat = 'gloss'; skip.add('smor'); }   // smöret har smält till en gyllene sky
    const k = find('krossade'), mj = !m && find('mjolk');
    if (mj) {   // gratängen och lasagnen: mjölksåsen blir gyllene i ugnen – lasagnens tomatsås syns i kanten
      const cr = R(mj).map((c, i) => mix(c, DEG[i], 0.4)), pat = mj.prog >= 0.45 ? 'golden' : 'gloss';
      if (k) { L.base = R(k); L.pat = 'gloss'; L.top = { ramp: cr, pat }; skip.add('krossade'); } else { L.base = cr; L.pat = pat; }
      skip.add('mjolk'); skip.add('pasta');
    } else if (k) { L.top = { ramp: R(k), pat: 'gloss' }; skip.add('krossade'); }
  } else if (kind === 'tallrik') {
    const tor = find('tortilla'), pk = find('mjol'), pa = find('pasta');
    if (tor) { L.base = R(tor); skip.add('tortilla'); }
    else if (pk) { L.base = R(pk); L.pat = 'golden'; for (const x of ['mjol', 'agg', 'mjolk']) skip.add(x); }
    else if (pa) { L.base = R(pa); L.pat = 'strands'; skip.add('pasta'); }
    else if (has('yoghurt') && has('bar')) { L.base = avgRamp([R(find('bar')), R(find('yoghurt'))]); L.pat = 'gloss'; for (const x of ['bar', 'yoghurt', 'banan']) skip.add(x); }   // smoothiebowlen (mixad)
    else if (has('havre')) { L.base = GROT_M; L.pat = 'grains'; skip.add('havre'); skip.add('mjolk'); }   // gröten
    const k = find('krossade'); if (k) { L.top = { ramp: R(k), pat: 'gloss' }; skip.add('krossade'); }
  }
  const mult = n >= 10 ? 2 : n >= 5 ? 1.5 : 1;
  for (const it of its) {
    if (skip.has(it.ing)) continue;
    let st = styleOf(it.ing, it.hack);
    if (!st) continue;
    if (st === 'crumble' && has('agg') && kind === 'panna') st = 'ball';
    else if (st === 'crumble' && kind === 'skal') st = 'lump';
    if (st === 'strip' && it.prog >= 0.45 && how !== 'raw') st = 'stripC';
    if (st === 'shred' && it.prog >= 0.45 && (how === 'ugn' || (how === 'stek' && hot))) st = 'melt';
    if (st === 'pat' && (hot || (how !== 'raw' && it.prog >= 1))) st = 'puddle';
    if (st === 'yolk' && kind !== 'skal' && !(kind === 'panna' && has('potatis'))) st = 'pat';   // (pyttipannans stekta ägg syns som ägg)
    const cnt = Math.max(1, Math.round(CNT[st] * (ONE.has(st) ? Math.min(mult, 2) : mult) * (keep[it.ing] ?? 1)));
    if ((keep[it.ing] ?? 1) <= 0.05) continue;
    const sk = SKAL[it.ing] != null ? (how === 'raw' || it.prog < 0.45 ? SKAL[it.ing] : mix(SKAL[it.ing], BRUN[2], 0.4)) : 0;
    L.bits.push({ st, ramp: R(it), cnt, sub: !!v.water, sk });
  }
  return L;
}
// rå spagetti som sticker upp ur grytan och sjunker ner när den mjuknar (p 0 → 0.5)
function spaghetti(c, cx, cy, p) {
  const len = Math.max(4, Math.round(12 - p * 16)), pal = ravaraPal('pasta');
  put(c, memo('spag' + len, () => spr(34, 20, 10, 16, (P) => {
    for (let k = 0; k < 7; k++) {
      const x0 = -6 + k * 2, dx = Math.round(len * (0.35 + k * 0.05)), dy = -len;
      P.line(x0, 1, x0 + dx, 1 + dy, k & 1 ? pal[3] : pal[4]);
      P.px(x0 + 1, 1, pal[1]);
    }
  })), cx, cy);
}
// slev och visp som rör runt i kärlet
const toolArt = (whisk) => memo('tool' + whisk, () => spr(16, 20, 4, 15, (P) => {
  if (whisk) {
    P.line(1, -5, 8, -14, STEEL[1]); P.line(0, -5, 7, -14, STEEL[3]);
    P.line(7, -13, 9, -16, 0x2a2a32); P.line(8, -13, 10, -16, 0x4a4a58);
    for (let a = 0; a < 40; a++) { const th = a / 40 * Math.PI * 2, x = Math.round(Math.cos(th) * 2.4), y = Math.round(-2 + Math.sin(th) * 3.6); P.px(x, y, Math.cos(th) < 0 ? STEEL[4] : STEEL[2]); }
    P.vl(0, -5, 7, STEEL[3]);
  } else {
    for (let y = -1; y <= 1; y++) for (let x = -2; x <= 2; x++) if ((x / 2.6) ** 2 + (y / 1.6) ** 2 <= 1) P.px(x, y, y < 0 ? WOOD[5] : x > 0 ? WOOD[2] : WOOD[4]);
    P.line(2, -1, 9, -14, WOOD[4]); P.line(3, -1, 10, -14, WOOD[2]);
    contour(P);
  }
}));
function pill(c, x, y, w, h, fill, hi, edge) {
  r1(c, x + 1, y, w - 2, 1, edge); r1(c, x + 1, y + h - 1, w - 2, 1, edge); r1(c, x, y + 1, 1, h - 2, edge); r1(c, x + w - 1, y + 1, 1, h - 2, edge);
  r1(c, x + 1, y + 1, w - 2, h - 2, fill); r1(c, x + 1, y + 1, w - 2, 1, hi);
}
// rita kärlet v (med innehåll) med öppningens mitt i (cx, cy). opts: bar (mätaren), rack (hänger på listen),
// mixN (antal tag i vispsteget), tool (slev/visp i kärlet: { t0 } eller true)
function drawVessel(c, v, cx, cy, t, opts = {}) {
  const kind = KIND[v.id];
  cx = Math.round(cx); cy = Math.round(cy);
  if (kind === 'tallrik' && v.dish) { c.drawImage(dishFood(v.dish, v.garn), cx - (DW >> 1), cy - DH + 9); return; }   // den färdiga rätten (med egen tallrik)
  if (kind === 'mixer') { drawMixer(c, v, cx, cy, t); return; }
  const A = kind === 'gryta' ? potArt(v.id) : kind === 'panna' ? panArt(v.id) : kind === 'form' ? formArt() : kind === 'skal' ? bowlArt() : plateArt();
  if (opts.rack && kind === 'gryta') put(c, bailArt(), cx, cy);
  put(c, A.body, cx, cy);
  const L = compose(v, kind, opts.mixN || 4);
  if (L.base || L.top || L.bits.length) {
    const fr = L.pat === 'boil' ? Math.floor(t * 9) % 4 : L.pat === 'simmer' ? Math.floor(t * 3) % 4 : L.pat === 'swirl' ? Math.floor((v.stirSpin || 0) * 2.5) % 4 : 0;
    if (L.base) put(c, surface(kind, L.d, L.base, L.pat, fr, L.r2), cx, cy);
    if (L.top) put(c, surface(kind + 'i', L.d, L.top.ramp, L.top.pat), cx, cy);
    const R = region(kind, L.d), sl = R.slots;
    if (L.bits.length && sl.length) {
      const list = [], bob = L.pat === 'boil' ? Math.floor(t * 5) : -1;
      let k = Math.floor((v.stirSpin || 0) * 3.75);
      for (const b of L.bits) for (let j = 0; j < b.cnt; j++) { const s = sl[k++ % sl.length]; list.push([s[1] - (bob >= 0 && hash(k, bob, 3) > 0.75 ? 1 : 0), s[0], bitSpr(b.st, b.ramp, j, b.sub && (j & 1), b.sk)]); }
      list.sort((a, b) => a[0] - b[0]);
      for (const [y, x, cv] of list) put(c, cv, cx + x, cy + y);
    }
  }
  if (A.front) put(c, A.front, cx, cy);
  if (L.stick >= 0) spaghetti(c, cx, cy, L.stick);
  if (opts.tool && (v.items.length || v.water)) {
    const S = SHAPE[kind], a = opts.tool.t0 != null && t - opts.tool.t0 < 0.5 ? (t - opts.tool.t0) * 14 : 0.6;
    put(c, toolArt(kind === 'skal'), cx + Math.round(Math.cos(a) * S.rx * 0.4), cy + L.d - 1 + Math.round(Math.sin(a) * S.ry * 0.4));
  }
  // mätaren över kärlet medan det lagas: en stapel som går från gul till grön, en grön skylt när allt är klart
  if (opts.bar && v.items.length && !RAW.has(kind)) {
    const p = progressOf(v), y = cy - (kind === 'gryta' ? 10 : 9);
    if (p >= 1) { const tw = textW(SMALL, $t('KLAR')), bw = tw + 7, bx = cx - (bw >> 1); pill(c, bx, y - 2, bw, 9, 0x2f8f46, 0x5ac86e, 0x123a1e); ctxText(c, SMALL, $t('KLAR'), bx + 4, y, '#f4ffe8'); }
    else if (v.heat > 0) {
      const w = 22, x = cx - 11, fw = Math.round(w * p), col = p > 0.7 ? [0x45b964, 0x8ae89a] : [0xe8b230, 0xffe080];
      pill(c, x - 1, y - 1, w + 2, 5, 0x3a2e44, 0x3a2e44, 0x1a1426);
      if (fw > 0) { r1(c, x, y, fw, 3, col[0]); r1(c, x, y, fw, 1, col[1]); }
    }
  }
}
// mixern: kniven, det som ligger i (lager nerifrån; virvel när den snurrar; slät smoothie efteråt) och glaset
function drawMixer(c, v, cx, cy, t) {
  const spin = v.mixT > 0, jig = spin ? (Math.floor(t * 30) & 1) : 0;
  cx += jig;
  put(c, bladeArt(spin ? 1 : 0), cx, cy + 21);
  const n = v.n || 1, lvl = v.items.length ? Math.min(21, v.items.length * 5 + (n >= 5 ? 2 : 0) + (n >= 10 ? 2 : 0)) : 0;
  if (lvl) {
    const fr = spin ? Math.floor(t * 14) % 4 : 0;
    const rs = v.items.map((it) => cookRamp(it.ing, 'raw', 1, it.hack));
    const cv = memo(`mx${v.items.map((i) => i.ing + (i.hack ? 'h' : ''))}:${v.mixed ? 1 : 0}:${spin ? 1 : 0}:${fr}:${lvl}`, () => spr(16, 26, 7, 0, (P) => {
      const sm = avgRamp(rs), top = 23 - lvl;
      for (let y = 22; y >= top; y--) {
        const w = jw(y) - 1, ft = y - top;
        for (let x = -w; x <= w; x++) {
          let pal, v0 = 0.62 - x / 7 * 0.26;
          if (v.mixed) { pal = sm; if (ft === 0) v0 += 0.3; else if (hash(x, y, 3) > 0.9) v0 += 0.2; }
          else if (spin) {
            if (ft < Math.max(0, 3 - Math.abs(x))) continue;          // virveln drar ner ytan i mitten
            const s = Math.sin(x * 0.9 + y * 0.8 + fr * 1.6); pal = Math.abs(s) < 0.25 ? sm : rs[Math.min(rs.length - 1, Math.floor((s * 0.5 + 0.5) * rs.length))]; v0 -= 0.1;
          } else {
            const idx = Math.min(rs.length - 1, Math.floor((22 - y) / 5)); pal = rs[idx];
            const hh = hash(x, y, idx + 1); v0 -= 0.14; if (hh > 0.72) v0 += 0.25; else if (hh < 0.2) v0 -= 0.28;
            if ((22 - y) % 5 === 4 || y === top) v0 -= 0.16;
          }
          P.px(x, y, tone(pal, v0, x, y));
        }
      }
    }));
    put(c, cv, cx, cy);
  }
  put(c, jugArt(), cx, cy);
}

// ---- spisen, ugnen, skärbrädan, guiden och rutorna (målade en gång, cachade) ----
const HOT = [[0x4a1610, 0x6a2014, 0x8a2a14], [0x8a2414, 0xc03c1a, 0xe85a20], [0xc83a18, 0xff6a24, 0xffa848]];
// plattan som är på: spiralerna glöder i tre steg medan den värms, glaset runt lyser svagt, lite flimmer (f)
function glowArt(lv, f) {
  return memo(`glow${lv}:${f}`, () => spr(46, 20, 23, 10, (P) => {
    const H = HOT[lv];
    for (let y = -9; y <= 9; y++) for (let x = -22; x <= 22; x++) {
      const r = Math.hypot(x / 17, y / 6.5);
      if (r > 1.02 && r < 1.3 && bayer(x + f * 2, y) < (1.3 - r) / 0.28 * (0.2 + lv * 0.16)) P.px(x, y, 0x5a1a12);
      else if (r < 0.92 && bayer(x, y + f) < 0.05 + lv * 0.06) P.px(x, y, H[0]);
    }
    for (const [rx, ry] of [[16.2, 6], [12.5, 4.6], [9.2, 3.4], [6, 2.2]]) for (let a = 0; a < 200; a++) {
      const th = a / 200 * Math.PI * 2, s = Math.sin(th);
      P.px(Math.round(Math.cos(th) * rx), Math.round(s * ry), H[(a + f * 7) % 17 === 0 ? 2 : s > 0.2 ? 2 : s > -0.5 ? 1 : 0]);
    }
  }));
}
// vredet: rund knopp i stål med en pekare – rakt upp när det är av, vriden åt höger (och röd spets) när det är på
const knobArt = (on) => memo('knob' + on, () => spr(11, 11, 5, 5, (P) => {
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
    const d = x * x + y * y;
    if (d > 17) continue;
    P.px(x, y, d > 9 ? tone(STEEL, 0.6 - x * 0.07 - y * 0.09, x, y) : tone(STEEL, 0.8 - x * 0.05 - y * 0.06, x + 1, y));
  }
  const ptr = on ? [[1, -1], [2, -2], [3, -3]] : [[0, -1], [0, -2], [0, -3]];
  for (const [x, y] of ptr) P.px(x, y, 0x2a2a32);
  if (on) P.px(3, -3, 0xff5a2a);
  contour(P);
}));
// ugnen på: varmt ljus bakom glaset, värmeslingan i taket, gallret och lampan (i skärmkoordinater)
const WIN = { x0: OVEN.x0 + 10, y0: OVEN.y0 + 10, x1: OVEN.x1 - 10, y1: OVEN.y0 + 40 };
const OVENR = [0x3a1a0e, 0x6a3214, 0xa85a1e, 0xe0902e, 0xffc860];
const ovenLitArt = (f) => memo('ovl' + f, () => {
  const P = new Pix(WIN.x1 - WIN.x0, WIN.y1 - WIN.y0, WIN.x0, WIN.y0), mx = (WIN.x0 + WIN.x1) / 2;
  for (let y = WIN.y0; y < WIN.y1; y++) for (let x = WIN.x0; x < WIN.x1; x++) {
    const back = x >= WIN.x0 + 5 && x < WIN.x1 - 5 && y >= WIN.y0 + 3 && y < WIN.y1 - 3;
    P.px(x, y, tone(OVENR, 0.74 - (y - WIN.y0) / 30 * 0.5 - Math.abs(x - mx) / 42 * 0.3 - (back ? 0 : 0.24), x, y));
  }
  for (let x = WIN.x0 + 6; x < WIN.x1 - 6; x++) { const y = WIN.y0 + 2 + ((x >> 2) & 1); P.px(x, y, f ? 0xff7a30 : 0xffb050); P.px(x, y + 2, 0xc8642a, 0.5); }
  for (let x = WIN.x0 + 2; x < WIN.x1 - 2; x++) { P.px(x, WIN.y0 + 14, 0xffcc70); P.px(x, WIN.y0 + 15, 0x4a2410); }
  P.rect(WIN.x1 - 8, WIN.y0 + 1, 3, 2, 0xfff6c8); P.px(WIN.x1 - 9, WIN.y0 + 1, 0xffd890); P.px(WIN.x1 - 5, WIN.y0 + 2, 0xffd890);
  return P.flush();
});
// gallrets främre stång (framför formen) och glansen på glaset
const ovenGlassArt = () => memo('ovg', () => {
  const P = new Pix(WIN.x1 - WIN.x0, WIN.y1 - WIN.y0, WIN.x0, WIN.y0);
  for (let x = WIN.x0 + 1; x < WIN.x1 - 1; x++) { P.px(x, WIN.y0 + 27, 0xffc060); P.px(x, WIN.y0 + 28, 0x3a1c0c); }
  for (let y = WIN.y0; y < WIN.y1; y++) for (let x = WIN.x0; x < WIN.x1; x++) {
    const u = (x - WIN.x0) + (y - WIN.y0) * 1.4;
    if (((u >= 3 && u < 7) || (u >= 10 && u < 12)) && bayer(x, y) < 0.5) P.px(x, y, 0xfff0d8, 0.5);
  }
  return P.flush();
});
// skärbrädans råvara i dubbel storlek: Scale2x av ikonen (rundar diagonalerna), ny kontur och ny kantbelysning
function bigIcon(id) {
  return memo('big' + id, () => {
    const src = ravaraIcon(id), w = src.width, h = src.height, sd = src.getContext('2d').getImageData(0, 0, w, h).data;
    const op = (x, y) => x >= 0 && y >= 0 && x < w && y < h && sd[(y * w + x) * 4 + 3] > 100;
    const col = (x, y) => { const i = (y * w + x) * 4; return (sd[i] << 16) | (sd[i + 1] << 8) | sd[i + 2]; };
    const luma = (c) => ((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11;
    const outer = (x, y) => op(x, y) && NB4.some(([dx, dy]) => !op(x + dx, y + dy)) && (sd[(y * w + x) * 4 + 3] < 250 || luma(col(x, y)) < 70);
    const C = (x, y) => (op(x, y) && !outer(x, y) ? col(x, y) : -1);
    const P = new Pix(w * 2 + 2, h * 2 + 2, -1, -1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = C(x, y); if (p < 0) continue;
      const a = C(x, y - 1), b = C(x + 1, y), c = C(x - 1, y), d = C(x, y + 1);
      const e = [c === a && c !== d && a !== b ? a : p, a === b && a !== c && b !== d ? b : p, d === c && d !== b && c !== a ? c : p, b === d && b !== a && d !== c ? d : p];
      e.forEach((q, k) => { if (q >= 0) P.px(x * 2 + (k & 1), y * 2 + (k >> 1), q); });
    }
    const { d } = P, W = P.w, H = P.h, A = (x, y) => x >= 0 && y >= 0 && x < W && y < H && d[(y * W + x) * 4 + 3] > 0, edit = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!A(x, y)) continue;
      const i = (y * W + x) * 4, c0 = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
      if (!A(x, y - 1) || !A(x - 1, y)) edit.push(i, mix(c0, 0xfff4e0, 0.28));
      else if (!A(x, y + 1) || !A(x + 1, y)) edit.push(i, mix(mul(c0, 0.78), SO, 0.1));
    }
    for (let k = 0; k < edit.length; k += 2) { const i = edit[k], c = edit[k + 1]; d[i] = (c >> 16) & 255; d[i + 1] = (c >> 8) & 255; d[i + 2] = c & 255; }
    contour(P);
    return P.flush();
  });
}
// en hög med hackade bitar (fasta platser, de bakersta först)
const BIG_ST = new Set(['bread', 'fillet', 'leg', 'potato', 'heap', 'pat', 'lump', 'yolk']);
const pileSpots = (n, rx, ry) => memo(`pile${n}:${rx}:${ry}`, () => {
  const out = [];
  for (let k = 0; k < n; k++) { const a = hash(k, 1, 61) * 6.283, r = Math.sqrt(hash(k, 2, 61)); out.push([Math.round(Math.cos(a) * rx * r), Math.round(Math.sin(a) * ry * r - (1 - r) * 2)]); }
  return out.sort((p, q) => p[1] - q[1]);
});
function drawPile(c, ing, n, rx, ry, x, y) {
  const st = styleOf(ing, true) || 'cube', ramp = cookRamp(ing, 'raw', 0, true), sk = SKAL[ing] || 0;
  pileSpots(BIG_ST.has(st) ? Math.max(2, n >> 2) : n, rx, ry).forEach(([dx, dy], j) => put(c, bitSpr(st, ramp, j, false, sk), x + dx, y + dy));
}
// kniven man hackar med: bladet nedåt (spetsen i ankaret), stålkrage och svart skaft med nitar
const knifeArt = () => memo('kniv', () => spr(9, 20, 2, 18, (P) => {
  for (let y = -10; y <= 0; y++) {
    const tip = y > -2;
    P.px(0, y, STEEL[4]); P.px(1, y, tip && y === 0 ? STEEL[4] : STEEL[3]);
    if (!(tip && y === 0)) P.px(2, y, STEEL[2]);
    if (y < -1) P.px(3, y, STEEL[1]);
  }
  P.hl(-1, -11, 6, STEEL[3]);
  for (let y = -16; y <= -12; y++) { P.px(0, y, 0x4a4a56); P.px(1, y, 0x2a2a32); P.px(2, y, 0x2a2a32); P.px(3, y, 0x1a1a20); }
  P.px(1, -15, STEEL[3]); P.px(1, -13, STEEL[3]);
  contour(P);
}));
// guiden: en tjock gul pil med mörk kontur och en mjuk skugga, så att den syns mot både kakel och spis
const arrowArt = () => memo('pil', () => spr(15, 16, 7, 1, (P) => {
  for (let y = 0; y <= 11; y++) {
    const hw = y < 6 ? 2 : 5 - (y - 6);
    for (let x = -hw; x <= hw; x++) P.px(x, y, tone(GOLD, 0.84 - (x + hw) / (2 * hw + 1) * 0.46 - y * 0.012 + (x === -hw ? 0.16 : 0), x + 7, y));
  }
  contour(P);
  const { w, h, d } = P, sh = [];
  for (let y = 0; y < h - 1; y++) for (let x = 0; x < w - 1; x++) if (d[(y * w + x) * 4 + 3] > 200 && d[((y + 1) * w + x + 1) * 4 + 3] === 0) sh.push(((y + 1) * w + x + 1) * 4);
  for (const i of sh) { d[i] = 0x2a; d[i + 1] = 0x1f; d[i + 2] = 0x3a; d[i + 3] = 110; }
}));
// hörnen runt målet: guld med mörk kant
function corners(c, x0, y0, x1, y1) {
  const L = 5, span = (a, b) => [Math.min(a, b), Math.abs(b - a) + 1];
  for (const [X, Y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
    let [hx, hw] = span(X - sx, X + sx * L), [vy, vh] = span(Y - sy, Y + sy * L);
    r1(c, hx, Y - 1, hw, 3, 0x5a3008); r1(c, X - 1, vy, 3, vh, 0x5a3008);
    [hx, hw] = span(X, X + sx * (L - 1)); [vy, vh] = span(Y, Y + sy * (L - 1));
    r1(c, hx, Y, hw, 1, 0xffd23f); r1(c, X, vy, 1, vh, 0xffd23f);
  }
}
// avbryt-knappen: röd knapp med fas och ett pixelkryss
const xBtnArt = () => memo('xbtn', () => spr(15, 13, 0, 0, (P) => {
  const R = [0x3a0a10, 0x6a121a, 0x9e1b22, 0xc9323a, 0xe86a70];
  for (let y = 0; y < 13; y++) for (let x = 0; x < 15; x++) {
    if ((x === 0 || x === 14) && (y === 0 || y === 12)) continue;
    P.px(x, y, x === 0 || y === 0 || x === 14 || y === 12 ? R[0] : y === 1 || x === 1 ? R[4] : y === 11 || x === 13 ? R[1] : R[2]);
  }
  for (let k = 0; k < 7; k++) { P.px(5 + k, 4 + k, R[0]); P.px(11 - k, 4 + k, R[0]); }
  for (let k = 0; k < 7; k++) { P.px(4 + k, 3 + k, 0xfff4e0); P.px(10 - k, 3 + k, 0xfff4e0); }
}));
// rutan «I HANDEN» (när man inte pekar någonstans)
const handPanelArt = () => memo('hpanel', () => spr(54, 40, 0, 0, (P) => {
  for (let y = 0; y < 40; y++) for (let x = 0; x < 54; x++) {
    if ((x === 0 || x === 53) && (y === 0 || y === 39)) continue;
    const e = x === 0 || y === 0 || x === 53 || y === 39;
    P.px(x, y, e ? 0x0e0c12 : y === 1 || x === 1 ? 0x3a3448 : y === 38 || x === 52 ? 0x15121c : bayer(x, y) < 0.12 ? 0x241f2e : 0x1c1824);
  }
  P.hl(4, 9, 46, 0xe8b230); P.hl(4, 10, 46, 0x8a5a10);
}));
// garneringsrutan (samma mörka ruta med guldlist som «I HANDEN») och knapparna: en gräddvit bricka med fas
const garnPanelArt = () => memo('gpanel', () => spr(GP.w, GP.h, 0, 0, (P) => {
  const W = GP.w, H = GP.h;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if ((x === 0 || x === W - 1) && (y === 0 || y === H - 1)) continue;
    const e = x === 0 || y === 0 || x === W - 1 || y === H - 1;
    P.px(x, y, e ? 0x0e0c12 : y === 1 || x === 1 ? 0x3a3448 : y === H - 2 || x === W - 2 ? 0x15121c : bayer(x, y) < 0.12 ? 0x241f2e : 0x1c1824);
  }
  P.hl(4, 11, W - 8, 0xe8b230); P.hl(4, 12, W - 8, 0x8a5a10);
}));
const garnBtnArt = () => memo('gbtn', () => spr(GP.bw, GP.bw, 0, 0, (P) => {
  const B = GP.bw, R = [0x5a4632, 0xb8a488, 0xe8dcc4, 0xf6eedc, 0xfff8ec];
  for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
    if ((x === 0 || x === B - 1) && (y === 0 || y === B - 1)) continue;
    const e = x === 0 || y === 0 || x === B - 1 || y === B - 1;
    P.px(x, y, e ? R[0] : y === 1 || x === 1 ? R[4] : y === B - 2 || x === B - 2 ? R[1] : y === B - 3 ? R[2] : bayer(x, y) < 0.1 ? R[2] : R[3]);
  }
}));
// ingredienshyllans lapp: tråd, papperslapp med hål (grön när råvaran är använd)
const tagArt = (used) => memo('tag' + used, () => spr(15, 11, 7, 0, (P) => {
  const bg = used ? [0x2f6a3a, 0xc8ecc0, 0xe4f8dc] : [0x8a7458, 0xefe4cc, 0xfffaf0];
  P.vl(0, 0, 2, 0x5a4a3a);
  for (let y = 2; y < 10; y++) for (let x = -7; x <= 7; x++) {
    if ((x === -7 || x === 7) && (y === 2 || y === 9)) continue;
    P.px(x, y, x === -7 || x === 7 || y === 2 || y === 9 ? bg[0] : y === 3 ? bg[2] : bg[1]);
  }
  P.px(0, 3, bg[0]);
}));
// skugga under det man håller i
const shadowArt = (rx) => memo('sh' + rx, () => spr(rx * 2 + 3, 5, rx + 1, 2, (P) => {
  for (let y = -1; y <= 1; y++) for (let x = -rx; x <= rx; x++) if ((x / rx) ** 2 + (y / 1.6) ** 2 <= 1 && bayer(x + 16, y + 4) < 0.5) P.px(x, y, SO);
}));
const SHY = { gryta: 20, panna: 11, form: 12, skal: 14, tallrik: 10 };
// ånga, os och dammet när något läggs i: dithrade moln som växer och glesnar
function puffArt(k, sz, dn, col = 0xffffff) {
  return memo(`pf${k}:${sz}:${dn}:${col}`, () => {
    const r = [1.6, 2.6, 3.6][sz], th = [0.3, 0.55, 0.85][dn];
    const [li, sh] = k === 'steam' ? [0xfafcff, 0xb4c2d6] : k === 'smoke' ? [0xd6d0cc, 0x8e8682] : [col, mul(col, 0.78)];
    return spr(9, 9, 4, 4, (P) => {
      for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
        const d = (x * x + y * y) / (r * r);
        if (d > 1 || bayer(x + 4, y + 4) > th * (1.15 - d * 0.6)) continue;
        P.px(x, y, x + y > r * 0.4 ? sh : li);
      }
    });
  });
}

function progressOf(v) { if (!v.items.length) return 0; return Math.min(...v.items.map((it) => Math.min(1, it.prog))); }
function needOf(it, v, ovenOn) {
  const kind = KIND[v.id];
  if (RAW.has(kind)) return 0;
  if (kind === 'form') return ovenOn ? (UGN[it.ing] ?? 5) : Infinity;
  if (kind === 'gryta' && v.water) return KOK[it.ing] ?? 4;
  return STEKT[it.ing] ?? 3;
}

// ================= scenen =================
export function makeKoket(A) {
  const g = A.game, plan = A.kokPlan || { id: 'fruktsallad', n: 1 };
  const R = receptOf(plan.id) || receptOf('fruktsallad');
  const N = portionOf(plan.n).n;
  const steps = (STEG[R.id] || STEG.fruktsallad).map((s) => ({ ...s, done: false }));
  if (!BG) BG = paintBg();
  let camY = 60, t = 0, cur = 0, hand = null, hover = null, finished = false, finT = 0, msgT = -9, msg = '', abortAsk = false;
  const kocken = makeKocken(A.avatar?.look);
  let garn = '', garnEnd = Infinity, resultat = false;   // garneringen: valet, när resultatrutan öppnas, om den har öppnats
  // 🏆 Kockduellen: 3-2-1 (D.go sekunder), sedan går klockan; varje fel räknas (FEL_S sekunder extra)
  const D = plan.duell && kdAktiv() ? { go: 3, fel: 0, mot: motstandare(g, R.id), dag: kdDag(), slutT: null, felT: -9 } : null;
  const play = (n) => { if (n === 'fel' && D && !finished) { D.fel++; D.felT = t; } return snd(n); };
  const duellSek = () => (D ? Math.max(0, (D.slutT ?? t) - D.go) : 0);
  const nedrakning = () => !!D && t < D.go;
  const ingList = [...new Set(R.ing)];
  const ves = {};
  for (const id of ['gryta1', 'gryta2', 'panna1', 'panna2', 'form']) ves[id] = { id, place: 'rack', water: false, heat: 0, items: [], stirs: 0, n: N };
  ves.skal = { id: 'skal', place: 'skal', items: [], stirs: 0, heat: 0, n: N };
  ves.mixer = { id: 'mixer', place: 'mixer', items: [], stirs: 0, heat: 0, mixed: false, mixT: 0, n: N };
  ves.tallrik = { id: 'tallrik', place: 'tallrik', items: [], heat: 0, served: [], n: N };
  const burners = [{ on: false, v: null }, { on: false, v: null }, { on: false, v: null }, { on: false, v: null }];
  const oven = { v: null };
  const board = { ing: null, chops: 0 };
  const bind = {};                           // roll ('gryta', 'panna') → kärlets id
  const particles = [];
  const roleOf = (id) => (Object.entries(bind).find(([, v]) => v === id)?.[0]) || null;
  // passar kärlet id rollen? (obunden roll binds av samma sorts kärl som inte redan har en annan roll)
  // (ordningen är fri – Carl 2026-10-13: "man kan göra saker i en ordning som gör att det blir fel". En roll som är
  // bunden till ett kärl som fortfarande är TOMT får bytas till det kärl man håller i: tog man fel gryta först är det
  // inte kört. Steg som redan bockats av för den gamla grytan (på spisen, värmen, vattnet) öppnas igen.)
  const vesEmpty = (v) => !v.water && !v.items.length;
  const fits = (role, id) => { const b = bind[role]; if (b && b !== id && KIND[id] === role && !roleOf(id) && vesEmpty(ves[b])) return true; return b ? b === id : KIND[id] === role && !roleOf(id); };
  const doBind = (role, id) => {
    if (role !== 'gryta' && role !== 'panna') return;
    if (bind[role] === id) return;
    if (bind[role] && !vesEmpty(ves[bind[role]])) return;
    bind[role] = id;
    const end = cur;
    for (let i = 0; i < end; i++) { const s = steps[i]; if (s.v === role && (s.t === 'stall' || s.t === 'varme' || s.t === 'vatten') && s.done && !checkDone(s)) { s.done = false; cur = Math.min(cur, i); } }
  };
  const remaining = () => steps.slice(cur).filter((s) => !s.done);
  const findStep = (pred) => steps.slice(cur).find((s) => !s.done && pred(s));
  const burnerOf = (id) => burners.findIndex((b) => b.v === id);
  const say = (s) => { msg = s; msgT = t; };
  // ska det som läggs i kärlet (rollen) lagas där? Bara om receptet längre fram väntar på det kärlet
  // (eller ugnen) – annars är det en sås eller topping som är klar direkt (carbonarans ägg och ost)
  const needsCook = (role) => remaining().some((x) => (x.t === 'vanta' && x.v === role) || (x.t === 'ugn' && role === 'form'));
  // ska vattnet hällas av innan grytan töms? (bara om receptet har ett avrinn-steg för den – soppa och gröt äter man med vattnet)
  const mustDrain = (id) => remaining().some((x) => x.t === 'avrinn' && fits(x.v, id));
  const notNow = () => { play('fel'); say($t`INTE NU - ${stepText(steps[cur], ves[bind[steps[cur]?.v]] || ves[steps[cur]?.v])}`); };

  // ---------- är steget klart? (läses av tillståndet; flaggsteg sätts när handlingen görs) ----------
  function checkDone(s) {
    const v = s.v ? (bind[s.v] ? ves[bind[s.v]] : ['skal', 'mixer', 'tallrik', 'form'].includes(s.v) ? ves[s.v] : null) : null;
    switch (s.t) {
      case 'vatten': return !!v && v.water;   // (strikt: pasta i en torr gryta är inte vatten – pilen pekar på grytan och sedan på kranen)
      case 'stall': return !!v && burnerOf(v.id) >= 0;
      case 'varme': return !!v && burnerOf(v.id) >= 0 && burners[burnerOf(v.id)].on;
      case 'i': return !!v && v.items.some((it) => it.ing === s.ing);
      case 'hacka': return (board.ing === s.ing && board.chops >= CHOPS) || Object.values(ves).some((x) => x.items.some((it) => it.ing === s.ing && it.hack));
      case 'vanta': return !!v && v.items.length > 0 && progressOf(v) >= 1;
      case 'ugn': return oven.v === 'form' || ves.form.items.every((it) => it.prog >= 1) && ves.form.items.length > 0 && ves.form.wasIn;
      case 'vispa': return !!v && v.stirs >= s.n;
      default: return !!s.flag;
    }
  }
  function advance() {
    let moved = false;
    while (cur < steps.length && (steps[cur].done || checkDone(steps[cur]))) { steps[cur].done = true; cur++; moved = true; }
    // steg längre fram som redan är gjorda (man var före) bockas av när man kommer dit
    if (moved) play('ok');
    if (cur >= steps.length && !finished) finish();
  }

  // ---------- handlingarna ----------
  function takeIng(id) { hand = { type: 'ing', id }; play('click'); }
  function putIng(vId) {
    const s = findStep((x) => x.t === 'i' && x.ing === hand.id && (fits(x.v, vId) || x.v === vId) && x.hack === !!hand.hack);
    if (!s) { notNow(); return; }
    doBind(s.v, vId);
    const v = ves[vId];
    v.items.push({ ing: hand.id, hack: !!hand.hack, prog: RAW.has(KIND[vId]) || !needsCook(s.v) ? 1 : 0 });
    if (KIND[vId] === 'mixer') v.mixed = false;
    v.stirs = 0;
    hand = null;
    play('ok'); puff(vesPos(v), 0xffffff, 3);
  }
  function boardDown() {
    if (hand?.type === 'ing') {
      if (!findStep((x) => x.t === 'hacka' && x.ing === hand.id)) { notNow(); return; }
      if (board.ing) { say($t('SKÄRBRÄDAN ÄR UPPTAGEN')); return; }
      board.ing = hand.id; board.chops = 0; hand = null; play('click'); return;
    }
    if (!hand && board.ing) {
      if (board.chops < CHOPS) { board.chops++; play('click'); for (let k = 0; k < 3; k++) particles.push({ x: 40 + (Math.random() - 0.5) * 20, y: 120, vx: (Math.random() - 0.5) * 40, vy: -30 - Math.random() * 20, life: 0.4, col: ravaraPal(board.ing)[3] }); return; }
      hand = { type: 'ing', id: board.ing, hack: true }; board.ing = null; board.chops = 0; play('click');
    }
  }
  function pickVessel(id) {
    const v = ves[id];
    if (id === 'skal' || id === 'mixer' || id === 'tallrik') return;
    const b = burnerOf(id);
    if (b >= 0) burners[b].v = null;
    if (oven.v === id) oven.v = null;
    v.place = 'hand'; v.heat = Math.min(v.heat, 0.6); v.fromBurner = b;
    hand = { type: 'ves', id };
    play('click');
  }
  function returnToRack() {
    const v = ves[hand.id];
    if (v.items.length || v.water) { say($t('TÖM DEN FÖRST - ELLER STÄLL DEN PÅ SPISEN')); play('fel'); return; }
    v.place = 'rack'; v.heat = 0; hand = null; play('click');
  }
  function burnerDown(i) {
    const B = burners[i];
    if (hand?.type === 'ves') {
      const k = KIND[hand.id];
      if (k !== 'gryta' && k !== 'panna') { say($t('DEN SKA INTE PÅ SPISEN')); play('fel'); return; }
      if (B.v) { say($t('DEN PLATTAN ÄR UPPTAGEN - TA EN ANNAN')); play('fel'); return; }
      const s = findStep((x) => x.t === 'stall' && fits(x.v, hand.id));
      if (s) doBind(s.v, hand.id);
      B.v = hand.id; ves[hand.id].place = 'b' + i; hand = null; play('click');
      return;
    }
    if (!hand && B.v) {
      const s = steps[cur];
      if (s && s.t === 'vispa' && bind[s.v] === B.v) { stir(B.v); return; }
      pickVessel(B.v);
      return;
    }
    if (!hand) knob(i);
  }
  function knob(i) { burners[i].on = !burners[i].on; play('click'); }
  function sinkDown() {
    if (hand?.type !== 'ves') { if (!hand) say($t('TA EN GRYTA FRÅN LISTEN - SEN KRANEN')); return; }
    const v = ves[hand.id];
    if (KIND[v.id] !== 'gryta') { say($t('BARA GRYTORNA BEHÖVER VATTEN')); play('fel'); return; }
    if (bind.gryta && bind.gryta !== v.id && !vesEmpty(ves[bind.gryta])) { say($t('DET ÄR DEN ANDRA GRYTAN DU LAGAR I - TA DEN')); play('fel'); return; }
    const vattenSteg = findStep((x) => x.t === 'vatten' && fits(x.v, v.id)), avSteg = findStep((x) => x.t === 'avrinn' && fits(x.v, v.id));
    // vatten i grytan – även om råvaran redan ligger i den (la man i pastan före vattnet går det lika bra)
    if (!v.water && vattenSteg) {
      doBind(vattenSteg.v, v.id);
      v.water = true; play('slide'); pour(SINK.x0 + 28, SINK.y0 + 20, 0x8ac0f0); return;
    }
    // häll av vattnet (grytan kokades torr? då finns inget att hälla av – steget är ändå klart)
    if (v.items.length && avSteg) {
      if (progressOf(v) < 1) { say($t`${best(v.items.find((it) => it.prog < 1)?.ing || '')} ÄR INTE KLAR ÄN - VÄNTA`); play('fel'); return; }
      if (v.water) { v.water = false; play('slide'); pour(SINK.x0 + 28, SINK.y0 + 20, 0x8ac0f0, true); }
      else { play('ok'); say($t('INGET VATTEN ATT HÄLLA AV - KLART')); }
      avSteg.flag = true;
      // nästa steg häller eller lägger upp grytan? då behåller man den i handen – annars tillbaka på sin platta
      const role = roleOf(v.id), next = remaining().find((x) => x !== avSteg);
      const keep = next && ((next.t === 'hall' && next.from === role) || (next.t === 'upp' && next.v === role));
      if (!keep && v.fromBurner >= 0 && !burners[v.fromBurner].v) { burners[v.fromBurner].v = v.id; v.place = 'b' + v.fromBurner; hand = null; }
      return;
    }
    if (v.items.length) { if (v.water) notNow(); else { say($t('GRYTAN ÄR INTE TOM - LÄGG UPP MATEN ELLER HÄLL DEN I ETT ANNAT KÄRL')); play('fel'); } return; }
    if (v.water) { say($t('DEN HAR REDAN VATTEN')); return; }
    notNow();
  }
  function pourInto(toId) {
    const from = ves[hand.id], to = ves[toId];
    if (toId === 'tallrik') { serve(); return; }
    const s = findStep((x) => x.t === 'hall' && fits(x.from, from.id) && (fits(x.to, toId) || x.to === toId));
    if (!s) { notNow(); return; }
    if (from.water && mustDrain(from.id)) { say($t('HÄLL AV VATTNET FÖRST')); play('fel'); return; }
    if (progressOf(from) < 1 && !RAW.has(KIND[from.id]) && from.items.length) { say($t('DET ÄR INTE KLART ÄN - VÄNTA')); play('fel'); return; }
    doBind(s.to, toId);
    to.items.push(...from.items.map((it) => ({ ...it })));
    from.items = []; from.stirs = 0; to.stirs = 0; s.flag = true;
    if (KIND[from.id] !== 'skal') { from.place = 'rack'; from.heat = 0; hand = null; } else hand = null;
    play('slide'); puff(vesPos(to), 0xffffff, 4);
  }
  // bunken/mixern tas inte upp: klick på dem med tom hand vispar/mixar; med en sak i handen = i med den
  function pourFromBowl(toId) {
    const s = findStep((x) => x.t === 'hall' && x.from === 'skal' && (fits(x.to, toId) || x.to === toId));
    if (!s) { notNow(); return; }
    const to = ves[toId];
    doBind(s.to, toId);
    to.items.push(...ves.skal.items.map((it) => ({ ...it, prog: needsCook(s.to) ? 0 : 1 })));
    ves.skal.items = []; s.flag = true; hand = null; to.stirs = 0;
    play('slide'); puff(vesPos(to), 0xffffff, 4);
  }
  function serve() {
    const from = ves[hand.id];
    const s = findStep((x) => x.t === 'upp' && (fits(x.v, from.id) || x.v === from.id));
    if (!s) { notNow(); return; }
    if (from.water && mustDrain(from.id)) { say($t('HÄLL AV VATTNET FÖRST')); play('fel'); return; }
    if (progressOf(from) < 1 && !RAW.has(KIND[from.id])) { say($t('DET ÄR INTE KLART ÄN - VÄNTA')); play('fel'); return; }
    from.water = false;   // (soppan och gröten: vattnet följer med på tallriken)
    ves.tallrik.items.push(...from.items.map((it) => ({ ...it })));
    from.items = []; s.flag = true;
    if (!RAW.has(KIND[from.id])) { from.place = 'rack'; from.heat = 0; }
    hand = null; play('ok'); puff([PLATE.x, PLATE.y - 4], 0xfff6c8, 6);
  }
  function stir(id) {
    const s = findStep((x) => x.t === 'vispa' && (fits(x.v, id) || x.v === id));
    if (!s) { notNow(); return; }
    const v = ves[id];
    if (!v.items.length) { say($t('DET FINNS INGET ATT RÖRA I')); return; }
    v.stirs++; v.stirSpin = (v.stirSpin || 0) + 0.8; play('click');
    puff(vesPos(v), 0xffffff, 2);
  }
  function mixerDown() {
    if (hand?.type === 'ing') { putIng('mixer'); return; }
    if (ves.mixer.mixT > 0) { say($t('MIXERN SNURRAR...')); return; }
    if (!hand && ves.mixer.items.length && !ves.mixer.mixed) {
      const s = findStep((x) => x.t === 'mixa');
      if (!s) { notNow(); return; }
      ves.mixer.mixT = 1.4; play('slide'); return;
    }
    if (!hand && ves.mixer.mixed) { const s = findStep((x) => x.t === 'upp' && x.v === 'mixer'); if (s) { s.flag = true; ves.tallrik.items.push(...ves.mixer.items); ves.mixer.items = []; play('ok'); puff([PLATE.x, PLATE.y - 4], 0xfff6c8, 6); } }
  }
  function bowlDown() {
    if (hand?.type === 'ing') { putIng('skal'); return; }
    if (!hand) {
      const s = steps[cur];
      // häll bunken: klicka bunken, sen målet (handen håller "bunken")
      if (findStep((x) => x.t === 'hall' && x.from === 'skal') && ves.skal.items.length && (!s || s.t !== 'vispa' || s.v !== 'skal' || ves.skal.stirs >= s.n)) { hand = { type: 'bowl' }; play('click'); return; }
      if (findStep((x) => x.t === 'upp' && x.v === 'skal') && ves.skal.items.length && !findStep((x) => x.t === 'vispa' && x.v === 'skal' && ves.skal.stirs < x.n)) { hand = { type: 'ves', id: 'skal' }; play('click'); return; }
      stir('skal');
    }
  }
  function ovenDown() {
    if (hand?.type === 'ves' && hand.id === 'form') {
      if (!findStep((x) => x.t === 'ugn') && !ves.form.items.length) { notNow(); return; }
      oven.v = 'form'; ves.form.place = 'ugn'; ves.form.wasIn = true; hand = null; play('slide'); return;
    }
    // formen står i ugnen och man har något i handen: i med det (man glömde en råvara – eller satte in formen tom)
    if (oven.v === 'form' && hand?.type === 'ing') { putIng('form'); return; }
    if (oven.v === 'form' && hand?.type === 'bowl') { pourFromBowl('form'); return; }
    if (oven.v === 'form' && hand?.type === 'ves') { pourInto('form'); return; }
    if (!hand && oven.v) { pickVessel(oven.v); return; }
    if (!hand) say($t('UGNEN SÄTTS PÅ NÄR FORMEN ÄR INNE'));
  }

  // ---------- kärlens plats på skärmen ----------
  function vesPos(v) {
    if (v.place === 'rack') return [RACK[v.id].x, RACK[v.id].y];
    if (v.place?.startsWith('b')) { const b = BURN[+v.place.slice(1)]; return [b.x, b.y - (KIND[v.id] === 'gryta' ? 12 : 4)]; }
    if (v.place === 'ugn') return [(OVEN.x0 + OVEN.x1) / 2, OVEN.y0 + 26];
    if (v.place === 'skal') return [BOWL.x, BOWL.y - 6];
    if (v.place === 'mixer') return [MIXER.x, MIXER.y - 36];
    if (v.place === 'tallrik') return [PLATE.x, PLATE.y];
    return hover ? [hover.x, hover.y - 6] : [340, 30];
  }
  // översta raden som syns: på telefonen beskärs köket (fyll-läget) och följer pilen – textraden och X följer med
  const topY = () => (A.view?.safe?.y0 | 0) + 2;
  // klickytorna, i ordning
  function spots() {
    if (finished) return garnSpots();
    const L = [];
    if (nedrakning()) { L.push({ id: 'avbryt', r: [361, Math.max(0, topY() - 2), 384, topY() + 18], act: () => askAbort() }); return L; }   // (3-2-1: bara X)
    L.push({ id: 'avbryt', r: [361, Math.max(0, topY() - 2), 384, topY() + 18], act: () => askAbort() });   // (22×20 = 44×40 pt på telefonen)
    ingList.forEach((ing, i) => { const x = SHELF.x0 + 10 + i * 24; L.push({ id: 'ing:' + ing, r: [x - 4, SHELF.y - 18, x + 16, SHELF.y + 4], act: () => (hand?.type === 'ing' && hand.id === ing && !hand.hack ? (hand = null) : !hand ? takeIng(ing) : null) }); });
    for (const id of ['gryta1', 'gryta2', 'panna1', 'panna2', 'form']) {
      const v = ves[id];
      if (v.place === 'rack') { const [x, y] = vesPos(v); L.push({ id: 'rack:' + id, r: [x - 18, y - 8, x + 18 + (KIND[id] === 'panna' ? 12 : 0), y + 18], act: () => {
        if (!hand) return pickVessel(id);
        if (hand.type === 'ves' && hand.id === id) return returnToRack();
        if (hand.type === 'ing') return putIng(id);                     // t.ex. potatisen i formen på hyllan
        if (hand.type === 'bowl') return pourFromBowl(id);
        if (hand.type === 'ves') return pourInto(id);
      } }); }
    }
    BURN.forEach((b, i) => L.push({ id: 'platta' + i, r: [b.x - 20, b.y - 26, b.x + 20, b.y + 8], act: () => {
      const B = burners[i];
      if (B.v && hand?.type === 'ing') return putIng(B.v);
      if (B.v && hand?.type === 'ves' && hand.id !== B.v) return pourInto(B.v);
      if (B.v && hand?.type === 'bowl') return pourFromBowl(B.v);
      return burnerDown(i);
    } }));
    KNOB.forEach((k) => L.push({ id: 'vred' + k.b, r: [k.x - 10, 147, k.x + 10, 167], act: () => knob(k.b) }));   // (20×20 = 40 pt på telefonen; bilden är 12)
    L.push({ id: 'diskho', r: [SINK.x0, 82, SINK.x1, SINK.y1], act: () => sinkDown() });
    L.push({ id: 'bradan', r: [BOARD.x0, BOARD.y0, BOARD.x1, BOARD.y1], act: () => boardDown() });
    L.push({ id: 'bunken', r: [BOWL.x - 16, BOWL.y - 14, BOWL.x + 16, BOWL.y + 8], act: () => (hand?.type === 'ves' && hand.id !== 'skal' ? pourInto('skal') : bowlDown()) });
    L.push({ id: 'mixer', r: [MIXER.x - 9, MIXER.y - 40, MIXER.x + 9, MIXER.y + 2], act: () => mixerDown() });
    L.push({ id: 'tallrik', r: [PLATE.x - 24, PLATE.y - 14, PLATE.x + 24, PLATE.y + 12], act: () => {
      if (hand?.type === 'ing') return putIng('tallrik');
      if (hand?.type === 'ves') return serve();
      if (hand?.type === 'bowl') { hand = { type: 'ves', id: 'skal' }; return serve(); }
      if (!hand) return notNow();                                     // tom hand: säg vad som ska göras i stället för inget alls
    } });
    L.push({ id: 'ugn', r: [OVEN.x0, OVEN.y0, OVEN.x1, OVEN.y1], act: () => ovenDown() });
    L.push({ id: 'form-hylla', r: [312, 40, 380, 66], act: () => { if (hand?.type === 'ves' && hand.id === 'form') returnToRack(); else if (!hand && ves.form.place === 'rack') pickVessel('form'); } });
    // ett kärl i handen kan också hällas i formen när den står i ugnen eller på hyllan
    return L;
  }
  // garneringsknapparna (bara medan man väljer): garn:<sort> och garn:klar
  const garnOpen = () => finished && !resultat;
  function garnSpots() {
    if (!garnOpen() || garn) return [];
    const L = [...GARN, 'klar'].map((k, i) => { const x = GP.x0 + 4 + i * (GP.bw + GP.gap); return { id: 'garn:' + k, r: [x, GP.by, x + GP.bw, GP.by + GP.bw], act: () => (k === 'klar' ? skipGarn() : pickGarn(k)) }; });
    return L;
  }
  const spotAt = (x, y) => spots().find((s) => x >= s.r[0] && x <= s.r[2] && y >= s.r[1] && y <= s.r[3]);

  // ---------- guiden: vad ska man klicka på nu? ----------
  function guideTarget() {
    const s = steps[cur];
    if (!s || finished) return null;
    const vid = bind[s.v] || (['skal', 'mixer', 'tallrik', 'form'].includes(s.v) ? s.v : null);
    const anyFree = (kind) => ['gryta1', 'gryta2', 'panna1', 'panna2'].find((id) => KIND[id] === kind && !roleOf(id) && ves[id].place === 'rack');
    const posOf = (id) => { const v = ves[id]; if (v.place?.startsWith('b')) return 'platta' + v.place.slice(1); if (v.place === 'rack') return 'rack:' + id; if (v.place === 'ugn') return 'ugn'; return { skal: 'bunken', mixer: 'mixer', tallrik: 'tallrik' }[id] || null; };
    switch (s.t) {
      case 'vatten': { if (hand?.type === 'ves') return 'diskho'; if (vid) return posOf(vid); const f = anyFree('gryta'); return f ? 'rack:' + f : null; }
      case 'stall': return hand?.type === 'ves' ? 'platta' + Math.max(0, burners.findIndex((b) => !b.v)) : 'rack:' + (vid || anyFree(s.v));
      case 'varme': { const b = vid ? burnerOf(vid) : -1; return b >= 0 ? 'vred' + b : null; }
      case 'i': if (hand?.type === 'ing') return vid ? posOf(vid) : null; return s.hack ? (board.ing === s.ing ? 'bradan' : 'ing:' + s.ing) : 'ing:' + s.ing;
      case 'hacka': return hand?.type === 'ing' || board.ing ? 'bradan' : 'ing:' + s.ing;
      case 'vanta': return null;
      case 'avrinn': return hand?.type === 'ves' ? 'diskho' : vid ? posOf(vid) : null;
      case 'hall': { const f = bind[s.from] || s.from, to = bind[s.to] || s.to; return hand ? posOf(to) : posOf(f); }
      case 'vispa': return vid ? posOf(vid) : null;
      case 'ugn': return hand?.type === 'ves' && hand.id === 'form' ? 'ugn' : ves.form.place === 'rack' ? 'form-hylla' : posOf('form');
      case 'mixa': return ves.mixer.mixT > 0 ? null : 'mixer';
      case 'upp': return hand ? 'tallrik' : vid ? posOf(vid) : null;
    }
    return null;
  }
  // håller man något som inte är klart (och ska lagas vidare)? ställ tillbaka det på spisen
  function guideTargetSafe() {
    // (håller man grytan för att fylla vatten eller hälla av är det kranen som gäller – inte "tillbaka på spisen")
    const s0 = steps[cur], kranNu = s0 && (s0.t === 'vatten' || s0.t === 'avrinn') && hand?.type === 'ves' && fits(s0.v, hand.id);
    if (!kranNu && hand?.type === 'ves' && !RAW.has(KIND[hand.id]) && ves[hand.id].items.length && progressOf(ves[hand.id]) < 1) {
      if (hand.id === 'form') return 'ugn';
      const free = burners.findIndex((b) => !b.v);
      return free >= 0 ? 'platta' + free : null;
    }
    return guideTarget();
    return null;
  }

  // ---------- slutet ----------
  function finish() {
    finished = true; finT = t;
    if (D) D.slutT = t;   // 🏆 klockan stannar när sista steget är gjort (garneringen räknas inte)
    ves.tallrik.dish = R.id;
    play('fanfare');
    for (let k = 0; k < 40; k++) particles.push({ x: PLATE.x, y: PLATE.y - 10, vx: (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 60, life: 1.2 + Math.random(), col: [0xffd23f, 0xff6a8a, 0x6fe08a, 0x8ad8ff, 0xb08af0][k % 5], grav: 1, k: 'conf' });
    // plattorna släcks med ett klick och en liten rökpuff (rapportförslag a12)
    let slackt = 0;
    burners.forEach((b, i) => { if (b.on) { b.on = false; slackt++; puff([BURN[i].x, BURN[i].y - 2], 0xc8c0b8, 5); } });
    if (slackt) play('click');
    // rätten glänser och man får garnera tallriken (rapportförslag s5); resultatrutan kommer efter valet,
    // efter KLAR eller av sig själv efter GARN_WAIT sekunder (förut: 2,6 s efter sista steget)
    garnEnd = t + JUBEL + GARN_WAIT;   // (först tummarna upp, sedan garneringsrutan)
  }
  function pickGarn(k) {
    if (!garnOpen() || garn || !GARN.includes(k)) return;
    garn = k; ves.tallrik.garn = k; garnEnd = t + 1.2;
    play('ok');
    const [ax, ay] = garnAt(R.id), gx = PLATE.x - (DW >> 1) + ax, gy = PLATE.y - DH + 9 + ay;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; particles.push({ x: gx, y: gy, vx: Math.cos(a) * (18 + (i % 3) * 8), vy: Math.sin(a) * (12 + (i % 3) * 6) - 8, life: 0.7, life0: 0.7, col: i & 1 ? 0xfff6c8 : 0xffd23f, k: 'glit' }); }
  }
  function skipGarn() { if (!garnOpen() || garn) return; garnEnd = t + 0.05; play('click'); }
  function result() {
    if (D) { duellResultat(A, { r: R.id, sek: duellSek(), fel: D.fel, garn, mot: D.mot, dag: D.dag, dishCanvas, DW, DH, slut: () => A.go('room') }); return; }
    const res = g.cook(R.id, N);
    if (!res.ok) { toast(res.msg || $t('Något gick fel i köket.'), 'bad'); A.go('room'); return; }
    const gGlad = garn ? g.garnera(R.id, garn) : 0;
    const titel = KOCK_TITLAR[res.niva - 1];
    const hemma = hemmaAttBjuda(g);   // 🍽️ barnet hemma (vaket, inte i skolan) kan bjudas på maten
    openModal($t`${R.icon} ${R.name} – smaklig måltid!`, `<div class="kok-res">${'<canvas class="kok-dish" data-dish="' + R.id + '" width="' + DW * 3 + '" height="' + DH * 3 + '"></canvas>'}
      <p style="font-size:var(--f2);margin-top:0">${$t`Du åt en portion: <b>+${res.fill} mätthet</b>${res.glad ? `, <b>+${res.glad} 😊</b>` : ''}${res.energi ? `, <b>+${res.energi} ⚡</b>` : ''}.`}</p>
      ${res.vecka ? `<p class="kok-vecka-res">${res.vecka.glad ? $t`⭐ <b>Veckans recept</b> från Pixelposten: +${res.vecka.fill} mätthet och +${res.vecka.glad} 😊 extra!` : $t`⭐ <b>Veckans recept</b> från Pixelposten: +${res.vecka.fill} mätthet extra!`}</p>` : ''}
      ${gGlad ? `<p style="font-size:var(--f2)">${$t`🌿 Snyggt garnerat: <b>+${gGlad} 😊</b>`}</p>` : ''}
      ${res.lador ? `<p style="font-size:var(--f2)" data-lador>${$t`🍱 <b>${res.lador} matlådor</b> står i kylskåpet – värm och ät när du vill!`}</p>` : ''}
      ${hemma.length ? `<p class="kok-bjud" style="font-size:var(--f2)">${hemma.map((h, i) => `<button type="button" class="btn btn-small btn-gold" data-bjud="${i}">${esc($t`🍽️ Bjud ${h.namn}`)}</button>`).join(' ')}</p>` : ''}
      ${res.overflow ? `<p style="font-size:var(--f2)" class="bad">${$t`Kylen var full – ${res.overflow} portioner fick inte plats.`}</p>` : ''}
      <p style="font-size:var(--f2)">👩‍🍳 ${res.betterNow ? `${$t`Du blir bättre på ${R.name.toLowerCase()}: ${'★'.repeat(res.stars)}!`} ` : ''}${res.nyNiva ? $t`<b>Ny kocknivå: ${titel}!</b>` : $t`Kocknivå: ${titel}`}</p></div>`,
    [{ label: $t('🍽️ Tack för maten!'), cls: 'btn-go', onClick: () => { closeModal(); A.go('room'); } }], { closable: false });
    const cv = document.querySelector('#modal canvas[data-dish]');
    if (cv) { const x = cv.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(dishCanvas(R.id, garn), 0, 0, DW, DH, 0, 0, cv.width, cv.height); }
    if (res.nyNiva) play('fanfare');
    // 🍽️ Bjud: en matlåda av rätten går åt om storkoket gav några, annars delar ni på portionen
    let lador = res.lador | 0;
    document.querySelectorAll('#modal [data-bjud]').forEach((b) => (b.onclick = () => {
      const h = hemma[+b.dataset.bjud], lada = lador > 0 && (g.matlador?.[R.id] | 0) > 0;
      const r = bjud(g, h.vem, R.id, { lada });
      if (!r.ok) return;
      if (lada) { lador--; const el = document.querySelector('#modal [data-lador]'); if (el) { if (lador) el.innerHTML = $t`🍱 <b>${lador} matlådor</b> står i kylskåpet – värm och ät när du vill!`; else el.remove(); } }
      play('ok'); b.disabled = true; b.textContent = `✓ ${h.namn}`;
      const sv = document.createElement('small'); sv.className = 'sp'; sv.textContent = ` 😋 «${r.rad}»`; b.after(sv);   // (svaret står kvar i rutan)
      toast($t`😋 ${h.namn} smakade: «${r.rad}»` + (r.glad ? ` +${r.glad} 😊` : ''), 'good');
      try { window.dispatchEvent(new CustomEvent('barn-sag', { detail: r.rad })); } catch { /* ok */ }
    }));
  }
  function askAbort() {
    if (finished) return;
    if (D) { openModal($t('🏆 Sluta duellen?'), `<p style="font-size:var(--f2)">${$t('Tiden sparas inte om du slutar nu. Du kan starta igen när du vill.')}</p>`, [
      { label: $t('Laga vidare'), cls: 'btn-go', onClick: closeModal },
      { label: $t('Sluta'), onClick: () => { closeModal(); A.go('room'); } },
    ]); return; }
    openModal($t('🍳 Sluta laga mat?'), `<p style="font-size:var(--f2)">${$t('Råvarorna ligger kvar i kylskåpet – inget går åt om du slutar nu.')}</p>`, [
      { label: $t('Laga vidare'), cls: 'btn-go', onClick: closeModal },
      { label: $t('Sluta'), onClick: () => { closeModal(); A.go('room'); } },
    ]);
  }

  // ---------- effekter ----------
  function puff([x, y], col, n) { for (let k = 0; k < n; k++) particles.push({ x: x + (Math.random() - 0.5) * 10, y, vx: (Math.random() - 0.5) * 16, vy: -12 - Math.random() * 14, life: 0.7, life0: 0.7, col, k: 'poof' }); }
  // vatten: en stråle från kranen ner i grytan man håller (eller från grytan ner i hon när man häller av – då ångar det)
  function pour(x, y, col, drain = false) {
    const from = drain ? (hover ? [hover.x - 13, hover.y - 8] : [x - 6, y - 24]) : [300, 92];
    const to = drain ? SINK.y1 - 6 : hover && hover.y - 8 > from[1] + 4 ? Math.min(y, hover.y - 8) : y;
    fx.streams.push({ x: from[0], y0: from[1], y1: to, t0: t, dur: drain ? 0.4 : 0.6 });
    for (let k = 0; k < 10; k++) particles.push({ x: from[0] + (Math.random() - 0.5) * 6, y: to, vx: (Math.random() - 0.5) * 30, vy: -20 - Math.random() * 20, life: 0.45, life0: 0.45, col, k: 'drop', grav: 1 });
    if (drain) for (let k = 0; k < 7; k++) particles.push({ x: x + (Math.random() - 0.5) * 30, y: y - 4, vx: (Math.random() - 0.5) * 8, vy: -12 - Math.random() * 8, life: 1.4, life0: 1.4, k: 'steam' });
  }

  // ---------- uppdatering ----------
  function update(dt) {
    t += dt;
    if (finished && t - finT < 2.4 && Math.random() < dt * 10) particles.push({ x: PLATE.x + (Math.random() - 0.5) * 36, y: PLATE.y - 8 + (Math.random() - 0.5) * 12, vx: 0, vy: -6, life: 0.4, life0: 0.4, col: 0xfff6c8 });   // rätten glänser
    for (const id of Object.keys(ves)) {
      const v = ves[id], b = burnerOf(id), onB = b >= 0 && burners[b].on, inOven = oven.v === id;
      const heated = onB || inOven;
      v.heated = heated;                                            // (textraden frågar «VÄRME PÅ?» bara när plattan är av)
      v.heat = Math.max(0, Math.min(1, v.heat + (heated ? dt / 1.6 : -dt / 2)));
      if (id === 'mixer' && v.mixT > 0) { v.mixT -= dt; if (v.mixT <= 0) { v.mixed = true; for (const it of v.items) it.prog = 1; play('ok'); const s = findStep((x) => x.t === 'mixa'); if (s) s.flag = true; } }
      if (RAW.has(KIND[id])) { for (const it of v.items) it.prog = 1; continue; }
      if (v.heat >= 1) for (const it of v.items) { const need = needOf(it, v, inOven); if (need === 0) it.prog = 1; else if (need < Infinity) it.prog = Math.min(1, it.prog + dt / need); }
      for (const it of v.items) if (needOf(it, v, inOven) === 0) it.prog = 1;
      // ånga när vattnet kokar (eller såsen puttrar), stänk och lite os när pannan steker – inte inne i ugnen
      if (v.heat >= 1 && (v.water || v.items.length) && !inOven) {
        const [x, y] = vesPos(v), pan = KIND[id] === 'panna' && !v.water;
        if (!pan && Math.random() < dt * (v.water ? 5 : 2.5)) particles.push({ x: x + (Math.random() - 0.5) * 16, y: y - 3, vx: (Math.random() - 0.5) * 5, vy: -10 - Math.random() * 6, life: 1.5, life0: 1.5, k: 'steam' });
        if (pan && Math.random() < dt * 11) particles.push({ x: x + (Math.random() - 0.5) * 20, y: y + 1, vx: (Math.random() - 0.5) * 40, vy: -20 - Math.random() * 24, life: 0.45, life0: 0.45, k: 'spit', grav: 1 });
        if (pan && Math.random() < dt * 2.2) particles.push({ x: x + (Math.random() - 0.5) * 14, y: y - 2, vx: (Math.random() - 0.5) * 4, vy: -9, life: 1.1, life0: 1.1, k: 'smoke' });
      }
    }
    for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.grav) p.vy += 120 * dt; p.life -= dt; }
    for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life <= 0) particles.splice(i, 1);
    if (!finished) advance();
    else if (!resultat && t >= garnEnd) { resultat = true; result(); }
  }

  // ---------- ritning ----------
  // (bara för bilden: när vispen/sleven senast rördes, när plattorna slogs på, när kniven senast högg, vattenstrålarna)
  const fx = { stirT: {}, stirs: {}, onT: [-9, -9, -9, -9], wasOn: [false, false, false, false], chopT: -9, chops: 0, streams: [] };
  const isVes = (x, id) => bind[x.v] === id || x.v === id;
  const mixNOf = (id) => (steps.find((x) => x.t === 'vispa' && !x.done && isVes(x, id)) || steps.find((x) => x.t === 'vispa' && isVes(x, id)))?.n || 4;
  function toolOf(v) {
    if ((fx.stirs[v.id] || 0) !== (v.stirs || 0)) { if ((v.stirs || 0) > (fx.stirs[v.id] || 0)) fx.stirT[v.id] = t; fx.stirs[v.id] = v.stirs || 0; }
    const s = steps[cur], t0 = fx.stirT[v.id] ?? -9;
    return (s && s.t === 'vispa' && isVes(s, v.id)) || t - t0 < 0.5 ? { t0 } : null;
  }
  const vopts = (v, o = {}) => ({ ...o, mixN: mixNOf(v.id), tool: kockRor(v, toolOf(v)) });
  // sleven/vispen: kocken håller i den (js/scenes/kocken.js) – utom när händerna är upptagna, då står den kvar i kärlet
  function kockRor(v, tool) {
    const pl = v.place === 'skal' ? 'bunken' : v.place?.startsWith('b') ? 'platta' + v.place.slice(1) : null, k = KIND[v.id], S = SHAPE[k];
    if (!tool || !pl || hand || finished || !(v.items.length || v.water)) return tool;
    const [x, y] = vesPos(v);
    return kocken.ror(tool, x, y + depthOf(v, k) - 1, S.rx, S.ry, k === 'skal', pl) ? null : tool;
  }
  // kockens händer under pilen: det som aldrig får täckas är textraden, X, kortet, hyllan och det pilen pekar på
  function kockBak(ctx, gt) {
    const ty = topY(), r = gt && spots().find((x) => x.id === gt)?.r;
    kocken.bak(ctx, { jubel: finished ? t - finT : -1, dolj: resultat || (finished && t - finT >= JUBEL),
      skydd: [[112, ty - 2, 384, ty + 20], [CARD.x0, 0, CARD.x1 + 2, CARD.y1 + 2], [SHELF.x0, SHELF.y - 14, SHELF.x1, SHELF.y + 14], ...(r ? [[...r, gt]] : [])] });
  }
  function draw(ctx) {
    ctx.setTransform(A.pxs, 0, 0, A.pxs, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(BG, 0, 0);
    kocken.start(t, A.view?.safe);
    const gt = guideTargetSafe(), pulse = 0.5 + Math.sin(t * 6) * 0.5;
    // receptkortet (papperet ligger i bakgrunden, texten skrivs här)
    drawCard(ctx);
    // vreden: pekaren visar av/på, kartan bredvid vilken platta vredet styr och lampan under den lyser när plattan är på
    KNOB.forEach((k) => {
      const on = burners[k.b].on;
      put(ctx, knobArt(on ? 1 : 0), k.x, 157);
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([dx, dy], q) => r1(ctx, k.x + 6 + dx * 2, 155 + dy * 2, 1, 1, q === k.b ? (on ? 0xff7a3a : 0xffd23f) : 0x5a5a66));
      r1(ctx, k.x + 6, 160, 3, 1, on ? 0xff4a2a : 0x4a1e22); if (on) r1(ctx, k.x + 6, 160, 1, 1, 0xffb090);
    });
    // plattorna glöder: tre steg medan de värms, lite flimmer
    BURN.forEach((b, i) => {
      const on = burners[i].on;
      if (on && !fx.wasOn[i]) fx.onT[i] = t;
      fx.wasOn[i] = on;
      if (on) put(ctx, glowArt(Math.min(2, Math.floor((t - fx.onT[i]) / 0.45)), Math.floor(t * 5 + i) % 2), b.x, b.y);
    });
    // kärlen: listen och hyllan
    for (const id of ['gryta1', 'gryta2', 'panna1', 'panna2', 'form']) { const v = ves[id]; if (v.place === 'rack') { const [x, y] = vesPos(v); drawVessel(ctx, v, x, y, t, { rack: true }); } }
    // ugnen: varmt ljus bakom glaset, formen på gallret, glansen framför och displayen (värmen, sedan tiden kvar)
    if (oven.v) {
      ctx.drawImage(ovenLitArt(Math.floor(t * 3) % 2), WIN.x0, WIN.y0);
      const [x, y] = vesPos(ves.form); drawVessel(ctx, ves.form, x, y, t, { bar: true });
      ctx.drawImage(ovenGlassArt(), WIN.x0, WIN.y0);
      const f = ves.form, rem = f.items.length ? Math.max(...f.items.map((it) => (1 - Math.min(1, it.prog)) * (UGN[it.ing] ?? 5))) : 0;
      const s = f.heat < 1 ? String(Math.round(50 + f.heat * 150)) : `0:${String(Math.ceil(rem)).padStart(2, '0')}`;
      r1(ctx, 187, 155, 20, 5, 0x0e1a14);
      ctxText(ctx, SMALL, s, 197 - (textW(SMALL, s) >> 1), 155, f.heat < 1 ? '#ffb040' : rem <= 0 && Math.floor(t * 3) % 2 ? '#1a5a32' : '#3ae080');
    }
    // bunken, mixern (lampan på foten blinkar när den snurrar), spisen, tallriken
    if (!(hand?.type === 'bowl' || (hand?.type === 'ves' && hand.id === 'skal'))) drawVessel(ctx, ves.skal, BOWL.x, BOWL.y - 6, t, vopts(ves.skal));
    drawVessel(ctx, ves.mixer, MIXER.x, MIXER.y - 36, t);
    if (ves.mixer.mixT > 0) r1(ctx, MIXER.x + 4, MIXER.y - 4, 2, 1, Math.floor(t * 8) & 1 ? 0x8af0a0 : 0x2f8f46);
    burners.forEach((B) => { if (B.v) { const v = ves[B.v], [x, y] = vesPos(v); drawVessel(ctx, v, x, y, t, vopts(v, { bar: true })); } });
    drawVessel(ctx, ves.tallrik, PLATE.x, PLATE.y, t);
    // skärbrädan: råvaran i dubbel storlek, kniven som hugger där nästa snitt ska gå, sedan en hög med bitar
    if (board.ing) {
      if (board.chops !== fx.chops) { if (board.chops > fx.chops) fx.chopT = t; fx.chops = board.chops; }
      const cx = (BOARD.x0 + BOARD.x1) / 2 - 6, cy = (BOARD.y0 + BOARD.y1) / 2;
      if (board.chops >= CHOPS) {
        const sist = !hand && t - fx.chopT < 0.3;                  // sista hugget syns innan kocken släpper kniven
        if (sist) { ctx.drawImage(boardClean(), BOARD.x0, BOARD.y0); kocken.kniv(cx + 4, cy - 9, cy + 11, 16, t - fx.chopT < 0.12); }
        drawPile(ctx, board.ing, 14, 11, 4.5, cx, cy + 2);
      }
      else {
        ctx.drawImage(boardClean(), BOARD.x0, BOARD.y0);           // kniven ligger inte kvar på brädan – man håller den
        const big = bigIcon(board.ing), cuts = [[], [8, 16]][board.chops] || [], bx = cx - (big.width >> 1), by = cy + 11 - big.height;
        const edges = [0, ...cuts, big.width];
        for (let s = 0; s < edges.length - 1; s++) { const a = edges[s], w = edges[s + 1] - a; ctx.drawImage(big, a, 0, w, big.height, bx + a + s * 2 - cuts.length, by, w, big.height); }
        const down = t - fx.chopT < 0.12;
        if (hand) put(ctx, knifeArt(), bx + [12, 16][board.chops], down ? cy + 5 : cy - 9 - (Math.floor(t * 3) & 1));
        else kocken.kniv(bx + [12, 16][board.chops], cy - 9, by + big.height, [12, 16][board.chops], down);
      }
    }
    // ingredienshyllan: råvarorna med en skugga på hyllan och en lapp (× portionerna, OK när de är använda)
    ingList.forEach((ing, i) => {
      const x = SHELF.x0 + 10 + i * 24, used = !remaining().some((s) => s.ing === ing), lab = used ? $t('OK') : `X${N}`;
      r1(ctx, x + 2, SHELF.y, 9, 1, WOOD[3]);
      ctx.globalAlpha = used ? 0.4 : 1;
      ctx.drawImage(ravaraIcon(ing), x, SHELF.y - 12);
      ctx.globalAlpha = 1;
      put(ctx, tagArt(used ? 1 : 0), x + 6, SHELF.y + 3);
      ctxText(ctx, SMALL, lab, x + 6 - (textW(SMALL, lab) >> 1), SHELF.y + 7, used ? '#2f7a3e' : '#5a3a1e');
    });
    // vattenstrålarna (kranen, eller grytan som hälls av)
    for (let i = fx.streams.length - 1; i >= 0; i--) if (t - fx.streams[i].t0 > fx.streams[i].dur) fx.streams.splice(i, 1);
    for (const s of fx.streams) {
      const age = (t - s.t0) / s.dur, len = s.y1 - s.y0;
      const y0 = Math.round(s.y0 + (age > 0.75 ? (age - 0.75) / 0.25 * len : 0)), y1 = Math.round(s.y0 + Math.min(1, age / 0.15) * len);
      for (let y = y0; y < y1; y++) { const ph = (y + Math.floor(t * 40)) & 3; r1(ctx, s.x, y, 1, 1, ph < 2 ? WATER[4] : WATER[3]); r1(ctx, s.x + 1, y, 1, 1, ph === 1 ? WATER[3] : WATER[2]); }
      if (y1 >= s.y1 && age < 0.9) { const k = Math.floor(t * 20) & 1; r1(ctx, s.x - 1 - k, s.y1 - 1, 1, 1, WATER[4]); r1(ctx, s.x + 2 + k, s.y1 - 1, 1, 1, WATER[4]); r1(ctx, s.x - 2, s.y1 - 2 - k, 1, 1, WATER[3]); }
    }
    // partiklar: ånga och os (moln som växer och glesnar), stänk från pannan, droppar, konfetti
    for (const p of particles) {
      const a = p.life / (p.life0 || 0.7);
      if (p.k === 'steam' || p.k === 'smoke') put(ctx, puffArt(p.k, a > 0.66 ? 0 : a > 0.33 ? 1 : 2, a > 0.6 ? 2 : a > 0.3 ? 1 : 0), p.x, p.y);
      else if (p.k === 'poof') put(ctx, puffArt('poof', a > 0.5 ? 0 : 1, a > 0.5 ? 2 : a > 0.25 ? 1 : 0, p.col), p.x, p.y);
      else if (p.k === 'spit') r1(ctx, p.x, p.y, 1, 1, a > 0.5 ? 0xfff6c8 : 0xf0b040);
      else if (p.k === 'drop') r1(ctx, p.x, p.y, 1, 2, a > 0.5 ? WATER[4] : WATER[3]);
      else if (p.k === 'glit') { const big = a > 0.45; r1(ctx, p.x, p.y, 1, 1, 0xfffcf2); if (big) { r1(ctx, p.x - 1, p.y, 1, 1, p.col); r1(ctx, p.x + 1, p.y, 1, 1, p.col); r1(ctx, p.x, p.y - 1, 1, 1, p.col); r1(ctx, p.x, p.y + 1, 1, 1, p.col); } }
      else if (p.k === 'conf') { const f = Math.floor(p.life * 12) & 1; r1(ctx, p.x, p.y, f ? 2 : 1, f ? 1 : 2, p.col); r1(ctx, p.x + (f ? 0 : 1), p.y + (f ? 1 : 0), 1, 1, mul(p.col, 0.6)); }
      else { r1(ctx, p.x, p.y, 2, 1, p.col); r1(ctx, p.x, p.y + 1, 2, 1, mul(p.col, 0.6)); }
    }
    const bar = kocken.hall(hand, hover, gt && spots().find((x) => x.id === gt)?.r);   // var det man bär ritas
    kockBak(ctx, gt);
    // guidepilen och hörnen runt målet (pulserar en pixel ut och in)
    if (gt) {
      const s = spots().find((x) => x.id === gt);
      if (s) {
        const [x0, y0, x1, y1] = s.r, o = pulse > 0.5 ? 1 : 0;
        corners(ctx, x0 - o, y0 - o, x1 + o, y1 + o);
        const bob = Math.round(Math.abs(Math.sin(t * 5)) * 3), ax = Math.round((x0 + x1) / 2), ay = Math.max(topY() + 13, y0 - 15 - bob);
        // står pilen över receptkortet eller hyllans etiketter pekar den från sidan i stället (rapportförslag u8)
        const over = (bx0, by0, bx1, by1) => ax + 8 > bx0 && ax - 8 < bx1 && ay + 14 > by0 && ay - 1 < by1;
        if (over(CARD.x0, CARD.y0, CARD.x1, CARD.y1) || over(SHELF.x0, SHELF.y + 1, SHELF.x1, SHELF.y + 15)) {
          const cy = Math.round((y0 + y1) / 2), hoger = x1 + 30 < A.W;
          ctx.save(); ctx.translate(hoger ? x1 + 15 + bob : x0 - 15 - bob, cy); ctx.rotate(hoger ? Math.PI / 2 : -Math.PI / 2); put(ctx, arrowArt(), 0, 0); ctx.restore();
        } else put(ctx, arrowArt(), ax, ay);
      }
    }
    // det man håller i (med en skugga under), eller rutan «I HANDEN» när man inte pekar någonstans
    if (hand) {
      const [hx, hy] = bar ? [Math.round(bar.x), Math.round(bar.y)] : [350, 40];
      if (!hover) { put(ctx, handPanelArt(), 328, 15); ctxText(ctx, SMALL, $t('I HANDEN'), 333, 18, '#e8b230'); }
      if (hand.type === 'ing') {
        if (!kocken.haller()) put(ctx, shadowArt(5), hx + 1, hy + 1);
        if (hand.hack) drawPile(ctx, hand.id, 6, 5, 2, hx, hy - 4);
        else { const ic = ravaraIcon(hand.id); ctx.drawImage(ic, hx - (ic.width >> 1), hy - 2 - ic.height); }
      } else if (hand.type === 'ves') { const k = KIND[hand.id]; if (!kocken.haller()) put(ctx, shadowArt(k === 'panna' || k === 'form' || k === 'tallrik' ? 12 : 9), hx + 2, hy - 8 + SHY[k]); drawVessel(ctx, ves[hand.id], hx, hy - 8, t, vopts(ves[hand.id])); }
      else if (hand.type === 'bowl') { if (!kocken.haller()) put(ctx, shadowArt(9), hx + 2, hy - 6 + SHY.skal); drawVessel(ctx, ves.skal, hx, hy - 6, t, vopts(ves.skal)); }
    }
    kocken.fram(ctx);   // fingrarna runt det man bär
    if (garnOpen() && t - finT >= JUBEL) drawGarnPanel(ctx);
    // textraden högst upp: nästa steg (eller ett besked) i en mörk ruta med guldkant
    const line = topLine(), ty = topY();
    const w = Math.min(248, textW(SMALL, line) + 12), x0 = Math.round(116 + (250 - w) / 2);
    r1(ctx, x0 + 1, ty, w - 2, 13, 0x0e0c12); r1(ctx, x0, ty + 1, w, 11, 0x0e0c12);
    r1(ctx, x0 + 1, ty + 1, w - 2, 9, 0x1c1824); r1(ctx, x0 + 2, ty + 1, w - 4, 1, 0x3a3448);
    r1(ctx, x0 + 1, ty + 10, w - 2, 1, 0xe8b230); r1(ctx, x0 + 1, ty + 11, w - 2, 1, 0x9a6a14);
    r1(ctx, x0 + 2, ty + 13, w - 2, 1, 'rgba(20,12,30,.28)');
    ctxText(ctx, SMALL, line, x0 + 6, ty + 3, t - msgT < 2.2 && !finished ? '#ff9a7a' : '#ffd23f');
    // avbryt-knappen
    put(ctx, xBtnArt(), 366, ty);
    if (D) drawDuell(ctx, ty);
  }
  // 🏆 Kockduellen: klockan i en mörk ruta med guldkant på väggen under hyllan till höger (alltid i det synliga och
  // aldrig över något man trycker på), och 3-2-1 mitt på spisen innan klockan går. Varje fel blinkar «+3» i rött.
  function drawDuell(ctx, ty) {
    if (nedrakning()) drawNedrakning(ctx);
    if (garnOpen()) return;   // (garneringsrutan ligger här då, och textraden visar sluttiden)
    const w = 54, h = 26, x0 = 329, y0 = Math.max(71, ty + 20), mot = D.mot, inre = w - 7;
    const kapa = (s, max) => { let k = s; while (k.length > 3 && textW(SMALL, k) > max) k = k.slice(0, -2) + '.'; return k; };
    r1(ctx, x0 + 1, y0, w - 2, h, 0x0e0c12); r1(ctx, x0, y0 + 1, w, h - 2, 0x0e0c12);
    r1(ctx, x0 + 1, y0 + 1, w - 2, h - 3, 0x1c1824); r1(ctx, x0 + 2, y0 + 1, w - 4, 1, 0x3a3448);
    r1(ctx, x0 + 1, y0 + h - 3, w - 2, 1, 0xe8b230); r1(ctx, x0 + 1, y0 + h - 2, w - 2, 1, 0x9a6a14);
    const min = total(duellSek(), D.fel), mt = tidText(mot.s);
    // klockikonen: en liten urtavla med visare (5×5)
    const cx = x0 + 6, cy = y0 + 5;
    r1(ctx, cx - 1, cy - 2, 3, 5, 0xfff8ec); r1(ctx, cx - 2, cy - 1, 5, 3, 0xfff8ec); r1(ctx, cx, cy - 1, 1, 2, 0x7a1e2e); r1(ctx, cx + 1, cy, 1, 1, 0x7a1e2e);
    ctxText(ctx, SMALL, tidText(min), x0 + 12, y0 + 3, finished ? '#6fe08a' : '#ffd23f');
    if (D.fel) { const f = '+' + D.fel * FEL_S; ctxText(ctx, SMALL, f, x0 + w - 3 - textW(SMALL, f), y0 + 3, t - D.felT < 0.8 && Math.floor(t * 8) % 2 ? '#fff8ec' : '#ff7a6a'); }
    ctxText(ctx, SMALL, kapa(String(mot.namn || '').toUpperCase(), inre), x0 + 4, y0 + 9, '#c8c0dc');
    ctxText(ctx, SMALL, kapa(mot.slag === 'spoke' ? $t('SPÖKTID') : $t('TID'), inre - textW(SMALL, mt) - 3), x0 + 4, y0 + 16, '#a8a0c0');
    ctxText(ctx, SMALL, mt, x0 + w - 3 - textW(SMALL, mt), y0 + 16, min <= mot.s ? '#6fe08a' : '#ff9a7a');
  }
  const SIFFROR = { 1: ['.1.', '11.', '.1.', '.1.', '111'], 2: ['111', '..1', '111', '1..', '111'], 3: ['111', '..1', '.11', '..1', '111'] };
  function drawNedrakning(ctx) {
    const kvar = Math.ceil(D.go - t), B = 4, cx = 192, cy = 120;
    // mörk platta med guldkant och siffran i block om 4×4 spelpixlar (samma pixelstorlek, bara större siffra)
    const pw = 44, ph = 40, px = cx - pw / 2, py = cy - ph / 2;
    r1(ctx, px + 1, py, pw - 2, ph, 0x0e0c12); r1(ctx, px, py + 1, pw, ph - 2, 0x0e0c12);
    r1(ctx, px + 1, py + 1, pw - 2, ph - 3, 0x1c1824); r1(ctx, px + 1, py + ph - 3, pw - 2, 1, 0xe8b230); r1(ctx, px + 1, py + ph - 2, pw - 2, 1, 0x9a6a14);
    const S = SIFFROR[kvar] || SIFFROR[1], sx = cx - (3 * B) / 2, sy = py + 5;
    S.forEach((rad, y) => [...rad].forEach((c, x) => { if (c === '1') { r1(ctx, sx + x * B + 1, sy + y * B + 1, B, B, 0x9a6a14); } }));
    S.forEach((rad, y) => [...rad].forEach((c, x) => { if (c === '1') { r1(ctx, sx + x * B, sy + y * B, B, B, 0xffd23f); r1(ctx, sx + x * B, sy + y * B, B, 1, 0xfff2b0); } }));
    const txt = $t('REDO?');
    ctxText(ctx, SMALL, txt, cx - (textW(SMALL, txt) >> 1), py + ph - 10, '#fff8ec');
  }
  // garneringsrutan: mörk ruta med guldkant (som textraden), frågan, fyra knappar med garneringen målad
  // i dubbel storlek (omritad, inte förstorad) och KLAR; en guldlist under som krymper tills rutan går vidare
  function drawGarnPanel(ctx) {
    const { x0, y0, w, h } = GP;
    put(ctx, garnPanelArt(), x0, y0);
    const q = $t('GARNERA TALLRIKEN?');
    ctxText(ctx, SMALL, q, x0 + ((w - textW(SMALL, q)) >> 1), y0 + 4, '#ffd23f');
    const hov = hover && !garn ? garnSpots().find((s) => hover.x >= s.r[0] && hover.x <= s.r[2] && hover.y >= s.r[1] && hover.y <= s.r[3])?.id : null;
    [...GARN, 'klar'].forEach((k, i) => {
      const bx = GP.x0 + 4 + i * (GP.bw + GP.gap), by = GP.by, on = garn === k, dim = garn && !on;
      ctx.globalAlpha = dim ? 0.45 : 1;
      if (k === 'klar') {
        pill(ctx, bx, by, GP.bw, GP.bw, 0x2f8f46, 0x5ac86e, 0x123a1e);
        r1(ctx, bx + 1, by + GP.bw - 2, GP.bw - 2, 1, 0x1f6a32);
        const tw = textW(SMALL, $t('KLAR'));
        ctxText(ctx, SMALL, $t('KLAR'), bx + ((GP.bw - tw) >> 1), by + 9, '#f4ffe8');
      } else {
        put(ctx, garnBtnArt(), bx, by);
        const ic = garnIcon(k);
        ctx.drawImage(ic, bx + ((GP.bw - ic.width) >> 1), by + ((GP.bw - ic.height) >> 1) + (on ? 1 : 0));
      }
      ctx.globalAlpha = 1;
      if (on || hov === 'garn:' + k) corners(ctx, bx - 1, by - 1, bx + GP.bw, by + GP.bw);
    });
    if (!garn) { const left = Math.max(0, Math.min(1, (garnEnd - t) / GARN_WAIT)), bw = Math.round((w - 8) * left); r1(ctx, x0 + 4, y0 + h - 3, bw, 1, 0xe8b230); }
  }
  function topLine() {
    const st = steps[cur];
    let line = nedrakning() ? $t('KOCKDUELLEN BÖRJAR …') : finished ? (D ? $t`KLAR PÅ ${tidText(total(duellSek(), D.fel))}!` : $t('SMAKLIG MÅLTID!')) : t - msgT < 2.2 ? msg : st ? `${cur + 1}/${steps.length}: ${stepText(st, ves[bind[st.v]] || ves[st.v])}` : '';
    if (st?.t === 'vanta' && !finished && t - msgT >= 2.2) { const v = ves[bind[st.v]] || ves[st.v]; const wait = v?.items.find((it) => it.prog < 1), smet = v?.items.some((it) => it.ing === 'mjol'); line = `${cur + 1}/${steps.length}: ${smet && KARL[KIND[v.id]] ? $t`VÄNTA TILLS ${KARL[KIND[v.id]]} ÄR KLAR` : KIND[v?.id] === 'form' ? (wait ? $t`VÄNTA - ${best(wait.ing)} ÄR I UGNEN` : $t('VÄNTA - ÄR I UGNEN')) : (wait ? $t`VÄNTA - ${best(wait.ing)} LAGAS` : $t('VÄNTA - LAGAS'))}${v && !v.heated ? ` (${$t('VÄRME PÅ?')})` : ''}`; }
    return line;
  }
  function drawCard(ctx) {
    const { x0, x1, y0 } = CARD;
    const name = R.name.toUpperCase();
    ctxText(ctx, SMALL, name.length > 24 ? name.slice(0, 23) + '.' : name, x0 + 4, y0 + 6, '#7a1e2e');
    ctxText(ctx, SMALL, D ? $t('KOCKDUELL') : `${N > 1 ? portionOf(N).name.toUpperCase() + ' X' + N : $t('1 PORTION')}`, x0 + 4, y0 + 13, D ? '#c07a10' : '#9a7a5a');
    const first = Math.max(0, Math.min(cur - 3, steps.length - 9));
    steps.slice(first, first + 9).forEach((s, k) => {
      const i = first + k, y = y0 + 22 + k * 8, now = i === cur, ct = cardText(s), txt = ct.length + 2 > 26 ? ct.slice(0, 23) + '.' : ct;
      if (now) {   // överstrykningspennan och den röda pilen vid steget man är på
        r1(ctx, x0 + 2, y - 2, x1 - x0 - 5, 8, 0xffe98a); r1(ctx, x0 + 3, y - 2, x1 - x0 - 7, 1, 0xfff4c0); r1(ctx, x0 + 2, y + 5, x1 - x0 - 5, 1, 0xf4d260);
        r1(ctx, x0 + 1, y - 1, 1, 6, 0xffe98a); r1(ctx, x1 - 3, y - 1, 1, 5, 0xffe98a);
        for (let q = 0; q < 3; q++) r1(ctx, x0 + 4 + q, y + q, 1, 5 - q * 2, 0x7a1e2e);
      } else if (s.done) for (const [dx, dy] of [[0, 2], [1, 3], [2, 2], [3, 1], [4, 0]]) r1(ctx, x0 + 3 + dx, y + dy, 1, 1, 0x2f8f46);   // bocken
      else r1(ctx, x0 + 4, y + 2, 3, 1, 0x8a7a6a);
      ctxText(ctx, SMALL, txt, x0 + 11, y, s.done ? '#a8a294' : now ? '#7a1e2e' : '#3a2e24');
    });
  }
  return {
    update, draw,
    get worldX() { return hover?.x ?? 192; }, get worldY() { return hover?.y ?? 120; },
    // kameran på telefonen (main.js followCrop): följer pilen, så att det man ska trycka på alltid syns
    get camY() { if (garnOpen()) return (camY = 119); const id = guideTargetSafe(), r = id && spots().find((x) => x.id === id)?.r; if (r) camY = (r[1] + r[3]) / 2 + 18; return camY; },   // (garneringen: rutan och tallriken i bild)
    down(x, y) {
      hover = { x, y };
      const s = spotAt(x, y);   // (när rätten är klar finns bara garneringsknapparna)
      if (finished) { if (t - finT >= JUBEL) s?.act(); return; }   // (rutan syns först efter tummarna upp)
      if (s) { s.act(); return; }
      if (nedrakning()) return;
      if (hand?.type === 'ing') { hand = null; play('click'); }               // klick på bänken: lägg tillbaka
    },
    move(x, y) { hover = { x, y }; },
    exit() {},
    // testkrokar
    _debug: {
      state: () => ({ cur, n: steps.length, step: steps[cur] ? { ...steps[cur] } : null, finished, hand: hand ? { ...hand } : null, bind: { ...bind },
        ves: Object.fromEntries(Object.entries(ves).map(([k, v]) => [k, { place: v.place, water: !!v.water, heat: v.heat, items: v.items.map((it) => ({ ...it })), stirs: v.stirs }])),
        burners: burners.map((b) => ({ ...b })), board: { ...board }, target: guideTargetSafe(), recipe: R.id, portions: N,
        garn: { open: garnOpen() && !garn, val: garn, knappar: garnSpots().map((x) => x.id) },   // garneringen: klicka garn:<sort> eller garn:klar
        duell: D ? { go: D.go, nedrakning: nedrakning(), sek: duellSek(), fel: D.fel, total: total(duellSek(), D.fel), mot: { ...D.mot } } : null }),   // 🏆 Kockduellen
      click: (id) => { const s = spots().find((x) => x.id === id); if (!s) return false; s.act(); return true; },
      spot: (id) => { const s = spots().find((x) => x.id === id); return s ? { x: Math.round((s.r[0] + s.r[2]) / 2), y: Math.round((s.r[1] + s.r[3]) / 2) } : null; },
      rect: (id) => spots().find((x) => x.id === id)?.r || null,      // klickytan [x0, y0, x1, y1] (apprapporten om matlagningen)
      line: () => topLine(),                                          // textraden högst upp
      skip: (sec) => { for (let k = 0; k < sec * 20; k++) update(0.05); },
    },
  };
}
