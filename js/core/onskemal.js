// 💌 ÖNSKEMÅL (Carl 2026-12-18: «en knapp på första sidan med önskemål … så vi kan visa att Cheyenne gjorde ett önskemål
// och sen bilder på det hon fick … en kö med önskemål, att man kan skapa ett eget önskemål»). Knappen sitter i
// huvudmenyns fot bredvid 🎮 Fler spel (js/core/menu.js). Rutan har tre flikar:
//   ✨ Uppfyllda – berättelser: vem som önskade, med egna ord, och vad hen fick, med bilder (js/data/onskemal.js + servern)
//   📋 Kön       – de granskade önskemålen med status (I kön → Byggs → Klart) och hjärtan; överst spelarens egna
//   ✍️ Önska    – skriv ett eget (högst 280 tecken, smeknamn frivilligt – App Privacy: bara Other User Content,
//                  därför inget riktigt namn och inget förifyllt figurnamn)
// Servern är Pixelcitys Cloudflare-worker (server/kbk-push, /onskemal/…). Spelet är för barn, så ingenting en spelare
// skriver syns för andra innan det är granskat (tools/onskemal.mjs). Spelaren känns igen med ett slumpat id i
// localStorage, inget annat. Kön sparas lokalt, så den syns (som den var) utan nät.
// 🥇🥈💎 Guld- och silverhjärtan (Carl 2026-12-19) och diamanthjärtat (22 dec): i iOS-appen har varje önskemål i kön
// (och spelarens egna) knappen «Lyft med 🥈 <pris> / 🥇 <pris> / 💎 <pris>» – också andras önskemål, så man kan lyfta någon annans förslag (Carl 22 dec: «tydligare
// med silver- och guldhjärtan, så man kan lyfta andras förslag i listan»). Överst i Kön står en rad om vad hjärtana gör,
// och varje önskemål har märkena 💎, 🥇 och 🥈 med antal. Priserna kommer från Apple (spelarens valuta); tills Apple har
// godkänt köpen står «kommer snart» (var för sig: är bara diamanten ogodkänd fungerar silver och guld som vanligt, och
// knappen visar bara dem som har ett pris). Knappen fäller ut tre köp (js/core/kop.js, Apples egen köpruta) – ingen ruta dyker
// upp av sig själv och inget säger «köp» (kop.js-huvudet). Kvittot skickas till servern (/onskemal/guld), som flyttar
// fram önskemålet (diamant före guld före silver före vanliga hjärtan) och mejlar 8bitcat. Utan nät väntar köpet och
// skickas sen. En äldre server känner inte igen diamanten och svarar «fel vara»: då ligger köpet kvar och skickas igen.
// Test: tools/onskemal-test.mjs
import { openModal, closeModal, esc, toast } from './ui.js';
import { play } from './sound.js';
import { $t, LANG } from './i18n.js';
import { pushPost } from '../net/kbkpush.js';
import { inbyggdaUppfyllda } from '../data/onskemal.js';
import { butikFinns, kopaOnske, onskePris, onskePriser, onskePriserTyst, onskeVantar, onskeKvittera } from './kop.js';

const K_VEM = 'pixelcity:onskemal:vem', K_LISTA = 'pixelcity:onskemal:lista';
export function onskeVem() {
  let v = '';
  try { v = localStorage.getItem(K_VEM) || ''; } catch { /* privat läge */ }
  if (!/^[a-z0-9-]{6,64}$/.test(v)) {
    const r = new Uint8Array(10); (globalThis.crypto || {}).getRandomValues?.(r);
    v = 'p-' + [...r].map((b, i) => ((b || Math.random() * 256 | 0) ^ i).toString(16).padStart(2, '0')).join('');
    try { localStorage.setItem(K_VEM, v); } catch { /* går inte att spara – nytt id nästa gång */ }
  }
  return v;
}
const sparad = () => { try { return JSON.parse(localStorage.getItem(K_LISTA) || 'null'); } catch { return null; } };

