// 🎬 Sätter ihop bildrutorna från app/tools/film.mjs till App Store-filmen (H.264, 30 rutor/s, stereoljud).
//   node app/tools/film-klipp.mjs [iphone|ipad] [--lang en]   → app/store/film/<lang>/<enhet>.mp4
// Musiken är spelets egen (assets/audio/music/centrum.mp3, CC0 – källor i assets/audio/CREDITS.md), tonas in och ut.
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => (process.argv.includes('--' + n) ? process.argv[process.argv.indexOf('--' + n) + 1] : d);
const LANG = arg('lang', 'en'), ENHET = ['iphone', 'ipad'].includes(process.argv[2]) ? process.argv[2] : 'iphone';
const MATT = { iphone: '1920:886', ipad: '1600:1200' }[ENHET];
// film 2 (2026-12-07): promenad, regnnatt, pizza, present, adoption, lek och nya outfits – samma lista som FILM i film.mjs
const ORDNING = ['ga', 'natt', 'pizza', 'present', 'adoptera', 'lek', 'outfit'];
const rot = path.join(APP, 'store', 'film', LANG, ENHET);
const rutor = ORDNING.flatMap((s) => fs.readdirSync(path.join(rot, s)).filter((f) => f.endsWith('.jpg')).sort().map((f) => path.join(rot, s, f).split(path.sep).join('/')));
const sek = rutor.length / 30;
if (sek > 30) throw new Error(`filmen är ${sek.toFixed(1)} s – App Store tar högst 30`);
const lista = path.join(rot, 'rutor.txt');
fs.writeFileSync(lista, rutor.map((f) => `file '${f}'\nduration ${1 / 30}`).join('\n') + '\n');
const ut = path.join(APP, 'store', 'film', LANG, ENHET + '.mp4');
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-r', '30', '-i', lista, '-ss', '6', '-i', path.join(APP, '..', 'assets/audio/music/centrum.mp3'),
  '-filter_complex', `[0:v]scale=${MATT}:flags=neighbor,setsar=1,fps=30,format=yuv420p[v];[1:a]volume=2.2,afade=t=in:d=0.6,afade=t=out:st=${(sek - 1.2).toFixed(2)}:d=1.2,aformat=sample_rates=44100:channel_layouts=stereo[a]`,
  '-map', '[v]', '-map', '[a]', '-t', sek.toFixed(3), '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-preset', 'slow', '-b:v', '11M', '-maxrate', '12M', '-bufsize', '24M', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', ut], { stdio: 'inherit' });
console.log(`${ut} – ${rutor.length} rutor, ${sek.toFixed(1)} s, ${(fs.statSync(ut).size / 1e6).toFixed(1)} MB`);
