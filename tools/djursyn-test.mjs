// Tvåspelartest av 🐾 SE VARANDRAS HUSDJUR (js/net/djursyn.js): Anna och Bosse bor ihop, Bosse köper en katt och en hund –
// Anna ser dem (och matskålen) hemma, de följer med när de rör sig, skräp från nätet kastas, och de försvinner när Bosse går.
//   node tools/djursyn-test.mjs        (servern på 8788; SHOTS=1 sparar tools/out/djursyn-*.png)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || '8788';
const WORLD = 'ds' + Date.now().toString(36);
const URL = `http://localhost:${PORT}/index.html?nomenu&world=${WORLD}&nettest=1`;
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const browser = await chromium.launch();
const active = new Set();
const activity = setInterval(() => { for (const p of active) p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }))).catch(() => {}); }, 1500);
const SAVE = (home, deco) => ({ v: 1, day: 3, min: 600, money: 3000, hunger: 80, energy: 80, home, fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco, won: false });

async function player(name, color, home, deco) {
  const context = await browser.newContext({ viewport: { width: 900, height: 560 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`[${name}] ${String(e.stack || e.message).split(String.fromCharCode(10)).slice(0, 4).join(' | ')}`));
  page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load/i.test(m.text()) && errors.push(`[${name}] ${m.text()}`));
  await page.goto(URL);
  await page.evaluate(([n, c, s]) => {
    localStorage.clear();
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: n, look: { skin: '#eabf98', shirt: c }, color: c }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify(s));
  }, [name, color, SAVE(home, deco)]);
  await page.reload();
  await page.waitForFunction(() => !!window.SF?.worldInfo, null, { timeout: 15000 });
  active.add(page);
  return { name, context, page };
}
async function until(fn, ms = 20000, step = 250) {
  const end = Date.now() + ms;
  for (;;) { let v = false; try { v = await fn(); } catch { v = false; } if (v || Date.now() > end) return v; await sleep(step); }
}
const E = (p, fn, arg) => p.page.evaluate(fn, arg);
const decoOf = (p, hem) => E(p, (hem) => JSON.stringify(Object.fromEntries(Object.entries(SF.game.deco).filter(([k]) => k.startsWith(hem + ':')).sort())), hem);
const lampa = { k: 'lampa', v: 0, x: 200, y: 150 };

// ---------- 1. flytta ihop (som sambo-test) ----------
const A = await player('Anna', '#e04848', 'radhus', { 'radhus:0': [{ k: 'soffa', v: 2, x: 120, y: 170 }] });
const B = await player('Bosse', '#3a78d8', 'husvagn', {});
ok(await until(async () => (await E(A, () => SF.playersList().length)) === 1 && (await E(B, () => SF.playersList().length)) === 1), 'Anna och Bosse är i världen');
await E(A, () => document.getElementById('hud-friends').click());
await until(() => E(A, () => !!document.querySelector('#modal [data-sambo]')));
await E(A, () => document.querySelector('#modal [data-sambo]').click());
await until(() => E(B, () => /Flytta ihop/.test(document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || '')));
await E(B, () => [...document.querySelectorAll('#modal button')].find((b) => /Flytta in/.test(b.textContent)).click());
ok(await until(async () => (await E(B, () => !!SF.game.sambo)) && (await E(A, () => !!SF.game.sambo))), 'de bor ihop');

// ---------- 2. Bosse köper djur – Anna ser dem hemma ----------
await E(B, async () => {
  const { petStore } = await import('/js/pets/sim.js');
  const s = petStore(), g = SF.game;
  s.adopt('katt', '', 'hona', 'Misse', g.home, { day: g.day - 9 });
  s.adopt('hund', '', 'hane', 'Bamse', g.home, { day: g.day - 9 });
  s.buyItem('matskal', 1); s.placeItem('matskal', g.home, 0, 150, 190);
});
await E(A, () => { SF.roomSub = 0; SF.go('room'); }); await E(B, () => { SF.roomSub = 0; SF.go('city'); SF.go('room'); });
ok(await until(async () => (await E(A, () => SF.worldFolksHere().length)) === 1 && (await E(B, () => SF.worldFolksHere().length)) === 1), 'hemma står de i samma rum');
const ser = (p) => E(p, async () => (await import('/js/net/djursyn.js')).djursynLage());
ok(await until(async () => { const l = await ser(A); return l.length === 1 && l[0].djur.length === 2; }), 'Anna ser Bosses två djur');
const la = (await ser(A))[0];
ok(la.djur.map((d) => d.art).sort().join() === 'hund,katt', `det är en katt och en hund (${la.djur.map((d) => d.art).join()})`);
ok(la.prylar.includes('matskal'), 'och matskålen');
ok((await ser(B)).every((h) => !h.djur.length), 'Bosse får inga djur från Anna (hon har inga)');
const ritas = await E(A, async () => { const { djursynDrawables } = await import('/js/net/djursyn.js'); return djursynDrawables(SF, 0, 1).length; });
ok(ritas === 3, `rummet ritar dem hos Anna: två djur och en skål (${ritas})`);
if (process.env.SHOTS) { await sleep(600); await A.page.screenshot({ path: 'tools/out/djursyn-anna.png' }); await B.page.screenshot({ path: 'tools/out/djursyn-bosse.png' }); }
// positionen följer med när djuret rör sig
const bx = await E(B, () => { const L = SF.scene._debug.layer(); return L.syn().djur.map((a) => [a.p.species, Math.round(a.x), Math.round(a.y)]); });
ok(await until(async () => { const d = (await ser(A))[0].djur; const bb = await E(B, () => SF.scene._debug.layer().syn().djur.map((a) => [a.p.species, Math.round(a.x), Math.round(a.y)])); return bb.every(([art, x, y]) => d.some((q) => q.art === art && Math.abs(q.x - x) < 14 && Math.abs(q.y - y) < 14)); }, 8000), `djuren står där de står hos Bosse (${JSON.stringify(bx)})`);
// ---------- 3. Bosse går ut – djuren försvinner hos Anna ----------
await E(B, () => SF.go('city'));
ok(await until(async () => (await E(A, async () => (await import('/js/net/djursyn.js')).djursynDrawables(SF, 0, 1).length)) === 0, 8000), 'när Bosse går ut ritas hans djur inte längre hos Anna');

// skräp från nätet kastas
await E(B, async () => (await import('/js/net/world.js')).sendJob({ k: 'djursyn', sub: 0, d: [['x', 'drake', '', '', '', '', 0, 0, 10, 10, 0, 'idle', 'down', 0], 'skräp', ['y', 'katt', {}, null, 7, [], 'x', 'y', 1e9, -5, 'z', 99, 5, 1]], s: [['__proto__', 1, 2], ['bomb', 1, 2], 5] }));
ok(await until(async () => { const l = (await ser(A))[0]; return l.djur.length === 1 && l.djur[0].art === 'katt' && l.prylar.length === 0; }, 6000), 'en påhittad art, trasiga rader och okända prylar kastas – kvar blir en katt med klämda tal');
await E(A, async () => { const { djursynDrawables } = await import('/js/net/djursyn.js'); const c = document.createElement('canvas').getContext('2d'); for (const d of djursynDrawables(SF, 0, 1)) d.draw(c); });

clearInterval(activity);
ok(!errors.length, 'inga fel i konsolen' + (errors.length ? ': ' + errors.join(' ¦ ') : ''));
await browser.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT OK');
process.exit(fails ? 1 : 0);
