// 🐾 Pet mode (js/scenes/petmode.js + petaffar.js): menyvalet, affären med avdelningar, första djuret gratis,
// sköta (band, hjärtan, vila), köpa och ställa ut saker, djuren som använder sakerna, akvariet, sparningen – och
// ETT DJUR IHOP med en kod mellan två webbläsare (mot den riktiga workern, körd i minnet).
//   node tools/petmode-test.mjs          (servern på 8788; annan port: SMOKE_PORT=8791)
import http from 'node:http';
import { createRequire } from 'module';
import { ledigPort } from './ledig-port.mjs';
import worker from '../server/kbk-push/src/index.js';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || '8788', MOCK = await ledigPort();
let fails = 0; const ok = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) fails++; };

// ---- låtsasservern: den riktiga workern mot ett KV i minnet ----
const m = new Map();
const env = { KBK: {
  async get(k, typ) { const r = m.get(k); if (!r) return null; return typ === 'json' ? JSON.parse(r.v) : r.v; },
  async getWithMetadata(k, typ) { const r = m.get(k); return r ? { value: typ === 'json' ? JSON.parse(r.v) : r.v, metadata: r.md || null } : { value: null, metadata: null }; },
  async put(k, v, o = {}) { m.set(k, { v, md: o.metadata }); }, async delete(k) { m.delete(k); },
  async list({ prefix }) { return { keys: [...m.keys()].filter((k) => k.startsWith(prefix)).sort().map((name) => ({ name, metadata: m.get(name).md })), list_complete: true }; },
} };
const server = http.createServer((req, res) => {
  let body = ''; req.on('data', (c) => (body += c)); req.on('end', async () => {
    const r = await worker.fetch(new Request(`http://127.0.0.1:${MOCK}${req.url}`, { method: req.method, headers: req.headers, ...(req.method === 'POST' ? { body } : {}) }), env, { waitUntil() {} });
    res.writeHead(r.status, Object.fromEntries(r.headers)); res.end(await r.text());
  });
}).listen(MOCK);

const b = await chromium.launch();
const errors = [];
async function ny(namn) {
  const ctx = await b.newContext({ viewport: { width: 900, height: 600 } });
  const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(namn + ': ' + e.message));
  await p.goto(`http://localhost:${PORT}/index.html?menu&kbkpush=http://127.0.0.1:${MOCK}&world=pm${namn}${Date.now().toString(36)}`);
  await p.evaluate(() => { localStorage.clear(); });
  await p.reload(); await p.waitForFunction(() => !!document.querySelector('#menu [data-petmode]'), null, { timeout: 30000 });
  const dbg = (expr) => p.evaluate(`(() => { const d = window.SF.scene._debug, S = d.store(); return (${expr}); })()`);
  const scen = (n) => p.waitForFunction((x) => window.SF?.sceneName === x && !!window.SF.scene?._debug, n, { timeout: 15000 });
  const knapp = (text) => p.evaluate((t) => { const el = [...document.querySelectorAll('#modal button')].find((q) => q.textContent.includes(t) && !q.disabled); if (el) el.click(); return !!el; }, text);
  return { p, dbg, scen, knapp };
}

