# Överlämning – Pixelcity, 2026-12-25 (kvällen)

## Läget nu
Inget arbete pågår. Inga bakgrundsjobb, vakter eller köjobb väntar. Äldre överlämningar finns i git-historiken (50e964e).

## Klart
- **v0.203.0 är ute** (hygien: dusch, bad, tandborstning, bubbelpool). Miris önskemål är märkt klart med svar.
- Notisen gick till 42 av 42 telefoner, 0 fel. Pushservern ligger på egna servern.
- Bostäder som saknar dusch eller handfat får det gratis. Ligger duschen i förrådet visar spelet hur man ställer ut den.

## Väntar på Carl (frågan ställd i chatten 25 dec, inget är godkänt)
Två önskemål står som «granskas»:
- `my3erwqd8ag7` (spanska, inget namn): fler husdjur, saker att göra, hus och dekorationer, och figurer (NPC:er) man kan prata med.
- `my1r6zumb5v4` (Kyosa): en pojk- eller flickvän som är en figur i spelet, och familj, utan att bjuda in en spelare.

Mitt förslag, i två uppdateringar:
1. **Vänner i staden:** fasta figurer med namn, hem och personlighet, samtal med svarsval, presenter, vänskap och minne. Dessutom ett nytt hus och nya dekorationer.
2. **Kärlek och familj:** dejta, bli ihop, gifta sig och få barn med en figur. Bygger på del 1.

Äldre frågor utan svar:
- Vilka platser ska ritas om (pizzerian, kebaben, Sjöboden, pantbanken, karusellhästen)?
- Badrumsgolvet i dockskåpet.

## Väntar på Apple
Granskningen av Diamanthjärtat. Läget är inte kollat sedan 23 dec: `node app/tools/asc-iap.mjs lista`.

## Nästa steg när du väcks
1. Carl säger ja: `node tools/onskemal.mjs godkann <oid>`, bygg del 1 och visa honom bilder på figurerna innan något släpps.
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
