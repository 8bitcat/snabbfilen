// Översättning i numrerade rader (så att översättarna slipper skriva av den svenska nyckeln):
//   node tools/i18n-rader.mjs ut <nr> [fil …]   → tools/out/i18n/kalla-<nr>.txt («12|svensk text», radbrytning = ⏎). Med filer: bara deras nycklar.
//   node tools/i18n-rader.mjs in <nr>            → läser tools/out/i18n/<nr>-<språk>.txt och skriver tools/i18n/ut/<språk>-<nr>.json
import fs from 'fs';
import { execSync } from 'child_process';
const ALL = ['en', 'es', 'de', 'fr', 'pl', 'it', 'pt', 'nl', 'nb', 'da', 'id', 'tr', 'vi'], D = 'tools/out/i18n', [cmd, nr, ...filer] = process.argv.slice(2);
const ph = (s) => (s.match(/\{\d+\}/g) || []).sort().join(',');
fs.mkdirSync(D, { recursive: true });
if (cmd === 'ut') {
  execSync('node tools/i18n-nycklar.mjs'); const { keys } = JSON.parse(fs.readFileSync('tools/out/i18n-nycklar.json', 'utf8'));
  const har = new Set(); for (const f of fs.readdirSync('tools/i18n/ut').filter((f) => f.startsWith('en-'))) for (const k of Object.keys(JSON.parse(fs.readFileSync('tools/i18n/ut/' + f, 'utf8')))) har.add(k);
  for (const k of Object.keys(JSON.parse(fs.readFileSync('tools/i18n/namn.en.json', 'utf8')).names || {})) har.add(k);
  for (const f of fs.readdirSync(D).filter((f) => /^kalla-\d+\.txt$/.test(f) && f !== `kalla-${nr}.txt`)) for (const r of fs.readFileSync(`${D}/${f}`, 'utf8').split('\n')) if (r) har.add(r.slice(r.indexOf('|') + 1).replaceAll('⏎', '\n'));
  const text = filer.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const L = keys.filter((k) => !har.has(k) && (!filer.length || text.includes(k.split(/\{\d+\}/)[0].slice(0, 60))));
  fs.writeFileSync(`${D}/kalla-${nr}.txt`, L.map((k, i) => `${i + 1}|${k.replaceAll('\n', '⏎')}`).join('\n') + '\n'); console.log(`${L.length} rader, ${L.join('').length} tecken`);
} else {
  const kalla = fs.readFileSync(`${D}/kalla-${nr}.txt`, 'utf8').split('\n').filter(Boolean).map((r) => r.slice(r.indexOf('|') + 1).replaceAll('⏎', '\n')); let fel = 0;
  for (const id of ALL) {
    const f = `${D}/${nr}-${id}.txt`; if (!fs.existsSync(f)) { console.log(id + ': saknas'); fel++; continue; }
    const m = new Map(fs.readFileSync(f, 'utf8').split(/\r?\n/).filter((r) => /^\d+\|/.test(r)).map((r) => [+r.slice(0, r.indexOf('|')), r.slice(r.indexOf('|') + 1).replaceAll('⏎', '\n').trim()])), ut = {}, bad = [];
    kalla.forEach((k, i) => { const v = m.get(i + 1); if (!v || ph(v) !== ph(k)) bad.push(i + 1); else ut[k] = v; });
    fs.writeFileSync(`tools/i18n/ut/${id}-${nr}.json`, '{\n' + Object.entries(ut).map(([k, v]) => ` ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
    console.log(`${id}: ${Object.keys(ut).length}/${kalla.length}${bad.length ? ' – saknas/fel: ' + bad.slice(0, 40).join(' ') : ''}`); fel += bad.length;
  }
  process.exitCode = fel ? 1 : 0;
}
