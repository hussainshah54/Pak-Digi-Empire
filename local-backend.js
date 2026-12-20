/* Pak Digi Empire: browser mode for the static GitHub Pages site.
   When no site server is reachable, accounts, products, orders, files and
   settings are kept in this browser (localStorage + IndexedDB). */
(function () {
  'use strict';

  const DB_KEY = 'pde_local_db_v1';
  const FILE_DB = 'pde_local_files_v1';
  const SHOP_OWNER = 'hussainshah54676@gmail.com';
  const SESSION_DAYS = 30;
  const PROMO_CODES = { EMPIRE30: 30 };
  const GIFT_ID = 'content-calendar-2027';
  const GIFT_THRESHOLD = 5000;
  const COUNTRY_CURRENCY = {
    'Pakistan': 'PKR', 'United States': 'USD', 'United Kingdom': 'GBP', 'Canada': 'CAD', 'Australia': 'AUD',
    'United Arab Emirates': 'AED', 'Saudi Arabia': 'SAR', 'Qatar': 'QAR', 'Kuwait': 'KWD', 'Oman': 'OMR',
    'India': 'INR', 'Bangladesh': 'BDT', 'Sri Lanka': 'LKR', 'Nepal': 'NPR', 'China': 'CNY',
    'Japan': 'JPY', 'South Korea': 'KRW', 'Singapore': 'SGD', 'Malaysia': 'MYR', 'Indonesia': 'IDR',
    'Turkey': 'TRY', 'Germany': 'EUR', 'France': 'EUR', 'Spain': 'EUR', 'Italy': 'EUR',
    'Netherlands': 'EUR', 'Ireland': 'EUR', 'Portugal': 'EUR', 'Sweden': 'SEK', 'Norway': 'NOK',
    'Switzerland': 'CHF', 'Poland': 'PLN', 'South Africa': 'ZAR', 'Nigeria': 'NGN', 'Kenya': 'KES',
    'Egypt': 'EGP', 'Brazil': 'BRL', 'Mexico': 'MXN', 'Argentina': 'ARS', 'New Zealand': 'NZD', 'Other': 'USD'
  };
  const CURRENCY_COUNTRY = { PKR: 'Pakistan', USD: 'United States', GBP: 'United Kingdom', CAD: 'Canada', AUD: 'Australia', AED: 'United Arab Emirates', SAR: 'Saudi Arabia', QAR: 'Qatar', KWD: 'Kuwait', OMR: 'Oman', INR: 'India', BDT: 'Bangladesh', LKR: 'Sri Lanka', NPR: 'Nepal', CNY: 'China', JPY: 'Japan', KRW: 'South Korea', SGD: 'Singapore', MYR: 'Malaysia', IDR: 'Indonesia', TRY: 'Turkey', EUR: 'Germany', SEK: 'Sweden', NOK: 'Norway', CHF: 'Switzerland', PLN: 'Poland', ZAR: 'South Africa', NGN: 'Nigeria', KES: 'Kenya', EGP: 'Egypt', BRL: 'Brazil', MXN: 'Mexico', ARS: 'Argentina', NZD: 'New Zealand' };
  const CATEGORY_GROUPS = {
    'Accessories': ['Hats & Caps', 'Belts & Suspenders', 'Hair Accessories', 'Scarves & Wraps', 'Sunglasses & Eyewear', 'Gloves & Mittens', 'Keychains & Lanyards', 'Umbrellas'],
    'Art & Collectibles': ['Digital Art', 'Graphics & Design', 'Photos & Videos', 'Art & Crafts', 'Prints', 'Painting', 'Sculpture', 'Collectibles', 'Artist Trading Cards'],
    'Bags & Purses': ['Bags', 'Handbags', 'Tote Bags', 'Backpacks', 'Purses & Wallets', 'Travel Bags'],
    'Bath & Beauty': ['Makeup', 'Beauty & Care', 'Skincare', 'Hair Care', 'Bath Products', 'Fragrance', 'Nail Care', 'Beauty Tools'],
    'Books, Films & Music': ['Ebooks', 'Courses', 'Music & Audio', 'Books', 'Movies', 'Sheet Music', 'Vinyl & CDs'],
    'Clothing': ['Tops & Tees', 'Dresses', 'Pants & Shorts', 'Outerwear', 'Activewear', 'Underwear & Sleepwear', 'Swimwear', 'Formal Wear', 'Costumes'],
    'Craft Supplies & Tools': ['Fonts', 'Craft Supplies', 'Craft Tools', 'Fabric & Sewing', 'Paper Crafts', 'Beads & Jewellery Making', 'Yarn & Fibre'],
    'Electronics & Accessories': ['Digital Tools', 'Apps', 'Websites', 'Electronics', 'Phone Accessories', 'Computer Accessories', 'Audio & Video Equipment'],
    'Gifts': ['Bundles', 'Gift Cards', 'Gift Sets', 'Gift Boxes', 'Occasion Gifts'],
    'Home & Living': ['Home & Decor', 'Furniture', 'Kitchen & Dining', 'Bedding & Bath', 'Lighting', 'Wall Decor', 'Storage & Organisation'],
    'Jewellery': ['Necklaces', 'Rings', 'Earrings', 'Bracelets & Anklets', 'Brooches & Pins', 'Jewellery Sets', 'Hair Jewellery'],
    'Kids & Baby': ['Baby Clothing', 'Kids Clothing', 'Baby Accessories', 'Nursery Decor', 'Toys for Kids', 'Educational Toys'],
    'Paper & Party Supplies': ['Templates', 'Invitations & Cards', 'Party Decor', 'Wrapping & Packaging', 'Stationery', 'Calendars & Planners'],
    'Pet Supplies': ['Pet Clothing', 'Pet Toys', 'Pet Beds & Furniture', 'Pet Feeding', 'Pet Accessories', 'Pet Care'],
    'Shoes': ['Sneakers', 'Boots', 'Sandals', 'Heels', 'Flats', "Men's Shoes", "Women's Shoes", 'Shoe Care'],
    'Toys & Games': ['Toys', 'Board Games & Puzzles', 'Dolls & Miniatures', 'Learning Toys', 'Outdoor Play', 'Sports & Fitness'],
    'Weddings': ['Wedding Clothing', 'Wedding Jewellery', 'Wedding Decor', 'Wedding Invitations', 'Bridal Accessories', 'Wedding Favours']
  };
  const DIGITAL_CATEGORIES = ['Digital Art', 'Graphics & Design', 'Photos & Videos', 'Ebooks', 'Courses', 'Music & Audio', 'Fonts', 'Digital Tools', 'Apps', 'Websites', 'Bundles', 'Gift Cards', 'Templates', 'Invitations & Cards', 'Wedding Invitations'];
  const CATEGORY_ALIASES = { Clothes: 'Clothing', Fashion: 'Clothing', Tools: 'Digital Tools' };
  const ALL_CATEGORIES = (function () {
    const list = [];
    Object.keys(CATEGORY_GROUPS).forEach((group) => {
      if (list.indexOf(group) < 0) list.push(group);
      CATEGORY_GROUPS[group].forEach((sub) => { if (list.indexOf(sub) < 0) list.push(sub); });
    });
    return list;
  })();
  const THEME_NAMES = ['violet', 'lavender', 'blush', 'cloud', 'ink'];
  const ALLOWED_IMAGE = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
  const ALLOWED_FILE_EXT = ['pdf', 'zip', 'rar', 'docx', 'xlsx', 'pptx', 'key', 'fig', 'psd', 'mp4', 'png', 'jpg', 'jpeg', 'webp'];
  const IMAGE_MAX = 2 * 1024 * 1024;
  const AVATAR_MAX = 400 * 1024;
  const FILE_MAX = 50 * 1024 * 1024;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const USERNAME_RE = /^[a-z0-9._]{3,20}$/;
  const HANDLE_RE = /^[A-Za-z0-9._]{1,30}$/;
  const X_HANDLE_RE = /^[A-Za-z0-9._]{1,15}$/;

  function normalizeCategory(value) {
    const raw = String(value == null ? '' : value).trim();
    return CATEGORY_ALIASES[raw] || raw;
  }
  function isDigitalCategory(value) { return DIGITAL_CATEGORIES.indexOf(normalizeCategory(value)) >= 0; }
  function themeForCategory(category) {
    const text = String(category || '');
    let sum = 0;
    for (let i = 0; i < text.length; i += 1) sum += text.charCodeAt(i);
    return THEME_NAMES[sum % THEME_NAMES.length];
  }
  function currencyForCountry(country) { return COUNTRY_CURRENCY[country] || 'PKR'; }
  function clean(value, max) { return String(value == null ? '' : value).trim().replace(/\s+/g, ' ').slice(0, max); }
  function digitsOf(value) { return String(value || '').replace(/\D/g, ''); }
  function codeFromTitle(title) {
    return String(title || '').replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'DG';
  }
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

  function makeError(status, code, message, fields) {
    const e = new Error(message || 'Something went wrong.');
    e.pde = { status: status, code: code, message: message || 'Something went wrong.', fields: fields || null };
    return e;
  }
  function hex(bytes) {
    return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  function randomHex(n) {
    const arr = new Uint8Array(n);
    crypto.getRandomValues(arr);
    return hex(arr);
  }
  function randomToken(bytes) {
    return randomHex(bytes || 24);
  }
  function randomCode6() {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  function hasSubtle() { return !!(window.crypto && window.crypto.subtle); }
  function fallbackHash(text) {
    let h1 = 0x811c9dc5;
    let h2 = 0xdeadbeef;
    const str = String(text);
    for (let i = 0; i < str.length; i++) {
      h1 = (h1 ^ str.charCodeAt(i)) >>> 0;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 = (h2 + str.charCodeAt(i) * (i + 7)) >>> 0;
      h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
    }
    return ('00000000' + h1.toString(16)).slice(-8) + ('00000000' + h2.toString(16)).slice(-8) + ('00000000' + (str.length * 2654435761 >>> 0).toString(16)).slice(-8) + ('00000000' + (h1 ^ h2).toString(16)).slice(-8);
  }
  async function sha256hex(text) {
    if (!hasSubtle()) return 'f1:' + fallbackHash(text);
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(text)));
    return hex(new Uint8Array(buf));
  }
  async function hashPassword(password, salt) {
    if (!hasSubtle()) return 'f1:' + fallbackHash(salt + ':' + password);
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 60000, hash: 'SHA-256' }, key, 256);
    return 'p1:' + hex(new Uint8Array(bits));
  }
  async function verifyPassword(password, salt, stored) {
    const text = String(stored || '');
    const value = await hashPassword(password, salt);
    if (text.indexOf('f1:') === 0) return 'f1:' + fallbackHash(salt + ':' + password) === text;
    return value === text;
  }
  async function safeEqual(a, b) {
    const x = String(a == null ? '' : a);
    const y = String(b == null ? '' : b);
    if (x.length !== y.length) return false;
    let diff = 0;
    for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
    return diff === 0;
  }

  /* ---------- TOTP (authenticator app codes) ---------- */
  const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  function base32Encode(bytes) {
    let bits = 0;
    let value = 0;
    let out = '';
    for (const b of bytes) {
      value = (value << 8) | b;
      bits += 8;
      while (bits >= 5) { out += BASE32[(value >>> (bits - 5)) & 31]; bits -= 5; }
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
      if (idx < 0) return new Uint8Array(0);
      value = (value << 5) | idx;
      bits += 5;
      if (bits >= 8) { out.push((value >>> (bits - 8)) & 255); bits -= 8; }
    }
    return new Uint8Array(out);
  }
  async function totpCode(secret, offset) {
    if (!hasSubtle()) return '';
    const keyBytes = base32Decode(secret);
    if (!keyBytes.length) return '';
    const counter = Math.floor(Date.now() / 1000 / 30) + (offset || 0);
    const msg = new Uint8Array(8);
    const hi = Math.floor(counter / 0x100000000);
    const lo = counter >>> 0;
    msg[0] = (hi >>> 24) & 255; msg[1] = (hi >>> 16) & 255; msg[2] = (hi >>> 8) & 255; msg[3] = hi & 255;
    msg[4] = (lo >>> 24) & 255; msg[5] = (lo >>> 16) & 255; msg[6] = (lo >>> 8) & 255; msg[7] = lo & 255;
    const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg));
    const start = sig[sig.length - 1] & 0xf;
    const num = (((sig[start] & 0x7f) << 24) | (sig[start + 1] << 16) | (sig[start + 2] << 8) | sig[start + 3]) % 1000000;
    return String(num).padStart(6, '0');
  }
  async function verifyTotp(secret, code) {
    const value = String(code || '').replace(/\s+/g, '');
    if (!/^\d{6}$/.test(value) || !secret) return false;
    for (const off of [-1, 0, 1]) {
      const expected = await totpCode(secret, off);
      if (expected && expected === value) return true;
    }
    return false;
  }
  function normBackupCode(code) { return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function makeBackupCodes(count) {
    const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    const codes = [];
    const arr = new Uint8Array(count * 8);
    crypto.getRandomValues(arr);
    for (let i = 0; i < count; i++) {
      let part = '';
      for (let j = 0; j < 8; j++) part += chars[arr[i * 8 + j] % chars.length];
      codes.push(part.slice(0, 4) + '-' + part.slice(4));
    }
    return codes;
  }
  async function consumeBackupCode(user, code) {
    const normalized = normBackupCode(code);
    if (normalized.length < 6) return false;
    const hashes = Array.isArray(user.backupCodes) ? user.backupCodes : [];
    const target = await sha256hex(normalized);
    const idx = hashes.indexOf(target);
    if (idx < 0) return false;
    hashes.splice(idx, 1);
    user.backupCodes = hashes;
    return true;
  }

  /* ---------- IndexedDB files ---------- */
  function idbOpen() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('no indexeddb')); return; }
      const req = indexedDB.open(FILE_DB, 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('files')) req.result.createObjectStore('files'); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('indexeddb'));
    });
  }
  async function idbPut(key, blob) {
    try {
      const db = await idbOpen();
      await new Promise((resolve, reject) => {
        const tx = db.transaction('files', 'readwrite');
        tx.objectStore('files').put(blob, key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      return true;
    } catch (err) { return false; }
  }
  async function idbGet(key) {
    try {
      const db = await idbOpen();
      const value = await new Promise((resolve, reject) => {
        const tx = db.transaction('files', 'readonly');
        const req = tx.objectStore('files').get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      db.close();
      return value;
    } catch (err) { return null; }
  }
  async function idbDel(key) {
    try {
      const db = await idbOpen();
      await new Promise((resolve) => {
        const tx = db.transaction('files', 'readwrite');
        tx.objectStore('files').delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
      db.close();
    } catch (err) { /* ignore */ }
  }

  /* ---------- Local database ---------- */
  let db = null;
  function freshDb() {
    return { v: 1, users: [], products: [], orders: [], payments: [], signups: [], challenges: [], session: null, seededCatalogIds: [], nextUserId: 1 };
  }
  function saveDb() {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (err) { /* storage can be full or blocked */ }
  }
  function loadDb() {
    if (db) return db;
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.v === 1 && Array.isArray(parsed.users) && Array.isArray(parsed.products)) db = parsed;
      }
    } catch (err) { db = null; }
    if (!db) db = freshDb();
    if (!Array.isArray(db.seededCatalogIds)) db.seededCatalogIds = [];
    if (!db.nextUserId) db.nextUserId = db.users.reduce((m, u) => Math.max(m, Number(u.id) || 0), 0) + 1;
    seedCatalog();
    return db;
  }
  function seedCatalog() {
    const catalog = Array.isArray(window.PDECatalog) ? window.PDECatalog : [];
    const now = new Date().toISOString();
    let changed = false;
    catalog.forEach((item, index) => {
      if (!item || typeof item.id !== 'string') return;
      if (db.seededCatalogIds.indexOf(item.id) >= 0) return;
      db.seededCatalogIds.push(item.id);
      changed = true;
      if (db.products.some((row) => row.id === item.id)) return;
      const data = Object.assign({}, item, { status: 'published', createdAt: now, updatedAt: now });
      db.products.push({ id: item.id, ownerEmail: SHOP_OWNER, status: 'published', sort: (index + 1) * 10, data: data, createdAt: now, updatedAt: now });
    });
    if (changed) saveDb();
  }
  function findUserByEmail(email) { return db.users.find((u) => u.email === String(email || '').toLowerCase()) || null; }
  function findUserById(id) { return db.users.find((u) => u.id === id) || null; }
  function currentUser() {
    const s = db.session;
    if (!s || !s.userId) return null;
    if (s.expiresAt && new Date(s.expiresAt).getTime() < Date.now()) { db.session = null; saveDb(); return null; }
    const user = findUserById(s.userId);
    if (!user || user.status !== 'active') return null;
    return user;
  }
  function setSession(user) {
    const now = Date.now();
    db.session = { userId: user.id, token: randomToken(24), createdAt: new Date(now).toISOString(), expiresAt: new Date(now + SESSION_DAYS * 86400000).toISOString() };
    saveDb();
  }
  function paymentMethodsFor(email) {
    return db.payments.filter((p) => p.userEmail === email)
      .sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0))
      .map((p) => ({ id: p.id, type: p.type, brand: p.brand, holder: p.holder, last4: p.last4, expiry: p.expiry, default: !!p.isDefault }));
  }
  function userPayload(row) {
    if (!row) return null;
    return {
      id: row.id, name: row.name, email: row.email, username: row.username,
      role: row.role === 'seller' ? 'seller' : 'buyer', status: row.status,
      joined: row.joined || '', lastLogin: row.lastLogin || '', passwordChanged: row.passwordChanged || '',
      phone: row.phone || '', city: row.city || '', country: row.country || '',
      currency: row.currency || currencyForCountry(row.country || ''), bio: row.bio || '',
      website: row.website || '', instagram: row.instagram || '', x: row.x || '', avatar: row.avatar || '',
      twoStep: !!row.twoStep, hasAuthenticator: !!row.totpSecret,
      paymentMethods: paymentMethodsFor(row.email)
    };
  }
  function addPaymentMethod(email, holderName, method, makeDefault) {
    const existing = db.payments.filter((p) => p.userEmail === email);
    if (existing.some((p) => p.type === method.type && p.brand === method.brand && p.last4 === method.last4)) return null;
    const isDefault = makeDefault || existing.length === 0;
    if (isDefault) existing.forEach((p) => { p.isDefault = false; });
    const id = 'pm-' + randomHex(5);
    db.payments.push({ id: id, userEmail: email, type: method.type, brand: method.brand, holder: holderName, last4: method.last4, expiry: method.expiry || '', isDefault: isDefault, addedAt: new Date().toISOString() });
    saveDb();
    return id;
  }

  /* ---------- Products ---------- */
  function listingToCard(row, index) {
    const d = row.data || {};
    if (!d.title) return null;
    const category = normalizeCategory(d.category);
    if (ALL_CATEGORIES.indexOf(category) < 0) return null;
    const price = Math.max(0, Math.round(Number(d.price) || 0));
    const includes = Array.isArray(d.includes) && d.includes.length ? d.includes.filter((x) => typeof x === 'string') : ['Digital download', d.format || 'File download'];
    const file = d.file && typeof d.file.name === 'string' ? { name: d.file.name, size: Number(d.file.size) || 0, type: d.file.type || '' } : null;
    const hasFile = !!(d.file && d.file.name && (d.hasLocalFile || d.fileUrl));
    return {
      id: row.id, code: d.code || codeFromTitle(d.title), title: d.title, category: category,
      cover: 'custom', theme: d.theme || themeForCategory(category),
      price: price, featured: -1000 + (index || 0), date: 100 + (index || 0),
      tagline: d.tagline || '', description: d.description || '',
      includes: includes, highlights: includes.slice(0, 3),
      audience: d.audience || 'creators and small teams',
      format: d.format || 'Digital download', tools: d.tools || 'any device',
      licenseIncluded: d.commercial === true, commercialExtra: 0,
      image: typeof d.image === 'string' ? d.image : '',
      file: file, hasFile: hasFile, fileUrl: d.fileUrl || '', seller: true
    };
  }
  function publishedCards() {
    const rows = db.products.filter((row) => row.status === 'published')
      .sort((a, b) => (a.sort || 0) - (b.sort || 0) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
    const cards = [];
    let idx = 0;
    rows.forEach((row) => {
      const card = listingToCard(row, idx);
      if (card) { cards.push(card); idx += 1; }
    });
    return cards;
  }
  function listingForClient(row) {
    const d = row.data || {};
    return {
      id: row.id, status: row.status, title: d.title || '', category: normalizeCategory(d.category) || 'Templates', format: d.format || '',
      price: Number(d.price) || 0, tagline: d.tagline || '', description: d.description || '',
      includes: Array.isArray(d.includes) ? d.includes : [], commercial: d.commercial === true,
      image: d.image || '', file: d.file || null, createdAt: row.createdAt || '', updatedAt: row.updatedAt || ''
    };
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
    return {
      id: row.id, date: row.dateLabel, createdAt: row.createdAt, name: row.name, email: row.email, phone: row.phone || '',
      items: Array.isArray(row.items) ? row.items : [], subtotal: row.subtotal, discount: row.discount, promo: row.promo || '', total: row.total,
      payment: row.paymentLabel, paymentType: row.paymentType, paymentRef: row.paymentRef || '', status: row.status
    };
  }
  function makeOrderId() {
    for (let i = 0; i < 20; i++) {
      const id = 'PDE-' + String(Math.floor(100000 + Math.random() * 900000));
      if (!db.orders.some((o) => o.id === id)) return id;
    }
    return 'PDE-' + Date.now().toString(36).toUpperCase();
  }

  /* ---------- Request handling ---------- */
  async function readImageUpload(file) {
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('read'));
      reader.readAsDataURL(file);
    });
  }

  async function parseListingForm(form, existing, productId) {
    const fields = {};
    const get = (name) => { const v = form.get(name); return v == null ? '' : String(v); };
    const title = clean(get('title'), 80);
    const category = normalizeCategory(get('category'));
    const format = clean(get('format'), 60);
    const priceRaw = get('price').trim();
    const tagline = clean(get('tagline'), 120);
    const description = get('description').trim().slice(0, 600);
    const includes = get('includes').split(/\r?\n/).map((s) => s.trim().replace(/^[-•]\s*/, '')).filter(Boolean).slice(0, 6);
    const commercial = get('commercial') === 'true' || get('commercial') === '1';
    const statusRaw = get('status');
    const status = statusRaw === 'published' ? 'published' : 'draft';
    if (title.length < 3) fields.title = 'Enter a product title with at least 3 characters.';
    if (ALL_CATEGORIES.indexOf(category) < 0) fields.category = 'Choose a category.';
    let price = 0;
    if (status === 'published') {
      if (format.length < 2) fields.format = 'Enter the product format, like PDF guide.';
      if (priceRaw === '' || !/^\d+$/.test(priceRaw) || Number(priceRaw) > 1000000) fields.price = 'Enter a whole number price in PKR, from 0 to 1,000,000.';
      else price = Number(priceRaw);
      if (tagline.length < 8) fields.tagline = 'Add a short tagline with at least 8 characters.';
      if (description.length < 20) fields.description = 'Add a description with at least 20 characters.';
    } else {
      if (priceRaw !== '' && (!/^\d+$/.test(priceRaw) || Number(priceRaw) > 1000000)) fields.price = 'Enter a whole number price in PKR.';
      else if (priceRaw !== '') price = Number(priceRaw);
    }
    const data = existing ? Object.assign({}, existing.data || {}) : {};
    let pendingBlob = null;
    let removeLocalFile = false;

    const imageFile = form.get('imageFile');
    const imageRef = String(form.get('imageUrl') || '');
    if (imageFile && typeof imageFile !== 'string') {
      if (ALLOWED_IMAGE[imageFile.type] === undefined || imageFile.size > IMAGE_MAX) {
        fields.image = 'Use a PNG, JPG or WebP image up to 2 MB.';
      } else {
        try { data.image = await readImageUpload(imageFile); }
        catch (err) { fields.image = 'Use a PNG, JPG or WebP image.'; }
      }
    } else if (existing) {
      if (imageRef && imageRef === data.image) { /* keep */ }
      else if (imageRef && (imageRef.indexOf('data:image/') === 0 || imageRef.indexOf('uploads/') === 0 || imageRef.indexOf('/uploads/') === 0)) { data.image = imageRef; }
      else { data.image = ''; }
    } else if (imageRef && (imageRef.indexOf('data:image/') === 0 || imageRef.indexOf('uploads/') === 0 || imageRef.indexOf('/uploads/') === 0)) {
      data.image = imageRef;
    } else {
      data.image = '';
    }
    if (fields.image) return { fields: fields, data: null, pendingBlob: null, removeLocalFile: false };

    const fileInput = form.get('file');
    const keepFile = get('keepFile') === '1';
    if (fileInput && typeof fileInput !== 'string' && fileInput.size > 0) {
      const originalName = clean(fileInput.name, 120) || 'download.bin';
      const ext = originalName.split('.').pop().toLowerCase();
      if (ALLOWED_FILE_EXT.indexOf(ext) < 0) fields.file = 'Use a PDF, ZIP, Office, design or media file.';
      else if (fileInput.size > FILE_MAX) fields.file = 'Use a file up to 50 MB.';
      else {
        pendingBlob = fileInput;
        data.file = { name: originalName, size: fileInput.size, type: fileInput.type || ext };
        data.hasLocalFile = true;
        data.fileUrl = '';
      }
    } else if (existing && keepFile) {
      /* keep current file */
    } else if (existing) {
      data.file = null;
      data.fileUrl = '';
      data.hasLocalFile = false;
      removeLocalFile = true;
    } else {
      data.file = null;
      data.fileUrl = '';
      data.hasLocalFile = false;
    }
    if (fields.file) return { fields: fields, data: null, pendingBlob: null, removeLocalFile: false };
    if (status === 'published' && isDigitalCategory(category) && !(data.file && data.file.name)) {
      fields.file = 'Add a digital file before you publish. You can save a draft without a file.';
    }
    if (Object.keys(fields).length) return { fields: fields, data: null, pendingBlob: null, removeLocalFile: false };
    Object.assign(data, { title: title, category: category, format: format || 'Digital download', price: price, tagline: tagline, description: description, includes: includes, commercial: commercial });
    return { fields: null, data: data, pendingBlob: pendingBlob, removeLocalFile: removeLocalFile };
  }

  function requireSeller(user) {
    if (!user) throw makeError(401, 'auth', 'Sign in to open the seller studio.');
    if (user.role !== 'seller') throw makeError(403, 'role', 'Your account is a buyer account. Become a seller first.');
    if (user.status !== 'active') throw makeError(403, 'suspended', 'This account is suspended.');
  }

  const ROUTES = [];
  function on(method, pattern, handler) {
    const re = new RegExp('^' + pattern.replace(/:[a-zA-Z]+/g, (m) => '(?<' + m.slice(1) + '>[^/]+)') + '$');
    ROUTES.push({ method: method, re: re, handler: handler });
  }

  on('GET', '/api/health', () => ({ ok: true }));
  on('GET', '/api/products', () => ({ products: publishedCards() }));
  on('GET', '/api/products/:id', (ctx, params, body, user) => {
    const p = publishedCards().find((x) => x.id === params.id);
    if (!p) throw makeError(404, 'missing', 'Product not found.');
    return { product: p };
  });
  on('GET', '/api/me', (ctx, params, body, user) => ({ user: userPayload(user) }));

  on('POST', '/api/auth/signup/start', async (ctx, params, b) => {
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const email = clean(b.email, 120).toLowerCase();
    const username = clean(b.username, 30).toLowerCase().replace(/^@+/, '');
    const password = String(b.password || '');
    const fields = {};
    if (!EMAIL_RE.test(email)) fields.email = 'Enter a valid email, like you@example.com.';
    if (!USERNAME_RE.test(username)) fields.username = 'Use 3 to 20 letters, numbers, dots or underscores.';
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) fields.password = 'Use 8 or more characters with a letter and a number.';
    if (password.length > 128) fields.password = 'Keep the password to 128 characters or less.';
    if (Object.keys(fields).length) throw makeError(422, 'invalid', 'Please check the marked fields.', fields);
    if (findUserByEmail(email)) throw makeError(409, 'email_taken', 'An account with this email already exists. Sign in instead.', { email: 'An account with this email already exists. Sign in instead.' });
    if (db.users.some((u) => u.username === username)) throw makeError(409, 'username_taken', 'That username is already taken. Try another.', { username: 'That username is already taken. Try another.' });
    const salt = randomHex(12);
    const passHash = await hashPassword(password, salt);
    const code = randomCode6();
    const nowIso = new Date().toISOString();
    db.signups = db.signups.filter((s) => s.email !== email && s.username !== username);
    db.signups.push({ email: email, username: username, passHash: passHash, salt: salt, code: code, verified: false, token: '', expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(), attempts: 0, lastSentAt: nowIso, createdAt: nowIso });
    saveDb();
    return { step: 'verify', email: email, expiresIn: 600, devCode: code };
  });

  on('POST', '/api/auth/signup/resend', async (ctx, params, b) => {
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const email = clean(b.email, 120).toLowerCase();
    const row = db.signups.slice().reverse().find((s) => s.email === email);
    if (!row) throw makeError(404, 'missing', 'Start the sign up again from step 1.', { email: 'Start the sign up again from step 1.' });
    if (row.verified) throw makeError(409, 'verified', 'This email is already verified. Continue to step 3.');
    row.code = randomCode6();
    row.expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    row.attempts = 0;
    row.lastSentAt = new Date().toISOString();
    saveDb();
    return { step: 'verify', email: email, expiresIn: 600, devCode: row.code };
  });

  on('POST', '/api/auth/signup/verify', async (ctx, params, b) => {
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const email = clean(b.email, 120).toLowerCase();
    const code = String(b.code || '').replace(/\s+/g, '');
    if (!EMAIL_RE.test(email)) throw makeError(422, 'invalid', 'Start the sign up again from step 1.');
    if (!/^\d{6}$/.test(code)) throw makeError(422, 'invalid', 'Enter the 6 digit code from your email.', { code: 'Enter the 6 digit code from your email.' });
    const row = db.signups.slice().reverse().find((s) => s.email === email);
    if (!row) throw makeError(404, 'missing', 'Start the sign up again from step 1.', { code: 'Start the sign up again from step 1.' });
    if (row.verified) throw makeError(409, 'verified', 'This email is already verified. Continue to step 3.');
    if (new Date(row.expiresAt).getTime() < Date.now()) throw makeError(410, 'expired', 'That code has expired. Send a new code.', { code: 'That code has expired. Send a new code.' });
    if (row.attempts >= 5) throw makeError(429, 'attempts', 'Too many wrong codes. Send a new code.', { code: 'Too many wrong codes. Send a new code.' });
    if (row.code !== code) {
      row.attempts += 1; saveDb();
      throw makeError(422, 'bad_code', 'That code is not correct. Check the code and try again.', { code: 'That code is not correct. Check the code and try again.' });
    }
    row.verified = true;
    row.token = randomToken(18);
    row.expiresAt = new Date(Date.now() + 20 * 60 * 1000).toISOString();
    saveDb();
    return { step: 'profile', email: email, token: row.token };
  });

  on('POST', '/api/auth/signup/complete', async (ctx, params, b) => {
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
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
    const row = db.signups.slice().reverse().find((s) => s.email === email);
    if (!row || !row.verified || !token || row.token !== token) throw makeError(403, 'signup_token', 'Your email check expired. Start the sign up again.');
    if (new Date(row.expiresAt).getTime() < Date.now()) throw makeError(410, 'signup_expired', 'Your email check expired. Start the sign up again.');
    if (Object.keys(fields).length) throw makeError(422, 'invalid', 'Please check the marked fields.', fields);
    if (findUserByEmail(email)) throw makeError(409, 'email_taken', 'An account with this email already exists. Sign in instead.', { email: 'An account with this email already exists. Sign in instead.' });
    if (db.users.some((u) => u.username === row.username)) throw makeError(409, 'username_taken', 'That username is already taken. Try another.', { username: 'That username is already taken. Try another.' });
    const firstUser = db.users.length === 0;
    const now = new Date().toISOString();
    const role = firstUser || email === SHOP_OWNER ? 'seller' : 'buyer';
    const user = {
      id: db.nextUserId++, name: name, email: email, username: row.username, passHash: row.passHash, salt: row.salt,
      role: role, status: 'active', joined: now, lastLogin: now, passwordChanged: now, phone: '', city: '',
      country: country, currency: currencyForCountry(country), bio: bio, website: website, instagram: '', x: '', avatar: '',
      twoStep: false, totpSecret: '', pendingSecret: '', backupCodes: [], failedLogins: 0, lockedUntil: ''
    };
    db.users.push(user);
    db.signups = db.signups.filter((s) => s.email !== email);
    setSession(user);
    return { user: userPayload(user) };
  });

  on('POST', '/api/auth/login', async (ctx, params, b) => {
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const email = clean(b.email, 120).toLowerCase();
    const password = String(b.password || '');
    if (!EMAIL_RE.test(email) || !password) throw makeError(422, 'invalid', 'Enter your email and password.');
    const user = findUserByEmail(email);
    if (!user) throw makeError(401, 'invalid_credentials', 'That email and password do not match a saved account.');
    const nowMs = Date.now();
    if (user.lockedUntil && new Date(user.lockedUntil).getTime() > nowMs) throw makeError(429, 'locked', 'Too many wrong tries. Try again in a few minutes.');
    const ok = await verifyPassword(password, user.salt, user.passHash);
    if (!ok) {
      user.failedLogins = (user.failedLogins || 0) + 1;
      if (user.failedLogins >= 5) { user.failedLogins = 0; user.lockedUntil = new Date(nowMs + 10 * 60 * 1000).toISOString(); }
      saveDb();
      throw makeError(401, 'invalid_credentials', 'That email and password do not match a saved account.');
    }
    if (user.status === 'suspended') throw makeError(403, 'suspended', 'This account is suspended. Contact support for help.');
    user.failedLogins = 0; user.lockedUntil = '';
    if (user.twoStep && user.totpSecret) {
      const token = randomToken(18);
      db.challenges.push({ token: token, userId: user.id, createdAt: new Date(nowMs).toISOString(), expiresAt: new Date(nowMs + 5 * 60 * 1000).toISOString(), attempts: 0 });
      saveDb();
      return { twoFactorRequired: true, challenge: token };
    }
    user.lastLogin = new Date(nowMs).toISOString();
    setSession(user);
    return { user: userPayload(user) };
  });

  on('POST', '/api/auth/login/2fa', async (ctx, params, b) => {
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const challenge = String(b.challenge || '');
    const code = String(b.code || '').trim();
    const row = db.challenges.find((c) => c.token === challenge);
    if (!row || new Date(row.expiresAt).getTime() < Date.now() || row.attempts >= 5) throw makeError(401, 'challenge', 'Your sign in check expired. Start again.');
    if (!code) throw makeError(422, 'invalid', 'Enter the 6 digit code from your authenticator app.', { code: 'Enter the code from your authenticator app.' });
    const user = findUserById(row.userId);
    let ok = false;
    if (user && user.twoStep && user.totpSecret) ok = (await verifyTotp(user.totpSecret, code)) || (await consumeBackupCode(user, code));
    if (!ok) { row.attempts += 1; saveDb(); throw makeError(401, 'bad_code', 'That code is not correct. Try again.', { code: 'That code is not correct. Try again.' }); }
    db.challenges = db.challenges.filter((c) => c.token !== challenge);
    if (user.status === 'suspended') throw makeError(403, 'suspended', 'This account is suspended. Contact support for help.');
    user.lastLogin = new Date().toISOString();
    setSession(user);
    return { user: userPayload(user) };
  });

  on('POST', '/api/auth/logout', (ctx, params, b, user) => { db.session = null; saveDb(); return { ok: true }; });
  on('POST', '/api/auth/logout-all', (ctx, params, b, user) => { if (!user) throw makeError(401, 'auth', 'Sign in first.'); db.session = null; saveDb(); return { ok: true }; });

  on('PATCH', '/api/me', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const fields = {};
    const updates = {};
    if (b.name !== undefined) { const name = clean(b.name, 60); if (name.length < 2) fields.name = 'Enter your full name.'; else updates.name = name; }
    if (b.username !== undefined) {
      const username = clean(b.username, 30).toLowerCase().replace(/^@+/, '');
      if (!USERNAME_RE.test(username)) fields.username = 'Use 3 to 20 letters, numbers, dots or underscores.';
      else if (db.users.some((u) => u.username === username && u.id !== user.id)) fields.username = 'That username is already taken. Try another.';
      else updates.username = username;
    }
    if (b.bio !== undefined) { const bio = String(b.bio || '').trim(); if (bio.length > 180) fields.bio = 'Keep your bio to 180 characters or less.'; else updates.bio = bio; }
    if (b.website !== undefined) {
      let site = String(b.website || '').trim();
      if (site) {
        if (!/^https?:\/\//i.test(site)) site = 'https://' + site;
        if (!/^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(site)) fields.website = 'Enter a full website link, like https://example.com.';
        else updates.website = site;
      } else updates.website = '';
    }
    if (b.instagram !== undefined) { const ig = String(b.instagram || '').trim().replace(/^@+/, ''); if (ig && !HANDLE_RE.test(ig)) fields.instagram = 'Use letters, numbers, dots or underscores only.'; else updates.instagram = ig; }
    if (b.x !== undefined) { const x = String(b.x || '').trim().replace(/^@+/, ''); if (x && !X_HANDLE_RE.test(x)) fields.x = 'Use up to 15 letters, numbers, dots or underscores.'; else updates.x = x; }
    if (b.phone !== undefined) { const phone = clean(b.phone, 24); if (phone && !/^[0-9+()\s-]{7,24}$/.test(phone)) fields.phone = 'Use numbers only, like 0300 1234567.'; else updates.phone = phone; }
    if (b.city !== undefined) updates.city = clean(b.city, 60);
    if (b.country !== undefined) { const country = clean(b.country, 60); if (!COUNTRY_CURRENCY[country]) fields.country = 'Choose your country from the list.'; else { updates.country = country; updates.currency = currencyForCountry(country); } }
    if (Object.keys(fields).length) throw makeError(422, 'invalid', 'Please check the marked fields.', fields);
    Object.assign(user, updates);
    saveDb();
    return { user: userPayload(user) };
  });

  on('POST', '/api/me/avatar', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const dataUrl = String(b.avatar || '');
    const m = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl);
    if (!m) throw makeError(422, 'invalid', 'Use a PNG, JPG or WebP image.', { avatar: 'Use a PNG, JPG or WebP image.' });
    const size = Math.floor(m[2].replace(/\s+/g, '').length * 3 / 4);
    if (!size || size > AVATAR_MAX) throw makeError(422, 'invalid', 'Use an image up to 400 KB.', { avatar: 'Use an image up to 400 KB.' });
    user.avatar = dataUrl;
    saveDb();
    return { user: userPayload(user) };
  });
  on('DELETE', '/api/me/avatar', (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    user.avatar = '';
    saveDb();
    return { user: userPayload(user) };
  });

  on('POST', '/api/me/password', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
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
    if (Object.keys(fields).length) throw makeError(422, 'invalid', 'Please check the marked fields.', fields);
    if (!(await verifyPassword(current, user.salt, user.passHash))) throw makeError(422, 'invalid', 'That password is not correct.', { current: 'That password is not correct.' });
    const salt = randomHex(12);
    user.passHash = await hashPassword(next, salt);
    user.salt = salt;
    user.passwordChanged = new Date().toISOString();
    saveDb();
    return { ok: true, user: userPayload(user) };
  });

  on('POST', '/api/me/2fa/setup', (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    if (user.twoStep && user.totpSecret) throw makeError(409, 'already', 'Two step verification is already on. Turn it off first to set a new key.');
    if (!hasSubtle()) throw makeError(500, 'server', 'Two step setup needs a secure https page.');
    const bytes = new Uint8Array(20);
    crypto.getRandomValues(bytes);
    const secret = base32Encode(bytes);
    user.pendingSecret = secret;
    saveDb();
    const issuer = 'Pak%20Digi%20Empire';
    const label = encodeURIComponent(user.email);
    return { secret: secret, otpauth: 'otpauth://totp/' + issuer + ':' + label + '?secret=' + secret + '&issuer=' + issuer + '&digits=6&period=30' };
  });
  on('POST', '/api/me/2fa/enable', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    const code = String((b && b.code) || '').trim();
    if (!user.pendingSecret) throw makeError(409, 'no_setup', 'Start the two step setup again.');
    if (!(await verifyTotp(user.pendingSecret, code))) throw makeError(422, 'invalid', 'That code is not correct. Check the time on your phone and try again.', { code: 'That code is not correct. Check the time on your phone and try again.' });
    const backupCodes = makeBackupCodes(8);
    const hashes = [];
    for (const c of backupCodes) hashes.push(await sha256hex(normBackupCode(c)));
    user.twoStep = true;
    user.totpSecret = user.pendingSecret;
    user.pendingSecret = '';
    user.backupCodes = hashes;
    saveDb();
    return { ok: true, backupCodes: backupCodes, user: userPayload(user) };
  });
  on('POST', '/api/me/2fa/disable', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const password = String(b.password || '');
    const code = String(b.code || '').trim();
    const fields = {};
    if (!password) fields.password = 'Enter your password.';
    if (!code) fields.code = 'Enter a code from your authenticator app.';
    if (Object.keys(fields).length) throw makeError(422, 'invalid', 'Please check the marked fields.', fields);
    if (!(await verifyPassword(password, user.salt, user.passHash))) throw makeError(422, 'invalid', 'That password is not correct.', { password: 'That password is not correct.' });
    const okCode = user.twoStep && user.totpSecret && ((await verifyTotp(user.totpSecret, code)) || (await consumeBackupCode(user, code)));
    if (!okCode) throw makeError(422, 'invalid', 'That code is not correct.', { code: 'That code is not correct.' });
    user.twoStep = false; user.totpSecret = ''; user.pendingSecret = ''; user.backupCodes = [];
    saveDb();
    return { ok: true, user: userPayload(user) };
  });

  on('POST', '/api/me/payment-methods', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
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
      if (Object.keys(fields).length) throw makeError(422, 'invalid', 'Please check the marked fields.', fields);
      method = { type: 'card', brand: cardBrandOf(digits), holder: holder, last4: digits.slice(-4), expiry: expiry };
    } else {
      const digits = digitsOf(b.wallet || b.number);
      if (digits.length < 10 || digits.length > 13) throw makeError(422, 'invalid', 'Enter a valid mobile number, like 0300 1234567.', { wallet: 'Enter a valid mobile number, like 0300 1234567.' });
      const brand = type === 'jazzcash' ? 'JazzCash' : 'EasyPaisa';
      method = { type: type, brand: brand, holder: user.name, last4: digits.slice(-4), expiry: '' };
    }
    if (db.payments.some((p) => p.userEmail === user.email && p.type === method.type && p.brand === method.brand && p.last4 === method.last4)) throw makeError(409, 'exists', 'This payment method is already in your account.');
    addPaymentMethod(user.email, method.holder, method, false);
    saveDb();
    return { user: userPayload(user) };
  });
  on('POST', '/api/me/payment-methods/:id/default', (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    const row = db.payments.find((p) => p.id === params.id && p.userEmail === user.email);
    if (!row) throw makeError(404, 'missing', 'Payment method not found.');
    db.payments.forEach((p) => { if (p.userEmail === user.email) p.isDefault = p.id === row.id; });
    saveDb();
    return { user: userPayload(user) };
  });
  on('DELETE', '/api/me/payment-methods/:id', (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    const row = db.payments.find((p) => p.id === params.id && p.userEmail === user.email);
    if (!row) throw makeError(404, 'missing', 'Payment method not found.');
    db.payments = db.payments.filter((p) => p.id !== row.id);
    if (row.isDefault) {
      const next = db.payments.filter((p) => p.userEmail === user.email).sort((a, b) => String(a.addedAt).localeCompare(String(b.addedAt)))[0];
      if (next) next.isDefault = true;
    }
    saveDb();
    return { user: userPayload(user) };
  });

  on('POST', '/api/me/become-seller', (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    if (user.status === 'suspended') throw makeError(403, 'suspended', 'This account is suspended.');
    if (user.role !== 'seller') { user.role = 'seller'; user.status = 'active'; saveDb(); }
    return { user: userPayload(user) };
  });
  on('DELETE', '/api/me', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    const owned = db.products.filter((row) => row.ownerEmail === user.email);
    for (const row of owned) await idbDel(row.id);
    db.products = db.products.filter((row) => row.ownerEmail !== user.email);
    db.orders = db.orders.filter((o) => o.userEmail !== user.email);
    db.payments = db.payments.filter((p) => p.userEmail !== user.email);
    db.users = db.users.filter((u) => u.id !== user.id);
    db.session = null;
    saveDb();
    return { ok: true };
  });

  on('GET', '/api/seller/overview', (ctx, params, b, user) => {
    requireSeller(user);
    const listings = db.products.filter((row) => row.ownerEmail === user.email)
      .sort((a, b2) => String(b2.createdAt || '').localeCompare(String(a.createdAt || ''))).map(listingForClient);
    const orders = db.orders.slice().sort((a, b2) => String(b2.createdAt || '').localeCompare(String(a.createdAt || '')))
      .map((row) => ({ email: row.email, name: row.name, order: orderPayload(row), userEmail: row.userEmail || '' }));
    const buyers = db.users.slice().sort((a, b2) => String(a.name).localeCompare(String(b2.name)))
      .map((u) => ({ name: u.name, email: u.email, username: u.username, role: u.role === 'seller' ? 'seller' : 'buyer', status: u.status, joined: u.joined }));
    return { listings: listings, orders: orders, buyers: buyers };
  });

  on('POST', '/api/seller/products', async (ctx, params, form, user) => {
    requireSeller(user);
    if (!form || typeof form.get !== 'function') throw makeError(400, 'bad_form', 'Invalid upload.');
    const status = String(form.get('status') || '') === 'published' ? 'published' : 'draft';
    const id = 'seller-' + Date.now().toString(36) + randomHex(4);
    const parsed = await parseListingForm(form, null, id);
    if (parsed.fields) throw makeError(422, 'invalid', 'Please check the marked fields.', parsed.fields);
    if (parsed.pendingBlob) {
      const stored = await idbPut(id, parsed.pendingBlob);
      if (!stored) throw makeError(422, 'invalid', 'The file could not be saved in this browser. Use a smaller file or a browser with free space.', { file: 'The file could not be saved in this browser. Use a smaller file.' });
      parsed.data.hasLocalFile = true;
    }
    const now = new Date().toISOString();
    const row = { id: id, ownerEmail: user.email, status: status, sort: 2000, data: Object.assign({}, parsed.data, { status: status, createdAt: now, updatedAt: now }), createdAt: now, updatedAt: now };
    db.products.push(row);
    saveDb();
    return { listing: listingForClient(row) };
  });

  on('PATCH', '/api/seller/products/:id', async (ctx, params, form, user) => {
    requireSeller(user);
    const row = db.products.find((r) => r.id === params.id && r.ownerEmail === user.email);
    if (!row) throw makeError(404, 'missing', 'Listing not found.');
    if (!form || typeof form.get !== 'function') throw makeError(400, 'bad_form', 'Invalid upload.');
    const status = String(form.get('status') || '') === 'published' ? 'published' : 'draft';
    const parsed = await parseListingForm(form, row, row.id);
    if (parsed.fields) throw makeError(422, 'invalid', 'Please check the marked fields.', parsed.fields);
    if (parsed.pendingBlob) {
      const stored = await idbPut(row.id, parsed.pendingBlob);
      if (!stored) throw makeError(422, 'invalid', 'The file could not be saved in this browser. Use a smaller file or a browser with free space.', { file: 'The file could not be saved in this browser. Use a smaller file.' });
      parsed.data.hasLocalFile = true;
    } else if (parsed.removeLocalFile) {
      await idbDel(row.id);
    }
    const now = new Date().toISOString();
    row.data = Object.assign({}, parsed.data, { status: status, updatedAt: now });
    row.status = status;
    row.updatedAt = now;
    saveDb();
    return { listing: listingForClient(row) };
  });

  on('DELETE', '/api/seller/products/:id', async (ctx, params, b, user) => {
    requireSeller(user);
    const row = db.products.find((r) => r.id === params.id && r.ownerEmail === user.email);
    if (!row) throw makeError(404, 'missing', 'Listing not found.');
    db.products = db.products.filter((r) => r.id !== row.id);
    await idbDel(row.id);
    saveDb();
    return { ok: true };
  });

  on('PATCH', '/api/seller/products/:id/status', (ctx, params, b, user) => {
    requireSeller(user);
    const row = db.products.find((r) => r.id === params.id && r.ownerEmail === user.email);
    if (!row) throw makeError(404, 'missing', 'Listing not found.');
    const status = b && b.status === 'published' ? 'published' : 'draft';
    const d = row.data || {};
    if (status === 'published' && isDigitalCategory(d.category) && !(d.file && d.file.name)) throw makeError(422, 'invalid', 'Add a digital file before publishing.', { file: 'Add a digital file before publishing.' });
    const now = new Date().toISOString();
    d.status = status; d.updatedAt = now;
    row.status = status; row.updatedAt = now;
    saveDb();
    return { listing: listingForClient(row) };
  });

  on('PATCH', '/api/seller/orders/:id/status', (ctx, params, b, user) => {
    requireSeller(user);
    const row = db.orders.find((o) => o.id === params.id);
    if (!row) throw makeError(404, 'missing', 'Order not found.');
    const next = b && b.status;
    if (next !== 'paid' && next !== 'refunded' && next !== 'cancelled') throw makeError(422, 'invalid', 'Unknown order status.');
    if (next === 'paid' && row.status !== 'pending') throw makeError(409, 'state', 'Only pending orders can be marked as paid.');
    if (next === 'refunded' && row.status !== 'paid') throw makeError(409, 'state', 'Only paid orders can be refunded.');
    row.status = next;
    saveDb();
    return { order: orderPayload(row) };
  });

  on('POST', '/api/seller/buyers/:email/suspend', (ctx, params, b, user) => {
    requireSeller(user);
    const email = decodeURIComponent(String(params.email || '')).toLowerCase();
    const target = findUserByEmail(email);
    if (!target) throw makeError(404, 'missing', 'Account not found.');
    if (target.role === 'seller' || target.email === user.email) throw makeError(403, 'forbidden', 'Seller accounts cannot be suspended here.');
    target.status = 'suspended';
    if (db.session && db.session.userId === target.id) db.session = null;
    saveDb();
    return { ok: true };
  });
  on('POST', '/api/seller/buyers/:email/reactivate', (ctx, params, b, user) => {
    requireSeller(user);
    const email = decodeURIComponent(String(params.email || '')).toLowerCase();
    const target = findUserByEmail(email);
    if (!target) throw makeError(404, 'missing', 'Account not found.');
    if (target.role === 'seller') throw makeError(403, 'forbidden', 'Seller accounts cannot be changed here.');
    target.status = 'active';
    saveDb();
    return { ok: true };
  });

  on('POST', '/api/orders', async (ctx, params, b, user) => {
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const name = clean(b.name, 80);
    const email = clean(b.email, 120).toLowerCase();
    const phone = clean(b.phone, 24);
    const fields = {};
    if (name.length < 2) fields.name = 'Enter your full name.';
    if (!EMAIL_RE.test(email)) fields.email = 'Enter a valid email, like you@example.com.';
    const rawItems = Array.isArray(b.items) ? b.items.slice(0, 30) : [];
    if (!rawItems.length) throw makeError(422, 'empty', 'Your cart is empty.');
    if (Object.keys(fields).length) throw makeError(422, 'invalid', 'Please check the marked fields.', fields);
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
      lines.push({ id: p.id, title: p.title, license: license, qty: qty, unit: unit, line: unit * qty, meta: licenseLabel(p, license) + ' × ' + qty, hasFile: !!p.hasFile });
    });
    if (!lines.length) throw makeError(422, 'empty', 'Your cart has no available products.');
    const subtotal = lines.reduce((sum, l) => sum + l.line, 0);
    const promo = String(b.promo || '').trim().toUpperCase();
    const percent = PROMO_CODES[promo] || 0;
    const discount = percent ? Math.round(subtotal * percent / 100) : 0;
    if (subtotal >= GIFT_THRESHOLD && !lines.some((l) => l.id === GIFT_ID) && byId.has(GIFT_ID)) {
      const gift = byId.get(GIFT_ID);
      lines.push({ id: gift.id, title: gift.title, license: 'personal', qty: 1, unit: 0, line: 0, meta: 'Free gift · Personal license × 1', hasFile: !!gift.hasFile });
    }
    const total = subtotal - discount;
    let payType = 'card';
    let payLabel = '';
    const payRef = clean(b.reference, 60);
    let newMethod = null;
    const payValue = String(b.payment || 'card');
    if (payValue === 'saved' || payValue.indexOf('saved:') === 0) {
      if (!user) throw makeError(401, 'auth', 'Sign in to use a saved payment method.');
      const id = payValue.indexOf('saved:') === 0 ? payValue.slice(6) : String(b.savedMethodId || '');
      const pm = db.payments.find((p) => p.id === id && p.userEmail === user.email);
      if (!pm) throw makeError(422, 'invalid', 'That saved payment method is no longer available. Choose another method.');
      payType = pm.type;
      payLabel = pm.brand + ' ending ' + pm.last4;
    } else if (payValue === 'jazzcash' || payValue === 'easypaisa') {
      const digits = digitsOf(b.wallet);
      if (digits.length < 10 || digits.length > 13) throw makeError(422, 'invalid', 'Enter a valid mobile number, like 0300 1234567.', { wallet: 'Enter a valid mobile number, like 0300 1234567.' });
      if (payRef.length < 4) throw makeError(422, 'invalid', 'Enter the transaction ID from your wallet app.', { reference: 'Enter the transaction ID from your wallet app.' });
      payType = payValue;
      const brand = payType === 'jazzcash' ? 'JazzCash' : 'EasyPaisa';
      payLabel = brand + ' ending ' + digits.slice(-4);
      if (user && b.saveMethod) newMethod = { type: payType, brand: brand, holder: user.name, last4: digits.slice(-4), expiry: '' };
    } else {
      const holder = clean(b.cardName, 80);
      const digits = digitsOf(b.cardNumber);
      const expiry = clean(b.expiry, 5);
      const cvc = digitsOf(b.cvc);
      if (holder.length < 2) fields.cardName = 'Enter the name on the card.';
      if (digits.length < 13 || digits.length > 19 || !luhnValid(digits)) fields.cardNumber = 'Enter a valid card number.';
      if (!expiryIsFuture(expiry)) fields.expiry = 'Use MM/YY with a date in the future.';
      if (!/^\d{3,4}$/.test(cvc)) fields.cvc = 'Enter 3 or 4 digits.';
      if (Object.keys(fields).length) throw makeError(422, 'invalid', 'Please check the marked fields.', fields);
      payType = 'card';
      const brand = cardBrandOf(digits);
      payLabel = brand + ' ending ' + digits.slice(-4);
      if (user && b.saveMethod) newMethod = { type: 'card', brand: brand, holder: holder, last4: digits.slice(-4), expiry: expiry };
    }
    const orderUserEmail = user && user.email === email ? user.email : null;
    const id = makeOrderId();
    const now = new Date();
    const dateLabel = now.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    const items = lines.map((l) => ({ id: l.id, title: l.title, meta: l.meta, price: l.line, license: l.license, qty: l.qty, hasFile: l.hasFile }));
    const order = { id: id, userEmail: orderUserEmail, name: name, email: email, phone: phone, items: items, subtotal: subtotal, discount: discount, promo: percent ? promo : '', total: total, paymentType: payType, paymentLabel: payLabel, paymentRef: payRef, status: 'pending', createdAt: now.toISOString(), dateLabel: dateLabel };
    db.orders.push(order);
    if (user && b.saveMethod && newMethod) addPaymentMethod(user.email, newMethod.holder || user.name, newMethod, false);
    saveDb();
    return { order: orderPayload(order), user: user ? userPayload(user) : null };
  });

  on('GET', '/api/orders', (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    const rows = db.orders.filter((o) => o.userEmail === user.email).sort((a, b2) => String(b2.createdAt || '').localeCompare(String(a.createdAt || '')));
    return { orders: rows.map(orderPayload) };
  });

  async function handle(method, path, body) {
    const d = loadDb();
    const url = String(path || '').split('?')[0];
    for (const route of ROUTES) {
      if (route.method !== method) continue;
      const m = route.re.exec(url);
      if (!m) continue;
      const user = currentUser();
      const result = await route.handler({}, m.groups || {}, body, user);
      return result || {};
    }
    throw makeError(404, 'missing', 'API route not found.');
  }

  /* ---------- Downloads and data export (links point at /api paths) ---------- */
  function notify(text) {
    const el = document.createElement('div');
    el.textContent = text;
    el.setAttribute('role', 'alert');
    el.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1f2328;color:#fff;padding:10px 16px;border-radius:10px;font:14px Arial,sans-serif;z-index:99999;box-shadow:0 6px 20px rgba(0,0,0,.25);max-width:90vw;text-align:center;';
    document.body.appendChild(el);
    window.setTimeout(() => el.remove(), 4500);
  }
  function saveBlob(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name || 'download';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  async function downloadOrderFile(orderId, itemId) {
    const d = loadDb();
    const user = currentUser();
    if (!user) { notify('Sign in to download your file.'); return; }
    const order = d.orders.find((o) => o.id === orderId);
    if (!order || order.userEmail !== user.email) { notify('Order not found.'); return; }
    if (order.status !== 'paid') { notify('This file unlocks after the seller verifies your payment.'); return; }
    const item = (order.items || []).find((it) => it && it.id === itemId && it.hasFile);
    if (!item) { notify('This item has no downloadable file.'); return; }
    const row = d.products.find((r) => r.id === item.id && r.ownerEmail);
    if (!row) { notify('File not found.'); return; }
    const data = row.data || {};
    const fileName = (data.file && data.file.name) ? data.file.name : (item.title || 'download');
    if (data.hasLocalFile) {
      const blob = await idbGet(row.id);
      if (blob) { saveBlob(blob, fileName); return; }
    }
    if (data.fileUrl) {
      try {
        const res = await fetch(data.fileUrl);
        if (!res.ok) throw new Error('missing');
        saveBlob(await res.blob(), fileName);
        return;
      } catch (err) { notify('The file could not be loaded. Check your connection and try again.'); return; }
    }
    notify('File not found.');
  }
  function exportAccount() {
    const d = loadDb();
    const user = currentUser();
    if (!user) { notify('Sign in first.'); return; }
    const account = userPayload(user);
    delete account.paymentMethods;
    const orders = d.orders.filter((o) => o.userEmail === user.email).map(orderPayload);
    const blob = new Blob([JSON.stringify({ exported: new Date().toISOString(), account: account, orders: orders }, null, 2)], { type: 'application/json' });
    saveBlob(blob, 'pak-digi-empire-account.json');
  }
  document.addEventListener('click', (event) => {
    if (!window.PDEIsLocalMode) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const a = target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    if (href === '/api/me/export') {
      event.preventDefault();
      exportAccount();
      return;
    }
    const m = /^\/api\/orders\/([^/]+)\/download\/([^/]+)$/.exec(href);
    if (m) {
      event.preventDefault();
      downloadOrderFile(decodeURIComponent(m[1]), decodeURIComponent(m[2]));
    }
  }, true);

  function activate() {
    window.PDEIsLocalMode = true;
    const foot = document.querySelector('.footer-bottom');
    if (foot && !document.getElementById('pdeLocalNotice')) {
      const p = document.createElement('p');
      p.id = 'pdeLocalNotice';
      p.className = 'footer-note';
      p.textContent = 'Static site mode: accounts, orders and uploads are saved in this browser only.';
      foot.appendChild(p);
    }
  }

  window.PDELocalBackend = { handle: handle, activate: activate };
  loadDb();
})();
