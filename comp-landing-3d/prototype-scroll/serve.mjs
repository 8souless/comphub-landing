// PROTOTYPE, throwaway. Static server with HTTP Range support (video scrubbing needs it).
// Run: npm run prototype:scroll   (from comp-landing-3d/)
// Binds 0.0.0.0 so a phone on the same Wi-Fi can open the LAN URL.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const roots = { '/node_modules/': path.join(here, '..', 'node_modules') };
const PORT = Number(process.env.PORT) || 5178;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.mp4': 'video/mp4', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml','.json': 'application/json',
};

function resolve(urlPath) {
  for (const [prefix, dir] of Object.entries(roots)) {
    if (urlPath.startsWith(prefix)) return path.join(dir, urlPath.slice(prefix.length));
  }
  return path.join(here, urlPath === '/' ? 'index.html' : urlPath);
}

http.createServer((req, res) => {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.normalize(resolve(urlPath));
  if (!file.startsWith(path.join(here, '..'))) { res.writeHead(403).end(); return; }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404).end('not found'); return; }
    const type = types[path.extname(file)] || 'application/octet-stream';
    const range = req.headers.range && /bytes=(\d*)-(\d*)/.exec(req.headers.range);
    if (range) {
      const start = range[1] ? Number(range[1]) : 0;
      const end = range[2] ? Number(range[2]) : st.size - 1;
      res.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1, 'Cache-Control': 'no-store' });
      fs.createReadStream(file, { start, end }).pipe(res);
    } else {
      res.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': st.size, 'Cache-Control': 'no-store' });
      fs.createReadStream(file).pipe(res);
    }
  });
}).listen(PORT, '0.0.0.0', () => {
  console.log(`\nPROTOTYPE scroll model: http://localhost:${PORT}/?variant=A`);
  for (const nets of Object.values(os.networkInterfaces())) for (const n of nets || [])
    if (n.family === 'IPv4' && !n.internal) console.log(`  phone (same Wi-Fi): http://${n.address}:${PORT}/?variant=A`);
});
