// 🔔 NOTISER SOM DRAR IN SPELARNA (v0.189, Carl 2026-12-09) – mot en låtsasserver (?kbkpush=…) och en låtsad app:
//   • 📣 utskick: har man sagt ja till notiser anmäls telefonens pushkod till /alla/registrera med språket (inget namn);
//     slår man av notiserna tas telefonen bort; har man inte sagt ja skickas ingenting
//   • 💛 "vi saknar dig": två notiser läggs i telefonen, tre och sju dagar fram kl. 16
//   • 💛 välkommen tillbaka: borta i fyra dagar → en mellanlåda i 🎁 Presenter, borta i nio dagar → en stor låda,
//     hemma i går → ingen
//   • 💛 ett tryck på notisen "din vän har hoppat in": rutan med vännens namn, och "Åk hem till" tar en hem till vännen
// Kör: node tools/dragkraft-test.mjs   (servern på 8788, eller SMOKE_PORT / PORT)
import { createRequire } from 'module';
import { ledigPort } from './ledig-port.mjs';
import http from 'node:http';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');

const PORT = process.env.SMOKE_PORT || process.env.PORT || 8788, MOCK = await ledigPort();
const WORLD = 'dk' + Date.now().toString(36);
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const anrop = [];
const server = http.createServer((req, res) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
  let body = ''; req.on('data', (c) => (body += c)); req.on('end', () => {
    anrop.push({ path: req.url, data: JSON.parse(body || '{}') });
    res.writeHead(200, { 'content-type': 'application/json', ...cors }); res.end(JSON.stringify({ ok: true, presenter: [], sms: [], inbjudningar: [], fragor: [] }));
  });
}).listen(MOCK);
const browser = await chromium.launch();
const errs = [];
const TOKEN = 'cd'.repeat(32);
const V = { Mira: { vid: '1a'.repeat(8), hemlig: 'a1'.repeat(16) }, Leo: { vid: '2b'.repeat(8), hemlig: 'b2'.repeat(16) } };
const dagFore = (n) => { const d = new Date(); d.setHours(d.getHours() - 6); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const active = new Set();
const pigg = setInterval(() => { for (const p of active) p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }))).catch(() => {}); }, 1500);

async function spel({ namn = 'Pixelmira', app = false, notiser = 'pa', senast = null, van = null, lang = '' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 760 } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errs.push(`[${namn}] ${e.message}`));
  if (app) await p.addInitScript((TOKEN) => {   // låtsas-appen: notiser i telefonen + pushmodulen
    let reg = null;
    window.__lagda = [];
    window.Capacitor = { isNativePlatform: () => true, Plugins: {
      LocalNotifications: {
        checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }),
        getPending: async () => ({ notifications: window.__lagda.map((n) => ({ id: n.id })) }),
        cancel: async ({ notifications }) => { const ids = new Set(notifications.map((n) => +n.id)); window.__lagda = window.__lagda.filter((n) => !ids.has(+n.id)); },
        schedule: async ({ notifications }) => { window.__lagda.push(...notifications.map((n) => ({ id: n.id, title: n.title, body: n.body, at: n.schedule?.at ? +new Date(n.schedule.at) : null }))); },
      },
      PushNotifications: {
        checkPermissions: async () => ({ receive: 'granted' }), requestPermissions: async () => ({ receive: 'granted' }),
        addListener: async (ev, cb) => { if (ev === 'registration') (window.__reg ||= []).push(cb); return { remove() {} }; },
        register: async () => { setTimeout(() => (window.__reg || []).forEach((cb) => cb({ value: TOKEN })), 50); },
      },
    } };
  }, TOKEN);
  await p.goto(`http://localhost:${PORT}/index.html?nomenu&kbkpush=http://127.0.0.1:${MOCK}&world=${WORLD}&nettest=1${lang ? `&lang=${lang}` : ''}`);
  await p.evaluate(([namn, notiser, senast, van, V]) => {
    const id = 'id-' + namn.toLowerCase();
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
    localStorage.setItem('snabbfilen_notiser_tyst', '1'); localStorage.setItem('snabbfilen_notiser_fragad', new Date().toISOString().slice(0, 10));
    if (notiser) localStorage.setItem('snabbfilen_notiser', notiser);
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id, name: namn, look: { skin: '#e0a97f' }, color: '#ffd23f' }));
    localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 5, min: 13 * 60, money: 900, hunger: 70, energy: 80, home: 'husvagn', fridge: {}, jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' }, ...(senast ? { presenter: { dag: '', antal: 0, ko: [], rad: { dagar: 2, senast } } } : {}) }));
    if (van) localStorage.setItem('snabbfilen_vanner', JSON.stringify({ [id]: { ...V[van.jag], lista: [{ vid: V[van.med].vid, key: 'nyckel-' + van.med, namn: van.med, look: { skin: '#c68a5e' }, sedan: '2026-11-20', sett: Date.now() }] } }));
  }, [namn, notiser, senast, van, V]);
  await p.reload();
  await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 30000 });
  active.add(p);
  return { ctx, p };
}
const vanta = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await fn()) return true; } catch { /* strax */ } await sleep(250); } return false; };
const stang = async (s) => { active.delete(s.p); await s.ctx.close(); };

