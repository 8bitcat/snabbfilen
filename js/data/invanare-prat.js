// 💬 INVÅNARNAS REPLIKER – allt de 60 i js/data/invanare.js säger. Kontraktet: docs/INVANARE.md («Prat»).
//   samtal(q, { nr, steg })   nr 0 = första mötet, nr 1 = det hen gillar, sedan den gemensamma potten (V vardag, P mer
//       personligt, N nära vänner). Från God vän (steg 3) kommer hens dröm eller hemlighet vart åttonde samtal.
//       Barnen har en egen pott, och Marcel (mim) har sina egna rutor och säger nästan ingenting.
//   halsning(q, { steg, ny, dag, humor, sedan })   sedan = dagar sedan ni pratade (får utelämnas)
//   reaktion(q, ton) · kapitel(id, 1–5) · minnesrad(q, { akt, v }, dagarSedan)
// Regler: alla åldrar, inget flirtande, kön nämns aldrig («hen» eller namnet), inga tankstreck i meningarna.
// Återkommande svar ligger i O (helt okej) och D (ointresserat), så att de bara översätts en gång.
// Kontrollen: node tools/folkprat-test.mjs
import { $t } from '../core/i18n.js';

const h32 = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ (h >>> 15)) >>> 0; };
const S = (q, bra, ok, dryg, tack) => ({ q, svar: [[bra, 'bra'], [ok, 'ok'], [dryg, 'dryg']], tack });

const O = {
  kul: $t('Det låter roligt.'), fint: $t('Det låter fint.'), mysigt: $t('Det låter mysigt.'), vet: $t('Det visste jag inte.'),
  tro: $t('Ja, det kan jag tro.'), viktigt: $t('Det är ett viktigt jobb.'), ibland: $t('Så känner jag också ibland.'), gott: $t('Det låter gott.'),
  svart: $t('Det låter svårt.'), lange: $t('Har du gjort det länge?'), manga: $t('Det gör nog många.'), prova: $t('Det kanske jag ska prova.'),
  tryggt: $t('Det känns tryggt.'), inget: $t('Inget särskilt, tror jag.'), hant: $t('Det har hänt mig också.'),
};
const D = {
  jaha: $t('Jaha.'), trak: $t('Det låter lite tråkigt.'), samma: $t('Är inte alla likadana?'), besvar: $t('Det låter som onödigt besvär.'),
  pengar: $t('Tjänar man bra på det?'), vem: $t('Det kan väl vem som helst göra.'), mobil: $t('Vänta, jag fick ett meddelande.'), mig: $t('Fråga något om mig i stället.'),
  brattom: $t('Jag har lite bråttom.'), somna: $t('Så tidigt sover jag.'), spelar: $t('Spelar det någon roll?'), nytt: $t('Det är enklare att köpa nytt.'),
  garinte: $t('Det går ju inte.'), tankt: $t('Det har jag inte tänkt på.'),
};

