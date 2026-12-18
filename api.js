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

  async function request(method, path, body, options) {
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

  /* Local site check: opened from a plain file, the shared server is not there. */
  window.PDEIsFilePage = window.location.protocol === 'file:';
})();
