# Beslut – Pixelcity (snabbfilen)

- 2026-12-22: v0.200.0 – apprapportens sista fyra delar (tornet: «Rapportval Pixelcity», 13 → 17 av 17), byggda av agenter i egna worktrees, granskade och ihopslagna. Som självuppdatering, sedan appversion 1.8 för köpen.
  - s5 Alla hjärtans dag med djuren 10–16 feb (hjärtpynt i stan och Pet mode, dagligt hjärtuppdrag, gratis hjärtgosedjur) och Sportlovet i Skidbacken 15 feb–14 mar (utmaning, pynt, gratis sportlovsmössa). Djuplänkar pixelcity://hjartan och pixelcity://sportlov. ASC-händelserna ligger i asc-event.mjs (hjartan publiceras 27 jan, sportlov 1 feb, inga prisord) och skickas in först när innehållet är ute och det är högst 14 dagar kvar (App Store-läget). i18n 149.
  - s6 Veckans djurutställning: veckopoäng = tävlingen + skötsel + tricks (högst 160), topplistan på tavlan i hallen, plats 1–3 pokal och pengar, 4–10 blå topp 10-merit. Servern (kbk-push /utst/poang, /utst/topp) sparar inga namn, bara ett hash-id; andras djurnamn visas aldrig (säkraste valet). Mot fusk: nya figurer räknas först veckan efter, adressgräns innan något skrivs, bara de sex senaste veckorna kan frågas. i18n 150.
  - s7 Barn i huset: adoption i appen 👶 Familj (Familjecentralen), ingen graviditet, samma för ensamstående och par, kräver Lägenheten eller större. Bebis → barn (dag 5) → tonåring (dag 20), Pixelskolan vardagar 08–15, 2–3 önskningar om dagen. Barnet hör till den egna sparfilen och synkas inte. Inget att köpa. i18n 151.
  - s8 Särskilda djur som engångsköp (29 kr, NON_CONSUMABLE): ponnyn Pärla (ny art), hyacintaran Kapten och blomstersköldpaddan Blomma. Rekommenderat val: papegoja och sköldpadda fanns redan för hjärtan, så köpen ger nya raser som inte går att få på annat sätt. Köpta djur får plats utöver de 12 och kan inte delas eller säljas. Skylten i Djurhörnan syns bara i appen. Köpen följer med 1.8 (inAppPurchaseVersion). i18n 152.
  - Granskningen (oberoende agent) hittade fem fel som rättades i 7fe8b1a: köpt djur kom inte vid fullt hem, topp 10-meriten blev brons efter omladdning, två serverluckor (gamla veckor och nya figurer) och ett försvunnet paketkvitto.
- 2026-12-22: Önskemål, lyfta andras förslag med 🥈/🥇 (Carl: «tydligare med silver- och guldhjärtan, så man kan lyfta andras förslag i listan»), grenen onske-lyft. Knappen fanns redan på alla öppna önskemål men hette «Flytta fram». Nu: «Lyft med 🥈 9 kr / 🥇 29 kr» (Apples pris, «kommer snart» tills köpen är godkända), raden «🥈 Silver = före vanliga hjärtan · 🥇 Guld = först i kön, byggs direkt» överst i Kön och märkena 🥇/🥈 med antal på varje önskemål. Rekommenderade val: rad och tomma märken (blekta 0) bara i appen, på webben syns bara märken med antal; priset hämtas tyst när Kön visas (räknas inte som öppnad butik, det gör först utfällningen). Servern tog redan emot vilket önskemåls-id som helst; mejlet säger nu också vem som gav hjärtat (givarens smeknamn från hens egna önskemål) – servern behöver driftsättas för den raden, appen fungerar mot den gamla. i18n 153.
- 2026-12-23: v0.199.0 – omritningen (Carl: «gör om allting så det blir fint»): ett 60-tal platser ritade om i Landets och stadens kvalitet, i nio vågor med agenter i egna worktrees på grenen omritning, plus andra varvet efter Carls kommentarer på tornsidan pixelcity-omritning. Som självuppdatering.
  - Andra varvet (Carls kommentarer 22 dec): husvagnens gård (7228858), Förortsettans trapphus (63a5b47), lugnare golv i dockskåpet (8de1bc4), dockskåpets badrum (8713878) och slottsvåning (456692e) omritade från grunden, foodtruckens Downtown och Förorten lika detaljerade som parken (0244b95), ridhästen (e2d39f6, ryttaren och bakgrunden orörda).
  - Terrassen: alternativ B (423546f, gamla stan längs ån, ångbåt, ljusslinga, glasräcke). Tornet skickade alla tre rutorna automatiskt («allt ska göras»), men bara ett går att bygga; B valt som rekommenderat eftersom Carl saknade detaljer i utsikten och B har mest. A och C (06ecc59, 6b95b94) ligger kvar på sina grenar om Carl vill byta.
  - Telefonen, huvudmenyn och appfönstren i pixlar (02f0045, 4d99cbb).
  - Main (0.198.0) inmergad i omritning (986aa25); enda konflikten var importerna i shop-djurhem.js. Verify 986aa25: 537 av 538 gröna; forsta-start-test fällde att Karriär hamnade 4 punkter under kanten i livsmålen på telefonen (pixelramen är tjockare) – rättat i ee45a8a, testet grönt. livsmal-test «varje pass −3» felar som förut (inte omritningen).
  - Första målningen: agenternas mätningar på datorn, värst Arenans mark 105 ms (förut 83), en gång per session eftersom bilderna cachas. Mät på telefonen om något känns segt.
