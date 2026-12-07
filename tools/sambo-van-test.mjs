// Test av 📲 FLYTTA IHOP MED EN VÄN SOM INTE ÄR INNE (js/net/sambo.js samboFragaVan/samboKollaFragor, v0.187) – mot en
// låtsasserver (?kbkpush=… – den riktiga servern kontaktas aldrig):
//   1. Anna är ensam i Pixelstaden. 💛 Vänner → 🏠 vid Bosse: /van/sambo går till servern, frågan sparas hos Anna.
//   2. Bosse kommer in: Annas spel ställer frågan av sig självt, Bosse trycker Flytta in → de bor ihop.
//   3. Bosse är ensam och en fråga väntar på servern: rutan säger att Anna inte är inne just nu.
//   4. Båda inne: 🏠 i Vänner frågar direkt, utan servern.
//   node tools/sambo-van-test.mjs        (servern på 8788; annan port: SMOKE_PORT=8791)
import { createRequire } from 'module';
import http from 'node:http';
import { ledigPort } from './ledig-port.mjs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || '8788', MOCK = await ledigPort();
const WORLD = 'sv' + Date.now().toString(36);
const URL = `http://localhost:${PORT}/index.html?nomenu&world=${WORLD}&nettest=1&kbkpush=http://127.0.0.1:${MOCK}`;
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const listor = {}, ladan = {}, anrop = [];
const server = http.createServer((req, res) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
  let body = ''; req.on('data', (c) => (body += c)); req.on('end', () => {
    const d = JSON.parse(body || '{}'), svar = (o, st = 200) => { res.writeHead(st, { 'content-type': 'application/json', ...cors }); res.end(JSON.stringify(o)); };
    anrop.push({ path: req.url, data: d });
    if (req.url === '/van/vanner') { listor[d.vid] = d.vanner || []; return svar({ ok: true }); }
    if (req.url === '/van/sambo') {
      if (!(listor[d.vid] || []).includes(d.till) || !(listor[d.till] || []).includes(d.vid)) return svar({ ok: false, fel: 'inte vänner' }, 403);
      const id = 's' + anrop.length;
      ladan[d.till] = [...(ladan[d.till] || []).filter((x) => x.fvid !== d.vid), { id, fran: d.namn, fvid: d.vid, t: Date.now() }];
      return svar({ ok: true, id, skickade: 1 });
    }
    if (req.url === '/van/sambo/hamta') { const l = ladan[d.vid] || []; ladan[d.vid] = []; return svar({ ok: true, fragor: l }); }
    if (req.url === '/van/dock/hamta') return svar({ ok: true, inbjudningar: [] });
    if (req.url === '/van/sms/hamta') return svar({ ok: true, sms: [] });
    if (req.url === '/van/hamta') return svar({ ok: true, presenter: [] });
    return svar({ ok: true });
  });
}).listen(MOCK);

const errors = [];
const browser = await chromium.launch();
const active = new Set();
const activity = setInterval(() => { for (const p of active) p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }))).catch(() => {}); }, 1500);
const V = { Anna: { vid: '1a'.repeat(8), hemlig: 'a1'.repeat(16) }, Bosse: { vid: '2b'.repeat(8), hemlig: 'b2'.repeat(16) } };
const ANDRA = { Anna: 'Bosse', Bosse: 'Anna' };
const SAVE = (home) => ({ v: 1, day: 3, min: 600, money: 3000, hunger: 80, energy: 80, home, fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false });
async function ladda(p) {
  p.page = await p.context.newPage();
  p.page.on('pageerror', (e) => errors.push(`[${p.name}] ${String(e.stack || e.message).split('\n').slice(0, 4).join(' | ')}`));
  p.page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load|ERR_/i.test(m.text()) && errors.push(`[${p.name}] ${m.text()}`));
  await p.page.addInitScript(() => { window.__toasts = []; new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('toast')) window.__toasts.push(n.textContent); }).observe(document, { childList: true, subtree: true }); });
  await p.page.goto(URL);
  if (!p.klar) {
    await p.page.evaluate(([n, c, s, V, andra]) => {
      const id = 'av-' + n.toLowerCase();
      localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
      localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id, name: n, look: { skin: '#eabf98', shirt: c }, color: c }));
      localStorage.setItem('snabbfilen_save1', JSON.stringify(s));
      localStorage.setItem('snabbfilen_vanner', JSON.stringify({ [id]: { ...V[n], lista: [{ vid: V[andra].vid, key: null, namn: andra, look: { skin: '#c68a5e' }, sedan: '2026-11-20', sett: Date.now() }] } }));
    }, [p.name, p.color, SAVE(p.home), V, ANDRA[p.name]]);
    p.klar = true;
    await p.page.reload();
  }
  await p.page.waitForFunction(() => !!window.SF?.worldInfo && !!window.SF.game, null, { timeout: 20000 });
  await p.page.evaluate(async () => { const m = await import('/js/net/vanpush.js'); await m.vanPushSynka(window.SF); });
  active.add(p.page);
}
async function player(name, color, home) { const p = { name, color, home, context: await browser.newContext({ viewport: { width: 900, height: 560 } }) }; await ladda(p); return p; }
async function ut(p) { active.delete(p.page); await p.page.close(); }
async function until(fn, ms = 25000, step = 250) { const end = Date.now() + ms; for (;;) { let v = false; try { v = await fn(); } catch { v = false; } if (v || Date.now() > end) return v; await sleep(step); } }
const E = (p, fn, arg) => p.page.evaluate(fn, arg);
const modalText = (p) => E(p, () => (document.getElementById('modal').classList.contains('hidden') ? '' : document.getElementById('modal').textContent || ''));
const knapp = (p, re) => E(p, (src) => { const b = [...document.querySelectorAll('#modal button')].find((x) => new RegExp(src).test(x.textContent)); if (b) b.click(); return !!b; }, re.source);
const oppnaVanner = (p) => E(p, async () => { const m = await import('/js/core/vannerapp.js'); await m.openVannerApp(window.SF); });

