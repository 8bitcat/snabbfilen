// Pixelcitys köp i App Store Connect via App Store Connect API (nyckeln Codemagic, App Manager).
// Nyckelfilen läses bara här för att signera anropen – den skrivs aldrig ut.
//   node asc-iap.mjs lista              vad som finns: produkter, språk, pris, tillgänglighet, bild
//   node asc-iap.mjs prispunkter        Apples prispunkter i SEK för första produkten (nära våra priser)
//   node asc-iap.mjs allt [del av produkt-ID]   skapa det som saknas: produkter, språk, pris, länder, bild, Review Notes
import fs from 'fs';
import crypto from 'crypto';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6818844405';
const KEYFILE = 'C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8';
const PNG = 'D:/GamesProjects/snabbfilen/app/store/iap/butik-sv.png';
const key = fs.readFileSync(KEYFILE, 'utf8');
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
function jwt() {
  const now = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: now, exp: now + 1200, aud: 'appstoreconnect-v1' });
  const sig = crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return `${h}.${p}.${sig}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, path, body) {
  const r = await fetch(path.startsWith('http') ? path : API + path, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt svar */ }
  if (!r.ok) { const e = new Error(`${method} ${path} → ${r.status}: ${txt.slice(0, 700)}`); e.status = r.status; throw e; }
  return j;
}
async function alla(path) { const out = []; let next = path; while (next) { const j = await call('GET', next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const tyst404 = (p) => p.catch((e) => { if (e.status === 404) return null; throw e; });

const REVIEW = 'Open the phone button (bottom right) → "Butik" (Shop). The shop lists the products with StoreKit prices. Money bags are consumables (added to the in-game wallet); rent-free homes are non-consumables (no deposit, no weekly rent in the game) with a "Restore Purchases" button in the same dialog. Gift boxes are consumables that place a present in the in-game phone\'s "Presenter" (Presents) app: each box\'s contents are fixed by type and listed in the shop before purchase (e.g. always 500 kr, one outfit and one card pack); only which specific outfit or furniture piece is drawn is random, uniformly among the items the player does not yet own. Purchased money does not count towards the in-game "Wealth" life goal. The shop only exists in the iOS app, never on the web version. Permanent items (non-consumable, restored with Restore Purchases): the motorboat is placed at the boat ramp in the harbor in every game; the Red Cottage key makes the cottage on Sun Island free to sleep in every night; the Zoo annual pass gives free entry and free pony rides in the Zoo.';
const SKU = 'io.eightbitcat.pixelcity.';
const LOC = { sv: 'sv', en: 'en-US', es: 'es-ES', de: 'de-DE', fr: 'fr-FR', pl: 'pl', it: 'it', pt: 'pt-PT', nl: 'nl-NL', nb: 'no', da: 'da', id: 'id', tr: 'tr', vi: 'vi', ptbr: 'pt-BR' };
const PRODUKTER = [
  { namn: 'Pengapåse 1 000 kr', sku: SKU + 'pengar.1000', typ: 'CONSUMABLE', pris: 12, loc: {
    sv: ['Pengapåse 1 000 kr', '1 000 kr rakt i handkassan i Pixelstaden.'], en: ['Money Bag $1,000', '$1,000 straight into your pocket.'],
    es: ['Bolsa de dinero 1.000 €', '1.000 € directos a tu bolsillo.'], de: ['Geldbeutel 1.000 €', '1.000 € direkt in die Tasche.'],
    fr: ["Sac d'argent 1 000 €", '1 000 € directement dans ta poche.'], pl: ['Sakiewka 1 000 zł', '1 000 zł prosto do kieszeni.'],
    it: ['Sacco di soldi 1.000 €', '1.000 € dritti in tasca.'], pt: ['Saco de dinheiro 1.000 €', '1.000 € diretamente para o teu bolso.'] } },
  { namn: 'Pengapåse 10 000 kr', sku: SKU + 'pengar.10000', typ: 'CONSUMABLE', pris: 49, loc: {
    sv: ['Pengapåse 10 000 kr', '10 000 kr rakt i handkassan i Pixelstaden.'], en: ['Money Bag $10,000', '$10,000 straight into your pocket.'],
    es: ['Bolsa de dinero 10.000 €', '10.000 € directos a tu bolsillo.'], de: ['Geldbeutel 10.000 €', '10.000 € direkt in die Tasche.'],
    fr: ["Sac d'argent 10 000 €", '10 000 € directement dans ta poche.'], pl: ['Sakiewka 10 000 zł', '10 000 zł prosto do kieszeni.'],
    it: ['Sacco di soldi 10.000 €', '10.000 € dritti in tasca.'], pt: ['Saco de dinheiro 10.000 €', '10.000 € diretamente para o teu bolso.'] } },
  { namn: 'Lägenheten utan hyra', sku: SKU + 'bostad.lagenhet', typ: 'NON_CONSUMABLE', pris: 29, loc: {
    sv: ['Lägenheten utan hyra', 'Flytta in utan insats, bo utan hyra.'], en: ['The Apartment, rent-free', 'Move in with no deposit, live rent-free.'],
    es: ['El piso sin alquiler', 'Múdate sin entrada y vive sin alquiler.'], de: ['Stadtwohnung ohne Miete', 'Ohne Kaution einziehen, ohne Miete wohnen.'],
    fr: ["L'appartement sans loyer", 'Emménage sans caution, vis sans loyer.'], pl: ['Mieszkanie bez czynszu', 'Bez kaucji i bez czynszu, na zawsze.'],
    it: ["L'appartamento senza affitto", 'Senza caparra e senza affitto, per sempre.'], pt: ['O Apartamento sem renda', 'Sem entrada e sem renda, para sempre.'] } },
  { namn: 'Villan utan hyra', sku: SKU + 'bostad.villa', typ: 'NON_CONSUMABLE', pris: 59, loc: {
    sv: ['Villan utan hyra', 'Eget hus med trädgård, ingen hyra.'], en: ['The Villa, rent-free', 'Your own house with a garden, no rent.'],
    es: ['El chalet sin alquiler', 'Casa con jardín, sin entrada ni alquiler.'], de: ['Villa ohne Miete', 'Eigenes Haus mit Garten, keine Miete.'],
    fr: ['La villa sans loyer', 'Ta maison avec jardin, sans loyer.'], pl: ['Willa bez czynszu', 'Własny dom z ogrodem, bez czynszu.'],
    it: ['La villa senza affitto', 'Casa con giardino, senza affitto.'], pt: ['A Vivenda sem renda', 'Casa com jardim, sem renda.'] } },
  { namn: 'Takvåningen utan hyra', sku: SKU + 'bostad.takvaning', typ: 'NON_CONSUMABLE', pris: 99, loc: {
    sv: ['Takvåningen utan hyra', 'Högst upp i Tornhuset, ingen hyra.'], en: ['The Penthouse, rent-free', 'Top of Tower House, no deposit, no rent.'],
    es: ['El ático sin alquiler', 'Lo más alto de la torre, sin alquiler.'], de: ['Penthouse ohne Miete', 'Ganz oben im Turmhaus, keine Miete.'],
    fr: ['Le penthouse sans loyer', 'Tout en haut de la tour, sans loyer.'], pl: ['Penthouse bez czynszu', 'Na szczycie wieżowca, bez czynszu.'],
    it: ["L'attico senza affitto", 'In cima alla Torre, senza affitto.'], pt: ['A Penthouse sem renda', 'No topo da Torre, sem renda.'] } },
  // 🎁 presentlådor (v0.171, 2026-11-23 – Carl: "du kan sätta priserna"): förbrukningsvaror, hamnar i mobilens 🎁 Presenter
  { namn: 'Liten present', sku: SKU + 'present.liten', typ: 'CONSUMABLE', pris: 9, loc: {
    sv: ['Liten present', 'En sak värd minst 150 kr – alltid ny.'], en: ['Small Gift', 'One new item worth $150 or more.'],
    es: ['Regalo pequeño', 'Un objeto nuevo de 150 € o más.'], de: ['Kleines Geschenk', 'Ein neues Teil im Wert von 150 € oder mehr.'],
    fr: ['Petit cadeau', 'Un objet neuf de 150 € ou plus.'], pl: ['Mały prezent', 'Jedna nowa rzecz warta co najmniej 150 zł.'],
    it: ['Regalo piccolo', 'Un oggetto nuovo da 150 € o più.'], pt: ['Presente pequeno', 'Um item novo de 150 € ou mais.'] } },
  { namn: 'Mellanlådan', sku: SKU + 'present.mellan', typ: 'CONSUMABLE', pris: 29, loc: {
    sv: ['Mellanlådan', 'Alltid 500 kr, ett plagg och ett kortpaket.'], en: ['The Medium Box', 'Always $500, an outfit and a card pack.'],
    es: ['La caja mediana', 'Siempre 500 €, una prenda y un sobre.'], de: ['Die mittlere Kiste', 'Immer 500 €, ein Outfit und ein Kartenpack.'],
    fr: ['La boîte moyenne', 'Toujours 500 €, une tenue et un paquet.'], pl: ['Średnia skrzynka', 'Zawsze 500 zł, strój i paczka kart.'],
    it: ['La scatola media', 'Sempre 500 €, un capo e un pacchetto.'], pt: ['A caixa média', 'Sempre 500 €, uma peça e um pacote.'] } },
  { namn: 'Stora lådan', sku: SKU + 'present.stor', typ: 'CONSUMABLE', pris: 59, loc: {
    sv: ['Stora lådan', 'Alltid 1 500 kr, plagg, möbel, kort, pokal.'], en: ['The Big Box', 'Always $1,500, outfit, furniture, cards, cup.'],
    es: ['La caja grande', 'Siempre 1.500 €, prenda, mueble, sobre, copa.'], de: ['Die große Kiste', 'Immer 1.500 €, Outfit, Möbel, Karten, Pokal.'],
    fr: ['La grande boîte', 'Toujours 1 500 €, tenue, meuble, cartes.'], pl: ['Duża skrzynka', 'Zawsze 1 500 zł, strój, mebel, karty, puchar.'],
    it: ['La scatola grande', 'Sempre 1.500 €, capo, mobile, carte, coppa.'], pt: ['A caixa grande', 'Sempre 1.500 €, peça, móvel, cartas, taça.'] } },
  // 🌳 rum i Dockskåpet (v0.172, 2026-11-23): engångsköp som låser upp ett rum i lekläget
  { namn: 'Trädgården i Dockskåpet', sku: SKU + 'dock.tradgard', typ: 'NON_CONSUMABLE', pris: 29, loc: {
    sv: ['Trädgården i Dockskåpet', 'Ett rum till: gräsmatta, pool, gunga, grill.'], en: ['Dollhouse Garden', 'An extra room: lawn, pool, swing, barbecue.'],
    es: ['El jardín de la casita', 'Otra sala: césped, piscina, columpio.'], de: ['Puppenhaus-Garten', 'Ein Raum mehr: Rasen, Pool, Schaukel, Grill.'],
    fr: ['Le jardin de la maison', 'Une pièce de plus : pelouse, piscine, grill.'], pl: ['Ogród domku dla lalek', 'Dodatkowy pokój: trawnik, basen, grill.'],
    it: ['Il giardino della casetta', 'Una stanza in più: prato, piscina, altalena.'], pt: ['O jardim da casinha', 'Mais uma divisão: relvado, piscina, baloiço.'] } },
  { namn: 'Slottsvåningen i Dockskåpet', sku: SKU + 'dock.slott', typ: 'NON_CONSUMABLE', pris: 39, loc: {
    sv: ['Slottsvåningen i Dockskåpet', 'En tronsal: tron, kristallkrona, drake.'], en: ['Dollhouse Castle Floor', 'A throne room: throne, chandelier, dragon.'],
    es: ['El castillo de la casita', 'Sala del trono: trono, lámpara, dragón.'], de: ['Puppenhaus-Schlosssaal', 'Thronsaal: Thron, Kronleuchter, Drache.'],
    fr: ['Le château de la maison', 'Salle du trône : trône, lustre, dragon.'], pl: ['Zamek domku dla lalek', 'Sala tronowa: tron, żyrandol, smok.'],
    it: ['Il castello della casetta', 'Sala del trono: trono, lampadario, drago.'], pt: ['O castelo da casinha', 'Sala do trono: trono, lustre, dragão.'] } },
  { namn: 'Rymdstationen i Dockskåpet', sku: SKU + 'dock.rymd', typ: 'NON_CONSUMABLE', pris: 39, loc: {
    sv: ['Rymdstationen i Dockskåpet', 'Raket, robot, sovkapsel och utomjording.'], en: ['Dollhouse Space Station', 'Rocket, robot, sleep pod and an alien.'],
    es: ['La estación espacial', 'Cohete, robot, cápsula y extraterrestre.'], de: ['Puppenhaus-Raumstation', 'Rakete, Roboter, Schlafkapsel, Alien.'],
    fr: ['La station spatiale', 'Fusée, robot, capsule et extraterrestre.'], pl: ['Stacja kosmiczna domku', 'Rakieta, robot, kapsuła i kosmita.'],
    it: ['La stazione spaziale', 'Razzo, robot, capsula e alieno.'], pt: ['A estação espacial', 'Foguetão, robô, cápsula e extraterrestre.'],
    nl: ['Het ruimtestation', 'Raket, robot, slaapcapsule en alien.'], nb: ['Romstasjonen i Dukkehuset', 'Rakett, robot, sovekapsel og romvesen.'],
    da: ['Rumstationen i Dukkehuset', 'Raket, robot, sovekapsel og rumvæsen.'], id: ['Stasiun luar angkasa', 'Roket, robot, kapsul tidur, dan alien.'],
    tr: ['Oyuncak Ev uzay istasyonu', 'Roket, robot, uyku kapsülü ve uzaylı.'], vi: ['Trạm vũ trụ Nhà búp bê', 'Tên lửa, rô-bốt, khoang ngủ, người ngoài.'] } },
  // 🔑 butikens andra våg (spelet v0.180, 2026-11-25): engångsköp, dina i varje spel (kop.js typ 'evig')
  { namn: 'Motorbåten för alltid', sku: SKU + 'evig.motorbat', typ: 'NON_CONSUMABLE', pris: 49, loc: {
    sv: ['Motorbåten för alltid', 'Motorbåten vid rampen i varje spel.'], en: ['The Motorboat Forever', 'Your motorboat at the ramp in every game.'],
    es: ['La lancha para siempre', 'Tu lancha en la rampa en cada partida.'], de: ['Das Motorboot für immer', 'Dein Motorboot an der Rampe, jedes Spiel.'],
    fr: ['Le bateau pour toujours', 'Ton bateau à la cale dans chaque partie.'], pl: ['Motorówka na zawsze', 'Twoja motorówka w porcie w każdej grze.'],
    it: ['Il motoscafo per sempre', 'Il tuo motoscafo al porto in ogni partita.'], pt: ['O barco para sempre', 'O teu barco na rampa em cada jogo.'],
    nl: ['De motorboot voor altijd', 'Je motorboot bij de helling in elk spel.'], nb: ['Motorbåten for alltid', 'Motorbåten ved rampen i hvert spill.'],
    da: ['Motorbåden for altid', 'Motorbåden ved rampen i hvert spil.'], id: ['Perahu motor selamanya', 'Perahu motormu di pelabuhan, tiap main.'],
    tr: ['Motorlu tekne sonsuza dek', 'Motorlu teknen her oyunda limanda.'], vi: ['Xuồng máy mãi mãi', 'Xuồng máy của bạn ở bến, mọi lượt chơi.'] } },
  { namn: 'Röda stugan för alltid', sku: SKU + 'evig.stuga', typ: 'NON_CONSUMABLE', pris: 39, loc: {
    sv: ['Röda stugan för alltid', 'Sov gratis i stugan på Solön varje natt.'], en: ['The Red Cottage Forever', 'Sleep free in the island cottage nightly.'],
    es: ['La Cabaña Roja para siempre', 'Duerme gratis en la cabaña cada noche.'], de: ['Die Rote Hütte für immer', 'Jede Nacht gratis in der Hütte schlafen.'],
    fr: ['La Cabane rouge à vie', 'Dors gratuitement à la cabane chaque nuit.'], pl: ['Czerwona Chata na zawsze', 'Śpij za darmo w chacie każdej nocy.'],
    it: ['La Casetta rossa per sempre', 'Dormi gratis nella casetta ogni notte.'], pt: ['A Cabana Vermelha para sempre', 'Dorme grátis na cabana todas as noites.'],
    nl: ['Het Rode Huisje voor altijd', 'Elke nacht gratis slapen in het huisje.'], nb: ['Rødhytta for alltid', 'Sov gratis i hytta på Soløya hver natt.'],
    da: ['Det røde hus for altid', 'Sov gratis i huset på Solø hver nat.'], id: ['Pondok Merah selamanya', 'Menginap gratis di pondok tiap malam.'],
    tr: ['Kırmızı Ev sonsuza dek', 'Her gece adadaki evde bedava uyu.'], vi: ['Nhà Gỗ Đỏ mãi mãi', 'Ngủ miễn phí ở nhà gỗ trên đảo mỗi đêm.'] } },
  { namn: 'Djurparkens årskort', sku: SKU + 'evig.arskort', typ: 'NON_CONSUMABLE', pris: 29, loc: {
    sv: ['Djurparkens årskort', 'Fri entré och fri ponnyridning, alltid.'], en: ['Zoo Annual Pass', 'Free entry and free pony rides, always.'],
    es: ['Pase anual del Zoo', 'Entrada y paseos en poni gratis, siempre.'], de: ['Tierpark-Jahreskarte', 'Freier Eintritt und Ponyreiten, immer.'],
    fr: ['Abonnement au Zoo', 'Entrée et poney gratuits, pour toujours.'], pl: ['Roczny karnet do Zoo', 'Darmowy wstęp i kucyk, na zawsze.'],
    it: ['Abbonamento allo Zoo', 'Ingresso e pony gratis, per sempre.'], pt: ['Passe anual do Zoo', 'Entrada e pónei grátis, para sempre.'],
    nl: ['Jaarkaart Dierentuin', 'Gratis entree en ponyrijden, altijd.'], nb: ['Årskort til Dyreparken', 'Gratis inngang og ponniridning, alltid.'],
    da: ['Årskort til Dyreparken', 'Gratis entré og ponyridning, altid.'], id: ['Kartu tahunan Taman Satwa', 'Masuk gratis dan naik poni gratis.'],
    tr: ['Hayvanat Bahçesi kartı', 'Bedava giriş ve midilli turu, her zaman.'], vi: ['Vé năm Sở thú', 'Vào cửa và cưỡi ngựa miễn phí mãi mãi.'] } },
];
// 🐾 Pet mode (spelet v0.185, 2026-12-02 – Carl: "skapa ingame purchaseables också som ger olika saker, skapa 10 stycken"):
// förbrukningsvaror (kop.js typ 'djur'). Texterna på 14 språk ligger i asc-djur-texter.json.
{
  const T = JSON.parse(fs.readFileSync(new URL('./asc-djur-texter.json', import.meta.url), 'utf8')).iap;
  const PRIS = { 'djur.hjartan100': 12, 'djur.hjartan500': 39, 'djur.hjartan1500': 79, 'djur.lekplats': 29, 'djur.tag': 29, 'djur.dumpling': 19, 'djur.katt': 29, 'djur.hund': 29, 'djur.akvarium': 29, 'djur.start': 39 };
  const NOT = 'Main menu → "Pet mode" → adopt the first pet (free) → open the pet shop (shop button, top left) → tap the shopping-bag button in the top bar. It lists the Pet mode packs with StoreKit prices. All are consumables with fixed contents stated in the description: hearts (the pet-mode currency) and/or pet items that are placed in the player item drawer.';
  for (const [k, loc] of Object.entries(T)) PRODUKTER.push({ namn: ('Pet mode: ' + loc.sv[0]).slice(0, 60), sku: SKU + k, typ: 'CONSUMABLE', pris: PRIS[k], loc, review: NOT });
}
// 🥇🥈 hjärtan till önskemålen (spelet v0.194, 2026-12-19 – Carl: «köpa ett guldhjärta och ett silverhjärta»): förbrukningsvaror
// (kop.js typ 'onske') som bara köps från ett önskemål i 💌 Önskemål. Pris enligt rekommendationen: silver som Liten present,
// guld som Mellanlådan. Egen granskningsbild (köpen utfällda i kön) och egna Review Notes.
{
  const BILD = 'D:/GamesProjects/snabbfilen/app/store/iap/onske-sv.png';
  const NOT = 'Start screen (main menu) → "💌 Wishes" (bottom, next to "More games") → tab "Queue" → tap the "Boost with 🥈 / 🥇 / 💎" button on a wish (also shown on your own wish after sending one in the "Wish" tab) → "Silver Heart" or "Gold Heart" with StoreKit prices. Consumables: the chosen wish gets a silver or gold heart, which moves it up in the shared wish queue, and the developer is notified to prioritize building it. The StoreKit 2 transaction (jwsRepresentation) is verified on our server. Shown only in the iOS app, only when the player opens Wishes – never as a pop-up.';
  const L = (pt) => pt;
  PRODUKTER.push({ namn: 'Silverhjärta', sku: SKU + 'onske.silver', typ: 'CONSUMABLE', pris: 9, usd: 3.99, bild: BILD, review: NOT, loc: {
    sv: ['Silverhjärta', 'Ett önskemål går före vanliga hjärtan.'], en: ['Silver Heart', 'Moves a wish ahead of regular hearts.'],
    es: ['Corazón de plata', 'Un deseo pasa delante de corazones normales.'], de: ['Silberherz', 'Rückt einen Wunsch vor die normalen Herzen.'],
    fr: ["Cœur d'argent", 'Un souhait passe devant les cœurs normaux.'], pl: ['Srebrne serce', 'Przesuwa życzenie przed zwykłe serca.'],
    it: ["Cuore d'argento", 'Un desiderio sale sopra i cuori normali.'], pt: ['Coração de prata', 'Um desejo passa à frente de corações normais.'],
    nl: ['Zilveren hart', 'Zet een wens voor de gewone hartjes.'], nb: ['Sølvhjerte', 'Flytter et ønske foran vanlige hjerter.'],
    da: ['Sølvhjerte', 'Rykker et ønske foran almindelige hjerter.'], id: ['Hati Perak', 'Menaikkan keinginan di atas hati biasa.'],
    tr: ['Gümüş Kalp', 'Dileği normal kalplerin önüne geçirir.'], vi: ['Trái tim bạc', 'Đưa điều ước lên trước tim thường.'],
    ptbr: L(['Coração de prata', 'Um desejo passa à frente de corações normais.']) } });
  PRODUKTER.push({ namn: 'Guldhjärta', sku: SKU + 'onske.guld', typ: 'CONSUMABLE', pris: 29, usd: 4.99, bild: BILD, review: NOT, loc: {
    sv: ['Guldhjärta', 'Sätter ett önskemål först i kön.'], en: ['Gold Heart', 'Puts a wish first in the queue.'],
    es: ['Corazón de oro', 'Pone un deseo el primero de la cola.'], de: ['Goldherz', 'Setzt einen Wunsch an die Spitze.'],
    fr: ["Cœur d'or", 'Met un souhait en tête de la file.'], pl: ['Złote serce', 'Stawia życzenie na początku kolejki.'],
    it: ["Cuore d'oro", 'Mette un desiderio in cima alla coda.'], pt: ['Coração de ouro', 'Põe um desejo no início da fila.'],
    nl: ['Gouden hart', 'Zet een wens vooraan in de rij.'], nb: ['Gullhjerte', 'Setter et ønske først i køen.'],
    da: ['Guldhjerte', 'Sætter et ønske først i køen.'], id: ['Hati Emas', 'Menaruh keinginan di depan antrean.'],
    tr: ['Altın Kalp', 'Dileği sıranın en başına koyar.'], vi: ['Trái tim vàng', 'Đưa điều ước lên đầu hàng chờ.'],
    ptbr: L(['Coração de ouro', 'Põe um desejo no início da fila.']) } });
  // 💎 (Carl 2026-12-22: «lägg till diamanthjärta för 9.99$», och guld 4,99 $ / silver 3,99 $): först i kön, före guld.
  // Priserna sätts i dollar med USA som basland (usd), Apple räknar om till andra valutor.
  PRODUKTER.push({ namn: 'Diamanthjärta', sku: SKU + 'onske.diamant', typ: 'CONSUMABLE', pris: 99, usd: 9.99, bild: process.env.IAP_BILD || BILD.replace('onske-sv', 'onske-diamant-sv'), review: NOT.replace('"Silver Heart" or "Gold Heart"', '"Silver Heart", "Gold Heart" or "Diamond Heart"').replace('a silver or gold heart', 'a silver, gold or diamond heart'), loc: {
    sv: ['Diamanthjärta', 'Sätter ett önskemål allra först i kön.'], en: ['Diamond Heart', 'Puts a wish at the very top of the queue.'],
    es: ['Corazón de diamante', 'Pone un deseo lo primero de todo en la cola.'], de: ['Diamantherz', 'Setzt einen Wunsch ganz an die Spitze.'],
    fr: ['Cœur de diamant', 'Met un souhait tout en haut de la file.'], pl: ['Diamentowe serce', 'Stawia życzenie na samym początku kolejki.'],
    it: ['Cuore di diamante', 'Mette un desiderio in cima a tutta la coda.'], pt: ['Coração de diamante', 'Põe um desejo no topo da fila.'],
    nl: ['Diamanten hart', 'Zet een wens helemaal vooraan in de rij.'], nb: ['Diamanthjerte', 'Setter et ønske aller først i køen.'],
    da: ['Diamanthjerte', 'Sætter et ønske allerførst i køen.'], id: ['Hati Berlian', 'Menaruh keinginan paling depan antrean.'],
    tr: ['Elmas Kalp', 'Dileği sıranın en en başına koyar.'], vi: ['Trái tim kim cương', 'Đưa điều ước lên đầu hàng chờ nhất.'],
    ptbr: L(['Coração de diamante', 'Põe um desejo no topo da fila.']) } });
}
// 🍬 Kompisgodis (spelet v0.204, Carl 2026-12-25: «relationspiller som kostar 1.99$ … man får 10 som fyller den»): förbrukningsvara
// (kop.js typ 'folk'). Tio bitar, var och en fyller på 💬 stunderna. USA som basland, Apple räknar om.
PRODUKTER.push({ namn: 'Kompisgodis, 10 bitar', sku: SKU + 'folk.kompisgodis', typ: 'CONSUMABLE', pris: 19, usd: 1.99, bild: process.env.IAP_BILD || 'D:/GamesProjects/snabbfilen/app/store/iap/kompisgodis-sv.png',
  review: 'In the city, tap a person to open their card and choose something to do together. Each activity costs "moments" (5 per game day, refilled for free every time the player sleeps). The product is a consumable with fixed contents: 10 pieces of Friendship Candy, each refills the moments once. It is shown in Shop (phone button, bottom right → "Butik"/"Shop" → tab "People"), and in the "Not enough moments" box, which only opens when the player taps something they do not have enough moments for; that box also offers free ways (sleep, a cheaper activity, the in-game course). Friendship with non-player characters only.', loc: {
    sv: ['Kompisgodis, 10 bitar', 'Varje bit fyller på stunderna en gång.'], en: ['Friendship Candy, 10 pcs', 'Each piece refills your moments once.'],
    es: ['Caramelos de amistad, 10', 'Cada uno rellena tus momentos una vez.'], de: ['Freundschaftsbonbons, 10', 'Jedes füllt deine Momente einmal auf.'],
    fr: ["Bonbons d'amitié, 10", 'Chacun recharge tes moments une fois.'], pl: ['Cukierki przyjaźni, 10', 'Każdy raz odnawia twoje chwile.'],
    it: ["Caramelle dell'amicizia, 10", 'Ognuna ricarica i tuoi momenti una volta.'], pt: ['Doces da amizade, 10', 'Cada um recarrega os momentos uma vez.'],
    nl: ['Vriendensnoepjes, 10', 'Elk snoepje vult je momenten één keer.'], nb: ['Vennegodteri, 10 biter', 'Hver bit fyller opp stundene én gang.'],
    da: ['Venneslik, 10 stykker', 'Hvert stykke fylder stunderne én gang.'], id: ['Permen Sahabat, 10', 'Tiap permen mengisi momenmu sekali.'],
    tr: ['Dostluk Şekeri, 10 adet', 'Her biri anlarını bir kez doldurur.'], vi: ['Kẹo tình bạn, 10 viên', 'Mỗi viên nạp đầy khoảnh khắc một lần.'],
    ptbr: ['Balas da amizade, 10', 'Cada uma recarrega os momentos uma vez.'] } });
// 🐴🦜🌸 särskilda djur (spelet, apprapportens s8, 2026-12-22): ENGÅNGSKÖP (kop.js typ 'husdjur') – djuret flyttar in i
// Pet mode, följer Apple-kontot och hämtas igen om det försvunnit, men ges aldrig två gånger (js/pets/kopdjur.js).
// Pris 29 kr som Djurparkens årskort. En granskningsbild per djur (app/store/iap/djur-*-sv.png, tools: kopdjur-test SHOTS).
{
  const NOT = 'Main menu → "Pet mode" → adopt the first pet (free) → in the pet shop, walk to the "Pet corner" (Djurhörnan): a small sign "Special pets" under the hearts counter opens the Shop on the "🐾 Pets" tab with the three pets first (also: shopping-bag button in the top bar → "🐾 Pets"). Each is a NON-CONSUMABLE: after the purchase the pet moves into the player\'s Pet mode home with its items. It is tied to the Apple account: "Restore Purchases" brings it back (e.g. after a new game), but it is never given twice. The pets cannot be adopted with hearts and are not sold anywhere else. No pop-ups or purchase prompts in the game (kids app, 4+).';
  const D = (id) => `D:/GamesProjects/snabbfilen/app/store/iap/djur-${id}-sv.png`;
  PRODUKTER.push({ namn: 'Ponnyn Pärla', sku: SKU + 'djur.ponny', typ: 'NON_CONSUMABLE', pris: 29, bild: D('ponny'), review: NOT, loc: {
    sv: ['Ponnyn Pärla', 'En egen ponny med stall i Pet mode.'], en: ['Pearl the Pony', 'Your own pony with a stable in Pet mode.'],
    es: ['La poni Perla', 'Tu propio poni con establo en Pet mode.'], de: ['Pony Perle', 'Dein eigenes Pony mit Stall im Pet mode.'],
    fr: ['Perle la ponette', 'Ton poney à toi avec écurie dans Pet mode.'], pl: ['Kucyk Perła', 'Własny kucyk ze stajnią w Pet mode.'],
    it: ['La pony Perla', 'Il tuo pony con stalla in Pet mode.'], pt: ['A pónei Pérola', 'O teu pónei com estábulo no Pet mode.'],
    nl: ['Pony Parel', 'Je eigen pony met stal in Pet mode.'], nb: ['Ponnien Perle', 'Din egen ponni med stall i Pet mode.'],
    da: ['Ponyen Perle', 'Din egen pony med stald i Pet mode.'], id: ['Kuda Poni Mutiara', 'Poni milikmu dengan kandang di Pet mode.'],
    tr: ['Midilli İnci', "Pet mode'da ahırıyla kendi midillin."], vi: ['Ngựa Pony Ngọc Trai', 'Ngựa pony riêng có chuồng trong Pet mode.'],
    ptbr: ['A pônei Pérola', 'Seu próprio pônei com estábulo no Pet mode.'] } });
  PRODUKTER.push({ namn: 'Hyacintaran Kapten', sku: SKU + 'djur.ara', typ: 'NON_CONSUMABLE', pris: 29, bild: D('ara'), review: NOT, loc: {
    sv: ['Hyacintaran Kapten', 'En blå ara som lär sig nya ord i Pet mode.'], en: ['Captain the Hyacinth Macaw', 'A blue macaw that learns words in Pet mode.'],
    es: ['Guacamayo jacinto Capitán', 'Un guacamayo azul que aprende palabras.'], de: ['Hyazinthara Kapitän', 'Ein blauer Ara, der neue Wörter lernt.'],
    fr: ["Capitaine l'ara hyacinthe", 'Un ara bleu qui apprend des mots.'], pl: ['Ara hiacyntowa Kapitan', 'Niebieska ara, która uczy się słów.'],
    it: ["Capitano l'ara giacinto", "Un'ara blu che impara nuove parole."], pt: ['Arara-azul Capitão', 'Uma arara azul que aprende palavras.'],
    nl: ['Hyacinthara Kapitein', 'Een blauwe ara die woordjes leert.'], nb: ['Hyasintaraen Kaptein', 'En blå ara som lærer nye ord i Pet mode.'],
    da: ['Hyacintaraen Kaptajn', 'En blå ara, der lærer nye ord i Pet mode.'], id: ['Makau Hyacinth Kapten', 'Makau biru yang belajar kata di Pet mode.'],
    tr: ['Sümbül Ara Kaptan', "Pet mode'da kelime öğrenen mavi bir ara."], vi: ['Vẹt Lam Thuyền Trưởng', 'Chú vẹt xanh học từ mới trong Pet mode.'],
    ptbr: ['Arara-azul Capitão', 'Uma arara azul que aprende palavras.'] } });
  PRODUKTER.push({ namn: 'Blomstersköldpaddan Blomma', sku: SKU + 'djur.skoldpadda', typ: 'NON_CONSUMABLE', pris: 29, bild: D('skoldpadda'), review: NOT, loc: {
    sv: ['Blomstersköldpaddan Blomma', 'En sköldpadda med blommor på skalet.'], en: ['Flower the Blossom Tortoise', 'A tortoise with flowers on its shell.'],
    es: ['La tortuga florida Flor', 'Una tortuga con flores en el caparazón.'], de: ['Blumenschildkröte Blume', 'Eine Schildkröte mit Blumen auf dem Panzer.'],
    fr: ['Fleur la tortue fleurie', 'Une tortue avec des fleurs sur sa carapace.'], pl: ['Kwiecisty żółw Kwiatek', 'Żółw z kwiatami na skorupie.'],
    it: ['La tartaruga Fiore', 'Una tartaruga con i fiori sul guscio.'], pt: ['A tartaruga Flor', 'Uma tartaruga com flores na carapaça.'],
    nl: ['Bloemschildpad Bloem', 'Een schildpad met bloemen op het schild.'], nb: ['Blomsterskilpadden Blomst', 'En skilpadde med blomster på skjoldet.'],
    da: ['Blomsterskildpadden Blomst', 'En skildpadde med blomster på skjoldet.'], id: ['Kura-kura Bunga', 'Kura-kura dengan bunga di cangkangnya.'],
    tr: ['Çiçekli Kaplumbağa', 'Kabuğunda çiçekler olan bir kaplumbağa.'], vi: ['Rùa Hoa Bông Hoa', 'Chú rùa có hoa trên mai trong Pet mode.'],
    ptbr: ['A tartaruga Flor', 'Uma tartaruga com flores no casco.'] } });
}
// Carl 2026-12-02: "kolla så vi har alla köp på alla språk appen finns på". De tio första produkterna fick bara åtta
// språk – resten ligger i asc-iap-fler-sprak.json. Brasilien (pt-BR) får den portugisiska texten.
{
  const F = JSON.parse(fs.readFileSync(new URL('./asc-iap-fler-sprak.json', import.meta.url), 'utf8'));
  for (const p of PRODUKTER) { Object.assign(p.loc, { ...(F[p.sku.slice(SKU.length)] || {}), ...p.loc }); if (p.loc.pt && !p.loc.ptbr) p.loc.ptbr = p.loc.pt; }
}
for (const p of PRODUKTER) for (const [l, [n, d]] of Object.entries(p.loc)) { if (n.length > 30 || d.length > 45) throw new Error(`för lång text (${p.sku} ${l}): "${n}" ${n.length}/30, "${d}" ${d.length}/45`); }

const befintliga = () => alla(`/v1/apps/${APP}/inAppPurchasesV2?limit=200`);
async function status(iap) {
  const id = iap.id;
  const loc = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
  const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
  const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
  const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
  let pris = '–', lander = '–';
  if (sched?.data) {
    const mp = await call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/manualPrices?include=inAppPurchasePricePoint&limit=5`);
    const bas = await tyst404(call('GET', `/v1/inAppPurchasePriceSchedules/${sched.data.id}/baseTerritory`));
    const pp = (mp.included || []).find((x) => x.type === 'inAppPurchasePricePoints');
    pris = `${pp?.attributes?.customerPrice ?? 'satt'} (${bas?.data?.id || '?'})`;
  }
  if (avail?.data) {
    const t = await alla(`/v1/inAppPurchaseAvailabilities/${avail.data.id}/availableTerritories?limit=200`);
    lander = t.length + (avail.data.attributes.availableInNewTerritories ? '+nya' : '');
  }
  return { sku: iap.attributes.productId, namn: iap.attributes.name, typ: iap.attributes.inAppPurchaseType, state: iap.attributes.state, sprak: loc.map((l) => l.attributes.locale).sort().join(' ') || '–', pris, lander, bild: bild?.data ? (bild.data.attributes.assetDeliveryState?.state || 'finns') : '–', note: iap.attributes.reviewNote ? 'ja' : '–', id };
}

