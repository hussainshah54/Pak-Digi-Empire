/* Pak Digi Empire: public contact support form. */
(function () {
  'use strict';

  const api = window.PDEApi;
  const form = document.getElementById('contactForm');
  if (!api || !form) return;

  const statusEl = document.getElementById('contactStatus');
  const submitBtn = document.getElementById('contactSubmit');
  const FIELDS = [
    { input: 'contactName', error: 'contactNameError' },
    { input: 'contactEmail', error: 'contactEmailError' },
    { input: 'contactTopic', error: 'contactTopicError' },
    { input: 'contactSubject', error: 'contactSubjectError' },
    { input: 'contactMessage', error: 'contactMessageError' }
  ];

  function field(id) { return document.getElementById(id); }

  function clearErrors() {
    FIELDS.forEach((f) => {
      const input = field(f.input);
      const error = field(f.error);
      if (input) input.removeAttribute('aria-invalid');
      if (error) { error.textContent = ''; error.hidden = true; }
    });
    if (statusEl) { statusEl.textContent = ''; statusEl.hidden = true; statusEl.className = 'contact-status'; }
  }

  function fail(inputId, errorId, message) {
    const input = field(inputId);
    const error = field(errorId);
    if (input) input.setAttribute('aria-invalid', 'true');
    if (error) { error.textContent = message; error.hidden = false; }
    return input;
  }

  function showStatus(message, kind) {
    if (!statusEl) return;
    statusEl.textContent = message;
    statusEl.className = 'contact-status' + (kind ? ' is-' + kind : '');
    statusEl.hidden = false;
  }

  async function loadSupportInfo() {
    try {
      const data = await api.get('/api/support/info');
      const info = data && data.info ? data.info : {};
      const email = info.email || 'hello@pakdigiempire.pk';
      document.querySelectorAll('[data-support-email]').forEach((el) => {
        el.textContent = email;
        el.href = 'mailto:' + email;
      });
      const note = document.querySelector('[data-support-note]');
      if (note) note.textContent = info.note || 'We aim to reply within two business days.';
    } catch (err) { /* the footer and static details still work */ }
  }

  FIELDS.forEach((f) => {
    const input = field(f.input);
    const error = field(f.error);
    if (!input) return;
    const clear = () => {
      input.removeAttribute('aria-invalid');
      if (error) { error.textContent = ''; error.hidden = true; }
    };
    input.addEventListener('input', clear);
    input.addEventListener('change', clear);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors();
    const name = (field('contactName').value || '').trim();
    const email = (field('contactEmail').value || '').trim().toLowerCase();
    const topic = field('contactTopic').value || '';
    const subject = (field('contactSubject').value || '').trim();
    const message = (field('contactMessage').value || '').trim();
    let first = null;
    if (name.length < 2) first = first || fail('contactName', 'contactNameError', 'Enter your name with at least 2 characters.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) first = first || fail('contactEmail', 'contactEmailError', 'Enter a valid email address.');
    if (!topic) first = first || fail('contactTopic', 'contactTopicError', 'Choose a support topic.');
    if (subject.length < 3) first = first || fail('contactSubject', 'contactSubjectError', 'Write a short subject with at least 3 characters.');
    if (message.length < 10) first = first || fail('contactMessage', 'contactMessageError', 'Write a message with at least 10 characters.');
    if (first) { first.focus(); return; }

    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Sending...'; }
    try {
      await api.post('/api/support/public', { name: name, email: email, topic: topic, subject: subject, message: message });
      form.reset();
      showStatus('Message sent. We will reply to ' + email + '.', 'success');
      loadSupportInfo();
    } catch (err) {
      const fields = (err && err.fields) || {};
      let shown = false;
      if (fields.name) { fail('contactName', 'contactNameError', fields.name); shown = true; }
      if (fields.email) { fail('contactEmail', 'contactEmailError', fields.email); shown = true; }
      if (fields.topic) { fail('contactTopic', 'contactTopicError', fields.topic); shown = true; }
      if (fields.subject) { fail('contactSubject', 'contactSubjectError', fields.subject); shown = true; }
      if (fields.message) { fail('contactMessage', 'contactMessageError', fields.message); shown = true; }
      if (!shown) showStatus((err && err.message) || 'Could not send your message. Try again.', 'error');
    } finally {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Send message'; }
    }
  });

  loadSupportInfo();
})();
