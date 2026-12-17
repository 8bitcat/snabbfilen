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