try {
  // ---------- 📣 utskick + 💛 vi saknar dig ----------
  let s = await spel({ app: true });
  ok(await vanta(() => anrop.some((a) => a.path === '/alla/registrera')), 'appen med notiserna på: telefonen anmäls till utskicken (/alla/registrera)');
  const reg = anrop.find((a) => a.path === '/alla/registrera')?.data || {};
  ok(reg.token === TOKEN && reg.lang === 'sv' && Object.keys(reg).sort().join() === 'lang,token', `…med bara pushkod och språk – inget namn (${Object.keys(reg).join(', ')})`);
  ok(await s.p.evaluate((T) => JSON.parse(localStorage.getItem('snabbfilen_alla_push') || '{}').token === T, TOKEN), 'anmälan sparas i telefonen');
  const fore = anrop.filter((a) => a.path === '/alla/registrera').length;
  await s.p.evaluate(async () => { const m = await import('/js/net/kbkpush.js'); await m.allaPushRegistrera(); });
  await sleep(800);
  ok(anrop.filter((a) => a.path === '/alla/registrera').length === fore, 'samma pushkod och språk igen → ingen ny anmälan');
  const lagda = await s.p.evaluate(async () => { const m = await import('/js/core/notiser.js'); await m.planera(); return window.__lagda; });
  const s3 = lagda.find((n) => n.id === 7160), s7 = lagda.find((n) => n.id === 7161);
  const dagarFram = (n) => (n?.at ? Math.round((new Date(n.at).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5) : -1);
  ok(!!s3 && !!s7 && /saknar dig/.test(s3.body) && /STOR/.test(s7.body), `"vi saknar dig" ligger i telefonen (${s3?.body?.slice(0, 40)} … / ${s7?.body?.slice(0, 40)} …)`);
  ok([3, -1].includes(dagarFram(s3)) || dagarFram(s3) === 3, `första notisen om tre dagar (${dagarFram(s3)})`);
  ok(dagarFram(s7) === 7 && new Date(s7.at).getHours() === 16, `andra notisen om sju dagar kl. 16 (${dagarFram(s7)} dagar, kl. ${new Date(s7?.at || 0).getHours()})`);
  ok(lagda.filter((n) => n.id === 7160).length === 1, 'notiserna läggs om utan dubbletter');
  await s.p.evaluate(async () => { const m = await import('/js/core/notiser.js'); await m.slaAv(); });
  ok(await vanta(() => anrop.some((a) => a.path === '/alla/avregistrera' && a.data.token === TOKEN)), 'notiserna slås av → telefonen tas bort från utskicken');
  ok(await s.p.evaluate(() => !localStorage.getItem('snabbfilen_alla_push') && !window.__lagda.some((n) => n.id === 7160)), '…och inga "vi saknar dig"-notiser ligger kvar');
  await stang(s);

  anrop.length = 0;
  s = await spel({ app: true, notiser: 'av' });
  await sleep(6500);
  ok(!anrop.some((a) => a.path === '/alla/registrera'), 'sagt nej till notiser → ingen anmälan');
  await stang(s);
  s = await spel({ app: false });
  await sleep(6500);
  ok(!anrop.some((a) => a.path === '/alla/registrera'), 'webben → ingen anmälan');
  await stang(s);

  // ---------- 💛 välkommen tillbaka ----------
  const ko = async (x) => { await vanta(() => x.p.evaluate(() => !!window.SF.game.presenter?.dag), 9000); return x.p.evaluate(() => window.SF.game.presenter.ko); };
  s = await spel({ senast: dagFore(4) });
  let k = await ko(s);
  const a4 = k.find((x) => x.typ === 'ater');
  ok(!!a4 && a4.dagar === 4 && !a4.stor, `borta i fyra dagar → en välkommen tillbaka-present (${JSON.stringify(a4)})`);
  const g4 = await s.p.evaluate(async () => { const m = await import('/js/core/presenter.js'); const x = window.SF.game.presenter.ko.find((q) => q.typ === 'ater'); return m.rulla(window.SF.game, 'ater', x).map((g) => g.slag); });
  ok(g4.length === 2 && g4[0] === 'pengar', `mellanlådan: pengar och ett plagg (${g4.join(', ')})`);
  await s.p.evaluate(async () => { const m = await import('/js/core/presenter.js'); m.openPresenter(window.SF); });
  ok(await vanta(() => s.p.evaluate(() => /Välkommen tillbaka/.test(document.getElementById('modal').textContent || ''))), '🎁 Presenter visar "💛 Välkommen tillbaka!"');
  ok(await s.p.evaluate(() => window.SF.game.presenter.rad.dagar === 1), 'dagar i rad börjar om på 1');
  await stang(s);
  s = await spel({ senast: dagFore(9) });
  k = await ko(s);
  ok(k.some((x) => x.typ === 'ater' && x.stor && x.dagar === 9), `borta i nio dagar → en STOR låda (${JSON.stringify(k.find((x) => x.typ === 'ater'))})`);
  const g9 = await s.p.evaluate(async () => { const m = await import('/js/core/presenter.js'); const x = window.SF.game.presenter.ko.find((q) => q.typ === 'ater'); return m.rulla(window.SF.game, 'ater', x).map((g) => g.slag); });
  ok(g9.length >= 3 && g9.includes('kortpaket'), `stora lådan: minst tre saker och ett kortpaket (${g9.join(', ')})`);
  await stang(s);
  s = await spel({ senast: dagFore(1) });
  k = await ko(s);
  ok(!k.some((x) => x.typ === 'ater') && (await s.p.evaluate(() => window.SF.game.presenter.rad.dagar)) === 3, 'hemma i går → ingen välkommen tillbaka-present, och sviten fortsätter (3 dagar)');
  await stang(s);
  s = await spel({});
  k = await ko(s);
  ok(!k.some((x) => x.typ === 'ater'), 'ny spelare → ingen välkommen tillbaka-present');
  await stang(s);

  // ---------- 💛 ett tryck på notisen "din vän har hoppat in" ----------
  const M = await spel({ namn: 'Mira', van: { jag: 'Mira', med: 'Leo' } }), L = await spel({ namn: 'Leo', van: { jag: 'Leo', med: 'Mira' } });
  await L.p.evaluate(async (vid) => { const m = await import('/js/net/vanpush.js'); m.vanNotisTryck(window.SF, vid, 'Mira'); }, V.Mira.vid);
  ok(await vanta(() => L.p.evaluate(() => { const m = document.getElementById('modal'); return !m.classList.contains('hidden') && /Din vän är här/.test(m.textContent) && /Mira/.test(m.textContent); }), 50000), 'Leo trycker på notisen → rutan "💛 Din vän är här!" med Miras namn när hon syns i världen');
  const knappar = await L.p.evaluate(() => [...document.querySelectorAll('#modal .dlg-foot .btn')].map((b) => b.textContent.trim()));
  ok(knappar.some((t) => /Åk hem till/.test(t)) && knappar.some((t) => /Inte nu/.test(t)), `rutan har valen (${knappar.join(' · ')})`);
  await L.p.evaluate(() => [...document.querySelectorAll('#modal .dlg-foot .btn')].find((b) => /Åk hem till/.test(b.textContent)).click());
  ok(await vanta(() => L.p.evaluate(() => window.SF.sceneName === 'visit' && window.SF.visitTarget?.name === 'Mira'), 10000), '"🚗 Åk hem till" tar Leo hem till Mira');
  await M.p.evaluate(async () => { const m = await import('/js/net/vanpush.js'); m.vanNotisTryck(window.SF, 'ff'.repeat(8), 'Okänd'); });
  await sleep(2500);
  ok(await M.p.evaluate(() => document.getElementById('modal').classList.contains('hidden')), 'ett vän-id som inte finns i vänlistan → ingen ruta');
  await stang(M); await stang(L);

  ok(!errs.length, `inga fel${errs.length ? ' – ' + [...new Set(errs)].slice(0, 3).join(' | ') : ''}`);
} catch (e) { ok(false, String(e.stack || e).slice(0, 500)); }
clearInterval(pigg);
await browser.close(); server.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
