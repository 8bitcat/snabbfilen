# Överlämning – Pixelcity, 2026-12-23 (eftermiddagen)

## Läget nu
Inget arbete pågår (23 dec 15:00). Inga bakgrundsjobb, vakter eller notiser väntar.
- **1.8 är ute i App Store.** **v0.201.0** (429b032) och **v0.202.0** (d17d87e) är ute som självuppdateringar.
- Båda önskemålen (M och Nani) är märkta klart.
- Priser: silver 3,99 $, guld 4,99 $, diamant 9,99 $ (`onske.diamant`, inskickat till Apple 23 dec 04:01).

## Utskick 23 dec (båda har gått)
- 09:30, M:s önskemål: 19 av 32 telefoner fick notisen, 13 fel.
- 13:12, 1.8-notisen: 22 av 32 fick den, 10 fel. Den gick innan Carl hade svarat på om den skulle stoppas, så en del spelare fick två notiser samma dag.
- Alla fel är Apples 429 `TooManyProviderTokenUpdates`. Troligen (inte utrett) skapar `server/kbk-push` nya APNs-token för ofta. Skicka inte om. Rätta före nästa utskick.

## Väntar på
- **Carl:** vilka platser ska ritas om? Han fick skärmbilder av allt 23 dec. Mitt förslag: Pizzerian (jobbet), Kebaben, Sjöboden, Pantbanken och Pixelbergs karusellhäst (`ritaHast` i `js/scenes/pixelberg.js`). Inget är påbörjat.
- **Carl:** badrummets golv i dockskåpet är fortfarande obesvarat.
- **Apple:** granskningen av Diamanthjärtat. Ingen ny version behövs.

## Ej omritat (enligt git-historiken)
- Butiker: kafé, kebab, närbutik, pantbank, bank, bio, bostad, leksaker, sjöboden (`js/scenes/shop-*.js`).
- Jobb: pizzeria, kafé, frukt, flyg, incheckning (`js/jobs/jobb-*.js`). Dessutom många av stadens hus.

## Nästa steg när du väcks
1. Apple har svarat om diamanten: `node app/tools/asc-iap.mjs lista`. Godkänd: kolla att knappen visar pris i appen. Nekad: läs orsaken och rätta.
2. Carl har valt platser: rita om dem i Pixelcitys egen stil (docs/PIXELGRAFIK.md), med agenter utan `model` (Opus 5.6).
3. Utred 429-felet i `server/kbk-push` (återanvänd token i minst 20 minuter, även mellan anrop) och driftsätt.
4. Pusha main (överlämningarna och kvittot är bara lokala).
5. Städa `C:/GamesProjects/snabbfilen-diamant` (redan mergad, troligen låst av `wrangler dev --port 8796`). Kontrollera vem som äger processen först.

## Bra att veta
- Sju filer i `app/tools/asc-*.mjs` har en rad som laddar `C:/GamesProjects/_lock/asc-vakt.mjs` (spärr för Apples timkvot). En annan session lade in den och den är inte committad.

## Bevis
- Notisloggar: `tools/out/utskick-0202.log` och `tools/out/utskick-app-1.8.log`. Kvitton: `app/utskick/*.skickat.json`.
- Provloggar: `tools/out/verify-885f03c-del1av4.log` … `del4av4.log` (102 prov; bjuda-test rättat och sedan 8 av 8 gröna).
- Skärmbilder: `tools/out/natt-0202/<del>`. Beslut: BESLUT.md, v0.201.0 och v0.202.0.

## Proven
`node tools/verify.mjs <ref> --port P --del k/4` i fyra delar samtidigt tar ungefär 45 min. Egen Node-server (`tools/provserver.mjs`). På lastad dator: `NODE_OPTIONS="--require …/tools/langsam-dator.cjs"`.

## Kvar / kända småsaker
- linne-test: «varje butik har skyltfönster … ls_hus2» föll redan före natten (Neonklubben har ingen expedit i fönstret).
- Kockduellens utmaning är inte provad mellan två riktiga telefoner. De nya platserna är inte provade på en riktig telefon.
- Apples text för guldhjärtat säger «först i kön», men diamant går numera före. Spelets egen text är rätt.
- På dator täcker Tidningen-knappen delvis svaren i några jobb.

---

# Överlämning – Pixelcity, 2026-12-22 (eftermiddag)