let flik = 'uppfyllda', lista = null, natFel = false, utkast = { text: '', namn: null }, namnForval = '', oppnaGuld = '', kopUpptagen = false, priserSvar = false, prisFragat = false;

const STATUS = () => ({
  granskas: { ikon: '⏳', text: $t('Granskas') },
  ko: { ikon: '📋', text: $t('I kön') },
  byggs: { ikon: '🔨', text: $t('Byggs') },
  klart: { ikon: '✅', text: $t('Klart') },
  nej: { ikon: '💭', text: $t('Inte just nu') },
});
const datumText = (d) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) return esc(d || '');
  try { return new Intl.DateTimeFormat(LANG, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d + 'T12:00:00')); } catch { return d; }
};

function uppfyllda() {
  const egna = inbyggdaUppfyllda(), fran = Array.isArray(lista?.uppfyllda) ? lista.uppfyllda : [];
  const ids = new Set(fran.map((u) => u.id));
  // (serverns berättelse vinner, men den inbyggda har texterna på spelarens språk – de tas när servern inte har egna)
  return [...fran.map((u) => { const e = egna.find((x) => x.id === u.id); return e && LANG !== 'sv' ? { ...u, onskan: e.onskan, fick: (u.fick || []).map((f, i) => ({ ...f, text: e.fick[i]?.bild === f.bild ? e.fick[i].text : f.text })) } : u; }),
    ...egna.filter((u) => !ids.has(u.id))].sort((a, b) => (b.t || 0) - (a.t || 0));
}

