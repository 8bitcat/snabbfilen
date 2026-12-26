// 📰 PIXELPOSTEN – stadens egen tidning (Carl 2026-12-19: «lägg in en ikon och gör ett nyhetsblad … där man kan
// läsa en tidning som är spelets tidning, där det finns bilder på allt nytt och det står om allting … gör det som
// ett nyhetsreportage och ta upp allt nytt och vad hon heter ingame, lämnade önskemål … låt det bli en blinkande
// ikon när man kommer in … ta också med mysterierna»).
//
//   • Ett nytt nummer = ett nytt NUMMER.id. Har spelaren inte läst det blinkar 📰 Tidningen ovanför mobilen
//     (#hud-snabb). När det är läst försvinner knappen, och tidningen finns kvar som appen 📰 i mobilen.
//   • Bilderna ligger i assets/tidning/ (och återanvänder önskemålens bilder i assets/onskemal/).
//   • Spelet är för alla åldrar: drinkarna är alkoholfria, och tidningen säljer ingenting (inga köp, inga hjärtan).
//   • Blinkningen är lugn (1 gång i sekunden) och stängs av med «minska rörelse» i telefonen.
//   • Nr 2 (Carl 2026-12-19: «gör en rolig artikel om att animal control har hittat alla bortsprungna djur och visa dem
//     knappen de kan trycka på för att få tillbaka dem»): förstasidan är Djurkontrollen, med knappen som öppnar
//     🐾 Dina djur är hittade! (js/pets/aterfinna.js). Har man inga borttappade djur står det att alla redan är hemma.
//   • Nr 3 (Carl 2026-12-20: «Skriv i tidningen igen..»): förstasidan är Gården som sambor nu delar (samma djur,
//     ladugården och gårdsbutiken för båda), sedan djurNET-katterna som går att sälja eller ta bort igen och Nanis
//     önskemål med knappen 💌 Önskemål. Djurkontrollen och knappen står kvar för den som har djur kvar att hämta.
//     Inga hjärtan nämns (de ligger hos Apple för granskning).
//   • Nr 4 (Carl 2026-12-21: «läsa vem som önskade det och ge credits i tidningen och i önskelistan»): förstasidan tackar
//     Nani, som önskade dejter, att bli ihop och bröllop, med bilder från dejten och bröllopet i Söderkyrkan. Hennes
//     artikel från Nr 3 är borta (önskan är uppfylld). Resten av hennes önskan (strand, hotell, köpcentrum, fler jobb)
//     står på önskelistan, med knappen 💌 Skriv ett önskemål.
//   • Nr 5 (Carl 2026-12-22: «ta med i tidningen att vi ritat om staden att någon har fixat till den»): förstasidan är
//     mysteriet om vem som fixade till staden i natt (de 16 omritade platserna i 0.200.1), med före/efter från kattcaféet,
//     borgmästarens tack och en gåta. Inga köp nämns.
//   • Nr 6 (Carl 2026-12-22: «skrivit i tidningen och markerat önskemålet som gjort … kreditera personen i tidningen»):
//     förstasidan tackar M, som önskade fler recept, mer att göra, fler händelser och att kunna umgås med folk i staden.
//     Därefter Nani, vars sista önskningar (strand, hotell, köpcentrum, läkare, lärare) också är klara. Nr 5 ligger kvar under.
//   • Nr 7 (Carl 2026-12-25: «släpp det med notis till alla»): förstasidan tackar Miri, som önskade hygienen (dusch, bad och
//     tandborste). Nr 6 ligger kvar under.
//   • Nr 8 (Carl 2026-12-26: «när allt är klart.... skicka en notis... till alla och lägg i tidningen»): förstasidan tackar
//     Kyosa (kärlek och familj utan att bjuda in en spelare) och den som skrev på spanska (folk att prata med, djur, hus,
//     saker): vänner i stan, Husbåten, sengångaren och axolotlen. Kompisgodiset nämns inte (tidningen säljer ingenting).
//   • Nr 9 (Carl 2026-12-26: «kan du släppa ut det och skriva i tidningen?»): 💎 Diamanthjärtat är godkänt av Apple. Artikeln
//     visas bara i appen, där hjärtat går att ge. Inget pris och ingen köpknapp, och den säger att vanliga hjärtan är gratis.
//   • ⭐ Veckans recept (kokrapporten s3) står i varje nummer: en ruta med rätten (bilden från receptboken), råvarorna
//     och en rad om den. Rätten byts varje vecka i spelets kalender (game.js veckansRecept, dag 1–7 = vecka 1 …), så
//     rutan visar spelarens egen vecka. Lagar man den vid spisen den veckan mättar den 20 % mer och ger +1 😊, en gång
//     om dagen. Kan man inte receptet än står det att det finns i receptboken hemma. Inga köp, inga hjärtan.
import { $t } from './i18n.js';
import { openModal, modalOpen, esc } from './ui.js';
import { ikonURL } from './pixikon.js';
import { play } from './sound.js';
import { inbyggdaUppfyllda } from '../data/onskemal.js';
import { borttappade, antalBorttappade, openBorttappade } from '../pets/aterfinna.js';   // 🐾 Djurkontrollen (Nr 2)
import { drawPet } from '../pets/sprites.js';
import { seededRng } from '../pets/sim.js';
import { drawPerson, makeLook } from './people.js';
import { butikFinns } from './kop.js';
import { openOnskemal } from './onskemal.js';   // 💌 knappen i önskemålsartikeln (Nr 3)
import { veckansRecept, spelVecka, ravaraOf, VECKO_BONUS } from '../game.js';   // ⭐ veckans recept
import { dishCanvas } from '../scenes/kok.js';

