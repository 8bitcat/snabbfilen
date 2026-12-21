// 💒 BRÖLLOPET I SÖDERKYRKAN (js/net/brollop.js + js/scenes/kyrka.js + js/kyrka/kyrka-art.js) – Carl 2026-12-21:
// «Sen kan man gifta sig i kyrkorna … båda två måste spela samtidigt … prästen läser era vows … you may kiss … ett
// smack och ett stort hjärta och alla i publiken emotar … sen går man ut och då står alla utanför och det kommer massa
// konfetti … Trycker de ja hamnar de i publiken i kyrkan, man ser deras namnskylt».
// Över riktiga PeerJS-molnet i en egen värld. Mira och Leo är ihop (g.relation i sparfilen), Ella är gäst.
//   0. Den tysta kyrkan: Ella går in genom porten i staden – prästen, orgeln, ingen vigsel.
//   1. Mira friar (brollopStarta) → Leo får frågan → Ja → båda hamnar i kyrkan vid porten, Ella får inbjudan.
//   2. Ella trycker Ja → sitter i en bänk (världen: sitter, uppåt), Mira och Leo ser hennes namnskylt.
//   3. Mira trycker «Börja vigseln» → paret går fram (ingen exakt ruta) → löftena → kyssen (SMACK, hjärtat, publiken)
//      → ut → kyrktrappan med konfetti → «Grattis, ni är gifta!» → båda har status 'gift' i sparfilen, alla i staden.
//   4. Utan partner inne: en vänlig lapp i stället.
//   node tools/brollop-test.mjs          (servern på 8788; annan port: SMOKE_PORT=8812; SHOTS=<mapp> sparar bilder)
import { createRequire } from 'module';
import { ledigPort } from './ledig-port.mjs';
import http from 'node:http';
import fs from 'node:fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || process.env.PORT || '8788', MOCK = await ledigPort();
const WORLD = 'br' + Date.now().toString(36);
const FART = 3;
const URL = `http://localhost:${PORT}/index.html?nomenu&world=${WORLD}&nettest=1&brfart=${FART}&kbkpush=http://127.0.0.1:${MOCK}`;
const SHOTS = process.env.SHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = http.createServer((req, res) => {
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST, OPTIONS' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
  let body = ''; req.on('data', (c) => (body += c)); req.on('end', () => { res.writeHead(200, { 'content-type': 'application/json', ...cors }); res.end(JSON.stringify({ ok: true, sms: [], presenter: [], inbjudningar: [], rel: [] })); });
}).listen(MOCK);
const browser = await chromium.launch();
const errors = [];
const active = new Set();
const activity = setInterval(() => { for (const p of active) p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }))).catch(() => {}); }, 1500);
const V = { Mira: '1a'.repeat(8), Leo: '2b'.repeat(8), Ella: '3c'.repeat(8) };
const SAVE = { v: 1, day: 3, min: 600, money: 3000, hunger: 80, energy: 80, home: 'husvagn', fridge: {}, jobs: {}, earned: 0, mal: { id: 'rik', niva: 'latt' } };
const LOOKS = {
  Mira: { skin: '#eabf98', shirt: '#f4f1ea', hair: '#a5692f', style: 'long', bottom: 'skirt', pants: '#f4f1ea', top: 'sweater' },
  Leo: { skin: '#c68a5c', shirt: '#2f3440', hair: '#1d1714', style: 'short', top: 'jacket', bottom: 'pants', pants: '#2b2b30' },
  Ella: { skin: '#f6d7bf', shirt: '#8e5bd1', hair: '#d9a95c', style: 'ponytail' },
};
async function player(name, color, partner) {
  const context = await browser.newContext({ viewport: { width: 1100, height: 640 } });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(`[${name}] ${String(e.stack || e.message).split('\n').slice(0, 4).join(' | ')}`));
  page.on('console', (m) => m.type() === 'error' && !/peer|webrtc|ice|Could not connect|Failed to load|ERR_/i.test(m.text()) && errors.push(`[${name}] ${m.text()}`));
  await page.addInitScript(() => { window.__toasts = []; new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.classList?.contains('toast')) window.__toasts.push(n.textContent); }).observe(document, { childList: true, subtree: true }); });
  await page.goto(URL);
  await page.evaluate(([n, c, s, V, partner, LOOKS]) => {
    const id = 'av-' + n.toLowerCase();
    localStorage.clear(); localStorage.setItem('snabbfilen_tips_hus', '1'); localStorage.setItem('snabbfilen_startguide_erbjuden', '1');
    localStorage.setItem('snabbfilen_avatar', JSON.stringify({ id, name: n, look: LOOKS[n], color: c }));
    const andra = Object.keys(V).filter((x) => x !== n);
    localStorage.setItem('snabbfilen_vanner', JSON.stringify({ [id]: { vid: V[n], hemlig: V[n] + V[n], lista: andra.map((x) => ({ vid: V[x], key: 'nyckel-' + x, namn: x, look: LOOKS[x], sedan: '2026-11-20', sett: Date.now() })) } }));
    const save = { ...s };
    if (partner) save.relation = { vid: V[partner], namn: partner, look: LOOKS[partner], status: 'par', sedan: Date.now() - 40 * 864e5, firat: {} };
    localStorage.setItem('snabbfilen_save1', JSON.stringify(save));
  }, [name, color, SAVE, V, partner, LOOKS]);
  await page.reload();
  await page.waitForFunction(() => !!window.SF?.worldInfo && !!window.SF?.game, null, { timeout: 15000 });
  await page.evaluate(() => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });
  active.add(page);
  return { name, context, page };
}
async function until(fn, ms = 20000, step = 200) {
  const end = Date.now() + ms;
  for (;;) { let v = false; try { v = await fn(); } catch { v = false; } if (v || Date.now() > end) return v; await sleep(step); }
}
const E = (p, fn, arg) => p.page.evaluate(fn, arg);
const bild = async (p, namn) => { if (SHOTS) await p.page.screenshot({ path: `${SHOTS}/brollop-${namn}.png` }); };
const toasts = (p) => E(p, () => window.__toasts.join(' | '));
const modal = (p) => E(p, () => (document.getElementById('modal').classList.contains('hidden') ? '' : document.getElementById('modal').innerText || ''));
const tryck = (p, re) => E(p, (src) => { const b = [...document.querySelectorAll('#modal:not(.hidden) button')].find((x) => new RegExp(src).test(x.textContent)); if (b) b.click(); return !!b; }, re.source);
const lage = (p) => E(p, () => (window.SF.sceneName === 'kyrka' && window.SF.scene?._debug?.lage ? window.SF.scene._debug.lage() : null));
const fasAr = (p, f) => until(async () => (await lage(p))?.fas === f, 60000, 100);
const stang = (p) => E(p, () => { const m = document.querySelector('#modal'); m.classList.add('hidden'); m.innerHTML = ''; });

