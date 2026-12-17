// Material till ljud-artefakten (Carl: "en artefakt att lyssna på de olika ljuden med en
// screenshot"): skärmbilder från den PUBLICERADE versionen (egen värld, stör ingen) och
// spelets effektljud renderade exakt – sound.js egna case-rader körs i en OfflineAudioContext.
// Röster och djur tas från ljudkörningens renderingar (tools/out/roster/wav, spelets röstbuss).
// Ut: tools/out/ljudartefakt/img/*.png och audio/*.wav
// Kör: node tools/ljud-artefakt.mjs [bas-url]
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire('D:/Qisy/QISYFrontend/QISYFrontend-1/package.json');
const { chromium } = require('playwright');
const BASE = process.argv[2] || 'https://8bitcat.github.io/snabbfilen/';
const OUT = 'tools/out/ljudartefakt/';
fs.mkdirSync(OUT + 'img', { recursive: true });
fs.mkdirSync(OUT + 'audio', { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1180, height: 720 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
await page.goto(`${BASE}index.html?world=ljudbilder${Date.now().toString(36)}`);
await page.evaluate(() => {
  localStorage.clear();
  localStorage.setItem('snabbfilen_avatar', JSON.stringify({ name: 'Lyssna', look: { skin: '#e0a97f', hair: '#3b2619', style: 'long', shirt: '#d9433b', pants: '#2d3a5c' }, color: '#ffd23f' }));
  localStorage.setItem('snabbfilen_save1', JSON.stringify({ v: 1, day: 5, min: 13 * 60, money: 900, hunger: 70, energy: 90, home: 'lagenhet', fridge: {}, jobs: {}, earned: 0 }));
});
await page.reload();
await page.waitForFunction(() => window.SF?.worldInfo, null, { timeout: 30000 });
await page.waitForTimeout(1500);
await page.evaluate(() => document.querySelector('#modal:not(.hidden) .dlg-foot .btn')?.click());

// ---------- skärmbilder ----------
async function shot(name, setup, wait = 1600) {
  await page.evaluate(setup);
  await page.waitForTimeout(wait);
  await page.evaluate(() => { document.querySelectorAll('#toasts .toast').forEach((t) => t.remove()); if (!document.querySelector('#modal').classList.contains('hidden')) document.querySelector('#modal [data-close], #modal .dlg-foot .btn')?.click(); });
  await page.waitForTimeout(200);
  const info = await page.evaluate(() => ({ W: window.SF.W, H: window.SF.H, pxs: window.SF.pxs }));
  await page.locator('#scene').screenshot({ path: OUT + `img/${name}-raw.png` });
  fs.writeFileSync(OUT + `img/${name}.json`, JSON.stringify(info));
  console.log('bild', name, info);
}
const city = (district, dx = 0) => `(() => { const A = window.SF; A.game.min = 13 * 60; if (A.sceneName !== 'city') A.go('city'); const d = A.scene._debug.district('${district}'); if (d && ${dx}) A.scene._debug.teleport(d.spawn.x + ${dx}, d.spawn.y); })()`;
await shot('centrum', city('CENTRUM', 200), 6000);
await shot('parken', city('PARKEN', 120), 6000);
await shot('soder', city('SÖDER', 300), 6000);
await shot('fororten', city('FÖRORTEN', 200), 6000);
await shot('burgarbar', () => { window.SF.go('burgarbar'); });
await shot('kafe', () => { window.SF.go('kafe'); });
await shot('djur', () => { window.SF.go('djur'); });
await shot('mat', () => { window.SF.go('mat'); });
await shot('hemma', () => { window.SF.roomSub = 0; window.SF.go('room'); });
await shot('jobb', () => { window.SF.go('jobbburgare', { onDone: () => {} }); }, 5000);
await shot('kok', () => { window.SF.go('jobbkok', { onDone: () => {} }); }, 3000);

// ---------- effektljuden: sound.js egna rader i en OfflineAudioContext ----------
const eff = await page.evaluate(async () => {
  const src = await (await fetch('js/core/sound.js')).text();
  const cases = [...src.matchAll(/case '(\w+)':\s*(.*?)\s*break;/g)].map((m) => [m[1], m[2]]);
  const out = {};
  for (const [name, body] of cases) {
    const sr = 44100, len = Math.round(sr * 1.4);
    const ctx = new OfflineAudioContext(1, len, sr);
    const master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    const tone = (f, at, dur, type = 'square', vol = 0.16, slide = 0) => {
      const t0 = 0.01 + at, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t0 + dur);
      g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
    };
    new Function('tone', body)(tone);
    const buf = await ctx.startRendering();
    out[name] = Array.from(buf.getChannelData(0));
  }
  return out;
});
function wav(samples, sr = 44100) {
  let end = samples.length; while (end > 1 && Math.abs(samples[end - 1]) < 0.0005) end--;
  const s = samples.slice(0, Math.min(samples.length, end + Math.round(sr * 0.08)));
  let peak = 0; for (const v of s) peak = Math.max(peak, Math.abs(v));
  const k = peak > 0 ? 0.7 / peak : 1; // jämn lyssningsnivå (i spelet är nivåerna balanserade mot varandra)
  const b = Buffer.alloc(44 + s.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + s.length * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(s.length * 2, 40);
  s.forEach((v, i) => b.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * k * 32767))), 44 + i * 2));
  return b;
}
for (const [name, s] of Object.entries(eff)) fs.writeFileSync(OUT + `audio/fx-${name}.wav`, wav(s));
console.log('effekter', Object.keys(eff).join(', '));

// ---------- röster och djur: ljudkörningens renderingar, normaliserade till samma nivå ----------
const ROST = 'tools/out/roster/wav/';
function readWav(p) {
  const b = fs.readFileSync(p);
  let o = 12, sr = 44100, data = null;
  while (o < b.length - 8) {
    const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4);
    if (id === 'fmt ') sr = b.readUInt32LE(o + 12);
    if (id === 'data') { data = b.subarray(o + 8, o + 8 + n); break; }
    o += 8 + n + (n & 1);
  }
  const s = new Array(data.length / 2); for (let i = 0; i < s.length; i++) s[i] = data.readInt16LE(i * 2) / 32768;
  return { s, sr };
}
const COPY = ['person-man', 'person-kvinna', 'person-barn', 'person-tant', 'person-gubbe', 'egen-figur', 'fraga', 'glad', 'sur', 'arg', 'fem-personer',
  'hund-valp', 'hund-tax', 'hund-mellan', 'hund-stor', 'hund-glad-tax', 'hund-arg-stor', 'hund-gnall', 'hund-gasp',
  'katt-jam', 'katt-unge', 'katt-hungrig', 'katt-glad', 'katt-spinn-3s', 'katt-mjau-spinn', 'katt-fras',
  'kanin-nos', 'kanin-stamp', 'fagel-kvitter', 'duva', 'fisk-blubb', 'gnagare-pip'];
for (const n of COPY) {
  if (!fs.existsSync(ROST + n + '.wav')) { console.log('saknas', n); continue; }
  const { s, sr } = readWav(ROST + n + '.wav');
  fs.writeFileSync(OUT + `audio/${n}.wav`, wav(s, sr));
}
console.log(errs.length ? 'sidfel: ' + errs.join(' | ') : 'inga sidfel');
await browser.close();
