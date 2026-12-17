// 🐾 Pet mode nära (js/scenes/petmode.js, rapport 17 m17/u6/a2): med 1–3 djur är bilden förstorad 2× och kameran
// följer det valda djuret, ett djur är alltid valt, bilden fyller skärmens bredd, och ett tryck på djuret träffar
// fast bilden är förstorad. Robotar får zoomen bara med ?petzoom (petmode-test körs utan och ser hela rummet).
//   node tools/petzoom-test.mjs   (servern på 8788; annan port: SMOKE_PORT=8791)
import { createRequire } from 'module';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const PORT = process.env.SMOKE_PORT || '8788';
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok: ' : 'FEL: ') + m); if (!c) fails++; };
const b = await chromium.launch();
const errors = [];
const p = await (await b.newContext({ viewport: { width: 1266, height: 585 } })).newPage();
p.on('pageerror', (e) => errors.push(e.message));
await p.goto(`http://localhost:${PORT}/index.html?menu&petzoom&mobfill&world=pz${Date.now().toString(36)}`);
await p.evaluate(() => localStorage.clear());
await p.reload(); await p.waitForFunction(() => !!document.querySelector('#menu [data-petmode]'), null, { timeout: 30000 });
const dbg = (expr) => p.evaluate(`(() => { const d = window.SF.scene._debug, S = d.store(); return (${expr}); })()`);
const scen = (n) => p.waitForFunction((x) => window.SF?.sceneName === x && !!window.SF.scene?._debug, n, { timeout: 15000 });
const knapp = (text) => p.evaluate((t) => { const el = [...document.querySelectorAll('#modal button')].find((q) => q.textContent.includes(t) && !q.disabled); if (el) el.click(); return !!el; }, text);

await p.click('#menu [data-petmode]'); await scen('petaffar'); await p.waitForTimeout(300);
await dbg("d.tryckArt('hamster')"); await p.waitForTimeout(200);
await p.fill('#modal [data-namn]', 'Nöt'); await knapp('Adoptera'); await p.waitForTimeout(200);
await knapp('Gå hem'); await scen('petmode'); await p.waitForTimeout(400);
await knapp('Jag förstår'); await p.waitForTimeout(800);

const z = await dbg('d.zoom()');
ok(z.Z === 2, `ett djur: bilden är förstorad 2× (Z ${z.Z})`);
const id = await dbg('S.djur[0].id');
ok((await dbg('d.vald()')) === id, 'djuret är valt utan att man tryckt på det');
const cv = await p.evaluate(() => { const c = document.querySelector('#scene'), r = c.getBoundingClientRect(); return { w: Math.round(r.width), vw: innerWidth }; });
ok(cv.w >= cv.vw - 2, `bilden fyller skärmens bredd (${cv.w} av ${cv.vw} px)`);

// kameran: dra bort den – efter 3 s glider den tillbaka till djuret
const djurX = () => dbg(`(() => { const r = d.rt('${id}'), z = d.zoom(); return Math.round(r.sx * z.Z); })()`);   // djurets plats på skärmen
const bredd = await dbg('d.zoom().vw');
const mitt0 = await djurX();
await p.mouse.move(400, 300); await p.mouse.down(); await p.mouse.move(150, 300, { steps: 6 }); await p.mouse.up();
await dbg('d.cam(99999)');
const bort = await djurX();
await p.waitForTimeout(4500);
const tillbaka = await djurX();
ok(Math.abs(bort - mitt0) > 60, `kameran gick att dra bort från djuret (djuret ${mitt0} → ${bort} px i bild)`);
ok(Math.abs(tillbaka - bredd / 2) < bredd * 0.15, `efter en stund följer kameran djuret igen (djuret ${tillbaka} px, mitten ${Math.round(bredd / 2)})`);

// trycket träffar djuret i den förstorade bilden → man klappar det
const pos = await dbg(`(() => { const r = d.rt('${id}'), z = d.zoom(); return { x: r.sx * z.Z, y: (r.sy - 5 - z.camY) * z.Z }; })()`);
await p.evaluate(({ x, y }) => { window.SF.scene.down(x, y); window.SF.scene.up(x, y); }, pos);
await p.waitForTimeout(150);
const spel = await dbg(`d.rt('${id}').spel`);
ok(spel?.h === 'klappa', `ett tryck på djuret i den förstorade bilden klappar det (${spel?.h || 'inget'})`);

// inreda: hela rummet syns (ingen zoom)
await dbg('d.byt()'); await p.waitForTimeout(300);
ok((await dbg('d.zoom().Z')) === 1, 'inreda: hela rummet syns (Z 1)');
await dbg('d.byt()');

ok(!errors.length, 'inga fel i sidan' + (errors.length ? ': ' + errors.join(' | ') : ''));
await p.screenshot({ path: 'tools/out/petzoom.png' });
await b.close();
console.log(fails ? `\n${fails} FEL` : '\nALLT GRÖNT');
process.exit(fails ? 1 : 0);