// h = det första hen säger, a = första samtalet, b = det hen gillar, drom/hem = drömmen eller hemligheten
const EGNA = {
  runa: { h: $t('Hej där. Akta fötterna, nätet är blött.'),
    a: S($t('Jag heter Runa. Jag fiskar här i hamnen, helst innan stan vaknar.'), $t('Hur är det på havet så tidigt?'), $t('Fick du någon fisk i dag?'), D.somna, $t('Tyst och blankt. Man hör nästan måsarna tänka.')),
    b: S($t('Lugnt vatten och starkt kaffe. Mer behöver jag inte.'), $t('Då är vi tysta en stund.'), $t('Jag tar gärna mjölk i mitt.'), $t('Ska vi sätta på lite hög musik?'), $t('Du förstår precis. Det är det inte många som gör.')),
    hem: $t('Jag blir sjösjuk när det blåser. Säg det inte till någon i hamnen.') },
  idris: { h: $t('Välkommen! Du ser hungrig ut.'),
    a: S($t('Idris, kock på Sjöboden. Jag smakar på allt minst tre gånger.'), $t('Vad letar du efter när du smakar?'), O.kul, D.besvar, $t('Det som saknas. Ofta är det bara lite citron.')),
    b: S($t('Lukta på den här basilikan! Färska örter gör hela rätten.'), $t('Den luktar sommar. Odlar du själv?'), O.gott, D.samma, $t('Ja, i fönstret! Du ska få en kruka någon gång.')),
    drom: $t('Jag vill öppna en egen liten restaurang med bara sex stolar.') },
  alma: { h: $t('Oj, hej! Akta färgburken.'),
    a: S($t('Jag heter Alma och målar här i parken. I dag försöker jag måla vinden.'), $t('Hur ser vinden ut i dag?'), O.svart, $t('Vinden syns ju inte.'), $t('Lite grön och väldigt otålig. Vilken bra fråga!')),
    b: S($t('Först tittar jag på blommorna. Sen äter jag en räkmacka. Sen kan jag måla.'), $t('Vilken blomma fastnade du för i dag?'), O.gott, $t('Blir någon tavla klar då?'), $t('En vallmo. Den höll i två minuter, men vilka minuter!')),
    hem: $t('Jag pratar med mina tavlor när ingen ser på. Ibland svarar jag åt dem.') },
  arvid: { h: $t('God dag. Du behöver inte viska här ute.'),
    a: S($t('Arvid, bibliotekarie. Jag hittar rätt bok åt rätt person.'), $t('Vilken bok skulle du ge mig?'), O.fint, $t('Jag väntar hellre på filmen.'), $t('En med äventyr och ett lugnt slut. Jag ska leta fram den.')),
    b: S($t('I schack vinner man sällan på att ha bråttom.'), $t('Hur många drag tänker du framåt?'), $t('Jag kan bara hur hästen går.'), $t('Kan man inte spela lite snabbare?'), $t('Fyra på en bra dag. Fem om teet är varmt.')),
    hem: $t('Jag läser alltid sista sidan först. Det får en bibliotekarie egentligen inte göra.') },
  noor: { h: $t('Tja! Vänta, jag ska bara ta av mig lurarna.'),
    a: S($t('Jag är Noor, DJ på Neonklubben. Jag ser på folk vilken låt de behöver.'), $t('Hur ser du det?'), O.lange, $t('Du trycker väl bara på en knapp.'), $t('På axlarna. När de sjunker ner är låten rätt.')),
    b: S($t('Gamla vinylskivor knastrar. Det är nästan det bästa med dem.'), $t('Som om skivan har egna minnen.'), O.mysigt, $t('Kan man inte ta bort ljudet?'), $t('Ja! Varje repa är någon som har dansat.')),
    hem: $t('Hemma lyssnar jag mest på vaggvisor. Det får ingen på klubben veta.') },
  mio: { h: $t('Hej! Rör dig långsamt, jag har en kanin under jackan.'),
    a: S($t('Jag är Mio och sköter djuren i djurparken. I morse nös en kamel på mig.'), $t('Oj! Mår kamelen bra?'), $t('Du måste ha blivit blöt.'), $t('Det är därför det luktar så här.'), $t('Ja, den fick bara damm i nosen. Snällt att du frågar!')),
    b: S($t('Allt med päls gör mig glad. Även de som bits.'), $t('Hur blir man vän med någon som bits?'), O.fint, $t('Päls fastnar ju överallt.'), $t('Man sätter sig ner och väntar. Till slut blir de nyfikna.')),
    drom: $t('Jag vill bygga ett hem för alla djur som ingen annan vill ha.') },
  tyra: { h: $t('Hej! Väntar du på ett brev?'),
    a: S($t('Tyra, brevbärare på Linnégatan. Jag känner igen folk på handstilen.'), $t('Vad kan man se på en handstil?'), O.svart, $t('Jag får bara räkningar.'), $t('Om någon har bråttom eller är glad. Glada bokstäver studsar.')),
    b: S($t('Efter jobbet går jag en promenad till. Då utan väska.'), $t('Vart går du när du får välja själv?'), O.fint, $t('Ta bussen i stället.'), $t('Längs vattnet. Där finns inga brevlådor.')),
    hem: $t('Jag skickar vykort till mig själv ibland. Det är så roligt att få post.') },
  dante: { h: $t('Hej! Du ser ut som en cappuccino.'),
    a: S($t('Dante, barista. Jag minns vad alla dricker men aldrig vad de heter.'), $t('Då får du kalla mig det jag dricker.'), O.ibland, $t('Det är ju bara kaffe.'), $t('Perfekt! Det glömmer jag aldrig.')),
    b: S($t('Kolla, en svan i mjölkskummet! Eller är det en anka?'), $t('En svan. Se på den långa halsen!'), $t('Kanske en anka som drömmer.'), $t('Den försvinner ju ändå.'), $t('Äntligen någon som ser det! Jag har övat i tre veckor.')),
    hem: $t('Jag tycker egentligen bäst om varm choklad.') },
  ebbe: { h: $t('Slå dig ner. Duvorna är snälla.'),
    a: S($t('Ebbe heter jag. Jag körde buss i fyrtio år. Nu sitter jag äntligen still.'), $t('Vilken tur tyckte du bäst om?'), O.tro, D.trak, $t('Den första på morgonen. Hela stan luktade nybakat.')),
    b: S($t('Den lilla grå duvan kommer alltid sist. Jag sparar några frön till den.'), $t('Vad fint att du väntar på den.'), $t('Det är många duvor här.'), D.samma, $t('Alla ska få något. Även de långsamma.')),
    hem: $t('Jag har döpt alla duvorna efter mina gamla passagerare.') },
  zahra: { h: $t('Hej. Du ser pigg ut, det är bra.'),
    a: S($t('Zahra, läkare. Det mesta blir lite bättre av att någon lyssnar.'), $t('Vem lyssnar på dig då?'), O.viktigt, $t('Jag har ont i tån. Kan du titta nu?'), $t('Oj. Det frågar nästan ingen. Tack.')),
    b: S($t('Jag läser en deckare varje kväll. Jag gissar alltid på fel person.'), $t('Vem misstänker du just nu?'), O.mysigt, $t('Jag kan berätta hur den slutar.'), $t('Grannen med paraplyet. Det har inte regnat på hela boken.')),
    drom: $t('Jag vill skriva en egen deckare. Den ska utspela sig i ett väntrum.') },
  rufus: { h: $t('Tja! Akta, jag kan inte bromsa så bra.'),
    a: S($t('Rufus! Jag åker skejt hela dagarna. Mest ramlar jag.'), $t('Vilket trick övar du på?'), $t('Hoppas att du har hjälm.'), $t('Då är du kanske inte så bra.'), $t('Ett där brädan snurrar ett varv. Försök tvåhundra. Snart sitter det!')),
    b: S($t('Punk behöver bara tre ackord. Resten är att mena det.'), $t('Vad skulle du sjunga om?'), O.kul, D.vem, $t('Om den trasiga lampan i skejtparken. Det är en viktig låt.')),
    hem: $t('Jag är rädd för den stora rampen. Jag säger alltid att den är för lätt.') },
  vendla: { h: $t('Hej! Känn vad det doftar här!'),
    a: S($t('Jag heter Vendla. Folk säger vad de känner, och jag väljer blommorna.'), $t('Vilken blomma säger förlåt?'), O.fint, $t('De vissnar ju efter en vecka.'), $t('En vit tulpan. Men man måste säga det själv också.')),
    b: S($t('Tulpaner fortsätter att växa i vasen. Visste du det?'), $t('Så de ger inte upp. Det gillar jag.'), O.vet, D.spelar, $t('Precis! Små och envisa.')),
    drom: $t('Jag vill plantera blommor längs hela gatan en natt och överraska alla.') },
  kofi: { h: $t('Hej! Vart ska vi? Nej just det, jag har rast.'),
    a: S($t('Kofi, jag kör taxi. Mitt baksäte har hört fler historier än ett bibliotek.'), $t('Vilken historia glömmer du aldrig?'), O.tro, D.mobil, $t('Någon som kom hem efter tjugo år. Vi körde ett extra varv.')),
    b: S($t('Jazz passar i trafiken. Ingen vet vad som kommer, men det ordnar sig.'), $t('Så är det nog med livet också.'), O.mysigt, $t('Kan du byta kanal?'), $t('Ha! Så bra sagt att du borde få åka gratis.')),
    drom: $t('Jag vill spela trumpet på en riktig scen. En enda gång.') },
  elvy: { h: $t('Nej men hej! Du har väl ätit i dag?'),
    a: S($t('Elvy på Kondiset. Jag går upp klockan tre och sätter degen.'), $t('Vad tänker du på medan degen jäser?'), O.lange, D.somna, $t('På dem som ska äta. Då blir bullarna mjukare.')),
    b: S($t('Kardemumma ska krossas för hand. Annars är det bara en bulle.'), $t('Får jag hjälpa till någon gång?'), O.gott, D.besvar, $t('Klart du får! Ta med ett förkläde.')),
    hem: $t('Mitt hemliga bullrecept stod på en mjölpåse.') },
  hiro: { h: $t('Hej! Vänta, jag sparar bara. Så ja.'),
    a: S($t('Hiro, jag gör spel. I dag flyttade jag ett moln en enda pixel.'), $t('Blev molnet bättre?'), O.kul, $t('En pixel ser väl ingen.'), $t('Mycket bättre! Nu ser det ut som om det vilar.')),
    b: S($t('Ramen är som ett bra spel. Enkelt på ytan och djupt på botten.'), $t('Vad är hemligheten på botten?'), O.gott, $t('Det är väl bara nudlar.'), $t('Tålamod. Buljongen kokar i tolv timmar.')),
    hem: $t('Jag har gömt mitt eget namn på nitton ställen i mitt spel.') },
  siv: { h: $t('Hej, lilla vän. Fryser du inte?'),
    a: S($t('Siv heter jag. Jag sitter i växthuset, för där är det alltid sommar.'), $t('Vad växer bäst där inne?'), O.mysigt, D.trak, $t('Citronerna. Och jag, tror jag.')),
    b: S($t('Den här tröjan har jag repat upp fyra gånger. Nu blir den rätt.'), $t('Vem ska få den?'), O.fint, D.nytt, $t('Någon som fryser. Jag vet inte vem än.')),
    hem: $t('Jag stickar små mössor till krukorna i växthuset på vintern.') },
  omid: { h: $t('God dag. Förlåt, jag tittade på dina sömmar.'),
    a: S($t('Omid, skräddare. Bra kläder ska kännas som en kram.'), $t('Hur vet du när det sitter rätt?'), O.lange, D.samma, $t('Folk slutar titta i spegeln och börjar le.')),
    b: S($t('Siden minns varje veck. Man måste vara snäll mot det.'), $t('Hur är man snäll mot ett tyg?'), O.vet, D.besvar, $t('Långsamma händer och vass sax. Aldrig tvärtom.')),
    drom: $t('Jag vill sy alla kostymer till en riktig opera.') },
  lykke: { h: $t('Hej. Andas in. Så, nu är du här.'),
    a: S($t('Lykke, jag har yoga på stranden. De flesta glömmer att andas.'), $t('Jag höll andan nu. Hur gör man?'), O.prova, D.vem, $t('In genom näsan, ut som en våg. Där satt den.')),
    b: S($t('Jag ser solen gå upp varje morgon. Den är aldrig likadan.'), $t('Hur såg den ut i dag?'), O.fint, D.somna, $t('Rosa som en persika. Sen guld, i bara en minut.')),
    hem: $t('Jag blir också stressad. Det vågar jag aldrig säga på yogan.') },
  ragnar: { h: $t('Hej. Allt lugnt här?'),
    a: S($t('Ragnar, brandman. En bra dag är en dag när inget händer.'), $t('Vad gör ni på en sådan dag?'), O.viktigt, $t('Så ni får betalt för att vila.'), $t('Kollar slangarna, lagar mat och hjälper en katt ner från ett träd.')),
    b: S($t('På torsdagar är det ärtsoppa på stationen. Så har det alltid varit.'), $t('Äter alla vid samma bord?'), O.gott, D.trak, $t('Alltid. Det är därför vi litar på varandra.')),
    hem: $t('Jag är rädd för spindlar. På stationen tror de att jag bara gillar att städa.') },
  amina: { h: $t('Hej. Jag har fem minuter över. Det händer sällan.'),
    a: S($t('Amina, advokat. Jag läser det finstilta så att andra slipper.'), $t('Har du hittat något viktigt där?'), O.svart, D.trak, $t('Ett enda litet ord räddade en gång ett helt hus.')),
    b: S($t('Starkt te före ett möte. Då vet jag vad jag tycker.'), $t('Och när du inte kan bestämma dig?'), O.prova, D.brattom, $t('Då tar jag en kopp till och ringer min syster.')),
    drom: $t('Jag vill ge gratis hjälp varje fredag till dem som inte har råd.') },
  tage: { h: $t('Hejsan. Akta stegen.'),
    a: S($t('Tage, vaktmästare på högskolan. När allt fungerar märks jag inte.'), $t('Jag märkte att dörren har slutat gnissla.'), O.viktigt, $t('Nej, jag har aldrig sett dig.'), $t('Gjorde du? Nu blev jag riktigt glad.')),
    b: S($t('Folk slänger saker som bara behöver en ny skruv.'), $t('Vad har du räddat senast?'), O.manga, D.nytt, $t('En femtio år gammal brödrost. Den rostar bäst i stan.')),
    hem: $t('Jag smyger in på föreläsningarna. Snart kan jag ganska mycket om rymden.') },
  ylva: { h: $t('Hej! Har du något djur med dig?'),
    a: S($t('Ylva, veterinär. Mina patienter kan inte säga var det gör ont.'), $t('Hur får du reda på det då?'), O.viktigt, D.pengar, $t('Jag tittar på öronen. De berättar allt.')),
    b: S($t('En igelkott rullar ihop sig när den är rädd. Det förstår jag.'), $t('Vad får den att våga titta fram igen?'), O.ibland, $t('De är ju mest taggar.'), $t('Att ingen petar. Lite tystnad och lite tid.')),
    hem: $t('Det bor en igelkott under min trappa. Den har en egen namnskylt.') },
  tariq: { h: $t('Hallå! Har du sträckt på dig i dag?'),
    a: S($t('Tariq, tränare på Pixel Gym. Det svåraste är att komma genom dörren.'), $t('Vad säger du till den som är nervös?'), O.tro, D.besvar, $t('Att alla har varit nya. Jag ramlade av löpbandet första dagen.')),
    b: S($t('Proteinpannkakor! Banan, ägg och havre. Klart på fem minuter.'), $t('Säg det igen, så lär jag mig det.'), O.prova, D.brattom, $t('Banan, ägg och havre! Den första går alltid sönder. Så ska det vara.')),
    hem: $t('Jag gråter till tecknade filmer. Varje gång.') },
  signhild: { h: $t('Välkommen till museet! Nej, vänta, jag är ju ledig.'),
    a: S($t('Signhild, museiguide. Jag har gått samma runda sjutusen gånger.'), $t('Vilket rum längtar du till ändå?'), O.lange, D.trak, $t('Det med skorna. Någon har gått i dem på riktigt.')),
    b: S($t('En riddare kunde inte ta på sig rustningen själv. Inte ens den modigaste.'), $t('Så ingen var modig helt ensam.'), O.vet, D.besvar, $t('Så fint sagt. Det ska jag säga på nästa visning.')),
    hem: $t('Jag har provat rustningen. Det tog en timme att komma ur den.') },
  jamie: { h: $t('Hej! Vill du önska en låt?'),
    a: S($t('Jamie. Jag spelar på gatan i Gamla stan. Husen ger bra eko.'), $t('Var låter det allra bäst?'), O.lange, $t('Kan du spela lite tystare?'), $t('Under bågen vid torget. Där låter jag som två.')),
    b: S($t('Regn mot ett fönster är den bästa trumman jag vet.'), $t('Har du gjort en låt av det?'), O.mysigt, $t('Regn är bara blött.'), $t('Tre! Alla är lite för långa, precis som regnet.')),
    drom: $t('Jag vill höra en främling gå och nynna på min låt.') },
  priya: { h: $t('Hej! Bra att du kom, jag behövde en paus.'),
    a: S($t('Priya, programmerare. Jag letade i sex timmar efter ett fel. Det var en punkt.'), $t('Hur kändes det när du hittade den?'), O.svart, D.pengar, $t('Som att vinna en medalj som ingen ser.')),
    b: S($t('Jag löser korsord med bläck. Då går det inte att sudda.'), $t('Vad gör du när det blir fel?'), O.prova, $t('Svaren står ju på sista sidan.'), $t('Då tänker jag om hela hörnet. Det är det roliga.')),
    hem: $t('Jag gör korsord till tidningen under ett annat namn.') },
  evert: { h: $t('Hej på dig. Kliv inte i rabatten.'),
    a: S($t('Evert. Jag sköter parken. Träden är mina äldsta arbetskamrater.'), $t('Vilket träd kommer du bäst överens med?'), O.fint, D.vem, $t('Den gamla eken. Fast vi var osams i början.')),
    b: S($t('En tomat man har odlat själv smakar sol. Den ska ätas direkt.'), $t('Med lite salt, ute på trappan?'), O.gott, D.samma, $t('Du kan det här! Trappan är viktigast.')),
    hem: $t('Jag sjunger för tomaterna på morgonen. De blir rödare då.') },
  lumi: { h: $t('Hej! Kan du åka skidor?'),
    a: S($t('Lumi, skidlärare på Pixelberg. Först lär jag alla att ramla.'), $t('Hur ramlar man på bästa sätt?'), $t('Jag har mest åkt pulka.'), $t('Det kan jag redan.'), $t('Åt sidan, och så skrattar man. Sen är man inte rädd längre.')),
    b: S($t('Nysnö och inte ett enda spår! Vad gör du då?'), $t('Står still och tittar en stund.'), $t('Åker så fort jag kan!'), $t('Går in igen.'), $t('Ja! Och sen får man göra det allra första spåret.')),
    hem: $t('Jag fryser alltid. Jag har tre par strumpor på mig nu.') },
  marcel: { h: $t('(Lyfter på en osynlig hatt.)'),
    a: S($t('(Pekar på sig själv, bugar och går mot en vind som inte finns.)'), $t('(Håll fast din osynliga hatt.)'), $t('Är du mim?'), $t('Kan du inte prata?'), $t('(Skiner upp och hjälper dig med hatten.)')),
    b: S($t('(Lägger ett finger mot läpparna och lyssnar på tystnaden.)'), $t('(Var tyst och lyssna.)'), $t('Vad är det vi lyssnar på?'), $t('HALLÅ! HÖR DU MIG?'), $t('(Ler med hela ansiktet.)')),
    hem: $t('(Viskar.) Jag sjunger i duschen. Väldigt högt.') },
  ingegerd: { h: $t('Nej men hej! Dig har jag sett från fönstret.'),
    a: S($t('Ingegerd, granne till alla. Jag ser direkt när någon har nya gardiner.'), $t('Vem har de finaste?'), O.tryggt, D.spelar, $t('Det säger jag inte. Men de är gula och hänger mitt emot mig.')),
    b: S($t('Skvaller är bara omtanke med lite krydda. Har du hört något?'), $t('Bara att någon har bakat till hela gatan.'), O.inget, $t('Sånt lägger jag mig inte i.'), $t('Så spännande! Och så snällt! Berätta mer!')),
    hem: $t('Det var jag som bakade till hela gatan i vintras. Ingen har gissat det.') },
  otis: { h: $t('Hej! En kula eller två? Eller bara ett hej?'),
    a: S($t('Otis, glassförsäljare. Ingen är sur i min kö.'), $t('Vad gör du om någon är det ändå?'), O.kul, D.brattom, $t('Extra strössel. Det har aldrig misslyckats.')),
    b: S($t('Folk tror att pistageglass ska vara knallgrön. Den ska vara lite blek.'), $t('Så den bleka är den riktiga?'), O.vet, D.samma, $t('Just det! Nu vet du mer än de flesta i kön.')),
    drom: $t('Jag vill hitta på en glass som smakar sommarlov.') },
  selma: { h: $t('Hej! Vad är det för dag i dag?'),
    a: S($t('Selma, jag pluggar på högskolan. Jag har prov i morgon, tror jag.'), $t('Ska jag förhöra dig lite?'), $t('Vad läser du?'), $t('Du borde ha börjat tidigare.'), $t('Ja tack! Du är snällare än mitt schema.')),
    b: S($t('Jag tänker bäst efter midnatt. Då är hela huset tyst.'), $t('Vad tänker du på då?'), O.ibland, $t('Gå och lägg dig i tid.'), $t('På allt jag vill hinna. Och på nudlar.')),
    hem: $t('Jag vet inte vad jag vill bli. När folk frågar hittar jag på något nytt.') },
  viktor: { h: $t('God dag. Klockan är exakt nu.'),
    a: S($t('Viktor, jag arbetar på banken. Jag räknar allt två gånger.'), $t('Har du någonsin hittat ett fel?'), O.tryggt, D.besvar, $t('En enda krona. Jag firade med en bulle.')),
    b: S($t('Hemma står böckerna i färgordning. Det gör mig lugn.'), $t('Vilken färg börjar du med?'), O.prova, D.trak, $t('Blått. Man ska börja lugnt.')),
    hem: $t('Jag dansar på kontoret när alla har gått hem.') },
  chidi: { h: $t('Hej! Får jag ställa en fråga? Nej, hej först.'),
    a: S($t('Chidi, lärare. Barnen lär mig mer än jag lär dem.'), $t('Vad lärde de dig senast?'), O.viktigt, $t('Då borde de få din lön.'), $t('Att en bra fråga är roligare än ett bra svar.')),
    b: S($t('Finns färgerna kvar när det är mörkt? Jag har funderat hela veckan.'), $t('Kanske väntar de bara på ljuset.'), $t('Jag vet faktiskt inte.'), D.spelar, $t('Åh! Nu får jag börja om och fundera igen.')),
    drom: $t('Jag vill skriva en bok med bara frågor. Inte ett enda svar.') },
  hedda: { h: $t('Tjena! Jag tar inte i hand, jag är full av olja.'),
    a: S($t('Hedda, mekaniker. Jag hör vad som är fel innan jag öppnar huven.'), $t('Hur låter en bil som mår bra?'), $t('Min cykel gnisslar.'), D.pengar, $t('Som en katt som sover. Då låter jag den vara.')),
    b: S($t('Gamla motorer går att förstå. Varje del har en uppgift.'), $t('Vilken är den äldsta du har fått igång?'), O.svart, D.nytt, $t('En traktor som var äldre än min farfar. Hela byn hurrade.')),
    drom: $t('Jag vill köra ända till havet i en bil som jag har byggt själv.') },
  rafael: { h: $t('Hej! Du går i takt, vet du det?'),
    a: S($t('Rafael, danslärare. Alla kan dansa. En del har bara glömt det.'), $t('Hur börjar man om?'), $t('Jag trampar mest folk på tårna.'), D.mobil, $t('Man gungar lite. Se där, du har redan börjat!')),
    b: S($t('Salsa är ett samtal utan ord. Man frågar och svarar med fötterna.'), $t('Så man måste lyssna också?'), O.prova, D.vem, $t('Det är hela hemligheten! De flesta glömmer det.')),
    hem: $t('Jag fick inte vara med i skolans dansgrupp. De sa att jag var för stel.') },
  tuva: { h: $t('Hej! Stå kvar, ljuset är så fint just där.'),
    a: S($t('Tuva, fotograf. Jag tar hundra bilder och sparar en.'), $t('Hur vet du vilken?'), O.lange, D.besvar, $t('Det är den jag inte kan sluta titta på.')),
    b: S($t('Precis före solnedgången blir allt guld. Då är hela stan snäll.'), $t('Var står du helst då?'), O.fint, $t('Det finns filter för sånt.'), $t('Uppe vid utsikten, med kameran i väskan. Först ska man titta.')),
    hem: $t('Min bästa bild är suddig. Jag visar den aldrig för någon.') },
  nilsake: { h: $t('Tjabba! Vilken dag för bingo!'),
    a: S($t('Nils-Åke. Jag bor i husbil och kan åka vart som helst. Mest står jag här.'), $t('Vad fick dig att stanna just här?'), $t('Är det inte trångt?'), $t('Har du inget riktigt hem?'), $t('Utsikten, folket och att bilen inte ville starta.')),
    b: S($t('BINGO! Förlåt, jag övar bara på att ropa.'), $t('En gång till, men högre!'), $t('Har du vunnit något?'), $t('Folk tittar på oss.'), $t('BINGO! Ha! Den kändes ända ner i sandalerna.')),
    hem: $t('Husbilen startar fint nu. Jag vill bara inte åka härifrån.') },
  mei: { h: $t('Välkommen. Ta det i din egen takt.'),
    a: S($t('Mei. Jag har tebutiken i Gamla stan. Där får ingen ha bråttom.'), $t('Hur lång tid tar en riktigt god kopp?'), O.mysigt, D.brattom, $t('Precis så lång tid som du behöver.')),
    b: S($t('Blommorna i jasminte öppnar sig i vattnet. Titta noga.'), $t('Då får de blomma två gånger.'), O.vet, $t('Blommor hör hemma i en vas.'), $t('Två gånger! Så ska jag säga till alla från och med nu.')),
    drom: $t('Jag vill resa till byn där mitt te växer och tacka dem som plockar det.') },
  svante: { h: $t('Ohoj där! Ska du med över?'),
    a: S($t('Svante, kapten på Solö-färjan. Tjugo minuter ut, tjugo minuter hem.'), $t('Blir det aldrig för mycket av samma väg?'), $t('Gungar det mycket?'), D.brattom, $t('Nej. Vägen är densamma, men havet är nytt varje gång.')),
    b: S($t('En gång följde en säl med oss hela vägen. Den ville nog ha sällskap.'), $t('Har du sett den igen?'), O.mysigt, $t('Det där har du hittat på.'), $t('Varje vår. Jag tutar två gånger, så vet den att det är jag.')),
    hem: $t('Jag simmar ganska dåligt. Därför är jag så noga med flytvästarna.') },
  imani: { h: $t('Hej hej! Äntligen rast!'),
    a: S($t('Imani, sjuksköterska. Jag sjunger för dem som är rädda för sprutor.'), $t('Vilken sång fungerar bäst?'), $t('Jag är också rädd för sprutor.'), $t('Det är väl bara att bita ihop.'), $t('En om en trött groda. Till och med doktorn sjunger med.')),
    b: S($t('I karaoke är det inte viktigt att sjunga rätt. Man ska ta i!'), $t('Vilken låt tar du i mest på?'), $t('Jag vågar nog inte.'), $t('Jag håller hellre för öronen.'), $t('Alla som slutar med en hög ton. Då skakar lamporna!')),
    hem: $t('Jag är nervös före varje arbetsdag. Det är därför jag sjunger.') },
  cornelis: { h: $t('Stig på! Jaha, vi är ute. Gammal vana.'),
    a: S($t('Cornelis, antikhandlare. Allt jag säljer har någon tyckt om en gång.'), $t('Vilken sak skulle du aldrig sälja?'), O.fint, D.nytt, $t('En liten tesked. Min farmor hade den alltid i fickan.')),
    b: S($t('Jag har sju klockor som tickar, och ingen av dem är överens.'), $t('Vilken tror du mest på?'), O.mysigt, $t('Mobilen visar rätt tid.'), $t('Den långsammaste. Den har minst bråttom.')),
    hem: $t('En av mina klockor går baklänges. Jag låtsas att den ska vara så.') },
  juno: { h: $t('Hej. Jag är snällare än jag ser ut.'),
    a: S($t('Juno, tatuerare. Folk bär mina teckningar hela livet. Det är stort.'), $t('Blir du nervös när du ska börja?'), $t('Gör det ont?'), D.pengar, $t('Varje gång. Därför ritar jag allt tio gånger först.')),
    b: S($t('Skräckfilm och popcorn. Jag skriker högst av alla.'), $t('Då blir filmen ännu roligare!'), $t('Jag tittar mellan fingrarna.'), $t('Det är ju bara på låtsas.'), $t('Eller hur! Halva nöjet är att hoppa till.')),
    hem: $t('Efter en skräckfilm sover jag med lampan tänd.') },
  karim: { h: $t('Hej hej! Stark eller mild sås?'),
    a: S($t('Karim på Kebaben. Jag vet vilken sås alla i stan vill ha.'), $t('Vilken sås är jag, tror du?'), O.gott, D.brattom, $t('Blandad. Först lugn, och sen händer det något.')),
    b: S($t('Såg du matchen? Det var så spännande att jag brände löken.'), $t('Var det värt det?'), $t('Hur gick det?'), $t('Fotboll är bara folk som springer.'), $t('Mål i sista minuten! Jag hade kunnat bränna hela middagen.')),
    hem: $t('Jag hejar på ett lag som alltid förlorar. Jag kan inte sluta tro på dem.') },
  edla: { h: $t('Åh, publik! Jag menar, hej!'),
    a: S($t('Edla, skådespelare. I går var jag en drake. I dag letar jag efter nycklarna.'), $t('Är det svårt att sluta vara drake?'), $t('Var hade du dem senast?'), D.pengar, $t('Ja! Jag fräste åt brevbäraren i morse.')),
    b: S($t('Applåder låter som varmt regn på ett tak.'), $t('Hur känns det när det blir tyst sen?'), $t('Jag ska klappa extra mycket.'), $t('Folk är väl bara artiga.'), $t('Stort och lite ensamt. Tack för att du undrade.')),
    hem: $t('Jag glömde vad jag skulle säga på premiären. Jag hittade på allt.') },
  birger: { h: $t('God dag. Jaså, du är inte från landet.'),
    a: S($t('Birger, bonde. Det är korna som väcker mig, inte tvärtom.'), $t('Vad vill de så tidigt?'), $t('Hur många kor har du?'), D.somna, $t('Ha frukost och sällskap. Precis som vi.')),
    b: S($t('En av korna följer efter mig överallt. Den tror nog att den är en hund.'), $t('Kommer den när du ropar?'), O.mysigt, D.samma, $t('Den kommer innan jag ropar. Den är klokare än jag.')),
    hem: $t('Jag läser högt för korna på kvällen. De gillar sorgliga böcker bäst.') },
  nour: { h: $t('Hej. Förlåt, jag är kvar i en bok.'),
    a: S($t('Nour, bokhandlare. En bra bok ska få en att missa bussen.'), $t('Vilken bok gjorde det senast?'), O.hant, D.brattom, $t('En om en fyr. Jag fick gå hem, och det var det värt.')),
    b: S($t('En dikt kan vara tre rader och ändå räcka hela veckan.'), $t('Kan du någon utantill?'), O.tro, $t('Då är den väl för kort.'), $t('Snö på en bänk. Någon har suttit här. Värmen är kvar.')),
    hem: $t('Jag skriver egna dikter och gömmer dem i böckerna jag säljer.') },
  tilde: { h: $t('Hej! Spring inte! Förlåt, det är en vana.'),
    a: S($t('Tilde, badvakt på Vattenlandet. Jag ser allt, även bakom solglasögonen.'), $t('Vilka är svårast att hålla koll på?'), O.viktigt, D.vem, $t('De vuxna i rutschkanan. De bromsar aldrig.')),
    b: S($t('Jag simmar före frukost. Då är vattnet alldeles blankt.'), $t('Så du gör dagens första ringar?'), $t('Är det inte kallt?'), D.somna, $t('Ja! Det är som att rita på ett tomt papper.')),
    drom: $t('Jag vill simma hela vägen ut till Solö.') },
  emeka: { h: $t('Hej. Ser du att skylten där hänger snett?'),
    a: S($t('Emeka, arkitekt. Jag ritar hus där grannar ska råka träffas.'), $t('Hur ritar man så att folk träffas?'), O.lange, D.samma, $t('Breda trappor och en bänk i solen. Det är hela knepet.')),
    b: S($t('En rak linje är lugn. Den vet vart den ska.'), $t('Har du ritat en krokig någon gång?'), O.vet, D.spelar, $t('En. Runt ett gammalt träd som fick stå kvar.')),
    drom: $t('Jag vill rita en koja som alla barn i stan får bygga på.') },
  gunbritt: { h: $t('Hej hej! Har du tur i dag?'),
    a: S($t('Gun-Britt, jag ropar ut numren på bingon. Rösten övar jag i trappan.'), $t('Får jag höra ett nummer?'), O.kul, $t('Stackars grannar.'), $t('SJUTTIOTVÅ! Hör du vilket eko?')),
    b: S($t('Jag tycker om att vinna. Det är inget att skämmas för.'), $t('Vad är det roligaste du har vunnit?'), O.manga, D.vem, $t('En fruktkorg. Jag visade den för hela huset.')),
    hem: $t('Jag har sparat varenda bingobricka som jag har vunnit med.') },
  nico: { h: $t('Hej! Jag har fyrtio sekunder!'),
    a: S($t('Nico, cykelbud. Jag har varit på varje gata i stan. I dag.'), $t('Vilken är roligast att cykla på?'), O.tro, $t('Mitt paket var sent en gång.'), $t('Backen ner mot hamnen. Där behöver man inte trampa alls!')),
    b: S($t('Jag kan en genväg genom tre gårdar och ett bageri.'), $t('Får man en bulle på vägen?'), $t('Hur mycket tid sparar du?'), D.besvar, $t('Alltid! Det är därför det är en bra genväg.')),
    hem: $t('Ibland tar jag den långa vägen, bara för att den är fin.') },
  urania: { h: $t('Hej. Förlåt, jag tittade uppåt.'),
    a: S($t('Urania, astronom. Ljuset jag ser lämnade stjärnan för länge sedan.'), $t('Så du tittar bakåt i tiden?'), $t('Hur många stjärnor finns det?'), D.spelar, $t('Varje natt. Det är som att läsa gamla brev.')),
    b: S($t('Ett stjärnfall är bara lite damm. Ändå blir alla alldeles tysta.'), $t('Önskar du dig något när du ser ett?'), O.fint, $t('Damm har jag hemma.'), $t('Alltid samma sak. Att någon mer ska titta upp.')),
    drom: $t('Jag vill hitta en ny stjärna och ge den ett snällt namn.') },
  ravi: { h: $t('God dag! Oj, du hade visst en knapp bakom örat.'),
    a: S($t('Ravi, trollkarl. Titta noga på min hand. Nej, den andra.'), $t('Vänta, nu tittar jag på båda!'), $t('Har du en kanin i hatten?'), $t('Jag såg hur du gjorde.'), $t('Klokt! Då får jag använda foten nästa gång.')),
    b: S($t('Ta ett kort. Kom ihåg det. Säg det inte till någon.'), $t('Klart. Nu är jag nyfiken!'), $t('Får jag säga det nu?'), D.samma, $t('Hjärter sju! Jag blir lika förvånad varje gång.')),
    hem: $t('Ett av mina trick förstår jag inte själv. Det bara fungerar.') },
  wilhelmina: { h: $t('Pixelposten. Har du tid för en fråga?'),
    a: S($t('Wilhelmina, redaktör. Vem är du, vad gör du här och varför just i dag?'), $t('Jag bor här och ville säga hej.'), $t('Oj, det var många frågor.'), $t('Det vill jag inte svara på.'), $t('Kort, sant och vänligt. Så ska en bra text vara.')),
    b: S($t('En nyhet ska vara sann, även när den är liten. Vad har du sett i dag?'), $t('Två grannar som blev sams.'), O.inget, $t('Jag kan hitta på något.'), $t('Det är den bästa sortens nyhet. Första sidan!')),
    hem: $t('Jag klipper ut alla goda nyheter och sparar dem i en ask.') },
  // ---------- barnen ----------
  milo: { h: $t('RAAAR! Blev du rädd?'),
    a: S($t('Jag heter Milo och jag är en dinosaurie. Vad är du?'), $t('En ännu större dinosaurie!'), $t('Jag är en människa.'), $t('Dinosaurier finns inte.'), $t('RAAAR! Då är vi en flock!')),
    b: S($t('Triceratops har tre horn. Vet du vad den åt?'), $t('Växter! Eller hur?'), $t('Köttbullar?'), D.tankt, $t('Rätt! Du kan nästan lika mycket som jag!')),
    hem: $t('Jag har ett dinosaurieägg under sängen. Det ser ut som en sten.') },
  safiya: { h: $t('Schh! Jag spionerar!'),
    a: S($t('Safiya, hemlig agent. Jag har spanat på dig i tre minuter.'), $t('Vad har du kommit fram till?'), $t('Jag märkte ingenting!'), $t('Ska du inte göra läxorna?'), $t('Att du är snäll. Det står i rapporten nu.')),
    b: S($t('Vi måste ha ett lösenord. Annars kan vem som helst vara med.'), $t('Blåbärspaj. Men viska det.'), $t('Vad ska vi ha för ord?'), $t('Jag orkar inte leka.'), $t('Perfekt! Nu är du agent nummer två.')),
    hem: $t('Jag har en hemlig bok om alla i stan. Det står bara snälla saker i den.') },
  mans: { h: $t('Hej! Kan du stå i mål?'),
    a: S($t('Jag heter Måns! Jag gjorde fyra mål på rasten. Ett var i fel mål.'), $t('Fyra mål är fyra mål!'), $t('Vann ni?'), $t('Fel mål räknas inte.'), $t('Precis vad jag sa till de andra!')),
    b: S($t('Jag ska lära mig att skjuta med vänster också. Vill du se?'), $t('Ja! Jag räknar till tre.'), $t('Se upp för fönstret.'), $t('En annan gång.'), $t('Den gick nästan i mål! Såg du?')),
    hem: $t('Jag blir jättenervös före matcher. Då håller jag i min tursten.') },
  tindra: { h: $t('Hej! Jag har strössel i håret!'),
    a: S($t('Jag heter Tindra. Jag samlar på strössel. Jag har sju färger!'), $t('Vilken färg är ovanligast?'), $t('Äter du aldrig upp det?'), D.samma, $t('Guld! Jag har bara två. Titta, men andas inte!')),
    b: S($t('Strössel passar på allt. I går provade jag på makaroner.'), $t('Hur smakade det?'), $t('På makaroner?'), $t('Usch, vad äckligt.'), $t('Knaprigt och lite konstigt. Jag ska göra det igen!')),
    drom: $t('När jag blir stor ska jag ha en affär med bara strössel.') },
  kenzo: { h: $t('Hej. Visste du att solen är en stjärna?'),
    a: S($t('Jag heter Kenzo. Jag läser alla böcker om rymden. Jag är på bok nitton.'), $t('Vad är det konstigaste du har läst?'), $t('Nitton! Det är många.'), $t('Finns det inga bilder i dem?'), $t('Att en dag på Venus är längre än ett år. Det är sant!')),
    b: S($t('Det tar sju månader att resa till Mars. Vad ska jag ta med?'), $t('Någon att prata med på vägen.'), $t('Många smörgåsar.'), D.garinte, $t('Det hade jag inte tänkt på! Vill du följa med?')),
    drom: $t('Jag ska bli den första som läser en bok på Mars.') },
  lovis: { h: $t('Hej! Är du rädd för ormar?'),
    a: S($t('Jag heter Lovis! Ormarna i djurparken känner igen mig.'), $t('Hur märker du det?'), $t('Är de farliga?'), $t('Ormar är läskiga.'), $t('De räcker ut tungan. Så säger de hej.')),
    b: S($t('Ormar är inte alls slemmiga. De är torra och lena.'), $t('Har du fått klappa en?'), O.vet, $t('Jag vill inte veta.'), $t('Ja! Den låg runt min arm och var helt lugn. Jag med.')),
    hem: $t('Jag har en låtsasorm i ryggsäcken. Den är med på alla lektioner.') },
};