// ---------- 1. startsidan → affären (inget djur än) ----------
const M = await ny('mira');
ok(await M.p.$eval('#menu [data-petmode]', (el) => /Pet mode/.test(el.textContent)), 'startsidan: knappen 🐾 Pet mode');
await M.p.click('#menu [data-petmode]'); await M.scen('petaffar'); await M.p.waitForTimeout(400);
ok(await M.p.evaluate(() => window.SF.scene.dockskap === true && document.body.classList.contains('dock-on')), 'utan djur börjar man i djuraffären (spelklockan står still, mätarna dolda)');
const plan = await M.dbg('d.plan()');
ok(plan.delar.length === 12 && plan.delar[1].id === 'djur' && plan.delar[1].burar === 30, `affären: entré, Djurhörnan med 30 arter och tio avdelningar (${plan.W} px lång)`);
const kat = await M.p.evaluate(async () => { const K = await import('/js/pets/petmode-saker.js'), D = await import('/js/pets/sprite-data.js'); const per = Object.keys(D.SPECIES).map((sp) => [sp, K.sakerFor(sp).length]); return { antal: K.SAK_LISTA.filter((s) => s.avd !== 'gava').length,   /* gåvorna (hjärtgosedjuret) säljs inte */ minst: per.sort((a, b) => a[1] - b[1])[0], utan: Object.keys(D.SPECIES).filter((sp) => !K.ART_GRUPP[sp]), ritade: K.SAK_LISTA.every((s) => { const c = K.sakBild(s.id, 0, s.kar ? 'bak' : ''); return c && c.width === s.w + 2; }) }; });
ok(kat.antal >= 170 && plan.delar.slice(2).reduce((n, d) => n + d.saker, 0) === kat.antal, `${kat.antal} saker, alla står framme i affären`);
ok(kat.minst[1] >= 20 && !kat.utan.length, `varje art har minst 20 saker som passar (minst: ${kat.minst[0]} ${kat.minst[1]})`);
ok(kat.ritade, 'alla saker har en bild');
await M.dbg("d.tryckArt('hamster')"); await M.p.waitForTimeout(200);
ok(await M.p.$$eval('#modal [data-ras]', (els) => els.length === 3 && els.every((e) => /Gratis/.test(e.textContent))), 'Djurhörnan: tre hamsterraser, det första djuret är gratis');
await M.p.fill('#modal [data-namn]', 'Nöt'); ok(await M.knapp('Adoptera'), 'adoptera'); await M.p.waitForTimeout(200);
ok(await M.knapp('Gå hem'), 'rutan efteråt: Gå hem'); await M.scen('petmode'); await M.p.waitForTimeout(300);
const s1 = await M.dbg('({ djur: S.djur.map((p) => [p.namn, p.species, p.stage, p.drag.length, p.kar]), hj: S.hjartan, rum: S.rum.map((r) => r.id), lada: Object.keys(S.saker).sort() })');
ok(s1.djur.length === 1 && s1.djur[0][0] === 'Nöt' && s1.djur[0][2] === 'unge' && s1.djur[0][3] === 2 && s1.hj === 30, `Nöt är hemma: en unge med två personlighetsdrag, 30 hjärtan kvar (${JSON.stringify(s1.djur[0])})`);
ok(s1.rum.join() === 'bur_liten' && s1.djur[0][4] > 0 && s1.lada.join() === 'boll_rod,skal_mat,skal_vatten', 'buren följde med och står framme; startpaketet ligger i lådan');
ok(await M.p.$eval('#modal h2', (el) => /Välkommen hem/.test(el.textContent)).catch(() => false), 'första gången: en ruta som förklarar'); await M.knapp('Jag förstår');

// ---------- 2. sköta ----------
await M.dbg("(S.djur[0].behov.matt = 20, d.gor('mata'))"); await M.p.waitForTimeout(100);
const s2 = await M.dbg('({ matt: S.djur[0].behov.matt, band: S.djur[0].band, hj: S.hjartan, spel: d.rt(S.djur[0].id).spel?.anim })');
ok(s2.matt >= 64 && (s2.band === 10 || s2.band === 15) && s2.hj === 37 && s2.spel === 'eat', `mata ett hungrigt djur: mätt ${Math.round(s2.matt)}, band +10 (önskan; +15 om djuret är matglatt), +2 hjärtan och +5 för svitens första dag, djuret äter (${JSON.stringify(s2)})`);
await M.dbg("d.gor('mata')"); ok((await M.dbg('S.hjartan')) === 37, 'för tätt på: ingenting händer (djuret vill vänta)');
await M.dbg("d.gor('klappa')"); await M.dbg("d.gor('gosa')");
ok((await M.dbg('S.hjartan')) >= 34 && (await M.dbg('S.djur[0].band')) > 10, 'klappa och gosa ger band och hjärtan');