## Läget nu
Inget arbete pågår. Byggjobbet bygg:311 är klart. Inga egna agenter eller vakter körs.
- **Appversion 1.8 (bygge 14) är inskickad** till App Review: reviewSubmission **bd1740d7**, WAITING_FOR_REVIEW sedan 22 dec 12:08 UTC, AFTER_APPROVAL.
  I samma inskick ligger köpen djur.ponny, djur.ara och djur.skoldpadda (29 kr, inAppPurchaseVersion), Sportlovet (6850625927) och Alla hjärtans dag (6850624627).
  Bygget gjordes hemma från v0.200.1 i worktreen `../snabbfilen-ut`. TestFlight IN_BETA_TESTING, Carl INSTALLED, 0 kraschrapporter, likhetskoll ≤1 %, inskickskoll 0 fel.
  Skriptet `tools/out/skicka-1.8.mjs` (ignoreras av git) lade in raderna i utkastet. Apple tillåter bara 2 inskick: det andra är nyårsfesten 90b701f3.
- **Medan 1.8 granskas: ingen självuppdatering.** Ändringar byggs som 1.8 bygge 15+ till TestFlight (`ios-linux/bygg.sh pixelcity 1.8`).
- **v0.200.1 ute** (6c489ce): 16 glömda platser omritade (glomda-a…e) + «Lyft med 🥈/🥇» på alla önskemål. Servern driftsatt 6b5a08f3.
- **v0.200.0 ute** (705fa69): s5–s8. Tornet: rapport-snabbfilen 17/17 klara.
- Detaljer: BESLUT.md (blocken 0.200.1 och 0.200.0). Före/efter-bilder: `tools/out/glomda/efter`, kontroll: `tools/out/glomda/kontroll`.

## Stående regel: push vid varje släpp (Carl 22 dec)
Sker automatiskt: `app/paket.mjs` startar `utskick.mjs auto <ver>` när zippen är ute, och för App Store-versioner körs
`utskick.mjs vakta-appstore <ver>` (för 1.8 startad 22 dec, PID 26776, logg `tools/out/utskick-app-1.8.log`; startas om efter omstart av datorn).
Vill du ha en bättre text: lägg `app/utskick/<nyckel>-<kort>.json` (alla 14 språk, ≤178 tecken) före paket.mjs. Spärrar: prisord,
ett per dygn, 21–09. En patch med nyheter släpps med `--type feat`, för `fix` går inget utskick. Se BESLUT.md 22 dec.

## Väntar på Carl
- **Badrummets golv i dockskåpet:** fortfarande obesvarat.
- **Terrassen:** B valdes. A = 06ecc59 (`wf_01b0e4fe-98e-1`), C = 6b95b94 (`wf_12b9c9ec-d24-9`) ligger kvar.
- Ej omritat: Pixelbergs karusellhäst (`js/scenes/pixelberg.js` `ritaHast`).

## Nästa steg
1. När 1.8 är godkänd: bekräfta att köpen och eventen är godkända (`app/tools/asc-iap.mjs lista`, `asc-event.mjs lage`). Självuppdateringar får gå ut igen.
   **Direkt efter godkännandet: merga grenen `tidning-staden` (5967bf8, Pixelposten nr 5 «Någon har fixat till staden i natt», Carl 22 dec)
   in i main och släpp den som självuppdatering** (`release.mjs minor --type feat --scope tidning …`, push, paket.mjs). paket.mjs skickar då
   utskicket själv. 1.8:s eget utskick skickas av vakta-appstore vid READY_FOR_SALE; dygnsspärren gör att tidningens utskick väntar till dygnet efter.
   Bygget med artikeln ligger i TestFlight som 1.8 bygge 15.
2. Städa: `../snabbfilen-ut` (efter godkännandet), `../snabbfilen-bygge` (app-hemmabygge är inne i main) och resten av agent-worktreesen
   under `.claude/worktrees/` utom terrass A/C. `../snabbfilen-omritning` och `../snabbfilen-rapport1` är inne i main.

## Bevis
- Verify 986aa25 (omritning + main): 537/538 gröna, logg `../snabbfilen-omritning/tools/out/verify-986aa25.log`. Felet
  (forsta-start-test: Karriär 4 px under kanten i livsmålen på telefonen p.g.a. tjockare pixelram) rättat i ee45a8a, testet grönt.