// ---------- den gemensamma potten (7, 7 och 11 samtal: talen gör att alla kommer med, se samtal() nedan) ----------
const V = [
  S($t('Jag kunde inte välja mellan två mackor i morse. Så jag åt båda.'), $t('Vilken var godast?'), O.gott, D.jaha, $t('Den andra. Det är alltid den andra.')),
  S($t('Jag vinkade till fel person i morse. Med hela armen.'), $t('Vinkade personen tillbaka?'), O.hant, $t('Vad pinsamt!'), $t('Ja! Så nu känner vi varandra, tror jag.')),
  S($t('Jag har haft samma låt i huvudet hela dagen.'), $t('Nynna den, så får jag den också.'), O.ibland, D.mobil, $t('Där fick du! Nu är vi två om det.')),
  S($t('Vad skulle du göra om du fick en helt ledig dag?'), $t('Ingenting alls. Och du?'), $t('Sova länge.'), $t('Jag har inte tid med sånt.'), $t('Detsamma. Och äta en väldigt lång frukost.')),
  S($t('Det satt en katt på min trappa i morse. Den ville inte flytta på sig.'), $t('Fick du kliva över den?'), $t('Katter gör som de vill.'), $t('Du kunde ha skrämt bort den.'), $t('Ja, och be om ursäkt. Den såg nöjd ut.')),
  S($t('Jag hittade en vante på gatan och hängde den på ett staket.'), $t('Då blir någon glad i dag.'), $t('Sånt tappar jag också.'), D.spelar, $t('Det hoppas jag. Jag ska gå förbi och titta sen.')),
  S($t('Vad tycker du bäst om med den här stan?'), $t('Att folk stannar och pratar, som nu.'), $t('Att det alltid händer något.'), D.tankt, $t('Fint svar. Jag håller med.')),
];
const P = [
  S($t('När jag var liten ville jag bli något helt annat. Du också?'), $t('Ja! Vad ville du bli?'), $t('Jag minns inte riktigt.'), $t('Barn säger så mycket.'), $t('Pirat. Det finns fortfarande tid.')),
  S($t('Jag är dålig på att be om hjälp. Jag försöker bli bättre.'), $t('Du får gärna öva på mig.'), O.ibland, $t('Det är väl bara att fråga.'), $t('Tack. Då har jag redan övat en gång.')),
  S($t('Ibland säger jag ja fast jag menar nej.'), $t('Till mig får du alltid säga nej.'), O.manga, $t('Bra! Kan du hjälpa mig att flytta?'), $t('Det var skönt att höra. Tack.')),
  S($t('Jag ringde en gammal vän i går. Vi hade inte pratat på flera år.'), $t('Hur var det att höra rösten igen?'), $t('Vad bra att du ringde.'), $t('Varför väntade du så länge?'), $t('Som om vi hade setts dagen innan. Vi skrattade hela tiden.')),
  S($t('Min farmor sa alltid att en dålig dag bara är en dag.'), $t('Har du haft en sådan nu?'), $t('Det var klokt sagt.'), D.mig, $t('Lite grann. Men den blev bättre nyss.')),
  S($t('Någon sa något snällt till mig i dag. Jag visste inte vad jag skulle svara.'), $t('Det räcker att säga tack.'), O.ibland, $t('Det var säkert inte så menat.'), $t('Så enkelt? Då börjar jag nu. Tack!')),
  S($t('Vad gör du när du inte kan sova?'), $t('Tänker på något bra. Vad gör du?'), $t('Jag räknar får.'), $t('Jag sover alltid bra.'), $t('Dricker varm mjölk vid fönstret. Stan är så fin då.')),
];
const N = [
  S($t('Jag är rädd att folk glömmer mig om jag inte hör av mig.'), $t('Jag glömmer inte dig. Det lovar jag.'), $t('Folk har så mycket att göra.'), $t('Då får du väl höra av dig mer.'), $t('Nu fick jag något i ögat. Tack.')),
  S($t('Vet du när jag förstod att vi var vänner på riktigt?'), $t('Nej, berätta!'), $t('Var det nyligen?'), D.spelar, $t('När vi var tysta ihop och det inte kändes konstigt.')),
  S($t('Tror du att vi står och pratar så här om tio år också?'), $t('Ja, men då har vi med oss stolar.'), $t('Tio år är långt bort.'), $t('Vem vet var jag är då.'), $t('Ha! Då tar jag med fikat.')),
  S($t('Jag saknar någon i dag. Det går över, men det känns.'), $t('Vill du berätta om personen?'), $t('Jag förstår att det är tungt.'), $t('Försök att tänka på annat.'), $t('Gärna. Det blir lättare när någon lyssnar.')),
  S($t('Jag har sparat till en resa i flera år. Nu vågar jag inte åka.'), $t('Vad är det som känns svårt?'), $t('Klart att du ska åka!'), $t('Ge pengarna till mig då.'), $t('Att vara ensam där. Det hjälpte bara att säga det.')),
  S($t('Vad är du mest stolt över? På riktigt.'), $t('Att jag försöker igen när det går fel.'), $t('Mitt hem, tror jag.'), $t('Att jag är bättre än de flesta.'), $t('Det har jag sett. Det ska du vara stolt över.')),
  S($t('Mitt bästa minne är en helt vanlig dag. Är det konstigt?'), $t('Nej. Vad hände den dagen?'), $t('Jag har också sådana minnen.'), $t('Ja, lite konstigt är det.'), $t('Regn, pannkakor och alla hemma. Mer var det inte.')),
  S($t('Jag var orättvis mot en vän en gång. Jag tänker på det än.'), $t('Det är inte för sent att säga förlåt.'), $t('Alla gör fel ibland.'), $t('Det har nog alla glömt.'), $t('Nej, det är det inte. Jag skriver ett brev i kväll.')),
  S($t('Säg ärligt. Är jag jobbig ibland?'), $t('Ibland. Och jag tycker om dig ändå.'), $t('Nej då, inte alls.'), $t('Ja.'), $t('Ha! Ärligt och snällt på samma gång. Så gör en vän.')),
  S($t('Vi borde göra något som vi aldrig har gjort. Vad säger du?'), $t('Ja! Du väljer, och jag tar med mackor.'), $t('Kanske nästa vecka.'), $t('Jag gör helst som vanligt.'), $t('Då blir det något med utsikt. Ta med många mackor.')),
  S($t('Tack för att du alltid kommer tillbaka. Det betyder mycket.'), $t('Det betyder mycket för mig också.'), $t('Det var så lite.'), $t('Jag råkade bara gå förbi.'), $t('Då står vi kvar en liten stund till.')),
];
const BARN = [
  S($t('Marken är lava! Skynda dig!'), $t('Hjälp! Jag hoppar upp på en sten!'), $t('Oj, var ska jag stå?'), $t('Det är bara asfalt.'), $t('Du klarade dig! Det gör nästan inga vuxna!')),
  S($t('Vi hade prov i skolan. Jag kunde alla frågor utom en.'), $t('Vilken var det? Vi kan klura ihop.'), $t('Vad bra det gick!'), $t('Då får du plugga mer.'), $t('Sju gånger åtta! Femtiosex? Nu kan jag den!')),
  S($t('Vad är bäst, att kunna flyga eller att vara osynlig?'), $t('Flyga. Då kan du åka på min rygg!'), $t('Det var svårt att välja.'), D.garinte, $t('Ja! Vi flyger till glasskiosken först!')),
  S($t('Vi bygger en koja. Den har ett rum för hemligheter.'), $t('Hur många hemligheter får plats?'), O.mysigt, D.trak, $t('Hundra! Men bara små. Du får lägga dit en.')),
  S($t('Min tand är lös! Titta!'), $t('Oj! Vad gör du när den lossnar?'), $t('Gör det ont?'), $t('Usch, det vill jag inte se.'), $t('Lägger den i ett glas vatten! Sen väntar jag hela natten.')),
  S($t('Någon var ensam på rasten. Så jag frågade om vi skulle leka.'), $t('Det var både modigt och snällt.'), $t('Vad lekte ni?'), D.jaha, $t('Det var inte så svårt. Nu är vi tre som leker!')),
  S($t('Jag kan en gåta! Vad har tänder men kan inte bita?'), $t('Vänta, jag tänker. En kam?'), $t('Jag ger upp.'), D.brattom, $t('JA! Du är den första som klarar den!')),
];
const MARCEL = [
  S($t('(Drar i ett osynligt rep. Det är tungt.)'), $t('(Ta tag i repet och hjälp till.)'), $t('Går det bra?'), D.brattom, $t('(Torkar pannan och bugar.)')),
  S($t('(Häller upp te ur en osynlig kanna.)'), $t('(Blås på teet och drick.)'), $t('Tack, det är bra så.'), $t('Koppen är ju tom.'), $t('(Häller genast upp en kopp till.)')),
  S($t('(Är fast i en osynlig låda. Känner på väggarna.)'), $t('(Öppna en osynlig dörr.)'), $t('Är det trångt där inne?'), $t('Det finns ingen låda.'), $t('(Kliver ut och andas djupt.)')),
  S($t('(Klappar en osynlig hund.)'), $t('(Klappa den du också.)'), $t('Vad heter hunden?'), $t('Jag ser ingen hund.'), $t('(Visar att hunden viftar på svansen.)')),
  S($t('(Tittar länge på himlen och suckar nöjt.)'), $t('(Titta upp du också.)'), $t('Vad ser du?'), D.mobil, $t('(Nickar. Det behövs inga ord.)')),
];