// ---------- 3. handla och inreda ----------
await M.p.evaluate(() => window.SF.go('petaffar')); await M.scen('petaffar');
await M.dbg("d.tryckSak('hjul')"); await M.p.waitForTimeout(150);
ok(await M.knapp('Köp för'), 'köp springhjulet (15 hjärtan)');
ok((await M.dbg('S.saker.hjul')) === 1 && (await M.dbg('S.hjartan')) < 30, 'hjulet ligger i lådan och hjärtana är dragna');
await M.dbg("d.tryckSak('skjul')"); await M.p.waitForTimeout(150);
ok(await M.p.$$eval('#modal .dlg-foot button', (els) => els[0].disabled && /behöver/.test(els[0].textContent)), 'det röda skjulet är för dyrt: knappen säger hur många hjärtan som fattas');
await M.p.evaluate(() => { document.querySelector('#modal [data-close]')?.click(); window.SF.go('petmode'); }); await M.scen('petmode');
await M.dbg('d.byt()');
const y = await M.dbg('d.ytor().lada');
await M.p.evaluate(({ y }) => { const s = window.SF.scene, L = Object.keys(s._debug.store().saker), i = L.indexOf('hjul'); s.down(y.x + 4 + i * 36 + 17, y.y + 20); s.move(200, 150); s.up(200, 150); }, { y });
const s3 = await M.dbg("({ ute: S.rum.find((r) => r.id === 'hjul'), kvar: S.saker.hjul || 0 })");
ok(s3.ute && s3.kvar === 0 && Math.abs(s3.ute.x - 200) < 3, 'inreda: dra hjulet ur lådan in i rummet');
await M.p.evaluate(() => { const s = window.SF.scene; s.down(200, 148); s.move(260, 170); s.up(260, 170); });
ok(Math.abs((await M.dbg("S.rum.find((r) => r.id === 'hjul').x")) - 260) < 3, 'dra hjulet till en ny plats');
await M.dbg('d.byt()');
const anv = await M.dbg("(() => { const it = S.rum.find((r) => r.id === 'hjul'); const r = d.lat(S.djur[0].id, 'springa', it.u); return { tx: r.tx, vid: r.vid, x: S.djur[0].x, it: it.x }; })()");
ok(anv.vid?.bruk === 'springa' && anv.vid.anim === 'run' && anv.x === anv.it, 'hamstern springer i hjulet');
await M.dbg('(S.djur[0].behov.lek = 20, true)');
await M.p.waitForTimeout(1800);
ok((await M.dbg('S.djur[0].behov.lek')) > 20, 'djuret blir gladare av att använda sin leksak själv');

// ---------- 4. akvariet ----------
const fisk = await M.p.evaluate(async () => { const L = await import('/js/pets/petmode-lager.js'), PM = await import('/js/pets/petmode-sim.js'); const S = L.pmStore(); S.hjartan = 300; const r = L.pmAdoptera({ species: 'fisk', breed: 'clown', namn: 'Blubb', sex: 'hane' }); const kar = S.rum.find((q) => q.u === r.p.kar); return { fick: r.fick, kar: kar?.id, pris: 300 - S.hjartan, kanPlocka: PM.plocka(S, kar.u) }; });
ok(fisk.kar === 'akvarium_litet' && fisk.fick.includes('akvarium_litet') && fisk.pris >= 10, `det andra djuret kostar hjärtan (${fisk.pris}); fisken får ett akvarium att bo i`);
ok(fisk.kanPlocka === false, 'akvariet går inte att plocka bort medan fisken bor där');
ok((await M.dbg("d.stall('slott', 0, 0)")) === null, 'ett slott kan inte stå på golvet – det ska i ett akvarium');
ok(await M.dbg("(() => { const k = S.rum.find((r) => r.id === 'akvarium_litet'); const it = d.stall('slott', k.x, k.y - 8); return !!it && it.i === k.u; })()"), 'släppt på akvariet hamnar slottet i det');
await M.p.waitForTimeout(600);

// ---------- 5. sparas ----------
await M.p.evaluate(() => window.SF.scene.exit()); await M.p.reload(); await M.p.waitForFunction(() => !!document.querySelector('#menu [data-petmode]'));
await M.p.click('#menu [data-petmode]'); await M.scen('petmode');
const s5 = await M.dbg('({ n: S.djur.length, rum: S.rum.length, band: S.djur[0].band, fiskKar: S.djur[1].kar })');
ok(s5.n === 2 && s5.rum === 4 && s5.band > 10 && s5.fiskKar > 0, 'efter omstart: två djur, fyra saker i rummet och bandet kvar – och man kommer direkt hem');

