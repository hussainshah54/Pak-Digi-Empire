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

  /* Pick the site server when it answers, or browser mode on a static page. */
  let modePromise = null;
  function localMode() {
    if (modePromise) return modePromise;
    modePromise = (async () => {
      if (window.PDE_API_BASE) return false;
      if (!window.PDELocalBackend) return false;
      try {
        const res = await fetch('/api/health', { method: 'GET', cache: 'no-store', headers: { Accept: 'application/json' } });
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (data && data.ok === true) return false;
        }
      } catch (err) { /* no server reachable */ }
      window.PDELocalBackend.activate();
      return true;
    })();
    return modePromise;
  }

  async function request(method, path, body, options) {
    if (await localMode()) {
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
      throw ApiError('The site server did not answer. Make sure it is running, then try again.', 'network', {}, 0);
    }
    const type = res.headers.get('content-type') || '';
    if (res.status === 404 && type.indexOf('application/json') < 0) {
      throw ApiError('This page is not connected to the site server. Reload the page to try again.', 'network', {}, 0);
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

  /* Country list and currency formatting. Product prices are stored in PKR. */
  const COUNTRIES = [
    'Pakistan', 'United States', 'United Kingdom', 'Canada', 'Australia',
    'United Arab Emirates', 'Saudi Arabia', 'Qatar', 'Kuwait', 'Oman',
    'India', 'Bangladesh', 'Sri Lanka', 'Nepal', 'China',
    'Japan', 'South Korea', 'Singapore', 'Malaysia', 'Indonesia',
    'Turkey', 'Germany', 'France', 'Spain', 'Italy',
    'Netherlands', 'Ireland', 'Portugal', 'Sweden', 'Norway',
    'Switzerland', 'Poland', 'South Africa', 'Nigeria', 'Kenya',
    'Egypt', 'Brazil', 'Mexico', 'Argentina', 'New Zealand', 'Other'
  ];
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
  function currencyFor(country) { return COUNTRY_CURRENCY[country] || 'PKR'; }
  function format(amountPKR, currency) {
    const code = RATES_FROM_PKR[currency] ? currency : 'PKR';
    const value = (Number(amountPKR) || 0) * RATES_FROM_PKR[code];
    const decimals = ZERO_DECIMAL.includes(code) ? 0 : 2;
    const number = value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    return (SYMBOLS[code] || code + ' ') + number;
  }
  window.PDECurrency = { countries: COUNTRIES, currencyFor: currencyFor, format: format };

  /* Local site check: opened from a plain file, the shared server is not there. */
  window.PDEIsFilePage = window.location.protocol === 'file:';
  window.PDEIsLocalMode = false;
})();