// svaren på en dröm eller en hemlighet
const DROM = [
  (q) => S(q, $t('Säg till om jag kan hjälpa dig.'), $t('Det är en fin dröm.'), $t('Det blir nog svårt.'), $t('Bara att du säger så hjälper. Tack.')),
  (q) => S(q, $t('Jag tror på dig.'), $t('Det låter som ett stort steg.'), $t('Sånt händer bara på film.'), $t('Då är vi två som tror på det.')),
];
const HEM = [
  (q) => S(q, $t('Det stannar mellan oss.'), $t('Det hade jag inte gissat.'), $t('Det måste jag berätta för alla!'), $t('Jag visste att jag kunde lita på dig.')),
  (q) => S(q, $t('Tack för att du berättar det för mig.'), $t('Oj, är det sant?'), $t('Varför säger du det till mig?'), $t('Det var skönt att få säga det till någon.')),
];

// Vilket samtal: nr ökar med ett varje gång man har pratat (högst en gång om dagen). Platsen i varje pott är alltid
// nr + personens eget tal, så två samtal i rad kan aldrig bli samma, inte ens när man precis har nått ett nytt steg.
export function samtal(q, { nr = 0, steg = 0 } = {}) {
  const E = EGNA[q.id], h = h32(q.id) % 1009, ur = (L) => L[(nr + h) % L.length];
  if (nr <= 0) return E.a;
  if (nr === 1) return E.b;
  if (steg >= 3 && (nr + h) % 8 === 0) { const L = E.drom ? DROM : HEM; return L[h % L.length](E.drom || E.hem); }
  if (q.id === 'marcel') return ur(MARCEL);
  if (q.barn) return ur(BARN);
  if (steg <= 1) return ur(V);
  if (steg <= 3) return ur(nr % 3 === 2 ? V : P);
  return ur(nr % 2 === 0 ? N : nr % 4 === 1 ? P : V);
}

