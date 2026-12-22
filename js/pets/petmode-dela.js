// 👫 PET MODE: rutan för att ha ett djur ihop (js/net/djurdela.js gör jobbet mot servern).
//   oppnaDela(A, p, klar)     p = djuret man vill dela (null = bara "jag har fått en kod"); klar(pet) när något flyttat in
//   kollaInkorg(A, klar)      frågar om inbjudningar som väntar (vänner i appen)
import { openModal, closeModal, toast, esc } from '../core/ui.js';
import { play } from '../core/sound.js';
import { $t } from '../core/i18n.js';
import { vanLista } from '../net/vanner.js';
import { SPECIES } from './sprite-data.js';
import { delaJag, delaSattNamn, delaBjud, delaKod, delaLosa, delaInkorg, delaSvara, delaSluta } from '../net/djurdela.js';
import { APPSTORE, delaPixelcity } from '../core/flerspel.js';   // 📨 App Store-länken (flerspel8.dela)

const FEL = () => $t('Det gick inte att nå servern just nu. Försök igen om en stund.');
const felText = (r) => (!r ? FEL() : r.fel === 'fullt' ? $t('Det är redan fyra som delar på det djuret.') : r.fel === 'inte vänner' ? $t('Ni måste vara vänner åt båda hållen först.') : r.fel === 'okänd kod' ? $t('Den koden finns inte. Kolla att du skrev rätt.') : r.fel === 'för många inbjudningar i dag' || r.fel === 'för många i dag' ? $t('Det blev många inbjudningar i dag. Försök igen i morgon.') : FEL());