// ---------- 6. ett djur ihop: Mira skapar en kod, Leo löser in den ----------
const tryckDela = (X) => X.p.evaluate(() => { const s = window.SF.scene, sf = window.SF.view.safe, hem = window.SF.sceneName === 'petmode'; s.down(sf.x0 + (hem ? 70 : 50), (sf.y0 || 0) + 8); s.up?.(sf.x0 + (hem ? 70 : 50), (sf.y0 || 0) + 8); });
await M.dbg('d.valj(S.djur[0].id)'); await tryckDela(M); await M.p.waitForTimeout(200);
ok(await M.p.$eval('#modal h2', (el) => /Nöt/.test(el.textContent)), '👫 öppnar rutan Ha Nöt ihop');
await M.p.fill('#modal [data-jag]', 'Mira'); await M.knapp('Skapa en inbjudan med kod');
await M.p.waitForSelector('#modal [data-koden]', { timeout: 8000 }).catch(() => {});
const kod = await M.p.$eval('#modal [data-koden]', (el) => el.textContent).catch(() => '');
ok(/^[A-HJ-NP-Z2-9]{6}$/.test(kod) && await M.p.$eval('#modal', (el) => el.textContent.includes('apps.apple.com')), `Mira får en kod (${kod}) och ett meddelande med länken till appen`);
await M.p.evaluate(() => document.querySelector('#modal [data-close]')?.click());
const L = await ny('leo');
await L.p.click('#menu [data-petmode]'); await L.scen('petaffar'); await L.p.waitForTimeout(300);
await tryckDela(L); await L.p.waitForTimeout(200);
await L.p.fill('#modal [data-jag]', 'Leo'); await L.p.fill('#modal [data-kodin]', kod.toLowerCase()); await L.knapp('Lös in');
await L.scen('petmode').catch(() => {}); await L.p.waitForTimeout(300);
const l1 = await L.dbg('S.djur.map((p) => [p.namn, p.species, p.delad?.med, p.kar > 0])').catch(() => []);
ok(l1.length === 1 && l1[0][0] === 'Nöt' && l1[0][1] === 'hamster' && l1[0][2] === 'Mira' && l1[0][3], `Leo löser in koden: Nöt flyttar in hos honom också, med bur (${JSON.stringify(l1[0])})`);
await L.knapp('Jag förstår');
// Leo gosar → synk → Mira ser det
const synk = (X) => X.p.evaluate(async () => (await import('/js/net/djurdela.js')).delaSynk(window.SF));
const bandM0 = await M.dbg('S.djur[0].band');
await L.dbg("(S.djur[0].behov.karlek = 20, S.djur[0].senast = {}, d.gor('krama'))"); await L.p.waitForTimeout(100);
const bandL = await L.dbg('S.djur[0].band'); await synk(L); await synk(M);
const m6 = await M.dbg('({ band: S.djur[0].band, med: S.djur[0].delad?.med, ver: S.djur[0].delad?.ver })');
ok(bandL > bandM0 && m6.band === bandL && m6.med === 'Leo', `Leo kramar Nöt, och bandet växer hos Mira också (${bandM0} → ${m6.band}); hon ser att hon delar med Leo`);
await M.dbg("(S.djur[0].senast = {}, d.gor('godis'))"); await synk(M); await synk(L);
ok((await L.dbg('S.djur[0].band')) === (await M.dbg('S.djur[0].band')), 'och det Mira gör syns hos Leo');

// ---------- 7. tågbanan: köp ett tågset, bygg en slinga, djuret åker och man åker själv ----------
await M.p.evaluate(() => window.SF.go('petaffar')); await M.scen('petaffar');
await M.dbg("(S.hjartan = 200, d.tryckSak('tagset'))"); await M.p.waitForTimeout(150);
ok(await M.knapp('Köp för'), 'köp tågsetet');
const t1 = await M.dbg('({ rals: S.saker.rals, lok: S.saker.lok, vagn: S.saker.tagvagn, set: S.saker.tagset || 0 })');
ok(t1.rals === 12 && t1.lok === 1 && t1.vagn === 1 && t1.set === 0, `i lådan ligger innehållet: 12 räls, ett lok och en vagn (${JSON.stringify(t1)})`);
await M.knapp('Stäng'); await M.p.evaluate(() => window.SF.go('petmode')); await M.scen('petmode'); await M.p.waitForTimeout(200);
const t2 = await M.dbg(`(() => { const ruta = (cx, cy) => d.stall('rals', cx * 24, 112 + cy * 12 - 6); for (let cx = 9; cx <= 12; cx++) { ruta(cx, 3); ruta(cx, 5); } ruta(9, 4); ruta(12, 4);
  const lok = d.stall('lok', 9 * 24, 112 + 3 * 12 - 6); d.stall('tagvagn', 11 * 24, 112 + 3 * 12 - 6);
  const b = d.tag().find((q) => q.key[0] === 'r'); return { b, ak: d.tillTag(S.djur[0].id, lok.u), namn: S.djur[0].namn }; })()`);
