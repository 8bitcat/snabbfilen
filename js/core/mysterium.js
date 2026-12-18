// 🕵️ MYSTERIET I PIXELSTADEN – tio fall i tur och ordning över hela staden (FALL nedan; spelarönskemål 18 dec: «förnyas»,
// Carl: «gör 10 mysterier över hela staden»): Kattstatyns krona, Spöket på museet, Brevet utan avsändare, Den gyllene
// karusellhästen, Pingvinen som rymde, Filmrullen som försvann, Fyrens släckta ljus, Bollen från 1958, Den vinnande
// teckningen och Kaninen som skulle flyga. Ett steg ligger i en scen ('bio') eller en stadsdel ('d:villa', 'parken').
// Efter det sista börjar det första om. Fall 1: sju kapitel, ett
// nytt varje dag från kl. 6 (samma dygn som presenterna, js/core/presenter.js dagNu) – så att man vill komma tillbaka.
//   Kronan på bronskatten i Tassbacken är borta. Ledtrådarna leder via kattcaféet, BLING BLING, Sjöboden och
//   pantbanken till de höga träden i Parken – där en skata samlar allt som glittrar i sitt bo. Ingen skurk: man byter
//   till sig kronan med en glitterknapp och lämnar tillbaka den.
// Stegen (ett kapitel = några steg på samma eller olika platser):
//   prata  – ett vittne berättar (öppnas av sig själv när man kommer till platsen)
//   leta   – letaspelet: en ren ögonblicksbild av platsen (foto.js ogonblicksbild) med ledtråden och två falska spår
//            gömda i bilden – tryck på ledtråden (efter en stund glimmar den till)
//   svara  – en fråga i anteckningsboken: dra en slutsats av ledtrådarna (fel svar = prova igen)
//   foto   – ta en bild med 📷 Kamera på platsen (foto.js efterFoto) → bilden av boet visas
//   skatan – bytet i Parken: lägg fram glitterknappen
// 🔍 Mysteriet i mobilen = anteckningsboken: kapitlen, vad man ska göra nu, ledtrådarna man hittat – och knappen för
// steget när man står på rätt plats. "NY" på appen när ett kapitel väntar. Sista kapitlet: 1 000 kr och meriten
// 🕵️ Mästerdetektiv i troféskåpet (game.js merit 'mysterium').
// Sparas i g.mysterium = { kap, steg, klar (dagen då senaste kapitlet blev klart), hittat: [ledtrådar] }.
import { $t, $n } from './i18n.js';
import { openModal, closeModal, toast, esc, modalOpen } from './ui.js';
import { play } from './sound.js';
import { avatarPortrait } from './avatar.js';
import { dagNu } from './presenter.js';
import { foto } from './fotolage.js';
import { ogonblicksbild, efterFoto } from './foto.js';
import { SAKER, SKRAP, ritaKarta, sakURL, ritaBoet } from './mysterium-art.js';
import { fmt } from '../game.js';

// ---------- vittnena ----------
// lok: vittnet har ett eget namn på andra språk (tools/i18n/namn.<lang>.json – samma person som i resten av spelet,
// t.ex. Fia = Sophie på engelska). De andra heter samma sak överallt (Sixten är taxen i namnlistorna, därför inte han).
const vemNamn = (v) => (v.lok ? $t(v.namn) : v.namn);
const VEM = {
  gunnel: { namn: $n('Gunnel'), lok: true, titel: $t('parkvakten i Tassbacken'), look: { skin: '#f1c7a3', hair: '#c8c4cf', style: 'bun', top: 'tee', shirt: '#2f7a3e', cap: '#2f7a3e', glasses: true, pants: '#4a4452' } },
  fia: { namn: $n('Fia'), lok: true, titel: $t('på kattcaféet'), look: { skin: '#d89a72', hair: '#d19a1c', style: 'ponytail', top: 'tee', shirt: '#f08a2a', apron: true, pants: '#2d3a5c' } },
  nova: { namn: 'Nova', titel: $t('i BLING BLING-ateljén'), look: { skin: '#f1c7a3', hair: '#ff9cc4', style: 'long', top: 'tee', shirt: '#9a6ad8', pants: '#2d3a5c' } },
  saga: { namn: $n('Saga'), lok: true, titel: $t('fiskar vid Sjöboden'), look: { skin: '#a0643c', hair: '#1e1a24', style: 'curly', top: 'tee', shirt: '#f4f1ea', cap: '#2a5aa8', pants: '#4a8de0' } },
  pelle: { namn: 'Pelle', titel: $t('på pantbanken'), look: { skin: '#f1c7a3', hair: '#4a2c18', style: 'short', top: 'tee', shirt: '#7a4a2a', glasses: true, beard: true, pants: '#1e1a24' } },
  // fall 2: Spöket på museet
  holger: { namn: 'Holger', titel: $t('vakten på museet'), look: { skin: '#f1c7a3', hair: '#8a8494', style: 'short', top: 'tee', shirt: '#2a3a6a', cap: '#2a3a6a', beard: true, pants: '#1e1a24' } },
  lisen: { namn: 'Lisen', titel: $t('på biblioteket'), look: { skin: '#e0a97f', hair: '#7a3a1a', style: 'bun', top: 'tee', shirt: '#4a8a5a', glasses: true, pants: '#4a4452' } },
  sixten: { namn: 'Sixten', titel: $t('sotaren i Gamla stan'), look: { skin: '#f1c7a3', hair: '#1e1a24', style: 'short', top: 'tee', shirt: '#26222c', cap: '#26222c', pants: '#26222c' } },
  vera: { namn: 'Vera', titel: $t('veterinären i Tassbacken'), look: { skin: '#a0643c', hair: '#1e1a24', style: 'ponytail', top: 'tee', shirt: '#f4f1ea', glasses: true, pants: '#4a8de0' } },
  maja: { namn: $n('Maja'), lok: true, titel: $t('på djurhemmet'), look: { skin: '#f1c7a3', hair: '#d19a1c', style: 'curly', top: 'tee', shirt: '#e04848', apron: true, pants: '#2d3a5c' } },
  // fall 3: Brevet utan avsändare
  ture: { namn: 'Ture', titel: $t('fyrvaktaren på Solön'), look: { skin: '#d89a72', hair: '#f4f1ea', style: 'short', top: 'tee', shirt: '#2a5aa8', cap: '#1e1a24', beard: true, pants: '#1e1a24' } },
  bertil: { namn: $n('Bertil'), lok: true, titel: $t('bagaren på kvällsmarknaden'), look: { skin: '#f1c7a3', hair: '#c8a070', style: 'short', top: 'tee', shirt: '#f4f1ea', apron: true, pants: '#4a4452' } },
  // fall 4–10
  rut: { namn: 'Rut', titel: $t('tivolichefen på Pixelberg'), look: { skin: '#f1c7a3', hair: '#e04848', style: 'curly', top: 'tee', shirt: '#9a6ad8', pants: '#1e1a24' } },
  kenta: { namn: $n('Kenta'), lok: true, titel: $t('mekanikern i GARAGET'), look: { skin: '#d89a72', hair: '#1e1a24', style: 'short', top: 'tee', shirt: '#2a5aa8', cap: '#d9433b', pants: '#2a5aa8' } },
  ivar: { namn: 'Ivar', titel: $t('karusellbyggaren i Villaområdet'), look: { skin: '#f1c7a3', hair: '#f4f1ea', style: 'short', top: 'tee', shirt: '#a8703e', beard: true, glasses: true, pants: '#4a4452' } },
  ali: { namn: 'Ali', titel: $t('djurskötaren i Djurparken'), look: { skin: '#a0643c', hair: '#1e1a24', style: 'short', top: 'tee', shirt: '#2f7a3e', cap: '#2f7a3e', pants: '#7a4a2a' } },
  goran: { namn: 'Göran', titel: $t('fiskhandlaren i Fiskehamnen'), look: { skin: '#f1c7a3', hair: '#c8a070', style: 'short', top: 'tee', shirt: '#f4f1ea', apron: true, beard: true, pants: '#2a5aa8' } },
  linnea: { namn: 'Linnea', titel: $t('badvakten i simhallen'), look: { skin: '#e0a97f', hair: '#d19a1c', style: 'ponytail', top: 'tee', shirt: '#e04848', pants: '#e04848' } },
  stina: { namn: 'Stina', titel: $t('liftskötaren i skidbacken'), look: { skin: '#f1c7a3', hair: '#7a3a1a', style: 'long', top: 'tee', shirt: '#2a5aa8', cap: '#e04848', pants: '#1e1a24' } },
  bosse: { namn: 'Bosse', titel: $t('maskinisten på bion'), look: { skin: '#f1c7a3', hair: '#4a2c18', style: 'short', top: 'tee', shirt: '#26222c', glasses: true, pants: '#1e1a24' } },
  mehmet: { namn: 'Mehmet', titel: $t('på kebaben'), look: { skin: '#d89a72', hair: '#1e1a24', style: 'short', top: 'tee', shirt: '#f4f1ea', apron: true, beard: true, pants: '#4a4452' } },
  nadia: { namn: 'Nadia', titel: $t('i filmklubben på Pixelhögskolan'), look: { skin: '#a0643c', hair: '#1e1a24', style: 'curly', top: 'tee', shirt: '#f08a2a', glasses: true, pants: '#2d3a5c' } },
  kim: { namn: 'Kim', titel: $t('i elektronikbutiken'), look: { skin: '#f1c7a3', hair: '#4a8de0', style: 'short', top: 'tee', shirt: '#26222c', pants: '#2d3a5c' } },
  rolf: { namn: 'Rolf', titel: $t('vaktmästaren på Arenan'), look: { skin: '#f1c7a3', hair: '#8a8494', style: 'short', top: 'tee', shirt: '#46a35a', cap: '#46a35a', pants: '#1e1a24' } },
  sune: { namn: 'Sune', titel: $t('på bänken vid lekplatsen'), look: { skin: '#f1c7a3', hair: '#f4f1ea', style: 'short', top: 'tee', shirt: '#7a4a2a', cap: '#4a4452', glasses: true, pants: '#4a4452' } },
  jonna: { namn: 'Jonna', titel: $t('i närbutiken'), look: { skin: '#e0a97f', hair: '#ff9cc4', style: 'ponytail', top: 'tee', shirt: '#d9433b', pants: '#1e1a24' } },
  leo: { namn: 'Leo', titel: $t('vid fotbollsburen'), look: { skin: '#d89a72', hair: '#4a2c18', style: 'short', top: 'tee', shirt: '#46a35a', pants: '#1e1a24' } },
  ella: { namn: 'Ella', titel: $t('i Leksakslådan'), look: { skin: '#f1c7a3', hair: '#d19a1c', style: 'bun', top: 'tee', shirt: '#f0a030', pants: '#2d3a5c' } },
  holm: { namn: 'Holm', titel: $t('marknadshandlaren i Linnéstaden'), look: { skin: '#f1c7a3', hair: '#7a4a2a', style: 'short', top: 'tee', shirt: '#2f7a3e', apron: true, beard: true, pants: '#4a4452' } },
  amira: { namn: 'Amira', titel: $t('vid incheckningen på flygplatsen'), look: { skin: '#a0643c', hair: '#1e1a24', style: 'bun', top: 'tee', shirt: '#2a5aa8', pants: '#2a5aa8' } },
  gustav: { namn: 'Gustav', titel: $t('bonden ute på landet'), look: { skin: '#f1c7a3', hair: '#c8a070', style: 'short', top: 'tee', shirt: '#d9433b', cap: '#2f7a3e', beard: true, pants: '#2a5aa8' } },
  lova: { namn: 'Lova', titel: $t('i Villaområdet'), look: { skin: '#f1c7a3', hair: '#e0a02a', style: 'ponytail', top: 'tee', shirt: '#ff9cc4', pants: '#4a8de0' } },
};
const PLATS = { tassbacken: $t('Tassbacken'), kattcafe: $t('kattcaféet i Tassbacken'), bling: $t('BLING BLING i Linnéstaden'), sjoboden: $t('Sjöboden vid piren'), pantbank: $t('pantbanken'), parken: $t('Parken (fontänen och de höga träden)') };
const SAK_NAMN = { fjader: $t('En svartvit fjäder'), glitter: $t('Glitter på fönsterbrädan'), parla: $t('En tappad pärla'), spar: $t('Fågelspår i sanden'), knapp: $t('Glitterknappen'), krona: $t('Kattstatyns krona'),
  notskal: $t('Nötskal vid riddarhjälmen'), tugg: $t('Ett gnagt papper'), tass: $t('Små spår på taket'), holk: $t('Holken från djurhemmet'),
  kuvert: $t('Det rosa kuvertet'), mjol: $t('Mjöl på lånekortet'), blomma: $t('En strandviol'), penna: $t('Den rosa pennan'),
  guldflaga: $t('En flaga guldfärg'), pensel: $t('En pensel med guldfärg'), sagspan: $t('Sågspån från Ivars garage'),
  simfot: $t('Blöta spår med simhud'), fjall: $t('Fiskfjäll på marken'), sill: $t('En sill från Göran'),
  filmbit: $t('En remsa film'), kvitto: $t('Budets kvitto'), ugglefj: $t('En brunprickig fjäder'), lock: $t('Locket till strömbrytaren'),
  grasfla: $t('Gräsfläckar på glaset'), snore: $t('Ett läderskosnöre'), krita: $t('Färg och tejp på dörrkarmen'),
  riven: $t('Ett hörn av teckningen'), teckning: $t('Vinnarteckningen'), morot: $t('En halväten morot'), pals: $t('Vit päls med en brun fläck') };
