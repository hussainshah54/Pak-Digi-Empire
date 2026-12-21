/* Pak Digi Empire: static site and secure payment server.
   Secrets are read only from server env vars. Never serve server files. */
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { serverConfig, createCheckoutSession, handleStripeWebhook, getCheckoutStatus, PaymentError } from './stripe-server.js';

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

const BLOCKED = new Set(['server.js', 'stripe-server.js', 'supabase.txt', 'Github.txt', '.env', '.env.example', '.gitignore.txt']);
const BLOCKED_DIRS = ['data', 'local', 'admin-site', '.git', '.cloud-attachments', '.freebuff', '.agents', '.claude', 'node_modules'];

const CSP = "default-src 'self'; script-src 'self' https://js.stripe.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob: https://kjcvriawtczuwiyulndy.supabase.co; media-src 'self' blob: https://kjcvriawtczuwiyulndy.supabase.co; connect-src 'self' https://kjcvriawtczuwiyulndy.supabase.co https://api.stripe.com; frame-src https://js.stripe.com https://hooks.stripe.com https://checkout.stripe.com; form-action 'self' https://checkout.stripe.com; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': CSP,
  'Cross-Origin-Opener-Policy': 'same-origin'
};

function isLocalHost(hostname) {
  return hostname === '127.0.0.1' || hostname === 'localhost' || hostname === '::1';
}

function requestIsHttps(req, url) {
  const forwarded = String(req.headers.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  return forwarded === 'https' || url.protocol === 'https:';
}

function securityHeadersFor(req, url) {
  const headers = Object.assign({}, SECURITY_HEADERS);
  if (!isLocalHost(url.hostname) && requestIsHttps(req, url)) {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  }
  if (!isLocalHost(url.hostname) && (process.env.NODE_ENV === 'production' || process.env.FORCE_HTTPS === '1')) {
    headers['Content-Security-Policy'] = CSP + "; upgrade-insecure-requests";
  }
  return headers;
}

function allowedOrigin(req) {
  const origin = req.headers.get('origin');
  if (!origin) return '';
  const siteOrigin = (() => { try { return new URL(String(process.env.SITE_URL || '')).origin; } catch (err) { return ''; } })();
  if (origin === siteOrigin) return origin;
  if (/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin)) return origin;
  return '';
}

function corsHeaders(req) {
  const origin = allowedOrigin(req);
  if (!origin) return {};
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Vary': 'Origin'
  };
}

function textResponse(message, status, extraHeaders) {
  return new Response(message, {
    status: status || 404,
    headers: Object.assign({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, SECURITY_HEADERS, extraHeaders || {})
  });
}

function jsonResponse(data, status, extraHeaders) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, SECURITY_HEADERS, extraHeaders || {})
  });
}

function apiErrorResponse(err, req) {
  const extra = corsHeaders(req);
  if (err instanceof PaymentError) {
    return jsonResponse({ error: err.code, message: err.message, fields: err.fields || {} }, err.status, extra);
  }
  console.error('Unhandled API error', err && err.name ? err.name : 'Error');
  return jsonResponse({ error: 'server_error', message: 'Something went wrong. Try again.' }, 500, extra);
}

async function readTextBody(req, maximum) {
  const declared = Number(req.headers.get('content-length') || 0);
  if (Number.isFinite(declared) && declared > maximum) throw new PaymentError(413, 'too_large', 'Request is too large.');
  const text = await req.text();
  if (text.length > maximum) throw new PaymentError(413, 'too_large', 'Request is too large.');
  return text;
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
    const url = new URL(req.url);
    if (!isLocalHost(url.hostname) && (process.env.NODE_ENV === 'production' || process.env.FORCE_HTTPS === '1') && !requestIsHttps(req, url)) {
      return new Response(null, { status: 308, headers: { Location: 'https://' + url.host + url.pathname + url.search } });
    }

    if (url.pathname === '/api/create-checkout-session' || url.pathname === '/api/webhooks/payment' || url.pathname === '/api/checkout-status' || url.pathname.startsWith('/api/')) {
      if (req.method === 'OPTIONS') {
        const origin = allowedOrigin(req);
        if (!origin) return textResponse('Origin not allowed', 403);
        return new Response(null, { status: 204, headers: Object.assign({ 'Cache-Control': 'no-store' }, SECURITY_HEADERS, corsHeaders(req)) });
      }
      const cors = corsHeaders(req);
      try {
        if (url.pathname === '/api/create-checkout-session') {
          if (req.method !== 'POST') return jsonResponse({ error: 'method', message: 'Method not allowed.' }, 405, Object.assign({ Allow: 'POST' }, cors));
          const raw = await readTextBody(req, 65536);
          let body;
          try { body = JSON.parse(raw); } catch (err) { throw new PaymentError(400, 'bad_json', 'Invalid checkout request.'); }
          const result = await createCheckoutSession(serverConfig(), body, req.headers.get('authorization'));
          return jsonResponse(result, 200, cors);
        }
        if (url.pathname === '/api/webhooks/payment') {
          if (req.method !== 'POST') return jsonResponse({ error: 'method', message: 'Method not allowed.' }, 405, Object.assign({ Allow: 'POST' }, cors));
          const raw = await readTextBody(req, 524288);
          const result = await handleStripeWebhook(serverConfig(), raw, req.headers.get('stripe-signature') || '');
          return jsonResponse(result, 200, cors);
        }
        if (url.pathname === '/api/checkout-status') {
          if (req.method !== 'GET') return jsonResponse({ error: 'method', message: 'Method not allowed.' }, 405, Object.assign({ Allow: 'GET' }, cors));
          const result = await getCheckoutStatus(serverConfig(), url.searchParams.get('session_id') || '');
          return jsonResponse(result, 200, cors);
        }
        return jsonResponse({ error: 'missing', message: 'API route not found.' }, 404, cors);
      } catch (err) {
        return apiErrorResponse(err, req);
      }
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') return textResponse('Method not allowed', 405);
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
    }, securityHeadersFor(req, url));
    if (req.method === 'HEAD') return new Response(null, { status: 200, headers: headers });
    return new Response(file, { status: 200, headers: headers });
  }
});

console.log('Pak Digi Empire site running at http://' + HOST + ':' + server.port);
console.log('Secure checkout routes are on /api/create-checkout-session and /api/webhooks/payment.');
