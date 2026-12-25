# Överlämning – Pixelcity, 2026-12-25 (kvällen)

## Läget nu
Avslutande överlämning, uppdaterad efter att förslaget visades för Carl. Inget arbete pågår. Inga bakgrundsjobb, vakter eller köjobb väntar. Äldre överlämningar finns i git-historiken (50e964e).

## Klart
- **v0.203.0 är ute** (hygien: dusch, bad, tandborstning, bubbelpool). Miris önskemål är märkt klart med svar.
- Notisen gick till 42 av 42 telefoner, 0 fel. Pushservern ligger på egna servern.
- Bostäder som saknar dusch eller handfat får det gratis. Ligger duschen i förrådet visar spelet hur man ställer ut den.

## Väntar på Carl (frågan ställd i chatten 25 dec, inget är godkänt)
Två önskemål står som «granskas»:
- `my3erwqd8ag7` (spanska, inget namn): fler husdjur, saker att göra, hus och dekorationer, och figurer (NPC:er) man kan prata med.
- `my1r6zumb5v4` (Kyosa): en pojk- eller flickvän som är en figur i spelet, och familj, utan att bjuda in en spelare.

Carl vill (25 dec): en egen relation med ALLA figurer i staden. Först bara prata, sedan mer ihop: bänken i parken, middag, klubb och dans, beroende på vilken relation man har.
Förslaget med bilder är visat för Carl och väntar på hans ja (https://claude.ai/artifact/HHZkfcEjLTQB6PE397FDvn, privat):
1. **Vänner i stan:** 60 fasta invånare, mätare 0–100 i sex steg (Främling 0, Bekant 10, Kompis 25, God vän 45, Nära vän 70, Bästa vän 90), personkort, appen «Folk i stan», bänk, fika, middag, bio, klubb.
   Carl (26 dec): en valuta styr hur mycket man kan umgås, en **socialiseringskurs på högskolan** ökar banken, och **relationspiller, 10 st för 1,99 $**, fyller mätaren helt. Siffrorna ska följa balansguiden (`C:/GamesProjects/balansagenten/NYTT-SPEL.md`).
   Mina siffror: **Stunder**, 5 per speldag, efter kursens tre delar 7, 9, 12 (+1 om man är glad och ren). Fylls på efter sömn, men bara om man varit vaken minst 6 speltimmar. Kostnad: prata 1, present 1, bänk 2, fika 2, middag/bio 3, hemma 3, klubb 4. Poäng: första mötet +8, prata 2, present 1,5, bänk/fika 1,5, middag/hemma 2, klubb 2,5. Per person och speldag: prata en gång, en present, en större sak.
   Beräknat (`tools/out/forslag/balans.mjs`, ej mätt i spelet): första steget 2–3 min, första bästa vän dag 6–9, alla sex dag 19–26 (mål 21), köpare högst 1,24× fortare, nytt 9–13 av 14 dagar (måste fyllas med händelser). Mät i spelet före släpp.
   Öppet: namnet «piller». Jag föreslår Kompisgodis (barn spelar, Apples granskning).
2. **Kärlek och familj:** Kyosas önskemål. Bara mellan vuxna figurer.
3. **Husbåten** i Fiskehamnen, sengångare och axolotl, minnessaker, och resten av butikspersonalen.
Skisskoden (figurer, husbåt, djur, saker) och sidan ligger i `tools/out/forslag/` (ignoreras av git).

Äldre frågor utan svar:
- Vilka platser ska ritas om (pizzerian, kebaben, Sjöboden, pantbanken, karusellhästen)?
- Badrumsgolvet i dockskåpet.

## Väntar på Apple
Granskningen av Diamanthjärtat. Läget är inte kollat sedan 23 dec: `node app/tools/asc-iap.mjs lista`.

## Nästa steg när du väcks
1. Carl säger ja: `node tools/onskemal.mjs godkann <oid>`, bygg del 1 enligt förslaget.
   Stadens folk slumpas i dag i `js/city/life.js` (`spawn`, `makeLook`) och behöver bli fasta invånare med id.
   Det som finns i dag: `js/core/bjuda.js` (bjuda folk på mat), `js/core/relation.js` + `docs/RELATIONER.md` (kärlek mellan spelare), `js/core/barn.js`.
   Rita i Pixelcitys egen stil (docs/PIXELGRAFIK.md), agenter utan `model`.
2. Apple har svarat om diamanten: godkänd → kolla att priset visas i appen, nekad → läs orsaken och rätta.

## Bra att veta
- Kör aldrig `wrangler deploy` i `server/kbk-push`. Driftsätt med `node D:/GamesProjects/spelservrar/tools/deploy.mjs <servermapp>`.
- Inte committat och inte mitt: sju `app/tools/asc-*.mjs`, `.claude/` och `app/utskick/app-1-8-auto*.json`.
- Kvar att städa, kolla innehåll och ägare först: `C:/GamesProjects/snabbfilen-hygien` (grenen är mergad) och `C:/GamesProjects/snabbfilen-diamant`.
- Den här överlämningen är committad lokalt men inte pushad.

## Bevis och kända fel
- Verify v0.203.0: 91 av 92 testskript gröna. `burgare-disk-test` faller ibland på slumpade gäster, även i förra versionen.
- `livsmal-test` har ett gammalt fel om arbetspass.
- Skarpa sidan: 4 av 4 genomkörningar. Inte provat på en riktig telefon.
- Kvitto på notisen: `app/utskick/0203-0-hygien.skickat.json`. Beslut: BESLUT.md, v0.203.0.
