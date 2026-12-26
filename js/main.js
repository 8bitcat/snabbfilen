// Snabbfilen – bootstrap. En canvas (384×216 logiska pixlar, CSS-skalad),
// scener för staden/rummet/jobben, DOM-HUD överst och en vanlig rAF-loop.
import { loadAvatar, openAvatarPicker, avatarPortrait, setAvatarWardrobe, setAvatarSalon } from './core/avatar.js';
import { openModal, closeModal, toast, modalOpen, esc } from './core/ui.js';
import { delaPixelcity } from './core/flerspel.js';   // 📨 tipsa en kompis: Pixelcitys App Store-länk (flerspel8.dela)
import { onInvite } from './net/coop.js';
import { brollopInit } from './net/brollop.js';   // 💒 bröllopet i Söderkyrkan
import { djurDelaInit } from './net/djurdela.js';       // 👫 pet mode: notisen om ett djur ihop öppnar pet mode
import { djuplankInit } from './core/djuplank.js';   // 🔗 pixelcity://dockskap/rymd (App Store-händelserna)
import './core/nyar.js';   // 🎆 nyårsfesten: ?datum=2026-12-31 (testläget) sätts innan något läser datumet
import { dockDelaInit } from './net/dockdela.js';   // 👫 leka ihop i Dockskåpet: inbjudan kommer hit även när scenen inte är laddad
import { VERSION } from './version.js';   // (📊 statistiken i boot)
import { Game, SAVE_KEY, WIN_MONEY, JOBS, JOB_TITLES, levelOf, fmt, clock, REALTIME_RATE, setPetCounter, homeOf, rollOf } from './game.js';
import { openGoals, celebrateGoals } from './core/livsmal.js'; // 🎯 livsmålen
import { petStore } from './pets/sim.js';
import { makeKoket } from './scenes/koket.js';
import { kdKoppla } from './core/kockduell.js';   // 🏆 Kockduellen: tiderna från de andra kommer hit även när köket inte är öppet
import { makeTradgard } from './scenes/tradgard.js';
import { makeShopFordon, rideHud, openRide } from './scenes/shop-fordon.js'; // 🚲 garaget och åka/gå-knappen
import { makeJobbTruck } from './jobs/jobb-truck.js'; // 🚚 eget företag: passet i foodtruckens lucka
import { makeLandet } from './scenes/landet.js'; // 🌾 LANDET öster om förorten
import { makeTassbacken } from './scenes/tassbacken.js'; // 🐾 TASSBACKEN väster om Linnéstaden
import { makeGamlastan } from './scenes/gamlastan.js'; // 🏛️ GAMLA STAN – stadens äldsta kvarter (gamla bussen)
import { makeBibliotek } from './scenes/bibliotek.js'; // 📚 Biblioteket i Gamla stan – läs dig till utbildningspoäng
import { makeDjurparken } from './scenes/djurparken.js'; // 🦁 DJURPARKEN – stadsdel 3 (djurbussen)
import { makeHamnen } from './scenes/hamnen.js'; // ⚓ FISKEHAMNEN – stadsdel 4 (hamnbussen)
import { makeStuga } from './scenes/stuga.js'; // 🏡 Röda stugan på Solön – sommarstugan man hyr för natten
import { makeArenan } from './scenes/arenan.js'; // 🏟️ ARENAN – stadsdel 5 (arenabussen)
import { makeSkidbacken } from './scenes/skidbacken.js'; // ⛷️ SKIDBACKEN – stadsdel 6 (skidbussen)
import { makeTomtelandet } from './scenes/tomtelandet.js'; // 🎅 TOMTELANDET – tomtebussen under jultiden (Carl 2026-12-02)
import { makeVattenlandet } from './scenes/vattenlandet.js'; // 🌊 VATTENLANDET – stadsdel 7 (vattenbussen)
import { makeMatchdag } from './scenes/matchdag.js'; // ⚽ MATCHDAGEN på Pixel Arena (Arenan steg 2)
import { galleriaVag } from './kopcentrum/regler.js'; // 🏬 Pixelgallerian: butikernas väg tillbaka till gången
import { makeMuseum } from './scenes/museum.js'; // 🏛️ MUSEET i Gamla stan
import { makeSimhall } from './scenes/simhall.js'; // 🏊 SIMHALLEN på Arenatorget (Arenan steg 3)
import { makeStrand } from './scenes/strand.js'; // 🏖️ PIXELSTRANDEN – stadens strand (kajens västra ände i Linnéstaden + strandbussen)
import { makeSolon } from './scenes/solon.js'; // ⛴️ SOLÖN – badön (färjan från bryggan vid Sjöboden)
import { makePixelberg } from './scenes/pixelberg.js'; // 🎡 PIXELBERG – tivolit på berget (bergbussen)
import { makeUtstallning } from './scenes/utstallning.js'; // 🏆 utställningshallen i Tassbacken
import { makeKaninhopp } from './scenes/kaninhopp.js'; // 🐇 kaninhoppningen i utställningshallen
import { makeShopKattcafe } from './scenes/shop-kattcafe.js'; // ☕ Kattcafé Kurr i Tassbacken
import { makeShopDjurhem } from './scenes/shop-djurhem.js'; // 🏡 djurhemmet Tassarnas hem
import { makeShopDjurklinik } from './scenes/shop-djurklinik.js'; // 🩺 djurkliniken i Tassbacken
import { makeAgility } from './scenes/agility.js'; // 🐕 agilitybanan i hundparken
import { makeShopTrimmare } from './scenes/shop-trimmare.js'; // ✂️ djurtrimmaren Klipp & Klo i Tassbacken
import { makeHopp } from './scenes/hopp.js'; // 🏇 hinderbanan på ridbanan
import { hemMusikTick, stopHemMusik } from './core/hemmusik.js';
import { festTick, openFest, festInvites } from './core/fest.js'; // 🎉 fest hemma
import { samboInit, inviteSambo, splitSambo, samboPartnerOnline } from './net/sambo.js'; // 🏠 bo ihop
import { makeCity } from './scenes/city.js';
import { makeApartment } from './scenes/apartment.js'; // hemmet: den löpande lägenheten (rummen i rad, room.js per rum)
import { makeShopMobler } from './scenes/shop-mobler.js';
import { makeShopIkea } from './scenes/shop-ikea.js';
import { makeShopMat } from './scenes/shop-mat.js';
import { makeShopBostad } from './scenes/shop-bostad.js';
import { makeShopKafe } from './scenes/shop-kafe.js';
import { makeShopKlader } from './scenes/shop-klader.js';
// garderobens butiker i downtown: statiskt importerade (inte i bakgrunden som de andra dörrscenerna)
// – då finns de direkt vid start, även för A.go('skor') i testerna och dörren första sekunden
import { makeShopSkor } from './scenes/shop-skor.js';
import { makeShopAccessoarer } from './scenes/shop-accessoarer.js';
import { makeShopFrisor } from './scenes/shop-frisor.js';
import { makeShopGym } from './scenes/shop-gym.js';   // 💪 PIXEL GYM i förorten (v0.138)
import { makeJobbFlyg } from './jobs/jobb-flyg.js';
import { makeJobbFrukt } from './jobs/jobb-frukt.js';
import { makeJobbBurgare } from './jobs/jobb-burgare.js';
import { makeJobbPizzeria } from './jobs/jobb-pizzeria.js';
import { makeJobbPosten } from './jobs/jobb-posten.js';
import { makeJobbBensin } from './jobs/jobb-bensin.js';
import { makeJobbVerkstad } from './jobs/jobb-verkstad.js';
import { makeJobbTvatt } from './jobs/jobb-tvatt.js';
import { makeJobbKafe } from './jobs/jobb-kafe.js';
import { makeJobbVard } from './jobs/jobb-vard.js';
import { makeShopBurgarbar } from './scenes/shop-burgarbar.js';
import { makeJobbKok } from './jobs/jobb-kok.js';
import { makeShopTerminal } from './scenes/shop-terminal.js';
import { makeJobbIncheck } from './jobs/jobb-incheck.js';
import { makeShopLeksaker } from './scenes/shop-leksaker.js';
import { makeShopDjur } from './scenes/shop-djur.js';
import { makeShopNarbutik } from './scenes/shop-narbutik.js';
import { startJobFlow, startShiftNow, inviteToShift, COOP_JOBS } from './jobs/shift.js';
import { openFoodShop } from './shops/matbutik.js';
import { openHousing } from './shops/bostad.js';
import { startNotiser, setExtraNotiser, planera } from './core/notiser.js';
import { startGc } from './core/gc.js';   // 🏆 Game Center i appen: prestationer och topplistor
import { startKop, djurKo, openButik, butikFinns } from './core/kop.js';   // 🛍️ Butiken i appen: köp som godkänns senare + bostäderna från Apple-kontot
import { petmodeOppnad } from './core/matning.js';   // 📊 petmode_oppnad med varifrån (apprapporten p1)
import { startAction, actionFor } from './core/drakt.js'; // 🎭 dräkternas rörelser
import { startWorld, worldTick, worldInfo, playersList, visitPlayer, sendEmote, sendSay, worldFolksHere, playerName } from './net/world.js';
import { block, unblock, blockedList, openAnmal, SUPPORT } from './net/skydd.js';
import { openMenu, mountMenuButton, isMenuOpen, shouldShowMenuAtBoot, close as closeMenu, nyttSpel } from './core/menu.js';
import { skaVisaStartval, openStartval } from './core/startval.js'; // 🏠🐾 första rutan: eget liv eller husdjur (apprapporten s1)
import { drawPixHud, isPixHud, apply as applyHud, stripHeight, layoutStrip } from './core/hud-pix.js';
import { visadePengar, studsRakning } from './core/planbok.js'; // 💰 plånboken rullar och studsar (apprapporten a5)
import { guideTick, startGuide, resumeGuide, offerGuide, guideOn } from './core/startguide.js'; // 🧭 första dagen: listan + Doris + handen
import { kbkPushInne, kbkPushRegistrera, allaPushRegistrera } from './net/kbkpush.js'; // ⚽ KBK: pushnotis till laget när man hoppar in
import { relationText } from './core/relation.js'; // 💕 ihop / 💍 gift syns i 👥 Kompisar (Carl 2026-12-21)
import { vanFraga, vanAppInit, openSpelarkort, openNaraLista } from './core/vannerapp.js'; // 💛 vänner: förfrågan, appen i mobilen, spelarkortet (Carl 2026-10-12/14)
import { selfPos } from './scenes/walkable.js';   // 👥 var den egna figuren står – kompisknappen vid emote-raden
import { ikonURL } from './core/pixikon.js';
import { arVan } from './net/vanner.js';
import { vanPushStart } from './net/vanpush.js'; // 💛 pushnotis till vännernas telefoner när man hoppar in
import { startJulkalender } from './core/julkalender.js'; // 🎄 julkalendern (Carl 2026-12-01)
import { startPresenter } from './core/presenter.js'; // 🎁 en present om dagen + morgonnotiserna (Carl 2026-10-12)
import { visningUppdatera } from './core/visning.js'; // 🖼️ visningsmöblerna (Carl 2026-10-12)
import { mountTidning } from './core/tidning.js'; // 📰 Pixelposten – stadens egen tidning (Carl 2026-12-19)
import { mountMobilen } from './core/mobilen.js'; // 📱 knapparna samlade i figurens mobil
import { musicTick } from './core/music.js';
import { recTick } from './core/rec.js';
import { openWeek } from './core/week.js';
import { mountChat, isChatOpen } from './core/chat.js';
import { initVoiceUI } from './net/voice-ui.js';
import { play, unlockAudio, toggleMute, isMuted } from './core/sound.js';
import { kopplaFolkplats } from './core/folkplats.js';   // 📍 invånarna på sina arbetsplatser och favoritställen
import { CITY, buildingById } from './city/map.js';
import { openCityMap } from './city/citymap.js'; // 🗺️ kartan och 🚕 taxin
import { $t } from './core/i18n.js';

const $ = (s) => document.querySelector(s);
const cv = $('#scene'), ctx = cv.getContext('2d');

