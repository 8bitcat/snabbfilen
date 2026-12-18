// Funktionstest: DJUREN FÖLJER FIGUREN och BORTTAPPADE DJUR (spelarbugg 18 dec: «I had one dog and 7 cats! And they
// all disappeared … I even had bought a new dog … but he disappeared too!»).
//   1. figur A (dag 10) har två katter; byte i menyn till figur B (dag 3, tidigare klocka) → B har inga djur,
//      och INGET läggs undan (förut: djurlagret trodde att ett nytt spel börjat och lade undan A:s djur)
//   2. B köper en hund; byte tillbaka till A → A:s två katter är kvar, hunden är B:s
//   3. tillbaka till B → hunden är kvar
//   4. Nytt spel (ny figur C) → C börjar utan djur, A:s och B:s djur ligger kvar hos dem
//   5. borttappade djur (lagda undan av det gamla felet: en hund och sju katter, och sedan en hund till) →
//      menyn frågar själv, «Hämta hem dem» ger tillbaka djuren till figuren som spelar, högst 12 – resten väntar
//      kvar och raden «🐾 Borttappade djur» finns i Inställningar tills alla är hemma; frågan kommer bara en gång
//   6. «Börja om» lägger undan djuren som omstart – de erbjuds inte som borttappade
//   7. inga fel i sidan
//   node tools/djur-figurbyte-test.mjs      (servern på 8788; annan port: SMOKE_PORT=8791)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788;
let fails = 0;
const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fails++; };
const browser = await chromium.launch();
const p = await browser.newPage({ viewport: { width: 1200, height: 760 } });
const errs = [];
p.on('pageerror', (e) => errs.push(e.message));
p.on('console', (m) => m.type() === 'error' && !/favicon|ERR_|404|Failed to load resource/.test(m.text()) && errs.push(m.text()));
const sleep = (ms) => p.waitForTimeout(ms);
const D = (fn, arg) => p.evaluate(fn, arg);
const until = async (fn, ms = 15000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await p.evaluate(fn, arg).catch(() => false)) return true; await sleep(150); } return false; };
const MENY = `http://localhost:${PORT}/index.html?menu=1&world=djurfig${Date.now().toString(36)}`;

