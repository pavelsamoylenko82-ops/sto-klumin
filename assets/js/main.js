/* СТО Клюмин - поведение страницы.
   Без внешних библиотек: появление блоков, мягкий параллакс фото hero,
   маска телефона и проверка формы. Всё завязано на prefers-reduced-motion. */
(function () {
  'use strict';

  var doc = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------ появление */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));

  function revealAll() {
    revealItems.forEach(function (el) {
      el.classList.add('is-in');
    });
  }

  if ('IntersectionObserver' in window && !reduce.matches) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.1 });

    revealItems.forEach(function (el) {
      io.observe(el);
    });
    doc.classList.add('motion-ready');
  } else {
    revealAll();
    doc.classList.remove('motion');
  }

  /* ------------------------------------------------------------------ параллакс hero */
  var heroFrame = document.querySelector('.hero__frame');
  var heroImg = document.querySelector('.hero__img');

  if (heroFrame && heroImg && !reduce.matches) {
    var frame = null;
    var raf = 0;

    var update = function () {
      raf = 0;
      if (!frame) {
        return;
      }
      var box = frame.getBoundingClientRect();
      var vh = window.innerHeight || 800;
      var center = box.top + box.height / 2;
      var progress = (center - vh / 2) / vh;
      progress = Math.max(-1, Math.min(1, progress));
      heroImg.style.transform = 'translate3d(0,' + (progress * -16).toFixed(2) + 'px,0) scale(1.05)';
    };

    var onScroll = function () {
      if (!raf) {
        raf = window.requestAnimationFrame(update);
      }
    };

    var enableParallax = function () {
      if (window.innerWidth < 981) {
        heroImg.style.transform = '';
        frame = null;
        return;
      }
      frame = heroFrame;
      update();
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
    };

    enableParallax();
  }

  /* ------------------------------------------------------------------ маска телефона */
  var phone = document.getElementById('f-phone');

  function formatPhone(raw) {
    var digits = String(raw).replace(/\D/g, '');
    if (digits.indexOf('80') === 0) {
      digits = '375' + digits.slice(2);
    }
    if (digits.indexOf('375') !== 0) {
      digits = '375' + digits;
    }
    digits = digits.slice(0, 12);
    var out = '+375';
    if (digits.length > 3) {
      var a = digits.slice(3, 5);
      var b = digits.slice(5, 8);
      var c = digits.slice(8, 10);
      var d = digits.slice(10, 12);
      out += ' (' + a;
      if (a.length === 2) {
        out += ')';
      }
      if (b) {
        out += ' ' + b;
      }
      if (c) {
        out += '-' + c;
      }
      if (d) {
        out += '-' + d;
      }
    }
    return out;
  }

  function phoneDigits() {
    return phone ? String(phone.value).replace(/\D/g, '') : '';
  }

  if (phone) {
    phone.addEventListener('focus', function () {
      if (!phone.value) {
        phone.value = '+375 (';
      }
    });

    phone.addEventListener('input', function () {
      var caretToEnd = phone.value.length === phone.selectionStart;
      phone.value = formatPhone(phone.value);
      if (caretToEnd) {
        phone.setSelectionRange(phone.value.length, phone.value.length);
      }
    });

    phone.addEventListener('blur', function () {
      if (phoneDigits().length <= 3) {
        phone.value = '';
      }
    });
  }

  /* ------------------------------------------------------------------ форма записи */
  var form = document.getElementById('booking-form');
  var done = document.getElementById('booking-done');
  var again = document.getElementById('booking-again');

  if (form && done) {
    var labels = form.dataset;
    var submitBtn = form.querySelector('button[type="submit"]');
    var submitLabel = submitBtn ? submitBtn.innerHTML : '';
    var fields = {
      name: document.getElementById('f-name'),
      phone: document.getElementById('f-phone'),
      service: document.getElementById('f-service'),
      consent: document.getElementById('f-consent')
    };

    var setError = function (key, message) {
      var field = form.querySelector('[data-field="' + key + '"]');
      var box = document.getElementById('err-' + key);
      if (box) {
        box.textContent = message || '';
      }
      if (field) {
        field.classList.toggle('is-invalid', Boolean(message));
      }
      var input = fields[key];
      if (input) {
        input.setAttribute('aria-invalid', message ? 'true' : 'false');
      }
    };

    var check = function () {
      var first = null;
      var nameOk = fields.name && fields.name.value.trim().length >= 2;
      if (!nameOk) {
        setError('name', labels.errName);
        first = first || fields.name;
      } else {
        setError('name', '');
      }

      var digits = phoneDigits();
      var phoneOk = digits.length === 12 && digits.indexOf('375') === 0;
      if (!phoneOk) {
        setError('phone', labels.errPhone);
        first = first || phone;
      } else {
        setError('phone', '');
      }

      var serviceOk = fields.service && fields.service.value !== '';
      if (!serviceOk) {
        setError('service', labels.errService);
        first = first || fields.service;
      } else {
        setError('service', '');
      }

      var consentOk = fields.consent && fields.consent.checked;
      if (!consentOk) {
        setError('consent', labels.errConsent);
        first = first || fields.consent;
      } else {
        setError('consent', '');
      }

      if (first) {
        first.focus({ preventScroll: false });
        return false;
      }
      return true;
    };

    ['name', 'phone', 'service', 'consent'].forEach(function (key) {
      var input = fields[key];
      if (!input) {
        return;
      }
      var handler = function () {
        if (form.querySelector('[data-field="' + key + '"].is-invalid')) {
          setError(key, '');
        }
      };
      input.addEventListener(input.type === 'checkbox' ? 'change' : 'input', handler);
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (!check()) {
        return;
      }
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = labels.msgSubmitting || submitBtn.textContent;
      }
      window.setTimeout(function () {
        form.hidden = true;
        done.hidden = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = submitLabel;
        }
        done.setAttribute('tabindex', '-1');
        done.focus({ preventScroll: true });
        var card = done.closest('.booking__card') || done;
        var top = card.getBoundingClientRect().top + window.scrollY - 100;
        window.scrollTo({
          top: Math.max(0, top),
          behavior: reduce.matches ? 'auto' : 'smooth'
        });
      }, 450);
    });

    if (again) {
      again.addEventListener('click', function () {
        form.reset();
        ['name', 'phone', 'service', 'consent'].forEach(function (key) {
          setError(key, '');
        });
        done.hidden = true;
        form.hidden = false;
        if (fields.name) {
          fields.name.focus();
        }
      });
    }
  }

  /* ------------------------------------------------------------------ вопросы */
  var faqItems = Array.prototype.slice.call(document.querySelectorAll('.faq__item'));
  faqItems.forEach(function (item) {
    item.addEventListener('toggle', function () {
      if (!item.open) {
        return;
      }
      faqItems.forEach(function (other) {
        if (other !== item) {
          other.open = false;
        }
      });
    });
  });
})();
