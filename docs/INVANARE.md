# 👥 Folk i stan – relationer med invånarna

Carl 2026-12-25/26: «man kan i princip ha en relation med alla npc:er som finns i staden», «lägg in alla 60», «en valuta
som bestämmer hur mycket man kan interagera», «man ska kunna vara ihop med en tjej om man är tjej och kille om man är ihop
med en kille, alla kombinationer ska funka».

## Filerna
| Fil | Vad |
|---|---|
| `js/data/folk-balans.js` | ALLA siffror (stunder, poäng, krav). Ändras bara här. |
| `js/data/invanare.js` | De 60: `{ id, namn, yrke, plats, gillar, hus, sort, humor, baraVan?, barn?, look }` |
| `js/data/invanare-prat.js` | Replikerna (se «Prat» nedan) |
| `js/core/folk.js` | Reglerna, ingen skärm. `g.folk` sparas. |
| `js/core/folkapp.js` | Personkortet `openPerson(A, id, { nara, sag, vanta, slapp, bjud })`, appen `openFolk(A)`, `openBrist` |
| `js/core/folkkarlek.js` | 💕 delen i personkortet: kär, ihop, flytta ihop, gifta sig, barn |
| `js/core/folk-ikoner.js` | Pixelikonerna (16×16, läggs i `KARTOR` i pixikon.js) |
| `js/scenes/stund.js` | Scenen när man gör något ihop |
| `js/city/life.js` | `valjInvanare`/`invanarLook`: de som går i staden är invånarna (`ped.inv` = id) |
| `tools/folk-regler.mjs` | Reglerna och ⚖️ mätningen av tempot. Måste vara grön efter varje ändring av siffrorna. |

## Reglerna i korthet
- Steg 0–5: 🤍 Främling, 💙 Bekant, 💚 Kompis, 💛 God vän, 🧡 Nära vän, ❤️ Bästa vän. Ett steg man har nått försvinner aldrig.
- 💬 5 stunder per speldag, 7/9/12 med Socialiseringskursens tre delar (`edu.social1–3`), +1 om man vaknar glad och ren.
- `variant(g, id)`: `'van'` (vänner), `'nara'` (God vän och uppåt), `'par'` (kärleken).
- Kärlek bara mellan vuxna. Några vill bara vara vänner (`baraVan`) och säger det snällt. **Kön nämns aldrig** och styr
  ingenting: använd personens namn, «hen», «din partner», «den du är ihop med». Aldrig pojkvän/flickvän/han/hon.
- Barnen (`barn`) går bara att vara vän med: prata, present, parken, fika.
- Är man ihop med en spelare (`g.relation`) kan man inte bli ihop med en invånare, och tvärtom.

## Scenen `stund`
`A.go('stund', { id, akt, res, tillbaka })`. Allt är redan bokfört (stunder, pengar, tid) innan scenen startar.
`akt` = bank | fika | middag | bio | hemma | klubb, `res.v` = van | nara | par. När den är klar (12–18 s, ett tryck
hoppar vidare): `A.go(tillbaka === 'room' ? 'room' : tillbaka)` och sedan `stundKlar(A, id, res)` från folkapp.js.

## Prat (`js/data/invanare-prat.js`)
- `halsning(q, { steg, ny, dag, humor })` → en rad.
- `samtal(q, { nr, steg, dag })` → `{ q: 'raden', svar: [[text, 'bra'], [text, 'ok'], [text, 'dryg']], tack: 'svaret på det bra' }`
- `reaktion(q, ton)` ton = 'bra' | 'ok' | 'dryg' | 'pres' | 'presbra' → en rad.
- `kapitel(id, 1–5)` → `{ titel, rader: [3–4 rader], slut }` för de sex i `BERATTELSER`.
- `minnesrad(q, { akt, v }, dagarSedan)` → «Minns: ni åt middag för 3 dagar sedan.»

## Gemensamma regler för alla som bygger
- Svenska i koden genom `$t('…')` / `` $t`… ${x} …` `` (docs/SPRAK.md). Kort och enkel svenska utan talstreck i mitten av meningar.
- Grafik: docs/PIXELGRAFIK.md. Ett pixelkorn, 3–4 toner per ramp, raster i stället för genomskinlighet, mörk färgad kontur, aldrig svart.
- För alla åldrar: alkoholfritt, ingen nakenhet, högst en puss på kinden eller en kram. Inga figurer säger «köp».
- Människor ritas med `drawPerson`/`personSprite` (js/core/people.js), aldrig egna figurer.