const SKRAP_NAMN = { lov: $t('🍂 Bara ett löv.'), sten: $t('🪨 Bara en sten.'), papper: $t('📄 Bara ett skrynkligt papper.') };

// ---------- kapitlen ----------
export const KAPITEL = [
  { titel: $t('Kronan är borta!'), steg: [
    { typ: 'prata', plats: 'tassbacken', vem: 'gunnel', mal: $t('Gå till Tassbacken och prata med parkvakten Gunnel vid kattstatyn.'),
      text: [$t('Åh, tur att du kom! Kronan på kattstatyn är BORTA!'), $t('I går kväll satt den där som vanligt. I morse var den bara … borta. Ingen har sett något.'), $t('Kan du hjälpa mig? Titta dig omkring – det kanske finns ledtrådar.')] },
    { typ: 'leta', plats: 'tassbacken', sak: 'fjader', mal: $t('Leta efter ledtrådar i Tassbacken.') },
    { typ: 'svara', mal: $t('Fundera på fjädern.'), fraga: $t('En svartvit fjäder med blågrön glans … Var kommer den ifrån, tror du?'),
      svar: [$t('Från en fågel'), $t('Från en kudde'), $t('Från en hatt')], sen: $t('En fågel! Men vilken? Och vad skulle en fågel med en krona till? Det här måste vi ta reda på.') },
  ] },
  { titel: $t('Vittnet på kattcaféet'), steg: [
    { typ: 'prata', plats: 'kattcafe', vem: 'fia', mal: $t('Gå till kattcaféet i Tassbacken och fråga Fia om hon har sett något.'),
      text: [$t('Kronan? Oj då! Vänta … i morse, precis när solen gick upp, blev katterna HELT galna.'), $t('De jamade och hoppade mot fönstret. Något flög förbi där ute – något som blänkte i solen!'), $t('Titta vid fönstret om du vill.')] },
    { typ: 'leta', plats: 'kattcafe', sak: 'glitter', mal: $t('Leta efter ledtrådar på kattcaféet.') },
    { typ: 'svara', mal: $t('Fundera på det Fia såg.'), fraga: $t('Katterna såg något flyga förbi i gryningen. Vad var det som blänkte?'),
      svar: [$t('Något glittrigt som någon bar på'), $t('Ett flygplan'), $t('En regnbåge')], sen: $t('Något glittrigt flög förbi – precis som kronan. Någon flyger omkring med blanka saker!') },
  ] },
  { titel: $t('Fler saker försvinner'), steg: [
    { typ: 'prata', plats: 'bling', vem: 'nova', mal: $t('Gå till BLING BLING i Linnéstaden och prata med Nova.'),
      text: [$t('Har det försvunnit en krona? Hos MIG har det försvunnit tre pärlor!'), $t('De låg på fönsterbänken medan jag gjorde ett halsband. Fönstret stod på glänt …'), $t('När jag vände mig om var de borta. Bara ett litet ljud – flaxande?')] },
    { typ: 'leta', plats: 'bling', sak: 'parla', mal: $t('Leta efter ledtrådar i BLING BLING.') },
    { typ: 'svara', mal: $t('Jämför ledtrådarna.'), fraga: $t('Kronan, glittret och pärlorna. Vad har de gemensamt?'),
      svar: [$t('De glittrar och blänker'), $t('De är gjorda av choklad'), $t('De är gröna')], sen: $t('Alla blänker! Tjuven gillar bara saker som glittrar. Och den kan flyga …') },
  ] },
  { titel: $t('Fiskarens blanka drag'), steg: [
    { typ: 'prata', plats: 'sjoboden', vem: 'saga', mal: $t('Gå till Sjöboden vid piren och prata med Saga.'),
      text: [$t('Mitt fiskedrag är borta! Det blanka, det bästa jag har.'), $t('Jag la det på bryggan en sekund. Då kom en fågel med lång stjärt, svartvit, och bara – SNAPP!'), $t('Den lämnade spår efter sig i sanden.')] },
    { typ: 'leta', plats: 'sjoboden', sak: 'spar', mal: $t('Leta efter spåren vid Sjöboden.') },
    { typ: 'svara', mal: $t('Vilken fågel är det?'), fraga: $t('Svartvita fjädrar, en lång blågrön stjärt – och den älskar blanka saker. Vilken fågel är det?'),
      svar: [$t('En skata'), $t('En mås'), $t('En duva')], sen: $t('En skata! Skator samlar på blanka saker och gömmer dem i sitt bo. Men var bor den?') },
  ] },
  { titel: $t('Kartan på pantbanken'), steg: [
    { typ: 'prata', plats: 'pantbank', vem: 'pelle', mal: $t('Gå till pantbanken och fråga Pelle – han vet allt om blanka saker.'),
      text: [$t('En skata, säger du? Ha! Den har varit här också – den försökte ta en ring från disken.'), $t('Folk kommer hit hela tiden och frågar efter blanka saker de tappat. Jag har prickat in dem på min karta.'), $t('Tassbacken, kattcaféet, BLING BLING, Sjöboden … titta, de ligger i en ring runt samma ställe!')] },
    { typ: 'svara', mal: $t('Titta på Pelles karta.'), fraga: $t('Platserna ligger i en ring. Vad ligger i mitten av ringen – där en skata kan ha sitt bo i ett högt träd?'),
      svar: [$t('Parken med de höga träden'), $t('Flygplatsen'), $t('Bensinmacken')], sen: $t('Parken! De högsta träden i stan står där. Om boet finns där borde man kunna se det …') },
  ] },
  { titel: $t('Boet i trädtoppen'), steg: [
    { typ: 'foto', plats: 'parken', mal: $t('Gå till Parken i stan, öppna 📷 Kamera i mobilen och ta en bild av de höga träden.') },
    { typ: 'svara', mal: $t('Hur får vi tillbaka kronan?'), fraga: $t('Där är boet – fullt av glitter, och kronan mitt i! Hur får vi tillbaka den utan att skrämma skatan?'),
      svar: [$t('Byta till oss den mot något annat blankt'), $t('Klättra upp och ta den'), $t('Skrika åt skatan')], sen: $t('Ett byte! Skator vill ha något blankt i stället. Nova på BLING BLING har säkert något glittrigt …') },
  ] },
  { titel: $t('Bytet'), steg: [
    { typ: 'prata', plats: 'bling', vem: 'nova', mal: $t('Gå till BLING BLING och fråga Nova om något blankt att byta med.'), ger: 'knapp',
      text: [$t('Ett bo fullt av glitter? Och mina pärlor där? Haha, vilken skata!'), $t('Här – ta den här glitterknappen. Den blänker mer än allt annat i hela ateljén.'), $t('Skator kan inte låta bli sådant. Lycka till!')] },
    { typ: 'skatan', plats: 'parken', mal: $t('Gå till Parken och lägg fram glitterknappen till skatan.') },
    { typ: 'prata', plats: 'tassbacken', vem: 'gunnel', mal: $t('Gå tillbaka till Tassbacken och ge kronan till Gunnel.'), slut: true, knapp: $t('👑 Ge kronan till Gunnel'),
      text: [$t('Är det … KRONAN?! Du hittade den!'), $t('En skata?! Och den bytte bort den mot en knapp? Vilken historia!'), $t('Tack, du är en riktig mästerdetektiv. Nu sitter kronan där den ska – och kattstatyn ger tur igen!')] },
  ] },
];

