// Provkör en commit isolerat innan den publiceras: checkar ut den i en tillfällig worktree
// bredvid spelmappen, startar en egen server där och kör hela röktestet mot den. Arbets-
// katalogen (där agenter kan hålla på) rörs inte.
//
//   node tools/verify.mjs                (HEAD, port 8791)
//   node tools/verify.mjs v0.14.0 --port 8792
//   node tools/verify.mjs --extra tools/mp-test.mjs      (kör även fler testskript i kopian)
//   node tools/verify.mjs --klad                          (+ klädaffärens, sko-, accessoar- och frisörtesterna)
//   node tools/verify.mjs HEAD --port 8794 --del 1/3     (bara var tredje provskript, från det första – kör 1/3, 2/3 och 3/3
//                                                          samtidigt på var sin port, så är tillsammans exakt samma prov gjorda;
//                                                          röktestet går i del 1. Loggen: verify-<ref>-del1av3.log)
//
// ALLTID körs dessutom (om skriptet finns i versionen): tools/garderob-kop-test.mjs – hela kedjan
// dörren i staden → köp i klädaffären/skobutiken/accessoarbutiken/frisören → garderoben hemma.
//
// Loggen hamnar i tools/out/verify-<ref>.log och fylls på efter varje skript. Slutkod 0 = allt grönt.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const ref = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--port' && argv[i - 1] !== '--extra' && argv[i - 1] !== '--del') || 'HEAD';
const port = argv.includes('--port') ? argv[argv.indexOf('--port') + 1] : '8791';
// sprak-test: varje ny text i koden måste finnas i alla sju ordlistorna (docs/SPRAK.md), annars rött
// startguide-test: nya spelares första dag (listan, pilen, Doris, handen, lönen) – tar ~1,5 min (ett helt pass)
// odling-test: husvagnens odling i staden (grinden, krukorna, kannan) – husvagnen är alla nya spelares första hem
// app-ljud-test: appen hämtar musiken och de inspelade ljuden från webben (de följer inte med spelpaketen)
// mobilen-test: mobilen nere till höger – alla appar, inställningarna, telefonen i liggande läge
// figursteg-test: nya spelares figurskapare steg för steg (pilarna, alla frisyrer, telefonen liggande)
// kbk-test: ⚽ lagkompisarna i KBK hälsas när de kommer in (tre spelare i en egen liten värld)
// passtid-test: tvätteriet och flygplatsen har dubbelt så lång speltid men samma 4 timmar på klockan
// guide-erbjud-test: spelare som aldrig haft startguiden (började före v0.96) får frågan en gång
// jobben-test: 💼 Jobb och 🏠 Hem i mobilen – listan, pilen, på engelska, och guidens egen pil efter en stund
// flerspel-test: 🎮 Fler spel från 8bitcat i menyn – inte Pixelcity själv, kampanjkoden ct=pixelcity-flerspel i varje länk
// kbkpush-test: ⚽ KBK-push i spelet – "inne" och telefonens registrering mot en låtsasserver (server/kbk-push har eget prov)
// utstvecka-test: 🏆 veckans djurutställning – topplistan i hallen, veckopokalen, utan nät (server/kbk-push: utst-test.mjs)
// barn-test: 👶 Familj – adoptionen i Familjecentralen, barnet växer, Pixelskolan, önskningarna, telefonen liggande
// folk-*, stund, husbat, prata-folk, bjuda: 👥 Vänner i stan (0.204, docs/INVANARE.md)
// hjartan-sportlov-test: 💕 Alla hjärtans dag med djuren (10–16 feb) och ⛷️ Sportlovet i Skidbacken (15 feb–14 mars) – pynt, uppdrag, gåvorna utan köp och djuplänkarna
const ALWAYS = ['tools/folk-regler.mjs', 'tools/folkprat-test.mjs', 'tools/folk-test.mjs', 'tools/stund-test.mjs', 'tools/folkkarlek-test.mjs', 'tools/folkplats-test.mjs', 'tools/folksaker-test.mjs', 'tools/husbat-test.mjs', 'tools/prata-folk-test.mjs', 'tools/bjuda-test.mjs', 'tools/tidning-test.mjs', 'tools/butikvara-test.mjs', 'tools/hygien-test.mjs', 'tools/garderob-kop-test.mjs', 'tools/sambo-van-test.mjs', 'tools/djursyn-test.mjs', 'tools/burgare-disk-test.mjs', 'tools/sprak-test.mjs', 'tools/startguide-test.mjs', 'tools/odling-test.mjs', 'tools/app-ljud-test.mjs', 'tools/mobilen-test.mjs', 'tools/figursteg-test.mjs', 'tools/kbk-test.mjs', 'tools/passtid-test.mjs', 'tools/guide-erbjud-test.mjs', 'tools/jobben-test.mjs', 'tools/kbkpush-test.mjs', 'tools/bling-test.mjs', 'tools/vanner-test.mjs', 'tools/presenter-test.mjs', 'tools/vanpresent-test.mjs', 'tools/djurminne-test.mjs', 'tools/visning-test.mjs', 'tools/tassbacken-test.mjs', 'tools/utstallning-test.mjs', 'tools/utstvecka-test.mjs', 'tools/kattcafe-test.mjs', 'tools/djurklinik-test.mjs', 'tools/lordag-test.mjs', 'tools/pixelkort-test.mjs', 'tools/sms-test.mjs', 'tools/foto-test.mjs', 'tools/meriter-test.mjs', 'tools/mysterium-test.mjs', 'tools/solon-test.mjs', 'tools/fiske-test.mjs', 'tools/pixelberg-test.mjs', 'tools/bana-test.mjs', 'tools/radio-test.mjs', 'tools/spok-test.mjs', 'tools/stand-test.mjs', 'tools/djurnet-test.mjs', 'tools/djurvan-test.mjs', 'tools/kok-ordning-test.mjs', 'tools/notiser-test.mjs', 'tools/mobil-test.mjs', 'tools/gym-test.mjs', 'tools/kop-test.mjs', 'tools/villa-test.mjs', 'tools/samtal-test.mjs', 'tools/gamlastan-test.mjs', 'tools/teater-test.mjs', 'tools/bibliotek-test.mjs', 'tools/djurparken-test.mjs', 'tools/djurjobb-test.mjs', 'tools/hamnen-test.mjs', 'tools/stuga-test.mjs', 'tools/arenan-test.mjs', 'tools/skidbacken-test.mjs', 'tools/vattenlandet-test.mjs', 'tools/strand-test.mjs', 'tools/matchdag-test.mjs', 'tools/gras-test.mjs', 'tools/fiskjobb-test.mjs', 'tools/museum-test.mjs', 'tools/badvakt-test.mjs', 'tools/simhall-test.mjs', 'tools/lemonad-test.mjs', 'tools/loppis-test.mjs', 'tools/lift-test.mjs', 'tools/dockskap-test.mjs', 'tools/dockskap-natet-test.mjs', 'tools/dockskap-bjud-test.mjs', 'tools/betyg-test.mjs', 'tools/djuplank-test.mjs', 'tools/julkalender-test.mjs', 'tools/tomtelandet-test.mjs', 'tools/fotspar-test.mjs', 'tools/petmode-sim-test.mjs', 'tools/petmode-test.mjs', 'tools/gc-test.mjs', 'tools/flerspel-test.mjs', 'tools/lappko-test.mjs', 'tools/guide17-test.mjs', 'tools/forsta-start-test.mjs', 'tools/toning-test.mjs', 'tools/petzoom-test.mjs', 'tools/jobbkant-test.mjs', 'tools/barn-test.mjs', 'tools/hjartan-sportlov-test.mjs', 'tools/kopdjur-test.mjs', 'tools/kopdjur-ark.mjs'];
const KLAD = ['tools/klader-test.mjs', 'tools/skor-test.mjs', 'tools/accessoarer-test.mjs', 'tools/frisor-test.mjs'];
const extras = [...new Set([...ALWAYS, ...(argv.includes('--klad') ? KLAD : []),
  ...argv.flatMap((a, i) => (a === '--extra' ? [argv[i + 1]] : [])).filter(Boolean)])];