// Appkontexten som alla scener får: tillstånd + navigering.
// 🎬 apprapporten 17 dec (Carls val 18): rummet, staden och husen bytte på en bildruta. Nu tonar den nya scenen fram ur
// mörkret på 0,26 s (stadens dörrar har redan sin egen toning ut – tillsammans blir det en mjuk dörr). Testrobotarna
// (utan ?toning) och «minska rörelse» får inget lager.
let toningEl = null;
function toning() {
  try {
    if (navigator.webdriver && !new URLSearchParams(location.search).has('toning')) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!toningEl) { toningEl = document.createElement('div'); toningEl.id = 'toning'; toningEl.setAttribute('aria-hidden', 'true'); document.body.append(toningEl); }
    toningEl.classList.remove('kor'); void toningEl.offsetWidth; toningEl.classList.add('kor');
  } catch { /* ok */ }
}
const A = {
  W: 384, H: 216, pxs: 2, // spelets logiska rymd; pxs = device-pixlar per spelpixel (sätts i fit)
  roomSub: 0,             // vilket delrum i bostaden man är i
  game: null, avatar: null,
  scene: null, sceneName: '',
  go(name, opts) {
    name = galleriaVag(A, name);   // 🏬 ut ur en butik man gick in i från Pixelgallerian → tillbaka till gången
    if (A.sceneName && A.sceneName !== name) toning();   // 🎬 kort toning mellan scenerna (apprapporten 17 dec, val 18)
    A.scene?.exit?.();
    A.scene = null; // gamla scenens viewMax får inte läcka in i nästa scens bygge
    A.sceneName = name;
    applySceneView(); // scenens vy (bred eller 384×216) innan den byggs
    A.scene = SCENES[name](A, opts);
    kopplaFolkplats(A);   // 📍 tryck på en invånare som står på sitt ställe
    fit(); // canvasgeometrin kan bero på scenens contentBox (fyll/ram/bred)
    A.scene.enter?.();
  },
  openFoodShop: () => A.go('mat'), // stormarknaden man går runt i (js/scenes/shop-mat.js)
  openHousing: (opts) => openHousing(A, opts),
  openFriends: () => openWorldDialog(),
  startJob: (jobId) => startJobFlow(A, jobId, ENGINES[jobId]),
  // världen (även för tools/smoke.mjs)
  visitTarget: null,
  worldInfo,
  playersList,
  visitPlayer: (id) => visitPlayer(A, id),
  // 💛 Vänner-appen (js/core/vannerapp.js): var spelaren är, gå dit och åk hem till – samma som i 👥-rutan
  placeOf: (p) => placeOf(p, worldInfo()),
  followTo: (id) => { if (leaveBlocked()) return; closeModal(); A.followPlayer = id; if (A.sceneName !== 'city') { A.visitTarget = null; A.go('city'); } },
  visitTo: (id) => { if (leaveBlocked()) return; closeModal(); visitPlayer(A, id); },
  sendEmote: (e) => sendEmote(A, e),
  sendSay: (text) => sendSay(A, text),
  worldFolksHere: () => worldFolksHere(A),
};

const SCENES = {
  city: (a, o) => makeCity(a, o),
  room: (a, o) => makeApartment(a, o),
  visit: (a) => makeApartment(a, { visit: true }),
  koket: (a) => makeKoket(a), // 🍳 matlagningen hemma (spisen → recept → steg för steg)
  tradgard: (a) => makeTradgard(a), // 🌱 trädgården bakom bostaden (dörren hemma)
  fordon: (a) => makeShopFordon(a), // 🚲 GARAGET i förorten: cyklar, elsparkcyklar och mopeder
  jobbtruck: (a, o) => makeJobbTruck(a, o || {}), // 🚚 foodtrucken: i luckan (js/core/foretag.js)
  landet: (a) => makeLandet(a), // 🌾 landet: kossor, får, traktorn, gården och stallet
  tassbacken: (a) => makeTassbacken(a), // 🐾 Tassbacken: djurens stadsdel
  strand: (a) => makeStrand(a), // 🏖️ Pixelstranden: bada, trampolinen, sandslottet, volleybollen, snäckorna
  solon: (a) => makeSolon(a), // ⛴️ Solön: strand, bad, glass och fyren
  pixelberg: (a) => makePixelberg(a), // 🎡 Pixelberg: tivolit
  gamlastan: (a) => makeGamlastan(a), // 🏛️ Gamla stan: kullersten, brunnen, kvällsmarknaden
  bibliotek: (a) => makeBibliotek(a), // 📚 Biblioteket i Gamla stan: böcker som ger utbildningspoäng
  djurparken: (a) => makeDjurparken(a), // 🦁 Djurparken: inhägnaderna, klappzoo, ponnyridningen, kioskerna
  hamnen: (a) => makeHamnen(a), // ⚓ Fiskehamnen: fiskmarknaden, båtaffären, piren, färjan till Solön
  stuga: (a) => makeStuga(a), // 🏡 Röda stugan på Solön: sov över, kaminen, kaffet, verandan
  arenan: (a) => makeArenan(a), // 🏟️ Arenan: Arenatorget, skridskobanan, KBK-planen med straffar
  skidbacken: (a) => makeSkidbacken(a), // ⛷️ Skidbacken: liften, slalom, pulka, värmestugan
  tomtelandet: (a) => makeTomtelandet(a), // 🎅 Tomtelandet: verkstaden, bageriet, renarna, tomten
  vattenlandet: (a) => makeVattenlandet(a), // 🌊 Vattenlandet: kanorna, vågpoolen, soldäcket, badvakten
  matchdag: (a) => makeMatchdag(a), // ⚽ Matchdagen: på läktaren med klacken, heja fram KBK
  museum: (a) => makeMuseum(a), // 🏛️ Museet: Pixelstadens historia, museiquizet
  simhall: (a) => makeSimhall(a), // 🏊 Simhallen: bassängen, rutschkanan, bubbelpoolen, bastun
  utstallning: (a, o) => makeUtstallning(a, o || {}), // 🏆 katt-/hundutställning och kaninhoppning
  kaninhopp: (a, o) => makeKaninhopp(a, o || {}), // 🐇 hinderloppet (petId + onDone från utstallning.js)
  kattcafe: (a) => makeShopKattcafe(a), // ☕ fika bland katterna
  djurhem: (a) => makeShopDjurhem(a), // 🏡 adoptera, hjälp till, insamlingsbössan
  djurklinik: (a) => makeShopDjurklinik(a), // 🩺 veterinären Vera
  agility: (a, o) => makeAgility(a, o || {}), // 🐕 agilitycupen (petId + onDone från tassbacken.js)
  trimmaren: (a) => makeShopTrimmare(a), // ✂️ djurtrimmaren (frisyrer åt djuren)
  hopp: (a, o) => makeHopp(a, o || {}), // 🏇 hinderbanan (klass + onDone från landet.js)
  mobler: (a, o) => makeShopIkea(a, o),
  mat: (a, o) => makeShopMat(a, o),
  bostad: (a, o) => makeShopBostad(a, o),
  kafe: (a, o) => makeShopKafe(a, o),
  moblerGammal: (a, o) => makeShopMobler(a, o),
  klader: (a, o) => makeShopKlader(a, o), // plan 1 mode, plan 2 sport & fotboll
  skor: (a, o) => makeShopSkor(a, o), // 👟 SKOBUTIKEN i downtown
  accessoarer: (a, o) => makeShopAccessoarer(a, o), // 👜 ACCESSOARER i downtown
  frisor: (a, o) => makeShopFrisor(a, o), // 💈 FRISÖR i downtown
  gym: (a) => makeShopGym(a), // 💪 PIXEL GYM i förorten: hantlar, boxsäck, dansgolv och gruppass
  jobbflyg: (a, o) => makeJobbFlyg(a, o),
  jobbfrukt: (a, o) => makeJobbFrukt(a, o),
  jobbburgare: (a, o) => makeJobbBurgare(a, o),
  jobbpizzeria: (a, o) => makeJobbPizzeria(a, o),
  jobbposten: (a, o) => makeJobbPosten(a, o),
  jobbbensin: (a, o) => makeJobbBensin(a, o),
  jobbverkstad: (a, o) => makeJobbVerkstad(a, o),
  jobbtvatt: (a, o) => makeJobbTvatt(a, o),
  jobbkafe: (a, o) => makeJobbKafe(a, o),
  jobbvard: (a, o) => makeJobbVard(a, o), // Vårdcentralens reception (js/jobs/jobb-vard.js)
  burgarbar: (a, o) => makeShopBurgarbar(a, o),
  jobbkok: (a, o) => makeJobbKok(a, o),
  terminal: (a, o) => makeShopTerminal(a, o),
  jobbincheck: (a, o) => makeJobbIncheck(a, o),
  leksaker: (a, o) => makeShopLeksaker(a, o), // Leksakslådan
  djur: (a, o) => makeShopDjur(a, o),
  narbutik: (a, o) => makeShopNarbutik(a, o), // förortens närbutik 24/7
};
const ENGINES = { flygplats: 'jobbflyg', frukt: 'jobbfrukt', burgare: 'jobbburgare', pizzeria: 'jobbpizzeria', posten: 'jobbposten', bensinmack: 'jobbbensin', bilverkstad: 'jobbverkstad', tvatteri: 'jobbtvatt', kafe: 'jobbkafe', kok: 'jobbkok', incheckning: 'jobbincheck' };

// Ställena som staden leder in i (map.js enter → city.js SCENE_DOORS): downtowns butiker, bion,
// kebaben, pantbanken, Pixelhögskolan och de utbildade jobben. De laddas i bakgrunden, var för
// sig och tåligt (spelet startar utan att vänta på dem): saknas en modul eller kraschar den vid
// laddningen visar dörren i staden husets soon-text i stället (A.hasScene). Går man in innan
// modulen hunnit laddas visas en tom ruta tills den är klar. Listan fylls på i takt med att
// scenerna släpps; en scen som redan finns i SCENES (statisk import) lämnas orörd.
const DOOR_SCENES = [
  ['bank', './scenes/shop-bank.js', 'makeShopBank'],
  ['elektronik', './scenes/shop-elektronik.js', 'makeShopElektronik'],
  ['bio', './scenes/shop-bio.js', 'makeShopBio'],
  ['kebab', './scenes/shop-kebab.js', 'makeShopKebab'],
  ['pantbank', './scenes/shop-pantbank.js', 'makePantbank'],
  ['universitet', './scenes/shop-universitet.js', 'makeShopUniversitet'],
  ['maskerad', './scenes/shop-maskerad.js', 'makeShopMaskerad'],
  ['disco', './scenes/disco.js', 'makeDisco'],
  ['klubb', './scenes/klubb.js', 'makeKlubb'],   // 🪩 NEONKLUBBEN på Kajgatan (Carl 2026-12-19)
  ['stund', './scenes/stund.js', 'makeStund'],   // 💛 en stund ihop med en invånare (js/core/folkapp.js gorIhop)
  ['hotell', './scenes/hotell.js', 'makeHotell'],   // 🏨 PIXEL HOTELL i downtown (Nanis önskan 2026-12-22)
  ['kopcentrum', './scenes/kopcentrum.js', 'makeKopcentrum'],   // 🏬 PIXELGALLERIAN (spelarönskemål 2026-12-22)
  ['kyrka', './scenes/kyrka.js', 'makeKyrka'],   // ⛪ SÖDERKYRKAN och bröllopet (Carl 2026-12-21)
  ['sjoboden', './scenes/shop-sjoboden.js', 'makeShopSjoboden'],
  ['bling', './scenes/shop-bling.js', 'makeShopBling'],   // 💎 BLING BLING (Carl 2026-10-11, från Pixelskolan)
  ['jobbdatorbygge', './jobs/jobb-datorbygge.js', 'makeJobbDatorbygge'],
  ['jobbfinans', './jobs/jobb-finans.js', 'makeJobbFinans'],
  ['jobbteater', './jobs/jobb-teater.js', 'makeJobbTeater'],   // 🎭 Teatern i Gamla stan (v5)
  ['jobbdjur', './jobs/jobb-djur.js', 'makeJobbDjur'],   // 🦁 Foderköket i Djurparken
  ['jobbgras', './jobs/jobb-gras.js', 'makeJobbGras'],   // 🌿 Gräsklippning hos Vivi i Villaområdet
  ['jobbfisk', './jobs/jobb-fisk.js', 'makeJobbFisk'],   // 🐟 Fiskmarknaden i Fiskehamnen
  ['jobbbadvakt', './jobs/jobb-badvakt.js', 'makeJobbBadvakt'],   // 🛟 Badvakten i Vattenlandet
  ['jobblemonad', './jobs/jobb-lemonad.js', 'makeJobbLemonad'],   // 🍋 Lemonadståndet i Villaområdet
  ['jobbloppis', './jobs/jobb-loppis.js', 'makeJobbLoppis'],   // 🧸 Garageloppisen i Villaområdet
  ['jobblift', './jobs/jobb-lift.js', 'makeJobbLift'],   // 🚡 Liftvärden i Skidbacken
  ['jobbtomte', './jobs/jobb-tomte.js', 'makeJobbTomte'],   // 🎁 Tomtenissen i Tomtens verkstad
  ['jobbpolis', './jobs/jobb-polis.js', 'makeJobbPolis'],   // 👮 Polisen på Kajgatan (spelarönskemål 18 dec)
  ['jobblakare', './jobs/jobb-lakare.js', 'makeJobbLakare'],   // 🩺 Doktorn på Kajgatan (spelarönskemål 22 dec)
  ['jobblarare', './jobs/jobb-larare.js', 'makeJobbLarare'],   // 🍎 Läraren på Pixelskolan (Nanis önskan 22 dec)
  ['dockskap', './scenes/dockskap.js', 'makeDockskap'],   // 🧸 Dockskåpet: lekläget från huvudmenyn (A.openDockskap)
  ['petmode', './scenes/petmode.js', 'makePetmode'],      // 🐾 Pet mode: hemma hos djuren, från huvudmenyn (A.openPetmode)
  ['petaffar', './scenes/petaffar.js', 'makePetaffar'],   // 🏬 Pet mode: djuraffären
];
const DOOR_STATE = {};   // namn → 'laddar' | 'klar' | 'fel'
for (const [n, file, fn] of DOOR_SCENES) {
  if (SCENES[n]) continue;
  let make = null;
  DOOR_STATE[n] = 'laddar';
  import(file).then((m) => {
    if (typeof m[fn] !== 'function') throw new Error(`${fn} saknas i ${file}`);
    make = m[fn]; DOOR_STATE[n] = 'klar';
  }).catch((e) => { DOOR_STATE[n] = 'fel'; console.error(`scenen ${n} kunde inte laddas:`, e); });
  // modulen klar → scenen; annars en tom väntescen som byter till den riktiga när den laddats
  SCENES[n] = (a, o) => (make ? make(a, o) : {
    t: 0,
    dockskap: n === 'dockskap' || n === 'petmode' || n === 'petaffar',   // (spelklockan står still redan medan Dockskåpet eller pet mode laddas)
    update(dt) {
      this.t += dt;
      if (make) a.go(n, o);
      else if (DOOR_STATE[n] === 'fel' || this.t > 20) { a.go('city'); toast($t('🚪 Det gick inte att komma in just nu – försök igen om en stund.'), 'bad'); }
    },
    draw() { /* bakgrunden (loopen fyller rutan) tills scenen är laddad */ },
  });
}
for (const [id, sc] of [['datorbygge', 'jobbdatorbygge'], ['finans', 'jobbfinans'], ['teater', 'jobbteater'], ['djurskotare', 'jobbdjur'], ['gras', 'jobbgras'], ['fiskhandel', 'jobbfisk'], ['badvakt', 'jobbbadvakt'], ['lemonad', 'jobblemonad'], ['loppis', 'jobbloppis'], ['liftvard', 'jobblift'], ['tomtenisse', 'jobbtomte'], ['polis', 'jobbpolis'], ['lakare', 'jobblakare']]) if (!ENGINES[id] && SCENES[sc]) ENGINES[id] = sc;
Object.assign(A, {
  hasScene: (n) => typeof SCENES[n] === 'function' && DOOR_STATE[n] !== 'fel',
  jobReady: (id) => !!JOBS[id] && A.hasScene(ENGINES[id]), // jobbet finns OCH har en jobbscen
});

