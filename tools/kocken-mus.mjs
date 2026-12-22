// 👩‍🍳 Kocken med mus (dator, 1280×720): det man bär följer pekaren och handen följer med; över hyllan och kortet
// drar den sig undan. → tools/out/kocken/mus-*.png   (servern: SMOKE_PORT)
import { createRequire } from 'module';
const { chromium } = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json')('playwright');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
const fel = []; p.on('pageerror', (e) => fel.push(e.message));
await p.goto(`http://localhost:${process.env.SMOKE_PORT || 8788}/index.html?nomenu&world=mus${Date.now().toString(36)}`);
await p.evaluate(() => { localStorage.clear(); for (const k of ['snabbfilen_tips_hus', 'snabbfilen_startguide_erbjuden']) localStorage.setItem(k, '1'); localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Kocken', look: { skin: '#744a2d', shirt: '#46a35a' }, color: '#ffd23f' })); localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 3, min: 600, money: 3000, hunger: 40, energy: 90, home: 'rum', fridge: {}, jobs: {}, earned: 0, wardrobe: [], storage: [], deco: {}, won: false })); });
await p.reload();
await p.waitForFunction(() => !!window.SF?.game, null, { timeout: 60000 });
await p.evaluate(() => { SF.game.recept.push('carbonara'); SF.kokPlan = { id: 'carbonara', n: 1 }; SF.go('koket'); });
await p.waitForFunction(() => SF.sceneName === 'koket', null, { timeout: 30000 }); await p.waitForTimeout(800);
const pkt = (x, y) => p.evaluate(([x, y]) => { const c = document.getElementById('scene'), r = c.getBoundingClientRect(), v = SF.view; return [r.left + (x + v.boxX + 0.5) * SF.pxs / c.width * r.width, r.top + (y + v.boxY + 0.5) * SF.pxs / c.height * r.height]; }, [x, y]);
const till = async (x, y, namn, klick) => { await p.mouse.move(...await pkt(x, y)); if (klick) { await p.mouse.down(); await p.mouse.up(); } await p.waitForTimeout(900); if (namn) await p.screenshot({ path: `tools/out/kocken/mus-${namn}.png` }); };
await till(142, 40, 'lyft', true); await till(230, 130, 'gryta'); await till(290, 115, 'kran', true); await till(166, 105, 0, true);
await till(152, 157, 0, true); await till(140, 68, 0, true); await till(200, 125, 'pasta');
await till(200, 60, 0); await till(140, 68, 0, true); await till(216, 38, 0, true); await till(210, 140, 'panna');
await b.close(); console.log(fel.length ? 'FEL ' + fel : 'inga fel');