- 2026-12-23: v0.198.0 – nio delar ur apprapporten (Carls val i tornet) och nyårsfesten, som självuppdatering (ingen appversion hos Apple). Byggda var för sig av agenter i egna worktrees, ihoplagda på gren rapport1 och provkörda tillsammans (verify 9927238: 538 kontroller gröna).
  - u6 Pet mode närmare (1eac350): kameran 3× med 1–3 djur när djuret och tankebubblan ryms mellan kortet och knapparna, annars 2× (höga djur och fiskar på telefonen). Skötselknapparna har ordet under ikonen (i18n 141).
  - a5 Lönen räknas upp (b27e803): «Lön» räknas upp på högst 1 s, 3–5 pixelmynt flyger till plånboken som studsar. Bara visningen, g.money är som förut. Av vid «minska rörelse».
  - s1 Startval (5dc7202): första rutan «Ett eget liv» eller «Ett husdjur» (husdjur → djuraffären, första djuret gratis). i18n 143.
  - s2+s3 Djurets dag och frysskydd (91a4976): tre önskningar varje morgon (promenad, leksak, bad), hjärtan, pokal vid 3/7/14/30 dagar, ett frysskydd per vecka för önske-, present- och omsorgssviten. Morgonnotisen ersätter en behovsnotis (id 7155). i18n 144.
  - s4 Koppel (66b6346): Pet mode-djuret följer med ut (knappen 🦮), samma djur i staden, Tassbacken och hos vänner, högst 20 min promenad-belöning per dag. stats8 koppel_pa/koppel_av. i18n 145.
  - p1 Mätning (487882c): petmode_oppnad, djur_adopterat (med plats) och figur_steg. i18n 146.
  - p4+p6 Varan i butiken (32aba5c): Bostadsbyråns länk «Finns utan hyra i 🛍️ Butiken», ❤️-saldot öppnar hjärtpaketen, skylt för Djurvännens paket (39 kr, oförändrat) som försvinner efter köpet. Bara när spelaren trycker, inget dyker upp. butik_oppnad får platsen. i18n 147.
  - s5 Nyårsfesten (d34e072, 1cc9738, f7a221d): 28 dec–2 jan, båge på torget, fyrverkeri, gratis glitterhatt och tomtebloss (pris 0, aldrig i butiken), nedräkning på nyårsafton, länken pixelcity://nyar. ASC-händelsen 6850446553 inskickad 23 dec (90b701f3). Alla hjärtans dag och Sportlovet skickas in högst 14 dagar före start. i18n 148.
  - Ihopläggningen: krockar i petmode.js, petaffar.js och main.js lösta så att alla knappar och mätpunkter finns kvar (Y.dag, Y.ut, Y.hj på olika platser). matning-test väljer «Ett eget liv» när startvalet visas.