// 🕵️ FALL 2 – «Spöket på museet» (spelarönskemål 18 dec: «mysterieuppdragen tog slut efter skatan – gör så att de
// förnyas»). Det prasslar i museet om nätterna. Spåren leder via biblioteket, taken i Gamla stan och veterinären till en
// frusen ekorre som har gjort bo i riddarhjälmen – den får en holk från djurhemmet i ett träd i Parken.
const KAPITEL_MUSEET = [
  { titel: $t('Spöket på museet'), steg: [
    { typ: 'prata', plats: 'museum', vem: 'holger', mal: $t('Gå till museet i Gamla stan och prata med vakten Holger.'),
      text: [$t('Bra att du kom! Varje natt hör vi prassel och tassande här inne. De andra vakterna säger att det spökar!'), $t('I morse låg riddarens hjälm omkullvält. Och ingen har varit här sedan vi stängde.'), $t('Titta dig omkring, du – du har ju löst mysterier förut.')] },
    { typ: 'leta', plats: 'museum', sak: 'notskal', mal: $t('Leta efter ledtrådar på museet.') },
    { typ: 'svara', mal: $t('Fundera på nötskalen.'), fraga: $t('Nötskal vid riddarhjälmen … Vem lämnar nötskal efter sig?'),
      svar: [$t('Ett djur som äter nötter'), $t('Ett spöke'), $t('En turist med matsäck')], sen: $t('Ett djur! Spöken äter inte nötter. Men hur kommer ett djur in i ett museum?') },
  ] },
  { titel: $t('Gnaget i biblioteket'), steg: [
    { typ: 'prata', plats: 'bibliotek', vem: 'lisen', mal: $t('Gå till biblioteket i Gamla stan och fråga Lisen om hon har märkt något.'),
      text: [$t('Konstigt att du frågar! Någon har gnagt på en gammal karta i hyllan längst in.'), $t('Och om nätterna prasslar det uppe i taket – precis som på museet bredvid.'), $t('Titta gärna vid hyllan.')] },
    { typ: 'leta', plats: 'bibliotek', sak: 'tugg', mal: $t('Leta efter ledtrådar i biblioteket.') },
    { typ: 'svara', mal: $t('Titta på det gnagda papperet.'), fraga: $t('Papperet är gnagt i små, små tuggor. Vilket slags djur gnager så?'),
      svar: [$t('Ett litet djur med vassa framtänder'), $t('En fisk'), $t('En fågel med lång näbb')], sen: $t('Ett litet gnagande djur! Det verkar ta sig mellan husen i Gamla stan – kanske över taken?') },
  ] },
  { titel: $t('Spåren på taken'), steg: [
    { typ: 'prata', plats: 'gamlastan', vem: 'sixten', mal: $t('Åk till Gamla stan och prata med sotaren Sixten.'),
      text: [$t('Hej där! Jag sopar skorstenar här i Gamla stan, så jag är uppe på taken varje morgon.'), $t('Där ser jag små spår i frosten – och något rödbrunt som skuttar iväg med en buskig svans!'), $t('Spåren går rakt mot museets tak. Titta själv.')] },
    { typ: 'leta', plats: 'gamlastan', sak: 'tass', mal: $t('Leta efter spåren i Gamla stan.') },
    { typ: 'svara', mal: $t('Vem är det som skuttar på taken?'), fraga: $t('Rödbrun, buskig svans, klättrar på tak och äter nötter. Vem är det?'),
      svar: [$t('En ekorre'), $t('En räv'), $t('En katt')], sen: $t('En ekorre! Men varför bor den inne i museet och inte i ett träd?') },
  ] },
  { titel: $t('Veterinären vet'), steg: [
    { typ: 'prata', plats: 'djurklinik', vem: 'vera', mal: $t('Gå till djurkliniken i Tassbacken och fråga veterinären Vera.'),
      text: [$t('En ekorre inomhus? Det händer på vintern. De letar efter en varm plats och ett gott förråd.'), $t('De gömmer nötter överallt – i hål, i lådor … och i hjälmar, tydligen!'), $t('Har den tappat sitt bo vill den ha ett nytt. En holk högt upp i ett träd brukar hjälpa.')] },
    { typ: 'svara', mal: $t('Varför flyttade ekorren in?'), fraga: $t('Varför flyttade ekorren in i museet?'),
      svar: [$t('Den behövde ett varmt bo inför vintern'), $t('Den ville titta på tavlorna'), $t('Den var vilse på semester')], sen: $t('Den behöver ett nytt bo! På djurhemmet i Tassbacken bygger de holkar …') },
  ] },
  { titel: $t('Holken i Parken'), steg: [
    { typ: 'prata', plats: 'djurhem', vem: 'maja', mal: $t('Gå till djurhemmet i Tassbacken och fråga Maja om en holk.'), ger: 'holk',
      text: [$t('En ekorre i museet? Vad gulligt! Vi bygger holkar till djuren i stan.'), $t('Här, ta den här. Häng upp den i ett högt träd i Parken och lägg några nötter i.'), $t('Då flyttar den nog dit – i stället för in i riddarhjälmen.')] },
    { typ: 'gora', plats: 'parken', sak: 'holk', tar: 'holk', mal: $t('Gå till Parken och häng upp holken i ett av de höga träden.'), rubrik: $t('🐿️ De höga träden i Parken'),
      text: $t('Här är det högsta trädet i Parken. Grenarna når nästan ända upp till molnen.'), knapp: $t('🪵 Häng upp holken och lägg i nötter'),
      sen: $t('Det prasslar! En rödbrun ekorre skuttar ner längs stammen, tittar in i holken – och kryper in. Den stannar!'), senKnapp: $t('🐿️ Vad fint!') },
  ] },
  { titel: $t('Lugnt på museet'), steg: [
    { typ: 'prata', plats: 'museum', vem: 'holger', mal: $t('Gå tillbaka till museet och berätta för Holger.'), slut: true, knapp: $t('🏛️ Berätta för Holger'),
      text: [$t('Ingenting prasslade i natt! Hjälmen står kvar och inte ett enda nötskal på golvet.'), $t('En ekorre i en ny holk i Parken? Så spöket var en frusen ekorre!'), $t('Tack, detektiv. Vi sätter upp en skylt vid hjälmen: «Här bodde museets spöke».')] },
  ] },
];

// 💌 FALL 3 – «Brevet utan avsändare»: någon lägger brev utan namn under dörren på kattcaféet. Kanel, mjöl och en
// strandviol leder via biblioteket, fyren på Solön och kvällsmarknaden till den blyga bagarlärlingen Elsa – hennes katt
// Morris bodde hos Fia en vinter, och breven är ett tack.
const KAPITEL_BREVET = [
  { titel: $t('Brevet under dörren'), steg: [
    { typ: 'prata', plats: 'kattcafe', vem: 'fia', mal: $t('Gå till kattcaféet i Tassbacken och prata med Fia.'),
      text: [$t('Titta! Ett brev låg under dörren i morse: «Till den som är snällast mot katterna i hela stan.»'), $t('Men inget namn! Och det är tredje brevet den här veckan.'), $t('Vem skriver dem? Kuvertet ligger kvar vid kassan om du vill titta.')] },
    { typ: 'leta', plats: 'kattcafe', sak: 'kuvert', mal: $t('Leta efter kuvertet på kattcaféet.') },
    { typ: 'svara', mal: $t('Titta på kuvertet.'), fraga: $t('Kuvertet är rosa och luktar … kanel. Vad kan vi gissa om den som skrev?'),
      svar: [$t('Någon som har varit nära kanel'), $t('Någon som jobbar på bilverkstaden'), $t('Någon som bor på månen')], sen: $t('Kanel! Den som skrev har kanske bakat. Och i kuvertet låg en torkad blomma …') },
  ] },
  { titel: $t('Lånekortet'), steg: [
    { typ: 'prata', plats: 'bibliotek', vem: 'lisen', mal: $t('Gå till biblioteket i Gamla stan och visa blomman för Lisen.'),
      text: [$t('En torkad blomma? Det är en strandviol. Här växer den bara på ett ställe – vid fyren på Solön.'), $t('Och vet du vad? Någon lånar boken «Så skriver du fina brev» varje vecka.'), $t('Hon har alltid mjöl på ärmarna. Hennes lånekort ligger här på disken.')] },
    { typ: 'leta', plats: 'bibliotek', sak: 'mjol', mal: $t('Leta efter lånekortet i biblioteket.') },
    { typ: 'svara', mal: $t('Mjöl och kanel …'), fraga: $t('Mjöl på lånekortet och kanel på kuvertet. Vem kan det vara?'),
      svar: [$t('Någon som bakar'), $t('En brandman'), $t('En fotbollsspelare')], sen: $t('En bagare! Och violerna växer vid fyren på Solön. Dit måste vi.') },
  ] },
  { titel: $t('Violerna vid fyren'), steg: [
    { typ: 'prata', plats: 'solon', vem: 'ture', mal: $t('Åk färjan till Solön och prata med fyrvaktaren Ture.'),
      text: [$t('Violer? Ja, varje morgon när första färjan kommer plockar en ung tjej violer här vid fyren.'), $t('Hon har förkläde och en korg med bullar som luktar så gott att måsarna följer efter.'), $t('Hon sa att hon jobbar på kvällsmarknaden i Gamla stan.')] },
    { typ: 'leta', plats: 'solon', sak: 'blomma', mal: $t('Leta efter violerna på Solön.') },
    { typ: 'svara', mal: $t('Var finns tjejen med bullkorgen?'), fraga: $t('Var kan vi hitta tjejen med bullkorgen?'),
      svar: [$t('På kvällsmarknaden i Gamla stan'), $t('På flygplatsen'), $t('I skidbacken')], sen: $t('Kvällsmarknaden! Brödståndet där säljer kanelbullar.') },
  ] },
  { titel: $t('Bagarens lärling'), steg: [
    { typ: 'prata', plats: 'gamlastan', vem: 'bertil', mal: $t('Åk till Gamla stan och prata med bagaren Bertil.'),
      text: [$t('Elsa? Ja, hon är min lärling. Duktig! Men så blyg att hon nästan aldrig säger något.'), $t('Hon skriver mycket i en liten bok med en rosa penna. Och hon har en gammal katt som heter Morris.'), $t('Hon glömde pennan här i går, förresten.')] },
    { typ: 'leta', plats: 'gamlastan', sak: 'penna', mal: $t('Leta efter Elsas penna i Gamla stan.') },
    { typ: 'svara', mal: $t('Varför inget namn?'), fraga: $t('Rosa bläck – samma som i breven! Varför skriver Elsa brev till Fia utan att skriva sitt namn?'),
      svar: [$t('Hon är för blyg för att säga tack'), $t('Hon vill lura Fia'), $t('Hon övar på att stava')], sen: $t('Hon är blyg! Fia tog hand om hennes katt Morris en gång – kanske vill hon säga tack. Vi berättar för Fia.') },
  ] },
  { titel: $t('Ett tack från Elsa'), steg: [
    { typ: 'prata', plats: 'kattcafe', vem: 'fia', mal: $t('Gå tillbaka till kattcaféet och berätta för Fia.'), slut: true, knapp: $t('💌 Berätta för Fia'),
      text: [$t('Elsa? Lilla Elsa med katten Morris? Han bodde hos oss en hel vinter när hon var sjuk!'), $t('Så breven var ett tack … Nu bjuder jag henne på fika i morgon. Och Morris får komma på besök!'), $t('Tack, detektiv – det här var det finaste mysteriet hittills.')] },
  ] },
];

