/* Nexorium public site — progressive enhancement only.
   The website is fully readable and navigable without JavaScript. */
(function () {
  'use strict';

  // ---- Mobile navigation -------------------------------------------------
  var mobileNav = document.getElementById('mobile-nav');
  if (mobileNav) {
    mobileNav.addEventListener('click', function (event) {
      var target = event.target;
      if (target && target.closest && target.closest('a')) {
        mobileNav.removeAttribute('open');
      }
    });
    document.addEventListener('click', function (event) {
      if (!mobileNav.hasAttribute('open')) return;
      if (event.target && mobileNav.contains(event.target)) return;
      mobileNav.removeAttribute('open');
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && mobileNav.hasAttribute('open')) {
        mobileNav.removeAttribute('open');
        var summary = mobileNav.querySelector('summary');
        if (summary) summary.focus();
      }
    });
  }

  // ---- Image fallback (external images that fail to load) -----------------
  function applyFallback(img) {
    var fallback = img.getAttribute('data-fallback') || '/images/fallback.svg';
    if (img.getAttribute('data-fallback-applied') === '1') return;
    img.setAttribute('data-fallback-applied', '1');
    img.classList.add('img-fallback');
    img.src = fallback;
  }
  document.addEventListener(
    'error',
    function (event) {
      var el = event.target;
      if (el && el.tagName === 'IMG' && el.hasAttribute('data-fallback')) applyFallback(el);
    },
    true
  );
  Array.prototype.forEach.call(document.querySelectorAll('img[data-fallback]'), function (img) {
    if (img.complete && img.naturalWidth === 0) applyFallback(img);
  });

  // ---- Contact form (AJAX with server-rendered fallback) -----------------
  var form = document.querySelector('[data-contact-form]');
  if (!form) return;

  var statusEl = document.getElementById('contact-form-status');
  var submitBtn = form.querySelector('button[type="submit"]');
  var formCard = form.closest('.form-card');
  var fieldNames = ['name', 'phone', 'email', 'subject', 'message'];

  function fieldWrapper(input) {
    return input.closest('.astryx-field') || input.closest('.field');
  }

  function clearErrors() {
    Array.prototype.forEach.call(form.querySelectorAll('.has-error'), function (el) {
      el.classList.remove('has-error');
    });
    Array.prototype.forEach.call(form.querySelectorAll('.field-error[data-js-error]'), function (el) {
      el.parentNode.removeChild(el);
    });
    Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid]'), function (el) {
      el.removeAttribute('aria-invalid');
    });
    if (statusEl) statusEl.innerHTML = '';
  }

  function showAlert(kind, text) {
    if (!statusEl) return;
    var iconName = kind === 'success' ? 'check-circle' : 'alert';
    var icons = {
      'check-circle':
        '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
      alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/>',
    };
    var wrapper = document.createElement('div');
    wrapper.className = 'alert ' + (kind === 'success' ? 'alert-success' : 'alert-error');
    wrapper.setAttribute('role', kind === 'success' ? 'status' : 'alert');
    wrapper.innerHTML =
      '<span class="ico"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      icons[iconName] +
      '</svg></span><p></p>';
    wrapper.querySelector('p').textContent = text;
    statusEl.appendChild(wrapper);
    wrapper.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function showFieldErrors(fields) {
    Object.keys(fields || {}).forEach(function (name) {
      if (fieldNames.indexOf(name) === -1) return;
      var input = form.querySelector('[name="' + name + '"]');
      if (!input) return;
      var wrapper = fieldWrapper(input);
      if (!wrapper) return;
      wrapper.classList.add('has-error');
      input.setAttribute('aria-invalid', 'true');
      var error = document.createElement('p');
      error.className = 'field-error';
      error.setAttribute('data-js-error', '1');
      error.textContent = fields[name];
      wrapper.appendChild(error);
    });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    clearErrors();

    var previousAlerts = formCard ? formCard.querySelectorAll(':scope > .alert') : [];
    Array.prototype.forEach.call(previousAlerts, function (el) {
      el.parentNode.removeChild(el);
    });

    var data = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      data[el.name] = el.value;
    });

    var originalHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'در حال ارسال...';
    }

    fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(data),
    })
      .then(function (response) {
        return response
          .json()
          .catch(function () {
            return { error: 'خطا در ارتباط با سرور. لطفاً دوباره تلاش کنید.' };
          })
          .then(function (payload) {
            return { ok: response.ok, payload: payload };
          });
      })
      .then(function (result) {
        var payload = result.payload || {};
        if (result.ok && payload.ok) {
          form.reset();
          showAlert('success', payload.message || 'پیام شما با موفقیت ثبت شد. پس از بررسی، در صورت نیاز با شما تماس خواهیم گرفت.');
        } else {
          if (payload.fields) showFieldErrors(payload.fields);
          showAlert('error', payload.error || 'ارسال پیام ناموفق بود. لطفاً دوباره تلاش کنید.');
        }
      })
      .catch(function () {
        showAlert('error', 'ارتباط با سرور برقرار نشد. اتصال اینترنت خود را بررسی کرده و دوباره تلاش کنید.');
      })
      .then(function () {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalHtml;
        }
      });
  });
})();