function vyUppfyllda() {
  return `<p class="ow-intro">${$t('Här är önskemål från spelare som har blivit en del av spelet.')}</p>` + uppfyllda().map((u) => `
    <article class="ow-saga" data-saga="${esc(u.id)}">
      <h3>💌 ${$t`${esc(u.namn || $t('En spelare'))} önskade`}<small>${datumText(u.datum)}</small></h3>
      ${u.citat ? `<blockquote class="ow-citat">«${esc(u.citat)}»</blockquote>` : ''}
      ${u.onskan?.length ? `<ul class="ow-onskan">${u.onskan.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}
      <div class="bl-lbl">${$t`🎁 Det här fick ${esc(u.namn || $t('spelaren'))}`}</div>
      <div class="ow-fick">${(u.fick || []).map((f) => `<figure>${f.bild ? `<img src="${esc(f.bild)}" alt="" loading="lazy" draggable="false">` : ''}<figcaption>${esc(f.text)}</figcaption></figure>`).join('')}</div>
      ${u.ver ? `<p class="ow-ver">${$t`✅ I spelet sedan version ${esc(u.ver)}`}</p>` : ''}
    </article>`).join('') +
    `<p class="ow-tips">${$t('Har du också en idé? Tryck på ✍️ Önska!')}</p>`;
}

// nivåerna, från lägst till högst (varan i js/core/kop.js heter onske-<niva>)
const NIVAER = [['silver', '🥈'], ['guld', '🥇'], ['diamant', '💎']];
// märkena 💎, 🥇 och 🥈 med antal; i appen på varje önskemål (noll är blekt), på webben bara de som har fått något
const medalj = (o) => {
  const alla = butikFinns(), m = (n, ikon, titel, typ) => (n || alla ? `<span class="ow-medalj ow-m${typ} ${n ? '' : 'noll'}" data-m${typ}="${n | 0}" title="${titel}">${ikon}<b>${n | 0}</b></span>` : '');
  const alla3 = m(o.diamant, '💎', $t('Diamanthjärtan'), 'diamant') + m(o.guld, '🥇', $t('Guldhjärtan'), 'guld') + m(o.silver, '🥈', $t('Silverhjärtan'), 'silver');
  return alla3 && ` <span class="ow-medaljer">${alla3}</span>`;   // (märkena hålls ihop: på en smal telefon går alla tre ner på nästa rad)
};
// texten på knappen: vad den gör och vad det kostar (Apples pris i spelarens valuta)
function lyftText() {
  const med = NIVAER.map(([n, ikon]) => [ikon, onskePris('onske-' + n)]).filter(([, pris]) => pris);   // (bara dem som Apple har godkänt)
  // (märket och priset hålls ihop på raden: de bryts aldrig isär)
  if (med.length) return $t`Lyft med ${med.map(([ikon, pris]) => `<span class="ow-nw">${ikon}\u00a0${esc(pris)}</span>`).join(' / ')}`;
  return $t`Lyft med ${NIVAER.map(([, ikon]) => ikon).join(' / ')}` + (priserSvar ? ` · ${$t('kommer snart')}` : '');
}
// 🥇🥈💎 knappen och de tre köpen (bara i appen, bara på önskemål som inte är klara eller avslagna – också andras)
function guldDel(o) {
  if (!butikFinns() || !['granskas', 'ko', 'byggs'].includes(o.status)) return '';
  const knapp = `<button class="btn btn-small ow-guldknapp" data-guld="${esc(o.oid)}" aria-expanded="${oppnaGuld === o.oid}">${lyftText()}</button>`;
  if (oppnaGuld !== o.oid) return knapp;
  // Apple har svarat men saknar priset = köpet är inte godkänt än (granskas hos Apple): säg det i stället för «…»
  const val = (id, ikon, namn) => { const pris = onskePris(id); return `<button class="btn btn-small ow-guldkop ${pris && !kopUpptagen ? 'btn-go' : ''}" data-kopa="${id}" data-oid="${esc(o.oid)}" ${pris && !kopUpptagen ? '' : 'disabled'}>${ikon} ${namn} · <span class="ow-pris">${pris || (priserSvar ? $t('kommer snart') : '…')}</span></button>`; };
  return `${knapp}<div class="ow-guld">
      <p>${$t('💎 Diamanthjärta: önskemålet hamnar allra först i kön och arbetet med det börjar direkt.')}</p>
      <p>${$t('🥇 Guldhjärta: önskemålet flyttas fram före silver, och arbetet med det börjar direkt.')}</p>
      <p>${$t('🥈 Silverhjärta: önskemålet flyttas fram före dem med vanliga hjärtan.')}</p>
      <p>${$t('Du kan lyfta vilket önskemål som helst i kön, också någon annans.')}</p>
      <div class="ow-guldval">${val('onske-silver', '🥈', $t('Silverhjärta'))}${val('onske-guld', '🥇', $t('Guldhjärta'))}${val('onske-diamant', '💎', $t('Diamanthjärta'))}</div>
      <small>${$t('Betalas med riktiga pengar via Apple.')}</small>
    </div>`;
}
function kort(o, egen) {
  const S = STATUS()[o.status] || STATUS().ko, kanHjarta = !egen && (o.status === 'ko' || o.status === 'byggs');
  return `<div class="ow-kort ow-${esc(o.status)}" data-oid="${esc(o.oid)}">
      <span class="ow-chip">${S.ikon} ${S.text}${o.status === 'klart' && o.ver ? ` · v${esc(o.ver)}` : ''}</span>${medalj(o)}
      <p class="ow-text">${esc(o.text)}</p>
      ${o.namn && !egen ? `<small class="ow-namn">– ${esc(o.namn)}</small>` : ''}
      ${o.svar ? `<p class="ow-svar">💬 ${esc(o.svar)}</p>` : ''}
      ${guldDel(o)}
      ${egen ? '' : `<button class="btn btn-small ow-hjarta ${o.mitt ? 'mitt' : ''}" data-hjarta="${esc(o.oid)}" ${kanHjarta ? '' : 'disabled'} aria-pressed="${o.mitt ? 'true' : 'false'}" title="${$t('Ge ett hjärta om du också vill ha det här')}">${o.mitt ? '❤️' : '🤍'} <b>${o.hjartan | 0}</b></button>`}
    </div>`;
}
function vyKo() {
  // (priset på knappen: Apple tillfrågas en gång när Kön visas i appen – utan att räknas som en öppnad butik)
  if (butikFinns() && !prisFragat) { prisFragat = true; onskePriserTyst().then((ok) => { priserSvar = priserSvar || ok; if (oppen() && flik === 'ko') rita(); }); }
  if (!lista) return `<p class="fler-vanta">${natFel ? $t('Kön går inte att hämta just nu. Prova igen när du har nät.') : '⏳'}</p>`;
  const ordning = { byggs: 0, ko: 1, klart: 2 };
  // ordningen: allt öppet före det klara; bland det öppna diamant, sedan guld, sedan silver, sedan det som byggs, sedan vanliga hjärtan
  const klar = (o) => (o.status === 'klart' ? 1 : 0);
  const ko = [...(lista.ko || [])].sort((a, b) => (klar(a) - klar(b)) || ((b.diamant | 0) - (a.diamant | 0)) || ((b.guld | 0) - (a.guld | 0)) || ((b.silver | 0) - (a.silver | 0)) || (ordning[a.status] - ordning[b.status]) || ((b.hjartan | 0) - (a.hjartan | 0)) || (b.t - a.t));
  const mina = (lista.mina || []).filter((o) => o.status === 'granskas' || o.status === 'nej');
  return `${natFel ? `<p class="ow-gammal">${$t('Ingen kontakt just nu – det här är kön som den såg ut senast.')}</p>` : ''}
    ${mina.length ? `<div class="bl-lbl">${$t('✍️ Dina önskemål')}</div><div class="ow-lista">${mina.map((o) => kort(o, true)).join('')}</div>
      <p class="ow-liten">${$t('Ett önskemål syns i kön när det har lästs igenom.')}</p>` : ''}
    <div class="bl-lbl">${$t('📋 Kön')}</div>
    ${butikFinns() ? `<p class="ow-regel">${$t('🥈 Silver = före vanliga hjärtan · 🥇 Guld = före silver, byggs direkt · 💎 Diamant = först i kön').replace(/(🥈|🥇|💎) /gu, '$1\u00a0')}</p>` : ''}
    ${ko.length ? `<div class="ow-lista">${ko.map((o) => kort(o, false)).join('')}</div>` : `<p class="ow-liten">${$t('Kön är tom just nu. Bli först – tryck på ✍️ Önska!')}</p>`}
    <p class="ow-liten">${$t('❤️ Ge ett hjärta till det du också vill ha. Det med flest hjärtan byggs först.')}</p>`;
}
function vyNy() {
  const namn = utkast.namn ?? namnForval;
  return `<p class="ow-intro">${$t('Vad vill du ska finnas i Pixelcity? Ett nytt jobb, ett djur, kläder, en plats …')}</p>
    <label class="ow-falt"><span>${$t('Ditt önskemål')}</span>
      <textarea id="ow-text" maxlength="280" rows="4" placeholder="${$t('Jag önskar …')}">${esc(utkast.text)}</textarea>
      <small class="ow-rakna"><span id="ow-antal">${utkast.text.length}</span>/280</small></label>
    <label class="ow-falt"><span>${$t('Smeknamn (valfritt, visas i kön)')}</span>
      <input id="ow-namn" maxlength="20" value="${esc(namn)}" autocomplete="off"></label>
    <p class="ow-skydd">🔒 ${$t('Skriv inte ditt riktiga namn, din adress eller ditt telefonnummer. Allt läses igenom innan det syns för andra.')}</p>`;
}

function rita() {
  const fore = document.querySelector('#modal .dlg-ow .ow-yta'), scroll = fore && fore.dataset.vy === flik ? fore.scrollTop : 0;   // (samma flik: stå kvar där man var)
  const dlg = openModal($t('💌 Önskemål'), `
    <div class="ow-flikar" role="tablist">
      ${[['uppfyllda', $t('✨ Uppfyllda')], ['ko', $t('📋 Kön')], ['ny', $t('✍️ Önska')]].map(([id, t]) => `<button class="btn btn-small ow-flik ${flik === id ? 'btn-go' : ''}" role="tab" aria-selected="${flik === id}" data-flik="${id}">${t}</button>`).join('')}
    </div>
    <div class="ow-yta" data-vy="${flik}">${flik === 'uppfyllda' ? vyUppfyllda() : flik === 'ko' ? vyKo() : vyNy()}</div>`, [
    { label: $t('💌 Skicka önskemålet'), cls: 'btn-go', hidden: flik !== 'ny', onClick: skicka },
    { label: $t('Stäng'), cls: flik === 'ny' ? '' : 'btn-go', onClick: closeModal },
  ]);
  dlg.classList.add('dlg-ow');
  if (scroll) dlg.querySelector('.ow-yta').scrollTop = scroll;
  dlg.querySelectorAll('[data-flik]').forEach((b) => (b.onclick = () => { play('click'); sparaUtkast(dlg); flik = b.dataset.flik; rita(); if (flik === 'ko') hamta(); }));
  dlg.querySelectorAll('[data-hjarta]').forEach((b) => (b.onclick = () => hjarta(b.dataset.hjarta)));
  dlg.querySelectorAll('[data-guld]').forEach((b) => (b.onclick = () => {
    play('click'); oppnaGuld = oppnaGuld === b.dataset.guld ? '' : b.dataset.guld;
    const fram = () => document.querySelector('#modal .ow-guld')?.scrollIntoView({ block: 'nearest' });
    rita(); fram();
    if (oppnaGuld) onskePriser().then((ok) => { priserSvar = priserSvar || ok; if (oppen()) { rita(); fram(); } });
  }));
  dlg.querySelectorAll('[data-kopa]').forEach((b) => (b.onclick = () => kopHjarta(b.dataset.kopa, b.dataset.oid)));
  const ta = dlg.querySelector('#ow-text');
  if (ta) ta.oninput = () => { dlg.querySelector('#ow-antal').textContent = ta.value.length; };
  return dlg;
}
const sparaUtkast = (dlg) => {
  const ta = dlg.querySelector('#ow-text'), nm = dlg.querySelector('#ow-namn');
  if (ta) utkast.text = ta.value;
  if (nm) utkast.namn = nm.value;
};
const oppen = () => document.querySelector('#modal .dlg-ow')?.isConnected;

async function hamta() {
  const r = await pushPost('/onskemal/lista', { vem: onskeVem() });
  if (r?.ok) { lista = r; natFel = false; try { localStorage.setItem(K_LISTA, JSON.stringify({ ko: r.ko, mina: r.mina, uppfyllda: r.uppfyllda })); } catch { /* fullt */ } }
  else { natFel = true; lista = lista || sparad(); }
  if (oppen()) rita();
}

async function hjarta(oid) {
  play('click');
  const r = await pushPost('/onskemal/hjarta', { vem: onskeVem(), oid });
  if (!r?.ok) { toast($t('Ingen kontakt just nu – prova igen strax.')); return; }
  const o = lista?.ko?.find((x) => x.oid === oid);
  if (o) { o.hjartan = r.hjartan; o.mitt = r.mitt; }
  if (oppen() && flik === 'ko') rita();
}

async function kopHjarta(id, oid) {
  if (kopUpptagen) return;
  kopUpptagen = true; if (oppen()) rita();
  try { await kopaOnske(null, id, oid); } finally { kopUpptagen = false; }
  oppnaGuld = '';
  hamta();
}
// 🥇🥈💎 köpta hjärtan som väntar → servern. Klart eller definitivt nekat (fel vara) tas bort; ingen kontakt = försök igen sen.
// (💎 «fel vara» = servern är äldre än diamanten: köpet är betalt, så det ligger kvar tills servern känner igen det)
let skickar = false;
export async function skickaHjartan() {
  if (skickar) return;
  skickar = true;
  try {
    for (const k of onskeVantar()) {
      const r = await pushPost('/onskemal/guld', { vem: onskeVem(), oid: k.oid, jws: k.jws });
      if (r?.ok || (r?.fel === 'fel vara' && k.niva !== 'diamant') || r?.fel === 'återbetalt') onskeKvittera(k.tx);
      if (r?.ok && lista) {
        const o = [...(lista.ko || []), ...(lista.mina || [])].find((x) => x.oid === r.oid);
        if (o && !r.redan) { o.diamant = r.diamant ?? o.diamant; o.guld = r.guld; o.silver = r.silver; }
      }
    }
  } finally { skickar = false; }
  if (oppen() && flik === 'ko') rita();
}

async function skicka() {
  const dlg = document.querySelector('#modal .dlg-ow');
  if (dlg) sparaUtkast(dlg);
  const text = utkast.text.trim(), namn = (utkast.namn ?? namnForval).trim();
  if (text.length < 4) { toast($t('Skriv lite mer om vad du önskar.')); return; }
  play('click');
  const r = await pushPost('/onskemal/ny', { vem: onskeVem(), text, namn, sprak: LANG });
  if (r?.ok) {
    utkast = { text: '', namn: null };
    toast($t('💌 Tack! Ditt önskemål läses igenom och kommer sedan med i kön.'));
    lista = lista || { ko: [], mina: [] };
    lista.mina = [{ oid: r.oid, text, status: 'granskas', t: Date.now() }, ...(lista.mina || [])];
    flik = 'ko'; rita(); hamta();
  } else if (r?.fel === 'max tre om dagen') toast($t('Du har skickat tre önskemål i dag. Fler går att skicka i morgon!'));
  else toast($t('Ingen kontakt just nu – önskemålet är kvar, prova igen när du har nät.'));
}

// (smeknamnet fylls inte i från figuren – barn ger ofta figuren sitt riktiga namn)
export function openOnskemal() {
  namnForval = '';
  stil();
  flik = 'uppfyllda'; oppnaGuld = ''; prisFragat = false;
  lista = lista || sparad();
  if (onskeVantar().length) skickaHjartan();
  const dlg = rita();
  hamta();
  return dlg;
}

function stil() {
  if (document.getElementById('ow-stil')) return;
  const s = document.createElement('style');
  s.id = 'ow-stil';
  s.textContent = `
.dlg.dlg-ow { width: min(560px, 100%); }
.ow-flikar { display: flex; gap: 6px; flex-wrap: nowrap; margin: 0 0 10px; }
.ow-flik { flex: 1 1 0; min-width: 0; font-size: var(--f15, 18px); min-height: 44px; padding: 4px 6px; white-space: nowrap; }
@media (max-width: 480px) { .ow-flik { font-size: 15px; padding: 4px 2px; } }
.ow-yta { max-height: min(58vh, 520px); overflow-y: auto; padding: 0 4px 4px 0; -webkit-overflow-scrolling: touch; }
.ow-intro { margin: 0 0 10px; font-size: var(--f2); }
.ow-saga { background: #fff; border: 3px solid var(--ink); box-shadow: 3px 3px 0 var(--ink); padding: 8px 10px 10px; margin: 0 0 12px; }
.ow-saga h3 { font: var(--f3) var(--head); margin: 0 0 6px; display: flex; justify-content: space-between; align-items: baseline; gap: 8px; flex-wrap: wrap; letter-spacing: .3px; }
.ow-saga h3 small { font: var(--f15, 18px) var(--body, inherit); color: var(--muted); }
.ow-citat { margin: 0 0 8px; padding: 6px 10px; background: #fff4c7; border-left: 5px solid var(--gold); font-style: italic; font-size: var(--f2); line-height: 1.25; }
.ow-onskan { margin: 0 0 8px; padding-left: 20px; font-size: var(--f2); }
.ow-fick { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; margin-top: 4px; }
.ow-fick figure { margin: 0; border: 2px solid var(--ink); background: #fffbef; }
.ow-fick img { display: block; width: 100%; aspect-ratio: 3 / 2; object-fit: cover; image-rendering: pixelated; border-bottom: 2px solid var(--ink); background: var(--ink); }
.ow-fick figcaption { font-size: var(--f15, 18px); padding: 4px 6px 5px; line-height: 1.15; }
.ow-ver { margin: 8px 0 0; font-size: var(--f15, 18px); color: var(--muted); }
.ow-tips, .ow-liten, .ow-gammal { font-size: var(--f15, 18px); color: var(--muted); margin: 6px 0 10px; }
.ow-gammal { color: var(--red2); }
.ow-lista { display: flex; flex-direction: column; gap: 8px; margin: 4px 0 6px; }
.ow-kort { position: relative; background: #fff; border: 3px solid var(--ink); box-shadow: 3px 3px 0 var(--ink); padding: 6px 70px 6px 8px; min-height: 52px; }
.ow-kort.ow-byggs { background: #fff4c7; }
.ow-kort.ow-klart { background: #e9f7df; }
.ow-kort.ow-granskas, .ow-kort.ow-nej { padding-right: 8px; border-style: dashed; box-shadow: none; }
.ow-chip { display: inline-block; font: var(--f15, 18px) var(--head); letter-spacing: .3px; background: var(--ink); color: #fff; padding: 1px 6px; }
.ow-text { margin: 4px 0 0; font-size: var(--f2); line-height: 1.2; overflow-wrap: anywhere; }
.ow-namn { display: block; color: var(--muted); font-size: var(--f15, 18px); margin-top: 2px; }
.ow-svar { margin: 4px 0 0; font-size: var(--f15, 18px); }
.ow-hjarta { position: absolute; right: 6px; top: 8px; min-width: 56px; min-height: 44px; font-size: var(--f2); }
.ow-hjarta.mitt { background: #ffd9df; }
.ow-hjarta:disabled { opacity: .55; }
.ow-medaljer { display: inline-flex; gap: 6px; padding-right: 16px; margin-left: 2px; vertical-align: middle; }
.ow-medalj { display: inline-flex; align-items: center; gap: 1px; font-size: var(--f2); vertical-align: middle; }
.ow-medalj b { font: var(--f15, 18px) var(--head); }
.ow-medalj.noll { opacity: .4; }
.ow-regel { margin: 2px 0 6px; padding: 3px 7px; background: #fff4c7; border: 2px solid var(--ink); font-size: 15px; line-height: 1.15; }
.ow-guldknapp { margin-top: 6px; min-height: 44px; min-width: 64px; font-size: var(--f15, 18px); white-space: normal; text-align: left; }
.ow-kort:not(.ow-granskas):not(.ow-nej) .ow-guldknapp { margin-right: -62px; }   /* (under hjärtknappen: hela kortets bredd) */
.ow-guld { margin: 6px -62px 0 0; padding: 6px 8px; background: #fff4c7; border: 2px solid var(--ink); }
.ow-guld p { margin: 0 0 6px; font-size: var(--f15, 18px); line-height: 1.2; }
.ow-guld small { display: block; margin-top: 4px; color: var(--muted); font-size: var(--f15, 18px); }
.ow-guldval { display: flex; gap: 6px; flex-wrap: wrap; }
.ow-pris, .ow-nw { white-space: nowrap; }
.ow-guldkop { flex: 1 1 100%; min-width: 0; min-height: 44px; font-size: var(--f15, 18px); white-space: normal; }
.ow-falt { display: block; margin: 0 0 10px; font-size: var(--f2); }
.ow-falt span { display: block; font: var(--f2) var(--head); margin-bottom: 3px; letter-spacing: .3px; }
.ow-falt textarea, .ow-falt input { width: 100%; box-sizing: border-box; border: 3px solid var(--ink); padding: 6px 8px; font: var(--f2) inherit; background: #fff; color: var(--ink); resize: vertical; }
.ow-rakna { display: block; white-space: nowrap; text-align: right; color: var(--muted); font-size: var(--f15, 18px); }
.ow-skydd { font-size: var(--f15, 18px); background: #eef3ff; border: 2px solid var(--ink); padding: 6px 8px; margin: 0; }
`;
  document.head.append(s);
}