export function oppnaDela(A, p, klar) {
  const jag = delaJag(A), harFigur = !!(A?.avatar?.id && A.avatar.name);
  const vanner = harFigur ? vanLista(A.avatar) : [];
  let kod = '', upptagen = false;
  // texten före länken (koden står i texten, länken är alltid Pixelcitys sida i App Store)
  const text = () => $t`Jag vill ha husdjuret ${p.namn} ihop med dig i Pixelcity! Ladda hem appen, öppna Pet mode, tryck på 👫 och skriv koden. Min kod: ${kod}`;
  const medd = () => `${text()} ${APPSTORE}`;
  function rita() {
    const namnRad = harFigur ? '' : `<p><label>${$t('Ditt namn:')} <input data-jag maxlength="12" value="${esc(jag.name || '')}" style="width:9em"></label></p>`;
    const delas = p?.delad?.del ? `<p>👫 ${p.delad.med ? $t`Du har ${esc(p.namn)} ihop med ${esc(p.delad.med)}.` : $t`${esc(p.namn)} går att dela. Väntar på att någon ska tacka ja.`}</p>` : '';
    const vanDel = p?.kop ? `<p>${$t`${esc(p.namn)} är ditt alldeles egna djur och följer med ditt Apple-konto. Det går inte att dela, men du kan bjuda hem dina vänner.`}</p>` : p ? `<h3>${$t('Vänner i appen')}</h3>${vanner.length ? vanner.map((v) => `<p><button class="btn btn-small" data-van="${esc(v.vid)}">${$t('Bjud in')}</button> ${esc(v.namn || '?')}</p>`).join('') : `<p><small>${$t('Du har inga vänner i appen än. Skicka en kod i stället.')}</small></p>`}
      <h3>${$t('Någon som inte har appen')}</h3>
      ${kod ? `<p>${$t('Koden:')} <b style="font-size:1.5em;letter-spacing:.12em" data-koden>${esc(kod)}</b></p><p><small>${esc(medd())}</small></p>
        <p><button class="btn btn-go" data-skicka>${$t('📨 Skicka meddelandet')}</button> <button class="btn" data-kopiera>${$t('Kopiera')}</button></p>`
    : `<p><button class="btn btn-go" data-kod>${$t('Skapa en inbjudan med kod')}</button></p><p><small>${$t('Du får ett meddelande att skicka. Den som får det laddar hem appen och skriver koden i Pet mode.')}</small></p>`}` : '';
    const dlg = openModal(p ? $t`👫 Ha ${esc(p.namn)} ihop` : $t('👫 Ha ett djur ihop'), `${namnRad}${delas}${vanDel}
      <h3>${$t('Har du fått en kod?')}</h3>
      <p><input data-kodin maxlength="8" placeholder="ABC234" style="width:7em;text-transform:uppercase"> <button class="btn" data-losa>${$t('Lös in')}</button></p>`, [
      ...(p?.delad?.del ? [{ label: $t('Sluta dela'), onClick: async () => { await delaSluta(A, p); toast($t`${p.namn} är bara ditt igen.`); closeModal(); klar?.(); } }] : []),
      { label: $t('Stäng'), cls: 'btn-go', onClick: closeModal },
    ]);
    const namnOk = () => { if (harFigur) return true; const n = (dlg.querySelector('[data-jag]')?.value || '').trim(); if (!n) { toast($t('Skriv ditt namn först, så att den andra ser vem som bjuder in.')); return false; } delaSattNamn(A, n); jag.name = n; return true; };
    const kor = async (f) => { if (upptagen || !namnOk()) return; upptagen = true; try { await f(); } finally { upptagen = false; } };
    dlg.querySelectorAll('[data-van]').forEach((el) => (el.onclick = () => kor(async () => {
      play('click'); const r = await delaBjud(A, p, el.dataset.van);
      if (r?.ok) { toast(r.redan ? $t('Ni har redan det djuret ihop.') : $t('📨 Inbjudan är skickad. Din vän får en notis.'), 'good'); el.disabled = true; klar?.(); } else toast(felText(r), 'bad');
    })));
    dlg.querySelector('[data-kod]')?.addEventListener('click', () => kor(async () => { play('click'); const r = await delaKod(A, p); if (r?.ok && r.kod) { kod = r.kod; klar?.(); rita(); } else toast(felText(r), 'bad'); }));
    dlg.querySelector('[data-skicka]')?.addEventListener('click', async () => {
      play('click');
      const r = await delaPixelcity(text());   // iOS delningsruta (SMS, Messenger …), annars kopieras texten med länken
      if (r === 'kopierad') toast($t('Meddelandet är kopierat.'), 'good');
    });
    dlg.querySelector('[data-kopiera]')?.addEventListener('click', async () => { play('click'); try { await navigator.clipboard.writeText(medd()); toast($t('Meddelandet är kopierat.'), 'good'); } catch { toast($t('Det gick inte att kopiera. Skriv av koden i stället.')); } });
    dlg.querySelector('[data-losa]').onclick = () => kor(async () => {
      const k = (dlg.querySelector('[data-kodin]')?.value || '').trim(); if (k.length < 6) { toast($t('Koden har sex tecken.')); return; }
      const r = await delaLosa(A, k);
      if (r?.ok && r.p) { play('fanfare'); closeModal(); toast($t`🎉 Nu har du ${r.p.namn} ihop med ${r.fran || '?'}!`, 'good'); klar?.(r.p); }
      else if (r?.ok) toast($t('Det djuret finns inte i din version av appen än, eller så har du redan tolv djur.'), 'bad');
      else toast(felText(r), 'bad');
    });
  }
  rita();
}

// inbjudningar från vänner som väntar: en fråga i taget
export async function kollaInkorg(A, klar) {
  const L = await delaInkorg(A); if (!L.length) return;
  const inb = L[0], art = SPECIES[inb.species]?.namn || '';
  const svara = async (ja) => {
    closeModal(); const r = await delaSvara(A, inb.del, ja);
    if (ja && r?.ok && r.p) { play('fanfare'); toast($t`🎉 Nu har du ${r.p.namn} ihop med ${inb.fran}!`, 'good'); klar?.(r.p); }
    else if (ja) toast(felText(r), 'bad');
  };
  openModal($t('👫 Ett djur ihop?'), `<p>${$t`${esc(inb.fran)} vill ha ${esc(inb.djur)} (${esc(art)}) ihop med dig. Ni sköter om djuret båda två, och det ni gör syns hos den andra.`}</p>`, [
    { label: $t('Ja, gärna!'), cls: 'btn-go', onClick: () => svara(true) },
    { label: $t('Nej tack'), onClick: () => svara(false) },
  ], { closable: false });
}
