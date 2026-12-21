/* Pak Digi Empire: seller studio logic */
(function () {
  'use strict';

  const CATEGORY_TREE = [
    { name: 'Art & Design', digital: true, subcategories: [
      { name: 'Digital Art', digital: true }, { name: 'Graphics & Design', digital: true }, { name: 'Photos & Videos', digital: true }
    ] },
    { name: 'Books & Learning', digital: true, subcategories: [
      { name: 'Ebooks', digital: true }, { name: 'Courses', digital: true }, { name: 'Music & Audio', digital: true }
    ] },
    { name: 'Templates & Printables', digital: true, subcategories: [
      { name: 'Templates', digital: true }, { name: 'Invitations & Cards', digital: true }, { name: 'Wedding Invitations', digital: true },
      { name: 'Wallpapers', digital: true }, { name: 'Browser Extensions', digital: true }, { name: 'Landing Pages', digital: true },
      { name: 'Notion Templates', digital: true }, { name: 'Resume Templates', digital: true }, { name: 'Presentation Templates', digital: true },
      { name: 'Social Media Templates', digital: true }, { name: 'Website Templates', digital: true }, { name: 'Email Templates', digital: true },
      { name: 'Spreadsheets & Trackers', digital: true }, { name: 'Planners & Journals', digital: true }, { name: 'Calendars', digital: true },
      { name: 'Coloring Pages', digital: true }, { name: 'Stickers & Clipart', digital: true }, { name: 'UI Kits', digital: true }, { name: 'Mockups', digital: true }
    ] },
    { name: 'Software & Tools', digital: true, subcategories: [
      { name: 'Digital Tools', digital: true }, { name: 'Apps', digital: true }, { name: 'Websites', digital: true }, { name: 'Fonts', digital: true }
    ] },
    { name: 'Bundles & Gifts', digital: true, subcategories: [
      { name: 'Bundles', digital: true }, { name: 'Gift Cards', digital: true }
    ] }
  ];
  const CATEGORY_ALIASES = { Tools: 'Digital Tools' };
  const CATEGORIES = [];
  CATEGORY_TREE.forEach((group) => {
    if (CATEGORIES.indexOf(group.name) < 0) CATEGORIES.push(group.name);
    group.subcategories.forEach((sub) => { if (CATEGORIES.indexOf(sub.name) < 0) CATEGORIES.push(sub.name); });
  });
  const THEME_NAMES = ['violet', 'lavender', 'blush', 'cloud', 'ink'];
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
  function themeForCategory(category) {
    const text = String(category || '');
    let sum = 0;
    for (let i = 0; i < text.length; i += 1) sum += text.charCodeAt(i);
    return THEME_NAMES[sum % THEME_NAMES.length];
  }
  function fillCategoryOptions() {
    const select = $('#listingCategory');
    if (!select || select.options.length) return;
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Choose a category';
    placeholder.disabled = true;
    placeholder.selected = true;
    select.appendChild(placeholder);
    CATEGORY_TREE.forEach((group) => {
      const optgroup = document.createElement('optgroup');
      optgroup.label = group.name;
      const general = document.createElement('option');
      general.value = group.name;
      general.textContent = 'All ' + group.name;
      optgroup.appendChild(general);
      group.subcategories.forEach((sub) => {
        const opt = document.createElement('option');
        opt.value = sub.name;
        opt.textContent = sub.name;
        optgroup.appendChild(opt);
      });
      select.appendChild(optgroup);
    });
  }
  const ALLOWED_IMAGE = ['image/png', 'image/jpeg', 'image/webp'];
  const ALLOWED_VIDEO = ['video/mp4', 'video/webm', 'video/quicktime'];
  const IMAGE_MAX = 2 * 1024 * 1024;
  const VIDEO_MAX = 50 * 1024 * 1024;
  const MAX_IMAGES = 20;
  const MAX_VIDEOS = 5;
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
  const formatPKR = (n) => {
    if (!window.PDECurrency || !state.user) return 'Select country';
    const code = state.user.currency || (state.user.country ? window.PDECurrency.currencyFor(state.user.country) : '');
    return window.PDECurrency.format(n, code);
  };
  const setText = (sel, value) => { const el = $(sel); if (el) el.textContent = value; };

  const api = window.PDEApi;

  function firstName(name) { return String(name || '').trim().split(/\s+/)[0] || 'friend'; }
  function initialsOf(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    return (parts.slice(0, 2).map((w) => w.charAt(0)).join('') || 'U').toUpperCase();
  }
  function joinedLabel(iso) {
    const d = new Date(iso || '');
    if (isNaN(d.getTime())) return 'recently';
    const parts = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(d);
    const part = (type) => (parts.find((p) => p.type === type) || {}).value || '';
    return part('day') + ' ' + part('month') + ', ' + part('year');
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

  const state = { user: null, listings: [], orders: [], buyers: [], editingId: null, feePercent: 10, editor: { images: [], videos: [], file: null } };

  function paymentMethods() {
    return state.user && Array.isArray(state.user.paymentMethods) ? state.user.paymentMethods.filter((pm) => pm && typeof pm.id === 'string') : [];
  }
  function hasPaymentMethod() { return paymentMethods().length > 0; }
  function defaultMethod() {
    const list = paymentMethods();
    return list.find((pm) => pm.default) || list[0] || null;
  }
  function methodLabel(pm) {
    if (!pm) return 'payment method';
    const name = pm.brand || (pm.type === 'card' ? 'Card' : pm.type === 'jazzcash' ? 'JazzCash' : 'EasyPaisa');
    return name + (pm.last4 ? ' ending ' + pm.last4 : '');
  }
  function feePercentLabel() { return String(Number(Number(state.feePercent).toFixed(2))) + '%'; }

  function flattenOrders() {
    return Array.isArray(state.orders) ? state.orders : [];
  }

  async function loadOverview() {
    try {
      const me = await api.get('/api/me');
      state.user = me.user || null;
    } catch (err) {
      state.user = null;
    }
    if (state.user && state.user.role === 'seller') {
      try {
        const data = await api.get('/api/seller/overview');
        state.listings = Array.isArray(data.listings) ? data.listings : [];
        state.orders = Array.isArray(data.orders) ? data.orders : [];
        state.buyers = Array.isArray(data.buyers) ? data.buyers : [];
        state.feePercent = Number(data.feePercent != null ? data.feePercent : 10) || 0;
      } catch (err) {
        toast('Could not load studio', err.message || 'Refresh the page and try again.', 'info');
      }
    } else {
      state.listings = [];
      state.orders = [];
      state.buyers = [];
    }
    renderAll();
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
      const photo = typeof u.avatar === 'string' ? u.avatar : '';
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
    const buyers = state.buyers.filter((u) => u.role === 'buyer').length;
    const orders = flattenOrders();
    const paid = orders.filter((o) => o.order.status === 'paid');
    const sales = paid.reduce((sum, o) => sum + Math.max(0, (Number(o.order.total) || 0) - (Number(o.order.refundAmount) || 0)), 0);
    const fees = paid.reduce((sum, o) => sum + (Number(o.order.platformFee) || 0), 0);
    const net = paid.reduce((sum, o) => sum + (o.order.sellerEarning != null ? (Number(o.order.sellerEarning) || 0) : Math.max(0, (Number(o.order.total) || 0) - (Number(o.order.platformFee) || 0))), 0);
    setText('#statPublished', String(published));
    setText('#statDrafts', String(drafts));
    setText('#statBuyers', String(buyers));
    setText('#statOrders', String(orders.length));
    setText('#statSales', formatPKR(sales));
    setText('#statFees', formatPKR(fees));
    setText('#statNet', formatPKR(net));
    setText('#statFeesNote', feePercentLabel() + ' on paid orders');
  }

  function updateFeeHint() {
    const hint = $('#listingFeeHint');
    if (!hint) return;
    const priceEl = $('#listingPrice');
    const raw = priceEl ? priceEl.value : '';
    const price = Number(raw);
    if (raw === '' || !Number.isFinite(price) || price < 0) {
      hint.textContent = 'Platform fee: ' + feePercentLabel() + ' of each paid order. Refunded orders have no fee.';
      return;
    }
    const fee = Math.round(price * state.feePercent / 100);
    const earn = Math.max(0, Math.round(price) - fee);
    hint.textContent = 'Platform fee ' + feePercentLabel() + ': ' + formatPKR(fee) + ' on a sale. You earn ' + formatPKR(earn) + '.';
  }

  function renderPaymentNotice() {
    const box = $('#sellerPaymentBox');
    const feeNote = $('#sellerFeeNote');
    const newBtn = $('#newListingBtn');
    const methods = paymentMethods();
    const ready = methods.length > 0;
    const def = defaultMethod();
    if (box) {
      box.hidden = false;
      box.classList.toggle('is-ready', ready);
      if (ready) {
        box.innerHTML = '<div><strong>Receiving method: ' + esc(methodLabel(def)) + '</strong><p>Your earnings are paid to your default payment method. Change the default in your profile at any time.</p></div>' +
          '<a class="btn btn-ghost btn-small" href="profile.html#payments">Payment settings</a>';
      } else {
        box.innerHTML = '<div><strong>Add a payment method before you upload</strong><p>Your payment method is where you receive your money. You must select one before you can upload or submit a product.</p></div>' +
          '<a class="btn btn-primary btn-small" href="profile.html#payments">Add payment method</a>';
      }
    }
    if (feeNote) {
      feeNote.hidden = false;
      feeNote.innerHTML = 'Platform fee: <strong>' + esc(feePercentLabel()) + '</strong> of each paid order. Refunded orders have no fee and no seller earning.';
    }
    if (newBtn) {
      newBtn.disabled = !ready;
      newBtn.title = ready ? '' : 'Add a payment method in your profile first';
    }
    updateFeeHint();
  }

  /* ---------- Listings ---------- */
  const listingForm = $('#listingForm');
  const listingPanel = $('#listings');
  const imageInput = $('#listingImages');
  const videoInput = $('#listingVideos');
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

  function renderMediaPreviews() {
    const imagesHost = $('#listingImagesPreview');
    const videosHost = $('#listingVideosPreview');
    if (imagesHost) {
      if (!state.editor.images.length) { imagesHost.innerHTML = ''; imagesHost.hidden = true; }
      else {
        imagesHost.hidden = false;
        imagesHost.innerHTML = state.editor.images.map((item, i) =>
          '<figure class="media-thumb">' +
            '<img src="' + esc(item.data || item.url || '') + '" alt="Product photo ' + (i + 1) + '" />' +
            '<figcaption>' + (i === 0 ? 'Cover' : 'Photo ' + (i + 1)) + '</figcaption>' +
            '<div class="media-thumb-actions">' +
              (i > 0 ? '<button class="media-thumb-btn" type="button" data-media-action="left" data-media-kind="images" data-media-index="' + i + '" aria-label="Move photo left">&#8249;</button>' : '') +
              (i < state.editor.images.length - 1 ? '<button class="media-thumb-btn" type="button" data-media-action="right" data-media-kind="images" data-media-index="' + i + '" aria-label="Move photo right">&#8250;</button>' : '') +
              '<button class="media-thumb-remove" type="button" data-media-action="remove" data-media-kind="images" data-media-index="' + i + '">Remove</button>' +
            '</div>' +
          '</figure>'
        ).join('');
      }
    }
    if (videosHost) {
      if (!state.editor.videos.length) { videosHost.innerHTML = ''; videosHost.hidden = true; }
      else {
        videosHost.hidden = false;
        videosHost.innerHTML = state.editor.videos.map((item, i) =>
          '<figure class="media-thumb">' +
            '<div class="media-thumb-video"><video muted playsinline preload="metadata" src="' + esc(item.previewUrl || item.url || '') + '"></video><span class="media-video-play" aria-hidden="true">▶</span></div>' +
            '<figcaption>Video ' + (i + 1) + '</figcaption>' +
            '<div class="media-thumb-actions">' +
              (i > 0 ? '<button class="media-thumb-btn" type="button" data-media-action="left" data-media-kind="videos" data-media-index="' + i + '" aria-label="Move video left">&#8249;</button>' : '') +
              (i < state.editor.videos.length - 1 ? '<button class="media-thumb-btn" type="button" data-media-action="right" data-media-kind="videos" data-media-index="' + i + '" aria-label="Move video right">&#8250;</button>' : '') +
              '<button class="media-thumb-remove" type="button" data-media-action="remove" data-media-kind="videos" data-media-index="' + i + '">Remove</button>' +
            '</div>' +
          '</figure>'
        ).join('');
      }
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
          const maxW = 1200;
          const ratio = Math.min(1, maxW / img.naturalWidth);
          const w = Math.max(1, Math.round(img.naturalWidth * ratio));
          const h = Math.max(1, Math.round(img.naturalHeight * ratio));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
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
    if (!listing && !hasPaymentMethod()) {
      toast('Add a payment method', 'Your payment method is where you receive your money. Add one in your profile before you upload a product.', 'info');
      const box = $('#sellerPaymentBox');
      if (box && box.scrollIntoView) box.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    state.editingId = listing ? listing.id : null;
    const initialImages = listing ? (Array.isArray(listing.images) && listing.images.length ? listing.images.slice() : (listing.image ? [listing.image] : [])) : [];
    const initialVideos = listing && Array.isArray(listing.videos) ? listing.videos.slice() : [];
    state.editor = {
      images: initialImages.filter((u) => typeof u === 'string' && u).map((url) => ({ url: url })),
      videos: initialVideos.filter((u) => typeof u === 'string' && u).map((url) => ({ url: url })),
      file: listing && listing.file && listing.file.name ? { name: listing.file.name, size: listing.file.size, type: listing.file.type || '' } : null
    };
    clearFormErrors();
    listingForm.reset();
    if (imageInput) imageInput.value = '';
    if (videoInput) videoInput.value = '';
    if (fileInput) fileInput.value = '';
    const published = !!(listing && listing.status === 'published');
    setText('#listingFormTitle', listing ? 'Edit listing' : 'Upload a product');
    $('#listingTitle').value = listing ? listing.title : '';
    const currentCategory = listing ? normalizeCategory(listing.category) : '';
    $('#listingCategory').value = currentCategory && CATEGORIES.indexOf(currentCategory) >= 0 ? currentCategory : '';
    $('#listingFormat').value = listing ? (listing.format || '') : '';
    $('#listingPrice').value = listing && listing.price != null ? listing.price : '';
    $('#listingTagline').value = listing ? (listing.tagline || '') : '';
    $('#listingDescription').value = listing ? (listing.description || '') : '';
    $('#listingIncludes').value = listing && Array.isArray(listing.includes) ? listing.includes.join('\n') : '';
    $('#listingCommercial').checked = !!(listing && listing.commercial);
    if (savePublishBtn) savePublishBtn.textContent = published ? 'Update listing' : 'Publish listing';
    if (saveDraftBtn) saveDraftBtn.textContent = published ? 'Move to draft' : 'Save draft';
    renderMediaPreviews();
    renderFilePreview();
    updateFeeHint();
    listingForm.hidden = false;
    observeReveals(listingForm);
    if (listingPanel) listingPanel.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
    window.setTimeout(() => {
      const title = $('#listingTitle');
      if (title && !listingForm.hidden) title.focus({ preventScroll: true });
    }, 160);
  }

  function closeEditor() {
    if (state.editor && Array.isArray(state.editor.videos)) {
      state.editor.videos.forEach((v) => { if (v && v.previewUrl) URL.revokeObjectURL(v.previewUrl); });
    }
    if (listingForm) listingForm.hidden = true;
    state.editingId = null;
    state.editor = { images: [], videos: [], file: null };
    clearFormErrors();
  }

  function validateListing(status) {
    if ((status === 'published' || !state.editingId) && !hasPaymentMethod()) {
      toast('Add a payment method', 'Add a payment method in your profile before you upload or submit a product.', 'info');
      return null;
    }
    clearFormErrors();
    const title = ($('#listingTitle').value || '').trim().replace(/\s+/g, ' ');
    const category = normalizeCategory($('#listingCategory').value || '');
    const format = ($('#listingFormat').value || '').trim();
    const priceRaw = ($('#listingPrice').value || '').trim();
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
              if (priceRaw === '' || !Number.isFinite(price) || price < 0 || price > 1000000 || Math.round(price) !== price) fail('listingPrice', 'listingPriceError', 'Enter a whole number price, from 0 to 1,000,000.');
      if (tagline.length < 8) fail('listingTagline', 'listingTaglineError', 'Add a short tagline with at least 8 characters.');
      if (description.length < 20) fail('listingDescription', 'listingDescriptionError', 'Add a description with at least 20 characters.');
      if (isDigitalCategory(category) && !state.editor.file) fail('listingFile', 'listingFileError', 'Add a digital file before you publish. You can save a draft without a file.');
    } else {
              if (priceRaw !== '' && (!Number.isFinite(Number(priceRaw)) || Number(priceRaw) < 0 || Math.round(Number(priceRaw)) !== Number(priceRaw))) fail('listingPrice', 'listingPriceError', 'Enter a whole number price.');
    }

    if (firstInvalid) { firstInvalid.focus(); return null; }
    const price = priceRaw === '' ? 0 : Math.round(Number(priceRaw));
    return {
      title, category, format: format || 'Digital download', price, tagline, description,
      includes, commercial, images: state.editor.images.slice(), videos: state.editor.videos.slice(),
      file: state.editor.file ? { name: state.editor.file.name, size: state.editor.file.size, type: state.editor.file.type || '' } : null
    };
  }

  function setListingError(fields) {
    const map = { title: ['listingTitle', 'listingTitleError'], category: ['listingCategory', 'listingCategoryError'], format: ['listingFormat', 'listingFormatError'], price: ['listingPrice', 'listingPriceError'], tagline: ['listingTagline', 'listingTaglineError'], description: ['listingDescription', 'listingDescriptionError'], image: ['listingImages', 'listingImagesError'], images: ['listingImages', 'listingImagesError'], videos: ['listingVideos', 'listingVideosError'], file: ['listingFile', 'listingFileError'] };
    let first = null;
    Object.keys(fields || {}).forEach((key) => {
      const pair = map[key];
      if (!pair) return;
      setFieldError(pair[0], pair[1], fields[key]);
      if (!first) first = $('#' + pair[0]);
    });
    if (first && first.focus) first.focus();
  }

  async function saveListing(status) {
    const data = validateListing(status);
    if (!data) return;
    const form = new FormData();
    form.append('title', data.title);
    form.append('category', data.category);
    form.append('format', data.format);
    form.append('price', String(data.price));
    form.append('tagline', data.tagline);
    form.append('description', data.description);
    form.append('includes', (data.includes || []).join('\n'));
    form.append('commercial', data.commercial ? 'true' : 'false');
    form.append('status', status);
    const editor = state.editor;
    const imagePlan = [];
    let newImageIndex = 0;
    (editor.images || []).forEach((item, idx) => {
      if (item && item.url) { imagePlan.push(item.url); return; }
      if (item && item.data) {
        try {
          const parts = item.data.split(',');
          const mime = (parts[0].match(/data:([^;]+)/) || [])[1] || 'image/jpeg';
          const bin = atob(parts[1] || '');
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
          const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
          form.append('imageFile', new File([bytes], 'photo-' + (idx + 1) + '.' + ext, { type: mime }));
          imagePlan.push({ new: newImageIndex });
          newImageIndex += 1;
        } catch (err) { /* skip unreadable image */ }
      }
    });
    form.append('imagePlan', JSON.stringify(imagePlan));
    const videoPlan = [];
    let newVideoIndex = 0;
    (editor.videos || []).forEach((item) => {
      if (item && item.url) { videoPlan.push(item.url); return; }
      if (item && item.file) {
        form.append('videoFile', item.file, item.name || ('video-' + (newVideoIndex + 1)));
        videoPlan.push({ new: newVideoIndex });
        newVideoIndex += 1;
      }
    });
    form.append('videoPlan', JSON.stringify(videoPlan));
    if (editor.file && editor.file.raw) form.append('file', editor.file.raw, editor.file.name);
    else if (editor.file) form.append('keepFile', '1');
    const editing = !!state.editingId;
    if (savePublishBtn) savePublishBtn.disabled = true;
    if (saveDraftBtn) saveDraftBtn.disabled = true;
    try {
      if (editing) await api.upload('PATCH', '/api/seller/products/' + encodeURIComponent(state.editingId), form);
      else await api.upload('POST', '/api/seller/products', form);
      closeEditor();
      await loadOverview();
      if (status === 'published') toast('Listing sent for review', '“' + data.title + '” will go live after an admin approves it.', 'success');
      else toast('Saved to drafts', '“' + data.title + '” is saved as a draft.', 'success');
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length) setListingError(err.fields);
      else toast('Could not save listing', err.message || 'Try again.', 'info');
    } finally {
      if (savePublishBtn) savePublishBtn.disabled = false;
      if (saveDraftBtn) saveDraftBtn.disabled = false;
    }
  }

  async function publishExisting(id) {
    if (!hasPaymentMethod()) {
      toast('Add a payment method', 'Add a payment method in your profile before you submit a product.', 'info');
      return;
    }
    try {
      await api.patch('/api/seller/products/' + encodeURIComponent(id) + '/status', { status: 'published' });
      const item = state.listings.find((l) => l.id === id);
      await loadOverview();
      toast('Listing sent for review', '“' + ((item && item.title) || 'Your listing') + '” will go live after an admin approves it.', 'success');
    } catch (err) {
      if (err.fields && err.fields.file) toast('Add a file first', err.fields.file, 'info');
      else toast('Could not send for review', err.message || 'Try again.', 'info');
    }
  }

  async function moveToDraft(id) {
    try {
      await api.patch('/api/seller/products/' + encodeURIComponent(id) + '/status', { status: 'draft' });
      const item = state.listings.find((l) => l.id === id);
      await loadOverview();
      toast('Moved to drafts', '“' + ((item && item.title) || 'Your listing') + '” is hidden from the shop now.', 'info');
    } catch (err) {
      toast('Could not move to draft', err.message || 'Try again.', 'info');
    }
  }

  async function deleteListing(id) {
    const item = state.listings.find((l) => l.id === id);
    if (!item) return;
    showMessage({
      tone: 'info',
      icon: ICON.box,
      title: 'Delete this listing?',
      text: '“' + item.title + '” will be removed from your studio and from the shop for every account. This cannot be undone.',
      actions: [
        {
          label: 'Delete listing', primary: true, onClick: async () => {
            try {
              await api.del('/api/seller/products/' + encodeURIComponent(id));
              if (state.editingId === id) closeEditor();
              await loadOverview();
              toast('Listing deleted', '“' + item.title + '” was removed.', 'success');
            } catch (err) { toast('Could not delete', err.message || 'Try again.', 'info'); }
          }
        },
        { label: 'Keep listing', primary: false }
      ]
    });
  }

  function listingRow(item) {
    const status = item.status === 'published' ? 'published' : item.status === 'pending' ? 'pending' : item.status === 'rejected' ? 'rejected' : 'draft';
    const published = status === 'published';
    const pillClass = status === 'published' ? 'status-published' : status === 'pending' ? 'status-pending' : status === 'rejected' ? 'status-suspended' : 'status-draft';
    const statusLabel = status === 'published' ? 'Published' : status === 'pending' ? 'In review' : status === 'rejected' ? 'Rejected' : 'Draft';
    const theme = themeForCategory(item.category);
    const thumb = item.image
      ? '<span class="listing-thumb theme-' + theme + '"><img src="' + esc(item.image) + '" alt="" loading="lazy" /></span>'
      : '<span class="listing-thumb theme-' + theme + '" aria-hidden="true"><b>' + esc(codeFromTitle(item.title)) + '</b><small>' + esc(item.category) + '</small></span>';
    const fileInfo = item.file && item.file.name
      ? '<span class="listing-file">' + ICON.file + esc(item.file.name) + ' (' + formatBytes(item.file.size) + ')</span>'
      : '<span class="listing-file is-missing">' + ICON.file + 'No file attached yet</span>';
    const reviewLine = status === 'rejected'
      ? '<p class="listing-review-note is-rejected">' + (item.reviewNote ? 'Admin note: ' + esc(item.reviewNote) : 'This listing was rejected by an admin. Edit it and submit it again.') + '</p>'
      : status === 'pending' ? '<p class="listing-review-note">Waiting for admin review. It will go live after approval.</p>' : '';
    const actionBtn = published
      ? '<button class="btn btn-ghost" type="button" data-unpublish-listing="' + esc(item.id) + '">Move to draft</button>'
      : status === 'pending'
        ? ''
        : '<button class="btn btn-primary" type="button" data-publish-listing="' + esc(item.id) + '"' + (item.file || !isDigitalCategory(item.category) ? '' : ' disabled title="Add a file in Edit before sending for review"') + '>' + (status === 'rejected' ? 'Resubmit for review' : 'Submit for review') + '</button>';
    return '<article class="listing-row">' + thumb +
      '<div class="listing-main">' +
        '<div class="listing-title-row"><strong>' + esc(item.title) + '</strong><span class="status-pill ' + pillClass + '">' + statusLabel + '</span></div>' +
        '<span class="listing-meta">' + esc(item.category) + ' · ' + esc(item.format || 'Digital download') + ' · ' + formatPKR(item.price) + '</span>' +
        fileInfo + reviewLine +
        '<div class="listing-actions">' +
          '<button class="btn btn-ghost" type="button" data-edit-listing="' + esc(item.id) + '">Edit</button>' +
          actionBtn +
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
      el.innerHTML = '<div class="seller-empty"><span class="seller-empty-icon" aria-hidden="true">' + ICON.box + '</span><div><strong>No listings yet</strong><p>Use the Upload product button above to add your first item. Save it as a draft while you work, then submit it for admin review to go live.</p></div></div>';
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
    const STATUS_LABEL = { pending: 'Payment pending', paid: 'Paid', refunded: 'Refunded', cancelled: 'Cancelled' };
    const REASON_LABEL = { not_as_described: 'Not as described', file_missing: 'File missing', file_broken: 'File will not open', wrong_item: 'Wrong item or quantity', not_delivered: 'File not delivered' };
    const CASE_STATUS_LABEL = { help: 'Help request', open: 'Case open', resolved: 'Resolved', refunded: 'Refunded', declined: 'Declined', closed: 'Closed' };
    function caseHtml(order) {
      const c = order.case;
      if (!c) return '';
      const active = c.status === 'help' || c.status === 'open';
      const parts = [];
      parts.push('<div class="case-box-head"><strong>' + esc(CASE_STATUS_LABEL[c.status] || c.status) + '</strong><span class="status-pill ' + (active ? 'status-suspended' : 'status-draft') + '">' + esc(REASON_LABEL[c.reason] || c.reason) + '</span></div>');
      parts.push('<p><b>Buyer note:</b> ' + esc(c.details || '') + '</p>');
      if (c.sellerReply) parts.push('<p><b>Your reply:</b> ' + esc(c.sellerReply) + '</p>');
      if (c.resolutionNote) parts.push('<p><b>Result:</b> ' + esc(c.resolutionNote) + '</p>');
      if (active) {
        parts.push('<textarea id="caseNote-' + esc(c.id) + '" maxlength="600" placeholder="Write a reply or a short note for the buyer. A note is needed to resolve or refund."></textarea>');
        if (order.status === 'paid') parts.push('<input class="case-amount" id="caseAmount-' + esc(c.id) + '" type="number" min="1" step="1" inputmode="numeric" placeholder="Refund amount in PKR (leave empty for a full refund)" />');
        parts.push('<div class="case-box-actions">' +
          '<button class="btn btn-ghost" type="button" data-case-action="reply" data-case-id="' + esc(c.id) + '">Send reply</button>' +
          '<button class="btn btn-primary" type="button" data-case-action="resolve" data-case-id="' + esc(c.id) + '">Mark resolved</button>' +
          (order.status === 'paid' || order.status === 'pending' ? '<button class="btn btn-ghost" type="button" data-case-action="refund" data-case-id="' + esc(c.id) + '">' + (order.status === 'paid' ? 'Refund' : 'Cancel order') + '</button>' : '') +
        '</div>');
      }
      return '<div class="case-box">' + parts.join('') + '</div>';
    }
    el.innerHTML = rows.map(({ email, order, name }) => {
      const status = order.status || 'pending';
      const pillClass = status === 'paid' ? 'status-active' : status === 'pending' ? 'status-draft' : 'status-suspended';
      const items = Array.isArray(order.items) ? order.items : [];
      const titles = items.map((it) => it.title).filter(Boolean).join(', ');
      const hasActiveCase = !!(order.case && (order.case.status === 'help' || order.case.status === 'open'));
      let action = '';
      if (status === 'pending') {
        action = '<button class="btn btn-primary" type="button" data-verify-order="' + esc(order.id) + '">Verify payment</button>' +
          '<button class="btn btn-ghost" type="button" data-decline-order="' + esc(order.id) + '">Decline</button>';
      } else if (status === 'paid' && !hasActiveCase) {
        action = '<button class="btn btn-ghost" type="button" data-refund-order="' + esc(order.id) + '" data-order-email="' + esc(email) + '">Refund</button>';
      }
      const refLine = order.paymentRef ? ' · Ref: ' + esc(order.paymentRef) : '';
      const pct = Number(order.feePercent != null ? order.feePercent : state.feePercent);
      const refunded = Number(order.refundAmount) || 0;
      const feeLine = status === 'paid'
        ? (refunded > 0 ? 'Refunded ' + formatPKR(refunded) + ' · ' : '') + 'Fee ' + esc(String(Number(pct.toFixed(2)))) + '%: -' + formatPKR(order.platformFee) + ' · You earn ' + formatPKR(order.sellerEarning)
        : status === 'refunded' ? 'Refunded: no platform fee and no seller earning.' : '';
      return '<article class="seller-row">' +
        '<div class="seller-row-main">' +
          '<div class="seller-row-top"><strong>#' + esc(order.id) + '</strong><span class="status-pill ' + pillClass + '">' + STATUS_LABEL[status] + '</span>' + (order.payment ? '<span class="listing-meta">' + esc(order.payment) + '</span>' : '') + '</div>' +
          '<p>' + esc(order.date || '') + ' · ' + esc(name) + ' (' + esc(email) + ')' + refLine + (titles ? ' · ' + esc(titles) : '') + '</p>' +
          (feeLine ? '<p class="listing-meta">' + feeLine + '</p>' : '') +
        '</div>' +
        '<div class="seller-row-side"><b class="seller-row-total">' + formatPKR(order.total) + '</b>' + action + '</div>' +
        caseHtml(order) +
      '</article>';
    }).join('');
  }

  async function setOrderStatus(id, status) {
    try {
      await api.patch('/api/seller/orders/' + encodeURIComponent(id) + '/status', { status });
      await loadOverview();
      if (status === 'paid') toast('Payment verified', 'Order #' + id + ' is marked as paid. The buyer can now download the files.', 'success');
      else if (status === 'refunded') toast('Order refunded', 'Order #' + id + ' is marked as refunded.', 'success');
      else toast('Order declined', 'Order #' + id + ' is cancelled.', 'info');
    } catch (err) {
      toast('Could not update order', err.message || 'Try again.', 'info');
    }
  }

  function verifyOrder(id) { setOrderStatus(id, 'paid'); }

  function declineOrder(id) {
    const row = flattenOrders().find((x) => x.order.id === id);
    const total = row ? formatPKR(row.order.total) : '';
    showMessage({
      tone: 'info',
      icon: ICON.bag,
      title: 'Decline order #' + id + '?',
      text: 'The order will be marked as cancelled for ' + total + ' and the buyer will not be able to download its files.',
      actions: [
        { label: 'Decline order', primary: true, onClick: () => setOrderStatus(id, 'cancelled') },
        { label: 'Keep order', primary: false }
      ]
    });
  }

  function refundOrder(email, id) {
    const row = flattenOrders().find((x) => x.order.id === id);
    const total = row ? formatPKR(row.order.total) : '';
    showMessage({
      tone: 'info',
      icon: ICON.bag,
      title: 'Refund order #' + id + '?',
      text: 'The order of ' + total + ' will be marked as refunded on the buyer profile. Downloads will lock, and the platform fee and seller earning are removed.',
      actions: [
        { label: 'Refund order', primary: true, onClick: () => setOrderStatus(id, 'refunded') },
        { label: 'Keep order', primary: false }
      ]
    });
  }

  async function runCaseAction(caseId, action, note, amount) {
    try {
      await api.post('/api/seller/cases/' + encodeURIComponent(caseId) + '/action', { action: action, note: note || '', amount: action === 'refund' ? amount : undefined });
      await loadOverview();
      if (action === 'refund') {
        const after = flattenOrders().find((x) => x.order.case && x.order.case.id === caseId);
        const status = after ? after.order.status : '';
        if (status === 'cancelled') toast('Order cancelled', 'The pending order is cancelled and the buyer cannot download files.', 'success');
        else if (status === 'paid') toast('Partial refund recorded', 'The order stays open, downloads still work, and the fee and earning adjust to the amount kept.', 'success');
        else toast('Order refunded', 'Downloads are locked. No platform fee applies to a refunded order.', 'success');
      } else if (action === 'resolve') toast('Request resolved', 'The buyer will see your note on the order.', 'success');
      else toast('Reply sent', 'The buyer will see your reply on the order.', 'success');
    } catch (err) {
      toast('Could not update request', err.message || 'Try again.', 'info');
    }
  }

  /* ---------- Buyers ---------- */
  function renderBuyers() {
    const el = $('#sellerBuyers');
    if (!el) return;
    const users = state.buyers;
    const buyerTotal = users.filter((u) => u.role === 'buyer').length;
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
    const u = state.buyers.find((x) => x.email === email);
    if (!u || u.role === 'seller' || (state.user && state.user.email === email)) return;
    showMessage({
      tone: 'info',
      icon: ICON.users,
      title: 'Suspend this buyer?',
      text: u.name + ' (' + u.email + ') will not be able to sign in. Their orders stay on record, and you can reactivate the account at any time.',
      actions: [
        {
          label: 'Suspend account', primary: true, onClick: async () => {
            try {
              await api.post('/api/seller/buyers/' + encodeURIComponent(email) + '/suspend');
              await loadOverview();
              toast('Buyer suspended', u.name + ' cannot sign in now.', 'success');
            } catch (err) { toast('Could not suspend', err.message || 'Try again.', 'info'); }
          }
        },
        { label: 'Cancel', primary: false }
      ]
    });
  }

  async function reactivateBuyer(email) {
    try {
      await api.post('/api/seller/buyers/' + encodeURIComponent(email) + '/reactivate');
      await loadOverview();
      toast('Buyer reactivated', 'The account can sign in again.', 'success');
    } catch (err) {
      toast('Could not reactivate', err.message || 'Try again.', 'info');
    }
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

    if (target.closest('#becomeSellerBtn')) {
      if (!state.user) return;
      api.post('/api/me/become-seller').then(async () => {
        await loadOverview();
        toast('Seller account ready', 'Your account can now upload products and manage buyers.', 'success');
        if (listingPanel) listingPanel.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
      }).catch((err) => toast('Could not become a seller', err.message || 'Try again.', 'info'));
      return;
    }

    if (target.closest('#newListingBtn') || target.closest('[data-new-listing]')) { openEditor(null); return; }
    if (target.closest('#listingCloseBtn') || target.closest('#listingCancelBtn')) { closeEditor(); return; }

    const editBtn = target.closest('[data-edit-listing]');
    if (editBtn) {
      const item = state.listings.find((l) => l.id === editBtn.getAttribute('data-edit-listing'));
      if (item) openEditor(item);
      return;
    }

    const publishBtn = target.closest('[data-publish-listing]');
    if (publishBtn) { publishExisting(publishBtn.getAttribute('data-publish-listing')); return; }

    const unpublishBtn = target.closest('[data-unpublish-listing]');
    if (unpublishBtn) { moveToDraft(unpublishBtn.getAttribute('data-unpublish-listing')); return; }

    const deleteBtn = target.closest('[data-delete-listing]');
    if (deleteBtn) { deleteListing(deleteBtn.getAttribute('data-delete-listing')); return; }

    const verifyBtn = target.closest('[data-verify-order]');
    if (verifyBtn) { verifyOrder(verifyBtn.getAttribute('data-verify-order')); return; }

    const declineBtn = target.closest('[data-decline-order]');
    if (declineBtn) { declineOrder(declineBtn.getAttribute('data-decline-order')); return; }

    const refundBtn = target.closest('[data-refund-order]');
    if (refundBtn) { refundOrder(refundBtn.getAttribute('data-order-email'), refundBtn.getAttribute('data-refund-order')); return; }

    const caseBtn = target.closest('[data-case-action]');
    if (caseBtn) {
      const caseId = caseBtn.getAttribute('data-case-id');
      const action = caseBtn.getAttribute('data-case-action');
      const input = $('#caseNote-' + caseId);
      const note = input ? input.value.trim() : '';
      if ((action === 'reply' || action === 'resolve') && note.length < 2) {
        toast('Add a note', action === 'reply' ? 'Write a reply for the buyer.' : 'Tell the buyer how you fixed the problem.', 'info');
        if (input) input.focus();
        return;
      }
      if (action === 'refund') {
        const row = flattenOrders().find((x) => x.order.case && x.order.case.id === caseId);
        const total = row ? formatPKR(row.order.total) : '';
        const pendingOrder = row && row.order.status === 'pending';
        const amountEl = $('#caseAmount-' + caseId);
        const amountRaw = amountEl ? amountEl.value.trim() : '';
        let amount = null;
        if (!pendingOrder && amountRaw !== '') {
          amount = Number(amountRaw);
          if (!Number.isFinite(amount) || amount < 1) { toast('Check refund amount', 'Enter a whole amount of 1 or more, or leave it empty for a full refund.', 'info'); if (amountEl) amountEl.focus(); return; }
        }
        const isPartial = amount !== null && row && amount < (Number(row.order.total) || 0) - (Number(row.order.refundAmount) || 0);
        showMessage({
          tone: 'info', icon: ICON.bag, title: pendingOrder ? 'Cancel this order?' : (isPartial ? 'Issue a partial refund?' : 'Refund this order?'),
          text: pendingOrder
            ? 'Order #' + (row ? row.order.id : caseId) + ' will be marked as cancelled for ' + total + '. The buyer cannot download the files.'
            : (isPartial ? 'A refund of ' + formatPKR(amount) + ' will be recorded. The platform fee and your earning adjust to the amount kept.' : 'The order of ' + total + ' will be marked as refunded. Downloads lock, and the platform fee and seller earning are removed.') + (note ? ' Your note is saved for the buyer.' : ''),
          actions: [
            { label: pendingOrder ? 'Cancel order' : 'Refund order', primary: true, onClick: () => runCaseAction(caseId, 'refund', note, amount) },
            { label: 'Keep order', primary: false }
          ]
        });
        return;
      }
      runCaseAction(caseId, action, note, null);
      return;
    }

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
  const listingPriceEl = $('#listingPrice');
  if (listingPriceEl) listingPriceEl.addEventListener('input', updateFeeHint);

  if (listingForm) {
    listingForm.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-media-action]');
      if (!btn) return;
      const kind = btn.dataset.mediaKind === 'videos' ? 'videos' : 'images';
      const list = state.editor[kind];
      const idx = Number(btn.dataset.mediaIndex);
      if (!Array.isArray(list) || !list[idx]) return;
      const action = btn.dataset.mediaAction;
      if (action === 'remove') {
        if (kind === 'videos' && list[idx].previewUrl) URL.revokeObjectURL(list[idx].previewUrl);
        list.splice(idx, 1);
      } else if (action === 'left' && idx > 0) {
        const tmp = list[idx - 1]; list[idx - 1] = list[idx]; list[idx] = tmp;
      } else if (action === 'right' && idx < list.length - 1) {
        const tmp = list[idx + 1]; list[idx + 1] = list[idx]; list[idx] = tmp;
      }
      renderMediaPreviews();
    });
  }

  if (imageInput) {
    imageInput.addEventListener('change', async () => {
      setFieldError('listingImages', 'listingImagesError', '');
      const files = Array.from(imageInput.files || []);
      if (!files.length) return;
      const room = MAX_IMAGES - state.editor.images.length;
      if (room <= 0) {
        setFieldError('listingImages', 'listingImagesError', 'Add up to 20 photos. Remove one to add another.');
        imageInput.value = '';
        return;
      }
      if (files.length > room) setFieldError('listingImages', 'listingImagesError', 'Add up to 20 photos. Remove one to add another.');
      let added = 0;
      for (const file of files.slice(0, room)) {
        if (ALLOWED_IMAGE.indexOf(file.type) < 0) { setFieldError('listingImages', 'listingImagesError', 'Use PNG, JPG or WebP photos.'); continue; }
        if (file.size > IMAGE_MAX) { setFieldError('listingImages', 'listingImagesError', 'Use photos up to 2 MB each.'); continue; }
        try {
          const data = await shrinkImage(file);
          state.editor.images.push({ data: data });
          added += 1;
        } catch (err) {
          setFieldError('listingImages', 'listingImagesError', 'One photo could not be read. Try another file.');
        }
      }
      imageInput.value = '';
      if (added) {
        renderMediaPreviews();
        toast(added === 1 ? 'Photo added' : 'Photos added', added === 1 ? 'Photo ' + state.editor.images.length + ' added.' : added + ' photos added.', 'success');
      }
    });
  }
  if (videoInput) {
    videoInput.addEventListener('change', () => {
      setFieldError('listingVideos', 'listingVideosError', '');
      const files = Array.from(videoInput.files || []);
      if (!files.length) return;
      const room = MAX_VIDEOS - state.editor.videos.length;
      if (room <= 0) {
        setFieldError('listingVideos', 'listingVideosError', 'Add up to 5 videos. Remove one to add another.');
        videoInput.value = '';
        return;
      }
      if (files.length > room) setFieldError('listingVideos', 'listingVideosError', 'Add up to 5 videos. Remove one to add another.');
      let added = 0;
      files.slice(0, room).forEach((file) => {
        if (ALLOWED_VIDEO.indexOf(file.type) < 0) { setFieldError('listingVideos', 'listingVideosError', 'Use MP4, WebM or MOV videos.'); return; }
        if (file.size > VIDEO_MAX) { setFieldError('listingVideos', 'listingVideosError', 'Use videos up to 50 MB each.'); return; }
        state.editor.videos.push({ file: file, name: file.name, size: file.size, previewUrl: URL.createObjectURL(file) });
        added += 1;
      });
      videoInput.value = '';
      if (added) {
        renderMediaPreviews();
        toast(added === 1 ? 'Video added' : 'Videos added', added === 1 ? 'Video ' + state.editor.videos.length + ' added.' : added + ' videos added.', 'success');
      }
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
      state.editor.file = { name: file.name, size: file.size, type: file.type || ext, raw: file };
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

  window.addEventListener('pageshow', (event) => { if (event.persisted) loadOverview(); });

  function renderAll() {
    renderAccount();
    renderGate();
    if (state.user && state.user.role === 'seller') {
      renderPaymentNotice();
      renderStats();
      renderListings();
      renderOrders();
      renderBuyers();
    }
    onScroll();
    observeReveals(document);
  }

  /* ---------- Start ---------- */
  fillCategoryOptions();
  loadOverview();
})();
