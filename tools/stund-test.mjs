// 💛 EN STUND IHOP (js/scenes/stund.js): alla 18 lägen (6 platser × vän, nära, par) i några sidor samtidigt. Kollar att
// replikerna och knappen fungerar, att man kommer tillbaka dit man var, och att inget fel loggas. Bilderna läggs i
// tools/out/stund/ och alla 18 på en karta: tools/out/stund/alla.png.   SMOKE_PORT=… node tools/stund-test.mjs
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788, OUT = new URL('./out/stund/', import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1');
fs.mkdirSync(OUT, { recursive: true });
let fel = 0; const ok = (c, m) => { console.log(c ? `ok: ${m}` : `FEL: ${m}`); if (!c) fel++; };
const T0 = Date.now(), sek = () => ((Date.now() - T0) / 1000).toFixed(0); let laddat = 0;
const b = await chromium.launch({ args: ['--use-angle=d3d11'] }), errs = [];
let delad = null;   // (sidorna delar webbläsarens cache, så att bara den första hämtar spelets filer)
async function oppna({ mobil = false, min = 840 } = {}) {
  const c = mobil ? await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }) : await (delad ??= b.newContext({ viewport: { width: 1200, height: 760 } })), p = await c.newPage(); p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|net::|WebSocket/i.test(m.text())) errs.push(m.text()); });
  await p.addInitScript((s) => { if (sessionStorage.k) return; sessionStorage.k = 1; localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Miri', look: { skin: '#eec3a0', hair: '#6b3a1e', style: 'long', shirt: '#d85a8a', pants: '#2d3a5c' }, color: '#ffd23f' })); localStorage.setItem('snabbfilen_save1', JSON.stringify(s)); },
    { v: 1, day: 9, min, money: 5000, hunger: 90, energy: 80, hygien: 90, home: 'lagenhet', fridge: {}, jobs: {}, earned: 500, wardrobe: [], storage: [], deco: {}, lycka: 60, hygTips: 9, presenter: { dag: '2099-01-01-k', antal: 0, ko: [] } });
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&world=st${Math.random().toString(36).slice(2)}${mobil ? '&mobfill=1' : ''}`, { waitUntil: 'commit' });
  await p.waitForFunction(() => !!window.SF?.game && SF.hasScene('stund')); await p.waitForFunction(() => !!SF.sceneName); await p.evaluate(() => { if (SF.sceneName !== 'city') SF.go('city'); }); await p.waitForFunction(() => SF.sceneName === 'city' && !!SF.cityPos); await p.waitForTimeout(400); laddat = sek(); return p;
}
const duk = (p) => p.evaluate(() => { const c = document.querySelector('#scene'); return c.toDataURL(); });
const bilder = {};
const PLATS = ['bank', 'fika', 'middag', 'bio', 'hemma', 'klubb'], V = ['van', 'nara', 'par'];
const FOLK = { bank: ['ebbe', 'alma', 'mio'], fika: ['milo', 'elvy', 'dante'], middag: ['ragnar', 'zahra', 'amina'], bio: ['hiro', 'rufus', 'priya'], hemma: ['priya', 'idris', 'alma'], klubb: ['rufus', 'noor', 'kofi'] };
const TIDEN = { bank: [840, 1020, 1100], fika: [700, 840, 1130], middag: [1140, 1140, 1290], bio: [1200, 1200, 1200], hemma: [900, 1080, 1290], klubb: [1200, 1260, 1290] };
async function lage(p, akt, i) {
  const v = V[i], namn = `${akt}-${v}`, id = FOLK[akt][i];
  const fore = await p.evaluate(([x, min]) => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; document.querySelector('#toasts').innerHTML = ''; SF.game.min = min; SF.scene._debug.stallTill?.(x, 700); return [...SF.cityPos]; }, [900 + PLATS.indexOf(akt) * 40, TIDEN[akt][i]]);
  await p.evaluate(([id, akt, v]) => SF.go('stund', { id, akt, res: { ok: true, v, plus: 1 }, tillbaka: SF.sceneName }), [id, akt, v]);
  await p.waitForFunction(() => SF.scene._debug?.state && SF.scene.stund);
  const s0 = await p.evaluate(() => SF.scene._debug.state());
  await p.evaluate((t) => SF.scene._debug.tid(t), akt === 'bio' || i ? 7.6 : 4.4); await p.waitForTimeout(150);
  const g = await p.evaluate(() => { const S = SF.scene, k = S._debug.knapp('gor'); S.down(k.x, k.y); return S._debug.state().gjort; });
  await p.waitForTimeout(420); bilder[namn] = await duk(p); fs.writeFileSync(`${OUT}${namn}.png`, Buffer.from(bilder[namn].split(',')[1], 'base64'));
  const s1 = await p.evaluate(() => SF.scene._debug.state());
  if (i === 1) await p.evaluate(() => { const k = SF.scene._debug.knapp('klar'); SF.scene.down(k.x, k.y); }); else if (i === 2 && akt === 'fika') await p.evaluate(() => SF.scene.key('Enter')); else await p.evaluate(() => SF.scene._debug.tid(20));
  await p.waitForFunction(() => SF.sceneName === 'city' && !!SF.scene?.worldX, null, { timeout: 5000 }).catch(() => {});
  const r = await p.evaluate(() => ({ s: SF.sceneName, x: SF.scene.worldX, y: SF.scene.worldY, toast: document.querySelector('#toasts').textContent }));
  const nara = Math.hypot(r.x - fore[0], r.y - fore[1]) < 8;
  ok(s0.v === v && s0.akt === akt && s0.tot >= 12 && s0.tot <= 18 && g === 1 && !!s1.rad && r.s === 'city' && nara && /fin stund/.test(r.toast), `${namn}: ${s0.tot.toFixed(1)} s, knappen svarar, tillbaka på samma plats${nara ? '' : ` (${fore} → ${r.x},${r.y})`}`);
}
await Promise.all([
  ...[0, 1, 2].map(async (n) => { const p = await oppna(); for (const akt of [PLATS[n], PLATS[n + 3]]) for (let i = 0; i < 3; i++) await lage(p, akt, i); await p.close(); }),
  (async () => { // telefonen: bilden fyller skärmen, från rummet och tillbaka, barn blir aldrig par, steget sägs, ett helt pass i verklig tid
    const p = await oppna({ mobil: true });
    for (const [akt, v] of [['bank', 'par'], ['fika', 'nara'], ['klubb', 'par'], ['hemma', 'van']]) { await p.evaluate(([akt, v]) => { SF.go('stund', { id: 'alma', akt, res: { v }, tillbaka: 'city' }); }, [akt, v]); await p.evaluate(() => SF.scene._debug.tid(5)); await p.waitForTimeout(250); await p.screenshot({ path: `${OUT}mobil-${akt}-${v}.png` });
      const m = await p.evaluate(() => { const c = document.querySelector('#scene').getBoundingClientRect(), V = SF.scene._debug.state().vy; return { bred: c.left <= 1 && c.right >= innerWidth - 1, boxed: SF.view.boxed, x: V.x, w: V.w }; }); ok(m.bred && m.x >= 0, `telefonen ${akt}: hela bredden fylls (${m.w} punkter)`); await p.evaluate(() => SF.scene._debug.slut()); }
    await p.evaluate(() => { SF.go('room'); }); await p.waitForTimeout(300);
    await p.evaluate(() => { document.querySelector('#toasts').innerHTML = ''; SF.go('stund', { id: 'milo', akt: 'bank', res: { v: 'par', nyttSteg: 3 }, tillbaka: 'room' }); });
    const t0 = Date.now(), v = await p.evaluate(() => SF.scene._debug.state().v); await p.waitForFunction(() => SF.sceneName === 'room', null, { timeout: 25000 }); const s = (Date.now() - t0) / 1000;
    ok(v === 'van', 'ett barn är alltid en vän'); ok(s > 11 && s < 20, `ett helt pass utan tryck tar ${s.toFixed(1)} s och slutar hemma`);
    ok(await p.evaluate(() => /God vän/.test(document.querySelector('#toasts').textContent)), 'det nya steget sägs när scenen är klar');
    await p.evaluate(() => { document.querySelector('#toasts').innerHTML = ''; SF.go('city'); }); await p.waitForTimeout(200); await p.evaluate(() => { SF.go('stund', { id: 'alma', akt: 'bio', res: { v: 'van' }, tillbaka: 'city' }); SF.go('room'); }); ok(await p.evaluate(() => (document.querySelector('#toasts').textContent.match(/fin stund/g) || []).length === 1), 'lämnar man mitt i räknas stunden en gång');
    await p.close();
  })(),
]);
ok(!errs.length, `inga fel ${[...new Set(errs)].slice(0, 3).join(' | ')}`);
{ const p = await b.newPage(); const d = await p.evaluate(async ([B, P, V]) => { const L = async (s) => { const i = new Image(); i.src = s; await i.decode(); return i; }; const c = document.createElement('canvas'); let x = null, w = 0, h = 0; for (let r = 0; r < P.length; r++) for (let k = 0; k < 3; k++) { const i = await L(B[`${P[r]}-${V[k]}`]); if (!x) { w = Math.round(i.width * 0.6); h = Math.round(i.height * 0.6); c.width = w * 3 + 12; c.height = h * 6 + 30; x = c.getContext('2d'); x.fillStyle = '#17151a'; x.fillRect(0, 0, 9999, 9999); } x.drawImage(i, k * (w + 6), r * (h + 6), w, h); } return c.toDataURL(); }, [bilder, PLATS, V]).catch((e) => { console.log('kartan:', e.message); return null; }); if (d) fs.writeFileSync(OUT + 'alla.png', Buffer.from(d.split(',')[1], 'base64')); }
await b.close(); console.log(`${fel ? `${fel} FEL` : 'ALLT GRÖNT'} (${sek()} s, varav spelet laddades på ${laddat} s)`); process.exit(fel ? 1 : 0);
