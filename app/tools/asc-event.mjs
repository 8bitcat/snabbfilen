// Händelser i App Store (In-App Events) för Pixelcity via API (2026-11-25, Carl: "gör alla förslagen"). Händelserna
// syns på produktsidan, i sökresultaten och kan lyftas av Apple på fliken Spel – på alla språk som har en text här.
// Nyckeln (Codemagic-nyckeln 94H7H2CY53, App Manager) läses bara för att signera anropen – skrivs aldrig ut.
//   node app/tools/asc-event.mjs lage                  händelserna och deras läge
//   node app/tools/asc-event.mjs skapa [id]            skapa/uppdatera händelserna, texterna och tiderna (id = bara den händelsen –
//                                                      en publicerad händelse ska inte röras i onödan)
//   node app/tools/asc-event.mjs bilder <id> <mapp>    eventkortet (kort.jpg, 1920×1080) och detaljsidan (sida.jpg, 1080×1920)
//   node app/tools/asc-event.mjs skicka <id>           skicka händelsen till App Review
// Bilderna tas med app/tools/event-snap.mjs → app/store/event/<id>/.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const ISS = '08e19ca3-bbeb-4a09-8096-06f1e3eb6e4b', KID = '94H7H2CY53', APP = '6818844405';
const key = fs.readFileSync('C:/Users/palss/Downloads/AuthKey_94H7H2CY53.p8', 'utf8');
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
function jwt() {
  const n = Math.floor(Date.now() / 1000);
  const h = b64({ alg: 'ES256', kid: KID, typ: 'JWT' }), p = b64({ iss: ISS, iat: n, exp: n + 1200, aud: 'appstoreconnect-v1' });
  return `${h}.${p}.${crypto.sign('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`;
}
const API = 'https://api.appstoreconnect.apple.com';
async function call(method, p, body) {
  const r = await fetch(p.startsWith('http') ? p : API + p, { method, headers: { Authorization: `Bearer ${jwt()}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch { /* tomt */ }
  if (!r.ok) { const e = new Error(`${method} ${p} → ${r.status}: ${txt.slice(0, 900)}`); e.status = r.status; throw e; }
  return j;
}
const get = (p) => call('GET', p);
async function alla(p) { const out = []; let next = p; while (next) { const j = await get(next); out.push(...(j.data || [])); next = j.links?.next || null; } return out; }
const DJURTEXT = JSON.parse(fs.readFileSync(new URL('./asc-djur-texter.json', import.meta.url), 'utf8')).event;
const steg = async (namn, fn) => { try { const r = await fn(); console.log(`✓ ${namn}${r ? ' – ' + r : ''}`); } catch (e) { console.log(`✗ ${namn}\n  ${e.message}`); process.exitCode = 1; } };

const LOC = { sv: 'sv', en: 'en-US', es: 'es-ES', de: 'de-DE', fr: 'fr-FR', pl: 'pl', it: 'it', pt: 'pt-PT', br: 'pt-BR', nl: 'nl-NL', nb: 'no', da: 'da', id: 'id', tr: 'tr', vi: 'vi' };
// text per språk: [namn ≤30, kort ≤50, lång ≤120]
export const EVENTS = {
  // 🐾 Pet mode (spelet v0.185, Carl 2026-12-02: "skapa ett in app event"): länken öppnar pet mode (js/core/djuplank.js)
  petmode: {
    ref: 'Pet mode 2026', lank: 'pixelcity://petmode', badge: 'MAJOR_UPDATE', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'HIGH',
    publish: '2026-12-06T08:00:00Z', start: '2026-12-06T08:00:00Z', slut: '2027-01-04T22:00:00Z', text: DJURTEXT,
  },
  jul: {
    ref: 'Jul i Pixelstaden 2026', lank: 'pixelcity://dockskap/jul', badge: 'SPECIAL_EVENT', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'HIGH',
    publish: '2026-11-26T08:00:00Z', start: '2026-12-01T05:00:00Z', slut: '2026-12-27T22:00:00Z',
    text: {
      sv: ['Jul i Pixelstaden', 'Julvåningen, jultorget och julklappar', 'Klä granen, köp jultröjor på julvåningen, tänd brasan och fira jul i Dockskåpet – ensam eller med vänner.'],
      en: ['Christmas in Pixel City', 'Christmas floor, holiday square and gifts', 'Trim the tree, buy holiday sweaters, light the fire and celebrate Christmas in the Dollhouse – alone or with friends.'],
      es: ['Navidad en Ciudad Píxel', 'Planta navideña, plaza y regalos', 'Adorna el árbol, compra jerséis navideños, enciende la chimenea y celebra la Navidad en la casa de muñecas.'],
      de: ['Weihnachten in Pixelstadt', 'Weihnachtsetage, Markt und Geschenke', 'Schmück den Baum, kauf Weihnachtspullis, zünde den Kamin an und feiere Weihnachten im Puppenhaus – auch mit Freunden.'],
      fr: ['Noël à Pixelville', 'Étage de Noël, place et cadeaux', 'Décore le sapin, achète des pulls de Noël, allume la cheminée et fête Noël dans la maison de poupée avec tes amis.'],
      pl: ['Święta w Pikselowie', 'Świąteczne piętro, rynek i prezenty', 'Ubierz choinkę, kup świąteczne swetry, rozpal kominek i świętuj w domku dla lalek – sam albo z przyjaciółmi.'],
      it: ['Natale a Pixelopoli', 'Piano natalizio, piazza e regali', "Addobba l'albero, compra maglioni natalizi, accendi il camino e festeggia il Natale nella casa delle bambole."],
      pt: ['Natal em Pixelópolis', 'Piso de Natal, praça e presentes', 'Enfeita a árvore, compra camisolas de Natal, acende a lareira e celebra o Natal na casa de bonecas com amigos.'],
      br: ['Natal em Pixelópolis', 'Andar de Natal, praça e presentes', 'Enfeite a árvore, compre suéteres de Natal, acenda a lareira e comemore o Natal na casa de bonecas com amigos.'],
      nl: ['Kerst in Pixelstad', 'Kerstverdieping, kerstplein en cadeaus', 'Versier de boom, koop kersttruien, steek de haard aan en vier kerst in het poppenhuis – alleen of met vrienden.'],
      nb: ['Jul i Pixelbyen', 'Juleetasjen, juletorget og julegaver', 'Pynt treet, kjøp julegensere, tenn peisen og feir jul i Dukkehuset – alene eller med venner.'],
      da: ['Jul i Pixelkøbing', 'Juleetagen, juletorvet og julegaver', 'Pynt træet, køb julesweatre, tænd pejsen og fejr jul i Dukkehuset – alene eller med venner.'],
      id: ['Natal di Kota Pixel', 'Lantai Natal, alun-alun, dan hadiah', 'Hias pohon, beli sweter Natal, nyalakan perapian, dan rayakan Natal di Rumah Boneka – sendiri atau bareng sahabat.'],
      tr: ["Pixelkent'te yılbaşı", 'Yılbaşı katı, meydan ve hediyeler', 'Ağacı süsle, yılbaşı kazakları al, şömineyi yak ve Oyuncak Ev’de yılbaşını kutla – tek başına ya da arkadaşlarınla.'],
      vi: ['Giáng sinh ở Thành phố Pixel', 'Tầng Giáng sinh, quảng trường, quà', 'Trang trí cây thông, mua áo len Giáng sinh, đốt lò sưởi và đón Giáng sinh trong Nhà búp bê cùng bạn bè.'],
    },
  },
  rymd: {
    ref: 'Rymdstationen i Dockskåpet', lank: 'pixelcity://dockskap/rymd', badge: 'MAJOR_UPDATE', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'NORMAL',
    publish: '2026-11-26T08:00:00Z', start: '2026-11-26T08:00:00Z', slut: '2026-12-26T08:00:00Z',
    text: {
      sv: ['Rymdstationen', 'Ett nytt rum i Dockskåpet', 'Raket, robot, sovkapsel, utomjording och fönster mot jorden. Bjud in en vän med en notis och bygg rymdstationen ihop.'],
      en: ['The Space Station', 'A new room in the Dollhouse', 'Rocket, robot, sleep pod, an alien and windows facing Earth. Invite a friend with a notification and build it together.'],
      es: ['La estación espacial', 'Una habitación nueva en la casa de muñecas', 'Cohete, robot, cápsula para dormir, extraterrestre y ventanas a la Tierra. Invita a un amigo y construid juntos.'],
      de: ['Die Raumstation', 'Ein neues Zimmer im Puppenhaus', 'Rakete, Roboter, Schlafkapsel, Außerirdischer und Fenster zur Erde. Lade einen Freund ein und baut zusammen.'],
      fr: ['La station spatiale', 'Une nouvelle pièce dans la maison de poupée', 'Fusée, robot, capsule, extraterrestre et hublots sur la Terre. Invite un ami et construisez ensemble.'],
      pl: ['Stacja kosmiczna', 'Nowy pokój w domku dla lalek', 'Rakieta, robot, kapsuła do spania, kosmita i okna na Ziemię. Zaproś przyjaciela i budujcie razem.'],
      it: ['La stazione spaziale', 'Una nuova stanza nella casa delle bambole', 'Razzo, robot, capsula per dormire, alieno e oblò sulla Terra. Invita un amico e costruite insieme.'],
      pt: ['A estação espacial', 'Uma nova divisão na casa de bonecas', 'Foguetão, robô, cápsula de dormir, extraterrestre e janelas para a Terra. Convida um amigo e construam juntos.'],
      br: ['A estação espacial', 'Um novo cômodo na casa de bonecas', 'Foguete, robô, cápsula de dormir, alienígena e janelas para a Terra. Convide um amigo e construam juntos.'],
      nl: ['Het ruimtestation', 'Een nieuwe kamer in het poppenhuis', 'Raket, robot, slaapcapsule, buitenaards wezen en ramen naar de aarde. Nodig een vriend uit en bouw samen.'],
      nb: ['Romstasjonen', 'Et nytt rom i Dukkehuset', 'Rakett, robot, sovekapsel, romvesen og vinduer mot jorda. Inviter en venn med et varsel og bygg sammen.'],
      da: ['Rumstationen', 'Et nyt rum i Dukkehuset', 'Raket, robot, sovekapsel, rumvæsen og vinduer mod Jorden. Inviter en ven med en notifikation og byg sammen.'],
      id: ['Stasiun Luar Angkasa', 'Ruang baru di Rumah Boneka', 'Roket, robot, kapsul tidur, alien, dan jendela ke Bumi. Ajak sahabat dengan notifikasi dan bangun bersama.'],
      tr: ['Uzay İstasyonu', "Oyuncak Ev'de yeni bir oda", "Roket, robot, uyku kapsülü, uzaylı ve Dünya'ya bakan pencereler. Bir arkadaşını davet et, birlikte kurun."],
      vi: ['Trạm vũ trụ', 'Phòng mới trong Nhà búp bê', 'Tên lửa, rô-bốt, khoang ngủ, người ngoài hành tinh và cửa sổ nhìn ra Trái Đất. Mời bạn bè cùng xây.'],
    },
  },
  // 🎄 julkalendern i spelet (js/core/julkalender.js, v0.182, Carl 2026-12-01) – länken öppnar kalendern direkt
  kalender: {
    ref: 'Julkalendern 2026', lank: 'pixelcity://julkalender', badge: 'SPECIAL_EVENT', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'HIGH',
    publish: '2026-12-03T08:00:00Z', start: '2026-12-03T08:00:00Z', slut: '2026-12-25T22:00:00Z',
    text: {
      sv: ['Julkalendern', '24 luckor med julklappar – en ny varje dag', 'Öppna en lucka om dagen fram till julafton: julpynt, julkläder, pengar och kortpaket. På julafton väntar stora klappen.'],
      en: ['Advent Calendar', '24 doors with gifts – a new one every day', 'Open one door a day until Christmas Eve: decorations, holiday outfits, coins and card packs. A big gift waits on Dec 24.'],
      es: ['Calendario de Adviento', '24 ventanas con regalos, una nueva cada día', 'Abre una ventana al día hasta Nochebuena: adornos, ropa navideña, dinero y sobres de cartas. El 24, el gran regalo.'],
      de: ['Adventskalender', '24 Türchen mit Geschenken – jeden Tag eins', 'Öffne täglich ein Türchen bis Heiligabend: Deko, Weihnachtsoutfits, Geld und Karten. Am 24. kommt das große Geschenk.'],
      fr: ["Calendrier de l'Avent", '24 cases et des cadeaux, une par jour', "Ouvre une case par jour jusqu'au 24 : décorations, tenues de Noël, argent et paquets de cartes. Un gros cadeau t'attend."],
      pl: ['Kalendarz adwentowy', '24 okienka z prezentami – codziennie nowe', 'Otwieraj jedno okienko dziennie aż do Wigilii: ozdoby, świąteczne stroje, pieniądze i karty. 24 grudnia duży prezent.'],
      it: ["Calendario dell'Avvento", '24 caselle con regali, una nuova ogni giorno', "Apri una casella al giorno fino alla Vigilia: addobbi, abiti natalizi, soldi e carte. Il 24 c'è il regalo grande."],
      pt: ['Calendário do Advento', '24 janelas com presentes – uma por dia', 'Abre uma janela por dia até à véspera de Natal: enfeites, roupa de Natal, dinheiro e cartas. Dia 24: o presente grande.'],
      br: ['Calendário do Advento', '24 janelas com presentes – uma por dia', 'Abra uma janela por dia até a véspera de Natal: enfeites, roupas de Natal, dinheiro e cartas. No dia 24, o presentão.'],
      nl: ['Adventskalender', '24 vakjes met cadeaus – elke dag een nieuwe', 'Open elke dag een vakje tot kerstavond: versiering, kerstkleding, geld en kaartpakjes. Op de 24e wacht het grote cadeau.'],
      nb: ['Julekalenderen', '24 luker med gaver – en ny hver dag', 'Åpne én luke om dagen fram til julaften: julepynt, juleklær, penger og kortpakker. På julaften venter den store gaven.'],
      da: ['Julekalenderen', '24 låger med gaver – en ny hver dag', 'Åbn en låge om dagen frem til juleaften: julepynt, juletøj, penge og kortpakker. Juleaften venter den store gave.'],
      id: ['Kalender Adven', '24 jendela berisi hadiah – baru setiap hari', 'Buka satu jendela tiap hari sampai malam Natal: hiasan, baju Natal, uang, dan paket kartu. Hadiah besar di tanggal 24.'],
      tr: ['Noel takvimi', '24 pencere, her gün yeni bir hediye', 'Noel arifesine kadar her gün bir pencere aç: süsler, Noel kıyafetleri, para ve kart paketleri. 24’ünde büyük hediye var.'],
      vi: ['Lịch Mùa Vọng', '24 ô cửa quà tặng – mỗi ngày một ô mới', 'Mỗi ngày mở một ô cửa đến đêm Giáng sinh: đồ trang trí, trang phục Giáng sinh, tiền và gói thẻ. Ngày 24 có quà lớn.'],
    },
  },
  // 🎆 nyårsfesten i staden (js/city/nyarsfest.js + js/core/nyar.js, 28 dec–2 jan) – länken går till torget i stadsparken
  nyar: {
    ref: 'Nyårsfesten i Pixelstaden 2026', lank: 'pixelcity://nyar', badge: 'SPECIAL_EVENT', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'HIGH',
    publish: '2026-12-23T08:00:00Z', start: '2026-12-28T05:00:00Z', slut: '2027-01-02T22:00:00Z',
    text: {
      sv: ['Nyårsfest i Pixelstaden', 'Fyrverkeri, partyhattar och nedräkning', 'Fyrverkeri över torget varje kväll. Hämta en gratis partyhatt och ett tomtebloss och räkna ner till tolvslaget!'],
      en: ['New Year in Pixel City', 'Fireworks, party hats and a countdown', 'Fireworks over the square every evening. Grab a free party hat and a sparkler, then count down to midnight!'],
      es: ['Nochevieja en Ciudad Píxel', 'Fuegos artificiales, gorros y cuenta atrás', 'Fuegos artificiales en la plaza cada noche. ¡Coge un gorro de fiesta y una bengala gratis y cuenta hasta medianoche!'],
      de: ['Silvester in Pixelstadt', 'Feuerwerk, Partyhüte und Countdown', 'Jeden Abend Feuerwerk über dem Platz. Hol dir gratis einen Partyhut und eine Wunderkerze und zähl bis Mitternacht!'],
      fr: ['Nouvel An à Pixelville', "Feux d'artifice, chapeaux et compte à rebours", "Feux d'artifice sur la place chaque soir. Prends un chapeau et un cierge magique gratuits et compte jusqu'à minuit !"],
      pl: ['Sylwester w Pikselowie', 'Fajerwerki, czapeczki i odliczanie', 'Co wieczór fajerwerki nad rynkiem. Odbierz darmową czapeczkę i zimne ognie i odliczaj do północy!'],
      it: ['Capodanno a Pixelopoli', "Fuochi d'artificio, cappellini e countdown", "Fuochi d'artificio sulla piazza ogni sera. Prendi gratis un cappellino e una stellina e conta fino a mezzanotte!"],
      pt: ['Ano Novo em Pixelópolis', 'Fogo de artifício, chapéus e contagem', 'Fogo de artifício na praça todas as noites. Leva um chapéu e um fogo de bengala grátis e conta até à meia-noite!'],
      br: ['Ano-Novo em Pixelópolis', 'Fogos, chapéus de festa e contagem regressiva', 'Fogos sobre a praça toda noite. Pegue um chapéu de festa e uma estrelinha grátis e faça a contagem até a meia-noite!'],
      nl: ['Oud en nieuw in Pixelstad', 'Vuurwerk, feesthoedjes en aftellen', 'Elke avond vuurwerk boven het plein. Haal gratis een feesthoedje en een sterretje en tel af naar middernacht!'],
      nb: ['Nyttårsfest i Pixelbyen', 'Fyrverkeri, partyhatter og nedtelling', 'Fyrverkeri over torget hver kveld. Hent en gratis partyhatt og et stjerneskudd og tell ned til midnatt!'],
      da: ['Nytårsfest i Pixelkøbing', 'Fyrværkeri, festhatte og nedtælling', 'Fyrværkeri over torvet hver aften. Hent en gratis festhat og et stjernekaster og tæl ned til midnat!'],
      id: ['Tahun Baru di Kota Pixel', 'Kembang api, topi pesta, dan hitung mundur', 'Kembang api di atas alun-alun tiap malam. Ambil topi pesta dan kembang api tangan gratis, lalu hitung mundur!'],
      tr: ["Pixelkent'te yılbaşı partisi", 'Havai fişek, parti şapkası ve geri sayım', 'Her akşam meydanda havai fişek. Ücretsiz parti şapkanı ve maytabını al, gece yarısına geri say!'],
      vi: ['Năm mới ở Thành phố Pixel', 'Pháo hoa, mũ tiệc và đếm ngược', 'Pháo hoa trên quảng trường mỗi tối. Nhận mũ tiệc và que pháo bông miễn phí rồi cùng đếm ngược đến nửa đêm!'],
    },
  },
  // 💕 Alla hjärtans dag med djuren (js/core/hjartan.js + js/city/hjartfest.js + js/pets/hjartpynt.js, 10–16 feb) – länken
  // går till Pet mode med rutan för dagens hjärtuppdrag. Gåvan (hjärtgosedjuret) säljs aldrig. Inga prisord i texterna.
  hjartan: {
    ref: 'Alla hjärtans dag med djuren 2027', lank: 'pixelcity://hjartan', badge: 'SPECIAL_EVENT', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'HIGH',
    publish: '2027-01-27T08:00:00Z', start: '2027-02-10T05:00:00Z', slut: '2027-02-16T22:00:00Z',
    text: {
      sv: ['Alla hjärtans dag med djuren', 'Hjärtpynt, hjärtuppdrag och en present', 'Pixelstaden pyntas med hjärtan. Gör ett nytt hjärtuppdrag med djuren varje dag och hämta en present till dem!'],
      en: ["Valentine's with the Pets", 'Heart decorations, daily tasks and a gift', 'Pixel City fills with hearts. Do a new heart task with your pets every day and pick up a gift for them!'],
      es: ['San Valentín con mascotas', 'Corazones, misiones diarias y un regalo', 'Ciudad Píxel se llena de corazones. ¡Haz una misión del corazón con tus mascotas cada día y recoge su regalo!'],
      de: ['Valentinstag mit den Tieren', 'Herzdeko, tägliche Aufgaben und ein Geschenk', 'Pixelstadt ist voller Herzen. Mach jeden Tag eine Herzaufgabe mit deinen Tieren und hol ihr Geschenk ab!'],
      fr: ['La Saint-Valentin des animaux', 'Des cœurs, une mission par jour et un cadeau', 'Pixelville se remplit de cœurs. Fais chaque jour une mission cœur avec tes animaux et récupère leur cadeau !'],
      pl: ['Walentynki ze zwierzakami', 'Serduszka, codzienne zadania i prezent', 'Pikselowo tonie w serduszkach. Codziennie wykonuj sercowe zadanie ze zwierzakami i odbierz dla nich prezent!'],
      it: ['San Valentino con gli animali', 'Cuori, missioni ogni giorno e un regalo', 'Pixelopoli si riempie di cuori. Fai ogni giorno una missione del cuore con i tuoi animali e prendi il regalo!'],
      pt: ['Namorados com os animais', 'Corações, missões diárias e um presente', 'Pixelópolis enche-se de corações. Faz uma missão do coração com os teus animais todos os dias e leva o presente!'],
      br: ['Semana do amor com os pets', 'Corações, missões diárias e um presente', 'Pixelópolis se enche de corações. Faça uma missão do coração com seus pets todo dia e pegue o presente deles!'],
      nl: ['Valentijnsdag met de dieren', 'Hartjes, dagelijkse opdrachten en een cadeau', 'Pixelstad hangt vol hartjes. Doe elke dag een hartjesopdracht met je dieren en haal hun cadeau op!'],
      nb: ['Valentinsdag med dyrene', 'Hjertepynt, daglige oppdrag og en gave', 'Pixelbyen pyntes med hjerter. Gjør et nytt hjerteoppdrag med dyrene hver dag og hent en gave til dem!'],
      da: ['Valentinsdag med dyrene', 'Hjertepynt, daglige opgaver og en gave', 'Pixelkøbing pyntes med hjerter. Lav en ny hjerteopgave med dyrene hver dag og hent en gave til dem!'],
      id: ['Valentine bersama hewan', 'Hiasan hati, misi harian, dan hadiah', 'Kota Pixel penuh hiasan hati. Lakukan misi hati baru bersama hewanmu tiap hari dan ambil hadiah untuk mereka!'],
      tr: ['Hayvanlarla Sevgililer Günü', 'Kalp süsleri, günlük görevler ve bir hediye', 'Pixelkent kalplerle süslendi. Her gün hayvanlarınla yeni bir kalp görevi yap ve onlar için hediyeni al!'],
      vi: ['Lễ Tình nhân cùng thú cưng', 'Trang trí trái tim, nhiệm vụ mỗi ngày và quà', 'Thành phố Pixel ngập tràn trái tim. Mỗi ngày làm một nhiệm vụ trái tim cùng thú cưng và nhận quà cho chúng!'],
    },
  },
  // ⛷️ Sportlovet i Skidbacken (js/skidbacken/sportlov.js, 15 feb–14 mars) – länken går till Skidbacken. Mössan efter tre
  // åk säljs aldrig. Inga prisord i texterna.
  sportlov: {
    ref: 'Sportlovet i Skidbacken 2027', lank: 'pixelcity://sportlov', badge: 'CHALLENGE', purpose: 'APPROPRIATE_FOR_ALL_USERS', priority: 'HIGH',
    publish: '2027-02-01T08:00:00Z', start: '2027-02-15T05:00:00Z', slut: '2027-03-14T22:00:00Z',
    text: {
      sv: ['Sportlov i Skidbacken', 'Pynt, en utmaning och en sportlovsmössa', 'Det är sportlov i Skidbacken! Åk slalom eller pulka tre gånger och få sportlovsmössan till garderoben.'],
      en: ['Winter Break at the Ski Hill', 'Decorations, a challenge and a beanie', "It's winter break at the Ski Hill! Go down by slalom or sled three times and get the winter break beanie."],
      es: ['Vacaciones en la nieve', 'Decoración, un reto y un gorro de invierno', '¡Vacaciones de invierno en la pista de esquí! Baja tres veces en slalom o en trineo y consigue el gorro.'],
      de: ['Winterferien am Skihang', 'Deko, eine Aufgabe und eine Mütze', 'Winterferien am Skihang! Fahr dreimal Slalom oder Schlitten und hol dir die Winterferien-Mütze.'],
      fr: ["Vacances d'hiver au ski", 'Décorations, un défi et un bonnet', "Vacances d'hiver à la piste de ski ! Descends trois fois en slalom ou en luge et obtiens le bonnet."],
      pl: ['Ferie na stoku', 'Dekoracje, wyzwanie i czapka na ferie', 'Ferie na stoku narciarskim! Zjedź trzy razy slalomem albo na sankach i zdobądź czapkę na ferie.'],
      it: ['Settimana bianca', 'Decorazioni, una sfida e un berretto', 'Settimana bianca alla pista da sci! Scendi tre volte in slalom o con lo slittino e ottieni il berretto.'],
      pt: ['Férias na pista de esqui', 'Decorações, um desafio e um gorro', 'Férias de inverno na pista de esqui! Desce três vezes em slalom ou de trenó e recebe o gorro das férias.'],
      br: ['Férias na pista de esqui', 'Decoração, um desafio e uma touca', 'Férias de inverno na pista de esqui! Desça três vezes de slalom ou trenó e receba a touca das férias.'],
      nl: ['Voorjaarsvakantie op de piste', 'Versiering, een uitdaging en een muts', 'Voorjaarsvakantie op de skihelling! Ga drie keer naar beneden met slalom of slee en krijg de vakantiemuts.'],
      nb: ['Vinterferie i skibakken', 'Pynt, en utfordring og en vinterferielue', 'Vinterferie i skibakken! Kjør slalåm eller kjelke ned tre ganger og få vinterferielua til garderoben.'],
      da: ['Vinterferie på skibakken', 'Pynt, en udfordring og en vinterferiehue', 'Vinterferie på skibakken! Kør slalom eller kælk ned tre gange og få vinterferiehuen til klædeskabet.'],
      id: ['Liburan di lereng ski', 'Hiasan, tantangan, dan kupluk musim dingin', 'Liburan musim dingin di lereng ski! Meluncur tiga kali dengan slalom atau kereta luncur dan dapatkan kupluknya.'],
      tr: ['Kayak pistinde sömestr', 'Süsler, bir görev ve bir bere', 'Kayak pistinde sömestr tatili! Slalom ya da kızakla üç kez aşağı kay ve sömestr beresini al.'],
      vi: ['Kỳ nghỉ đông ở dốc tuyết', 'Trang trí, thử thách và mũ len', 'Kỳ nghỉ đông ở dốc tuyết! Trượt xuống ba lần bằng slalom hoặc xe trượt để nhận mũ kỳ nghỉ đông.'],
    },
  },
};
// Carl 2026-12-03: "uppdatera bilden så det är mer julpynt" – en publicerad händelse får inte nya bilder (409), så julen
// läggs upp en gång till med de nya bilderna (event-snap-jul.mjs). Den gamla tas bort när den nya är godkänd.
EVENTS.jul2 = { ...EVENTS.jul, ref: 'Jul i Pixelstaden 2026 (ny bild)', publish: '2026-12-05T08:00:00Z', start: '2026-12-05T08:00:00Z' };
for (const [id, E] of Object.entries(EVENTS)) for (const [l, [n, k, lang]] of Object.entries(E.text)) {
  if ([...n].length > 30 || [...k].length > 50 || [...lang].length > 120) throw new Error(`${id} ${l}: ${[...n].length}/30 ${[...k].length}/50 ${[...lang].length}/120`);
}

const finns = async () => alla(`/v1/apps/${APP}/appEvents?limit=50`);
const [, , cmd, a1, a2] = process.argv;
if (cmd === 'lage') {
  for (const e of await finns()) console.log(e.id, e.attributes.referenceName, e.attributes.eventState, e.attributes.badge);
}
if (cmd === 'skapa') {
  const terr = (await alla('/v1/territories?limit=200')).map((t) => t.id);
  const har = await finns();
  if (a1 && !EVENTS[a1]) throw new Error(`okänd händelse: ${a1}`);
  for (const [id, E] of Object.entries(EVENTS).filter(([id]) => !a1 || id === a1)) {
    let ev = har.find((x) => x.attributes.referenceName === E.ref);
    const attrs = { referenceName: E.ref, deepLink: E.lank, badge: E.badge, primaryLocale: 'en-US', priority: E.priority, purpose: E.purpose, purchaseRequirement: 'NO_COST_ASSOCIATED',
      territorySchedules: [{ territories: terr, publishStart: E.publish, eventStart: E.start, eventEnd: E.slut }] };
    await steg(`händelse ${id}`, async () => {
      if (ev) { await call('PATCH', `/v1/appEvents/${ev.id}`, { data: { type: 'appEvents', id: ev.id, attributes: attrs } }); return `uppdaterad ${ev.id}`; }
      ev = (await call('POST', '/v1/appEvents', { data: { type: 'appEvents', attributes: attrs, relationships: { app: { data: { type: 'apps', id: APP } } } } })).data;
      return `skapad ${ev.id}`;
    });
    if (!ev) continue;
    const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
    for (const [l, [name, shortDescription, longDescription]] of Object.entries(E.text)) {
      const locale = LOC[l], f = lok.find((x) => x.attributes.locale === locale);
      await steg(`  ${id} ${locale}`, async () => {
        if (f) { await call('PATCH', `/v1/appEventLocalizations/${f.id}`, { data: { type: 'appEventLocalizations', id: f.id, attributes: { name, shortDescription, longDescription } } }); return 'uppdaterad'; }
        await call('POST', '/v1/appEventLocalizations', { data: { type: 'appEventLocalizations', attributes: { locale, name, shortDescription, longDescription }, relationships: { appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
        return 'ny';
      });
    }
  }
}
if (cmd === 'bilder') {
  const E = EVENTS[a1], mapp = a2;
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte – kör skapa först');
  const lok = await alla(`/v1/appEvents/${ev.id}/localizations?limit=50`);
  for (const l of lok) {
    for (const [typ, fil] of [['EVENT_CARD', 'kort.jpg'], ['EVENT_DETAILS_PAGE', 'sida.jpg']]) {
      const loc = l.attributes.locale, egen = path.join(mapp, loc, fil), fall = path.join(mapp, fil);
      const f = fs.existsSync(egen) ? egen : fall;
      await steg(`  ${a1} ${loc} ${typ}`, async () => {
        const gamla = await alla(`/v1/appEventLocalizations/${l.id}/appEventScreenshots?limit=10`);
        for (const g of gamla.filter((x) => x.attributes.appEventAssetType === typ)) await call('DELETE', `/v1/appEventScreenshots/${g.id}`);
        const buf = fs.readFileSync(f);
        const res = (await call('POST', '/v1/appEventScreenshots', { data: { type: 'appEventScreenshots', attributes: { fileName: path.basename(f), fileSize: buf.length, appEventAssetType: typ }, relationships: { appEventLocalization: { data: { type: 'appEventLocalizations', id: l.id } } } } })).data;
        for (const op of res.attributes.uploadOperations) {
          const h = Object.fromEntries(op.requestHeaders.map((x) => [x.name, x.value]));
          const r = await fetch(op.url, { method: op.method, headers: h, body: buf.subarray(op.offset, op.offset + op.length) });
          if (!r.ok) throw new Error(`uppladdning ${r.status}`);
        }
        await call('PATCH', `/v1/appEventScreenshots/${res.id}`, { data: { type: 'appEventScreenshots', id: res.id, attributes: { uploaded: true } } });
        return path.relative(mapp, f);
      });
    }
  }
}
if (cmd === 'skicka') {
  const E = EVENTS[a1];
  const ev = (await finns()).find((x) => x.attributes.referenceName === E?.ref);
  if (!ev) throw new Error('händelsen finns inte');
  await steg(`${a1} → App Review`, async () => {
    const sub = await call('POST', '/v1/reviewSubmissions', { data: { type: 'reviewSubmissions', attributes: { platform: 'IOS' }, relationships: { app: { data: { type: 'apps', id: APP } } } } });
    await call('POST', '/v1/reviewSubmissionItems', { data: { type: 'reviewSubmissionItems', relationships: { reviewSubmission: { data: { type: 'reviewSubmissions', id: sub.data.id } }, appEvent: { data: { type: 'appEvents', id: ev.id } } } } });
    await call('PATCH', `/v1/reviewSubmissions/${sub.data.id}`, { data: { type: 'reviewSubmissions', id: sub.data.id, attributes: { submitted: true } } });
    return `inskickad (${sub.data.id})`;
  });
}
