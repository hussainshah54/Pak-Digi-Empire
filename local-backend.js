/* Pak Digi Empire: hosted Supabase backend for the static site.
   Accounts, profiles, products, orders, payment methods and files are stored
   in the hosted Supabase project. The browser uses only the public key. */
(function () {
  'use strict';

  const SB_URL = 'https://kjcvriawtczuwiyulndy.supabase.co';
  const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqY3ZyaWF3dGN6dXdpeXVsbmR5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3NjExNDIsImV4cCI6MjExMzMzNzE0Mn0.MUl4UygAFbGfN8FoM4HALvtnfDcL_T1FxuMY6zEWu8k';
  const SESSION_KEY = 'pde_sb_session';
  const SIGNUP_KEY = 'pde_signup_pending';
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
  const CATEGORY_GROUPS = {
    'Art & Design': ['Digital Art', 'Graphics & Design', 'Photos & Videos', 'Wallpapers', 'Illustrations', '3D Models'],
    'Books & Learning': ['Ebooks', 'Courses', 'Study Guides', 'Exam Prep', 'Language Learning', 'Teaching Resources'],
    'Templates & Printables': ['Templates', 'Invitations & Cards', 'Wedding Invitations', 'Notion Templates', 'Resume Templates', 'Presentation Templates', 'Social Media Templates', 'Website Templates', 'Email Templates', 'Spreadsheets & Trackers', 'Planners & Journals', 'Calendars', 'Coloring Pages', 'Stickers & Clipart', 'Mockups'],
    'Web & Code': ['Browser Extensions', 'Landing Pages', 'Code Snippets', 'WordPress Themes', 'UI Kits'],
    'Software & Tools': ['Digital Tools', 'Apps', 'Websites', 'Fonts', 'Automations'],
    'Audio & Music': ['Music & Audio', 'Sound Effects', 'Audio Presets', 'Voice Packs'],
    'Business & Marketing': ['Business Templates', 'Marketing Kits', 'Brand Kits', 'SEO Guides'],
    'Bundles & Gifts': ['Bundles', 'Gift Cards']
  };
  const DIGITAL_CATEGORIES = (function () { const list = []; Object.keys(CATEGORY_GROUPS).forEach((group) => { CATEGORY_GROUPS[group].forEach((sub) => { if (list.indexOf(sub) < 0) list.push(sub); }); }); return list; })();
  const CATEGORY_ALIASES = { Tools: 'Digital Tools' };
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
  const ALLOWED_VIDEO = { 'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov' };
  const ALLOWED_FILE_EXT = ['pdf', 'zip', 'rar', 'docx', 'xlsx', 'pptx', 'key', 'fig', 'psd', 'mp4', 'png', 'jpg', 'jpeg', 'webp'];
  const IMAGE_MAX = 2 * 1024 * 1024;
  const VIDEO_MAX = 50 * 1024 * 1024;
  const MIN_LISTING_IMAGES = 5;
  const MAX_LISTING_IMAGES = 20;
  const MIN_LISTING_VIDEOS = 1;
  const MAX_LISTING_VIDEOS = 5;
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
  function isDigitalCategory(value) {
    const name = normalizeCategory(value);
    return DIGITAL_CATEGORIES.indexOf(name) >= 0 || Object.prototype.hasOwnProperty.call(CATEGORY_GROUPS, name);
  }
  function themeForCategory(category) {
    const text = String(category || '');
    let sum = 0;
    for (let i = 0; i < text.length; i += 1) sum += text.charCodeAt(i);
    return THEME_NAMES[sum % THEME_NAMES.length];
  }
  function currencyForCountry(country) { return COUNTRY_CURRENCY[country] || ''; }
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
  function randomToken(bytes) { return randomHex(bytes || 24); }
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

  /* ---------- Storage helpers ---------- */
  function readJson(storage, key) {
    try {
      const raw = storage.getItem(key);
      if (!raw) return null;
      const val = JSON.parse(raw);
      return val && typeof val === 'object' ? val : null;
    } catch (err) { return null; }
  }
  function writeJson(storage, key, value) {
    try {
      if (value == null) storage.removeItem(key);
      else storage.setItem(key, JSON.stringify(value));
    } catch (err) { /* storage can be blocked */ }
  }

  /* ---------- Supabase session ---------- */
  let session = readJson(localStorage, SESSION_KEY);
  let pendingSignup = null;
  let pendingTwoFactor = null;

  function saveSession(data) {
    if (!data || !data.access_token) return;
    session = {
      access_token: data.access_token,
      refresh_token: data.refresh_token || '',
      expires_at: Date.now() + (Number(data.expires_in) || 3600) * 1000,
      user: data.user || (session && session.user) || null
    };
    writeJson(localStorage, SESSION_KEY, session);
  }
  function clearSession() {
    session = null;
    writeJson(localStorage, SESSION_KEY, null);
  }
  async function refreshSession() {
    if (!session || !session.refresh_token) { clearSession(); return null; }
    const res = await fetch(SB_URL + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST',
      headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.access_token) { clearSession(); return null; }
    saveSession(data);
    return session;
  }
  async function ensureSession() {
    if (!session) return null;
    if (session.expires_at && session.expires_at - 30000 > Date.now()) return session;
    return await refreshSession();
  }
  async function authPost(path, body, token) {
    const headers = { apikey: SB_KEY, 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await fetch(SB_URL + '/auth/v1/' + path, { method: 'POST', headers: headers, body: JSON.stringify(body || {}) });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const err = new Error((data && (data.msg || data.message || data.error_description || data.error)) || 'Request failed.');
      err.sb = { status: res.status, message: err.message, code: data && (data.error_code || data.code) };
      throw err;
    }
    return data || {};
  }
  async function authRequest(method, path, body) {
    const s = await ensureSession();
    if (!s) throw makeError(401, 'auth', 'Sign in first.');
    const headers = { apikey: SB_KEY, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' };
    let res = await fetch(SB_URL + '/auth/v1/' + path, { method: method, headers: headers, body: body === undefined ? undefined : JSON.stringify(body) });
    if (res.status === 401 && s.refresh_token) {
      const ns = await refreshSession();
      if (ns) {
        headers.Authorization = 'Bearer ' + ns.access_token;
        res = await fetch(SB_URL + '/auth/v1/' + path, { method: method, headers: headers, body: body === undefined ? undefined : JSON.stringify(body) });
      }
    }
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (err) { data = null; }
    if (!res.ok) {
      const msg = (data && (data.msg || data.message || data.error_description)) || 'Request failed.';
      const err = new Error(msg);
      err.sb = { status: res.status, message: msg, code: data && (data.error_code || data.code) };
      throw err;
    }
    return data || {};
  }

  /* ---------- Supabase REST helpers ---------- */
  async function rest(method, path, body, opts) {
    const s = await ensureSession();
    const headers = {
      apikey: SB_KEY,
      Authorization: 'Bearer ' + (s ? s.access_token : SB_KEY),
      'Content-Type': 'application/json'
    };
    if (opts && opts.prefer) headers.Prefer = opts.prefer;
    let res = await fetch(SB_URL + '/rest/v1/' + path, { method: method, headers: headers, body: body === undefined ? undefined : JSON.stringify(body) });
    if (res.status === 401 && s && s.refresh_token) {
      const ns = await refreshSession();
      if (ns) {
        headers.Authorization = 'Bearer ' + ns.access_token;
        res = await fetch(SB_URL + '/rest/v1/' + path, { method: method, headers: headers, body: body === undefined ? undefined : JSON.stringify(body) });
      }
    }
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (err) { data = null; }
    if (!res.ok) {
      const msg = (data && (data.message || data.msg || data.error_description || data.error)) || 'Something went wrong.';
      const err = new Error(msg);
      err.sb = { status: res.status, message: msg, code: data && data.code };
      throw err;
    }
    return data;
  }
  async function rpc(name, args) { return await rest('POST', 'rpc/' + name, args || {}); }
  async function restWithToken(method, path, body, token) {
    const res = await fetch(SB_URL + '/rest/v1/' + path, {
      method: method,
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: body === undefined || body === null ? undefined : JSON.stringify(body)
    });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (err) { data = null; }
    if (!res.ok) {
      const msg = (data && (data.message || data.msg || data.error_description || data.error)) || 'Something went wrong.';
      const err = new Error(msg);
      err.sb = { status: res.status, message: msg, code: data && data.code };
      throw err;
    }
    return data;
  }
  async function rpcAs(token, name, args) { return await restWithToken('POST', 'rpc/' + name, args || {}, token); }
  async function storageUpload(bucket, path, file, contentType) {
    const s = await ensureSession();
    if (!s) throw makeError(401, 'auth', 'Sign in first.');
    const res = await fetch(SB_URL + '/storage/v1/object/' + bucket + '/' + path, {
      method: 'POST',
      headers: {
        apikey: SB_KEY,
        Authorization: 'Bearer ' + s.access_token,
        'Content-Type': contentType || 'application/octet-stream',
        'x-upsert': 'true'
      },
      body: file
    });
    if (!res.ok) {
      const t = await res.text().catch(() => '');
      throw makeError(500, 'upload', 'The file could not be uploaded. Check your connection and try again.', null);
    }
  }
  async function storageDelete(bucket, path) {
    if (!path) return;
    try {
      const s = await ensureSession();
      if (!s) return;
      await fetch(SB_URL + '/storage/v1/object/' + bucket + '/' + path, {
        method: 'DELETE',
        headers: { apikey: SB_KEY, Authorization: 'Bearer ' + s.access_token }
      });
    } catch (err) { /* ignore cleanup errors */ }
  }
  async function storageSignedUrl(path) {
    const s = await ensureSession();
    if (!s) throw makeError(401, 'auth', 'Sign in first.');
    const res = await fetch(SB_URL + '/storage/v1/object/sign/product-files/' + path, {
      method: 'POST',
      headers: { apikey: SB_KEY, Authorization: 'Bearer ' + s.access_token, 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: 120 })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.signedURL) throw makeError(404, 'missing', 'File not found.');
    return SB_URL + '/storage/v1' + data.signedURL;
  }
  function publicUrl(bucket, path) { return SB_URL + '/storage/v1/object/public/' + bucket + '/' + path; }

  /* ---------- Data helpers ---------- */
  const PROFILE_COLS = 'id,name,email,username,role,status,joined,last_login,password_changed,phone,city,country,currency,bio,website,instagram,x,avatar,two_step,terms_accepted_at,created_at,updated_at';
  async function fetchProfile(uid) {
    if (!uid) return null;
    const rows = await rest('GET', 'profiles?id=eq.' + encodeURIComponent(uid) + '&select=' + PROFILE_COLS);
    return (rows && rows[0]) || null;
  }
  async function fetchPayments(uid) {
    if (!uid) return [];
    const rows = await rest('GET', 'payment_methods?user_id=eq.' + encodeURIComponent(uid) + '&select=*&order=is_default.desc,added_at.asc');
    return (rows || []).map((r) => ({ id: r.id, type: r.type, brand: r.brand, holder: r.holder, last4: r.last4, expiry: r.expiry || '', default: !!r.is_default }));
  }
  function userPayload(profile, payments, payoutAccount) {
    if (!profile) return null;
    return {
      id: profile.id, name: profile.name, email: profile.email, username: profile.username,
      role: profile.role === 'seller' ? 'seller' : 'buyer', status: profile.status,
      joined: profile.joined || '', lastLogin: profile.last_login || '', passwordChanged: profile.password_changed || '',
      phone: profile.phone || '', city: profile.city || '', country: profile.country || '',
      currency: profile.currency || currencyForCountry(profile.country || ''), bio: profile.bio || '',
      website: profile.website || '', instagram: profile.instagram || '', x: profile.x || '', avatar: profile.avatar || '',
      twoStep: !!profile.two_step, hasAuthenticator: !!profile.two_step,
      paymentMethods: payments || [], payoutAccount: payoutAccount || null
    };
  }
  async function fetchPayoutAccount() {
    try {
      const row = await rpc('pde_get_payout_account', {});
      if (!row || !row.method) return null;
      return { method: row.method, title: row.title || '', bank: row.bank || '', account: row.account || '', extra: row.extra || '', updatedAt: row.updatedAt || '' };
    } catch (err) { return null; }
  }
  async function mePayload(profile) {
    if (!profile) return null;
    const results = await Promise.all([fetchPayments(profile.id), fetchPayoutAccount()]);
    return userPayload(profile, results[0], results[1]);
  }
  async function currentUser() {
    const s = await ensureSession();
    if (!s || !s.user || !s.user.id) return null;
    let profile = null;
    try { profile = await fetchProfile(s.user.id); } catch (err) { profile = null; }
    if (!profile || profile.status !== 'active') return null;
    return profile;
  }
  function pendingStorage(storage, key) {
    const obj = readJson(storage, key);
    if (!obj || !obj.expiresAt || obj.expiresAt < Date.now()) return null;
    return obj;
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
    const hasFile = !!(d.file && d.file.name && (d.filePath || d.fileUrl));
    const images = (Array.isArray(d.images) ? d.images.filter((x) => typeof x === 'string' && x) : []);
    if (!images.length && typeof d.image === 'string' && d.image) images.push(d.image);
    const videos = (Array.isArray(d.videos) ? d.videos.filter((x) => typeof x === 'string' && x) : []);
    return {
      id: row.id, code: d.code || codeFromTitle(d.title), title: d.title, category: category,
      cover: 'custom', theme: d.theme || themeForCategory(category),
      price: price, featured: -1000 + (index || 0), date: 100 + (index || 0),
      tagline: d.tagline || '', description: d.description || '',
      includes: includes, highlights: includes.slice(0, 3),
      audience: d.audience || 'creators and small teams',
      format: d.format || 'Digital download', tools: d.tools || 'any device',
      licenseIncluded: d.commercial === true, commercialExtra: 0,
      image: images[0] || '', images: images, videos: videos,
      file: file, hasFile: hasFile, fileUrl: d.fileUrl || '', seller: true
    };
  }
  async function publishedRows() {
    return (await rest('GET', 'products?status=eq.published&review_status=eq.approved&select=*&order=sort.asc,created_at.asc&limit=200')) || [];
  }
  async function publishedCards() {
    const rows = await publishedRows();
    const totals = {};
    try {
      const ratings = (await rest('GET', 'reviews?select=product_id,rating&limit=5000')) || [];
      ratings.forEach((r) => {
        const key = r.product_id;
        if (!totals[key]) totals[key] = { sum: 0, count: 0 };
        totals[key].sum += Number(r.rating) || 0;
        totals[key].count += 1;
      });
    } catch (err) { /* ratings stay empty */ }
    const cards = [];
    let idx = 0;
    rows.forEach((row) => {
      const card = listingToCard(row, idx);
      if (!card) return;
      const t = totals[card.id];
      card.reviewsCount = t ? t.count : 0;
      card.rating = t && t.count ? Math.round((t.sum / t.count) * 10) / 10 : 0;
      cards.push(card);
      idx += 1;
    });
    cards.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0) ||
      (Number(b.reviewsCount) || 0) - (Number(a.reviewsCount) || 0) ||
      String(a.title || '').localeCompare(String(b.title || ''), 'en', { sensitivity: 'base' }));
    return cards;
  }
  function listingForClient(row) {
    const d = row.data || {};
    const images = (Array.isArray(d.images) ? d.images.filter((x) => typeof x === 'string' && x) : []);
    if (!images.length && typeof d.image === 'string' && d.image) images.push(d.image);
    const videos = (Array.isArray(d.videos) ? d.videos.filter((x) => typeof x === 'string' && x) : []);
    return {
      id: row.id, status: row.status, reviewStatus: row.review_status || 'pending', reviewNote: row.review_note || '', reviewedAt: row.reviewed_at || null,
      title: d.title || '', category: normalizeCategory(d.category) || 'Templates', format: d.format || '',
      price: Number(d.price) || 0, tagline: d.tagline || '', description: d.description || '',
      includes: Array.isArray(d.includes) ? d.includes : [], commercial: d.commercial === true,
      image: images[0] || '', images: images, videos: videos, file: d.file || null,
      createdAt: row.created_at || row.createdAt || '', updatedAt: row.updated_at || row.updatedAt || ''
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
      id: row.id, date: row.date_label || row.date || '', createdAt: row.created_at || row.createdAt || '', paidAt: row.paid_at || row.paidAt || '', name: row.name, email: row.email, phone: row.phone || '',
      items: Array.isArray(row.items) ? row.items : [], subtotal: row.subtotal, total: row.total,
      refundAmount: Number(row.refund_amount != null ? row.refund_amount : row.refundAmount) || 0,
      refundedAt: row.refunded_at || row.refundedAt || '',
      platformFee: Number(row.platform_fee != null ? row.platform_fee : row.platformFee) || 0,
      sellerEarning: Number(row.seller_earning != null ? row.seller_earning : row.sellerEarning) || 0,
      feePercent: Number(row.fee_percent != null ? row.fee_percent : row.feePercent) || 0,
      payment: row.payment_label || row.payment || '', paymentType: row.payment_type || row.paymentType || '', paymentRef: row.payment_ref || row.paymentRef || '', status: row.status,
      case: row.case || null
    };
  }
  function casePayload(row) {
    if (!row) return null;
    return {
      id: row.id, orderId: row.order_id || row.orderId || '', reason: row.reason || '', details: row.details || '', status: row.status || 'help',
      sellerReply: row.seller_reply || row.sellerReply || '', resolutionNote: row.resolution_note || row.resolutionNote || '',
      refundAmount: Number(row.refund_amount != null ? row.refund_amount : row.refundAmount) || 0,
      createdAt: row.created_at || row.createdAt || '', helpExpiresAt: row.help_expires_at || row.helpExpiresAt || '',
      escalatedAt: row.escalated_at || row.escalatedAt || '', resolvedAt: row.resolved_at || row.resolvedAt || ''
    };
  }
  function makeOrderId() {
    return 'PDE-' + String(Math.floor(100000 + Math.random() * 900000));
  }

  /* ---------- Uploads & listings ---------- */
  function dataUrlToBlob(dataUrl, mime) {
    const bin = atob(dataUrl.split(',')[1] || '');
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }
  function safeFileName(name) {
    const base = String(name || 'file').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '');
    return base || 'file';
  }
  async function parseListingForm(form, existing, productId, uid) {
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
    if (format.length < 2) fields.format = 'Enter the product format, like PDF guide.';
    let price = 0;
    if (priceRaw === '' || !/^\d+$/.test(priceRaw) || Number(priceRaw) > 1000000) fields.price = 'Enter a whole number price, from 0 to 1,000,000.';
    else price = Number(priceRaw);
    if (tagline.length < 8) fields.tagline = 'Add a short tagline with at least 8 characters.';
    if (description.length < 20) fields.description = 'Add a description with at least 20 characters.';
    if (includes.length < 1) fields.includes = 'Add at least one item to What you get.';
    const data = existing ? Object.assign({}, existing.data || {}) : {};
    const pendingImages = [];
    const pendingVideos = [];
    let pendingFile = null;
    let oldFilePath = existing && existing.data && existing.data.filePath ? existing.data.filePath : '';
    let removeOldFile = false;
    const oldImages = [];
    if (existing && existing.data) {
      if (Array.isArray(existing.data.images)) existing.data.images.forEach((u) => { if (typeof u === 'string' && u) oldImages.push(u); });
      if (!oldImages.length && typeof existing.data.image === 'string' && existing.data.image) oldImages.push(existing.data.image);
    }
    const oldVideos = existing && existing.data && Array.isArray(existing.data.videos) ? existing.data.videos.filter((u) => typeof u === 'string' && u) : [];
    const allFiles = (name) => (typeof form.getAll === 'function' ? form.getAll(name) : []).filter((f) => f && typeof f !== 'string');
    const keepableImage = (url) => oldImages.indexOf(url) >= 0 || url.indexOf(SB_URL + '/storage/v1/object/public/uploads/') === 0;
    const keepableVideo = (url) => oldVideos.indexOf(url) >= 0 || url.indexOf(SB_URL + '/storage/v1/object/public/uploads/') === 0;

    let nextImages = [];
    const imagePlanRaw = get('imagePlan');
    if (imagePlanRaw) {
      let plan = null;
      try { plan = JSON.parse(imagePlanRaw); } catch (err) { plan = null; }
      if (!Array.isArray(plan)) fields.images = 'The photo list could not be read. Try again.';
      else if (plan.length > MAX_LISTING_IMAGES) fields.images = 'Add up to 20 photos.';
      else {
        const files = allFiles('imageFile');
        plan.forEach((entry) => {
          if (fields.images) return;
          if (typeof entry === 'string' && entry) {
            if (!keepableImage(entry)) { fields.images = 'One photo could not be kept. Add it again.'; return; }
            nextImages.push(entry);
          } else if (entry && typeof entry === 'object' && Number.isInteger(entry.new)) {
            const file = files[entry.new];
            if (!file || ALLOWED_IMAGE[file.type] === undefined) { fields.images = 'Use PNG, JPG or WebP photos.'; return; }
            if (file.size > IMAGE_MAX) { fields.images = 'Use photos up to 2 MB each.'; return; }
            const token = '__pde_img_' + pendingImages.length;
            pendingImages.push({ token: token, file: file, ext: ALLOWED_IMAGE[file.type] });
            nextImages.push(token);
          } else { fields.images = 'One photo could not be read. Try again.'; }
        });
      }
    } else {
      const imageFile = form.get('imageFile');
      const imageRef = String(form.get('imageUrl') || '');
      if (imageFile && typeof imageFile !== 'string') {
        if (ALLOWED_IMAGE[imageFile.type] === undefined || imageFile.size > IMAGE_MAX) {
          fields.image = 'Use a PNG, JPG or WebP image up to 2 MB.';
        } else {
          const token = '__pde_img_0';
          pendingImages.push({ token: token, file: imageFile, ext: ALLOWED_IMAGE[imageFile.type] });
          nextImages = [token];
        }
      } else if (existing) {
        if (imageRef && (imageRef === data.image || imageRef.indexOf(SB_URL) === 0 || imageRef.indexOf('uploads/') === 0 || imageRef.indexOf('/uploads/') === 0)) nextImages = [imageRef];
      } else if (imageRef && (imageRef.indexOf(SB_URL) === 0 || imageRef.indexOf('uploads/') === 0 || imageRef.indexOf('/uploads/') === 0)) {
        nextImages = [imageRef];
      }
    }

    let nextVideos = oldVideos.slice();
    const videoPlanRaw = get('videoPlan');
    if (videoPlanRaw) {
      let vplan = null;
      try { vplan = JSON.parse(videoPlanRaw); } catch (err) { vplan = null; }
      if (!Array.isArray(vplan)) fields.videos = 'The video list could not be read. Try again.';
      else if (vplan.length > MAX_LISTING_VIDEOS) fields.videos = 'Add up to 5 videos.';
      else {
        nextVideos = [];
        const vfiles = allFiles('videoFile');
        vplan.forEach((entry) => {
          if (fields.videos) return;
          if (typeof entry === 'string' && entry) {
            if (!keepableVideo(entry)) { fields.videos = 'One video could not be kept. Add it again.'; return; }
            nextVideos.push(entry);
          } else if (entry && typeof entry === 'object' && Number.isInteger(entry.new)) {
            const file = vfiles[entry.new];
            if (!file || ALLOWED_VIDEO[file.type] === undefined) { fields.videos = 'Use MP4, WebM or MOV videos.'; return; }
            if (file.size > VIDEO_MAX) { fields.videos = 'Use videos up to 50 MB each.'; return; }
            const token = '__pde_vid_' + pendingVideos.length;
            pendingVideos.push({ token: token, file: file, ext: ALLOWED_VIDEO[file.type] });
            nextVideos.push(token);
          } else { fields.videos = 'One video could not be read. Try again.'; }
        });
      }
    }
    if (!fields.images && nextImages.length < MIN_LISTING_IMAGES) fields.images = 'Add at least 5 photos.';
    if (!fields.videos && nextVideos.length < MIN_LISTING_VIDEOS) fields.videos = 'Add at least 1 video.';
    if (fields.image || fields.images || fields.videos) return { fields: fields };
    data.images = nextImages;
    data.videos = nextVideos;
    data.image = nextImages.find((u) => typeof u === 'string' && u && u.indexOf('__pde_') !== 0 && u.indexOf('data:') !== 0) || '';

    const fileInput = form.get('file');
    const keepFile = get('keepFile') === '1';
    if (fileInput && typeof fileInput !== 'string' && fileInput.size > 0) {
      const originalName = clean(fileInput.name, 120) || 'download.bin';
      const ext = originalName.split('.').pop().toLowerCase();
      if (ALLOWED_FILE_EXT.indexOf(ext) < 0) fields.file = 'Use a PDF, ZIP, Office, design or media file.';
      else if (fileInput.size > FILE_MAX) fields.file = 'Use a file up to 50 MB.';
      else {
        pendingFile = fileInput;
        data.file = { name: originalName, size: fileInput.size, type: fileInput.type || ext };
        data.filePath = productId + '/' + Date.now().toString(36) + '-' + safeFileName(originalName);
        data.fileUrl = '';
        data.hasLocalFile = false;
      }
    } else if (existing && keepFile) {
      /* keep current file */
    } else if (existing) {
      data.file = null;
      data.filePath = '';
      data.fileUrl = '';
      removeOldFile = true;
    } else {
      data.file = null;
      data.filePath = '';
      data.fileUrl = '';
    }
    if (fields.file) return { fields: fields };
    if (!(data.file && data.file.name)) {
      fields.file = 'Add a digital file.';
    }
    if (Object.keys(fields).length) return { fields: fields };
    Object.assign(data, { title: title, category: category, format: format || 'Digital download', price: price, tagline: tagline, description: description, includes: includes, commercial: commercial });
    return { fields: null, data: data, pendingImages: pendingImages, pendingVideos: pendingVideos, pendingFile: pendingFile, oldFilePath: oldFilePath, removeOldFile: removeOldFile, status: status, uid: uid };
  }
  function listingRequirementFields(d) {
    const data = d || {};
    const fields = {};
    const title = String(data.title || '').trim();
    const category = normalizeCategory(data.category);
    const format = String(data.format || '').trim();
    const tagline = String(data.tagline || '').trim();
    const description = String(data.description || '').trim();
    const includes = Array.isArray(data.includes) ? data.includes.filter((item) => String(item || '').trim()) : [];
    const images = Array.isArray(data.images) ? data.images.filter((u) => typeof u === 'string' && u) : [];
    const videos = Array.isArray(data.videos) ? data.videos.filter((u) => typeof u === 'string' && u) : [];
    const priceRaw = data.price == null ? '' : String(data.price).trim();
    if (title.length < 3) fields.title = 'Enter a product title with at least 3 characters.';
    if (ALL_CATEGORIES.indexOf(category) < 0) fields.category = 'Choose a category.';
    if (format.length < 2) fields.format = 'Enter the product format, like PDF guide.';
    if (priceRaw === '' || !/^\d+$/.test(priceRaw) || Number(priceRaw) > 1000000) fields.price = 'Enter a whole number price, from 0 to 1,000,000.';
    if (tagline.length < 8) fields.tagline = 'Add a short tagline with at least 8 characters.';
    if (description.length < 20) fields.description = 'Add a description with at least 20 characters.';
    if (includes.length < 1) fields.includes = 'Add at least one item to What you get.';
    if (images.length < MIN_LISTING_IMAGES) fields.images = 'Add at least 5 photos.';
    if (images.length > MAX_LISTING_IMAGES) fields.images = 'Add up to 20 photos.';
    if (videos.length < MIN_LISTING_VIDEOS) fields.videos = 'Add at least 1 video.';
    if (videos.length > MAX_LISTING_VIDEOS) fields.videos = 'Add up to 5 videos.';
    if (!(data.file && data.file.name)) fields.file = 'Add a digital file.';
    return fields;
  }
  function uploadPathFromUrl(url) {
    const marker = '/storage/v1/object/public/uploads/';
    return (typeof url === 'string' && url.indexOf(marker) > 0) ? url.split(marker)[1] : '';
  }
  async function cleanupUploadUrls(urls) {
    for (const url of urls || []) {
      const path = uploadPathFromUrl(url);
      if (path) await storageDelete('uploads', path);
    }
  }
  function productMediaUrls(data) {
    const set = new Set();
    const add = (u) => { if (typeof u === 'string' && u) set.add(u); };
    if (data) {
      add(data.image);
      (Array.isArray(data.images) ? data.images : []).forEach(add);
      (Array.isArray(data.videos) ? data.videos : []).forEach(add);
    }
    return Array.from(set);
  }
  async function uploadPendingMedia(uid, parsed) {
    const uploaded = [];
    try {
      for (const item of parsed.pendingImages || []) {
        const name = 'covers/' + uid + '/' + Date.now().toString(36) + '-' + randomHex(4) + '.' + item.ext;
        await storageUpload('uploads', name, item.file, item.file.type);
        const url = publicUrl('uploads', name);
        uploaded.push(url);
        const idx = parsed.data.images.indexOf(item.token);
        if (idx >= 0) parsed.data.images[idx] = url;
      }
      for (const item of parsed.pendingVideos || []) {
        const name = 'videos/' + uid + '/' + Date.now().toString(36) + '-' + randomHex(4) + '.' + item.ext;
        await storageUpload('uploads', name, item.file, item.file.type);
        const url = publicUrl('uploads', name);
        uploaded.push(url);
        const idx = parsed.data.videos.indexOf(item.token);
        if (idx >= 0) parsed.data.videos[idx] = url;
      }
    } catch (err) {
      await cleanupUploadUrls(uploaded);
      throw err;
    }
    parsed.data.images = (parsed.data.images || []).filter((u) => typeof u === 'string' && u && u.indexOf('__pde_') !== 0);
    parsed.data.videos = (parsed.data.videos || []).filter((u) => typeof u === 'string' && u && u.indexOf('__pde_') !== 0);
    parsed.data.image = parsed.data.images[0] || '';
    return uploaded;
  }
  function requireSeller(user) {
    if (!user) throw makeError(401, 'auth', 'Sign in to open the seller studio.');
    if (user.role !== 'seller') throw makeError(403, 'role', 'Your account is a buyer account. Become a seller first.');
    if (user.status !== 'active') throw makeError(403, 'suspended', 'This account is suspended.');
  }
  function sbMessage(err) {
    return (err && err.sb && err.sb.message) || (err && err.message) || 'Something went wrong.';
  }
  function listingError(err) {
    const msg = sbMessage(err);
    if (/receiving account/i.test(msg)) return makeError(422, 'payout_account', 'Add your receiving account in your profile before you upload or submit a product.', { payout: 'Add your receiving account in your profile before you upload or submit a product.' });
    if (/Add a digital file/i.test(msg)) return makeError(422, 'invalid', 'Please check the marked fields.', { file: 'Add a digital file before sending for review.' });
    if (/duplicate key/i.test(msg)) return makeError(409, 'taken', 'That account detail is already in use. Try another.');
    return makeError(400, 'error', msg);
  }
  function caseError(err) {
    const msg = sbMessage(err);
    const code = err && err.sb && err.sb.code;
    if (code === '28000') return makeError(401, 'auth', msg);
    if (code === '42501') return makeError(403, 'forbidden', msg);
    if (code === 'P0002') return makeError(404, 'missing', msg);
    if (code === 'P0001' || code === '22023') return makeError(422, 'invalid', msg);
    return makeError(400, 'error', msg);
  }
  async function requirePayoutAccount(user, message) {
    const payout = await fetchPayoutAccount();
    if (!payout) {
      const msg = message || 'Add your receiving account in your profile before you upload a product.';
      throw makeError(422, 'payout_account', msg, { payout: msg });
    }
    return payout;
  }
  /* ---------- Routes ---------- */
  const ROUTES = [];
  function on(method, pattern, handler) {
    const re = new RegExp('^' + pattern.replace(/:[a-zA-Z]+/g, (m) => '(?<' + m.slice(1) + '>[^/]+)') + '$');
    ROUTES.push({ method: method, re: re, handler: handler });
  }

  on('GET', '/api/health', () => ({ ok: true }));
  on('GET', '/api/products', async () => ({ products: await publishedCards() }));
  on('GET', '/api/products/:id', async (ctx, params) => {
    const p = (await publishedCards()).find((x) => x.id === params.id);
    if (!p) throw makeError(404, 'missing', 'Product not found.');
    return { product: p };
  });
  async function reviewsPayload(productId, user) {
    const rows = (await rest('GET', 'reviews?product_id=eq.' + encodeURIComponent(productId) + '&select=*&order=created_at.desc')) || [];
    const reviews = rows.map((r) => ({
      id: r.id, rating: Number(r.rating) || 0, body: r.body || '', name: r.user_name || 'Buyer',
      createdAt: r.created_at || '', mine: !!(user && r.user_id === user.id)
    }));
    const count = reviews.length;
    const rating = count ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / count) * 10) / 10 : 0;
    let canReview = false;
    let isBuyer = false;
    const myReview = reviews.find((r) => r.mine) || null;
    if (user) {
      try {
        const productRows = await rest('GET', 'products?id=eq.' + encodeURIComponent(productId) + '&select=id,owner_id,status,review_status');
        const product = productRows && productRows[0];
        if (product && product.status === 'published' && product.review_status === 'approved' && product.owner_id !== user.id) {
          const orders = (await rest('GET', 'orders?user_id=eq.' + encodeURIComponent(user.id) + '&status=eq.paid&select=items')) || [];
          isBuyer = orders.some((o) => Array.isArray(o.items) && o.items.some((it) => it && it.id === productId));
          canReview = isBuyer;
        }
      } catch (err) { canReview = false; isBuyer = false; }
    }
    return { reviews: reviews, count: count, rating: rating, canReview: canReview, canWrite: canReview, isBuyer: isBuyer, myReview: myReview };
  }
  on('GET', '/api/products/:id/reviews', async (ctx, params, b, user) => {
    try { return await reviewsPayload(params.id, user); }
    catch (err) { throw makeError(500, 'server', 'Reviews could not load. Try again.'); }
  });
  on('POST', '/api/products/:id/reviews', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in to review this product.');
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const rating = Number(b.rating);
    const body = String(b.body || '').trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw makeError(422, 'invalid', 'Choose a rating from 1 to 5 stars.', { rating: 'Choose a rating from 1 to 5 stars.' });
    if (body.length > 600) throw makeError(422, 'invalid', 'Keep your review to 600 characters or less.', { body: 'Keep your review to 600 characters or less.' });
    try { await rpc('pde_submit_review', { p_product_id: params.id, p_rating: rating, p_body: body }); }
    catch (err) {
      const msg = sbMessage(err);
      if (/Sign in/i.test(msg)) throw makeError(401, 'auth', msg);
      if (/own product/i.test(msg)) throw makeError(403, 'forbidden', msg);
      if (/only buyers/i.test(msg)) throw makeError(403, 'forbidden', msg);
      if (/cannot rate/i.test(msg)) throw makeError(403, 'forbidden', msg);
      if (/Product not found/i.test(msg)) throw makeError(404, 'missing', msg);
      if (/rating/i.test(msg)) throw makeError(422, 'invalid', msg, { rating: msg });
      throw makeError(400, 'error', msg);
    }
    return await reviewsPayload(params.id, user);
  });
  on('GET', '/api/me', async (ctx, params, body, user) => ({ user: user ? await mePayload(user) : null }));
  on('GET', '/api/me/payout-account', async (ctx, params, body, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    return { payoutAccount: await fetchPayoutAccount() };
  });
  on('POST', '/api/me/payout-account', async (ctx, params, body, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    if (!body) throw makeError(400, 'bad_json', 'Invalid request.');
    const method = String(body.method || '').trim().toLowerCase();
    let title = clean(body.title, 100);
    let bank = clean(body.bank, 100);
    let account = clean(body.account || body.phone, 100);
    let extra = clean(body.extra, 300);
    const fields = {};
    const wallet = method === 'jazzcash' || method === 'easypaisa';
    if (['bank', 'jazzcash', 'easypaisa', 'other'].indexOf(method) < 0) fields.method = 'Choose an account type.';
    if (wallet) {
      const digits = digitsOf(account);
      if (digits.length < 10 || digits.length > 13) fields.account = 'Enter a valid phone number, like 0300 1234567.';
      title = '';
      bank = method === 'jazzcash' ? 'JazzCash' : 'EasyPaisa';
      account = digits;
      extra = '';
    } else {
      if (title.length < 2) fields.title = 'Enter the account holder name.';
      if (method === 'bank' && bank.length < 2) fields.bank = 'Enter the bank name for a bank account.';
      if (account.length < 4) fields.account = 'Enter a valid account number or IBAN.';
    }
    if (Object.keys(fields).length) throw makeError(422, 'invalid', 'Please check the marked fields.', fields);
    let row;
    try {
      row = await rpc('pde_save_payout_account', { p_method: method, p_title: title, p_bank: bank, p_account: account, p_extra: extra });
    } catch (err) {
      const msg = sbMessage(err);
      const code = err && err.sb && err.sb.code;
      if (code === '28000') throw makeError(403, 'twofactor', msg);
      if (code === '42501') throw makeError(403, 'forbidden', msg);
      throw makeError(422, 'invalid', msg || 'Could not save your receiving account.');
    }
    user = await fetchProfile(user.id);
    return { payoutAccount: row, user: await mePayload(user) };
  });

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
    let check;
    try { check = await rpc('pde_signup_check', { p_email: email, p_username: username }); }
    catch (err) { throw makeError(500, 'server', 'Could not reach the account service. Check your connection and try again.'); }
    if (check && check.email_taken) throw makeError(409, 'email_taken', 'An account with this email already exists. Sign in instead.', { email: 'An account with this email already exists. Sign in instead.' });
    if (check && check.username_taken) throw makeError(409, 'username_taken', 'That username is already taken. Try another.', { username: 'That username is already taken. Try another.' });
    const token = randomToken(18);
    const pending = { email: email, username: username, password: password, token: token, expiresAt: Date.now() + 20 * 60 * 1000 };
    pendingSignup = pending;
    return { step: 'profile', email: email, token: token, expiresIn: 1200 };
  });

  on('POST', '/api/auth/signup/resend', async (ctx, params, b) => {
    throw makeError(409, 'verified', 'Email codes are off. Continue to the next step.');
  });

  on('POST', '/api/auth/signup/verify', async (ctx, params, b) => {
    const pending = pendingSignup;
    if (!pending) throw makeError(404, 'missing', 'Start the sign up again from step 1.');
    return { step: 'profile', email: pending.email, token: pending.token };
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
    if (b.termsAccepted !== true) fields.terms = 'Accept the Terms of Use and Privacy Policy to create your account.';
    else if (!COUNTRY_CURRENCY[country]) fields.country = 'Choose your country from the list.';
    if (website) {
      if (!/^https?:\/\//i.test(website)) website = 'https://' + website;
      if (!/^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(website)) fields.website = 'Enter a full website link, like https://example.com.';
    }
    const pending = pendingSignup;
    if (!pending || !token || pending.token !== token || pending.email !== email) throw makeError(403, 'signup_token', 'Your sign up check expired. Start the sign up again.');
    if (pending.expiresAt < Date.now()) throw makeError(410, 'signup_expired', 'Your sign up check expired. Start the sign up again.');
    if (Object.keys(fields).length) throw makeError(422, 'invalid', 'Please check the marked fields.', fields);
    let data;
    try {
      data = await authPost('signup', {
        email: email, password: pending.password,
        data: { username: pending.username, name: name, bio: bio, country: country, currency: currencyForCountry(country), website: website, termsAccepted: true }
      });
    } catch (err) {
      const msg = sbMessage(err);
      if (/already registered|already exists|email.*exists/i.test(msg)) throw makeError(409, 'email_taken', 'An account with this email already exists. Sign in instead.', { email: 'An account with this email already exists. Sign in instead.' });
      if (/username|profiles_username/i.test(msg)) throw makeError(409, 'username_taken', 'That username is already taken. Try another.', { username: 'That username is already taken. Try another.' });
      if (/password/i.test(msg)) throw makeError(422, 'invalid', msg, { password: msg });
      throw makeError(400, 'error', msg || 'Could not create the account. Try again.');
    }
    if (!data.access_token) throw makeError(500, 'confirm', 'The account was created but sign in is not ready. Turn on auto confirm in the account settings.');
    saveSession(data);
    const profile = await fetchProfile(data.user.id);
    pendingSignup = null;
    if (!profile) throw makeError(500, 'server', 'The account profile was not created. Try signing in.');
    return { user: await mePayload(profile) };
  });

  on('POST', '/api/auth/login', async (ctx, params, b) => {
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const email = clean(b.email, 120).toLowerCase();
    const password = String(b.password || '');
    if (!EMAIL_RE.test(email) || !password) throw makeError(422, 'invalid', 'Enter your email and password.');
    let data;
    try {
      data = await authPost('token?grant_type=password', { email: email, password: password });
    } catch (err) {
      throw makeError(401, 'invalid_credentials', 'That email and password do not match a saved account.');
    }
    let profile = null;
    try {
      const rows = await restWithToken('GET', 'profiles?id=eq.' + encodeURIComponent(data.user.id) + '&select=' + PROFILE_COLS, null, data.access_token);
      profile = (rows && rows[0]) || null;
    } catch (err) { profile = null; }
    if (!profile) {
      try { await authPost('logout', {}, data.access_token); } catch (err) { /* ignore */ }
      throw makeError(401, 'invalid_credentials', 'That email and password do not match a saved account.');
    }
    if (profile.status === 'suspended') {
      try { await authPost('logout', {}, data.access_token); } catch (err) { /* ignore */ }
      throw makeError(403, 'suspended', 'This account is suspended. Contact support for help.');
    }
    if (profile.two_step) {
      const challenge = randomToken(18);
      pendingTwoFactor = {
        token: challenge, userId: profile.id, accessToken: data.access_token, session: data,
        expiresAt: Date.now() + 5 * 60 * 1000, attempts: 0
      };
      clearSession();
      return { twoFactorRequired: true, challenge: challenge };
    }
    saveSession(data);
    try { await rest('PATCH', 'profiles?id=eq.' + encodeURIComponent(profile.id), { last_login: new Date().toISOString() }); profile.last_login = new Date().toISOString(); } catch (err) { /* ignore */ }
    return { user: await mePayload(profile) };
  });

  on('POST', '/api/auth/login/2fa', async (ctx, params, b) => {
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const challenge = String(b.challenge || '');
    const code = String(b.code || '').trim();
    const state = pendingTwoFactor;
    if (!state || state.token !== challenge || state.expiresAt < Date.now() || state.attempts >= 5) {
      pendingTwoFactor = null;
      throw makeError(401, 'challenge', 'Your sign in check expired. Start again.');
    }
    if (!code) throw makeError(422, 'invalid', 'Enter the 6 digit code from your authenticator app.', { code: 'Enter the code from your authenticator app.' });
    try {
      const result = await rpcAs(state.accessToken, 'pde_me_2fa_verify', { p_code: code });
      if (!result || result.ok !== true) throw new Error('bad code');
    } catch (err) {
      state.attempts = (state.attempts || 0) + 1;
      if (state.attempts >= 5) {
        try { await authPost('logout', {}, state.accessToken); } catch (e2) { /* ignore */ }
        pendingTwoFactor = null;
        throw makeError(401, 'challenge', 'Your sign in check expired. Start again.');
      }
      throw makeError(401, 'bad_code', 'That code is not correct. Try again.', { code: 'That code is not correct. Try again.' });
    }
    pendingTwoFactor = null;
    saveSession(state.session);
    let profile = await fetchProfile(state.userId);
    if (!profile) { clearSession(); throw makeError(401, 'challenge', 'Account not found. Start again.'); }
    try { await rest('PATCH', 'profiles?id=eq.' + encodeURIComponent(profile.id), { last_login: new Date().toISOString() }); profile.last_login = new Date().toISOString(); } catch (err) { /* ignore */ }
    return { user: await mePayload(profile) };
  });

  on('POST', '/api/auth/logout', async () => {
    const s = await ensureSession();
    if (s) { try { await authPost('logout', {}, s.access_token); } catch (err) { /* ignore */ } }
    clearSession(); pendingTwoFactor = null;
    return { ok: true };
  });
  on('POST', '/api/auth/logout-all', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    const s = await ensureSession();
    if (s) { try { await authPost('logout', { scope: 'global' }, s.access_token); } catch (err) { /* ignore */ } }
    clearSession(); pendingTwoFactor = null;
    return { ok: true };
  });

  on('PATCH', '/api/me', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const fields = {};
    const updates = {};
    if (b.name !== undefined) { const name = clean(b.name, 60); if (name.length < 2) fields.name = 'Enter your full name.'; else updates.name = name; }
    if (b.username !== undefined) {
      const username = clean(b.username, 30).toLowerCase().replace(/^@+/, '');
      if (!USERNAME_RE.test(username)) fields.username = 'Use 3 to 20 letters, numbers, dots or underscores.';
      else if (username !== user.username) {
        try {
          const check = await rpc('pde_signup_check', { p_email: user.email, p_username: username, p_user: user.id });
          if (check && check.username_taken) fields.username = 'That username is already taken. Try another.';
          else updates.username = username;
        } catch (err) { throw makeError(500, 'server', 'Could not check that username. Try again.'); }
      }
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
    if (Object.keys(updates).length) {
      try { await rest('PATCH', 'profiles?id=eq.' + encodeURIComponent(user.id), updates); }
      catch (err) { const msg = sbMessage(err); if (/username/i.test(msg)) throw makeError(409, 'username_taken', 'That username is already taken. Try another.', { username: 'That username is already taken. Try another.' }); throw makeError(400, 'error', msg); }
      user = await fetchProfile(user.id);
    }
    return { user: await mePayload(user) };
  });

  on('POST', '/api/me/avatar', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const dataUrl = String(b.avatar || '');
    const m = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl);
    if (!m) throw makeError(422, 'invalid', 'Use a PNG, JPG or WebP image.', { avatar: 'Use a PNG, JPG or WebP image.' });
    const mime = m[1].toLowerCase() === 'jpg' ? 'image/jpeg' : 'image/' + m[1].toLowerCase();
    const size = Math.floor(m[2].replace(/\s+/g, '').length * 3 / 4);
    if (!size || size > AVATAR_MAX) throw makeError(422, 'invalid', 'Use an image up to 400 KB.', { avatar: 'Use an image up to 400 KB.' });
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const oldAvatar = user.avatar || '';
    try {
      const path = 'avatars/' + user.id + '-' + Date.now().toString(36) + '.' + ext;
      await storageUpload('uploads', path, dataUrlToBlob(dataUrl, mime), mime);
      await rest('PATCH', 'profiles?id=eq.' + encodeURIComponent(user.id), { avatar: publicUrl('uploads', path) });
      if (oldAvatar.indexOf('/storage/v1/object/public/uploads/') > 0) {
        const oldPath = oldAvatar.split('/storage/v1/object/public/uploads/')[1];
        if (oldPath) storageDelete('uploads', oldPath);
      }
    } catch (err) { throw listingError(err); }
    user = await fetchProfile(user.id);
    return { user: await mePayload(user) };
  });
  on('DELETE', '/api/me/avatar', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    const oldAvatar = user.avatar || '';
    await rest('PATCH', 'profiles?id=eq.' + encodeURIComponent(user.id), { avatar: '' });
    if (oldAvatar.indexOf('/storage/v1/object/public/uploads/') > 0) {
      const oldPath = oldAvatar.split('/storage/v1/object/public/uploads/')[1];
      if (oldPath) storageDelete('uploads', oldPath);
    }
    user = await fetchProfile(user.id);
    return { user: await mePayload(user) };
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
    let data;
    try { data = await authPost('token?grant_type=password', { email: user.email, password: current }); }
    catch (err) { throw makeError(422, 'invalid', 'That password is not correct.', { current: 'That password is not correct.' }); }
    saveSession(data);
    try { await authRequest('PUT', 'user', { password: next }); }
    catch (err) { throw makeError(422, 'invalid', sbMessage(err), { next: sbMessage(err) }); }
    const nowIso = new Date().toISOString();
    await rest('PATCH', 'profiles?id=eq.' + encodeURIComponent(user.id), { password_changed: nowIso });
    user = await fetchProfile(user.id);
    return { ok: true, user: await mePayload(user) };
  });

  on('POST', '/api/me/2fa/setup', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    if (user.two_step) throw makeError(409, 'already', 'Two step verification is already on. Turn it off first to set a new key.');
    const bytes = new Uint8Array(20);
    crypto.getRandomValues(bytes);
    const secret = base32Encode(bytes);
    try { await rpc('pde_me_2fa_setup', { p_secret: secret }); }
    catch (err) { throw caseError(err); }
    const issuer = 'Pak%20Digi%20Empire';
    const label = encodeURIComponent(user.email);
    return { secret: secret, otpauth: 'otpauth://totp/' + issuer + ':' + label + '?secret=' + secret + '&issuer=' + issuer + '&digits=6&period=30' };
  });
  on('POST', '/api/me/2fa/enable', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    if (!hasSubtle()) throw makeError(500, 'server', 'Two step setup needs a secure https page.');
    const code = String((b && b.code) || '').trim();
    if (!code) throw makeError(422, 'invalid', 'Enter the 6 digit code from your authenticator app.', { code: 'Enter the code from your authenticator app.' });
    const backupCodes = makeBackupCodes(8);
    const hashes = [];
    for (const c of backupCodes) hashes.push(await sha256hex(normBackupCode(c)));
    try { await rpc('pde_me_2fa_enable', { p_code: code, p_backup_hashes: hashes }); }
    catch (err) {
      const msg = sbMessage(err);
      if (/Start the two step setup/i.test(msg)) throw makeError(409, 'no_setup', msg);
      throw makeError(422, 'invalid', msg, { code: msg });
    }
    user = await fetchProfile(user.id);
    return { ok: true, backupCodes: backupCodes, user: await mePayload(user) };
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
    let data;
    try { data = await authPost('token?grant_type=password', { email: user.email, password: password }); }
    catch (err) { throw makeError(422, 'invalid', 'That password is not correct.', { password: 'That password is not correct.' }); }
    try { await rpcAs(data.access_token, 'pde_me_2fa_disable', { p_code: code }); }
    catch (err) {
      const msg = sbMessage(err);
      throw makeError(422, 'invalid', msg, { code: msg });
    }
    saveSession(data);
    user = await fetchProfile(user.id);
    return { ok: true, user: await mePayload(user) };
  });

  async function addPaymentMethod(user, holderName, method, makeDefault) {
    const existing = await fetchPayments(user.id);
    if (existing.some((p) => p.type === method.type && p.brand === method.brand && p.last4 === method.last4)) return null;
    const isDefault = makeDefault || existing.length === 0;
    if (isDefault) await rest('PATCH', 'payment_methods?user_id=eq.' + encodeURIComponent(user.id), { is_default: false });
    const id = 'pm-' + randomHex(5);
    await rest('POST', 'payment_methods', {
      id: id, user_id: user.id, user_email: user.email, type: method.type, brand: method.brand,
      holder: holderName, last4: method.last4, expiry: method.expiry || '', is_default: isDefault, added_at: new Date().toISOString()
    }, { prefer: 'return=minimal' });
    return id;
  }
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
      method = { type: type, brand: type === 'jazzcash' ? 'JazzCash' : 'EasyPaisa', holder: user.name, last4: digits.slice(-4), expiry: '' };
    }
    const existing = await fetchPayments(user.id);
    if (existing.some((p) => p.type === method.type && p.brand === method.brand && p.last4 === method.last4)) throw makeError(409, 'exists', 'This payment method is already in your account.');
    try { await addPaymentMethod(user, method.holder, method, false); } catch (err) { throw listingError(err); }
    user = await fetchProfile(user.id);
    return { user: await mePayload(user) };
  });
  on('POST', '/api/me/payment-methods/:id/default', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    const rows = await rest('GET', 'payment_methods?id=eq.' + encodeURIComponent(params.id) + '&user_id=eq.' + encodeURIComponent(user.id) + '&select=*');
    if (!rows || !rows.length) throw makeError(404, 'missing', 'Payment method not found.');
    await rest('PATCH', 'payment_methods?user_id=eq.' + encodeURIComponent(user.id), { is_default: false });
    await rest('PATCH', 'payment_methods?id=eq.' + encodeURIComponent(params.id), { is_default: true });
    user = await fetchProfile(user.id);
    return { user: await mePayload(user) };
  });
  on('DELETE', '/api/me/payment-methods/:id', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    const rows = await rest('GET', 'payment_methods?id=eq.' + encodeURIComponent(params.id) + '&user_id=eq.' + encodeURIComponent(user.id) + '&select=*');
    if (!rows || !rows.length) throw makeError(404, 'missing', 'Payment method not found.');
    const row = rows[0];
    await rest('DELETE', 'payment_methods?id=eq.' + encodeURIComponent(row.id));
    if (row.is_default) {
      const next = (await fetchPayments(user.id)).sort((a, b2) => String(a.addedAt || '').localeCompare(String(b2.addedAt || '')))[0];
      if (next) await rest('PATCH', 'payment_methods?id=eq.' + encodeURIComponent(next.id), { is_default: true });
    }
    user = await fetchProfile(user.id);
    return { user: await mePayload(user) };
  });

  on('POST', '/api/me/become-seller', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    if (user.status === 'suspended') throw makeError(403, 'suspended', 'This account is suspended.');
    if (user.role !== 'seller') {
      try { await rpc('pde_become_seller', {}); }
      catch (err) { throw listingError(err); }
      user = await fetchProfile(user.id);
    }
    return { user: await mePayload(user) };
  });

  on('DELETE', '/api/me', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    const rows = await rest('GET', 'products?owner_id=eq.' + encodeURIComponent(user.id) + '&select=*');
    for (const row of rows || []) {
      if (row.data && row.data.filePath) await storageDelete('product-files', row.data.filePath);
      for (const url of productMediaUrls(row.data)) {
        const p = uploadPathFromUrl(url);
        if (p) await storageDelete('uploads', p);
      }
    }
    if (user.avatar && user.avatar.indexOf('/storage/v1/object/public/uploads/') > 0) {
      const p = user.avatar.split('/storage/v1/object/public/uploads/')[1];
      if (p) await storageDelete('uploads', p);
    }
    try { await authRequest('DELETE', 'user'); }
    catch (err) {
      try { await rest('DELETE', 'products?owner_id=eq.' + encodeURIComponent(user.id)); await rest('DELETE', 'orders?user_id=eq.' + encodeURIComponent(user.id)); } catch (e2) { /* ignore */ }
      clearSession();
      throw makeError(500, 'delete', 'Your data was removed, but the sign in record could not be closed. Contact support for help.');
    }
    clearSession();
    return { ok: true };
  });

  on('GET', '/api/seller/overview', async (ctx, params, b, user) => {
    requireSeller(user);
    try {
      const data = await rpc('pde_seller_overview', {});
      return data || { listings: [], orders: [], buyers: [] };
    } catch (err) { throw listingError(err); }
  });

  on('POST', '/api/seller/products', async (ctx, params, form, user) => {
    requireSeller(user);
    await requirePayoutAccount(user);
    if (!form || typeof form.get !== 'function') throw makeError(400, 'bad_form', 'Invalid upload.');
    const status = String(form.get('status') || '') === 'published' ? 'pending' : 'draft';
    const id = 'seller-' + Date.now().toString(36) + randomHex(4);
    const parsed = await parseListingForm(form, null, id, user.id);
    if (parsed.fields) throw makeError(422, 'invalid', 'Please check the marked fields.', parsed.fields);
    let uploadedMedia = [];
    try { uploadedMedia = await uploadPendingMedia(user.id, parsed); }
    catch (err) {
      const isVideo = !!(parsed.pendingVideos && parsed.pendingVideos.length);
      const msg = isVideo ? 'The videos could not be uploaded. Use a smaller file or check your connection.' : 'The photos could not be uploaded. Use a smaller image or check your connection.';
      const mfields = {}; mfields[isVideo ? 'videos' : 'images'] = msg;
      throw makeError(422, 'invalid', 'Please check the marked fields.', mfields);
    }
    const now = new Date().toISOString();
    if (parsed.data.file && parsed.data.file.name) parsed.data.hasLocalFile = false;
    const rowData = Object.assign({}, parsed.data, { status: status, createdAt: now, updatedAt: now });
    let row;
    try {
      const rows = await rest('POST', 'products', {
        id: id, owner_id: user.id, owner_email: user.email, status: status, review_status: 'pending', review_note: '', sort: 2000, data: rowData,
        created_at: now, updated_at: now
      }, { prefer: 'return=representation' });
      row = rows && rows[0];
    } catch (err) { await cleanupUploadUrls(uploadedMedia); throw listingError(err); }
    if (parsed.pendingFile) {
      try { await storageUpload('product-files', parsed.data.filePath, parsed.pendingFile, parsed.data.file.type); }
      catch (err) {
        try { await rest('DELETE', 'products?id=eq.' + encodeURIComponent(id)); } catch (e2) { /* ignore */ }
        await cleanupUploadUrls(uploadedMedia);
        throw makeError(422, 'invalid', 'The file could not be uploaded. Try a smaller file or check your connection.', { file: 'The file could not be uploaded. Try a smaller file or check your connection.' });
      }
    }
    return { listing: listingForClient(row || { id: id, status: status, data: rowData, created_at: now, updated_at: now }) };
  });

  on('PATCH', '/api/seller/products/:id', async (ctx, params, form, user) => {
    requireSeller(user);
    if (!form || typeof form.get !== 'function') throw makeError(400, 'bad_form', 'Invalid upload.');
    const rows = await rest('GET', 'products?id=eq.' + encodeURIComponent(params.id) + '&owner_id=eq.' + encodeURIComponent(user.id) + '&select=*');
    if (!rows || !rows.length) throw makeError(404, 'missing', 'Listing not found.');
    const row = rows[0];
    const status = String(form.get('status') || '') === 'published' ? 'pending' : 'draft';
    if (status === 'pending') await requirePayoutAccount(user, 'Add your receiving account in your profile before you submit a product.');
    const parsed = await parseListingForm(form, row, row.id, user.id);
    if (parsed.fields) throw makeError(422, 'invalid', 'Please check the marked fields.', parsed.fields);
    let uploadedMedia = [];
    try { uploadedMedia = await uploadPendingMedia(user.id, parsed); }
    catch (err) {
      const isVideo = !!(parsed.pendingVideos && parsed.pendingVideos.length);
      const msg = isVideo ? 'The videos could not be uploaded. Use a smaller file or check your connection.' : 'The photos could not be uploaded. Use a smaller image or check your connection.';
      const mfields = {}; mfields[isVideo ? 'videos' : 'images'] = msg;
      throw makeError(422, 'invalid', 'Please check the marked fields.', mfields);
    }
    const now = new Date().toISOString();
    const rowData = Object.assign({}, parsed.data, { status: status, createdAt: (row.data && row.data.createdAt) || row.created_at, updatedAt: now });
    let updated;
    try {
      const res = await rest('PATCH', 'products?id=eq.' + encodeURIComponent(row.id), { status: status, review_status: 'pending', review_note: '', reviewed_at: null, reviewed_by: null, data: rowData, updated_at: now }, { prefer: 'return=representation' });
      updated = res && res[0];
    } catch (err) { await cleanupUploadUrls(uploadedMedia); throw listingError(err); }
    if (parsed.pendingFile) {
      try { await storageUpload('product-files', parsed.data.filePath, parsed.pendingFile, parsed.data.file.type); }
      catch (err) {
        try { await rest('PATCH', 'products?id=eq.' + encodeURIComponent(row.id), { status: row.status, review_status: row.review_status, review_note: row.review_note, data: row.data, updated_at: now }); } catch (e2) { /* ignore */ }
        await cleanupUploadUrls(uploadedMedia);
        throw makeError(422, 'invalid', 'The file could not be uploaded. Try a smaller file or check your connection.', { file: 'The file could not be uploaded. Try a smaller file or check your connection.' });
      }
      if (parsed.oldFilePath && parsed.oldFilePath !== parsed.data.filePath) await storageDelete('product-files', parsed.oldFilePath);
    } else if (parsed.removeOldFile && parsed.oldFilePath) {
      await storageDelete('product-files', parsed.oldFilePath);
    }
    const keptMedia = new Set(productMediaUrls((updated && updated.data) || parsed.data));
    for (const oldUrl of productMediaUrls(row.data)) {
      if (!keptMedia.has(oldUrl)) {
        const oldPath = uploadPathFromUrl(oldUrl);
        if (oldPath) await storageDelete('uploads', oldPath);
      }
    }
    return { listing: listingForClient(updated || Object.assign({}, row, { status: status, data: rowData, updated_at: now })) };
  });

  on('DELETE', '/api/seller/products/:id', async (ctx, params, b, user) => {
    requireSeller(user);
    const rows = await rest('GET', 'products?id=eq.' + encodeURIComponent(params.id) + '&owner_id=eq.' + encodeURIComponent(user.id) + '&select=*');
    if (!rows || !rows.length) throw makeError(404, 'missing', 'Listing not found.');
    const row = rows[0];
    if (row.data && row.data.filePath) await storageDelete('product-files', row.data.filePath);
    for (const url of productMediaUrls(row.data)) {
      const p = uploadPathFromUrl(url);
      if (p) await storageDelete('uploads', p);
    }
    await rest('DELETE', 'products?id=eq.' + encodeURIComponent(row.id));
    return { ok: true };
  });

  on('PATCH', '/api/seller/products/:id/status', async (ctx, params, b, user) => {
    requireSeller(user);
    const rows = await rest('GET', 'products?id=eq.' + encodeURIComponent(params.id) + '&owner_id=eq.' + encodeURIComponent(user.id) + '&select=*');
    if (!rows || !rows.length) throw makeError(404, 'missing', 'Listing not found.');
    const row = rows[0];
    const wantsReview = b && b.status === 'published';
    if (wantsReview) await requirePayoutAccount(user, 'Add your receiving account in your profile before you submit a product.');
    const status = wantsReview ? 'pending' : 'draft';
    const d = Object.assign({}, row.data || {});
    if (wantsReview) {
      const missing = listingRequirementFields(d);
      if (Object.keys(missing).length) throw makeError(422, 'invalid', 'Complete all required listing fields before sending for review.', missing);
    }
    const now = new Date().toISOString();
    d.status = status; d.updatedAt = now;
    const patch = { status: status, review_status: 'pending', review_note: '', reviewed_at: null, reviewed_by: null, data: d, updated_at: now };
    let updated;
    try {
      const res = await rest('PATCH', 'products?id=eq.' + encodeURIComponent(row.id), patch, { prefer: 'return=representation' });
      updated = res && res[0];
    } catch (err) { throw listingError(err); }
    return { listing: listingForClient(updated || Object.assign({}, row, patch)) };
  });

  on('PATCH', '/api/seller/orders/:id/status', async (ctx, params, b, user) => {
    requireSeller(user);
    const next = b && b.status;
    if (next !== 'paid' && next !== 'refunded' && next !== 'cancelled') throw makeError(422, 'invalid', 'Unknown order status.');
    try {
      const order = await rpc('pde_seller_order_status', { p_id: params.id, p_status: next });
      return { order: orderPayload(order) };
    } catch (err) {
      const msg = sbMessage(err);
      if (/not found/i.test(msg)) throw makeError(404, 'missing', 'Order not found.');
      if (/Only pending|Only paid/i.test(msg)) throw makeError(409, 'state', msg);
      throw listingError(err);
    }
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
    const orderItems = [];
    rawItems.forEach((entry) => {
      if (!entry || typeof entry.id !== 'string' || !entry.id) return;
      const qty = Math.min(9, Math.max(1, Math.round(Number(entry.qty) || 1)));
      orderItems.push({ id: entry.id.slice(0, 80), license: entry.license === 'commercial' ? 'commercial' : 'personal', qty: qty });
    });
    if (!orderItems.length) throw makeError(422, 'empty', 'Your cart is empty.');
    let payType = 'card';
    let payLabel = '';
    const payRef = clean(b.reference, 60);
    let newMethod = null;
    const payValue = String(b.payment || 'card');
    if (payValue === 'saved' || payValue.indexOf('saved:') === 0) {
      if (!user) throw makeError(401, 'auth', 'Sign in to use a saved payment method.');
      const id = payValue.indexOf('saved:') === 0 ? payValue.slice(6) : String(b.savedMethodId || '');
      const rows = await rest('GET', 'payment_methods?id=eq.' + encodeURIComponent(id) + '&user_id=eq.' + encodeURIComponent(user.id) + '&select=*');
      const pm = rows && rows[0];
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
    let row = null;
    try {
      row = await rpc('pde_place_order', {
        p_order: {
          name: name, email: email, phone: phone, items: orderItems,
          payment_type: payType, payment_label: payLabel.slice(0, 80), payment_ref: payRef
        }
      });
    } catch (err) {
      const msg = sbMessage(err);
      if (/cart|product|quantity|available/i.test(msg)) throw makeError(422, 'empty', msg);
      throw makeError(400, 'error', msg);
    }
    if (!row || !row.id) throw makeError(500, 'server', 'Could not create an order number. Try again.');
    let freshUser = user;
    if (user && b.saveMethod && newMethod && row.user_id) {
      try { await addPaymentMethod(user, newMethod.holder || user.name, newMethod, false); } catch (err) { /* order is saved */ }
      try { freshUser = await fetchProfile(user.id); } catch (err) { freshUser = user; }
    }
    return { order: orderPayload(row), user: freshUser ? await mePayload(freshUser) : null };
  });

  on('GET', '/api/orders', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    const rows = (await rest('GET', 'orders?user_id=eq.' + encodeURIComponent(user.id) + '&select=*&order=created_at.desc')) || [];
    let cases = [];
    try { cases = (await rest('GET', 'order_cases?user_id=eq.' + encodeURIComponent(user.id) + '&select=*&order=created_at.desc')) || []; }
    catch (err) { cases = []; }
    const caseByOrder = {};
    cases.forEach((c) => { if (!caseByOrder[c.order_id]) caseByOrder[c.order_id] = casePayload(c); });
    return { orders: rows.map((row) => orderPayload(Object.assign({}, row, { case: caseByOrder[row.id] || null }))) };
  });

  on('POST', '/api/orders/:id/help', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in to get help with an order.');
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const reason = String(b.reason || '').trim();
    const details = String(b.details || '').trim();
    if (!reason) throw makeError(422, 'invalid', 'Choose a reason for your request.', { reason: 'Choose a reason for your request.' });
    if (details.length < 10) throw makeError(422, 'invalid', 'Describe the problem in at least 10 characters.', { details: 'Describe the problem in at least 10 characters.' });
    try {
      const row = await rpc('pde_order_help', { p_order_id: params.id, p_reason: reason, p_details: details });
      return { case: casePayload(row) };
    } catch (err) { throw caseError(err); }
  });
  on('POST', '/api/cases/:id/escalate', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    try {
      const row = await rpc('pde_escalate_case', { p_case_id: params.id });
      return { case: casePayload(row) };
    } catch (err) { throw caseError(err); }
  });
  on('POST', '/api/cases/:id/close', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in first.');
    try {
      const row = await rpc('pde_close_case', { p_case_id: params.id });
      return { case: casePayload(row) };
    } catch (err) { throw caseError(err); }
  });
  on('POST', '/api/seller/cases/:id/action', async (ctx, params, b, user) => {
    requireSeller(user);
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const action = String(b.action || '').trim();
    const note = String(b.note || '').trim();
    if (action === 'reply' || action === 'resolve') {
      if (note.length < 2) throw makeError(422, 'invalid', action === 'reply' ? 'Write a reply for the buyer.' : 'Tell the buyer how you fixed the problem.');
    }
    let amount = null;
    if (action === 'refund' && b.amount !== undefined && b.amount !== null && b.amount !== '') {
      amount = Math.round(Number(b.amount));
      if (!Number.isFinite(amount) || amount < 1) throw makeError(422, 'invalid', 'Enter a refund amount of 1 or more, or leave it empty for a full refund.', { amount: 'Enter a refund amount of 1 or more.' });
    }
    try {
      const data = await rpc('pde_seller_case_action', { p_case_id: params.id, p_action: action, p_note: note, p_amount: action === 'refund' ? amount : null });
      return { result: data || {} };
    } catch (err) { throw caseError(err); }
  });

  const SUPPORT_TOPICS = ['account', 'orders', 'payments', 'products', 'sellers', 'technical', 'other'];
  function supportInfoPayload(row) {
    const r = row || {};
    return { email: r.email || 'hello@pakdigiempire.pk', phone: r.phone || '', hours: r.hours || '', note: r.note || '', feePercent: Number(r.feePercent != null ? r.feePercent : 10) || 0 };
  }
  function supportMessagePayload(row) {
    const r = row || {};
    return {
      id: r.id, topic: r.topic || 'other', subject: r.subject || '', message: r.message || '', status: r.status || 'open',
      reply: r.reply || '', repliedAt: r.repliedAt || r.replied_at || '', createdAt: r.createdAt || r.created_at || '', updatedAt: r.updatedAt || r.updated_at || ''
    };
  }
  function formatFeePercent(value) {
    const n = Number(value);
    if (!Number.isFinite(n)) return '10';
    return String(Number(n.toFixed(2)));
  }
  function applyPublicSupportInfo(info) {
    const feeLabel = formatFeePercent(info.feePercent) + '%';
    document.querySelectorAll('[data-fee-percent]').forEach((el) => { el.textContent = feeLabel; });
    document.querySelectorAll('[data-support-email]').forEach((el) => {
      el.href = 'mailto:' + info.email;
      el.textContent = info.email;
    });
    document.querySelectorAll('[data-support-phone]').forEach((el) => {
      el.textContent = info.phone || '';
      if (el.tagName === 'A' && info.phone) el.href = 'tel:' + String(info.phone).replace(/[^0-9+]/g, '');
    });
    document.querySelectorAll('[data-support-phone-wrap]').forEach((el) => { el.hidden = !info.phone; });
    document.querySelectorAll('[data-support-hours]').forEach((el) => { el.textContent = info.hours || ''; });
    document.querySelectorAll('[data-support-hours-wrap]').forEach((el) => { el.hidden = !info.hours; });
    document.querySelectorAll('[data-support-note]').forEach((el) => { el.textContent = info.note || 'We aim to reply within two business days.'; });
  }
  async function loadPublicSupportInfo() {
    try {
      const info = supportInfoPayload(await rpc('pde_support_info'));
      applyPublicSupportInfo(info);
      return info;
    } catch (err) { return null; }
  }
  on('GET', '/api/support/info', async () => ({ info: supportInfoPayload(await rpc('pde_support_info')) }));
  on('POST', '/api/support/public', async (ctx, params, b) => {
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const name = clean(b.name, 80);
    const email = clean(b.email, 160).toLowerCase();
    const topic = String(b.topic || '').trim().toLowerCase();
    const subject = clean(b.subject, 100);
    const message = String(b.message || '').trim().slice(0, 1500);
    const fields = {};
    if (name.length < 2) fields.name = 'Enter your name with at least 2 characters.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fields.email = 'Enter a valid email address.';
    if (SUPPORT_TOPICS.indexOf(topic) < 0) fields.topic = 'Choose a support topic.';
    if (subject.length < 3) fields.subject = 'Write a short subject with at least 3 characters.';
    if (message.length < 10) fields.message = 'Write a message with at least 10 characters.';
    if (Object.keys(fields).length) throw makeError(422, 'invalid', 'Please check the marked fields.', fields);
    try {
      const row = await rpc('pde_public_support_submit', { p_name: name, p_email: email, p_topic: topic, p_subject: subject, p_message: message });
      return { message: supportMessagePayload(row) };
    } catch (err) {
      const msg = sbMessage(err);
      if (/Too many messages/i.test(msg)) throw makeError(429, 'rate_limit', msg);
      throw makeError(422, 'invalid', msg || 'Could not send your support message.');
    }
  });
  on('GET', '/api/support/messages', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in to view your support messages.');
    try {
      const data = await rpc('pde_support_my');
      const list = data && Array.isArray(data.messages) ? data.messages : [];
      return { messages: list.map(supportMessagePayload) };
    } catch (err) {
      const msg = sbMessage(err);
      if (/Sign in/i.test(msg)) throw makeError(401, 'auth', msg);
      throw makeError(400, 'error', msg || 'Support messages could not load.');
    }
  });
  on('POST', '/api/support/messages', async (ctx, params, b, user) => {
    if (!user) throw makeError(401, 'auth', 'Sign in to contact support.');
    if (!b) throw makeError(400, 'bad_json', 'Invalid request.');
    const topic = String(b.topic || '').trim().toLowerCase();
    const subject = clean(b.subject, 100);
    const message = String(b.message || '').trim().slice(0, 1500);
    const fields = {};
    if (SUPPORT_TOPICS.indexOf(topic) < 0) fields.topic = 'Choose a support topic.';
    if (subject.length < 3) fields.subject = 'Write a short subject with at least 3 characters.';
    if (message.length < 10) fields.message = 'Write a message with at least 10 characters.';
    if (Object.keys(fields).length) throw makeError(422, 'invalid', 'Please check the marked fields.', fields);
    try {
      const row = await rpc('pde_support_submit', { p_topic: topic, p_subject: subject, p_message: message });
      return { message: supportMessagePayload(row) };
    } catch (err) {
      const msg = sbMessage(err);
      if (/Sign in/i.test(msg)) throw makeError(401, 'auth', msg);
      if (/two step/i.test(msg)) throw makeError(403, 'twofactor', msg);
      if (/suspended|cannot send/i.test(msg)) throw makeError(403, 'forbidden', msg);
      throw makeError(422, 'invalid', msg || 'Could not send your support message.');
    }
  });

  async function handle(method, path, body) {
    const url = String(path || '').split('?')[0];
    let user = null;
    try { user = await currentUser(); } catch (err) { user = null; }
    for (const route of ROUTES) {
      if (route.method !== method) continue;
      const m = route.re.exec(url);
      if (!m) continue;
      const result = await route.handler({}, m.groups || {}, body, user);
      return result || {};
    }
    throw makeError(404, 'missing', 'API route not found.');
  }

  /* ---------- Downloads and data export ---------- */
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
    const user = await currentUser();
    if (!user) { notify('Sign in to download your file.'); return; }
    let orders;
    try { orders = await rest('GET', 'orders?id=eq.' + encodeURIComponent(orderId) + '&user_id=eq.' + encodeURIComponent(user.id) + '&select=*'); }
    catch (err) { notify('The order could not be loaded. Check your connection and try again.'); return; }
    const order = orders && orders[0];
    if (!order) { notify('Order not found.'); return; }
    if (order.status !== 'paid') { notify('This file unlocks after the seller verifies your payment.'); return; }
    const item = (Array.isArray(order.items) ? order.items : []).find((it) => it && it.id === itemId && it.hasFile);
    if (!item) { notify('This item has no downloadable file.'); return; }
    let rows;
    try { rows = await rest('GET', 'products?id=eq.' + encodeURIComponent(item.id) + '&select=*&limit=1'); }
    catch (err) { notify('The file could not be loaded. Check your connection and try again.'); return; }
    const row = rows && rows[0];
    if (!row) { notify('File not found.'); return; }
    const data = row.data || {};
    const fileName = (data.file && data.file.name) ? data.file.name : (item.title || 'download');
    try {
      if (data.filePath) {
        const signed = await storageSignedUrl(data.filePath);
        const res = await fetch(signed);
        if (!res.ok) throw new Error('missing');
        saveBlob(await res.blob(), fileName);
        return;
      }
      if (data.fileUrl) {
        const res = await fetch(data.fileUrl);
        if (!res.ok) throw new Error('missing');
        saveBlob(await res.blob(), fileName);
        return;
      }
    } catch (err) { notify('The file could not be loaded. Check your connection and try again.'); return; }
    notify('File not found.');
  }
  async function exportAccount() {
    const user = await currentUser();
    if (!user) { notify('Sign in first.'); return; }
    const account = await mePayload(user);
    delete account.paymentMethods;
    delete account.payoutAccount;
    let rows = [];
    try { rows = await rest('GET', 'orders?user_id=eq.' + encodeURIComponent(user.id) + '&select=*&order=created_at.desc'); } catch (err) { rows = []; }
    const orders = (rows || []).map(orderPayload);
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
    try { localStorage.removeItem('pde_local_db_v1'); } catch (err) { /* ignore */ }
    try { if (window.indexedDB) indexedDB.deleteDatabase('pde_local_files_v1'); } catch (err) { /* ignore */ }
    loadPublicSupportInfo();
    const foot = document.querySelector('.footer-bottom');
    if (foot && !document.getElementById('pdeLocalNotice')) {
      const p = document.createElement('p');
      p.id = 'pdeLocalNotice';
      p.className = 'footer-note';
      p.textContent = 'Accounts, orders and files are stored in our secure cloud.';
      foot.appendChild(p);
    }
  }

  window.PDELocalBackend = { handle: handle, activate: activate };
  activate();
})();