const [DEL, DELAR] = (argv.includes('--del') ? argv[argv.indexOf('--del') + 1] : '1/1').split('/').map(Number);
if (!(DEL >= 1 && DEL <= DELAR)) throw new Error('--del ska vara t.ex. 1/3');
const dir = path.resolve(ROOT, '..', `snabbfilen-verify-${port}`);
const git = (args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function removeWorktree() {
  try { git(['worktree', 'remove', '--force', dir]); } catch { /* fanns inte */ }
  fs.rmSync(dir, { recursive: true, force: true });
  try { git(['worktree', 'prune']); } catch { /* ok */ }
}

const sha = git(['rev-parse', '--short', ref]);
removeWorktree();
git(['worktree', 'add', '--detach', dir, ref]);
console.log(`Provkör ${ref} (${sha}) i ${dir} på port ${port} …`);

// en Node-server på både 127.0.0.1 och ::1 (proven öppnar http://localhost och Chromium försöker ::1 först, se tools/provserver.mjs)
const server = spawn(process.execPath, [path.join(ROOT, 'tools', 'provserver.mjs'), String(port), dir], { cwd: dir, stdio: 'ignore' });
let code = 1;
try {
  let up = false;
  for (let i = 0; i < 240 && !up; i++) {   // upp till en minut: python startar långsamt på en lastad dator
    try { up = (await fetch(`http://127.0.0.1:${port}/index.html`)).ok && (await fetch(`http://[::1]:${port}/index.html`)).ok; } catch { await sleep(250); }
  }
  if (!up) throw new Error('servern startade inte');
  // Uppvärmning: läs alla spelets filer en gång via servern innan första provet. Provmappen är ny varje gång, och
  // första läsningen av varje fil (virusskyddet granskar den) gjorde att smoke.mjs första sidladdning ibland tog
  // mer än 30 s (2026-10-13, 0.124 och 0.125) – nu är filerna redan lästa när webbläsaren kommer.
  const varm = [];
  const gaIgenom = (rel) => { for (const e of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) { const r = rel ? `${rel}/${e.name}` : e.name; if (e.isDirectory()) gaIgenom(r); else if (/\.(js|css|png|json|woff2?|ttf|mp3|ogg|wav|webp)$/i.test(e.name)) varm.push(r); } };
  for (const d of ['js', 'css', 'assets', 'fonts']) if (fs.existsSync(path.join(dir, d))) gaIgenom(d);
  const t0 = Date.now();
  for (let i = 0; i < varm.length; i += 16) await Promise.all(varm.slice(i, i + 16).map((r) => fetch(`http://127.0.0.1:${port}/${r}`).then((x) => x.arrayBuffer()).catch(() => null)));
  console.log(`(värmde upp ${varm.length} filer på ${((Date.now() - t0) / 1000).toFixed(1)} s)`);

  const out = [];
  const runScript = (script) => new Promise((resolve) => {
    out.push(`
=== ${script} ===
`);
    const p = spawn('node', [script], { cwd: dir, env: { ...process.env, SMOKE_PORT: port }, stdio: ['ignore', 'pipe', 'pipe'] });
    p.stdout.on('data', (b) => out.push(b.toString()));
    p.stderr.on('data', (b) => out.push(b.toString()));
    p.on('close', (c) => resolve(c ?? 1));
  });
  // skript som slutar med fel utan en enda ✗-rad (t.ex. ett undantag mitt i) skrivs ut med namn – annars syns bara "slutkod 1"
  const kraschade = [];
  const logFile = path.join(ROOT, 'tools/out', `verify-${ref.replace(/[^\w.-]/g, '_')}${DELAR > 1 ? `-del${DEL}av${DELAR}` : ''}.log`);
  fs.mkdirSync(path.dirname(logFile), { recursive: true });
  const alla = ['tools/smoke.mjs', ...extras].filter((x, i) => i % DELAR === DEL - 1)
    .filter((x) => !ALWAYS.includes(x) || fs.existsSync(path.join(dir, x))); // äldre version utan skriptet
  code = 0;
  for (const [i, x] of alla.entries()) {
    const t = Date.now(), c = await runScript(x);
    if (c !== 0) { code = code || c; kraschade.push([x, c]); }
    fs.writeFileSync(logFile, out.join(''));
    console.log(`${i + 1}/${alla.length} ${c ? '✗' : '✓'} ${x} (${Math.round((Date.now() - t) / 1000)} s)`);
  }
  const log = out.join('');
  const lines = log.split(/\r?\n/);
  const passed = lines.filter((l) => l.includes('✓')).length;
  const failed = lines.filter((l) => l.includes('✗'));
  if (code === 0 && !failed.length) console.log(`✓ ${sha}: ALLT GRÖNT (${passed} kontroller). Logg: ${logFile}`);
  else {
    console.log(`✗ ${sha}: ${failed.length} fel av ${passed + failed.length} (slutkod ${code}). Logg: ${logFile}`);
    for (const l of failed) console.log('   ' + l.trim());
    for (const [x, c] of kraschade) console.log(`   ✗ ${x} slutade med fel (slutkod ${c}) – se loggen`);
    const tail = lines.slice(-8).join('\n');
    if (!failed.length) console.log(tail);
    if (code === 0) code = 1;
  }
} catch (e) {
  console.log('✗ ' + e.message);
  code = 1;
} finally {
  server.kill();
  await sleep(300);
  removeWorktree();
}
process.exit(code);