const LAST_KEY = 'snabbfilen_tidning_last';
const NR9 = { id: '2026-12-26-9', nr: 9, datum: new Date(2026, 11, 26) }, NR8 = { id: '2026-12-26-8', nr: 8, datum: new Date(2026, 11, 26) };
export const nummer = () => (butikFinns() ? NR9 : NR8);   // nr 9 handlar om något som bara finns i appen, så på webben är nr 8 det senaste

const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* ok */ } },
};
export const tidningOlast = () => ls.get(LAST_KEY) !== nummer().id;

// ---------------------------------------------------------------- numret
// { rubrik, ingress, text: [stycken], bilder: [[src, bildtext]], stor }
function artiklar() {
  return [
    {
      id: 'djurnet', rubrik: $t('Katterna på djurNET är fria igen'),
      ingress: $t('Annonser som hade gått ut fastnade, och djuren gick varken att sälja eller ta tillbaka. Nu är felet lagat.'),
      text: [
        $t('När en annons på djurNET är för gammal försvinner den från torget. Förut trodde spelet då att djuret redan var sålt, och katten satt fast i annonsen.'),
        $t('Nu kan du sälja djuret igen, eller ta bort annonsen så att det kommer hem till dig.'),
      ],
      bilder: [],
    },
    {
      id: 'klubb', rubrik: $t('Neonklubben öppnar på Kajgatan 8'),
      ingress: $t('Liveband, neonljus och ett stort dansgolv. Stadens nya klubb har öppet varje kväll kl 16–24.'),
      text: [
        $t('Bandet Neonkatterna spelar på scenen, och gästerna dansar under discokulan. I baren blandar Mira och Leo alkoholfria drinkar, som jordgubbsmojito och blå lagunen.'),
        $t('Köp en drink och tryck på någon, så skålar ni! Du kan också önska en låt av bandet. Stroboskopet vid dansgolvet går att stänga av.'),
      ],
      bilder: [['assets/tidning/klubb.jpg', $t('Fredagskväll på Neonklubben: skål vid baren och fullt på dansgolvet.')]],
    },
    {
      id: 'balkong', rubrik: $t('Folk skålar på balkongen'),
      text: [$t('Ovanför skylten blinkar klubbljuset i fönstren. Gästerna går ut på balkongen med sina drinkar och skålar högt ovanför gatan.')],
      bilder: [['assets/tidning/balkong.jpg', $t('Neonklubben på kvällen, med balkongen ovanför skylten.')]],
    },
    {
      id: 'polis', rubrik: $t('Tjuvjakt i staden efter polispasset'),
      ingress: $t('Polisen har fått ett nytt jobb: jämför signalementet och peka ut rätt person.'),
      text: [
        $t('När passet är slut går larmet. En tjuv syns någonstans i staden, och klockan tickar. Tryck på tjuven så springer du efter.'),
        $t('Den som hinner ikapp får 50 kr i belöning. Den som tar fem tjuvar får medaljen Tjuvfångare.'),
      ],
      bilder: [['assets/tidning/tjuvjakt.jpg', $t('Tjuvjakt på Betongvägen – en minut och elva sekunder kvar.')], ['assets/onskemal/polis.jpg', $t('Polisjobbet: jämför signalementet och peka ut rätt person')]],
    },
    {
      id: 'bilar', rubrik: $t('Röda cabben och Rostiga kombin i Garaget'),
      text: [$t('Garaget säljer två nya bilar. Röda cabben har taket nedfällt och är snabbast i hela stan: 59 900 kr. Rostiga kombin är gammal och sliten men billig: 9 900 kr. Båda går att köra runt i hela staden.')],
      bilder: [['assets/tidning/bilar.jpg', $t('Röda cabben (till vänster) och Rostiga kombin utanför Garaget.')]],
    },
    {
      id: 'disco', rubrik: $t('Discokväll i Musikpaviljongen'),
      text: [$t('Discokväll i Musikpaviljongen varje kväll – dansgolv, DJ och dansbattle')],
      bilder: [['assets/onskemal/disco.jpg', '']],
    },
    {
      id: 'myst', rubrik: $t('Tio mysterier väntar i staden'),
      text: [$t('Tio mysterier över hela staden – ett nytt fall börjar dagen efter att det förra är löst'), $t('Öppna 🔍 Mysteriet i mobilen och följ ledtrådarna. Vem kan du lita på?')],
      bilder: [['assets/onskemal/mysterier.jpg', '']],
    },
    {
      id: 'mode', rubrik: $t('Modet: nya kläder och veckans tema'),
      text: [$t('Tio nya plagg i klädaffären: dino, fjäril, jordgubbe, regnbåge, planet, vågor och körsbär'), $t('Åtta nya dräkter i maskeradbutiken'), $t('Veckans tema i maskeradbutiken: djur, sagor, äventyr – och jul hela december')],
      bilder: [['assets/onskemal/klader.jpg', ''], ['assets/onskemal/jul.jpg', '']],
    },
    {
      id: 'trim', rubrik: $t('Gepard och zebra hos trimmaren'),
      text: [$t('Gepard, zebra, tiger och giraff i trimmaren'), $t('Fem nya frisyrer: nallebjörn, mohikan, flätor, krona och lockar')],
      bilder: [['assets/onskemal/trim.jpg', ''], ['assets/onskemal/frisyrer.jpg', '']],
    },
  ];
}