// 🎠 FALL 4 – «Den gyllene karusellhästen» (Pixelberg → Garaget → pantbanken → Villaområdet): den gamla
// karusellbyggaren Ivar har lånat hästen för att måla om den till tivolits 50-årsdag.
const KAPITEL_KARUSELL = [
  { titel: $t('Hästen som försvann'), steg: [
    { typ: 'prata', plats: 'pixelberg', vem: 'rut', mal: $t('Åk till tivolit Pixelberg och prata med tivolichefen Rut.'),
      text: [$t('Har du hört? Den gyllene hästen på karusellen är BORTA!'), $t('Den har stått där i femtio år. I går kväll fanns den, i morse var det bara ett tomt hål.'), $t('Snälla, titta dig omkring vid karusellen.')] },
    { typ: 'leta', plats: 'pixelberg', sak: 'guldflaga', mal: $t('Leta efter ledtrådar vid karusellen.') },
    { typ: 'svara', mal: $t('Fundera på guldflagan.'), fraga: $t('En liten flaga gammal guldfärg. Var tar man med sig saker som ska målas om?'),
      svar: [$t('Till en verkstad'), $t('Till simhallen'), $t('Till bion')], sen: $t('En verkstad! Någon kanske vill måla om hästen. Garaget i förorten har stora verktyg …') },
  ] },
  { titel: $t('Färg i garaget'), steg: [
    { typ: 'prata', plats: 'fordon', vem: 'kenta', mal: $t('Gå till GARAGET i förorten och fråga mekanikern Kenta.'),
      text: [$t('En häst? Haha, nej, jag lagar mopeder. Men vänta …'), $t('I går kväll lånade en gammal farbror min stora kärra. Han luktade nymålat och hade sågspån i skägget.'), $t('Han glömde något på bänken.')] },
    { typ: 'leta', plats: 'fordon', sak: 'pensel', mal: $t('Leta efter det farbrorn glömde i garaget.') },
    { typ: 'svara', mal: $t('Vem är farbrorn?'), fraga: $t('En pensel med guldfärg och sågspån i skägget. Vem tror du att farbrorn är?'),
      svar: [$t('Någon som bygger saker av trä'), $t('En astronaut'), $t('En kock')], sen: $t('En snickare! Kanske den som en gång byggde karusellen? Pelle på pantbanken vet allt om gamla saker.') },
  ] },
  { titel: $t('Karusellbyggaren'), steg: [
    { typ: 'prata', plats: 'pantbank', vem: 'pelle', mal: $t('Gå till pantbanken och fråga Pelle om den som byggde karusellen.'),
      text: [$t('Karusellen på Pixelberg? Den byggde Ivar för femtio år sedan. Varje häst snidade han för hand.'), $t('Han kommer hit ibland och tittar på gamla verktyg. Han älskar den gyllene hästen mest av alla.'), $t('Ivar bor i ett gult hus i Villaområdet.')] },
    { typ: 'svara', mal: $t('Var finns Ivar?'), fraga: $t('Var ska vi leta efter Ivar?'),
      svar: [$t('I Villaområdet'), $t('På flygplatsen'), $t('Under bron')], sen: $t('Villaområdet! Där bor han i ett gult hus.') },
  ] },
  { titel: $t('Det gula huset'), steg: [
    { typ: 'prata', plats: 'd:villa', vem: 'ivar', mal: $t('Gå till Villaområdet och leta upp Ivar.'),
      text: [$t('Oj, du har hittat mig! Ja, hästen står här i mitt garage.'), $t('Tivolit fyller femtio år på söndag. Jag ville måla om den i guld, som den var när den var ny – en överraskning!'), $t('Men jag glömde visst att säga till Rut …')] },
    { typ: 'leta', plats: 'd:villa', sak: 'sagspan', mal: $t('Titta på hästen i Ivars garage.') },
    { typ: 'svara', mal: $t('Vad gör vi nu?'), fraga: $t('Hästen glänser som ny. Vad gör vi nu?'),
      svar: [$t('Berättar för Rut och kör tillbaka den i tid'), $t('Gömmer den ännu bättre'), $t('Säljer den på pantbanken')], sen: $t('Vi berättar för Rut! Då blir det ingen oro – bara en överraskning.') },
  ] },
  { titel: $t('Femtioårsdagen'), steg: [
    { typ: 'prata', plats: 'pixelberg', vem: 'rut', mal: $t('Åk tillbaka till Pixelberg och berätta för Rut.'), slut: true, knapp: $t('🎠 Berätta för Rut'),
      text: [$t('Ivar? Gamla Ivar som byggde karusellen? Och han har gjort den guldig igen?'), $t('Vi ställer hästen längst fram på femtioårsfesten – och Ivar får åka först!'), $t('Tack, detektiv. Du får åka gratis hela kvällen.')] },
  ] },
];

// 🐧 FALL 5 – «Pingvinen som rymde» (Djurparken → Fiskehamnen → Simhallen → Skidbacken): pingvinen Pingo längtade
// efter snö och is och tog sig till pulkabacken.
const KAPITEL_PINGVIN = [
  { titel: $t('En pingvin fattas'), steg: [
    { typ: 'prata', plats: 'djurparken', vem: 'ali', mal: $t('Åk till Djurparken och prata med djurskötaren Ali.'),
      text: [$t('Det är kris! Vår minsta pingvin, Pingo, är borta från pingvinhuset.'), $t('Grinden stod på glänt i morse. Han är nyfiken – han har alltid velat se världen.'), $t('Titta vid pingvinhuset, det kanske finns spår.')] },
    { typ: 'leta', plats: 'djurparken', sak: 'simfot', mal: $t('Leta efter spår i Djurparken.') },
    { typ: 'svara', mal: $t('Titta på spåren.'), fraga: $t('Blöta spår med simhud mellan tårna. Vad är Pingo för slags djur?'),
      svar: [$t('En fågel som simmar men inte flyger'), $t('En fisk med ben'), $t('En liten björn')], sen: $t('En fågel som simmar! Pingviner äter fisk. Var finns det mycket fisk i stan?') },
  ] },
  { titel: $t('Sillen i hamnen'), steg: [
    { typ: 'prata', plats: 'hamnen', vem: 'goran', mal: $t('Åk till Fiskehamnen och fråga fiskhandlaren Göran.'), ger: 'sill',
      text: [$t('Fisk? I morse var tre sillar borta ur lådan, och det låg fjäll ända bort till bussen!'), $t('Något svartvitt vaggade iväg – jag trodde att det var en servitör.'), $t('Här, ta en sill. Den som letar efter en pingvin kan behöva den.')] },
    { typ: 'leta', plats: 'hamnen', sak: 'fjall', mal: $t('Leta efter fjällen i Fiskehamnen.') },
    { typ: 'svara', mal: $t('Vad vill Pingo?'), fraga: $t('Pingo har ätit sig mätt. Vad längtar en pingvin efter mest av allt?'),
      svar: [$t('Kallt vatten och is'), $t('En varm filt'), $t('En glass med strössel')], sen: $t('Kallt vatten och is! Kanske badade han någonstans först …') },
  ] },
  { titel: $t('Simmaren i simhallen'), steg: [
    { typ: 'prata', plats: 'simhall', vem: 'linnea', mal: $t('Gå till simhallen och fråga badvakten Linnea.'),
      text: [$t('Det är så konstigt. I morse simmade en liten svartvit simmare i bassängen, snabbare än alla andra!'), $t('Men vattnet var för varmt, tror jag. Han hoppade upp, skakade sig och vaggade ut.'), $t('Han gick mot bussen med skylten SKIDBACKEN.')] },
    { typ: 'svara', mal: $t('Vart tog Pingo vägen?'), fraga: $t('Var i stan finns det snö och is året om?'),
      svar: [$t('I skidbacken'), $t('På stranden'), $t('I bageriet')], sen: $t('Skidbacken! Dit måste vi – och sillen tar vi med oss.') },
  ] },
  { titel: $t('Pingvinen i pulkabacken'), steg: [
    { typ: 'prata', plats: 'skidbacken', vem: 'stina', mal: $t('Åk till skidbacken och prata med liftskötaren Stina.'),
      text: [$t('En pingvin? Ja! Han åker magpulka nerför backen, om och om igen!'), $t('Alla barnen skrattar, men han vill inte komma när man ropar.'), $t('Han kanske kommer om man har något gott?')] },
    { typ: 'gora', plats: 'skidbacken', sak: 'sill', tar: 'sill', mal: $t('Locka till dig Pingo med sillen i skidbacken.'), rubrik: $t('🐧 Pingvinen i pulkabacken'),
      text: $t('Pingo glider nerför backen på magen och bromsar i snön framför dig. Han tittar nyfiket på din ficka.'), knapp: $t('🐟 Locka med sillen'),
      sen: $t('Pingo nappar sillen, kväker belåtet och vaggar fram till dig. Han låter dig bära honom!'), senKnapp: $t('🐧 Nu går vi hem') },
  ] },
  { titel: $t('Hemma i pingvinhuset'), steg: [
    { typ: 'prata', plats: 'djurparken', vem: 'ali', mal: $t('Åk tillbaka till Djurparken med Pingo och ge honom till Ali.'), slut: true, knapp: $t('🐧 Lämna Pingo till Ali'),
      text: [$t('PINGO! Du hittade honom! Var var han?'), $t('I skidbacken? Han ville bara ha snö. Vi bygger en isrutschkana åt honom i pingvinhuset.'), $t('Tack, detektiv. Pingo får heta Detektivpingvinen från och med i dag.')] },
  ] },
];

// 🎬 FALL 6 – «Filmrullen som försvann» (bion → kebaben → Pixelhögskolan): premiärfilmen hamnade hos filmklubben
// när budet blandade ihop två lådor.
const KAPITEL_FILM = [
  { titel: $t('Ingen film till premiären'), steg: [
    { typ: 'prata', plats: 'bio', vem: 'bosse', mal: $t('Gå till bion på Söder och prata med maskinisten Bosse.'),
      text: [$t('Katastrof! Filmrullen till kvällens premiär är borta!'), $t('Den kom i en rund plåtlåda i går. Jag ställde den här, och nu är den försvunnen.'), $t('Titta dig omkring – premiären börjar i kväll!')] },
    { typ: 'leta', plats: 'bio', sak: 'filmbit', mal: $t('Leta efter ledtrådar på bion.') },
    { typ: 'svara', mal: $t('Vad är det du hittade?'), fraga: $t('En liten remsa med små bilder i rad och hål längs kanten. Vad är det?'),
      svar: [$t('En bit av filmrullen'), $t('En tågbiljett'), $t('Ett band till en present')], sen: $t('En bit av filmen! Och bredvid låg en doft av … vitlökssås?') },
  ] },
  { titel: $t('Vitlök och budcykel'), steg: [
    { typ: 'prata', plats: 'kebab', vem: 'mehmet', mal: $t('Gå till kebaben och fråga Mehmet.'),
      text: [$t('Ja, bion beställde mat i går kväll. Mitt bud hämtade två runda lådor samtidigt …'), $t('En var kebabtallrikar till bion. Den andra skulle till filmklubben på Pixelhögskolan.'), $t('Oj. Tänk om han blandade ihop dem? Kvittot ligger kvar här.')] },
    { typ: 'leta', plats: 'kebab', sak: 'kvitto', mal: $t('Leta efter kvittot på kebaben.') },
    { typ: 'svara', mal: $t('Vart tog filmen vägen?'), fraga: $t('Kvittot visar två adresser. Vart hamnade den runda plåtlådan med filmen?'),
      svar: [$t('På Pixelhögskolan'), $t('I simhallen'), $t('På flygplatsen')], sen: $t('Pixelhögskolan! Filmklubben fick filmen – och bion fick bara kebabtallrikar.') },
  ] },
  { titel: $t('Filmklubben'), steg: [
    { typ: 'prata', plats: 'universitet', vem: 'nadia', mal: $t('Gå till Pixelhögskolan och fråga Nadia i filmklubben.'),
      text: [$t('Vänta … den runda lådan var inte de gamla filmerna vi beställt?'), $t('Vi trodde att det var en överraskning och började titta i går kväll. Den var jättebra!'), $t('Oj, då är det ju bions premiärfilm. Förlåt!')] },
    { typ: 'svara', mal: $t('Vad gör vi nu?'), fraga: $t('Premiären börjar snart. Vad gör vi?'),
      svar: [$t('Springer tillbaka med filmen till bion'), $t('Tittar klart först'), $t('Låter den ligga kvar')], sen: $t('Tillbaka till bion – snabbt! Nadia följer med och ber om ursäkt.') },
  ] },
  { titel: $t('Premiären'), steg: [
    { typ: 'prata', plats: 'bio', vem: 'bosse', mal: $t('Gå tillbaka till bion med filmen till Bosse.'), slut: true, knapp: $t('🎬 Ge filmen till Bosse'),
      text: [$t('FILMEN! Med fem minuter kvar!'), $t('En budcykel och två runda lådor? Ha! Det är ju nästan en film i sig.'), $t('Filmklubben får sitta längst fram i kväll – och du med, detektiv.')] },
  ] },
];