const look = { skin: '#eec3a0', hair: '#3b2619', style: 'long', shirt: '#3a8a5a', pants: '#2d3a5c' };
const spar = (day) => JSON.stringify({ v: 1, day, min: 12 * 60, money: 9000, hunger: 70, energy: 90, home: 'lagenhet', fridge: {}, jobs: {}, earned: 0 });
await p.goto(MENY);
await D(({ look, a, b }) => {
  localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1');
  const A = { id: 'anna', name: 'Anna', look, color: '#ffd23f' }, B = { id: 'bea', name: 'Bea', look, color: '#4a8de0' };
  localStorage.setItem('snabbfilen_avatar', JSON.stringify(A));
  localStorage.setItem('snabbfilen_avatars', JSON.stringify([A, B]));
  localStorage.setItem('snabbfilen_save1', a); localStorage.setItem('snabbfilen_save:anna', a); localStorage.setItem('snabbfilen_save:bea', b);
}, { look, a: spar(10), b: spar(3) });
await p.reload();
await until(() => !!window.SF?.game, 25000);
await D(async () => {
  const { petStore } = await import('/js/pets/sim.js');
  const s = petStore(); s.adopt('katt', 'vit', 'hane', 'Morris', 'lagenhet'); s.adopt('katt', 'blagra', 'hona', 'Nala', 'lagenhet'); s.save();
});
const djur = () => D(async () => { const { petStore } = await import('/js/pets/sim.js'); return petStore().pets.map((q) => q.name).sort().join(','); });
const undanlagda = () => D(() => Object.keys(localStorage).filter((k) => k.includes('_undanlagd_') && !k.includes('omstart')).length);
const stangModal = () => D(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
// byt figur i menyn: kortet, sedan Fortsätt som …
async function byt(id) {
  await D(() => window.dispatchEvent(new Event('sf:before-reload')));   // (menyn parkerar figurens sparning)
  await p.goto(MENY);
  await until(() => !!document.querySelector('#menu:not(.hidden) .menu-card'), 25000);
  await stangModal();
  await D((id) => document.querySelector(`.menu-card[data-pick="${id}"]`)?.click(), id);
  await sleep(200);
  const nav = p.waitForNavigation({ timeout: 25000 }).catch(() => null);
  await D(() => document.querySelector('[data-continue]')?.click());
  await nav;
  return until((id) => !!window.SF?.game && JSON.parse(localStorage.getItem('snabbfilen_avatar') || '{}').id === id, 25000, id);
}
ok(await djur() === 'Morris,Nala', 'figur A har två katter');

// ---------- 1. A → B (tidigare klocka) ----------
ok(await byt('bea'), 'bytte till figur B');
await sleep(1500);
ok(await djur() === '', `B har inga djur (${await djur() || 'inga'})`);
ok(await undanlagda() === 0, 'inget lades undan vid bytet (förut: «nytt spel» – A:s djur försvann)');
ok(/Morris/.test(await D(() => localStorage.getItem('snabbfilen_pets:anna') || '')), 'A:s katter ligger parkerade hos A');

// ---------- 2. B köper en hund, tillbaka till A ----------
await D(async () => { const { petStore } = await import('/js/pets/sim.js'); petStore().adopt('hund', 'golden', 'hane', 'Buster', 'lagenhet'); petStore().save(); });
ok(await byt('anna'), 'bytte tillbaka till figur A');
await sleep(1500);
ok(await djur() === 'Morris,Nala', `A:s två katter är kvar (${await djur()})`);
ok(await undanlagda() === 0, 'fortfarande inget undanlagt');

// ---------- 3. tillbaka till B ----------
ok(await byt('bea'), 'och till B igen');
await sleep(1500);
ok(await djur() === 'Buster', `B:s hund är kvar (${await djur()})`);

// ---------- 4. Nytt spel ----------
await D(() => window.dispatchEvent(new Event('sf:before-reload')));
await D((s) => { localStorage.setItem('snabbfilen_save:bea', localStorage.getItem('snabbfilen_save1') || s); }, spar(3));
await p.goto(MENY);
await until(() => !!document.querySelector('#menu:not(.hidden) [data-new]'), 25000);
await stangModal();
await D(() => document.querySelector('[data-new]').click());
ok(await until(() => !!document.querySelector('.av-editor, #modal:not(.hidden), .avatar-editor, [data-av-done]'), 10000), 'Nytt spel öppnar figurredigeraren');
// (figurskaparen: namnet, sedan Spela!)
await until(() => !!document.querySelector('#fs-namn'), 10000);
const navC = p.waitForNavigation({ timeout: 25000 }).catch(() => null);
const klar = await D(() => {
  const inp = document.querySelector('#fs-namn'); if (!inp) return false;
  inp.value = 'Cleo'; inp.dispatchEvent(new Event('input', { bubbles: true }));
  const b = document.querySelector('[data-b="spela"]'); if (!b) return false; b.click(); return true;
});
if (klar) {
  await navC;
  await until(() => { const a = JSON.parse(localStorage.getItem('snabbfilen_avatar') || '{}'); return !!window.SF?.game && a.name === 'Cleo'; }, 25000);
  await sleep(1500);
  ok(await djur() === '', `ny figur C börjar utan djur (${await djur() || 'inga'})`);
  ok(await undanlagda() === 0 && /Buster/.test(await D(() => localStorage.getItem('snabbfilen_pets:bea') || '')), 'B:s hund ligger kvar hos B, inget undanlagt');
} else ok(false, 'hittade inte knappen i figurredigeraren');

// ---------- 5. borttappade djur ----------
ok(await byt('anna'), 'tillbaka till A');
await sleep(1000);
await D(async () => {
  const { createPetStore } = await import('/js/pets/sim.js');
  const g1 = createPetStore({ storage: null });
  g1.adopt('hund', 'golden', 'hane', 'Rocky', 'lagenhet', { day: 1 });
  for (const n of ['Sasha', 'Coco', 'Milo', 'Luna', 'Oreo', 'Simba', 'Kiki']) g1.adopt('katt', 'vit', n === 'Coco' || n === 'Luna' ? 'hona' : 'hane', n, 'lagenhet', { day: 1 });
  g1.buyItem('matskal', 2);
  localStorage.setItem('snabbfilen_pets1_undanlagd_1765000000000', JSON.stringify(g1.toJSON()));
  const g2 = createPetStore({ storage: null });
  for (const n of ['Max', 'Pepper', 'Ziggy']) g2.adopt(n === 'Max' ? 'hund' : 'katt', 'golden', 'hane', n, 'lagenhet', { day: 1 });
  g2.adopt('katt', 'vit', 'hane', 'Morris', 'lagenhet', { day: 1 }); g2.pets[3].seed = 0;   // (en annan Morris – samma namn räcker inte)
  localStorage.setItem('snabbfilen_pets1_undanlagd_1765900000000', JSON.stringify(g2.toJSON()));
  localStorage.setItem('snabbfilen_pets1_undanlagd_omstart_1765950000000', JSON.stringify(g2.toJSON()));
});
await p.goto(MENY);
ok(await until(() => /hittade/.test(document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || ''), 20000), 'menyn frågar själv: «🐾 Dina djur är hittade!»');
const fragan = await D(() => document.querySelector('#modal .dlg-body').innerText);
ok(['Rocky', 'Sasha', 'Kiki', 'Max', 'Ziggy'].every((n) => fragan.includes(n)), 'alla borttappade djur står i listan');
ok(/plats 10 djur till/.test(fragan), 'rutan säger att bara 10 får plats till');
await p.screenshot({ path: 'tools/out/djur-hittade.png' }).catch(() => {});
await D(() => [...document.querySelectorAll('#modal .dlg-foot button')].find((b) => /Hämta hem/.test(b.textContent)).click());
await sleep(500);
const efter = await D(async () => { const { petStore } = await import('/js/pets/sim.js'); const s = petStore(); return { n: s.pets.length, namn: s.pets.map((q) => q.name), skal: s.inventory.matskal | 0, rocky: s.pets.find((q) => q.name === 'Rocky') }; });
ok(efter.n === 12, `12 djur hemma (högst) – ${efter.namn.join(', ')}`);
ok(efter.namn.includes('Rocky') && efter.namn.includes('Sasha') && efter.namn.includes('Max'), 'hunden, katterna och den andra hunden är hemma igen');
ok(efter.rocky && efter.rocky.home === 'lagenhet' && efter.rocky.happy >= 80, 'de bor i A:s hem och är glada att vara hemma');
ok(efter.skal >= 2, `skålarna kom tillbaka till förrådet (${efter.skal})`);
const kvar = await D(() => Object.keys(localStorage).filter((k) => k.includes('_undanlagd_') && !k.includes('omstart')).map((k) => JSON.parse(localStorage.getItem(k)).pets.map((q) => q.name)).flat());
ok(kvar.length === 2, `de som inte fick plats väntar kvar (${kvar.join(', ')})`);
await D(() => window.dispatchEvent(new Event('sf:before-reload')));
await p.goto(MENY);
await until(() => !!document.querySelector('#menu:not(.hidden) .menu-card'), 25000);
await sleep(1200);
ok(!/hittade/.test(await D(() => document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || '')), 'frågan kommer inte igen av sig själv');
await D(() => document.querySelector('[data-settings]').click());
ok(await until(() => !!document.querySelector('[data-aterfinna]')), 'Inställningar har raden «🐾 Borttappade djur» så länge några väntar');

// ---------- 6. Börja om ----------
const omstartFore = await D(() => Object.keys(localStorage).filter((k) => k.includes('omstart')).length);
await D(() => document.querySelector('[data-set-x]')?.click());
await D(() => document.querySelector('[data-restart="anna"]')?.click());
await until(() => /Börja om/.test(document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || ''));
const nav = p.waitForNavigation({ timeout: 25000 }).catch(() => null);
await D(() => [...document.querySelectorAll('#modal .dlg-foot button')].find((b) => /Börja om/.test(b.textContent)).click());
await nav;
await until(() => !!window.SF?.game, 25000); await sleep(1500);
ok(await djur() === '', 'efter Börja om: inga djur hemma');
ok(await D(() => Object.keys(localStorage).filter((k) => k.includes('omstart')).length) === omstartFore + 1, 'djuren lades undan som omstart');
ok(await undanlagda() === 1, 'och erbjuds inte som borttappade (bara de två som väntade sedan förut)');

// ---------- 7. fel ----------
ok(errs.length === 0, `inga fel i sidan${errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''}`);
console.log(fails ? `\n✗ ${fails} FEL` : '\nALLT GRÖNT');
await browser.close();
process.exit(fails ? 1 : 0);
