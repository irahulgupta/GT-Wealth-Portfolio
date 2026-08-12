/* ==========================================================================
   GT Wealth — interactions
   - sticky header + scroll progress
   - mobile nav
   - scroll-reveal + counters
   - accordion
   - active nav highlighting
   - contact form validation (client-side demo only)
   ========================================================================== */

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ------------------------------------------------ header & scroll progress */
  const header = $('#siteHeader');
  const progress = $('#scrollProgress');
  const toTop = $('#toTop');

  function onScroll() {
    const y = window.scrollY;
    header.classList.toggle('is-stuck', y > 12);
    toTop.classList.toggle('is-visible', y > 600);

    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
  }

  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(() => { onScroll(); ticking = false; });
  }, { passive: true });
  onScroll();

  /* ------------------------------------------------------------- mobile nav */
  const nav = $('#primaryNav');
  const navToggle = $('#navToggle');

  function setNav(open) {
    nav.classList.toggle('is-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }

  navToggle.addEventListener('click', () => {
    setNav(navToggle.getAttribute('aria-expanded') !== 'true');
  });

  // close after choosing a destination, or on Escape / resize to desktop
  nav.addEventListener('click', (e) => {
    if (e.target.closest('a')) setNav(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) {
      setNav(false);
      navToggle.focus();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 980) setNav(false);
  });

  /* ------------------------------------------------------ counters (stats) */
  function animateCount(el) {
    const target = Number(el.dataset.count || 0);
    const suffix = el.dataset.suffix || '';
    if (prefersReducedMotion) { el.textContent = target + suffix; return; }

    const duration = 1400;
    const start = performance.now();

    function tick(now) {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* --------------------------------------------------------- scroll reveal */
  const revealables = $$('.reveal');
  revealables.forEach((el) => {
    if (el.dataset.delay) el.style.setProperty('--d', el.dataset.delay);
  });

  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        $$('[data-count]', entry.target).forEach(animateCount);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

    revealables.forEach((el) => io.observe(el));
  } else {
    revealables.forEach((el) => el.classList.add('is-visible'));
    $$('[data-count]').forEach(animateCount);
  }

  /* ---------------------------------------------- active nav link on scroll */
  const navLinks = $$('.nav-link');
  const sections = navLinks
    .map((link) => document.getElementById(link.getAttribute('href').slice(1)))
    .filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((l) =>
          l.classList.toggle('is-active', l.getAttribute('href') === '#' + entry.target.id)
        );
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach((s) => spy.observe(s));
  }

  /* ---------------------------------------------------------- accordion */
  const accItems = $$('.acc-item');
  accItems.forEach((item) => {
    const trigger = $('.acc-trigger', item);
    trigger.addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');

      // single-open behaviour
      accItems.forEach((other) => {
        other.classList.remove('is-open');
        $('.acc-trigger', other).setAttribute('aria-expanded', 'false');
      });

      if (willOpen) {
        item.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ------------------------------------------------------- contact form */
  const form = $('#contactForm');
  const status = $('#formStatus');

  const validators = {
    name: (v) => (v.trim().length >= 2 ? '' : 'Please enter your name.'),
    email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter a valid email address.'),
    phone: (v) => (/^[0-9+\-\s()]{10,16}$/.test(v.trim()) ? '' : 'Enter a valid phone number.'),
    service: (v) => (v ? '' : 'Please choose a service.'),
    consent: (v, el) => (el.checked ? '' : 'Please tick the consent box to continue.')
  };

  function showError(name, message) {
    const slot = $(`[data-err-for="${name}"]`, form);
    const input = form.elements[name];
    if (slot) slot.textContent = message;
    if (input && input.closest('.field')) {
      input.closest('.field').classList.toggle('has-error', Boolean(message));
    }
  }

  function validateField(name) {
    const el = form.elements[name];
    if (!el || !validators[name]) return true;
    const message = validators[name](el.value, el);
    showError(name, message);
    return !message;
  }

  Object.keys(validators).forEach((name) => {
    const el = form.elements[name];
    if (!el) return;
    const evt = el.type === 'checkbox' || el.tagName === 'SELECT' ? 'change' : 'blur';
    el.addEventListener(evt, () => validateField(name));
    el.addEventListener('input', () => {
      if (el.closest('.field')?.classList.contains('has-error')) validateField(name);
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    status.textContent = '';
    status.className = 'form-status';

    const names = Object.keys(validators);
    const results = names.map(validateField);

    if (results.includes(false)) {
      status.textContent = 'Please fix the highlighted fields and try again.';
      status.classList.add('bad');
      const firstBad = $('.field.has-error input, .field.has-error select', form);
      if (firstBad) firstBad.focus();
      return;
    }

    // Demo only: no data leaves the browser. Wire this to your backend or a
    // form service (e.g. an API endpoint over HTTPS) before going live.
    const btn = $('button[type="submit"]', form);
    btn.disabled = true;
    btn.textContent = 'Sending…';

    setTimeout(() => {
      form.reset();
      names.forEach((n) => showError(n, ''));
      btn.disabled = false;
      btn.textContent = 'Send enquiry';
      status.textContent = 'Thanks! Your enquiry has been captured locally in this demo. Our team would normally reply within one working day.';
      status.classList.add('ok');
    }, 700);
  });

  /* ------------------------------------------- image fallback (founder photo) */
  // Swap to the placeholder art if the real photo is not present yet.
  $$('img[data-fallback]').forEach((img) => {
    const useFallback = () => {
      if (img.dataset.fallbackApplied) return;
      img.dataset.fallbackApplied = 'true';
      img.src = img.dataset.fallback;
    };
    img.addEventListener('error', useFallback);
    // covers the case where the error fired before this script ran
    if (img.complete && img.naturalWidth === 0) useFallback();
  });

  /* ------------------------------------------------------------- footer year */
  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();
})();