ENGINES.larare = 'jobblarare';   // 🍎 Pixelskolan (egen rad av samma skäl som vården nedan)
// Vårdcentralens reception (egen rad, eftersom ENGINES-raden ovan ändras av flera samtidigt)
ENGINES.vard = 'jobbvard';

// ---------- skala canvasen till fönstret ----------
// MOBILFYLLNING: spelet fyller HELA ytan under HUD-raden på alla enheter, med
// exakt samma pixelkorn som förut (heltal device-pixlar per spelpixel). I
// stället för svarta kanter växer den logiska vyn (A.W×A.H) med skärmen:
// breda scener (staden) visar mer värld åt alla håll, fasta scener (rum,
// butiker, jobb) ritas centrerade i sin 384×216-ruta med en mörk pixelram
// runt om – allt målas på canvasen, inga döda ytor. Testrobotar får exakt
// gamla 384×216-beteendet med marginaler, om de inte skickar ?mobfill=1.
const DESIGN_W = 384, DESIGN_H = 216;
const WIDE = {
  city: { get w() { return CITY.W; }, get h() { return CITY.H; } },
  mat: { w: 768, h: 400 }, // stormarknadens värld
  kafe: { w: 640, h: 216 }, // kaféets värld (fast höjd – resten fylls av zoomen)
  burgarbar: { w: 640, h: 216 }, // dinern man går in i
};
const fillMode = () => !A.attract && (!navigator.webdriver || new URLSearchParams(location.search).has('mobfill'));
// Zoomvalet för fasta scener: 'fyll' täcker skärmen (jämn förstoring, pixelated),
// 'ram' visar hela bilden i heltalsskala med pixelram. Pekskärm får fyll som standard.
// Mobilen i datorns upplösning (Carl 2026-09-29/30: "får vi samma upplösning som på datorn?"):
// en telefon i liggande läge (html.desk-mobil, se index.html) får VID som på datorn – samma
// pixelstorlek och lika mycket av staden. Den som stod på NÄRA sedan förr flyttas till VID en
// gång; därefter gäller ens eget val med 🔍 igen.
const deskMobil = () => document.documentElement.classList.contains('desk-mobil');
try {
  if (deskMobil() && !localStorage.getItem('snabbfilen_zoom_dator')) {
    if (localStorage.getItem('snabbfilen_zoom') === 'nara') localStorage.setItem('snabbfilen_zoom', 'vid');
    localStorage.setItem('snabbfilen_zoom_dator', '1');
  }
} catch { /* ok */ }
const zoomMode = () => {
  let z = null;
  try { z = localStorage.getItem('snabbfilen_zoom'); } catch { /* ok */ }
  if (z === 'ram' || z === 'vid' || z === 'nara') return z;
  // Standard: datorn och telefonen i liggande läge VID (ser lika mycket värld, samma pixelstorlek);
  // en liten pekskärm i stående läge NÄRA (stora pixlar). 🔍-knappen växlar nära → vid → ram.
  const liten = Math.min(window.screen.width, window.screen.height) < 700;
  return matchMedia('(pointer: coarse)').matches && liten && !deskMobil() ? 'nara' : 'vid';
};
A.zoomMode = zoomMode; // (spelmenyns zoomrad visar läget)
A.view = { w: DESIGN_W, h: DESIGN_H, boxX: 0, boxY: 0, boxed: false, safe: { x0: 0, y0: 0, x1: DESIGN_W, y1: DESIGN_H } };
// Telefonen i liggande läge: EN skala i alla scener (Carl 2026-09-30: "utgå från Burgarbaren, gör
// en lite större än där och ha samma storlek i staden och inomhus"). Skalan (hela skärmpixlar per
// spelpixel) räknas på telefonens FYSISKA skärmhöjd – ~PHONE_VIEW_H spelpixlar på hela höjden – så
// att figuren inte byter storlek när Safaris adressfält visas/göms (iPhone 13 mini: 5, ~20 % större
// än i Burgarbaren förr). 🔍: NÄRA = en pixel större skala, RAM = en mindre. Staden visar precis
// skärmen; lokaler som är större beskärs (mest upptill), mindre får mörka kanter – inget förstoras.
const PHONE_VIEW_H = 200;
const phoneBaseScale = () => {
  const phys = Math.min(window.screen.width, window.screen.height) * (window.__baseDpr || window.devicePixelRatio || 1);
  return Math.round(phys / (PHONE_VIEW_H + stripHeight(A)));
};
const phoneScale = () => fillMode() && deskMobil();
function applySceneView() {
  const v = A.view;
  if (phoneScale()) {
    const cap = WIDE[A.sceneName] || (A.scene && A.scene.viewMax) || null;
    A.W = cap ? Math.max(Math.min(DESIGN_W, v.w), Math.min(v.w, cap.w)) : DESIGN_W;
    A.H = A.sceneName === 'city' ? v.h : cap ? Math.max(DESIGN_H, Math.min(v.h, cap.h)) : DESIGN_H;
    v.boxX = Math.max(0, (v.w - A.W) >> 1);
    v.boxY = Math.max(0, (v.h - A.H) >> 1);
    v.boxed = A.W !== v.w || A.H !== v.h;
    return;
  }
  const cap = fillMode() && zoomMode() !== 'nara' ? (WIDE[A.sceneName] || (A.scene && A.scene.viewMax) || null) : null; // NÄRA = klassiska vyn överallt; scenen kan ange viewMax
  A.W = Math.max(DESIGN_W, Math.min(v.w, cap ? cap.w : DESIGN_W));
  A.H = Math.max(DESIGN_H, Math.min(v.h, cap ? cap.h : DESIGN_H));
  v.boxX = Math.max(0, (v.w - A.W) >> 1);
  v.boxY = Math.max(0, (v.h - A.H) >> 1);
  v.boxed = v.boxX > 0 || v.boxY > 0;
}
function fit() {
  const dpr = window.devicePixelRatio || 1;
  const box = $('#app').getBoundingClientRect();
  // innehållsrutan: utan padding (Möblera-panelen reserverar plats till höger med padding-right)
  const cs = getComputedStyle($('#app')), pad = (k) => parseFloat(cs[k]) || 0;
  const w = Math.max(64, box.width - pad('paddingLeft') - pad('paddingRight')), h = Math.max(64, box.height - pad('paddingTop') - pad('paddingBottom'));
  const v = A.view;
  if (A.attract || !fillMode()) {
    // huvudmenyn: staden täcker fönstret (kanterna klipps) · testrobotar: gamla läget
    A.W = DESIGN_W; A.H = DESIGN_H;
    v.w = DESIGN_W; v.h = DESIGN_H; v.boxX = 0; v.boxY = 0; v.boxed = false;
    // (fyll-lägets placering får inte följa med hit – då hamnade staden snett bakom huvudmenyn i
    // appen, med ett svart band på ena sidan; utan den centrerar #app bilden över hela skärmen)
    cv.style.position = ''; cv.style.left = ''; cv.style.top = '';
    const s = Math.max(2, A.attract ? Math.ceil(Math.max(w * dpr / A.W, h * dpr / A.H)) : Math.floor(Math.min(w * dpr / A.W, h * dpr / (A.H + stripHeight(A)))));
    A.pxs = s;
    cv.width = A.W * s;
    cv.height = A.H * s;
    cv.style.width = (A.W * s / dpr) + 'px';
    cv.style.height = (A.H * s / dpr) + 'px';
    layoutStrip(A, dpr);
    return;
  }
  const strip = stripHeight(A);
  const phone = phoneScale();
  const zoomStep = { nara: 1, vid: 0, ram: -1 }[zoomMode()] || 0;
  const s = phone
    ? Math.max(2, phoneBaseScale() + zoomStep)
    : Math.max(2, Math.floor(Math.min(w * dpr / DESIGN_W, h * dpr / (DESIGN_H + strip))));
  A.pxs = s;
  v.w = phone ? Math.floor(w * dpr / s) : Math.max(DESIGN_W, Math.floor(w * dpr / s));
  v.h = phone ? Math.floor(h * dpr / s) - strip : Math.max(DESIGN_H, Math.floor(h * dpr / s) - strip);
  applySceneView();
  const stripCss = strip ? strip * s / dpr : 0;
  const sEl = document.getElementById('hudpix');
  if (v.boxed && (phone || zoomMode() !== 'ram')) {
    // FYLL SKÄRMEN: canvasen är bara spelbilden (384×216 i heltalsskala) och
    // förstoras sedan jämnt tills ytan är täckt. Blir beskärningen orimlig
    // (stående läge) fylls bara bredden. Mätarremsan ligger kvar överst.
    // Scenen kan ange sin verkliga innehållsruta (t.ex. lokalens bredd i rummet):
    // då beskärs canvasen till den och DEN fyller skärmen – ingen död yta i bild.
    const cb = (A.scene && A.scene.contentBox) || null;
    const E = !cb && phone && kantJobb() ? Math.max(0, (v.w - A.W) >> 1) : 0;   // 📱 jobben fyller skärmen (val 11, se ritaKanter)
    const cbx = cb ? cb.x | 0 : -E, cby = cb ? cb.y | 0 : 0;
    const cbw = cb ? Math.max(64, Math.min(A.W, cb.w | 0)) : A.W + 2 * E;
    const cbh = cb ? Math.max(64, Math.min(A.H, cb.h | 0)) : A.H;
    v.boxX = -cbx; v.boxY = -cby; v.boxed = false; // vyn (v.w/v.h) lämnas orörd
    if (cv.width !== cbw * s) cv.width = cbw * s;
    if (cv.height !== cbh * s) cv.height = cbh * s;
    const bw = cbw * s / dpr, bh = cbh * s / dpr, ah = Math.max(1, h - stripCss);
    const kC = Math.min(w / bw, ah / bh), kV = Math.max(w / bw, ah / bh);
    // täck ytan; bara vid orimlig beskärning (stående) fylls ena leden · telefonen: samma skala
    // överallt (k = 1) – lokalen beskärs eller får mörka kanter i stället för att förstoras
    const k = phone ? 1 : kV <= kC * 1.6 ? kV : kC;
    const cw = bw * k, ch = bh * k;
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    cv.style.position = 'absolute';
    cv.style.left = ((w - cw) / 2) + 'px';
    // den SYNLIGA rutan i spelpixlar – skyltar och HUD i scenerna klämmer sig innanför
    // (höjdledet sätts av followCrop, som också flyttar bilden i höjdled)
    const cropL = Math.max(0, (cw - w) / 2);
    v.safe = { x0: Math.ceil(cropL / cw * A.W), x1: A.W - Math.ceil(cropL / cw * A.W), y0: 0, y1: A.H };
    v.crop = { ch, ah, stripCss, rows: cbh, oy: cby, f: null, scene: null, top: '' };
    followCrop(0);
    if (sEl) { sEl.style.position = 'absolute'; sEl.style.left = '0'; sEl.style.top = '0'; }
    layoutStrip(A, dpr, Math.max(DESIGN_W, Math.ceil(w * dpr / s)), w);
    return;
  }
  cv.style.position = ''; cv.style.left = ''; cv.style.top = '';
  if (sEl) { sEl.style.position = ''; sEl.style.left = ''; sEl.style.top = ''; }
  v.safe = { x0: 0, y0: 0, x1: A.W, y1: A.H }; // hela rutan syns i ram/vid-lägena
  v.crop = null;
  if (cv.width !== v.w * s) cv.width = v.w * s;
  if (cv.height !== v.h * s) cv.height = v.h * s;
  // de sista device-pixlarna (mindre än en spelpixel) fylls med en omärkbar sträckning
  cv.style.width = w + 'px';
  cv.style.height = Math.max(1, h - stripCss) + 'px';
  layoutStrip(A, dpr, v.w, w);
}
window.addEventListener('resize', fit);
window.visualViewport?.addEventListener('resize', fit);
window.addEventListener('orientationchange', fit);
if (window.ResizeObserver) new ResizeObserver(() => fit()).observe($('#app'));