// ---------- hälsningarna ----------
const HEJ = [
  [$t('Hej! Vi har träffats, eller hur?'), $t('Nej men hej, dig känner jag igen.'), $t('Hej igen! Hur är läget?'), $t('Hallå! Vad roligt att du stannar.'), $t('Hej! Så vi ses igen.')],
  [$t('Hej! Jag hoppades att du skulle komma förbi.'), $t('Där är du ju! Allt bra?'), $t('Hej, kompis!'), $t('Tjena! Vad har du för dig i dag?'), $t('Hej! Bra, jag behövde någon att prata med.')],
  [$t('Hej! Hur har du haft det sen sist?'), $t('Hej, vännen! Berätta om din dag.'), $t('Vad bra att du kom. Nu blev dagen bättre.'), $t('Äntligen ett ansikte jag känner!'), $t('Hej! Jag har sparat en rolig historia åt dig.')],
  [$t('Där är du! Hur mår du, på riktigt?'), $t('Jag kände igen dina steg på långt håll.'), $t('Hej! Med dig kan jag prata om allt.'), $t('Kom! Jag har saknat våra pratstunder.'), $t('Hej! Du kommer precis när jag behöver det.')],
  [$t('Min bästa vän! Äntligen!'), $t('Hej! Stan är för tyst utan dig.'), $t('Där är du! Nu blir det en bra dag.'), $t('Jag sa just till någon att du är bäst.'), $t('Hej! Vi två klarar allt, eller hur?')],
];
const HUMOR = {
  lugn: [$t('Hej. Skönt att se dig. Jag tar det lugnt i dag.'), $t('Hej. I dag vill jag mest sitta ner och prata.'), $t('Hej du. Vi har väl ingen brådska?')],
  kul: [$t('Hej! I dag vill jag hitta på något!'), $t('Hallå! Har du några planer? Jag är med!'), $t('Hej! Jag kan inte stå still i dag.')],
};
const LANGE = [$t('Nej men, det var länge sedan! Var har du varit?'), $t('Där är du! Jag började undra.'), $t('Hej! Det var ett tag sedan. Allt bra?'), $t('Titta vem som är tillbaka!')];
const NYSS = [$t('Hej igen! Tack för i går.')];
const HEJ_BARN = [
  [$t('Hej! Vill du leka?'), $t('Titta, jag kan hoppa!'), $t('Hej! Gissa vad jag har i fickan!'), $t('Hej! Jag har ritat en drake!'), $t('Hej! Kan du stå på ett ben?')],
  [$t('Där är du! Jag har letat överallt!'), $t('Kom! Du får vara med i leken!'), $t('Hej! Jag har lärt mig en ny sak!')],
  [$t('Min bästa stora kompis!'), $t('Du kom! Jag visste det!')],
];
const LANGE_BARN = [$t('Var har du varit? Jag har vuxit en centimeter!')];
const HEJ_MARCEL = [$t('(Vinkar med båda händerna.)'), $t('(Bugar djupt.)'), $t('(Låtsas snubbla. Ler.)'), $t('(Drar fram en osynlig stol åt dig.)'), $t('(Lägger handen på hjärtat.)')];

