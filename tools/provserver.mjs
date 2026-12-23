// Statisk server för proven (verify.mjs): node tools/provserver.mjs <port> <mapp>
// Ersätter två "python -m http.server". Python har en kö på fem anslutningar; på en lastad dator tappades en av spelets
// ~300 filer ibland och sidan blev hängande tills page.goto gav upp (2026-12-23). Lyssnar på 127.0.0.1 och ::1.
import http from 'http';
import fs from 'fs';
import path from 'path';

const [port, mapp] = [Number(process.argv[2]), path.resolve(process.argv[3] || '.')];
const TYP = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8' };
const svara = (q, r) => {
  let p;
  try { p = path.join(mapp, decodeURIComponent(q.url.split(/[?#]/)[0])); } catch { r.writeHead(400).end(); return; }
  if (p !== mapp && !p.startsWith(mapp + path.sep)) { r.writeHead(403).end(); return; }
  if (/[\\/]$/.test(p) || p === mapp) p = path.join(p, 'index.html');
  fs.stat(p, (e, st) => {
    if (e || !st.isFile()) { r.writeHead(404, { 'content-type': 'text/plain' }).end('404'); return; }
    const h = { 'content-type': TYP[path.extname(p).toLowerCase()] || 'application/octet-stream', 'content-length': st.size, 'last-modified': st.mtime.toUTCString() };
    const sedan = Date.parse(q.headers['if-modified-since'] || '');
    if (sedan && Math.floor(st.mtimeMs / 1000) * 1000 <= sedan) { r.writeHead(304, { 'last-modified': h['last-modified'] }).end(); return; }
    r.writeHead(200, h);
    if (q.method === 'HEAD') { r.end(); return; }
    fs.createReadStream(p).on('error', () => r.destroy()).pipe(r);
  });
};
// En adress som är upptagen ett ögonblick (nyss stoppad server) provas igen i en minut. Utan ::1 kostar varje anslutning 2 s.
for (const host of ['127.0.0.1', '::1']) {
  const srv = http.createServer({ keepAliveTimeout: 30000 }, svara); let n = 0;
  srv.on('error', (e) => { console.error(`${host}: ${e.message}`); if (++n > 120) process.exit(1); setTimeout(() => srv.listen(port, host, 511), 500); });
  srv.listen(port, host, 511);
}
