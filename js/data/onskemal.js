// 💌 Uppfyllda önskemål som ligger i spelet (js/core/onskemal.js). Servern (kbk.8bitcat.io /onskemal/lista) har samma
// berättelser och kan lägga till fler utan ny version (tools/onskemal.mjs uppfylld). Den här listan visas utan nät,
// och för en berättelse som finns på båda ställena vinner serverns.
// Bilderna ligger i assets/onskemal/ (servern godtar bara bilder därifrån).
import { $t } from '../core/i18n.js';

export function inbyggdaUppfyllda() {
  return [
    {
      id: 'cheyenne',
      namn: '4EHIS',   // hennes namn i spelet (mejlet 18 dec: «my in game name is 4EHIS»)
      datum: '2026-12-18',
      t: Date.UTC(2026, 11, 18),
      // hennes egna ord, oöversatta (två mejl 18 dec)
      citat: 'I wish you can add more clothes and More activities to do! … I enjoyed the mystery tasks everyday! I thought it would renew after i finished the magpie one but it was really fun!!! … more animal grooming designs! Like a cheetah? … maybe add a club? A music club? Disco night or something! … you should add a Cop job! Or maybe add cars? … Can you add more costumes! … Animals, Fox, wolf etc. Fairy tale type maybe? … Gingerbread costume, Elf costume!',
      onskan: [$t('Fler kläder'), $t('Fler mysterier när skatans fall är löst'), $t('Exotiska pälsmönster, som gepard och zebra'), $t('En klubb eller en discokväll'),
        $t('Ett polisjobb'), $t('Bilar'), $t('Fler maskeraddräkter – djur, sagor och jul')],
      fick: [
        { text: $t('Tio nya plagg i klädaffären: dino, fjäril, jordgubbe, regnbåge, planet, vågor och körsbär'), bild: 'assets/onskemal/klader.jpg' },
        { text: $t('Tio mysterier över hela staden – ett nytt fall börjar dagen efter att det förra är löst'), bild: 'assets/onskemal/mysterier.jpg' },
        { text: $t('Gepard, zebra, tiger och giraff i trimmaren'), bild: 'assets/onskemal/trim.jpg' },
        { text: $t('Fem nya frisyrer: nallebjörn, mohikan, flätor, krona och lockar'), bild: 'assets/onskemal/frisyrer.jpg' },
        { text: $t('Discokväll i Musikpaviljongen varje kväll – dansgolv, DJ och dansbattle'), bild: 'assets/onskemal/disco.jpg' },
        { text: $t('Polisjobbet: jämför signalementet och peka ut rätt person'), bild: 'assets/onskemal/polis.jpg' },
        { text: $t('Två bilar i Garaget att köra runt i staden'), bild: 'assets/onskemal/bilar.jpg' },
        { text: $t('Åtta nya dräkter i maskeradbutiken'), bild: 'assets/onskemal/maskerad.jpg' },
        { text: $t('Veckans tema i maskeradbutiken: djur, sagor, äventyr – och jul hela december'), bild: 'assets/onskemal/jul.jpg' },
      ],
      ver: '0.194.0',
    },
    {
      id: 'nani',
      namn: 'Nani',   // smeknamnet i önskemålet 19 dec (kön på servern, oid mxu9ubxe442t)
      datum: '2026-12-21',
      t: Date.UTC(2026, 11, 21),
      // hennes egna ord ur önskemålet, oöversatta
      citat: 'The ability to have relationships and get married. More places for dates, like cinemas, restaurants and parks.',
      onskan: [$t('Att kunna bli ihop och gifta sig'), $t('Fler ställen att gå på dejt, som bio, restaurang och park')],
      fick: [
        { text: $t('💕 Dejter i mobilen: bjud en vän på dejt på kafé, glasstånd i parken, bio, pizzeria, paviljong eller klubb'), bild: 'assets/onskemal/dejt.jpg' },
        { text: $t('Efter en dejt kan ni bli ihop, och den som vill kan fria'), bild: 'assets/onskemal/dejt.jpg' },
        { text: $t('Bröllop i Söderkyrkan med präst, löften, kyss och hela staden i bänkarna'), bild: 'assets/onskemal/brollop.jpg' },
        { text: $t('Konfetti när brudparet går ut ur kyrkan'), bild: 'assets/onskemal/konfetti.jpg' },
      ],
      ver: '0.197.0',
    },
    {
      id: 'kyosa',
      namn: 'Kyosa',   // namnet i önskemålet 24 dec (kön på servern, oid my1r6zumb5v4)
      datum: '2026-12-26',
      t: Date.UTC(2026, 11, 26, 1),
      citat: 'Can we make a bf or gf in the game without ever inviting a player like just a character on the game that is offline, we cant date and have a family of our own',
      onskan: [$t('Att kunna bli ihop med en figur i spelet'), $t('En egen familj utan att bjuda in en spelare')],
      fick: [
        { text: $t('När du är nära vän med en vuxen i stan kan ni bli kära. Sedan kan ni flytta ihop, gifta er och få barn. Alla kan bli ihop med alla.'), bild: 'assets/tidning/folk-brollop.jpg' },
        { text: $t('Tryck på någon ute i stan och säg hej. Först pratar ni bara. När ni känner varandra bättre kan ni ta en fika, äta middag, gå på bio och dansa på Neonklubben.'), bild: 'assets/tidning/folk-middag.jpg' },
      ],
      ver: '0.204.0',
    },
    {
      id: 'spanska',
      namn: $t('En spelare som skrev på spanska'),   // (inget namn i önskemålet 25 dec, oid my3erwqd8ag7)
      datum: '2026-12-26',
      t: Date.UTC(2026, 11, 26),
      citat: 'Quiero más mascotas, más cosas que hacer, más casas para vivir y cosas para decorar la casa, que los npc también formen parte del juego, se pueda hablar con ellos',
      onskan: [$t('Fler husdjur, hem och saker att pynta med'), $t('Att folk i stan är med i spelet och går att prata med')],
      fick: [
        { text: $t('Sextio invånare med namn, yrken och egna minnen. Du lär känna dem ett steg i taget, från främling till bästa vän.'), bild: 'assets/tidning/folk-bank.jpg' },
        { text: $t('Husbåten i Fiskehamnen, ett nytt hem att hyra på Bostadsbyrån.'), bild: 'assets/tidning/husbat.jpg' },
        { text: $t('En sengångare och en axolotl väntar på ett hem. Och av din bästa vän får du en minnessak att ställa fram hemma.'), bild: 'assets/tidning/folk-djur.jpg' },
      ],
      ver: '0.204.0',
    },
    {
      id: 'miri',
      namn: 'Miri',   // namnet i önskemålet 25 dec (kön på servern, oid my34ldiqw6t7)
      datum: '2026-12-25',
      t: Date.UTC(2026, 11, 25),
      citat: 'A status bar where hygiene matters. Make sure to bath, shower and brush teeth.',
      onskan: [$t('En hygienmätare'), $t('Att kunna bada, duscha och borsta tänderna')],
      fick: [
        { text: $t('Titta efter såpbubblan bredvid de andra mätarna. Den sjunker under dagen, och när du jobbar eller tränar går det fortare. Duscha eller bada hemma så blir du ren igen.'), bild: 'assets/tidning/hygien-bad.jpg' },
        { text: $t('Borsta tänderna vid handfatet två gånger om dagen: en gång före klockan 14 och en gång efter.'), bild: 'assets/tidning/hygien-tander.jpg' },
      ],
      ver: '0.203.0',
    },
    {
      id: 'm',
      namn: 'M',   // namnet i önskemålet 22 dec (kön på servern, oid mxz1o06lphtf)
      datum: '2026-12-23',
      t: Date.UTC(2026, 11, 23, 1),
      citat: 'More recipes to cook. More entertainment activities. More events. And maybe interacting options with the NPCs',
      onskan: [$t('Fler recept'), $t('Mer att göra'), $t('Fler händelser'), $t('Att kunna umgås med folk i staden')],
      fick: [
        { text: $t('Åtta nya recept ligger i receptboken: lasagne, tomatsoppa, pyttipanna, fiskgratäng, bananpannkakor, smoothiebowl, kycklinggryta och svampsoppa.'), bild: 'assets/tidning/koket.jpg' },
        { text: $t('Kockduellen har börjat! Hela staden lagar samma rätt mot klockan. Tryck på 🏆 i mobilen eller på fliken vid spisen. Den är öppen varje dag till och med 24 januari och sedan varje helg.'), bild: 'assets/tidning/kockduellen.jpg' },
        { text: $t('Bjud någon på maten: barnet hemma, en kompis eller någon du möter i staden. Har du en matlåda med dig trycker du två gånger på personen, så smakar de och säger vad de tycker.'), bild: 'assets/tidning/bjud.jpg' },
      ],
      ver: '0.202.0',
    },
    {
      id: 'nani-2',
      namn: 'Nani',   // resten av önskemålet (oid mxxflzje5xdh)
      datum: '2026-12-23',
      t: Date.UTC(2026, 11, 23),
      citat: 'More places to visit, like a beach, a hotel and a shopping mall, and more jobs like doctor and teacher.',
      onskan: [$t('En strand, ett hotell och ett köpcentrum'), $t('Jobb som läkare och lärare')],
      fick: [
        { text: $t('Pixelstranden ligger västerut längs kajen. Bada, hoppa från trampolinen, bygg sandslott, spela beachvolley och leta snäckor vid vattnet.'), bild: 'assets/tidning/strand.jpg' },
        { text: $t('Pixel Hotell i centrum har öppnat. Boka ett rum för natten, simma i takpoolen och ät frukostbuffé i lobbyn på morgonen.'), bild: 'assets/tidning/hotell.jpg' },
        { text: $t('Pixelgallerian på Betongvägen 5 har butiker, mattorg, önskebrunn och en arkad med klomaskin.'), bild: 'assets/tidning/gallerian.jpg' },
        { text: $t('Sugen på ett nytt jobb? Nu kan du bli läkare eller lärare. Titta under 💼 Jobb i mobilen.'), bild: 'assets/tidning/lakare.jpg' },
      ],
      ver: '0.202.0',
    },
  ];
}