- 2026-12-21 (kväll): Åldersgränsen och dejterna (fråga från App Store-läget). I ASC är appen 4+, kategori Spel, inte Kids-kategorin. Apples nya fråga «Dating and Relationships» (datingAndRelationships) är obesvarad, och messagingAndChat är ja. Innehållet är tecknat: dejt på förutbestämda ställen, bara mellan vänner åt båda hållen, ingen ny chatt, en kyss och ett bröllop utan något sexuellt. Rekommenderat val: 0.197.0 går ut som självuppdatering (åldersgränsen kan inte ändras så), och frågan besvaras ärligt i åldersdeklarationen vid nästa version (1.8), med en beskrivning av funktionen i Review Notes. Blir resultatet högre än 4+ accepteras det. Spelet ska inte gömma funktionen för att hålla 4+.
- 2026-12-21 (eftermiddag): v0.197.0 kompletterat (Carl i tornet 15:25: «Ja allt som krävs» och «läsa vem som önskade det och ge credits i tidningen och i önskelistan»). Pushservern driftsatt med /van/rel (version 60fbce3a, alla serverprov gröna, gamla adresserna svarar). Önskan kom från Nani (oid mxu9ubxe442t): Pixelposten nr 4 tackar henne på förstasidan, och hennes berättelse ligger bland de uppfyllda. Rekommenderat val: önskemålet delas, så att relationer, bröllop och dejtställen markeras klara i 0.197.0 och resten (strand, hotell, köpcentrum, fler jobb) står kvar i kön under hennes namn. Silver- och guldhjärtan (Carl: «så att man kan köpa silver och guldhjärtan») fanns redan sedan 0.194.0 men ligger hos Apple (WAITING_FOR_REVIEW sedan 19 dec). Knappen visar nu «kommer snart» i stället för «…» tills Apple godkänt dem.
- 2026-12-21: v0.197.0 – Dejter, att vara ihop och bröllop (Carl: «fråga en vän att gå på date … bli ett par … gifta sig i kyrkorna … publiken … konfettis»). Datamodell i relation.js, appen 💕 Dejter (dejtapp.js), meddelanden direkt i världen eller via pushservern /van/rel (relnat.js), bröllopet i Söderkyrkan (kyrka.js, brollop.js). Val: sex förutbestämda dejtplatser; dejten räknas när båda står vid dörren inom −30/+90 min; påminnelse 15 min före; bröllop bara när båda är inne samtidigt; alla som är inne bjuds. Ingen appversion i granskning (1.7 ute) → självuppdatering.
- 2026-12-21: v0.196.0 – Landet i ny grafik (Carl: «Grafiken ute på landet håller inte samma kvalitet som i staden … använd Fable om det behövs»). I Pixelcitys egen stadsstil, inte Drömgården. Fyra Fable-agenter ritade var sin del: marken (karta.js), husen (hus.js), staket/träd/skyltar (deko.js) och djuren/traktorn (djur.js); jag granskade med bilder och rättade vägen (färre sprickor), rapsen (tuvor i stället för ränder), tog bort en konstlad damm och gjorde traktorns stubb till en målad remsa. Koordinater, dörrar och gånghinder är oförändrade. Ingen appversion låg i granskning (1.7 ute), så det släpps som självuppdatering.
- 2026-12-20 (kväll): Bonus 13, testet av produktsidan (PPO), beställt av Carl i tornet («Bygg om och skicka in»). Rekommenderade val utan att fråga: testet «Djuren först» med bara skärmbilder, så inget nytt bygge och ingen ny version (en djurikon kräver ett bygge och tas i nästa version). Varianten har bilden «Adoptera ditt första djur» / «Adopt your first pet» (apprapportens p5) först och sedan de tre iPhone-bilderna som ligger ute, i en-US och sv. iPad och övriga språk visar originalet. 50 % av besökarna. Bilden görs med app/tools/ppo-snap.mjs (spelbilder förstorade exakt 2×, skylten om hjärtan i djuraffären utanför bild), testet med app/tools/asc-ppo.mjs. Inskickat till granskning i ett eget inskick (425913fc…). När Apple har godkänt: node app/tools/asc-ppo.mjs starta, låt det gå minst 14 dagar och gör sedan vinnaren till standard.
- 2026-12-20: v0.195.2 – Pixelposten nr 3 (Carl: «Skriv i tidningen igen..»). Förstasidan: Gården blir gemensam för sambor (bild från Landet). Nya artiklar: djurNET-katterna och Nanis önskemål med knappen 💌 Skriv ett önskemål. Djurkontrollen står kvar. Hjärtana nämns inte (granskas hos Apple). Släpps som självuppdatering.
- 2026-12-19 – v0.195.1 (Carl: «skicka in och gör fixen», «en bugg fixa den och släpp allting sen», «fixa så de har samma
  gårdsdjur», «lägg den under inställningarna och mer»): från 4EHIS som självuppdatering: djurNET-djuren som satt fast
  (572b987), sambon på Gården som var utelåst (1a8fe7a), samma gårdsdjur för båda (2c6bb91), Pixelposten nr 2 med
  Djurkontrollens knapp (919f286) och samma knapp i Inställningar och djurNET. Släppt från snabbfilen-f5, eftersom
  släpp-sessionen var borta.