// Laddar upp en granskningsbild (jpg/png) till en produkt och väntar på Apples besked (COMPLETE eller FAILED + fel).
async function laddaUppBild(id, fil) {
  const buf = fs.readFileSync(fil), fileName = fil.split('/').pop();
  const r = await call('POST', '/v1/inAppPurchaseAppStoreReviewScreenshots', { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', attributes: { fileName, fileSize: buf.length }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } });
  for (const op of r.data.attributes.uploadOperations) {
    const h = {}; for (const x of op.requestHeaders) h[x.name] = x.value;
    const u = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
    if (!u.ok) throw new Error(`uppladdningen: ${u.status} ${await u.text()}`);
  }
  await call('PATCH', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`, { data: { type: 'inAppPurchaseAppStoreReviewScreenshots', id: r.data.id, attributes: { uploaded: true, sourceFileChecksum: crypto.createHash('md5').update(buf).digest('hex') } } });
  for (let i = 0; i < 20; i++) {
    await new Promise((res) => setTimeout(res, 3000));
    const j = await call('GET', `/v1/inAppPurchaseAppStoreReviewScreenshots/${r.data.id}`);
    const st = j.data.attributes.assetDeliveryState;
    if (st?.state === 'COMPLETE') return `COMPLETE (${fileName})`;
    if (st?.state === 'FAILED') return `FAILED ${JSON.stringify(st.errors)} (${fileName})`;
  }
  return 'väntar fortfarande';
}

const cmd = process.argv[2] || 'lista';
if (cmd === 'notering') {   // node asc-iap.mjs notering <del av produkt-ID> – skriv om Review Notes (REVIEW) på de varorna
  const filt = process.argv[3] || '___';
  for (const iap of (await befintliga()).filter((x) => x.attributes.productId.includes(filt))) {
    await call('PATCH', `/v2/inAppPurchases/${iap.id}`, { data: { type: 'inAppPurchases', id: iap.id, attributes: { reviewNote: PRODUKTER.find((p) => p.sku === iap.attributes.productId)?.review || REVIEW } } });
    console.log('Review Notes:', iap.attributes.productId);
  }
}
if (cmd === 'bild') {   // node asc-iap.mjs bild <fil> [del av produkt-ID] – byter ut (misslyckad) granskningsbild
  const fil = process.argv[3], filt = process.argv[4] || '';
  for (const iap of (await befintliga()).filter((x) => x.attributes.productId.includes(filt))) {
    const bild = await tyst404(call('GET', `/v2/inAppPurchases/${iap.id}/appStoreReviewScreenshot`));
    if (bild?.data) { await call('DELETE', `/v1/inAppPurchaseAppStoreReviewScreenshots/${bild.data.id}`); console.log(`- gammal bild borttagen (${bild.data.attributes.assetDeliveryState?.state})`); }
    console.log(iap.attributes.productId, await laddaUppBild(iap.id, fil));
  }
}
if (cmd === 'sprak') {   // node asc-iap.mjs sprak – lägger BARA till språk som saknas (rör inte pris, länder, bild eller befintliga texter)
  const list = await befintliga();
  for (const P of PRODUKTER) {
    const iap = list.find((x) => x.attributes.productId === P.sku); if (!iap) continue;
    const har = await alla(`/v2/inAppPurchases/${iap.id}/inAppPurchaseLocalizations?limit=50`), nya = [];
    for (const [l, [name, description]] of Object.entries(P.loc)) {
      const locale = LOC[l]; if (har.some((x) => x.attributes.locale === locale)) continue;
      try { await call('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: { locale, name, description }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id: iap.id } } } } }); nya.push(locale); }
      catch (e) { console.log(`  ✗ ${P.sku} ${locale}: ${e.message.slice(0, 300)}`); process.exitCode = 1; }
    }
    console.log(`${P.sku}: ${nya.length ? '+ ' + nya.join(' ') : 'alla språk finns'}`);
  }
}
if (cmd === 'lista') {
  const list = await befintliga();
  for (const iap of list) console.log(await status(iap));
  if (!list.length) console.log('(inga produkter än)');
}
if (cmd === 'prispunkter') {
  const list = await befintliga();
  if (!list.length) throw new Error('ingen produkt att läsa prispunkter för');
  const pts = await alla(`/v2/inAppPurchases/${list[0].id}/pricePoints?filter[territory]=SWE&limit=200`);
  const pr = pts.map((p) => +p.attributes.customerPrice).sort((a, b) => a - b);
  console.log(`${pr.length} prispunkter i SEK för ${list[0].attributes.productId}. De under 150 kr:`, pr.filter((x) => x <= 150).join(', '));
}
if (cmd === 'allt') {
  const list = await befintliga();
  const terr = await alla('/v1/territories?limit=200');
  const png = fs.readFileSync(PNG), md5 = crypto.createHash('md5').update(png).digest('hex');
  for (const P of PRODUKTER.filter((p) => p.sku.includes(process.argv[3] || ''))) {
    let iap = list.find((x) => x.attributes.productId === P.sku);
    if (!iap) {
      const j = await call('POST', '/v2/inAppPurchases', { data: { type: 'inAppPurchases', attributes: { name: P.namn, productId: P.sku, inAppPurchaseType: P.typ, reviewNote: P.review || REVIEW }, relationships: { app: { data: { type: 'apps', id: APP } } } } });
      iap = j.data; console.log(`+ skapad: ${P.sku} (${iap.id})`);
    } else if (!iap.attributes.reviewNote) {   // (det Carl redan fyllt i rörs inte)
      await call('PATCH', `/v2/inAppPurchases/${iap.id}`, { data: { type: 'inAppPurchases', id: iap.id, attributes: { reviewNote: REVIEW } } });
      console.log(`~ Review Notes: ${P.sku}`);
    }
    const id = iap.id;
    // språken
    const har = await alla(`/v2/inAppPurchases/${id}/inAppPurchaseLocalizations?limit=50`);
    for (const [l, [name, description]] of Object.entries(P.loc)) {
      const locale = LOC[l], fin = har.find((x) => x.attributes.locale === locale);
      if (!fin) { await call('POST', '/v1/inAppPurchaseLocalizations', { data: { type: 'inAppPurchaseLocalizations', attributes: { locale, name, description }, relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id } } } } }); console.log(`  + ${locale}: ${name}`); }
      else if (fin.attributes.name !== name || fin.attributes.description !== description) console.log(`  (${locale} finns redan: "${fin.attributes.name}" / "${fin.attributes.description}" – lämnas)`);
    }
    // priset: Sverige som basland, Apples prispunkt närmast vårt pris
    const sched = await tyst404(call('GET', `/v2/inAppPurchases/${id}/iapPriceSchedule`));
    if (!sched?.data) {
      const land = P.usd ? 'USA' : 'SWE', mal = P.usd || P.pris;
      const pts = await alla(`/v2/inAppPurchases/${id}/pricePoints?filter[territory]=${land}&limit=200`);
      const pt = pts.map((p) => ({ id: p.id, pris: +p.attributes.customerPrice })).sort((a, b) => Math.abs(a.pris - mal) - Math.abs(b.pris - mal))[0];
      if (!pt) throw new Error(`inga prispunkter för ${P.sku}`);
      await call('POST', '/v1/inAppPurchasePriceSchedules', { data: { type: 'inAppPurchasePriceSchedules', relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, baseTerritory: { data: { type: 'territories', id: land } }, manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${p0}' }] } } }, included: [{ type: 'inAppPurchasePrices', id: '${p0}', attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: pt.id } } } }] });
      console.log(`  + pris ${pt.pris} ${P.usd ? '$' : 'kr'}${pt.pris !== mal ? ` (närmaste Apple-pris till ${mal})` : ''}`);
    }
    // alla länder, även nya
    const avail = await tyst404(call('GET', `/v2/inAppPurchases/${id}/inAppPurchaseAvailability`));
    if (!avail?.data) { await call('POST', '/v1/inAppPurchaseAvailabilities', { data: { type: 'inAppPurchaseAvailabilities', attributes: { availableInNewTerritories: true }, relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id } }, availableTerritories: { data: terr.filter((t) => t.id !== 'CHN').map((t) => ({ type: 'territories', id: t.id })) } } } }); console.log(`  + ${terr.length - 1} länder (utan Kina)`); }   // (Kina: appen finns inte där – APPSTORE-AUTOMATION.md)
    // granskningsbilden
    const bild = await tyst404(call('GET', `/v2/inAppPurchases/${id}/appStoreReviewScreenshot`));
    if (!bild?.data) console.log('  + granskningsbild:', await laddaUppBild(id, P.bild || PNG));
  }
  console.log('--- läget nu:');
  for (const iap of (await befintliga()).filter((x) => x.attributes.productId.includes(process.argv[3] || ''))) console.log(await status(iap));
}
if (cmd === 'nytt-pris') {   // node asc-iap.mjs nytt-pris <del av produkt-ID> – BYTER priset på en vara som finns till P.usd (USA basland), från i dag.
  // Bara när Carl uttryckligen bett om prisändringen (regeln: ändra aldrig pris på ett köp som är ute utan Carls ord). Carl 22 dec: guld 4,99 $, silver 3,99 $.
  const filt = process.argv[3] || '___', list = await befintliga();
  for (const P of PRODUKTER.filter((p) => p.usd && p.sku.includes(filt))) {
    const iap = list.find((x) => x.attributes.productId === P.sku); if (!iap) { console.log('finns inte än:', P.sku); continue; }
    const pts = await alla(`/v2/inAppPurchases/${iap.id}/pricePoints?filter[territory]=USA&limit=200`);
    const pt = pts.map((p) => ({ id: p.id, pris: +p.attributes.customerPrice })).sort((a, b) => Math.abs(a.pris - P.usd) - Math.abs(b.pris - P.usd))[0];
    const fore = (await status(iap)).pris;
    await call('POST', '/v1/inAppPurchasePriceSchedules', { data: { type: 'inAppPurchasePriceSchedules', relationships: { inAppPurchase: { data: { type: 'inAppPurchases', id: iap.id } }, baseTerritory: { data: { type: 'territories', id: 'USA' } }, manualPrices: { data: [{ type: 'inAppPurchasePrices', id: '${p0}' }] } } }, included: [{ type: 'inAppPurchasePrices', id: '${p0}', attributes: { startDate: null }, relationships: { inAppPurchasePricePoint: { data: { type: 'inAppPurchasePricePoints', id: pt.id } } } }] });
    console.log(`✓ ${P.sku}: ${fore} → ${pt.pris} $ (USA) · nu: ${(await status(iap)).pris}`);
  }
}
if (cmd === 'skicka') {   // node asc-iap.mjs skicka <del av produkt-ID> – skicka varor som är READY_TO_SUBMIT till granskning (efter 1.3 går det utan ny appversion)
  const filt = process.argv[3] || '___';
  for (const iap of (await befintliga()).filter((x) => x.attributes.productId.includes(filt) && x.attributes.state === 'READY_TO_SUBMIT')) {
    try {
      await call('POST', '/v1/inAppPurchaseSubmissions', { data: { type: 'inAppPurchaseSubmissions', relationships: { inAppPurchaseV2: { data: { type: 'inAppPurchases', id: iap.id } } } } });
      console.log('✓ inskickad:', iap.attributes.productId);
    } catch (e) { console.log('✗', iap.attributes.productId, e.message.slice(0, 400)); process.exitCode = 1; }
  }
}
