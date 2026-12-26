# Överlämning – Pixelcity, 2026-12-26 (natten)

## Läget nu
**v0.204.0 byggs: Vänner i stan.** Carl godkände allt 26 dec («släpp allting», alla könskombinationer ska fungera, och «när allt är klart … skicka en notis till alla och lägg i tidningen»).
Arbetet ligger i arbetsträdet `C:/GamesProjects/snabbfilen-vanner`, grenen `vanner-i-stan`. Inget är släppt än. Stäng inte sessionen (INTE KLAR).
v0.203.0 (hygienen) är ute.

## Vad som byggs
Kontraktet för alla delar är `docs/INVANARE.md`. Alla siffror finns i `js/data/folk-balans.js`.
1. **60 invånare** med egen relation i sex steg, personkort, appen «Folk i stan», replikerna, scenen när man umgås, sex berättelser.
2. **Stunder** (5 per speldag, 7/9/12 med Socialiseringskursen) och **Kompisgodis**, 10 bitar för 1,99 $ (`folk.kompisgodis`). Carl kallade det relationspiller. Jag valde Kompisgodis eftersom barn spelar och Apple granskar.
3. **Kärlek och familj** med en invånare: kär, ihop, flytta ihop, gifta sig, barn. Bara vuxna. Kön styr ingenting och nämns aldrig.
4. **Husbåten**, sengångare, axolotl och minnessaker.

## Kvar till släppet
1. Granska agenternas delar, bilder till Pixelposten nr 8 (`assets/tidning/folk-*.jpg`, `husbat.jpg`).
2. Kompisgodis i App Store Connect: bild `app/store/iap/kompisgodis-sv.png`, sedan `node app/tools/asc-iap.mjs allt folk.kompisgodis`.
3. Översättning till 13 språk (batch 170 och framåt).
4. `tools/release.mjs`, verify i fyra delar, push, paketet, prov på skarpa sidan.
5. Notis till alla, tidigast 26 dec kl. 18:30 (24 timmar efter den förra) och inte mellan 21 och 09.
6. Önskemålen `my3erwqd8ag7` och `my1r6zumb5v4` till klart med svar.

## Väntar på Apple
Granskningen av Diamanthjärtat: `node app/tools/asc-iap.mjs lista`.

## Frågor till Carl utan svar
- Vilka platser ska ritas om (pizzerian, kebaben, Sjöboden, pantbanken, karusellhästen)?
- Badrumsgolvet i dockskåpet.

## Bra att veta
- Kör aldrig `wrangler deploy` i `server/kbk-push`. Driftsätt med `node D:/GamesProjects/spelservrar/tools/deploy.mjs <servermapp>`.
- Inte committat och inte mitt i huvudmappen: sju `app/tools/asc-*.mjs` (en rad var), `.claude/` och `app/utskick/app-1-8-auto*.json`.
- Kvar att städa, kolla innehåll och ägare först: `C:/GamesProjects/snabbfilen-hygien` och `C:/GamesProjects/snabbfilen-diamant`.
- `burgare-disk-test` faller ibland på slumpade gäster, och `livsmal-test` har ett gammalt fel om arbetspass.
