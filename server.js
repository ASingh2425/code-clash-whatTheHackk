// Runs the app on your laptop: node server.js. Vercel does not use this file.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

if (existsSync('.env')) process.loadEnvFile('.env');
const { default: helper } = await import('./api/helper.js');
const PUBLIC = /^\/(index\.html|styles\.css|sw\.js|icon\.svg|manifest\.webmanifest|src\/[\w-]+\.js)$/;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/helper') {
    let raw = '';
    for await (const chunk of req) { raw += chunk; if (raw.length > 50000) return req.destroy(); }
    try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = {}; }
    return helper(req, res);
  }
  const file = url.pathname === '/' ? '/index.html' : url.pathname;
  if (!PUBLIC.test(file)) { res.statusCode = 404; return res.end('Not found'); }
  try {
    res.setHeader('content-type', TYPES[path.extname(file)]);
    res.end(await readFile(path.join(import.meta.dirname, file)));
  } catch { res.statusCode = 404; res.end('Not found'); }
}).listen(process.env.PORT || 3000, () => console.log(`Open http://localhost:${process.env.PORT || 3000}`));