// 🦉 FALL 7 – «Fyrens släckta ljus» (Solön → Sjöboden → elektronikbutiken): ugglungar i fyrens lamprum trycker på
// strömbrytaren varje natt.
const KAPITEL_FYREN = [
  { titel: $t('Mörkt i fyren'), steg: [
    { typ: 'prata', plats: 'solon', vem: 'ture', mal: $t('Åk färjan till Solön och prata med fyrvaktaren Ture.'),
      text: [$t('Varje natt, precis vid midnatt, slocknar fyren. Båtarna ser ingenting!'), $t('Jag tänder den igen, och en timme senare – mörkt igen.'), $t('Någonting är där uppe. Titta dig omkring vid fyren.')] },
    { typ: 'leta', plats: 'solon', sak: 'ugglefj', mal: $t('Leta efter ledtrådar vid fyren.') },
    { typ: 'svara', mal: $t('Fundera på fjädern.'), fraga: $t('En mjuk, brunprickig fjäder. Vilken fågel flyger mest på natten?'),
      svar: [$t('En uggla'), $t('En mås'), $t('En papegoja')], sen: $t('En uggla! Men varför skulle en uggla släcka en fyr?') },
  ] },
  { titel: $t('Ljud över vattnet'), steg: [
    { typ: 'prata', plats: 'sjoboden', vem: 'saga', mal: $t('Gå till Sjöboden vid piren och fråga Saga.'),
      text: [$t('Jag fiskar ofta sent på kvällen. Över vattnet från Solön hör jag «hoo-hoo» – och små pip!'), $t('Det låter som en hel familj. Pipen kommer uppifrån, där fyrens lampa sitter.'), $t('Ugglungar som lär sig flyga, kanske?')] },
    { typ: 'svara', mal: $t('Varför fyren?'), fraga: $t('Varför har ugglorna valt fyren till sitt bo?'),
      svar: [$t('Den är hög, varm och trygg'), $t('De gillar att titta på båtar'), $t('De är rädda för mörker')], sen: $t('Hög, varm och trygg! Och små ugglungar som hoppar omkring kan råka trampa på strömbrytaren …') },
  ] },
  { titel: $t('Ett lock till brytaren'), steg: [
    { typ: 'prata', plats: 'elektronik', vem: 'kim', mal: $t('Gå till elektronikbutiken och fråga Kim om hjälp.'), ger: 'lock',
      text: [$t('Ugglor som trycker på strömbrytaren? Det har jag aldrig hört – men det går att lösa!'), $t('Här är ett genomskinligt lock. Ugglorna kan inte trycka genom det, men Ture kan fälla upp det.'), $t('Och en uggleholk bredvid lampan, så får de bo kvar i lugn och ro.')] },
    { typ: 'svara', mal: $t('Vad är bäst för ugglorna?'), fraga: $t('Ska vi jaga bort ugglorna från fyren?'),
      svar: [$t('Nej, de får bo kvar i en holk bredvid'), $t('Ja, skrämma iväg dem'), $t('Ja, släcka fyren för alltid')], sen: $t('De får bo kvar! Med locket över brytaren och en egen holk blir alla glada.') },
  ] },
  { titel: $t('Fyren lyser igen'), steg: [
    { typ: 'gora', plats: 'solon', sak: 'lock', tar: 'lock', mal: $t('Åk till Solön och sätt locket på fyrens strömbrytare.'), rubrik: $t('🦉 Uppe i fyren'),
      text: $t('Uppe i lamprummet sitter tre fluffiga ugglungar och blinkar mot dig. Strömbrytaren sitter precis där de hoppar.'), knapp: $t('🔒 Sätt på locket och häng upp holken'),
      sen: $t('Klick! Locket sitter. Ugglungarna flyttar in i holken och mamma uggla hoar nöjt. Fyren lyser över havet.'), senKnapp: $t('🦉 Vad fint!') },
    { typ: 'prata', plats: 'solon', vem: 'ture', mal: $t('Berätta för Ture vid fyren.'), slut: true, knapp: $t('💡 Berätta för Ture'),
      text: [$t('Ugglungar?! I min fyr? Och de tryckte på brytaren varje natt?'), $t('Nu har fyren både ljus och ugglor. Båtarna är trygga och ugglorna med.'), $t('Tack, detektiv. Jag döper den minsta till Detektiven.')] },
  ] },
];

// ⚽ FALL 8 – «Bollen från 1958» (Arenan → Parken → närbutiken → Förorten): Leo lånade farfars gamla matchboll – farfar
// spelade i KBK-laget 1958.
const KAPITEL_BOLLEN = [
  { titel: $t('Tomt i prisskåpet'), steg: [
    { typ: 'prata', plats: 'arenan', vem: 'rolf', mal: $t('Åk till Arenan och prata med vaktmästaren Rolf.'),
      text: [$t('Matchbollen från 1958 är borta ur prisskåpet! KBK:s finaste minne!'), $t('Skåpet var inte ens låst. Någon har bara … tagit den.'), $t('Titta vid skåpet, det kanske finns något.')] },
    { typ: 'leta', plats: 'arenan', sak: 'grasfla', mal: $t('Leta efter ledtrådar vid prisskåpet.') },
    { typ: 'svara', mal: $t('Fundera på gräset.'), fraga: $t('Små gräsfläckar på glaset, låga ner. Vem tror du har varit här?'),
      svar: [$t('Ett barn som spelar fotboll'), $t('En jätte'), $t('En fisk')], sen: $t('Ett barn som spelar fotboll! Var spelar barnen boll i stan?') },
  ] },
  { titel: $t('Lekplatsen'), steg: [
    { typ: 'prata', plats: 'parken', vem: 'sune', mal: $t('Gå till Parken och fråga Sune på bänken vid lekplatsen.'),
      text: [$t('En gammal läderboll? Ja! En pojke sparkade med en sådan här i går. Han heter Leo.'), $t('Bollen var trasig – snöret som håller ihop den hade gått av.'), $t('Han sa att han skulle köpa ett nytt snöre.')] },
    { typ: 'svara', mal: $t('Var köper man snöre?'), fraga: $t('Var kan Leo ha köpt ett nytt snöre?'),
      svar: [$t('I närbutiken i förorten'), $t('På tivolit'), $t('På bion')], sen: $t('Närbutiken i förorten! Den har allt och är öppen dygnet runt.') },
  ] },
  { titel: $t('Ett nytt snöre'), steg: [
    { typ: 'prata', plats: 'narbutik', vem: 'jonna', mal: $t('Gå till närbutiken i förorten och fråga Jonna i kassan.'),
      text: [$t('Leo? Han köpte ett läderskosnöre i morse och satt och knöt utanför i en timme.'), $t('Han sa att bollen var hans farfars och att farfar skulle bli glad.'), $t('Han tappade något när han gick.')] },
    { typ: 'leta', plats: 'narbutik', sak: 'snore', mal: $t('Leta efter det Leo tappade i närbutiken.') },
    { typ: 'svara', mal: $t('Varför tog Leo bollen?'), fraga: $t('Varför tror du att Leo tog bollen från prisskåpet?'),
      svar: [$t('Han ville laga den åt sin farfar'), $t('Han ville sälja den'), $t('Han ville gömma den')], sen: $t('Han ville laga den! Leo spelar nog i fotbollsburen i förorten.') },
  ] },
  { titel: $t('Fotbollsburen'), steg: [
    { typ: 'prata', plats: 'd:fororten', vem: 'leo', mal: $t('Gå till Förorten och leta upp Leo vid fotbollsburen.'),
      text: [$t('Ja … det är jag som tog bollen. Förlåt.'), $t('Min farfar gjorde målet med den bollen 1958! Men den var trasig, och han är så ledsen att han inte kan spela längre.'), $t('Jag ville laga den och visa honom. Nu är den hel igen!')] },
    { typ: 'svara', mal: $t('Vad gör vi nu?'), fraga: $t('Bollen är lagad. Vad är det bästa att göra nu?'),
      svar: [$t('Lämna tillbaka den och berätta om farfar'), $t('Behålla den i hemlighet'), $t('Sparka den i floden')], sen: $t('Vi lämnar tillbaka den tillsammans och berättar allt för Rolf.') },
  ] },
  { titel: $t('Avspark'), steg: [
    { typ: 'prata', plats: 'arenan', vem: 'rolf', mal: $t('Åk tillbaka till Arenan med Leo och bollen.'), slut: true, knapp: $t('⚽ Ge bollen till Rolf'),
      text: [$t('Bollen! Och den är lagad, snyggare än på femtio år.'), $t('Leos farfar gjorde målet 1958? Då ska Leo och farfar göra avsparken på nästa match!'), $t('Tack, detektiv. Du får sitta i hedersläktaren.')] },
  ] },
];

