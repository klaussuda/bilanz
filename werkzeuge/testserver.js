// Lokaler Testserver nur für die Entwicklung (lauscht nur auf 127.0.0.1). Start: node werkzeuge/testserver.js
// Ersetzt python -m http.server, der unter Windows Dateien über 64 KB abbrechen kann.
// /__ablage reicht beim Testen eine Datei zwischen localhost und 127.0.0.1 (zwei „Geräte“) weiter.
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), PORT = +process.env.PORT || 8000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8' };
let ablage = '';   // nur für Tests: Datei zwischen zwei „Geräten“ (localhost / 127.0.0.1) weiterreichen
http.createServer((req, res) => {
  if (req.url === '/__ablage') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (req.method === 'POST') { let b = ''; req.on('data', c => { b += c; if (b.length > 2e7) req.destroy(); }); req.on('end', () => { ablage = b; res.end('ok ' + b.length); }); return; }
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(ablage);
  }
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT + path.sep) || f.includes(path.sep + '.claude')) { res.writeHead(403); return res.end(); }
  fs.readFile(f, (err, buf) => {
    if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'Content-Length': buf.length });
    res.end(buf);
    console.log(req.method, p, buf.length);
  });
}).listen(PORT, '127.0.0.1', () => console.log('http://localhost:' + PORT));
