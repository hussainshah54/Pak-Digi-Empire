/* Pak Digi Empire: seller studio logic */
(function () {
  'use strict';

  const USERS_KEY = 'pde_users_v1';
  const SESSION_KEY = 'pde_session_v1';
  const LAST_USER_KEY = 'pde_last_user_v1';
  const ORDERS_KEY = 'pde_orders_v1';
  const PRODUCTS_KEY = 'pde_products_v1';
  const CATEGORIES = ['Templates', 'Courses', 'Ebooks', 'Tools', 'Bundles'];
  const THEMES = { Templates: 'violet', Courses: 'lavender', Ebooks: 'blush', Tools: 'cloud', Bundles: 'ink' };
  const ALLOWED_IMAGE = ['image/png', 'image/jpeg', 'image/webp'];
  const IMAGE_MAX = 2 * 1024 * 1024;
  const ALLOWED_FILE_EXT = ['pdf', 'zip', 'rar', 'docx', 'xlsx', 'pptx', 'key', 'fig', 'psd', 'mp4', 'png', 'jpg', 'jpeg', 'webp'];
  const FILE_MAX = 50 * 1024 * 1024;
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ICON = {
    user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.2" r="3.8"/><path d="M4.6 20c1.2-3.5 3.9-5.4 7.4-5.4s6.2 1.9 7.4 5.4"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg>',
    file: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7V3Z"/><path d="M14 3v5h5"/></svg>',
    bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 8h13l1.1 12.2a1 1 0 0 1-1 1.1H5.4a1 1 0 0 1-1-1.1L5.5 8Z"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8"/></svg>',
    box: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 4 7.2v9.6L12 21l8-4.2V7.2L12 3Z"/><path d="M4 7.2 12 11.5l8-4.3M12 11.5V21"/></svg>',
    users: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8.5" r="3.4"/><path d="M2.8 19c1-3 3.2-4.6 6.2-4.6s5.2 1.6 6.2 4.6"/><path d="M16 5.6a3.2 3.2 0 0 1 0 6.2M17.4 14.6c2.1.4 3.5 1.8 4.2 4.1"/></svg>'
  };

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const formatPKR = (n) => 'Rs ' + Math.round(Number(n) || 0).toLocaleString('en-US');
  const setText = (sel, value) => { const el = $(sel); if (el) el.textContent = value; };
  const readStore = (key, fallback) => { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (err) { return fallback; } };
  const writeStore = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* storage can be blocked */ } };

  const loadUsers = () => {
    const raw = readStore(USERS_KEY, []);
    return Array.isArray(raw) ? raw.filter((u) => u && typeof u.email === 'string' && typeof u.pass === 'string' && typeof u.name === 'string') : [];
  };
  const saveUsers = (users) => writeStore(USERS_KEY, users);
  const findUser = (email) => loadUsers().find((u) => u.email === String(email || '').trim().toLowerCase()) || null;
  const loadListings = () => {
    const raw = readStore(PRODUCTS_KEY, []);
    return Array.isArray(raw) ? raw.filter((it) => it && typeof it.id === 'string' && typeof it.title === 'string') : [];
  };
  const saveListings = (list) => writeStore(PRODUCTS_KEY, list);
  const readOrders = () => {
    const raw = readStore(ORDERS_KEY, {});
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  };
  const saveOrders = (all) => writeStore(ORDERS_KEY, all);

  /* Carry the signed in account between pages. Firefox keeps localStorage
     separate for each file:// page, so this page reads the account from the
     link that opened it and passes it back on the way out. */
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
    if (data.o && typeof data.o === 'object' && !Array.isArray(data.o)) { const cur = readStore(ORDERS_KEY, {}); if (!cur || typeof cur !== 'object' || !Object.keys(cur).length) writeStore(ORDERS_KEY, data.o); }
    if (Array.isArray(data.p)) { const cur = readStore(PRODUCTS_KEY, []); if (!Array.isArray(cur) || !cur.length) writeStore(PRODUCTS_KEY, data.p); }
  };
  importBridge(bridgeRead());
  function outgoingBridge() {
    if (!state.user) return null;
    const u = findUser(state.user.email);
    if (!u) return null;
    const data = { s: state.user.email, u: u };
    const orders = readStore(ORDERS_KEY, {});
    if (orders && typeof orders === 'object' && !Array.isArray(orders) && Object.keys(orders).length) data.o = orders;
    const products = readStore(PRODUCTS_KEY, []);
    if (Array.isArray(products) && products.length) data.p = products;
    if (data.p && encodeBridge(data).length > 60000) delete data.p;
    if (data.o && encodeBridge(data).length > 60000) delete data.o;
    return encodeBridge(data).length <= 120000 ? data : null;
  }

  function firstName(name) { return String(name || '').trim().split(/\s+/)[0] || 'friend'; }
  function initialsOf(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    return (parts.slice(0, 2).map((w) => w.charAt(0)).join('') || 'U').toUpperCase();
  }
  function joinedLabel(iso) {
    const d = new Date(iso || '');
    return isNaN(d.getTime()) ? 'recently' : d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  }
  function codeFromTitle(title) {
    return String(title || '').replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'DG';
  }
  function formatBytes(n) {
    const v = Number(n) || 0;
    if (v >= 1024 * 1024) return (v / (1024 * 1024)).toFixed(1).replace(/\.0$/, '') + ' MB';
    if (v >= 1024) return Math.max(1, Math.round(v / 1024)) + ' KB';
    return v + ' B';
  }

  function flattenOrders() {
    const all = readOrders();
    const out = [];
    Object.keys(all).forEach((email) => {
      (Array.isArray(all[email]) ? all[email] : []).forEach((o) => {
        if (o && typeof o.id === 'string') {
          const u = findUser(email);
          out.push({ email, order: o, name: o.name || (u && u.name) || 'Guest buyer' });
        }
      });
    });
    return out;
  }

  const state = { user: null, listings: [], editingId: null, editor: { image: '', file: null } };

  function refreshSession() {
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
    state.user = { name: u.name, email: u.email, joined: u.joined || '', role: u.role === 'seller' ? 'seller' : 'buyer' };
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
  function renderAccount() {
    const btn = $('#sellerAccountBtn');
    const avatar = $('#sellerAccountAvatar');
    const label = $('#sellerAccountLabel');
    if (!btn || !avatar || !label) return;
    const u = state.user;
    if (u) {
      const rec = findUser(u.email);
      const photo = rec && typeof rec.avatar === 'string' ? rec.avatar : '';
      if (photo) avatar.innerHTML = '<img src="' + esc(photo) + '" alt="" />';
      else avatar.textContent = initialsOf(u.name);
      label.textContent = firstName(u.name);
      btn.classList.add('is-user');
      btn.setAttribute('href', 'profile.html');
      btn.setAttribute('aria-label', 'Open your profile');
    } else {
      avatar.innerHTML = ICON.user;
      label.textContent = 'Sign in';
      btn.classList.remove('is-user');
      btn.setAttribute('href', 'index.html?auth=signin&next=seller');
      btn.setAttribute('aria-label', 'Sign in to open the seller studio');
    }
  }

  function renderGate() {
    const signedOut = $('#sellerGateSignedOut');
    const buyer = $('#sellerGateBuyer');
    const dash = $('#sellerDash');
    if (!signedOut || !buyer || !dash) return;
    if (!state.user) { signedOut.hidden = false; buyer.hidden = true; dash.hidden = true; observeReveals(signedOut); return; }
    if (state.user.role !== 'seller') { signedOut.hidden = true; buyer.hidden = false; dash.hidden = true; observeReveals(buyer); return; }
    signedOut.hidden = true; buyer.hidden = true; dash.hidden = false;
  }

  /* ---------- Stats ---------- */
  function renderStats() {
    const listings = state.listings;
    const published = listings.filter((l) => l.status === 'published').length;
    const drafts = listings.length - published;
    const users = loadUsers();
    const buyers = users.filter((u) => (u.role === 'seller' ? 'seller' : 'buyer') === 'buyer').length;
    const orders = flattenOrders();
    const paid = orders.filter((o) => o.order.status !== 'refunded');
    const sales = paid.reduce((sum, o) => sum + (Number(o.order.total) || 0), 0);
    setText('#statPublished', String(published));
    setText('#statDrafts', String(drafts));
    setText('#statBuyers', String(buyers));
    setText('#statOrders', String(orders.length));
    setText('#statSales', formatPKR(sales));
  }

  /* ---------- Listings ---------- */
  const listingForm = $('#listingForm');
  const listingPanel = $('#listings');
  const imageInput = $('#listingImage');
  const fileInput = $('#listingFile');
  const savePublishBtn = $('#listingSavePublish');
  const saveDraftBtn = $('#listingSaveDraft');

  function clearFormErrors() {
    if (!listingForm) return;
    $$('.field-error', listingForm).forEach((el) => { el.textContent = ''; el.hidden = true; });
    $$('input, select, textarea', listingForm).forEach((el) => {
      if (el.type === 'file' || el.type === 'checkbox') return;
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
    });
  }

  function setFieldError(inputId, errorId, message) {
    const input = $('#' + inputId);
    const error = $('#' + errorId);
    if (error) { error.textContent = message || ''; error.hidden = !message; }
    if (input && input.type !== 'file' && input.type !== 'checkbox') {
      if (message) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', errorId); }
      else { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); }
    }
  }

  function renderImagePreview() {
    const preview = $('#listingImagePreview');
    const img = $('#listingImageImg');
    if (!preview || !img) return;
    if (state.editor.image) {
      img.src = state.editor.image;
      preview.hidden = false;
    } else {
      img.removeAttribute('src');
      preview.hidden = true;
    }
  }

  function renderFilePreview() {
    const preview = $('#listingFilePreview');
    const nameEl = $('#listingFilePreviewName');
    if (!preview || !nameEl) return;
    if (state.editor.file) {
      nameEl.textContent = state.editor.file.name + ' (' + formatBytes(state.editor.file.size) + ')';
      preview.hidden = false;
    } else {
      nameEl.textContent = '';
      preview.hidden = true;
    }
  }

  function shrinkImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const maxW = 720;
          const ratio = Math.min(1, maxW / img.naturalWidth);
          const w = Math.max(1, Math.round(img.naturalWidth * ratio));
          const h = Math.max(1, Math.round(img.naturalHeight * ratio));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          resolve(canvas.toDataURL('image/jpeg', 0.8));
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')); };
      img.src = url;
    });
  }

  function openEditor(listing) {
    if (!listingForm) return;
    state.editingId = listing ? listing.id : null;
    state.editor = {
      image: listing && typeof listing.image === 'string' ? listing.image : '',
      file: listing && listing.file && listing.file.name ? { name: listing.file.name, size: listing.file.size, type: listing.file.type || '' } : null
    };
    clearFormErrors();
    listingForm.reset();
    if (imageInput) imageInput.value = '';
    if (fileInput) fileInput.value = '';
    const published = !!(listing && listing.status === 'published');
    setText('#listingFormTitle', listing ? 'Edit listing' : 'Upload a product');
    $('#listingTitle').value = listing ? listing.title : '';
    $('#listingCategory').value = listing && CATEGORIES.indexOf(listing.category) >= 0 ? listing.category : CATEGORIES[0];
    $('#listingFormat').value = listing ? (listing.format || '') : '';
    $('#listingPrice').value = listing && listing.price != null ? listing.price : '';
    $('#listingOldPrice').value = listing && listing.oldPrice ? listing.oldPrice : '';
    $('#listingTagline').value = listing ? (listing.tagline || '') : '';
    $('#listingDescription').value = listing ? (listing.description || '') : '';
    $('#listingIncludes').value = listing && Array.isArray(listing.includes) ? listing.includes.join('\n') : '';
    $('#listingCommercial').checked = !!(listing && listing.commercial);
    if (savePublishBtn) savePublishBtn.textContent = published ? 'Update listing' : 'Publish listing';
    if (saveDraftBtn) saveDraftBtn.textContent = published ? 'Move to draft' : 'Save draft';
    renderImagePreview();
    renderFilePreview();
    listingForm.hidden = false;
    observeReveals(listingForm);
    if (listingPanel) listingPanel.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
    window.setTimeout(() => {
      const title = $('#listingTitle');
      if (title && !listingForm.hidden) title.focus({ preventScroll: true });
    }, 160);
  }

  function closeEditor() {
    if (listingForm) listingForm.hidden = true;
    state.editingId = null;
    state.editor = { image: '', file: null };
    clearFormErrors();
  }

  function validateListing(status) {
    clearFormErrors();
    const title = ($('#listingTitle').value || '').trim().replace(/\s+/g, ' ');
    const category = $('#listingCategory').value;
    const format = ($('#listingFormat').value || '').trim();
    const priceRaw = ($('#listingPrice').value || '').trim();
    const oldRaw = ($('#listingOldPrice').value || '').trim();
    const tagline = ($('#listingTagline').value || '').trim();
    const description = ($('#listingDescription').value || '').trim();
    const includes = ($('#listingIncludes').value || '').split(/\r?\n/).map((s) => s.trim().replace(/^[-•]\s*/, '')).filter(Boolean).slice(0, 6);
    const commercial = $('#listingCommercial').checked;
    let firstInvalid = null;
    const fail = (inputId, errorId, message) => {
      setFieldError(inputId, errorId, message);
      if (!firstInvalid) firstInvalid = $('#' + inputId);
    };

    if (title.length < 3) fail('listingTitle', 'listingTitleError', 'Enter a product title with at least 3 characters.');
    else if (title.length > 80) fail('listingTitle', 'listingTitleError', 'Keep the title to 80 characters or less.');
    if (CATEGORIES.indexOf(category) < 0) fail('listingCategory', 'listingCategoryError', 'Choose a category.');

    if (status === 'published') {
      if (format.length < 2) fail('listingFormat', 'listingFormatError', 'Enter the product format, like PDF guide.');
      const price = Number(priceRaw);
      if (priceRaw === '' || !Number.isFinite(price) || price < 0 || price > 1000000 || Math.round(price) !== price) fail('listingPrice', 'listingPriceError', 'Enter a whole number price in PKR, from 0 to 1,000,000.');
      if (oldRaw !== '') {
        const oldPrice = Number(oldRaw);
        if (!Number.isFinite(oldPrice) || oldPrice <= 0 || Math.round(oldPrice) !== oldPrice || oldPrice <= price) fail('listingOldPrice', 'listingOldPriceError', 'Compare price must be a higher whole number, or leave it empty.');
      }
      if (tagline.length < 8) fail('listingTagline', 'listingTaglineError', 'Add a short tagline with at least 8 characters.');
      if (description.length < 20) fail('listingDescription', 'listingDescriptionError', 'Add a description with at least 20 characters.');
      if (!state.editor.file) fail('listingFile', 'listingFileError', 'Add a digital file before you publish. You can save a draft without a file.');
    } else {
      if (priceRaw !== '' && (!Number.isFinite(Number(priceRaw)) || Number(priceRaw) < 0 || Math.round(Number(priceRaw)) !== Number(priceRaw))) fail('listingPrice', 'listingPriceError', 'Enter a whole number price in PKR.');
      if (oldRaw !== '' && (!Number.isFinite(Number(oldRaw)) || Number(oldRaw) <= 0)) fail('listingOldPrice', 'listingOldPriceError', 'Enter a compare price higher than 0, or leave it empty.');
    }

    if (firstInvalid) { firstInvalid.focus(); return null; }
    const price = priceRaw === '' ? 0 : Math.round(Number(priceRaw));
    const oldPrice = oldRaw === '' ? 0 : Math.round(Number(oldRaw));
    return {
      title, category, format: format || 'Digital download', price, oldPrice, tagline, description,
      includes, commercial, image: state.editor.image || '',
      file: state.editor.file ? { name: state.editor.file.name, size: state.editor.file.size, type: state.editor.file.type || '' } : null
    };
  }

  function saveListing(status) {
    const data = validateListing(status);
    if (!data) return;
    const all = loadListings();
    const now = new Date().toISOString();
    const editing = !!state.editingId;
    let toasts = null;
    if (editing) {
      const idx = all.findIndex((l) => l.id === state.editingId);
      if (idx < 0) { toast('Listing not found', 'Reload the page and try again.', 'info'); return; }
      const wasPublished = all[idx].status === 'published';
      all[idx] = Object.assign({}, all[idx], data, { status, updatedAt: now });
      saveListings(all);
      toasts = status === 'published'
        ? ['Listing updated', '“' + data.title + '” is saved and live in the shop.']
        : ['Saved to drafts', '“' + data.title + '” is hidden from the shop until you publish it.'];
      if (status === 'published' && !wasPublished) toasts = ['Listing published', '“' + data.title + '” is now live in the shop.'];
    } else {
      const id = 'seller-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      all.unshift(Object.assign({ id, createdAt: now, updatedAt: now, status }, data));
      saveListings(all);
      toasts = status === 'published'
        ? ['Listing published', '“' + data.title + '” is now live in the shop.']
        : ['Saved to drafts', '“' + data.title + '” is saved as a draft.'];
    }
    closeEditor();
    state.listings = loadListings();
    renderStats();
    renderListings();
    toast(toasts[0], toasts[1] + ' Refresh the store page to see the change.', 'success');
  }

  function publishExisting(id) {
    const item = loadListings().find((l) => l.id === id);
    if (!item) return;
    openEditor(item);
    saveListing('published');
  }

  function moveToDraft(id) {
    const all = loadListings();
    const idx = all.findIndex((l) => l.id === id);
    if (idx < 0) return;
    all[idx] = Object.assign({}, all[idx], { status: 'draft', updatedAt: new Date().toISOString() });
    saveListings(all);
    state.listings = loadListings();
    renderStats();
    renderListings();
    toast('Moved to drafts', '“' + all[idx].title + '” is hidden from the shop now.', 'info');
  }

  function deleteListing(id) {
    const item = loadListings().find((l) => l.id === id);
    if (!item) return;
    showMessage({
      tone: 'info',
      icon: ICON.box,
      title: 'Delete this listing?',
      text: '“' + item.title + '” will be removed from your studio and from the shop. This cannot be undone.',
      actions: [
        {
          label: 'Delete listing', primary: true, onClick: () => {
            saveListings(loadListings().filter((l) => l.id !== id));
            if (state.editingId === id) closeEditor();
            state.listings = loadListings();
            renderStats();
            renderListings();
            toast('Listing deleted', '“' + item.title + '” was removed.', 'success');
          }
        },
        { label: 'Keep listing', primary: false }
      ]
    });
  }

  function listingRow(item) {
    const published = item.status === 'published';
    const theme = THEMES[item.category] || 'violet';
    const thumb = item.image
      ? '<span class="listing-thumb theme-' + theme + '"><img src="' + esc(item.image) + '" alt="" loading="lazy" /></span>'
      : '<span class="listing-thumb theme-' + theme + '" aria-hidden="true"><b>' + esc(codeFromTitle(item.title)) + '</b><small>' + esc(item.category) + '</small></span>';
    const fileInfo = item.file && item.file.name
      ? '<span class="listing-file">' + ICON.file + esc(item.file.name) + ' (' + formatBytes(item.file.size) + ')</span>'
      : '<span class="listing-file is-missing">' + ICON.file + 'No file attached yet</span>';
    return '<article class="listing-row">' + thumb +
      '<div class="listing-main">' +
        '<div class="listing-title-row"><strong>' + esc(item.title) + '</strong><span class="status-pill ' + (published ? 'status-published' : 'status-draft') + '">' + (published ? 'Published' : 'Draft') + '</span></div>' +
        '<span class="listing-meta">' + esc(item.category) + ' · ' + esc(item.format || 'Digital download') + ' · ' + formatPKR(item.price) + '</span>' +
        fileInfo +
        '<div class="listing-actions">' +
          '<button class="btn btn-ghost" type="button" data-edit-listing="' + esc(item.id) + '">Edit</button>' +
          (published
            ? '<button class="btn btn-ghost" type="button" data-unpublish-listing="' + esc(item.id) + '">Move to draft</button>'
            : '<button class="btn btn-primary" type="button" data-publish-listing="' + esc(item.id) + '"' + (item.file ? '' : ' disabled title="Add a file in Edit before publishing"') + '>Publish</button>') +
          '<button class="btn btn-ghost" type="button" data-delete-listing="' + esc(item.id) + '">Delete</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderListings() {
    const el = $('#sellerListings');
    if (!el) return;
    setText('#listingCount', String(state.listings.length));
    if (!state.listings.length) {
      el.innerHTML = '<div class="seller-empty"><span class="seller-empty-icon" aria-hidden="true">' + ICON.box + '</span><div><strong>No listings yet</strong><p>Upload your first product. Save it as a draft while you work, then publish it to the shop.</p></div><button class="btn btn-ghost btn-small" type="button" data-new-listing>Upload product</button></div>';
      return;
    }
    el.innerHTML = state.listings.map(listingRow).join('');
  }

  /* ---------- Orders ---------- */
  function renderOrders() {
    const el = $('#sellerOrders');
    if (!el) return;
    const rows = flattenOrders();
    setText('#orderCount', String(rows.length));
    if (!rows.length) {
      el.innerHTML = '<div class="seller-empty"><span class="seller-empty-icon" aria-hidden="true">' + ICON.bag + '</span><div><strong>No orders yet</strong><p>When a buyer places an order in the store, it will show here with the items and total.</p></div></div>';
      return;
    }
    el.innerHTML = rows.map(({ email, order, name }) => {
      const refunded = order.status === 'refunded';
      const items = Array.isArray(order.items) ? order.items : [];
      const titles = items.map((it) => it.title).filter(Boolean).join(', ');
      return '<article class="seller-row">' +
        '<div class="seller-row-main">' +
          '<div class="seller-row-top"><strong>#' + esc(order.id) + '</strong><span class="status-pill ' + (refunded ? 'status-suspended' : 'status-active') + '">' + (refunded ? 'Refunded' : 'Completed') + '</span></div>' +
          '<p>' + esc(order.date || '') + ' · ' + esc(name) + ' (' + esc(email) + ')' + (titles ? ' · ' + esc(titles) : '') + '</p>' +
        '</div>' +
        '<div class="seller-row-side"><b class="seller-row-total">' + formatPKR(order.total) + '</b>' +
          (refunded ? '' : '<button class="btn btn-ghost" type="button" data-refund-order="' + esc(order.id) + '" data-order-email="' + esc(email) + '">Refund</button>') +
        '</div>' +
      '</article>';
    }).join('');
  }

  function refundOrder(email, id) {
    const all = readOrders();
    const list = Array.isArray(all[email]) ? all[email] : [];
    const order = list.find((o) => o.id === id);
    if (!order) return;
    showMessage({
      tone: 'info',
      icon: ICON.bag,
      title: 'Refund order #' + order.id + '?',
      text: 'The order will be marked as refunded on the buyer profile and removed from your sales total.',
      actions: [
        {
          label: 'Refund order', primary: true, onClick: () => {
            const fresh = readOrders();
            const rows = Array.isArray(fresh[email]) ? fresh[email] : [];
            const idx = rows.findIndex((o) => o.id === id);
            if (idx < 0) return;
            rows[idx] = Object.assign({}, rows[idx], { status: 'refunded' });
            fresh[email] = rows;
            saveOrders(fresh);
            renderOrders();
            renderStats();
            toast('Order refunded', 'Order #' + id + ' is marked as refunded.', 'success');
          }
        },
        { label: 'Keep order', primary: false }
      ]
    });
  }

  /* ---------- Buyers ---------- */
  function renderBuyers() {
    const el = $('#sellerBuyers');
    if (!el) return;
    const users = loadUsers();
    const buyerTotal = users.filter((u) => (u.role === 'seller' ? 'seller' : 'buyer') === 'buyer').length;
    setText('#buyerCount', String(buyerTotal));
    if (!users.length) {
      el.innerHTML = '<div class="seller-empty"><span class="seller-empty-icon" aria-hidden="true">' + ICON.users + '</span><div><strong>No accounts yet</strong><p>Buyer accounts appear here after someone creates an account in the store.</p></div></div>';
      return;
    }
    const orders = flattenOrders();
    el.innerHTML = users.slice().sort((a, b) => String(a.name).localeCompare(String(b.name))).map((u) => {
      const seller = u.role === 'seller';
      const suspended = u.status === 'suspended';
      const mine = state.user && state.user.email === u.email;
      const their = orders.filter((o) => o.email === u.email);
      const spent = their.filter((o) => o.order.status !== 'refunded').reduce((sum, o) => sum + (Number(o.order.total) || 0), 0);
      let action = '';
      if (!seller && !mine) {
        action = suspended
          ? '<button class="btn btn-ghost" type="button" data-reactivate-buyer="' + esc(u.email) + '">Reactivate</button>'
          : '<button class="btn btn-ghost seller-suspend" type="button" data-suspend-buyer="' + esc(u.email) + '">Suspend</button>';
      }
      return '<article class="seller-row">' +
        '<span class="buyer-avatar" aria-hidden="true">' + esc(initialsOf(u.name)) + '</span>' +
        '<div class="seller-row-main">' +
          '<div class="seller-row-top"><strong>' + esc(u.name) + (mine ? ' (you)' : '') + '</strong>' +
            '<span class="status-pill ' + (seller ? 'status-published' : 'status-draft') + '">' + (seller ? 'Seller' : 'Buyer') + '</span>' +
            '<span class="status-pill ' + (suspended ? 'status-suspended' : 'status-active') + '">' + (suspended ? 'Suspended' : 'Active') + '</span></div>' +
          '<p>' + esc(u.email) + ' · Joined ' + esc(joinedLabel(u.joined)) + '</p>' +
          '<p>' + their.length + ' order' + (their.length === 1 ? '' : 's') + ' · ' + formatPKR(spent) + ' paid</p>' +
        '</div>' +
        '<div class="seller-row-side">' + action + '</div>' +
      '</article>';
    }).join('');
  }

  function suspendBuyer(email) {
    const u = findUser(email);
    if (!u || u.role === 'seller' || (state.user && state.user.email === email)) return;
    showMessage({
      tone: 'info',
      icon: ICON.users,
      title: 'Suspend this buyer?',
      text: u.name + ' (' + u.email + ') will not be able to sign in. Their orders stay on record, and you can reactivate the account at any time.',
      actions: [
        {
          label: 'Suspend account', primary: true, onClick: () => {
            const users = loadUsers();
            const idx = users.findIndex((x) => x.email === email);
            if (idx < 0) return;
            users[idx] = Object.assign({}, users[idx], { status: 'suspended' });
            saveUsers(users);
            renderStats();
            renderBuyers();
            toast('Buyer suspended', u.name + ' cannot sign in now.', 'success');
          }
        },
        { label: 'Cancel', primary: false }
      ]
    });
  }

  function reactivateBuyer(email) {
    const users = loadUsers();
    const idx = users.findIndex((x) => x.email === email);
    if (idx < 0) return;
    users[idx] = Object.assign({}, users[idx], { status: 'active' });
    saveUsers(users);
    renderStats();
    renderBuyers();
    toast('Buyer reactivated', users[idx].name + ' can sign in again.', 'success');
  }

  /* ---------- Header menu ---------- */
  function closeMobileNav() {
    const nav = $('#mobileNav');
    const toggle = $('#menuToggle');
    if (nav) nav.hidden = true;
    if (toggle) { toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Open menu'); }
  }

  /* ---------- Global events ---------- */
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const linkEl = target.closest('a[href]');
    if (linkEl && state.user && linkEl.target !== '_blank' && !linkEl.hasAttribute('download')) {
      const rawHref = linkEl.getAttribute('href') || '';
      if (/^(index|profile)\.html([?#]|$)/.test(rawHref)) {
        const payload = outgoingBridge();
        if (payload) linkEl.setAttribute('href', bridgeHref(rawHref, payload));
      }
    }

    if (target.closest('#becomeSellerBtn')) {
      if (!state.user) return;
      const users = loadUsers();
      const idx = users.findIndex((u) => u.email === state.user.email);
      if (idx < 0) return;
      users[idx] = Object.assign({}, users[idx], { role: 'seller', status: 'active' });
      saveUsers(users);
      refreshSession();
      renderAll();
      toast('Seller account ready', 'Your account can now upload products and manage buyers.', 'success');
      if (listingPanel) listingPanel.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
      return;
    }

    if (target.closest('#newListingBtn') || target.closest('[data-new-listing]')) { openEditor(null); return; }
    if (target.closest('#listingCloseBtn') || target.closest('#listingCancelBtn')) { closeEditor(); return; }

    const editBtn = target.closest('[data-edit-listing]');
    if (editBtn) {
      const item = loadListings().find((l) => l.id === editBtn.getAttribute('data-edit-listing'));
      if (item) openEditor(item);
      return;
    }

    const publishBtn = target.closest('[data-publish-listing]');
    if (publishBtn) { publishExisting(publishBtn.getAttribute('data-publish-listing')); return; }

    const unpublishBtn = target.closest('[data-unpublish-listing]');
    if (unpublishBtn) { moveToDraft(unpublishBtn.getAttribute('data-unpublish-listing')); return; }

    const deleteBtn = target.closest('[data-delete-listing]');
    if (deleteBtn) { deleteListing(deleteBtn.getAttribute('data-delete-listing')); return; }

    const refundBtn = target.closest('[data-refund-order]');
    if (refundBtn) { refundOrder(refundBtn.getAttribute('data-order-email'), refundBtn.getAttribute('data-refund-order')); return; }

    const suspendBtn = target.closest('[data-suspend-buyer]');
    if (suspendBtn) { suspendBuyer(suspendBtn.getAttribute('data-suspend-buyer')); return; }

    const reactivateBtn = target.closest('[data-reactivate-buyer]');
    if (reactivateBtn) { reactivateBuyer(reactivateBtn.getAttribute('data-reactivate-buyer')); return; }

    if (target.closest('#menuToggle')) {
      const nav = $('#mobileNav');
      if (!nav) return;
      const willOpen = nav.hidden;
      nav.hidden = !willOpen;
      $('#menuToggle').setAttribute('aria-expanded', String(willOpen));
      $('#menuToggle').setAttribute('aria-label', willOpen ? 'Close menu' : 'Open menu');
      return;
    }
    if (target.closest('#mobileNav a')) { closeMobileNav(); return; }
    if (!target.closest('#mobileNav') && !target.closest('#menuToggle')) closeMobileNav();
  });

  if (listingForm) {
    listingForm.addEventListener('submit', (event) => {
      event.preventDefault();
      saveListing('published');
    });
    $$('input, select, textarea', listingForm).forEach((field) => {
      if (field.type === 'file' || field.type === 'checkbox') return;
      field.addEventListener('input', () => {
        field.removeAttribute('aria-invalid');
        const error = $('#' + field.id + 'Error');
        if (error) { error.textContent = ''; error.hidden = true; }
      });
    });
  }
  if (saveDraftBtn) saveDraftBtn.addEventListener('click', () => saveListing('draft'));

  if (imageInput) {
    imageInput.addEventListener('change', async () => {
      setFieldError('listingImage', 'listingImageError', '');
      const file = imageInput.files && imageInput.files[0];
      if (!file) return;
      if (ALLOWED_IMAGE.indexOf(file.type) < 0) {
        setFieldError('listingImage', 'listingImageError', 'Use a PNG, JPG or WebP image.');
        imageInput.value = '';
        return;
      }
      if (file.size > IMAGE_MAX) {
        setFieldError('listingImage', 'listingImageError', 'Use an image up to 2 MB.');
        imageInput.value = '';
        return;
      }
      try {
        state.editor.image = await shrinkImage(file);
        renderImagePreview();
        toast('Cover added', 'This image will show on the product card in the shop.', 'success');
      } catch (err) {
        setFieldError('listingImage', 'listingImageError', 'That image could not be read. Try another file.');
      }
    });
  }
  const imageRemove = $('#listingImageRemove');
  if (imageRemove) {
    imageRemove.addEventListener('click', () => {
      state.editor.image = '';
      if (imageInput) imageInput.value = '';
      renderImagePreview();
    });
  }

  if (fileInput) {
    fileInput.addEventListener('change', () => {
      setFieldError('listingFile', 'listingFileError', '');
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const ext = file.name.split('.').pop().toLowerCase();
      if (ALLOWED_FILE_EXT.indexOf(ext) < 0) {
        setFieldError('listingFile', 'listingFileError', 'Use a PDF, ZIP, Office, design or media file.');
        fileInput.value = '';
        return;
      }
      if (file.size > FILE_MAX) {
        setFieldError('listingFile', 'listingFileError', 'Use a file up to 50 MB.');
        fileInput.value = '';
        return;
      }
      state.editor.file = { name: file.name, size: file.size, type: file.type || ext };
      renderFilePreview();
      toast('File attached', file.name + ' is ready for this listing.', 'success');
    });
  }
  const fileRemove = $('#listingFileRemove');
  if (fileRemove) {
    fileRemove.addEventListener('click', () => {
      state.editor.file = null;
      if (fileInput) fileInput.value = '';
      renderFilePreview();
    });
  }

  // Header state and keyboard
  const header = $('.site-header');
  const onScroll = () => { if (header) header.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const nav = $('#mobileNav');
    if (nav && !nav.hidden) { closeMobileNav(); const t = $('#menuToggle'); if (t) t.focus(); }
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 960) closeMobileNav(); });

  window.addEventListener('storage', (event) => {
    if (!event || [USERS_KEY, SESSION_KEY, LAST_USER_KEY, ORDERS_KEY, PRODUCTS_KEY].indexOf(event.key) < 0) return;
    refreshSession();
    state.listings = loadListings();
    renderAll();
  });
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) return;
    refreshSession();
    state.listings = loadListings();
    renderAll();
  });

  function renderAll() {
    renderAccount();
    renderGate();
    if (state.user && state.user.role === 'seller') {
      state.listings = loadListings();
      renderStats();
      renderListings();
      renderOrders();
      renderBuyers();
    }
    onScroll();
    observeReveals(document);
  }

  /* ---------- Start ---------- */
  refreshSession();
  state.listings = loadListings();
  renderAll();
})();