- Verify 9927238 (0.198.0): 538/538 gröna.
- Kända gamla fel: livsmal-test «varje pass −3», linne-test ls_hus2, accessoarer-test «mobil: längst ner följer kameran med»;
  tradgard-test och pets-room-test är ostadiga.
- Före/efter-bilder: `tools/out/omritning/` (`v2-*` = andra varvet). Första målningen: värst Arenans mark 105 ms på datorn (en gång per session).

# Inför nästa appversion (1.8) – gör först

1. **Åldersdeklarationen:** Apples fråga «Dating and Relationships» (`datingAndRelationships`) är obesvarad, och appen
   har dejter och bröllop mellan spelare sedan 0.197.0. Besvara den ärligt i ASC:s åldersdeklaration och beskriv
   funktionen i Review Notes: tecknade dejter på förutbestämda ställen, bara mellan vänner åt båda hållen, ingen ny chatt,
   en kyss och ett bröllop utan något sexuellt. Blir åldersgränsen högre än 4+ accepteras det (BESLUT.md 21 dec kväll).
2. Djurikonen (alternativ appikon) ska med i bygget och testas med PPO (se avsnittet om PPO nedan).

# Tillägg 2026-12-21 – Dejter, ihop och bröllop (v0.197.0)

- Spec och protokoll: `docs/RELATIONER.md`. Data: `js/core/relation.js` (g.relation, g.dejter).
- Appen 💕 Dejter: `js/core/dejtapp.js`. Meddelanden: `js/net/relnat.js` (k:'rel' i jobbkanalen, annars pushservern `/van/rel`, `/van/rel/hamta`, `/van/rel/kvittera`).
- Bröllopet: `js/net/brollop.js` (k:'bro') + scenen `js/scenes/kyrka.js` med grafiken i `js/kyrka/kyrka-art.js`.
- Tester: `tools/dejt-test.mjs`, `tools/brollop-test.mjs` (SHOTS=<mapp> sparar bilder). Översättningar: paket 138.
- Fälla: `tools/i18n-in.mjs` skriver om ALLA gamla `ut`-filer från `svar` – återställ dem med git och behåll bara det nya paketet.
- Pushservern (`server/kbk-push`) måste vara driftsatt med `/van/rel`, annars når dejtinbjudningar bara vänner som är inne.
  **Driftsatt 21 dec ~16:05** (version 60fbce3a, `node test.mjs` allt grönt). `/` och `/onskemal/lista` svarar som förut.
- **Tacket:** önskan kom från **Nani** (oid mxu9ubxe442t). Pixelposten nr 4 (`js/core/tidning.js` `karleksSidan`) tackar henne,
  och hennes berättelse ligger i `js/data/onskemal.js` (id `nani`, bilderna `assets/onskemal/dejt|brollop|konfetti.jpg`).
  Önskemålet delades: mxu9ubxe442t = relationer, bröllop och dejtställen (sätts `klart --ver 0.197.0` när släppet är ute),
  mxxflzje5xdh = resten (strand, hotell, köpcentrum, läkare/lärare), i kön under Nani. Översättningar: paket 139.
- **Hjärtköpen** (onske.guld/onske.silver) står WAITING_FOR_REVIEW hos Apple sedan 19 dec. Tills de är godkända visar knappen
  «kommer snart» (onskemal.js `priserSvar`, provet 6b i `tools/onskemal-test.mjs`). Inget att göra i koden när Apple godkänt.
- **Fälla:** släppcommiten bdf9f5b var taggad v0.197.0 men inte pushad. `release.mjs` gjorde då 0.198.0. Den ångrades, och
  ändringarna lades i 83baba3 med taggen v0.197.0 flyttad dit. Kolla `git tag -l` och Pages-versionen innan `release.mjs`.

# Tillägg 2026-12-21 – Landet i ny grafik (v0.196.0)

- Hela landet är omritat i stadens kvalitet: marken i `js/landet/karta.js`, husen i `js/landet/hus.js` (nytt, med `husNatt` för fönstrens sken),
  staket/träd/skyltar/småsaker i `js/landet/deko.js` (nytt, `dekoBitar()`), djuren och traktorn i `js/landet/djur.js`. `drawTrad` är borttagen;
  träden är stadens (`propKit().tree`).