// Vänd på mobilen: i stående läge på en liten pekskärm visas en vänlig skylt.
// Testrobotar ser den bara med ?rothint=1. "Spela stående ändå" gäller sessionen.
const rotEl = $('#rotate');
function rotateHint() {
  if (!rotEl) return;
  let off = false;
  try { off = !!sessionStorage.getItem('sf_rot_ok'); } catch { /* ok */ }
  const allowed = !navigator.webdriver || new URLSearchParams(location.search).has('rothint');
  const phone = matchMedia('(pointer: coarse)').matches && Math.min(window.innerWidth, window.innerHeight) < 560;
  const portrait = window.innerHeight > window.innerWidth * 1.2;
  rotEl.classList.toggle('hidden', off || !allowed || !phone || !portrait);
}
window.addEventListener('resize', rotateHint);
window.addEventListener('orientationchange', rotateHint);
$('#rotate-anyway')?.addEventListener('click', () => { try { sessionStorage.setItem('sf_rot_ok', '1'); } catch { /* ok */ } rotateHint(); });
rotateHint();

// 🔍-knappen i HUD-raden: växla zoom för rum/butiker/jobb (staden fyller alltid)
const zoomBtn = document.createElement('button');
zoomBtn.id = 'hud-zoom'; zoomBtn.className = 'btn btn-small';
const ZOOMS = {
  nara: { ikon: '🔍', txt: $t('Zoom: NÄRA – samma bild som på datorn, fyller skärmen. Tryck för VID (se mer värld).') },
  vid: { ikon: '⛶', txt: $t('Zoom: VID – ser mer av staden och butikerna. Tryck för RAM (hela bilden).') },
  ram: { ikon: '▣', txt: $t('Zoom: RAM – hela bilden med pixelram. Tryck för NÄRA (fyller skärmen).') },
};
const zoomLabel = () => { const z = ZOOMS[zoomMode()]; zoomBtn.textContent = z.ikon; zoomBtn.title = z.txt; };
zoomLabel();
zoomBtn.addEventListener('click', () => {
  const next = { nara: 'vid', vid: 'ram', ram: 'nara' }[zoomMode()];
  try { localStorage.setItem('snabbfilen_zoom', next); } catch { /* ok */ }
  zoomLabel(); fit();
});
document.querySelector('#hud .hud-btns')?.insertBefore(zoomBtn, document.getElementById('hud-mute'));

// iOS: knip-zoom på själva sidan förstör spelytan – blockera i spelet, tillåt i dialoger
for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(ev, (e) => { if (!modalOpen()) e.preventDefault(); }, { passive: false });
}

// Fasta scener ritas i sin centrerade ruta: alla scener börjar med
// ctx.setTransform(A.pxs, 0, 0, A.pxs, ...), så rutans förskjutning läggs in i
// själva setTransform – scenernas egen kod behöver inte ändras.
const rawSetTransform = ctx.setTransform.bind(ctx);
ctx.setTransform = (a, b, c, d, e, f) => {
  if (typeof a === 'object') { rawSetTransform(a); return; }
  const v = A.view;
  rawSetTransform(a, b, c, d, (e || 0) + v.boxX * A.pxs, (f || 0) + v.boxY * A.pxs);
};
// 📱 JOBBEN FYLLER SKÄRMEN (apprapporten 17 dec, val 11 – backloggens «Mobilen steg 2»): på telefonen var de
// fasta jobben 384 punkter breda med mörka band på sidorna (Burgarbaren 76 % av bredden). Canvasen blir nu lika
// bred som skärmen (fit: boxX = bandets bredd) och banden målas med jobbets egen vägg och eget golv: bilden tas
// en gång när scenen börjat, varje rad fortsätter i sitt eget mönster (perioden mäts i bilden), en rad med en sak
// vid kanten fortsätter i kantens färg, och banden mörknar i steg utåt. Scenerna ritar som förut inom sina 384
// punkter (setTransform-förskjutningen nedan), så tryck, HUD och logik är orörda. Robotar: bara med ?mobfill.
const KANT_INTE = new Set(['jobbvard']);   // (vårdcentralen har en egen bred vy)
function kantJobb() {
  const n = A.sceneName || '';
  return phoneScale() && !A.attract && n.startsWith('jobb') && !KANT_INTE.has(n) && !(A.scene && (A.scene.viewMax || A.scene.contentBox));
}
let kantBild = null;   // { scen, E, s, H, n (ritade bildrutor), cv (banden i spelpixlar, kärnan genomskinlig) }
function byggKanter(E, W, H, s) {
  const smp = document.createElement('canvas'); smp.width = W; smp.height = H;
  const g = smp.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false;
  g.drawImage(cv, E * s, 0, W * s, H * s, 0, 0, W, H);
  const d = g.getImageData(0, 0, W, H).data;
  const BW = W + 2 * E, out = document.createElement('canvas'); out.width = BW; out.height = H;
  const og = out.getContext('2d'), img = og.createImageData(BW, H), o = img.data;
  // (de två yttersta kolumnerna kan vara scenens ram – mönstret mäts innanför, och banden målas över dem)
  const M = 2, SEG = 2, PMAX = 96, MORK = [20, 18, 26];
  const sida = (hoger) => {
    const px = (x, y) => (y * W + (hoger ? W - 1 - x : x)) * 4;   // x räknat inåt från kanten
    const diff = (a, b) => Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]);
    // mönstrets period (golvrutor, väggpaneler): den som stämmer bäst över höjden. Bara de 70 % renaste raderna räknas –
    // bord och stolar i några rader fick annars en tredubbel period att vinna (Burgarbaren: 96 i stället för 32)
    const errs = []; let best = 6, bestE = Infinity;
    for (let P = 6; P <= PMAX; P++) {
      const rad = [];
      for (let y = 0; y < H; y += 2) { let e = 0; for (let x = M; x < M + 48; x++) e += diff(px(x, y), px(x + P, y)); rad.push(e); }
      rad.sort((a, b) => a - b);
      let e = 0; for (let i = 0, n = Math.ceil(rad.length * 0.7); i < n; i++) e += rad[i];
      errs[P] = e; if (e < bestE) { bestE = e; best = P; }
    }
    let P = best;
    for (let q = 6; q < best; q++) if (errs[q] <= bestE * 1.12) { P = q; break; }   // (minsta perioden som håller – inte en multipel)
    // en rad fortsätter i sitt mönster från en REN bit: P punkter där varje bit om 8 punkter upprepar sig en
    // period längre in. Står en sak (skylt, disk, kruka, bord) i vägen letar raden längre in – mönstret är
    // periodiskt, så fasen stämmer ändå. Finns ingen ren bit fortsätter raden i färgen vid kanten.
    const segMax = (a, y) => {   // (en bit räknas som ren om den upprepar sig en ELLER två perioder in – ett bord en period in stoppar inte raden)
      let mx = 0;
      for (let x0 = a; x0 < a + P; x0 += SEG) {
        const x1 = Math.min(a + P, x0 + SEG); let e1 = 0, e2 = 0, n = 0; const tva = x1 - 1 + 2 * P < W;
        for (let x = x0; x < x1; x++, n++) { e1 += diff(px(x, y), px(x + P, y)); if (tva) e2 += diff(px(x, y), px(x + 2 * P, y)); }
        mx = Math.max(mx, tva ? Math.min(e1, e2) / n : e1 / n);
      }
      return mx;
    };
    // ...och biten måste stämma med scenens egna punkter närmast kanten: en enfärgad sak längre in (menytavlans
    // svarta yta) upprepar sig också, men fortsätter man den hamnar tavlan i bandet fast väggen syns vid kanten.
    const KK = 4;
    const kantE = (a, y) => { let e = 0; for (let k = 0; k < KK; k++) e += diff(px(M + k, y), px(a + ((((M + k - a) % P) + P) % P), y)); return e / KK; };
    const radE = []; for (let y = 0; y < H; y++) radE[y] = segMax(M, y);
    const tak = Math.max(36, [...radE].sort((a, b) => a - b)[H >> 1] * 2.5);
    for (let y = 0; y < H; y++) {
      let a0 = radE[y] <= tak ? M : -1;
      for (let a = M + 4; a0 < 0 && a <= M + 140 && a + 2 * P <= W; a += 4) if (segMax(a, y) + kantE(a, y) <= tak) a0 = a;
      for (let xc = M - 1; xc >= -E; xc--) {   // xc = kolumnen räknad från scenens kant (negativ = i bandet)
        const src = a0 >= 0 ? px(a0 + ((((xc - a0) % P) + P) % P), y) : px(M, y);
        const f = xc >= 0 ? 0 : Math.min(4, Math.floor((-1 - xc) / 12)) * 0.1;
        const oi = (y * BW + (hoger ? E + W - 1 - xc : E + xc)) * 4;
        o[oi] = d[src] + (MORK[0] - d[src]) * f; o[oi + 1] = d[src + 1] + (MORK[1] - d[src + 1]) * f; o[oi + 2] = d[src + 2] + (MORK[2] - d[src + 2]) * f; o[oi + 3] = 255;
      }
    }
  };
  sida(false); sida(true);
  og.putImageData(img, 0, 0);
  return out;
}
function ritaKanter() {
  const v = A.view, E = v.boxX, s = A.pxs;
  if (!(E > 0) || !kantJobb()) { kantBild = null; return; }
  let k = kantBild;
  if (!k || k.scen !== A.scene || k.E !== E || k.s !== s || k.H !== A.H) k = kantBild = { scen: A.scene, E, s, H: A.H, n: 0, cv: null, bygg: [] };
  // (tredje bildrutan: scenens bakgrund är ritad. Gäster och figurer som går förbi kanten kommer med i bilden, så banden
  // byggs om två gånger till och blir medianen av de tre – den som bara går förbi syns i högst en av dem)
  if (++k.n === 3 || k.n === 60 || k.n === 150) {
    try {
      const b = byggKanter(E, A.W, A.H, s);
      k.bygg.push(b.getContext('2d').getImageData(0, 0, b.width, b.height));
      if (k.bygg.length === 3) {
        const [p, q, r] = k.bygg.map((i) => i.data), ut = new ImageData(b.width, b.height), u = ut.data;
        for (let i = 0; i < u.length; i++) { const x = p[i], y = q[i], z = r[i]; u[i] = Math.max(Math.min(x, y), Math.min(Math.max(x, y), z)); }
        b.getContext('2d').putImageData(ut, 0, 0); k.bygg = [];
      }
      k.cv = b;
    } catch { /* behåll förra */ }
  }
  if (!k.cv) return;
  rawSetTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(k.cv, 0, 0, k.cv.width * s, A.H * s);
}
A.kantInfo = () => ({ E: A.view.boxX, klar: !!kantBild?.cv, median: (kantBild?.n || 0) >= 150, bredd: cv.width / A.pxs });   // (för testerna)

// pixelramen runt fasta scener: mörkt schackmönster + svart kant
let surPat = null, surKey = '';
function drawSurround() {
  const v = A.view, s = A.pxs;
  if (!surPat || surKey !== 'k' + s) {
    surKey = 'k' + s;
    const t = document.createElement('canvas');
    t.width = t.height = 8 * s;
    const g = t.getContext('2d');
    g.fillStyle = '#100e15'; g.fillRect(0, 0, t.width, t.height);
    g.fillStyle = '#151221'; g.fillRect(0, 0, 4 * s, 4 * s); g.fillRect(4 * s, 4 * s, 4 * s, 4 * s);
    surPat = ctx.createPattern(t, 'repeat');
  }
  rawSetTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = surPat;
  ctx.fillRect(0, 0, cv.width, cv.height);
  const bx = v.boxX * s, by = v.boxY * s, bw = A.W * s, bh = A.H * s, f = Math.max(2, s >> 1);
  ctx.fillStyle = '#000';
  ctx.fillRect(bx - f, by - f, bw + 2 * f, f);
  ctx.fillRect(bx - f, by + bh, bw + 2 * f, f);
  ctx.fillRect(bx - f, by, f, bh);
  ctx.fillRect(bx + bw, by, f, bh);
}

