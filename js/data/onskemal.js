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
  ];
}
