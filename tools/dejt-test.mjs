// Tvåspelartest av 💕 DEJTER OCH ATT VARA IHOP (js/core/dejtapp.js, js/net/relnat.js, js/core/relation.js, world.js rl,
// walkable.js namnskylten, vannerapp.js spelarkortet) över riktiga PeerJS-molnet i en egen värld, med en låtsas-pushserver
// (?kbkpush=…) som fungerar som den riktiga för /van/rel (vänlistor + brevlådor i minnet). Carl 2026-12-21: «Bygg ut så man
// kan fråga en vän att gå på date … notis när dejten närmar sig … en pil dit … Om man dejtat kan man bli ett par».
//   1. Mira (appen: låtsas-Capacitor med push och lokala notiser) och Leo (webben) blir vänner i världen
//   2. Mira öppnar 💕 Dejter i mobilen, bjuder Leo till ☕ Kaféet «om 30 min» → Leo får «💕 Dejt?» → Ja → båda har dejten
//      bokad; telefonen får påminnelserna (notis 170/171)
//   3. dejten flyttas fram: rutan «Om 14 minuter» och sedan «Dags för dejt» med 🧭 Visa vägen (pilen till Kaféet)
//   4. båda går till Kaféets dörr → 'traffades' hos båda (en gång), hjärtan, lappen
//   5. Mira frågar om de ska bli ihop → Leo Ja → båda relation 'par'; världen visar rl, namnskylten ritar hjärtat,
//      spelarkortet «💕 Ni är ihop!», 💛 Vänner har Leo överst med 💕
//   6. årsdagen (en vecka) visas i spelet; 💔 Göra slut → borta hos båda
//   7. Ella är inte inne: Miras inbjudan går via brevlådan, Ella hämtar och säger ja, svaret tillbaka via brevlådan
// node tools/dejt-test.mjs   (servern på 8788; annan port: SMOKE_PORT=8811) · SHOTS=<mapp> sparar skärmbilder
import { createRequire } from 'module';
import { ledigPort } from './ledig-port.mjs';
import http from 'node:http';
import fs from 'node:fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || '8788', MOCK = await ledigPort();
const WORLD = 'dj' + Date.now().toString(36);
const URL = (w = WORLD) => `http://localhost:${PORT}/index.html?nomenu&world=${w}&nettest=1&kbkpush=http://127.0.0.1:${MOCK}`;
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const SHOTS = process.env.SHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
// ---- låtsas-pushservern: vänlistor och relationsbrevlådor ----
const listor = {}, ladan = {}, anrop = [];
const server = http.createServer((req, res) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
  let body = ''; req.on('data', (c) => (body += c)); req.on('end', () => {
    let d = {}; try { d = JSON.parse(body || '{}'); } catch { /* ok */ }
    const svar = (o, st = 200) => { res.writeHead(st, { 'content-type': 'application/json', ...cors }); res.end(JSON.stringify(o)); };
    anrop.push({ path: req.url, data: d, t: Date.now() });
    if (req.url === '/van/vanner') { listor[d.vid] = d.vanner || []; return svar({ ok: true }); }
    if (req.url === '/van/rel') {
      if (!(listor[d.vid] || []).includes(d.till) || !(listor[d.till] || []).includes(d.vid)) return svar({ ok: false, fel: 'inte vänner' }, 403);
      const id = 'r' + anrop.length;
      (ladan[d.till] ||= []).push({ id, fran: d.namn, fvid: d.vid, m: d.m, t: Date.now() });
      return svar({ ok: true, id });
    }
    if (req.url === '/van/rel/hamta') return svar({ ok: true, rel: ladan[d.vid] || [] });
    if (req.url === '/van/rel/kvittera') { ladan[d.vid] = (ladan[d.vid] || []).filter((x) => !(d.ids || []).includes(x.id)); return svar({ ok: true }); }
    if (req.url === '/van/sms/hamta') return svar({ ok: true, sms: [] });
    if (req.url === '/van/hamta') return svar({ ok: true, presenter: [] });
    return svar({ ok: true });
  });
}).listen(MOCK);
const browser = await chromium.launch();
const active = new Set();
const activity = setInterval(() => { for (const p of active) p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }))).catch(() => {}); }, 1500);
const SAVE = { v: 1, day: 3, min: 600, money: 3000, hunger: 80, energy: 80, home: 'husvagn', fridge: {}, jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' }, presenter: { dag: '2099-01-01-k', antal: 0, ko: [] } };
const ELLA = { vid: '3c'.repeat(8), hemlig: 'c3'.repeat(16) }, MIRA = { vid: '1a'.repeat(8), hemlig: 'a1'.repeat(16) };

async function player(name, id, color, { app = false, world = WORLD, jag = null, vanner = [] } = {}) {
  const context = await browser.newContext({ viewport: { width: 1100, height: 640 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`[${name}] ${String(e.stack || e.message).split(String.fromCharCode(10)).slice(0, 4).join(' | ')}`));
  page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load|ERR_/i.test(m.text()) && errors.push(`[${name}] ${m.text()}`));
  if (app) await page.addInitScript(() => {   // låtsas-iPhone-appen: push + lokala notiser (sparas i window.__notiser)
    window.__notiser = [];
    window.Capacitor = { isNativePlatform: () => true, Plugins: {
      PushNotifications: { checkPermissions: async () => ({ receive: 'granted' }), requestPermissions: async () => ({ receive: 'granted' }), addListener: async () => ({ remove() {} }), register: async () => {} },
      LocalNotifications: { checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }), getPending: async () => ({ notifications: [] }), cancel: async () => {}, addListener: async () => ({ remove() {} }),
        schedule: async ({ notifications }) => { window.__notiser = notifications.map((n) => ({ id: n.id, body: n.body, at: +new Date(n.schedule?.at || 0) })); } },
    } };
  });
  await page.addInitScript(() => {
    window.__toasts = [];
    new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('toast')) window.__toasts.push(n.textContent); })
      .observe(document, { childList: true, subtree: true });
  });
  await page.goto(URL(world));
  await page.evaluate(([n, id, c, s, jag, vanner, app]) => {
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
    if (app) { localStorage.setItem('snabbfilen_notiser', 'pa'); localStorage.setItem('snabbfilen_notiser_tyst', '1'); }
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id, name: n, look: { skin: '#eabf98', shirt: c }, color: c }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify(s));
    if (jag) localStorage.setItem('snabbfilen_vanner', JSON.stringify({ [id]: { ...jag, lista: vanner.map(([vid, nn]) => ({ vid, key: 'nyckel-' + nn, namn: nn, look: { skin: '#c68a5e' }, sedan: '2026-12-01', sett: Date.now() })) } }));
  }, [name, id, color, SAVE, jag, vanner, app]);
  await page.reload();
  await page.waitForFunction(() => !!window.SF?.worldInfo && !!window.SF?.game, null, { timeout: 30000 });
  await page.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
  active.add(page);
  return { name, context, page };
}
async function until(fn, ms = 20000, step = 250) {
  const end = Date.now() + ms;
  for (;;) { let v = false; try { v = await fn(); } catch { v = false; } if (v || Date.now() > end) return v; await sleep(step); }
}
const E = (p, fn, arg) => p.page.evaluate(fn, arg);
const bild = async (p, namn, clip) => { if (SHOTS) await p.page.screenshot({ path: `${SHOTS}/dejt-${namn}.png`, ...(clip ? { clip } : {}) }); };
const stang = (p) => E(p, () => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
const toasts = (p) => E(p, () => window.__toasts.join(' | '));
const rubrik = (p) => E(p, () => (document.querySelector('#modal:not(.hidden) .dlg-head h2')?.textContent || ''));
const knapp = (p, re) => E(p, (s) => { const b = [...document.querySelectorAll('#modal:not(.hidden) button')].find((x) => new RegExp(s).test(x.textContent) && !x.disabled); if (b) b.click(); return !!b; }, re.source);
const dejter = (p) => E(p, () => SF.game.dejter.map((d) => ({ id: d.id, status: d.status, plats: d.plats, namn: d.namn, tid: d.tid })));
const oppnaDejter = async (p) => { await stang(p); await p.page.click('#hud-mobil'); await sleep(300); await E(p, () => document.querySelector('#mobilen [data-app="dejter"]').click()); await sleep(400); };

try {
  // ---------- 1. vänner i världen ----------
  const M = await player('Mira', 'id-mira', '#e04848', { app: true, jag: MIRA, vanner: [[ELLA.vid, 'Ella']] });
  const L = await player('Leo', 'id-leo', '#3a78d8');
  ok(await until(async () => (await E(M, () => SF.playersList().length)) === 1 && (await E(L, () => SF.playersList().length)) === 1, 30000), 'Mira och Leo är i världen');
  await E(M, async () => { const m = await import('/js/core/vannerapp.js'); m.vanFraga(SF, SF.playersList()[0]); });
  ok(await until(async () => /Bli vänner\?/.test(await rubrik(L))), 'Leo får frågan 💛 Bli vänner?');
  await knapp(L, /Ja, vi blir vänner/);
  ok(await until(async () => (await E(M, async () => (await import('/js/net/vanner.js')).vanLista(SF.avatar).some((v) => v.namn === 'Leo')))), 'Mira och Leo är vänner');
  await sleep(1200);
  const leoVid = await E(L, async () => (await import('/js/net/vanner.js')).vanEgen(SF.avatar).vid);

  // ---------- 2. 💕 Bjud på dejt ----------
  await stang(L);
  await M.page.click('#hud-mobil'); await sleep(400);
  ok(await E(M, () => !!document.querySelector('#mobilen [data-app="dejter"] img.pix-ik') && /Dejter/.test(document.querySelector('#mobilen [data-app="dejter"]').textContent)), 'mobilen har appen 💕 Dejter');
  await bild(M, 'mobilen');
  await E(M, () => document.querySelector('#mobilen [data-app="dejter"]').click()); await sleep(400);
  ok(/Dejter/.test(await rubrik(M)) && await E(M, () => /Inga dejter inbokade/.test(document.querySelector('#modal').innerText)), '💕 Dejter: «Inga dejter inbokade»');
  await knapp(M, /Bjud på dejt/); await sleep(300);
  ok(/Bjud på dejt/.test(await rubrik(M)), 'Bjud på dejt öppnas');
  await E(M, () => [...document.querySelectorAll('#modal [data-bvan]')].find((b) => /Leo/.test(b.textContent)).click()); await sleep(200);
  await E(M, () => document.querySelector('#modal [data-bplats="kafe"]').click()); await sleep(200);
  await E(M, () => document.querySelector('#modal [data-bom30]').click()); await sleep(200);
  const sum = await E(M, () => document.querySelector('#modal .dejt-sum')?.textContent || '');
  ok(/Kaféet med Leo i dag kl\. \d\d:\d\d/.test(sum), `sammanfattningen: «${sum}»`);
  await bild(M, 'bjud');
  await knapp(M, /Skicka inbjudan/);
  ok(await until(async () => /Dejt\?/.test(await rubrik(L))), 'Leo får rutan «💕 Dejt?»');
  ok(await E(L, () => /Mira.*vill gå på dejt med dig/.test(document.querySelector('#modal').innerText) && /Kaféet/.test(document.querySelector('#modal').innerText)), '…med Mira och Kaféet');
  await bild(L, 'inbjudan');
  await knapp(L, /Ja, gärna/);
  ok(await until(async () => (await dejter(M))[0]?.status === 'bokad' && (await dejter(L))[0]?.status === 'bokad'), 'dejten är bokad hos båda');
  ok(await until(async () => /Leo sa ja/.test(await toasts(M))), 'Mira får «💕 Leo sa ja!»');
  const dId = (await dejter(M))[0].id;
  ok(!anrop.some((a) => a.path === '/van/rel'), 'båda är inne – inget gick via servern');
  await E(M, async () => (await import('/js/core/notiser.js')).planera());
  const nt = await E(M, () => window.__notiser.filter((n) => n.id >= 7170 && n.id <= 7187));
  ok(nt.some((n) => n.id === 7170 && /Om 15 minuter: dejt med Leo vid ☕ Kaféet/.test(n.body)) && nt.some((n) => n.id === 7171 && /Dags för dejt med Leo/.test(n.body)), `telefonen får påminnelserna 15 min före och vid tiden (${nt.map((n) => n.id).join(',')})`);
  await oppnaDejter(L);
  ok(await E(L, () => /Kommande dejter/.test(document.querySelector('#modal').innerText) && /Kaféet med Leo|Kaféet med Mira/.test(document.querySelector('#modal').innerText) && !!document.querySelector('#modal [data-dvag]')), 'Leo ser dejten under Kommande dejter med 🧭 Visa vägen');
  ok(await E(L, () => document.querySelector('#mobilen [data-badge="dejter"]')?.textContent === '1'), 'siffran 1 på 💕 Dejter (en dejt i dag)');

  // ---------- 3. påminnelserna i spelet ----------
  await stang(M); await stang(L);
  await E(M, () => { const d = SF.game.dejter[0]; d.tid = Date.now() + 14 * 60e3; });
  ok(await until(async () => /Dejt!/.test(await rubrik(M)) && await E(M, () => /Om 14 minuter: dejt med Leo vid ☕ Kaféet/.test(document.querySelector('#modal').innerText))), 'rutan «💕 Om 14 minuter: dejt med Leo vid ☕ Kaféet!»');
  await stang(M);
  await E(M, () => { SF.game.dejter[0].tid = Date.now() - 1000; }); await E(L, () => { SF.game.dejter[0].tid = Date.now() - 1000; });
  ok(await until(async () => /Dags för dejt med Leo/.test(await E(M, () => document.querySelector('#modal:not(.hidden)')?.innerText || ''))), 'rutan «💕 Dags för dejt med Leo vid ☕ Kaféet!»');
  ok(await until(async () => /Dags för dejt med Mira/.test(await E(L, () => document.querySelector('#modal:not(.hidden)')?.innerText || ''))), 'Leo får samma ruta');
  await bild(M, 'pamin');
  await knapp(M, /Visa vägen/);
  ok(await E(M, () => SF.guide?.id === 'kafe'), '🧭 Visa vägen sätter pilen till Kaféet');
  await sleep(1500); await stang(M);
  ok(!(await E(M, () => /Dags för dejt/.test(document.querySelector('#modal:not(.hidden)')?.innerText || ''))), 'rutan visas en gång');
  await stang(L);

  // ---------- 4. träffen vid dörren ----------
  await E(M, () => SF.go('city')); await E(L, () => SF.go('city'));
  ok(await until(async () => (await E(M, () => SF.playersList()[0]?.scene)) === 'city' && (await E(L, () => SF.playersList()[0]?.scene)) === 'city'), 'båda står i staden');
  await sleep(800);
  await E(M, () => SF.scene._debug.teleport(1000, 204));
  ok(await until(async () => /Du är framme! Väntar på Leo/.test(await toasts(M)), 8000), 'Mira vid dörren: «Du är framme! Väntar på Leo …»');
  await E(L, () => SF.scene._debug.teleport(1016, 206));
  ok(await until(async () => (await dejter(M))[0]?.status === 'traffades' && (await dejter(L))[0]?.status === 'traffades', 20000), 'dejten blir «traffades» hos båda');
  ok(await until(async () => /träffades på dejten vid ☕ Kaféet/.test(await toasts(M)) && /träffades på dejten/.test(await toasts(L))), 'båda får lappen «💕 Du och … träffades på dejten»');
  await sleep(700);
  await bild(M, 'hjartan');
  const traffar = anrop.filter((a) => a.path === '/van/rel').length;
  await sleep(2000);
  ok((await E(M, () => (window.__toasts.join('|').match(/träffades på dejten/g) || []).length)) === 1, `träffen räknas en gång (via servern: ${traffar})`);

  // ---------- 5. bli ihop ----------
  await oppnaDejter(M);
  ok(await E(M, () => /Våra dejter/.test(document.querySelector('#modal').innerText) && /Ni sågs/.test(document.querySelector('#modal').innerText)), '«Våra dejter» kommer ihåg dejten: ✅ Ni sågs');
  ok(await E(M, () => !!document.querySelector('#modal [data-dihop]')), '«💕 Fråga om ni ska bli ihop» finns');
  await E(M, () => document.querySelector('#modal [data-dihop]').click());
  ok(await until(async () => /Bli ihop\?/.test(await rubrik(L))), 'Leo får frågan «💕 Bli ihop?»');
  await bild(L, 'ihopfraga');
  await knapp(L, /💕 Ja!/);
  const ihop = await until(async () => (await E(M, () => SF.game.relation?.status)) === 'par' && (await E(L, () => SF.game.relation?.status)) === 'par');
  if (!ihop) console.log('   (läget:', JSON.stringify({ m: await E(M, () => [SF.game.relation, window.__toasts.slice(-4), document.querySelector('#modal:not(.hidden)')?.innerText?.slice(0, 80)]), l: await E(L, () => [SF.game.relation, window.__toasts.slice(-4), document.querySelector('#modal:not(.hidden)')?.innerText?.slice(0, 80)]) }), ')');
  ok(ihop, 'båda är ihop (relation par)');
  ok(await E(M, () => SF.game.relation.vid) === leoVid && await E(L, () => SF.game.relation.namn) === 'Mira', 'rätt partner hos båda');
  ok(await until(async () => /Ni är ihop/.test(await rubrik(M))), 'Mira får «💕 Ni är ihop!»');
  await stang(M); await stang(L);
  ok(await until(async () => JSON.stringify(await E(L, () => SF.playersList()[0]?.rl)) === '{"n":"Leo","s":"par"}' && JSON.stringify(await E(M, () => SF.playersList()[0]?.rl)) === '{"n":"Mira","s":"par"}'), 'världen visar paret (rl) åt båda hållen');
  // namnskylten: världen ger Leo rl (ovan), och relMark ritar hjärtat (räknas på en egen duk – stadens duk är ljustonad)
  const rott = await E(M, async () => {
    const { relMark } = await import('/js/scenes/walkable.js');
    const c = document.createElement('canvas'); c.width = c.height = 12; const g = c.getContext('2d');
    relMark(g, 2.4, 1.6, { rl: { n: 'Leo', s: 'par' } });
    const d = g.getImageData(0, 0, 12, 12).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] === 0xe0 && d[i + 1] === 0x40 && d[i + 2] === 0x5a) n++;
    return n;
  });
  ok(rott >= 12, `namnskylten har pixelhjärtat (${rott} skarpa hjärtpunkter)`);
  await sleep(7000);   // (de stigande hjärtana har flugit bort)
  await bild(M, 'namnskylt');
  await E(M, async () => { const m = await import('/js/core/vannerapp.js'); const p = SF.playersList()[0]; m.openSpelarkort(SF, { id: p.id, av: p.av }); });
  ok(await until(async () => /Ni är ihop!/.test(await E(M, () => document.querySelector('#modal [data-kort-rel]')?.textContent || ''))), 'spelarkortet: «💕 Ni är ihop!»');
  await bild(M, 'spelarkort');
  await stang(M);
  await M.page.click('#hud-mobil'); await sleep(300); await E(M, () => document.querySelector('#mobilen [data-app="vanner"]').click()); await sleep(500);
  ok(await E(M, () => /^💕 Leo/.test(document.querySelector('#modal .plist .prow .nm')?.textContent || '')), '💛 Vänner: Leo överst med 💕');
  await stang(M);
  await E(M, () => document.getElementById('hud-friends').click()); await sleep(400);
  ok(await E(M, () => /💕 Leo/.test(document.querySelector('#modal .plist .prow .nm')?.textContent || '')), '👥 Kompisar: Leo med 💕');
  await stang(M);
  await oppnaDejter(M);
  ok(await E(M, () => /Ihop med Leo sedan i dag/.test(document.querySelector('#modal .dejt-kort')?.textContent || '') && /Gifta oss/.test(document.querySelector('#modal .dlg-foot').textContent)), '💕 Dejter: «💕 Ihop med Leo sedan i dag» och 💒 Gifta oss');
  await bild(M, 'app-ihop');
  await stang(M);

  // ---------- 6. årsdagen och att göra slut ----------
  await E(M, () => { const r = SF.game.relation; r.sedan = Date.now() - 7 * 864e5 - 60e3; r.firat = {}; });
  ok(await until(async () => /Grattis/.test(await rubrik(M)) && await E(M, () => /En vecka sedan ni blev ihop, du och Leo/.test(document.querySelector('#modal').innerText)), 70000), 'årsdagen: «💕 En vecka sedan ni blev ihop, du och Leo!»');
  await bild(M, 'arsdag');
  await stang(M);
  await oppnaDejter(M);
  ok(await E(M, () => /Ihop med Leo i 1 vecka|Ihop med Leo i 7 dagar/.test(document.querySelector('#modal .dejt-kort')?.textContent || '')), `hur länge: «${await E(M, () => document.querySelector('#modal .dejt-kort')?.textContent || '')}»`);
  await knapp(M, /Göra slut/); await sleep(300);
  ok(/Göra slut\?/.test(await rubrik(M)), 'göra slut frågar först');
  await knapp(M, /Ja, gör slut/);
  ok(await until(async () => (await E(M, () => SF.game.relation)) === null && (await E(L, () => SF.game.relation)) === null), '💔 slut hos båda');
  ok(await until(async () => /Mira har gjort slut/.test(await toasts(L))), 'Leo får «💔 Mira har gjort slut.»');
  ok(await until(async () => (await E(L, () => SF.playersList()[0]?.rl)) === null), 'världen slutar visa paret');
  await stang(M); await stang(L);
  await L.context.close(); active.delete(L.page);

  // ---------- 7. Ella är inte inne: brevlådan ----------
  const El = await player('Ella', 'id-ella', '#52b464', { world: WORLD + 'x', jag: ELLA, vanner: [[MIRA.vid, 'Mira']] });
  await until(() => listor[ELLA.vid]?.includes(MIRA.vid) && listor[MIRA.vid]?.includes(ELLA.vid), 15000);
  ok(listor[ELLA.vid]?.includes(MIRA.vid) && listor[MIRA.vid]?.includes(ELLA.vid), 'servern har Miras och Ellas vänlistor');
  const svar = await E(M, async () => { const m = await import('/js/net/relnat.js'); const id = (await import('/js/core/relation.js')).dejtId(); const tid = Date.now() + 2 * 3600e3;
    (await import('/js/core/relation.js')).laggTillDejt(SF.game, { id, vid: '3c3c3c3c3c3c3c3c', namn: 'Ella', plats: 'bio', tid, status: 'fragad', skapad: Date.now(), av: 'jag' });
    return { r: await m.relSkicka('3c3c3c3c3c3c3c3c', { t: 'dejt', id, plats: 'bio', tid }), id }; });
  ok(svar.r?.ok && svar.r.via === 'post' && (ladan[ELLA.vid] || []).length === 1, `Ella är inte inne – inbjudan går till brevlådan (${JSON.stringify(svar.r)})`);
  await E(El, async () => (await import('/js/net/relnat.js')).relHamta());
  ok(await until(async () => /Dejt\?/.test(await rubrik(El))), 'Ella hämtar brevlådan och får «💕 Dejt?» (🎬 Bio Pixel)');
  ok(!(ladan[ELLA.vid] || []).length, 'brevlådan är kvitterad');
  await knapp(El, /Ja, gärna/);
  ok(await until(() => (ladan[MIRA.vid] || []).some((x) => x.m.t === 'dejtsvar' && x.m.svar === 'ja')), 'Ellas ja går via brevlådan (Mira är i en annan värld)');
  await E(M, async () => (await import('/js/net/relnat.js')).relHamta());
  ok(await until(async () => (await dejter(M)).find((d) => d.id === svar.id)?.status === 'bokad'), 'Mira hämtar svaret – dejten med Ella är bokad');
  // samma meddelande två gånger gör ingenting
  const fore = JSON.stringify(await dejter(El));
  const dubbel = await E(El, async (id) => { const m = await import('/js/net/relnat.js'); return [m.relTaEmot('1a1a1a1a1a1a1a1a', 'Mira', { t: 'dejt', mid: 'dubbel0001', id, plats: 'bio', tid: Date.now() + 3600e3 }), m.relTaEmot('1a1a1a1a1a1a1a1a', 'Mira', { t: 'avboka', mid: 'dubbel0002', id: 'finnsinte01' })]; }, svar.id);
  ok(dubbel.every((x) => x === false) && JSON.stringify(await dejter(El)) === fore, 'samma inbjudan igen och en avbokning av en okänd dejt ändrar ingenting');
  await stang(El);
  await oppnaDejter(El);
  await bild(El, 'app-ella');
  await El.context.close();
} catch (e) {
  ok(false, 'kraschade: ' + String(e.stack || e.message || e).split('\n').slice(0, 3).join(' | '));
} finally {
  clearInterval(activity);
  await browser.close();
  server.close();
}
ok(!errors.length, `inga fel i sidan${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
console.log(fails ? `\n✗ ${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
