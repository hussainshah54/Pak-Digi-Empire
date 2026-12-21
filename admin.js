/* Pak Digi Empire: admin panel logic */
(function () {
  'use strict';

  const api = window.PDEApi;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  const state = {
    user: null,
    overview: null,
    accounts: [],
    products: [],
    orders: [],
    tab: 'overview',
    productFilter: 'all',
    orderFilter: 'all',
    accountSearch: '',
    productSearch: '',
    orderSearch: '',
    rejectingId: null,
    busy: false
  };

  function formatPKR(value) {
    const amount = Number(value) || 0;
    if (window.PDECurrency) return window.PDECurrency.format(amount, 'PKR');
    return 'Rs ' + amount.toLocaleString('en-US');
  }
  function formatDate(value) {
    const d = new Date(value || '');
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  function formatBytes(n) {
    const v = Number(n) || 0;
    if (v >= 1024 * 1024) return (v / (1024 * 1024)).toFixed(1).replace(/\.0$/, '') + ' MB';
    if (v >= 1024) return Math.max(1, Math.round(v / 1024)) + ' KB';
    return v + ' B';
  }
  function initialsOf(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    return (parts.slice(0, 2).map((w) => w.charAt(0)).join('') || 'U').toUpperCase();
  }
  function toast(message, tone) {
    const region = $('#adminToastRegion');
    if (!region) return;
    const el = document.createElement('div');
    el.className = 'admin-toast' + (tone === 'error' ? ' is-error' : '');
    el.textContent = message;
    region.appendChild(el);
    window.setTimeout(() => el.remove(), 3600);
  }

  const STATUS_LABEL = { pending: 'Payment pending', paid: 'Paid', refunded: 'Refunded', cancelled: 'Cancelled' };
  const ORDER_PILL = { pending: 'is-amber', paid: 'is-green', refunded: 'is-red', cancelled: 'is-grey' };

  function productState(p) {
    if (p.status === 'published' && p.reviewStatus === 'approved') return { key: 'approved', label: 'Approved', cls: 'is-green' };
    if (p.status === 'pending') return { key: 'pending', label: 'Pending review', cls: 'is-amber' };
    if (p.status === 'rejected' || p.reviewStatus === 'rejected') return { key: 'rejected', label: 'Rejected', cls: 'is-red' };
    if (p.status === 'published') return { key: 'pending', label: 'Needs approval', cls: 'is-amber' };
    return { key: 'draft', label: 'Draft', cls: 'is-grey' };
  }

  function renderAccount() {
    const label = $('#adminAccountLabel');
    const avatar = $('#adminAccountAvatar');
    const btn = $('#adminAccountBtn');
    if (!label || !avatar || !btn) return;
    if (!state.user) {
      label.textContent = 'Sign in';
      btn.setAttribute('href', 'index.html?auth=signin&next=admin');
      btn.classList.remove('is-user');
      return;
    }
    btn.setAttribute('href', 'profile.html');
    btn.classList.add('is-user');
    label.textContent = String(state.user.name || state.user.email || 'Admin').split(/\s+/)[0];
    avatar.innerHTML = '';
    if (state.user.avatar) {
      const img = document.createElement('img');
      img.src = state.user.avatar;
      img.alt = '';
      avatar.appendChild(img);
    } else {
      avatar.textContent = initialsOf(state.user.name || state.user.email || 'Admin');
    }
  }

  function showGate(kind) {
    const dash = $('#adminDash');
    const out = $('#adminGateSignedOut');
    const no = $('#adminGateForbidden');
    if (dash) dash.hidden = true;
    if (out) out.hidden = kind !== 'signedout';
    if (no) no.hidden = kind !== 'forbidden';
  }
  function showDashboard() {
    if ($('#adminDash')) $('#adminDash').hidden = false;
    if ($('#adminGateSignedOut')) $('#adminGateSignedOut').hidden = true;
    if ($('#adminGateForbidden')) $('#adminGateForbidden').hidden = true;
  }

  function handleAuthError(err) {
    if (err && err.status === 401) showGate('signedout');
    else if (err && err.status === 403) showGate('forbidden');
    else {
      showGate('forbidden');
      const text = $('#adminForbiddenText');
      if (text) text.textContent = (err && err.message) || 'The admin panel could not load. Refresh the page and try again.';
    }
  }

  async function loadAdminData() {
    const data = await Promise.all([
      api.get('/api/admin/overview'),
      api.get('/api/admin/accounts'),
      api.get('/api/admin/products'),
      api.get('/api/admin/orders')
    ]);
    state.overview = data[0] || null;
    state.accounts = Array.isArray(data[1] && data[1].accounts) ? data[1].accounts : [];
    state.products = Array.isArray(data[2] && data[2].products) ? data[2].products : [];
    state.orders = Array.isArray(data[3] && data[3].orders) ? data[3].orders : [];
  }

  async function refreshAll() {
    await loadAdminData();
    renderAll();
  }

  /* ---------- Overview ---------- */
  function renderStats() {
    const host = $('#adminStats');
    if (!host) return;
    const ov = state.overview || {};
    const a = (ov.stats && ov.stats.accounts) || {};
    const p = (ov.stats && ov.stats.products) || {};
    const o = (ov.stats && ov.stats.orders) || {};
    const cards = [
      { label: 'Total sign ups', value: a.totalSignups || 0, small: (a.buyers || 0) + ' buyer' + (Number(a.buyers) === 1 ? '' : 's') + ' and ' + (a.sellers || 0) + ' seller' + (Number(a.sellers) === 1 ? '' : 's'), alert: false },
      { label: 'Accounts suspended', value: a.suspended || 0, small: 'Blocked from sign in', alert: Number(a.suspended) > 0 },
      { label: 'Products', value: p.total || 0, small: (p.published || 0) + ' live and ' + (p.pending || 0) + ' in review', alert: false },
      { label: 'Pending review', value: p.pending || 0, small: 'Need an admin decision', alert: Number(p.pending) > 0 },
      { label: 'Rejected products', value: p.rejected || 0, small: 'Hidden from the shop', alert: false },
      { label: 'Orders', value: o.total || 0, small: (o.paid || 0) + ' paid and ' + (o.pending || 0) + ' pending', alert: false },
      { label: 'Revenue', value: formatPKR(o.revenue || 0), small: 'Paid orders after refunds', alert: false },
      { label: 'Pending payments', value: formatPKR(o.pendingValue || 0), small: (o.pending || 0) + ' unpaid order' + (Number(o.pending) === 1 ? '' : 's'), alert: Number(o.pending) > 0 }
    ];
    host.innerHTML = cards.map((c) =>
      '<div class="admin-stat' + (c.alert ? ' is-alert' : '') + '"><span>' + esc(c.label) + '</span><strong>' + esc(c.value) + '</strong><small>' + esc(c.small) + '</small></div>'
    ).join('');
    const name = state.user && state.user.email ? state.user.email : 'admin';
    const signedAs = $('#adminSignedInAs');
    if (signedAs) signedAs.textContent = 'Signed in as ' + name + '. Totals use the base shop currency (PKR).';
  }

  function renderAttention() {
    const host = $('#adminAttention');
    if (!host) return;
    const ov = state.overview || {};
    const p = (ov.stats && ov.stats.products) || {};
    const o = (ov.stats && ov.stats.orders) || {};
    host.innerHTML =
      '<div class="admin-attention"><span>Product review</span><strong>' + esc(p.pending || 0) + '</strong><p>Products wait for admin approval before they go live in the shop.</p><button class="btn btn-primary" type="button" data-goto-tab="products" data-set-product-filter="pending">Review products</button></div>' +
      '<div class="admin-attention"><span>Payments to check</span><strong>' + esc(o.pending || 0) + '</strong><p>' + esc(formatPKR(o.pendingValue || 0)) + ' in pending orders. Mark a paid order when you check it.</p><button class="btn btn-ghost" type="button" data-goto-tab="orders" data-set-order-filter="pending">Open payments</button></div>' +
      '<div class="admin-attention"><span>Rejected products</span><strong>' + esc(p.rejected || 0) + '</strong><p>Rejected products stay hidden from buyers. Sellers can edit and submit them again.</p><button class="btn btn-ghost" type="button" data-goto-tab="products" data-set-product-filter="rejected">See rejected</button></div>';
  }

  function renderRecentOrders() {
    const host = $('#adminRecentOrders');
    if (!host) return;
    const rows = (state.overview && state.overview.recentOrders) || [];
    if (!rows.length) {
      host.innerHTML = '<div class="admin-empty">No orders yet. New orders will appear here with their payment state and total.</div>';
      return;
    }
    host.innerHTML = '<div class="admin-list">' + rows.map((o) => {
      const status = o.status || 'pending';
      const items = (Array.isArray(o.items) ? o.items : []).map((it) => it.title || '').filter(Boolean).join(', ');
      return '<article class="admin-order-card">' +
        '<div class="admin-order-top"><div class="admin-badges"><strong>#' + esc(o.id) + '</strong><span class="admin-pill ' + (ORDER_PILL[status] || 'is-grey') + '">' + esc(STATUS_LABEL[status] || status) + '</span></div><strong class="admin-order-total">' + esc(formatPKR(o.total)) + '</strong></div>' +
        '<p class="admin-order-meta">' + esc(o.date || formatDate(o.createdAt)) + ' · ' + esc(o.name || '') + ' · ' + esc(o.email || '') + (o.paymentLabel ? ' · ' + esc(o.paymentLabel) : '') + '</p>' +
        (items ? '<p class="admin-order-meta">' + esc(items) + '</p>' : '') +
      '</article>';
    }).join('') + '</div>';
  }

  function renderOverview() {
    renderStats();
    renderAttention();
    renderRecentOrders();
  }

  /* ---------- Products ---------- */
  function renderProductFilters() {
    const host = $('#adminProductFilters');
    if (!host) return;
    const list = state.products;
    const counts = {
      all: list.length,
      pending: list.filter((p) => productState(p).key === 'pending').length,
      approved: list.filter((p) => productState(p).key === 'approved').length,
      rejected: list.filter((p) => productState(p).key === 'rejected').length,
      draft: list.filter((p) => productState(p).key === 'draft').length
    };
    const defs = [['all', 'All'], ['pending', 'Pending review'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['draft', 'Draft']];
    host.innerHTML = defs.map(([key, label]) =>
      '<button class="admin-chip" type="button" data-product-filter="' + key + '" aria-pressed="' + (state.productFilter === key) + '">' + esc(label) + ' <span>' + counts[key] + '</span></button>'
    ).join('');
  }

  function productCard(p) {
    const st = productState(p);
    const img = p.image
      ? '<span class="admin-thumb"><img src="' + esc(p.image) + '" alt="" loading="lazy" /></span>'
      : '<span class="admin-thumb" aria-hidden="true">' + esc((p.title || 'P').charAt(0).toUpperCase()) + '</span>';
    const photoCount = Array.isArray(p.images) ? p.images.length : 0;
    const videoCount = Array.isArray(p.videos) ? p.videos.length : 0;
    const includes = Array.isArray(p.includes) && p.includes.length ? p.includes.join(' · ') : '';
    const fileLine = p.hasFile ? 'Digital file: ' + p.fileName : 'No digital file attached';
    const reviewBox = st.key === 'rejected'
      ? '<div class="admin-review-box"><strong>Rejected by admin.</strong> ' + (p.reviewNote ? esc(p.reviewNote) : 'No reason was added.') + '</div>'
      : st.key === 'pending'
        ? '<div class="admin-review-box is-neutral"><strong>Waiting for review.</strong> This product is hidden from the shop until an admin approves it.</div>'
        : '';
    let actions = '';
    if (st.key === 'draft') {
      actions = '<span class="admin-action-note">The seller has not submitted this draft.</span>';
    } else {
      if (st.key === 'pending' || st.key === 'rejected') {
        actions += '<button class="btn btn-primary" type="button" data-product-action="approve" data-product-id="' + esc(p.id) + '">Approve and publish</button>';
      }
      if (st.key === 'pending' || st.key === 'approved' || st.key === 'rejected') {
        actions += '<button class="btn btn-ghost is-danger" type="button" data-product-action="reject" data-product-id="' + esc(p.id) + '">Reject</button>';
      }
      if (st.key === 'approved') {
        actions += '<button class="btn btn-ghost" type="button" data-product-action="pending" data-product-id="' + esc(p.id) + '">Unpublish</button>';
      }
      if (st.key === 'rejected') {
        actions += '<button class="btn btn-ghost" type="button" data-product-action="pending" data-product-id="' + esc(p.id) + '">Move to pending</button>';
      }
    }
    return '<article class="admin-product-card">' +
      '<div class="admin-product-top">' + img +
        '<div class="admin-product-main">' +
          '<div class="admin-badges"><span class="admin-pill ' + st.cls + '">' + esc(st.label) + '</span><span class="admin-pill is-grey">' + esc(p.category || 'Uncategorized') + '</span></div>' +
          '<h3>' + esc(p.title || 'Untitled product') + '</h3>' +
          '<p class="admin-muted">Seller: ' + esc(p.ownerName || 'Seller') + ' · ' + esc(p.ownerEmail || '') + '</p>' +
          '<div class="admin-product-line"><strong>' + esc(formatPKR(p.price)) + '</strong><span>·</span><span>' + esc(p.format || 'Digital download') + '</span><span>·</span><span>' + esc(photoCount) + ' photo' + (photoCount === 1 ? '' : 's') + ', ' + esc(videoCount) + ' video' + (videoCount === 1 ? '' : 's') + '</span></div>' +
          '<p class="admin-product-extra">' + esc(fileLine) + ' · Updated ' + esc(formatDate(p.updatedAt)) + '</p>' +
          (p.tagline ? '<p class="admin-product-desc">' + esc(p.tagline) + '</p>' : '') +
          (p.description ? '<p class="admin-product-desc">' + esc(p.description) + '</p>' : '') +
          (includes ? '<p class="admin-product-extra">Includes: ' + esc(includes) + '</p>' : '') +
          reviewBox +
          '<div class="admin-product-actions">' + actions + '</div>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderProducts() {
    const host = $('#adminProducts');
    if (!host) return;
    renderProductFilters();
    const q = state.productSearch.trim().toLowerCase();
    const list = state.products.filter((p) => {
      if (state.productFilter !== 'all' && productState(p).key !== state.productFilter) return false;
      if (!q) return true;
      return [p.title, p.ownerEmail, p.ownerName, p.category, p.description].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    if (!list.length) {
      host.innerHTML = '<div class="admin-empty">No products match this view.</div>';
      return;
    }
    host.innerHTML = list.map(productCard).join('');
  }

  /* ---------- Accounts ---------- */
  function renderAccounts() {
    const host = $('#adminAccounts');
    if (!host) return;
    const q = state.accountSearch.trim().toLowerCase();
    const list = state.accounts.filter((a) => {
      if (!q) return true;
      return [a.name, a.email, a.username, a.role, a.status].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    if (!list.length) {
      host.innerHTML = '<div class="admin-empty">No accounts match this search.</div>';
      return;
    }
    host.innerHTML = list.map((a) => {
      const suspended = a.status === 'suspended';
      const badges =
        '<span class="admin-pill ' + (a.role === 'seller' ? 'is-dark' : 'is-grey') + '">' + esc(a.role === 'seller' ? 'Seller' : 'Buyer') + '</span>' +
        '<span class="admin-pill ' + (suspended ? 'is-red' : 'is-green') + '">' + (suspended ? 'Suspended' : 'Active') + '</span>' +
        (a.isAdmin ? '<span class="admin-pill is-amber">Admin</span>' : '');
      const actions = a.isAdmin
        ? '<span class="admin-action-note">This is a protected admin account.</span>'
        : '<button class="btn btn-ghost" type="button" data-account-role="' + esc(a.role === 'seller' ? 'buyer' : 'seller') + '" data-account-id="' + esc(a.id) + '">' + (a.role === 'seller' ? 'Make buyer' : 'Make seller') + '</button>' +
          '<button class="btn btn-ghost' + (suspended ? '' : ' is-danger') + '" type="button" data-account-status="' + (suspended ? 'active' : 'suspended') + '" data-account-id="' + esc(a.id) + '">' + (suspended ? 'Reactivate account' : 'Suspend account') + '</button>';
      return '<article class="admin-account-row">' +
        '<div class="admin-account-top">' +
          '<div class="admin-account-id"><span class="admin-avatar" aria-hidden="true">' + esc(initialsOf(a.name || a.email)) + '</span><div><strong>' + esc(a.name || 'Unnamed account') + '</strong><span>@' + esc(a.username || 'user') + ' · ' + esc(a.email) + '</span></div></div>' +
          '<div class="admin-badges">' + badges + '</div>' +
        '</div>' +
        '<div class="admin-meta-grid">' +
          '<span><b>Country</b>' + esc(a.country || 'Not set') + '</span>' +
          '<span><b>Joined</b>' + esc(formatDate(a.joined)) + '</span>' +
          '<span><b>Listings</b>' + esc(a.listings || 0) + '</span>' +
          '<span><b>Orders</b>' + esc(a.orders || 0) + '</span>' +
          '<span><b>Paid</b>' + esc(formatPKR(a.spent || 0)) + '</span>' +
        '</div>' +
        '<div class="admin-row-actions">' + actions + '</div>' +
      '</article>';
    }).join('');
  }

  /* ---------- Orders and payments ---------- */
  function renderOrderSummary() {
    const host = $('#adminPaymentSummary');
    if (!host) return;
    const o = (state.overview && state.overview.stats && state.overview.stats.orders) || {};
    host.innerHTML =
      '<div><span>Paid revenue</span><strong>' + esc(formatPKR(o.revenue || 0)) + '</strong></div>' +
      '<div><span>Paid orders</span><strong>' + esc(o.paid || 0) + '</strong></div>' +
      '<div><span>Pending value</span><strong>' + esc(formatPKR(o.pendingValue || 0)) + '</strong></div>' +
      '<div><span>Refunded value</span><strong>' + esc(formatPKR(o.refundedValue || 0)) + '</strong></div>';
  }
  function renderOrderFilters() {
    const host = $('#adminOrderFilters');
    if (!host) return;
    const list = state.orders;
    const counts = { all: list.length, pending: 0, paid: 0, refunded: 0, cancelled: 0 };
    list.forEach((o) => { const s = o.status || 'pending'; if (counts[s] !== undefined) counts[s] += 1; });
    const defs = [['all', 'All'], ['pending', 'Pending'], ['paid', 'Paid'], ['refunded', 'Refunded'], ['cancelled', 'Cancelled']];
    host.innerHTML = defs.map(([key, label]) =>
      '<button class="admin-chip" type="button" data-order-filter="' + key + '" aria-pressed="' + (state.orderFilter === key) + '">' + esc(label) + ' <span>' + counts[key] + '</span></button>'
    ).join('');
  }
  function orderCard(o) {
    const status = o.status || 'pending';
    const items = Array.isArray(o.items) ? o.items : [];
    const itemsHtml = items.length
      ? '<ul class="admin-order-items">' + items.map((it) => '<li><span>' + esc(it.title || 'Product') + (it.meta ? ' · ' + esc(it.meta) : '') + '</span><span>' + esc(formatPKR(it.price || 0)) + '</span></li>').join('') + '</ul>'
      : '';
    let actions = '';
    if (status === 'pending') {
      actions = '<button class="btn btn-primary" type="button" data-order-status="paid" data-order-id="' + esc(o.id) + '">Mark paid</button>' +
        '<button class="btn btn-ghost is-danger" type="button" data-order-status="cancelled" data-order-id="' + esc(o.id) + '">Cancel order</button>';
    } else if (status === 'paid') {
      actions = '<button class="btn btn-ghost" type="button" data-order-status="refunded" data-order-id="' + esc(o.id) + '">Refund</button>' +
        '<button class="btn btn-ghost is-danger" type="button" data-order-status="cancelled" data-order-id="' + esc(o.id) + '">Cancel order</button>';
    } else if (status === 'refunded') {
      actions = '<button class="btn btn-ghost" type="button" data-order-status="pending" data-order-id="' + esc(o.id) + '">Open payment again</button>';
    } else {
      actions = '<button class="btn btn-ghost" type="button" data-order-status="paid" data-order-id="' + esc(o.id) + '">Mark paid</button>';
    }
    return '<article class="admin-order-card">' +
      '<div class="admin-order-top"><div class="admin-badges"><strong>#' + esc(o.id) + '</strong><span class="admin-pill ' + (ORDER_PILL[status] || 'is-grey') + '">' + esc(STATUS_LABEL[status] || status) + '</span>' + (o.paymentType ? '<span class="admin-pill is-grey">' + esc(o.paymentType) + '</span>' : '') + '</div><strong class="admin-order-total">' + esc(formatPKR(o.total)) + '</strong></div>' +
      '<p class="admin-order-meta">' + esc(o.date || formatDate(o.createdAt)) + ' · ' + esc(o.name || '') + ' · ' + esc(o.email || '') + '</p>' +
      itemsHtml +
      '<p class="admin-order-meta">Payment: ' + esc(o.paymentLabel || 'Not set') + (o.paymentRef ? ' · Reference: ' + esc(o.paymentRef) : '') + '</p>' +
      '<div class="admin-row-actions">' + actions + '</div>' +
    '</article>';
  }
  function renderOrders() {
    const host = $('#adminOrders');
    if (!host) return;
    renderOrderSummary();
    renderOrderFilters();
    const q = state.orderSearch.trim().toLowerCase();
    const list = state.orders.filter((o) => {
      const status = o.status || 'pending';
      if (state.orderFilter !== 'all' && status !== state.orderFilter) return false;
      if (!q) return true;
      const items = (Array.isArray(o.items) ? o.items : []).map((it) => it.title || '').join(' ');
      return [o.id, o.name, o.email, o.paymentRef, o.paymentLabel, items].join(' ').toLowerCase().indexOf(q) >= 0;
    });
    if (!list.length) {
      host.innerHTML = '<div class="admin-empty">No orders match this view.</div>';
      return;
    }
    host.innerHTML = list.map(orderCard).join('');
  }

  function renderAll() {
    renderOverview();
    renderProducts();
    renderAccounts();
    renderOrders();
    const pc = $('#adminTabProductsCount'); if (pc) pc.textContent = String(state.products.length);
    const ac = $('#adminTabAccountsCount'); if (ac) ac.textContent = String(state.accounts.length);
    const oc = $('#adminTabOrdersCount'); if (oc) oc.textContent = String(state.orders.length);
  }

  function setTab(tab) {
    const valid = ['overview', 'products', 'accounts', 'orders'];
    state.tab = valid.indexOf(tab) >= 0 ? tab : 'overview';
    $$('[data-admin-tab]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.adminTab === state.tab)));
    $$('[data-admin-section]').forEach((s) => { s.hidden = s.dataset.adminSection !== state.tab; });
    try { history.replaceState(null, '', '#' + state.tab); } catch (err) { /* ignore */ }
  }

  /* ---------- Actions ---------- */
  async function reviewProduct(id, action, note) {
    if (state.busy) return;
    state.busy = true;
    try {
      await api.post('/api/admin/products/' + encodeURIComponent(id) + '/review', { action: action, note: note || '' });
      await refreshAll();
      if (action === 'approve') toast('Product approved and published.');
      else if (action === 'reject') toast('Product rejected and hidden from the shop.');
      else toast('Product moved to pending review.');
    } catch (err) {
      toast(err.message || 'Could not update the product.', 'error');
    } finally {
      state.busy = false;
    }
  }

  function openRejectDialog(id) {
    const product = state.products.find((p) => p.id === id);
    const dlg = $('#rejectDialog');
    if (!product || !dlg) return;
    state.rejectingId = id;
    const nameEl = $('#rejectProductName');
    if (nameEl) nameEl.textContent = '“' + (product.title || 'This product') + '” will be hidden from the shop. The seller will see your note.';
    const noteEl = $('#rejectNote');
    if (noteEl) noteEl.value = product.reviewNote || '';
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }
  function closeRejectDialog() {
    const dlg = $('#rejectDialog');
    state.rejectingId = null;
    if (dlg && dlg.open) dlg.close();
  }

  async function updateAccount(id, payload, successMessage) {
    if (state.busy) return;
    state.busy = true;
    try {
      const path = payload.role ? '/api/admin/accounts/' + encodeURIComponent(id) + '/role' : '/api/admin/accounts/' + encodeURIComponent(id) + '/status';
      await api.post(path, payload);
      await refreshAll();
      toast(successMessage);
    } catch (err) {
      toast(err.message || 'Could not update the account.', 'error');
    } finally {
      state.busy = false;
    }
  }

  async function updateOrderStatus(id, status) {
    if (state.busy) return;
    state.busy = true;
    try {
      await api.post('/api/admin/orders/' + encodeURIComponent(id) + '/status', { status: status });
      await refreshAll();
      const label = status === 'paid' ? 'Order marked as paid.' : status === 'refunded' ? 'Order marked as refunded.' : status === 'cancelled' ? 'Order cancelled.' : 'Order moved back to pending.';
      toast(label);
    } catch (err) {
      toast(err.message || 'Could not update the order.', 'error');
    } finally {
      state.busy = false;
    }
  }

  /* ---------- Events ---------- */
  function bindEvents() {
    document.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const tabBtn = target.closest('[data-admin-tab]');
      if (tabBtn) { setTab(tabBtn.dataset.adminTab); return; }

      const gotoBtn = target.closest('[data-goto-tab]');
      if (gotoBtn) {
        if (gotoBtn.dataset.setProductFilter) { state.productFilter = gotoBtn.dataset.setProductFilter; renderProducts(); }
        if (gotoBtn.dataset.setOrderFilter) { state.orderFilter = gotoBtn.dataset.setOrderFilter; renderOrders(); }
        setTab(gotoBtn.dataset.gotoTab);
        return;
      }

      const pFilter = target.closest('[data-product-filter]');
      if (pFilter) { state.productFilter = pFilter.dataset.productFilter; renderProducts(); return; }

      const oFilter = target.closest('[data-order-filter]');
      if (oFilter) { state.orderFilter = oFilter.dataset.orderFilter; renderOrders(); return; }

      const pAction = target.closest('[data-product-action]');
      if (pAction) {
        const id = pAction.dataset.productId;
        const action = pAction.dataset.productAction;
        if (action === 'reject') openRejectDialog(id);
        else reviewProduct(id, action, '');
        return;
      }

      const aRole = target.closest('[data-account-role]');
      if (aRole) {
        const role = aRole.dataset.accountRole;
        updateAccount(aRole.dataset.accountId, { role: role }, role === 'seller' ? 'Account changed to seller.' : 'Account changed to buyer.');
        return;
      }
      const aStatus = target.closest('[data-account-status]');
      if (aStatus) {
        const status = aStatus.dataset.accountStatus;
        updateAccount(aStatus.dataset.accountId, { status: status }, status === 'suspended' ? 'Account suspended.' : 'Account reactivated.');
        return;
      }

      const oStatus = target.closest('[data-order-status]');
      if (oStatus) { updateOrderStatus(oStatus.dataset.orderId, oStatus.dataset.orderStatus); return; }

      const menuBtn = target.closest('#adminMenuToggle');
      if (menuBtn) {
        const nav = $('#adminMobileNav');
        if (!nav) return;
        const open = nav.hidden;
        nav.hidden = !open;
        menuBtn.setAttribute('aria-expanded', String(open));
        return;
      }
      if (target.closest('#adminMobileNav a')) {
        const nav = $('#adminMobileNav');
        const toggle = $('#adminMenuToggle');
        if (nav) nav.hidden = true;
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
      }
    });

    const pSearch = $('#adminProductSearch');
    if (pSearch) pSearch.addEventListener('input', () => { state.productSearch = pSearch.value || ''; renderProducts(); });
    const aSearch = $('#adminAccountSearch');
    if (aSearch) aSearch.addEventListener('input', () => { state.accountSearch = aSearch.value || ''; renderAccounts(); });
    const oSearch = $('#adminOrderSearch');
    if (oSearch) oSearch.addEventListener('input', () => { state.orderSearch = oSearch.value || ''; renderOrders(); });

    const refreshBtn = $('#adminRefreshBtn');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', async () => {
        if (state.busy) return;
        state.busy = true;
        refreshBtn.disabled = true;
        try {
          await refreshAll();
          toast('Admin data refreshed.');
        } catch (err) {
          handleAuthError(err);
        } finally {
          state.busy = false;
          refreshBtn.disabled = false;
        }
      });
    }

    const rejectForm = $('#rejectForm');
    if (rejectForm) {
      rejectForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const id = state.rejectingId;
        const note = ($('#rejectNote') && $('#rejectNote').value) || '';
        closeRejectDialog();
        if (id) reviewProduct(id, 'reject', note);
      });
    }
    const rejectCancel = $('#rejectCancelBtn');
    if (rejectCancel) rejectCancel.addEventListener('click', closeRejectDialog);
    const rejectDialog = $('#rejectDialog');
    if (rejectDialog) rejectDialog.addEventListener('click', (event) => { if (event.target === rejectDialog) closeRejectDialog(); });

    document.addEventListener('keydown', (event) => {
      const nav = $('#adminMobileNav');
      const toggle = $('#adminMenuToggle');
      if (event.key === 'Escape' && nav && !nav.hidden) {
        nav.hidden = true;
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  async function init() {
    bindEvents();
    try {
      const me = await api.get('/api/me');
      state.user = (me && me.user) || null;
    } catch (err) {
      state.user = null;
    }
    renderAccount();
    if (!state.user) { showGate('signedout'); return; }
    try {
      await loadAdminData();
      showDashboard();
      renderAll();
      const hash = String(window.location.hash || '').replace('#', '');
      setTab(hash || 'overview');
    } catch (err) {
      handleAuthError(err);
    }
  }

  init();
})();
