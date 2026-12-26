// 🛍️ BUTIKEN – köp i appen (Carl 2026-10-07: "köp i appen: pengar och bostäder"; 2026-11-18: "nej ingen fråga
// före köpet" – Apples egen köpruta räcker, föräldrar har "Be om att få köpa" i familjedelningen).
// Bara i iOS-appen Pixelcity (Capacitor + @capgo/native-purchases = StoreKit 2). På webben finns ingen butik,
// så appen i mobilen är dold där (butikFinns).
//   • Varorna (PRODUKTER): pengapåsar – förbrukningsvara, pengarna läggs i handkassan – och bostäder utan hyra –
//     engångsköp: insatsen 0 kr och hyran 0 kr/vecka så länge man bor där (game.js insats/hyra). De överlever
//     Nytt spel och följer med Apple-kontot till en ny telefon (Återställ köp, och tyst vid varje start).
//   • Köpta pengar räknas inte mot livsmålet 💰 Rikedom (game.js malStatus drar bort kopPengar()).
//   • Läget ligger i localStorage snabbfilen_kop – utanför sparfilen: { v, pengar, bostader, tx, logg }.
//   • Varje transaktion bokförs EN gång (transactionId): själva köpet, ett "Be om att få köpa" som föräldern
//     godkänner senare (transactionUpdated) och Återställ köp får aldrig ge dubbelt.
//   • Marknadsföringslagen: inga köpuppmaningar till barn – butiken öppnas bara av spelaren själv, inga rutor
//     som dyker upp, ingen figur i spelet som säger "köp". Priserna kommer från Apple i spelarens valuta.
// Test: tools/kop-test.mjs (låtsad Capacitor). Apple-sidan (produkterna, texterna): app/appstore.md.
import { $t } from './i18n.js';
import { openModal, closeModal, toast } from './ui.js';
import { play } from './sound.js';
import { fmt } from '../game.js';   // (cirkel med game.js – används bara inne i funktionerna)

