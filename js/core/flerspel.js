// 🎮 FLER SPEL FRÅN 8BITCAT (v0.188, Carl 2026-12-07 – steg 2 i planen för fler nedladdningar): en ruta från
// huvudmenyn och pausmenyn (knappen bredvid Nyheter i menyns fot) med 8bitcats andra appar. Ett tryck öppnar
// appens sida i App Store med kampanjkoden ct=pixelcity-flerspel, så att App Store Connect visar vad rutan ger.
//   • Pixelcity själv visas aldrig. Pixelskolan bara när spelet går på svenska (appen finns bara på svenska).
//   • Ikonerna (128 px ur App Store) ligger i assets/flerspel/<id>.png, så rutan fungerar utan nät.
//   • I appen (Capacitor) är länken en vanlig <a target="_blank"> till en annan värd: Capacitor släpper aldrig in den
//     i webbvyn utan lämnar den till iOS (WebViewDelegationHandler → UIApplication.open), så App Store-appen öppnas.
//     På webben blir det en ny flik.
//   • Namnen är butikens namn på språket (itunes lookup per land), översatta via ordlistorna som allt annat.
// Test: tools/flerspel-test.mjs
import { openModal, closeModal, esc } from './ui.js';
import { play } from './sound.js';
import { $t, LANG } from './i18n.js';

export const PIXELCITY = '6818844405';
const PT = '129555837', CT = 'pixelcity-flerspel';
export const flerspelLank = (id) => `https://apps.apple.com/app/id${id}?pt=${PT}&ct=${CT}&mt=8`;

export function flerspelAppar() {
  const alla = [
    { id: '6839119728', namn: $t('Mobilfabriken'), text: $t('Designa telefoner och bygg ett teknikimperium') },
    { id: '6840295031', namn: $t('Imperium: Lagar & Nationer'), text: $t('Styr ett av 250 länder med lagar och ideologi') },
    { id: '6841989640', namn: $t('Momiji: Lär dig japanska'), text: $t('Från första hiragana till JLPT N5') },
    // (bara på svenska – därför inte i ordlistorna)
    ...(LANG === 'sv' ? [{ id: '6821125548', namn: 'Pixelskolan', text: 'Matte, klockan och svenska för åk 2 och 3' }] : []),
  ];
  return alla.filter((a) => a.id !== PIXELCITY);
}

export function openFlerspel() {
  const appar = flerspelAppar();
  const dlg = openModal($t('🎮 Fler spel från 8bitcat'), `<p class="fler-intro">${$t('Från oss som gör det här spelet. Tryck på ett spel så öppnas det i App Store.')}</p>
    <div class="fler-lista">${appar.map((a) => `<a class="fler-app" href="${esc(flerspelLank(a.id))}" target="_blank" rel="noopener" data-app="${a.id}">
      <img src="assets/flerspel/${a.id}.png" alt="" width="128" height="128" draggable="false">
      <span class="fler-txt"><b>${esc(a.namn)}</b><small>${esc(a.text)}</small></span>
      <span class="fler-pil">›</span>
    </a>`).join('')}</div>`, [
    { label: $t('Stäng'), cls: 'btn-go', onClick: closeModal },
  ]);
  dlg.classList.add('dlg-fler');
  dlg.querySelectorAll('.fler-app').forEach((el) => el.addEventListener('click', () => play('click')));
  return dlg;
}