// ---------- pekare: mus + touch till logiska pixlar ----------
function toLocal(e) {
  const r = cv.getBoundingClientRect();
  const v = A.view;
  const lw = cv.width / A.pxs, lh = cv.height / A.pxs; // canvasens logiska mått, oavsett zoomläge
  return { x: (e.clientX - r.left) / r.width * lw - v.boxX, y: (e.clientY - r.top) / r.height * lh - v.boxY };
}
const inView = (p) => !A.view.boxed || (p.x >= 0 && p.y >= 0 && p.x <= A.W && p.y <= A.H);
cv.addEventListener('pointerdown', (e) => { if (modalOpen()) return; cv.setPointerCapture(e.pointerId); const p = toLocal(e); if (!inView(p)) return; A.scene?.down?.(p.x, p.y); });
cv.addEventListener('pointermove', (e) => { if (modalOpen()) return; const p = toLocal(e); if (!inView(p)) return; A.scene?.move?.(p.x, p.y); });
cv.addEventListener('pointerup', (e) => { if (modalOpen()) return; const p = toLocal(e); if (!inView(p)) return; A.scene?.up?.(p.x, p.y); });
window.addEventListener('keydown', (e) => {
  if (modalOpen() || isMenuOpen() || isChatOpen() || e.ctrlKey || e.altKey || e.metaKey) return;
  if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return; // man skriver i ett fält
  A.scene?.key?.(e.key);
});

// ---------- HUD (DOM) ----------
// 👥 spelare nära en: inom NARA px i samma scen (vet vi inte var vi står – t.ex. inne i en butik – räknas alla som är där)
const NARA = 150;
function naraSpelare() {
  const s = selfPos(), alla = worldFolksHere(A).filter((f) => !f.ak);
  if (!s || s.scene !== A.sceneName) return alla;
  return alla.filter((f) => Math.hypot(f.x - s.x, f.y - s.y) < NARA);
}
let hudKey = '', moneyStuds = 0;
function renderHud() {
  const g = A.game;
  const visade = visadePengar(g);
  const online = worldInfo().online;
  const nearby = worldFolksHere(A).length;
  $('#emotes').classList.toggle('hidden', nearby === 0);
  // 👥 kompisknappen vid emote-raden: lyser gult med en siffra när någon står nära en (Carl 2026-10-14: "en spelare som
  // står nära en annan kan trycka bredvid emote-ikonerna … så ska det lysa där nere och hur många som är nära")
  const kb = $('#emote-kompis');
  if (kb) { const n = nearby ? naraSpelare().length : 0, bd = kb.querySelector('.mob-badge'); kb.classList.toggle('nara', n > 0); bd.classList.toggle('hidden', !n); if (n && bd.textContent !== String(n)) bd.textContent = String(n); }
  $('#decor-btn').classList.toggle('hidden', A.sceneName !== 'room');
  rideHud(A); // 🚲 syns när man har ett fordon
  const db = document.getElementById('hud-drakt');  // 🎭 bär man en dräkt med en rörelse
  if (db) { const a = actionFor(A.avatar?.look); db.classList.toggle('hidden', !a); if (a && db.textContent !== a.e) { db.textContent = a.e; db.title = `🎭 ${a.namn}`; } }
  const fb = document.getElementById('hud-fest');   // 🎉 bara hemma (inte på besök)
  if (fb) { fb.classList.toggle('hidden', !(A.sceneName === 'room' && !A.visitTarget)); const ft = `${A.fest ? '🥳' : '🎉'} ${$t('Fest')}`; if (fb.textContent !== ft) fb.textContent = ft; }
  const pb = document.getElementById('hud-djur');   // 🐾 bara hemma (inte på besök)
  if (pb) pb.classList.toggle('hidden', !(A.sceneName === 'room' && !A.visitTarget));
  const key = `${g.day}|${Math.floor(g.min)}|${visade}|${Math.round(g.hunger)}|${Math.round(g.energy)}|${Math.round(g.lycka)}|${Math.round(g.hygien)}|${A.avatar?.name}|${online}`;
  if (key === hudKey) return;
  hudKey = key;
  $('#hud-friends').textContent = online > 1 ? `👥 ${online}` : '👥';
  $('#hud-day').textContent = $t`📅 ${g.dayName} · dag ${g.day}`;
  $('#hud-clock').textContent = `🕒 ${clock(g.min)}`;
  const money = $('#hud-money');
  money.textContent = `💰 ${fmt(visade)}`;
  money.classList.toggle('debt', visade < 0);
  if (studsRakning() !== moneyStuds) { moneyStuds = studsRakning(); money.classList.remove('studs'); void money.offsetWidth; money.classList.add('studs'); }
  setBar('#bar-hunger', g.hunger);
  setBar('#bar-energy', g.energy);
  setBar('#bar-lycka', g.lycka);
  setBar('#bar-hygien', g.hygien);
  $('#hud-name').textContent = A.avatar?.name || '';
}
function setBar(sel, v) {
  const el = $(sel);
  el.style.width = Math.max(0, Math.min(100, v)) + '%';
  el.className = v <= 20 ? 'low' : v <= 45 ? 'mid' : '';
}

// Vaknade du på gatan i natt? (passTime satte flaggan)
function checkCollapse() {
  const g = A.game;
  if (!g.collapsed) return;
  const nyar = g.collapsed === 'nyar'; // 🎆 efter tolvslaget på nyårsafton (js/city/nyarsfest.js): ingen utmattning
  g.collapsed = false;
  A.go('room');
  if (nyar) {
    openModal($t('🎆 Gott nytt år!'), `<p style="font-size:var(--f2)">${$t('Efter fyrverkeriet på torget gick du hem och somnade gott. Välkommen till ett nytt år i Pixelstaden!')}</p>`,
      [{ label: $t('God morgon!'), cls: 'btn-go', onClick: () => { closeModal(); openWeek(A, { morning: true }); } }]);
    return;
  }
  openModal($t('😵 Utmattad!'), `<p style="font-size:var(--f2)">${$t('Du somnade där du stod och vaknar hemma – stel, hungrig och inte alls utvilad. Gå och lägg dig i tid nästa gång!')}</p>`,
    [{ label: $t('Aj då'), cls: 'btn-go', onClick: () => { closeModal(); openWeek(A, { morning: true }); } }]);
}

// ---------- sova / äta / hyra (öppnas från rummet) ----------
A.sleepFlow = () => {
  const g = A.game;
  const monday = g.day % 7 === 0; // i natt blir det måndag → hyra i morgon bitti
  // sparkontot: räntan i morgon bitti och det autogirot tar om fickan inte räcker till hyran
  const ranta = monday && g.bankNextInterest ? g.bankNextInterest() : 0;
  const autogiro = monday && g.bank > 0 ? Math.min(g.bank + ranta, Math.max(0, g.hyra - Math.max(0, g.money))) : 0;
  openModal($t('😴 Sova'), `<p style="font-size:var(--f2)">${$t('Sova till i morgon 07:00?')}</p>
    ${g.hunger < 30 ? `<p style="font-size:var(--f2)" class="bad">${$t('Du är hungrig – du sover dåligt på tom mage.')}</p>` : ''}
    ${monday ? `<p style="font-size:var(--f2)">${g.sambo ? $t`💸 I morgon är det måndag: hyran ${fmt(g.hyra)} dras (din halva – ni bor ihop).` : $t`💸 I morgon är det måndag: hyran ${fmt(g.hyra)} dras.`}${autogiro ? ` ${$t`Fickan räcker inte – banken tar ${fmt(autogiro)} från sparkontot.`}` : ''}</p>` : ''}
    ${ranta ? `<p style="font-size:var(--f2)">${$t`📈 Räntan på sparkontot kommer i morgon bitti: +${fmt(ranta)}.`}</p>` : ''}`, [
    { label: $t('Inte än'), onClick: closeModal },
    { label: $t('😴 Sov'), cls: 'btn-go', onClick: () => {
      closeModal();
      stopHemMusik(A); // man stänger av musiken när man lägger sig
      // veckosammanfattningen är alltid det första man ser när man vaknat
      const wake = () => { const { rent, eventText, odlat, chefslon, truckDag } = g.sleep(); openWeek(A, { morning: true, rentPaid: rent, eventText, odlat, chefslon, truckDag }); };
      // klickade man på sängen lägger sig figuren under täcket först (room.js spelar natten)
      if (A.scene?.bedtime?.(wake)) return;
      play('sleep');
      wake();
      setTimeout(() => play('morning'), 600);
    } },
  ]);
};

// 👥 Onlinelistan: alla i världen, var de är just nu, "Gå dit" (i staden) och "Åk dit"
// (hem till dem). Ingen kod – öppen värld.
const PLACE_AWAY = {
  jobbflyg: $t('✈️ jobbar på flygplatsen'), jobbfrukt: $t('🍊 jobbar på fruktfabriken'), jobbburgare: $t('🍔 jobbar på Burgarbaren'),
  jobbpizzeria: $t('🍕 jobbar på pizzerian'), jobbposten: $t('📦 jobbar på Posten'), jobbbensin: $t('⛽ jobbar på macken'),
  jobbverkstad: $t('🔧 jobbar på bilverkstaden'), jobbtvatt: $t('🧺 jobbar på tvätteriet'), jobbkafe: $t('☕ jobbar på kaféet'),
  jobbvard: $t('🏥 jobbar på vårdcentralen'),
  mat: $t('🛒 i mataffären'), klader: $t('👕 i klädaffären'), mobler: $t('🛋️ på MÖBELJÄTTEN'), moblergammal: $t('🛋️ på MÖBELJÄTTEN'),
  bostad: $t('🔑 på bostadsbyrån'), kafe: $t('☕ på kaféet'), djur: $t('🐾 i djuraffären'), narbutik: $t('🏪 i närbutiken'), terminal: $t('✈️ på flygplatsen'), jobbincheck: $t('🛄 jobbar i incheckningen'), leksaker: $t('🧸 i leksaksaffären'),
};
// ställena bakom stadens dörrar (DOOR_SCENES) – bara där ingen text redan finns
for (const [k, v] of Object.entries({ bank: $t('🏦 på banken'), elektronik: $t('📱 i elektronikbutiken'), frisor: $t('💈 hos frisören'), skor: $t('👟 i skobutiken'),
  accessoarer: $t('👜 i accessoarbutiken'), bio: $t('🎬 på bion'), kebab: $t('🥙 på kebaben'), pantbank: $t('💍 på pantbanken'), universitet: $t('🎓 på Pixelhögskolan'),
  jobblakare: $t('🩺 är doktor på Kajgatan'),
  jobbdatorbygge: $t('🖥️ bygger datorer på Pixel Data'), jobbfinans: $t('📈 handlar aktier på Finanshuset'), jobbteater: $t('🎭 står på scenen på Teatern'), bibliotek: $t('📚 på Biblioteket'), djurparken: $t('🦁 i Djurparken'), jobbdjur: $t('🦁 matar djuren i Djurparken'), hamnen: $t('⚓ i Fiskehamnen'), stuga: $t('🏡 i Röda stugan på Solön'), arenan: $t('🏟️ på Arenan'), skidbacken: $t('⛷️ i Skidbacken'), tomtelandet: $t('🎅 i Tomtelandet'), jobbtomte: $t('🎁 slår in klappar i Tomtens verkstad'), vattenlandet: $t('🌊 i Vattenlandet'), matchdag: $t('⚽ på läktaren på Pixel Arena'), jobbgras: $t('🌿 klipper gräs i Villaområdet'), jobbfisk: $t('🐟 säljer fisk på Fiskmarknaden'), museum: $t('🏛️ på Museet'), simhall: $t('🏊 i Simhallen'), jobblemonad: $t('🍋 säljer lemonad i Villaområdet'), jobbloppis: $t('🧸 säljer på garageloppisen i Villaområdet'), jobblift: $t('🚡 jobbar i liften i Skidbacken'), jobbbadvakt: $t('🛟 sitter i badvaktstornet i Vattenlandet'), dockskap: $t('🧸 leker i Dockskåpet'), petmode: $t('🐾 hemma hos sina djur'), petaffar: $t('🏬 i djuraffären'), koket: $t('🍳 lagar mat hemma'), tradgard: $t('🌱 i trädgården'), fordon: $t('🔧 i garaget'), maskerad: $t('🎃 i maskeradbutiken'), disco: $t('🪩 på discot'), klubb: $t('🪩 på Neonklubben'), jobbpolis: $t('👮 jobbar på Polisen'), jobblarare: $t('🍎 undervisar på Pixelskolan'), sjoboden: $t('🐟 på Sjöboden'), bling: $t('💎 på BLING BLING'), jobbtruck: $t('🚚 står i sin foodtruck'), landet: $t('🌾 ute på landet'), hopp: $t('🏇 hoppar på hinderbanan'), tassbacken: $t('🐾 i Tassbacken'), solon: $t('⛴️ på Solön'), pixelberg: $t('🎡 på tivolit på Pixelberg'), gamlastan: $t('🏛️ i Gamla stan'), trimmaren: $t('✂️ i djurtrimmaren'), utstallning: $t('🏆 på utställningen i Tassbacken'), kaninhopp: $t('🐇 tävlar i kaninhoppning'), kattcafe: $t('☕ fikar på kattcaféet'), djurhem: $t('🏡 på djurhemmet'), djurklinik: $t('🩺 hos veterinären'), agility: $t('🐕 springer agility') })) PLACE_AWAY[k] ??= v;
