/* Pak Digi Empire: account profile page logic */
(function () {
  'use strict';

  const CART_KEY = 'pde_cart_v1';
  const WISHLIST_KEY = 'pde_wishlist_v1';
  const USERS_KEY = 'pde_users_v1';
  const SESSION_KEY = 'pde_session_v1';
  const LAST_USER_KEY = 'pde_last_user_v1';
  const ORDERS_KEY = 'pde_orders_v1';
  const PRODUCTS_KEY = 'pde_products_v1';
  const USERNAME_RE = /^[a-z0-9._]{3,20}$/;
  const HANDLE_RE = /^[A-Za-z0-9._]{1,30}$/;
  const X_HANDLE_RE = /^[A-Za-z0-9._]{1,15}$/;
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ICON = {
    user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.2" r="3.8"/><path d="M4.6 20c1.2-3.5 3.9-5.4 7.4-5.4s6.2 1.9 7.4 5.4"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.2l7.8-7.7 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>',
    bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 8h13l1.1 12.2a1 1 0 0 1-1 1.1H5.4a1 1 0 0 1-1-1.1L5.5 8Z"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg>',
    shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v5c0 4.4 2.9 8.4 7 9.8 4.1-1.4 7-5.4 7-9.8V6l-7-3Z"/><path d="m9 12 2.2 2.2L15 10.5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>',
    card: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M3 10h18M7 14.5h4"/></svg>',
    trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M7 7l1 13h8l1-13"/></svg>',
    download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>'
  };

  /* Compact catalog, kept in step with the storefront catalog in app.js. */
  const PRODUCTS = [
    { id: 'digital-empire-os', code: 'OS', title: 'Digital Empire OS', category: 'Templates', theme: 'violet', price: 4999, format: 'Notion template' },
    { id: 'social-media-launch-kit', code: 'SK', title: 'Social Media Launch Kit', category: 'Templates', theme: 'blush', price: 2499, format: '90 Canva templates' },
    { id: 'digital-playbook', code: 'PB', title: 'The Digital Seller’s Playbook', category: 'Ebooks', theme: 'ink', price: 1499, format: 'PDF ebook + workbook' },
    { id: 'brand-design-bootcamp', code: 'BD', title: 'Brand Design Bootcamp', category: 'Courses', theme: 'lavender', price: 8999, format: 'Video course + workbook' },
    { id: 'pitch-deck-pack', code: 'PD', title: 'Pitch Deck Template Pack', category: 'Templates', theme: 'ink', price: 3299, format: '30 slides · PPT + Slides' },
    { id: 'freelance-five-figures', code: 'FF', title: 'Freelance to Five Figures', category: 'Ebooks', theme: 'blush', price: 1999, format: 'PDF ebook + templates' },
    { id: 'creator-finance-tracker', code: 'FT', title: 'Creator Finance Tracker', category: 'Tools', theme: 'cloud', price: 1299, format: 'Google Sheets + Excel' },
    { id: 'instagram-growth-blueprint', code: 'IG', title: 'Instagram Growth Blueprint', category: 'Ebooks', theme: 'blush', price: 1799, format: 'PDF guide + checklist' },
    { id: 'email-swipe-file', code: 'EM', title: 'Email Marketing Swipe File', category: 'Tools', theme: 'blush', price: 1499, format: '50 email templates' },
    { id: 'content-calendar-2027', code: 'CC', title: 'Content Calendar 2027', category: 'Tools', theme: 'lavender', price: 999, format: 'Notion + Google Sheets' },
    { id: 'digital-empire-bundle', code: 'DE', title: 'The Complete Digital Empire Bundle', category: 'Bundles', theme: 'violet', price: 14999, format: 'Everything in the shop' },
    { id: 'side-hustle-starter-bundle', code: 'SH', title: 'Side Hustle Starter Bundle', category: 'Bundles', theme: 'ink', price: 4999, format: '4 products in one download' }
  ];
  const PRODUCT_BY_ID = {};
  PRODUCTS.forEach((p) => { PRODUCT_BY_ID[p.id] = p; });

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const formatPKR = (n) => 'Rs ' + Math.round(Number(n) || 0).toLocaleString('en-US');
  const readStore = (key, fallback) => { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (err) { return fallback; } };
  const writeStore = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* storage can be blocked */ } };
  const setText = (sel, value) => { const el = $(sel); if (el) el.textContent = value; };

  const loadUsers = () => {
    const raw = readStore(USERS_KEY, []);
    return Array.isArray(raw) ? raw.filter((u) => u && typeof u.email === 'string' && typeof u.pass === 'string' && typeof u.name === 'string') : [];
  };
  const saveUsers = (users) => writeStore(USERS_KEY, users);
  const findUser = (email) => loadUsers().find((u) => u.email === String(email || '').trim().toLowerCase()) || null;

  /* Carry the signed in account between pages. Firefox keeps localStorage
     separate for each file:// page, so this page reads the account from the
     link that opened it and passes it back on the way to the store. */
  const encodeBridge = (data) => {
    try {
      const bytes = new TextEncoder().encode(JSON.stringify(data));
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    } catch (err) { return ''; }
  };
  const decodeBridge = (text) => {
    try {
      const b64 = String(text || '').replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (err) { return null; }
  };
  const bridgeHref = (href, data) => {
    const payload = encodeBridge(data);
    if (!payload) return href;
    const m = String(href).match(/^([^?#]*)(\?[^#]*)?(#.*)?$/);
    if (!m) return href;
    const params = new URLSearchParams(m[2] ? m[2].slice(1) : '');
    params.set('pde', payload);
    return m[1] + '?' + params.toString() + (m[3] || '');
  };
  const bridgeRead = () => {
    let raw = '';
    try { raw = new URLSearchParams(window.location.search).get('pde') || ''; } catch (err) { return null; }
    if (!raw) return null;
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('pde');
      window.history.replaceState(null, '', url.pathname + (url.search || '') + (url.hash || ''));
    } catch (err) { /* keep the address if history is locked */ }
    const data = decodeBridge(raw);
    return data && typeof data === 'object' ? data : null;
  };
  const importBridge = (data) => {
    if (!data) return;
    if (data.out) { writeStore(SESSION_KEY, null); writeStore(LAST_USER_KEY, null); return; }
    if (data.u && typeof data.u.email === 'string' && typeof data.u.name === 'string' && typeof data.u.pass === 'string') {
      const users = loadUsers();
      const idx = users.findIndex((u) => u.email === data.u.email);
      if (idx >= 0) users[idx] = Object.assign({}, users[idx], data.u);
      else users.push(data.u);
      saveUsers(users);
    }
    if (typeof data.s === 'string' && findUser(data.s)) { writeStore(SESSION_KEY, data.s); writeStore(LAST_USER_KEY, data.s); }
    if (Array.isArray(data.w)) { const cur = readStore(WISHLIST_KEY, []); if (!Array.isArray(cur) || !cur.length) writeStore(WISHLIST_KEY, data.w); }
    if (data.o && typeof data.o === 'object' && !Array.isArray(data.o)) { const cur = readStore(ORDERS_KEY, {}); if (!cur || typeof cur !== 'object' || !Object.keys(cur).length) writeStore(ORDERS_KEY, data.o); }
    if (Array.isArray(data.p)) { const cur = readStore(PRODUCTS_KEY, []); if (!Array.isArray(cur) || !cur.length) writeStore(PRODUCTS_KEY, data.p); }
  };
  importBridge(bridgeRead());

  /* Seller listings published from the seller studio */
  (function mergeSellerProducts() {
    const raw = readStore(PRODUCTS_KEY, []);
    if (!Array.isArray(raw)) return;
    const themes = { Templates: 'violet', Courses: 'lavender', Ebooks: 'blush', Tools: 'cloud', Bundles: 'ink' };
    raw.forEach((item) => {
      if (!item || item.status !== 'published' || typeof item.id !== 'string' || typeof item.title !== 'string' || !themes[item.category] || PRODUCT_BY_ID[item.id]) return;
      const code = item.title.replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'DG';
      PRODUCT_BY_ID[item.id] = { id: item.id, code, title: item.title, category: item.category, theme: themes[item.category], price: Math.max(0, Math.round(Number(item.price) || 0)), format: item.format || 'Digital download' };
    });
  })();
  const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || 'friend';
  const initialsOf = (name) => {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    return (parts.slice(0, 2).map((w) => w.charAt(0)).join('') || 'U').toUpperCase();
  };
  function usernameFromEmail(email) {
    let base = String(email || '').split('@')[0].toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 20);
    if (base.length < 3) base = (base + 'member').slice(0, 20);
    return base || 'member';
  }
  function joinedLabel(iso) {
    const d = new Date(iso || '');
    return isNaN(d.getTime()) ? 'Recently' : d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  }
  function profileLinks(user) {
    const links = [];
    if (user.website) links.push({ label: 'Website', href: user.website });
    if (user.instagram) links.push({ label: 'Instagram', href: 'https://www.instagram.com/' + encodeURIComponent(user.instagram) });
    if (user.x) links.push({ label: 'X', href: 'https://x.com/' + encodeURIComponent(user.x) });
    return links;
  }

  async function hashPassword(text) {
    const value = 'pde::' + text;
    try {
      if (window.crypto && window.crypto.subtle) {
        const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
        return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (err) { /* use fallback below */ }
    let h1 = 5381;
    let h2 = 52711;
    for (let i = 0; i < value.length; i++) {
      const c = value.charCodeAt(i);
      h1 = (h1 * 33) ^ c;
      h2 = (h2 * 33) ^ c;
    }
    return 'fb' + ((h1 >>> 0).toString(16) + (h2 >>> 0).toString(16));
  }

  const digitsOf = (value) => String(value || '').replace(/\D/g, '');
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
  function dateLabel(iso) {
    const d = new Date(iso || '');
    return isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  const state = { user: null, editing: false, signedOut: false };

  function accountRecord() { return state.user ? findUser(state.user.email) : null; }

  function patchAccount(patch) {
    if (!state.user) return null;
    const users = loadUsers();
    const idx = users.findIndex((u) => u.email === state.user.email);
    if (idx < 0) return null;
    users[idx] = Object.assign({}, users[idx], patch);
    saveUsers(users);
    state.user = loadProfileUser(state.user.email);
    renderProfileAccount();
    return users[idx];
  }

  function outgoingBridge() {
    if (state.signedOut) return { out: 1 };
    if (!state.user) return null;
    const u = findUser(state.user.email);
    if (!u) return null;
    return { s: state.user.email, u: u };
  }

  function loadProfileUser(email) {
    const u = findUser(email);
    if (!u) return null;
    return {
      name: u.name,
      email: u.email,
      joined: u.joined || '',
      username: typeof u.username === 'string' && u.username ? u.username : usernameFromEmail(u.email),
      bio: typeof u.bio === 'string' ? u.bio : '',
      website: typeof u.website === 'string' ? u.website : '',
      instagram: typeof u.instagram === 'string' ? u.instagram : '',
      x: typeof u.x === 'string' ? u.x : '',
      avatar: typeof u.avatar === 'string' ? u.avatar : '',
      role: u.role === 'seller' ? 'seller' : 'buyer'
    };
  }

  function restoreSession() {
    const sessionEmail = readStore(SESSION_KEY, null);
    const lastEmail = readStore(LAST_USER_KEY, null);
    let email = typeof sessionEmail === 'string' ? sessionEmail : null;
    if (!email || !findUser(email)) email = typeof lastEmail === 'string' ? lastEmail : null;
    if (!email) { state.user = null; return; }
    const u = findUser(email);
    if (!u) { state.user = null; return; }
    if (u.status === 'suspended') { writeStore(SESSION_KEY, null); state.user = null; return; }
    writeStore(SESSION_KEY, email);
    writeStore(LAST_USER_KEY, email);
    state.signedOut = false;
    state.user = loadProfileUser(email);
  }

  /* ---------- Clear notices ---------- */
  const toastRegion = $('#toastRegion');
  function toast(title, detail, tone) {
    if (!toastRegion) return;
    const host = document.querySelector('dialog[open]') || document.body;
    if (toastRegion.parentElement !== host) host.appendChild(toastRegion);
    const kind = tone === 'info' ? 'info' : 'success';
    const el = document.createElement('div');
    el.className = 'toast toast-' + kind;
    el.innerHTML =
      '<span class="toast-icon" aria-hidden="true">' + (kind === 'info' ? ICON.info : ICON.check) + '</span>' +
      '<span class="toast-copy"><strong class="toast-title">' + esc(title) + '</strong>' + (detail ? '<span class="toast-text">' + esc(detail) + '</span>' : '') + '</span>' +
      '<button class="toast-close" type="button" aria-label="Dismiss message">' + ICON.close + '</button>';
    const dismiss = () => {
      if (!el.isConnected || el.classList.contains('is-leaving')) return;
      el.classList.remove('is-visible');
      el.classList.add('is-leaving');
      window.setTimeout(() => el.remove(), 320);
    };
    let timer = window.setTimeout(dismiss, 4500);
    const pause = () => window.clearTimeout(timer);
    const resume = () => { timer = window.setTimeout(dismiss, 2200); };
    el.querySelector('.toast-close').addEventListener('click', dismiss);
    el.addEventListener('mouseenter', pause);
    el.addEventListener('mouseleave', resume);
    el.addEventListener('focusin', pause);
    el.addEventListener('focusout', resume);
    toastRegion.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-visible'));
    while (toastRegion.children.length > 2) toastRegion.firstElementChild.remove();
  }

  /* ---------- Clear message popup ---------- */
  function lockPage() {
    const openEl = document.querySelector('dialog[open]');
    document.body.classList.toggle('no-scroll', !!openEl);
    if (toastRegion) {
      const host = openEl || document.body;
      if (toastRegion.parentElement !== host) host.appendChild(toastRegion);
    }
  }

  function showMessage(opts) {
    const o = opts || {};
    let modal = $('#messageModal');
    if (!modal) {
      modal = document.createElement('dialog');
      modal.className = 'modal message-modal';
      modal.id = 'messageModal';
      modal.setAttribute('aria-labelledby', 'messageTitle');
      modal.setAttribute('aria-describedby', 'messageText');
      modal.innerHTML =
        '<div class="message-inner">' +
          '<button class="icon-btn message-close" type="button" data-message-close aria-label="Close message">' + ICON.close + '</button>' +
          '<span class="message-icon" id="messageIcon" aria-hidden="true"></span>' +
          '<h2 class="message-title" id="messageTitle"></h2>' +
          '<p class="message-text" id="messageText"></p>' +
          '<div class="message-actions" id="messageActions"></div>' +
          '<p class="message-foot" id="messageFoot" hidden></p>' +
        '</div>';
      document.body.appendChild(modal);
      modal.addEventListener('click', (event) => {
        if (event.target === modal) modal.close();
        else if (event.target.closest('[data-message-close]')) modal.close();
      });
      modal.addEventListener('close', lockPage);
    }
    modal.dataset.tone = o.tone === 'info' ? 'info' : 'success';
    modal.querySelector('#messageIcon').innerHTML = o.icon || ICON.check;
    modal.querySelector('#messageTitle').textContent = o.title || '';
    modal.querySelector('#messageText').textContent = o.text || '';
    const foot = modal.querySelector('#messageFoot');
    foot.textContent = o.foot || '';
    foot.hidden = !o.foot;
    const actions = modal.querySelector('#messageActions');
    actions.innerHTML = '';
    (o.actions || []).forEach((action) => {
      const isLink = typeof action.href === 'string';
      const el = document.createElement(isLink ? 'a' : 'button');
      if (isLink) el.href = action.href;
      else el.type = 'button';
      el.className = 'btn ' + (action.primary ? 'btn-primary' : 'btn-ghost');
      el.textContent = action.label;
      el.addEventListener('click', () => {
        modal.close();
        if (typeof action.onClick === 'function') action.onClick();
      });
      actions.appendChild(el);
    });
    if (!modal.open) { modal.showModal(); lockPage(); }
    window.setTimeout(() => {
      const focusEl = modal.querySelector('.message-actions .btn-primary') || modal.querySelector('[data-message-close]');
      if (focusEl && modal.open) focusEl.focus({ preventScroll: true });
    }, 50);
  }

  /* ---------- Reveal on scroll ---------- */
  const revealObserver = 'IntersectionObserver' in window ? new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }) : null;

  function observeReveals(root) {
    $$('.reveal:not(.in-view)', root || document).forEach((el) => {
      if (revealObserver && !REDUCED) revealObserver.observe(el);
      else el.classList.add('in-view');
    });
  }

  /* ---------- Header ---------- */
  function syncBadges() {
    const cart = readStore(CART_KEY, []);
    const count = Array.isArray(cart) ? cart.reduce((sum, item) => sum + (Number(item && item.qty) || 0), 0) : 0;
    const cartBadge = $('#profileCartCount');
    if (cartBadge) { cartBadge.textContent = String(count); cartBadge.hidden = count === 0; }
    const cartLink = $('#profileCartLink');
    if (cartLink) cartLink.setAttribute('aria-label', 'Open cart, ' + count + ' item' + (count === 1 ? '' : 's'));

    const rawWish = readStore(WISHLIST_KEY, []);
    const wishIds = Array.isArray(rawWish) ? Array.from(new Set(rawWish.filter((id) => PRODUCT_BY_ID[id]))) : [];
    const wishBadge = $('#profileWishlistCount');
    if (wishBadge) { wishBadge.textContent = String(wishIds.length); wishBadge.hidden = wishIds.length === 0; }
    const wishLink = $('#profileWishlistLink');
    if (wishLink) wishLink.setAttribute('aria-label', 'Open wishlist, ' + wishIds.length + ' saved item' + (wishIds.length === 1 ? '' : 's'));
  }

  function renderProfileAccount() {
    const btn = $('#profileAccountBtn');
    const avatar = $('#profileAccountAvatar');
    const label = $('#profileAccountLabel');
    if (!btn || !avatar || !label) return;
    const u = state.user;
    if (u) {
      const rec = findUser(u.email);
      const photo = rec && typeof rec.avatar === 'string' ? rec.avatar : '';
      if (photo) avatar.innerHTML = '<img src="' + esc(photo) + '" alt="" />';
      else avatar.textContent = initialsOf(u.name);
      label.textContent = firstName(u.name);
      btn.classList.add('is-user');
      btn.setAttribute('href', '#top');
      btn.setAttribute('aria-label', 'Your profile');
    } else {
      avatar.innerHTML = ICON.user;
      label.textContent = 'Sign in';
      btn.classList.remove('is-user');
      btn.setAttribute('href', 'index.html?auth=signin');
      btn.setAttribute('aria-label', 'Sign in or create an account');
    }
  }

  /* ---------- Edit form ---------- */
  const editForm = $('#profileEditForm');
  const detailsView = $('#profileDetailsView');

  function clearEditErrors() {
    if (!editForm) return;
    $$('.field-error', editForm).forEach((el) => { el.textContent = ''; el.hidden = true; });
    $$('input, textarea', editForm).forEach((el) => el.removeAttribute('aria-invalid'));
  }

  function setEditError(inputId, errorId, message) {
    const input = $('#' + inputId);
    const error = $('#' + errorId);
    if (input) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', errorId); }
    if (error) { error.textContent = message; error.hidden = false; }
  }

  function enterEditMode() {
    if (!state.user || !editForm || !detailsView) return;
    const u = state.user;
    clearEditErrors();
    $('#editName').value = u.name || '';
    $('#editUsername').value = u.username || usernameFromEmail(u.email);
    $('#editBio').value = u.bio || '';
    $('#editBioCount').textContent = String((u.bio || '').length);
    $('#editWebsite').value = u.website || '';
    $('#editInstagram').value = u.instagram || '';
    $('#editX').value = u.x || '';
    detailsView.hidden = true;
    editForm.hidden = false;
    state.editing = true;
    const details = $('#details');
    if (details) details.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
    window.setTimeout(() => {
      const name = $('#editName');
      if (name && state.editing) name.focus({ preventScroll: true });
    }, 120);
  }

  function exitEditMode() {
    state.editing = false;
    if (editForm) editForm.hidden = true;
    if (detailsView) detailsView.hidden = false;
    clearEditErrors();
  }

  function handleProfileSave(event) {
    event.preventDefault();
    if (!state.user || !editForm) return;
    clearEditErrors();
    const name = ($('#editName').value || '').trim().replace(/\s+/g, ' ');
    const username = ($('#editUsername').value || '').trim().toLowerCase().replace(/^@+/, '');
    const bio = ($('#editBio').value || '').trim();
    let website = ($('#editWebsite').value || '').trim();
    const instagram = ($('#editInstagram').value || '').trim().replace(/^@+/, '');
    const x = ($('#editX').value || '').trim().replace(/^@+/, '');
    let firstInvalid = null;
    if (name.length < 2) { setEditError('editName', 'editNameError', 'Enter your full name.'); firstInvalid = firstInvalid || $('#editName'); }
    if (!USERNAME_RE.test(username)) {
      setEditError('editUsername', 'editUsernameError', 'Use 3 to 20 letters, numbers, dots or underscores.');
      firstInvalid = firstInvalid || $('#editUsername');
    } else if (loadUsers().some((u) => u.email !== state.user.email && String(u.username || usernameFromEmail(u.email)).toLowerCase() === username)) {
      setEditError('editUsername', 'editUsernameError', 'That username is already taken. Try another.');
      firstInvalid = firstInvalid || $('#editUsername');
    }
    if (bio.length > 180) { setEditError('editBio', 'editBioError', 'Keep your bio to 180 characters or less.'); firstInvalid = firstInvalid || $('#editBio'); }
    if (website) {
      if (!/^https?:\/\//i.test(website)) website = 'https://' + website;
      if (!/^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(website)) {
        setEditError('editWebsite', 'editWebsiteError', 'Enter a full website link, like https://example.com.');
        firstInvalid = firstInvalid || $('#editWebsite');
      }
    }
    if (instagram && !HANDLE_RE.test(instagram)) {
      setEditError('editInstagram', 'editInstagramError', 'Use letters, numbers, dots or underscores only.');
      firstInvalid = firstInvalid || $('#editInstagram');
    }
    if (x && !X_HANDLE_RE.test(x)) {
      setEditError('editX', 'editXError', 'Use up to 15 letters, numbers, dots or underscores.');
      firstInvalid = firstInvalid || $('#editX');
    }
    if (firstInvalid) { firstInvalid.focus(); return; }
    const users = loadUsers();
    const idx = users.findIndex((u) => u.email === state.user.email);
    if (idx < 0) return;
    users[idx] = Object.assign({}, users[idx], { name, username, bio, website, instagram, x });
    saveUsers(users);
    state.user = loadProfileUser(state.user.email);
    exitEditMode();
    renderProfileAccount();
    renderProfile();
    toast('Profile updated', 'Your changes are saved in this browser.', 'success');
  }

  /* ---------- Profile view ---------- */
  function orderRow(o) {
    const items = Array.isArray(o.items) ? o.items : [];
    const refunded = o.status === 'refunded';
    const itemLinks = items.map((it) => {
      const title = esc(it.title || 'Item');
      if (it.id && PRODUCT_BY_ID[it.id]) return '<a class="order-item-link" href="index.html?product=' + encodeURIComponent(it.id) + '">' + title + '</a>';
      return '<span>' + title + '</span>';
    }).join(', ');
    return '<article class="order-row">' +
      '<div class="order-row-head">' +
        '<div class="order-row-main">' +
          '<div class="order-row-top"><strong>#' + esc(o.id) + '</strong><span class="order-badge' + (refunded ? ' is-refunded' : '') + '">' + (refunded ? 'Refunded' : 'Paid') + '</span>' + (o.payment ? '<span class="order-pay">' + esc(o.payment) + '</span>' : '') + '</div>' +
          '<p class="order-row-meta">' + esc(o.date || '') + ' · ' + items.length + ' item' + (items.length === 1 ? '' : 's') + '</p>' +
        '</div>' +
        '<b class="order-row-total">' + formatPKR(o.total) + '</b>' +
      '</div>' +
      (itemLinks ? '<p class="order-row-items">' + itemLinks + '</p>' : '') +
    '</article>';
  }

  /* ---------- Payment methods ---------- */
  const METHOD_NAMES = { card: 'Card', jazzcash: 'JazzCash', easypaisa: 'EasyPaisa' };
  function methodLabel(pm) {
    const name = pm.brand || METHOD_NAMES[pm.type] || 'Payment';
    return name + (pm.last4 ? ' ending ' + pm.last4 : '');
  }
  function paymentCardHtml(pm) {
    const type = pm.type === 'jazzcash' || pm.type === 'easypaisa' ? pm.type : 'card';
    const brand = pm.brand || METHOD_NAMES[type];
    const numberLine = type === 'card' ? '•••• •••• •••• ' + esc(pm.last4 || '0000') : '•••• ' + esc(pm.last4 || '0000');
    const meta = [];
    if (pm.holder) meta.push('<span>' + esc(pm.holder) + '</span>');
    if (type === 'card' && pm.expiry) meta.push('<span>Expires ' + esc(pm.expiry) + '</span>');
    return '<article class="payment-card' + (pm.default ? ' is-default' : '') + '">' +
      '<div class="payment-card-top"><span class="payment-brand brand-' + type + '">' + esc(brand) + '</span>' + (pm.default ? '<span class="payment-default">Default</span>' : '') + '</div>' +
      '<div class="payment-card-number">' + numberLine + '</div>' +
      '<div class="payment-card-meta">' + meta.join('') + '</div>' +
      '<div class="payment-card-actions">' +
        (pm.default ? '' : '<button class="text-btn" type="button" data-method-default="' + esc(pm.id) + '">Set as default</button>') +
        '<button class="text-btn text-danger" type="button" data-method-remove="' + esc(pm.id) + '">Remove</button>' +
      '</div>' +
    '</article>';
  }
  function renderPayments() {
    const list = $('#paymentList');
    if (!list) return;
    const u = accountRecord();
    const methods = u && Array.isArray(u.paymentMethods) ? u.paymentMethods.filter((pm) => pm && typeof pm.id === 'string') : [];
    setText('#statMethods', String(methods.length));
    setText('#menuPayCount', String(methods.length));
    list.innerHTML = methods.length
      ? methods.map(paymentCardHtml).join('')
      : '<div class="profile-empty"><span class="profile-empty-icon" aria-hidden="true">' + ICON.card + '</span><div><strong>No payment methods saved</strong><p>Add a card or mobile wallet here, and checkout will fill it in for you.</p></div><button class="btn btn-ghost btn-small" type="button" data-open-payment-form>Add method</button></div>';
  }

  function renderSecurity() {
    const u = accountRecord();
    if (!u) return;
    const pwInfo = $('#securityPasswordChanged');
    if (pwInfo) pwInfo.textContent = u.passwordChanged ? 'Last updated on ' + dateLabel(u.passwordChanged) : 'Update it any time to keep your account safe.';
    const last = $('#securityLastLogin');
    if (last) last.textContent = u.lastLogin ? dateLabel(u.lastLogin) : (u.joined ? dateLabel(u.joined) : 'This session');
    const toggle = $('#twoStepToggle');
    if (toggle) toggle.checked = !!(u.twoStep && u.pin);
    const badge = $('#securityStatusBadge');
    if (badge) badge.textContent = u.twoStep && u.pin ? 'Two step on' : 'Protected';
  }

  /* ---------- Payment, security and account actions ---------- */
  function clearFormErrors(form) {
    if (!form) return;
    $$('.field-error', form).forEach((el) => { el.textContent = ''; el.hidden = true; });
    $$('input', form).forEach((el) => { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); });
  }
  function failField(inputId, errorId, message) {
    const input = $('#' + inputId);
    const error = $('#' + errorId);
    if (input) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', errorId); }
    if (error) { error.textContent = message; error.hidden = false; }
    return input;
  }
  function syncPaymentType() {
    const form = $('#paymentForm');
    const inputs = form ? $$('input[name="pmType"]', form) : [];
    const checked = inputs.find((i) => i.checked);
    const type = checked ? checked.value : 'card';
    const cardFields = $('#pmCardFields');
    const walletFields = $('#pmWalletFields');
    if (cardFields) cardFields.hidden = type !== 'card';
    if (walletFields) walletFields.hidden = type === 'card';
  }
  function openPaymentForm() {
    const form = $('#paymentForm');
    if (!form) return;
    form.hidden = false;
    const btn = $('#addPaymentToggle');
    if (btn) btn.textContent = 'Close form';
    syncPaymentType();
    window.setTimeout(() => {
      const field = $('#pmCardName');
      if (field && !form.hidden) field.focus({ preventScroll: true });
    }, 60);
    if (form.scrollIntoView) form.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'nearest' });
  }
  function closePaymentForm() {
    const form = $('#paymentForm');
    if (form) { form.hidden = true; form.reset(); clearFormErrors(form); syncPaymentType(); }
    const btn = $('#addPaymentToggle');
    if (btn) btn.textContent = 'Add method';
  }
  function handlePaymentSave(event) {
    event.preventDefault();
    const form = $('#paymentForm');
    if (!form || !state.user) return;
    clearFormErrors(form);
    const inputs = $$('input[name="pmType"]', form);
    const checked = inputs.find((i) => i.checked);
    const type = checked ? checked.value : 'card';
    let firstInvalid = null;
    let method = null;
    if (type === 'card') {
      const holder = ($('#pmCardName').value || '').trim();
      const digits = digitsOf($('#pmCardNumber').value);
      const expiry = ($('#pmExpiry').value || '').trim();
      const cvc = digitsOf($('#pmCvc').value);
      if (holder.length < 2) firstInvalid = firstInvalid || failField('pmCardName', 'pmCardNameError', 'Enter the name on the card.');
      if (digits.length < 13 || digits.length > 19 || !luhnValid(digits)) firstInvalid = firstInvalid || failField('pmCardNumber', 'pmCardNumberError', 'Enter a valid card number.');
      if (!expiryIsFuture(expiry)) firstInvalid = firstInvalid || failField('pmExpiry', 'pmExpiryError', 'Use MM/YY with a date in the future.');
      if (!/^\d{3,4}$/.test(cvc)) firstInvalid = firstInvalid || failField('pmCvc', 'pmCvcError', 'Enter 3 or 4 digits.');
      method = { type: 'card', brand: cardBrandOf(digits), holder: holder, last4: digits.slice(-4), expiry: expiry };
    } else {
      const digits = digitsOf($('#pmWallet').value);
      if (digits.length < 10 || digits.length > 13) firstInvalid = firstInvalid || failField('pmWallet', 'pmWalletError', 'Enter a valid mobile number, like 0300 1234567.');
      method = { type: type, brand: METHOD_NAMES[type], holder: state.user.name, last4: digits.slice(-4), expiry: '' };
    }
    if (firstInvalid) { firstInvalid.focus(); return; }
    const u = accountRecord();
    const methods = u && Array.isArray(u.paymentMethods) ? u.paymentMethods.slice() : [];
    if (methods.some((pm) => pm && pm.type === method.type && pm.last4 === method.last4 && pm.brand === method.brand)) {
      toast('Already saved', 'This payment method is already in your account.', 'info');
      return;
    }
    method.id = 'pm-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    method.default = methods.length === 0;
    methods.push(method);
    patchAccount({ paymentMethods: methods });
    closePaymentForm();
    renderProfile();
    toast('Payment method saved', methodLabel(method) + ' is ready for checkout.', 'success');
  }
  function setDefaultMethod(id) {
    const u = accountRecord();
    if (!u) return;
    const methods = (Array.isArray(u.paymentMethods) ? u.paymentMethods : []).map((pm) => Object.assign({}, pm, { default: pm.id === id }));
    patchAccount({ paymentMethods: methods });
    renderProfile();
    toast('Default updated', 'This method will be selected first at checkout.', 'success');
  }
  function removeMethod(id) {
    const u = accountRecord();
    if (!u) return;
    const current = Array.isArray(u.paymentMethods) ? u.paymentMethods : [];
    const removed = current.find((pm) => pm.id === id);
    if (!removed) return;
    const methods = current.filter((pm) => pm.id !== id);
    if (removed.default && methods.length) methods[0] = Object.assign({}, methods[0], { default: true });
    patchAccount({ paymentMethods: methods });
    renderProfile();
    toast('Payment method removed', methodLabel(removed) + ' was removed from your account.', 'info');
  }

  function renderPwMeter() {
    const meter = $('#pwMeter');
    const input = $('#pwNew');
    if (!meter || !input) return;
    const v = input.value;
    if (!v) { meter.dataset.score = '0'; setText('#pwMeterLabel', 'Use 8 or more characters with a letter and a number.'); return; }
    let score = 0;
    if (v.length >= 8) score++;
    if (/[A-Za-z]/.test(v) && /\d/.test(v)) score++;
    if (v.length >= 12 || /[^A-Za-z0-9]/.test(v)) score++;
    if (/[a-z]/.test(v) && /[A-Z]/.test(v) && /[^A-Za-z0-9]/.test(v)) score++;
    score = Math.max(1, Math.min(4, score));
    meter.dataset.score = String(score);
    setText('#pwMeterLabel', ['', 'Weak password', 'Fair password', 'Good password', 'Strong password'][score]);
  }
  function closePasswordForm() {
    const form = $('#passwordForm');
    if (form) { form.hidden = true; form.reset(); clearFormErrors(form); }
    const btn = $('#changePasswordToggle');
    if (btn) { btn.textContent = 'Change password'; btn.setAttribute('aria-expanded', 'false'); }
    renderPwMeter();
  }
  async function handlePasswordSave(event) {
    event.preventDefault();
    const form = $('#passwordForm');
    if (!form || !state.user) return;
    clearFormErrors(form);
    const u = accountRecord();
    if (!u) return;
    const current = $('#pwCurrent').value || '';
    const next = $('#pwNew').value || '';
    const confirm = $('#pwConfirm').value || '';
    let firstInvalid = null;
    const currentHash = current ? await hashPassword(current) : '';
    if (!current) firstInvalid = firstInvalid || failField('pwCurrent', 'pwCurrentError', 'Enter your current password.');
    else if (currentHash !== u.pass) firstInvalid = firstInvalid || failField('pwCurrent', 'pwCurrentError', 'That password is not correct.');
    if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) firstInvalid = firstInvalid || failField('pwNew', 'pwNewError', 'Use 8 or more characters with a letter and a number.');
    else if (next === current) firstInvalid = firstInvalid || failField('pwNew', 'pwNewError', 'Choose a password that differs from the current one.');
    if (!confirm) firstInvalid = firstInvalid || failField('pwConfirm', 'pwConfirmError', 'Enter your new password again.');
    else if (confirm !== next) firstInvalid = firstInvalid || failField('pwConfirm', 'pwConfirmError', 'The passwords do not match.');
    if (firstInvalid) { firstInvalid.focus(); return; }
    const nextHash = await hashPassword(next);
    patchAccount({ pass: nextHash, passwordChanged: new Date().toISOString() });
    closePasswordForm();
    renderProfile();
    toast('Password updated', 'Use your new password the next time you sign in.', 'success');
  }

  function closePinForm(resetToggle) {
    const form = $('#pinForm');
    if (form) { form.hidden = true; form.reset(); clearFormErrors(form); }
    if (resetToggle) {
      const toggle = $('#twoStepToggle');
      const u = accountRecord();
      if (toggle) toggle.checked = !!(u && u.twoStep && u.pin);
    }
  }
  function openPinForm() {
    const form = $('#pinForm');
    if (!form) return;
    form.hidden = false;
    window.setTimeout(() => { const field = $('#pinNew'); if (field && !form.hidden) field.focus({ preventScroll: true }); }, 60);
    if (form.scrollIntoView) form.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'nearest' });
  }
  async function handlePinSave(event) {
    event.preventDefault();
    const form = $('#pinForm');
    if (!form || !state.user) return;
    clearFormErrors(form);
    const pin = digitsOf($('#pinNew').value);
    const confirm = digitsOf($('#pinConfirm').value);
    let firstInvalid = null;
    if (!/^\d{6}$/.test(pin)) firstInvalid = failField('pinNew', 'pinNewError', 'Use exactly 6 digits.');
    if (!firstInvalid && confirm !== pin) firstInvalid = failField('pinConfirm', 'pinConfirmError', 'The PINs do not match.');
    if (firstInvalid) { firstInvalid.focus(); return; }
    const hash = await hashPassword('pin::' + pin);
    patchAccount({ twoStep: true, pin: hash });
    closePinForm(false);
    renderProfile();
    toast('Two step verification on', 'Sign in will now ask for your 6 digit PIN.', 'success');
  }

  function removeAvatar() {
    const u = accountRecord();
    if (!u || !u.avatar) return;
    patchAccount({ avatar: '' });
    renderProfile();
    toast('Profile photo removed', 'Your initials now show in place of the photo.', 'info');
  }
  const AVATAR_VIEW = 320;
  let avatarEdit = null;
  const avatarDialog = $('#avatarEditor');
  const avatarCanvas = $('#avatarCanvas');

  function clampAvatarEdit() {
    if (!avatarEdit) return;
    const w = avatarEdit.img.naturalWidth || avatarEdit.img.width;
    const h = avatarEdit.img.naturalHeight || avatarEdit.img.height;
    const base = Math.max(AVATAR_VIEW / w, AVATAR_VIEW / h);
    const scale = base * avatarEdit.zoom;
    const maxX = Math.max(0, (w * scale - AVATAR_VIEW) / 2);
    const maxY = Math.max(0, (h * scale - AVATAR_VIEW) / 2);
    avatarEdit.offsetX = Math.max(-maxX, Math.min(maxX, avatarEdit.offsetX));
    avatarEdit.offsetY = Math.max(-maxY, Math.min(maxY, avatarEdit.offsetY));
  }
  function drawAvatar(ctx, size, img, zoom, offsetX, offsetY) {
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    if (!w || !h) return;
    const scale = Math.max(size / w, size / h) * zoom;
    const factor = size / AVATAR_VIEW;
    ctx.fillStyle = '#FFF3F4';
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, size / 2 - (w * scale) / 2 + offsetX * factor, size / 2 - (h * scale) / 2 + offsetY * factor, w * scale, h * scale);
  }
  function renderAvatarPreview() {
    if (!avatarEdit || !avatarCanvas) return;
    const ctx = avatarCanvas.getContext('2d');
    if (!ctx) return;
    clampAvatarEdit();
    drawAvatar(ctx, AVATAR_VIEW, avatarEdit.img, avatarEdit.zoom, avatarEdit.offsetX, avatarEdit.offsetY);
  }
  function setAvatarZoom(value) {
    if (!avatarEdit) return;
    avatarEdit.zoom = Math.max(1, Math.min(3, value));
    const zoomInput = $('#avatarZoom');
    if (zoomInput) zoomInput.value = String(Number(avatarEdit.zoom.toFixed(2)));
    renderAvatarPreview();
  }
  function openAvatarEditor(img) {
    if (!avatarDialog || !avatarCanvas) return;
    avatarEdit = { img: img, zoom: 1, offsetX: 0, offsetY: 0, dragging: false, lastX: 0, lastY: 0 };
    setAvatarZoom(1);
    if (!avatarDialog.open) { avatarDialog.showModal(); lockPage(); }
  }
  function closeAvatarEditor() {
    if (avatarDialog && avatarDialog.open) avatarDialog.close();
    avatarEdit = null;
  }
  function saveAvatarFromEditor() {
    if (!avatarEdit) return;
    const canvas = document.createElement('canvas');
    canvas.width = 160;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    clampAvatarEdit();
    drawAvatar(ctx, 160, avatarEdit.img, avatarEdit.zoom, avatarEdit.offsetX, avatarEdit.offsetY);
    let dataUrl = '';
    try { dataUrl = canvas.toDataURL('image/jpeg', 0.82); } catch (err) { toast('Could not save photo', 'Try another image file.', 'info'); return; }
    patchAccount({ avatar: dataUrl });
    closeAvatarEditor();
    renderProfile();
    toast('Profile photo updated', 'Your new photo now shows on your profile and in the header.', 'success');
  }
  function adjustAvatar() {
    const u = accountRecord();
    if (!u || !u.avatar) return;
    const img = new Image();
    img.onload = () => openAvatarEditor(img);
    img.onerror = () => toast('Could not open photo', 'Try adding the photo again.', 'info');
    img.src = u.avatar;
  }
  function handleAvatarFile(file) {
    if (!state.user || !file) return;
    if (['image/png', 'image/jpeg', 'image/webp'].indexOf(file.type) < 0) {
      toast('Unsupported image', 'Use a PNG, JPG or WebP image.', 'info');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast('Image too large', 'Use an image up to 5 MB.', 'info');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => openAvatarEditor(img);
      img.onerror = () => toast('Could not read image', 'Try another image file.', 'info');
      img.src = String(reader.result || '');
    };
    reader.onerror = () => toast('Could not read image', 'Try another image file.', 'info');
    reader.readAsDataURL(file);
  }

  function downloadAccountData() {
    const u = accountRecord();
    if (!u) return;
    const account = Object.assign({}, u);
    delete account.pass;
    delete account.pin;
    const allOrders = readStore(ORDERS_KEY, {});
    const wishRaw = readStore(WISHLIST_KEY, []);
    const data = {
      exported: new Date().toISOString(),
      account: account,
      orders: allOrders && Array.isArray(allOrders[u.email]) ? allOrders[u.email] : [],
      wishlist: Array.isArray(wishRaw) ? wishRaw : []
    };
    try {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'pak-digi-empire-account.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast('Data ready', 'Your account file was downloaded as JSON.', 'success');
    } catch (err) {
      toast('Could not download', 'Your browser blocked the file download. Try again.', 'info');
    }
  }

  function deleteAccount() {
    if (!state.user) return;
    const email = state.user.email;
    showMessage({
      tone: 'info',
      icon: ICON.trash,
      title: 'Delete your account?',
      text: 'This removes your profile, saved payment methods and this browser session. Your order history on this device is kept for your records.',
      actions: [
        {
          label: 'Delete account', primary: true, onClick: () => {
            saveUsers(loadUsers().filter((u) => u.email !== email));
            state.user = null;
            state.signedOut = true;
            writeStore(SESSION_KEY, null);
            writeStore(LAST_USER_KEY, null);
            renderProfileAccount();
            renderProfile();
            toast('Account deleted', 'Your account was removed from this browser.', 'success');
          }
        },
        { label: 'Keep my account', primary: false }
      ]
    });
  }

  function savedRow(p) {
    const href = 'index.html?product=' + encodeURIComponent(p.id);
    return '<article class="saved-row">' +
      '<span class="saved-thumb theme-' + p.theme + '" aria-hidden="true"><b>' + esc(p.code) + '</b></span>' +
      '<div class="saved-info"><strong><a href="' + href + '">' + esc(p.title) + '</a></strong><span>' + esc(p.category) + ' · ' + esc(p.format) + '</span></div>' +
      '<b class="saved-price">' + formatPKR(p.price) + '</b>' +
      '<a class="btn btn-ghost btn-small" href="' + href + '">View</a>' +
    '</article>';
  }

  function renderProfile() {
    const guest = $('#profileGuest');
    const layout = $('#profileLayout');
    if (!state.user) {
      exitEditMode();
      if (guest) { guest.hidden = false; observeReveals(guest); }
      if (layout) layout.hidden = true;
      return;
    }
    const user = loadProfileUser(state.user.email) || state.user;
    state.user = user;
    if (guest) guest.hidden = true;
    if (layout) { layout.hidden = false; observeReveals(layout); }
    const since = joinedLabel(user.joined);
    const username = user.username || usernameFromEmail(user.email);
    const links = profileLinks(user);

    // Summary card
    const avatarEl = $('#profileAvatar');
    const avatarImg = $('#profileAvatarImg');
    if (avatarEl && avatarImg) {
      if (user.avatar) {
        avatarImg.src = user.avatar;
        avatarImg.hidden = false;
        avatarEl.hidden = true;
      } else {
        avatarImg.removeAttribute('src');
        avatarImg.hidden = true;
        avatarEl.hidden = false;
        avatarEl.textContent = initialsOf(user.name);
      }
    }
    const removePhotoBtn = $('[data-avatar-remove]');
    if (removePhotoBtn) removePhotoBtn.hidden = !user.avatar;
    const adjustPhotoBtn = $('[data-avatar-adjust]');
    if (adjustPhotoBtn) adjustPhotoBtn.hidden = !user.avatar;
    setText('#profileSummaryName', user.name);
    setText('#profileSummaryEmail', user.email);
    const summaryBio = $('#profileSummaryBio');
    if (summaryBio) { summaryBio.textContent = user.bio || ''; summaryBio.hidden = !user.bio; }
    setText('#profileSince', since);
    setText('#profileUsername', '@' + username);
    const summaryLinks = $('#profileSummaryLinks');
    if (summaryLinks) {
      summaryLinks.innerHTML = links.map((l) => '<a class="profile-link-chip" href="' + esc(l.href) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>').join('');
      summaryLinks.hidden = !links.length;
    }
    setText('#profileSellerLink', user.role === 'seller' ? 'Seller dashboard' : 'Start selling');

    // Details view
    setText('#detailName', user.name);
    setText('#detailEmail', user.email);
    setText('#detailUsername', '@' + username);
    setText('#detailSince', since);
    const detailBio = $('#detailBio');
    if (detailBio) {
      detailBio.textContent = user.bio || 'No bio added yet. Use Edit profile to add a few words about yourself.';
      detailBio.classList.toggle('is-empty', !user.bio);
    }
    const detailLinks = $('#detailLinks');
    if (detailLinks) {
      detailLinks.innerHTML = links.length
        ? links.map((l) => '<a class="profile-link-chip" href="' + esc(l.href) + '" target="_blank" rel="noopener">' + esc(l.label) + '</a>').join('')
        : '<span class="detail-empty">No links added yet.</span>';
    }

    // Orders
    const allOrders = readStore(ORDERS_KEY, {});
    const orders = allOrders && Array.isArray(allOrders[user.email]) ? allOrders[user.email] : [];
    setText('#orderCountBadge', String(orders.length));
    setText('#menuOrderCount', String(orders.length));
    const totalSpent = orders.filter((o) => o && o.status !== 'refunded').reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    setText('#statOrders', String(orders.length));
    setText('#statSpent', formatPKR(totalSpent));
    const ordersEl = $('#profileOrders');
    if (ordersEl) {
      ordersEl.innerHTML = orders.length
        ? orders.map(orderRow).join('')
        : '<div class="profile-empty"><span class="profile-empty-icon" aria-hidden="true">' + ICON.bag + '</span><div><strong>No orders yet</strong><p>When you place an order in the store, it will show here with its items and total.</p></div><a class="btn btn-ghost btn-small" href="index.html#shop">Browse shop</a></div>';
    }

    // Saved items
    const rawWish = readStore(WISHLIST_KEY, []);
    const savedIds = Array.isArray(rawWish) ? Array.from(new Set(rawWish.filter((id) => PRODUCT_BY_ID[id]))) : [];
    setText('#savedCountBadge', String(savedIds.length));
    setText('#menuSavedCount', String(savedIds.length));
    setText('#statSaved', String(savedIds.length));
    const savedEl = $('#profileSaved');
    if (savedEl) {
      savedEl.innerHTML = savedIds.length
        ? savedIds.map((id) => savedRow(PRODUCT_BY_ID[id])).join('')
        : '<div class="profile-empty"><span class="profile-empty-icon" aria-hidden="true">' + ICON.heart + '</span><div><strong>Nothing saved yet</strong><p>Tap the heart on any product in the store to keep it here for later.</p></div><a class="btn btn-ghost btn-small" href="index.html#shop">Browse products</a></div>';
    }

    renderPayments();
    renderSecurity();
    updateMenuSpy();
  }

  /* ---------- Header panels ---------- */
  function closeMobileNav() {
    const nav = $('#mobileNav');
    const toggle = $('#menuToggle');
    if (nav) nav.hidden = true;
    if (toggle) { toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Open menu'); }
  }

  function closeSearchPanel() {
    const panel = $('#searchPanel');
    const toggle = $('#searchToggle');
    if (panel) panel.hidden = true;
    if (toggle) { toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Search products'); }
  }

  /* ---------- Global events ---------- */
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const linkEl = target.closest('a[href]');
    if (linkEl && linkEl.target !== '_blank' && !linkEl.hasAttribute('download')) {
      const rawHref = linkEl.getAttribute('href') || '';
      if (/^(index|seller)\.html([?#]|$)/.test(rawHref)) {
        const payload = outgoingBridge();
        if (payload) linkEl.setAttribute('href', bridgeHref(rawHref, payload));
      }
    }

    if (target.closest('[data-edit-profile]')) { enterEditMode(); return; }

    if (target.closest('#profileEditCancel')) { exitEditMode(); return; }

    const pwToggle = target.closest('[data-toggle-password]');
    if (pwToggle) {
      const input = $('#' + pwToggle.dataset.togglePassword);
      if (input) {
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        pwToggle.textContent = show ? 'Hide' : 'Show';
        pwToggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      }
      return;
    }

    if (target.closest('[data-avatar-pick]')) {
      const input = $('#avatarInput');
      if (input) input.click();
      return;
    }
    if (target.closest('[data-avatar-remove]')) { removeAvatar(); return; }
    if (target.closest('[data-avatar-adjust]')) { adjustAvatar(); return; }
    if (target.closest('[data-avatar-cancel]')) { closeAvatarEditor(); return; }
    if (target.closest('#avatarSaveBtn')) { saveAvatarFromEditor(); return; }
    if (target.closest('[data-avatar-center]')) {
      if (!avatarEdit) return;
      avatarEdit.offsetX = 0;
      avatarEdit.offsetY = 0;
      setAvatarZoom(1);
      return;
    }
    const zoomBtn = target.closest('[data-avatar-zoom]');
    if (zoomBtn) {
      if (!avatarEdit) return;
      const dir = Number(zoomBtn.getAttribute('data-avatar-zoom')) || 0;
      setAvatarZoom(avatarEdit.zoom + dir * 0.15);
      return;
    }

    if (target.closest('[data-open-payment-form]')) { openPaymentForm(); return; }
    const defaultBtn = target.closest('[data-method-default]');
    if (defaultBtn) { setDefaultMethod(defaultBtn.getAttribute('data-method-default')); return; }
    const removeBtn = target.closest('[data-method-remove]');
    if (removeBtn) { removeMethod(removeBtn.getAttribute('data-method-remove')); return; }
    if (target.closest('#addPaymentToggle')) {
      const form = $('#paymentForm');
      if (form && form.hidden) openPaymentForm(); else closePaymentForm();
      return;
    }
    if (target.closest('#paymentFormCancel')) { closePaymentForm(); return; }

    if (target.closest('#changePasswordToggle')) {
      const form = $('#passwordForm');
      if (!form) return;
      const willOpen = form.hidden;
      clearFormErrors(form);
      form.hidden = !willOpen;
      const btn = $('#changePasswordToggle');
      if (btn) { btn.textContent = willOpen ? 'Close' : 'Change password'; btn.setAttribute('aria-expanded', String(willOpen)); }
      if (willOpen) window.setTimeout(() => { const field = $('#pwCurrent'); if (field && !form.hidden) field.focus({ preventScroll: true }); }, 60);
      return;
    }
    if (target.closest('#passwordFormCancel')) { closePasswordForm(); return; }
    if (target.closest('#pinFormCancel')) { closePinForm(true); return; }
    if (target.closest('[data-download-data]')) { downloadAccountData(); return; }
    if (target.closest('[data-delete-account]')) { deleteAccount(); return; }

    if (target.closest('[data-profile-signout]') || target.closest('[data-security-signout]')) {
      state.user = null;
      state.signedOut = true;
      writeStore(SESSION_KEY, null);
      writeStore(LAST_USER_KEY, null);
      renderProfileAccount();
      renderProfile();
      showMessage({
        tone: 'info',
        icon: ICON.user,
        title: 'You’re signed out',
        text: 'You have signed out safely. Sign in again to see your profile, orders and saved items.',
        actions: [
          { label: 'Sign in again', href: 'index.html?auth=signin', primary: true },
          { label: 'Stay on profile', primary: false }
        ]
      });
      return;
    }

    if (target.closest('#menuToggle')) {
      const nav = $('#mobileNav');
      if (!nav) return;
      const willOpen = nav.hidden;
      closeSearchPanel();
      nav.hidden = !willOpen;
      $('#menuToggle').setAttribute('aria-expanded', String(willOpen));
      $('#menuToggle').setAttribute('aria-label', willOpen ? 'Close menu' : 'Open menu');
      return;
    }

    if (target.closest('#searchToggle')) {
      const panel = $('#searchPanel');
      if (!panel) return;
      const willOpen = panel.hidden;
      closeMobileNav();
      panel.hidden = !willOpen;
      $('#searchToggle').setAttribute('aria-expanded', String(willOpen));
      $('#searchToggle').setAttribute('aria-label', willOpen ? 'Close search' : 'Search products');
      if (willOpen) window.setTimeout(() => { const input = $('#profileSearchInput'); if (input) input.focus(); }, 30);
      return;
    }

    if (!target.closest('#mobileNav') && !target.closest('#menuToggle')) closeMobileNav();
    if (!target.closest('#searchPanel') && !target.closest('#searchToggle')) closeSearchPanel();
  });

  // Edit form events
  if (editForm) {
    editForm.addEventListener('submit', handleProfileSave);
    $$('input, textarea', editForm).forEach((input) => {
      input.addEventListener('input', () => {
        input.removeAttribute('aria-invalid');
        const error = $('#' + input.id + 'Error');
        if (error) { error.textContent = ''; error.hidden = true; }
      });
    });
  }
  const editBio = $('#editBio');
  if (editBio) {
    editBio.addEventListener('input', () => { setText('#editBioCount', String(editBio.value.length)); });
  }

  // Profile photo picker
  const avatarInput = $('#avatarInput');
  if (avatarInput) {
    avatarInput.addEventListener('change', () => {
      const file = avatarInput.files && avatarInput.files[0];
      handleAvatarFile(file);
      avatarInput.value = '';
    });
  }

  // Profile photo editor controls
  if (avatarCanvas) {
    avatarCanvas.addEventListener('pointerdown', (event) => {
      if (!avatarEdit) return;
      avatarEdit.dragging = true;
      avatarEdit.lastX = event.clientX;
      avatarEdit.lastY = event.clientY;
      try { avatarCanvas.setPointerCapture(event.pointerId); } catch (err) { /* ignore */ }
      event.preventDefault();
    });
    avatarCanvas.addEventListener('pointermove', (event) => {
      if (!avatarEdit || !avatarEdit.dragging) return;
      const rect = avatarCanvas.getBoundingClientRect();
      const ratio = AVATAR_VIEW / Math.max(1, rect.width);
      avatarEdit.offsetX += (event.clientX - avatarEdit.lastX) * ratio;
      avatarEdit.offsetY += (event.clientY - avatarEdit.lastY) * ratio;
      avatarEdit.lastX = event.clientX;
      avatarEdit.lastY = event.clientY;
      renderAvatarPreview();
    });
    const endAvatarDrag = (event) => {
      if (!avatarEdit || !avatarEdit.dragging) return;
      avatarEdit.dragging = false;
      try { avatarCanvas.releasePointerCapture(event.pointerId); } catch (err) { /* ignore */ }
    };
    avatarCanvas.addEventListener('pointerup', endAvatarDrag);
    avatarCanvas.addEventListener('pointercancel', endAvatarDrag);
    avatarCanvas.addEventListener('keydown', (event) => {
      if (!avatarEdit) return;
      const step = event.shiftKey ? 20 : 8;
      if (event.key === 'ArrowLeft') avatarEdit.offsetX -= step;
      else if (event.key === 'ArrowRight') avatarEdit.offsetX += step;
      else if (event.key === 'ArrowUp') avatarEdit.offsetY -= step;
      else if (event.key === 'ArrowDown') avatarEdit.offsetY += step;
      else if (event.key === '+' || event.key === '=') { setAvatarZoom(avatarEdit.zoom + 0.1); event.preventDefault(); return; }
      else if (event.key === '-') { setAvatarZoom(avatarEdit.zoom - 0.1); event.preventDefault(); return; }
      else return;
      event.preventDefault();
      renderAvatarPreview();
    });
  }
  const avatarZoom = $('#avatarZoom');
  if (avatarZoom) {
    avatarZoom.addEventListener('input', () => {
      if (!avatarEdit) return;
      avatarEdit.zoom = Math.max(1, Math.min(3, Number(avatarZoom.value) || 1));
      renderAvatarPreview();
    });
  }
  if (avatarDialog) {
    avatarDialog.addEventListener('click', (event) => {
      if (event.target === avatarDialog) closeAvatarEditor();
    });
    avatarDialog.addEventListener('close', () => { avatarEdit = null; lockPage(); });
  }

  // Payment method form events
  const paymentForm = $('#paymentForm');
  if (paymentForm) {
    paymentForm.addEventListener('submit', handlePaymentSave);
    $$('input[name="pmType"]', paymentForm).forEach((input) => input.addEventListener('change', () => {
      syncPaymentType();
      clearFormErrors(paymentForm);
    }));
    paymentForm.addEventListener('input', (event) => {
      const t = event.target;
      if (!(t instanceof HTMLInputElement)) return;
      if (t.id === 'pmCardNumber') { const d = digitsOf(t.value).slice(0, 19); t.value = d.replace(/(.{4})/g, '$1 ').trim(); }
      else if (t.id === 'pmExpiry') { const d = digitsOf(t.value).slice(0, 4); t.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; }
      else if (t.id === 'pmCvc') t.value = digitsOf(t.value).slice(0, 4);
      else if (t.id === 'pmWallet') t.value = digitsOf(t.value).slice(0, 13);
      t.removeAttribute('aria-invalid');
      const err = $('#' + t.id + 'Error');
      if (err) { err.textContent = ''; err.hidden = true; }
    });
  }

  // Password form and two step PIN
  const passwordForm = $('#passwordForm');
  if (passwordForm) {
    passwordForm.addEventListener('submit', handlePasswordSave);
    $$('input', passwordForm).forEach((input) => {
      input.addEventListener('input', () => {
        input.removeAttribute('aria-invalid');
        const err = $('#' + input.id + 'Error');
        if (err) { err.textContent = ''; err.hidden = true; }
        if (input.id === 'pwNew') renderPwMeter();
      });
    });
  }
  const pinForm = $('#pinForm');
  if (pinForm) {
    pinForm.addEventListener('submit', handlePinSave);
    $$('input', pinForm).forEach((input) => {
      input.addEventListener('input', () => {
        input.value = digitsOf(input.value).slice(0, 6);
        input.removeAttribute('aria-invalid');
        const err = $('#' + input.id + 'Error');
        if (err) { err.textContent = ''; err.hidden = true; }
      });
    });
  }
  const twoStepToggle = $('#twoStepToggle');
  if (twoStepToggle) {
    twoStepToggle.addEventListener('change', () => {
      if (!state.user) return;
      if (twoStepToggle.checked) { openPinForm(); return; }
      patchAccount({ twoStep: false, pin: null });
      closePinForm(false);
      renderSecurity();
      toast('Two step verification off', 'Sign in will use your password only.', 'info');
    });
  }

  // Highlight the menu item for the section in view
  function updateMenuSpy() {
    const links = $$('[data-menu-link]');
    if (!links.length) return;
    const items = links.map((link) => ({ link: link, section: document.getElementById(link.dataset.menuLink) })).filter((item) => item.section);
    if (!items.length) return;
    const y = window.scrollY + 150;
    let current = items[0].section.id;
    items.forEach((item) => { if (item.section.offsetTop <= y) current = item.section.id; });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = items[items.length - 1].section.id;
    links.forEach((link) => link.classList.toggle('is-active', link.dataset.menuLink === current));
  }
  window.addEventListener('scroll', updateMenuSpy, { passive: true });
  window.addEventListener('resize', updateMenuSpy);

  // Profile search form opens the store with the query
  const profileSearchForm = $('#profileSearchForm');
  const profileSearchInput = $('#profileSearchInput');
  if (profileSearchForm && profileSearchInput) {
    profileSearchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const q = profileSearchInput.value.trim();
      if (!q) { profileSearchInput.focus(); return; }
      const payload = outgoingBridge();
      const target = 'index.html?q=' + encodeURIComponent(q) + '#shop';
      window.location.href = payload ? bridgeHref(target, payload) : target;
    });
  }

  // Header state and keyboard
  const header = $('.site-header');
  const onScroll = () => { if (header) header.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const panel = $('#searchPanel');
    const nav = $('#mobileNav');
    if (panel && !panel.hidden) { closeSearchPanel(); const t = $('#searchToggle'); if (t) t.focus(); }
    else if (nav && !nav.hidden) { closeMobileNav(); const t = $('#menuToggle'); if (t) t.focus(); }
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 960) { closeMobileNav(); closeSearchPanel(); } });

  // Keep the page fresh when the store changes data in another tab
  window.addEventListener('storage', (event) => {
    if (!event || [CART_KEY, WISHLIST_KEY, USERS_KEY, SESSION_KEY, LAST_USER_KEY, ORDERS_KEY, PRODUCTS_KEY].indexOf(event.key) < 0) return;
    state.user = null;
    restoreSession();
    syncBadges();
    renderProfileAccount();
    renderProfile();
  });

  /* ---------- Start ---------- */
  restoreSession();
  syncBadges();
  renderProfileAccount();
  renderProfile();
  onScroll();
  observeReveals(document);
})();
