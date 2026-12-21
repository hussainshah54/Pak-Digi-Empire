/* Pak Digi Empire: static site server.
   This server only serves the site files. All data is stored in the hosted
   Supabase project, so there is no local database. */
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.zip': 'application/zip',
  '.txt': 'text/plain; charset=utf-8'
};

const BLOCKED = new Set(['server.js', 'supabase.txt', 'Github.txt', '.env', '.gitignore.txt']);
const BLOCKED_DIRS = ['data', 'local', '.git', '.cloud-attachments', '.freebuff', '.agents', '.claude', 'node_modules'];

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob: https://kjcvriawtczuwiyulndy.supabase.co; media-src 'self' blob: https://kjcvriawtczuwiyulndy.supabase.co; connect-src 'self' https://kjcvriawtczuwiyulndy.supabase.co; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'"
};

function textResponse(message, status) {
  return new Response(message, {
    status: status || 404,
    headers: Object.assign({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, SECURITY_HEADERS)
  });
}

function safePath(urlPath) {
  let decoded;
  try { decoded = decodeURIComponent(urlPath); } catch (err) { return null; }
  if (decoded.indexOf('\0') >= 0) return null;
  const rel = decoded.replace(/^\/+/, '');
  const parts = rel.split('/').filter(Boolean);
  if (!parts.length) return 'index.html';
  if (parts.some((p) => p === '..' || p.startsWith('.'))) return null;
  if (parts.length === 1 && BLOCKED.has(parts[0])) return null;
  if (BLOCKED_DIRS.indexOf(parts[0]) >= 0) return null;
  return parts.join('/');
}

const server = Bun.serve({
  port: PORT,
  hostname: HOST,
  async fetch(req) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return textResponse('Method not allowed', 405);
    const url = new URL(req.url);
    let rel = safePath(url.pathname);
    if (!rel) return textResponse('Not found', 404);
    if (rel.endsWith('/')) rel += 'index.html';
    const full = path.join(ROOT, rel);
    if (!full.startsWith(ROOT + path.sep) && full !== ROOT) return textResponse('Not found', 404);
    const file = Bun.file(full);
    if (!(await file.exists())) return textResponse('Not found', 404);
    const ext = path.extname(full).toLowerCase();
    const headers = Object.assign({
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=300'
    }, SECURITY_HEADERS);
    if (req.method === 'HEAD') return new Response(null, { status: 200, headers: headers });
    return new Response(file, { status: 200, headers: headers });
  }
});

console.log('Pak Digi Empire static site running at http://' + HOST + ':' + server.port);
console.log('Data is stored in the hosted Supabase project.');
