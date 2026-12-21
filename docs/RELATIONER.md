# 💕 Relationer – dejter, ihop och bröllop (Carl 2026-12-21)

Carl: «Bygg ut så man kan fråga en vän att gå på date. Då bestämmer man vart och en tid. Sen får man en notis när
dejten närmar sig på telefonen och inne i spelet. Man får en plats och en pil dit så man kan ses … förutbestämda
ställen … Om man dejtat kan man bli ett par … Då syns det överallt … Spelet ska komma ihåg dejterna … hur länge man
varit ihop och skicka notiser på anniversary. Sen kan man gifta sig i kyrkorna … båda två måste spela samtidigt och
initiera detta. Man kommer till kyrkan, det står en präst längst fram, man går fram dit (ingen exakt ruta) … gubbarna
ställer sig rätt, prästen läser era vows. Sen «you may kiss <namn>» … en kyss med ett smack och ett stort hjärta och
alla i publiken som sitter i stolarna i kyrkan emotar … «vad fint», tårögd emoji, hjärtan … sen går man ut och då står
alla utanför och det kommer massa konfetti som personerna utanför kastar. Spelare ska kunna gå på bröllopet: det går
ut en förfrågan till alla som är inne när man trycker. Trycker de ja hamnar de i publiken i kyrkan, man ser att de
sitter där, för man ser deras namnskylt.»

## Valen (rekommenderade, tagna utan att fråga)
- **Riktig tid** för dejterna (dag + klockslag, t.ex. «i dag 19:00»), inte spelets klocka – annars kan telefonen inte
  påminna. Påminnelse 15 min före och vid tiden: lokal notis i telefonen (js/core/notiser.js) + ruta i spelet.
- **Dejtställena** (relation.js DEJTPLATSER): Kaféet, Glasståndet i parken, Bio Pixel, Pizzeria Napoli,
  Musikpaviljongen, Neonklubben – alla är hus i staden, så pilen (A.guideTo(husId)) och dörren finns.
- **Dejten räknas** när båda står vid ställets dörr i staden (inom ~70 px) från 30 min före till 90 min efter tiden.
- **Bara vänner** (💛 Vänner, båda hållen) kan bjuda varandra på dejt.
- **Bli ihop** efter minst en dejt där ni sågs. Man kan bara vara ihop med en. «💔 Göra slut» finns (båda får veta).
- **Bröllop** i Söderkyrkan (stadens kyrka på Söder). Kräver att ni är ihop och att båda är inne i världen samtidigt.
- **Årsdagar:** en vecka, varje månad första året, sedan varje år (efter bröllopet räknas från bröllopsdagen).

## Data (js/core/relation.js – sparas i spelfilen)
- `g.relation` = null | `{ vid, namn, look, status: 'par'|'gift', sedan, giftSedan, kyrka, firat }`
- `g.dejter` = `[{ id, vid, namn, plats, tid, status, skapad, av, traff }]`
- Hjälpare: `DEJTPLATSER`, `platsAv`, `kommandeDejter`, `pagaendeDejt`, `stadaDejter`, `laggTillDejt`, `dejtById`,
  `kanFragaIhop`, `blivIhop`, `gifta`, `slutaIhop`, `hurLange`, `arsdagar`, `arsdagAttFira`, `relationText`.

## Del 1 – dejter och par (js/net/relnat.js, js/core/dejtapp.js, servern)
Meddelanden `k: 'rel'` mellan två vänner. Är vännen inne i världen (spelaren i playersList() med `vi === vid`) går de
över jobbkanalen (world.js sendJob/onJob, `to` = spelar-id). Annars via pushservern: `POST /van/rel {vid, hemlig, till,
m}` (brevlåda `vr:<till>`, 14 dagar, pushnotis), `/van/rel/hamta`, `/van/rel/kvittera` – samma regler som /van/sms
(bara vänner åt båda hållen, tak per dag). Hämtas i samma slinga som SMS:en (js/net/vanpush.js).
- `{ t: 'dejt', id, plats, tid, namn }` inbjudan · `{ t: 'dejtsvar', id, svar: 'ja'|'nej' }` · `{ t: 'avboka', id }`
- `{ t: 'traff', id }` vi sågs (den som ser den andra vid dörren först säger det, den andra bekräftar)
- `{ t: 'ihop', namn }` vill du bli ihop med mig? · `{ t: 'ihopsvar', svar, sedan }` · `{ t: 'slut' }`
- Världen visar paret: fältet `rl` i world.js publicering = `{ n: partnerns namn, s: 'par'|'gift' }` → 💕/💍 vid
  namnskylten (walkable.js nameTag), på spelarkortet, i 💛 Vänner och 👥 Kompisar.

## Del 2 – bröllopet (js/net/brollop.js, js/scenes/kyrka.js, kyrkans grafik)
Bara när båda är inne. Meddelanden `k: 'bro'` över jobbkanalen. Den som frågar är VÄRD för bröllopet och styr
ceremonin; alla andra följer värdens faser.
- `brollopStarta(A)` (exporteras från js/net/brollop.js, anropas från 💕-appen och kyrkdörren): frågar partnern.
- `{ t: 'fria', to }` → `{ t: 'friasvar', to, ja }` → värden skickar till ALLA `{ t: 'inbjudan', bid, par: [n1, n2] }`
  (ruta «💒 X och Y gifter sig i Söderkyrkan – vill du komma?» Ja/Nej) → gästen `{ t: 'kommer', to: värd }` →
  `{ t: 'plats', to, nr }` (bänkplats) · `{ t: 'fas', bid, fas, t0 }` samling → fram → loften → kyss → ut → konfetti → slut.
- Scenen `kyrka` (A.go('kyrka', { bid, roll: 'brud'|'gast' … })): världens scen-nyckel `kyrka:<bid>` så att alla i
  bröllopet ser varandra (namnskyltar). Prästen längst fram; paret går fram (ingen exakt ruta – nära altaret räcker),
  ställer sig rätt, prästen läser löftena i pratbubblor, «Du får nu kyssa <namn>!», SMACK + stort hjärta, publiken
  (riktiga gäster + påhittade) emotar 🥹😭💕❤️ och säger «Vad fint!». Ut: kyrktrappan, alla står utanför och kastar
  konfetti. Efteråt `gifta(g, 'soderkyrkan')` hos båda, sparat.
