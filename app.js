/* Pak Digi Empire: storefront logic */
(function () {
  'use strict';

  const PROMO_CODES = { EMPIRE30: 30 };
  const GIFT_ID = 'content-calendar-2027';
  const GIFT_THRESHOLD = 5000;
  const INITIAL_VISIBLE = 8;
  const CART_KEY = 'pde_cart_v1';
  const WISHLIST_KEY = 'pde_wishlist_v1';
  const PROMO_KEY = 'pde_promo_v1';
  const USERS_KEY = 'pde_users_v1';
  const SESSION_KEY = 'pde_session_v1';
  const LAST_USER_KEY = 'pde_last_user_v1';
  const ORDERS_KEY = 'pde_orders_v1';
  const PRODUCTS_KEY = 'pde_products_v1';
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  /* ---------- Catalog ---------- */
  const PRODUCTS = [
    {
      id: 'digital-empire-os', code: 'OS', title: 'Digital Empire OS', category: 'Templates', cover: 'notion', theme: 'violet',
      price: 4999, oldPrice: 7500, rating: 4.9, reviews: 412, badge: 'Bestseller', badgeClass: 'bestseller', featured: 1, date: 4,
      tagline: 'Plan, create and sell from one calm Notion dashboard.',
      description: 'A complete Notion workspace for your online business. Track products, content, orders and income in one place, and always know what to do next.',
      includes: ['Dashboard, products, content and finance boards', 'Order and enquiry tracker', 'Weekly and monthly review templates', 'Setup video and quick start guide'],
      highlights: ['Plug and play', '4 connected boards', 'Video walkthrough'], audience: 'creators and small teams', format: 'Notion template', tools: 'Notion (free plan works)', commercialExtra: 1500
    },
    {
      id: 'social-media-launch-kit', code: 'SK', title: 'Social Media Launch Kit', category: 'Templates', cover: 'social', theme: 'blush',
      price: 2499, oldPrice: 3999, rating: 4.8, reviews: 286, badge: 'New', badgeClass: 'new', featured: 2, date: 10,
      tagline: '90 editable Canva posts, stories and hooks for your next launch.',
      description: 'Stop staring at a blank canvas. This kit gives you a full launch campaign: announcement posts, behind the scenes stories, testimonials and sales day frames, all in your brand colours.',
      includes: ['90 editable Canva templates', 'Posts, stories and carousel covers', '60 hooked headlines and captions', 'Launch day checklist'],
      highlights: ['90 templates', 'Editable in Canva', 'Launch checklist'], audience: 'new brands and solo founders', format: '90 Canva templates', tools: 'Canva (free or Pro)', commercialExtra: 1000,
      art: { headline: 'Launch loud.<br>Post often.', stat: '90', statLabel: 'editable templates', quote: 'Hooks, captions and story frames that sound like you.' }
    },
    {
      id: 'digital-playbook', code: 'PB', title: 'The Digital Seller’s Playbook', category: 'Ebooks', cover: 'ebook', theme: 'ink',
      price: 1499, oldPrice: 2200, rating: 4.9, reviews: 531, badge: 'Bestseller', badgeClass: 'bestseller', featured: 3, date: 2,
      tagline: 'Go from first idea to first online sale in seven simple steps.',
      description: 'A plain language guide to picking a product, pricing it fairly and finding your first buyers. No jargon, no hype: just the steps that work.',
      includes: ['96 page PDF ebook', '7 step launch workbook', 'Pricing and offer worksheets', '30 day action checklist'],
      highlights: ['7 clear steps', 'Real examples', 'Action checklist'], audience: 'first time digital sellers', format: 'PDF ebook + workbook', tools: 'any PDF reader', commercialExtra: 500,
      art: { kicker: 'The 7-step guide', titleHtml: 'SELL<br>DIGITAL', subtitle: 'From first idea to first sale.' }
    },
    {
      id: 'brand-design-bootcamp', code: 'BD', title: 'Brand Design Bootcamp', category: 'Courses', cover: 'course', theme: 'lavender',
      price: 8999, oldPrice: 12500, rating: 4.9, reviews: 194, badge: 'Top rated', badgeClass: 'top', featured: 4, date: 3,
      tagline: 'Build a brand that looks premium from day one without a design degree.',
      description: 'A focused video course that walks you through strategy, colour, type and layout. By the end you will have a complete brand kit you can reuse on every post, page and pitch.',
      includes: ['8 video modules (4.5 hours)', 'Brand strategy workbook', 'Logo and colour exercises', 'Canva brand kit walkthrough'],
      highlights: ['8 modules', '4.5 hours', 'Lifetime access'], audience: 'new designers and founders', format: 'Video course + workbook', tools: 'any browser and Canva', commercialExtra: 3000
    },
    {
      id: 'pitch-deck-pack', code: 'PD', title: 'Pitch Deck Template Pack', category: 'Templates', cover: 'pitch', theme: 'ink',
      price: 3299, oldPrice: 0, rating: 4.7, reviews: 128, badge: '', badgeClass: '', featured: 5, date: 5,
      tagline: '30 investor ready slides that turn a big idea into a clear story.',
      description: 'A clean, confident deck structure for founders and agencies. Swap in your numbers and words, and walk into the room ready.',
      includes: ['30 editable slides', 'PowerPoint and Google Slides files', 'Story flow guide', 'Chart and icon library'],
      highlights: ['30 slides', 'Two formats', 'Editable charts'], audience: 'startups and agencies', format: '30 slides · PPT + Slides', tools: 'PowerPoint or Google Slides', commercialExtra: 1500,
      art: { kicker: 'Investor ready', headline: 'The deck that opens doors.', count: 30 }
    },
    {
      id: 'freelance-five-figures', code: 'FF', title: 'Freelance to Five Figures', category: 'Ebooks', cover: 'ebook', theme: 'blush',
      price: 1999, oldPrice: 0, rating: 4.8, reviews: 203, badge: 'New', badgeClass: 'new', featured: 6, date: 8,
      tagline: 'Find better clients, price your work with confidence and grow on your terms.',
      description: 'A practical field guide for freelancers who are tired of guessing their rates. Learn how to package your skills, start better conversations and say no to low budget work.',
      includes: ['120 page PDF ebook', 'Client outreach scripts', 'Proposal and pricing templates', 'Rate setting calculator sheet'],
      highlights: ['120 pages', 'Outreach scripts', 'Pricing sheets'], audience: 'freelancers ready to raise their rates', format: 'PDF ebook + templates', tools: 'any PDF reader and Google Sheets', commercialExtra: 800,
      art: { kicker: 'Field guide', titleHtml: 'FREELANCE<br>TO FIVE<br>FIGURES', subtitle: 'Find clients. Price your work. Grow.' }
    },
    {
      id: 'creator-finance-tracker', code: 'FT', title: 'Creator Finance Tracker', category: 'Tools', cover: 'sheet', theme: 'cloud',
      price: 1299, oldPrice: 1800, rating: 4.8, reviews: 342, badge: '', badgeClass: '', featured: 7, date: 2,
      tagline: 'See your income, costs and savings in one tidy dashboard.',
      description: 'A simple spreadsheet that does the maths for you. Log each sale and expense, and watch your monthly totals, profit and savings goal update automatically.',
      includes: ['Google Sheets dashboard', 'Excel version included', 'Income and expense log', 'Monthly summary charts'],
      highlights: ['Auto totals', 'Charts included', 'Two file formats'], audience: 'creators and side hustlers', format: 'Google Sheets + Excel', tools: 'Google Sheets or Excel', commercialExtra: 500
    },
    {
      id: 'instagram-growth-blueprint', code: 'IG', title: 'Instagram Growth Blueprint', category: 'Ebooks', cover: 'phone', theme: 'blush',
      price: 1799, oldPrice: 0, rating: 4.7, reviews: 247, badge: '', badgeClass: '', featured: 8, date: 4,
      tagline: 'Turn views into followers, and followers into paying customers.',
      description: 'A calm, realistic guide to growing an account people care about. Learn what to post, when to post it and how to guide followers from a like to a purchase.',
      includes: ['72-page growth guide', '30-day content plan', 'Reel hook swipe file', 'Profile audit checklist'],
      highlights: ['30-day plan', 'Hook swipe file', 'Profile audit'], audience: 'creators and small brands', format: 'PDF guide + checklist', tools: 'any PDF reader and Instagram', commercialExtra: 600
    },
    {
      id: 'email-swipe-file', code: 'EM', title: 'Email Marketing Swipe File', category: 'Tools', cover: 'inbox', theme: 'blush',
      price: 1499, oldPrice: 0, rating: 4.6, reviews: 96, badge: '', badgeClass: '', featured: 9, date: 7,
      tagline: '50 plug and play emails for launches, carts and warm follow ups.',
      description: 'Copy, adapt and send. This swipe file gives you emails that are ready to send for welcome sequences, product launches, abandoned carts and quiet weeks.',
      includes: ['50 email templates', 'Launch and cart sequences', 'Subject line bank', 'Google Docs and Notion copies'],
      highlights: ['50 emails', 'Ready to copy', '4 sequences'], audience: 'store owners and course creators', format: '50 email templates', tools: 'Google Docs, Notion or any email tool', commercialExtra: 800
    },
    {
      id: 'content-calendar-2027', code: 'CC', title: 'Content Calendar 2027', category: 'Tools', cover: 'calendar', theme: 'lavender',
      price: 999, oldPrice: 0, rating: 4.7, reviews: 74, badge: 'New', badgeClass: 'new', featured: 10, date: 11,
      tagline: 'Plan a full year of content in one afternoon.',
      description: 'A dated 2027 calendar with space for every channel, campaign and holiday. Pick from 120 post ideas and map your next twelve months in minutes.',
      includes: ['12 month 2027 content calendar', 'Notion and Google Sheets versions', '120 post ideas', 'Colour coded campaign key'],
      highlights: ['120 ideas', 'Notion + Sheets', '2027 dated'], audience: 'creators who like to plan ahead', format: 'Notion + Google Sheets', tools: 'Notion or Google Sheets', commercialExtra: 500
    },
    {
      id: 'digital-empire-bundle', code: 'DE', title: 'The Complete Digital Empire Bundle', category: 'Bundles', cover: 'bundle', theme: 'violet',
      price: 14999, oldPrice: 28890, rating: 5.0, reviews: 168, badge: 'Best value', badgeClass: 'value', featured: 11, date: 12, licenseIncluded: true,
      tagline: 'Every product in the shop. One download. One simple price.',
      description: 'The complete toolkit for launching and growing an online business. You get all 10 individual products, a commercial use license and free updates for 12 months.',
      includes: ['All 10 individual products in the shop', 'Commercial use license included', 'Free updates for 12 months', 'Save Rs 13,891 vs buying separately'],
      highlights: ['10 products', 'Commercial license', '12 months of updates'], audience: 'serious builders and small teams', format: 'Everything in the shop', tools: 'Canva, Notion, Google Sheets & more',
      art: { count: 10 }
    },
    {
      id: 'side-hustle-starter-bundle', code: 'SH', title: 'Side Hustle Starter Bundle', category: 'Bundles', cover: 'bundle', theme: 'ink',
      price: 4999, oldPrice: 6296, rating: 4.9, reviews: 219, badge: '', badgeClass: '', featured: 12, date: 6, licenseIncluded: true,
      tagline: 'Four essentials to launch your first digital product this month.',
      description: 'The simplest way to start. Get the Playbook, Launch Kit, Finance Tracker and 2027 Content Calendar together, with a commercial use license included.',
      includes: ['The Digital Seller’s Playbook', 'Social Media Launch Kit', 'Creator Finance Tracker', 'Content Calendar 2027 + commercial license'],
      highlights: ['4 products', 'Commercial license', 'Save Rs 1,297'], audience: 'first time digital sellers', format: '4 products in one download', tools: 'Canva, Notion, Google Sheets & PDF',
      art: { count: 4 }
    }
  ];

  const CATEGORIES = ['All', 'Templates', 'Courses', 'Ebooks', 'Tools', 'Bundles'];
  const MINI_TAG = { Templates: 'Template', Courses: 'Course', 'Ebooks': 'Ebook', Tools: 'Tool', Bundles: 'Bundle' };

  /* ---------- Helpers ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const byId = (id) => PRODUCTS.find((p) => p.id === id);
  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const formatPKR = (n) => 'Rs ' + Math.round(Number(n) || 0).toLocaleString('en-US');
  const readStore = (key, fallback) => { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; } catch (err) { return fallback; } };
  const writeStore = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (err) { /* storage can be blocked */ } };
  const itemKey = (item) => item.id + '::' + item.license;
  const licenseLabel = (p, license) => p.licenseIncluded ? 'Commercial license included' : (license === 'commercial' ? 'Commercial license' : 'Personal license');
  const unitPrice = (p, license) => p.licenseIncluded ? p.price : p.price + (license === 'commercial' ? (p.commercialExtra || 0) : 0);
  const oldPriceFor = (p, license) => { if (!p.oldPrice) return 0; return p.oldPrice + (!p.licenseIncluded && license === 'commercial' ? (p.commercialExtra || 0) : 0); };
  const normalizeLicense = (p, license) => p.licenseIncluded ? 'commercial' : (license === 'commercial' && p.commercialExtra > 0 ? 'commercial' : 'personal');

  /* ---------- Seller listings ---------- */
  const SELLER_THEMES = { Templates: 'violet', Courses: 'lavender', Ebooks: 'blush', Tools: 'cloud', Bundles: 'ink' };
  function sellerProductToCard(item, index) {
    if (!item || typeof item.id !== 'string' || typeof item.title !== 'string' || !SELLER_THEMES[item.category]) return null;
    const code = item.title.replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'DG';
    const includes = Array.isArray(item.includes) && item.includes.length ? item.includes.filter((x) => typeof x === 'string') : ['Digital download', item.format || 'Instant access'];
    const price = Math.max(0, Math.round(Number(item.price) || 0));
    const file = item.file && typeof item.file.name === 'string' ? { name: item.file.name, size: Number(item.file.size) || 0, type: item.file.type || '' } : null;
    return {
      id: item.id, code, title: item.title, category: item.category, cover: 'custom', theme: SELLER_THEMES[item.category],
      price, oldPrice: Number(item.oldPrice) > price ? Math.round(Number(item.oldPrice)) : 0,
      rating: 0, reviews: 0, badge: 'New', badgeClass: 'new', featured: -1000 + (index || 0), date: 100 + (index || 0),
      tagline: item.tagline || '', description: item.description || '',
      includes, highlights: includes.slice(0, 3), audience: 'creators and small teams',
      format: item.format || 'Digital download', tools: 'any device',
      licenseIncluded: item.commercial === true, commercialExtra: 0,
      image: typeof item.image === 'string' && item.image.indexOf('data:image/') === 0 ? item.image : '',
      file
    };
  }
  (function mergeSellerProducts() {
    const raw = readStore(PRODUCTS_KEY, []);
    if (!Array.isArray(raw)) return;
    let added = 0;
    raw.forEach((item) => {
      if (!item || item.status !== 'published') return;
      const card = sellerProductToCard(item, added);
      if (card && !PRODUCTS.some((p) => p.id === card.id)) { PRODUCTS.push(card); added += 1; }
    });
  })();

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

  const initialPromo = readStore(PROMO_KEY, null);
  const state = {
    user: null,
    cart: loadCart(),
    wishlist: loadWishlist(),
    promo: typeof initialPromo === 'string' && PROMO_CODES[initialPromo] ? initialPromo : null,
    category: 'All',
    sort: 'featured',
    search: '',
    showAll: false,
    modal: { id: null, view: 0, license: 'personal', qty: 1 },
    checkout: null
  };
  let promoFeedback = null;

  /* ---------- Account storage ---------- */
  const loadUsers = () => {
    const raw = readStore(USERS_KEY, []);
    return Array.isArray(raw) ? raw.filter((u) => u && typeof u.email === 'string' && typeof u.pass === 'string' && typeof u.name === 'string') : [];
  };
  const saveUsers = (users) => writeStore(USERS_KEY, users);
  const findUser = (email) => loadUsers().find((u) => u.email === String(email || '').trim().toLowerCase()) || null;

  /* Carry the signed in account between pages. Firefox keeps localStorage
     separate for each file:// page, so the profile and seller pages read
     this payload from the link that opens them. */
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
    if (Array.isArray(data.c)) { const cur = readStore(CART_KEY, []); if (!Array.isArray(cur) || !cur.length) writeStore(CART_KEY, data.c); }
  };
  function outgoingBridge() {
    if (!state.user) return null;
    const u = findUser(state.user.email);
    if (!u) return null;
    const data = { s: state.user.email, u: u };
    const wish = readStore(WISHLIST_KEY, []);
    if (Array.isArray(wish) && wish.length) data.w = wish;
    const orders = readStore(ORDERS_KEY, {});
    if (orders && typeof orders === 'object' && !Array.isArray(orders) && Object.keys(orders).length) data.o = orders;
    const products = readStore(PRODUCTS_KEY, []);
    if (Array.isArray(products) && products.length) data.p = products;
    if (data.p && encodeBridge(data).length > 60000) delete data.p;
    if (data.o && encodeBridge(data).length > 60000) delete data.o;
    return encodeBridge(data).length <= 120000 ? data : null;
  }
  importBridge(bridgeRead());
  state.cart = loadCart();
  state.wishlist = loadWishlist();
  const firstName = (name) => String(name || '').trim().split(/\s+/)[0] || 'friend';
  const initialsOf = (name) => {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    return (parts.slice(0, 2).map((w) => w.charAt(0)).join('') || 'U').toUpperCase();
  };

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
  function methodTitle(pm) {
    const name = pm.brand || (pm.type === 'jazzcash' ? 'JazzCash' : pm.type === 'easypaisa' ? 'EasyPaisa' : 'Card');
    return name + ' ending ' + (pm.last4 || '0000');
  }

  (function restoreSession() {
    const saved = readStore(SESSION_KEY, null);
    const last = readStore(LAST_USER_KEY, null);
    let user = typeof saved === 'string' ? findUser(saved) : null;
    if (!user && typeof last === 'string') user = findUser(last);
    if (!user) return;
    if (user.status === 'suspended') { writeStore(SESSION_KEY, null); return; }
    writeStore(SESSION_KEY, user.email);
    writeStore(LAST_USER_KEY, user.email);
    state.user = { name: user.name, email: user.email, joined: user.joined || '', role: user.role === 'seller' ? 'seller' : 'buyer' };
  })();

  /* ---------- Cover art (pure CSS/HTML) ---------- */
  const winBar = (title, tag) => '<div class="win-bar"><span class="dots"><i></i><i></i><i></i></span><em>' + title + '</em>' + (tag ? '<span class="win-tag">' + tag + '</span>' : '') + '</div>';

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
          '<div class="notion-stats"><div><b>Rs 84k</b><span>Revenue</span></div><div><b>12</b><span>Orders</span></div></div>' +
          '<div class="notion-row"><span>Weekly goal</span><em>72%</em></div><div class="notion-bar"><i></i></div>' +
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
          '<span class="art-tag">8 modules · 4.5 hrs</span>');
      case 'pitch':
        return wrap('art-pitch',
          '<div class="p-slide ps3"></div><div class="p-slide ps2"></div>' +
          '<div class="p-slide ps1"><small>' + p.art.kicker + '</small><strong>' + p.art.headline + '</strong>' +
          '<div class="p-bars"><i style="height:34%"></i><i style="height:56%"></i><i style="height:44%"></i><i style="height:76%"></i><i style="height:62%"></i><i style="height:96%"></i></div></div>' +
          '<span class="art-tag">' + p.art.count + ' slides</span>');
      case 'sheet':
        return wrap('art-sheet',
          '<div class="sheet-win"><div class="sheet-head"><b>Finance Tracker</b><span>2027</span></div>' +
          '<div class="sheet-cards"><div><small>Income</small><b>Rs 184k</b></div><div><small>Saved</small><b>Rs 62k</b></div></div>' +
          '<div class="sheet-rows"><div class="sheet-row"><span>Template sales</span><b class="plus">+ Rs 48,500</b></div><div class="sheet-row"><span>Course sales</span><b class="plus">+ Rs 92,000</b></div><div class="sheet-row"><span>Design tools</span><b>- Rs 9,200</b></div></div></div>' +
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
          '<div class="phone-panel"><div class="phone-head"><span>@yourbrand</span><b>+248%</b></div>' +
          '<div class="phone-bars"><i style="height:30%"></i><i style="height:42%"></i><i style="height:37%"></i><i style="height:58%"></i><i style="height:68%"></i><i style="height:94%"></i></div>' +
          '<div class="phone-foot"><span>Reach</span><span>Last 30 days</span></div></div>' +
          '<span class="art-tag">Growth blueprint</span>');
      case 'bundle':
        return wrap('art-bundle',
          '<div class="b-card bc1"><small>Ebook</small><b>Playbook</b></div><div class="b-card bc2"><small>Course</small><b>Bootcamp</b></div>' +
          '<div class="b-card bc3"><small>Bundle</small><strong>' + p.art.count + '</strong><span>digital products</span></div>' +
          '<span class="art-tag">Pay once. Keep forever.</span>');
      case 'custom':
        if (p.image) return wrap('art-custom', '<img class="custom-cover-img" src="' + esc(p.image) + '" alt="" loading="lazy" /><span class="art-tag">' + esc(p.format) + '</span>');
        return wrap('art-custom art-custom-plain', '<div class="custom-art"><small>' + esc(p.category) + '</small><b>' + esc(p.code) + '</b><strong>' + esc(p.title) + '</strong></div><span class="art-tag">' + esc(p.format) + '</span>');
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
      '<div class="vibe-foot"><span>' + esc(p.format) + '</span><span>Instant access</span></div></div>';
  }

  function miniCover(p) {
    return '<span class="mini-cover theme-' + p.theme + '" aria-hidden="true"><span>' + MINI_TAG[p.category] + '</span><b>' + esc(p.code) + '</b></span>';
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
    const percent = state.promo && PROMO_CODES[state.promo] ? PROMO_CODES[state.promo] : 0;
    const discount = percent ? Math.round(subtotal * percent / 100) : 0;
    const hasCalendar = lines.some((l) => l.id === GIFT_ID);
    const freeGift = subtotal >= GIFT_THRESHOLD && !hasCalendar && lines.length > 0;
    return {
      lines, subtotal, discount, total: subtotal - discount, percent,
      freeGift, hasCalendar, giftProduct: byId(GIFT_ID),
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

  function renderHero() {
    const os = byId('digital-empire-os');
    const kit = byId('social-media-launch-kit');
    const book = byId('digital-playbook');
    if (!heroStage || !os || !kit || !book) return;
    heroStage.innerHTML =
      '<div class="stage-pill stage-pill-1"><span class="stars" aria-hidden="true">★★★★★</span> 4.9 from 2,400+ reviews</div>' +
      '<div class="stage-main">' + coverArt(os, 0) + '</div>' +
      '<div class="stage-mini stage-mini-a">' + coverArt(kit, 0) + '</div>' +
      '<div class="stage-mini stage-mini-b">' + coverArt(book, 0) + '</div>' +
      '<div class="stage-pill stage-pill-2"><span class="pulse-dot"></span> Instant download</div>' +
      '<div class="stage-badge"><b>12k+</b> creators</div>';
  }

  function renderBundleStage() {
    const bundle = byId('digital-empire-bundle');
    if (!bundleStage || !bundle) return;
    bundleStage.innerHTML = '<div class="bundle-sticker"><b>-48%</b> bundle</div>' + coverArt(bundle, 0);
  }

  function renderTicker() {
    if (!tickerTrack) return;
    const phrases = ['Templates', 'Courses', 'Ebooks', 'Tools', 'Bundles', 'Instant download', 'Commercial licenses', 'Made in Pakistan'];
    const group = '<div class="ticker-group">' + phrases.map((text) => '<span class="ticker-item">' + text + ICON.spark + '</span>').join('') + '</div>';
    tickerTrack.innerHTML = group + group;
  }

  /* ---------- Shop ---------- */
  const productGrid = $('#productGrid');
  const filterChips = $('#filterChips');
  const resultCount = $('#resultCount');
  const clearFiltersBtn = $('#clearFilters');
  const loadMoreWrap = $('#loadMoreWrap');
  const loadMoreBtn = $('#loadMoreBtn');
  const sortSelect = $('#sortSelect');

  function getFilteredProducts() {
    const query = state.search.trim().toLowerCase();
    let list = PRODUCTS.filter((p) => {
      if (state.category !== 'All' && p.category !== state.category) return false;
      if (!query) return true;
      const haystack = [p.title, p.tagline, p.category, p.description, p.format, p.tools].concat(p.includes).join(' ').toLowerCase();
      return haystack.includes(query);
    });
    const sorted = list.slice();
    switch (state.sort) {
      case 'price-asc': sorted.sort((a, b) => a.price - b.price); break;
      case 'price-desc': sorted.sort((a, b) => b.price - a.price); break;
      case 'rating': sorted.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews); break;
      case 'newest': sorted.sort((a, b) => b.date - a.date); break;
      default: sorted.sort((a, b) => a.featured - b.featured);
    }
    return sorted;
  }

  function renderChips() {
    if (!filterChips) return;
    filterChips.innerHTML = CATEGORIES.map((cat) => {
      const count = cat === 'All' ? PRODUCTS.length : PRODUCTS.filter((p) => p.category === cat).length;
      return '<button class="chip" type="button" data-category="' + esc(cat) + '" aria-pressed="' + (state.category === cat) + '">' + esc(cat) + ' <span>' + count + '</span></button>';
    }).join('');
  }

  function productCard(p, index) {
    const saved = state.wishlist.includes(p.id);
    const old = p.oldPrice && p.oldPrice > p.price;
    const badge = p.badge ? '<span class="badge badge-' + p.badgeClass + '">' + esc(p.badge) + '</span>' : '';
    const ratingHtml = p.reviews > 0
      ? '<span class="rating"><i aria-hidden="true">★</i> ' + p.rating.toFixed(1) + ' <span>(' + p.reviews + ')</span></span>'
      : '<span class="rating rating-new">New listing</span>';
    return '<article class="product-card reveal" style="--delay:' + ((index % 3) * 60) + 'ms">' +
      '<div class="product-cover-wrap">' +
        '<button class="product-cover-btn" type="button" data-quickview="' + p.id + '" aria-label="Quick view: ' + esc(p.title) + '">' + coverArt(p, 0) + '</button>' +
        badge +
        '<button class="wish-btn' + (saved ? ' active' : '') + '" type="button" data-wish="' + p.id + '" aria-pressed="' + saved + '" aria-label="' + (saved ? 'Remove ' : 'Save ') + esc(p.title) + (saved ? ' from' : ' to') + ' wishlist">' + ICON.heart + '</button>' +
        '<button class="quick-view-btn" type="button" data-quickview="' + p.id + '">Quick view</button>' +
      '</div>' +
      '<div class="product-info">' +
        '<div class="product-meta"><span>' + esc(p.category) + '</span>' + ratingHtml + '</div>' +
        '<h3 class="product-title"><button class="product-title-btn" type="button" data-quickview="' + p.id + '">' + esc(p.title) + '</button></h3>' +
        '<p class="product-tagline">' + esc(p.tagline) + '</p>' +
        '<div class="product-bottom">' +
          '<div class="price"><strong>' + formatPKR(p.price) + '</strong>' + (old ? '<s>' + formatPKR(p.oldPrice) + '</s>' : '') + '</div>' +
          '<button class="card-add" type="button" data-add="' + p.id + '" aria-label="Add ' + esc(p.title) + ' to cart">' + ICON.plus + ' Add</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderShop() {
    if (!productGrid) return;
    const filtered = getFilteredProducts();
    const showAllMatches = state.showAll || state.search.trim() !== '' || state.category !== 'All';
    const visible = showAllMatches ? filtered : filtered.slice(0, INITIAL_VISIBLE);

    renderChips();
    if (state.sort !== 'featured') sortSelect.value = state.sort;

    const hasFilters = state.category !== 'All' || state.search.trim() !== '' || state.sort !== 'featured';
    if (clearFiltersBtn) clearFiltersBtn.hidden = !hasFilters;

    if (!filtered.length) {
      resultCount.textContent = 'No products match your search.';
      productGrid.innerHTML = '<div class="shop-empty"><span class="empty-icon" aria-hidden="true">' + ICON.search + '</span><h3>No products found</h3><p>Try a different word, or clear the filters to see the full shop again.</p><button class="btn btn-primary" type="button" data-clear-filters>Clear filters</button></div>';
      loadMoreWrap.hidden = true;
      return;
    }

    resultCount.textContent = 'Showing ' + visible.length + ' of ' + filtered.length + ' product' + (filtered.length === 1 ? '' : 's');
    productGrid.innerHTML = visible.map((p, i) => productCard(p, i)).join('');
    loadMoreWrap.hidden = state.showAll || filtered.length <= INITIAL_VISIBLE || state.category !== 'All' || state.search.trim() !== '';
    if (loadMoreBtn) loadMoreBtn.textContent = 'Show all ' + PRODUCTS.length + ' products';
    observeReveals(productGrid);
  }

  function clearAllFilters() {
    state.category = 'All';
    state.search = '';
    state.sort = 'featured';
    state.showAll = false;
    const searchInput = $('#searchInput');
    const searchClear = $('#searchClear');
    if (searchInput) searchInput.value = '';
    if (searchClear) searchClear.hidden = true;
    if (sortSelect) sortSelect.value = 'featured';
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
  const authPinForm = $('#authPinForm');
  const authTabs = authModal ? $('.auth-tabs', authModal) : null;
  let pendingPin = null;

  function renderAccountButton() {
    if (!accountBtn || !accountAvatar || !accountLabel) return;
    const u = state.user;
    if (u) {
      const rec = findUser(u.email);
      const photo = rec && typeof rec.avatar === 'string' ? rec.avatar : '';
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

  function setAuthTab(tab) {
    const isSignup = tab === 'signup';
    pendingPin = null;
    if (authTabs) authTabs.hidden = false;
    if (authModal) $$('.auth-tab', authModal).forEach((btn) => btn.setAttribute('aria-selected', String(btn.dataset.authTab === (isSignup ? 'signup' : 'signin'))));
    if (authPinForm) { authPinForm.hidden = true; clearErrors(authPinForm); }
    if (signinForm) { signinForm.hidden = isSignup; clearErrors(signinForm); }
    if (signupForm) { signupForm.hidden = !isSignup; clearErrors(signupForm); }
    if (authTitle) authTitle.textContent = isSignup ? 'Create your account' : 'Welcome back';
    if (authSub) authSub.textContent = isSignup ? 'Join Pak Digi Empire and keep your saved items, orders and payment methods in one place.' : 'Sign in to see your saved items, orders and payment methods.';
    resetPasswordToggles();
  }

  function showPinStep(user) {
    if (!authPinForm) return;
    if (authTabs) authTabs.hidden = true;
    if (signinForm) signinForm.hidden = true;
    if (signupForm) signupForm.hidden = true;
    clearErrors(authPinForm);
    authPinForm.hidden = false;
    if (authTitle) authTitle.textContent = 'Two step check';
    if (authSub) authSub.textContent = 'Enter your 6 digit PIN to finish signing in as ' + user.email + '.';
    const pin = $('#authPin');
    if (pin) { pin.value = ''; window.setTimeout(() => pin.focus({ preventScroll: true }), 60); }
  }

  async function handlePinSubmit(event) {
    event.preventDefault();
    if (!authPinForm) return;
    clearErrors(authPinForm);
    const pinInput = $('#authPin');
    const pin = digitsOf(pinInput ? pinInput.value : '');
    if (!/^\d{6}$/.test(pin)) {
      setError('authPin', 'authPinError', 'Enter your 6 digit PIN.');
      if (pinInput) pinInput.focus();
      return;
    }
    const user = pendingPin ? findUser(pendingPin) : null;
    const hash = await hashPassword('pin::' + pin);
    if (!user || !user.pin || user.pin !== hash) {
      setError('authPin', 'authPinError', 'That PIN is not correct. Try again.');
      if (pinInput) { pinInput.focus(); pinInput.select(); }
      return;
    }
    pendingPin = null;
    signInAs(user);
  }

  function focusAuthField(tab) {
    window.setTimeout(() => {
      const field = $(tab === 'signup' ? '#signupName' : '#signinEmail');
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

  function signInAs(user) {
    const users = loadUsers();
    const idx = users.findIndex((u) => u.email === user.email);
    if (idx >= 0) {
      users[idx] = Object.assign({}, users[idx], { lastLogin: new Date().toISOString() });
      saveUsers(users);
    }
    const fresh = findUser(user.email) || user;
    state.user = { name: fresh.name, email: fresh.email, joined: fresh.joined || '', role: fresh.role === 'seller' ? 'seller' : 'buyer' };
    writeStore(SESSION_KEY, fresh.email);
    writeStore(LAST_USER_KEY, fresh.email);
    finishAuth('signin');
  }

  function readOrders() {
    const raw = readStore(ORDERS_KEY, {});
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  }

  function saveOrderForUser(order) {
    if (!state.user) return;
    if (String(order.email || '').trim().toLowerCase() !== state.user.email) return;
    const all = readOrders();
    const list = Array.isArray(all[state.user.email]) ? all[state.user.email] : [];
    list.unshift({ id: order.id, date: order.date, total: order.total, name: order.name || '', status: 'completed', payment: order.payment || '', items: order.items.map((it) => ({ id: it.id || '', title: it.title, meta: it.meta, price: it.price })) });
    all[state.user.email] = list.slice(0, 12);
    writeStore(ORDERS_KEY, all);
  }

  function syncCheckoutIdentity() {
    if (!state.user || !state.checkout) return;
    const d = state.checkout.data;
    if (!d.email) d.email = state.user.email;
    if (!d.name) d.name = state.user.name;
  }

  function finishAuth(kind) {
    renderAccountButton();
    syncCheckoutIdentity();
    if (authModal && authModal.open) authModal.close();
    if (new URLSearchParams(window.location.search).get('next') === 'seller') {
      const payload = outgoingBridge();
      window.location.href = payload ? bridgeHref('seller.html', payload) : 'seller.html';
      return;
    }
    const u = state.user;
    const first = u ? firstName(u.name) : 'friend';
    if (kind === 'signup') {
      showMessage({
        tone: 'success', icon: ICON.user, title: 'Account created',
        text: 'Welcome, ' + first + '. Your account is ready. Open your profile to see your saved items, orders and payment methods.',
        actions: [
          { label: 'Open your profile', href: 'profile.html', primary: true },
          { label: 'Continue shopping', primary: false }
        ]
      });
      return;
    }
    showMessage({
      tone: 'success', icon: ICON.check, title: 'You’re signed in',
      text: 'Welcome back, ' + first + '. Your saved items, orders and payment methods are ready on your profile page.',
      actions: [
        { label: 'Open your profile', href: 'profile.html', primary: true },
        { label: 'Continue shopping', primary: false }
      ]
    });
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
    const user = findUser(email);
    const pass = await hashPassword(password);
    if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = label; }
    if (!user || user.pass !== pass) {
      setError('signinPassword', 'signinPasswordError', 'That email and password do not match a saved account.');
      const pw = $('#signinPassword');
      if (pw) { pw.focus(); pw.select(); }
      return;
    }
    if (user.status === 'suspended') {
      setError('signinEmail', 'signinEmailError', 'This account is suspended. Contact support for help.');
      const em = $('#signinEmail');
      if (em) em.focus();
      return;
    }
    if (user.twoStep && user.pin) {
      pendingPin = user.email;
      showPinStep(user);
      return;
    }
    signInAs(user);
  }

  async function handleSignup(event) {
    event.preventDefault();
    if (!signupForm) return;
    clearErrors(signupForm);
    const name = ($('#signupName').value || '').trim().replace(/\s+/g, ' ');
    const email = ($('#signupEmail').value || '').trim().toLowerCase();
    const password = $('#signupPassword').value || '';
    const confirm = $('#signupConfirm').value || '';
    let firstInvalid = null;
    if (name.length < 2) { setError('signupName', 'signupNameError', 'Enter your full name.'); firstInvalid = firstInvalid || $('#signupName'); }
    if (!EMAIL_RE.test(email)) { setError('signupEmail', 'signupEmailError', 'Enter a valid email, like you@example.com.'); firstInvalid = firstInvalid || $('#signupEmail'); }
    else if (findUser(email)) { setError('signupEmail', 'signupEmailError', 'An account with this email already exists. Sign in instead.'); firstInvalid = firstInvalid || $('#signupEmail'); }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) { setError('signupPassword', 'signupPasswordError', 'Use 8 or more characters with a letter and a number.'); firstInvalid = firstInvalid || $('#signupPassword'); }
    if (!confirm) { setError('signupConfirm', 'signupConfirmError', 'Enter your password again.'); firstInvalid = firstInvalid || $('#signupConfirm'); }
    else if (confirm !== password) { setError('signupConfirm', 'signupConfirmError', 'The passwords do not match.'); firstInvalid = firstInvalid || $('#signupConfirm'); }
    if (firstInvalid) { firstInvalid.focus(); return; }
    const submitBtn = signupForm.querySelector('button[type="submit"]');
    const label = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Creating account...'; }
    const pass = await hashPassword(password);
    const users = loadUsers();
    if (users.some((u) => u.email === email)) {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = label; }
      setError('signupEmail', 'signupEmailError', 'An account with this email already exists. Sign in instead.');
      const em = $('#signupEmail');
      if (em) em.focus();
      return;
    }
    const nowIso = new Date().toISOString();
    const user = { name, email, pass, joined: nowIso, lastLogin: nowIso, role: 'buyer', status: 'active' };
    users.push(user);
    saveUsers(users);
    state.user = { name: user.name, email: user.email, joined: user.joined, role: 'buyer' };
    writeStore(SESSION_KEY, user.email);
    writeStore(LAST_USER_KEY, user.email);
    if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = label; }
    finishAuth('signup');
  }

  /* ---------- Cart ---------- */
  const cartItems = $('#cartItems');
  const cartSummary = $('#cartSummary');
  const cartTotals = $('#cartTotals');
  const cartCount = $('#cartCount');
  const cartTitleCount = $('#cartTitleCount');
  const cartToggle = $('#cartToggle');
  const promoForm = $('#promoForm');
  const promoInput = $('#promoInput');
  const promoMessage = $('#promoMessage');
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
    if (promoMessage) {
      promoMessage.textContent = promoFeedback ? promoFeedback.text : '';
      promoMessage.className = 'form-note' + (promoFeedback ? ' ' + promoFeedback.type : '');
    }
    if (!pricing.lines.length) {
      cartSummary.hidden = true;
      cartItems.innerHTML = emptyStateHtml(ICON.emptyBag, 'Your cart is empty', 'Your next launch starts with one good tool. Explore the shop and find your first step.', 'Explore products');
      return;
    }
    cartSummary.hidden = false;
    if (promoInput) promoInput.value = state.promo || '';

    const percent = Math.min(100, Math.round((pricing.subtotal / GIFT_THRESHOLD) * 100));
    let giftHtml = '';
    if (pricing.freeGift) {
      giftHtml = '<div class="gift-progress is-unlocked"><p class="pg-text"><strong>Free gift unlocked!</strong> Content Calendar 2027 is in your bag, on us.</p><div class="pg-track"><div class="pg-fill" style="width:100%"></div></div></div>';
    } else if (pricing.hasCalendar && pricing.subtotal >= GIFT_THRESHOLD) {
      giftHtml = '<div class="gift-progress is-unlocked"><p class="pg-text"><strong>Free gift unlocked.</strong> Your Content Calendar 2027 is already in the bag.</p><div class="pg-track"><div class="pg-fill" style="width:100%"></div></div></div>';
    } else {
      giftHtml = '<div class="gift-progress"><p class="pg-text">Add <strong>' + formatPKR(pricing.remaining) + '</strong> more to get <strong>Content Calendar 2027</strong> free.</p><div class="pg-track"><div class="pg-fill" style="width:' + percent + '%"></div></div></div>';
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

    const discountRow = pricing.discount
      ? '<div class="summary-row"><span>Discount (' + esc(state.promo) + ') <button type="button" class="promo-remove" data-remove-promo>Remove</button></span><span class="discount">-' + formatPKR(pricing.discount) + '</span></div>'
      : '';
    cartTotals.innerHTML =
      '<div class="summary-row"><span>Subtotal</span><strong>' + formatPKR(pricing.subtotal) + '</strong></div>' +
      discountRow +
      '<div class="summary-row"><span>Delivery</span><strong>Instant · Free</strong></div>' +
      (pricing.freeGift ? '<div class="summary-row"><span>Free gift</span><span class="discount">Included</span></div>' : '') +
      '<div class="summary-row total"><span>Total</span><strong>' + formatPKR(pricing.total) + '</strong></div>' +
      '<p class="summary-note">Taxes included. Instant digital delivery.</p>';
    if (checkoutBtn) checkoutBtn.innerHTML = 'Checkout securely · ' + formatPKR(pricing.total) + ' ' + ICON.arrow;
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
    promoFeedback = null;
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

  /* ---------- Product modal ---------- */
  const productModalBody = $('#productModalBody');

  function renderProductModal() {
    const p = byId(state.modal.id);
    if (!p || !productModalBody) return;
    const badge = p.badge ? '<span class="pm-badge">' + esc(p.badge) + '</span>' : '';
    const ratingLine = p.reviews > 0
      ? '<div class="pm-rating"><span class="stars" aria-hidden="true">★★★★★</span><span><strong>' + p.rating.toFixed(1) + '</strong> (' + p.reviews + ' reviews)</span><span aria-hidden="true">·</span><span>' + esc(p.format) + '</span></div>'
      : '<div class="pm-rating"><span><strong>New listing</strong></span><span aria-hidden="true">·</span><span>' + esc(p.format) + '</span></div>';
    const licenseHtml = p.licenseIncluded
      ? '<div class="license-included"><span aria-hidden="true">✓</span><span><strong>Commercial use license included.</strong> Use it for your own brand or for client work.</span></div>'
      : (p.commercialExtra > 0
        ? '<fieldset class="pm-license"><legend>Choose your license</legend><div class="license-options">' +
          '<label class="license-option"><input type="radio" name="license" value="personal"' + (state.modal.license === 'personal' ? ' checked' : '') + ' /><span class="license-dot" aria-hidden="true"></span><span class="license-text"><strong>Personal use</strong><small>For your own projects</small></span></label>' +
          '<label class="license-option"><input type="radio" name="license" value="commercial"' + (state.modal.license === 'commercial' ? ' checked' : '') + ' /><span class="license-dot" aria-hidden="true"></span><span class="license-text"><strong>Commercial use</strong><small>+ ' + formatPKR(p.commercialExtra) + ' · for client work</small></span></label>' +
          '</div></fieldset>'
        : '<div class="license-included"><span aria-hidden="true">✓</span><span><strong>Personal use license.</strong> Use it for your own projects.</span></div>');

    productModalBody.innerHTML =
      '<button class="icon-btn pm-close" type="button" data-close-dialog aria-label="Close product details">' + ICON.close + '</button>' +
      '<div class="pm-gallery">' +
        '<div class="pm-main-art" id="pmMainArt">' + coverArt(p, state.modal.view) + '</div>' +
        '<div class="pm-thumbs" role="group" aria-label="Product previews">' +
          ['Cover', 'Inside', 'Details'].map((label, i) =>
            '<button class="pm-thumb" type="button" data-pm-view="' + i + '" aria-pressed="' + (state.modal.view === i) + '">' + coverArt(p, i) + '<span>' + label + '</span></button>'
          ).join('') +
        '</div>' +
      '</div>' +
      '<div class="pm-info">' +
        '<div class="pm-meta"><span class="pm-cat">' + esc(p.category) + '</span>' + badge + '</div>' +
        '<h2 class="pm-title" id="pmTitle">' + esc(p.title) + '</h2>' +
        ratingLine +
        '<p class="pm-tagline">' + esc(p.tagline) + '</p>' +
        '<p class="pm-desc">' + esc(p.description) + '</p>' +
        '<div class="pm-price-row"><span class="pm-price" id="pmPrice"></span><s class="pm-old" id="pmOld"></s></div>' +
        '<div class="pm-includes"><h4>What you get</h4><ul>' + p.includes.map((item) => '<li>' + esc(item) + '</li>').join('') + '</ul></div>' +
        licenseHtml +
        '<div class="pm-buy">' +
          '<div class="pm-qty-row"><span class="sr-only" id="pmQtyLabel">Quantity</span><div class="qty-stepper pm-qty" role="group" aria-labelledby="pmQtyLabel">' +
            '<button type="button" data-pm-qty="-1" aria-label="Decrease quantity">-</button><span id="pmQty" aria-live="polite">1</span><button type="button" data-pm-qty="1" aria-label="Increase quantity">+</button>' +
          '</div></div>' +
          '<button class="btn btn-primary pm-add" id="pmAddBtn" type="button"></button>' +
        '</div>' +
        '<ul class="pm-trust">' +
          '<li>' + ICON.bolt + ' Instant download after checkout</li>' +
          '<li>' + ICON.shield + ' Secure checkout with card, JazzCash or EasyPaisa</li>' +
          '<li>' + ICON.file + ' Works with ' + esc(p.tools) + '</li>' +
        '</ul>' +
      '</div>';
    updateModalPrice();
  }

  function updateModalPrice() {
    const p = byId(state.modal.id);
    if (!p) return;
    const unit = unitPrice(p, state.modal.license);
    const total = unit * state.modal.qty;
    const old = oldPriceFor(p, state.modal.license);
    const priceEl = $('#pmPrice');
    const oldEl = $('#pmOld');
    const qtyEl = $('#pmQty');
    const addBtn = $('#pmAddBtn');
    if (priceEl) priceEl.textContent = formatPKR(total);
    if (oldEl) { if (old) { oldEl.textContent = formatPKR(old); oldEl.hidden = false; } else { oldEl.hidden = true; } }
    if (qtyEl) qtyEl.textContent = String(state.modal.qty);
    if (addBtn) addBtn.innerHTML = ICON.bag + ' Add to cart · ' + formatPKR(total);
  }

  function openProduct(id) {
    const p = byId(id);
    if (!p) return;
    state.modal = { id: p.id, view: 0, license: p.licenseIncluded ? 'commercial' : 'personal', qty: 1 };
    renderProductModal();
    openDialog(productModal);
    const inner = productModal.querySelector('.product-modal-inner');
    if (inner) inner.scrollTop = 0;
  }

  function setModalView(view) {
    const p = byId(state.modal.id);
    if (!p) return;
    state.modal.view = view;
    const main = $('#pmMainArt');
    if (main) main.innerHTML = coverArt(p, view);
    $$('[data-pm-view]', productModal).forEach((btn) => btn.setAttribute('aria-pressed', String(Number(btn.dataset.pmView) === view)));
  }

  /* ---------- Checkout ---------- */
  const coProgress = $('#coProgress');
  const coGrid = $('#coGrid');
  const coMain = $('#coMain');
  const coSummary = $('#coSummary');
  const freshCheckout = () => {
    const u = state.user ? findUser(state.user.email) : null;
    const methods = u && Array.isArray(u.paymentMethods) ? u.paymentMethods.filter((pm) => pm && typeof pm.id === 'string') : [];
    const def = methods.find((pm) => pm.default) || methods[0] || null;
    return {
      step: 1,
      data: {
        email: state.user ? state.user.email : '',
        name: state.user ? state.user.name : '',
        phone: '',
        payment: def ? 'saved:' + def.id : 'card',
        cardName: '', cardNumber: '', expiry: '', cvc: '', wallet: '', saveMethod: true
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
    if (pricing.freeGift) html += summaryItem(pricing.giftProduct, 'personal', 1, 'FREE', true);
    html += '</div><div class="co-sum-totals">' +
      '<div class="summary-row"><span>Subtotal</span><strong>' + formatPKR(pricing.subtotal) + '</strong></div>' +
      (pricing.discount ? '<div class="summary-row"><span>Discount (' + esc(state.promo) + ')</span><span class="discount">-' + formatPKR(pricing.discount) + '</span></div>' : '') +
      '<div class="summary-row"><span>Delivery</span><strong>Instant · Free</strong></div>' +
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
    const u = state.user ? findUser(state.user.email) : null;
    const saved = u && Array.isArray(u.paymentMethods) ? u.paymentMethods.filter((pm) => pm && typeof pm.id === 'string') : [];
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
      payFields = '<div class="pay-fields"><div class="field"><label for="coWallet">' + label + ' mobile number</label><input id="coWallet" name="wallet" type="tel" inputmode="tel" placeholder="03XX XXXXXXX" value="' + esc(d.wallet) + '" autocomplete="tel" /><span class="field-error" id="coWalletError" hidden></span></div></div>';
    }
    const saveBox = state.user && activeType !== 'saved'
      ? '<label class="pay-save-row"><input type="checkbox" id="coSaveMethod" name="saveMethod"' + (d.saveMethod ? ' checked' : '') + ' /><span>Save this method to my account</span></label>'
      : '';
    coMain.innerHTML = '<form id="coPaymentForm" novalidate>' +
      '<h2 class="co-form-title" id="coTitle">Payment</h2>' +
      '<p class="co-form-sub">Choose how you would like to pay. ' + (state.user ? 'Your saved methods are ready below.' : 'Sign in next time to check out faster with saved methods.') + '</p>' +
      '<div class="co-note">' + ICON.lock + '<span>Your payment is protected. Card numbers are saved only as the last 4 digits, and security codes are never stored.</span></div>' +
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
    const dlLinks = items.filter((it) => it.id && byId(it.id)).map((it) => '<a class="order-dl" href="index.html?product=' + encodeURIComponent(it.id) + '">' + ICON.download + ' ' + esc(it.title) + '</a>').join('');
    coMain.innerHTML = '<div class="co-success">' +
      '<span class="success-mark" aria-hidden="true">' + ICON.check + '</span>' +
      '<h2 id="coTitle">Order confirmed.</h2>' +
      '<p>Thanks' + (order.name ? ', ' + esc(order.name.split(' ')[0]) : '') + '. Your payment is complete and your files are ready below. A copy of this order is saved in your profile under Orders.</p>' +
      '<div class="order-card">' +
        '<div class="order-meta"><span>Order <strong>' + esc(order.id) + '</strong></span><span>' + esc(order.date) + '</span></div>' +
        items.map((it) => '<div class="order-item"><span>' + esc(it.title) + '<small>' + esc(it.meta) + '</small></span><span>' + (it.price === 0 ? 'FREE' : formatPKR(it.price)) + '</span></div>').join('') +
        (order.payment ? '<div class="order-payment"><span>Paid with</span><strong>' + esc(order.payment) + '</strong></div>' : '') +
        '<div class="order-total"><span>Total paid</span><strong>' + formatPKR(order.total) + '</strong></div>' +
      '</div>' +
      (dlLinks ? '<div class="order-downloads"><p class="order-downloads-title">Your downloads</p>' + dlLinks + '</div>' : '') +
      '<div class="order-actions">' + (state.user ? '<a class="btn btn-primary btn-lg" href="profile.html">View my orders ' + ICON.arrow + '</a>' : '') + '<button class="btn btn-ghost btn-lg" type="button" data-close-dialog>Continue shopping</button></div>' +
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
      const u = state.user ? findUser(state.user.email) : null;
      const id = d.payment.slice(6);
      const pm = u && Array.isArray(u.paymentMethods) ? u.paymentMethods.find((m) => m.id === id) : null;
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
    }
    if (firstInvalid) { firstInvalid.focus(); return; }
    const btn = $('#coPayBtn');
    if (btn) { btn.disabled = true; btn.innerHTML = '<span class="processing"><span class="spinner" aria-hidden="true"></span> Processing…</span>'; }
    const back = $('#coBackBtn');
    if (back) back.disabled = true;
    window.setTimeout(completeOrder, 850);
  }

  function describePayment(d) {
    if (/^saved:/.test(d.payment)) {
      const u = state.user ? findUser(state.user.email) : null;
      const pm = u && Array.isArray(u.paymentMethods) ? u.paymentMethods.find((m) => m.id === d.payment.slice(6)) : null;
      if (pm) return { type: pm.type || 'card', label: methodTitle(pm), newMethod: null };
    }
    if (d.payment === 'card') {
      const digits = digitsOf(d.cardNumber);
      const brand = cardBrandOf(digits);
      const last4 = digits.slice(-4);
      const newMethod = state.user ? { id: 'pm-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type: 'card', brand: brand, holder: d.cardName || state.user.name, last4: last4, expiry: d.expiry, default: false } : null;
      return { type: 'card', label: brand + ' ending ' + last4, newMethod: newMethod };
    }
    const walletDigits = digitsOf(d.wallet);
    const name = d.payment === 'jazzcash' ? 'JazzCash' : 'EasyPaisa';
    const newMethod = state.user ? { id: 'pm-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), type: d.payment, brand: name, holder: state.user.name, last4: walletDigits.slice(-4), expiry: '', default: false } : null;
    return { type: d.payment, label: name + ' ending ' + walletDigits.slice(-4), newMethod: newMethod };
  }
  function rememberPaymentMethod(method) {
    if (!state.user || !method) return;
    const users = loadUsers();
    const idx = users.findIndex((u) => u.email === state.user.email);
    if (idx < 0) return;
    const current = Array.isArray(users[idx].paymentMethods) ? users[idx].paymentMethods.slice() : [];
    if (current.some((pm) => pm && pm.type === method.type && pm.last4 === method.last4 && pm.brand === method.brand)) return;
    method.default = current.length === 0;
    current.push(method);
    users[idx] = Object.assign({}, users[idx], { paymentMethods: current });
    saveUsers(users);
  }

  function completeOrder() {
    if (!checkoutModal.open || !state.checkout || state.checkout.step !== 2) return;
    const pricing = buildPricing();
    if (!pricing.lines.length) { resetCheckout(); renderCheckout(); return; }
    const d = state.checkout.data;
    const payment = describePayment(d);
    const items = pricing.lines.map((l) => ({ id: l.product.id, title: l.product.title, meta: licenseLabel(l.product, l.license) + ' × ' + l.qty, price: l.line }));
    if (pricing.freeGift) items.push({ id: 'content-calendar-2027', title: 'Content Calendar 2027', meta: 'Free gift · Personal license × 1', price: 0 });
    const order = {
      id: 'PDE-' + String(Math.floor(100000 + Math.random() * 900000)),
      date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
      email: d.email, name: d.name, items, total: pricing.total, payment: payment.label, paymentType: payment.type
    };
    saveOrderForUser(order);
    if (state.user && d.saveMethod && payment.newMethod) rememberPaymentMethod(payment.newMethod);
    state.cart = [];
    state.promo = null;
    promoFeedback = null;
    saveCart();
    writeStore(PROMO_KEY, null);
    renderCart();
    state.checkout.order = order;
    state.checkout.step = 3;
    renderCheckout();
    toast('Order placed', 'Your order is confirmed. Download links are ready here and in your profile.', 'success');
  }

  /* ---------- Global events ---------- */
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const linkEl = target.closest('a[href]');
    if (linkEl && state.user && linkEl.target !== '_blank' && !linkEl.hasAttribute('download')) {
      const rawHref = linkEl.getAttribute('href') || '';
      if (/^(profile|seller)\.html([?#]|$)/.test(rawHref)) {
        const payload = outgoingBridge();
        if (payload) linkEl.setAttribute('href', bridgeHref(rawHref, payload));
      }
    }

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
      pendingPin = null;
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

    const copyEl = target.closest('[data-copy]');
    if (copyEl) {
      const code = copyEl.getAttribute('data-copy');
      const done = () => toast('Code copied', 'Paste ' + code + ' at checkout.', 'success');
      const fallback = () => toast('Discount code', 'Use ' + code + ' at checkout.', 'info');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(done).catch(fallback);
      else fallback();
      return;
    }

    const scrollBtn = target.closest('[data-scroll]');
    if (scrollBtn && !closeEl) {
      const el = $(scrollBtn.getAttribute('data-scroll'));
      if (el) el.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
    }

    const catChip = target.closest('[data-category]');
    if (catChip) {
      state.category = catChip.dataset.category;
      state.showAll = false;
      renderShop();
      return;
    }

    const shopCat = target.closest('[data-shop-category]');
    if (shopCat) {
      state.category = shopCat.dataset.shopCategory;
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
    if (quick) { openProduct(quick.getAttribute('data-quickview')); return; }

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

    if (target.closest('[data-remove-promo]')) {
      state.promo = null;
      promoFeedback = { type: 'ok', text: 'Discount code removed.' };
      saveCart();
      writeStore(PROMO_KEY, null);
      renderCart();
      return;
    }

    const pmView = target.closest('[data-pm-view]');
    if (pmView) { setModalView(Number(pmView.dataset.pmView)); return; }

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
      if (p) { addToCart(p.id, state.modal.license, state.modal.qty); productModal.close(); openCart(); }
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
      state.search = searchInput ? searchInput.value.trim() : '';
      state.showAll = false;
      renderShop();
      closeSearchPanel();
      const shop = $('#shop');
      if (shop) shop.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
    });
  }

  // Promo form
  if (promoForm) {
    promoForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const code = (promoInput.value || '').trim().toUpperCase();
      if (!code) { promoFeedback = { type: 'error', text: 'Enter a discount code first.' }; renderCart(); if (promoInput) promoInput.focus(); return; }
      if (!PROMO_CODES[code]) { promoFeedback = { type: 'error', text: '“' + code + '” is not a valid code. Try EMPIRE30.' }; renderCart(); if (promoInput) promoInput.focus(); return; }
      if (state.promo === code) { promoFeedback = { type: 'ok', text: code + ' is already applied: ' + PROMO_CODES[code] + '% off.' }; renderCart(); return; }
      state.promo = code;
      promoFeedback = { type: 'ok', text: code + ' applied: ' + PROMO_CODES[code] + '% off your order.' };
      writeStore(PROMO_KEY, code);
      renderCart();
      toast('Discount applied', code + ' gives ' + PROMO_CODES[code] + '% off your order.', 'success');
    });
  }

  // Product modal events
  if (productModal) {
    productModal.addEventListener('change', (event) => {
      const t = event.target;
      if (t instanceof HTMLInputElement && t.name === 'license') {
        state.modal.license = normalizeLicense(byId(state.modal.id), t.value);
        updateModalPrice();
      }
    });
  }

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

  // Accounts
  if (signinForm) signinForm.addEventListener('submit', handleSignin);
  if (signupForm) signupForm.addEventListener('submit', handleSignup);
  if (authPinForm) {
    authPinForm.addEventListener('submit', handlePinSubmit);
    const pinInput = $('#authPin');
    if (pinInput) pinInput.addEventListener('input', () => {
      pinInput.value = digitsOf(pinInput.value).slice(0, 6);
      pinInput.removeAttribute('aria-invalid');
      const err = $('#authPinError');
      if (err) { err.textContent = ''; err.hidden = true; }
    });
  }
  if (authModal) {
    authModal.addEventListener('close', () => {
      pendingPin = null;
      if (signinForm) { signinForm.reset(); clearErrors(signinForm); }
      if (signupForm) { signupForm.reset(); clearErrors(signupForm); }
      if (authPinForm) { authPinForm.reset(); clearErrors(authPinForm); authPinForm.hidden = true; }
      if (authTabs) authTabs.hidden = false;
      resetPasswordToggles();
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
      toast('You’re subscribed', 'Use code EMPIRE30 at checkout for 30% off.', 'success');
    });
    if (newsletterEmail) {
      newsletterEmail.addEventListener('input', () => {
        newsletterEmail.removeAttribute('aria-invalid');
        newsletterNote.classList.remove('error');
        newsletterNote.textContent = 'Join 6,000+ readers. Unsubscribe anytime.';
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

  // Keep seller changes in step across tabs
  window.addEventListener('storage', (event) => {
    if (!event || (event.key !== USERS_KEY && event.key !== SESSION_KEY && event.key !== LAST_USER_KEY)) return;
    const saved = readStore(SESSION_KEY, null);
    const last = readStore(LAST_USER_KEY, null);
    let u = typeof saved === 'string' ? findUser(saved) : null;
    if (!u && typeof last === 'string') u = findUser(last);
    if (!u || u.status === 'suspended') { if (typeof saved === 'string') writeStore(SESSION_KEY, null); state.user = null; }
    else {
      writeStore(LAST_USER_KEY, u.email);
      state.user = { name: u.name, email: u.email, joined: u.joined || '', role: u.role === 'seller' ? 'seller' : 'buyer' };
    }
    renderAccountButton();
  });
  window.addEventListener('pageshow', (event) => { if (event.persisted) window.location.reload(); });

  /* ---------- Start ---------- */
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
  if (categoryParam && CATEGORIES.indexOf(categoryParam) >= 0) {
    state.category = categoryParam;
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
  if (productParam && byId(productParam)) openProduct(productParam);
  else if (params.get('cart') === '1') openCart();
  else if (params.get('wishlist') === '1') { renderWishlist(); openDialog(wishlistDrawer); }
})();