// 🖍️ FALL 9 – «Den vinnande teckningen» (Leksakslådan → skidbacken → Stora bron → Linnéstaden): vinnarteckningen i
// ritartävlingen blåste iväg, och marknadshandlaren Holm har torkat den åt den som äger den.
const KAPITEL_TECKNING = [
  { titel: $t('Vinnaren som blåste bort'), steg: [
    { typ: 'prata', plats: 'leksaker', vem: 'ella', mal: $t('Gå till Leksakslådan och prata med Ella i kassan.'),
      text: [$t('Hjälp! Vinnarteckningen i vår ritartävling är borta – prisutdelningen är i morgon!'), $t('Jag öppnade dörren för att vädra, och – VISCH – blåste den rakt ut.'), $t('Det fastnade lite tejp och färg på dörrkarmen. Titta!')] },
    { typ: 'leta', plats: 'leksaker', sak: 'krita', mal: $t('Leta efter ledtrådar i Leksakslådan.') },
    { typ: 'svara', mal: $t('Vart blåste den?'), fraga: $t('Vinden blåste kraftigt i går. Vart flyger ett papper när det blåser mycket?'),
      svar: [$t('Högt upp och långt bort med vinden'), $t('Rakt ner i en pöl'), $t('In i ett kylskåp')], sen: $t('Högt upp och långt bort! Någon högt uppe kanske såg den flyga förbi.') },
  ] },
  { titel: $t('Högt uppe i liften'), steg: [
    { typ: 'prata', plats: 'skidbacken', vem: 'stina', mal: $t('Åk till skidbacken och fråga liftskötaren Stina.'),
      text: [$t('Ett papper med en målad drake på? Ja, det flög förbi liften i går eftermiddag!'), $t('Det seglade ner mot floden, mot den stora hängbron.'), $t('Kolla där!')] },
    { typ: 'svara', mal: $t('Var landade det?'), fraga: $t('Teckningen seglade mot floden. Var ska vi leta?'),
      svar: [$t('Vid Stora bron'), $t('I simhallen'), $t('På tivolit')], sen: $t('Stora bron! Hängbron över Pixelfloden.') },
  ] },
  { titel: $t('Fastnad på bron'), steg: [
    { typ: 'leta', plats: 'd:bron', sak: 'riven', mal: $t('Gå till Stora bron och leta efter teckningen.') },
    { typ: 'svara', mal: $t('Titta på biten.'), fraga: $t('Bara ett hörn av teckningen satt fast i räcket. På baksidan står «Linnéstadens marknad». Vad betyder det?'),
      svar: [$t('Någon på marknaden i Linnéstaden har resten'), $t('Teckningen är såld'), $t('Draken har flugit iväg')], sen: $t('Någon på marknaden har resten! Till Linnéstaden.') },
  ] },
  { titel: $t('Marknaden i Linnéstaden'), steg: [
    { typ: 'prata', plats: 'd:linne', vem: 'holm', mal: $t('Gå till Linnéstaden och fråga marknadshandlaren Holm.'), ger: 'teckning',
      text: [$t('En teckning med en drake? Den flög rakt in i min äppellåda i går!'), $t('Den var lite blöt, så jag har torkat den under en tung bok. Nu är den slät igen.'), $t('Varsågod – den är för fin för att slänga.')] },
    { typ: 'svara', mal: $t('Vad gör vi med teckningen?'), fraga: $t('Holm har räddat teckningen. Vad gör vi nu?'),
      svar: [$t('Lämnar den till Ella före prisutdelningen'), $t('Hänger upp den hemma'), $t('Ritar en ny själva')], sen: $t('Till Ella, och det fort!') },
  ] },
  { titel: $t('Prisutdelningen'), steg: [
    { typ: 'prata', plats: 'leksaker', vem: 'ella', mal: $t('Gå tillbaka till Leksakslådan och ge teckningen till Ella.'), slut: true, knapp: $t('🖍️ Ge teckningen till Ella'),
      text: [$t('Teckningen! Den flög till skidbacken, bron och marknaden? Vilken resa!'), $t('Vinnaren blir så glad. Vi ramar in den och hänger den i fönstret.'), $t('Tack, detektiv. Du får välja en leksak på hyllan som tack!')] },
  ] },
];

// 🐰 FALL 10 – «Kaninen som skulle flyga» (flygterminalen → landet → djurhemmet → Villaområdet): kaninen Kalle rymde ur
// sin bur på flygplatsen innan Lova skulle flyga till sin mormor.
const KAPITEL_KANIN = [
  { titel: $t('En tom resebur'), steg: [
    { typ: 'prata', plats: 'terminal', vem: 'amira', mal: $t('Åk till flygplatsen och prata med Amira vid incheckningen.'),
      text: [$t('Åh nej, en liten flicka grät här i går. Hennes kanin Kalle rymde ur reseburen precis innan planet!'), $t('Hon fick åka hem utan honom. Vi har letat överallt i terminalen.'), $t('Titta vid incheckningen – han kanske lämnade något efter sig.')] },
    { typ: 'leta', plats: 'terminal', sak: 'morot', mal: $t('Leta efter ledtrådar i flygterminalen.') },
    { typ: 'svara', mal: $t('Vad letar Kalle efter?'), fraga: $t('En halväten morot. Vad letar en rymd kanin efter?'),
      svar: [$t('Mat och gräs att gnaga på'), $t('Ett flygplan att köra'), $t('En simbassäng')], sen: $t('Mat och gräs! Var finns det massor av grönsaker utanför stan? Ute på landet!') },
  ] },
  { titel: $t('Salladen på landet'), steg: [
    { typ: 'prata', plats: 'landet', vem: 'gustav', mal: $t('Åk till landet och fråga bonden Gustav.'),
      text: [$t('Någon har ätit upp halva salladslandet! Små, små tuggor.'), $t('I morse såg jag något vitt skutta in bakom ladan. Sedan kom en bil och stannade, och sedan var det borta.'), $t('Det satt lite päls kvar på staketet.')] },
    { typ: 'leta', plats: 'landet', sak: 'pals', mal: $t('Leta efter pälsen vid staketet på landet.') },
    { typ: 'svara', mal: $t('Vem tog Kalle?'), fraga: $t('Vit päls med en brun fläck – och en bil som stannade. Vem kan ha tagit med sig en vilsen kanin?'),
      svar: [$t('Någon snäll som lämnade den på djurhemmet'), $t('En rymdvarelse'), $t('En hungrig räv med bil')], sen: $t('Någon snäll! Hittade djur brukar lämnas på djurhemmet i Tassbacken.') },
  ] },
  { titel: $t('Djurhemmet'), steg: [
    { typ: 'prata', plats: 'djurhem', vem: 'maja', mal: $t('Gå till djurhemmet i Tassbacken och fråga Maja.'),
      text: [$t('En vit kanin med en brun fläck? Ja! En snäll dam lämnade honom här i morse.'), $t('Han har ett litet halsband med ett namn: KALLE – och en adress i Villaområdet.'), $t('Han äter morötter som en mästare.')] },
    { typ: 'svara', mal: $t('Vem äger Kalle?'), fraga: $t('Halsbandet har en adress. Vart ska Kalle?'),
      svar: [$t('Hem till Lova i Villaområdet'), $t('Till flygplatsen igen'), $t('Till Djurparken')], sen: $t('Hem till Lova i Villaområdet! Maja lånar ut en bärbur.') },
  ] },
  { titel: $t('Hem till Lova'), steg: [
    { typ: 'prata', plats: 'd:villa', vem: 'lova', mal: $t('Gå till Villaområdet och lämna Kalle hos Lova.'), slut: true, knapp: $t('🐰 Lämna Kalle till Lova'),
      text: [$t('KALLE!! Du hittade honom! Var var han?'), $t('På landet och äta sallad? Och sedan på djurhemmet? Han har rest mer än jag!'), $t('Mormor kommer hit i stället nu, så Kalle slipper flyga. Tack, detektiv!')] },
  ] },
];

// Fallen i tur och ordning – efter det sista börjar det första om (dagen efter, från kl. 6). Meriten bara första gången.
export const FALL = [
  { id: 'krona', titel: $t('Kattstatyns krona'), merit: 'mysterium', kapitel: KAPITEL,
    intro: $t('Kronan på kattstatyn i Tassbacken har försvunnit. Ett nytt kapitel varje dag – kan du lösa mysteriet?'),
    start: $t('🕵️ Något har hänt i Tassbacken! Öppna 🔍 Mysteriet i mobilen.'),
    lost: $t('🕵️ Mysteriet är löst – kronan sitter på kattstatyn igen. Du är en mästerdetektiv!'),
    slut: $t('Kronan sitter på kattstatyn igen, och hela Tassbacken pratar om dig.') },
  { id: 'museet', titel: $t('Spöket på museet'), merit: 'mysterium2', kapitel: KAPITEL_MUSEET,
    intro: $t('Det prasslar och tassar på museet i Gamla stan om nätterna. Spökar det? Ett nytt kapitel varje dag.'),
    start: $t('🕵️ Ett nytt fall! Det spökar på museet i Gamla stan – öppna 🔍 Mysteriet i mobilen.'),
    lost: $t('🕵️ Fallet är löst – museets spöke var en frusen ekorre, och nu bor den i en holk i Parken.'),
    slut: $t('Museets spöke bor i en holk i Parken nu, och vakterna sover gott igen.') },
  { id: 'brevet', titel: $t('Brevet utan avsändare'), merit: 'mysterium3', kapitel: KAPITEL_BREVET,
    intro: $t('Någon lägger brev utan namn under dörren på kattcaféet. Vem skriver dem? Ett nytt kapitel varje dag.'),
    start: $t('🕵️ Ett nytt fall! Fia på kattcaféet får hemliga brev – öppna 🔍 Mysteriet i mobilen.'),
    lost: $t('🕵️ Fallet är löst – breven var ett tack från bagarlärlingen Elsa.'),
    slut: $t('Elsa och Fia fikar tillsammans, och katten Morris får komma på besök.') },
  { id: 'karusell', titel: $t('Den gyllene karusellhästen'), merit: 'mysterium4', kapitel: KAPITEL_KARUSELL,
    intro: $t('Den gyllene hästen på karusellen i Pixelberg har försvunnit. Ett nytt kapitel varje dag.'),
    start: $t('🕵️ Ett nytt fall! Karusellhästen på Pixelberg är borta – öppna 🔍 Mysteriet i mobilen.'),
    lost: $t('🕵️ Fallet är löst – Ivar hade lånat hästen för att måla den guldig till tivolits 50-årsdag.'),
    slut: $t('Den gyllene hästen glänser längst fram på karusellen, och Ivar fick åka först.') },
  { id: 'pingvin', titel: $t('Pingvinen som rymde'), merit: 'mysterium5', kapitel: KAPITEL_PINGVIN,
    intro: $t('Den lilla pingvinen Pingo har rymt från Djurparken. Ett nytt kapitel varje dag.'),
    start: $t('🕵️ Ett nytt fall! En pingvin har rymt från Djurparken – öppna 🔍 Mysteriet i mobilen.'),
    lost: $t('🕵️ Fallet är löst – Pingo längtade efter snö och åkte magpulka i skidbacken.'),
    slut: $t('Pingo är hemma i pingvinhuset och får en egen isrutschkana.') },
  { id: 'film', titel: $t('Filmrullen som försvann'), merit: 'mysterium6', kapitel: KAPITEL_FILM,
    intro: $t('Filmrullen till bions premiär är borta – och premiären är i kväll. Ett nytt kapitel varje dag.'),
    start: $t('🕵️ Ett nytt fall! Bions premiärfilm har försvunnit – öppna 🔍 Mysteriet i mobilen.'),
    lost: $t('🕵️ Fallet är löst – budet blandade ihop två runda lådor, och filmklubben fick premiärfilmen.'),
    slut: $t('Premiären blev av, och filmklubben satt längst fram.') },
  { id: 'fyren', titel: $t('Fyrens släckta ljus'), merit: 'mysterium7', kapitel: KAPITEL_FYREN,
    intro: $t('Fyren på Solön slocknar varje natt vid midnatt. Varför? Ett nytt kapitel varje dag.'),
    start: $t('🕵️ Ett nytt fall! Fyren på Solön slocknar om nätterna – öppna 🔍 Mysteriet i mobilen.'),
    lost: $t('🕵️ Fallet är löst – ugglungar i lamprummet tryckte på strömbrytaren.'),
    slut: $t('Fyren lyser över havet, och ugglorna bor kvar i en egen holk.') },
  { id: 'bollen', titel: $t('Bollen från 1958'), merit: 'mysterium8', kapitel: KAPITEL_BOLLEN,
    intro: $t('KBK:s matchboll från 1958 är borta ur prisskåpet på Arenan. Ett nytt kapitel varje dag.'),
    start: $t('🕵️ Ett nytt fall! Den gamla matchbollen på Arenan är borta – öppna 🔍 Mysteriet i mobilen.'),
    lost: $t('🕵️ Fallet är löst – Leo lånade bollen för att laga den åt sin farfar.'),
    slut: $t('Bollen är lagad, och Leo och farfar gör avsparken på nästa match.') },
  { id: 'teckning', titel: $t('Den vinnande teckningen'), merit: 'mysterium9', kapitel: KAPITEL_TECKNING,
    intro: $t('Vinnarteckningen i Leksakslådans ritartävling har blåst iväg. Ett nytt kapitel varje dag.'),
    start: $t('🕵️ Ett nytt fall! En vinnarteckning har blåst bort – öppna 🔍 Mysteriet i mobilen.'),
    lost: $t('🕵️ Fallet är löst – teckningen flög över skidbacken och bron till marknaden i Linnéstaden.'),
    slut: $t('Teckningen hänger inramad i Leksakslådans fönster.') },
  { id: 'kanin', titel: $t('Kaninen som skulle flyga'), merit: 'mysterium10', kapitel: KAPITEL_KANIN,
    intro: $t('Kaninen Kalle rymde på flygplatsen precis innan planet. Ett nytt kapitel varje dag.'),
    start: $t('🕵️ Ett nytt fall! En kanin har rymt på flygplatsen – öppna 🔍 Mysteriet i mobilen.'),
    lost: $t('🕵️ Fallet är löst – Kalle åt sallad på landet och hamnade på djurhemmet.'),
    slut: $t('Kalle är hemma hos Lova igen, och mormor kommer på besök.') },
];
const MYST_KLAR = 1000, KAPITEL_PENGAR = 100;