export function halsning(q, { steg = 0, ny = false, dag = 0, humor = '', sedan = null } = {}) {
  if (ny) return EGNA[q.id].h;
  // (varje person börjar på sin egen plats och går ett steg per dag, så att det aldrig blir samma två dagar i rad)
  const ur = (L) => L[(h32(q.id) % 1009 + (dag | 0)) % L.length], n = (h32(q.id) + (dag | 0)) % 4;
  if (q.id === 'marcel') return ur(HEJ_MARCEL);
  if (sedan !== null && sedan >= 7) return ur(q.barn ? LANGE_BARN : LANGE);
  if (q.barn) return ur([...HEJ_BARN[0], ...(steg >= 2 ? HEJ_BARN[1] : []), ...(steg >= 4 ? HEJ_BARN[2] : [])]);
  if (sedan === 1 && steg >= 2 && n === 1) return NYSS[0];
  if (steg >= 2 && n === 3 && HUMOR[humor]) return ur(HUMOR[humor]);
  return ur(HEJ[Math.max(0, Math.min(5, steg) - 1)]);
}

// ---------- reaktionerna ----------
const REAKTION = {
  bra: [$t('Det är roligt att prata med dig!'), $t('Så fint sagt.'), $t('Du lyssnar på riktigt. Det märks.'), $t('Nu fick du mig att le.')],
  ok: [$t('Ja, kanske det.'), $t('Mm, så är det väl.'), $t('Jo, det stämmer nog.'), $t('Vi får prata mer en annan gång.')],
  dryg: [$t('Jaha. Okej.'), $t('Hm. Då ska jag inte störa.'), $t('Nähä. Vi tar det en annan dag.'), $t('Du verkar tänka på något annat.')],
  pres: [$t('Till mig? Tack, vad snällt!'), $t('Oj, det hade du inte behövt!'), $t('Så omtänksamt av dig. Tack!'), $t('En present! Nu blev jag glad.')],
  presbra: [$t('Åh! Det här är precis min smak!'), $t('Hur visste du? Det här älskar jag!'), $t('Du har verkligen lyssnat på mig. Tack!'), $t('Bättre kan det inte bli. Tusen tack!')],
};
const REAKTION_BARN = {
  bra: [$t('Du är rolig!'), $t('Ja! Du fattar ju!'), $t('Du får vara med i mitt lag!'), $t('Nu är vi kompisar!')],
  ok: [$t('Okej!'), $t('Så säger alla vuxna.'), $t('Ja, kanske det.'), $t('Jaha, okej då.')],
  dryg: [$t('Du är tråkig i dag.'), $t('Äsch. Då leker jag själv.'), $t('Men! Du lyssnar ju inte.'), $t('Det var inte så snällt sagt.')],
  pres: [$t('En present! Och jag fyller inte ens år!'), $t('Oj! Tack, tack, tack!'), $t('Är det till mig? På riktigt?'), $t('Tack! Det här ska jag visa hemma!')],
  presbra: [$t('WOW! Det bästa jag har fått!'), $t('JAAA! Precis vad jag ville ha!'), $t('Jag ska berätta det för hela klassen!'), $t('Du är bäst i hela stan!')],
};
const REAKTION_MARCEL = {
  bra: [$t('(Klappar händerna utan ett ljud.)'), $t('(Ler med hela ansiktet.)')], ok: [$t('(Nickar långsamt.)'), $t('(Rycker på axlarna och ler.)')],
  dryg: [$t('(Torkar bort en osynlig tår.)'), $t('(Går in i sin osynliga låda.)')], pres: [$t('(Bugar djupt.)'), $t('(Lägger handen på hjärtat.)')], presbra: [$t('(Snurrar ett varv av glädje.)'), $t('(Kastar upp sin osynliga hatt i luften.)')],
};
export function reaktion(q, ton) {
  const R = q.id === 'marcel' ? REAKTION_MARCEL : q.barn ? REAKTION_BARN : REAKTION, L = R[ton] || R.ok;
  return L[Math.floor(Math.random() * L.length)];
}

