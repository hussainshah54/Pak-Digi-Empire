/* Pak Digi Empire: server-only Stripe checkout and webhook logic.
   All secret keys come from process.env. Never import this file in browser code. */
import crypto from 'node:crypto';

export class PaymentError extends Error {
  constructor(status, code, message, fields) {
    super(message || 'Payment request failed.');
    this.name = 'PaymentError';
    this.status = status || 500;
    this.code = code || 'payment_error';
    this.fields = fields || {};
  }
}

function readEnv(name) { return String(process.env[name] || '').trim(); }

export function serverConfig() {
  return {
    supabaseUrl: readEnv('SUPABASE_URL').replace(/\/+$/, ''),
    supabaseAnonKey: readEnv('SUPABASE_ANON_KEY'),
    supabaseServiceKey: readEnv('SUPABASE_SERVICE_ROLE_KEY'),
    stripeKey: readEnv('STRIPE_SECRET_KEY'),
    webhookSecret: readEnv('STRIPE_WEBHOOK_SECRET'),
    siteUrl: readEnv('SITE_URL').replace(/\/+$/, ''),
    stripeApiBase: (readEnv('STRIPE_API_BASE') || 'https://api.stripe.com').replace(/\/+$/, '')
  };
}

function requireCheckoutConfig(config) {
  if (!config.supabaseUrl || !config.supabaseServiceKey || !config.stripeKey || !config.siteUrl) {
    throw new PaymentError(503, 'not_configured', 'Secure checkout is not configured yet. Contact support.');
  }
}

function requireWebhookConfig(config) {
  if (!config.supabaseUrl || !config.supabaseServiceKey || !config.webhookSecret) {
    throw new PaymentError(503, 'not_configured', 'Payment webhook is not configured yet.');
  }
}

function cleanText(value, max) { return String(value == null ? '' : value).trim().slice(0, max); }
function emailValid(value) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value); }
function roundInt(value) { const n = Number(value); return Number.isFinite(n) ? Math.round(n) : 0; }