let A = null;
const M = () => {
  const g = A?.game;
  if (!g) return null;
  if (!g.mysterium || typeof g.mysterium !== 'object') g.mysterium = { fall: 0, kap: 0, steg: 0, klar: '', hittat: [], losta: 0 };
  rulla(g.mysterium);
  return g.mysterium;
};
// fallet som pågår (eller nyss löstes)
const fallAv = (m) => FALL[((m?.fall | 0) % FALL.length + FALL.length) % FALL.length];
const KAP = () => fallAv(M()).kapitel;
// ett löst fall byts mot nästa dagen efter (samma dygn som kapitlen, dagNu) – efter det sista börjar det första om
function rulla(m) {
  if (!m || (m.kap | 0) < fallAv(m).kapitel.length || m.klar === dagNu()) return;
  m.fall = ((m.fall | 0) + 1) % FALL.length; m.kap = 0; m.steg = 0; m.hittat = [];
}
const steg = () => { const m = M(); return m && KAP()[m.kap]?.steg[m.steg] || null; };
export const mysteriumLost = (A0) => (A0?.game?.mysterium?.kap | 0) >= fallAv(A0?.game?.mysterium).kapitel.length;
// väntar ett kapitel (eller pågår ett)? – ny dag sedan förra kapitlet blev klart
export function kapitelVantar(A0) {
  const m = A0?.game?.mysterium || { kap: 0, steg: 0, klar: '' };
  if (A0?.game?.mysterium) rulla(m);
  if ((m.kap | 0) >= fallAv(m).kapitel.length) return false;
  return (m.steg | 0) > 0 || m.klar !== dagNu();
}
function platsOk(s) {
  if (!s?.plats || !A) return false;
  if (s.plats === 'parken') return A.sceneName === 'city' && A.scene?.distrikt?.() === 'parken';
  if (s.plats.startsWith('d:')) return A.sceneName === 'city' && A.scene?.distrikt?.() === s.plats.slice(2);   // (en stadsdel: d:villa, d:bron …)
  return A.sceneName === s.plats;
}
function framat() { const m = M(); m.steg += 1; A.game.save(); if (m.steg >= KAP()[m.kap].steg.length) kapitelKlart(); else nasta(); }
// öppna nästa steg direkt om det går (samma plats eller en fråga)
function nasta() {
  const s = steg();
  if (!s || !kapitelVantar(A)) return;
  if (s.typ === 'svara') { setTimeout(() => fraga(s), 250); return; }
  if (platsOk(s) && (s.typ === 'leta' || s.typ === 'prata' || s.typ === 'skatan' || s.typ === 'gora')) setTimeout(() => gor(s), 250);
}
function gor(s) {
  if (s.typ === 'prata') vittne(s);
  else if (s.typ === 'leta') leta(s);
  else if (s.typ === 'svara') fraga(s);
  else if (s.typ === 'skatan') skatan();
  else if (s.typ === 'gora') goraHar(s);
}

// ---------- vittnet ----------
function vittne(s) {
  const v = VEM[s.vem];
  let i = 0;
  const visa = () => {
    const sista = i >= s.text.length - 1;
    const dlg = openModal(`💬 ${esc(vemNamn(v))}`, `<div class="my-vittne"><span class="my-portratt"></span><div><small class="sp">${esc(vemNamn(v))}, ${esc(v.titel)}</small><p class="my-repl">${esc(s.text[i])}</p></div></div>`, [
      { label: sista ? (s.knapp || (s.slut ? $t('🕵️ Lös fallet') : KAP()[M().kap].steg[M().steg + 1]?.typ === 'leta' ? $t('🔍 Leta efter ledtrådar') : $t('OK'))) : $t('Vidare ▶'), cls: 'btn-go', onClick: () => {
        if (!sista) { i += 1; play('click'); visa(); return; }
        closeModal();
        if (s.ger) { const m = M(); if (!m.hittat.includes(s.ger)) m.hittat.push(s.ger); toast($t`🔍 Du fick: ${SAK_NAMN[s.ger]}`, 'good'); }
        framat();
      } },
    ], { closable: false });
    dlg.querySelector('.my-portratt').replaceWith(avatarPortrait({ name: vemNamn(v), look: v.look }, 56));
  };
  play('knock');
  visa();
}

// ---------- letaspelet ----------
async function leta(s) {
  const bild = await ogonblicksbild(A);
  if (!bild) { hittad(s); return; }
  const w = bild.width, h = bild.height, x = bild.getContext('2d');
  // ledtråden och två falska spår på olika ställen i den nedre delen av bilden (där man går)
  const fria = [];
  const plats = () => { for (let f = 0; f < 40; f++) { const p = { x: 16 + Math.floor(Math.random() * (w - 44)), y: Math.floor(h * 0.4) + Math.floor(Math.random() * (h * 0.6 - 26)) }; if (fria.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 40)) { fria.push(p); return p; } } const p = { x: 16 + fria.length * 40, y: h - 30 }; fria.push(p); return p; };
  const skrap = Object.keys(SKRAP).sort(() => Math.random() - 0.5).slice(0, 2);
  const saker = [{ id: s.sak, ratt: true, ...plats() }, ...skrap.map((id) => ({ id, ratt: false, ...plats() }))];
  mysteriumHook.leta = { saker, w, h };   // (testerna: var ledtråden ligger)
  const ren = document.createElement('canvas'); ren.width = w; ren.height = h; ren.getContext('2d').drawImage(bild, 0, 0);
  const rita = (glimt) => {
    x.drawImage(ren, 0, 0);
    for (const q of saker) ritaKarta(x, SAKER[q.id] || SKRAP[q.id], q.x, q.y);
    if (glimt) { const q = saker[0]; x.fillStyle = '#fffde0'; for (const [dx, dy] of [[-2, -2], [13, -1], [6, 13], [-3, 9]]) { x.fillRect(q.x + dx, q.y + dy - 1, 1, 3); x.fillRect(q.x + dx - 1, q.y + dy, 3, 1); } }
  };
  rita(false);
  const dlg = openModal($t('🔍 Leta efter ledtrådar'), `<p style="font-size:var(--f2);margin-top:0">${$t('Något här ser konstigt ut … Tryck på det du tror är en ledtråd!')}</p><canvas class="my-leta" width="${w}" height="${h}"></canvas>`, [
    { label: $t('Senare'), onClick: closeModal },
  ]);
  const cv = dlg.querySelector('.my-leta'), cx = cv.getContext('2d');
  cx.drawImage(bild, 0, 0);
  let t0 = performance.now(), glimt = 0;
  const tick = setInterval(() => {
    if (!document.body.contains(cv)) { clearInterval(tick); return; }
    const ga = performance.now() - t0 > 9000 && Math.floor(performance.now() / 500) % 2 === 0;   // efter nio sekunder glimmar ledtråden
    if (ga !== !!glimt) { glimt = ga ? 1 : 0; rita(ga); cx.drawImage(bild, 0, 0); }
  }, 120);
  cv.addEventListener('click', (e) => {
    const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * w, py = (e.clientY - r.top) / r.height * h;
    const traff = saker.find((q) => px >= q.x - 3 && px <= q.x + 15 && py >= q.y - 3 && py <= q.y + 15);
    if (!traff) { play('click'); return; }
    if (!traff.ratt) { play('miss'); toast(SKRAP_NAMN[traff.id] || '…'); return; }
    clearInterval(tick); closeModal(); hittad(s);
  });
}
function hittad(s) {
  const m = M();
  if (!m.hittat.includes(s.sak)) m.hittat.push(s.sak);
  play('ok');
  openModal($t('🔍 En ledtråd!'), `<div class="my-sak"><img src="${sakURL(s.sak, 5)}" alt=""></div><p style="font-size:var(--f2);text-align:center">${esc(SAK_NAMN[s.sak])}</p><p class="sp" style="font-size:var(--f1);text-align:center">${$t('Den hamnar bland ledtrådarna i 🔍 Mysteriet.')}</p>`, [
    { label: $t('Vidare ▶'), cls: 'btn-go', onClick: () => { closeModal(); framat(); } },
  ], { closable: false });
}