const SKU = 'io.eightbitcat.pixelcity.';
export const PRODUKTER = [
  { id: 'pengar1000', sku: SKU + 'pengar.1000', typ: 'pengar', kr: 1000, icon: '💰', namn: $t('Pengapåse 1 000 kr'), text: $t('1 000 kr rakt i handkassan.') },
  { id: 'pengar10000', sku: SKU + 'pengar.10000', typ: 'pengar', kr: 10000, icon: '💰', namn: $t('Pengapåse 10 000 kr'), text: $t('10 000 kr rakt i handkassan.') },
  { id: 'lagenhet', sku: SKU + 'bostad.lagenhet', typ: 'bostad', hem: 'lagenhet', icon: '🏢', namn: $t('Lägenheten utan hyra'), text: $t('Flytta in utan insats och bo utan hyra – för alltid.') },
  { id: 'villa', sku: SKU + 'bostad.villa', typ: 'bostad', hem: 'villa', icon: '🏡', namn: $t('Villan utan hyra'), text: $t('Eget hus med trädgård, ingen insats och ingen hyra – för alltid.') },
  { id: 'takvaning', sku: SKU + 'bostad.takvaning', typ: 'bostad', hem: 'takvaning', icon: '🏙️', namn: $t('Takvåningen utan hyra'), text: $t('Högst upp i Tornhuset, ingen insats och ingen hyra – för alltid.') },
  // 🎁 presentlådor (v0.171, Carl 2026-11-22: "att man kan köpa presenter"): förbrukningsvaror som lägger en present i
  // mobilens 🎁 Presenter. Innehållstypen är fast och står här (Apple 3.1.1: slumpat innehåll ska redovisas före köp) –
  // bara VILKET plagg/vilken möbel slumpas, lika troligt bland det man inte har (presenter.js rulla 'kop').
  { id: 'present-liten', sku: SKU + 'present.liten', typ: 'present', storlek: 'liten', icon: '🎁', namn: $t('Liten present'), text: $t('En sak värd minst 150 kr: ett plagg, en möbel eller ett kortpaket. Slumpas bland det du inte har – alla lika troliga.') },
  { id: 'present-mellan', sku: SKU + 'present.mellan', typ: 'present', storlek: 'mellan', icon: '🎁', namn: $t('Mellanlådan'), text: $t('Alltid: 500 kr, ett plagg och ett kortpaket. Plagget slumpas bland dem du inte har – alla lika troliga.') },
  { id: 'present-stor', sku: SKU + 'present.stor', typ: 'present', storlek: 'stor', icon: '🎁', namn: $t('Stora lådan'), text: $t('Alltid: 1 500 kr, ett plagg, en möbel, ett kortpaket och en guldpokal. Slumpas bland det du inte har – alla lika troliga.') },
  // 🌳 rum i Dockskåpet (v0.172): engångsköp som låser upp ett rum (dockskap.js läser snabbfilen_kop.dock)
  { id: 'dock-tradgard', sku: SKU + 'dock.tradgard', typ: 'dock', rum: 'tradgard', icon: '🌳', namn: $t('Trädgården i Dockskåpet'), text: $t('Ett sjätte rum i Dockskåpet: husets baksida med gräsmatta, pool, gunga, studsmatta, grill, äppelträd och mer – för alltid.') },
  { id: 'dock-slott', sku: SKU + 'dock.slott', typ: 'dock', rum: 'slott', icon: '🏰', namn: $t('Slottsvåningen i Dockskåpet'), text: $t('Ett sjunde rum i Dockskåpet: tronsalen med tron, kristallkrona, rustning, fontän, himmelssäng, facklor och en drake – för alltid.') },
  { id: 'dock-rymd', sku: SKU + 'dock.rymd', typ: 'dock', rum: 'rymd', icon: '🚀', namn: $t('Rymdstationen i Dockskåpet'), text: $t('Ett åttonde rum i Dockskåpet: rymdstationen med raket, kontrollbord, rymddräkt, robot, sovkapsel, teleskop, utomjording och fönster mot jorden – för alltid.') },
  // 🔑 butikens andra våg (v0.180, Carl 2026-11-25: "gör alla förslagen" – förslaget 11-19): engångsköp som är dina för
  // alltid, i varje spel (st.evigt). Hamnen, Solön och Djurparken läser agerEvig().
  { id: 'motorbat', sku: SKU + 'evig.motorbat', typ: 'evig', sak: 'motorbat', icon: '🚤', namn: $t('Motorbåten – din för alltid'), text: $t('Motorbåten ligger vid båtrampen i hamnen i varje spel, också efter Nytt spel. Kör ut till Solön när du vill.') },
  { id: 'stuga', sku: SKU + 'evig.stuga', typ: 'evig', sak: 'stuga', icon: '🏡', namn: $t('Röda stugan på Solön – din för alltid'), text: $t('Nyckeln till Röda stugan är alltid din: sov över gratis varje natt, i varje spel.') },
  { id: 'arskort', sku: SKU + 'evig.arskort', typ: 'evig', sak: 'arskort', icon: '🎟️', namn: $t('Djurparkens årskort'), text: $t('Fri entré till Djurparken och fri ponnyridning på Pricken – för alltid, i varje spel.') },
  // 🐾 pet mode (v0.185, Carl 2026-12-02: "skapa ingame purchaseables också som ger olika saker, skapa 10 stycken"):
  // förbrukningsvaror med fast innehåll som står i texten. hj = hjärtan, saker = [[sakId, antal]] (js/pets/petmode-saker.js).
  // Köpet läggs i kön st.djur och lämnas ut i pet mode (djurKo → js/pets/petmode-lager.js pmKopIn).
  { id: 'djur-hj100', sku: SKU + 'djur.hjartan100', typ: 'djur', hj: 100, icon: '❤️', namn: $t('100 hjärtan'), text: $t('100 hjärtan till Pet mode. Köp saker och adoptera fler djur.') },
  { id: 'djur-hj500', sku: SKU + 'djur.hjartan500', typ: 'djur', hj: 500, icon: '💖', namn: $t('500 hjärtan'), text: $t('500 hjärtan till Pet mode.') },
  { id: 'djur-hj1500', sku: SKU + 'djur.hjartan1500', typ: 'djur', hj: 1500, icon: '💝', namn: $t('1 500 hjärtan'), text: $t('1 500 hjärtan till Pet mode – räcker till hela affären.') },
  { id: 'djur-lekplats', sku: SKU + 'djur.lekplats', typ: 'djur', icon: '🛝', saker: [['gungstallning', 1], ['lekrutsch', 1], ['vippbrada', 1], ['lekkarusell', 1], ['fjadergunga', 1], ['tvattfontan', 1]], namn: $t('Lekplatspaketet'), text: $t('Hela lekplatsen till dina djur: gungställning, rutschkana, gungbräda, karusell, fjädergunga och tvättfontän.') },
  { id: 'djur-tag', sku: SKU + 'djur.tag', typ: 'djur', icon: '🚂', saker: [['tagset', 1], ['ralspaket', 2], ['tagvagn_bla', 1], ['tagvagn_gul', 1], ['tagstation', 1], ['tagtunnel', 1], ['tagsignal', 1]], namn: $t('Stora tågpaketet'), text: $t('28 rälsbitar, ett lok, tre vagnar, station, tunnel och signal. Bygg en egen bana som djuren åker på.') },
  { id: 'djur-dumpling', sku: SKU + 'djur.dumpling', typ: 'djur', icon: '🥟', saker: [['sq_korg', 1], ['sq_dumpling_rosa', 1], ['sq_dumpling_bla', 1], ['sq_dumpling_mint', 1], ['sq_dumpling_lila', 1], ['sq_dumpling_gul', 1], ['sq_dumpling_vit', 1], ['sq_glitter_guld', 1]], namn: $t('Dumplingkorgen'), text: $t('En bambukorg, sex pastelldumplings och en guldglittrig dumpling som djuren klämmer på.') },
  { id: 'djur-katt', sku: SKU + 'djur.katt', typ: 'djur', icon: '🐱', saker: [['katt_slott', 1], ['klostrad_stort', 1], ['kattsoffa', 1], ['katt_robotmus', 1], ['laser', 1], ['hangmatta', 1]], namn: $t('Kattpaketet'), text: $t('Kattslott, stort klösträd, kattsoffa, hängmatta, robotmus och laserleksak.') },
  { id: 'djur-hund', sku: SKU + 'djur.hund', typ: 'djur', icon: '🐶', saker: [['hund_timmerkoja', 1], ['hundbadd_stor', 1], ['hund_bollkastare', 1], ['hinder', 1], ['slalom', 1], ['agilitytunnel', 1]], namn: $t('Hundpaketet'), text: $t('Timmerkoja, stor hundbädd, bollkastare och en agilitybana med hinder, slalom och tunnel.') },
  { id: 'djur-akvarium', sku: SKU + 'djur.akvarium', typ: 'djur', icon: '🐠', saker: [['akvarium_stort', 1], ['slott', 1], ['vrak', 1], ['kista', 1], ['korall_rod', 1], ['korall_bla', 1], ['korall_gul', 1], ['sjogras', 2], ['bubbelsten', 1]], namn: $t('Akvariepaketet'), text: $t('Jätteakvarium med sjunket slott, skeppsvrak, skattkista, tre koraller, sjögräs och bubbelsten.') },
  // 🥇🥈💎 hjärtan till önskemålen (Carl 2026-12-19: «köpa ett guldhjärta och ett silverhjärta, då gör vi fixarna direkt»;
  // 22 dec: diamanthjärtat, som flyttar önskemålet först i kön – diamant före guld före silver före vanliga hjärtan):
  // förbrukningsvaror som inte står i Butiken – de köps bara från ett önskemål i 💌 Önskemål (js/core/onskemal.js), och
  // hjärtat ges till just det önskemålet. Kvittot (jwsRepresentation) skickas till servern, som kontrollerar det, flyttar
  // fram önskemålet och mejlar 8bitcat. Köp som inte hunnit skickas ligger i st.onske tills de har kommit fram.
  { id: 'onske-silver', sku: SKU + 'onske.silver', typ: 'onske', niva: 'silver', icon: '🥈', namn: $t('Silverhjärta'), text: $t('Ge önskemålet ett silverhjärta. Det flyttas fram i kön, före dem med vanliga hjärtan.') },
  { id: 'onske-guld', sku: SKU + 'onske.guld', typ: 'onske', niva: 'guld', icon: '🥇', namn: $t('Guldhjärta'), text: $t('Ge önskemålet ett guldhjärta. Det flyttas fram i kön, före silver och vanliga hjärtan, och arbetet med det börjar direkt.') },
  { id: 'onske-diamant', sku: SKU + 'onske.diamant', typ: 'onske', niva: 'diamant', icon: '💎', namn: $t('Diamanthjärta'), text: $t('Ge önskemålet ett diamanthjärta. Det hamnar allra först i kön, före guld, och arbetet med det börjar direkt.') },
  // 🍬 Kompisgodis (Carl 2026-12-25: «relationspiller som kostar 1.99$ … man får 10 som fyller den»): förbrukningsvara,
  // tio bitar som var och en fyller 💬 stunderna helt. Läggs i spelet i samma stund som köpet bokförs (g.folk.godis).
  // Visas i fliken «Folk», och i rutan «Stunderna räcker inte» när spelaren själv har tryckt på något (js/core/folkapp.js).
  { id: 'kompisgodis', sku: SKU + 'folk.kompisgodis', typ: 'folk', antal: 10, icon: '🍬', namn: $t('Kompisgodis, 10 bitar'), text: $t('Varje bit fyller på alla dina stunder, så att du kan umgås mer med folk i stan i dag. Du väljer själv när du äter dem.') },
  { id: 'djur-start', sku: SKU + 'djur.start', typ: 'djur', hj: 150, icon: '🐾', saker: [['sang_mjuk', 1], ['soffa', 1], ['matautomat', 1], ['vattenautomat', 1], ['bollhav', 1]], namn: $t('Djurvännens paket'), text: $t('150 hjärtan, mjuk säng, soffa, matautomat, vattenautomat och ett bollhav.') },
  // 🐴🦜🌸 särskilda djur (apprapportens s8, 22 dec): ENGÅNGSKÖP (non-consumable) – djuret flyttar in i Pet mode och är
  // ditt för alltid: det följer Apple-kontot (Återställ köp, och tyst vid varje start) och flyttar in igen om det har
  // försvunnit, men aldrig två gånger (js/pets/kopdjur.js). De finns inte i Djurhörnan och går inte att få med hjärtan.
  // Visas i fliken Djur (flikFor).
  { id: 'djur-ponny', sku: SKU + 'djur.ponny', typ: 'husdjur', icon: '🐴', namn: $t('Ponnyn Pärla'), text: $t('En egen shetlandsponny i Pet mode, med ponnystall, hoppbommar och morotshink. Följer med ditt Apple-konto.') },
  { id: 'djur-ara', sku: SKU + 'djur.ara', typ: 'husdjur', icon: '🦜', namn: $t('Hyacintaran Kapten'), text: $t('En koboltblå ara i Pet mode som lär sig ett nytt ord varje gång ni kommer varandra närmare. Med fågelbur och lekträd. Följer med ditt Apple-konto.') },
  { id: 'djur-skoldpadda', sku: SKU + 'djur.skoldpadda', typ: 'husdjur', icon: '🐢', namn: $t('Blomstersköldpaddan Blomma'), text: $t('En landsköldpadda med blommor på skalet, med terrarium och maskrosäng. Följer med ditt Apple-konto.') },
];
const arDjur = (id) => PRODUKTER.some((p) => p.typ === 'djur' && p.id === id);
const STORLEKAR = ['liten', 'mellan', 'stor'];
const arRum = (r) => PRODUKTER.some((p) => p.typ === 'dock' && p.rum === r);
const arEvig = (s) => PRODUKTER.some((p) => p.typ === 'evig' && p.sak === s);
const arHusdjur = (id) => PRODUKTER.some((p) => p.typ === 'husdjur' && p.id === id);
export const ONSKE_NIVA = ['diamant', 'guld', 'silver'];   // 💎 🥇 🥈 – i den ordningen i kön
const TITEL = $t('🛍️ Butiken');