- Koordinaterna i karta.js (HUS, hagarna, GRIND, BUTIK …) och `landHinder()` är oförändrade. Brevlådorna, mjölkpallen och plastbalarna har egna
  gånghinder i `js/scenes/landet.js`. Hästarna är större nu (~50×45), så klickytan och hagmarginalen är större.
- `paintLand` tar ~0,65 s på datorn (mätt i headless Chromium), inte mätt på telefon.
- Bilder: `node tools/landet-snap.mjs --port <port> --out tools/out/x [--spots "x,y;…"] [--hour 21]`. Före: `tools/out/landet-fore/`, efter: `tools/out/landet-efter2/`, `djur-efter/`.
- `tools/landet-test.mjs` läser nu stadens östra kant ur kartan (staden hade blivit bredare och provet föll). Det och `hast-test` är gröna.

# Tillägg 2026-12-20 – Testet av produktsidan (PPO) och djurikonen

- **PPO-testet «Djuren först» är inskickat och väntar på Apple** (WAITING_FOR_REVIEW, test 4030e3bf-ffa6-48b3-8e67-e5dec58131ef, eget inskick 425913fc). Hälften av besökarna i en-US och sv ser bilden «Adopt your first pet / Adoptera ditt första djur» först, och sedan de tre iPhone-bilderna som ligger ute. iPad och övriga språk visar originalet.
- **När Apple har godkänt testet:** starta det med `node app/tools/asc-ppo.mjs starta` (`lista` visar läget). Låt det gå minst 14 dagar, eller tills Apple visar ett säkert resultat, och gör sedan vinnaren till standard. Ingen egen vänteloop: tornet väcker appen när Apple har svarat.
- **Djurikonen (apprapportens p5) följer med nästa version.** En alternativ ikon måste ligga i bygget (alternate app icons), så den testas med PPO först när nästa version är ute.
- Bilden görs om med `node app/tools/ppo-snap.mjs --lang en|sv` (servern på SMOKE_PORT). Utsnitten väljs per språk, eftersom djuren går omkring. Bilderna ligger i `app/store/ppo/`, som git ignorerar.

# Tillägg 2026-12-17 – Apprapportens 21 val (v0.192.0 + v0.193.0)
- Alla 21 val är byggda, och vad som hör till vilket släpp står i BESLUT.md (en rad per val). Allt går som självuppdatering, inget nytt app-bygge.
- **v0.192.0** är ute (3c16198, Pages 0.192.0, zip-filen byggd från taggen). **v0.193.0** (d200b91) är taggad. Se BESLUT.md för om den är pushad.
- **Fälla:** `app/paket.mjs` packar ARBETSMAPPEN, inte taggen. Ligger mappen före släppet, kör den i en worktree på taggen. node_modules
  kopplas in som en junction från huvudmappen. Ta bort junctionen innan worktreen tas bort, så att node_modules inte raderas.
- Nya prov i verify: `forsta-start-test`, `toning-test`, `petzoom-test` (Pet mode nära + djuret springer hem), `jobbkant-test`.
  `tools/jobbkant-snap.mjs` lägger alla 23 jobb på ett kontaktark (`tools/out/kant-ark.png`) i telefonens läge.
- Robotar ser det gamla läget, och flaggorna tar fram det nya: `?toning` (scenbyten), `?petzoom` (kameran i Pet mode), `?mobfill` (telefonens
  fyll-läge, behövs för jobbens band). Inställningar öppnas nu i en egen ruta över menyn. Esc stänger rutan först, och proven trycker Esc två gånger.
- Jobbens band (`ritaKanter` i main.js) tas från scenens tredje bildruta. En skylt som går ända ut till kanten (menytavlan i
  Burgarbaren) kan fortsätta lite i bandet. Riktig kantgrafik per jobb står kvar i backloggen.

# Tillägg 2026-12-16 – 🔊 Ljudet på iPhone (v0.191.1)
- Släppt som självuppdatering **v0.191.1** (db1553b, taggen pushad, paketet `pixelcity-0.191.1.zip` på releasen,
  Pages visar 0.191.1). `js/core/music.js` och `js/core/rec.js` godtar status 0 från Capacitors filserver.
- Prov: `tools/ljud-iphone-test.mjs` (fetch låtsas svara status 0) är grönt. Det ingår inte i verify, så kör det för hand.
- **Ostadigt prov:** `burgare-disk-test` («köket byter ut en tallrik …») faller ibland, även på v0.191.0. Det har inget
  med ljudet att göra, men bör ses över.