// ---------- frågan ----------
function fraga(s) {
  if (modalOpen()) return;
  const ord = s.svar.map((t, i) => ({ t, i })).sort(() => Math.random() - 0.5);
  const dlg = openModal($t('🕵️ Vad tror du?'), `<p style="font-size:var(--f2);margin-top:0">${esc(s.fraga)}</p>
    <div class="my-ledtradar">${M().hittat.map((id) => `<img src="${sakURL(id, 3)}" alt="" title="${esc(SAK_NAMN[id] || '')}">`).join('')}</div>
    <div class="my-svar">${ord.map((o) => `<button type="button" class="btn" data-mysvar="${o.i}">${esc(o.t)}</button>`).join('')}</div>`, [
    { label: $t('Senare'), onClick: closeModal },
  ]);
  dlg.querySelectorAll('[data-mysvar]').forEach((b) => (b.onclick = () => {
    if (+b.dataset.mysvar !== 0) { play('miss'); b.disabled = true; toast($t('🤔 Hmm, inte riktigt. Titta på ledtrådarna och prova igen!')); return; }
    play('ok');
    openModal($t('🕵️ Rätt!'), `<p style="font-size:var(--f2);margin-top:0">${esc(s.sen)}</p>`, [{ label: $t('Vidare ▶'), cls: 'btn-go', onClick: () => { closeModal(); framat(); } }], { closable: false });
  }));
}

// ---------- fotot av boet (foto.js anropar efter varje sparad bild) ----------
efterFoto((A0) => {
  A = A0;
  const s = steg();
  if (!s || s.typ !== 'foto' || !kapitelVantar(A) || !platsOk(s)) return;
  setTimeout(() => {
    const dlg = openModal($t('📸 Vad är det där uppe?!'), `<canvas class="my-boet" width="72" height="44"></canvas><p style="font-size:var(--f2)">${$t('Du zoomar in på trädtoppen i bilden … Ett BO! Fullt av glitter – pärlor, ett fiskedrag och mitt i alltihop: kattstatyns krona. Och där sitter skatan och vaktar.')}</p>`, [
      { label: $t('Vidare ▶'), cls: 'btn-go', onClick: () => { closeModal(); framat(); } },
    ], { closable: false });
    ritaBoet(dlg.querySelector('.my-boet').getContext('2d'), { med: 'allt' });
    play('fanfare');
  }, 900);
});

// ---------- bytet med skatan ----------
function skatan() {
  const m = M();
  const dlg = openModal($t('🐦 Skatan i Parken'), `<canvas class="my-boet" width="72" height="44"></canvas><p style="font-size:var(--f2)">${$t('Skatan sitter på grenen och tittar på dig med sina blanka ögon. Den har sett glitterknappen i din hand …')}</p>`, [
    { label: $t('✨ Lägg fram glitterknappen på bänken'), cls: 'btn-go', onClick: () => {
      play('chirp');
      const d2 = openModal($t('🐦 Skatan i Parken'), `<canvas class="my-boet" width="72" height="44"></canvas><p style="font-size:var(--f2)">${$t('FLAX! Skatan dyker ner, nappar åt sig knappen – och tappar kronan rakt ner i gräset framför dig. Bytet är klart!')}</p>`, [
        { label: $t('👑 Ta upp kronan'), cls: 'btn-go', onClick: () => { closeModal(); m.hittat = m.hittat.filter((x) => x !== 'knapp'); if (!m.hittat.includes('krona')) m.hittat.push('krona'); toast($t`🔍 Du fick: ${SAK_NAMN.krona}`, 'good'); framat(); } },
      ], { closable: false });
      ritaBoet(d2.querySelector('.my-boet').getContext('2d'), { med: 'knapp' });
    } },
  ], { closable: false });
  ritaBoet(dlg.querySelector('.my-boet').getContext('2d'), { med: 'allt' });
}

// ---------- gör något på platsen (fall 2: häng upp holken i Parken) ----------
function goraHar(s) {
  const m = M(), bild = s.sak ? `<div class="my-sak"><img src="${sakURL(s.sak, 5)}" alt=""></div>` : '';
  openModal(s.rubrik, `${bild}<p style="font-size:var(--f2)">${esc(s.text)}</p>`, [
    { label: s.knapp, cls: 'btn-go', onClick: () => {
      play('chirp');
      if (s.tar) m.hittat = m.hittat.filter((x) => x !== s.tar);
      openModal(s.rubrik, `${bild}<p style="font-size:var(--f2)">${esc(s.sen)}</p>`, [
        { label: s.senKnapp || $t('Vidare ▶'), cls: 'btn-go', onClick: () => { closeModal(); framat(); } },
      ], { closable: false });
    } },
    { label: $t('Senare'), onClick: closeModal },
  ]);
}

// ---------- ett kapitel klart ----------
function kapitelKlart() {
  const m = M(), g = A.game, F = fallAv(m), nr = m.kap + 1, K = F.kapitel[m.kap];
  m.kap += 1; m.steg = 0; m.klar = dagNu();
  const sista = m.kap >= F.kapitel.length;
  const pengar = sista ? MYST_KLAR : KAPITEL_PENGAR;
  // meriten bara första gången fallet löses (fallen börjar om efter det sista)
  const merit = sista && !(Array.isArray(g.meriter) && g.meriter.some((x) => x.typ === F.merit));
  if (sista) m.losta = (m.losta | 0) + 1;
  g.money += pengar; g.earned = (g.earned || 0) + pengar;
  g.glad?.(sista ? 10 : 3, '', 'mysterium', sista ? 10 : 4);
  if (merit) g.merit?.(F.merit, 1, { vem: A.avatar?.name || '' });
  g.save();
  play(sista ? 'fanfare' : 'coin');
  const N = F.kapitel[m.kap], nasta = fallAv({ fall: (m.fall | 0) + 1 });
  openModal(sista ? $t('🕵️ Mysteriet är löst!') : $t`📗 Kapitel ${nr} klart!`, `<p style="font-size:var(--f2);margin-top:0"><b>${esc(K.titel)}</b></p>
    <p style="font-size:var(--f2)">${sista ? `${esc(F.slut)} ${merit ? $t`Belöning: <b>${fmt(pengar)}</b> – och meriten 🕵️ Mästerdetektiv i ditt troféskåp!` : $t`Belöning: <b>${fmt(pengar)}</b>.`}` : $t`Bra jobbat, detektiv! Belöning: <b>${fmt(pengar)}</b>.`}</p>
    ${N ? `<p class="sp" style="font-size:var(--f2)">${$t`📅 Kapitel ${nr + 1}, «${N.titel}», kommer i morgon från kl. 6.`}</p>`
    : `<p class="sp" style="font-size:var(--f2)">${$t`📅 Ett nytt fall, «${nasta.titel}», börjar i morgon från kl. 6.`}</p>`}`,
  [{ label: $t('Härligt!'), cls: 'btn-go', onClick: closeModal }]);
}

// ---------- 🔍 Mysteriet i mobilen: anteckningsboken ----------
export function openMysteriet(A0) {
  A = A0;
  const m = M(), F = fallAv(m), s = steg(), vantar = kapitelVantar(A), lost = m.kap >= F.kapitel.length;
  const kap = F.kapitel.map((K, i) => {
    const klar = i < m.kap, nu = i === m.kap;
    return `<div class="my-kap${klar ? ' klar' : nu ? ' nu' : ''}">${klar ? '✅' : nu ? (vantar ? '🔎' : '🔒') : '🔒'} <b>${$t`Kapitel ${i + 1}`}</b> ${klar || nu ? esc(K.titel) : '???'}</div>`;
  }).join('');
  let nuText = '';
  if (lost) nuText = `${F.lost} ${$t`📅 Ett nytt fall, «${fallAv({ fall: (m.fall | 0) + 1 }).titel}», börjar i morgon från kl. 6.`}`;
  else if (!vantar) nuText = $t`📅 Nästa kapitel, «${F.kapitel[m.kap].titel}», kommer i morgon från kl. 6.`;
  else nuText = s.mal;
  const hjalp = !lost && vantar && s && (s.typ === 'svara' || platsOk(s)) && s.typ !== 'foto';
  const losta = m.losta | 0;
  openModal($t`🔍 Mysteriet: ${F.titel}`, `
    <p style="font-size:var(--f2);margin-top:0">${esc(F.intro)}</p>
    <div class="my-kapitel">${kap}</div>
    <p class="my-nu">${esc(nuText)}</p>
    ${m.hittat.length ? `<div class="bl-lbl">${$t('🔍 Ledtrådar')}</div><div class="my-ledtradar">${m.hittat.map((id) => `<span><img src="${sakURL(id, 3)}" alt=""><small>${esc(SAK_NAMN[id] || '')}</small></span>`).join('')}</div>` : ''}
    <p class="sp" style="font-size:var(--f1)">${$t`📁 Fall ${(m.fall | 0) % FALL.length + 1} av ${FALL.length}`}${losta ? ` · ${$t`🕵️ Lösta fall: ${losta}`}` : ''}</p>`,
  [
    { label: s?.typ === 'svara' ? $t('🕵️ Svara') : s?.typ === 'leta' ? $t('🔍 Leta här') : s?.typ === 'skatan' ? $t('✨ Byt med skatan') : s?.typ === 'gora' ? s.knapp : $t('💬 Prata'), cls: 'btn-go', hidden: !hjalp, onClick: () => { closeModal(); gor(s); } },
    { label: $t('Stäng'), onClick: closeModal },
  ]);
}

// ---------- vakten: kommer man till rätt plats öppnas steget av sig självt, en gång per besök ----------
let senast = '', erbjudet = '', vantarPa = null;
export function mysteriumStart(A0) {
  A = A0;
  setInterval(() => {
    if (!A?.game || A.attract || foto.pa) return;
    const s = steg(), har = kapitelVantar(A);
    // en gång om dagen: ett nytt kapitel väntar
    if (har && !modalOpen()) {
      const idag = dagNu();
      let sagt = '';
      try { sagt = localStorage.getItem('snabbfilen_mysterium_sagt') || ''; } catch { /* ok */ }
      if (sagt !== idag && (A.game.day | 0) >= 2 && /^(city|room)$/.test(A.sceneName || '')) {
        try { localStorage.setItem('snabbfilen_mysterium_sagt', idag); } catch { /* ok */ }
        toast(M().kap === 0 && M().steg === 0 ? fallAv(M()).start : $t('🕵️ Ett nytt kapitel i mysteriet väntar – öppna 🔍 Mysteriet i mobilen!'), 'good wrap');
      }
    }
    const har0 = `${A.sceneName}:${A.sceneName === 'city' ? A.scene?.distrikt?.() : ''}`;
    if (har0 !== senast) { senast = har0; erbjudet = ''; }
    if (!har || !s || modalOpen() || !platsOk(s) || erbjudet === har0) return;
    // (är en annan dialog öppen när vittnet ska fram försöker vakten igen nästa gång)
    if (s.typ === 'prata' || s.typ === 'skatan' || s.typ === 'gora') { if (!vantarPa) vantarPa = setTimeout(() => { vantarPa = null; if (!modalOpen() && !foto.pa && platsOk(s) && steg() === s) { erbjudet = har0; gor(s); } }, 1200); }
    else if (s.typ === 'leta') { erbjudet = har0; toast($t('🔍 Här finns ledtrådar – öppna 🔍 Mysteriet i mobilen och leta!'), 'good'); }
    else if (s.typ === 'foto') { erbjudet = har0; toast($t('📸 Här står de höga träden! Öppna 📷 Kamera i mobilen och ta en bild av dem.'), 'good'); }
  }, 800);
}
export const mysteriumHook = { SAKER };   // (för testerna: ledtrådarnas kartor)
