// Spelarbugg 23 dec (mejl): «we were living together on the farm and then it all of a sudden made us stop being friends
// with each other and now we can't add each other at all and it kicked me out the farm 😭 but we can see each other in town».
// Tvåspelartest av vänner + sambo på Gården när den enas spelarnyckel byts (world.js myKey = nätnyckeln + figurens id)
// medan sparfilen är kvar. Förut svarade värden 'ut' på den inflyttades synk (sambo.js), den inflyttade kastades ut och
// värden blev kvar som sambo med en nyckel som aldrig mer syns («upptagen» – de kunde inte flytta ihop igen).
//   0. Maken (Gården) och Frun blir vänner i 👥 och flyttar ihop via 👥 → 🏠 Flytta ihop (Frun flyttar in på Gården)
//   1. båda laddar om (uppdatering), Frun först och sedan Maken: fortfarande vänner och sambor
//   2. Fruns nätnyckel byts och hon laddar om: hon bor kvar på Gården, Maken har den nya nyckeln och möblerna synkas
//   3. Fruns figur-id byts (vänlistan följer figuren och blir tom): de bor kvar ihop, hon frågar 💛 Bli vänner och båda
//      har en rad var med rätt vän-id (Maken svarar själv, eftersom han redan har henne)
//   4. Frun flyttar isär: Maken flyttar också isär (inget spöke), rutan säger hennes namn, och de kan flytta ihop igen
//   5. värdens nätnyckel byts: de bor fortfarande ihop
//   node tools/van-sambo-uppdatering-test.mjs     (servern på 8788; annan port: SMOKE_PORT=8791)
import { createRequire } from 'module';
import http from 'node:http';
import { ledigPort } from './ledig-port.mjs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || '8788', MOCK = await ledigPort();
const WORLD = 'vu' + Date.now().toString(36);
const URL = `http://localhost:${PORT}/index.html?nomenu&world=${WORLD}&nettest=1&kbkpush=http://127.0.0.1:${MOCK}`;
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = http.createServer((req, res) => {   // låtsasservern: allt svarar ok, inga brevlådor
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
  req.on('data', () => {}); req.on('end', () => { res.writeHead(200, { 'content-type': 'application/json', ...cors }); res.end(JSON.stringify({ ok: true, sms: [], presenter: [], fragor: [], inbjudningar: [], rel: [] })); });
}).listen(MOCK);
const errors = [];
const browser = await chromium.launch();
const active = new Set();
const activity = setInterval(() => { for (const p of active) p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }))).catch(() => {}); }, 1500);
const SAVE = (home) => ({ v: 1, day: 3, min: 600, money: 30000, hunger: 80, energy: 80, home, fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false });
async function ladda(p) {
  p.page = await p.context.newPage();
  p.page.on('pageerror', (e) => errors.push(`[${p.name}] ${String(e.stack || e.message).split('\n').slice(0, 4).join(' | ')}`));
  p.page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load|ERR_/i.test(m.text()) && errors.push(`[${p.name}] ${m.text()}`));
  await p.page.addInitScript(() => { window.__toasts = []; new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('toast')) window.__toasts.push(n.textContent); }).observe(document, { childList: true, subtree: true }); });
  await p.page.goto(URL);
  if (!p.klar) {
    await p.page.evaluate(([n, c, s, id]) => {
      localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
      localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id, name: n, look: { skin: '#eabf98', shirt: c }, color: c }));
      localStorage.setItem('snabbfilen_save1', JSON.stringify(s));
    }, [p.name, p.color, SAVE(p.home), p.id]);
    p.klar = true;
    await p.page.reload();
  }
  await p.page.waitForFunction(() => !!window.SF?.worldInfo && !!window.SF.game, null, { timeout: 30000 });
  active.add(p.page);
}
async function ut(p) { active.delete(p.page); await p.page.close(); }
async function until(fn, ms = 25000, step = 250) { const end = Date.now() + ms; for (;;) { let v = false; try { v = await fn(); } catch { v = false; } if (v || Date.now() > end) return v; await sleep(step); } }
const E = (p, fn, arg) => p.page.evaluate(fn, arg);
const knapp = (p, re) => E(p, (src) => { const b = [...document.querySelectorAll('#modal:not(.hidden) button')].find((x) => new RegExp(src).test(x.textContent)); if (b) b.click(); return !!b; }, re.source);
const stang = (p) => E(p, () => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const L = (p) => E(p, async () => {
  const v = await import('/js/net/vanner.js'), w = await import('/js/net/world.js'), S = SF.game.sambo;
  return { key: w.worldMyKey(), vid: v.vanVid(SF.avatar), vanner: v.vanLista(SF.avatar).map((x) => ({ vid: x.vid, key: x.key })), sambo: S ? { roll: S.roll, hem: S.hem, key: S.key, hu: S.hu, namn: S.namn } : null, home: SF.game.home, inne: SF.playersList().length };
});
const sams = async () => { const [h, w] = [await L(H), await L(W)]; return h.sambo && w.sambo && h.sambo.key === w.key && w.sambo.key === h.key && h.sambo.hu === w.sambo.hu && w.home === 'gard'; };
const bada = () => until(async () => (await E(H, () => SF.playersList().length)) === 1 && (await E(W, () => SF.playersList().length)) === 1, 30000);
const H = { name: 'Maken', color: '#3a78d8', home: 'gard', id: 'id-maken0000001', context: await browser.newContext({ viewport: { width: 900, height: 560 } }) };
const W = { name: 'Frun', color: '#e04848', home: 'lagenhet', id: 'id-frun00000001', context: await browser.newContext({ viewport: { width: 900, height: 560 } }) };

try {
  // ---------- 0. vänner och sambor på Gården ----------
  await ladda(H); await ladda(W);
  ok(await bada(), 'Maken och Frun är i Pixelstaden');
  await E(W, () => document.getElementById('hud-friends').click());
  ok(await until(() => E(W, () => !!document.querySelector('#modal [data-van]')), 8000), '👥: 💛 Bli vänner vid Maken');
  await E(W, () => document.querySelector('#modal [data-van]').click());
  ok(await until(() => knapp(H, /Ja, vi blir/), 15000), 'Maken får frågan och säger ja');
  ok(await until(async () => (await L(W)).vanner.length === 1 && (await L(H)).vanner.length === 1), 'de är vänner');
  await stang(H);
  await E(H, () => document.getElementById('hud-friends').click());
  ok(await until(() => E(H, () => !!document.querySelector('#modal [data-sambo]')), 8000), '👥: 🏠 Flytta ihop vid Frun');
  await E(H, () => document.querySelector('#modal [data-sambo]').click());
  ok(await until(() => knapp(W, /Flytta in/), 15000), 'Frun får frågan och flyttar in');
  ok(await until(sams), 'de bor ihop på Gården (värd Maken, inflyttad Frun, samma hushåll)');
  const hu0 = (await L(H)).sambo.hu;

  // ---------- 1. vanlig uppdatering: båda laddar om ----------
  await ut(W); await sleep(2500); await ladda(W);
  await ut(H); await sleep(2500); await ladda(H);
  ok(await bada(), 'båda är tillbaka efter omladdningen');
  await sleep(6000);
  ok(await sams(), 'efter omladdningen: fortfarande sambor på Gården');
  ok((await L(W)).vanner.length === 1 && (await L(H)).vanner.length === 1, 'efter omladdningen: fortfarande vänner');

  // ---------- 2. Fruns nätnyckel byts (sparfilen och vänlistan är kvar) ----------
  const fore2 = (await L(W)).key;
  await E(W, () => localStorage.setItem('snabbfilen_netkey', 'nynatnyckel' + Date.now().toString(36)));
  await ut(W); await sleep(2500); await ladda(W);
  ok((await L(W)).key !== fore2, `Fruns spelarnyckel är ny (${fore2.slice(0, 8)}… → ${(await L(W)).key.slice(0, 8)}…)`);
  ok(await bada(), 'Frun är tillbaka');
  await sleep(8000);
  const w2 = await L(W), h2 = await L(H);
  ok(!!w2.sambo && w2.home === 'gard', `Frun bor kvar på Gården (sambo ${w2.sambo ? w2.sambo.roll : 'ingen'}, hem ${w2.home})`);
  ok(!(await E(W, () => window.__toasts.some((t) => /flyttat isär/.test(t)))), 'Frun får ingen ruta om att de flyttat isär');
  ok(h2.sambo?.key === w2.key && h2.sambo?.hu === hu0, 'Maken har sparat Fruns nya nyckel, samma hushåll');
  ok(w2.vanner.length === 1 && h2.vanner.length === 1 && h2.vanner[0].key === w2.key, 'fortfarande vänner (Makens rad har den nya nyckeln)');
  await E(H, () => { (SF.game.deco['gard:0'] ||= []).push({ k: 'lampa', v: 0, x: 200, y: 150 }); SF.game.save(); });
  ok(await until(() => E(W, () => (SF.game.deco['gard:0'] || []).some((d) => d.k === 'lampa')), 20000), 'Makens nya lampa kommer fram till Frun (synken fungerar med den nya nyckeln)');

  // ---------- 3. Fruns figur-id byts (vänlistan hör till figuren och blir tom) ----------
  await E(W, () => { const a = JSON.parse(localStorage.getItem('snabbfilen_avatar')); a.id = 'id-frunny000001'; localStorage.setItem('snabbfilen_avatar', JSON.stringify(a)); });
  await ut(W); await sleep(2500); await ladda(W);
  ok(await bada(), 'Frun är tillbaka med nytt figur-id');
  await sleep(8000);
  const w3 = await L(W), h3 = await L(H);
  ok(!!w3.sambo && w3.home === 'gard', `Frun bor kvar på Gården (sambo ${w3.sambo ? w3.sambo.roll : 'ingen'}, hem ${w3.home})`);
  ok(h3.sambo?.key === w3.key, `Maken har Fruns nya nyckel (${h3.sambo ? 'sambo' : 'ingen sambo'})`);
  ok(w3.vanner.length === 0, 'Fruns vänlista är tom (den hör till det gamla figur-id:t)');
  await stang(W);
  await E(W, () => document.getElementById('hud-friends').click());
  ok(await until(() => E(W, () => !!document.querySelector('#modal [data-van]')), 8000), '👥: Frun ser 💛 Bli vänner vid Maken');
  await E(W, () => document.querySelector('#modal [data-van]').click());
  await until(() => knapp(H, /Ja, vi blir/), 6000);   // (före rättningen: en ny fråga; efter: Maken svarar själv)
  ok(await until(async () => (await L(W)).vanner.length === 1, 15000), 'Frun har Maken som vän igen');
  const w3b = await L(W), h3b = await L(H);
  ok(h3b.vanner.length === 1 && h3b.vanner[0].vid === w3b.vid && h3b.vanner[0].key === w3b.key, `Maken har Frun en gång, med hennes nya vän-id (${h3b.vanner.length} rader)`);
  ok(w3b.vanner[0]?.vid === h3b.vid, 'Frun har Makens vän-id');

  // ---------- 4. Frun flyttar isär – inget spöke hos Maken, och de kan flytta ihop igen ----------
  await stang(W);
  await E(W, async () => (await import('/js/net/sambo.js')).splitSambo());
  ok(await until(async () => !(await L(H)).sambo, 15000) && !(await L(W)).sambo, 'Frun flyttar isär: ingen av dem är sambo längre');
  ok(await E(H, () => window.__toasts.some((t) => /Frun har flyttat ut/.test(t))), 'Maken får veta att Frun har flyttat ut (med namnet)');
  await stang(H);
  await E(H, () => document.getElementById('hud-friends').click());
  ok(await until(() => E(H, () => !!document.querySelector('#modal [data-sambo]')), 8000), '👥: Maken kan fråga Frun om att flytta ihop igen');
  await E(H, () => document.querySelector('#modal [data-sambo]').click());
  ok(await until(() => knapp(W, /Flytta in/), 15000), 'Frun får frågan igen och flyttar in');
  ok(await until(sams), 'de bor ihop igen');

  // ---------- 5. värdens nyckel byts: Maken laddar om med ny nätnyckel ----------
  await E(H, () => localStorage.setItem('snabbfilen_netkey', 'nyvardnyckel' + Date.now().toString(36)));
  await ut(H); await sleep(2500); await ladda(H);
  ok(await bada(), 'Maken är tillbaka med ny nätnyckel');
  ok(await until(sams, 20000), 'de bor fortfarande ihop (Frun har sparat Makens nya nyckel)');
} catch (e) { ok(false, 'testet kraschade: ' + String(e.stack || e).split('\n').slice(0, 3).join(' | ')); }
clearInterval(activity);
ok(!errors.length, errors.length ? 'fel:\n' + errors.slice(0, 6).join('\n') : 'inga fel i konsolen');
await browser.close(); server.close();
console.log(fails ? `\n${fails} FEL` : '\nALLA OK');
process.exit(fails ? 1 : 0);