ok(t2.b && t2.b.sluten && !t2.b.still && t2.b.len === 192 && t2.b.bilar.join() === 'lok,tagvagn', `tio rälsbitar i en ring blir en sluten bana med lok och vagn (${JSON.stringify(t2.b)})`);
ok(t2.ak, 'djuret springer mot tåget');
const akte = await M.p.waitForFunction((n) => window.SF.scene._debug.akare().includes(n), t2.namn, { timeout: 12000 }).then(() => true).catch(() => false);
const t3 = await M.dbg("({ s: d.tag().find((q) => q.key[0] === 'r').s, ak: d.akare() })");
ok(akte && t3.s > 0, `${t2.namn} hoppar upp och åker med, och tåget rullar (${JSON.stringify(t3)})`);
const t4 = await M.dbg("(() => { const b = d.tag().find((q) => q.key[0] === 'r'); let tog = -1; for (let i = 0; i < b.bilar.length && tog < 0; i++) if (d.tryckTag(b.key, i)) tog = i; return { tog, jag: d.jagAker() }; })()");
ok(t4.tog >= 0 && t4.jag && t4.jag.i === t4.tog, `man kan själv hoppa upp på den lediga vagnen (${JSON.stringify(t4)})`);
ok((await M.dbg("(d.byt(), d.akare().length)")) >= 0 && (await M.p.waitForFunction(() => !window.SF.scene._debug.akare().length && !window.SF.scene._debug.jagAker(), null, { timeout: 4000 }).then(() => true).catch(() => false)), 'i inreda-läget står tåget still och alla kliver av');
await M.dbg('d.byt()');

// ---------- 8. lekplatsen: djuret är rädd, man peppar, det vågar, och nästa gång är det lättare ----------
const g1 = await M.dbg("(() => { const it = d.stall('gungstallning', 300, 170); const p = S.djur[0]; p.x = 280; p.y = 172; d.be(p.id, it.u); return { u: it.u, id: p.id }; })()");
await M.p.waitForFunction((id) => window.SF.scene._debug.lek(id).radd, g1.id, { timeout: 8000 }).catch(() => {});
const g2 = await M.dbg(`d.lek('${g1.id}')`);
ok(g2.radd && g2.pepp === 0, `ber man djuret gunga blir det rädd och modet är tomt (${JSON.stringify(g2)})`);
for (let i = 0; i < 4; i++) await M.dbg(`d.peppa('${g1.id}')`);
const g3 = await M.dbg(`d.lek('${g1.id}')`);
ok(g3.radd && g3.pepp > 40 && g3.pepp < 60, `fyra pepp fyller modet till hälften (${g3.pepp})`);
for (let i = 0; i < 4; i++) await M.dbg(`d.peppa('${g1.id}')`);
await M.p.waitForFunction((id) => window.SF.scene._debug.lek(id).lekk === 'gunga', g1.id, { timeout: 8000 }).catch(() => {});
ok((await M.dbg(`d.lek('${g1.id}').lekk`)) === 'gunga', 'fullt mod: djuret vågar och gungar');
await M.dbg(`d.slutaLeka('${g1.id}')`); await M.p.waitForTimeout(300);
ok((await M.dbg('S.djur[0].kan?.gunga')) === 1, 'efter åket står Gunga 1 av 4 bland färdigheterna');
await M.dbg(`(S.djur[0].x = 280, d.be('${g1.id}', ${g1.u}))`);
await M.p.waitForFunction((id) => window.SF.scene._debug.lek(id).radd, g1.id, { timeout: 8000 }).catch(() => {});
ok((await M.dbg(`d.lek('${g1.id}').pepp`)) === 25, 'nästa gång börjar modet på 25');
await M.dbg(`d.slutaLeka('${g1.id}')`); await M.p.waitForTimeout(200);