// ---------- 📖 de sex berättelserna (kapitel k öppnas på steg k, efter det femte får man minnessaken) ----------
const K = (titel, rader, slut) => ({ titel, rader, slut });
const KAPITEL = {
  runa: [
    K($t('Den gröna flaskan'), [$t('Jag var åtta år när jag hittade en grön flaska i nätet.'), $t('Det låg ett papper i den. Tre ord: Kom ut hit.'), $t('Ingen hade skrivit sitt namn. Men på baksidan fanns en ritad ö.')], $t('Jag har flaskan kvar. Resten får du höra en annan dag.')),
    K($t('Ön på kartan'), [$t('Jag frågade alla i hamnen om ön. De skakade på huvudet.'), $t('Bara min morfar blev tyst. På vintrarna byggde morfar skepp i flaskor.'), $t('Till slut sa morfar: Den ön finns. Men man måste våga leta.')], $t('Mer fick jag inte veta. Jag tänkte på det i nio år.')),
    K($t('Dimman'), [$t('När jag var sjutton tog jag båten och rodde ut ensam.'), $t('Dimman blev så tät att jag inte såg mina egna åror.'), $t('Då hörde jag någon nynna. Det var morfar, i en båt strax bakom mig.'), $t('Morfar hade följt efter hela vägen och inte sagt ett ord.')], $t('Jag trodde att jag var ensam. Det var jag aldrig.')),
    K($t('Det krokiga trädet'), [$t('När dimman försvann låg ön där. Liten, med ett enda krokigt träd.'), $t('På trädet satt en skylt med gammal färg: Runas ö.'), $t('Det var morfar som hade lagt flaskan i mitt nät när jag var åtta.')], $t('Vi drack kaffe under trädet. Det starkaste jag har smakat. Och det godaste.')),
    K($t('Skeppet i flaskan'), [$t('Morfar lever inte längre. Men varje vår ror jag ut till trädet.'), $t('I vintras byggde jag mitt första skepp i en flaska. Det tog hela vintern.'), $t('Jag tänkte på vem som skulle få det. Någon som kommer tillbaka, gång på gång.')], $t('Skeppet är ditt. Ställ det i fönstret, så hittar du alltid ut till mig.')),
  ],
  idris: [
    K($t('Burken på hyllan'), [$t('Det står en burk på min hylla som är äldre än jag.'), $t('Det är en surdeg. Min farmor gjorde den för sjuttio år sedan.'), $t('Den vill ha mjöl och vatten varje dag. Och lite sällskap.')], $t('Jag säger god morgon till den. Skratta inte!')),
    K($t('En väska var'), [$t('När vi flyttade hit fick vi ta med en väska var.'), $t('Farmor packade inga smycken. Bara burken, inlindad i en halsduk.'), $t('På tåget jäste degen över. Hela vagnen luktade bröd.')], $t('Alla började prata med oss. Så fick vi våra första vänner här.')),
    K($t('Den bortglömda burken'), [$t('När jag var nitton skulle jag bli en fin kock på en fin restaurang.'), $t('Burken hamnade längst in i ett skåp. I flera månader.'), $t('När jag öppnade den var degen grå. Inte en enda bubbla.')], $t('Det tog en hel vecka innan jag vågade ringa farmor.')),
    K($t('Farmors råd'), [$t('Farmor blev inte arg. Farmor skrattade så att telefonen skakade.'), $t('Skrapa längst ner, sa farmor. Det finns nästan alltid något kvar.'), $t('Jag hittade en tesked, gav den mjöl och satt uppe hela natten.'), $t('På morgonen kom det en bubbla. En enda. Jag grät i köket.')], $t('Jag tänker på det ofta. Det finns nästan alltid något kvar.')),
    K($t('En burk till'), [$t('Farmor är nittio nu och frågar hur burken mår innan jag har sagt hej.'), $t('Förra veckan frågade farmor: Vem ska du dela degen med?'), $t('En sådan deg ger man bara till familjen. Jag visste svaret direkt.')], $t('Den här burken är din. Mata den, prata med den och bjud någon på brödet.')),
  ],
  alma: [
    K($t('Den röda kritan'), [$t('Som barn ritade jag på allt. Väggar, skor och en gång på hunden.'), $t('Min lärare gav mig en röd krita. Rita det du ser, inte det du tror.'), $t('Jag ritade läraren med fyra armar. Så såg det ut i klassrummet.')], $t('Teckningen satt på skolans vägg i nio år.')),
    K($t('Den fina skolan'), [$t('Sen kom jag in på en fin konstskola i en stor stad.'), $t('Där skulle allt vara svart och svårt. Jag målade blommor.'), $t('En dag skrattade någon åt min tavla. Jag packade ner penslarna.')], $t('Jag rörde dem inte på två år. Det var två grå år.')),
    K($t('Servetten'), [$t('Jag flyttade hit och sålde räkmackor i kiosken i parken.'), $t('En regnig dag ritade jag av en kund på en servett.'), $t('Kunden tittade länge och frågade: Ser jag så snäll ut?')], $t('Samma kväll packade jag upp penslarna igen.')),
    K($t('Tavlan som inte blev klar'), [$t('Nu målar jag folk i parken. Men en tavla har jag aldrig fått klar.'), $t('Den visar någon på en bänk. Jag har målat allt utom ansiktet.'), $t('Jag visste inte vem det var. Bara att det var en vän.')], $t('Jag har väntat länge på det ansiktet. Nu börjar jag ana.')),
    K($t('Ansiktet på bänken'), [$t('Häromdagen såg jag dig lyssna på någon. Du märkte inte mig.'), $t('Jag sprang hem, tog fram tavlan och målade hela natten.'), $t('Det var ditt ansikte som fattades. Nu är den klar.')], $t('Porträttet är ditt. Så här ser du ut när du lyssnar.')),
  ],
  arvid: [
    K($t('Bordet vid fönstret'), [$t('Varje lördag spelade jag schack med min bästa vän Folke.'), $t('Alltid på biblioteket, vid bordet närmast fönstret.'), $t('Folke pratade hela tiden. Jag sa nästan inget. Det passade oss.')], $t('Vi höll på i trettioett år. Jag ledde med två partier.')),
    K($t('Ett drag i varje brev'), [$t('En höst flyttade Folke till andra sidan jorden för att bo nära barnbarnen.'), $t('Vi fortsatte spela med brev. Ett drag i varje brev.'), $t('Ett enda parti tog fyra år.')], $t('Mellan dragen skrev vi allt det som vi aldrig hade sagt högt.')),
    K($t('Paketet'), [$t('En vår slutade breven att komma. Jag väntade hela sommaren.'), $t('Sen kom ett paket från barnbarnen. Folkes pjäser låg i det.'), $t('Det fanns en lapp också, med Folkes handstil: Det är ditt drag.')], $t('Jag ställde paketet i ett skåp. Jag orkade inte titta på det.')),
    K($t('Den tomma stolen'), [$t('I vintras kom ett barn till biblioteket och ville lära sig schack.'), $t('Jag tänkte säga nej. Sen såg jag den tomma stolen vid fönstret.'), $t('Jag hämtade Folkes pjäser. Barnet pratade hela tiden. Precis som Folke.')], $t('Jag förlorade. Så roligt hade jag inte haft på flera år.')),
    K($t('Ditt drag'), [$t('Nu är vi åtta stycken varje lördag. Det hörs i hela biblioteket.'), $t('Jag har snickrat nya schackbord, så att alla får plats.'), $t('Ett av dem gjorde jag extra noga. På undersidan står det: Ditt drag.')], $t('Det bordet är till dig. Hos mig finns det alltid en stol åt dig.')),
  ],
  noor: [
    K($t('Lådan på vinden'), [$t('När jag var tio hittade jag en låda med skivor på vinden.'), $t('De var mammas. Mamma spelade på fester innan jag fanns.'), $t('Men skivspelaren var trasig. Så jag hittade på hur låtarna lät.')], $t('En del av dem var bättre i mitt huvud, har det visat sig.')),
    K($t('Fyrtio delar'), [$t('Jag tog isär skivspelaren på köksbordet. Det blev fyrtio små delar.'), $t('Mamma kom hem, såg röran och satte sig bredvid mig.'), $t('Vi satte ihop den på tre kvällar. Vi hade aldrig pratat så mycket.')], $t('När skivan snurrade dansade vi i strumporna på köksgolvet.')),
    K($t('Elva personer'), [$t('Min första spelning var på en skolfest. Det kom elva personer.'), $t('Jag var så nervös att jag spelade samma låt tre gånger.'), $t('Längst bak stod mamma och dansade som om det var fullt.')], $t('Sen dess spelar jag alltid för den som står längst bak.')),
    K($t('När det blev tyst'), [$t('För två år sedan blev mamma sjuk. Då hörde jag ingen musik längre.'), $t('Jag stod på klubben och allt lät som brus.'), $t('En kväll på sjukhuset bad mamma mig nynna. Jag nynnade en hel skiva.')], $t('Mamma sa att jag nynnade fel i refrängen. Då visste jag att det skulle gå bra.')),
    K($t('Den sista låten'), [$t('Mamma är frisk nu och klagar på att jag spelar för högt. Det är underbart.'), $t('I våras lagade vi den gamla skivspelaren igen, vid samma köksbord.'), $t('Ge den till någon som lyssnar ända till sista låten, sa mamma.')], $t('Det är du. Lova att du dansar i strumporna ibland.')),
  ],
  mio: [
    K($t('Den första jag pratade med'), [$t('Jag sa nästan ingenting när jag gick i skolan.'), $t('På rasterna satt jag under ett träd. En liten fågel brukade titta på mig.'), $t('Den var den första jag berättade något för.')], $t('Den var bra på att lyssna. Bara lite otålig.')),
    K($t('Stormen'), [$t('En natt blåste trädet omkull. Jag sprang dit före skolan.'), $t('Boet låg på marken med fem hungriga ungar.'), $t('Jag bar in det i klassrummet och sa högt: Jag behöver hjälp!')], $t('Det var det längsta jag hade sagt i skolan. Alla reste sig upp.')),
    K($t('Den sneda holken'), [$t('Hela klassen turades om att mata ungarna. De var alltid hungriga.'), $t('Vi byggde en holk också. Den blev sned som ett gammalt hus.'), $t('Ungarna flyttade in ändå. De bryr sig inte om raka väggar.')], $t('Det var då jag fick vänner. Både med och utan vingar.')),
    K($t('Den som inte vågade'), [$t('En dag flög de. Fyra rakt upp och en rakt in i min tröja.'), $t('Den vågade inte. Jag förstod den så väl.'), $t('Så vi övade ihop. Lite längre varje dag.')], $t('När den flög iväg vågade jag söka jobb på djurparken.')),
    K($t('Årets holk'), [$t('Varje vår sitter det en liten fågel på mitt fönster. Kanske är det samma.'), $t('Jag bygger en ny holk varje år. De blir fortfarande lite sneda.'), $t('Årets är den finaste. Jag tänkte på dig när jag målade den.')], $t('Den är din. Häng upp den, så flyttar det snart in någon.')),
  ],
};
export const kapitel = (id, k) => KAPITEL[id]?.[k - 1] || null;