- Verify tar ungefär 1,5 timme. Kör den fristående (Start-Process), annars stoppar verktygets tidsgräns den.
- Det finns en kvarlämnad verify-worktree `C:\GamesProjects\snabbfilen-verify-8867` från nattens krasch (låst fil). Ta bort den
  med `git worktree remove --force` när den inte längre är låst.

# Överlämning – Pixelcity (snabbfilen), 2026-12-15

## Läget nu
Uppdraget från Kontrolltornet, «Dela + Fler spel», är klart och släppt som självuppdatering **v0.191.0**.
Inget arbete pågår. Inget väntar på Apple, byggkön eller grafikkortet. Det gjordes inget nytt bygge och inget
inskick, eftersom det inte behövdes.

## Klart
- **Fler spel** (`js/core/flerspel.js`): listan hämtas från https://appar.8bitcat.io/flerspel via
  `flerspel8.hamta({ app: 'pixelcity', bundle: 'io.eightbitcat.pixelcity', reserv })`. Den visar 31 av våra spel med
  Apples ikoner, utan Pixelcity självt, och går att rulla. Utan nät visas den sparade listan (12 h), annars den
  inbyggda reservlistan med ikonerna i `assets/flerspel/`.
- **Dela:** `js/core/flerspel8.js` är kopierad oförändrad från `D:\GamesProjects\appar-8bitcat\klient\`. All delning
  går till https://apps.apple.com/app/id6818844405 (`delaPixelcity()` i flerspel.js):
  - Pet mode-inbjudan (`js/pets/petmode-dela.js`), med «Min kod: …» i texten.
  - Den nya knappen «📨 Tipsa en kompis» i 👥 när man är ensam i stan (`js/main.js`).
  - Ingen github.io-länk och ingen sms:-länk är kvar. Appen har ingen CSP.
- **Översättningar:** fyra nya texter på alla 13 språk (`tools/i18n/ut/*-118.json`), byggda med `tools/i18n-bygg.mjs`.
- **Släppt:** release-commit 1acd26f med taggen v0.191.0, pushad till main (7d1b18c). GitHub Pages visar 0.191.0.
  Paketet `pixelcity-0.191.0.zip` ligger på GitHub-releasen, så appen hämtar det själv.
- **Till nästa appbygge:** `@capacitor/share` 8.0.3 (cd418fa) ger iOS egen delningsruta. Fram till dess används
  navigator.share, annars kopieras länken.

## Bevis
- `tools/flerspel-test.mjs` är ALLT GRÖNT. Det provar listan från nätet (låtsad), reservlistan utan nät på sv och en,
  att delning och kopiering ger App Store-länken och att flerspel8.js är oförändrad.
- Prov mot riktiga appar.8bitcat.io: 31 spel, alla ikoner laddade.
- `tools/out/verify-v0.191.0.log`: 537 av 538 gröna. kop-test föll en gång där, men var sedan grönt 3 gånger i rad,
  så det var en engångsföreteelse.

## Bra att veta (fällor)
- **gh-kontot:** git push och `app/paket.mjs` kräver kontot 8bitcat. gh står på carlpalsson. Byt inte konto, utan kör så här:
  - `GH_TOKEN=$(gh auth token -u 8bitcat) node app/paket.mjs`
  - push med `-c http.https://github.com/.extraheader="AUTHORIZATION: basic <base64 x-access-token:TOKEN>"`
- **Testserver:** starta på en ledig port och **både** `--bind 127.0.0.1` och `--bind ::1`, annars hänger proven på
  sidladdningen. Port 8931 och andra fasta portar kan vara upptagna av andra spel.
- Mappen var 18 commits efter origin vid start. Kör `git fetch` och `git pull --ff-only` först.

## Väntar / nästa steg
- Inget väntar. Nästa appbygge tar med `@capacitor/share` (kör `cap sync` i bygget).

## Öppna frågor / städning åt Carl
- Stashen «WIP main — asc-nominering lokalt (finns i origin)» innehåller samma ändring som redan finns i origin och
  kan tas bort.
- `.gitignore` och `app/tools/codemagic.mjs` var ändrade innan den här sessionen och är fortfarande inte committade.
- Den här överlämningen är committad lokalt men inte pushad (den behövs inte på GitHub Pages).
