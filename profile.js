/* Pak Digi Empire: account profile page logic */
(function () {
  'use strict';

  const CART_KEY = 'pde_cart_v1';
  const WISHLIST_KEY = 'pde_wishlist_v1';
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

  /* Catalog, loaded from the site server in boot(). */
  const PRODUCT_BY_ID = {};

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const formatPKR = (n) => {
    if (!window.PDECurrency) return 'Select country';
    if (!state.user) return 'Select country';
    const code = state.user.currency || (state.user.country ? window.PDECurrency.currencyFor(state.user.country) : '');
    return window.PDECurrency.format(n, code);
  };
  const readStore = (key, fallback) => { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (err) { return fallback; } };
  const writeStore = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* storage can be blocked */ } };
  const setText = (sel, value) => { const el = $(sel); if (el) el.textContent = value; };

  const api = window.PDEApi;
  function codeOfTitle(title) {
    return String(title || '').replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'DG';
  }
  function rebuildCatalog(cards) {
    Object.keys(PRODUCT_BY_ID).forEach((key) => { delete PRODUCT_BY_ID[key]; });
    (Array.isArray(cards) ? cards : []).forEach((item) => {
      if (!item || typeof item.id !== 'string') return;
      PRODUCT_BY_ID[item.id] = {
        id: item.id, code: item.code || codeOfTitle(item.title), title: item.title || 'Product',
        category: item.category || 'Templates', theme: item.theme || 'violet',
        price: Number(item.price) || 0, format: item.format || 'Digital download'
      };
    });
  }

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
    if (isNaN(d.getTime())) return 'Recently';
    const parts = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(d);
    const part = (type) => (parts.find((p) => p.type === type) || {}).value || '';
    return part('day') + ' ' + part('month') + ', ' + part('year');
  }
  function profileLinks(user) {
    const links = [];
    if (user.website) links.push({ label: 'Website', href: user.website });
    if (user.instagram) links.push({ label: 'Instagram', href: 'https://www.instagram.com/' + encodeURIComponent(user.instagram) });
    if (user.x) links.push({ label: 'X', href: 'https://x.com/' + encodeURIComponent(user.x) });
    return links;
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

  const state = { user: null, editing: false, signedOut: false, orders: [], authSetup: null, helpOrderId: null, supportInfo: null, supportMessages: [], profileTab: null };
  const SUPPORT_TOPIC_LABEL = { account: 'Account and sign in', orders: 'Orders and downloads', payments: 'Payments and refunds', products: 'Products and files', sellers: 'Seller studio', technical: 'Technical problem', other: 'Something else' };
  const SUPPORT_STATUS_LABEL = { open: 'Open', replied: 'Replied', closed: 'Closed' };

  function accountRecord() { return state.user || null; }

  function applyMe(user) {
    state.user = user ? Object.assign({}, user, {
      role: user.role === 'seller' ? 'seller' : 'buyer',
      paymentMethods: Array.isArray(user.paymentMethods) ? user.paymentMethods : [],
      payoutAccount: user.payoutAccount || null
    }) : null;
    if (state.user) state.signedOut = false;
  }

  async function loadOrders() {
    if (!state.user) { state.orders = []; return; }
    try {
      const data = await api.get('/api/orders');
      state.orders = Array.isArray(data.orders) ? data.orders : [];
    } catch (err) {
      state.orders = [];
    }
  }

  async function loadSupport() {
    try {
      const data = await api.get('/api/support/info');
      state.supportInfo = data.info || null;
    } catch (err) { state.supportInfo = state.supportInfo || null; }
    if (!state.user) { state.supportMessages = []; return; }
    try {
      const data = await api.get('/api/support/messages');
      state.supportMessages = Array.isArray(data.messages) ? data.messages : [];
    } catch (err) { state.supportMessages = []; }
  }

  async function refreshProfileData() {
    try {
      const me = await api.get('/api/me');
      applyMe(me.user || null);
    } catch (err) {
      applyMe(null);
    }
    await loadOrders();
    await loadSupport();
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
      const photo = typeof u.avatar === 'string' ? u.avatar : '';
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

  function fillCountryOptions() {
    const select = $('#editCountry');
    if (!select || !window.PDECurrency) return;
    if (select.options.length <= 1) {
      window.PDECurrency.countries.slice().sort((a, b) => (a === 'Other' ? 1 : b === 'Other' ? -1 : a.localeCompare(b, 'en'))).forEach((country) => {
        const opt = document.createElement('option');
        opt.value = country; opt.textContent = country; select.appendChild(opt);
      });
    }
  }

  function enterEditMode() {
    if (!state.user || !editForm || !detailsView) return;
    const u = state.user;
    clearEditErrors();
    fillCountryOptions();
    $('#editName').value = u.name || '';
    $('#editUsername').value = u.username || usernameFromEmail(u.email);
    $('#editBio').value = u.bio || '';
    $('#editBioCount').textContent = String((u.bio || '').length);
    if ($('#editCountry')) $('#editCountry').value = u.country || '';
    $('#editWebsite').value = u.website || '';
    $('#editInstagram').value = u.instagram || '';
    $('#editX').value = u.x || '';
    $('#editPhone').value = u.phone || '';
    $('#editCity').value = u.city || '';
    detailsView.hidden = true;
    editForm.hidden = false;
    state.editing = true;
    selectProfileTab('details', { updateHash: true });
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

  async function handleProfileSave(event) {
    event.preventDefault();
    if (!state.user || !editForm) return;
    clearEditErrors();
    const name = ($('#editName').value || '').trim().replace(/\s+/g, ' ');
    const username = ($('#editUsername').value || '').trim().toLowerCase().replace(/^@+/, '');
    const bio = ($('#editBio').value || '').trim();
    const country = $('#editCountry') ? $('#editCountry').value : '';
    let website = ($('#editWebsite').value || '').trim();
    const instagram = ($('#editInstagram').value || '').trim().replace(/^@+/, '');
    const x = ($('#editX').value || '').trim().replace(/^@+/, '');
    const phone = $('#editPhone') ? ($('#editPhone').value || '').trim() : '';
    const city = $('#editCity') ? ($('#editCity').value || '').trim() : '';
    let firstInvalid = null;
    if (name.length < 2) { setEditError('editName', 'editNameError', 'Enter your full name.'); firstInvalid = firstInvalid || $('#editName'); }
    if (!USERNAME_RE.test(username)) { setEditError('editUsername', 'editUsernameError', 'Use 3 to 20 letters, numbers, dots or underscores.'); firstInvalid = firstInvalid || $('#editUsername'); }
    if (bio.length > 180) { setEditError('editBio', 'editBioError', 'Keep your bio to 180 characters or less.'); firstInvalid = firstInvalid || $('#editBio'); }
    if (!country) { setEditError('editCountry', 'editCountryError', 'Choose your country.'); firstInvalid = firstInvalid || $('#editCountry'); }
    if (website && !/^https?:\/\//i.test(website)) website = 'https://' + website;
    if (website && !/^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(website)) { setEditError('editWebsite', 'editWebsiteError', 'Enter a full website link, like https://example.com.'); firstInvalid = firstInvalid || $('#editWebsite'); }
    if (instagram && !HANDLE_RE.test(instagram)) { setEditError('editInstagram', 'editInstagramError', 'Use letters, numbers, dots or underscores only.'); firstInvalid = firstInvalid || $('#editInstagram'); }
    if (x && !X_HANDLE_RE.test(x)) { setEditError('editX', 'editXError', 'Use up to 15 letters, numbers, dots or underscores.'); firstInvalid = firstInvalid || $('#editX'); }
    if (phone && !/^[0-9+()\s-]{7,24}$/.test(phone)) { setEditError('editPhone', 'editPhoneError', 'Use numbers only, like 0300 1234567.'); firstInvalid = firstInvalid || $('#editPhone'); }
    if (firstInvalid) { firstInvalid.focus(); return; }
    const submitBtn = editForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const data = await api.patch('/api/me', { name, username, bio, country, website, instagram, x, phone, city });
      applyMe(data.user);
      exitEditMode();
      renderProfileAccount();
      renderProfile();
      toast('Profile updated', 'Your changes are saved to your account.', 'success');
    } catch (err) {
      const map = { name: ['editName', 'editNameError'], username: ['editUsername', 'editUsernameError'], bio: ['editBio', 'editBioError'], country: ['editCountry', 'editCountryError'], website: ['editWebsite', 'editWebsiteError'], instagram: ['editInstagram', 'editInstagramError'], x: ['editX', 'editXError'], phone: ['editPhone', 'editPhoneError'], city: ['editCity', 'editCityError'] };
      let first = null;
      Object.keys(err.fields || {}).forEach((key) => {
        const pair = map[key];
        if (!pair) return;
        setEditError(pair[0], pair[1], err.fields[key]);
        if (!first) first = $('#' + pair[0]);
      });
      if (first) first.focus();
      else toast('Could not save profile', err.message || 'Try again.', 'info');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  /* ---------- Profile view ---------- */
  const CASE_REASON_LABEL = { not_as_described: 'Not as described', file_missing: 'File missing', file_broken: 'File will not open', wrong_item: 'Wrong item or quantity', not_delivered: 'File not delivered' };
  const CASE_STATUS_LABEL = { help: 'Help request', open: 'Case open', resolved: 'Resolved', refunded: 'Refunded', declined: 'Declined', closed: 'Closed' };
  function caseBlock(o, status) {
    const c = o.case;
    if (!c) {
      if (status === 'paid') return '<div class="order-help-row"><button class="btn btn-ghost btn-small" type="button" data-order-help="' + esc(o.id) + '">Get help with this order</button><span class="order-row-meta">Ask the seller first. You can open a case after 48 hours if the problem is not fixed.</span></div>';
      const oldEnough = status === 'pending' && o.createdAt && Date.now() >= new Date(o.createdAt).getTime() + 7 * 86400000;
      if (oldEnough) return '<div class="order-help-row"><button class="btn btn-ghost btn-small" type="button" data-order-help="' + esc(o.id) + '">Get help with this order</button><span class="order-row-meta">This order has waited more than 7 days. Ask the seller for help or open a case if the file does not arrive.</span></div>';
      return '';
    }
    const active = c.status === 'help' || c.status === 'open';
    const parts = [];
    parts.push('<div class="order-case-head"><strong>' + esc(CASE_STATUS_LABEL[c.status] || c.status) + '</strong><span class="order-badge' + (active ? ' is-open' : ' is-refunded') + '">' + esc(CASE_REASON_LABEL[c.reason] || c.reason) + '</span></div>');
    parts.push('<p>You wrote: ' + esc(c.details || '') + '</p>');
    if (c.sellerReply) parts.push('<p><b>Seller reply:</b> ' + esc(c.sellerReply) + '</p>');
    if (c.status === 'help') {
      const orderRowData = state.orders.find((x) => x.id === o.id);
      const pendingReady = orderRowData && orderRowData.status === 'pending' && Date.now() >= new Date(orderRowData.createdAt || 0).getTime() + 7 * 86400000;
      const canEscalate = Date.now() >= new Date(c.helpExpiresAt || 0).getTime() && (status === 'paid' || pendingReady);
      parts.push('<p>' + (canEscalate ? 'The 48 hour reply window has passed. You can open a case for review.' : 'The seller has 48 hours to reply or fix the problem. After that you can open a case.') + '</p>');
      parts.push('<div class="order-case-actions">' + (canEscalate ? '<button class="btn btn-primary btn-small" type="button" data-case-escalate="' + esc(c.id) + '">Open a case</button>' : '') + '<button class="btn btn-ghost btn-small" type="button" data-case-close="' + esc(c.id) + '">Close request</button></div>');
    } else if (c.status === 'open') {
      parts.push('<p>The shop is reviewing this case. Quote order #' + esc(o.id) + ' if you email more details.</p>');
      parts.push('<div class="order-case-actions"><button class="btn btn-ghost btn-small" type="button" data-case-close="' + esc(c.id) + '">Close case</button></div>');
    } else {
      if (c.resolutionNote) parts.push('<p><b>Result:</b> ' + esc(c.resolutionNote) + '</p>');
      const refunded = Number(o.refundAmount) || 0;
      if (c.status === 'refunded') {
        if (status === 'cancelled') parts.push('<p>This pending order was cancelled. Download links are closed.</p>');
        else if (status === 'paid' && refunded > 0) parts.push('<p>A partial refund of ' + formatPKR(refunded) + ' was issued. The rest of the order stays open and your download links still work.</p>');
        else parts.push('<p>This order was refunded' + (refunded ? ' for ' + formatPKR(refunded) : '') + '. Download links are closed.</p>');
      }
    }
    return '<div class="order-case ' + (active ? 'is-open' : 'is-final') + '">' + parts.join('') + '</div>';
  }
  function orderRow(o) {
    const items = Array.isArray(o.items) ? o.items : [];
    const status = o.status || 'pending';
    const statusLabel = status === 'paid' ? 'Paid' : status === 'pending' ? 'Payment pending' : status === 'cancelled' ? 'Cancelled' : 'Refunded';
    const badgeClass = status === 'paid' ? '' : ' is-refunded';
    const itemLinks = items.map((it) => {
      const title = esc(it.title || 'Item');
      if (it.id && PRODUCT_BY_ID[it.id]) return '<a class="order-item-link" href="index.html?product=' + encodeURIComponent(it.id) + '">' + title + '</a>';
      return '<span>' + title + '</span>';
    }).join(', ');
    const fileItems = status === 'paid' ? items.filter((it) => it && it.hasFile) : [];
    const downloads = fileItems.length
      ? '<div class="order-downloads"><p class="order-downloads-title">Your downloads</p>' +
        fileItems.map((it) => '<a class="order-dl" href="/api/orders/' + encodeURIComponent(o.id) + '/download/' + encodeURIComponent(it.id) + '" download>' + ICON.download + ' ' + esc(it.title || 'Download') + '</a>').join('') +
        '</div>'
      : '';
    const refunded = Number(o.refundAmount) || 0;
    const refundNote = status === 'paid' && refunded > 0 ? ' · Refunded ' + formatPKR(refunded) : '';
    return '<article class="order-row">' +
      '<div class="order-row-head">' +
        '<div class="order-row-main">' +
          '<div class="order-row-top"><strong>#' + esc(o.id) + '</strong><span class="order-badge' + badgeClass + '">' + statusLabel + '</span>' + (o.payment ? '<span class="order-pay">' + esc(o.payment) + '</span>' : '') + '</div>' +
          '<p class="order-row-meta">' + esc(o.date || '') + ' · ' + items.length + ' item' + (items.length === 1 ? '' : 's') + refundNote + '</p>' +
        '</div>' +
        '<b class="order-row-total">' + formatPKR(o.total) + '</b>' +
      '</div>' +
      (itemLinks ? '<p class="order-row-items">' + itemLinks + '</p>' : '') +
      downloads +
      caseBlock(o, status) +
    '</article>';
  }

  /* ---------- Order help and cases ---------- */
  const helpDialog = $('#helpDialog');
  const helpForm = $('#helpForm');
  function clearHelpErrors() {
    if (!helpForm) return;
    $$('.field-error', helpForm).forEach((el) => { el.textContent = ''; el.hidden = true; });
    $$('select, textarea', helpForm).forEach((el) => el.removeAttribute('aria-invalid'));
  }
  function openHelpDialog(orderId) {
    if (!helpDialog || !helpForm) return;
    state.helpOrderId = orderId;
    helpForm.reset();
    clearHelpErrors();
    const title = $('#helpTitle');
    if (title) title.textContent = 'Get help with order #' + orderId;
    if (!helpDialog.open) { helpDialog.showModal(); lockPage(); }
    window.setTimeout(() => { const reason = $('#helpReason'); if (reason && helpDialog.open) reason.focus({ preventScroll: true }); }, 60);
  }
  function closeHelpDialog() {
    if (helpDialog && helpDialog.open) helpDialog.close();
    state.helpOrderId = null;
  }
  async function handleHelpSubmit(event) {
    event.preventDefault();
    if (!helpForm || !state.helpOrderId) return;
    clearHelpErrors();
    const reasonEl = $('#helpReason');
    const detailsEl = $('#helpDetails');
    const reason = reasonEl ? reasonEl.value : '';
    const details = detailsEl ? detailsEl.value.trim() : '';
    if (!reason) {
      const err = $('#helpReasonError');
      if (err) { err.textContent = 'Choose a reason for your request.'; err.hidden = false; }
      if (reasonEl) reasonEl.focus();
      return;
    }
    if (details.length < 10) {
      const err = $('#helpDetailsError');
      if (err) { err.textContent = 'Describe the problem in at least 10 characters.'; err.hidden = false; }
      if (detailsEl) { detailsEl.setAttribute('aria-invalid', 'true'); detailsEl.focus(); }
      return;
    }
    const submitBtn = helpForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      await api.post('/api/orders/' + encodeURIComponent(state.helpOrderId) + '/help', { reason: reason, details: details });
      closeHelpDialog();
      await loadOrders();
      renderProfile();
      toast('Help request sent', 'The seller has 48 hours to reply or fix the problem. You can open a case after that if it is not fixed.', 'success');
    } catch (err) {
      const fields = err.fields || {};
      if (fields.details) { const e = $('#helpDetailsError'); if (e) { e.textContent = fields.details; e.hidden = false; } if (detailsEl) detailsEl.focus(); }
      else if (fields.reason) { const e = $('#helpReasonError'); if (e) { e.textContent = fields.reason; e.hidden = false; } }
      else toast('Could not send request', err.message || 'Try again.', 'info');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }
  function escalateCase(id) {
    showMessage({
      tone: 'info', icon: ICON.info, title: 'Open a case for review?',
      text: 'The seller had 48 hours to reply. The shop will review the order and decide if a refund applies. Refunds can be issued within 180 days of the order date.',
      actions: [
        {
          label: 'Open a case', primary: true, onClick: async () => {
            try {
              await api.post('/api/cases/' + encodeURIComponent(id) + '/escalate');
              await loadOrders();
              renderProfile();
              toast('Case opened', 'The shop will review this order and post the result here.', 'success');
            } catch (err) { toast('Could not open case', err.message || 'Try again.', 'info'); }
          }
        },
        { label: 'Keep waiting', primary: false }
      ]
    });
  }
  function closeCase(id) {
    showMessage({
      tone: 'info', icon: ICON.info, title: 'Close this request?',
      text: 'You can open a new help request later if the order is still within 30 days of the delivery date.',
      actions: [
        {
          label: 'Close request', primary: true, onClick: async () => {
            try {
              await api.post('/api/cases/' + encodeURIComponent(id) + '/close');
              await loadOrders();
              renderProfile();
              toast('Request closed', 'The seller and the shop can no longer act on this request.', 'info');
            } catch (err) { toast('Could not close request', err.message || 'Try again.', 'info'); }
          }
        },
        { label: 'Keep it open', primary: false }
      ]
    });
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
  const PAYOUT_METHOD_LABEL = { bank: 'Bank account', jazzcash: 'JazzCash account', easypaisa: 'EasyPaisa account', other: 'Other account' };
  function isWalletPayout(method) {
    return method === 'jazzcash' || method === 'easypaisa';
  }
  function renderPayoutAccount() {
    const list = $('#payoutAccountList');
    if (!list) return;
    const u = accountRecord();
    const payout = u && u.payoutAccount ? u.payoutAccount : null;
    const btn = $('#addPayoutToggle');
    if (payout && payout.method) {
      if (btn) btn.textContent = 'Edit receiving account';
      const wallet = isWalletPayout(payout.method);
      list.innerHTML = '<article class="payout-account-card">' +
        '<div class="payout-account-top"><span class="payout-brand">' + esc(PAYOUT_METHOD_LABEL[payout.method] || 'Receiving account') + '</span><span class="payout-ready">Ready for payouts</span></div>' +
        (wallet
          ? '<strong class="payout-account-title">' + esc(payout.account || '') + '</strong>'
          : '<strong class="payout-account-title">' + esc(payout.title || '') + '</strong>' +
            '<div class="payout-account-meta">' +
              (payout.bank ? '<span><b>Bank or wallet</b>' + esc(payout.bank) + '</span>' : '') +
              '<span><b>Account number</b>' + esc(payout.account || '') + '</span>' +
              (payout.extra ? '<span><b>Extra details</b>' + esc(payout.extra) + '</span>' : '') +
            '</div>') +
      '</article>';
      return;
    }
    if (btn) btn.textContent = 'Add receiving account';
    list.innerHTML = '<div class="profile-empty"><span class="profile-empty-icon" aria-hidden="true">' + ICON.card + '</span><div><strong>No receiving account saved</strong><p>Add a bank, JazzCash, EasyPaisa or other account where you want to receive your seller earnings.</p></div><button class="btn btn-ghost btn-small" type="button" data-open-payout-form>Add receiving account</button></div>';
  }
  function syncPayoutType() {
    const form = $('#payoutForm');
    if (!form) return;
    const method = ($('#payoutMethod') && $('#payoutMethod').value) || 'bank';
    const wallet = isWalletPayout(method);
    const show = (sel, visible) => { const el = $(sel); if (el) el.hidden = !visible; };
    show('#payoutPhoneField', wallet);
    show('#payoutBankRow', !wallet);
    show('#payoutAccountField', !wallet);
    show('#payoutExtraField', !wallet);
    const label = $('#payoutPhoneLabel');
    if (label) label.textContent = (method === 'jazzcash' ? 'JazzCash' : method === 'easypaisa' ? 'EasyPaisa' : 'Wallet') + ' phone number';
    const phone = $('#payoutPhone');
    if (phone) phone.placeholder = '03XX XXXXXXX';
    if (wallet) {
      ['payoutTitle', 'payoutBank', 'payoutAccountNumber', 'payoutExtra'].forEach((id) => {
        const input = $('#' + id);
        const err = $('#' + id + 'Error');
        if (input) { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
        if (err) { err.textContent = ''; err.hidden = true; }
      });
    } else {
      const p = $('#payoutPhone');
      const pe = $('#payoutPhoneError');
      if (p) { p.removeAttribute('aria-invalid'); p.removeAttribute('aria-describedby'); }
      if (pe) { pe.textContent = ''; pe.hidden = true; }
    }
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
      : '<div class="profile-empty"><span class="profile-empty-icon" aria-hidden="true">' + ICON.card + '</span><div><strong>No checkout methods saved</strong><p>Add a card or mobile wallet here to pay faster when you buy a product.</p></div><button class="btn btn-ghost btn-small" type="button" data-open-payment-form>Add method</button></div>';
  }
  function openPayoutForm() {
    const form = $('#payoutForm');
    if (!form) return;
    const u = accountRecord();
    const payout = u && u.payoutAccount ? u.payoutAccount : null;
    form.hidden = false;
    if (payout && payout.method) {
      if ($('#payoutMethod')) $('#payoutMethod').value = payout.method;
      if ($('#payoutTitle')) $('#payoutTitle').value = payout.title || '';
      if ($('#payoutBank')) $('#payoutBank').value = payout.bank || '';
      if ($('#payoutAccountNumber')) $('#payoutAccountNumber').value = payout.account || '';
      if ($('#payoutExtra')) $('#payoutExtra').value = payout.extra || '';
      if ($('#payoutPhone')) $('#payoutPhone').value = isWalletPayout(payout.method) ? (payout.account || '') : '';
    } else {
      form.reset();
    }
    syncPayoutType();
    const method = ($('#payoutMethod') && $('#payoutMethod').value) || 'bank';
    const btn = $('#addPayoutToggle');
    if (btn) btn.textContent = 'Close form';
    window.setTimeout(() => {
      const field = isWalletPayout(method) ? $('#payoutPhone') : $('#payoutTitle');
      if (field && !form.hidden) field.focus({ preventScroll: true });
    }, 60);
    if (form.scrollIntoView) form.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'nearest' });
  }
  function closePayoutForm() {
    const form = $('#payoutForm');
    if (form) { form.hidden = true; form.reset(); clearFormErrors(form); }
    syncPayoutType();
    const u = accountRecord();
    const btn = $('#addPayoutToggle');
    if (btn) btn.textContent = u && u.payoutAccount && u.payoutAccount.method ? 'Edit receiving account' : 'Add receiving account';
  }
  async function handlePayoutSave(event) {
    event.preventDefault();
    const form = $('#payoutForm');
    if (!form || !state.user) return;
    clearFormErrors(form);
    const method = $('#payoutMethod').value || '';
    const wallet = isWalletPayout(method);
    let title = '';
    let bank = '';
    let account = '';
    let extra = '';
    let first = null;
    if (!method) first = first || failField('payoutMethod', 'payoutMethodError', 'Choose an account type.');
    if (wallet) {
      const digits = digitsOf($('#payoutPhone') ? $('#payoutPhone').value : '');
      if (digits.length < 10 || digits.length > 13) first = first || failField('payoutPhone', 'payoutPhoneError', 'Enter a valid phone number, like 0300 1234567.');
      bank = method === 'jazzcash' ? 'JazzCash' : 'EasyPaisa';
      account = digits;
    } else {
      title = ($('#payoutTitle').value || '').trim();
      bank = ($('#payoutBank').value || '').trim();
      account = ($('#payoutAccountNumber').value || '').trim();
      extra = ($('#payoutExtra').value || '').trim();
      if (title.length < 2) first = first || failField('payoutTitle', 'payoutTitleError', 'Enter the account holder name.');
      if (method === 'bank' && bank.length < 2) first = first || failField('payoutBank', 'payoutBankError', 'Enter the bank name for a bank account.');
      if (account.length < 4) first = first || failField('payoutAccountNumber', 'payoutAccountNumberError', 'Enter a valid account number or IBAN.');
    }
    if (first) { first.focus(); return; }
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const data = await api.post('/api/me/payout-account', { method: method, title: title, bank: bank, account: account, extra: extra });
      if (data && data.user) applyMe(data.user);
      else if (state.user) state.user.payoutAccount = (data && data.payoutAccount) || null;
      closePayoutForm();
      renderProfile();
      toast('Receiving account saved', 'Your seller earnings will be sent to this account.', 'success');
    } catch (err) {
      const map = { method: ['payoutMethod', 'payoutMethodError'], title: ['payoutTitle', 'payoutTitleError'], bank: ['payoutBank', 'payoutBankError'], account: wallet ? ['payoutPhone', 'payoutPhoneError'] : ['payoutAccountNumber', 'payoutAccountNumberError'], extra: ['payoutExtra', 'payoutExtraError'] };
      let shown = null;
      Object.keys((err && err.fields) || {}).forEach((key) => {
        const pair = map[key];
        if (!pair) return;
        failField(pair[0], pair[1], err.fields[key]);
        if (!shown) shown = $('#' + pair[0]);
      });
      if (shown) shown.focus();
      else toast('Could not save receiving account', (err && err.message) || 'Try again.', 'info');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  function renderSecurity() {
    const u = accountRecord();
    if (!u) return;
    const pwInfo = $('#securityPasswordChanged');
    if (pwInfo) pwInfo.textContent = u.passwordChanged ? 'Last updated on ' + dateLabel(u.passwordChanged) : 'Update it any time to keep your account safe.';
    const last = $('#securityLastLogin');
    if (last) last.textContent = u.lastLogin ? dateLabel(u.lastLogin) : (u.joined ? dateLabel(u.joined) : 'This session');
    const toggle = $('#twoStepToggle');
    if (toggle) toggle.checked = !!(u.twoStep && u.hasAuthenticator);
    const badge = $('#securityStatusBadge');
    if (badge) badge.textContent = u.twoStep && u.hasAuthenticator ? 'Two step on' : 'Protected';
  }

  function renderSupport() {
    const info = state.supportInfo || {};
    const email = info.email || 'hello@pakdigiempire.pk';
    const emailLink = $('#supportEmailLink');
    if (emailLink) { emailLink.textContent = email; emailLink.href = 'mailto:' + email; }
    const phoneCard = $('#supportPhoneCard');
    if (phoneCard) {
      const phone = String(info.phone || '').trim();
      setText('#supportPhoneText', phone);
      phoneCard.hidden = !phone;
    }
    const hoursCard = $('#supportHoursCard');
    if (hoursCard) {
      const hours = String(info.hours || '').trim();
      setText('#supportHoursText', hours);
      hoursCard.hidden = !hours;
    }
    setText('#supportNoteText', String(info.note || '').trim() || 'We aim to reply within two business days.');
    const messages = Array.isArray(state.supportMessages) ? state.supportMessages : [];
    setText('#menuSupportCount', String(messages.length));
    const host = $('#supportMessages');
    if (!host) return;
    if (!messages.length) {
      host.innerHTML = '<div class="profile-empty"><span class="profile-empty-icon" aria-hidden="true">' + ICON.info + '</span><div><strong>No support messages yet</strong><p>Use the form above to contact the support team. Replies show here.</p></div></div>';
      return;
    }
    host.innerHTML = messages.map((m) => {
      const status = m.status || 'open';
      const cls = status === 'replied' ? 'is-replied' : status === 'closed' ? 'is-closed' : 'is-open';
      return '<article class="support-message">' +
        '<div class="support-message-top"><strong>' + esc(m.subject || 'Support message') + '</strong><span class="support-status ' + cls + '">' + esc(SUPPORT_STATUS_LABEL[status] || status) + '</span></div>' +
        '<p class="support-message-meta">' + esc(SUPPORT_TOPIC_LABEL[m.topic] || 'Support') + ' · ' + esc(dateLabel(m.createdAt)) + '</p>' +
        '<p class="support-message-body">' + esc(m.message || '') + '</p>' +
        (m.reply ? '<div class="support-reply"><b>Reply from Pak Digi Empire</b>' + esc(m.reply) + '</div>' : '') +
      '</article>';
    }).join('');
  }
  function clearSupportErrors() {
    const form = $('#supportForm');
    if (!form) return;
    $$('.field-error', form).forEach((el) => { el.textContent = ''; el.hidden = true; });
    $$('select, input, textarea', form).forEach((el) => el.removeAttribute('aria-invalid'));
  }
  async function handleSupportSubmit(event) {
    event.preventDefault();
    const form = $('#supportForm');
    if (!form || !state.user) return;
    clearSupportErrors();
    const topicEl = $('#supportTopic');
    const subjectEl = $('#supportSubject');
    const messageEl = $('#supportMessage');
    const topic = topicEl ? topicEl.value : '';
    const subject = subjectEl ? subjectEl.value.trim() : '';
    const message = messageEl ? messageEl.value.trim() : '';
    let first = null;
    if (!topic) { failField('supportTopic', 'supportTopicError', 'Choose a support topic.'); first = first || topicEl; }
    if (subject.length < 3) { failField('supportSubject', 'supportSubjectError', 'Write a short subject with at least 3 characters.'); first = first || subjectEl; }
    if (message.length < 10) { failField('supportMessage', 'supportMessageError', 'Write a message with at least 10 characters.'); first = first || messageEl; }
    if (first) { first.focus(); return; }
    const btn = form.querySelector('button[type="submit"]');
    if (btn) btn.disabled = true;
    try {
      await api.post('/api/support/messages', { topic: topic, subject: subject, message: message });
      form.reset();
      await loadSupport();
      renderSupport();
      toast('Message sent', 'The support team will reply here. Check this section again later.', 'success');
    } catch (err) {
      const fields = err.fields || {};
      if (fields.topic) { failField('supportTopic', 'supportTopicError', fields.topic); }
      else if (fields.subject) { failField('supportSubject', 'supportSubjectError', fields.subject); }
      else if (fields.message) { failField('supportMessage', 'supportMessageError', fields.message); }
      else toast('Could not send message', err.message || 'Try again.', 'info');
    } finally {
      if (btn) btn.disabled = false;
    }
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
  async function handlePaymentSave(event) {
    event.preventDefault();
    const form = $('#paymentForm');
    if (!form || !state.user) return;
    clearFormErrors(form);
    const inputs = $$('input[name="pmType"]', form);
    const checked = inputs.find((i) => i.checked);
    const type = checked ? checked.value : 'card';
    let firstInvalid = null;
    let payload = null;
    let label = '';
    if (type === 'card') {
      const holder = ($('#pmCardName').value || '').trim();
      const digits = digitsOf($('#pmCardNumber').value);
      const expiry = ($('#pmExpiry').value || '').trim();
      const cvc = digitsOf($('#pmCvc').value);
      if (holder.length < 2) firstInvalid = firstInvalid || failField('pmCardName', 'pmCardNameError', 'Enter the name on the card.');
      if (digits.length < 13 || digits.length > 19 || !luhnValid(digits)) firstInvalid = firstInvalid || failField('pmCardNumber', 'pmCardNumberError', 'Enter a valid card number.');
      if (!expiryIsFuture(expiry)) firstInvalid = firstInvalid || failField('pmExpiry', 'pmExpiryError', 'Use MM/YY with a date in the future.');
      if (!/^\d{3,4}$/.test(cvc)) firstInvalid = firstInvalid || failField('pmCvc', 'pmCvcError', 'Enter 3 or 4 digits.');
      payload = { type: 'card', holder, number: digits, expiry, cvc };
      label = cardBrandOf(digits) + ' ending ' + digits.slice(-4);
    } else {
      const digits = digitsOf($('#pmWallet').value);
      if (digits.length < 10 || digits.length > 13) firstInvalid = firstInvalid || failField('pmWallet', 'pmWalletError', 'Enter a valid mobile number, like 0300 1234567.');
      payload = { type, wallet: digits };
      label = METHOD_NAMES[type] + ' ending ' + digits.slice(-4);
    }
    if (firstInvalid) { firstInvalid.focus(); return; }
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const data = await api.post('/api/me/payment-methods', payload);
      applyMe(data.user);
      closePaymentForm();
      renderProfile();
      toast('Payment method saved', label + ' is ready for checkout.', 'success');
    } catch (err) {
      const map = { holder: ['pmCardName', 'pmCardNameError'], number: ['pmCardNumber', 'pmCardNumberError'], expiry: ['pmExpiry', 'pmExpiryError'], cvc: ['pmCvc', 'pmCvcError'], wallet: ['pmWallet', 'pmWalletError'] };
      let first = null;
      Object.keys(err.fields || {}).forEach((key) => {
        const pair = map[key];
        if (!pair) return;
        failField(pair[0], pair[1], err.fields[key]);
        if (!first) first = $('#' + pair[0]);
      });
      if (first) first.focus();
      else toast('Could not save method', err.message || 'Try again.', 'info');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }
  async function setDefaultMethod(id) {
    try {
      const data = await api.post('/api/me/payment-methods/' + encodeURIComponent(id) + '/default');
      applyMe(data.user);
      renderProfile();
      toast('Default updated', 'This method will be selected first at checkout.', 'success');
    } catch (err) {
      toast('Could not update default', err.message || 'Try again.', 'info');
    }
  }
  async function removeMethod(id) {
    const u = accountRecord();
    if (!u) return;
    const current = Array.isArray(u.paymentMethods) ? u.paymentMethods : [];
    const removed = current.find((pm) => pm.id === id);
    if (!removed) return;
    try {
      const data = await api.del('/api/me/payment-methods/' + encodeURIComponent(id));
      applyMe(data.user);
      renderProfile();
      toast('Payment method removed', methodLabel(removed) + ' was removed from your account.', 'info');
    } catch (err) {
      toast('Could not remove method', err.message || 'Try again.', 'info');
    }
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
    const current = $('#pwCurrent').value || '';
    const next = $('#pwNew').value || '';
    const confirm = $('#pwConfirm').value || '';
    let firstInvalid = null;
    if (!current) firstInvalid = firstInvalid || failField('pwCurrent', 'pwCurrentError', 'Enter your current password.');
    if (next.length < 8 || !/[A-Za-z]/.test(next) || !/\d/.test(next)) firstInvalid = firstInvalid || failField('pwNew', 'pwNewError', 'Use 8 or more characters with a letter and a number.');
    else if (next === current) firstInvalid = firstInvalid || failField('pwNew', 'pwNewError', 'Choose a password that differs from the current one.');
    if (!confirm) firstInvalid = firstInvalid || failField('pwConfirm', 'pwConfirmError', 'Enter your new password again.');
    else if (confirm !== next) firstInvalid = firstInvalid || failField('pwConfirm', 'pwConfirmError', 'The passwords do not match.');
    if (firstInvalid) { firstInvalid.focus(); return; }
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const data = await api.post('/api/me/password', { current, next, confirm });
      if (data.user) applyMe(data.user);
      closePasswordForm();
      renderProfile();
      toast('Password updated', 'Use your new password the next time you sign in. Other devices were signed out.', 'success');
    } catch (err) {
      const map = { current: ['pwCurrent', 'pwCurrentError'], next: ['pwNew', 'pwNewError'], confirm: ['pwConfirm', 'pwConfirmError'] };
      let first = null;
      Object.keys(err.fields || {}).forEach((key) => {
        const pair = map[key];
        if (!pair) return;
        failField(pair[0], pair[1], err.fields[key]);
        if (!first) first = $('#' + pair[0]);
      });
      if (first) first.focus();
      else toast('Could not update password', err.message || 'Try again.', 'info');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  function closeTwoStepForms() {
    const setup = $('#twoStepSetup');
    const backup = $('#twoStepBackup');
    const disableForm = $('#twoStepDisableForm');
    const enableForm = $('#twoStepEnableForm');
    if (setup) setup.hidden = true;
    if (backup) backup.hidden = true;
    if (disableForm) { disableForm.hidden = true; disableForm.reset(); clearFormErrors(disableForm); }
    if (enableForm) { enableForm.reset(); clearFormErrors(enableForm); }
    state.authSetup = null;
    const toggle = $('#twoStepToggle');
    const u = accountRecord();
    if (toggle) toggle.checked = !!(u && u.twoStep && u.hasAuthenticator);
  }
  async function startTwoStepSetup() {
    try {
      const data = await api.post('/api/me/2fa/setup');
      state.authSetup = data;
      setText('#twoStepSecret', data.secret || '');
      const link = $('#twoStepLink');
      if (link) link.href = data.otpauth || '#';
      const setup = $('#twoStepSetup');
      if (setup) setup.hidden = false;
      const enableForm = $('#twoStepEnableForm');
      if (enableForm) enableForm.hidden = false;
      const backup = $('#twoStepBackup');
      if (backup) backup.hidden = true;
      const disableForm = $('#twoStepDisableForm');
      if (disableForm) disableForm.hidden = true;
      window.setTimeout(() => { const code = $('#twoStepCode'); if (code && setup && !setup.hidden) code.focus({ preventScroll: true }); }, 60);
      if (setup && setup.scrollIntoView) setup.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'nearest' });
    } catch (err) {
      const toggle = $('#twoStepToggle');
      if (toggle) toggle.checked = false;
      toast('Could not start two step', err.message || 'Try again.', 'info');
    }
  }
  function showBackupCodes(codes) {
    const list = $('#twoStepBackupList');
    if (list) list.innerHTML = (Array.isArray(codes) ? codes : []).map((c) => '<li>' + esc(c) + '</li>').join('');
    const setup = $('#twoStepSetup');
    if (setup) setup.hidden = true;
    const backup = $('#twoStepBackup');
    if (backup) backup.hidden = false;
    if (backup && backup.scrollIntoView) backup.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'nearest' });
  }
  async function handleTwoStepEnable(event) {
    event.preventDefault();
    const form = $('#twoStepEnableForm');
    if (!form || !state.user) return;
    clearFormErrors(form);
    const code = digitsOf($('#twoStepCode').value);
    if (!/^\d{6}$/.test(code)) { failField('twoStepCode', 'twoStepCodeError', 'Enter the 6 digit code from your app.'); $('#twoStepCode').focus(); return; }
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const data = await api.post('/api/me/2fa/enable', { code });
      if (data.user) applyMe(data.user);
      state.authSetup = null;
      renderSecurity();
      showBackupCodes(data.backupCodes || []);
      toast('Two step verification on', 'Sign in will now ask for a code from your authenticator app.', 'success');
    } catch (err) {
      if (err.fields && err.fields.code) failField('twoStepCode', 'twoStepCodeError', err.fields.code);
      else failField('twoStepCode', 'twoStepCodeError', err.message || 'That code is not correct.');
      const codeEl = $('#twoStepCode');
      if (codeEl) { codeEl.focus(); codeEl.select(); }
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }
  async function handleTwoStepDisable(event) {
    event.preventDefault();
    const form = $('#twoStepDisableForm');
    if (!form || !state.user) return;
    clearFormErrors(form);
    const password = $('#disablePassword').value || '';
    const code = ($('#disableCode').value || '').trim();
    let firstInvalid = null;
    if (!password) firstInvalid = firstInvalid || failField('disablePassword', 'disablePasswordError', 'Enter your password.');
    if (!code) firstInvalid = firstInvalid || failField('disableCode', 'disableCodeError', 'Enter a code from your app or a backup code.');
    if (firstInvalid) { firstInvalid.focus(); return; }
    const submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    try {
      const data = await api.post('/api/me/2fa/disable', { password, code });
      if (data.user) applyMe(data.user);
      closeTwoStepForms();
      renderProfile();
      toast('Two step verification off', 'Sign in will use your password only.', 'info');
    } catch (err) {
      const f = err.fields || {};
      if (f.password) failField('disablePassword', 'disablePasswordError', f.password);
      if (f.code) failField('disableCode', 'disableCodeError', f.code);
      const first = f.password ? $('#disablePassword') : f.code ? $('#disableCode') : null;
      if (first) first.focus();
      else failField('disablePassword', 'disablePasswordError', err.message || 'Could not turn off two step.');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  async function removeAvatar() {
    const u = accountRecord();
    if (!u || !u.avatar) return;
    try {
      const data = await api.del('/api/me/avatar');
      applyMe(data.user);
      renderProfile();
      toast('Profile photo removed', 'Your initials now show in place of the photo.', 'info');
    } catch (err) {
      toast('Could not remove photo', err.message || 'Try again.', 'info');
    }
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
  async function saveAvatarFromEditor() {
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
    try {
      const data = await api.post('/api/me/avatar', { avatar: dataUrl });
      applyMe(data.user);
      closeAvatarEditor();
      renderProfile();
      toast('Profile photo updated', 'Your new photo now shows on your profile and in the header.', 'success');
    } catch (err) {
      toast('Could not save photo', err.message || 'Try another image file.', 'info');
    }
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
    if (!state.user) return;
    try {
      const a = document.createElement('a');
      a.href = '/api/me/export';
      a.download = 'pak-digi-empire-account.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      toast('Data ready', 'Your account file is downloading as JSON.', 'success');
    } catch (err) {
      toast('Could not download', 'Your browser blocked the file download. Try again.', 'info');
    }
  }

  function deleteAccount() {
    if (!state.user) return;
    showMessage({
      tone: 'info',
      icon: ICON.trash,
      title: 'Delete your account?',
      text: 'This removes your profile, photo, saved payment methods, listings and order history from the site. This cannot be undone.',
      actions: [
        {
          label: 'Delete account', primary: true, onClick: async () => {
            try {
              await api.del('/api/me');
              applyMe(null);
              state.orders = [];
              renderProfileAccount();
              renderProfile();
              toast('Account deleted', 'Your account was removed from the site.', 'success');
            } catch (err) {
              toast('Could not delete account', err.message || 'Try again.', 'info');
            }
          }
        },
        { label: 'Keep my account', primary: false }
      ]
    });
  }

  async function signOut(allDevices) {
    try {
      if (allDevices) await api.post('/api/auth/logout-all');
      else await api.post('/api/auth/logout');
    } catch (err) { /* clear the page even if the request fails */ }
    applyMe(null);
    state.orders = [];
    state.signedOut = true;
    renderProfileAccount();
    renderProfile();
    showMessage({
      tone: 'info',
      icon: ICON.user,
      title: 'You’re signed out',
      text: allDevices ? 'You have signed out on all devices.' : 'You have signed out safely. Sign in again to see your profile, orders and saved items.',
      actions: [
        { label: 'Sign in again', href: 'index.html?auth=signin', primary: true },
        { label: 'Stay on profile', primary: false }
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

  const PROFILE_TABS = ['details', 'orders', 'payments', 'security', 'support', 'saved'];
  function tabFromHash() {
    const id = String(window.location.hash || '').replace(/^#/, '');
    return PROFILE_TABS.indexOf(id) >= 0 ? id : null;
  }
  function applyProfileTab(tab) {
    const active = PROFILE_TABS.indexOf(tab) >= 0 ? tab : 'details';
    state.profileTab = active;
    $$('[data-profile-tab]').forEach((btn) => {
      const on = btn.getAttribute('data-profile-tab') === active;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
      btn.tabIndex = on ? 0 : -1;
    });
    PROFILE_TABS.forEach((id) => {
      const panel = document.getElementById(id);
      if (panel) panel.hidden = id !== active;
    });
    const stats = $('#profileStats');
    if (stats) stats.hidden = active !== 'details';
  }
  function selectProfileTab(tab, options) {
    const active = PROFILE_TABS.indexOf(tab) >= 0 ? tab : 'details';
    applyProfileTab(active);
    if (options && options.updateHash) {
      try { window.history.replaceState(null, '', '#' + active); } catch (err) { /* ignore */ }
    }
    if (options && options.focusTab) {
      const btn = $('[data-profile-tab="' + active + '"]');
      if (btn) btn.focus();
    }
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
    const user = state.user;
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
    setText('#detailCountry', user.country ? (user.currency ? user.country + ' (' + user.currency + ')' : user.country) : 'Not set');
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
    const orders = Array.isArray(state.orders) ? state.orders : [];
    setText('#orderCountBadge', String(orders.length));
    setText('#menuOrderCount', String(orders.length));
    const totalSpent = orders.filter((o) => o && o.status === 'paid').reduce((sum, o) => sum + (Number(o.total) || 0), 0);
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

    renderPayoutAccount();
    renderPayments();
    renderSecurity();
    renderSupport();
    const hashTab = tabFromHash();
    if (hashTab) state.profileTab = hashTab;
    applyProfileTab(state.profileTab || 'details');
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

    const profileTabBtn = target.closest('[data-profile-tab]');
    if (profileTabBtn) { selectProfileTab(profileTabBtn.getAttribute('data-profile-tab'), { updateHash: true }); return; }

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

    const helpBtn = target.closest('[data-order-help]');
    if (helpBtn) { openHelpDialog(helpBtn.getAttribute('data-order-help')); return; }
    if (target.closest('[data-help-close]')) { closeHelpDialog(); return; }
    const escalateBtn = target.closest('[data-case-escalate]');
    if (escalateBtn) { escalateCase(escalateBtn.getAttribute('data-case-escalate')); return; }
    const closeCaseBtn = target.closest('[data-case-close]');
    if (closeCaseBtn) { closeCase(closeCaseBtn.getAttribute('data-case-close')); return; }

    if (target.closest('[data-open-payout-form]')) { openPayoutForm(); return; }
    if (target.closest('#addPayoutToggle')) {
      const payoutForm = $('#payoutForm');
      if (payoutForm && payoutForm.hidden) openPayoutForm(); else closePayoutForm();
      return;
    }
    if (target.closest('#payoutFormCancel')) { closePayoutForm(); return; }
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
    if (target.closest('[data-download-data]')) { downloadAccountData(); return; }
    if (target.closest('[data-delete-account]')) { deleteAccount(); return; }

    if (target.closest('[data-profile-signout]')) { signOut(false); return; }
    if (target.closest('[data-security-signout]')) { signOut(true); return; }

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

  // Support form events
  const supportForm = $('#supportForm');
  if (supportForm) {
    supportForm.addEventListener('submit', handleSupportSubmit);
    $$('select, input, textarea', supportForm).forEach((el) => el.addEventListener('input', () => {
      el.removeAttribute('aria-invalid');
      const err = $('#' + el.id + 'Error');
      if (err) { err.textContent = ''; err.hidden = true; }
    }));
  }

  // Order help dialog events
  if (helpForm) helpForm.addEventListener('submit', handleHelpSubmit);
  if (helpDialog) {
    helpDialog.addEventListener('click', (event) => { if (event.target === helpDialog) closeHelpDialog(); });
    helpDialog.addEventListener('close', () => { state.helpOrderId = null; lockPage(); });
  }

  // Receiving account form events
  const payoutForm = $('#payoutForm');
  if (payoutForm) {
    payoutForm.addEventListener('submit', handlePayoutSave);
    const payoutMethod = $('#payoutMethod');
    if (payoutMethod) payoutMethod.addEventListener('change', () => { syncPayoutType(); });
    const payoutPhone = $('#payoutPhone');
    if (payoutPhone) payoutPhone.addEventListener('input', () => { payoutPhone.value = digitsOf(payoutPhone.value).slice(0, 13); });
    $$('input, select', payoutForm).forEach((el) => el.addEventListener('input', () => {
      el.removeAttribute('aria-invalid');
      const err = $('#' + el.id + 'Error');
      if (err) { err.textContent = ''; err.hidden = true; }
    }));
    syncPayoutType();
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
  const twoStepToggle = $('#twoStepToggle');
  if (twoStepToggle) {
    twoStepToggle.addEventListener('change', () => {
      if (!state.user) { twoStepToggle.checked = false; return; }
      const enabled = !!(state.user.twoStep && state.user.hasAuthenticator);
      if (twoStepToggle.checked && !enabled) { twoStepToggle.checked = false; startTwoStepSetup(); return; }
      if (!twoStepToggle.checked && enabled) {
        twoStepToggle.checked = true;
        const form = $('#twoStepDisableForm');
        if (form) {
          form.hidden = false;
          clearFormErrors(form);
          window.setTimeout(() => { const p = $('#disablePassword'); if (p && !form.hidden) p.focus({ preventScroll: true }); }, 60);
        }
      }
    });
  }
  const twoStepEnableForm = $('#twoStepEnableForm');
  if (twoStepEnableForm) {
    twoStepEnableForm.addEventListener('submit', handleTwoStepEnable);
    const codeEl = $('#twoStepCode');
    if (codeEl) codeEl.addEventListener('input', () => {
      codeEl.value = digitsOf(codeEl.value).slice(0, 6);
      codeEl.removeAttribute('aria-invalid');
      const err = $('#twoStepCodeError');
      if (err) { err.textContent = ''; err.hidden = true; }
    });
  }
  const twoStepDisableForm = $('#twoStepDisableForm');
  if (twoStepDisableForm) {
    twoStepDisableForm.addEventListener('submit', handleTwoStepDisable);
    $$('input', twoStepDisableForm).forEach((input) => input.addEventListener('input', () => {
      input.removeAttribute('aria-invalid');
      const err = $('#' + input.id + 'Error');
      if (err) { err.textContent = ''; err.hidden = true; }
    }));
  }
  const twoStepCancel = $('#twoStepCancel');
  if (twoStepCancel) twoStepCancel.addEventListener('click', closeTwoStepForms);
  const twoStepDisableCancel = $('#twoStepDisableCancel');
  if (twoStepDisableCancel) twoStepDisableCancel.addEventListener('click', closeTwoStepForms);
  const backupDone = $('[data-backup-done]');
  if (backupDone) backupDone.addEventListener('click', () => { closeTwoStepForms(); renderProfile(); });
  const copySecret = $('[data-copy-secret]');
  if (copySecret) copySecret.addEventListener('click', () => {
    const secret = state.authSetup && state.authSetup.secret ? state.authSetup.secret : '';
    if (!secret) return;
    const done = () => toast('Setup key copied', 'Paste the key in your authenticator app.', 'success');
    const fallback = () => toast('Setup key', secret, 'info');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(secret).then(done).catch(fallback);
    else fallback();
  });

  // Profile tabs: keyboard and hash links
  const profileTabsEl = $('.profile-tabs');
  if (profileTabsEl) {
    profileTabsEl.addEventListener('keydown', (event) => {
      if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].indexOf(event.key) < 0) return;
      const buttons = $$('[data-profile-tab]', profileTabsEl);
      const current = buttons.indexOf(document.activeElement);
      if (current < 0 || !buttons.length) return;
      event.preventDefault();
      let next = current;
      if (event.key === 'ArrowRight') next = (current + 1) % buttons.length;
      else if (event.key === 'ArrowLeft') next = (current - 1 + buttons.length) % buttons.length;
      else if (event.key === 'Home') next = 0;
      else next = buttons.length - 1;
      selectProfileTab(buttons[next].getAttribute('data-profile-tab'), { updateHash: true, focusTab: true });
    });
  }
  window.addEventListener('hashchange', () => {
    const tab = tabFromHash();
    if (tab && state.user) selectProfileTab(tab, { updateHash: false });
  });

  // Profile search form opens the store with the query
  const profileSearchForm = $('#profileSearchForm');
  const profileSearchInput = $('#profileSearchInput');
  if (profileSearchForm && profileSearchInput) {
    profileSearchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const q = profileSearchInput.value.trim();
      if (!q) { profileSearchInput.focus(); return; }
      window.location.href = 'index.html?q=' + encodeURIComponent(q) + '#shop';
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

  /* ---------- Start ---------- */
  async function boot() {
    try {
      const data = await api.get('/api/products');
      rebuildCatalog(data.products || []);
    } catch (err) {
      rebuildCatalog([]);
    }
    await refreshProfileData();
    syncBadges();
    renderProfileAccount();
    renderProfile();
    onScroll();
    observeReveals(document);
  }
  boot();
})();
