/* Pak Digi Empire: small helper for the site server API. */
(function () {
  'use strict';

  function ApiError(message, code, fields, status) {
    const err = new Error(message || 'Something went wrong.');
    err.code = code || 'error';
    err.fields = fields || {};
    err.status = status || 0;
    return err;
  }

  /* Secure checkout calls always go to the payment server, never to the browser Supabase proxy. */
  const SECURE_PATHS = ['/api/create-checkout-session', '/api/checkout-status'];
  function apiBase() { return String(window.PDE_API_BASE || '').replace(/\/+$/, ''); }
  async function secureRequest(method, path, body) {
    const base = apiBase();
    const headers = {};
    let token = '';
    if (window.PDELocalBackend && typeof window.PDELocalBackend.getAccessToken === 'function') {
      try { token = await window.PDELocalBackend.getAccessToken(); } catch (err) { token = ''; }
    }
    if (token) headers.Authorization = 'Bearer ' + token;
    const opts = { method: method, credentials: base ? 'omit' : 'same-origin', headers: headers };
    if (body !== undefined && body !== null) {
      headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    let res;
    try {
      res = await fetch(base + path, opts);
    } catch (err) {
      throw ApiError('Secure checkout is not connected. Check your connection, then try again.', 'network', {}, 0);
    }
    const type = res.headers.get('content-type') || '';
    let data = null;
    try { data = await res.json(); } catch (err) { data = null; }
    if (res.status === 404 && type.indexOf('application/json') < 0) {
      throw ApiError('Secure checkout is not connected yet. The payment server needs to be deployed.', 'backend_unavailable', {}, 0);
    }
    if (!res.ok) {
      const message = data && typeof data.message === 'string' ? data.message : 'Secure payment could not start. Try again.';
      throw ApiError(message, data && data.error, data && data.fields, res.status);
    }
    if (!data) throw ApiError('The payment server sent an invalid answer. Try again.', 'bad_response', {}, 0);
    return data;
  }

  /* The site uses the hosted Supabase backend on every page. */
  async function request(method, path, body, options) {
    if (SECURE_PATHS.indexOf(path) === 0) return await secureRequest(method, path, body);
    if (window.PDELocalBackend) {
      try {
        return await window.PDELocalBackend.handle(method, path, body);
      } catch (err) {
        const info = err && err.pde ? err.pde : {};
        throw ApiError(info.message || (err && err.message) || 'Something went wrong. Try again.', info.code, info.fields, info.status || 0);
      }
    }
    const opts = Object.assign({ method: method, credentials: 'same-origin', headers: {} }, options || {});
    if (body instanceof FormData) {
      opts.body = body;
    } else if (body !== undefined && body !== null) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(body);
    }
    let res;
    try {
      res = await fetch(path, opts);
    } catch (err) {
      throw ApiError('The site did not answer. Check your connection, then try again.', 'network', {}, 0);
    }
    const type = res.headers.get('content-type') || '';
    if (res.status === 404 && type.indexOf('application/json') < 0) {
      throw ApiError('This page is not connected to the site. Reload the page to try again.', 'network', {}, 0);
    }
    let data = null;
    try { data = await res.json(); } catch (err) { data = null; }
    if (!res.ok) {
      const message = data && typeof data.message === 'string' ? data.message : 'Something went wrong. Try again.';
      throw ApiError(message, data && data.error, data && data.fields, res.status);
    }
    return data || {};
  }

  window.PDEApi = {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body === undefined ? {} : body),
    patch: (path, body) => request('PATCH', path, body === undefined ? {} : body),
    del: (path, body) => request('DELETE', path, body),
    upload: (method, path, formData) => request(method, path, formData),
    ApiError: ApiError
  };

  /* Country list and currency formatting. Prices use the country you select. */
  const COUNTRIES = [
    'Pakistan', 'United States', 'United Kingdom', 'Canada', 'Australia',
    'United Arab Emirates', 'Saudi Arabia', 'Qatar', 'Kuwait', 'Oman',
    'India', 'Bangladesh', 'Sri Lanka', 'Nepal', 'China',
    'Japan', 'South Korea', 'Singapore', 'Malaysia', 'Indonesia',
    'Turkey', 'Germany', 'France', 'Spain', 'Italy',
    'Netherlands', 'Ireland', 'Portugal', 'Sweden', 'Norway',
    'Switzerland', 'Poland', 'South Africa', 'Nigeria', 'Kenya',
    'Egypt', 'Brazil', 'Mexico', 'Argentina', 'New Zealand'
  ].sort((a, b) => a.localeCompare(b, 'en')).concat(['Other']);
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
  const RATES_FROM_PKR = {
    PKR: 1, USD: 0.0036, GBP: 0.0028, CAD: 0.0049, AUD: 0.0054, AED: 0.013, SAR: 0.0135,
    QAR: 0.013, KWD: 0.0011, OMR: 0.0014, INR: 0.30, BDT: 0.43, LKR: 0.98, NPR: 0.48,
    CNY: 0.026, JPY: 0.54, KRW: 4.9, SGD: 0.0047, MYR: 0.016, IDR: 57, TRY: 0.12,
    EUR: 0.0033, SEK: 0.034, NOK: 0.038, CHF: 0.0032, PLN: 0.014, ZAR: 0.066,
    NGN: 5.4, KES: 0.46, EGP: 0.17, BRL: 0.019, MXN: 0.065, ARS: 3.6, NZD: 0.0059
  };
  const SYMBOLS = { PKR: 'Rs ', USD: '$', GBP: 'GBP ', EUR: 'EUR ', CAD: 'CA$', AUD: 'A$', AED: 'AED ', SAR: 'SAR ', QAR: 'QAR ', KWD: 'KWD ', OMR: 'OMR ', INR: 'INR ', BDT: 'BDT ', LKR: 'LKR ', NPR: 'NPR ', CNY: 'CNY ', JPY: 'JPY ', KRW: 'KRW ', SGD: 'S$', MYR: 'RM ', IDR: 'IDR ', TRY: 'TRY ', SEK: 'SEK ', NOK: 'NOK ', CHF: 'CHF ', PLN: 'PLN ', ZAR: 'ZAR ', NGN: 'NGN ', KES: 'KES ', EGP: 'EGP ', BRL: 'R$', MXN: 'MX$', ARS: 'ARS ', NZD: 'NZ$' };
  const ZERO_DECIMAL = ['PKR', 'JPY', 'KRW', 'IDR', 'INR', 'BDT', 'LKR', 'NPR', 'NGN', 'KES', 'EGP', 'ARS'];
  function currencyFor(country) { return COUNTRY_CURRENCY[country] || ''; }
  function format(amountPKR, currency) {
    const code = currency && RATES_FROM_PKR[currency] ? currency : '';
    if (!code) return 'Select country';
    const value = (Number(amountPKR) || 0) * RATES_FROM_PKR[code];
    const decimals = ZERO_DECIMAL.includes(code) ? 0 : 2;
    const number = value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    return (SYMBOLS[code] || code + ' ') + number;
  }
  window.PDECurrency = { countries: COUNTRIES, currencyFor: currencyFor, format: format };

  /* Local site check: opened from a plain file, the shared server is not there. */
  window.PDEIsFilePage = window.location.protocol === 'file:';
  window.PDEIsLocalMode = !!window.PDELocalBackend;
})();