async function sbRequest(config, method, path, body, extraHeaders) {
  const headers = Object.assign({
    apikey: config.supabaseServiceKey,
    Authorization: 'Bearer ' + config.supabaseServiceKey,
    'Content-Type': 'application/json'
  }, extraHeaders || {});
  let res;
  try {
    res = await fetch(config.supabaseUrl + '/rest/v1/' + path, {
      method: method,
      headers: headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch (err) {
    throw new PaymentError(502, 'database_unavailable', 'The order service is not available. Try again.');
  }
  const text = await res.text();
  let data = null;
  if (text) { try { data = JSON.parse(text); } catch (err) { data = null; } }
  if (!res.ok) {
    const msg = data && typeof data.message === 'string' ? data.message : '';
    console.error('Database request failed', method, path.split('?')[0], res.status, msg.slice(0, 200));
    throw new PaymentError(502, 'database_error', 'Your order could not be saved. Try again.');
  }
  return data;
}

async function getActiveUser(config, authorization) {
  const match = /^Bearer\s+(.+)$/i.exec(String(authorization || ''));
  if (!match) return null;
  const token = match[1].trim();
  if (!token) return null;
  let res;
  try {
    res = await fetch(config.supabaseUrl + '/auth/v1/user', {
      headers: { apikey: config.supabaseAnonKey || config.supabaseServiceKey, Authorization: 'Bearer ' + token }
    });
  } catch (err) {
    throw new PaymentError(502, 'auth_unavailable', 'Sign in check is not available. Try again.');
  }
  if (!res.ok) throw new PaymentError(401, 'auth', 'Sign in again to continue.');
  const user = await res.json().catch(() => null);
  if (!user || typeof user.id !== 'string') throw new PaymentError(401, 'auth', 'Sign in again to continue.');
  const rows = await sbRequest(config, 'GET', 'profiles?id=eq.' + encodeURIComponent(user.id) + '&select=id,status');
  const profile = rows && rows[0];
  if (!profile || profile.status !== 'active') throw new PaymentError(403, 'forbidden', 'This account cannot place orders.');
  return { id: user.id, email: cleanText(user.email || '', 120).toLowerCase() };
}

async function fetchPublishedProducts(config) {
  const rows = await sbRequest(config, 'GET', 'products?status=eq.published&review_status=eq.approved&select=id,status,review_status,data&limit=200');
  return Array.isArray(rows) ? rows : [];
}

function productHasFile(data) {
  const file = data && data.file;
  return !!(file && typeof file.name === 'string' && file.name && ((typeof data.filePath === 'string' && data.filePath) || (typeof data.fileUrl === 'string' && data.fileUrl)));
}

function buildOrderDraft(products, body, user) {
  if (!body || typeof body !== 'object') throw new PaymentError(400, 'bad_json', 'Invalid checkout request.');
  const name = cleanText(body.name, 80);
  const phone = cleanText(body.phone, 24);
  const email = user ? user.email : cleanText(body.email, 120).toLowerCase();
  const fields = {};
  if (name.length < 2) fields.name = 'Enter your full name.';
  if (!emailValid(email)) fields.email = 'Enter a valid email, like you@example.com.';
  if (phone && !/^[0-9+()\s-]{7,24}$/.test(phone)) fields.phone = 'Use numbers only, like 0300 1234567.';
  if (Object.keys(fields).length) throw new PaymentError(422, 'invalid', 'Please check the marked fields.', fields);

  const rawItems = Array.isArray(body.items) ? body.items : [];
  if (!rawItems.length || rawItems.length > 30) throw new PaymentError(422, 'empty', 'Your cart is empty.', { items: 'Your cart is empty.' });
  const wanted = [];
  const seen = {};
  rawItems.forEach((entry) => {
    if (!entry || typeof entry.id !== 'string') throw new PaymentError(422, 'invalid', 'Your cart has an invalid item.');
    const id = cleanText(entry.id, 80);
    if (!id) throw new PaymentError(422, 'invalid', 'Your cart has an invalid item.');
    const qtyRaw = Number(entry.qty);
    if (!Number.isInteger(qtyRaw) || qtyRaw < 1 || qtyRaw > 9) throw new PaymentError(422, 'invalid', 'Check each item quantity from 1 to 9.', { items: 'Check each item quantity from 1 to 9.' });
    const licenseReq = entry.license === 'commercial' ? 'commercial' : 'personal';
    const key = id + '::' + licenseReq;
    if (seen[key]) {
      seen[key].qty += qtyRaw;
      if (seen[key].qty > 9) throw new PaymentError(422, 'invalid', 'Check each item quantity from 1 to 9.', { items: 'Check each item quantity from 1 to 9.' });
    } else {
      seen[key] = { id: id, license: licenseReq, qty: qtyRaw };
      wanted.push(seen[key]);
    }
  });

  const byId = {};
  products.forEach((row) => { if (row && typeof row.id === 'string') byId[row.id] = row; });
  const orderItems = [];
  const payable = [];
  let subtotal = 0;
  wanted.forEach((w) => {
    const product = byId[w.id];
    if (!product) throw new PaymentError(422, 'unavailable', 'One item in your cart is no longer available. Refresh your cart.', { items: 'One item in your cart is no longer available. Refresh your cart.' });
    const data = product.data && typeof product.data === 'object' ? product.data : {};
    const base = Math.max(0, roundInt(data.price));
    const included = data.commercial === true;
    const extra = Math.max(0, roundInt(data.commercialExtra));
    const license = included ? 'commercial' : (w.license === 'commercial' && extra > 0 ? 'commercial' : 'personal');
    const unit = included ? base : base + (license === 'commercial' ? extra : 0);
    const line = unit * w.qty;
    const title = cleanText(data.title || 'Product', 160);
    const label = license === 'commercial' ? 'Commercial license' : 'Personal license';
    orderItems.push({
      id: product.id, title: title, meta: label + ' × ' + w.qty, price: line,
      license: license, qty: w.qty, hasFile: productHasFile(data)
    });
    if (line > 0) payable.push({ title: title, amount: unit, quantity: w.qty });
    subtotal += line;
  });

  if (!orderItems.length) throw new PaymentError(422, 'empty', 'Your cart is empty.', { items: 'Your cart is empty.' });
  if (subtotal > 99999999) throw new PaymentError(422, 'invalid', 'Your order total is too large. Contact support.');

  const gift = products.find((row) => row && row.id === 'content-calendar-2027') ||
    products.find((row) => row && /content calendar 2027/i.test(String((row.data || {}).title || '')));
  const hasGift = gift && orderItems.some((it) => it.id === gift.id);
  if (subtotal >= 5000 && gift && !hasGift) {
    const gd = gift.data || {};
    orderItems.push({
      id: gift.id, title: cleanText(gd.title || 'Social Media Content Calendar 2027', 160),
      meta: 'Free gift · Personal license × 1', price: 0, license: 'personal', qty: 1, hasFile: productHasFile(gd)
    });
  }
  if (subtotal < 1) throw new PaymentError(422, 'invalid', 'The order total must be at least 1 PKR for card payment.');
  return { name: name, email: email, phone: phone, items: orderItems, payable: payable, subtotal: subtotal, total: subtotal };
}

function makeOrderId() {
  return 'PDE-' + crypto.randomBytes(4).toString('hex').toUpperCase();
}

function dateLabel(now) {
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return now.getUTCDate() + ' ' + months[now.getUTCMonth()] + ' ' + now.getUTCFullYear();
}

async function insertOrder(config, draft, user) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const id = makeOrderId();
    const now = new Date();
    const iso = now.toISOString();
    const row = {
      id: id,
      user_id: user ? user.id : null,
      user_email: user ? user.email : null,
      name: draft.name,
      email: draft.email,
      phone: draft.phone,
      items: draft.items,
      subtotal: draft.subtotal,
      discount: 0,
      promo: '',
      total: draft.total,
      payment_type: 'card',
      payment_label: 'Stripe Checkout',
      payment_ref: '',
      status: 'pending',
      date_label: dateLabel(now),
      created_at: iso,
      updated_at: iso
    };
    try {
      await sbRequest(config, 'POST', 'orders', row, { Prefer: 'return=minimal' });
      return id;
    } catch (err) {
      if (err instanceof PaymentError && err.status === 502 && attempt < 4) continue;
      throw err;
    }
  }
  throw new PaymentError(500, 'order_id', 'Could not create an order number. Try again.');
}

async function deleteOrder(config, orderId) {
  try { await sbRequest(config, 'DELETE', 'orders?id=eq.' + encodeURIComponent(orderId)); }
  catch (err) { /* cleanup best effort */ }
}

async function stripeRequest(config, method, path, params, idempotencyKey) {
  if (!config.stripeKey) throw new PaymentError(503, 'not_configured', 'Secure checkout is not configured yet. Contact support.');
  let url = config.stripeApiBase + path;
  const headers = { Authorization: 'Bearer ' + config.stripeKey };
  let body;
  if (method === 'POST') {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = params instanceof URLSearchParams ? params.toString() : new URLSearchParams(params || {}).toString();
  }
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;
  let res;
  try {
    res = await fetch(url, { method: method, headers: headers, body: body });
  } catch (err) {
    throw new PaymentError(502, 'processor_unavailable', 'The payment processor did not answer. Try again.');
  }
  const text = await res.text();
  let data = null;
  if (text) { try { data = JSON.parse(text); } catch (err) { data = null; } }
  if (!res.ok) {
    const errType = data && data.error && typeof data.error.type === 'string' ? data.error.type : '';
    console.error('Stripe request failed', res.status, errType);
    throw new PaymentError(502, 'processor_error', 'Secure payment could not start. Try again.');
  }
  return data || {};
}

export async function createCheckoutSession(config, body, authorization) {
  requireCheckoutConfig(config);
  const user = await getActiveUser(config, authorization);
  const products = await fetchPublishedProducts(config);
  const draft = buildOrderDraft(products, body, user);
  const orderId = await insertOrder(config, draft, user);
  const params = new URLSearchParams();
  params.set('mode', 'payment');
  params.set('payment_method_types[0]', 'card');
  params.set('success_url', config.siteUrl + '/index.html?checkout=success&order_id=' + encodeURIComponent(orderId) + '&session_id={CHECKOUT_SESSION_ID}');
  params.set('cancel_url', config.siteUrl + '/index.html?checkout=cancel&order_id=' + encodeURIComponent(orderId));
  params.set('client_reference_id', orderId);
  params.set('customer_email', draft.email);
  params.set('billing_address_collection', 'auto');
  params.set('metadata[order_id]', orderId);
  params.set('payment_intent_data[metadata][order_id]', orderId);
  if (user) {
    params.set('metadata[user_id]', user.id);
    params.set('payment_intent_data[metadata][user_id]', user.id);
  }
  params.set('payment_intent_data[description]', 'Pak Digi Empire order ' + orderId);
  draft.payable.forEach((line, index) => {
    params.set('line_items[' + index + '][price_data][currency]', 'pkr');
    params.set('line_items[' + index + '][price_data][unit_amount]', String(Math.round(line.amount * 100)));
    params.set('line_items[' + index + '][price_data][product_data][name]', line.title.slice(0, 250));
    params.set('line_items[' + index + '][quantity]', String(line.quantity));
  });
  let session;
  try {
    session = await stripeRequest(config, 'POST', '/v1/checkout/sessions', params, 'checkout-' + orderId);
  } catch (err) {
    await deleteOrder(config, orderId);
    throw err;
  }
  if (!session || typeof session.id !== 'string' || typeof session.url !== 'string') {
    await deleteOrder(config, orderId);
    throw new PaymentError(502, 'processor_error', 'Secure payment did not return a checkout page. Try again.');
  }
  try {
    await mergePaymentRef(config, orderId, {
      checkoutSessionId: session.id,
      customerId: typeof session.customer === 'string' ? session.customer : '',
      paymentIntentId: typeof session.payment_intent === 'string' ? session.payment_intent : '',
      status: 'created',
      amount: draft.total
    });
  } catch (err) {
    try { await stripeRequest(config, 'POST', '/v1/checkout/sessions/' + encodeURIComponent(session.id) + '/expire', null); } catch (e2) { /* ignore */ }
    await deleteOrder(config, orderId);
    throw err;
  }
  return { order_id: orderId, checkout_url: session.url, session_id: session.id, amount: draft.total, currency: 'PKR' };
}

async function getExistingRef(config, orderId) {
  try {
    const rows = await sbRequest(config, 'GET', 'payment_references?order_id=eq.' + encodeURIComponent(orderId) + '&select=*');
    return rows && rows[0] ? rows[0] : {};
  } catch (err) { return {}; }
}

async function mergePaymentRef(config, orderId, patch) {
  const existing = await getExistingRef(config, orderId);
  const p = patch || {};
  const pick = (key, field) => {
    if (p[key] !== undefined && p[key] !== null && p[key] !== '') return p[key];
    return existing[field] !== undefined && existing[field] !== null ? existing[field] : null;
  };
  const row = {
    order_id: orderId,
    processor: 'stripe',
    checkout_session_id: pick('checkoutSessionId', 'checkout_session_id'),
    customer_id: pick('customerId', 'customer_id'),
    payment_intent_id: pick('paymentIntentId', 'payment_intent_id'),
    last4: pick('last4', 'last4'),
    card_brand: pick('cardBrand', 'card_brand'),
    status: p.status || existing.status || 'created',
    amount: p.amount !== undefined ? p.amount : (existing.amount !== undefined ? existing.amount : null),
    currency: 'pkr',
    updated_at: new Date().toISOString()
  };
  await sbRequest(config, 'POST', 'payment_references?on_conflict=order_id', row, { Prefer: 'resolution=merge-duplicates,return=minimal' });
  return row;
}

export function verifyStripeSignature(payload, signatureHeader, secret, toleranceSeconds, nowSeconds) {
  if (typeof payload !== 'string' || typeof signatureHeader !== 'string' || !secret) return false;
  const parts = signatureHeader.split(',').map((part) => part.trim());
  let timestamp = '';
  const signatures = [];
  parts.forEach((part) => {
    const eq = part.indexOf('=');
    if (eq < 1) return;
    const key = part.slice(0, eq);
    const value = part.slice(eq + 1);
    if (key === 't') timestamp = value;
    else if (key === 'v1') signatures.push(value);
  });
  if (!timestamp || !/^\d+$/.test(timestamp) || !signatures.length) return false;
  const ts = Number(timestamp);
  const now = Number.isFinite(nowSeconds) ? nowSeconds : Math.floor(Date.now() / 1000);
  const tolerance = Number.isFinite(toleranceSeconds) ? toleranceSeconds : 300;
  if (!Number.isFinite(ts) || Math.abs(now - ts) > tolerance) return false;
  const expected = crypto.createHmac('sha256', secret).update(timestamp + '.' + payload, 'utf8').digest('hex');
  const expectedBuffer = Buffer.from(expected, 'utf8');
  return signatures.some((sig) => {
    if (!/^[0-9a-f]{64}$/i.test(sig)) return false;
    const got = Buffer.from(sig.toLowerCase(), 'utf8');
    return got.length === expectedBuffer.length && crypto.timingSafeEqual(got, expectedBuffer);
  });
}

function cardFromIntent(intent) {
  if (!intent || typeof intent !== 'object') return {};
  const charge = (intent.latest_charge && typeof intent.latest_charge === 'object' ? intent.latest_charge : null) ||
    (Array.isArray(intent.charges && intent.charges.data) ? intent.charges.data[0] : null);
  const card = charge && charge.payment_method_details && charge.payment_method_details.card;
  if (!card || typeof card !== 'object') return {};
  const last4 = typeof card.last4 === 'string' && /^\d{4}$/.test(card.last4) ? card.last4 : undefined;
  const brand = typeof card.brand === 'string' && /^[A-Za-z0-9_ -]{1,40}$/.test(card.brand) ? card.brand : undefined;
  return Object.assign({}, last4 ? { last4: last4 } : {}, brand ? { cardBrand: brand } : {});
}

async function retrieveIntentCard(config, intentId) {
  if (!intentId || !config.stripeKey) return {};
  try {
    const pi = await stripeRequest(config, 'GET', '/v1/payment_intents/' + encodeURIComponent(intentId) + '?expand[]=latest_charge.payment_method_details.card', null);
    return cardFromIntent(pi);
  } catch (err) { return {}; }
}

async function fulfillOrder(config, orderId, ref, amountMinor, currency) {
  const rows = await sbRequest(config, 'GET', 'orders?id=eq.' + encodeURIComponent(orderId) + '&select=id,status,total');
  const order = rows && rows[0];
  if (!order) return { fulfilled: false, reason: 'order_missing' };
  if (String(currency || '').toLowerCase() !== 'pkr') {
    await mergePaymentRef(config, orderId, Object.assign({}, ref, { status: 'currency_mismatch' }));
    console.error('Payment currency mismatch for order', orderId);
    return { fulfilled: false, reason: 'currency_mismatch' };
  }
  if (!Number.isFinite(Number(amountMinor)) || Number(order.total) * 100 !== Number(amountMinor)) {
    await mergePaymentRef(config, orderId, Object.assign({}, ref, { status: 'amount_mismatch' }));
    console.error('Payment amount mismatch for order', orderId);
    return { fulfilled: false, reason: 'amount_mismatch' };
  }
  if (order.status === 'paid' || order.status === 'refunded') {
    await mergePaymentRef(config, orderId, ref);
    return { fulfilled: true, duplicate: true };
  }
  if (order.status !== 'pending') {
    await mergePaymentRef(config, orderId, ref);
    return { fulfilled: false, reason: 'order_state' };
  }
  const cardLabel = ref.cardBrand && ref.last4 ? (String(ref.cardBrand).charAt(0).toUpperCase() + String(ref.cardBrand).slice(1) + ' ending ' + ref.last4) : 'Stripe Checkout';
  await sbRequest(config, 'PATCH', 'orders?id=eq.' + encodeURIComponent(orderId), {
    status: 'paid',
    payment_ref: ref.paymentIntentId || ref.checkoutSessionId || '',
    payment_label: ('Stripe · ' + cardLabel).slice(0, 80),
    updated_at: new Date().toISOString()
  }, { Prefer: 'return=minimal' });
  await mergePaymentRef(config, orderId, ref);
  return { fulfilled: true };
}

export async function handleStripeWebhook(config, rawBody, signatureHeader) {
  requireWebhookConfig(config);
  if (!verifyStripeSignature(rawBody, signatureHeader, config.webhookSecret)) {
    throw new PaymentError(400, 'signature', 'Invalid webhook signature.');
  }
  let event;
  try { event = JSON.parse(rawBody); } catch (err) { throw new PaymentError(400, 'bad_json', 'Invalid webhook payload.'); }
  const type = event && event.type;
  const obj = event && event.data && event.data.object;
  if (!type || !obj || typeof obj !== 'object') return { received: true, handled: false };

  if (type === 'checkout.session.completed' || type === 'checkout.session.async_payment_succeeded') {
    const orderId = obj.metadata && typeof obj.metadata.order_id === 'string' ? obj.metadata.order_id : '';
    if (!orderId) return { received: true, handled: false };
    const sessionId = typeof obj.id === 'string' ? obj.id : '';
    const customerId = typeof obj.customer === 'string' ? obj.customer : (obj.customer && obj.customer.id) || '';
    const paymentIntentId = typeof obj.payment_intent === 'string' ? obj.payment_intent : (obj.payment_intent && obj.payment_intent.id) || '';
    if (obj.payment_status !== 'paid') {
      await mergePaymentRef(config, orderId, {
        checkoutSessionId: sessionId, customerId: customerId, paymentIntentId: paymentIntentId,
        status: cleanText(obj.payment_status || 'processing', 30), amount: Number.isFinite(Number(obj.amount_total)) ? Math.round(Number(obj.amount_total) / 100) : undefined
      });
      return { received: true, handled: true, fulfilled: false };
    }
    let card = cardFromIntent(obj.payment_intent);
    if (!card.last4 && paymentIntentId) card = await retrieveIntentCard(config, paymentIntentId);
    const ref = {
      checkoutSessionId: sessionId, customerId: customerId, paymentIntentId: paymentIntentId,
      status: 'paid', amount: Math.round(Number(obj.amount_total) / 100) || undefined
    };
    if (card.last4) { ref.last4 = card.last4; ref.cardBrand = card.cardBrand || undefined; }
    const out = await fulfillOrder(config, orderId, ref, Number(obj.amount_total), obj.currency);
    return Object.assign({ received: true, handled: true }, out);
  }

  if (type === 'checkout.session.expired' || type === 'checkout.session.async_payment_failed') {
    const orderId = obj.metadata && typeof obj.metadata.order_id === 'string' ? obj.metadata.order_id : '';
    if (!orderId) return { received: true, handled: false };
    await mergePaymentRef(config, orderId, {
      checkoutSessionId: typeof obj.id === 'string' ? obj.id : undefined,
      status: type === 'checkout.session.expired' ? 'expired' : 'failed'
    });
    return { received: true, handled: true, fulfilled: false };
  }

  if (type === 'payment_intent.succeeded' || type === 'payment_intent.payment_failed') {
    const orderId = obj.metadata && typeof obj.metadata.order_id === 'string' ? obj.metadata.order_id : '';
    if (!orderId) return { received: true, handled: false };
    const paymentIntentId = typeof obj.id === 'string' ? obj.id : '';
    const customerId = typeof obj.customer === 'string' ? obj.customer : (obj.customer && obj.customer.id) || '';
    let card = cardFromIntent(obj);
    if (!card.last4 && paymentIntentId) card = await retrieveIntentCard(config, paymentIntentId);
    const ref = {
      paymentIntentId: paymentIntentId, customerId: customerId,
      status: type === 'payment_intent.succeeded' ? 'succeeded' : 'failed',
      amount: Number.isFinite(Number(obj.amount_received != null ? obj.amount_received : obj.amount)) ? Math.round(Number(obj.amount_received != null ? obj.amount_received : obj.amount) / 100) : undefined
    };
    if (card.last4) { ref.last4 = card.last4; ref.cardBrand = card.cardBrand || undefined; }
    if (type === 'payment_intent.succeeded') {
      const amount = Number(obj.amount_received != null ? obj.amount_received : obj.amount);
      const out = await fulfillOrder(config, orderId, ref, amount, obj.currency);
      return Object.assign({ received: true, handled: true }, out);
    }
    await mergePaymentRef(config, orderId, ref);
    return { received: true, handled: true, fulfilled: false };
  }

  return { received: true, handled: false };
}

export async function getCheckoutStatus(config, sessionId) {
  if (!config.stripeKey) throw new PaymentError(503, 'not_configured', 'Secure checkout is not configured yet.');
  const sid = cleanText(sessionId, 200);
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(sid)) throw new PaymentError(422, 'invalid', 'Invalid checkout session.');
  const session = await stripeRequest(config, 'GET', '/v1/checkout/sessions/' + encodeURIComponent(sid), null);
  return {
    order_id: session.metadata && typeof session.metadata.order_id === 'string' ? session.metadata.order_id : '',
    status: cleanText(session.status || '', 30),
    payment_status: cleanText(session.payment_status || '', 30)
  };
}