PLACE_AWAY.kopcentrum ??= $t('🏬 i Pixelgallerian');
PLACE_AWAY.kyrka ??= $t('⛪ i Söderkyrkan');
PLACE_AWAY.strand ??= $t('🏖️ på Pixelstranden');
PLACE_AWAY.hotell ??= $t('🏨 på Pixel Hotell');
function placeOf(p, info) {
  const s = String(p.scene || 'away');
  if (s === 'city') return $t('🏙️ i staden');
  if (s.startsWith('home:')) {
    const owner = s.split(':')[1];
    if (owner === p.id) return $t('🏠 hemma');
    if (owner === info.myId) return $t('🏠 hemma hos dig!');
    // bor ihop: hushållets id (js/net/sambo.js)
    if (owner.startsWith('sb-')) {
      if (A.game.sambo?.hu === owner) return p.hu === owner ? $t('🏠 hemma hos er') : $t('🏠 hemma hos dig!');
      const who = playersList().filter((q) => q.hu === owner).map((q) => q.av?.name || '?');
      const och = ` ${$t('och')} `;
      return who.length ? $t`🏠 hemma hos ${esc(who.join(och))}` : $t('🏠 hemma');
    }
    const vem = playerName(owner) || $t('en kompis');
    return $t`🏠 hos ${vem}`;
  }
  return PLACE_AWAY[s.slice(5).split('.')[0]] || $t('💼 upptagen');
}
// 💼 Jobbinbjudan: en kompis vill jobba ihop – fråga snällt och häng med. Man hamnar i
// kompisens pass (sid) med kompisens nivå och passlängd.
onInvite((m, from) => {
  const job = String(m?.job || '');
  if (!m || m.to !== worldInfo().myId || !COOP_JOBS.has(job) || !JOBS[job] || !ENGINES[job] || !m.sid) return;
  const namn = esc(String(m.namn || $t('En kompis')).slice(0, 16));
  if (A.shiftJob) { toast($t`💼 ${namn} vill jobba ihop – men du är mitt i ett pass.`, 'bad'); return; }
  if (modalOpen()) return; // stör inte mitt i en dialog – kompisen kan bjuda igen
  play('knock');
  const lang = m.len === 'langt';
  openModal($t('💼 Jobba ihop?'), `<p style="font-size:var(--f2)">${lang ? $t`${namn} jobbar på <b>${esc(JOBS[job].name)}</b> och bjuder in dig till ett <b>längre pass</b> (6 timmar) – häng med och jobba ihop!` : $t`${namn} jobbar på <b>${esc(JOBS[job].name)}</b> och bjuder in dig till passet – häng med och jobba ihop!`}</p>
    ${(m.lvl | 0) > 1 ? `<p style="font-size:var(--f2)">${$t`⭐ Ni jobbar på ${namn}s nivå (${esc(JOB_TITLES[(m.lvl | 0) - 1] || '')}) – fler kunder!`}</p>` : ''}`, [
    { label: $t('💼 Häng med!'), cls: 'btn-go', onClick: () => { if (leaveBlocked()) return; closeModal(); startShiftNow(A, job, ENGINES[job], { sid: m.sid, len: m.len, lvl: m.lvl, from }); } },
    { label: $t('Inte nu'), onClick: closeModal },
  ]);
});

// ätregeln: mitt i maten (eller med maten i handen) lämnar man inte stället via dialogerna
function leaveBlocked() {
  let why = null;
  try { why = A.scene?.leaveBlock?.() || null; } catch { why = null; }
  if (!why) return false;
  closeModal();
  toast(`😋 ${String(why)}`, 'bad');
  return true;
}
function openWorldDialog() {
  const info = worldInfo();
  const R = A.game?.relation;
  const list = playersList().sort((a, b) => (!!R && b.vi === R.vid) - (!!R && a.vi === R.vid));   // 💕 partnern överst
  const inJob = A.sceneName.startsWith('jobb');
  const coopJob = inJob && COOP_JOBS.has(A.shiftJob) ? A.shiftJob : null; // passet man kan bjuda in till
  const verTag = (v) => (v === info.version ? '' : ` <span class="old">${v ? 'v' + esc(v) : $t('gammal version')}</span>`);
  const rows = list.map((p, i) => `<div class="prow">
      <span data-face="${i}"></span>
      <span class="nm">${R && p.vi === R.vid ? (R.status === 'gift' ? '💍 ' : '💕 ') : arVan(A.avatar, p) ? '💛 ' : ''}${esc(p.av.name || '?')}${verTag(p.ver)}<br><small class="sp">${placeOf(p, info)}${p.rl && !(R && p.vi === R.vid) ? ` · ${esc(relationText({ namn: p.rl.n, status: p.rl.s }))}` : ''}</small></span>
      <span class="pbtns">${coopJob ? `<button class="btn btn-small btn-gold" data-jobba="${esc(p.id)}">${$t('💼 Jobba ihop')}</button>` : ''}
      ${p.scene === 'city' && !inJob ? `<button class="btn btn-small" data-goto="${esc(p.id)}">${$t('🚶 Gå dit')}</button>` : ''}
      ${coopJob ? '' : `<button class="btn btn-small btn-go" data-visit="${esc(p.id)}">${$t('🚗 Åk hem till')}</button>`}
      ${p.vi && !arVan(A.avatar, p) ? `<button class="btn btn-small btn-gold" data-van="${i}" title="${$t('Bli vänner – ni ser varandra i 💛 Vänner och får en hälsning när den andra hoppar in')}">${$t('💛 Bli vänner')}</button>` : ''}
      ${!A.game.sambo && !inJob && p.key && p.ver === info.version ? `<button class="btn btn-small btn-gold" data-sambo="${i}" title="${$t('Flytta ihop – dela hem, möbler och hyra')}">${$t('🏠 Flytta ihop')}</button>` : ''}
      ${p.key ? `<button class="btn btn-small" data-block="${i}" title="${$t('Blockera – du ser och hör inte hen längre')}">${$t('🚫 Blockera')}</button><button class="btn btn-small" data-anmal="${i}" title="${$t('Anmäl till oss som gör spelet')}">${$t('⚑ Anmäl')}</button>` : ''}</span>
    </div>`).join('');
  // 🚫 blockerade spelare (js/net/skydd.js) – syns inte i världen; här går det att ångra
  const blockade = blockedList();
  const blockRad = blockade.length ? `<div class="plist-block" style="margin-top:8px;border-top:3px dashed var(--ink);padding-top:6px"><p style="font-size:var(--f2);margin:0 0 4px">${$t`<b>🚫 Blockerade (${blockade.length})</b> – du ser och hör dem inte.`}</p>${blockade.map((b) => `<div class="prow" style="font-size:var(--f2)"><span class="nm">${esc(b.namn)}</span><button class="btn btn-small" data-unblock="${esc(b.key)}">${$t('Ta bort blockering')}</button></div>`).join('')}</div>` : '';
  // 🏠 bor man ihop syns det överst (flytta isär längst ner)
  const S = A.game.sambo;
  const kompis = $t('en kompis'), dinSambo = $t('din sambo'), DinSambo = $t('Din sambo');
  const samboRad = S ? `<p style="font-size:var(--f2);margin-top:0;background:#eaf6e4;border:2px solid #46a35a;padding:6px 8px">${$t`🏠 Du bor ihop med <b>${esc(S.namn || kompis)}</b> i ${esc($t(A.game.homeInfo.name))} sedan dag ${S.sedan}.`} ${$t`Hyran delas: <b>${fmt(A.game.hyra)}</b> var i veckan.`} ${samboPartnerOnline() ? $t('Hen är online – hemmet synkas.') : $t('Hen är inte online just nu – det ni ändrar synkas när ni ses.')}</p>` : '';
  const role = info.role === 'host' ? $t('du håller i världen') : info.role === 'client' && info.open ? $t('ansluten') : info.tries ? $t`kopplar upp (försök ${info.tries + 1})` : $t('kopplar upp');
  // kommer man inte fram till världen gång på gång stoppar nätet troligen direktkontakten (world.js ICE)
  const stuck = !info.open && info.tries >= 2
    ? `<p style="font-size:var(--f2);background:#fff1d6;border:2px solid #c9a24a;padding:6px 8px">${$t('📡 Du kommer inte fram till de andra – nätet du sitter på stoppar troligen spelets direktkontakt. Prova ett annat wifi eller mobilens nät, eller en annan webbläsare.')}</p>` : '';
  const dlg = openModal($t('👥 Pixelstaden online'), `
    ${samboRad}<p style="font-size:var(--f2);margin-top:0">${info.open ? (info.online === 1 ? $t`<b>${info.online}</b> spelare (bara du) i världen just nu.` : $t`<b>${info.online}</b> spelare i världen just nu.`) : $t('📡 Kopplar upp mot världen…')}</p>
    ${list.length ? `<div class="plist">${rows}</div>` : info.open ? `<p style="font-size:var(--f2)">${$t('Du är ensam i stan – tipsa någon om länken så ses ni här!')}</p><p><button class="btn btn-small btn-gold" data-tipsa>${$t('📨 Tipsa en kompis')}</button></p>` : ''}${stuck}
    ${blockRad}
    <p class="world-diag">${$t`Du ser bara dem som är på samma ställe som du. Någon som är dum? Blockera eller anmäl – eller mejla ${SUPPORT}.`} v${esc(info.version)} · ${role}${info.world !== 'varlden' ? ` · ${$t`värld: ${esc(info.world)}`}` : ''}</p>`,
  [
    ...(A.sceneName === 'visit' ? [{ label: $t('🚗 Åk hem'), cls: 'btn-red', onClick: () => { closeModal(); A.visitTarget = null; A.game.passTime(20); A.game.save(); A.go('city'); } }] : []),
    ...(S ? [{ label: $t('🏠 Flytta isär'), onClick: () => openModal($t('🏠 Flytta isär?'), `<p style="font-size:var(--f2);margin-top:0">${$t`Vill du och ${esc(S.namn || dinSambo)} flytta isär?`} ${S.roll === 'inflyttad' ? $t`Du flyttar tillbaka till ${esc($t(homeOf(S.egen?.home).name))} med dina gamla möbler.` : $t`${esc(S.namn || DinSambo)} flyttar ut och du betalar hela hyran igen.`}</p>`, [{ label: $t('🏠 Ja, flytta isär'), cls: 'btn-red', onClick: () => { closeModal(); splitSambo(); } }, { label: $t('Nej'), onClick: closeModal }]) }] : []),
    { label: $t('Stäng'), cls: 'btn-go', onClick: closeModal },
  ]);
  dlg.querySelectorAll('[data-face]').forEach((el) => {
    const p = list[+el.dataset.face];
    el.replaceWith(avatarPortrait({ name: p.av.name, look: p.av.look, color: p.av.color }, 40));
  });
  dlg.querySelectorAll('[data-van]').forEach((b) => (b.onclick = () => { if (vanFraga(A, list[+b.dataset.van])) closeModal(); }));
  dlg.querySelectorAll('[data-sambo]').forEach((b) => (b.onclick = () => { const p = list[+b.dataset.sambo]; if (inviteSambo(p)) closeModal(); }));
  dlg.querySelectorAll('[data-block]').forEach((b) => (b.onclick = () => {
    const p = list[+b.dataset.block];
    if (!block(p.key, p.av.name)) return;
    if (A.followPlayer === p.id) A.followPlayer = null;
    const vem = p.av.name || $t('Spelaren');
    toast($t`🚫 ${vem} är blockerad – du ser och hör inte hen längre. Ångra i 👥.`, 'wrap');
    openWorldDialog();
  }));
  dlg.querySelectorAll('[data-anmal]').forEach((b) => (b.onclick = () => {
    const p = list[+b.dataset.anmal];
    openAnmal({ key: p.key, namn: p.av.name }, { mig: A.avatar?.name, version: info.version, world: info.world, efter: () => { if (A.followPlayer === p.id) A.followPlayer = null; } });
  }));
  dlg.querySelector('[data-tipsa]')?.addEventListener('click', async () => {
    play('click');
    if (await delaPixelcity($t('Spela Pixelcity med mig!')) === 'kopierad') toast($t('Länken är kopierad – skicka den till en kompis.'), 'good');
  });
  dlg.querySelectorAll('[data-unblock]').forEach((b) => (b.onclick = () => { unblock(b.dataset.unblock); toast($t('Blockeringen är borttagen.'), 'good'); openWorldDialog(); }));
  dlg.querySelectorAll('[data-visit]').forEach((b) => (b.onclick = () => { if (leaveBlocked()) return; closeModal(); visitPlayer(A, b.dataset.visit); }));
  dlg.querySelectorAll('[data-jobba]').forEach((b) => (b.onclick = () => {
    inviteToShift(A, b.dataset.jobba);
    toast($t('💼 Inbjudan skickad – häng kvar på passet så länge!'), 'good');
    closeModal();
  }));
  dlg.querySelectorAll('[data-goto]').forEach((b) => (b.onclick = () => {
    if (leaveBlocked()) return;
    closeModal();
    A.followPlayer = b.dataset.goto;
    if (A.sceneName !== 'city') { A.visitTarget = null; A.go('city'); }
  }));
}