- 2026-12-19: **Hjärtmejlet fungerar.** hello@8bitcat.io är själv en vidarebefordran och kan inte vara mottagare. MEJL_TILL är
  nu en hemlighet i workern (wrangler secret put MEJL_TILL) med den verifierade adressen som hello@ vidarebefordras till, och
  inte en var i wrangler.toml, eftersom repot är publikt. Workern driftsatt igen, och onskemal.mjs mejltest gick fram.
- 2026-12-19: djurNET mellan vänner låste djur (4EHIS: «2 male cats I couldn't sell … they were stuck»). Servern glömmer
  annonserna efter 7 dagar, och spelet trodde då att en vän hade köpt djuret. Nu frågar spelet om köpet verkligen finns (572b987).
- 2026-12-19 – v0.195.0: bilarna (Röda cabben, Rostiga kombin), Neonklubben på Kajgatan 8 med balkongen, Pixelposten
  (stadens tidning med 4EHIS önskelista på förstasidan) och köp- och felmätningen, allt från sessionen snabbfilen-f5.
  Mergat in i släppgrenen efter 0.194.0 (f498c2b), byggt och provat i ren worktree.
- 2026-12-19: Köp- och felmätning (stats8 v2): butiksplatser mobil, dockskap, petaffar, onskemal, appstore; kop med vara,
  belopp och valuta; App Privacy fick Other Diagnostic Data före släppet. Kanalen (Stats8Brygga) kommer i nästa bygge.
- 2026-12-19 – 0.194.0 ute: verify 538 av 538 gröna, pushat (dbd3b73), zip ur ren worktree på taggen, Pages visar
  0.194.0. App Privacy publicerad med fem rader (Device ID, Product Interaction, Other Diagnostic Data för statistik;
  Other User Content och Purchase History för appens funktion; inget kopplat, ingen spårning). Guld- och silverhjärtat
  skapade (9 och 29 kr, förbrukningsvaror, 174 länder utan Kina, granskningsbild 1242×2208) och inskickade till Apple.
  Knappen syns först när Apple godkänt dem. **Mejlmottagaren saknas:** Cloudflare svarar «destination address is not a
  verified address» för hello@8bitcat.io, och arbetarens token får inte läsa vilken adress som är verifierad. Köpen sparas
  ändå på servern (`node tools/onskemal.mjs kop`), och `node tools/onskemal.mjs mejltest` provar mejlet. När Carl har
  sagt adressen: ändra MEJL_TILL i server/kbk-push/wrangler.toml och driftsätt igen.

- 2026-12-19 – v0.194.0, spelaren Cheyennes (4EHIS) önskemål från mejlen 18 dec: tio mysterier, pälsmönster och fem
  frisyrer, disco, polisjobbet med tjuvjakt, bilar, maskeradens veckotema, tio nya plagg och 💌 Önskemål på första
  sidan (kö, egna önskemål, granskning med tools/onskemal.mjs). Hennes bugg: djuren delades av alla figurer och lades
  undan vid byte av figur eller Nytt spel – nu följer de figuren och de undanlagda kan hämtas hem. Guld- och
  silverhjärtan (Carl 19 dec) med kvittokontroll på servern och mejl. Rekommenderade val: pris 9 kr och 29 kr,
  smeknamn i stället för förnamn (App Privacy utan Namn), avslag raderas efter två veckor. Carls ok till släppet kom via
  sessionen snabbfilen-f5 («Carl vill att allt med polisjakten släpps nu»). Byggt ur ren worktree på 36969ba eftersom
  bilarna ritas om ocommittat i arbetskatalogen.

- 2026-12-17 – v0.193.1 (d93d17b), Carl: «fixa de sakerna». Jobbens kantband i js/main.js: en rad tar bara en ren bit
  som också stämmer med scenens punkter närmast kanten (menytavlans enfärgade yta hamnade annars i bandet). Perioden
  mäts på de 70 % renaste raderna (bord gav 96 i stället för 32 och en ljus rand till vänster). Banden byggs vid bildruta
  3, 60 och 150 och blir medianen, så gäster som går förbi kanten inte fastnar. Foodtrucken: ingen kund om menyn saknar
  rätter (felet kom varje bildruta). Nytt prov i jobbkant-test (40 av 41 rader nu, 30 av 41 med gamla koden).
  Lösa verktyg och .vscode-ignoreringen committade (26620cc). Verify: 1 fel av 538, burgare-disk-testets kända slumpfel
  (grönt fristående; banden körs inte i datortesterna). Pushat, zip ur ren worktree på taggen, Pages visar 0.193.1.

- 2026-12-17 – Carls 21 val ur apprapporten byggda (startfil från tornet, «fråga inte Carl, ta de rekommenderade valen»). Allt går som självuppdatering, inget nytt app-bygge. Grafik och ljud är inte rörda (App Store-lägets besked). Inga köprutor. En rad per val:
  1. En lapp åt gången (u7): lappkön i ui.js, väntar på rutor och pratbubblor. **v0.192.0.**
  2. Butiken i flikar (u5): Djur, Bostäder, Presenter, Dockskåpet, För alltid, Pengar. **v0.192.0.**
  3. Guiden går att läsa (u4): mitt uppe, ett steg i taget, större text. **v0.192.0.**
  4. Kortare första start (u3/m2): figuren i tre steg (Namn, Utseende, Kläder), figursteg.js. v0.193.0 (10d53d9).
  5. Huvudmenyn (u2): PIXELCITY i appen, «Fortsätt som X · dag N» överst, 2×2 med Pet mode, Dockskåpet, Nytt spel, ⚙; Inställningar i en egen ruta. v0.193.0 (8f0c9d8).
  6. Mobilen på en skärm (u1): 5 kolumner, dockan Karta/Jobb/Hem/Butik, ⚙ överst, Pet mode och Dockskåp som appar. v0.193.0 (3659672).
  7. Livsmålen efter dag 1 (m4): väljs när guiden är klar, rutan kompakt på telefonen. v0.193.0 (10d53d9).
  8. Ingen veckoruta dag 1 (m5). v0.193.0 (10d53d9).
  9. Första jobbet närmare (m9): taxin bjuder första dagen (`taxiBjuder`). v0.193.0 (14f0e8f).
  10. Doris syns (m10): ingen ny kod – hennes repliker går via `talk.say` → `holdToasts`, så lappkön väntar (lappko-test). **v0.192.0.**
  11. Jobben fyller skärmen (m11): canvasen skärmbred i jobben, banden målas ur scenens egen bild (`ritaKanter` i main.js), inga jobbfiler ändrade. Rekommenderat val i stället för ny kantgrafik i 23 jobb. v0.193.0 (84bf759).
  12. Första lönen aldrig 0 kr (m12): `FORSTA_LON = 40` och ingen lyckoförlust första passet. v0.193.0 (8dfd704).
  13. Guiden fastnar inte (m15): går vidare efter ett pass med 0 kr. **v0.192.0.**
  14. Pet mode från stan (m16): knappen 🐾 hemma (`#hud-djur`) och appen i mobilen. v0.193.0 (593f208).
  15. Djuret valt och nära (m17 = u6): ett djur är alltid valt, kameran 2× med 1–3 djur. v0.193.0 (131ab07).
  16. Kameran nära djuret (a2): följer det valda djuret, bilden fyller skärmen (`viewMax`). v0.193.0 (131ab07).
  17. Lappkön (a3): samma som val 1. **v0.192.0.**
  18. Toning vid scenbyten (a1): 0,26 s, av vid reducerad rörelse. v0.193.0 (d75c1e4).
  19. Mobilen glider upp (a4): 0,15 s upp och ner. v0.193.0 (156c6d7).
  20. Djuret springer hem (a6): väntar bakom dörren tills rutan är stängd, springer fram och hoppar. v0.193.0 (ebb3be2).
  21. Firande när guiden är klar (a7): konfetti och figuren hoppar. v0.193.0 (968698e).
  - v0.192.0: verify 537 av 538 (pixelberg-test föll på tid under last, grönt två gånger fristående, testet gjort tåligare). Pushat, zip uppladdad. **Obs:** `app/paket.mjs` packar arbetsmappen, inte taggen – första zip-filen fick med osläppt kod och byggdes om från en ren worktree på taggen. Kör alltid paket.mjs i en worktree på taggen när arbetsmappen ligger före.
  - v0.193.0 (d200b91): verify 0 fel av 538, men gamlastan-test slutade med fel – «duvorna lyfter» föll (1 av 3 även
    utan last). Duvorna vandrar slumpvis och kommer aldrig tillbaka, så testets fasta punkt hamnade ibland för långt bort.
    Testet går nu till en duva där den står (5/5 gröna); spelkoden orörd → släppt som självuppdatering, zip byggd ur ren
    worktree på taggen (innehåller ritaKanter/ZOOM_OK), Pages visar 0.193.0.

- 2026-12-17 (natt) – Apprapport enligt `rules/rapport.md`, beställd av Carl i tornet. Ingen kod i appen ändrades. Sidan ligger i tornet: https://kingensdator.taildec823.ts.net/rapport/snabbfilen/ (källa `D:\GamesProjects\kontrolltorn\app\rapporter\snabbfilen\`, verktygen i `verktyg\`). Artefakt: https://claude.ai/artifact/EuHUTLo24XGduXJDL7vZae. Den har fem flikar, 38 förslag att kryssa i och 82 skärmbilder i 844×390 och 932×430 (appen går bara liggande). 4 600 bildrutor är filmade med pausad klocka.
  - Största fynden: Nyheter, Butik och Inställningar ligger på sjätte raden i mobilen, under kanten (4 % syns vid 844). Pet mode och Dockskåpet nås inne i spelet bara via Inställningar. Djuret i Pet mode är ~25×10 punkter och har svarta kanter. 53 % av 462 tryckbara saker är under 44 punkter. Första passet kan ge 0 kr och −3 lycka, och då fastnar guiden på «Servera din första kund». Huvudmenyn heter «SNABBFILEN».
  - Försäljning: 220 kr på 3 köp och 193 nedladdningar, mest av våra appar. Sökträffen öppnas av bara 6,6 %. Det som köps mäts inte (butik_oppnad och varan saknas i stats8).
  - Rekommenderade val, alla utan köprutor (regeln i kop.js gäller) och i spelets egen grafik.

- 2026-12-16 – Ljudfixen för iPhone (status 0): `js/core/rec.js` godtar nu `r.ok || r.status === 0` och bara ljudfiler med `byteLength > 0`. Manifesthämtningen (rad 47) fick samma kontroll. Släppt som självuppdatering v0.191.1, tillsammans med music.js-fixen 249f3c3. Samma rättning av rec.js är committad på grenarna expansion-familj (2d5f430), flak (e628b2c, detached) och pet-mode (3c8b19a), utan släpp. snabbfilen-uni rörs inte. **Obs:** i appen hämtas ljudet från GitHub Pages, som svarar 200, så felet slog troligen inte till i nuvarande app. Rättningen skyddar mot det. Bevis: `tools/ljud-iphone-test.mjs` låtsas att svaret är status 0. Den gamla koden blev tyst (7 fel) och den nya är helt grön.
- 2026-12-16 (förmiddag) – v0.191.1 var bara committad lokalt: nattens verify kraschade (alla prov slutkod 0xC0000409), så det blev ingen push. Ny verify av db1553b: 537 av 538 gröna. Felet var burgare-disk-test («köket byter ut en tallrik …»), som är ostadigt även på v0.191.0 (1 fel av 3) och inte har med ljudet att göra. ljud-iphone-test, ljud-test och app-ljud-test är gröna. Pushat main och taggen v0.191.1, `app/paket.mjs` laddade upp pixelcity-0.191.1.zip. Pages visar 0.191.1 (bygget db1553b) och zip-filens sha256 på releasen är samma som den lokala (054953ee…). Nu släppt på riktigt.
