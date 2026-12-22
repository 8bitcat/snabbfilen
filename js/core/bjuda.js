// 🍽️ BJUD NÅGON PÅ MATEN – matlagningsrapportens förslag s2 (en spelare önskade «interacting options with the NPCs»):
// en lagad portion kan bjudas till någon. De säger något om rätten (olika för olika personer och sorters mat:
// sött, soppa, starkt …) och blir glada, och den som bjuder får lite lycka.
//   • Hemma: barnet (js/core/barn.js) – knappen «🍽️ Bjud <namn>» i köksrutan när maten är klar (js/scenes/koket.js)
//     och vid matlådorna i kylskåpet (js/scenes/room.js). Bara när barnet är hemma och vaket. Har man gjort
//     storkok/megakok går en matlåda åt; en vanlig portion delar man på (ni äter tillsammans).
//   • I staden: tryck på en person (hen pratar som förut), tryck en gång till medan hen står kvar → välj en matlåda
//     ur kylskåpet (js/scenes/city.js). Hen svarar i sin pratbubbla med sin egen röst. Grannarna i villaområdet,
//     barn och kostymfolk svarar på sitt eget sätt.
//   • Kompisar och partnern (riktiga spelare): matlådan kan skickas med 🎁 i 👥 Kompisar (js/core/vannerapp.js) –
//     den hamnar i vännens kylskåp (presenter.js, gåvan { slag: 'mat', id: <recept-id> }).
// Lyckan: BJUD_GLAD per gång, högst BJUD_TAK om dagen (g.glad med nyckeln 'bjuda'). Barnet gör dessutom familjen
// gladare (nyckeln 'barn', samma tak som önskningarna). Inga köp, inget att betala.
// Sparas: g.bjudTips = hur många gånger tipset «tryck igen för att bjuda» har visats i staden (högst TIPS_MAX).
import { $t } from './i18n.js';
import { receptOf } from '../game.js';
import { hemma, stegAv, GLAD_TAK } from './barn.js';

export const BJUD_GLAD = 3, BJUD_TAK = 9, BARN_GLAD = 2, TIPS_MAX = 3;

// vilken sorts mat rätten är (styr vad man säger om den)
const SMAK = {
  pannkakor: 'sott', appelkaka: 'sott',
  fruktsallad: 'frukt', tropisk: 'frukt', smoothie: 'frukt',
  grot: 'frukost', omelett: 'frukost', ostmacka: 'frukost',
  potatissoppa: 'soppa',
  chili: 'stark', bonchili: 'stark',
  pastapomodoro: 'pasta', kottfarssas: 'pasta', carbonara: 'pasta',
  tacos: 'mys', kycklingwrap: 'mys', guacamole: 'mys', hempizza: 'mys',
};
export const smakAv = (id) => SMAK[id] || 'mat';

const OM_MATEN = () => ({
  sott: [$t('Mmm, så sött och gott! 😋'), $t('Det här är ju efterrätt! Tack!')],
  frukt: [$t('Så fräscht! Precis vad jag behövde.'), $t('Mmm, saftigt och gott! Tack!')],
  frukost: [$t('Perfekt frukost! Tack!'), $t('Nu blev jag pigg. Tack!')],
  soppa: [$t('Varm soppa värmer hela magen!'), $t('Mmm, len och god. Tack!')],
  stark: [$t('Oj, lite starkt – men gott!'), $t('Kryddigt och jättegott!')],
  pasta: [$t('Pasta är det bästa jag vet!'), $t('Mmm, som på en restaurang i Italien!')],
  mys: [$t('Det känns som fredagsmys!'), $t('Mmm, hur gjorde du den här? Supergott!')],
  mat: [$t('Vad gott! Har du lagat det själv?'), $t('Mmm, riktig hemlagad mat. Tack!')],
});
const OM_DIG = () => ({
  barn: [$t('Du lagar godast mat i hela världen!'), $t('Tack! Jag åt upp allt!')],
  tonaring: [$t('Okej, det här var faktiskt riktigt gott.'), $t('Tack! Kan du lära mig laga den?')],
  bebis: [$t('Mmm-mmm! 😋'), $t('Mer! Mer!')],
  kid: [$t('Wow, tack! Jag var jättehungrig!'), $t('Jag ska berätta för alla mina kompisar!')],
  kostym: [$t('Lunch! Tack, jag hann inte äta.'), $t('Det här är bättre än lunchrestaurangen!')],
  granne: [$t('Tack, granne! Nästa gång bjuder jag.'), $t('Så snällt av dig! Kom gärna förbi på kaffe.')],
  folk: [$t('Oj, till mig? Vad snällt!'), $t('Tack! Du gjorde min dag.')],
});
export const VEM_TYPER = ['barn', 'tonaring', 'bebis', 'kid', 'kostym', 'granne', 'folk'];

// vad personen säger om rätten. vem: 'barn' | 'tonaring' | 'bebis' (barnet hemma), 'kid' | 'kostym' | 'granne' |
// 'folk' (staden). Bebisen säger bara bebisljud; annars ibland något om en själv, oftast något om maten.
export function reaktion(vem, receptId, rnd = Math.random) {
  const D = OM_DIG(), M = OM_MATEN();
  const pick = (a) => a[Math.floor(rnd() * a.length) % a.length];
  if (vem === 'bebis') return pick(D.bebis);
  if (D[vem] && rnd() < 0.4) return pick(D[vem]);
  return pick(M[smakAv(receptId)] || M.mat);
}

// matlådorna man kan bjuda på (receptet finns, minst en kvar), flest först
export const ladorAttBjuda = (g) => Object.entries(g?.matlador || {}).filter(([id, n]) => (n | 0) > 0 && receptOf(id)).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, n: n | 0, r: receptOf(id) }));

// Bjud: tar en matlåda om lada = true (annars delar man en portion man just lagat), ger lycka och sparar.
// Svar: { ok, rad, glad } eller { ok: false } om matlådan inte fanns.
export function bjud(g, vem, receptId, { lada = true, rnd = Math.random } = {}) {
  if (!g || !receptOf(receptId)) return { ok: false };
  if (lada) {
    if (!((g.matlador?.[receptId] | 0) > 0)) return { ok: false };
    g.matlador[receptId] -= 1;
    if (!g.matlador[receptId]) delete g.matlador[receptId];
  }
  let glad = g.glad(BJUD_GLAD, '', 'bjuda', BJUD_TAK);
  if (vem === 'barn' || vem === 'tonaring' || vem === 'bebis') glad += g.glad(BARN_GLAD, '', 'barn', GLAD_TAK);
  g.save?.();
  try { window.stats8?.h('bjud_mat', { text: vem }); } catch { /* 📊 */ }
  return { ok: true, rad: reaktion(vem, receptId, rnd), glad };
}

// vem är hemma att bjuda just nu? (barnet, vaket och inte i skolan) → [{ vem, namn }]
export function hemmaAttBjuda(g) {
  if (!g?.barn || !hemma(g.barn, g.day, g.min)) return [];
  return [{ vem: stegAv(g.barn, g.day), namn: g.barn.namn }];
}

// tipset i staden («tryck igen för att bjuda») – högst TIPS_MAX gånger
export function tipsNu(g) {
  if (!g || (g.bjudTips | 0) >= TIPS_MAX || !ladorAttBjuda(g).length) return false;
  g.bjudTips = (g.bjudTips | 0) + 1;
  g.save?.();
  return true;
}