// ---------- 9. sviten, julkalendern, squishys, köpta paket och kompisar ----------
const s9 = await M.dbg('({ n: S.streak?.n, ytor: Object.keys(d.ytor()).join() })');
ok(s9.n === 1 && /streak/.test(s9.ytor) && /besok/.test(s9.ytor), `dagens första omsorg startade sviten (🔥 ${s9.n}) och knapparna finns`);
await M.p.evaluate(() => { window.__presentNu = new Date(2026, 11, 5, 10).getTime(); });
const klickYta = (X, namn) => X.p.evaluate((n) => { const s = window.SF.scene, r = s._debug.ytor()[n]; s.down(r.x + r.w / 2, r.y + r.h / 2); s.up?.(r.x + r.w / 2, r.y + r.h / 2); }, namn);
await klickYta(M, 'jul'); await M.p.waitForTimeout(200);
const j1 = await M.p.evaluate(() => ({ oppna: document.querySelectorAll('#modal [data-lucka]:not([disabled])').length, alla: document.querySelectorAll('#modal [data-lucka]').length }));
ok(j1.alla === 24 && j1.oppna === 5, `julkalendern den 5 december: 24 luckor, fem går att öppna (${JSON.stringify(j1)})`);
await M.p.evaluate(() => document.querySelector('#modal [data-lucka="5"]').click()); await M.p.waitForTimeout(200);
const j2 = await M.dbg('({ o: S.jul.oppnade, boll: S.saker.boll_stjarna || 0 })');
ok(j2.o.join() === '5' && j2.boll >= 1, `lucka 5 ger en stjärnboll i lådan (${JSON.stringify(j2)})`);
await M.knapp('Tack!'); await M.p.waitForTimeout(150); await M.knapp('Stäng');
await M.p.evaluate(() => { delete window.__presentNu; });
ok(!!(await M.dbg("d.stall('sq_dumpling_rosa', 200, 185)")), 'en dumpling ur djuraffären går att ställa ut');
const k9 = await M.p.evaluate(async () => { const A = window.SF, K = await import('/js/core/kop.js'), d = A.scene._debug, S = d.store(), h0 = S.hjartan; const v = K.PRODUKTER.filter((p) => p.typ === 'djur'); A.kopDjur = () => { A.kopDjur = () => []; return [v.find((p) => p.id === 'djur-lekplats'), v.find((p) => p.id === 'djur-hj100')]; }; d.kopIn(); const S2 = (await import('/js/pets/petmode-saker.js')).SAKER; return { antal: v.length, hj: S.hjartan - h0, rutsch: S.saker.lekrutsch || 0, okanda: v.flatMap((p) => p.saker || []).filter(([id]) => !S2[id]).length }; });
ok(k9.antal === 10 && k9.okanda === 0, `butiken har tio pet mode-paket och alla saker i dem finns (${JSON.stringify(k9)})`);
ok(k9.hj === 100 && k9.rutsch === 1, 'ett köpt paket lämnas ut: 100 hjärtan och lekplatsens saker i lådan');
await M.p.evaluate(async () => { const L = await import('/js/pets/petmode-lager.js'); L.pmStore().hjartan = 500; L.pmAdoptera({ species: 'katt', breed: 'rodkatt', sex: 'hona', namn: 'Sigge' }); });
const v1 = await M.dbg("(() => { const [a, b] = [S.djur[0], S.djur[S.djur.length - 1]]; const n0 = d.mote(a.id, b.id); const bub = d.rt(a.id).bub?.txt, brak = d.rt(a.id).brak > 0; for (let i = 0; i < 6; i++) d.blirVanner(a.id, b.id, 'leka'); const n1 = d.mote(a.id, b.id); const bub1 = d.rt(a.id).bub?.txt; for (let i = 0; i < 4; i++) d.blirVanner(a.id, b.id, 'ihop'); return { n0, bub, brak, n1, bub1, n: a.vanner[b.id].n, namn: a.vanner[b.id].namn, tillbaka: b.vanner[a.id].n }; })()");
ok(v1.n0 === 0 && (v1.brak || /GRRR|FRÄS|KRAX/.test(v1.bub || '')), `två djur som inte känner varandra morrar – eller ryker ihop (${v1.brak ? 'slagsmålsmoln' : v1.bub})`);
ok(v1.n1 === 1 && v1.bub1 === 'VEM ÄR DU?', 'efter några möten är de nyfikna och luktar på varandra');
ok(v1.n >= 15 && v1.n === v1.tillbaka && v1.namn === 'Sigge', `leker man med dem ihop går det fort: nu är de kompisar, åt båda hållen (${v1.n} poäng)`);
await M.dbg('d.visaInfo(S.djur[0].id)'); await M.p.waitForTimeout(150);
ok(await M.p.$eval('#modal', (el) => /Mina kompisar/.test(el.textContent) && /Sigge/.test(el.textContent) && /Det här kan jag/.test(el.textContent)), 'djurets ruta visar färdigheterna och kompisarna');
await M.knapp('Stäng');