// ---------- det ni har gjort ihop ----------
const MINNE = {
  bank: { van: $t('ni satt på en bänk i parken och pratade.'), nara: $t('ni satt länge på bänken och skrattade.'), par: $t('ni höll varandra i handen på bänken i parken.') },
  fika: { van: $t('ni tog en fika ihop.'), nara: $t('ni fikade och delade på den sista bullen.'), par: $t('ni fikade och glömde bort tiden.') },
  middag: { van: $t('ni åt middag ute.'), nara: $t('ni åt middag och smakade på varandras mat.'), par: $t('ni åt middag med ett tänt ljus på bordet.') },
  bio: { van: $t('ni såg en film på bio.'), nara: $t('ni var på bio och pratade om filmen hela vägen hem.'), par: $t('ni satt tätt ihop på bion.') },
  hemma: { van: $t('ni hängde hemma.'), nara: $t('ni hängde hemma och pratade om allt.'), par: $t('ni hade det mysigt hemma, bara ni två.') },
  klubb: { van: $t('ni dansade på Neonklubben.'), nara: $t('ni dansade tills ni fick ont i fötterna.'), par: $t('ni dansade tätt ihop till sista låten.') },
};
export function minnesrad(q, { akt, v } = {}, dagarSedan = 0) {
  const M = MINNE[akt]; if (!M) return '';
  const rad = M[v] || M.van, n = Math.max(0, Math.round(dagarSedan) || 0);
  return n === 0 ? $t`I dag: ${rad}` : n === 1 ? $t`I går: ${rad}` : $t`För ${n} dagar sedan: ${rad}`;
}
