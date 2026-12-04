// Local-only hosting for the real Expo web export. No auth or app data changes.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..', 'dist-ui-preview');
const port = Number(process.env.PREVIEW_PORT || 8083);
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
};
if (!fs.existsSync(path.join(root, 'index.html'))) {
  throw new Error('Export missing: build the Expo web app before starting preview.');
}
const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400); return res.end(); }
  let file = path.resolve(root, '.' + pathname);
  if (file !== root && !file.startsWith(root + path.sep)) {
    res.writeHead(403); return res.end();
  }
  let stat;
  try { stat = fs.statSync(file); } catch {}
  if (!stat || !stat.isFile()) {
    // Only navigation routes fall back. Missing scripts/assets must remain 404.
    if (path.extname(pathname) || pathname.startsWith('/assets/') || pathname.startsWith('/_expo/')) {
      res.writeHead(404); return res.end('Not found');
    }
    file = path.join(root, 'index.html');
    stat = fs.statSync(file);
  }
  res.writeHead(200, {
    'Content-Type': mime[path.extname(file)] || 'application/octet-stream',
    'Content-Length': stat.size,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  if (req.method === 'HEAD') return res.end();
  const stream = fs.createReadStream(file);
  stream.on('error', () => res.destroy());
  stream.pipe(res);
});
server.listen(port, '127.0.0.1', () => {
  console.log(`[preview] Real Expo export: http://127.0.0.1:${port}/login`);
  console.log('[preview] SPA fallback enabled; loopback only; authentication unchanged.');
});
server.on('error', (error) => { console.error('[preview]', error.message); process.exitCode = 1; });