// ---------- 10. hälsa på: Mira sparar sitt hem, vännen Leo går dit med sitt djur ----------
const vidAv = (X) => X.p.evaluate(async () => (await import('/js/net/djurdela.js')).delaAuth(window.SF).vid);
const vm = await vidAv(M), vl = await vidAv(L);
m.set('vl:' + vm, { v: JSON.stringify([vl]) }); m.set('vl:' + vl, { v: JSON.stringify([vm]) });
ok(await M.p.evaluate(async () => (await import('/js/net/djurhem.js')).hemSpara(window.SF, { skin: 2 }, { tvinga: true })), 'Mira sparar sitt hem på servern');
const mDjur = await M.dbg('S.djur.length');
const h1 = await L.p.evaluate(async () => (await import('/js/net/djurhem.js')).hemLista(window.SF));
ok(h1?.length === 1 && h1[0].namn === 'Mira' && h1[0].djur === mDjur, `Leo ser att Mira har ett hem med sina djur (${JSON.stringify(h1)})`);
const lHj = await L.dbg('(S.djur[0].senast = {}, S.hjartan)');
await L.p.evaluate(async (hos) => { const r = await (await import('/js/net/djurhem.js')).hemHamta(window.SF, hos, 'Nöt'); const S = window.SF.scene._debug.store(); window.SF.go('petmode', { besok: { namn: r.namn, hem: r.hem }, med: S.djur[0].id }); }, vm);
await L.p.waitForFunction(() => !!window.SF.scene?._debug?.besok?.(), null, { timeout: 10000 }).catch(() => {});
const h2 = await L.dbg('({ b: d.besok(), saker: S.rum.length, ytor: Object.entries(d.ytor()).filter(([, v]) => v && !Array.isArray(v)).map(([k]) => k).join() })');
ok(h2.b?.namn === 'Mira' && h2.b.gast && h2.b.djur.length === mDjur + 1 && h2.saker > 2 && !/affar|inreda|dela/.test(h2.ytor), `Leo är hemma hos Mira med sitt djur: hennes djur, hennes saker, och inga knappar för att möblera (${JSON.stringify(h2.b)})`);
await L.dbg("(d.valj(d.besok().gast), d.gor('klappa'))"); await L.p.waitForTimeout(100);
const h3 = await L.dbg('({ min: d.min().hjartan, djur: d.min().djur.length, rum: d.min().rum.length })');
ok(h3.min > lHj && h3.djur === 1, `det Leo gör på besöket följer med hem: hjärtan ${lHj} → ${h3.min}, och hans eget hem är orört`);
await L.p.evaluate(() => window.SF.scene.key('Escape')); await L.p.waitForFunction(() => window.SF.sceneName === 'petmode' && window.SF.scene._debug && !window.SF.scene._debug.besok(), null, { timeout: 8000 }).catch(() => {});
ok((await L.dbg('({ b: d.besok(), n: S.djur.length })')).n === 1, 'tillbaka hemma hos sig själv');
ok((await M.dbg('S.djur.length')) === mDjur && m.has('dhb:' + vm + ':' + vl + ':' + new Date().toISOString().slice(0, 10)), 'Miras hem är orört, och hon får en notis om besöket (en per dag)');

console.log(errors.length ? '  ✗ sidfel: ' + errors.join(' | ').slice(0, 600) : '  ✓ inga sidfel');
if (errors.length) fails++;
await b.close(); server.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