// ---------- läget (utanför sparfilen) ----------
const KEY = 'snabbfilen_kop';
let S = null;
const arBostad = (h) => PRODUKTER.some((p) => p.typ === 'bostad' && p.hem === h);
const tvatta = (p) => ({
  v: 1,
  pengar: Math.max(0, Math.round(+p?.pengar || 0)),
  bostader: Array.isArray(p?.bostader) ? [...new Set(p.bostader.filter(arBostad))] : [],
  tx: Array.isArray(p?.tx) ? p.tx.filter((t) => typeof t === 'string' && t).slice(-300) : [],
  logg: Array.isArray(p?.logg) ? p.logg.slice(-100) : [],
  pres: Array.isArray(p?.pres) ? p.pres.filter((s) => STORLEKAR.includes(s)).slice(0, 20) : [],   // köpta presenter som inte hunnit in i spelet än
  dock: Array.isArray(p?.dock) ? [...new Set(p.dock.filter(arRum))] : [],                        // 🌳 köpta rum i Dockskåpet
  evigt: Array.isArray(p?.evigt) ? [...new Set(p.evigt.filter(arEvig))] : [],
  husdjur: Array.isArray(p?.husdjur) ? [...new Set(p.husdjur.filter(arHusdjur))] : [],          // 🐴 ägda särskilda djur (engångsköp)
  djur: Array.isArray(p?.djur) ? p.djur.filter(arDjur).slice(0, 40) : [],
  // 🥇🥈💎 köpta önskemålshjärtan som inte har kommit fram till servern än: { tx, niva, oid, jws, t }
  onske: Array.isArray(p?.onske) ? p.onske.filter((x) => x && typeof x.tx === 'string' && ONSKE_NIVA.includes(x.niva)).slice(-20) : [],
  folk: Math.max(0, Math.min(9999, Math.round(+p?.folk || 0))),   // 🍬 köpt Kompisgodis som inte hunnit in i spelet än
  onskeMal: typeof p?.onskeMal === 'string' ? p.onskeMal.slice(0, 20) : '',   // önskemålet som köpet gäller (överlever «Be om att få köpa»)                          // 🐾 köpta pet mode-paket som väntar på att lämnas ut                     // 🔑 båten, stugan, årskortet
});
function las() {
  if (S) return S;
  let p = null;
  try { p = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { /* trasigt – börja om */ }
  S = tvatta(p);
  return S;
}
function spara() { try { localStorage.setItem(KEY, JSON.stringify(las())); } catch { /* fullt */ } }
export const agerBostad = (hem) => las().bostader.includes(hem);   // bostad utan hyra?
export const agerDock = (rum) => las().dock.includes(rum);         // 🌳 rum i Dockskåpet köpt?
export const agerEvig = (sak) => las().evigt.includes(sak);        // 🔑 motorbåten / Röda stugan / årskortet köpt?
export const agerHusdjur = (id) => las().husdjur.includes(id);     // 🐴 särskilt djur köpt? (js/pets/kopdjur.js)
export const husdjurAgda = () => [...las().husdjur];
// 🐾 pet mode hämtar sina köpta paket här (varorna, med hj och saker) – varje paket lämnas ut en gång
export function djurKo() { const st = las(); if (!st.djur.length) return []; const L = st.djur.splice(0).map((id) => PRODUKTER.find((p) => p.id === id)).filter(Boolean); spara(); return L; }
export const kopPengar = () => las().pengar;
// 🥇🥈💎 önskemålshjärtan (js/core/onskemal.js skickar dem): köp som väntar på servern, och kvittera när de har kommit fram
export const onskeVantar = () => las().onske.map((x) => ({ ...x }));
export function onskeKvittera(tx) { const st = las(); st.onske = st.onske.filter((x) => x.tx !== tx); spara(); }
export function onskePris(id) { const p = PRODUKTER.find((x) => x.id === id); return (p && priser?.[p.sku]?.pris) || ''; }
export const onskePriser = () => { st8((s) => s.butik('onskemal')); return hamtaPriser().then(() => true, () => false); };
// (priset på knappen «Lyft med 🥈 / 🥇 / 💎» i Kön: samma fråga till Apple, men räknas inte som en öppnad butik)
export const onskePriserTyst = () => hamtaPriser().then(() => true, () => false);   // (🥇 Flytta fram öppnad = en butiksplats)                         // köpta pengar totalt (dras från livsmålet Rikedom)
export const kopLage = () => JSON.parse(JSON.stringify(las()));      // (tester)
// 🐾 har spelaren köpt varan någon gång? (skylten för Djurvännens paket i djuraffären försvinner efter första köpet)
export const harKopt = (id) => las().logg.some((x) => x?.id === id);

// ---------- Apple ----------
const plugin = () => { try { return window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.NativePurchases || null : null; } catch { return null; } };
// 📊 köpmätningen (js/core/stats8.js version 2, stats.8bitcat.io, Carl 19 dec): butiken öppnad och varifrån, köpförsök,
// köp med Apples belopp och valuta, avbrutna, väntande och misslyckade köp. Statistiken får aldrig stoppa ett köp.
const st8 = (f) => { try { if (window.stats8) f(window.stats8); } catch { /* ok */ } };
export const butikFinns = () => !!plugin();
let priser = null;   // sku → { pris: "12,00 kr", titel } från Apple (spelarens valuta)
async function hamtaPriser() {
  const P = plugin();
  if (!P || priser) return priser;
  const fraga = { productIdentifiers: PRODUKTER.map((p) => p.sku), productType: 'inapp' };
  try { return sparaPriser(await P.getProducts(fraga)); } catch (e) {
    // (svarar App Store inte frågar kopskydd.js igen i bakgrunden tills den gör det – då byts «–» mot priset)
    if (!vantar) { vantar = true; P.getProducts({ ...fraga, vantaTills: true }).then((r) => { sparaPriser(r); if (window.SF && arOppen()) rita(window.SF); }).catch(() => {}).finally(() => { vantar = false; }); }
    throw e;
  }
}
let vantar = false;
function sparaPriser(r) {
  const m = {};
  for (const x of r?.products || []) if (x?.identifier) m[x.identifier] = { pris: String(x.priceString || ''), titel: String(x.title || ''), belopp: Number(x.price) || 0, valuta: String(x.currencyCode || '') };
  priser = m;
  return priser;
}
const arOppen = () => document.querySelector('#modal .dlg')?.dataset.title === TITEL;
const tack = (v) => (v.typ === 'folk' ? $t`🍬 Tack! Du fick ${v.antal} bitar Kompisgodis.` : v.typ === 'husdjur' ? $t`${v.icon} Tack! ${v.namn} flyttar in hos dig i Pet mode.` : v.typ === 'onske' ? (v.niva === 'diamant' ? $t('💎 Tack! Önskemålet har fått ett diamanthjärta.') : v.niva === 'guld' ? $t('🥇 Tack! Önskemålet har fått ett guldhjärta.') : $t('🥈 Tack! Önskemålet har fått ett silverhjärta.')) : v.typ === 'djur' ? $t('🐾 Tack! Paketet väntar på dig i Pet mode.') : v.typ === 'pengar' ? $t`💰 ${fmt(v.kr)} ligger i handkassan – tack!` : v.typ === 'present' ? $t('🎁 Presenten ligger i mobilen – öppna den i 🎁 Presenter!') : v.typ === 'dock' ? $t`🌳 ${v.namn} är upplåst – öppna Dockskåpet och lek!` : v.typ === 'evig' ? (v.sak === 'motorbat' ? $t('🚤 Motorbåten är din! Den ligger vid båtrampen i hamnen.') : v.sak === 'stuga' ? $t('🏡 Nyckeln till Röda stugan är din – sov där gratis varje natt!') : $t('🎟️ Årskortet är ditt – fri entré och fri ponnyridning i Djurparken!')) : $t`🔑 ${v.namn} är din – ingen insats och ingen hyra. Flytta in hos Bostadsbyrån!`);
// 🎁 en köpt present läggs i spelets presentkö (presenter.js öppnar den); utan spel (osannolikt) väntar den i pres
function gePresent(A, storlek, id) {
  const g = A?.game, st = las();
  if (g?.presenter && Array.isArray(g.presenter.ko)) { g.presenter.ko.push({ typ: 'kop', storlek, ...(id ? { id: id.slice(0, 24) } : {}) }); g.save?.(); return true; }
  st.pres.push(storlek); spara();
  return false;
}
// (vid start: presenter och godis som köptes utan ett spel igång levereras nu)
function levereraPres(A) {
  const st = las();
  if (st.folk && A?.game?.folk) { const n = st.folk; st.folk = 0; A.game.folk.godis = (A.game.folk.godis | 0) + n; A.game.save?.(); spara(); }
  if (!st.pres.length || !A?.game?.presenter) return;
  for (const s of st.pres.splice(0)) A.game.presenter.ko.push({ typ: 'kop', storlek: s });
  A.game.save?.(); spara();
}

// Bokför en transaktion från Apple – en gång per transactionId. Returnerar varan, eller null om inget hände.
export function bokfor(A, tx) {
  const prod = PRODUKTER.find((p) => p.sku === tx?.productIdentifier);
  if (!prod) return null;
  const st = las(), id = String(tx.transactionId || '');
  if (tx.revocationDate) {   // Apple tog tillbaka köpet (återbetalning): bostaden/rummet försvinner, pengar som redan är spenderade rörs inte
    if (prod.typ === 'bostad' && st.bostader.includes(prod.hem)) { st.bostader = st.bostader.filter((h) => h !== prod.hem); spara(); }
    if (prod.typ === 'dock' && st.dock.includes(prod.rum)) { st.dock = st.dock.filter((r) => r !== prod.rum); spara(); }
    if (prod.typ === 'evig' && st.evigt.includes(prod.sak)) { st.evigt = st.evigt.filter((x) => x !== prod.sak); spara(); }
    if (prod.typ === 'husdjur' && st.husdjur.includes(prod.id)) { st.husdjur = st.husdjur.filter((x) => x !== prod.id); spara(); }   // (djuret som redan bor hemma får stanna, men kommer inte tillbaka)
    return null;
  }
  if (id && st.tx.includes(id)) return null;   // redan bokförd (köpet + transactionUpdated, eller Återställ köp)
  if (id) { st.tx.push(id); if (st.tx.length > 300) st.tx.splice(0, st.tx.length - 300); }
  const g = A?.game;
  if (prod.typ === 'pengar') { st.pengar += prod.kr; if (g) { g.money += prod.kr; g.save?.(); } }
  else if (prod.typ === 'bostad') { if (!st.bostader.includes(prod.hem)) st.bostader.push(prod.hem); }
  else if (prod.typ === 'present') gePresent(A, prod.storlek, id);
  else if (prod.typ === 'folk') { if (g?.folk) { g.folk.godis = (g.folk.godis | 0) + prod.antal; g.save?.(); } else st.folk += prod.antal; }
  else if (prod.typ === 'djur') st.djur.push(prod.id);
  else if (prod.typ === 'onske') { st.onske.push({ tx: id, niva: prod.niva, oid: st.onskeMal, jws: String(tx.jwsRepresentation || ''), t: Date.now() }); st.onskeMal = ''; }
  else if (prod.typ === 'dock') { if (!st.dock.includes(prod.rum)) st.dock.push(prod.rum); }
  else if (prod.typ === 'evig') { if (!st.evigt.includes(prod.sak)) st.evigt.push(prod.sak); if (prod.sak === 'motorbat' && g) { g.bat = 'motor'; g.save?.(); } }
  else if (prod.typ === 'husdjur') { if (!st.husdjur.includes(prod.id)) st.husdjur.push(prod.id); }   // (Pet mode hämtar djuret – kopdjur.js)
  st.logg.push({ t: new Date().toISOString().slice(0, 16), id: prod.id });
  if (st.logg.length > 100) st.logg.shift();
  spara();
  // 📊 ett genomfört köp, en gång per transaktion (också när «Be om att få köpa» godkänns senare)
  st8((s) => { const q = priser?.[prod.sku]; s.kop(prod.sku, q?.belopp || q?.pris || undefined, q?.valuta || undefined); });
  return prod;
}

let upptagen = false;
// 🥇🥈💎 köp ett hjärta till önskemålet oid (från 💌 Önskemål). Svarar när köpet är klart eller avbrutet.
// 🍬 priset på godiset (från App Store), tomt om det inte gick att hämta. plats = varifrån butiken öppnades i mätningen
export const godisPris = (plats) => { st8((s) => s.butik(plats)); const p = PRODUKTER.find((x) => x.typ === 'folk'); return hamtaPriser().then(() => priser?.[p.sku]?.pris || '', () => ''); };
// 🍬 köpet från rutan «Stunderna räcker inte» (js/core/folkapp.js). Svarar true när godiset har kommit in i spelet.
export async function kopaGodis(A) {
  const prod = PRODUKTER.find((p) => p.typ === 'folk'), fore = A?.game?.folk?.godis | 0;
  await kopa(A, prod, true);
  return (A?.game?.folk?.godis | 0) > fore;
}
export async function kopaOnske(A, id, oid) {
  const prod = PRODUKTER.find((p) => p.id === id && p.typ === 'onske');
  if (!prod) return null;
  const st = las(); st.onskeMal = String(oid || '').slice(0, 20); spara();
  await kopa(A, prod);
  try { const m = await import('./onskemal.js'); await m.skickaHjartan(); } catch { /* skickas nästa gång */ }
  return true;
}
async function kopa(A, prod, utanButik = false) {
  const P = plugin();
  if (!P || !prod || upptagen) return;
  if ((prod.typ === 'bostad' && agerBostad(prod.hem)) || (prod.typ === 'dock' && agerDock(prod.rum)) || (prod.typ === 'evig' && agerEvig(prod.sak)) || (prod.typ === 'husdjur' && agerHusdjur(prod.id))) { toast($t('Den är redan din.')); return; }
  upptagen = true;
  if (prod.typ !== 'onske' && !utanButik) { flik = flikFor(prod); if (arOppen()) rita(A, prod.id); }   // (köpet från App Store-sidan: visa varans flik)
  st8((s) => s.kopStart(prod.sku));
  try {
    const tx = await P.purchaseProduct({ productIdentifier: prod.sku, productType: 'inapp', quantity: 1, isConsumable: ['pengar', 'present', 'djur', 'onske', 'folk'].includes(prod.typ) });
    const v = bokfor(A, tx);
    if (v) { play('ok'); toast(tack(v), 'good'); if (v.typ === 'onske') import('./onskemal.js').then((m) => m.skickaHjartan()).catch(() => {}); }
    // ingen vara: transactionUpdated hann bokföra först – det är redan klart
  } catch (e) {
    const msg = String(e?.message || e || '');
    st8((s) => { if (/cancel/i.test(msg)) s.kopAvbrutet(prod.sku, undefined, 'avbrutet'); else if (/pending/i.test(msg)) s.kopVantar(prod.sku); else s.kopFel(prod.sku, undefined, msg.slice(0, 80)); });
    if (/pending/i.test(msg)) toast($t('Köpet väntar på att bli godkänt (Be om att få köpa). Det kommer in i spelet när det är klart.'));
    else if (!/cancel/i.test(msg)) toast($t('Köpet gick inte igenom. Försök igen om en stund.'), 'bad');
  }
  upptagen = false;
  if (arOppen()) rita(A);
}

// Återställ köp: bostäderna från Apple-kontot (nya telefonen, efter Nytt spel). Pengapåsar återställs inte –
// det är förbrukningsvaror. tyst = vid start, utan Apples inloggningsruta och utan besked.
export async function aterstall(A, { tyst = false } = {}) {
  const P = plugin();
  if (!P) return 0;
  if (!tyst) st8((s) => s.aterstall());
  try {
    if (!tyst) await P.restorePurchases();
    const r = await P.getPurchases({ productType: 'inapp', onlyCurrentEntitlements: true });
    let n = 0;
    const st = las();
    for (const tx of r?.purchases || []) {
      const p = PRODUKTER.find((x) => x.sku === tx?.productIdentifier);
      if (p?.typ === 'bostad' && !tx.revocationDate && !st.bostader.includes(p.hem)) { st.bostader.push(p.hem); n++; }
      if (p?.typ === 'dock' && !tx.revocationDate && !st.dock.includes(p.rum)) { st.dock.push(p.rum); n++; }   // 🌳 rummen följer med Apple-kontot
      if (p?.typ === 'evig' && !tx.revocationDate && !st.evigt.includes(p.sak)) { st.evigt.push(p.sak); n++; }   // 🔑 båten, stugan, årskortet
      if (p?.typ === 'husdjur' && !tx.revocationDate && !st.husdjur.includes(p.id)) { st.husdjur.push(p.id); n++; }   // 🐴 djuren följer med Apple-kontot
    }
    if (n) spara();
    if (!tyst) { toast(n ? $t`${n} köp återställda.` : $t('Allt du köpt finns redan här.'), n ? 'good' : ''); if (arOppen()) rita(A); }
    return n;
  } catch {
    if (!tyst) toast($t('Det gick inte att återställa just nu. Försök igen om en stund.'), 'bad');
    return 0;
  }
}

// Vid start i appen: köp som godkänns senare (Be om att få köpa) kommer som transactionUpdated, och bostäderna
// hämtas tyst från Apple-kontot så att de finns på en ny telefon utan att man trycker något.
export function startKop(A) {
  const P = plugin();
  if (!P) return;
  try {
    P.addListener?.('transactionUpdated', (tx) => {
      const v = bokfor(A, tx);
      if (v) { play('ok'); toast(tack(v), 'good'); if (arOppen()) rita(A); if (v.typ === 'onske') import('./onskemal.js').then((m) => m.skickaHjartan()).catch(() => {}); }
    });
  } catch { /* äldre app utan händelser */ }
  // 🛒 Köp som startas på butikssidan i App Store (framlyfta köp, appen 1.7+): Apple öppnar appen och lämnar varan till
  // appens eget tillägg Pixel (SceneDelegate.swift, händelsen kopIntent, sparas tills någon lyssnar). Då öppnas Butiken
  // och Apples köpruta för just den varan – annars hade knappen i App Store inte gjort någonting.
  try {
    const X = window.Capacitor?.Plugins?.Pixel || window.__kopIntentTest;
    X?.addListener?.('kopIntent', (e) => {
      const prod = PRODUKTER.find((p) => p.sku === e?.productId);
      if (prod) setTimeout(() => { st8((s) => s.butik('appstore')); visa = []; rita(A); hamtaPriser().catch(() => {}); kopa(A, prod); }, 2500);
    });
  } catch { /* äldre app utan tillägget */ }
  setTimeout(() => { aterstall(A, { tyst: true }).catch(() => {}); levereraPres(A); if (las().onske.length) import('./onskemal.js').then((m) => m.skickaHjartan()).catch(() => {}); }, 4000);
}

// ---------- rutan ----------
// Flikar (apprapporten 17 dec, Carls val 2: «Butiken i flikar»): förut 24 varor i en lång lista där pengapåsarna kom
// först och djurpaketen, det appens namn lovar, låg på plats 16–24. Nu flikarna Djur, Bostäder, Presenter, Dockskåpet,
// För alltid och Pengar. Från djuraffären öppnas Djur, från mobilen den flik man senast tittade på (först Djur).
// Alla flikarna ligger i rutan (de andra är dolda), så ett köp som startas utifrån hittar alltid sin knapp.
// Ingen ruta dyker upp och ingen figur säger «köp» – regeln överst i filen gäller.
const FLIKAR = [
  { id: 'djur', namn: $t('🐾 Djur') },
  { id: 'folk', namn: $t('💬 Folk') },
  { id: 'bostad', namn: $t('🏠 Bostäder') },
  { id: 'present', namn: $t('🎁 Presenter') },
  { id: 'dock', namn: $t('🧸 Dockskåpet') },
  { id: 'evig', namn: $t('🔑 För alltid') },
  { id: 'pengar', namn: $t('💰 Pengar') },
];
const FLIK_KEY = 'snabbfilen_butik_flik';
const DJUR_FORST = ['djur-start', 'djur-hj500', 'djur-katt', 'djur-hund', 'djur-lekplats'];   // startpaketet och de populäraste först
let flik = null;
// «Köpet där man ser varan» (apprapporten p4/p6, 22 dec): öppnas Butiken från en vara i spelet (villan hos Bostadsbyrån,
// ❤️-saldot i Pet mode, skylten i djuraffären) står just de varorna först i sin flik, med en gul ram. Spelaren tryckte själv.
let visa = [], rulla = false;
const flikFor = (p) => (p.typ === 'husdjur' ? 'djur' : p.typ);   // (de särskilda djuren står i fliken Djur)
export function openButik(A, o = {}) {
  if (!butikFinns()) { toast($t('Butiken finns i appen Pixelcity.')); return; }
  let sparad = null;
  try { sparad = localStorage.getItem(FLIK_KEY); } catch { /* privat läge */ }
  visa = (Array.isArray(o.visa) ? o.visa : o.visa ? [o.visa] : []).filter((id) => PRODUKTER.some((p) => p.id === id && p.typ !== 'onske'));
  rulla = visa.length > 0;
  if (!o.bara && !o.flik && visa.length) o = { ...o, flik: flikFor(PRODUKTER.find((p) => p.id === visa[0])) };
  flik = o.bara || o.flik || (FLIKAR.some((f) => f.id === sparad) ? sparad : 'djur');
  // 📊 varifrån butiken öppnades: mobilen, Dockskåpet eller djuraffären
  st8((s) => s.butik(o.plats || (o.flik === 'dock' ? 'dockskap' : o.bara === 'djur' ? 'petaffar' : 'mobil')));
  play('click');
  rita(A);
  hamtaPriser().then(() => { if (arOppen()) rita(A); }).catch(() => { if (arOppen()) rita(A, null, true); });
}
export const butikFlik = () => flik;   // (proven)
function visaFlik(dlg, id) {
  flik = id;
  try { localStorage.setItem(FLIK_KEY, id); } catch { /* privat läge */ }
  dlg.querySelectorAll('[data-tab]').forEach((b) => { const on = b.dataset.tab === id; b.classList.toggle('btn-gold', on); b.setAttribute('aria-selected', on); });
  dlg.querySelectorAll('[data-flik]').forEach((el) => { el.hidden = el.dataset.flik !== id; });
  const body = dlg.querySelector('.dlg-body'); if (body) body.scrollTop = 0;
}
// (Kompisgodis kan vara nytt hos Apple: har App Store svarat men inte lämnat ut varan syns varken den eller fliken)
const finnsHosApple = (p) => p.typ !== 'folk' || !priser || !!priser[p.sku];
function rita(A, laddar = null, fel = false) {
  const g = A.game, st = las(), VARA = PRODUKTER.filter(finnsHosApple), FLIK = FLIKAR.filter((f) => f.id !== 'folk' || VARA.some((p) => flikFor(p) === 'folk'));
  if (!FLIK.some((f) => f.id === flik)) flik = 'djur';
  const rad = (p) => {
    const din = (p.typ === 'bostad' && st.bostader.includes(p.hem)) || (p.typ === 'dock' && st.dock.includes(p.rum)) || (p.typ === 'evig' && st.evigt.includes(p.sak)) || (p.typ === 'husdjur' && st.husdjur.includes(p.id));
    const pris = priser?.[p.sku]?.pris || '';
    const knapp = din ? `<span class="ok">${$t('✓ Din')}</span>`
      : `<button class="btn btn-small kop-knapp ${pris && !laddar ? 'btn-go' : ''}" data-kop="${p.id}" ${!pris || laddar ? 'disabled' : ''}>${laddar === p.id ? $t('Köper …') : pris || (fel ? '–' : '…')}</button>`;
    return `<div class="prow homerow kop-rad${visa.includes(p.id) ? ' kop-vald' : ''}" data-vara="${p.id}"><span class="kop-ik">${p.icon}</span><span class="nm">${p.namn}<br><small class="sp">${p.text}</small></span>${knapp}</div>`;
  };
  const plats = (id) => { const iv = visa.indexOf(id); if (iv >= 0) return iv - 100; const i = DJUR_FORST.indexOf(id); return i < 0 ? 99 : i; };   // (varan man kom från först)
  const ordning = (L) => [...L].sort((a, b) => plats(a.id) - plats(b.id));
  const flikar = `<div class="kop-flikar" role="tablist">${FLIK.map((f) => `<button type="button" role="tab" class="btn btn-small kop-flik${f.id === flik ? ' btn-gold' : ''}" data-tab="${f.id}" aria-selected="${f.id === flik}">${f.namn}</button>`).join('')}${g ? `<span class="kop-saldo">💰 <b>${fmt(g.money)}</b></span>` : ''}</div>`;
  const paneler = FLIK.map((f) => `<div class="plist" data-flik="${f.id}"${f.id === flik ? '' : ' hidden'}>${ordning(VARA.filter((p) => flikFor(p) === f.id)).map(rad).join('')}</div>`).join('');
  const dlg = openModal(TITEL, `${flikar}${paneler}
    ${fel ? `<p class="bad" style="font-size:var(--f2);margin-bottom:0">${$t('Priserna gick inte att hämta just nu. Kolla att du har internet och öppna butiken igen.')}</p>` : ''}
    <p class="sp kop-fot">${$t('Köpen betalas med riktiga pengar via Apple och landar direkt i spelet.')} ${$t('Köpta pengar räknas inte mot livsmålet Rikedom. En bostad du köpt följer med ditt Apple-konto – tryck Återställ köp på en ny telefon.')} ${$t('En köpt present hamnar i 🎁 Presenter i mobilen.')}</p>`, [
    { label: $t('Återställ köp'), onClick: () => aterstall(A) },
    { label: $t('Stäng'), onClick: closeModal },
  ]);
  dlg.classList.add('dlg-butik');
  dlg.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { play('click'); visaFlik(dlg, b.dataset.tab); }));
  dlg.querySelectorAll('[data-kop]').forEach((b) => (b.onclick = () => kopa(A, PRODUKTER.find((p) => p.id === b.dataset.kop))));
  if (rulla) { rulla = false; const el = dlg.querySelector('.plist:not([hidden]) .kop-vald'); try { el?.scrollIntoView({ block: 'nearest' }); } catch { /* äldre webbläsare */ } }
  return dlg;
}
