// Shared behaviour: header state, mobile menu, scroll reveal, contact form.
(function () {
  'use strict';
  var header = document.querySelector('[data-header]');
  var toggle = document.querySelector('[data-menu-toggle]');
  var nav = document.querySelector('[data-nav]');

  function onScroll() { if (header) header.classList.toggle('is-scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (toggle && nav) {
    var label = toggle.querySelector('.sr-only');
    function setOpen(open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      if (label) label.textContent = open ? 'Close menu' : 'Open menu';
    }
    toggle.addEventListener('click', function () { setOpen(toggle.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
    });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    window.matchMedia('(min-width: 1081px)').addEventListener('change', function (m) { if (m.matches) setOpen(false); });
  }

  // Reveal on scroll
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }

  // Contact form
  var form = document.querySelector('[data-contact-form]');
  if (!form) return;
  var params = new URLSearchParams(location.search);
  var plan = params.get('plan');
  var planSel = form.querySelector('#plan');
  if (plan && planSel && planSel.querySelector('option[value="' + plan.replace(/[^a-z-]/g, '') + '"]')) planSel.value = plan;

  var status = form.querySelector('[data-form-status]');
  var submit = form.querySelector('button[type="submit"]');

  function setError(field, msg) {
    var err = form.querySelector('#' + field.id + '-error');
    field.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (err) err.textContent = msg || '';
  }
  function validate() {
    var ok = true, first = null;
    form.querySelectorAll('[required]').forEach(function (f) {
      var msg = '';
      if (f.type === 'checkbox' && !f.checked) msg = 'Please confirm to continue.';
      else if (f.type !== 'checkbox' && !f.value.trim()) msg = 'This field is required.';
      else if (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim())) msg = 'Enter a valid work email.';
      setError(f, msg);
      if (msg) { ok = false; if (!first) first = f; }
    });
    if (first) first.focus();
    return ok;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.className = 'form-status'; status.textContent = '';
    if (!validate()) return;
    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = typeof v === 'string' ? v.trim() : v; });
    submit.disabled = true; submit.textContent = 'Sending…';
    fetch(form.getAttribute('action'), {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (body) {
        if (!r.ok) throw new Error(body.error || 'Request failed');
      });
    }).then(function () {
      form.reset();
      status.className = 'form-status ok';
      status.textContent = 'Thanks, your request has been received. We will reply to the work email you provided.';
      status.focus();
    }).catch(function (err) {
      status.className = 'form-status err';
      status.textContent = 'Your request could not be sent (' + err.message + '). Please try again in a moment.';
      status.focus();
    }).finally(function () { submit.disabled = false; submit.textContent = 'Send request'; });
  });
})();
