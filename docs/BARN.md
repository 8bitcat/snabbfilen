# Barn i huset (apprapportens del s7)

Sambon och relationerna finns (docs/RELATIONER.md). Det här är nästa steg: ett barn som växer, går i skolan och
har egna önskningar.

## Upplägget (de rekommenderade valen)

- **Adoption, ingen graviditet.** Barnet kommer genom 🏡 Familjecentralen, som är appen 👶 **Familj** i mobilen.
  Det fungerar likadant för ensamstående och par. Inget kostar något och inget går att köpa.
- **Hemmet måste ha plats:** Lägenheten, Radhuset, Villan, Gården eller Takvåningen (`HEM_MED_PLATS`). Bor man i
  husvagnen, Förortsettan eller Lilla rummet säger Familjecentralen «flytta först» och visar knappen 🔑 Bostadsbyrån.
  Flyttar man till något mindre efteråt följer barnet ändå med.
- **Utseendet:** namn (högst 12 tecken, 🎲 slumpar bland festgästernas namn), hud, hår, frisyr och tröja. Barnet ritas
  med spelets egen people-figur (`js/core/people.js`). Bebisen ligger i en vagga som är ritad i kod (`barn-art.js`).
  Namnet går att ändra med ✏️ Ändra. Det är spelarens egen text och visas bara för spelaren själv.
- **Växer efter speldagar:** bebis dag 0–4, barn dag 5–19 och tonåring från dag 20 (`STEG`). När ett nytt steg
  börjar kommer en lapp («har vuxit»).
- **Pixelskolan:** barn och tonåringar går i skolan vardagar 08–15 (dag 1 = måndag). Då syns de inte hemma, och rutan
  visar en bild på skolan. Kl 15 kommer de in genom dörren och berättar något om skoldagen (+1 lycka, en gång per dag).
- **Skolan i staden:** PIXELSKOLAN ligger på Äppelvägen 7 i Villaområdet (se Lärarjobbet i `docs/STADEN.md`). Arbetar
  spelaren som lärare där på en skoldag sitter det egna barnet i klassen, med namnlapp och hjärta på bänken, och är
  stolt efter passet (+1 lycka, en gång om dagen).
- **Sömnen:** bebisen sover 20–07, barnet 21–07 och tonåringen 22–07. Bebisen sover i vaggan med slutna ögon.
- **Önskningar:** 2 för bebisen, 3 för barnet och 2 för tonåringen. På vardagar är läxhjälpen en av dem för skolbarn.
  Listan väljs med ett slumptal per dag och barn, så den blir densamma om spelet laddas om.
  - Hemma, med en knapp i rutan (tar tid på klockan): 🤗 gosa, 🎵 godnattvisa, 🪀 leka, 🎲 spela och 📚 läxhjälp
    (först efter skolan).
  - Ute i spelet (upptäcks av `barnTick`): 🌳 en park i stan (stadsparken, Villaparken), 🐾 djuren (Tassbacken,
    Djurparken, djuraffären, Pet mode m.fl.) och 🧸 en ny leksak från Leksakslådan.
  - En uppfylld önskan ger +3 lycka, och alla på samma dag ger +3 till. Taket är 12 lycka per dag från barnet
    (`g.glad(…, 'barn', GLAD_TAK)`).
- **Sparfilen:** `g.barn` = `null` eller `{ v, namn, look, fodd, steg, dag, berattat, berattelse, glada }`.
  Gamla sparfiler har inget fält och får `null` (`cleanBarn`). Skräp rensas bort. Barnet ingår inte i sambons delade
  hem (`samboSnap`) och synkas inte över nätet. Det syns bara i det egna hemmet och inte hos vänner.
- **Barnvänligt (4+):** inga köp och inga köpuppmaningar. Barnet säger aldrig något om att köpa. Inga texter eller
  bilder från andra spelare.

## Filerna

| Fil | Vad |
|---|---|
| `js/core/barn.js` | Reglerna och datan, utan DOM. Går att prova i Node. |
| `js/core/barnapp.js` | Appen Familj: Familjecentralen, adoptionen, barnets ruta, önskningarna och `barnTick` |
| `js/core/barn-rum.js` | Barnet hemma: vaggan, figuren som går omkring, pratbubblorna och klicket. Skapas av room.js som festen |
| `js/core/barn-art.js` | Vaggan, Pixelskolan och appikonen `familj`, i spelets stadsstil (docs/PIXELGRAFIK.md) |
| `js/scenes/room.js`, `js/core/mobilen.js`, `js/game.js` | Små krokar: rummet, appen i mobilen och `g.barn` i sparfilen |
| `tools/barn-test.mjs` | Provet: reglerna, husvagnen, adoptionen, bebisen, skolan, önskningarna, tonåringen och telefonen liggande |

Översättningarna ligger i paket 151 (`tools/i18n/ut/<språk>-151.json`).

## Fällor

- `g.toys` saknas efter en omladdning tills `toyBag(g)` (js/data/toys.js) har hämtat det sparade. Räkna därför alltid
  leksakerna via `toyBag`, annars uppfylls önskan «en ny leksak» av misstag.
- `barnStart` kör `barnTick` varje sekund. Den ska vara billig och får inte spara i onödan.
