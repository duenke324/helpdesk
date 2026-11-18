// Servidor local para desenvolvimento: serve public/ e as funções de api/ (como na Vercel).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { loadEnv } from './env.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
loadEnv(root);
const PORT = Number(process.env.PORT) || 8282;
const PUBLIC_DIR = path.join(root, 'public');
const vercel = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
const headers = Object.fromEntries((vercel.headers.find((h) => h.source === '/(.*)')?.headers || []).map((h) => [h.key, h.value]));

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json; charset=utf-8', '.mp4': 'video/mp4',
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);

  const api = /^\/api\/([a-z-]+)$/.exec(url.pathname);
  if (api) {
    const file = path.join(root, 'api', `${api[1]}.js`);
    if (!fs.existsSync(file)) { res.statusCode = 404; return res.end('{"error":"Não encontrado"}'); }
    const mod = await import(pathToFileURL(file).href);
    return mod.default(req, res);
  }

  let pathname;
  try { pathname = decodeURIComponent(url.pathname); } catch { pathname = '/'; }
  let file = path.resolve(PUBLIC_DIR, '.' + pathname);
  if (!file.startsWith(PUBLIC_DIR + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    if (path.extname(pathname)) { res.statusCode = 404; return res.end('Não encontrado'); }
    file = path.join(PUBLIC_DIR, 'index.html');
  }
  res.setHeader('Content-Type', MIME[path.extname(file)] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-cache');
  fs.createReadStream(file).pipe(res);
});

server.listen(PORT, () => console.log(`HelpDesk (desenvolvimento) em http://localhost:${PORT}`));
