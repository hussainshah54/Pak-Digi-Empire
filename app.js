/* Pak Digi Empire: storefront logic */
(function () {
  'use strict';

  const GIFT_ID = 'content-calendar-2027';
  const GIFT_THRESHOLD = 5000;
  const INITIAL_VISIBLE = 8;
  const CART_KEY = 'pde_cart_v1';
  const WISHLIST_KEY = 'pde_wishlist_v1';
  const COUNTRY_KEY = 'pde_country_v1';
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SALE_PAGE = document.body.classList.contains('sale-page');
  const PRODUCT_PAGE = document.body.classList.contains('product-page');

  const ICON = {
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.2l7.8-7.7 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
    bag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 8h13l1.1 12.2a1 1 0 0 1-1 1.1H5.4a1 1 0 0 1-1-1.1L5.5 8Z"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12L13 2Z"/></svg>',
    shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 5 6v5c0 4.4 2.9 8.4 7 9.8 4.1-1.4 7-5.4 7-9.8V6l-7-3Z"/><path d="m9 12 2.2 2.2L15 10.5"/></svg>',
    file: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7V3Z"/><path d="M14 3v5h5"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5h.01"/></svg>',
    spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c.6 5.2 4.8 9.4 10 10-5.2.6-9.4 4.8-10 10-.6-5.2-4.8-9.4-10-10C7.2 11.4 11.4 7.2 12 2Z" fill="currentColor"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5 21 21"/></svg>',
    emptyBag: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 8h13l1.1 12.2a1 1 0 0 1-1 1.1H5.4a1 1 0 0 1-1-1.1L5.5 8Z"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    user: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.2" r="3.8"/><path d="M4.6 20c1.2-3.5 3.9-5.4 7.4-5.4s6.2 1.9 7.4 5.4"/></svg>',
    download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>'
  };

  /* ---------- Catalog (loaded from the site server) ---------- */
  let PRODUCTS = [];

  const CATEGORY_TREE = [
    { name: 'Art & Design', digital: true, subcategories: [
      { name: 'Digital Art', digital: true }, { name: 'Graphics & Design', digital: true }, { name: 'Photos & Videos', digital: true },
      { name: 'Wallpapers', digital: true }, { name: 'Illustrations', digital: true }, { name: '3D Models', digital: true }
    ] },
    { name: 'Books & Learning', digital: true, subcategories: [
      { name: 'Ebooks', digital: true }, { name: 'Courses', digital: true }, { name: 'Study Guides', digital: true },
      { name: 'Exam Prep', digital: true }, { name: 'Language Learning', digital: true }, { name: 'Teaching Resources', digital: true }
    ] },
    { name: 'Templates & Printables', digital: true, subcategories: [
      { name: 'Templates', digital: true }, { name: 'Invitations & Cards', digital: true }, { name: 'Wedding Invitations', digital: true },
      { name: 'Notion Templates', digital: true }, { name: 'Resume Templates', digital: true }, { name: 'Presentation Templates', digital: true },
      { name: 'Social Media Templates', digital: true }, { name: 'Website Templates', digital: true }, { name: 'Email Templates', digital: true },
      { name: 'Spreadsheets & Trackers', digital: true }, { name: 'Planners & Journals', digital: true }, { name: 'Calendars', digital: true },
      { name: 'Coloring Pages', digital: true }, { name: 'Stickers & Clipart', digital: true }, { name: 'Mockups', digital: true }
    ] },
    { name: 'Web & Code', digital: true, subcategories: [
      { name: 'Browser Extensions', digital: true }, { name: 'Landing Pages', digital: true }, { name: 'Code Snippets', digital: true },
      { name: 'WordPress Themes', digital: true }, { name: 'UI Kits', digital: true }
    ] },
    { name: 'Software & Tools', digital: true, subcategories: [
      { name: 'Digital Tools', digital: true }, { name: 'Apps', digital: true }, { name: 'Websites', digital: true },
      { name: 'Fonts', digital: true }, { name: 'Automations', digital: true }
    ] },
    { name: 'Audio & Music', digital: true, subcategories: [
      { name: 'Music & Audio', digital: true }, { name: 'Sound Effects', digital: true }, { name: 'Audio Presets', digital: true }, { name: 'Voice Packs', digital: true }
    ] },
    { name: 'Business & Marketing', digital: true, subcategories: [
      { name: 'Business Templates', digital: true }, { name: 'Marketing Kits', digital: true }, { name: 'Brand Kits', digital: true }, { name: 'SEO Guides', digital: true }
    ] },
    { name: 'Bundles & Gifts', digital: true, subcategories: [
      { name: 'Bundles', digital: true }, { name: 'Gift Cards', digital: true }
    ] }
  ];
  const CATEGORY_ALIASES = { Tools: 'Digital Tools' };
  const CATEGORIES = ['All'];
  CATEGORY_TREE.forEach((group) => {
    if (CATEGORIES.indexOf(group.name) < 0) CATEGORIES.push(group.name);
    group.subcategories.forEach((sub) => { if (CATEGORIES.indexOf(sub.name) < 0) CATEGORIES.push(sub.name); });
  });
  const MINI_TAG = { Templates: 'Template', Courses: 'Course', 'Ebooks': 'Ebook', 'Digital Tools': 'Tools', Tools: 'Tool', Apps: 'App', Websites: 'Website', 'Graphics & Design': 'Design', 'Photos & Videos': 'Media', 'Music & Audio': 'Audio', Fonts: 'Font', 'Digital Art': 'Art', Bundles: 'Bundle', 'Invitations & Cards': 'Invites', 'Wedding Invitations': 'Invites', 'Gift Cards': 'Gift Card', Wallpapers: 'Wallpaper', 'Browser Extensions': 'Extension', 'Landing Pages': 'Landing', 'Notion Templates': 'Notion', 'Resume Templates': 'Resume', 'Presentation Templates': 'Slides', 'Social Media Templates': 'Social', 'Website Templates': 'Web', 'Email Templates': 'Email', 'Spreadsheets & Trackers': 'Sheet', 'Planners & Journals': 'Planner', Calendars: 'Calendar', 'Coloring Pages': 'Coloring', 'Stickers & Clipart': 'Stickers', 'UI Kits': 'UI Kit', Mockups: 'Mockup', Illustrations: 'Illustration', '3D Models': '3D', 'Study Guides': 'Guide', 'Exam Prep': 'Exam', 'Language Learning': 'Language', 'Teaching Resources': 'Teaching', 'Web & Code': 'Web Code', 'Code Snippets': 'Code', 'WordPress Themes': 'WordPress', 'Automations': 'Automation', 'Audio & Music': 'Audio', 'Sound Effects': 'SFX', 'Audio Presets': 'Preset', 'Voice Packs': 'Voice', 'Business & Marketing': 'Business', 'Business Templates': 'Business', 'Marketing Kits': 'Marketing', 'Brand Kits': 'Brand', 'SEO Guides': 'SEO' };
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
  function groupForCategory(value) {
    const info = categoryInfo(value);
    return info ? info.group : '';
  }
  function isDigitalCategory(value) {
    const info = categoryInfo(value);
    return !!(info && info.digital);
  }
  function categorySearchText(value) {
    const info = categoryInfo(value);
    return info ? info.group + ' ' + info.name : String(value || '');
  }
  function matchesCategory(productCategory, selected) {
    if (selected === 'All') return true;
    const productInfo = categoryInfo(productCategory);
    const selectedName = normalizeCategory(selected);
    const selectedInfo = categoryInfo(selectedName);
    if (!productInfo || !selectedInfo) return productInfo ? productInfo.name === selectedName : false;
    if (selectedName === selectedInfo.group) return productInfo.group === selectedInfo.group;
    return productInfo.name === selectedInfo.name;
  }
  const miniTag = (cat) => MINI_TAG[cat] || String(cat || 'Item').split(/\s+/)[0].replace(/[^A-Za-z0-9]/g, '').slice(0, 9) || 'Item';

  /* ---------- Helpers ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const byId = (id) => PRODUCTS.find((p) => p.id === id);
  const findGiftProduct = () => PRODUCTS.find((p) => p.id === GIFT_ID || /content calendar 2027/i.test(String(p.title || ''))) || null;
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const formatPKR = (n) => {
    if (!window.PDECurrency) return 'Select country';
    if (state.user) {
      const code = state.user.currency || (state.user.country ? window.PDECurrency.currencyFor(state.user.country) : '');
      return window.PDECurrency.format(n, code);
    }
    const guest = state.visitorCountry ? window.PDECurrency.currencyFor(state.visitorCountry) : '';
    return window.PDECurrency.format(n, guest);
  };
  const readStore = (key, fallback) => { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (err) { return fallback; } };
  const writeStore = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* storage can be blocked */ } };
  const itemKey = (item) => item.id + '::' + item.license;
  const licenseLabel = (p, license) => p.licenseIncluded ? 'Commercial license included' : (license === 'commercial' ? 'Commercial license' : 'Personal license');
  const unitPrice = (p, license) => p.licenseIncluded ? p.price : p.price + (license === 'commercial' ? (p.commercialExtra || 0) : 0);
  const normalizeLicense = (p, license) => p.licenseIncluded ? 'commercial' : (license === 'commercial' && p.commercialExtra > 0 ? 'commercial' : 'personal');
  const digitsOf = (value) => String(value == null ? '' : value).replace(/\D/g, '');
  const normalizeSearch = (value) => String(value == null ? '' : value).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['\u2018\u2019`\u00b4]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  function luhnValid(digits) {
    if (!digits || digits.length < 12) return false;
    let sum = 0;
    let double = false;
    for (let i = digits.length - 1; i >= 0; i -= 1) {
      let n = Number(digits.charAt(i));
      if (double) { n *= 2; if (n > 9) n -= 9; }
      sum += n;
      double = !double;
    }
    return sum % 10 === 0;
  }
  function expiryIsFuture(value) {
    const m = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(String(value == null ? '' : value).trim());
    if (!m) return false;
    const month = Number(m[1]);
    const year = 2000 + Number(m[2]);
    const now = new Date();
    return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
  }

  function loadCart() {
    const raw = readStore(CART_KEY, []);
    if (!Array.isArray(raw)) return [];
    const merged = [];
    raw.forEach((entry) => {
      if (!entry || !byId(entry.id) || !Number.isFinite(Number(entry.qty))) return;
      const p = byId(entry.id);
      const license = normalizeLicense(p, entry.license);
      const qty = Math.max(1, Math.min(9, Math.round(Number(entry.qty))));
      const found = merged.find((m) => m.id === p.id && m.license === license);
      if (found) found.qty = Math.max(1, Math.min(9, found.qty + qty));
      else merged.push({ id: p.id, license, qty });
    });
    return merged;
  }

  function loadWishlist() {
    const raw = readStore(WISHLIST_KEY, []);
    if (!Array.isArray(raw)) return [];
    return Array.from(new Set(raw.filter((id) => byId(id))));
  }

  const state = {
    user: null,
    cart: [],
    wishlist: [],
    category: 'All',
    openGroup: '',
    sort: 'rating',
    visitorCountry: readStore(COUNTRY_KEY, '') || '',
    search: '',
    showAll: true,
    modal: { id: null, view: 0, license: 'personal', qty: 1 },
    checkout: null
  };

  /* ---------- Account helpers (server sessions) ---------- */
  const api = window.PDEApi;
  function applyUser(user) {
    state.user = user ? Object.assign({}, user, { role: user.role === 'seller' ? 'seller' : 'buyer' }) : null;
  }
  function syncCheckoutIdentity() {
    if (!state.user || !state.checkout) return;
    const d = state.checkout.data;
    if (!d.email) d.email = state.user.email;
    if (!d.name) d.name = state.user.name;
  }

  /* ---------- Cover art (pure CSS/HTML) ---------- */
  const winBar = (title, tag) => '<div class="win-bar"><span class="dots"><i></i><i></i><i></i></span><em>' + title + '</em>' + (tag ? '<span class="win-tag">' + tag + '</span>' : '') + '</div>';

  function productImages(p) {
    const list = Array.isArray(p && p.images) ? p.images.filter((x) => typeof x === 'string' && x) : [];
    if (!list.length && p && typeof p.image === 'string' && p.image) list.push(p.image);
    return list;
  }
  function productVideos(p) {
    return Array.isArray(p && p.videos) ? p.videos.filter((x) => typeof x === 'string' && x) : [];
  }
  function productMedia(p) {
    const media = productImages(p).map((src, i) => ({ type: 'image', src: src, label: i === 0 ? 'Cover' : 'Photo ' + (i + 1) }));
    productVideos(p).forEach((src, i) => media.push({ type: 'video', src: src, label: 'Video ' + (i + 1) }));
    return media;
  }
  function mediaMainHtml(p, item, index) {
    if (!item) return '';
    if (item.type === 'video') return '<div class="pm-video-wrap"><video class="pm-video" controls playsinline preload="metadata" src="' + esc(item.src) + '"></video></div>';
    return '<div class="pm-photo-wrap"><img class="pm-photo" src="' + esc(item.src) + '" alt="' + esc(p.title) + ' preview ' + (index + 1) + '" /></div>';
  }
  function mediaThumbHtml(m, i, active) {
    const inner = m.type === 'video'
      ? '<span class="pm-thumb-media pm-thumb-video"><video muted playsinline preload="metadata" src="' + esc(m.src) + '"></video><span class="pm-play" aria-hidden="true">▶</span></span>'
      : '<span class="pm-thumb-media"><img src="' + esc(m.src) + '" alt="" loading="lazy" /></span>';
    return '<button class="pm-thumb" type="button" data-pm-view="' + i + '" aria-pressed="' + (active === i) + '" aria-label="' + esc(m.label) + '">' + inner + '<span>' + esc(m.label) + '</span></button>';
  }

  function coverArt(p, view) {
    if (view === 1) return insidePreview(p);
    if (view === 2) return vibePreview(p);
    const wrap = (cls, inner) => '<div class="cover-art theme-' + p.theme + ' ' + cls + '" aria-hidden="true">' + inner + '</div>';
    switch (p.cover) {
      case 'notion':
        return wrap('art-notion',
          '<div class="notion-win">' + winBar('Digital Empire OS', 'Notion') +
          '<div class="notion-pane"><div class="notion-side"><b>My Empire</b><span class="on">Dashboard</span><span>Products</span><span>Content</span><span>Finance</span></div>' +
          '<div class="notion-main"><small>Good morning, CEO</small><strong>Your empire at a glance</strong>' +
          '<div class="notion-stats"><div><b>Overview</b><span>Shop</span></div><div><b>Orders</b><span>List</span></div></div>' +
          '<div class="notion-row"><span>Weekly plan</span><em>Setup</em></div><div class="notion-bar"><i></i></div>' +
          '<div class="notion-task"><i></i><span>Publish launch reel</span></div><div class="notion-task"><i></i><span>Send weekly email</span></div></div></div></div>' +
          '<span class="art-tag">Notion template</span>');
      case 'social':
        return wrap('art-social',
          '<div class="social-top"><span>LAUNCH KIT</span><strong>' + p.art.headline + '</strong></div>' +
          '<div class="social-grid"><div class="s-tile s1"><small>New drop</small><b>YOUR<br>BRAND<br>HERE</b></div>' +
          '<div class="s-tile s2"><b>' + p.art.stat + '</b><small>' + p.art.statLabel + '</small></div>' +
          '<div class="s-tile s3"><small>“</small><b>' + p.art.quote + '</b></div></div>' +
          '<span class="art-tag">' + p.art.stat + ' Canva templates</span>');
      case 'ebook':
        return wrap('art-ebook',
          '<div class="ebook-ring"></div><div class="book"><span class="book-kicker">' + p.art.kicker + '</span><h4>' + p.art.titleHtml + '</h4><p>' + p.art.subtitle + '</p><small>Pak Digi Empire</small></div>' +
          '<span class="art-tag">Ebook · PDF</span>');
      case 'course':
        return wrap('art-course',
          '<div class="course-win"><div class="course-screen"><span class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5-13-7.5Z"/></svg></span><div class="course-cap"><b>08</b><span>Brand foundations</span></div></div>' +
          '<div class="course-list"><div class="c-row on"><i></i><span>Welcome to bootcamp</span><em>02:14</em></div><div class="c-row"><i></i><span>Find your brand voice</span><em>14:30</em></div><div class="c-row"><i></i><span>Colour that converts</span><em>18:05</em></div></div></div>' +
          '<span class="art-tag">Course modules</span>');
      case 'pitch':
        return wrap('art-pitch',
          '<div class="p-slide ps3"></div><div class="p-slide ps2"></div>' +
          '<div class="p-slide ps1"><small>' + p.art.kicker + '</small><strong>' + p.art.headline + '</strong>' +
          '<div class="p-bars"><i style="height:34%"></i><i style="height:56%"></i><i style="height:44%"></i><i style="height:76%"></i><i style="height:62%"></i><i style="height:96%"></i></div></div>' +
          '<span class="art-tag">' + p.art.count + ' slides</span>');
      case 'sheet':
        return wrap('art-sheet',
          '<div class="sheet-win"><div class="sheet-head"><b>Finance Tracker</b><span>2027</span></div>' +
          '<div class="sheet-cards"><div><small>Income</small><b>Sheet</b></div><div><small>Saved</small><b>Sheet</b></div></div>' +
          '<div class="sheet-rows"><div class="sheet-row"><span>Template sales</span><b class="plus">Money in</b></div><div class="sheet-row"><span>Course sales</span><b class="plus">Money in</b></div><div class="sheet-row"><span>Design tools</span><b>Money out</b></div></div></div>' +
          '<span class="art-tag">Google Sheets + Excel</span>');
      case 'inbox':
        return wrap('art-inbox',
          '<div class="inbox-stack">' +
          '<div class="mail m1"><span class="mail-ic">01</span><div class="mail-copy"><b>Your launch starts here</b><span>Welcome email · Day 1</span></div><em>Open</em></div>' +
          '<div class="mail m2"><span class="mail-ic">02</span><div class="mail-copy"><b>Doors are open (finally!)</b><span>Launch email · Day 4</span></div><em>Open</em></div>' +
          '<div class="mail m3"><span class="mail-ic">03</span><div class="mail-copy"><b>You left something behind</b><span>Cart email · Hour 2</span></div><em>Open</em></div></div>' +
          '<span class="art-tag">50 plug and play emails</span>');
      case 'calendar': {
        const marks = ['', 'c1', '', '', 'c2', '', 'c3', '', '', '', 'c1', '', 'c2', '', '', 'c3', '', 'c1', '', '', 'c2', '', 'c3', '', 'c1', '', '', 'c2'];
        let cells = '';
        for (let i = 0; i < 28; i++) cells += '<span class="cal-cell ' + marks[i] + '"><i>' + (i + 1) + '</i></span>';
        return wrap('art-calendar',
          '<div class="cal-win"><div class="cal-head"><b>2027</b><span>Content Calendar</span></div><div class="cal-days"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div><div class="cal-grid">' + cells + '</div></div>' +
          '<span class="art-tag">Notion + Google Sheets</span>');
      }
      case 'phone':
        return wrap('art-phone',
          '<div class="phone-panel"><div class="phone-head"><span>@yourbrand</span><b>Growth</b></div>' +
          '<div class="phone-bars"><i style="height:30%"></i><i style="height:42%"></i><i style="height:37%"></i><i style="height:58%"></i><i style="height:68%"></i><i style="height:94%"></i></div>' +
          '<div class="phone-foot"><span>Reach</span><span>Last 30 days</span></div></div>' +
          '<span class="art-tag">Growth blueprint</span>');
      case 'bundle':
        return wrap('art-bundle',
          '<div class="b-card bc1"><small>Ebook</small><b>Playbook</b></div><div class="b-card bc2"><small>Course</small><b>Bootcamp</b></div>' +
          '<div class="b-card bc3"><small>Bundle</small><strong>' + p.art.count + '</strong><span>digital products</span></div>' +
          '<span class="art-tag">One download</span>');
      case 'custom': {
        const coverImage = productImages(p)[0] || '';
        if (coverImage) return wrap('art-custom', '<img class="custom-cover-img" src="' + esc(coverImage) + '" alt="" loading="lazy" /><span class="art-tag">' + esc(p.format) + '</span>');
        return wrap('art-custom art-custom-plain', '<div class="custom-art"><small>' + esc(p.category) + '</small><b>' + esc(p.code) + '</b><strong>' + esc(p.title) + '</strong></div><span class="art-tag">' + esc(p.format) + '</span>');
      }
      default:
        return '';
    }
  }

  function insidePreview(p) {
    return '<div class="cover-art theme-' + p.theme + ' art-inside" aria-hidden="true"><div class="inside-win">' + winBar('Inside preview', p.format.split(' ')[0]) +
      '<div class="inside-body"><small>A look inside</small><h4>' + esc(p.title) + '</h4><ul>' + p.includes.map((item) => '<li><i>✓</i><span>' + esc(item) + '</span></li>').join('') + '</ul></div></div>' +
      '<span class="art-tag">' + esc(p.format) + '</span></div>';
  }

  function vibePreview(p) {
    return '<div class="cover-art theme-' + p.theme + ' art-vibe" aria-hidden="true"><div class="vibe-mark">' + ICON.spark + '</div>' +
      '<div class="vibe-copy"><small>Made for</small><strong>' + esc(p.audience) + '</strong><div class="vibe-chips">' + p.highlights.map((h) => '<span>' + esc(h) + '</span>').join('') + '</div></div>' +
      '<div class="vibe-foot"><span>' + esc(p.format) + '</span><span>Digital download</span></div></div>';
  }

  function miniCover(p) {
    return '<span class="mini-cover theme-' + p.theme + '" aria-hidden="true"><span>' + esc(miniTag(p.category)) + '</span><b>' + esc(p.code) + '</b></span>';
  }

  /* ---------- Pricing ---------- */
  function buildPricing(items) {
    const source = items || state.cart;
    const lines = [];
    source.forEach((entry) => {
      const p = byId(entry.id);
      if (!p) return;
      const license = normalizeLicense(p, entry.license);
      const unit = unitPrice(p, license);
      const qty = Math.min(9, Math.max(1, Math.round(Number(entry.qty) || 1)));
      lines.push({ key: p.id + '::' + license, id: p.id, license, qty, product: p, unit, line: unit * qty });
    });
    const subtotal = lines.reduce((sum, l) => sum + l.unit * l.qty, 0);
    const giftProduct = findGiftProduct();
    const hasCalendar = lines.some((l) => l.id === GIFT_ID || (giftProduct && l.id === giftProduct.id));
    const freeGift = !!giftProduct && subtotal >= GIFT_THRESHOLD && !hasCalendar && lines.length > 0;
    return {
      lines, subtotal, total: subtotal,
      freeGift, hasCalendar, giftProduct,
      remaining: Math.max(0, GIFT_THRESHOLD - subtotal),
      count: lines.reduce((sum, l) => sum + l.qty, 0)
    };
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
      modal.addEventListener('close', updateBodyLock);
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
    if (!modal.open) openDialog(modal);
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

  /* ---------- Static sections ---------- */
  const heroStage = $('#heroStage');
  const bundleStage = $('#bundleStage');
  const tickerTrack = $('#tickerTrack');

  function renderHero() {}
  function renderBundleStage() {}
  function renderTicker() {}

  /* ---------- Shop ---------- */
  const productGrid = $('#productGrid');
  const filterChips = $('#filterChips');
  const resultCount = $('#resultCount');
  const clearFiltersBtn = $('#clearFilters');
  const loadMoreWrap = $('#loadMoreWrap');
  const loadMoreBtn = $('#loadMoreBtn');
  const sortSelect = $('#sortSelect');

  function getFilteredProducts() {
    const tokens = normalizeSearch(state.search).split(' ').filter(Boolean);
    let list = PRODUCTS.filter((p) => matchesCategory(p.category, state.category));
    if (tokens.length) {
      const titleText = (p) => normalizeSearch([p.title, categorySearchText(p.category), p.format].join(' '));
      const titleMatches = list.filter((p) => {
        const haystack = titleText(p);
        return tokens.every((token) => haystack.includes(token));
      });
      if (titleMatches.length) {
        list = titleMatches;
      } else {
        list = list.filter((p) => {
          const haystack = normalizeSearch([p.title, p.tagline, categorySearchText(p.category), p.description, p.format, p.tools].join(' '));
          return tokens.every((token) => haystack.includes(token));
        });
      }
    }
    const sorted = list.slice();
    const byRating = (a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0) ||
      (Number(b.reviewsCount) || 0) - (Number(a.reviewsCount) || 0) ||
      String(a.title || '').localeCompare(String(b.title || ''), 'en', { sensitivity: 'base' });
    switch (state.sort) {
      case 'price-asc': sorted.sort((a, b) => a.price - b.price); break;
      case 'price-desc': sorted.sort((a, b) => b.price - a.price); break;
      case 'newest': sorted.sort((a, b) => b.date - a.date); break;
      default: sorted.sort(byRating);
    }
    return sorted;
  }

  function renderChips() {
    if (!filterChips) return;
    const active = normalizeCategory(state.category);
    const chip = (cat, extraClass) => '<button class="chip' + (extraClass ? ' ' + extraClass : '') + '" type="button" data-category="' + esc(cat) + '" aria-pressed="' + (active === cat) + '">' + esc(cat) + '</button>';
    const groups = CATEGORY_TREE.map((group) => {
      if (!group.subcategories.length) return chip(group.name, 'chip-parent');
      const isOpen = state.openGroup === group.name;
      const subs = group.subcategories.map((sub) => chip(sub.name, 'chip-sub')).join('');
      return '<div class="cat-group' + (isOpen ? ' is-open' : '') + '">' +
        '<div class="cat-parent-row">' + chip(group.name, 'chip-parent') +
          '<button class="cat-toggle" type="button" data-toggle-group="' + esc(group.name) + '" aria-expanded="' + isOpen + '" aria-label="' + (isOpen ? 'Hide ' : 'Show ') + esc(group.name) + ' subcategories">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
          '</button>' +
        '</div>' +
        '<div class="cat-sub">' + subs + '</div>' +
      '</div>';
    }).join('');
    filterChips.innerHTML = chip('All') + groups;
  }

  function ratingInner(p) {
    const count = Number(p.reviewsCount) || 0;
    const rating = Number(p.rating) || 0;
    return rating.toFixed(1) + '(' + count + ')';
  }
  function starsText(rating) {
    const full = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
    return '★'.repeat(full) + '☆'.repeat(5 - full);
  }
  function updateRatingBadges(p) {
    if (!p) return;
    $$('[data-rating-for]').forEach((el) => {
      if (el.dataset.ratingFor === p.id) el.innerHTML = ratingInner(p);
    });
  }

  function productCard(p, index) {
    const saved = state.wishlist.includes(p.id);
    return '<article class="product-card reveal" style="--delay:' + ((index % 3) * 60) + 'ms">' +
      '<div class="product-cover-wrap">' +
        '<button class="product-cover-btn" type="button" data-quickview="' + p.id + '" aria-label="View product: ' + esc(p.title) + '">' + coverArt(p, 0) + '</button>' +
        '<button class="wish-btn' + (saved ? ' active' : '') + '" type="button" data-wish="' + p.id + '" aria-pressed="' + saved + '" aria-label="' + (saved ? 'Remove ' : 'Save ') + esc(p.title) + (saved ? ' from' : ' to') + ' wishlist">' + ICON.heart + '</button>' +
        '<button class="quick-view-btn" type="button" data-quickview="' + p.id + '">View product</button>' +
      '</div>' +
      '<div class="product-info">' +
        '<div class="product-meta"><span>' + esc(p.category) + '</span><span class="rating" data-rating-for="' + esc(p.id) + '">' + ratingInner(p) + '</span></div>' +
        '<h3 class="product-title"><button class="product-title-btn" type="button" data-quickview="' + p.id + '">' + esc(p.title) + '</button></h3>' +
        '<p class="product-tagline">' + esc(p.tagline) + '</p>' +
        '<div class="product-bottom">' +
          '<div class="price"><strong>' + formatPKR(p.price) + '</strong></div>' +
          '<button class="card-add" type="button" data-add="' + p.id + '" aria-label="Add ' + esc(p.title) + ' to cart">' + ICON.plus + ' Add</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderShop() {
    if (!productGrid) return;
    const filtered = getFilteredProducts();

    renderChips();
    if (sortSelect) sortSelect.value = state.sort;

    const hasFilters = state.category !== 'All' || state.search.trim() !== '' || state.sort !== 'rating';
    if (clearFiltersBtn) clearFiltersBtn.hidden = !hasFilters;

    if (!filtered.length) {
      resultCount.textContent = 'No products match your search.';
      productGrid.innerHTML = '<div class="shop-empty"><span class="empty-icon" aria-hidden="true">' + ICON.search + '</span><h3>No products found</h3><p>Try a different word, or clear the filters to see the full shop again.</p><button class="btn btn-primary" type="button" data-clear-filters>Clear filters</button></div>';
      if (loadMoreWrap) loadMoreWrap.hidden = true;
      return;
    }

    resultCount.textContent = 'Showing ' + filtered.length + ' product' + (filtered.length === 1 ? '' : 's');
    productGrid.innerHTML = filtered.map((p, i) => productCard(p, i)).join('');
    if (loadMoreWrap) loadMoreWrap.hidden = true;
    observeReveals(productGrid);
  }

  function clearAllFilters() {
    state.category = 'All';
    state.openGroup = '';
    state.search = '';
    state.sort = 'rating';
    state.showAll = true;
    const searchInput = $('#searchInput');
    const searchClear = $('#searchClear');
    if (searchInput) searchInput.value = '';
    if (searchClear) searchClear.hidden = true;
    if (sortSelect) sortSelect.value = 'rating';
    renderShop();
  }

  /* ---------- Dialogs ---------- */
  const cartDrawer = $('#cartDrawer');
  const wishlistDrawer = $('#wishlistDrawer');
  const productModal = $('#productModal');
  const checkoutModal = $('#checkoutModal');

  function updateBodyLock() {
    const openEl = document.querySelector('dialog[open]');
    document.body.classList.toggle('no-scroll', !!openEl);
    if (toastRegion) {
      const host = openEl || document.body;
      if (toastRegion.parentElement !== host) host.appendChild(toastRegion);
    }
  }

  function closeSearchPanel() {
    const panel = $('#searchPanel');
    const toggle = $('#searchToggle');
    if (panel) panel.hidden = true;
    if (toggle) { toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Search products'); }
  }

  function closeMobileNav() {
    const nav = $('#mobileNav');
    const toggle = $('#menuToggle');
    if (nav) nav.hidden = true;
    if (toggle) { toggle.setAttribute('aria-expanded', 'false'); toggle.setAttribute('aria-label', 'Open menu'); }
  }

  function openDialog(dialog) {
    if (!dialog) return;
    closeSearchPanel();
    closeMobileNav();
    $$('dialog[open]').forEach((d) => { if (d !== dialog) d.close(); });
    if (!dialog.open) dialog.showModal();
    updateBodyLock();
  }

  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', updateBodyLock);
  });

  /* ---------- Accounts ---------- */
  const accountBtn = $('#accountBtn');
  const accountAvatar = $('#accountAvatar');
  const accountLabel = $('#accountLabel');
  const authModal = $('#authModal');
  const authTitle = $('#authTitle');
  const authSub = $('#authSub');
  const signinForm = $('#signinForm');
  const signupForm = $('#signupForm');
  const authTwoFactorForm = $('#authTwoFactorForm');
  const authTabs = authModal ? $('.auth-tabs', authModal) : null;
  let pendingChallenge = null;
  const signupFlow = { step: 1, email: '', token: '', devCode: '' };

  const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || 'friend';
  const initialsOf = (name) => {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    return (parts.slice(0, 2).map((w) => w.charAt(0)).join('') || 'U').toUpperCase();
  };

  function renderAccountButton() {
    if (!accountBtn || !accountAvatar || !accountLabel) return;
    const u = state.user;
    if (u) {
      const photo = typeof u.avatar === 'string' ? u.avatar : '';
      if (photo) accountAvatar.innerHTML = '<img src="' + esc(photo) + '" alt="" />';
      else accountAvatar.textContent = initialsOf(u.name);
    } else accountAvatar.innerHTML = ICON.user;
    accountLabel.textContent = u ? firstName(u.name) : 'Sign in';
    accountBtn.classList.toggle('is-user', !!u);
    accountBtn.setAttribute('aria-label', u ? 'Open your profile for ' + u.name : 'Sign in or create an account');
  }

  function resetPasswordToggles() {
    $$('[data-toggle-password]').forEach((btn) => {
      const input = $('#' + btn.dataset.togglePassword);
      if (input) input.type = 'password';
      btn.textContent = 'Show';
      btn.setAttribute('aria-label', 'Show password');
    });
  }

  function fillCountryOptions() {
    const select = $('#signupCountry');
    if (!select || !window.PDECurrency) return;
    if (select.options.length <= 1) {
      window.PDECurrency.countries.slice().sort((a, b) => (a === 'Other' ? 1 : b === 'Other' ? -1 : a.localeCompare(b, 'en'))).forEach((country) => {
        const opt = document.createElement('option');
        opt.value = country; opt.textContent = country; select.appendChild(opt);
      });
    }
    const hint = $('#signupCurrencyHint');
    if (hint) {
      const update = () => {
        const code = window.PDECurrency.currencyFor(select.value);
        hint.textContent = code ? 'Prices show in ' + code + '.' : 'Select a country to see its currency.';
      };
      if (!select.dataset.currencyBound) { select.dataset.currencyBound = '1'; select.addEventListener('change', update); }
      update();
    }
  }

  function fillVisitorCountry() {
    const select = $('#visitorCountry');
    if (!select || !window.PDECurrency) return;
    const wrap = select.closest('.visitor-country');
    if (select.options.length <= 1) {
      window.PDECurrency.countries.slice().sort((a, b) => (a === 'Other' ? 1 : b === 'Other' ? -1 : a.localeCompare(b, 'en'))).forEach((country) => {
        const opt = document.createElement('option');
        opt.value = country; opt.textContent = country; select.appendChild(opt);
      });
    }
    if (wrap) wrap.hidden = !!state.user;
    if (state.user) return;
    select.value = state.visitorCountry || '';
    if (!select.dataset.countryBound) {
      select.dataset.countryBound = '1';
      select.addEventListener('change', () => {
        state.visitorCountry = select.value;
        writeStore(COUNTRY_KEY, select.value);
        refreshMoneyViews();
      });
    }
  }

  function showSignupStep(step) {
    signupFlow.step = step;
    [1, 2, 3].forEach((n) => { const el = $('#signupStep' + n); if (el) el.hidden = n !== step; });
    if (step === 2) {
      const emailEl = $('#signupCodeEmail');
      if (emailEl) emailEl.textContent = signupFlow.email;
      const dev = $('#signupDevCode');
      if (dev) {
        if (signupFlow.devCode) { dev.textContent = 'Email sending is not set up on this server yet. Your code is ' + signupFlow.devCode + '.'; dev.hidden = false; }
        else { dev.textContent = ''; dev.hidden = true; }
      }
      const code = $('#signupCode');
      if (code) { code.value = ''; window.setTimeout(() => code.focus({ preventScroll: true }), 60); }
    } else if (step === 3) {
      window.setTimeout(() => { const name = $('#signupName'); if (name) name.focus({ preventScroll: true }); }, 60);
    } else if (authModal && authModal.open) {
      window.setTimeout(() => { const email = $('#signupEmail'); if (email) email.focus({ preventScroll: true }); }, 60);
    }
  }

  function resetSignupWizard() {
    signupFlow.step = 1; signupFlow.email = ''; signupFlow.token = ''; signupFlow.devCode = '';
    const dev = $('#signupDevCode'); if (dev) { dev.textContent = ''; dev.hidden = true; }
    showSignupStep(1);
    fillCountryOptions();
  }

  function setAuthTab(tab) {
    const isSignup = tab === 'signup';
    pendingChallenge = null;
    if (authTabs) authTabs.hidden = false;
    if (authModal) $$('.auth-tab', authModal).forEach((btn) => btn.setAttribute('aria-selected', String(btn.dataset.authTab === (isSignup ? 'signup' : 'signin'))));
    if (authTwoFactorForm) { authTwoFactorForm.hidden = true; clearErrors(authTwoFactorForm); }
    if (signinForm) { signinForm.hidden = isSignup; clearErrors(signinForm); }
    if (signupForm) { signupForm.hidden = !isSignup; clearErrors(signupForm); }
    if (isSignup) resetSignupWizard();
    if (authTitle) authTitle.textContent = isSignup ? 'Create your account' : 'Welcome back';
    if (authSub) authSub.textContent = isSignup ? 'Step 1: enter your email, username and password. Step 2: add your name and country.' : 'Sign in to see your saved items, orders and payment methods.';
    resetPasswordToggles();
  }

  function showTwoFactorStep() {
    if (!authTwoFactorForm) return;
    if (authTabs) authTabs.hidden = true;
    if (signinForm) signinForm.hidden = true;
    if (signupForm) signupForm.hidden = true;
    clearErrors(authTwoFactorForm);
    authTwoFactorForm.hidden = false;
    if (authTitle) authTitle.textContent = 'Two step check';
    if (authSub) authSub.textContent = 'Enter the 6 digit code from your authenticator app to finish signing in. A backup code works too.';
    const code = $('#authTwoFactor');
    if (code) { code.value = ''; window.setTimeout(() => code.focus({ preventScroll: true }), 60); }
  }

  async function handleTwoFactorSubmit(event) {
    event.preventDefault();
    if (!authTwoFactorForm) return;
    clearErrors(authTwoFactorForm);
    const codeInput = $('#authTwoFactor');
    const code = (codeInput ? codeInput.value : '').trim();
    if (!code) {
      setError('authTwoFactor', 'authTwoFactorError', 'Enter the code from your authenticator app.');
      if (codeInput) codeInput.focus();
      return;
    }
    if (!pendingChallenge) { setAuthTab('signin'); return; }
    const submitBtn = authTwoFactorForm.querySelector('button[type="submit"]');
    const label = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Checking...'; }
    try {
      const data = await api.post('/api/auth/login/2fa', { challenge: pendingChallenge, code });
      pendingChallenge = null;
      applyUser(data.user);
      if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = label; }
      finishAuth('signin');
    } catch (err) {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = label; }
      if (err.fields && err.fields.code) setError('authTwoFactor', 'authTwoFactorError', err.fields.code);
      else setError('authTwoFactor', 'authTwoFactorError', err.message || 'That code is not correct. Try again.');
      if (codeInput) { codeInput.focus(); codeInput.select(); }
    }
  }

  function focusAuthField(tab) {
    window.setTimeout(() => {
      const field = $(tab === 'signup' ? '#signupEmail' : '#signinEmail');
      if (field) field.focus({ preventScroll: true });
    }, 60);
  }

  function openAuth(tab) {
    if (!authModal) return;
    const which = tab === 'signup' ? 'signup' : 'signin';
    setAuthTab(which);
    openDialog(authModal);
    focusAuthField(which);
  }

  function refreshMoneyViews() {
    fillVisitorCountry();
    renderShop();
    renderCart();
    renderWishlist();
    if (PRODUCT_PAGE) renderProductPage();
    else if (productModal && productModal.open) renderProductModal();
    renderAccountButton();
  }

  function finishAuth(kind) {
    renderAccountButton();
    refreshMoneyViews();
    syncCheckoutIdentity();
    if (authModal && authModal.open) authModal.close();
    if (new URLSearchParams(window.location.search).get('next') === 'seller') {
      window.location.href = 'seller.html';
      return;
    }
    const u = state.user;
    const first = u ? firstName(u.name) : 'friend';
    if (kind === 'signup') {
      showMessage({
        tone: 'success', icon: ICON.user, title: 'Account created',
        text: 'Welcome, ' + first + '. Your account is ready. Open your profile to see your details, orders and payment methods.',
        actions: [
          { label: 'Open your profile', href: 'profile.html', primary: true },
          { label: 'Continue shopping', primary: false }
        ]
      });
      return;
    }
    showMessage({
      tone: 'success', icon: ICON.check, title: 'You’re signed in',
      text: 'Welcome back, ' + first + '. Your orders and saved payment methods are ready on your profile page.',
      actions: [
        { label: 'Open your profile', href: 'profile.html', primary: true },
        { label: 'Continue shopping', primary: false }
      ]
    });
  }

  function showSignupErrors(fields) {
    const map = { email: 'signupEmail', username: 'signupUsername', password: 'signupPassword', code: 'signupCode', name: 'signupName', bio: 'signupBio', country: 'signupCountry', website: 'signupWebsite', terms: 'signupTerms' };
    let first = null;
    Object.keys(fields || {}).forEach((key) => {
      const inputId = map[key];
      if (!inputId) return;
      setError(inputId, inputId + 'Error', fields[key]);
      const input = $('#' + inputId);
      if (!first && input) first = input;
    });
    if (first) first.focus();
  }

  function setSignupBusy(btn, busy, label) {
    if (!btn) return;
    btn.disabled = busy;
    btn.textContent = busy ? (label || 'Please wait...') : btn.dataset.label;
  }

  async function handleSignin(event) {
    event.preventDefault();
    if (!signinForm) return;
    clearErrors(signinForm);
    const email = ($('#signinEmail').value || '').trim().toLowerCase();
    const password = $('#signinPassword').value || '';
    let firstInvalid = null;
    if (!EMAIL_RE.test(email)) { setError('signinEmail', 'signinEmailError', 'Enter a valid email, like you@example.com.'); firstInvalid = firstInvalid || $('#signinEmail'); }
    if (!password) { setError('signinPassword', 'signinPasswordError', 'Enter your password.'); firstInvalid = firstInvalid || $('#signinPassword'); }
    if (firstInvalid) { firstInvalid.focus(); return; }
    const submitBtn = signinForm.querySelector('button[type="submit"]');
    const label = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Signing in...'; }
    try {
      const data = await api.post('/api/auth/login', { email, password });
      if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = label; }
      if (data.twoFactorRequired) {
        pendingChallenge = data.challenge;
        showTwoFactorStep();
        return;
      }
      applyUser(data.user);
      finishAuth('signin');
    } catch (err) {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = label; }
      if (err.fields && err.fields.email) setError('signinEmail', 'signinEmailError', err.fields.email);
      if (err.fields && err.fields.password) setError('signinPassword', 'signinPasswordError', err.fields.password);
      else if (err.code === 'suspended') setError('signinEmail', 'signinEmailError', err.message);
      else if (!err.fields || !err.fields.email) setError('signinPassword', 'signinPasswordError', err.message || 'Sign in failed. Try again.');
      const focusEl = (err.fields && err.fields.email) || err.code === 'suspended' ? $('#signinEmail') : $('#signinPassword');
      if (focusEl) { focusEl.focus(); if (focusEl.type === 'password') focusEl.select(); }
    }
  }

  async function handleSignupStep1() {
    const step = $('#signupStep1');
    if (!step) return;
    clearErrors(step);
    const email = ($('#signupEmail').value || '').trim().toLowerCase();
    const username = ($('#signupUsername').value || '').trim().toLowerCase().replace(/^@+/, '');
    const password = $('#signupPassword').value || '';
    let firstInvalid = null;
    if (!EMAIL_RE.test(email)) { setError('signupEmail', 'signupEmailError', 'Enter a valid email, like you@example.com.'); firstInvalid = firstInvalid || $('#signupEmail'); }
    if (!/^[a-z0-9._]{3,20}$/.test(username)) { setError('signupUsername', 'signupUsernameError', 'Use 3 to 20 letters, numbers, dots or underscores.'); firstInvalid = firstInvalid || $('#signupUsername'); }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) { setError('signupPassword', 'signupPasswordError', 'Use 8 or more characters with a letter and a number.'); firstInvalid = firstInvalid || $('#signupPassword'); }
    if (firstInvalid) { firstInvalid.focus(); return; }
    const btn = $('#signupStartBtn');
    if (btn && !btn.dataset.label) btn.dataset.label = btn.textContent;
    setSignupBusy(btn, true, 'Continuing...');
    try {
      const data = await api.post('/api/auth/signup/start', { email, username, password });
      setSignupBusy(btn, false);
      signupFlow.email = data.email || email;
      signupFlow.token = data.token || '';
      signupFlow.devCode = data.devCode || '';
      if (data.step === 'profile' || signupFlow.token) showSignupStep(3);
      else showSignupStep(2);
    } catch (err) {
      setSignupBusy(btn, false);
      if (err.fields && Object.keys(err.fields).length) showSignupErrors(err.fields);
      else { setError('signupEmail', 'signupEmailError', err.message || 'Could not create the account. Try again.'); const em = $('#signupEmail'); if (em) em.focus(); }
    }
  }

  async function handleSignupStep2() {
    const step = $('#signupStep2');
    if (!step) return;
    clearErrors(step);
    const code = ($('#signupCode').value || '').replace(/\D/g, '');
    if (!/^\d{6}$/.test(code)) {
      setError('signupCode', 'signupCodeError', 'Enter the 6 digit code from your email.');
      const input = $('#signupCode'); if (input) input.focus();
      return;
    }
    const btn = $('#signupVerifyBtn');
    if (btn && !btn.dataset.label) btn.dataset.label = btn.textContent;
    setSignupBusy(btn, true, 'Checking code...');
    try {
      const data = await api.post('/api/auth/signup/verify', { email: signupFlow.email, code });
      setSignupBusy(btn, false);
      signupFlow.token = data.token || '';
      showSignupStep(3);
    } catch (err) {
      setSignupBusy(btn, false);
      if (err.fields && err.fields.code) setError('signupCode', 'signupCodeError', err.fields.code);
      else setError('signupCode', 'signupCodeError', err.message || 'That code is not correct. Try again.');
      const input = $('#signupCode'); if (input) { input.focus(); input.select(); }
    }
  }

  async function handleSignupStep3() {
    const step = $('#signupStep3');
    if (!step) return;
    clearErrors(step);
    const name = ($('#signupName').value || '').trim().replace(/\s+/g, ' ');
    const bio = ($('#signupBio').value || '').trim();
    const country = $('#signupCountry') ? $('#signupCountry').value : '';
    const terms = $('#signupTerms');
    let website = ($('#signupWebsite').value || '').trim();
    let firstInvalid = null;
    if (name.length < 2) { setError('signupName', 'signupNameError', 'Enter your full name.'); firstInvalid = firstInvalid || $('#signupName'); }
    if (!country) { setError('signupCountry', 'signupCountryError', 'Choose your country.'); firstInvalid = firstInvalid || $('#signupCountry'); }
    if (!terms || !terms.checked) { setError('signupTerms', 'signupTermsError', 'Accept the Terms of Use and Privacy Policy to create your account.'); firstInvalid = firstInvalid || terms; }
    if (website) {
      if (!/^https?:\/\//i.test(website)) website = 'https://' + website;
      if (!/^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(website)) { setError('signupWebsite', 'signupWebsiteError', 'Enter a full website link, like https://example.com.'); firstInvalid = firstInvalid || $('#signupWebsite'); }
    }
    if (firstInvalid) { firstInvalid.focus(); return; }
    const btn = $('#signupCompleteBtn');
    if (btn && !btn.dataset.label) btn.dataset.label = btn.textContent;
    setSignupBusy(btn, true, 'Creating account...');
    try {
      const data = await api.post('/api/auth/signup/complete', { email: signupFlow.email, token: signupFlow.token, name, bio, country, website, termsAccepted: true });
      setSignupBusy(btn, false);
      applyUser(data.user);
      if (signupForm) { signupForm.reset(); }
      resetSignupWizard();
      finishAuth('signup');
    } catch (err) {
      setSignupBusy(btn, false);
      if (err.code === 'signup_token' || err.code === 'signup_expired') {
        toast('Sign up expired', err.message || 'Start the sign up again.', 'info');
        signupFlow.token = '';
        showSignupStep(1);
      } else if (err.fields && Object.keys(err.fields).length) showSignupErrors(err.fields);
      else { setError('signupName', 'signupNameError', err.message || 'Could not create the account. Try again.'); const el = $('#signupName'); if (el) el.focus(); }
    }
  }

  function handleSignup(event) {
    event.preventDefault();
    if (!signupForm) return;
    if (signupFlow.step === 1) handleSignupStep1();
    else if (signupFlow.step === 2) handleSignupStep2();
    else handleSignupStep3();
  }

  async function handleSignupResend() {
    if (!signupFlow.email) return;
    const btn = $('#signupResendBtn');
    if (btn) btn.disabled = true;
    try {
      const data = await api.post('/api/auth/signup/resend', { email: signupFlow.email });
      signupFlow.devCode = data.devCode || '';
      showSignupStep(2);
      toast('Code sent', 'Check your inbox for the new code.', 'success');
    } catch (err) {
      toast('Could not resend', err.message || 'Try again in a moment.', 'info');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  /* ---------- Cart ---------- */
  const cartItems = $('#cartItems');
  const cartSummary = $('#cartSummary');
  const cartTotals = $('#cartTotals');
  const cartCount = $('#cartCount');
  const cartTitleCount = $('#cartTitleCount');
  const cartToggle = $('#cartToggle');
  const checkoutBtn = $('#checkoutBtn');

  function saveCart() { writeStore(CART_KEY, state.cart); }

  function syncCartCount() {
    const count = state.cart.reduce((sum, item) => sum + item.qty, 0);
    if (cartCount) { cartCount.textContent = String(count); cartCount.hidden = count === 0; }
    if (cartTitleCount) cartTitleCount.textContent = count ? '(' + count + ')' : '';
    if (cartToggle) cartToggle.setAttribute('aria-label', 'Open cart, ' + count + ' item' + (count === 1 ? '' : 's'));
  }

  function emptyStateHtml(icon, title, text, buttonLabel) {
    return '<div class="empty-state"><span class="empty-icon" aria-hidden="true">' + icon + '</span><h3>' + title + '</h3><p>' + text + '</p>' +
      '<button class="btn btn-primary" type="button" data-close-dialog data-scroll="#shop">' + buttonLabel + '</button></div>';
  }

  function renderCart() {
    if (!cartItems || !cartSummary) return;
    syncCartCount();
    const pricing = buildPricing();
    if (!pricing.lines.length) {
      cartSummary.hidden = true;
      cartItems.innerHTML = emptyStateHtml(ICON.emptyBag, 'Your cart is empty', 'Your next launch starts with one good tool. Explore the shop and find your first step.', 'Explore products');
      return;
    }
    cartSummary.hidden = false;

    const percent = Math.min(100, Math.round((pricing.subtotal / GIFT_THRESHOLD) * 100));
    let giftHtml = '';
    if (pricing.freeGift) {
      giftHtml = '<div class="gift-progress is-unlocked"><p class="pg-text"><strong>Free gift unlocked!</strong> Content Calendar 2027 is in your bag, on us.</p><div class="pg-track"><div class="pg-fill" style="width:100%"></div></div></div>';
    } else if (pricing.hasCalendar && pricing.subtotal >= GIFT_THRESHOLD) {
      giftHtml = '<div class="gift-progress is-unlocked"><p class="pg-text"><strong>Free gift unlocked.</strong> Your Content Calendar 2027 is already in the bag.</p><div class="pg-track"><div class="pg-fill" style="width:100%"></div></div></div>';
    } else if (pricing.giftProduct) {
      giftHtml = '<div class="gift-progress"><p class="pg-text">Add <strong>' + formatPKR(pricing.remaining) + '</strong> more to get <strong>' + esc(pricing.giftProduct.title) + '</strong> free.</p><div class="pg-track"><div class="pg-fill" style="width:' + percent + '%"></div></div></div>';
    }

    let html = giftHtml;
    pricing.lines.forEach((l) => {
      const p = l.product;
      html += '<div class="cart-item">' +
        '<div class="cart-thumb">' + miniCover(p) + '</div>' +
        '<div class="ci-info">' +
          '<div class="ci-top"><strong class="ci-title">' + esc(p.title) + '</strong><button class="text-btn" type="button" data-cart-action="remove" data-key="' + esc(l.key) + '" aria-label="Remove ' + esc(p.title) + ' from cart">Remove</button></div>' +
          '<span class="ci-meta">' + esc(licenseLabel(p, l.license)) + '</span>' +
          '<div class="ci-bottom">' +
            '<div class="qty-stepper" role="group" aria-label="Quantity for ' + esc(p.title) + '">' +
              '<button type="button" data-cart-action="dec" data-key="' + esc(l.key) + '" aria-label="Decrease quantity of ' + esc(p.title) + '">-</button>' +
              '<span aria-live="polite">' + l.qty + '</span>' +
              '<button type="button" data-cart-action="inc" data-key="' + esc(l.key) + '" aria-label="Increase quantity of ' + esc(p.title) + '">+</button>' +
            '</div>' +
            '<span class="ci-price">' + formatPKR(l.line) + '</span>' +
          '</div>' +
        '</div>' +
      '</div>';
    });

    if (pricing.freeGift && pricing.giftProduct) {
      const gift = pricing.giftProduct;
      html += '<div class="cart-gift"><div class="cart-thumb">' + miniCover(gift) + '</div><div class="ci-info">' +
        '<div class="ci-top"><strong class="ci-title">' + esc(gift.title) + '<span class="gift-flag">FREE GIFT</span></strong></div>' +
        '<span class="ci-meta">Personal license · 1 copy</span><div class="ci-bottom"><span class="ci-meta" style="margin-top:0">Yours because your order is over ' + formatPKR(GIFT_THRESHOLD) + '.</span><span class="ci-price free">FREE</span></div></div></div>';
    }
    cartItems.innerHTML = html;

    cartTotals.innerHTML =
      '<div class="summary-row"><span>Subtotal</span><strong>' + formatPKR(pricing.subtotal) + '</strong></div>' +
      '<div class="summary-row"><span>Delivery</span><strong>Digital</strong></div>' +
      (pricing.freeGift ? '<div class="summary-row"><span>Free gift</span><span class="discount">Included</span></div>' : '') +
      '<div class="summary-row total"><span>Total</span><strong>' + formatPKR(pricing.total) + '</strong></div>' +
      '<p class="summary-note">Your download links open after the seller checks your payment.</p>';
    if (checkoutBtn) checkoutBtn.innerHTML = 'Checkout · ' + formatPKR(pricing.total) + ' ' + ICON.arrow;
  }

  function addToCart(id, license, qty) {
    const p = byId(id);
    if (!p) return;
    const safeLicense = normalizeLicense(p, license || (p.licenseIncluded ? 'commercial' : 'personal'));
    const amount = Math.max(1, Math.min(9, Math.round(Number(qty) || 1)));
    const existing = state.cart.find((item) => item.id === id && item.license === safeLicense);
    if (existing) existing.qty = Math.min(9, existing.qty + amount);
    else state.cart.push({ id, license: safeLicense, qty: amount });
    saveCart();
    renderCart();
    toast('Added to cart', '“' + p.title + '” is in your bag.', 'success');
  }

  function handleCartAction(action, key) {
    const index = state.cart.findIndex((item) => itemKey(item) === key);
    if (index < 0) return;
    const item = state.cart[index];
    const p = byId(item.id);
    if (action === 'remove' || (action === 'dec' && item.qty <= 1)) {
      state.cart.splice(index, 1);
      if (p) toast('Removed from cart', '“' + p.title + '” was removed from your bag.', 'info');
    } else if (action === 'inc') {
      if (item.qty >= 9) { toast('Limit reached', 'You can add up to 9 of each product.', 'info'); return; }
      item.qty += 1;
    } else if (action === 'dec') {
      item.qty -= 1;
    }
    saveCart();
    renderCart();
  }

  function openCart() {
    renderCart();
    openDialog(cartDrawer);
  }

  /* ---------- Wishlist ---------- */
  const wishlistCount = $('#wishlistCount');
  const wishlistItems = $('#wishlistItems');
  const wishlistTitleCount = $('#wishlistTitleCount');

  function saveWishlist() { writeStore(WISHLIST_KEY, state.wishlist); }

  function renderWishlist() {
    if (!wishlistItems) return;
    const items = state.wishlist.map(byId).filter(Boolean);
    if (wishlistCount) { wishlistCount.textContent = String(items.length); wishlistCount.hidden = items.length === 0; }
    if (wishlistTitleCount) wishlistTitleCount.textContent = items.length ? '(' + items.length + ')' : '';
    if (!items.length) {
      wishlistItems.innerHTML = emptyStateHtml(ICON.heart, 'Nothing saved yet', 'Tap the heart on any product to keep it here for later.', 'Browse the shop');
      return;
    }
    wishlistItems.innerHTML = items.map((p) =>
      '<div class="cart-item wish-item"><div class="cart-thumb">' + miniCover(p) + '</div><div class="ci-info">' +
        '<div class="ci-top"><button class="ci-title" type="button" data-quickview="' + p.id + '">' + esc(p.title) + '</button><button class="text-btn" type="button" data-wish="' + p.id + '" aria-label="Remove ' + esc(p.title) + ' from wishlist">Remove</button></div>' +
        '<span class="ci-meta">' + esc(p.category) + ' · ' + esc(p.format) + '</span>' +
        '<div class="ci-actions"><span class="ci-price">' + formatPKR(p.price) + '</span><button class="wish-add" type="button" data-add="' + p.id + '" aria-label="Add ' + esc(p.title) + ' to cart">' + ICON.bag + ' Add to cart</button></div>' +
      '</div></div>'
    ).join('');
  }

  function toggleWishlist(id, sourceEl) {
    const p = byId(id);
    if (!p) return;
    const index = state.wishlist.indexOf(id);
    let saved;
    if (index >= 0) { state.wishlist.splice(index, 1); saved = false; }
    else { state.wishlist.push(id); saved = true; }
    saveWishlist();
    $$('.wish-btn[data-wish="' + id + '"]').forEach((btn) => {
      btn.classList.toggle('active', saved);
      btn.setAttribute('aria-pressed', String(saved));
      btn.setAttribute('aria-label', (saved ? 'Remove ' : 'Save ') + p.title + (saved ? ' from' : ' to') + ' wishlist');
      if (saved && btn === sourceEl) { btn.classList.remove('pop'); void btn.offsetWidth; btn.classList.add('pop'); }
    });
    renderWishlist();
    toast(saved ? 'Saved to wishlist' : 'Removed from wishlist', saved ? '“' + p.title + '” is saved for later.' : '“' + p.title + '” was removed from your saved items.', saved ? 'success' : 'info');
  }

  /* ---------- Product detail ---------- */
  const productModalBody = $('#productModalBody');
  const productPageBody = $('#productPageBody');

  function productDetailContent(p, isPage) {
    const titleTag = isPage ? 'h1' : 'h2';
    const metaLine = '<div class="pm-rating"><span>' + esc(p.category) + '</span><span aria-hidden="true">·</span><span>' + esc(p.format) + '</span><span class="rating" data-rating-for="' + esc(p.id) + '">' + ratingInner(p) + '</span></div>';
    const licenseHtml = p.licenseIncluded
      ? '<div class="license-included"><span aria-hidden="true">✓</span><span><strong>Commercial use license included.</strong> Use it for your own brand or for client work.</span></div>'
      : (p.commercialExtra > 0
        ? '<fieldset class="pm-license"><legend>Choose your license</legend><div class="license-options">' +
          '<label class="license-option"><input type="radio" name="license" value="personal"' + (state.modal.license === 'personal' ? ' checked' : '') + ' /><span class="license-dot" aria-hidden="true"></span><span class="license-text"><strong>Personal use</strong><small>For your own projects</small></span></label>' +
          '<label class="license-option"><input type="radio" name="license" value="commercial"' + (state.modal.license === 'commercial' ? ' checked' : '') + ' /><span class="license-dot" aria-hidden="true"></span><span class="license-text"><strong>Commercial use</strong><small>+ ' + formatPKR(p.commercialExtra) + ' · for client work</small></span></label>' +
          '</div></fieldset>'
        : '<div class="license-included"><span aria-hidden="true">✓</span><span><strong>Personal use license.</strong> Use it for your own projects.</span></div>');

    const deliveryTrust = '<li>' + ICON.bolt + ' Download from your orders after the seller checks your payment</li>';
    const extraTrust = '<li>' + ICON.file + ' Works with ' + esc(p.tools) + '</li>';
    const media = productMedia(p);
    const mediaView = media.length ? Math.max(0, Math.min(media.length - 1, Number(state.modal.view) || 0)) : 0;
    const galleryHtml = media.length
      ? '<div class="pm-gallery">' +
          '<div class="pm-stage">' +
            '<div class="pm-main-art" id="pmMainArt">' + mediaMainHtml(p, media[mediaView], mediaView) + '</div>' +
            (media.length > 1
              ? '<button class="pm-nav pm-nav-prev" type="button" data-pm-nav="-1" aria-label="Previous media">&#8249;</button>' +
                '<button class="pm-nav pm-nav-next" type="button" data-pm-nav="1" aria-label="Next media">&#8250;</button>' +
                '<span class="pm-media-count" aria-live="polite">' + (mediaView + 1) + ' / ' + media.length + '</span>'
              : '') +
          '</div>' +
          '<div class="pm-thumbs" role="group" aria-label="Product media">' +
            media.map((m, i) => mediaThumbHtml(m, i, mediaView)).join('') +
          '</div>' +
        '</div>'
      : '<div class="pm-gallery">' +
          '<div class="pm-main-art" id="pmMainArt">' + coverArt(p, state.modal.view) + '</div>' +
          '<div class="pm-thumbs" role="group" aria-label="Product previews">' +
            ['Cover', 'Inside', 'Details'].map((label, i) =>
              '<button class="pm-thumb" type="button" data-pm-view="' + i + '" aria-pressed="' + (state.modal.view === i) + '">' + coverArt(p, i) + '<span>' + label + '</span></button>'
            ).join('') +
          '</div>' +
        '</div>';
    return (isPage ? '' : '<button class="icon-btn pm-close" type="button" data-close-dialog aria-label="Close product details">' + ICON.close + '</button>') +
      galleryHtml +
      '<div class="pm-info">' +
        '<' + titleTag + ' class="pm-title" id="pmTitle">' + esc(p.title) + '</' + titleTag + '>' +
        metaLine +
        '<p class="pm-tagline">' + esc(p.tagline) + '</p>' +
        '<p class="pm-desc">' + esc(p.description) + '</p>' +
        '<div class="pm-price-row"><span class="pm-price" id="pmPrice"></span></div>' +
        '<div class="pm-includes"><h4>What you get</h4><ul>' + p.includes.map((item) => '<li>' + esc(item) + '</li>').join('') + '</ul></div>' +
        licenseHtml +
        '<div class="pm-buy">' +
          '<div class="pm-qty-row"><span class="sr-only" id="pmQtyLabel">Quantity</span><div class="qty-stepper pm-qty" role="group" aria-labelledby="pmQtyLabel">' +
            '<button type="button" data-pm-qty="-1" aria-label="Decrease quantity">-</button><span id="pmQty" aria-live="polite">1</span><button type="button" data-pm-qty="1" aria-label="Increase quantity">+</button>' +
          '</div></div>' +
          '<button class="btn btn-primary pm-add" id="pmAddBtn" type="button"></button>' +
        '</div>' +
        '<ul class="pm-trust">' +
          deliveryTrust +
          '<li>' + ICON.shield + ' Pay by card, JazzCash or EasyPaisa. The seller checks each payment.</li>' +
          extraTrust +
        '</ul>' +
      '</div>' +
      '<section class="pdp-reviews" id="pdpReviews" data-product-id="' + esc(p.id) + '" aria-label="Reviews and ratings">' +
        '<p class="pdp-reviews-empty">Loading reviews...</p>' +
      '</section>';
  }

  function renderProductModal() {
    const p = byId(state.modal.id);
    if (!p || !productModalBody) return;
    productModalBody.innerHTML = productDetailContent(p, false);
    updateModalPrice();
    loadProductReviews(p.id);
  }

  function setHeadTag(selector, createTag, attrs) {
    let el = document.head.querySelector(selector);
    if (!el) {
      el = document.createElement(createTag);
      document.head.appendChild(el);
    }
    Object.keys(attrs).forEach((k) => el.setAttribute(k, attrs[k]));
    return el;
  }
  function updateProductSeo(p) {
    const pageUrl = new URL('product.html?id=' + encodeURIComponent(p.id), window.location.href).href;
    const logoUrl = new URL('Logo.jpeg', window.location.href).href;
    const image = (p.image && /^https?:\/\//i.test(p.image)) ? p.image : logoUrl;
    const rawDesc = String(p.tagline || p.description || ('Buy ' + p.title + ' on Pak Digi Empire.')).replace(/\s+/g, ' ').trim();
    const desc = rawDesc.length > 155 ? rawDesc.slice(0, 152).trimEnd() + '...' : rawDesc;
    document.title = p.title + ': Pak Digi Empire';
    setHeadTag('meta[name="description"]', 'meta', { name: 'description', content: desc });
    setHeadTag('link[rel="canonical"]', 'link', { rel: 'canonical', href: pageUrl });
    setHeadTag('meta[property="og:type"]', 'meta', { property: 'og:type', content: 'product' });
    setHeadTag('meta[property="og:title"]', 'meta', { property: 'og:title', content: p.title + ': Pak Digi Empire' });
    setHeadTag('meta[property="og:description"]', 'meta', { property: 'og:description', content: desc });
    setHeadTag('meta[property="og:url"]', 'meta', { property: 'og:url', content: pageUrl });
    setHeadTag('meta[property="og:image"]', 'meta', { property: 'og:image', content: image });
    setHeadTag('meta[name="twitter:title"]', 'meta', { name: 'twitter:title', content: p.title + ': Pak Digi Empire' });
    setHeadTag('meta[name="twitter:description"]', 'meta', { name: 'twitter:description', content: desc });
    setHeadTag('meta[name="twitter:image"]', 'meta', { name: 'twitter:image', content: image });
    const old = document.getElementById('productJsonLd');
    if (old) old.remove();
    const storeUrl = new URL('./', window.location.href).href;
    const product = {
      '@type': 'Product', name: p.title, sku: p.id, url: pageUrl, mainEntityOfPage: pageUrl,
      description: p.description || p.tagline || '', image: Array.isArray(p.images) && p.images.length ? p.images : [image],
      category: p.category || 'Digital products',
      brand: { '@type': 'Organization', name: 'Pak Digi Empire' },
      offers: { '@type': 'Offer', url: pageUrl, price: String(Number(p.price) || 0), priceCurrency: 'PKR', availability: 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition' }
    };
    if (Number(p.rating) > 0 && Number(p.reviewsCount) > 0) {
      product.aggregateRating = { '@type': 'AggregateRating', ratingValue: String(p.rating), reviewCount: String(p.reviewsCount) };
    }
    const breadcrumb = {
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Store', item: storeUrl },
        { '@type': 'ListItem', position: 2, name: p.title, item: pageUrl }
      ]
    };
    const data = { '@context': 'https://schema.org', '@graph': [product, breadcrumb] };
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'productJsonLd';
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  }
  function renderProductPage() {
    const p = byId(state.modal.id);
    if (!p || !productPageBody) return;
    productPageBody.innerHTML = '<div class="product-modal-inner product-page-card">' + productDetailContent(p, true) + '</div>';
    updateModalPrice();
    updateProductSeo(p);
    const crumb = $('#productCrumb');
    if (crumb) crumb.textContent = p.title;
    loadProductReviews(p.id);
  }

  function reviewDate(value) {
    const d = new Date(value || '');
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  }

  function renderProductReviews(productId, data) {
    const host = document.getElementById('pdpReviews');
    if (!host || host.dataset.productId !== productId) return;
    const reviews = Array.isArray(data.reviews) ? data.reviews : [];
    const count = Number(data.count) || reviews.length;
    const avg = Number(data.rating) || 0;
    let html = '<div class="pdp-reviews-head"><div><p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span> Reviews</p><h3>Ratings and reviews</h3></div>' +
      '<div class="pdp-rating-summary"><strong>' + (count ? avg.toFixed(1) : '0.0') + '</strong><span class="stars" aria-hidden="true">' + starsText(avg) + '</span><span>' + count + ' review' + (count === 1 ? '' : 's') + '</span></div></div>';
    if (data.canReview) {
      const mine = data.myReview;
      const current = mine ? Number(mine.rating) || 5 : 5;
      let options = '';
      for (let n = 5; n >= 1; n -= 1) options += '<option value="' + n + '"' + (n === current ? ' selected' : '') + '>' + n + ' star' + (n === 1 ? '' : 's') + '</option>';
      const heading = mine ? 'Update your review' : 'Write a review';
      const buttonLabel = mine ? 'Update review' : 'Submit review';
      html += '<form class="review-form" id="reviewForm" data-product-id="' + esc(productId) + '" data-editing="' + (mine ? '1' : '0') + '" novalidate>' +
        '<h4>' + heading + '</h4>' +
        '<div class="review-form-row"><div class="field"><label for="reviewRating">Rating</label><div class="select-shell review-select"><select id="reviewRating" name="rating">' + options + '</select><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></div><span class="field-error" id="reviewRatingError" hidden></span></div></div>' +
        '<div class="field"><label for="reviewBody">Your review <em>(optional)</em></label><textarea id="reviewBody" name="body" rows="3" maxlength="600" placeholder="Share what you liked about this product.">' + esc(mine && mine.body ? mine.body : '') + '</textarea><span class="field-error" id="reviewBodyError" hidden></span></div>' +
        '<span class="field-error" id="reviewError" hidden></span>' +
        '<div class="review-form-actions"><button class="btn btn-primary" type="submit">' + buttonLabel + '</button></div>' +
      '</form>';
    }
    if (!reviews.length) {
      html += '<p class="pdp-reviews-empty">No reviews yet.</p>';
    } else {
      html += '<div class="pdp-review-list">' + reviews.map((r) =>
        '<article class="pdp-review-card"><header><div><strong>' + esc(r.name || 'Buyer') + (r.mine ? ' · Your review' : '') + '</strong><span>' + esc(reviewDate(r.createdAt)) + '</span></div>' +
        '<span class="stars" aria-label="Rated ' + (Number(r.rating) || 0) + ' out of 5">' + starsText(r.rating) + '</span></header>' +
        (r.body ? '<p>' + esc(r.body) + '</p>' : '') + '</article>'
      ).join('') + '</div>';
    }
    host.innerHTML = html;
  }

  async function loadProductReviews(productId) {
    const host = document.getElementById('pdpReviews');
    if (!host || host.dataset.productId !== productId) return;
    try {
      const data = await api.get('/api/products/' + encodeURIComponent(productId) + '/reviews');
      if (state.modal.id !== productId) return;
      renderProductReviews(productId, data);
    } catch (err) {
      const fallback = document.getElementById('pdpReviews');
      if (fallback && fallback.dataset.productId === productId) {
        fallback.innerHTML = '<div class="pdp-reviews-head"><div><p class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span> Reviews</p><h3>Ratings and reviews</h3></div></div><p class="pdp-reviews-empty">Reviews could not load. Reload the page to try again.</p>';
      }
    }
  }

  async function handleReviewSubmit(event) {
    event.preventDefault();
    const form = event.target;
    if (!form || form.id !== 'reviewForm') return;
    const productId = form.dataset.productId;
    const ratingEl = $('#reviewRating', form);
    const bodyEl = $('#reviewBody', form);
    const errEl = $('#reviewError', form);
    const rating = Number(ratingEl ? ratingEl.value : 0);
    const body = bodyEl ? bodyEl.value.trim() : '';
    if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      if (errEl) { errEl.textContent = 'Choose a rating from 1 to 5 stars.'; errEl.hidden = false; }
      if (ratingEl) ratingEl.focus();
      return;
    }
    if (body.length > 600) {
      if (errEl) { errEl.textContent = 'Keep your review to 600 characters or less.'; errEl.hidden = false; }
      if (bodyEl) bodyEl.focus();
      return;
    }
    const btn = form.querySelector('button[type="submit"]');
    const editing = form.dataset.editing === '1';
    const submitLabel = editing ? 'Update review' : 'Submit review';
    if (btn) { btn.disabled = true; btn.textContent = 'Saving...'; }
    try {
      const data = await api.post('/api/products/' + encodeURIComponent(productId) + '/reviews', { rating: rating, body: body });
      const p = byId(productId);
      if (p) {
        p.rating = Number(data.rating) || 0;
        p.reviewsCount = Number(data.count) || 0;
        updateRatingBadges(p);
      }
      renderProductReviews(productId, data);
      toast(editing ? 'Review updated' : 'Review posted', 'Thanks for sharing your rating and review.', 'success');
    } catch (err) {
      if (btn) { btn.disabled = false; btn.textContent = submitLabel; }
      if (errEl) { errEl.textContent = err.message || 'Could not save your review. Try again.'; errEl.hidden = false; }
    }
  }

  function showProductPage(id) {
    if (!productPageBody) return;
    const p = byId(id);
    if (!p) {
      productPageBody.innerHTML = '';
      const missing = $('#productNotFound');
      if (missing) missing.hidden = false;
      const crumb = $('#productCrumb');
      if (crumb) crumb.textContent = 'Product not found';
      document.title = 'Product not found: Pak Digi Empire';
      return;
    }
    openProduct(p.id);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function updateModalPrice() {
    const p = byId(state.modal.id);
    if (!p) return;
    const unit = unitPrice(p, state.modal.license);
    const total = unit * state.modal.qty;
    const priceEl = $('#pmPrice');
    const qtyEl = $('#pmQty');
    const addBtn = $('#pmAddBtn');
    if (priceEl) priceEl.textContent = formatPKR(total);
    if (qtyEl) qtyEl.textContent = String(state.modal.qty);
    if (addBtn) addBtn.innerHTML = ICON.bag + ' Add to cart · ' + formatPKR(total);
  }

  function openProduct(id) {
    const p = byId(id);
    if (!p) return;
    state.modal = { id: p.id, view: 0, license: p.licenseIncluded ? 'commercial' : 'personal', qty: 1 };
    if (PRODUCT_PAGE) {
      renderProductPage();
      return;
    }
    renderProductModal();
    if (!productModal) return;
    openDialog(productModal);
    const inner = productModal.querySelector('.product-modal-inner');
    if (inner) inner.scrollTop = 0;
  }

  function setModalView(view) {
    const p = byId(state.modal.id);
    if (!p) return;
    const root = PRODUCT_PAGE ? productPageBody : productModal;
    const media = productMedia(p);
    if (media.length) {
      const total = media.length;
      const next = ((Number(view) || 0) % total + total) % total;
      state.modal.view = next;
      const main = $('#pmMainArt');
      if (main) main.innerHTML = mediaMainHtml(p, media[next], next);
      const count = root ? $('.pm-media-count', root) : null;
      if (count) count.textContent = (next + 1) + ' / ' + total;
    } else {
      state.modal.view = view;
      const main = $('#pmMainArt');
      if (main) main.innerHTML = coverArt(p, view);
    }
    if (root) $$('[data-pm-view]', root).forEach((btn) => btn.setAttribute('aria-pressed', String(Number(btn.dataset.pmView) === state.modal.view)));
  }

  /* ---------- Checkout ---------- */
  const coProgress = $('#coProgress');
  const coGrid = $('#coGrid');
  const coMain = $('#coMain');
  const coSummary = $('#coSummary');
  const freshCheckout = () => {
    const methods = state.user && Array.isArray(state.user.paymentMethods) ? state.user.paymentMethods.filter((pm) => pm && typeof pm.id === 'string') : [];
    const def = methods.find((pm) => pm.default) || methods[0] || null;
    return {
      step: 1,
      data: {
        email: state.user ? state.user.email : '',
        name: state.user ? state.user.name : '',
        phone: state.user && state.user.phone ? state.user.phone : '',
        payment: def ? 'saved:' + def.id : 'card',
        cardName: '', cardNumber: '', expiry: '', cvc: '', wallet: '', reference: '', saveMethod: true
      },
      order: null
    };
  };

  function resetCheckout() { state.checkout = freshCheckout(); }

  function openCheckout() {
    if (!state.cart.length) { toast('Your cart is empty', 'Add a product before you check out.', 'info'); return; }
    resetCheckout();
    openDialog(checkoutModal);
    renderCheckout();
    const inner = checkoutModal.querySelector('.checkout-inner');
    if (inner) inner.scrollTop = 0;
    window.setTimeout(() => { const email = $('#coEmail'); if (email) email.focus({ preventScroll: true }); }, 80);
  }

  function renderCoProgress(step) {
    if (!coProgress) return;
    const labels = ['Details', 'Payment', 'Confirmed'];
    coProgress.innerHTML = labels.map((label, i) => {
      const n = i + 1;
      const cls = n < step ? 'done' : (n === step ? 'active' : '');
      return '<div class="co-step ' + cls + '"><div class="co-step-bar"></div><span class="co-step-label">' + n + '. ' + label + '</span></div>';
    }).join('');
  }

  function summaryItem(p, license, qty, priceHtml, flag) {
    return '<div class="co-sum-item"><div class="co-sum-thumb">' + miniCover(p) + '</div>' +
      '<div class="co-sum-info"><strong>' + esc(p.title) + (flag ? '<span class="gift-flag">GIFT</span>' : '') + '</strong><span>' + esc(licenseLabel(p, license)) + ' × ' + qty + '</span></div>' +
      '<span class="co-sum-price' + (priceHtml === 'FREE' ? ' free' : '') + '">' + priceHtml + '</span></div>';
  }

  function renderOrderSummary() {
    if (!coSummary) return;
    const pricing = buildPricing();
    let html = '<h3 class="co-summary-title">Order summary <span>' + pricing.count + ' item' + (pricing.count === 1 ? '' : 's') + '</span></h3><div class="co-sum-list">';
    pricing.lines.forEach((l) => { html += summaryItem(l.product, l.license, l.qty, formatPKR(l.line), false); });
    if (pricing.freeGift && pricing.giftProduct) html += summaryItem(pricing.giftProduct, 'personal', 1, 'FREE', true);
    html += '</div><div class="co-sum-totals">' +
      '<div class="summary-row"><span>Subtotal</span><strong>' + formatPKR(pricing.subtotal) + '</strong></div>' +
      '<div class="summary-row"><span>Delivery</span><strong>Digital</strong></div>' +
      '<div class="summary-row total"><span>Total</span><strong>' + formatPKR(pricing.total) + '</strong></div></div>' +
      '<p class="co-sum-note">' + ICON.shield + '<span>Secure checkout. Your download links stay in your account.</span></p>';
    coSummary.innerHTML = html;
  }

  function renderStepOne() {
    const d = state.checkout.data;
    coMain.innerHTML = '<form id="coDetailsForm" novalidate>' +
      '<h2 class="co-form-title" id="coTitle">Your details</h2>' +
      '<p class="co-form-sub">' + (state.user ? 'Signed in as ' + esc(state.user.name) + '. Check your details, then continue to payment.' : 'Guest checkout: no account needed. We use your email only for this order and your download links.') + '</p>' +
      '<div class="co-note">' + ICON.shield + '<span>Your details are protected and used only for this order and your account.</span></div>' +
      '<div class="field"><label for="coEmail">Email address</label><input id="coEmail" name="email" type="email" placeholder="you@example.com" value="' + esc(d.email) + '" autocomplete="email" /><span class="field-error" id="coEmailError" hidden></span></div>' +
      '<div class="field"><label for="coName">Full name</label><input id="coName" name="name" type="text" placeholder="Your name" value="' + esc(d.name) + '" autocomplete="name" /><span class="field-error" id="coNameError" hidden></span></div>' +
      '<div class="field"><label for="coPhone">Phone <em>(optional)</em></label><input id="coPhone" name="phone" type="tel" inputmode="tel" placeholder="03XX XXXXXXX" value="' + esc(d.phone) + '" autocomplete="tel" /></div>' +
      '<div class="co-actions"><button class="btn btn-primary btn-lg" type="submit">Continue to payment ' + ICON.arrow + '</button></div>' +
    '</form>';
  }

  function renderStepTwo() {
    const d = state.checkout.data;
    const pricing = buildPricing();
    const methods = [['card', 'Card'], ['jazzcash', 'JazzCash'], ['easypaisa', 'EasyPaisa']];
    const saved = state.user && Array.isArray(state.user.paymentMethods) ? state.user.paymentMethods.filter((pm) => pm && typeof pm.id === 'string') : [];
    const payValue = d.payment || 'card';
    const activeType = /^saved:/.test(payValue) ? 'saved' : payValue;
    const savedOptions = saved.length
      ? '<p class="pay-group-label">Saved methods</p><div class="saved-pay-list" role="radiogroup" aria-label="Saved payment methods">' +
        saved.map((pm) => {
          const value = 'saved:' + pm.id;
          const name = pm.brand || (pm.type === 'card' ? 'Card' : pm.type === 'jazzcash' ? 'JazzCash' : 'EasyPaisa');
          const line = pm.type === 'card' ? name + ' ending ' + pm.last4 : name + ' · ••• ' + pm.last4;
          return '<label class="pay-option saved-pay-option"><input type="radio" name="payment" value="' + esc(value) + '"' + (payValue === value ? ' checked' : '') + ' /><span class="license-dot" aria-hidden="true"></span><span class="saved-pay-text"><strong>' + esc(line) + '</strong><small>' + (pm.type === 'card' && pm.expiry ? 'Expires ' + esc(pm.expiry) : 'Mobile wallet') + (pm.default ? ' · Default' : '') + '</small></span></label>';
        }).join('') + '</div>'
      : '';
    let payFields = '';
    if (activeType === 'card') {
      payFields = '<div class="pay-fields">' +
        '<div class="field"><label for="coCardName">Name on card</label><input id="coCardName" name="cardName" type="text" placeholder="As shown on your card" value="' + esc(d.cardName) + '" autocomplete="cc-name" /><span class="field-error" id="coCardNameError" hidden></span></div>' +
        '<div class="field"><label for="coCardNumber">Card number</label><input id="coCardNumber" name="cardNumber" type="text" inputmode="numeric" placeholder="4242 4242 4242 4242" value="' + esc(d.cardNumber) + '" autocomplete="cc-number" maxlength="23" /><span class="field-error" id="coCardNumberError" hidden></span></div>' +
        '<div class="field-row">' +
          '<div class="field"><label for="coExpiry">Expiry</label><input id="coExpiry" name="expiry" type="text" inputmode="numeric" placeholder="MM/YY" value="' + esc(d.expiry) + '" autocomplete="cc-exp" maxlength="5" /><span class="field-error" id="coExpiryError" hidden></span></div>' +
          '<div class="field"><label for="coCvc">CVC</label><input id="coCvc" name="cvc" type="text" inputmode="numeric" placeholder="123" value="' + esc(d.cvc) + '" autocomplete="cc-csc" maxlength="4" /><span class="field-error" id="coCvcError" hidden></span></div>' +
        '</div>' +
      '</div>';
    } else if (activeType !== 'saved') {
      const label = activeType === 'jazzcash' ? 'JazzCash' : 'EasyPaisa';
      payFields = '<div class="pay-fields">' +
        '<div class="field"><label for="coWallet">' + label + ' phone number</label><input id="coWallet" name="wallet" type="tel" inputmode="tel" placeholder="03XX XXXXXXX" value="' + esc(d.wallet) + '" autocomplete="tel" /><span class="field-error" id="coWalletError" hidden></span></div>' +
        '<div class="field"><label for="coReference">Transaction ID</label><input id="coReference" name="reference" type="text" placeholder="e.g. 1234567890" value="' + esc(d.reference || '') + '" autocomplete="off" spellcheck="false" /><span class="field-hint">Send the payment first, then paste the transaction ID from your wallet app so the seller can verify it.</span><span class="field-error" id="coReferenceError" hidden></span></div>' +
      '</div>';
    }
    const saveBox = state.user && activeType !== 'saved'
      ? '<label class="pay-save-row"><input type="checkbox" id="coSaveMethod" name="saveMethod"' + (d.saveMethod ? ' checked' : '') + ' /><span>Save this method to my account</span></label>'
      : '';
    coMain.innerHTML = '<form id="coPaymentForm" novalidate>' +
      '<h2 class="co-form-title" id="coTitle">Payment</h2>' +
      '<p class="co-form-sub">Choose how you would like to pay. ' + (state.user ? 'Your saved methods are ready below.' : 'Sign in next time to check out faster with saved methods.') + '</p>' +
      '<div class="co-note">' + ICON.lock + '<span>Card numbers are checked and saved only as the last 4 digits. Security codes are never stored. The seller verifies each payment before the order is marked as paid.</span></div>' +
      savedOptions +
      '<p class="pay-group-label">' + (savedOptions ? 'Or use a new method' : 'Payment method') + '</p>' +
      '<div class="pay-options" role="radiogroup" aria-label="Payment method">' +
        methods.map(([value, label]) => '<label class="pay-option"><input type="radio" name="payment" value="' + value + '"' + (payValue === value ? ' checked' : '') + ' /><span class="license-dot" aria-hidden="true"></span>' + label + '</label>').join('') +
      '</div>' + payFields + saveBox +
      '<div class="co-actions">' +
        '<button class="btn btn-ghost btn-lg" type="button" id="coBackBtn">Back</button>' +
        '<button class="btn btn-primary btn-lg" type="submit" id="coPayBtn">Place order · ' + formatPKR(pricing.total) + '</button>' +
      '</div>' +
    '</form>';
  }

  function renderStepThree() {
    const order = state.checkout.order;
    if (!order) return;
    const items = Array.isArray(order.items) ? order.items : [];
    coMain.innerHTML = '<div class="co-success">' +
      '<span class="success-mark" aria-hidden="true">' + ICON.check + '</span>' +
      '<h2 id="coTitle">Order placed.</h2>' +
      '<p>Thanks' + (order.name ? ', ' + esc(order.name.split(' ')[0]) : '') + '. Your order is saved. Payment is pending verification. The seller checks your payment, then your files unlock in your profile under Orders.</p>' +
      '<div class="order-card">' +
        '<div class="order-meta"><span>Order <strong>' + esc(order.id) + '</strong></span><span>' + esc(order.date) + '</span></div>' +
        items.map((it) => '<div class="order-item"><span>' + esc(it.title) + '<small>' + esc(it.meta) + '</small></span><span>' + (it.price === 0 ? 'FREE' : formatPKR(it.price)) + '</span></div>').join('') +
        (order.payment ? '<div class="order-payment"><span>Payment method</span><strong>' + esc(order.payment) + '</strong></div>' : '') +
        '<div class="order-payment"><span>Payment status</span><strong>Pending verification</strong></div>' +
        '<div class="order-total"><span>Total</span><strong>' + formatPKR(order.total) + '</strong></div>' +
      '</div>' +
      '<div class="order-actions">' + (state.user ? '<a class="btn btn-primary btn-lg" href="profile.html#orders">View my orders ' + ICON.arrow + '</a>' : '') + '<button class="btn btn-ghost btn-lg" type="button" data-close-dialog>Continue shopping</button></div>' +
    '</div>';
  }

  function renderCheckout() {
    if (!state.checkout || !coMain) return;
    const step = state.checkout.step;
    renderCoProgress(step);
    coGrid.classList.toggle('is-success', step === 3);
    if (step === 1) renderStepOne();
    else if (step === 2) renderStepTwo();
    else renderStepThree();
    renderOrderSummary();
  }

  function setError(inputId, errorId, message) {
    const input = $('#' + inputId);
    const error = $('#' + errorId);
    if (input) { input.setAttribute('aria-invalid', 'true'); input.setAttribute('aria-describedby', errorId); }
    if (error) { error.textContent = message; error.hidden = false; }
  }

  function clearErrors(form) {
    $$('.field-error', form).forEach((el) => { el.textContent = ''; el.hidden = true; });
    $$('input', form).forEach((input) => { input.removeAttribute('aria-invalid'); input.removeAttribute('aria-describedby'); });
  }

  function submitDetails() {
    const form = $('#coDetailsForm');
    if (!form) return;
    clearErrors(form);
    const d = state.checkout.data;
    d.email = $('#coEmail').value.trim();
    d.name = $('#coName').value.trim();
    d.phone = $('#coPhone').value.trim();
    let firstInvalid = null;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) { setError('coEmail', 'coEmailError', 'Enter a valid email, like you@example.com.'); firstInvalid = firstInvalid || $('#coEmail'); }
    if (d.name.length < 2) { setError('coName', 'coNameError', 'Enter your full name.'); firstInvalid = firstInvalid || $('#coName'); }
    if (firstInvalid) { firstInvalid.focus(); return; }
    state.checkout.step = 2;
    renderCheckout();
  }

  function capturePaymentFields() {
    const d = state.checkout && state.checkout.data;
    if (!d) return;
    const read = (id) => { const el = $('#' + id); return el ? el.value : null; };
    const cardName = read('coCardName'); if (cardName !== null) d.cardName = cardName.trim();
    const cardNumber = read('coCardNumber'); if (cardNumber !== null) d.cardNumber = cardNumber.trim();
    const expiry = read('coExpiry'); if (expiry !== null) d.expiry = expiry.trim();
    const cvc = read('coCvc'); if (cvc !== null) d.cvc = cvc.trim();
    const wallet = read('coWallet'); if (wallet !== null) d.wallet = wallet.trim();
    const reference = read('coReference'); if (reference !== null) d.reference = reference.trim();
    const saveEl = $('#coSaveMethod'); if (saveEl) d.saveMethod = saveEl.checked;
  }

  function submitPayment() {
    const form = $('#coPaymentForm');
    if (!form) return;
    clearErrors(form);
    capturePaymentFields();
    const d = state.checkout.data;
    let firstInvalid = null;
    if (/^saved:/.test(d.payment)) {
      const id = d.payment.slice(6);
      const methods = state.user && Array.isArray(state.user.paymentMethods) ? state.user.paymentMethods : [];
      const pm = methods.find((m) => m.id === id);
      if (!pm) { state.checkout.data.payment = 'card'; renderCheckout(); toast('Pick a payment method', 'The saved method is no longer available. Add a new method instead.', 'info'); return; }
    } else if (d.payment === 'card') {
      if (d.cardName.length < 2) { setError('coCardName', 'coCardNameError', 'Enter the name on the card.'); firstInvalid = firstInvalid || $('#coCardName'); }
      const digits = digitsOf(d.cardNumber);
      if (digits.length < 13 || digits.length > 19 || !luhnValid(digits)) { setError('coCardNumber', 'coCardNumberError', 'Enter a valid card number.'); firstInvalid = firstInvalid || $('#coCardNumber'); }
      if (!expiryIsFuture(d.expiry)) { setError('coExpiry', 'coExpiryError', 'Use MM/YY with a date in the future.'); firstInvalid = firstInvalid || $('#coExpiry'); }
      if (!/^\d{3,4}$/.test(d.cvc)) { setError('coCvc', 'coCvcError', 'Enter 3 or 4 digits.'); firstInvalid = firstInvalid || $('#coCvc'); }
    } else {
      const digits = digitsOf(d.wallet);
      if (digits.length < 10 || digits.length > 13) { setError('coWallet', 'coWalletError', 'Enter a valid mobile number, like 0300 1234567.'); firstInvalid = firstInvalid || $('#coWallet'); }
      if ((d.reference || '').trim().length < 4) { setError('coReference', 'coReferenceError', 'Enter the transaction ID from your wallet app.'); firstInvalid = firstInvalid || $('#coReference'); }
    }
    if (firstInvalid) { firstInvalid.focus(); return; }
    const btn = $('#coPayBtn');
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="processing"><span class="spinner" aria-hidden="true"></span> Processing…</span>'; }
    const back = $('#coBackBtn');
    if (back) back.disabled = true;
    window.setTimeout(completeOrder, 500);
  }

  async function completeOrder() {
    if (!checkoutModal.open || !state.checkout || state.checkout.step !== 2) return;
    const pricing = buildPricing();
    if (!pricing.lines.length) { resetCheckout(); renderCheckout(); return; }
    const d = state.checkout.data;
    const isSaved = /^saved:/.test(d.payment);
    const payload = {
      email: d.email, name: d.name, phone: d.phone,
      items: state.cart.map((entry) => ({ id: entry.id, license: entry.license, qty: entry.qty })),
      payment: isSaved ? 'saved' : d.payment,
      savedMethodId: isSaved ? d.payment.slice(6) : undefined,
      cardName: d.cardName, cardNumber: d.cardNumber, expiry: d.expiry, cvc: d.cvc,
      wallet: d.wallet, reference: d.reference, saveMethod: !!d.saveMethod
    };
    try {
      const data = await api.post('/api/orders', payload);
      if (data.user) applyUser(data.user);
      state.cart = [];
      saveCart();
      renderCart();
      state.checkout.order = data.order;
      state.checkout.step = 3;
      renderCheckout();
      toast('Order placed', 'Your order is saved. Payment is pending verification by the seller.', 'success');
    } catch (err) {
      const btn = $('#coPayBtn');
      if (btn) { btn.disabled = false; btn.innerHTML = 'Place order · ' + formatPKR(pricing.total); }
      const back = $('#coBackBtn');
      if (back) back.disabled = false;
      const map = { cardName: 'coCardName', cardNumber: 'coCardNumber', expiry: 'coExpiry', cvc: 'coCvc', wallet: 'coWallet', reference: 'coReference' };
      let shown = false;
      Object.keys(err.fields || {}).forEach((key) => {
        const id = map[key] || (key === 'email' ? 'coEmail' : key === 'name' ? 'coName' : '');
        if (id) { setError(id, id + 'Error', err.fields[key]); shown = true; }
      });
      if (!shown) toast('Order not placed', err.message || 'Try again.', 'info');
    }
  }

  /* ---------- Global events ---------- */
  /* ---------- Global events ---------- */
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const accountLink = target.closest('#accountBtn');
    if (accountLink) {
      if (!state.user) {
        event.preventDefault();
        openAuth('signin');
      } else {
        closeSearchPanel();
        closeMobileNav();
      }
      return;
    }

    if (target.closest('[data-auth-pin-cancel]')) {
      pendingChallenge = null;
      setAuthTab('signin');
      focusAuthField('signin');
      return;
    }

    const authTab = target.closest('[data-auth-tab]');
    if (authTab) {
      const tab = authTab.dataset.authTab === 'signup' ? 'signup' : 'signin';
      setAuthTab(tab);
      focusAuthField(tab);
      return;
    }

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

    const closeEl = target.closest('[data-close-dialog]');
    if (closeEl) {
      const dialog = closeEl.closest('dialog');
      if (dialog) dialog.close();
      const scrollTarget = closeEl.getAttribute('data-scroll');
      if (scrollTarget) {
        window.setTimeout(() => { const el = $(scrollTarget); if (el) el.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' }); }, 80);
      }
      return;
    }

    const scrollBtn = target.closest('[data-scroll]');
    if (scrollBtn && !closeEl) {
      const el = $(scrollBtn.getAttribute('data-scroll'));
      if (el) el.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
    }

    const groupToggle = target.closest('[data-toggle-group]');
    if (groupToggle) {
      const groupName = groupToggle.dataset.toggleGroup;
      state.openGroup = state.openGroup === groupName ? '' : groupName;
      renderShop();
      return;
    }

    const catChip = target.closest('[data-category]');
    if (catChip) {
      const picked = catChip.dataset.category === 'All' ? 'All' : normalizeCategory(catChip.dataset.category);
      state.category = picked;
      state.openGroup = picked === 'All' ? '' : groupForCategory(picked);
      state.showAll = false;
      renderShop();
      return;
    }

    const shopCat = target.closest('[data-shop-category]');
    if (shopCat) {
      const shopCatName = normalizeCategory(shopCat.dataset.shopCategory);
      if (PRODUCT_PAGE) { window.location.href = 'index.html?category=' + encodeURIComponent(shopCatName) + '#shop'; return; }
      state.category = shopCatName;
      state.openGroup = groupForCategory(shopCatName);
      state.search = '';
      state.showAll = false;
      const si = $('#searchInput'); const sc = $('#searchClear');
      if (si) si.value = '';
      if (sc) sc.hidden = true;
      renderShop();
      closeMobileNav();
      const shop = $('#shop');
      if (shop) shop.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
      return;
    }

    if (target.closest('[data-clear-filters]') || target.closest('#clearFilters')) {
      clearAllFilters();
      return;
    }

    if (target.closest('#loadMoreBtn')) {
      state.showAll = true;
      renderShop();
      return;
    }

    if (target.closest('#searchToggle')) {
      const panel = $('#searchPanel');
      const willOpen = panel.hidden;
      closeMobileNav();
      panel.hidden = !willOpen;
      $('#searchToggle').setAttribute('aria-expanded', String(willOpen));
      $('#searchToggle').setAttribute('aria-label', willOpen ? 'Close search' : 'Search products');
      if (willOpen) window.setTimeout(() => { const input = $('#searchInput'); if (input) input.focus(); }, 30);
      return;
    }

    if (target.closest('#menuToggle')) {
      const nav = $('#mobileNav');
      const willOpen = nav.hidden;
      closeSearchPanel();
      nav.hidden = !willOpen;
      $('#menuToggle').setAttribute('aria-expanded', String(willOpen));
      $('#menuToggle').setAttribute('aria-label', willOpen ? 'Close menu' : 'Open menu');
      return;
    }

    if (target.closest('.mobile-nav a')) { closeMobileNav(); return; }

    if (target.closest('#cartToggle')) { openCart(); return; }
    if (target.closest('#wishlistToggle')) { renderWishlist(); openDialog(wishlistDrawer); return; }
    if (target.closest('#checkoutBtn')) { openCheckout(); return; }
    if (target.closest('#checkoutClose')) { checkoutModal.close(); return; }

    const quick = target.closest('[data-quickview]');
    if (quick) {
      const quickId = quick.getAttribute('data-quickview');
      if (PRODUCT_PAGE) {
        const quickDrawer = quick.closest('dialog');
        if (quickDrawer) quickDrawer.close();
        openProduct(quickId);
        window.scrollTo({ top: 0, behavior: 'auto' });
      } else {
        window.location.href = 'product.html?id=' + encodeURIComponent(quickId);
      }
      return;
    }

    const wish = target.closest('[data-wish]');
    if (wish) { toggleWishlist(wish.getAttribute('data-wish'), wish); return; }

    const add = target.closest('[data-add]');
    if (add) {
      const id = add.getAttribute('data-add');
      const p = byId(id);
      if (p) { addToCart(id, p.licenseIncluded ? 'commercial' : 'personal', 1); openCart(); }
      return;
    }

    const cartAction = target.closest('[data-cart-action]');
    if (cartAction) { handleCartAction(cartAction.dataset.cartAction, cartAction.dataset.key); return; }

    const pmView = target.closest('[data-pm-view]');
    if (pmView) { setModalView(Number(pmView.dataset.pmView)); return; }

    const pmNav = target.closest('[data-pm-nav]');
    if (pmNav) {
      const p = byId(state.modal.id);
      if (p && productMedia(p).length) setModalView((Number(state.modal.view) || 0) + Number(pmNav.dataset.pmNav));
      return;
    }

    const pmQty = target.closest('[data-pm-qty]');
    if (pmQty) {
      const next = state.modal.qty + Number(pmQty.dataset.pmQty);
      if (next < 1) { toast('Minimum quantity', 'You can add at least 1 of each product.', 'info'); return; }
      if (next > 9) { toast('Limit reached', 'You can add up to 9 of each product.', 'info'); return; }
      state.modal.qty = next;
      updateModalPrice();
      return;
    }

    if (target.closest('#pmAddBtn')) {
      const p = byId(state.modal.id);
      if (p) {
        addToCart(p.id, state.modal.license, state.modal.qty);
        if (productModal && productModal.open) productModal.close();
        openCart();
      }
      return;
    }

    if (target.closest('#coBackBtn')) { state.checkout.step = 1; renderCheckout(); return; }

    // Close header panels on outside click
    if (!target.closest('#searchPanel') && !target.closest('#searchToggle')) closeSearchPanel();
    if (!target.closest('#mobileNav') && !target.closest('#menuToggle')) closeMobileNav();
  });

  // Shop sort
  if (sortSelect) {
    sortSelect.addEventListener('change', () => { state.sort = sortSelect.value; state.showAll = false; renderShop(); });
  }

  // Search input and form
  const searchInput = $('#searchInput');
  const searchClear = $('#searchClear');
  const searchForm = $('#searchForm');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      state.search = searchInput.value.trim();
      state.showAll = false;
      if (searchClear) searchClear.hidden = searchInput.value.length === 0;
      renderShop();
    });
  }
  if (searchClear) {
    searchClear.addEventListener('click', () => {
      if (searchInput) { searchInput.value = ''; searchInput.focus(); }
      state.search = '';
      searchClear.hidden = true;
      renderShop();
    });
  }
  if (searchForm) {
    searchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const searchValue = searchInput ? searchInput.value.trim() : '';
      if (PRODUCT_PAGE) {
        window.location.href = 'index.html' + (searchValue ? '?q=' + encodeURIComponent(searchValue) : '#shop');
        return;
      }
      state.search = searchValue;
      state.showAll = false;
      renderShop();
      closeSearchPanel();
      const shop = $('#shop');
      if (shop) shop.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
    });
  }

  // Product license choice
  const onLicenseChange = (event) => {
    const t = event.target;
    if (t instanceof HTMLInputElement && t.name === 'license') {
      state.modal.license = normalizeLicense(byId(state.modal.id), t.value);
      updateModalPrice();
    }
  };
  if (productModal) productModal.addEventListener('change', onLicenseChange);
  if (productPageBody) productPageBody.addEventListener('change', onLicenseChange);

  // Checkout events
  if (coMain) {
    coMain.addEventListener('submit', (event) => {
      event.preventDefault();
      if (event.target.id === 'coDetailsForm') submitDetails();
      else if (event.target.id === 'coPaymentForm') submitPayment();
    });
    coMain.addEventListener('change', (event) => {
      const t = event.target;
      if (!(t instanceof HTMLInputElement) || !state.checkout) return;
      if (t.name === 'payment') {
        capturePaymentFields();
        state.checkout.data.payment = t.value;
        renderCheckout();
      } else if (t.id === 'coSaveMethod') {
        state.checkout.data.saveMethod = t.checked;
      }
    });
    coMain.addEventListener('input', (event) => {
      const t = event.target;
      if (!(t instanceof HTMLInputElement)) return;
      if (t.id === 'coCardNumber') {
        const digits = t.value.replace(/\D/g, '').slice(0, 19);
        t.value = digits.replace(/(.{4})/g, '$1 ').trim();
      } else if (t.id === 'coExpiry') {
        const digits = t.value.replace(/\D/g, '').slice(0, 4);
        t.value = digits.length > 2 ? digits.slice(0, 2) + '/' + digits.slice(2) : digits;
      } else if (t.id === 'coCvc') {
        t.value = t.value.replace(/\D/g, '').slice(0, 4);
      } else if (t.id === 'coWallet') {
        t.value = digitsOf(t.value).slice(0, 13);
      }
    });
  }
  if (checkoutModal) {
    checkoutModal.addEventListener('close', () => { resetCheckout(); if (coMain) coMain.innerHTML = ''; });
  }

  document.addEventListener('submit', (event) => {
    if (event.target && event.target.id === 'reviewForm') handleReviewSubmit(event);
  });

  // Accounts
  if (signinForm) signinForm.addEventListener('submit', handleSignin);
  if (signupForm) signupForm.addEventListener('submit', handleSignup);
  const signupResendBtn = $('#signupResendBtn');
  if (signupResendBtn) signupResendBtn.addEventListener('click', handleSignupResend);
  const signupBackBtn = $('#signupBackBtn');
  if (signupBackBtn) signupBackBtn.addEventListener('click', () => { clearErrors(signupForm); showSignupStep(1); });
  [signinForm, signupForm].forEach((form) => {
    if (!form) return;
    const clearField = (event) => {
      const t = event.target;
      if (!t || !t.id) return;
      const err = $('#' + t.id + 'Error');
      if (err) { err.textContent = ''; err.hidden = true; }
      if (t.removeAttribute) { t.removeAttribute('aria-invalid'); t.removeAttribute('aria-describedby'); }
    };
    form.addEventListener('input', clearField);
    form.addEventListener('change', clearField);
  });
  if (authTwoFactorForm) {
    authTwoFactorForm.addEventListener('submit', handleTwoFactorSubmit);
    const codeInput = $('#authTwoFactor');
    if (codeInput) codeInput.addEventListener('input', () => {
      codeInput.value = codeInput.value.replace(/[^A-Za-z0-9-]/g, '').slice(0, 12);
      codeInput.removeAttribute('aria-invalid');
      const err = $('#authTwoFactorError');
      if (err) { err.textContent = ''; err.hidden = true; }
    });
  }
  if (authModal) {
    authModal.addEventListener('close', () => {
      pendingChallenge = null;
      if (signinForm) { signinForm.reset(); clearErrors(signinForm); }
      if (signupForm) { signupForm.reset(); clearErrors(signupForm); }
      if (authTwoFactorForm) { authTwoFactorForm.reset(); clearErrors(authTwoFactorForm); authTwoFactorForm.hidden = true; }
      if (authTabs) authTabs.hidden = false;
      resetSignupWizard();
      resetPasswordToggles();
    });
  }

  const signupTerms = $('#signupTerms');
  if (signupTerms) {
    signupTerms.addEventListener('change', () => {
      const err = $('#signupTermsError');
      if (err) { err.textContent = ''; err.hidden = true; }
    });
  }

  // Newsletter
  const newsletterForm = $('#newsletterForm');
  const newsletterEmail = $('#newsletterEmail');
  const newsletterNote = $('#newsletterNote');
  const newsletterSuccess = $('#newsletterSuccess');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const email = newsletterEmail.value.trim();
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
      if (!valid) {
        newsletterNote.textContent = 'Enter a valid email, like you@example.com.';
        newsletterNote.classList.add('error');
        newsletterEmail.setAttribute('aria-invalid', 'true');
        newsletterEmail.focus();
        return;
      }
      newsletterEmail.removeAttribute('aria-invalid');
      newsletterForm.hidden = true;
      newsletterNote.hidden = true;
      newsletterSuccess.hidden = false;
      toast('You’re subscribed', 'Thanks for joining the list.', 'success');
    });
    if (newsletterEmail) {
      newsletterEmail.addEventListener('input', () => {
        newsletterEmail.removeAttribute('aria-invalid');
        newsletterNote.classList.remove('error');
        newsletterNote.textContent = 'Enter your email to subscribe.';
      });
    }
  }

  // FAQ: one open at a time
  const faqDetails = $$('.faq-list details');
  faqDetails.forEach((detail) => {
    detail.addEventListener('toggle', () => {
      if (detail.open) faqDetails.forEach((other) => { if (other !== detail) other.open = false; });
    });
  });

  // Header, keyboard, resize
  const header = $('.site-header');
  const onScroll = () => { if (header) header.classList.toggle('scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const searchPanel = $('#searchPanel');
    const mobileNav = $('#mobileNav');
    if (searchPanel && !searchPanel.hidden) { closeSearchPanel(); const t = $('#searchToggle'); if (t) t.focus(); }
    else if (mobileNav && !mobileNav.hidden) { closeMobileNav(); const t = $('#menuToggle'); if (t) t.focus(); }
  });
  window.addEventListener('resize', () => { if (window.innerWidth > 960) closeMobileNav(); });

  window.addEventListener('pageshow', (event) => { if (event.persisted) window.location.reload(); });

  /* ---------- Start ---------- */
  async function boot() {
    try {
      const data = await api.get('/api/products');
      PRODUCTS = (Array.isArray(data.products) ? data.products : []).map((p) => Object.assign({}, p, { category: normalizeCategory(p.category) }));
    } catch (err) {
      PRODUCTS = [];
    }
    try {
      const me = await api.get('/api/me');
      applyUser(me.user || null);
    } catch (err) {
      applyUser(null);
    }
    state.cart = loadCart();
    state.wishlist = loadWishlist();

    fillCountryOptions();
    fillVisitorCountry();
    renderHero();
    renderBundleStage();
    renderTicker();
    renderShop();
    renderCart();
    renderWishlist();
    renderAccountButton();
    onScroll();
    observeReveals(document);

    const params = new URLSearchParams(window.location.search);
    const authParam = params.get('auth');
    const productParam = params.get('product');
    const categoryParam = params.get('category');
    const queryParam = (params.get('q') || '').trim();
    const wantedCategory = normalizeCategory(categoryParam);
    if (wantedCategory && CATEGORIES.indexOf(wantedCategory) >= 0) {
      state.category = wantedCategory;
      state.openGroup = groupForCategory(wantedCategory);
      state.showAll = false;
      renderShop();
    }
    if (queryParam) {
      const si = $('#searchInput');
      const sc = $('#searchClear');
      if (si) si.value = queryParam;
      if (sc) sc.hidden = false;
      state.search = queryParam;
      state.showAll = false;
      renderShop();
    }
    if (!state.user && (authParam === 'signin' || authParam === 'signup')) openAuth(authParam);
    if (PRODUCT_PAGE) {
      showProductPage(params.get('id') || params.get('product') || '');
      return;
    }
    if (productParam && byId(productParam)) {
      window.location.replace('product.html?id=' + encodeURIComponent(productParam));
      return;
    }
    if (params.get('cart') === '1') openCart();
    else if (params.get('wishlist') === '1') { renderWishlist(); openDialog(wishlistDrawer); }
  }
  boot();
})();