// 📊 Dagboken: vad man har gjort i Pixelstaden hittills.
function openDiary() {
  const g = A.game;
  const plagg = g.wardrobeCount();
  const line = (l, r) => `<div style="display:flex;justify-content:space-between;font-size:var(--f2)"><span>${l}</span><b>${r}</b></div>`;
  const jobRows = Object.values(JOBS).map((j) => {
    const n = g.jobs[j.id], b = g.best[j.id];
    const R = rollOf(g, j.id);   // karriärstegarna: befattningen om man har en
    return line(`${j.icon} ${j.name}`, n ? `${$t`${n} pass`} · ${JOB_TITLES[levelOf(n) - 1]}${R.lon > 1 ? ` · ${R.icon} ${R.namn}` : ''}${b.ok ? ` · ${$t`🏅 ${b.ok} rätt / ${fmt(b.pay)}`}` : ''}` : $t('aldrig jobbat'));
  }).join('');
  openModal($t('📊 Din resa i Pixelstaden'), `
    ${line($t('📅 Dag'), `${g.day} (${g.dayName})`)}
    ${line($t('🏠 Bostad'), `${g.homeInfo.icon} ${$t(g.homeInfo.name)}`)}
    ${line($t('🛋️ Möbler'), $t`${Object.values(g.deco).flat().filter((d) => !d.fx).length} placerade · ${g.storage.length} i förrådet`)}
    ${line($t('💰 På fickan'), fmt(g.money))}
    ${g.bank ? line($t('🏦 På banken'), fmt(g.bank)) : ''}
    ${g.pant?.length ? line($t('💍 I pantbanken'), g.pant.map((p) => $t`nr ${p.nr}: ${fmt(p.skuld)} senast dag ${p.sista}`).join(' · ')) : ''}
    ${line($t('💵 Totalt intjänat'), fmt(g.earned))}
    <div style="border-top:3px dashed var(--ink);margin:8px 0"></div>
    ${jobRows}
    <div style="border-top:3px dashed var(--ink);margin:8px 0"></div>
    ${line($t('👕 Köpta plagg'), $t`${plagg.owned} av ${plagg.of}`)}
    ${line($t('😊 Lycka'), $t`${Math.round(g.lycka)} av 100`)}
    ${g.mal ? line($t('🎯 Livsmålen'), g.malKlar ? $t`ALLA NÅDDA dag ${g.malKlar}! 🏆` : $t`${g.malStatus().filter((s) => s.done).length} av 4 nådda`) : line($t('🎯 Livsmålen'), $t('inte valda än'))}
    ${g.won ? line($t('🏆 Gamla slutmålet'), $t`Villan + ${fmt(WIN_MONEY)} – KLART!`) : ''}`,
  [
    { label: $t('🎯 Livsmålen'), onClick: () => { closeModal(); openGoals(A); } },
    { label: $t('Snyggt jobbat'), cls: 'btn-go', onClick: closeModal },
  ]);
}

// Livsmålen: alla fyra nådda samtidigt → en enda stor gratulation (g.malKlar = dagen). Man spelar
// vidare; höjer man nivåerna efteråt firas det inte igen.
function checkWin() {
  const g = A.game;
  if (!g.mal || g.malKlar) return;
  const S = g.malStatus();
  if (!S.length || !S.every((s) => s.done)) return;
  g.malKlar = g.day;
  g.save();
  celebrateGoals(A);
}

// ---------- uppstart ----------
function boot() {
  // 📊 anonym statistik (js/core/stats8.js, stats.8bitcat.io): slumpat id, dagarna spelet används och stegen
  // i första passet. befintlig = sparat spel från före statistiken (räknas inte som ny installation).
  try {
    let harSparning = false;
    try { harSparning = Object.keys(localStorage).some((k) => k === SAVE_KEY || k.startsWith('snabbfilen_save:')); } catch { /* privat läge */ }
    window.stats8?.start('pixelcity', { version: VERSION, befintlig: harSparning });
  } catch { /* ok */ }
  A.game = Game.load();
  const firstRun = !localStorage.getItem(SAVE_KEY);
  // lyckan på morgonen räknar djuren hemma (game.js importerar inte djuren själv)
  setPetCounter((home) => petStore().petsHome(home).length);
  A.avatar = loadAvatar();
  // garderoben visar bara plagg man äger (klädkatalogens id; gamla 'kind:v' räknas) + basplaggen
  setAvatarWardrobe(() => A.game.ownedWardrobeIds());
  // frisyr och hårfärg byts hos 💈 Frisören i downtown (js/scenes/shop-frisor.js), inte gratis i
  // garderoben hemma – en ny figur väljer fortfarande fritt (setAvatarSalon i js/core/avatar.js)
  setAvatarSalon(true);
  // webbläsare släpper ljudet först efter en pekning
  document.addEventListener('pointerdown', unlockAudio, { capture: true });
  // HUD-knapparna: kompisar + ljud
  const mute = $('#hud-mute');
  mute.textContent = isMuted() ? '🔇' : '🔊';
  mute.onclick = () => { mute.textContent = toggleMute() ? '🔇' : '🔊'; musicTick(); };
  $('#hud-friends').onclick = () => A.openFriends();
  initVoiceUI(A); // 🎙️ röstchatten: röst i närheten + röstgrupper (js/net/voice.js)
  $('#hud-diary').onclick = () => openDiary();
  // 📅 veckan: samma sammanfattning som vid uppvaknandet
  if (!document.getElementById('hud-week')) {
    const wb = document.createElement('button');
    wb.id = 'hud-week'; wb.className = 'btn btn-small'; wb.title = $t('Veckan: hyra, checklista och sparmål'); wb.textContent = '📅';
    wb.onclick = () => openWeek(A);
    $('#hud-diary').before(wb);
  }
  // 🎯 livsmålen: hur långt man har kommit (och ändra nivåerna)
  if (!document.getElementById('hud-goals')) {
    const gb = document.createElement('button');
    gb.id = 'hud-goals'; gb.className = 'btn btn-small'; gb.title = $t('Livsmålen: rikedom, lycka, utbildning och karriär'); gb.textContent = '🎯';
    gb.onclick = () => openGoals(A);
    $('#hud-week').before(gb);
  }
  // 🗺️ kartan och 🚕 taxin (Carl 2026-09-29): tryck på ett ställe på kartan → 🧭 en pil i staden
  // visar vägen (A.guideTo) eller 🚕 en taxi hämtar en vid trottoarkanten (A.taxiTo, city.js)
  A.openMap = (mode = 'karta', select = null) => { play('click'); return openCityMap(A, { mode, select }); };
  A.guideTo = (id) => {
    const b = buildingById(id);
    if (!b) return;
    A.guide = { id: b.id };
    toast(A.sceneName === 'city' ? $t`🧭 Följ pilen till ${b.icon || ''} ${b.sign || ''}!` : $t`🧭 När du kommer ut i stan visar en pil vägen till ${b.icon || ''} ${b.sign || ''}.`, 'good');
  };
  A.taxiTo = (id) => {
    if (!buildingById(id)) return;
    if (/^jobb/.test(A.sceneName || '')) { toast($t('🚕 Du är mitt i ett pass – beställ taxin när du har slutat.'), 'bad'); return; }
    if (A.sceneName === 'city' && A.scene?.callTaxi) { A.scene.callTaxi(id); return; }
    // inifrån: ut på trottoaren (hemma: genom ytterdörren), där beställs taxin (city.js)
    A.pendingTaxi = id;
    if (A.sceneName === 'room') { A.roomSub = 0; if (A.visitTarget) A.visitTarget = null; else A.leftHome = true; }
    play('door');
    A.go('city');
  };
  for (const [id, icon, title, fn] of [
    ['hud-map', '🗺️', $t('Kartan – tryck på ett ställe så visar en pil vägen dit'), () => A.openMap('karta')],
    ['hud-taxi', '🚕', $t('Ring efter en taxi'), () => (A.sceneName === 'city' && A.scene?.taxiBusy?.() ? A.scene.taxiMenu() : A.openMap('taxi'))],
  ]) {
    if (document.getElementById(id)) continue;
    const b = document.createElement('button');
    b.id = id; b.className = 'btn btn-small'; b.title = title; b.textContent = icon;
    b.onclick = fn;
    $('#hud-friends').before(b);
  }
  // 🎉 fest hemma (js/core/fest.js) – och inbjudningar från kompisar
  festInvites(A);
  samboInit(A);   // 🏠 bo ihop: synka det delade hemmet när sambon är online
  if (!document.getElementById('hud-fest')) {
    const fb = document.createElement('button');
    fb.id = 'hud-fest'; fb.className = 'btn btn-small hidden'; fb.title = $t('Ha fest hemma!'); fb.textContent = `🎉 ${$t('Fest')}`;   // (apprapporten 17 dec: texten Fest, inte bara en ikon)
    fb.onclick = () => { play('click'); openFest(A); };
    $('#hud-friends').before(fb);
  }
  // 🐾 Pet mode hemifrån (apprapporten 17 dec, Carls val 14): djuren nås från figurens hem, inte bara från huvudmenyn
  if (!document.getElementById('hud-djur')) {
    const pb = document.createElement('button');
    pb.id = 'hud-djur'; pb.className = 'btn btn-small hidden'; pb.title = $t('Egna husdjur att sköta om, gosa med och inreda åt – och en hel djuraffär'); pb.textContent = `🐾 ${$t('Pet mode')}`;
    pb.onclick = () => { play('click'); A.openPetmode?.('hem'); };
    $('#hud-friends').before(pb);
  }
  // 🎭 dräktens rörelse (js/core/drakt.js) – syns när man bär en dräkt som kan något
  if (!document.getElementById('hud-drakt')) {
    const db = document.createElement('button');
    db.id = 'hud-drakt'; db.className = 'btn btn-small hidden'; db.title = $t('Dräktens rörelse');
    db.onclick = () => startAction(A);
    $('#hud-friends').before(db);
  }
  // 🚲 åka eller gå (syns när man har köpt ett fordon i GARAGET – shop-fordon.js rideHud)
  if (!document.getElementById('hud-fordon')) {
    const fb = document.createElement('button');
    fb.id = 'hud-fordon'; fb.className = 'btn btn-small hidden'; fb.title = $t('Åka eller gå');
    fb.onclick = () => openRide(A);
    $('#hud-friends').before(fb);
  }
  $('#decor-btn').onclick = () => A.scene?.toggleDecor?.();
  document.querySelectorAll('#emotes button[data-e]').forEach((b) => (b.onclick = () => sendEmote(A, b.dataset.e)));
  // 👥 kompisknappen: en spelare nära → spelarkortet, flera → listan, ingen → ett tips
  const kb = $('#emote-kompis');
  if (kb) {
    kb.querySelector('img').src = ikonURL('kompisar'); kb.title = $t('Spelare i närheten – tryck för att bli vänner');
    kb.onclick = () => { const n = naraSpelare(); if (!n.length) { toast($t('Ingen spelare står nära dig just nu – gå fram till någon med namn över huvudet.'), 'wrap'); return; } if (n.length === 1) openSpelarkort(A, n[0]); else openNaraLista(A, n); };
  }
  fit();

  const begin = () => {
    startWorld(A); // den öppna världen: koppla upp tyst i bakgrunden
    startNotiser(A); // 🔔 appen: lägg om notiserna, fråga en gång efter första dagen
    startGc(A); // 🏆 appen: Game Center (tyst inloggning, prestationerna ur sparfilen)
    startKop(A); // 🛍️ appen: "Be om att få köpa" som godkänns senare, och bostäder köpta på en annan telefon
    vanAppInit(A); // 💛 vänförfrågningar kan komma så fort man är i världen
    startPresenter(A); // 🎁 dagens present (och morgonnotiserna i appen)
    startJulkalender(A); // 🎄 julkalendern: dagens lucka (december) och länken pixelcity://julkalender
    import('./city/fest.js').then((m) => { setExtraNotiser(m.festNotiser, 'fest'); planera().catch(() => {}); }).catch(() => {});   // 🎉 lördagsfestens notis kl. 17.45
    import('./pets/utstvecka.js').then((m) => setTimeout(() => m.utstVeckaStart(A), 6000)).catch(() => {});   // 🏆 veckans djurutställning: förra veckans pokal
    visningUppdatera(A.game); // 🖼️ hyllan/tavlan/krokarna visar figurens egna designer
    setTimeout(() => { kbkPushInne(A); kbkPushRegistrera(A); vanPushStart(A); allaPushRegistrera(); }, 4000); // ⚽ KBK-laget och 💛 vännerna får en notis, telefonen registreras
    if (firstRun) {
      openModal($t('🌆 Välkommen till Pixelstaden!'), `<div class="who">${''}<div>
        <p style="font-size:var(--f2);margin-top:0">${$t`Här börjar ditt nya liv, <b>${A.avatar.name}</b>! Du har <b>${fmt(A.game.money)}</b> på fickan.`}</p>
        <p style="font-size:var(--f2)">${$t('Alla börjar i en rostig husvagn ute i förorten. Tjäna pengar på stadens jobb, köp mat så du orkar, klä dig snyggt – och spara ihop till en bättre bostad hos bostadsbyrån!')}</p></div></div>`,
        // apprapporten 17 dec (Carls val 4, 7 och 8): välkomsten leder rakt in i husvagnen och guiden. Livsmålen kommer
        // när guiden är klar (A.onGuideKlar) och veckan från dag 2 – förut var det fyra rutor innan man fick göra något.
        [{ label: $t('🚐 Till husvagnen'), cls: 'btn-go', onClick: () => { closeModal(); A.game.home = 'husvagn'; A.game.save(); A.go('room'); startGuide(A); if (!guideOn()) goalsLater(); } }],
        { closable: false });
    } else {
      A.go('room');
      resumeGuide(A); // (påbörjad första dag – sidan laddades om)
      offerGuide(A); // 🧭 aldrig haft guiden (började före v0.96): fråga en gång
      // första dagen: inga livsmål eller vecka medan guiden pågår (de kommer när den är klar, och veckan från dag 2)
      if ((A.game.day | 0) >= 2 || !guideOn()) goalsFirst(weekFirst);
    }
  };
  // 🎯 livsmålen när guiden är klar eller överhoppad (startguide.js anropar A.onGuideKlar) – en gång, om de inte är valda
  const goalsLater = () => { if (!A.game.mal) goalsFirst(() => {}); };
  A.onGuideKlar = () => setTimeout(() => { if (!modalOpen()) goalsLater(); else { const v = setInterval(() => { if (!modalOpen()) { clearInterval(v); goalsLater(); } }, 500); } }, 400);
  // Livsmålen väljs innan veckan visas: nya spelare direkt efter välkomsten, sparfiler från före
  // livsmålen första gången de kommer in. (Testrobotar slipper rutan, utom med ?mal i adressen.)
  const goalsFirst = (then) => {
    const robot = navigator.webdriver && !new URLSearchParams(location.search).has('mal');
    if (A.game.mal || robot) { then(); return; }
    openGoals(A, { pick: true, first: true, onDone: then });
  };
  // veckan är det första man möts av när man kommer in (men inte efter en uppdatering mitt i spelet)
  const weekFirst = () => {
    let quiet = false;
    try { quiet = !!sessionStorage.getItem('sf_quiet_start'); sessionStorage.removeItem('sf_quiet_start'); } catch { /* ok */ }
    if (quiet || (navigator.webdriver && !new URLSearchParams(location.search).has('week'))) return;
    if ((A.game.day | 0) < 2) return;   // dag 1 har veckan inget att säga (apprapporten 17 dec, Carls val 8)
    openWeek(A);
  };

  const start = () => {
    A.attract = false;
    fit();
    if (!A.avatar.name) {
      openAvatarPicker({
        title: $t('🧑 Vem är du?'), text: $t('Skapa din figur – du kan byta kläder hemma i garderoben när du vill.'),
        onPick: (av) => { A.avatar = av; begin(); },
        // utan namn kommer man aldrig in i spelet: Avbryt leder tillbaka till huvudmenyn
        onCancel: () => { A.avatar = loadAvatar(); if (A.avatar.name) begin(); else backToMenu(); },
      });
    } else begin();
  };
  const backToMenu = () => { A.attract = true; fit(); A.go('city'); openMenu(A, { onStart: start }); };
  // 🧸 Dockskåpet (js/scenes/dockskap.js): från huvudmenyn (innan spelet börjat) eller pausmenyn,
  // och tillbaka dit man kom ifrån – menyn, eller rummet/staden man stod i
  A.openDockskap = () => { A.dockBack = { attract: !!A.attract, scene: A.sceneName }; A.attract = false; fit(); A.go('dockskap'); };
  dockDelaInit(A);
  kdKoppla(A);   // 🏆 Kockduellen (js/core/kockduell.js)
  brollopInit(A);   // 💒 bröllopet i Söderkyrkan: frieriet, inbjudan till alla, faserna (js/net/brollop.js)
  djuplankInit(A);
  A.leaveDockskap = () => {
    const b = A.dockBack || { attract: true }; A.dockBack = null;
    if (b.attract || !A.game) { backToMenu(); return; }
    A.go(b.scene && b.scene !== 'dockskap' && SCENES[b.scene] ? b.scene : 'room');
  };
  // 🐾 Pet mode (js/scenes/petmode.js + petaffar.js): eget läge från huvudmenyn, som Dockskåpet. Utan djur börjar man i affären.
  // fran = varifrån (📊 petmode_oppnad): hem, mobil, meny, lank, notis, djurdela
  A.openPetmode = (fran) => { petmodeOppnad(fran); A.dockBack = { attract: !!A.attract, scene: A.sceneName }; A.attract = false; fit(); A.go('petmode'); };
  A.leavePetmode = () => {
    const b = A.dockBack || { attract: true }; A.dockBack = null;
    if (b.attract || !A.game) { backToMenu(); return; }
    A.go(b.scene && !['dockskap', 'petmode', 'petaffar'].includes(b.scene) && SCENES[b.scene] ? b.scene : 'room');
  };
  djurDelaInit(A);
  // 🐾 pet mode: köpta paket (kop.js), butiken, och notiserna om hur djuren mår (js/pets/petmode-notiser.js) – de läggs
  // om när spelet startar, när man lämnar pet mode och när appen hamnar i bakgrunden. En notis om djuren öppnar pet mode.
  A.kopDjur = djurKo; A.openButik = (o) => openButik(A, o); A.butikFinns = butikFinns;
  A.planeraNotiser = () => planera().catch(() => {});
  import('./pets/petmode-notiser.js').then((m) => { setExtraNotiser(m.djurNotiser, 'djur'); planera().catch(() => {}); }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (document.hidden) planera().catch(() => {}); });
  try { window.Capacitor?.Plugins?.LocalNotifications?.addListener?.('localNotificationActionPerformed', (e) => { const id = +e?.notification?.id; if (id >= 7150 && id <= 7155 && !['petmode', 'petaffar'].includes(A.sceneName)) A.openPetmode?.('notis'); }); } catch { /* webben */ }
  // 📊 statistiken: appen öppnad via en notis (telefonens egna notiser och pushnotiserna från servern)
  for (const [pl, ev] of [['LocalNotifications', 'localNotificationActionPerformed'], ['PushNotifications', 'pushNotificationActionPerformed']]) {
    try { window.Capacitor?.isNativePlatform?.() && window.Capacitor.Plugins?.[pl]?.addListener?.(ev, () => { try { window.stats8?.h('notis_oppnad'); } catch { /* ok */ } })?.catch?.(() => {}); } catch { /* webben */ }
  }
  mountMenuButton(A);
  mountChat(A);
  mountMobilen(A); // 📱 mobilen nere till höger – raden överst visar bara mätarna (Carl 2026-10-10)
  mountTidning(A); // 📰 Pixelposten blinkar ovanför mobilen tills det nya numret är läst
  applyHud();
  // huvudmenyn: staden lever bakom panelen tills man väljer figur och trycker Fortsätt
  // 🏠🐾 helt nya spelare väljer först: «Ett eget liv» = dagens start (figurskaparen), «Ett husdjur» = Pet mode med
  // djuraffären. Pet mode lämnas till huvudmenyn (A.attract), där 🆕 Nytt spel skapar figuren när man vill.
  const startval = (liv) => openStartval({ liv, djur: () => { closeMenu(); A.attract = true; A.openPetmode(); } });
  if (shouldShowMenuAtBoot()) { A.attract = true; fit(); A.go('city'); openMenu(A, { onStart: start }); if (skaVisaStartval()) startval(nyttSpel); }
  else if (skaVisaStartval()) { A.attract = true; fit(); A.go('city'); startval(start); }
  else start();

  // porträttet i HUD:en
  const face = $('#hud-face');
  let faceKey = '';
  setInterval(() => {
    const k = JSON.stringify(A.avatar?.look || 0);
    if (k === faceKey) return;
    faceKey = k;
    face.replaceChildren(avatarPortrait(A.avatar, 30));
  }, 800);

  requestAnimationFrame(tick);
}

