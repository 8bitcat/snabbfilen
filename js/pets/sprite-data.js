// Arter och raser för husdjuren (data). Hund, katt och kanin har 3D-rigg (pet-art.js); arter med sma: true målas av sma-djur.js. Importeras via sprites.js (SPECIES).
// Färger som heltal 0xRRGGBB. Mönster (pat): se pet-art.js (coatOf).
import { $t } from '../core/i18n.js';
export const SPECIES = {
  katt: {
    id: 'katt', namn: $t('Katt'), plural: $t('Katter'), unge: $t('Kattunge'), ung: $t('Ung katt'), vuxen: $t('Katt'), ljud: $t('Mjau!'),
    breeds: [
      { id: 'tigrerad', namn: $t('Tigrerad'), pris: 900, beskr: $t('Klassisk brunrandig huskatt med M i pannan.'), pat: 'tabby', c: 0x9a7650, c2: 0x3e2c20, belly: 0xd8c3a0, eye: 0x8fb040 },
      { id: 'svart', namn: $t('Svart'), pris: 900, beskr: $t('Kolsvart och blank, med gula ögon.'), pat: 'solid', c: 0x2a2630, eye: 0xe8c030 },
      { id: 'vit', namn: $t('Vit'), pris: 1100, beskr: $t('Snövit med rosa nos och blå ögon.'), pat: 'solid', c: 0xf2efe8, eye: 0x5aa0e0, nose: 0xf0a0b0 },
      { id: 'rodkatt', namn: $t('Rödkatt'), pris: 1000, beskr: $t('Orange och randig – full av bus.'), pat: 'tabby', c: 0xe0913c, c2: 0xb05a1e, belly: 0xf4d0a0, eye: 0xd8a030 },
      { id: 'skoldpadd', namn: $t('Sköldpadd'), pris: 1200, beskr: $t('Fläckig i svart och rödbrunt – alltid en hona i verkligheten.'), pat: 'tortie', c: 0x2e2830, c2: 0xc8783a, c3: 0xe8b070, eye: 0xd8a030 },
      { id: 'smoking', namn: $t('Smoking'), pris: 1000, beskr: $t('Svartvit med vit bringa och vita tassar.'), pat: 'tux', c: 0x26242c, c2: 0xf2efe8, eye: 0x9ac040 },
      { id: 'blagra', namn: $t('Blågrå'), pris: 1500, beskr: $t('Rund och mjuk, blågrå päls och koppargula ögon.'), pat: 'solid', c: 0x7c8494, eye: 0xe09a30, round: true },
      { id: 'siames', namn: $t('Siames'), pris: 2200, beskr: $t('Ljus kropp, mörka tassar, öron och ansikte. Pratglad.'), pat: 'points', c: 0xeee0c8, c2: 0x4a3428, eye: 0x4a90e0, slim: true },
      { id: 'skogkatt', namn: $t('Norsk skogkatt'), pris: 2800, beskr: $t('Stor och luddig med tofsar på öronen och yvig svans.'), pat: 'tabby', c: 0x8a7a68, c2: 0x3a3028, c3: 0xf2ece0, belly: 0xf2ece0, eye: 0x9ab040, fluff: 2, big: true },
    ],
  },
  hund: {
    id: 'hund', namn: $t('Hund'), plural: $t('Hundar'), unge: $t('Valp'), ung: $t('Unghund'), vuxen: $t('Hund'), ljud: $t('Voff!'),
    breeds: [
      { id: 'blandras', namn: $t('Blandras'), pris: 1500, beskr: $t('Lite av varje – och helt unik.'), size: 'm', ears: 'fold', tail: 'whip', snout: 'mid', pat: 'bib', c: 0xa8703c, c2: 0xf2e8d8 },
      { id: 'tax', namn: $t('Tax'), pris: 2800, beskr: $t('Lång, låg och modig. Älskar att gräva.'), size: 's', legs: 0.45, len: 1.45, ears: 'flop', tail: 'whip', snout: 'long', pat: 'solid', c: 0x8a4a22 },
      { id: 'labrador', namn: $t('Labrador'), pris: 3800, beskr: $t('Glad, snäll och alltid hungrig.'), size: 'l', ears: 'flop', tail: 'otter', snout: 'mid', pat: 'solid', c: 0xe2bc78 },
      { id: 'golden', namn: $t('Golden retriever'), pris: 4200, beskr: $t('Guldig, lurvig och världens bästa vän.'), size: 'l', ears: 'flop', tail: 'plume', snout: 'mid', pat: 'solid', c: 0xd89a48, fluff: 1 },
      { id: 'schafer', namn: $t('Schäfer'), pris: 4500, beskr: $t('Klok och vaksam, med svart sadel.'), size: 'xl', ears: 'up', tail: 'brush', snout: 'long', pat: 'saddle', c: 0xc0823e, c2: 0x2a2428, fluff: 1 },
      { id: 'husky', namn: $t('Husky'), pris: 4800, beskr: $t('Isblå ögon och en svans som ringlar sig.'), size: 'l', ears: 'up', tail: 'curl', snout: 'mid', pat: 'husky', c: 0x6e7078, c2: 0xf4f2ee, eye: 0x60b0f0, fluff: 1 },
      { id: 'collie', namn: $t('Border collie'), pris: 3900, beskr: $t('Snabb och smart, svart och vit.'), size: 'm', ears: 'fold', tail: 'plume', snout: 'mid', pat: 'collie', c: 0x26242a, c2: 0xf4f2ee, fluff: 1 },
      { id: 'pudel', namn: $t('Pudel'), pris: 3600, beskr: $t('Lockig, elegant och fäller inte.'), size: 'm', ears: 'pom', tail: 'pom', snout: 'long', pat: 'solid', c: 0xf0e6d6, coat: 'curly', fluff: 1 },
      { id: 'jack', namn: $t('Jack russell'), pris: 2600, beskr: $t('Liten energiknippe med bruna fläckar.'), size: 's', ears: 'fold', tail: 'bob', snout: 'mid', pat: 'jack', c: 0xf4f2ee, c2: 0x9a5a2a },
      { id: 'corgi', namn: $t('Corgi'), pris: 4000, beskr: $t('Korta ben, stora öron och en rumpa som vickar.'), size: 's', legs: 0.5, len: 1.25, ears: 'up', tail: 'bob', snout: 'mid', pat: 'corgi', c: 0xd8883a, c2: 0xf6f0e6 },
      { id: 'mops', namn: $t('Mops'), pris: 3200, beskr: $t('Platt nos, rynkor och en knorr till svans.'), size: 's', legs: 0.8, len: 0.9, ears: 'fold', tail: 'curl', snout: 'flat', pat: 'mask', c: 0xe0c490, c2: 0x2a2428 },
      { id: 'chihuahua', namn: $t('Chihuahua'), pris: 2400, beskr: $t('Pytteliten med stora öron och stort hjärta.'), size: 'xs', len: 0.85, ears: 'bat', tail: 'whip', snout: 'short', pat: 'solid', c: 0xd8b078, eye: 0x2a1a14 },
    ],
  },
  kanin: {
    id: 'kanin', namn: $t('Kanin'), plural: $t('Kaniner'), unge: $t('Kaninunge'), ung: $t('Ung kanin'), vuxen: $t('Kanin'), ljud: $t('*nos-nos*'),
    breeds: [
      { id: 'vit', namn: $t('Vit'), pris: 350, beskr: $t('Snövit med rosa öron och röda ögon.'), ears: 'up', pat: 'solid', c: 0xf4f2ec, eye: 0xb02838 },
      { id: 'brun', namn: $t('Brun'), pris: 300, beskr: $t('Som en vildkanin – brunspräcklig med vit svans.'), ears: 'up', pat: 'agouti', c: 0x9a7a58, c2: 0x5a4430, belly: 0xece2d0 },
      { id: 'vadur', namn: $t('Dvärgvädur'), pris: 550, beskr: $t('Hängande öron och rund som en boll.'), ears: 'lop', pat: 'solid', c: 0xb8aca0, round: true },
      { id: 'lejonhuvud', namn: $t('Lejonhuvud'), pris: 600, beskr: $t('Liten med en yvig man runt huvudet.'), ears: 'short', pat: 'solid', c: 0xe0a860, fluff: 2 },
      { id: 'prickig', namn: $t('Prickig'), pris: 450, beskr: $t('Vit med svarta prickar och mörka öron.'), ears: 'up', pat: 'spots', c: 0xf4f2ec, c2: 0x2a2630 },
      { id: 'hollandare', namn: $t('Holländare'), pris: 500, beskr: $t('Svart bak, vit fram – som i kostym.'), ears: 'up', pat: 'dutch', c: 0x2e2a32, c2: 0xf4f2ec },
    ],
  },
  // 🐾 SMÅDJUREN (pet mode, v0.185): målas av sma-djur.js (ingen 3D-rigg). form = annan målare inom arten,
  // stor = storleksfaktor, sloj = slöjstjärt (fisk). hem = vad djuret bor i (items.js), vatten = lever i vatten.
  hamster: {
    id: 'hamster', sma: true, hem: 'gnagarbur', namn: $t('Hamster'), plural: $t('Hamstrar'), unge: $t('Hamsterunge'), ung: $t('Ung hamster'), vuxen: $t('Hamster'), ljud: $t('*pip*'),
    breeds: [
      { id: 'guld', namn: $t('Guldhamster'), pris: 250, beskr: $t('Guldbrun med vit mage och kinder fulla av frön.'), c: 0xe0a860, belly: 0xf6efe2 },
      { id: 'gra', namn: $t('Dvärghamster'), pris: 280, beskr: $t('Liten och grå – springer i hjulet hela natten.'), c: 0x9a948e, belly: 0xf2f0ea, stor: 0.88 },
      { id: 'vit', namn: $t('Vit hamster'), pris: 320, beskr: $t('Snövit och mjuk som en bomullstuss.'), c: 0xf2efe8, belly: 0xffffff },
    ],
  },
  marsvin: {
    id: 'marsvin', sma: true, hem: 'gnagarbur', namn: $t('Marsvin'), plural: $t('Marsvin'), unge: $t('Marsvinsunge'), ung: $t('Ungt marsvin'), vuxen: $t('Marsvin'), ljud: $t('Wiik wiik!'),
    breeds: [
      { id: 'trefargad', namn: $t('Trefärgat'), pris: 400, beskr: $t('Brunt, vitt och svart – inget är det andra likt.'), c: 0x9a5a2a, c2: 0xf4eee2, c3: 0x2e2a30 },
      { id: 'gyllene', namn: $t('Gyllene'), pris: 380, beskr: $t('Guldbrunt med vit bläs. Visslar när kylskåpet öppnas.'), c: 0xd89a48, c2: 0xf4eee2, c3: 0xd89a48 },
      { id: 'svartvit', namn: $t('Svartvitt'), pris: 420, beskr: $t('Svart och vitt som en liten ko.'), c: 0x2e2a30, c2: 0xf4eee2, c3: 0x2e2a30 },
    ],
  },
  undulat: {
    id: 'undulat', sma: true, hem: 'fagelbur', namn: $t('Undulat'), plural: $t('Undulater'), unge: $t('Undulatunge'), ung: $t('Ung undulat'), vuxen: $t('Undulat'), ljud: $t('Kvitter!'),
    breeds: [
      { id: 'gron', namn: $t('Grön undulat'), pris: 300, beskr: $t('Grön med gult huvud, som i det vilda.'), c: 0x6cc04a, c2: 0xf2dc4a, c3: 0x3f8a34, stj: 0x3a78c8 },
      { id: 'bla', namn: $t('Blå undulat'), pris: 350, beskr: $t('Himmelsblå med vitt huvud.'), c: 0x5aa8e0, c2: 0xf4f2ec, c3: 0x3a6ea8, stj: 0x2a4a90 },
      { id: 'gul', namn: $t('Gul undulat'), pris: 380, beskr: $t('Solgul från näbb till stjärt.'), c: 0xf2d040, c2: 0xf8e88a, c3: 0xd8a828, stj: 0xe8c040 },
    ],
  },
  papegoja: {
    id: 'papegoja', sma: true, hem: 'fagelbur', namn: $t('Papegoja'), plural: $t('Papegojor'), unge: $t('Papegojunge'), ung: $t('Ung papegoja'), vuxen: $t('Papegoja'), ljud: $t('Hallå hallå!'),
    breeds: [
      { id: 'ara', namn: $t('Röd ara'), pris: 3500, beskr: $t('Röd, gul och blå – och pratar gärna tillbaka.'), c: 0xd83a30, c2: 0xf2c83a, c3: 0x2f6ad0 },
      { id: 'blagul', namn: $t('Blågul ara'), pris: 3800, beskr: $t('Blå rygg och solgul mage.'), c: 0x2f7ad8, c2: 0xf2c83a, c3: 0x1f4a98 },
      { id: 'gron', namn: $t('Grön papegoja'), pris: 2800, beskr: $t('Grön med röda vingpennor. Härmar dörrklockan.'), c: 0x4aa83a, c2: 0xd83a30, c3: 0x2f6a2a },
      // 🦜 engångsköpet djur-ara (js/pets/kopdjur.js): finns inte i Djurhörnan (kop), lär sig fler ord ju närmare ni står varandra
      { id: 'hyacint', kop: 'djur-ara', namn: $t('Hyacintara'), pris: 3800, beskr: $t('Koboltblå med gula ringar runt ögonen. Lär sig ett nytt ord varje gång ni kommer varandra närmare.'), c: 0x3550c0, c2: 0x4a6ad8, c3: 0x26389a, ring: 0xf2c83a, stor: 1.12 },
    ],
  },
  fisk: {
    id: 'fisk', sma: true, vatten: true, hem: 'akvarium', namn: $t('Fisk'), plural: $t('Fiskar'), unge: $t('Fiskyngel'), ung: $t('Ung fisk'), vuxen: $t('Fisk'), ljud: $t('Blubb'),
    breeds: [
      { id: 'guldfisk', namn: $t('Guldfisk'), pris: 80, beskr: $t('Orange och blank. Kommer fram när du knackar.'), c: 0xf08a2a, c2: 0xf6b04a, belly: 0xfbd9a0 },
      { id: 'kampfisk', namn: $t('Kampfisk'), pris: 180, beskr: $t('Blå med långa röda slöjfenor.'), c: 0x3a5ad0, c2: 0xc03a8a, belly: 0x7a9af0, sloj: true },
      { id: 'clown', namn: $t('Clownfisk'), pris: 220, beskr: $t('Orange med vit mage.'), c: 0xf07020, c2: 0xf4f0e8, belly: 0xf4f0e8 },
    ],
  },
  skoldpadda: {
    id: 'skoldpadda', sma: true, hem: 'terrarium', namn: $t('Sköldpadda'), plural: $t('Sköldpaddor'), unge: $t('Sköldpaddsunge'), ung: $t('Ung sköldpadda'), vuxen: $t('Sköldpadda'), ljud: $t('…'),
    breeds: [
      { id: 'gron', namn: $t('Landsköldpadda'), pris: 900, beskr: $t('Tar det lugnt och blir hur gammal som helst.'), c: 0x5a8a3a, c2: 0x9ab850, c3: 0xcdb26a },
      { id: 'brun', namn: $t('Brun sköldpadda'), pris: 950, beskr: $t('Brunt skal med gula rutor.'), c: 0x8a6a3a, c2: 0xb8a060, c3: 0xe0c880 },
      // 🌸 engångsköpet djur-skoldpadda (js/pets/kopdjur.js): finns inte i Djurhörnan (kop)
      { id: 'blomster', kop: 'djur-skoldpadda', namn: $t('Blomstersköldpadda'), pris: 950, beskr: $t('En landsköldpadda med blommor på skalet. Tar det lugnt och älskar maskrosor.'), c: 0x4f8a48, c2: 0xa8b860, c3: 0xe8d090, blom: 0xf28ab0, blom2: 0xc89af0, mitt: 0xffe070, stor: 1.1 },
    ],
  },
  // 🐴 PONNYN – bara som engångsköpet djur-ponny (js/pets/kopdjur.js), inte i Djurhörnan. Målas av sma-djur.js.
  ponny: {
    id: 'ponny', sma: true, namn: $t('Ponny'), plural: $t('Ponnyer'), unge: $t('Föl'), ung: $t('Ung ponny'), vuxen: $t('Ponny'), ljud: $t('Gnägg!'),
    breeds: [
      { id: 'shetland', kop: 'djur-ponny', namn: $t('Shetlandsponny'), pris: 6000, beskr: $t('Liten och lurvig med ljus man och vita strumpor. Älskar morötter och att bli borstad.'), c: 0xc8844a, c2: 0xf4e4c0, c3: 0xfaf4ea, mule: 0xe6c8b4 },
    ],
  },
  capybara: {
    id: 'capybara', sma: true, namn: $t('Capybara'), plural: $t('Capybaror'), unge: $t('Capybaraunge'), ung: $t('Ung capybara'), vuxen: $t('Capybara'), ljud: $t('*lugnt mummel*'),
    breeds: [
      { id: 'brun', namn: $t('Capybara'), pris: 5200, beskr: $t('Världens största gnagare och vän med alla.'), c: 0xa8743e, c2: 0x7a5028 },
      { id: 'ljus', namn: $t('Ljus capybara'), pris: 5600, beskr: $t('Sandfärgad och lika lugn.'), c: 0xc89a60, c2: 0x98703e },
    ],
  },
  utter: {
    id: 'utter', sma: true, namn: $t('Utter'), plural: $t('Uttrar'), unge: $t('Utterunge'), ung: $t('Ung utter'), vuxen: $t('Utter'), ljud: $t('*pip-pip*'),
    breeds: [
      { id: 'brun', namn: $t('Utter'), pris: 4800, beskr: $t('Lekfull och snabb, med ljus hals.'), c: 0x7a5236, belly: 0xe8d4b0 },
      { id: 'mork', namn: $t('Mörk utter'), pris: 5000, beskr: $t('Nästan svart päls som glänser i vattnet.'), c: 0x4a3428, belly: 0xc8b090 },
    ],
  },
  baver: {
    id: 'baver', sma: true, namn: $t('Bäver'), plural: $t('Bävrar'), unge: $t('Bäverunge'), ung: $t('Ung bäver'), vuxen: $t('Bäver'), ljud: $t('*gnag gnag*'),
    breeds: [
      { id: 'brun', namn: $t('Bäver'), pris: 4200, beskr: $t('Platt svans, orange tänder och alltid ett bygge på gång.'), c: 0x8a5a34, c2: 0x4a3a34 },
      { id: 'mork', namn: $t('Mörk bäver'), pris: 4400, beskr: $t('Chokladbrun och flitig.'), c: 0x5a3c26, c2: 0x3a2c28 },
    ],
  },
  igelkott: {
    id: 'igelkott', sma: true, namn: $t('Igelkott'), plural: $t('Igelkottar'), unge: $t('Igelkottsunge'), ung: $t('Ung igelkott'), vuxen: $t('Igelkott'), ljud: $t('*fnys*'),
    breeds: [
      { id: 'brun', namn: $t('Igelkott'), pris: 1200, beskr: $t('Taggig utanpå, mjuk inuti. Rullar ihop sig när den sover.'), c: 0x6a5444, c2: 0xd8c4a0, belly: 0xe8d2b0 },
      { id: 'ljus', namn: $t('Ljus igelkott'), pris: 1400, beskr: $t('Gräddvita taggar och rosa nos.'), c: 0xb8a68a, c2: 0xf4ece0, belly: 0xf2e2d0 },
    ],
  },
  minipanda: {
    id: 'minipanda', sma: true, namn: $t('Minipanda'), plural: $t('Minipandor'), unge: $t('Pandaunge'), ung: $t('Ung panda'), vuxen: $t('Minipanda'), ljud: $t('*mums*'),
    breeds: [
      { id: 'svartvit', namn: $t('Minipanda'), pris: 6500, beskr: $t('Svartvit och rund. Äter bambu hela dagen.'), c: 0xf4f0e8, c2: 0x2a2630 },
      { id: 'rod', namn: $t('Röd panda'), pris: 6000, beskr: $t('Rödbrun med randig svans och vita öron.'), c: 0xc8582a, c2: 0xf6efe4, c3: 0x2e2228, form: 'rod' },
    ],
  },
  minigris: {
    id: 'minigris', sma: true, namn: $t('Minigris'), plural: $t('Minigrisar'), unge: $t('Kulting'), ung: $t('Ung gris'), vuxen: $t('Minigris'), ljud: $t('Nöff!'),
    breeds: [
      { id: 'rosa', namn: $t('Rosa minigris'), pris: 2800, beskr: $t('Rosa, rund och klokare än den ser ut.'), c: 0xf2aeb0 },
      { id: 'flackig', namn: $t('Fläckig minigris'), pris: 3000, beskr: $t('Rosa med en svart fläck över ryggen.'), c: 0xf2aeb0, c2: 0x3a3238 },
      { id: 'svart', namn: $t('Svart minigris'), pris: 3200, beskr: $t('Kolsvart med mörkt tryne.'), c: 0x4a4248 },
    ],
  },
  salamander: {
    id: 'salamander', sma: true, hem: 'terrarium', namn: $t('Salamander'), plural: $t('Salamandrar'), unge: $t('Salamanderunge'), ung: $t('Ung salamander'), vuxen: $t('Salamander'), ljud: $t('…'),
    breeds: [
      { id: 'eld', namn: $t('Eldsalamander'), pris: 700, beskr: $t('Svart med gula fläckar.'), c: 0x2a2630, c2: 0xf2c832 },
      { id: 'axolotl', gammal: 1, namn: $t('Axolotl'), pris: 900, beskr: $t('Rosa med gälar som en krona – ser alltid glad ut.'), c: 0xf6bcc8, c2: 0xe0607a, form: 'axolotl' },
    ],
  },
  orm: {
    id: 'orm', sma: true, hem: 'terrarium', namn: $t('Orm'), plural: $t('Ormar'), unge: $t('Ormunge'), ung: $t('Ung orm'), vuxen: $t('Orm'), ljud: $t('Sss'),
    breeds: [
      { id: 'majs', namn: $t('Majsorm'), pris: 1100, beskr: $t('Orange med röda band. Snäll och nyfiken.'), c: 0xe0803a, c2: 0xb0402a, belly: 0xf4dcb0 },
      { id: 'gron', namn: $t('Grön trädorm'), pris: 1300, beskr: $t('Smaragdgrön med ljus buk.'), c: 0x5aa040, c2: 0x2f6a2a, belly: 0xe8e8a8 },
      { id: 'kung', namn: $t('Kungsorm'), pris: 1500, beskr: $t('Svart med vita band.'), c: 0x2a2630, c2: 0xf2efe8, belly: 0xd8d4cc },
    ],
  },
  // 🦊 Räv och varg går på hundens 3D-rigg (rigg: 'hund' – pet-art.js rigOf), men är egna arter: inget koppel, eget foder.
  rav: {
    id: 'rav', rigg: 'hund', namn: $t('Räv'), plural: $t('Rävar'), unge: $t('Rävunge'), ung: $t('Ung räv'), vuxen: $t('Räv'), ljud: $t('*gläfs*'),
    breeds: [
      { id: 'rod', namn: $t('Rödräv'), pris: 5800, beskr: $t('Rödbrun med vit bringa och en yvig svans.'), size: 'm', len: 1.05, ears: 'up', tail: 'brush', tailK: 1.25, snout: 'long', pat: 'corgi', c: 0xd8702a, c2: 0xf6f0e6, fluff: 1 },
      { id: 'fjall', namn: $t('Fjällräv'), pris: 6400, beskr: $t('Snövit vinterpäls och små runda öron.'), size: 's', ears: 'up', tail: 'brush', tailK: 1.2, snout: 'mid', pat: 'solid', c: 0xf2f0ea, fluff: 2 },
      { id: 'silver', namn: $t('Silverräv'), pris: 6800, beskr: $t('Svart päls med silverstänk och vit svanstipp.'), size: 'm', len: 1.05, ears: 'up', tail: 'brush', tailK: 1.25, snout: 'long', pat: 'bib', c: 0x3a3840, c2: 0xd8d6dc, fluff: 1 },
    ],
  },
  varg: {
    id: 'varg', rigg: 'hund', namn: $t('Varg'), plural: $t('Vargar'), unge: $t('Vargunge'), ung: $t('Ung varg'), vuxen: $t('Varg'), ljud: $t('Aooo!'),
    breeds: [
      { id: 'gra', namn: $t('Gråvarg'), pris: 7500, beskr: $t('Grå med ljus mask. Ylar mot månen.'), size: 'xl', ears: 'up', tail: 'brush', snout: 'long', pat: 'husky', c: 0x7a7a80, c2: 0xe8e4dc, eye: 0xe0a830, fluff: 1 },
      { id: 'vit', namn: $t('Polarvarg'), pris: 8200, beskr: $t('Vit som snö, med gula ögon.'), size: 'xl', ears: 'up', tail: 'brush', snout: 'long', pat: 'solid', c: 0xf0eee8, eye: 0xe0a830, fluff: 1 },
      { id: 'svart', namn: $t('Svartvarg'), pris: 8000, beskr: $t('Kolsvart och tyst som en skugga.'), size: 'xl', ears: 'up', tail: 'brush', snout: 'long', pat: 'solid', c: 0x2c2a30, eye: 0xe8c030, fluff: 1 },
    ],
  },
  miniren: {
    id: 'miniren', sma: true, namn: $t('Mini-ren'), plural: $t('Mini-renar'), unge: $t('Renkalv'), ung: $t('Ung ren'), vuxen: $t('Mini-ren'), ljud: $t('*bjällerklang*'),
    breeds: [
      { id: 'brun', namn: $t('Mini-ren'), pris: 6200, beskr: $t('Brun med vit bringa och små horn.'), c: 0x8a6444, c2: 0xf0e8d8, c3: 0xd8c4a0 },
      { id: 'vit', namn: $t('Vit mini-ren'), pris: 6800, beskr: $t('Nästan vit, som en ren i fjällen.'), c: 0xe8e2d6, c2: 0xffffff, c3: 0xc8b490 },
      { id: 'rudolf', namn: $t('Rödnosad mini-ren'), pris: 7200, beskr: $t('Med en nos som lyser rött.'), c: 0x8a6444, c2: 0xf0e8d8, c3: 0xd8c4a0, nos: 0xe02828 },
    ],
  },
  // 🐿️ Tio till (v0.185)
  ekorre: {
    id: 'ekorre', sma: true, namn: $t('Ekorre'), plural: $t('Ekorrar'), unge: $t('Ekorrunge'), ung: $t('Ung ekorre'), vuxen: $t('Ekorre'), ljud: $t('*tjatter*'),
    breeds: [
      { id: 'rod', namn: $t('Röd ekorre'), pris: 1800, beskr: $t('Rödbrun med tofsar på öronen och en svans som en fjäder.'), c: 0xb8562a, belly: 0xf4e8d4 },
      { id: 'gra', namn: $t('Grå ekorre'), pris: 1900, beskr: $t('Silvergrå och orädd. Gömmer nötter överallt.'), c: 0x8a8a8e, belly: 0xf0eee8 },
      { id: 'svart', namn: $t('Svart ekorre'), pris: 2200, beskr: $t('Kolsvart päls och pigga ögon.'), c: 0x34303a, belly: 0x5a5660 },
    ],
  },
  tvattbjorn: {
    id: 'tvattbjorn', sma: true, namn: $t('Tvättbjörn'), plural: $t('Tvättbjörnar'), unge: $t('Tvättbjörnsunge'), ung: $t('Ung tvättbjörn'), vuxen: $t('Tvättbjörn'), ljud: $t('*plask plask*'),
    breeds: [
      { id: 'gra', namn: $t('Tvättbjörn'), pris: 4600, beskr: $t('Svart ögonmask, randig svans och fingrar som hittar allt.'), c: 0x8a8a90, c2: 0xe8e4dc, c3: 0x2e2a30 },
      { id: 'brun', namn: $t('Brun tvättbjörn'), pris: 4800, beskr: $t('Kanelbrun med samma busiga mask.'), c: 0xa87850, c2: 0xf0e4d0, c3: 0x3e2c22 },
    ],
  },
  // 👥 med Folk i stan: sengångaren och axolotlen (som egen art – den gamla rasen hos salamandrarna finns kvar för den som har en)
  sengangare: {
    id: 'sengangare', sma: true, namn: $t('Sengångare'), plural: $t('Sengångare'), unge: $t('Sengångarunge'), ung: $t('Ung sengångare'), vuxen: $t('Sengångare'), ljud: $t('*gäääsp*'),
    breeds: [
      { id: 'brun', namn: $t('Sengångare'), pris: 6800, beskr: $t('Gör allt i sin egen takt och ler hela tiden.'), c: 0xa88a68, c2: 0xf0e2c8, c3: 0x5a4030 },
      { id: 'gra', namn: $t('Grå sengångare'), pris: 7000, beskr: $t('Silvergrå och lurvig. Kramas gärna länge.'), c: 0x98948e, c2: 0xf2ece0, c3: 0x4a4248 },
    ],
  },
  axolotl: {
    id: 'axolotl', sma: true, namn: $t('Axolotl'), plural: $t('Axolotlar'), unge: $t('Axolotlunge'), ung: $t('Ung axolotl'), vuxen: $t('Axolotl'), ljud: $t('*blubb*'),
    breeds: [
      { id: 'rosa', namn: $t('Axolotl'), pris: 5400, beskr: $t('Rosa med gälar som en krona. Älskar att bada.'), c: 0xf6bccb, c2: 0xe0507e, belly: 0xffe6ea },
      { id: 'guld', namn: $t('Guldaxolotl'), pris: 5800, beskr: $t('Gyllengul med orange gälar.'), c: 0xf4d47c, c2: 0xe8803a, belly: 0xfff2c8 },
      { id: 'bla', namn: $t('Blå axolotl'), pris: 6200, beskr: $t('Himmelsblå och ovanlig, med lila gälar.'), c: 0x8cbce8, c2: 0x7a58c8, belly: 0xdcf0fc },
    ],
  },
  koala: {
    id: 'koala', sma: true, namn: $t('Koala'), plural: $t('Koalor'), unge: $t('Koalaunge'), ung: $t('Ung koala'), vuxen: $t('Koala'), ljud: $t('*gäsp*'),
    breeds: [
      { id: 'gra', namn: $t('Koala'), pris: 6200, beskr: $t('Grå och rund med luddiga öron. Sover nästan hela dagen.'), c: 0x9a9aa2, c2: 0xf2f0ec },
      { id: 'brun', namn: $t('Brun koala'), pris: 6400, beskr: $t('Gråbrun päls och en stor svart nos.'), c: 0x9a8474, c2: 0xf0e8dc },
    ],
  },
  pingvin: {
    id: 'pingvin', sma: true, namn: $t('Pingvin'), plural: $t('Pingviner'), unge: $t('Pingvinunge'), ung: $t('Ung pingvin'), vuxen: $t('Pingvin'), ljud: $t('*kvack-tut*'),
    breeds: [
      { id: 'dvarg', namn: $t('Dvärgpingvin'), pris: 5400, beskr: $t('Liten och blågrå. Vaggar fram med vingarna ut.'), c: 0x3a4a6a, c2: 0xf4f2ee },
      { id: 'kejsar', namn: $t('Kejsarpingvin'), pris: 6800, beskr: $t('Svart frack och gula kinder.'), c: 0x26242c, c2: 0xf4f2ee, c3: 0xf2c030, stor: 1.12 },
    ],
  },
  alpacka: {
    id: 'alpacka', sma: true, namn: $t('Alpacka'), plural: $t('Alpackor'), unge: $t('Alpackaföl'), ung: $t('Ung alpacka'), vuxen: $t('Alpacka'), ljud: $t('Hmmm'),
    breeds: [
      { id: 'vit', namn: $t('Vit alpacka'), pris: 7200, beskr: $t('Krämvit och fluffig, med lugg över ögonen.'), c: 0xf2e6d0, c2: 0xfffaf0 },
      { id: 'brun', namn: $t('Brun alpacka'), pris: 7400, beskr: $t('Karamellbrun ull, mjuk som ett moln.'), c: 0xb07a48, c2: 0xd8a878 },
      { id: 'svart', namn: $t('Svart alpacka'), pris: 7800, beskr: $t('Svart ull och snälla ögon.'), c: 0x3a3438, c2: 0x5a5458 },
    ],
  },
  anka: {
    id: 'anka', sma: true, namn: $t('Anka'), plural: $t('Ankor'), unge: $t('Ankunge'), ung: $t('Ung anka'), vuxen: $t('Anka'), ljud: $t('Kvack!'),
    breeds: [
      { id: 'vit', namn: $t('Vit anka'), pris: 600, beskr: $t('Vit med orange näbb. Följer efter dig i rad.'), c: 0xf6f4ee, c2: 0xf6f4ee, c3: 0xe0dcd2 },
      { id: 'grasand', namn: $t('Gräsand'), pris: 700, beskr: $t('Grönt huvud, vit halsring och brun bröst.'), c: 0x9a8a78, c2: 0x2f7a4a, c3: 0x6a5a4a },
      { id: 'gul', namn: $t('Gul anka'), pris: 650, beskr: $t('Gul och dunig som en ankunge.'), c: 0xf6dc5a, c2: 0xf6dc5a, c3: 0xe0bc3a },
    ],
  },
  groda: {
    id: 'groda', sma: true, hem: 'terrarium', namn: $t('Groda'), plural: $t('Grodor'), unge: $t('Grodunge'), ung: $t('Ung groda'), vuxen: $t('Groda'), ljud: $t('Kvack-ko-ax'),
    breeds: [
      { id: 'gron', namn: $t('Grön groda'), pris: 400, beskr: $t('Grön och blank. Hoppar längre än du tror.'), c: 0x5aa83a, belly: 0xe8f0b0 },
      { id: 'lov', namn: $t('Lövgroda'), pris: 550, beskr: $t('Limegrön med röda ögon.'), c: 0x8ad040, belly: 0xf4f8c8, eye: 0xd82828 },
      { id: 'bla', namn: $t('Blå pilgroda'), pris: 800, beskr: $t('Klarblå med svarta prickar.'), c: 0x2f6ad8, belly: 0x8ab0f0, c2: 0x1a1a28 },
    ],
  },
  kameleont: {
    id: 'kameleont', sma: true, hem: 'terrarium', namn: $t('Kameleont'), plural: $t('Kameleonter'), unge: $t('Kameleontunge'), ung: $t('Ung kameleont'), vuxen: $t('Kameleont'), ljud: $t('…'),
    breeds: [
      { id: 'gron', namn: $t('Grön kameleont'), pris: 1600, beskr: $t('Grön med ögon som tittar åt varsitt håll.'), c: 0x58a848, c2: 0x3a7a34 },
      { id: 'panter', namn: $t('Panterkameleont'), pris: 2100, beskr: $t('Turkos med röda ränder.'), c: 0x2fb0b0, c2: 0xd84a3a },
      { id: 'gul', namn: $t('Gul kameleont'), pris: 1900, beskr: $t('Solgul med gröna band.'), c: 0xe8c838, c2: 0x6aa83a },
    ],
  },
  surikat: {
    id: 'surikat', sma: true, namn: $t('Surikat'), plural: $t('Surikater'), unge: $t('Surikatunge'), ung: $t('Ung surikat'), vuxen: $t('Surikat'), ljud: $t('*pip!*'),
    breeds: [
      { id: 'sand', namn: $t('Surikat'), pris: 3400, beskr: $t('Står på bakbenen och håller utkik åt alla.'), c: 0xc8a070, belly: 0xf0dcb8, c2: 0x3a2c24 },
      { id: 'gra', namn: $t('Grå surikat'), pris: 3600, beskr: $t('Silvergrå med mörka ögonringar.'), c: 0xa8a098, belly: 0xe8e2d8, c2: 0x2e2a30 },
    ],
  },
  iller: {
    id: 'iller', sma: true, namn: $t('Iller'), plural: $t('Illrar'), unge: $t('Illerunge'), ung: $t('Ung iller'), vuxen: $t('Iller'), ljud: $t('*dook dook*'),
    breeds: [
      { id: 'sobel', namn: $t('Iller'), pris: 1700, beskr: $t('Ljus päls, mörka ben och en rövarmask.'), c: 0xd8c4a0, c2: 0x3e2e26, belly: 0xf2e8d4 },
      { id: 'albino', namn: $t('Vit iller'), pris: 1900, beskr: $t('Helvit med rosa nos.'), c: 0xf4f0e8, c2: 0xe8dcd0, belly: 0xffffff, eye: 0xb02838 },
      { id: 'silver', namn: $t('Silveriller'), pris: 2000, beskr: $t('Grå med ljus mage.'), c: 0x9a9aa0, c2: 0x4a4850, belly: 0xe8e6e2 },
    ],
  },
};
