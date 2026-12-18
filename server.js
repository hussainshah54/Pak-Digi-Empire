/* Pak Digi Empire: local site server (Bun + built-in SQLite).
   Shared accounts, products, uploads, orders and payment checks for every
   account. Run with: bun server.js  Then open http://127.0.0.1:3000 */

import { Database } from 'bun:sqlite';
import { createHmac, createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';

const ROOT = import.meta.dir;
const DATA_DIR = process.env.PDE_DATA_DIR ? path.resolve(process.env.PDE_DATA_DIR) : path.join(ROOT, 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'pde.db');
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1';
const SESSION_DAYS = 30;

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const db = new Database(DB_PATH);
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    username TEXT NOT NULL UNIQUE,
    pass_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'buyer',
    status TEXT NOT NULL DEFAULT 'active',
    joined TEXT NOT NULL,
    last_login TEXT,
    password_changed TEXT,
    phone TEXT DEFAULT '',
    city TEXT DEFAULT '',
    country TEXT DEFAULT '',
    currency TEXT NOT NULL DEFAULT 'PKR',
    bio TEXT DEFAULT '',
    website TEXT DEFAULT '',
    instagram TEXT DEFAULT '',
    x TEXT DEFAULT '',
    avatar TEXT DEFAULT '',
    two_step INTEGER NOT NULL DEFAULT 0,
    totp_secret TEXT DEFAULT '',
    pending_secret TEXT DEFAULT '',
    backup_codes TEXT DEFAULT '[]',
    failed_logins INTEGER NOT NULL DEFAULT 0,
    locked_until TEXT
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS login_challenges (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    created_at TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    owner_email TEXT,
    status TEXT NOT NULL DEFAULT 'published',
    sort INTEGER NOT NULL DEFAULT 1000,
    data TEXT NOT NULL,
    created_at TEXT,
    updated_at TEXT
  );
  CREATE TABLE IF NOT EXISTS payment_methods (
    id TEXT PRIMARY KEY,
    user_email TEXT NOT NULL,
    type TEXT NOT NULL,
    brand TEXT NOT NULL,
    holder TEXT NOT NULL,
    last4 TEXT NOT NULL,
    expiry TEXT DEFAULT '',
    is_default INTEGER NOT NULL DEFAULT 0,
    added_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    user_email TEXT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT DEFAULT '',
    items TEXT NOT NULL,
    subtotal INTEGER NOT NULL,
    discount INTEGER NOT NULL DEFAULT 0,
    promo TEXT DEFAULT '',
    total INTEGER NOT NULL,
    payment_type TEXT NOT NULL,
    payment_label TEXT NOT NULL,
    payment_ref TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL,
    date_label TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS signup_verifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL,
    username TEXT NOT NULL,
    pass_hash TEXT NOT NULL,
    code_hash TEXT NOT NULL DEFAULT '',
    verified_at TEXT,
    token_hash TEXT,
    expires_at TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    resend_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    last_sent_at TEXT NOT NULL
  );
`);
const userColumns = db.query('PRAGMA table_info(users)').all().map((c) => c.name);
if (!userColumns.includes('currency')) db.exec("ALTER TABLE users ADD COLUMN currency TEXT NOT NULL DEFAULT 'PKR'");

/* ---------- Seed built-in catalog ---------- */
(function seedCatalog() {
  const file = path.join(ROOT, 'seed-products.json');
  if (!fs.existsSync(file)) return;
  let seeds = [];
  try { seeds = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (err) { return; }
  if (!Array.isArray(seeds)) return;
  const now = new Date().toISOString();
  const insert = db.query('INSERT OR IGNORE INTO products (id, owner_email, status, sort, data, created_at, updated_at) VALUES (?, NULL, ?, ?, ?, ?, ?)');
  seeds.forEach((p, i) => {
    if (!p || typeof p.id !== 'string') return;
    insert.run(p.id, 'published', i + 1, JSON.stringify(p), now, now);
  });
})();

/* ---------- Small helpers ---------- */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[a-z0-9._]{3,20}$/;
const HANDLE_RE = /^[A-Za-z0-9._]{1,30}$/;
const X_HANDLE_RE = /^[A-Za-z0-9._]{1,15}$/;
const PROMO_CODES = { EMPIRE30: 30 };
const GIFT_ID = 'content-calendar-2027';
const GIFT_THRESHOLD = 5000;
const CATEGORY_TREE = [
  { name: 'Accessories', digital: false, subcategories: [
    { name: 'Hats & Caps', digital: false }, { name: 'Belts & Suspenders', digital: false }, { name: 'Hair Accessories', digital: false },
    { name: 'Scarves & Wraps', digital: false }, { name: 'Sunglasses & Eyewear', digital: false }, { name: 'Gloves & Mittens', digital: false },
    { name: 'Keychains & Lanyards', digital: false }, { name: 'Umbrellas', digital: false }
  ] },
  { name: 'Art & Collectibles', digital: false, subcategories: [
    { name: 'Digital Art', digital: true }, { name: 'Graphics & Design', digital: true }, { name: 'Photos & Videos', digital: true },
    { name: 'Art & Crafts', digital: false }, { name: 'Prints', digital: false }, { name: 'Painting', digital: false },
    { name: 'Sculpture', digital: false }, { name: 'Collectibles', digital: false }, { name: 'Artist Trading Cards', digital: false }
  ] },
  { name: 'Bags & Purses', digital: false, subcategories: [
    { name: 'Bags', digital: false }, { name: 'Handbags', digital: false }, { name: 'Tote Bags', digital: false },
    { name: 'Backpacks', digital: false }, { name: 'Purses & Wallets', digital: false }, { name: 'Travel Bags', digital: false }
  ] },
  { name: 'Bath & Beauty', digital: false, subcategories: [
    { name: 'Makeup', digital: false }, { name: 'Beauty & Care', digital: false }, { name: 'Skincare', digital: false },
    { name: 'Hair Care', digital: false }, { name: 'Bath Products', digital: false }, { name: 'Fragrance', digital: false },
    { name: 'Nail Care', digital: false }, { name: 'Beauty Tools', digital: false }
  ] },
  { name: 'Books, Films & Music', digital: false, subcategories: [
    { name: 'Ebooks', digital: true }, { name: 'Courses', digital: true }, { name: 'Music & Audio', digital: true },
    { name: 'Books', digital: false }, { name: 'Movies', digital: false }, { name: 'Sheet Music', digital: false }, { name: 'Vinyl & CDs', digital: false }
  ] },
  { name: 'Clothing', digital: false, subcategories: [
    { name: 'Tops & Tees', digital: false }, { name: 'Dresses', digital: false }, { name: 'Pants & Shorts', digital: false },
    { name: 'Outerwear', digital: false }, { name: 'Activewear', digital: false }, { name: 'Underwear & Sleepwear', digital: false },
    { name: 'Swimwear', digital: false }, { name: 'Formal Wear', digital: false }, { name: 'Costumes', digital: false }
  ] },
  { name: 'Craft Supplies & Tools', digital: false, subcategories: [
    { name: 'Fonts', digital: true }, { name: 'Craft Supplies', digital: false }, { name: 'Craft Tools', digital: false },
    { name: 'Fabric & Sewing', digital: false }, { name: 'Paper Crafts', digital: false }, { name: 'Beads & Jewellery Making', digital: false },
    { name: 'Yarn & Fibre', digital: false }
  ] },
  { name: 'Electronics & Accessories', digital: false, subcategories: [
    { name: 'Digital Tools', digital: true }, { name: 'Apps', digital: true }, { name: 'Websites', digital: true },
    { name: 'Electronics', digital: false }, { name: 'Phone Accessories', digital: false }, { name: 'Computer Accessories', digital: false },
    { name: 'Audio & Video Equipment', digital: false }
  ] },
  { name: 'Gifts', digital: false, subcategories: [
    { name: 'Bundles', digital: true }, { name: 'Gift Cards', digital: true }, { name: 'Gift Sets', digital: false },
    { name: 'Gift Boxes', digital: false }, { name: 'Occasion Gifts', digital: false }
  ] },
  { name: 'Home & Living', digital: false, subcategories: [
    { name: 'Home & Decor', digital: false }, { name: 'Furniture', digital: false }, { name: 'Kitchen & Dining', digital: false },
    { name: 'Bedding & Bath', digital: false }, { name: 'Lighting', digital: false }, { name: 'Wall Decor', digital: false },
    { name: 'Storage & Organisation', digital: false }
  ] },
  { name: 'Jewellery', digital: false, subcategories: [
    { name: 'Necklaces', digital: false }, { name: 'Rings', digital: false }, { name: 'Earrings', digital: false },
    { name: 'Bracelets & Anklets', digital: false }, { name: 'Brooches & Pins', digital: false }, { name: 'Jewellery Sets', digital: false },
    { name: 'Hair Jewellery', digital: false }
  ] },
  { name: 'Kids & Baby', digital: false, subcategories: [
    { name: 'Baby Clothing', digital: false }, { name: 'Kids Clothing', digital: false }, { name: 'Baby Accessories', digital: false },
    { name: 'Nursery Decor', digital: false }, { name: 'Toys for Kids', digital: false }, { name: 'Educational Toys', digital: false }
  ] },
  { name: 'Paper & Party Supplies', digital: false, subcategories: [
    { name: 'Templates', digital: true }, { name: 'Invitations & Cards', digital: true }, { name: 'Party Decor', digital: false },
    { name: 'Wrapping & Packaging', digital: false }, { name: 'Stationery', digital: false }, { name: 'Calendars & Planners', digital: false }
  ] },
  { name: 'Pet Supplies', digital: false, subcategories: [
    { name: 'Pet Clothing', digital: false }, { name: 'Pet Toys', digital: false }, { name: 'Pet Beds & Furniture', digital: false },
    { name: 'Pet Feeding', digital: false }, { name: 'Pet Accessories', digital: false }, { name: 'Pet Care', digital: false }
  ] },
  { name: 'Shoes', digital: false, subcategories: [
    { name: 'Sneakers', digital: false }, { name: 'Boots', digital: false }, { name: 'Sandals', digital: false },
    { name: 'Heels', digital: false }, { name: 'Flats', digital: false }, { name: "Men's Shoes", digital: false },
    { name: "Women's Shoes", digital: false }, { name: 'Shoe Care', digital: false }
  ] },
  { name: 'Toys & Games', digital: false, subcategories: [
    { name: 'Toys', digital: false }, { name: 'Board Games & Puzzles', digital: false }, { name: 'Dolls & Miniatures', digital: false },
    { name: 'Learning Toys', digital: false }, { name: 'Outdoor Play', digital: false }, { name: 'Sports & Fitness', digital: false }
  ] },
  { name: 'Weddings', digital: false, subcategories: [
    { name: 'Wedding Clothing', digital: false }, { name: 'Wedding Jewellery', digital: false }, { name: 'Wedding Decor', digital: false },
    { name: 'Wedding Invitations', digital: true }, { name: 'Bridal Accessories', digital: false }, { name: 'Wedding Favours', digital: false }
  ] }
];
const CATEGORY_ALIASES = { Clothes: 'Clothing', Fashion: 'Clothing', Tools: 'Digital Tools' };
const CATEGORIES = [];
CATEGORY_TREE.forEach((group) => {
  if (CATEGORIES.indexOf(group.name) < 0) CATEGORIES.push(group.name);
  group.subcategories.forEach((sub) => { if (CATEGORIES.indexOf(sub.name) < 0) CATEGORIES.push(sub.name); });
});
function normalizeCategory(value) {
  const raw = String(value == null ? '' : value).trim();
  return CATEGORY_ALIASES[raw] || raw;
}
function categoryInfo(value) {
  const name = normalizeCategory(value);
  for (let i = 0; i < CATEGORY_TREE.length; i += 1) {
    const group = CATEGORY_TREE[i];
    if (group.name === name) return { name: group.name, group: group.name, digital: !!group.digital };
    for (let j = 0; j < group.subcategories.length; j += 1) {
      const sub = group.subcategories[j];
      if (sub.name === name) return { name: sub.name, group: group.name, digital: !!sub.digital };
    }
  }
  return null;
}
function isDigitalCategory(value) {
  const info = categoryInfo(value);
  return !!(info && info.digital);
}
const COUNTRY_CURRENCY = {
  'Pakistan': 'PKR', 'United States': 'USD', 'United Kingdom': 'GBP', 'Canada': 'CAD', 'Australia': 'AUD',
  'United Arab Emirates': 'AED', 'Saudi Arabia': 'SAR', 'Qatar': 'QAR', 'Kuwait': 'KWD', 'Oman': 'OMR',
  'India': 'INR', 'Bangladesh': 'BDT', 'Sri Lanka': 'LKR', 'Nepal': 'NPR', 'China': 'CNY',
  'Japan': 'JPY', 'South Korea': 'KRW', 'Singapore': 'SGD', 'Malaysia': 'MYR', 'Indonesia': 'IDR',
  'Turkey': 'TRY', 'Germany': 'EUR', 'France': 'EUR', 'Spain': 'EUR', 'Italy': 'EUR',
  'Netherlands': 'EUR', 'Ireland': 'EUR', 'Portugal': 'EUR', 'Sweden': 'SEK', 'Norway': 'NOK',
  'Switzerland': 'CHF', 'Poland': 'PLN', 'South Africa': 'ZAR', 'Nigeria': 'NGN', 'Kenya': 'KES',
  'Egypt': 'EGP', 'Brazil': 'BRL', 'Mexico': 'MXN', 'Argentina': 'ARS', 'New Zealand': 'NZD',
  'Other': 'USD'
};
const currencyForCountry = (country) => COUNTRY_CURRENCY[country] || 'PKR';
const THEME_NAMES = ['violet', 'lavender', 'blush', 'cloud', 'ink'];
function themeForCategory(category) {
  const text = String(category || '');
  let sum = 0;
  for (let i = 0; i < text.length; i += 1) sum += text.charCodeAt(i);
  return THEME_NAMES[sum % THEME_NAMES.length];
}
const ALLOWED_IMAGE = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
const ALLOWED_FILE_EXT = ['pdf', 'zip', 'rar', 'docx', 'xlsx', 'pptx', 'key', 'fig', 'psd', 'mp4', 'png', 'jpg', 'jpeg', 'webp'];
const IMAGE_MAX = 2 * 1024 * 1024;
const AVATAR_MAX = 400 * 1024;
const FILE_MAX = 50 * 1024 * 1024;

const sha256 = (text) => createHash('sha256').update(String(text)).digest('hex');
const safeEqual = (a, b) => {
  const left = Buffer.from(String(a || ''));
  const right = Buffer.from(String(b || ''));
  return left.length === right.length && timingSafeEqual(left, right);
};

async function sendVerificationEmail(email, code) {
  const key = String(process.env.RESEND_API_KEY || '').trim();
  const from = String(process.env.MAIL_FROM || 'Pak Digi Empire <onboarding@resend.dev>').trim();
  const text = 'Your Pak Digi Empire verification code is ' + code + '.\n\nEnter this code on the sign up page. The code expires in 10 minutes.\n\nIf you did not ask for this code, ignore this email.';
  if (!key) {
    try { fs.appendFileSync(path.join(DATA_DIR, 'outbox.log'), '[' + new Date().toISOString() + '] To: ' + email + ' Code: ' + code + '\n'); } catch (err) { /* ignore */ }
    console.log('Email is not set up. Verification code for ' + email + ': ' + code);
    return { ok: true, dev: true };
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from, to: [email], subject: 'Your Pak Digi Empire verification code', text,
        html: '<p>Your Pak Digi Empire verification code is <strong style="font-size:22px;letter-spacing:3px">' + code + '</strong>.</p><p>Enter this code on the sign up page. The code expires in 10 minutes.</p><p>If you did not ask for this code, ignore this email.</p>'
      })
    });
    if (!res.ok) {
      console.error('Email send failed', res.status, await res.text().catch(() => ''));
      return { ok: false };
    }
    return { ok: true, dev: false };
  } catch (err) {
    console.error('Email send failed', err && err.message ? err.message : err);
    return { ok: false };
  }
}
const digitsOf = (value) => String(value || '').replace(/\D/g, '');
const clean = (value, max) => String(value == null ? '' : value).trim().replace(/\s+/g, ' ').slice(0, max);

function luhnValid(value) {
  const digits = digitsOf(value);
  if (digits.length < 12) return false;
  let sum = 0;
  let alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
    alt = !alt;
  }
  return sum % 10 === 0;
}
function cardBrandOf(value) {
  const d = digitsOf(value);
  if (/^4/.test(d)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'Mastercard';
  if (/^3[47]/.test(d)) return 'Amex';
  if (/^6/.test(d)) return 'UnionPay';
  return 'Card';
}
function expiryIsFuture(value) {
  const m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(String(value || '').trim());
  if (!m) return false;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  const now = new Date();
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32Encode(buf) {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const b of buf) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += BASE32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32[(value << (5 - bits)) & 31];
  return out;
}
function base32Decode(text) {
  const str = String(text || '').toUpperCase().replace(/=+$/, '').replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of str) {
    const idx = BASE32.indexOf(ch);
    if (idx < 0) return Buffer.alloc(0);
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}
function totpCode(secret, offset) {
  const key = base32Decode(secret);
  if (!key.length) return '';
  const counter = Math.floor(Date.now() / 1000 / 30) + (offset || 0);
  const msg = Buffer.alloc(8);
  msg.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  msg.writeUInt32BE(counter >>> 0, 4);
  const h = createHmac('sha1', key).update(msg).digest();
  const start = h[h.length - 1] & 0xf;
  const num = (h.readUInt32BE(start) & 0x7fffffff) % 1000000;
  return String(num).padStart(6, '0');
}
function verifyTotp(secret, code) {
  const value = String(code || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(value) || !secret) return false;
  for (const off of [-1, 0, 1]) {
    const expected = Buffer.from(totpCode(secret, off));
    const given = Buffer.from(value);
    if (expected.length === given.length && timingSafeEqual(expected, given)) return true;
  }
  return false;
}
function normBackupCode(code) {
  return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}
function makeBackupCodes(count) {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const codes = [];
  for (let i = 0; i < count; i++) {
    let part = '';
    for (let j = 0; j < 8; j++) part += chars[randomBytes(1)[0] % chars.length];
    codes.push(part.slice(0, 4) + '-' + part.slice(4));
  }
  return codes;
}

const DUMMY_HASH = await Bun.password.hash('not-a-real-password-123');

/* ---------- HTTP helpers ---------- */
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'same-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
};

function json(data, status, extraHeaders) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, SECURITY_HEADERS, extraHeaders || {})
  });
}
function fail(status, code, message, fields) {
  return json({ error: code, message: message || 'Something went wrong.', fields: fields || undefined }, status);
}
function parseCookies(req) {
  const out = {};
  const raw = req.headers.get('cookie') || '';
  raw.split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i < 0) return;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}
function sessionCookie(token) {
  return 'pde_session=' + token + '; HttpOnly; SameSite=Lax; Path=/; Max-Age=' + (SESSION_DAYS * 86400);
}
function clearSessionCookie() {
  return 'pde_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0';
}
function createSession(userId) {
  const token = randomBytes(32).toString('base64url');
  const now = Date.now();
  db.query('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(
    sha256(token), userId, new Date(now).toISOString(), new Date(now + SESSION_DAYS * 86400000).toISOString()
  );
  return { token, cookie: sessionCookie(token) };
}
function getSession(req) {
  const cookies = parseCookies(req);
  const token = cookies.pde_session;
  if (!token) return null;
  const tokenHash = sha256(token);
  const row = db.query('SELECT s.token_hash, s.expires_at AS s_expires, u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?').get(tokenHash);
  if (!row) return null;
  if (new Date(row.s_expires).getTime() < Date.now()) {
    db.query('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  if (row.status !== 'active') {
    db.query('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  row.sessionTokenHash = row.token_hash;
  return row;
}
async function readJson(req, maxBytes) {
  const limit = maxBytes || 600 * 1024;
  const len = Number(req.headers.get('content-length') || 0);
  if (len > limit) return null;
  try {
    const text = await req.text();
    if (text.length > limit) return null;
    const data = JSON.parse(text);
    return data && typeof data === 'object' ? data : null;
  } catch (err) {
    return null;
  }
}

/* Simple in-memory limits for repeated tries from one address. */
const rateBuckets = new Map();
function rateLimited(req, key, max, windowMs) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
  const k = key + ':' + ip;
  const now = Date.now();
  let bucket = rateBuckets.get(k);
  if (!bucket || bucket.reset < now) {
    bucket = { count: 0, reset: now + windowMs };
    rateBuckets.set(k, bucket);
  }
  bucket.count += 1;
  if (rateBuckets.size > 5000) rateBuckets.clear();
  return bucket.count > max;
}

/* ---------- Upload helpers ---------- */
function uploadPath(urlOrName) {
  if (typeof urlOrName !== 'string' || !urlOrName.startsWith('/uploads/')) return null;
  const name = path.basename(urlOrName);
  if (!/^[a-z0-9._-]+$/i.test(name)) return null;
  return path.join(UPLOAD_DIR, name);
}
function deleteUpload(url) {
  const full = uploadPath(url);
  if (!full) return;
  try { if (fs.existsSync(full)) fs.unlinkSync(full); } catch (err) { /* ignore */ }
}
function saveUpload(bytes, ext, prefix) {
  const name = prefix + '-' + Date.now().toString(36) + '-' + randomBytes(6).toString('hex') + '.' + ext;
  fs.writeFileSync(path.join(UPLOAD_DIR, name), bytes);
  return '/uploads/' + name;
}
function imageExtFromBytes(bytes) {
  if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'png';
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
  if (bytes.length >= 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return '';
}
function saveImageUpload(bytes, prefix) {
  const ext = imageExtFromBytes(bytes);
  if (!ext) return null;
  return saveUpload(bytes, ext, prefix);
}

/* ---------- Product mapping ---------- */
function parseData(row) {
  try { return JSON.parse(row.data) || {}; } catch (err) { return {}; }
}
(function normalizeStoredCategories() {
  const rows = db.query('SELECT id, data FROM products').all();
  const update = db.query('UPDATE products SET data = ? WHERE id = ?');
  rows.forEach((row) => {
    const d = parseData(row);
    if (!d || typeof d.category !== 'string') return;
    const next = normalizeCategory(d.category);
    if (next !== d.category) {
      d.category = next;
      update.run(JSON.stringify(d), row.id);
    }
  });
})();
function codeFromTitle(title) {
  return String(title || '').replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'DG';
}
function listingToCard(row, index) {
  const d = parseData(row);
  if (!d.title) return null;
  const category = normalizeCategory(d.category);
  if (!categoryInfo(category)) return null;
  const price = Math.max(0, Math.round(Number(d.price) || 0));
  const includes = Array.isArray(d.includes) && d.includes.length ? d.includes.filter((x) => typeof x === 'string') : ['Digital download', d.format || 'File download'];
  const file = d.file && typeof d.file.name === 'string' ? { name: d.file.name, size: Number(d.file.size) || 0, type: d.file.type || '' } : null;
  return {
    id: row.id, code: codeFromTitle(d.title), title: d.title, category, cover: 'custom', theme: themeForCategory(category),
    price, featured: -1000 + (index || 0), date: 100 + (index || 0),
    tagline: d.tagline || '', description: d.description || '',
    includes, highlights: includes.slice(0, 3), audience: 'creators and small teams',
    format: d.format || 'Digital download', tools: 'any device',
    licenseIncluded: d.commercial === true, commercialExtra: 0,
    image: typeof d.image === 'string' ? d.image : '',
    file, hasFile: !!(d.filePath && fs.existsSync(path.join(UPLOAD_DIR, path.basename(d.filePath)))),
    seller: true
  };
}
function publishedCards() {
  const rows = db.query("SELECT * FROM products WHERE status = 'published' ORDER BY sort ASC, created_at ASC").all();
  const cards = [];
  let sellerIndex = 0;
  rows.forEach((row) => {
    if (row.owner_email) {
      const card = listingToCard(row, sellerIndex);
      if (card) { cards.push(card); sellerIndex += 1; }
    } else {
      const d = parseData(row);
      if (d && typeof d.id === 'string' && typeof d.title === 'string') {
        d.hasFile = !!(d.filePath && fs.existsSync(path.join(UPLOAD_DIR, path.basename(d.filePath))));
        cards.push(d);
      }
    }
  });
  return cards;
}
function listingForClient(row) {
  const d = parseData(row);
  return {
    id: row.id, status: row.status, title: d.title || '', category: normalizeCategory(d.category) || 'Templates', format: d.format || '',
    price: Number(d.price) || 0, tagline: d.tagline || '', description: d.description || '',
    includes: Array.isArray(d.includes) ? d.includes : [], commercial: d.commercial === true,
    image: d.image || '', file: d.file || null, createdAt: row.created_at || '', updatedAt: row.updated_at || ''
  };
}

/* ---------- Users & payment methods ---------- */
function paymentMethodsFor(email) {
  return db.query('SELECT * FROM payment_methods WHERE user_email = ? ORDER BY is_default DESC, added_at ASC').all(email)
    .map((r) => ({ id: r.id, type: r.type, brand: r.brand, holder: r.holder, last4: r.last4, expiry: r.expiry, default: !!r.is_default }));
}
function userPayload(row) {
  if (!row) return null;
  return {
    id: row.id, name: row.name, email: row.email, username: row.username,
    role: row.role === 'seller' ? 'seller' : 'buyer', status: row.status,
    joined: row.joined || '', lastLogin: row.last_login || '', passwordChanged: row.password_changed || '',
    phone: row.phone || '', city: row.city || '', country: row.country || '', currency: row.currency || currencyForCountry(row.country || ''), bio: row.bio || '',
    website: row.website || '', instagram: row.instagram || '', x: row.x || '', avatar: row.avatar || '',
    twoStep: !!row.two_step, hasAuthenticator: !!row.totp_secret,
    paymentMethods: paymentMethodsFor(row.email)
  };
}
function getUserRow(id) {
  return db.query('SELECT * FROM users WHERE id = ?').get(id);
}
function addPaymentMethod(email, holderName, method, makeDefault) {
  const existing = db.query('SELECT * FROM payment_methods WHERE user_email = ?').all(email);
  if (existing.some((m) => m.type === method.type && m.brand === method.brand && m.last4 === method.last4)) return null;
  const id = 'pm-' + randomBytes(5).toString('hex');
  const isDefault = makeDefault || existing.length === 0 ? 1 : 0;
  if (isDefault) db.query('UPDATE payment_methods SET is_default = 0 WHERE user_email = ?').run(email);
  db.query('INSERT INTO payment_methods (id, user_email, type, brand, holder, last4, expiry, is_default, added_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    id, email, method.type, method.brand, holderName, method.last4, method.expiry || '', isDefault, new Date().toISOString()
  );
  return id;
}
function consumeBackupCode(user, code) {
  const normalized = normBackupCode(code);
  if (normalized.length < 6) return false;
  let hashes = [];
  try { hashes = JSON.parse(user.backup_codes || '[]'); } catch (err) { hashes = []; }
  if (!Array.isArray(hashes) || !hashes.length) return false;
  const target = sha256(normalized);
  const idx = hashes.indexOf(target);
  if (idx < 0) return false;
  hashes.splice(idx, 1);
  db.query('UPDATE users SET backup_codes = ? WHERE id = ?').run(JSON.stringify(hashes), user.id);
  return true;
}

/* ---------- Orders ---------- */
function normalizeLicense(p, license) {
  if (p.licenseIncluded) return 'commercial';
  return license === 'commercial' && Number(p.commercialExtra) > 0 ? 'commercial' : 'personal';
}
function licenseLabel(p, license) {
  return p.licenseIncluded ? 'Commercial license included' : (license === 'commercial' ? 'Commercial license' : 'Personal license');
}
function unitPrice(p, license) {
  return p.licenseIncluded ? Number(p.price) : Number(p.price) + (license === 'commercial' ? Number(p.commercialExtra || 0) : 0);
}
function orderPayload(row) {
  let items = [];
  try { items = JSON.parse(row.items || '[]'); } catch (err) { items = []; }
  return {
    id: row.id, date: row.date_label, createdAt: row.created_at, name: row.name, email: row.email, phone: row.phone || '',
    items, subtotal: row.subtotal, discount: row.discount, promo: row.promo || '', total: row.total,
    payment: row.payment_label, paymentType: row.payment_type, paymentRef: row.payment_ref || '', status: row.status
  };
}
function makeOrderId() {
  for (let i = 0; i < 20; i++) {
    const id = 'PDE-' + String(Math.floor(100000 + Math.random() * 900000));
    if (!db.query('SELECT id FROM orders WHERE id = ?').get(id)) return id;
  }
  return 'PDE-' + Date.now().toString(36).toUpperCase();
}

/* ---------- API routes ---------- */
const routes = [];
function on(method, pattern, handler) {
  const re = new RegExp('^' + pattern.replace(/:[a-zA-Z]+/g, (m) => '(?<' + m.slice(1) + '>[^/]+)') + '$');
  routes.push({ method, re, handler });
}

on('GET', '/api/health', () => json({ ok: true }));

/* Account creation in three steps: start, verify email, complete profile. */
on('POST', '/api/auth/signup/start', async (req) => {
  if (rateLimited(req, 'signup', 20, 10 * 60 * 1000)) return fail(429, 'rate', 'Too many sign up tries from this address. Try again later.');
  const b = await readJson(req);
  if (!b) return fail(400, 'bad_json', 'Invalid request.');
  const email = clean(b.email, 120).toLowerCase();
  const username = clean(b.username, 30).toLowerCase().replace(/^@+/, '');
  const password = String(b.password || '');
  const fields = {};
  if (!EMAIL_RE.test(email)) fields.email = 'Enter a valid email, like you@example.com.';
  if (!USERNAME_RE.test(username)) fields.username = 'Use 3 to 20 letters, numbers, dots or underscores.';
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) fields.password = 'Use 8 or more characters with a letter and a number.';
  if (password.length > 128) fields.password = 'Keep the password to 128 characters or less.';
  if (Object.keys(fields).length) return fail(422, 'invalid', 'Please check the marked fields.', fields);
  if (db.query('SELECT id FROM users WHERE email = ?').get(email)) {
    return fail(409, 'email_taken', 'An account with this email already exists. Sign in instead.', { email: 'An account with this email already exists. Sign in instead.' });
  }
  if (db.query('SELECT id FROM users WHERE username = ?').get(username)) {
    return fail(409, 'username_taken', 'That username is already taken. Try another.', { username: 'That username is already taken. Try another.' });
  }
  const hash = await Bun.password.hash(password);
  const code = String(randomInt(100000, 1000000));
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  db.query('DELETE FROM signup_verifications WHERE expires_at < ?').run(nowIso);
  db.query('DELETE FROM signup_verifications WHERE email = ? OR username = ?').run(email, username);
  db.query('INSERT INTO signup_verifications (email, username, pass_hash, code_hash, expires_at, attempts, created_at, resend_count, last_sent_at) VALUES (?, ?, ?, ?, ?, 0, ?, 0, ?)').run(
    email, username, hash, sha256(code), new Date(now + 10 * 60 * 1000).toISOString(), nowIso, nowIso
  );
  const sent = await sendVerificationEmail(email, code);
  if (!sent.ok) {
    db.query('DELETE FROM signup_verifications WHERE email = ?').run(email);
    return fail(502, 'mail', 'Could not send the verification email. Try again later.');
  }
  const out = { step: 'verify', email, expiresIn: 600 };
  if (sent.dev) out.devCode = code;
  return json(out, 201);
});

on('POST', '/api/auth/signup/resend', async (req) => {
  if (rateLimited(req, 'signup_resend', 10, 10 * 60 * 1000)) return fail(429, 'rate', 'Too many code requests. Wait a few minutes and try again.');
  const b = await readJson(req);
  if (!b) return fail(400, 'bad_json', 'Invalid request.');
  const email = clean(b.email, 120).toLowerCase();
  if (!EMAIL_RE.test(email)) return fail(422, 'invalid', 'Enter a valid email, like you@example.com.', { email: 'Enter a valid email, like you@example.com.' });
  const row = db.query('SELECT * FROM signup_verifications WHERE email = ? ORDER BY id DESC LIMIT 1').get(email);
  if (!row) return fail(404, 'missing', 'Start the sign up again from step 1.', { email: 'Start the sign up again from step 1.' });
  if (row.verified_at) return fail(409, 'verified', 'This email is already verified. Continue to step 3.');
  const now = Date.now();
  if (row.last_sent_at && now - new Date(row.last_sent_at).getTime() < 25 * 1000) {
    return fail(429, 'wait', 'Wait a few seconds before you ask for a new code.');
  }
  const code = String(randomInt(100000, 1000000));
  const nowIso = new Date(now).toISOString();
  db.query('UPDATE signup_verifications SET code_hash = ?, expires_at = ?, attempts = 0, resend_count = resend_count + 1, last_sent_at = ? WHERE id = ?').run(
    sha256(code), new Date(now + 10 * 60 * 1000).toISOString(), nowIso, row.id
  );
  const sent = await sendVerificationEmail(email, code);
  if (!sent.ok) return fail(502, 'mail', 'Could not send the verification email. Try again later.');
  const out = { step: 'verify', email, expiresIn: 600 };
  if (sent.dev) out.devCode = code;
  return json(out);
});

on('POST', '/api/auth/signup/verify', async (req) => {
  if (rateLimited(req, 'signup_verify', 30, 10 * 60 * 1000)) return fail(429, 'rate', 'Too many code checks. Wait a few minutes and try again.');
  const b = await readJson(req);
  if (!b) return fail(400, 'bad_json', 'Invalid request.');
  const email = clean(b.email, 120).toLowerCase();
  const code = String(b.code || '').replace(/\s+/g, '');
  if (!EMAIL_RE.test(email)) return fail(422, 'invalid', 'Start the sign up again from step 1.');
  if (!/^\d{6}$/.test(code)) return fail(422, 'invalid', 'Enter the 6 digit code from your email.', { code: 'Enter the 6 digit code from your email.' });
  const row = db.query('SELECT * FROM signup_verifications WHERE email = ? ORDER BY id DESC LIMIT 1').get(email);
  if (!row) return fail(404, 'missing', 'Start the sign up again from step 1.', { code: 'Start the sign up again from step 1.' });
  if (row.verified_at) return fail(409, 'verified', 'This email is already verified. Continue to step 3.');
  if (new Date(row.expires_at).getTime() < Date.now()) return fail(410, 'expired', 'That code has expired. Send a new code.', { code: 'That code has expired. Send a new code.' });
  if (row.attempts >= 5) return fail(429, 'attempts', 'Too many wrong codes. Send a new code.', { code: 'Too many wrong codes. Send a new code.' });
  if (!safeEqual(row.code_hash, sha256(code))) {
    db.query('UPDATE signup_verifications SET attempts = attempts + 1 WHERE id = ?').run(row.id);
    return fail(422, 'bad_code', 'That code is not correct. Check the code and try again.', { code: 'That code is not correct. Check the code and try again.' });
  }
  const token = randomBytes(24).toString('base64url');
  const now = Date.now();
  db.query('UPDATE signup_verifications SET verified_at = ?, token_hash = ?, code_hash = \'\', expires_at = ? WHERE id = ?').run(
    new Date(now).toISOString(), sha256(token), new Date(now + 20 * 60 * 1000).toISOString(), row.id
  );
  return json({ step: 'profile', email, token });
});

on('POST', '/api/auth/signup/complete', async (req) => {
  if (rateLimited(req, 'signup_complete', 20, 10 * 60 * 1000)) return fail(429, 'rate', 'Too many tries. Wait a few minutes and try again.');
  const b = await readJson(req);
  if (!b) return fail(400, 'bad_json', 'Invalid request.');
  const email = clean(b.email, 120).toLowerCase();
  const token = String(b.token || '');
  const name = clean(b.name, 60);
  const bio = String(b.bio || '').trim().slice(0, 180);
  const country = clean(b.country, 60);
  let website = String(b.website || '').trim();
  const fields = {};
  if (name.length < 2) fields.name = 'Enter your full name.';
  if (!country) fields.country = 'Choose your country.';
  else if (!COUNTRY_CURRENCY[country]) fields.country = 'Choose your country from the list.';
  if (website) {
    if (!/^https?:\/\//i.test(website)) website = 'https://' + website;
    if (!/^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(website)) fields.website = 'Enter a full website link, like https://example.com.';
  }
  const row = db.query('SELECT * FROM signup_verifications WHERE email = ? ORDER BY id DESC LIMIT 1').get(email);
  if (!row || !row.verified_at || !token || !safeEqual(row.token_hash || '', sha256(token))) {
    return fail(403, 'signup_token', 'Your email check expired. Start the sign up again.');
  }
  if (new Date(row.expires_at).getTime() < Date.now()) {
    return fail(410, 'signup_expired', 'Your email check expired. Start the sign up again.');
  }
  if (Object.keys(fields).length) return fail(422, 'invalid', 'Please check the marked fields.', fields);
  if (db.query('SELECT id FROM users WHERE email = ?').get(email)) {
    return fail(409, 'email_taken', 'An account with this email already exists. Sign in instead.', { email: 'An account with this email already exists. Sign in instead.' });
  }
  if (db.query('SELECT id FROM users WHERE username = ?').get(row.username)) {
    return fail(409, 'username_taken', 'That username is already taken. Try another.', { username: 'That username is already taken. Try another.' });
  }
  const firstUser = db.query('SELECT COUNT(*) AS n FROM users').get().n === 0;
  const now = new Date().toISOString();
  const currency = currencyForCountry(country);
  let result;
  try {
    result = db.query('INSERT INTO users (name, email, username, pass_hash, role, status, joined, last_login, password_changed, country, currency, bio, website) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
      name, email, row.username, row.pass_hash, firstUser ? 'seller' : 'buyer', 'active', now, now, now, country, currency, bio, website
    );
  } catch (err) {
    return fail(409, 'taken', 'An account with this email or username already exists.');
  }
  db.query('DELETE FROM signup_verifications WHERE email = ?').run(email);
  const userId = Number(result.lastInsertRowid);
  const session = createSession(userId);
  return json({ user: userPayload(getUserRow(userId)) }, 201, { 'Set-Cookie': session.cookie });
});

on('POST', '/api/auth/login', async (req) => {
  if (rateLimited(req, 'login', 40, 5 * 60 * 1000)) return fail(429, 'rate', 'Too many sign in tries. Wait a few minutes and try again.');
  const b = await readJson(req);
  if (!b) return fail(400, 'bad_json', 'Invalid request.');
  const email = clean(b.email, 120).toLowerCase();
  const password = String(b.password || '');
  if (!EMAIL_RE.test(email) || !password) return fail(422, 'invalid', 'Enter your email and password.');
  const user = db.query('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) {
    await Bun.password.verify(password, DUMMY_HASH).catch(() => false);
    return fail(401, 'invalid_credentials', 'That email and password do not match a saved account.');
  }
  const nowMs = Date.now();
  if (user.locked_until && new Date(user.locked_until).getTime() > nowMs) {
    return fail(429, 'locked', 'Too many wrong tries. Try again in a few minutes.');
  }
  const ok = await Bun.password.verify(password, user.pass_hash).catch(() => false);
  if (!ok) {
    const fails = (user.failed_logins || 0) + 1;
    if (fails >= 5) db.query('UPDATE users SET failed_logins = 0, locked_until = ? WHERE id = ?').run(new Date(nowMs + 10 * 60 * 1000).toISOString(), user.id);
    else db.query('UPDATE users SET failed_logins = ? WHERE id = ?').run(fails, user.id);
    return fail(401, 'invalid_credentials', 'That email and password do not match a saved account.');
  }
  if (user.status === 'suspended') return fail(403, 'suspended', 'This account is suspended. Contact support for help.');
  db.query('UPDATE users SET failed_logins = 0, locked_until = NULL WHERE id = ?').run(user.id);
  if (user.two_step && user.totp_secret) {
    const token = randomBytes(24).toString('base64url');
    const nowIso = new Date(nowMs).toISOString();
    db.query('INSERT INTO login_challenges (token_hash, user_id, created_at, expires_at, attempts) VALUES (?, ?, ?, ?, 0)').run(
      sha256(token), user.id, nowIso, new Date(nowMs + 5 * 60 * 1000).toISOString()
    );
    return json({ twoFactorRequired: true, challenge: token });
  }
  const nowIso = new Date(nowMs).toISOString();
  db.query('UPDATE users SET last_login = ? WHERE id = ?').run(nowIso, user.id);
  const session = createSession(user.id);
  return json({ user: userPayload(getUserRow(user.id)) }, 200, { 'Set-Cookie': session.cookie });
});

on('POST', '/api/auth/login/2fa', async (req) => {
  const b = await readJson(req);
  if (!b) return fail(400, 'bad_json', 'Invalid request.');
  const challenge = String(b.challenge || '');
  const code = String(b.code || '').trim();
  const row = challenge ? db.query('SELECT * FROM login_challenges WHERE token_hash = ?').get(sha256(challenge)) : null;
  if (!row || new Date(row.expires_at).getTime() < Date.now() || row.attempts >= 5) {
    return fail(401, 'challenge', 'Your sign in check expired. Start again.');
  }
  if (!code) return fail(422, 'invalid', 'Enter the 6 digit code from your authenticator app.', { code: 'Enter the code from your authenticator app.' });
  const user = getUserRow(row.user_id);
  let ok = false;
  if (user && user.two_step && user.totp_secret) {
    ok = verifyTotp(user.totp_secret, code) || consumeBackupCode(user, code);
  }
  if (!ok) {
    db.query('UPDATE login_challenges SET attempts = attempts + 1 WHERE token_hash = ?').run(row.token_hash);
    return fail(401, 'bad_code', 'That code is not correct. Try again.', { code: 'That code is not correct. Try again.' });
  }
  db.query('DELETE FROM login_challenges WHERE token_hash = ?').run(row.token_hash);
  if (user.status === 'suspended') return fail(403, 'suspended', 'This account is suspended. Contact support for help.');
  const nowIso = new Date().toISOString();
  db.query('UPDATE users SET last_login = ? WHERE id = ?').run(nowIso, user.id);
  const session = createSession(user.id);
  return json({ user: userPayload(getUserRow(user.id)) }, 200, { 'Set-Cookie': session.cookie });
});

on('POST', '/api/auth/logout', (req, ctx) => {
  if (ctx.user) db.query('DELETE FROM sessions WHERE token_hash = ?').run(ctx.user.sessionTokenHash);
  return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie() });
});

on('POST', '/api/auth/logout-all', (req, ctx) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in first.');
  db.query('DELETE FROM sessions WHERE user_id = ?').run(ctx.user.id);
  return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie() });
});

on('GET', '/api/me', (req, ctx) => json({ user: ctx.user ? userPayload(ctx.user) : null }));

on('PATCH', '/api/me', async (req, ctx) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in first.');
  const b = await readJson(req);
  if (!b) return fail(400, 'bad_json', 'Invalid request.');
  const fields = {};
  const updates = {};
  if (b.name !== undefined) {
    const name = clean(b.name, 60);
    if (name.length < 2) fields.name = 'Enter your full name.';
    else updates.name = name;
  }
  if (b.username !== undefined) {
    const username = clean(b.username, 30).toLowerCase().replace(/^@+/, '');
    if (!USERNAME_RE.test(username)) fields.username = 'Use 3 to 20 letters, numbers, dots or underscores.';
    else {
      const taken = db.query('SELECT id FROM users WHERE username = ? AND id != ?').get(username, ctx.user.id);
      if (taken) fields.username = 'That username is already taken. Try another.';
      else updates.username = username;
    }
  }
  if (b.bio !== undefined) {
    const bio = String(b.bio || '').trim();
    if (bio.length > 180) fields.bio = 'Keep your bio to 180 characters or less.';
    else updates.bio = bio;
  }
  if (b.website !== undefined) {
    let site = String(b.website || '').trim();
    if (site) {
      if (!/^https?:\/\//i.test(site)) site = 'https://' + site;
      if (!/^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(site)) fields.website = 'Enter a full website link, like https://example.com.';
      else updates.website = site;
    } else updates.website = '';
  }
  if (b.instagram !== undefined) {
    const ig = String(b.instagram || '').trim().replace(/^@+/, '');
    if (ig && !HANDLE_RE.test(ig)) fields.instagram = 'Use letters, numbers, dots or underscores only.';
    else updates.instagram = ig;
  }
  if (b.x !== undefined) {
    const x = String(b.x || '').trim().replace(/^@+/, '');
    if (x && !X_HANDLE_RE.test(x)) fields.x = 'Use up to 15 letters, numbers, dots or underscores.';
    else updates.x = x;
  }
  if (b.phone !== undefined) {
    const phone = clean(b.phone, 24);
    if (phone && !/^[0-9+()\s-]{7,24}$/.test(phone)) fields.phone = 'Use numbers only, like 0300 1234567.';
    else updates.phone = phone;
  }
  if (b.city !== undefined) updates.city = clean(b.city, 60);
  if (b.country !== undefined) {
    const country = clean(b.country, 60);
    if (!COUNTRY_CURRENCY[country]) fields.country = 'Choose your country from the list.';
    else { updates.country = country; updates.currency = currencyForCountry(country); }
  }
  if (Object.keys(fields).length) return fail(422, 'invalid', 'Please check the marked fields.', fields);
  const keys = Object.keys(updates);
  if (keys.length) {
    const sets = keys.map((k) => k + ' = ?').join(', ');
    try {
      db.query('UPDATE users SET ' + sets + ' WHERE id = ?').run(...keys.map((k) => updates[k]), ctx.user.id);
    } catch (err) {
      return fail(409, 'taken', 'That username is already taken. Try another.', { username: 'That username is already taken. Try another.' });
    }
  }
  return json({ user: userPayload(getUserRow(ctx.user.id)) });
});

on('POST', '/api/me/avatar', async (req, ctx) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in first.');
  const b = await readJson(req, 900 * 1024);
  if (!b) return fail(400, 'bad_json', 'Invalid request.');
  const dataUrl = String(b.avatar || '');
  const m = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl);
  if (!m) return fail(422, 'invalid', 'Use a PNG, JPG or WebP image.', { avatar: 'Use a PNG, JPG or WebP image.' });
  let bytes;
  try { bytes = Buffer.from(m[2].replace(/\s+/g, ''), 'base64'); } catch (err) { bytes = null; }
  if (!bytes || !bytes.length || bytes.length > AVATAR_MAX) return fail(422, 'invalid', 'Use an image up to 400 KB.', { avatar: 'Use an image up to 400 KB.' });
  const url = saveImageUpload(bytes, 'avatar');
  if (!url) return fail(422, 'invalid', 'Use a PNG, JPG or WebP image.', { avatar: 'Use a PNG, JPG or WebP image.' });
  deleteUpload(ctx.user.avatar);
  db.query('UPDATE users SET avatar = ? WHERE id = ?').run(url, ctx.user.id);
  return json({ user: userPayload(getUserRow(ctx.user.id)) });
});

on('DELETE', '/api/me/avatar', (req, ctx) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in first.');
  deleteUpload(ctx.user.avatar);
  db.query("UPDATE users SET avatar = '' WHERE id = ?").run(ctx.user.id);
  return json({ user: userPayload(getUserRow(ctx.user.id)) });
});

on('POST', '/api/me/password', async (req, ctx) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in first.');
  const b = await readJson(req);
  if (!b) return fail(400, 'bad_json', 'Invalid request.');
  const current = String(b.current || '');
  const next = String(b.next || '');
  const confirm = String(b.confirm || '');
  const fields = {};
  if (!current) fields.current = 'Enter your current password.';
  if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) fields.next = 'Use 8 or more characters with a letter and a number.';
  else if (next.length > 128) fields.next = 'Keep the password to 128 characters or less.';
  else if (next === current) fields.next = 'Choose a password that differs from the current one.';
  if (!confirm) fields.confirm = 'Enter your new password again.';
  else if (confirm !== next) fields.confirm = 'The passwords do not match.';
  if (Object.keys(fields).length) return fail(422, 'invalid', 'Please check the marked fields.', fields);
  const ok = current ? await Bun.password.verify(current, ctx.user.pass_hash).catch(() => false) : false;
  if (!ok) return fail(422, 'invalid', 'That password is not correct.', { current: 'That password is not correct.' });
  const hash = await Bun.password.hash(next);
  db.query('UPDATE users SET pass_hash = ?, password_changed = ? WHERE id = ?').run(hash, new Date().toISOString(), ctx.user.id);
  db.query('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(ctx.user.id, ctx.user.sessionTokenHash);
  return json({ ok: true, user: userPayload(getUserRow(ctx.user.id)) });
});

/* ---------- Two step verification (authenticator app, TOTP) ---------- */
on('POST', '/api/me/2fa/setup', (req, ctx) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in first.');
  if (ctx.user.two_step && ctx.user.totp_secret) return fail(409, 'already', 'Two step verification is already on. Turn it off first to set a new key.');
  const secret = base32Encode(randomBytes(20));
  db.query('UPDATE users SET pending_secret = ? WHERE id = ?').run(secret, ctx.user.id);
  const issuer = 'Pak%20Digi%20Empire';
  const label = encodeURIComponent(ctx.user.email);
  const otpauth = 'otpauth://totp/' + issuer + ':' + label + '?secret=' + secret + '&issuer=' + issuer + '&digits=6&period=30';
  return json({ secret, otpauth });
});

on('POST', '/api/me/2fa/enable', async (req, ctx) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in first.');
  const b = await readJson(req);
  const code = String((b && b.code) || '').trim();
  if (!ctx.user.pending_secret) return fail(409, 'no_setup', 'Start the two step setup again.');
  if (!verifyTotp(ctx.user.pending_secret, code)) {
    return fail(422, 'invalid', 'That code is not correct. Check the time on your phone and try again.', { code: 'That code is not correct. Check the time on your phone and try again.' });
  }
  const backupCodes = makeBackupCodes(8);
  const hashes = backupCodes.map((c) => sha256(normBackupCode(c)));
  db.query('UPDATE users SET two_step = 1, totp_secret = ?, pending_secret = \'\', backup_codes = ? WHERE id = ?').run(
    ctx.user.pending_secret, JSON.stringify(hashes), ctx.user.id
  );
  return json({ ok: true, backupCodes, user: userPayload(getUserRow(ctx.user.id)) });
});

on('POST', '/api/me/2fa/disable', async (req, ctx) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in first.');
  const b = await readJson(req);
  if (!b) return fail(400, 'bad_json', 'Invalid request.');
  const password = String(b.password || '');
  const code = String(b.code || '').trim();
  const fields = {};
  if (!password) fields.password = 'Enter your password.';
  if (!code) fields.code = 'Enter a code from your authenticator app.';
  if (Object.keys(fields).length) return fail(422, 'invalid', 'Please check the marked fields.', fields);
  const okPass = await Bun.password.verify(password, ctx.user.pass_hash).catch(() => false);
  if (!okPass) return fail(422, 'invalid', 'That password is not correct.', { password: 'That password is not correct.' });
  const okCode = ctx.user.two_step && ctx.user.totp_secret && (verifyTotp(ctx.user.totp_secret, code) || consumeBackupCode(ctx.user, code));
  if (!okCode) return fail(422, 'invalid', 'That code is not correct.', { code: 'That code is not correct.' });
  db.query("UPDATE users SET two_step = 0, totp_secret = '', pending_secret = '', backup_codes = '[]' WHERE id = ?").run(ctx.user.id);
  return json({ ok: true, user: userPayload(getUserRow(ctx.user.id)) });
});

/* ---------- Payment methods (masked only) ---------- */
on('POST', '/api/me/payment-methods', async (req, ctx) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in first.');
  const b = await readJson(req);
  if (!b) return fail(400, 'bad_json', 'Invalid request.');
  const type = b.type === 'jazzcash' || b.type === 'easypaisa' ? b.type : 'card';
  const fields = {};
  let method;
  if (type === 'card') {
    const holder = clean(b.holder, 80);
    const digits = digitsOf(b.number);
    const expiry = clean(b.expiry, 5);
    const cvc = digitsOf(b.cvc);
    if (holder.length < 2) fields.holder = 'Enter the name on the card.';
    if (digits.length < 13 || digits.length > 19 || !luhnValid(digits)) fields.number = 'Enter a valid card number.';
    if (!expiryIsFuture(expiry)) fields.expiry = 'Use MM/YY with a date in the future.';
    if (!/^\d{3,4}$/.test(cvc)) fields.cvc = 'Enter 3 or 4 digits.';
    if (Object.keys(fields).length) return fail(422, 'invalid', 'Please check the marked fields.', fields);
    method = { type: 'card', brand: cardBrandOf(digits), holder, last4: digits.slice(-4), expiry };
  } else {
    const digits = digitsOf(b.wallet || b.number);
    if (digits.length < 10 || digits.length > 13) return fail(422, 'invalid', 'Enter a valid mobile number, like 0300 1234567.', { wallet: 'Enter a valid mobile number, like 0300 1234567.' });
    const brand = type === 'jazzcash' ? 'JazzCash' : 'EasyPaisa';
    method = { type, brand, holder: ctx.user.name, last4: digits.slice(-4), expiry: '' };
  }
  const existing = db.query('SELECT id FROM payment_methods WHERE user_email = ? AND type = ? AND brand = ? AND last4 = ?').get(ctx.user.email, method.type, method.brand, method.last4);
  if (existing) return fail(409, 'exists', 'This payment method is already in your account.');
  addPaymentMethod(ctx.user.email, method.holder, method, false);
  return json({ user: userPayload(getUserRow(ctx.user.id)) }, 201);
});

on('POST', '/api/me/payment-methods/:id/default', (req, ctx, params) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in first.');
  const row = db.query('SELECT * FROM payment_methods WHERE id = ? AND user_email = ?').get(params.id, ctx.user.email);
  if (!row) return fail(404, 'missing', 'Payment method not found.');
  db.query('UPDATE payment_methods SET is_default = 0 WHERE user_email = ?').run(ctx.user.email);
  db.query('UPDATE payment_methods SET is_default = 1 WHERE id = ?').run(row.id);
  return json({ user: userPayload(getUserRow(ctx.user.id)) });
});

on('DELETE', '/api/me/payment-methods/:id', (req, ctx, params) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in first.');
  const row = db.query('SELECT * FROM payment_methods WHERE id = ? AND user_email = ?').get(params.id, ctx.user.email);
  if (!row) return fail(404, 'missing', 'Payment method not found.');
  db.query('DELETE FROM payment_methods WHERE id = ?').run(row.id);
  if (row.is_default) {
    const next = db.query('SELECT id FROM payment_methods WHERE user_email = ? ORDER BY added_at ASC LIMIT 1').get(ctx.user.email);
    if (next) db.query('UPDATE payment_methods SET is_default = 1 WHERE id = ?').run(next.id);
  }
  return json({ user: userPayload(getUserRow(ctx.user.id)) });
});

/* ---------- Profile, seller role, data export, delete ---------- */
on('POST', '/api/me/become-seller', (req, ctx) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in first.');
  if (ctx.user.status === 'suspended') return fail(403, 'suspended', 'This account is suspended.');
  if (ctx.user.role !== 'seller') db.query("UPDATE users SET role = 'seller', status = 'active' WHERE id = ?").run(ctx.user.id);
  return json({ user: userPayload(getUserRow(ctx.user.id)) });
});

on('GET', '/api/me/export', (req, ctx) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in first.');
  const user = userPayload(ctx.user);
  delete user.paymentMethods;
  const orders = db.query('SELECT * FROM orders WHERE user_email = ? ORDER BY created_at DESC').all(ctx.user.email).map(orderPayload);
  const body = JSON.stringify({ exported: new Date().toISOString(), account: user, orders }, null, 2);
  return new Response(body, {
    status: 200,
    headers: Object.assign({
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="pak-digi-empire-account.json"',
      'Cache-Control': 'no-store'
    }, SECURITY_HEADERS)
  });
});

on('DELETE', '/api/me', (req, ctx) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in first.');
  const email = ctx.user.email;
  const owned = db.query('SELECT * FROM products WHERE owner_email = ?').all(email);
  owned.forEach((row) => {
    const d = parseData(row);
    deleteUpload(d.image);
    deleteUpload(d.filePath);
  });
  db.query('DELETE FROM products WHERE owner_email = ?').run(email);
  db.query('DELETE FROM orders WHERE user_email = ?').run(email);
  db.query('DELETE FROM payment_methods WHERE user_email = ?').run(email);
  db.query('DELETE FROM sessions WHERE user_id = ?').run(ctx.user.id);
  deleteUpload(ctx.user.avatar);
  db.query('DELETE FROM users WHERE id = ?').run(ctx.user.id);
  return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie() });
});

/* ---------- Public products ---------- */
on('GET', '/api/products', () => json({ products: publishedCards() }));
on('GET', '/api/products/:id', (req, ctx, params) => {
  const p = publishedCards().find((x) => x.id === params.id);
  if (!p) return fail(404, 'missing', 'Product not found.');
  return json({ product: p });
});

/* ---------- Seller studio ---------- */
function requireSeller(ctx) {
  if (!ctx.user) return fail(401, 'auth', 'Sign in to open the seller studio.');
  if (ctx.user.role !== 'seller') return fail(403, 'role', 'Your account is a buyer account. Become a seller first.');
  if (ctx.user.status !== 'active') return fail(403, 'suspended', 'This account is suspended.');
  return null;
}

on('GET', '/api/seller/overview', (req, ctx) => {
  const denied = requireSeller(ctx);
  if (denied) return denied;
  const listings = db.query('SELECT * FROM products WHERE owner_email = ? ORDER BY created_at DESC').all(ctx.user.email).map(listingForClient);
  const orders = db.query('SELECT * FROM orders ORDER BY created_at DESC').all().map((row) => ({
    email: row.email, name: row.name, order: orderPayload(row), userEmail: row.user_email || ''
  }));
  const buyers = db.query('SELECT name, email, username, role, status, joined FROM users ORDER BY name COLLATE NOCASE ASC').all()
    .map((u) => ({ name: u.name, email: u.email, username: u.username, role: u.role === 'seller' ? 'seller' : 'buyer', status: u.status, joined: u.joined }));
  return json({ listings, orders, buyers });
});

async function parseListingForm(form, existing) {
  const fields = {};
  const title = clean(form.get('title'), 80);
  const category = normalizeCategory(String(form.get('category') || ''));
  const format = clean(form.get('format'), 60);
  const priceRaw = String(form.get('price') || '').trim();
  const oldRaw = String(form.get('oldPrice') || '').trim();
  const tagline = clean(form.get('tagline'), 120);
  const description = String(form.get('description') || '').trim().slice(0, 600);
  const includes = String(form.get('includes') || '').split(/\r?\n/).map((s) => s.trim().replace(/^[-•]\s*/, '')).filter(Boolean).slice(0, 6);
  const commercial = String(form.get('commercial') || '') === 'true' || String(form.get('commercial') || '') === '1';
  const statusRaw = String(form.get('status') || '');
  const status = statusRaw === 'published' ? 'published' : 'draft';
  if (title.length < 3) fields.title = 'Enter a product title with at least 3 characters.';
  if (CATEGORIES.indexOf(category) < 0) fields.category = 'Choose a category.';
  let price = 0;
  let oldPrice = 0;
  if (status === 'published') {
    if (format.length < 2) fields.format = 'Enter the product format, like PDF guide.';
    if (priceRaw === '' || !/^\d+$/.test(priceRaw) || Number(priceRaw) > 1000000) fields.price = 'Enter a whole number price in PKR, from 0 to 1,000,000.';
    else price = Number(priceRaw);
    if (oldRaw !== '' && (!/^\d+$/.test(oldRaw) || Number(oldRaw) <= 0 || Number(oldRaw) <= price)) fields.oldPrice = 'Compare price must be a higher whole number, or leave it empty.';
    else if (oldRaw !== '') oldPrice = Number(oldRaw);
    if (tagline.length < 8) fields.tagline = 'Add a short tagline with at least 8 characters.';
    if (description.length < 20) fields.description = 'Add a description with at least 20 characters.';
  } else {
    if (priceRaw !== '' && (!/^\d+$/.test(priceRaw) || Number(priceRaw) > 1000000)) fields.price = 'Enter a whole number price in PKR.';
    else if (priceRaw !== '') price = Number(priceRaw);
    if (oldRaw !== '' && (!/^\d+$/.test(oldRaw) || Number(oldRaw) <= 0)) fields.oldPrice = 'Enter a compare price higher than 0, or leave it empty.';
    else if (oldRaw !== '') oldPrice = Number(oldRaw);
  }

  const data = existing ? Object.assign({}, parseData(existing)) : {};

  // Cover image: new upload, keep existing upload, or remove.
  const imageFile = form.get('imageFile');
  const imageRef = String(form.get('imageUrl') || '');
  if (imageFile && typeof imageFile !== 'string') {
    if (ALLOWED_IMAGE[imageFile.type] === undefined || imageFile.size > IMAGE_MAX) {
      fields.image = 'Use a PNG, JPG or WebP image up to 2 MB.';
    } else {
      const bytes = Buffer.from(await imageFile.arrayBuffer());
      const url = saveImageUpload(bytes, 'cover');
      if (!url) fields.image = 'Use a PNG, JPG or WebP image.';
      else {
        if (existing) deleteUpload(data.image);
        data.image = url;
      }
    }
  } else if (existing) {
    if (imageRef && imageRef === data.image) { /* keep */ }
    else if (imageRef && imageRef.startsWith('/uploads/') && uploadPath(imageRef)) data.image = imageRef;
    else { deleteUpload(data.image); data.image = ''; }
  } else if (imageRef && imageRef.startsWith('/uploads/') && uploadPath(imageRef)) {
    data.image = imageRef;
  } else {
    data.image = '';
  }
  if (fields.image) return { fields, data: null };

  // Digital file: new upload, keep existing, or remove.
  const fileInput = form.get('file');
  const keepFile = String(form.get('keepFile') || '') === '1';
  if (fileInput && typeof fileInput !== 'string' && fileInput.size > 0) {
    const originalName = clean(fileInput.name, 120) || 'download.bin';
    const ext = originalName.split('.').pop().toLowerCase();
    if (ALLOWED_FILE_EXT.indexOf(ext) < 0) fields.file = 'Use a PDF, ZIP, Office, design or media file.';
    else if (fileInput.size > FILE_MAX) fields.file = 'Use a file up to 50 MB.';
    else {
      const bytes = Buffer.from(await fileInput.arrayBuffer());
      const url = saveUpload(bytes, ext, 'file');
      if (existing) deleteUpload(data.filePath);
      data.filePath = url;
      data.file = { name: originalName, size: fileInput.size, type: fileInput.type || ext };
    }
  } else if (existing && keepFile) {
    /* keep current file */
  } else if (existing) {
    deleteUpload(data.filePath);
    data.filePath = '';
    data.file = null;
  } else {
    data.file = null;
  }
  if (fields.file) return { fields, data: null };
  if (status === 'published' && isDigitalCategory(category) && !(data.file && data.file.name)) {
    fields.file = 'Add a digital file before you publish. You can save a draft without a file.';
  }
  if (Object.keys(fields).length) return { fields, data: null };

  Object.assign(data, { title, category, format: format || 'Digital download', price, oldPrice, tagline, description, includes, commercial });
  return { fields: null, data };
}

on('POST', '/api/seller/products', async (req, ctx) => {
  const denied = requireSeller(ctx);
  if (denied) return denied;
  let form;
  try { form = await req.formData(); } catch (err) { return fail(400, 'bad_form', 'Invalid upload.'); }
  const status = String(form.get('status') || '') === 'published' ? 'published' : 'draft';
  const parsed = await parseListingForm(form, null).catch(() => null);
  if (!parsed) return fail(400, 'bad_form', 'Invalid upload.');
  if (parsed.fields) return fail(422, 'invalid', 'Please check the marked fields.', parsed.fields);
  const id = 'seller-' + Date.now().toString(36) + randomBytes(4).toString('hex');
  const now = new Date().toISOString();
  db.query('INSERT INTO products (id, owner_email, status, sort, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    id, ctx.user.email, status, 2000, JSON.stringify({ ...parsed.data, status, createdAt: now, updatedAt: now }), now, now
  );
  return json({ listing: listingForClient(db.query('SELECT * FROM products WHERE id = ?').get(id)) }, 201);
});

on('PATCH', '/api/seller/products/:id', async (req, ctx, params) => {
  const denied = requireSeller(ctx);
  if (denied) return denied;
  const row = db.query('SELECT * FROM products WHERE id = ? AND owner_email = ?').get(params.id, ctx.user.email);
  if (!row) return fail(404, 'missing', 'Listing not found.');
  let form;
  try { form = await req.formData(); } catch (err) { return fail(400, 'bad_form', 'Invalid upload.'); }
  const status = String(form.get('status') || '') === 'published' ? 'published' : 'draft';
  const parsed = await parseListingForm(form, row).catch(() => null);
  if (!parsed) return fail(400, 'bad_form', 'Invalid upload.');
  if (parsed.fields) return fail(422, 'invalid', 'Please check the marked fields.', parsed.fields);
  const now = new Date().toISOString();
  const data = { ...parsed.data, status, updatedAt: now };
  db.query('UPDATE products SET status = ?, data = ?, updated_at = ? WHERE id = ?').run(status, JSON.stringify(data), now, row.id);
  return json({ listing: listingForClient(db.query('SELECT * FROM products WHERE id = ?').get(row.id)) });
});

on('DELETE', '/api/seller/products/:id', (req, ctx, params) => {
  const denied = requireSeller(ctx);
  if (denied) return denied;
  const row = db.query('SELECT * FROM products WHERE id = ? AND owner_email = ?').get(params.id, ctx.user.email);
  if (!row) return fail(404, 'missing', 'Listing not found.');
  const d = parseData(row);
  db.query('DELETE FROM products WHERE id = ?').run(row.id);
  deleteUpload(d.image);
  deleteUpload(d.filePath);
  return json({ ok: true });
});

on('PATCH', '/api/seller/products/:id/status', async (req, ctx, params) => {
  const denied = requireSeller(ctx);
  if (denied) return denied;
  const row = db.query('SELECT * FROM products WHERE id = ? AND owner_email = ?').get(params.id, ctx.user.email);
  if (!row) return fail(404, 'missing', 'Listing not found.');
  const b = await readJson(req);
  const status = b && b.status === 'published' ? 'published' : 'draft';
  const d = parseData(row);
  if (status === 'published' && isDigitalCategory(d.category) && !(d.file && d.file.name)) return fail(422, 'invalid', 'Add a digital file before publishing.', { file: 'Add a digital file before publishing.' });
  const now = new Date().toISOString();
  d.status = status;
  d.updatedAt = now;
  db.query('UPDATE products SET status = ?, data = ?, updated_at = ? WHERE id = ?').run(status, JSON.stringify(d), now, row.id);
  return json({ listing: listingForClient(db.query('SELECT * FROM products WHERE id = ?').get(row.id)) });
});

on('PATCH', '/api/seller/orders/:id/status', async (req, ctx, params) => {
  const denied = requireSeller(ctx);
  if (denied) return denied;
  const row = db.query('SELECT * FROM orders WHERE id = ?').get(params.id);
  if (!row) return fail(404, 'missing', 'Order not found.');
  const b = await readJson(req);
  const next = b && b.status;
  if (next !== 'paid' && next !== 'refunded' && next !== 'cancelled') return fail(422, 'invalid', 'Unknown order status.');
  if (next === 'paid' && row.status !== 'pending') return fail(409, 'state', 'Only pending orders can be marked as paid.');
  if (next === 'refunded' && row.status !== 'paid') return fail(409, 'state', 'Only paid orders can be refunded.');
  db.query('UPDATE orders SET status = ? WHERE id = ?').run(next, row.id);
  return json({ order: orderPayload(db.query('SELECT * FROM orders WHERE id = ?').get(row.id)) });
});

on('POST', '/api/seller/buyers/:email/suspend', (req, ctx, params) => {
  const denied = requireSeller(ctx);
  if (denied) return denied;
  const target = db.query('SELECT * FROM users WHERE email = ?').get(String(params.email || '').toLowerCase());
  if (!target) return fail(404, 'missing', 'Account not found.');
  if (target.role === 'seller' || target.email === ctx.user.email) return fail(403, 'forbidden', 'Seller accounts cannot be suspended here.');
  db.query("UPDATE users SET status = 'suspended' WHERE id = ?").run(target.id);
  db.query('DELETE FROM sessions WHERE user_id = ?').run(target.id);
  return json({ ok: true });
});

on('POST', '/api/seller/buyers/:email/reactivate', (req, ctx, params) => {
  const denied = requireSeller(ctx);
  if (denied) return denied;
  const target = db.query('SELECT * FROM users WHERE email = ?').get(String(params.email || '').toLowerCase());
  if (!target) return fail(404, 'missing', 'Account not found.');
  if (target.role === 'seller') return fail(403, 'forbidden', 'Seller accounts cannot be changed here.');
  db.query("UPDATE users SET status = 'active' WHERE id = ?").run(target.id);
  return json({ ok: true });
});

/* ---------- Orders ---------- */
on('POST', '/api/orders', async (req, ctx) => {
  if (rateLimited(req, 'order', 40, 60 * 1000)) return fail(429, 'rate', 'Too many orders in a short time. Wait a moment and try again.');
  const b = await readJson(req);
  if (!b) return fail(400, 'bad_json', 'Invalid request.');
  const name = clean(b.name, 80);
  const email = clean(b.email, 120).toLowerCase();
  const phone = clean(b.phone, 24);
  const fields = {};
  if (name.length < 2) fields.name = 'Enter your full name.';
  if (!EMAIL_RE.test(email)) fields.email = 'Enter a valid email, like you@example.com.';
  const rawItems = Array.isArray(b.items) ? b.items.slice(0, 30) : [];
  if (!rawItems.length) return fail(422, 'empty', 'Your cart is empty.');
  const cards = publishedCards();
  const byId = new Map(cards.map((p) => [p.id, p]));
  const lines = [];
  rawItems.forEach((entry) => {
    if (!entry || typeof entry.id !== 'string') return;
    const p = byId.get(entry.id);
    if (!p) return;
    const license = normalizeLicense(p, entry.license);
    const qty = Math.min(9, Math.max(1, Math.round(Number(entry.qty) || 1)));
    const unit = unitPrice(p, license);
    lines.push({ id: p.id, title: p.title, license, qty, unit, line: unit * qty, meta: licenseLabel(p, license) + ' × ' + qty, hasFile: !!p.hasFile });
  });
  if (!lines.length) return fail(422, 'empty', 'Your cart has no available products.');

  const subtotal = lines.reduce((sum, l) => sum + l.line, 0);
  const promo = String(b.promo || '').trim().toUpperCase();
  const percent = PROMO_CODES[promo] || 0;
  const discount = percent ? Math.round(subtotal * percent / 100) : 0;
  if (subtotal >= GIFT_THRESHOLD && !lines.some((l) => l.id === GIFT_ID) && byId.has(GIFT_ID)) {
    const gift = byId.get(GIFT_ID);
    lines.push({ id: gift.id, title: gift.title, license: 'personal', qty: 1, unit: 0, line: 0, meta: 'Free gift · Personal license × 1', hasFile: !!gift.hasFile });
  }
  const total = subtotal - discount;

  // Payment method checks happen on the server.
  let payType = 'card';
  let payLabel = '';
  let payRef = clean(b.reference, 60);
  let newMethod = null;
  const payValue = String(b.payment || 'card');
  if (payValue === 'saved' || payValue.startsWith('saved:')) {
    if (!ctx.user) return fail(401, 'auth', 'Sign in to use a saved payment method.');
    const id = payValue.startsWith('saved:') ? payValue.slice(6) : String(b.savedMethodId || '');
    const pm = db.query('SELECT * FROM payment_methods WHERE id = ? AND user_email = ?').get(id, ctx.user.email);
    if (!pm) return fail(422, 'invalid', 'That saved payment method is no longer available. Choose another method.');
    payType = pm.type;
    payLabel = pm.brand + ' ending ' + pm.last4;
  } else if (payValue === 'jazzcash' || payValue === 'easypaisa') {
    const digits = digitsOf(b.wallet);
    if (digits.length < 10 || digits.length > 13) return fail(422, 'invalid', 'Enter a valid mobile number, like 0300 1234567.', { wallet: 'Enter a valid mobile number, like 0300 1234567.' });
    if (payRef.length < 4) return fail(422, 'invalid', 'Enter the transaction ID from your wallet app.', { reference: 'Enter the transaction ID from your wallet app.' });
    payType = payValue;
    const brand = payType === 'jazzcash' ? 'JazzCash' : 'EasyPaisa';
    payLabel = brand + ' ending ' + digits.slice(-4);
    if (ctx.user && b.saveMethod) newMethod = { type: payType, brand, holder: ctx.user.name, last4: digits.slice(-4), expiry: '' };
  } else {
    const holder = clean(b.cardName, 80);
    const digits = digitsOf(b.cardNumber);
    const expiry = clean(b.expiry, 5);
    const cvc = digitsOf(b.cvc);
    if (holder.length < 2) fields.cardName = 'Enter the name on the card.';
    if (digits.length < 13 || digits.length > 19 || !luhnValid(digits)) fields.cardNumber = 'Enter a valid card number.';
    if (!expiryIsFuture(expiry)) fields.expiry = 'Use MM/YY with a date in the future.';
    if (!/^\d{3,4}$/.test(cvc)) fields.cvc = 'Enter 3 or 4 digits.';
    if (Object.keys(fields).length) return fail(422, 'invalid', 'Please check the marked fields.', fields);
    payType = 'card';
    const brand = cardBrandOf(digits);
    payLabel = brand + ' ending ' + digits.slice(-4);
    if (ctx.user && b.saveMethod) newMethod = { type: 'card', brand, holder, last4: digits.slice(-4), expiry };
  }
  if (Object.keys(fields).length) return fail(422, 'invalid', 'Please check the marked fields.', fields);

  const orderUserEmail = ctx.user && ctx.user.email === email ? ctx.user.email : null;
  const id = makeOrderId();
  const now = new Date();
  const nowIso = now.toISOString();
  const dateLabel = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const items = lines.map((l) => ({ id: l.id, title: l.title, meta: l.meta, price: l.line, license: l.license, qty: l.qty, hasFile: l.hasFile }));
  db.query('INSERT INTO orders (id, user_email, name, email, phone, items, subtotal, discount, promo, total, payment_type, payment_label, payment_ref, status, created_at, date_label) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    id, orderUserEmail, name, email, phone, JSON.stringify(items), subtotal, discount, percent ? promo : '', total, payType, payLabel, payRef, 'pending', nowIso, dateLabel
  );
  if (ctx.user && b.saveMethod && newMethod) addPaymentMethod(ctx.user.email, newMethod.holder || ctx.user.name, newMethod, false);
  return json({ order: orderPayload(db.query('SELECT * FROM orders WHERE id = ?').get(id)), user: ctx.user ? userPayload(getUserRow(ctx.user.id)) : null }, 201);
});

on('GET', '/api/orders', (req, ctx) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in first.');
  const rows = db.query('SELECT * FROM orders WHERE user_email = ? ORDER BY created_at DESC').all(ctx.user.email);
  return json({ orders: rows.map(orderPayload) });
});

on('GET', '/api/orders/:orderId/download/:itemId', (req, ctx, params) => {
  if (!ctx.user) return fail(401, 'auth', 'Sign in to download your file.');
  const row = db.query('SELECT * FROM orders WHERE id = ?').get(params.orderId);
  if (!row || row.user_email !== ctx.user.email) return fail(404, 'missing', 'Order not found.');
  if (row.status !== 'paid') return fail(403, 'unpaid', 'This file unlocks after the seller verifies your payment.');
  let items = [];
  try { items = JSON.parse(row.items || '[]'); } catch (err) { items = []; }
  const item = items.find((it) => it && it.id === params.itemId && it.hasFile);
  if (!item) return fail(404, 'missing', 'This item has no downloadable file.');
  const product = db.query("SELECT * FROM products WHERE id = ? AND owner_email IS NOT NULL").get(item.id);
  if (!product) return fail(404, 'missing', 'File not found.');
  const d = parseData(product);
  const full = uploadPath(d.filePath);
  if (!full || !fs.existsSync(full)) return fail(404, 'missing', 'File not found.');
  const downloadName = (d.file && d.file.name) ? String(d.file.name).replace(/[\\/\r\n"]/g, '_') : 'download';
  const file = Bun.file(full);
  return new Response(file, {
    headers: Object.assign({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': 'attachment; filename="' + downloadName + '"',
      'Cache-Control': 'no-store'
    }, SECURITY_HEADERS)
  });
});

/* ---------- Static files ---------- */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};
const BLOCKED_FILES = new Set(['server.js', 'seed-products.json', 'package.json', 'bun.lockb', 'bun.lock', 'index_1.html']);

function serveStatic(req, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return fail(405, 'method', 'Method not allowed.');
  let rel;
  try { rel = decodeURIComponent(pathname); } catch (err) { return fail(400, 'path', 'Bad path.'); }
  if (rel.includes('\0') || rel.includes('..')) return fail(400, 'path', 'Bad path.');
  if (rel === '/') rel = '/index.html';

  if (rel.startsWith('/uploads/')) {
    const name = rel.slice('/uploads/'.length);
    if (!/^(cover|avatar)-[a-z0-9-]+\.(jpg|jpeg|png|webp)$/i.test(name)) return fail(404, 'missing', 'File not found.');
    const full = path.join(UPLOAD_DIR, name);
    if (!fs.existsSync(full)) return fail(404, 'missing', 'File not found.');
    return new Response(Bun.file(full), { headers: Object.assign({ 'Content-Type': MIME[path.extname(name).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'public, max-age=3600' }, SECURITY_HEADERS) });
  }

  if (!rel.startsWith('/')) return fail(400, 'path', 'Bad path.');
  const base = rel.slice(1);
  if (!base || base.includes('/') || base.startsWith('.')) return fail(404, 'missing', 'Page not found.');
  if (BLOCKED_FILES.has(base) || base.endsWith('.json') || base.endsWith('.db')) return fail(404, 'missing', 'Page not found.');
  const ext = path.extname(base).toLowerCase();
  if (!MIME[ext]) return fail(404, 'missing', 'Page not found.');
  const full = path.join(ROOT, base);
  if (!fs.existsSync(full)) return fail(404, 'missing', 'Page not found.');
  return new Response(Bun.file(full), {
    headers: Object.assign({ 'Content-Type': MIME[ext], 'Cache-Control': 'no-cache' }, SECURITY_HEADERS)
  });
}

/* ---------- Server ---------- */
const server = Bun.serve({
  port: PORT,
  hostname: HOST,
  async fetch(req) {
    const url = new URL(req.url);
    const pathname = url.pathname;

    if (pathname.startsWith('/api/')) {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        const origin = req.headers.get('origin');
        if (origin) {
          let originHost = '';
          try { originHost = new URL(origin).host; } catch (err) { originHost = ''; }
          if (originHost !== req.headers.get('host')) return fail(403, 'origin', 'Request blocked.');
        }
      }
      let matchedPath = false;
      for (const route of routes) {
        if (route.method !== req.method) continue;
        const m = route.re.exec(pathname);
        if (!m) continue;
        matchedPath = true;
        const ctx = { user: getSession(req) };
        try {
          const res = await route.handler(req, ctx, m.groups || {});
          if (res instanceof Response) return res;
          return json(res);
        } catch (err) {
          console.error('API error', pathname, err);
          return fail(500, 'server', 'Something went wrong on the server.');
        }
      }
      if (matchedPath) return fail(405, 'method', 'Method not allowed.');
      return fail(404, 'missing', 'API route not found.');
    }

    return serveStatic(req, pathname);
  }
});

console.log('Pak Digi Empire server running at http://' + HOST + ':' + server.port);
console.log('Data folder: ' + DATA_DIR);
