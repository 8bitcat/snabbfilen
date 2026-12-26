# Överlämning – Pixelcity, 2026-12-26 (natten)

## Läget nu
**v0.204.0 är ute sedan 26 dec kl. 03:48: Vänner i stan.** Provad på skarpa sidan utan fel. Paketet till appen är uppladdat.
Kompisgodis är inskickat till Apple. Båda önskemålen är klara med svar. Pixelposten nr 8 följer med versionen.

**Kvar: notisen till alla.** Tidigast 26 dec kl. 18:30, senast 21. Annars 27 dec från 09.
`node app/tools/utskick.mjs visa app/utskick/0204-0-vanner.json`, sedan `skicka`. En timer finns i sessionen kl. 18:37 och försvinner om sessionen stängs.

## Vad som finns i versionen
Kontraktet för alla delar är `docs/INVANARE.md`. Alla siffror finns i `js/data/folk-balans.js`.
1. **60 invånare** med egen relation i sex steg, personkort, appen «Folk i stan», replikerna, scenen när man umgås, sex berättelser.
2. **Stunder** (5 per speldag, 7/9/12 med Socialiseringskursen) och **Kompisgodis**, 10 bitar för 1,99 $ (`folk.kompisgodis`). Carl kallade det relationspiller. Jag valde Kompisgodis eftersom barn spelar och Apple granskar.
3. **Kärlek och familj** med en invånare: kär, ihop, flytta ihop, gifta sig, barn. Bara vuxna. Kön styr ingenting och nämns aldrig.
4. **Husbåten**, sengångare, axolotl och minnessaker.

## Väntar på Apple
Granskningen av Diamanthjärtat och Kompisgodis (syns i spelet först när Apple har godkänt): `node app/tools/asc-iap.mjs lista`.

## Frågor till Carl utan svar
- Vilka platser ska ritas om (pizzerian, kebaben, Sjöboden, pantbanken, karusellhästen)?
- Badrumsgolvet i dockskåpet.

## Bra att veta
- Kompisgodis och husbåten är inte provade på en riktig telefon. Besök hos en vän som bor på husbåten är inte provat med två spelare.
- `mobilen-test` räknar apparna: höj siffran när en app tillkommer.
- Kör aldrig `wrangler deploy` i `server/kbk-push`. Driftsätt med `node D:/GamesProjects/spelservrar/tools/deploy.mjs <servermapp>`.
- Inte committat och inte mitt i huvudmappen: sju `app/tools/asc-*.mjs` (en rad var), `.claude/` och `app/utskick/app-1-8-auto*.json`.
- Kvar att städa, kolla innehåll och ägare först: `C:/GamesProjects/snabbfilen-hygien` och `C:/GamesProjects/snabbfilen-diamant`.
- `burgare-disk-test` faller ibland på slumpade gäster, och `livsmal-test` har ett gammalt fel om arbetspass.