// Bilden i höjdled (fyll-läget): är den högre än skärmen beskärs den – mest upptill (väggkonst;
// golvet, disken och dörren nertill behålls). I hemmet och i jobben utan egen kamera i höjdled
// följer beskärningen i stället figuren: på telefonen (särskilt i NÄRA) syns då disken när man
// står vid den och borden när man går ner (Carl 2026-09-30, Burgarbaren: "sakerna på disken …
// fastnar bakom"). Butikerna, bion och vårdcentralen/incheckningen/verkstaden har egna kameror
// som läser A.view.safe – där står beskärningen still (annars följer två kameror samtidigt).
// Flyttas i hela device-pixlar – bilden förblir skarp.
const OWN_CAM_Y = new Set(['jobbvard', 'jobbincheck', 'jobbverkstad']);
const followsY = (n) => n === 'koket' || n === 'room' || n === 'visit' || n === 'bling' || (n.startsWith('jobb') && !OWN_CAM_Y.has(n));   // (bling: ateljébordet längst ner i BLING BLING)
function followCrop(dt) {
  const c = A.view.crop; if (!c) return;
  const extra = Math.max(0, c.ch - c.ah);
  const cap = WIDE[A.sceneName] || A.scene?.viewMax || null;
  const y = extra > 0.5 && A.scene && followsY(A.sceneName) && (!cap || cap.h <= DESIGN_H) ? (A.scene.camY ?? A.scene.worldY) : null;   // (köket: camY följer pilen)
  let f = 0.7;
  if (Number.isFinite(y)) {
    const vis = c.rows * c.ah / c.ch; // synliga rader
    f = Math.max(0, Math.min(1, (y - c.oy - 18 - vis / 2) / Math.max(1, c.rows - vis))); // (figurens mitt ≈ 18 px ovanför fötterna)
  }
  const snap = c.f == null || !dt || c.scene !== A.scene;
  c.scene = A.scene;
  c.f = snap ? f : c.f + (f - c.f) * Math.min(1, dt * 4);
  const dpr = window.devicePixelRatio || 1;
  const cropT = Math.round(extra * c.f * dpr) / dpr, cropB = extra - cropT;
  const top = (c.stripCss - cropT + Math.max(0, c.ah - c.ch) / 2) + 'px';
  if (top !== c.top) { c.top = top; cv.style.top = top; }
  A.view.safe.y0 = Math.ceil(cropT / c.ch * A.H); A.view.safe.y1 = A.H - Math.ceil(cropB / c.ch * A.H);
}

// ---------- loopen ----------
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (A.scene) {
    if (!modalOpen() && !isMenuOpen() && !A.sceneName.startsWith('jobb') && A.sceneName !== 'koket' && !A.scene.dockskap) {   // (i köket räknar Game.cook tiden; i Dockskåpet står spelet still)
      A.game.tickReal(dt);
      if (worldFolksHere(A).length) A.game.kompisTid(dt * REALTIME_RATE);              // kompisar i närheten gör en glad
    }
    A.scene.update?.(dt);
    followCrop(dt);
    worldTick(A, A.scene.worldX ?? null, dt);
    recTick(A, dt); // bakgrundsljudet där man är + musiken (tyst före första klicket, vid mute och i dold flik)
    hemMusikTick(A); // filmlåtarna man satt på hemma (de andra låtarna går via musiken ovan)
    festTick(A);     // 🎉 festen: tiden, lyckan, slutet (och besökarnas glädje)
    guideTick(A, dt); // 🧭 startguiden bockar av stegen när de händer
    rawSetTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#14121a';
    ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.imageSmoothingEnabled = false;
    if (A.view.boxed) {
      drawSurround();
      ctx.save();
      ctx.beginPath();
      ctx.rect(A.view.boxX * A.pxs, A.view.boxY * A.pxs, A.W * A.pxs, A.H * A.pxs);
      ctx.clip();
      A.scene.draw(ctx);
      ctx.restore();
    } else {
      A.scene.draw(ctx);
      ritaKanter();
    }
    if (isPixHud() && !A.attract && !A.scene.dockskap) drawPixHud(ctx, A);
  }
  renderHud();
  checkCollapse();
  if (!modalOpen()) checkWin();
  requestAnimationFrame(tick);
}

boot();
window.SF = A; // för tester i konsolen
