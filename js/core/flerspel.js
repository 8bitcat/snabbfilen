// 🎮 FLER SPEL FRÅN 8BITCAT (v0.188, Carl 2026-12-07 – steg 2 i planen för fler nedladdningar): en ruta från
// huvudmenyn och pausmenyn (knappen bredvid Nyheter i menyns fot) med 8bitcats andra spel. Ett tryck öppnar
// spelets sida i App Store med kampanjkoden ct=pixelcity-flerspel, så att App Store Connect visar vad rutan ger.
//   • v0.191 (Carl 2026-12-15, Kontrolltornet «Dela + Fler spel»): listan kommer från https://appar.8bitcat.io/flerspel
//     via js/core/flerspel8.js (gemensam för alla våra appar, kopierad oförändrad). Den läser App Store direkt, tar
//     bara med våra SPEL som är ute, på spelarens land och språk, och uppdateras av sig själv. Pixelcity själv tas
//     bort (utan=io.eightbitcat.pixelcity). Listan sparas i 12 h; utan nät visas den sparade listan och annars
//     reservlistan nedan, med ikonerna som ligger i spelet (assets/flerspel/<id>.png).
//   • Ikonerna i listan från nätet är Apples (mzstatic). Laddas en inte visas spelets egen ikon, eller ingen.
//   • I appen (Capacitor) är länken en vanlig <a target="_blank"> till en annan värd: Capacitor släpper aldrig in den
//     i webbvyn utan lämnar den till iOS (WebViewDelegationHandler → UIApplication.open), så App Store-appen öppnas.
//     På webben blir det en ny flik.
//   • dela(): Pixelcitys RIKTIGA App Store-länk (https://apps.apple.com/app/id6818844405) via iOS delningsruta,
//     navigator.share eller kopiering (flerspel8.dela). Allt som delas till en kompis går hit.
// Test: tools/flerspel-test.mjs
import { openModal, closeModal, esc } from './ui.js';
import { play } from './sound.js';
import { $t, LANG } from './i18n.js';

export const PIXELCITY = '6818844405';
export const BUNDLE = 'io.eightbitcat.pixelcity';
export const APPSTORE = `https://apps.apple.com/app/id${PIXELCITY}`;
const PT = '129555837', CT = 'pixelcity-flerspel';
export const flerspelLank = (id) => `https://apps.apple.com/app/id${id}?pt=${PT}&ct=${CT}&mt=8`;
const EGNA_IKONER = new Set(['6839119728', '6840295031', '6841989640', '6821125548']);   // assets/flerspel/<id>.png

// reservlistan (utan nät och utan sparad lista) – i flerspel8:s form
export function flerspelAppar() {
  const alla = [
    { id: '6839119728', namn: $t('Mobilfabriken'), text: $t('Designa telefoner och bygg ett teknikimperium') },
    { id: '6840295031', namn: $t('Imperium: Lagar & Nationer'), text: $t('Styr ett av 250 länder med lagar och ideologi') },
    { id: '6841989640', namn: $t('Momiji: Lär dig japanska'), text: $t('Från första hiragana till JLPT N5') },
    // (bara på svenska – därför inte i ordlistorna)
    ...(LANG === 'sv' ? [{ id: '6821125548', namn: 'Pixelskolan', text: 'Matte, klockan och svenska för åk 2 och 3' }] : []),
  ];
  return alla.filter((a) => a.id !== PIXELCITY).map((a) => ({ ...a, genre: a.text, ikon: `assets/flerspel/${a.id}.png`, url: flerspelLank(a.id) }));
}

// listan att visa: appar.8bitcat.io → sparad lista → reservlistan (flerspel8 väljer)
export async function hamtaFlerspel() {
  const reserv = flerspelAppar();
  let L = reserv;
  try { if (window.flerspel8) L = await window.flerspel8.hamta({ app: 'pixelcity', bundle: BUNDLE, reserv }); } catch { /* reserven */ }
  const egen = new Map(reserv.map((a) => [a.id, a]));
  return (Array.isArray(L) ? L : reserv).filter((a) => a && a.id && String(a.id) !== PIXELCITY && a.bundle !== BUNDLE && /^https:\/\/apps\.apple\.com\//.test(a.url || flerspelLank(a.id)))
    .map((a) => ({ id: String(a.id), namn: a.namn || egen.get(String(a.id))?.namn || '', text: egen.get(String(a.id))?.text || a.genre || '', ikon: a.ikon || '', url: a.url || flerspelLank(a.id) }));
}

const appRad = (a) => `<a class="fler-app" href="${esc(a.url)}" target="_blank" rel="noopener" data-app="${esc(a.id)}">
      ${a.ikon ? `<img src="${esc(a.ikon)}" alt="" width="128" height="128" draggable="false" data-egen="${EGNA_IKONER.has(a.id) ? a.id : ''}">` : '<span class="fler-ikon-tom"></span>'}
      <span class="fler-txt"><b>${esc(a.namn)}</b>${a.text ? `<small>${esc(a.text)}</small>` : ''}</span>
      <span class="fler-pil">›</span>
    </a>`;

export function openFlerspel() {
  const dlg = openModal($t('🎮 Fler spel från 8bitcat'), `<p class="fler-intro">${$t('Från oss som gör det här spelet. Tryck på ett spel så öppnas det i App Store.')}</p>
    <div class="fler-lista" aria-busy="true"><p class="fler-vanta">⏳</p></div>`, [
    { label: $t('Stäng'), cls: 'btn-go', onClick: closeModal },
  ]);
  dlg.classList.add('dlg-fler');
  hamtaFlerspel().then((appar) => {
    const lista = dlg.querySelector('.fler-lista');
    if (!lista || !dlg.isConnected) return;
    lista.innerHTML = appar.map(appRad).join('');
    lista.removeAttribute('aria-busy');
    lista.querySelectorAll('img').forEach((img) => img.addEventListener('error', () => {
      // Apples ikon gick inte att ladda (utan nät): spelets egen, annars en tom ruta
      const egen = img.dataset.egen;
      if (egen && !img.src.includes('assets/flerspel/')) img.src = `assets/flerspel/${egen}.png`;
      else img.replaceWith(Object.assign(document.createElement('span'), { className: 'fler-ikon-tom' }));
    }));
    lista.querySelectorAll('.fler-app').forEach((el) => el.addEventListener('click', () => { play('click'); try { window.stats8?.flerSpel(el.dataset.app); } catch { /* 📊 */ } }));
  });
  return dlg;
}

// 📨 dela Pixelcity med en kompis: alltid App Store-länken. text = det som står före länken.
// → 'delad' | 'kopierad' | 'avbruten'
export async function delaPixelcity(text) {
  try {
    if (window.flerspel8) return await window.flerspel8.dela({ id: PIXELCITY, text, titel: 'Pixelcity' });
  } catch { /* kopiera nedan */ }
  try { await navigator.clipboard.writeText(`${text} ${APPSTORE}`); return 'kopierad'; } catch { return 'avbruten'; }
}