try {
  // ---------- 1. Anna frågar Bosse som inte är inne ----------
  const A = await player('Anna', '#e04848', 'radhus');
  const B = { name: 'Bosse', color: '#3a78d8', home: 'husvagn', context: await browser.newContext({ viewport: { width: 900, height: 560 } }) };
  listor[V.Bosse.vid] = [V.Anna.vid];   // (Bosses lista finns redan på servern)
  await oppnaVanner(A);
  ok(await until(() => E(A, () => !!document.querySelector('#modal [data-vsambo]')), 5000), '💛 Vänner: knappen 🏠 vid Bosse (som inte är inne)');
  await E(A, () => document.querySelector('#modal [data-vsambo]').click());
  ok(await until(() => anrop.some((a) => a.path === '/van/sambo' && a.data.vid === V.Anna.vid && a.data.till === V.Bosse.vid), 6000), 'servern får frågan från Anna till Bosse (/van/sambo)');
  ok(await until(() => E(A, () => window.__toasts.some((t) => /Bosse har fått frågan/.test(t))), 5000), 'Anna ser att Bosse har fått frågan');
  ok(await E(A, async () => (await import('/js/net/sambo.js')).samboVantar()?.vid === '2b'.repeat(8)), 'frågan är sparad hos Anna tills Bosse kommer in');
  ok(!(await E(A, () => window.SF.game.sambo)), 'ingen bor ihop än');
  // ---------- 2. Bosse kommer in: frågan ställs av sig själv ----------
  ladan[V.Bosse.vid] = [];   // (Bosse tryckte på notisen – rutan från servern prövas i del 3)
  await ladda(B);
  ok(await until(() => modalText(B).then((t) => /Flytta ihop\?/.test(t) && /Anna/.test(t) && /Flytta in/.test(t)), 40000), 'Bosse får frågan "Flytta ihop?" från Anna utan att Anna gör något');
  await knapp(B, /Flytta in/);
  ok(await until(async () => (await E(A, () => !!window.SF.game.sambo)) && (await E(B, () => !!window.SF.game.sambo))), 'Bosse trycker Flytta in – de bor ihop');
  ok((await E(B, () => window.SF.game.home)) === 'radhus' && (await E(A, () => window.SF.game.hyra)) === (await E(B, () => window.SF.game.hyra)), 'Bosse bor i Annas radhus och de betalar lika mycket hyra');
  ok(await until(() => E(A, async () => !(await import('/js/net/sambo.js')).samboVantar()), 6000), 'den sparade frågan är borta');
  await oppnaVanner(A);
  ok(!(await E(A, () => !!document.querySelector('#modal [data-vsambo]'))), 'den som bor ihop har ingen 🏠-knapp i Vänner');
  await E(A, () => document.querySelector('#modal .btn-go')?.click());
  // ---------- 3. en fråga väntar, avsändaren är inte inne ----------
  await E(A, async () => (await import('/js/net/sambo.js')).splitSambo());
  ok(await until(async () => !(await E(A, () => window.SF.game.sambo)) && !(await E(B, () => window.SF.game.sambo))), 'de flyttar isär igen');
  await ut(A);
  ok(await until(async () => (await E(B, () => window.SF.playersList().length)) === 0), 'Anna loggar ut');
  await E(B, () => document.getElementById('modal').classList.contains('hidden') || document.querySelector('#modal .btn-go')?.click());
  ladan[V.Bosse.vid] = [{ id: 'sx1', fran: 'Anna', fvid: V.Anna.vid, t: Date.now() }];
  await E(B, async () => (await import('/js/net/sambo.js')).samboKollaFragor());
  ok(await until(() => modalText(B).then((t) => /Anna vill flytta ihop med dig/.test(t) && /inte i Pixelstaden just nu/.test(t)), 6000), 'Bosse ser att Anna vill flytta ihop och att frågan kommer när båda är inne');
  ok(await knapp(B, /Okej/), 'rutan stängs med Okej');
  // ---------- 4. båda inne: 🏠 i Vänner frågar direkt ----------
  await ladda(A);
  ok(await until(async () => (await E(A, () => window.SF.playersList().length)) === 1 && (await E(B, () => window.SF.playersList().length)) === 1), 'Anna är tillbaka');
  const fore = anrop.filter((a) => a.path === '/van/sambo').length;
  await oppnaVanner(A);
  await until(() => E(A, () => !!document.querySelector('#modal [data-vsambo]')), 5000);
  await E(A, () => document.querySelector('#modal [data-vsambo]').click());
  ok(await until(() => modalText(B).then((t) => /Flytta in/.test(t)), 15000), 'båda inne: Bosse får frågan direkt');
  ok(anrop.filter((a) => a.path === '/van/sambo').length === fore, 'ingen notis skickas när vännen redan är inne');
  await knapp(B, /Flytta in/);
  ok(await until(async () => (await E(A, () => !!window.SF.game.sambo)) && (await E(B, () => !!window.SF.game.sambo))), 'de bor ihop igen');
} catch (e) { ok(false, 'testet kraschade: ' + String(e.stack || e).split('\n').slice(0, 3).join(' | ')); }
clearInterval(activity);
ok(!errors.length, errors.length ? 'fel:\n' + errors.slice(0, 6).join('\n') : 'inga fel i konsolen');
await browser.close(); server.close();
console.log(fails ? `\n${fails} FEL` : '\nALLA OK');
process.exit(fails ? 1 : 0);