try {
  const M = await player('Mira', '#e04848', 'Leo');
  const L = await player('Leo', '#3a78d8', 'Mira');
  const G = await player('Ella', '#8e5bd1', null);
  ok(await until(async () => (await E(M, () => SF.playersList().length)) === 2 && (await E(L, () => SF.playersList().length)) === 2 && (await E(G, () => SF.playersList().length)) === 2, 40000), 'Mira, Leo och Ella är i världen');
  for (const p of [M, L, G]) await E(p, () => SF.go('city'));
  ok(await E(M, () => SF.game.relation?.status === 'par' && SF.game.relation.namn === 'Leo'), 'Mira är ihop med Leo (sparfilen)');

  // ---------- 0. den tysta kyrkan ----------
  ok(await E(G, () => SF.hasScene('kyrka')), 'scenen kyrka finns (dörren i staden leder in)');
  ok(await E(G, async () => { const m = await import('/js/city/map.js'); return m.BUILDINGS_S.find((b) => b.id === 'kyrka')?.enter === 'kyrka' && m.ENTER_RE.test('kyrka'); }), 'Söderkyrkans dörr: enter = kyrka');
  await E(G, () => SF.go('kyrka'));
  ok(await until(async () => (await lage(G))?.vigsel === false), 'Ella går in i den tysta kyrkan (ingen vigsel)');
  await sleep(1500);
  await bild(G, '0-tyst-kyrka');
  ok((await E(G, () => SF.scene._debug.spots())).join() === 'prast,orgel,ljus,ut', 'platserna: prästen, orgeln, ljusen, ut');
  await E(G, () => SF.scene._debug.act('prast'));
  ok(await until(() => E(G, () => /Söderkyrkan|gifta|Orgeln/.test(SF.scene._debug.prat() || ''))), 'prästen hälsar');
  await E(G, () => SF.scene._debug.teleport(192, 150)); await sleep(700);
  await bild(G, '0b-tyst-koret');
  await E(G, () => SF.go('city'));

  // ---------- 1. frieriet ----------
  ok(await E(M, async () => { const m = await import('/js/net/brollop.js'); return m.brollopKan(SF).ok; }), 'Mira kan gifta sig: ihop och Leo är inne');
  ok(await E(G, async () => { const m = await import('/js/net/brollop.js'); const k = m.brollopKan(SF); return !k.ok && /ihop/.test(k.varfor); }), 'Ella kan inte (inte ihop med någon) – vänlig text');
  ok(await E(M, () => SF.brollopStarta()), 'Mira friar (brollopStarta)');
  ok(/friat till Leo/.test(await toasts(M)), 'Mira: "Du har friat till Leo!"');
  ok(await until(async () => /Mira vill gifta sig med dig i Söderkyrkan nu/.test(await modal(L))), 'Leo får frågan: "Mira vill gifta sig med dig i Söderkyrkan nu – ja?"');
  await bild(L, '1-frieriet');
  await tryck(L, /Ja!/);
  ok(await until(async () => (await lage(M))?.fas === 'samling' && (await lage(L))?.fas === 'samling'), 'båda är i kyrkan, fasen samling');
  const lm = await lage(M), ll = await lage(L);
  ok(lm.roll === 'par' && lm.idx === 0 && ll.roll === 'par' && ll.idx === 1, 'Mira är värd (plats 0), Leo plats 1');
  const pm = await E(M, () => SF.scene._debug.pos());
  ok(pm.y > 250, `paret börjar vid porten (y ${Math.round(pm.y)})`);
  ok(await until(async () => /^away:kyrka\.[a-z0-9]+$/.test(await E(L, () => SF.playersList().find((p) => p.av?.name === 'Mira')?.scene || ''))), 'världens scen-nyckel är bröllopets (away:kyrka.<bid>)');

  // ---------- 2. gästen ----------
  ok(await until(async () => /Mira och Leo gifter sig i Söderkyrkan! Vill du komma på bröllopet\?/.test(await modal(G))), 'Ella får inbjudan: "Mira och Leo gifter sig i Söderkyrkan! Vill du komma på bröllopet?"');
  await bild(G, '2-inbjudan');
  await tryck(G, /Ja, jag kommer/);
  ok(await until(async () => (await lage(G))?.roll === 'gast'), 'Ella är i kyrkan som gäst');
  const lg = await lage(G);
  ok(lg.nr === 0 && lg.sitter === 'up', `Ella sitter i bänken (plats ${lg.nr}, vänd mot altaret)`);
  ok(await until(async () => { const f = (await lage(M)).folk.find((q) => q.namn === 'Ella'); return f && f.sit === 'up' && f.y > 140 && f.y < 250; }), 'Mira ser Ella sitta i bänken (namnskylten ritas vid hennes plats)');
  ok(await until(async () => (await lage(L)).folk.some((q) => q.namn === 'Ella') && (await lage(L)).folk.some((q) => q.namn === 'Mira')), 'Leo ser både Mira och Ella');
  ok((await lage(M)).npc >= 10, 'påhittade gäster fyller bänkarna');
  await sleep(600);
  await bild(M, '3-samling-varden');
  await bild(G, '3b-samling-gasten');
  ok(!!(await E(M, () => SF.scene._debug.knapp())) && !(await E(L, () => SF.scene._debug.knapp())), 'bara värden har knappen BÖRJA VIGSELN');

  // ---------- 3. vigseln ----------
  const kn = await E(M, () => SF.scene._debug.knapp());
  await E(M, (k) => SF.scene.down(k.x + 10, k.y + 5), kn);
  ok(await fasAr(L, 'fram') && await fasAr(G, 'fram'), 'värden trycker BÖRJA VIGSELN → fasen fram hos alla');
  // paret går fram själva – olika ställen, ingen exakt ruta
  await E(M, () => SF.scene._debug.gaTill(160, 142)); await E(L, () => SF.scene._debug.gaTill(214, 148));
  await sleep(1400);
  await bild(G, '4-fram-gasten-ser');
  ok(await fasAr(M, 'loften') && await fasAr(L, 'loften') && await fasAr(G, 'loften'), 'båda framme nära altaret → löftena');
  ok(await until(async () => { const p = (await lage(G)).par; return p && Math.abs(p[0].x - 179) < 1 && Math.abs(p[1].x - 205) < 1 && Math.abs(p[0].y - 136) < 1; }, 8000), 'figurerna har ställt sig rätt framför prästen');
  ok(await until(() => E(G, () => /viga MIRA och LEO|viga Mira och Leo/i.test(SF.scene._debug.prat() || '')), 8000), 'prästen: "… för att viga Mira och Leo"');
  await bild(M, '5-loften');
  ok(await until(() => E(L, () => /Mira, lovar du att älska Leo/.test(SF.scene._debug.prat() || '')), 12000), 'prästen läser löftet till Mira');
  await sleep(2200);
  await bild(L, '5b-ja');
  ok(await until(() => E(L, () => /Leo, lovar du att älska Mira/.test(SF.scene._debug.prat() || '')), 12000), '… och till Leo');
  ok(await until(() => E(M, () => /förklarar jag er nu för gifta/.test(SF.scene._debug.prat() || '')), 12000), '"Då förklarar jag er nu för gifta!"');
  ok(await fasAr(M, 'kyss') && await fasAr(G, 'kyss'), 'fasen kyss');
  ok(await until(() => E(M, () => /Du får nu kyssa Leo!/.test(SF.scene._debug.prat() || '')), 5000), 'prästen: "Du får nu kyssa Leo!"');
  ok(await until(async () => { const l = await lage(G); return l.fas === 'kyss' && l.tid > 4.6 && l.hjartan > 0 && l.par[0].kyss && Math.abs(l.par[0].x - l.par[1].x) < 12; }, 15000, 60), 'kyssen: figurerna lutar sig mot varandra, hjärtan stiger');
  await bild(M, '6-kyssen');
  await sleep(500);
  await bild(G, '6b-kyssen-gasten');
  await sleep(700);
  await bild(L, '6c-publiken');
  ok(await fasAr(M, 'ut'), 'fasen ut: paret går ut längs mittgången');
  await sleep(900);
  await bild(G, '7-ut');
  ok(await fasAr(M, 'konfetti') && await fasAr(L, 'konfetti') && await fasAr(G, 'konfetti'), 'fasen konfetti');
  ok(await until(async () => { const l = await lage(G); return l.bild === 'ute' && l.konfetti > 30; }, 8000, 100), 'kyrktrappan: konfettin yr');
  ok(await until(async () => (await lage(M)).folk.some((q) => q.namn === 'Ella' && q.y > 700), 6000), 'Ella står utanför med de andra gästerna');
  await sleep(1300);
  await bild(M, '8-konfetti');
  await sleep(700);
  await bild(G, '8b-konfetti-gasten');
  ok(await fasAr(M, 'slut') && await fasAr(L, 'slut'), 'fasen slut');
  await sleep(500);
  await bild(L, '9-grattis');
  ok(await until(async () => /Grattis, ni är gifta!/.test(await toasts(M)) && /Grattis, ni är gifta!/.test(await toasts(L))), 'båda: "💍 Grattis, ni är gifta!"');
  ok(await until(async () => /Mira och Leo är gifta! Grattis!/.test(await toasts(G))), 'Ella: "Mira och Leo är gifta! Grattis!"');
  for (const p of [M, L]) {
    const r = await E(p, () => ({ mem: SF.game.relation, disk: JSON.parse(localStorage.getItem('snabbfilen_save1')).relation }));
    ok(r.mem?.status === 'gift' && r.disk?.status === 'gift' && r.disk.kyrka === 'soderkyrkan' && r.disk.giftSedan > Date.now() - 60000, `${p.name}: status gift, sparat (kyrka soderkyrkan)`);
  }
  ok(!(await E(G, () => SF.game.relation)), 'Ella är inte gift med någon');
  ok(await until(async () => (await E(M, () => SF.sceneName)) === 'city' && (await E(L, () => SF.sceneName)) === 'city' && (await E(G, () => SF.sceneName)) === 'city', 20000), 'alla är tillbaka i staden');
  const pos = await E(M, () => SF.scene._debug.pos());
  ok(Math.abs(pos.x - 934) < 30, `Mira står vid kyrkporten (x ${Math.round(pos.x)})`);
  ok(await E(M, () => !SF.brollop), 'bröllopet är avslutat (A.brollop tomt)');

  // ---------- 4. redan gift / partnern inte inne ----------
  await E(M, () => SF.brollopStarta());
  ok(/redan gifta/.test(await toasts(M)), 'gifta kan inte gifta sig igen: "Du och Leo är redan gifta!"');
  await E(M, () => { SF.game.relation.status = 'par'; });
  active.delete(L.page); await L.context.close();
  ok(await until(async () => (await E(M, () => SF.playersList().length)) === 1, 30000), 'Leo lämnar världen');
  await E(M, () => SF.brollopStarta());
  ok(await until(async () => /Leo är inte inne just nu/.test(await toasts(M))), 'utan partnern inne: "Leo är inte inne just nu – ni måste spela samtidigt …"');
} catch (e) {
  ok(false, 'kraschade: ' + String(e.message || e).split('\n')[0]);
} finally {
  clearInterval(activity);
  await browser.close();
  server.close();
}
ok(!errors.length, `inga fel i sidan${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
console.log(fails ? `\n✗ ${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