function notiser() {
  return [
    $t('🐾 Saknar du ett djur? Knappen Hämta hem finns nu också i ⚙️ Inställningar och i djurNET.'),
    $t('💌 Har du en önskan? Tryck på 💌 Önskemål på första sidan och skriv den. Kanske står den i nästa nummer!'),
  ];
}

const fmtDatum = (d) => { try { return d.toLocaleDateString(document.documentElement.lang || 'sv', { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return nummer().id; } };
const bild = ([src, bt]) => `<figure><img src="${esc(src)}" alt="${esc(bt || '')}" loading="lazy">${bt ? `<figcaption>${esc(bt)}</figcaption>` : ''}</figure>`;

// 🚐 Djurkontrollens bil med de hittade djuren (ritas i kod, 120 × 64, förstoras med heltal i CSS)
let bilBild = '';
function djurbilBild() {
  if (bilBild) return bilBild;
  const W = 120, H = 64, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const f = (col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  f('#9fd0f0', 0, 0, W, 34); f('#b8def4', 0, 0, W, 12);   // himlen
  f('#fff8ec', 14, 6, 12, 3); f('#fff8ec', 16, 4, 7, 2); f('#fff8ec', 78, 8, 10, 2);   // moln
  [[0, 14, 22, '#c8865a'], [22, 20, 18, '#a8b4c8'], [40, 10, 26, '#d8a860'], [66, 18, 20, '#b07a5a'], [86, 12, 34, '#c89a7a']].forEach(([a, y, w, col]) => {
    f(col, a, y, w, 34 - y); x.fillStyle = 'rgba(255,248,236,.55)';
    for (let wy = y + 4; wy < 30; wy += 7) for (let wx = a + 3; wx < a + w - 4; wx += 6) x.fillRect(wx, wy, 3, 4);
  });
  f('#c8c0b0', 0, 34, W, 12); f('#e0d8c8', 0, 34, W, 2); f('#6a6470', 0, 46, W, 18); f('#e8d070', 4, 55, 10, 1); f('#e8d070', 30, 55, 10, 1);   // trottoar och gata
  // bilen
  const vx = 62, vy = 22;
  f('#2a1c1e', vx - 1, vy - 1, 52, 25); f('#f4f1ea', vx, vy, 50, 23); f('#d8d0c0', vx, vy + 18, 50, 5);
  f('#2a1c1e', vx + 38, vy + 3, 11, 8); f('#9fd0f0', vx + 39, vy + 4, 9, 6); f('#d8eef8', vx + 39, vy + 4, 4, 2);   // rutan
  f('#3a6ad0', vx, vy + 13, 50, 3);   // blå rand
  f('#e88a30', vx + 14, vy + 5, 5, 4); f('#e88a30', vx + 12, vy + 3, 2, 2); f('#e88a30', vx + 15, vy + 2, 2, 2); f('#e88a30', vx + 19, vy + 3, 2, 2);   // tassen
  f('#e04848', vx + 20, vy - 4, 4, 3); f('#4a80e0', vx + 24, vy - 4, 4, 3); f('#2a1c1e', vx + 20, vy - 1, 8, 1);   // ljuset på taket
  f('#2a1c1e', vx + 6, vy + 20, 9, 9); f('#2a1c1e', vx + 36, vy + 20, 9, 9); f('#8a8490', vx + 9, vy + 23, 3, 3); f('#8a8490', vx + 39, vy + 23, 3, 3);   // hjulen
  f('#f4e8a0', vx + 49, vy + 15, 2, 3);
  // Berit från Djurkontrollen och djuren
  try { drawPerson(x, 52, 46, makeLook(seededRng(4711)), 'down', 0); } catch { /* ok */ }
  const djur = [['katt', 'rodkatt', 8], ['katt', 'svart', 19], ['hund', 'golden', 33], ['katt', 'smoking', 44], ['kanin', 'vit', 104]];
  djur.forEach(([species, breed, px], i) => { try { drawPet(x, px, 44 + (i % 2), { id: 'tn-djur' + i, species, breed, stage: 'vuxen', sex: 'hona' }, 'sit', 1, 'down'); } catch { /* ok */ } });
  bilBild = c.toDataURL();
  return bilBild;
}

function djurkontrollen() {
  const n = antalBorttappade();
  const knappen = n
    ? `<button type="button" class="btn btn-go tn-djurhem" data-djurhem>${$t`🐾 Hämta hem mina djur (${n})`}</button>`
    : `<p class="tn-djurklart">${$t('✓ Djurkontrollen har inga djur som är dina – alla dina djur är redan hemma.')}</p>`;
  return `<article class="tn-forsta" data-art="djurkontrollen">
      <div class="tn-kicker">${$t('EXTRA! EXTRA!')}</div>
      <h3 class="tn-stor">${$t('Djurkontrollen har hittat alla bortsprungna djur!')}</h3>
      <p class="tn-ingress">${$t('Ett fel i staden fick husdjur att försvinna från sina hem. Nu har Djurkontrollen letat igenom varenda gränd – och hittat dem allihop.')}</p>
      <figure><img class="tn-ritad" src="${djurbilBild()}" alt=""><figcaption>${$t('Djurkontrollens bil fylld med glada djur som vill hem.')}</figcaption></figure>
      <p>${$t('Katterna satt i kaféets mjölsäckar och såg ut som små snögubbar. En hund hade smugit in på Neonklubben och dansade under discokulan hela natten.')}</p>
      <p>${$t('Kaninerna hittades i biblioteket, där de hade ätit upp ett helt kapitel om morötter. – Alla mår bra och längtar hem, säger Berit Morrhår på Djurkontrollen.')}</p>
      <div class="tn-ruta"><b>${$t('Har dina djur försvunnit? Tryck på knappen, så kör Djurkontrollen hem dem till dig.')}</b>${knappen}</div>
    </article>`;
}

// 🖌️ Nr 5: någon har fixat till staden i natt (omritningen av de glömda platserna)
function stadenSidan() {
  return `<article class="tn-forsta" data-art="staden">
      <div class="tn-kicker">${$t('MYSTERIET I NATT')}</div>
      <h3 class="tn-stor">${$t('Någon har fixat till staden i natt!')}</h3>
      <p class="tn-ingress">${$t('När Pixelcity vaknade i morse såg sexton ställen helt nya ut. Ingen såg vem som gjorde det.')}</p>
      ${bild(['assets/tidning/staden-kattcafe-fore.jpg', $t('Kattcafé Kurr i går kväll …')])}
      ${bild(['assets/tidning/staden-kattcafe.jpg', $t('… och i morse: nya tapeter, blankt golv och mysiga lampor.')])}
      <p>${$t('I biblioteket luktar det nyoljad parkett, och Söderkyrkans golv är lagt med ljusa kalkstensplattor och blank marmor.')}</p>
      ${bild(['assets/tidning/staden-bibliotek.jpg', $t('Biblioteket i Gamla stan med ny fiskbensparkett.')])}
      ${bild(['assets/tidning/staden-kyrka.jpg', $t('Koret i Söderkyrkan med det nya golvet.')])}
      <p>${$t('Neonklubben har fått ett blankt dansgolv och två discokulor, och alla hemmens badrum har nytt kakel. Till och med spökhuset har fått ny tapet – spökena säger att de trivs.')}</p>
      ${bild(['assets/tidning/staden-klubb.jpg', $t('Neonklubbens nya dansgolv speglar neonljuset.')])}
      ${bild(['assets/tidning/staden-bad.jpg', $t('Ett av badrummen med nytt kakel och frostat fönster.')])}
      <p>${$t('– Jag vet inte vem det var, men tack! säger borgmästaren. Vi har bara hittat en penselfläck och några pixlar på trottoaren.')}</p>
      <div class="tn-ruta"><b>${$t('Gåtan: Vem fixade staden? Ledtråd: hen jobbar bara på natten och har alltid en pensel bakom örat.')}</b><p>${$t('Hitta alla ställena: kattcaféet, biblioteket, stormarknaden, klädbutiken, Möbeljätten, flygterminalen, Pixelhögskolan, Neonklubben, rymdstationen i dockskåpet, spökhuset, Söderkyrkan, de första bostäderna och alla hemmens badrum.')}</p></div>
    </article>`;
}

// 💎 Nr 9: Diamanthjärtat (bara i appen – på webben finns det inte)
function diamantSidan() {
  if (!butikFinns()) return '';
  return `<article class="tn-forsta" data-art="diamant">
      <div class="tn-kicker">${$t('NYTT I ÖNSKEKÖN')}</div>
      <h3 class="tn-stor">${$t('💎 Diamanthjärtat har kommit')}</h3>
      <p class="tn-ingress">${$t('Ett önskemål som får ett diamanthjärta hamnar allra först i kön, och arbetet med det börjar direkt.')}</p>
      <p>${$t('Diamanthjärtat finns i Kön under 💌 Önskemål. Det går att ge till vilket önskemål som helst, också någon annans.')}</p>
      <p>${$t('Vanliga hjärtan är gratis, precis som förut. Alla önskemål blir lästa, med eller utan diamant.')}</p>
    </article>`;
}

// 👥 Nr 8: vänner i stan, kärlek och familj, husbåten – Kyosas och en spansk spelares önskemål
function vannerSidan() {
  const namn = esc(inbyggdaUppfyllda().find((x) => x.id === 'kyosa')?.namn || 'Kyosa');
  return `<article class="tn-forsta" data-art="vanner">
      <div class="tn-kicker">${$t('ÖNSKEMÅL UPPFYLLT')}</div>
      <h3 class="tn-stor">${$t('Nu kan du bli vän med hela stan')}</h3>
      <p class="tn-ingress">${$t`Sextio invånare har fått namn, yrken och egna minnen. Tack, ${namn}, och tack till dig som skrev på spanska! Det var ni som önskade det.`}</p>
      ${bild(['assets/tidning/folk-bank.jpg', $t('En stund på bänken i parken.')])}
      <p>${$t('Tryck på någon ute i stan och säg hej. Först pratar ni bara. När ni känner varandra bättre kan ni ta en fika, äta middag, gå på bio och dansa på Neonklubben.')}</p>
      <p>${$t('Varje sak du gör tar stunder, och varje morgon har du nya. Den som går Socialiseringskursen på Pixelhögskolan får fler stunder om dagen.')}</p>
      ${bild(['assets/tidning/folk-middag.jpg', $t('Middag för två. Samma ställe känns annorlunda när man känner varandra.')])}
      <p>${$t('Titta i appen 👥 Folk i stan i mobilen. Där står alla du känner, var du hittar dem och vem du inte har träffat än. Sex av dem har en egen berättelse som du får höra lite i taget.')}</p>
    </article>
    <article class="tn-forsta" data-art="familj">
      <div class="tn-kicker">${$t('KÄRLEK')}</div>
      <h3 class="tn-stor">${$t`${namn} önskade kärlek – nu ringer klockorna i Söderkyrkan`}</h3>
      <p class="tn-ingress">${$t`${namn} önskade en egen familj i spelet utan att behöva bjuda in en annan spelare. Nu går det.`}</p>
      ${bild(['assets/tidning/folk-brollop.jpg', $t('Bröllop i Söderkyrkan.')])}
      <p>${$t('När du är nära vän med en vuxen i stan kan ni bli kära. Sedan kan ni flytta ihop, gifta er och få barn. Alla kan bli ihop med alla.')}</p>
      <p>${$t('Några vill bara vara vänner, och det säger de snällt.')}</p>
    </article>
    <article class="tn-forsta" data-art="husbat">
      <div class="tn-kicker">${$t('NYTT HEM')}</div>
      <h3 class="tn-stor">${$t('Till uthyrning: en husbåt i Fiskehamnen')}</h3>
      ${bild(['assets/tidning/husbat.jpg', $t('Husbåten vid kajen. Den guppar lite när det blåser.')])}
      <p>${$t('På spanska kom också en önskan om fler hem, fler djur och mer att pynta med. Fråga på Bostadsbyrån om Husbåten.')}</p>
      ${bild(['assets/tidning/folk-djur.jpg', $t('Sengångaren tar det lugnt. Axolotlen ler hela tiden.')])}
      <p>${$t('En sengångare och en axolotl väntar på ett hem. Och av din bästa vän får du en minnessak att ställa fram hemma.')}</p>
    </article>`;
}

// 🫧 Nr 7: Miris önskemål är uppfyllt
function miriSidan() {
  const namn = esc(inbyggdaUppfyllda().find((x) => x.id === 'miri')?.namn || 'Miri');
  return `<article class="tn-forsta" data-art="miri">
      <div class="tn-kicker">${$t('ÖNSKEMÅL UPPFYLLT')}</div>
      <h3 class="tn-stor">${$t`${namn} önskade renare tider – nu bubblar det i hela staden`}</h3>
      <p class="tn-ingress">${$t`Tack, ${namn}! Du önskade en hygienmätare och att man ska kunna bada, duscha och borsta tänderna. Nu finns allt det i Pixelcity.`}</p>
      ${bild(['assets/tidning/hygien-bad.jpg', $t('Skum överallt: duschen till vänster och badkaret till höger.')])}
      <p>${$t('Titta efter såpbubblan bredvid de andra mätarna. Den sjunker under dagen, och när du jobbar eller tränar går det fortare. Duscha eller bada hemma så blir du ren igen.')}</p>
      ${bild(['assets/tidning/hygien-tander.jpg', $t('Tandborsten vid handfatet och den nya bubbelpoolen.')])}
      <p>${$t('Borsta tänderna vid handfatet två gånger om dagen: en gång före klockan 14 och en gång efter.')}</p>
      <p>${$t('Alla hem har handfat och dusch eller badkar. Saknar du något står det där när du går in i badrummet. Bland badrumsmöblerna finns också en bubbelpool.')}</p>
      <p>${$t('Den som glömmer att tvätta sig får sällskap av flugor, och folk på stan säger till. Men du förlorar aldrig pengar på det.')}</p>
    </article>`;
}

// 🍳 Nr 6: M:s önskemål är uppfyllt
function mSidan() {
  const namn = esc(inbyggdaUppfyllda().find((x) => x.id === 'm')?.namn || 'M');
  return `<article class="tn-forsta" data-art="m">
      <div class="tn-kicker">${$t('ÖNSKEMÅL UPPFYLLT')}</div>
      <h3 class="tn-stor">${$t`${namn} önskade mer att göra – nu dukar hela staden upp`}</h3>
      <p class="tn-ingress">${$t`Tack, ${namn}! Du önskade fler recept, mer att göra, fler händelser och fler sätt att umgås med folk i staden. Nu finns allt det i Pixelcity.`}</p>
      ${bild(['assets/tidning/koket.jpg', $t('Köket är nyritat, och du ser dina egna händer laga maten.')])}
      <p>${$t('Åtta nya recept ligger i receptboken: lasagne, tomatsoppa, pyttipanna, fiskgratäng, bananpannkakor, smoothiebowl, kycklinggryta och svampsoppa.')}</p>
      ${bild(['assets/tidning/kockduellen.jpg', $t('Kockduellen: dagens rätt mot klockan.')])}
      <p>${$t('Kockduellen har börjat! Hela staden lagar samma rätt mot klockan. Tryck på 🏆 i mobilen eller på fliken vid spisen. Den är öppen varje dag till och med 24 januari och sedan varje helg.')}</p>
      ${bild(['assets/tidning/bjud.jpg', $t('En matlåda till en granne på gatan.')])}
      <p>${$t('Bjud någon på maten: barnet hemma, en kompis eller någon du möter i staden. Har du en matlåda med dig trycker du två gånger på personen, så smakar de och säger vad de tycker.')}</p>
    </article>`;
}

// 🏖️ Nr 6: resten av Nanis önskelista är klar
function platserSidan() {
  const namn = esc(inbyggdaUppfyllda().find((x) => x.id === 'nani')?.namn || 'Nani');
  return `<article class="tn-forsta" data-art="platser">
      <div class="tn-kicker">${$t('ÖNSKEMÅL UPPFYLLT')}</div>
      <h3 class="tn-stor">${$t`${namn} önskade nya ställen – nu finns stranden, hotellet och köpcentrumet`}</h3>
      <p class="tn-ingress">${$t`Tack igen, ${namn}! Resten av din önskelista är klar: tre nya platser att besöka och två nya jobb.`}</p>
      ${bild(['assets/tidning/strand.jpg', $t('Badbryggan på Pixelstranden en varm eftermiddag.')])}
      <p>${$t('Pixelstranden ligger västerut längs kajen. Bada, hoppa från trampolinen, bygg sandslott, spela beachvolley och leta snäckor vid vattnet.')}</p>
      ${bild(['assets/tidning/hotell.jpg', $t('Takpoolen på Pixel Hotell, med utsikt över hela staden.')])}
      <p>${$t('Pixel Hotell i centrum har öppnat. Boka ett rum för natten, simma i takpoolen och ät frukostbuffé i lobbyn på morgonen.')}</p>
      ${bild(['assets/tidning/gallerian.jpg', $t('Ljusgården med önskebrunnen i Pixelgallerian.')])}
      <p>${$t('Pixelgallerian på Betongvägen 5 har butiker, mattorg, önskebrunn och en arkad med klomaskin.')}</p>
      ${bild(['assets/tidning/lakare.jpg'])}${bild(['assets/tidning/skolan.jpg'])}
      <p>${$t('Sugen på ett nytt jobb? Nu kan du bli läkare eller lärare. Titta under 💼 Jobb i mobilen.')}</p>
      <div class="tn-ruta"><b>${$t('Vad önskar du dig? Skriv det i 💌 Önskemål. Kanske står det i nästa nummer!')}</b><button type="button" class="btn btn-go tn-knapp" data-onskemal>${$t('💌 Skriv ett önskemål')}</button></div>
    </article>`;
}

// ⭐ Veckans recept: en ruta i varje nummer (spelets vecka, game.js veckansRecept)
function receptRutan() {
  const g = A?.game, dag = g?.day || 1, r = veckansRecept(dag);
  if (!r) return '';
  let bildSrc = '';
  try { bildSrc = dishCanvas(r.id).toDataURL(); } catch { /* ingen canvas */ }
  const kan = !!g?.knowsRecipe?.(r.id), idag = !!g && !g.veckoBonusKvar(r.id);
  const lage = !g ? '' : !kan ? $t('Du kan inte receptet än. Läs det i receptboken vid spisen hemma – det tar en kvart.')
    : idag ? $t('✓ Du har redan lagat den i dag. I morgon kan du få det extra igen.')
    : $t('✓ Du kan receptet. Råvarorna finns i mataffären.');
  return `<aside class="tn-recept" data-art="recept" data-recept="${esc(r.id)}">
      <div class="tn-kicker">${$t('⭐ VECKANS RECEPT')}</div> <span class="tn-vecka">${$t`Vecka ${spelVecka(dag)} i Pixelcity`}</span>
      <div class="tn-recept-rad">
        ${bildSrc ? `<img class="tn-ratt" src="${bildSrc}" alt="${esc(r.name)}">` : ''}
        <div>
          <h3>${r.icon} ${esc(r.name)}</h3>
          <p>${esc(r.blurb)}</p>
          <ul class="tn-ing">${r.ing.map((x) => { const v = ravaraOf(x); return `<li>${v?.icon || ''} ${esc(v?.name || x)}</li>`; }).join('')}</ul>
        </div>
      </div>
      <p class="tn-bonus">${$t`Laga den vid spisen hemma den här veckan, så mättar den ${Math.round(VECKO_BONUS.fill * 100)} % mer och gör dig lite gladare. Det gäller en gång om dagen.`}</p>
      ${lage ? `<p class="tn-lage${kan ? '' : ' tn-las'}">${lage}</p>` : ''}
    </aside>`;
}

// 💕 Nr 4: Nanis önskan om dejter och bröllop är uppfylld
function karleksSidan() {
  const namn = esc(inbyggdaUppfyllda().find((x) => x.id === 'nani')?.namn || 'Nani');
  return `<article class="tn-forsta" data-art="karlek">
      <div class="tn-kicker">${$t('ÖNSKEMÅL UPPFYLLT')}</div>
      <h3 class="tn-stor">${$t`${namn} önskade kärlek – nu kan man gifta sig i Pixelcity`}</h3>
      <p class="tn-ingress">${$t`Tack, ${namn}! Du önskade att man skulle kunna gå på dejt, bli ihop och gifta sig. Nu finns allt det i staden.`}</p>
      ${bild(['assets/onskemal/dejt.jpg', $t('Första dejten vid Kaféet. Hjärtan i luften när båda är på plats.')])}
      <p>${$t('Öppna 💕 Dejter i mobilen och bjud en vän på dejt. Välj ställe och tid: Kaféet, Glasståndet i parken, Bio Pixel, Pizzeria Napoli, Musikpaviljongen eller Neonklubben. Telefonen påminner er en kvart innan.')}</p>
      <p>${$t('Möts ni vid dörren blir ni gladare, och efter en dejt kan ni bli ihop. Den som vill kan sedan fria.')}</p>
      ${bild(['assets/onskemal/brollop.jpg', $t('Vigseln i Söderkyrkan: prästen, löftena och kyssen inför hela staden.')])}
      <p>${$t('Bröllopet hålls i Söderkyrkan. Alla som är inne i världen blir bjudna, sitter i bänkarna och jublar. Efter kyssen går brudparet ut i ett regn av konfetti.')}</p>
      ${bild(['assets/onskemal/konfetti.jpg', $t('Konfetti utanför Söderkyrkan när brudparet kommer ut.')])}
    </article>`;
}

// 🚜 Nr 3: Gården blir gemensam för den som bor ihop
function gardSidan() {
  const o = inbyggdaUppfyllda().find((x) => x.id === 'cheyenne');
  const namn = esc(o?.namn || '4EHIS');
  return `<article class="tn-forsta" data-art="gard">
      <div class="tn-kicker">${$t('NYTT PÅ LANDET')}</div>
      <h3 class="tn-stor">${$t('Gården blir gemensam')}</h3>
      <p class="tn-ingress">${$t('Bor ni ihop på Gården? Nu har ni samma kor, får och höns – och båda kan gå in i ladugården och gårdsbutiken.')}</p>
      ${bild(['assets/tidning/gard.jpg', $t('Ladugården, silon och hönsgården ute på Landet.')])}
      <p>${$t`Förut kom bara den som hade köpt gården in i ladugården. Den som flyttade in fick stå utanför och titta på korna. ${namn} märkte felet och skrev till Pixelcity.`}</p>
      <p>${$t('Nu matar ni djuren tillsammans, och mjölken, äggen och ullen hamnar på samma gård. Flyttar ni isär stannar djuren hos den som äger gården.')}</p>
    </article>`;
}

function forstaSidan() {
  const o = inbyggdaUppfyllda().find((x) => x.id === 'cheyenne');
  const namn = esc(o?.namn || '4EHIS');
  const lista = (o?.onskan || []).map((s) => `<li>✓ ${esc(s)}</li>`).join('');
  return `<article class="tn-forsta" data-art="forsta">
      <div class="tn-kicker">${$t('ÖNSKEMÅL')}</div>
      <h3 class="tn-stor">${$t`${namn} önskade – och staden byggde`}</h3>
      <p class="tn-ingress">${$t`Spelaren ${namn} skrev till Pixelcity och önskade fler kläder, mer att göra, en klubb, ett polisjobb och bilar. Pixelpostens reporter har gått runt i staden: allt finns där nu.`}</p>
      ${o?.citat ? `<blockquote>«${esc(o.citat.split(' … ')[0])}»<cite>– ${namn}</cite></blockquote>` : ''}
      <div class="tn-ruta"><b>${$t`Önskelistan från ${namn}`}</b><ul>${lista}</ul></div>
      <p>${$t('Läs om allt det nya på sidorna här nedanför.')}</p>
    </article>`;
}

function html() {
  const a = artiklar().map((x) => `<article data-art="${x.id}">
      <h3>${esc(x.rubrik)}</h3>
      ${x.ingress ? `<p class="tn-ingress">${esc(x.ingress)}</p>` : ''}
      ${x.bilder.map(bild).join('')}
      ${x.text.map((p) => `<p>${esc(p)}</p>`).join('')}
      ${x.knapp ? `<div class="tn-ruta"><b>${esc(x.knapp.text)}</b>${x.knapp.html}</div>` : ''}
    </article>`).join('');
  return `<div class="tidning">
    <header class="tn-huvud">
      <div class="tn-namn">${$t('PIXELPOSTEN')}</div>
      <div class="tn-rad"><span>${$t('Stadens egen tidning')}</span><span>${$t`Nr ${nummer().nr}`}</span><span>${esc(fmtDatum(nummer().datum))}</span></div>
    </header>
    ${diamantSidan()}
    ${vannerSidan()}
    ${miriSidan()}
    ${receptRutan()}
    ${mSidan()}
    ${platserSidan()}
    ${stadenSidan()}
    ${karleksSidan()}
    ${gardSidan()}
    ${djurkontrollen()}
    ${forstaSidan()}
    <div class="tn-spalter">${a}</div>
    <aside class="tn-notiser"><h3>${$t('Korta nyheter')}</h3>${notiser().map((n) => `<p>${esc(n)}</p>`).join('')}</aside>
    <footer class="tn-fot">${$t('Pixelposten kommer ut när det händer något nytt i staden.')}</footer>
  </div>`;
}

let A = null, knapp = null;

export function openTidning() {
  ls.set(LAST_KEY, nummer().id);
  play('click');
  const dlg = openModal('📰 ' + $t('Pixelposten'), html());
  const dh = dlg?.querySelector?.('[data-djurhem]');   // 🐾 Djurkontrollen: djuren hem
  if (dh) dh.onclick = () => { play('click'); if (borttappade().length) openBorttappade(A, { namn: A?.avatar?.name || '', klar: () => openTidning() }); };
  const ok = dlg?.querySelector?.('[data-onskemal]');   // 💌 Nanis förstasida: skriv ett eget önskemål
  if (ok) ok.onclick = () => { play('click'); openOnskemal(); };
  uppdatera();
}

function uppdatera() {
  if (!knapp) return;
  const host = document.getElementById('hud-snabb');
  if (host && knapp.parentElement !== host) host.prepend(knapp);
  knapp.hidden = !tidningOlast() || !!A?.attract || !A?.game || modalOpen() || A?.sceneName === 'koket' || A?.sceneName === 'jobblakare' || A?.sceneName === 'jobblarare';   // (i köket låg knappen över tallriken på telefonen)
}

export function mountTidning(app0) {
  A = app0;
  if (knapp || typeof document === 'undefined') return;
  knapp = document.createElement('button');
  knapp.id = 'hud-tidning'; knapp.type = 'button'; knapp.className = 'btn ny';
  knapp.title = $t('Pixelposten – stadens egen tidning. Läs om allt nytt!');
  knapp.innerHTML = `<img class="pix-ik" src="${ikonURL('tidning')}" alt=""><span>${$t('Tidningen')}</span>`;
  knapp.onclick = () => openTidning();
  knapp.hidden = true;
  uppdatera();
  setInterval(uppdatera, 500);
}
