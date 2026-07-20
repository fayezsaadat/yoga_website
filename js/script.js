/* ============================================================
   SERENITY YOGA STUDIO — script.js
   Vanilla JS, no dependencies. Each feature is an isolated
   init function so you can remove any block independently.
   ============================================================ */
(function () {
  'use strict';

  const $  = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  /* Safe storage wrapper — degrades gracefully where
     localStorage is unavailable (private mode, sandboxes). */
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, val) { try { localStorage.setItem(key, val); } catch { /* no-op */ } }
  };

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Announce that JS is alive. The CSS only hides .reveal elements when
     this class is present, so a missing/blocked script can never leave
     the page blank below the hero. */
  document.documentElement.classList.add('js-anim');

  /* ---------- 1. LOADING SCREEN ---------- */
  function initLoader() {
    const loader = $('#loader');
    if (!loader) return;
    const hide = () => loader.classList.add('is-done');
    // Hide once the page is ready — never keep visitors waiting > 2 s.
    if (document.readyState === 'complete') hide();
    window.addEventListener('load', () => setTimeout(hide, 300));
    setTimeout(hide, 2000);
  }

  /* ---------- 1b. IMAGE SLOTS ----------
     All images point to local files in /images/ that you add yourself.
     Missing files become tidy labeled placeholders instead of broken icons.
     The hero photo simply hides, revealing the gradient background. */
  function initImageSlots() {
    $$('img[src^="images/"]').forEach((img) => {
      const handleError = () => {
        if (img.dataset.fallback === 'hide') {
          // Hero: hide photo layer + veil, keep the gradient hero
          img.closest('.hero__media')?.remove();
          return;
        }
        const slot = document.createElement('div');
        slot.className = 'img-slot';
        slot.setAttribute('role', 'img');
        slot.setAttribute('aria-label', img.alt || 'Image placeholder');
        const label = document.createElement('small');
        label.textContent = img.getAttribute('src');
        slot.appendChild(label);
        img.replaceWith(slot);
      };

      const handleLoad = () => {
        // Hero photo exists → switch hero to photo mode (light text)
        if (img.dataset.fallback === 'hide') $('#hero')?.classList.add('has-media');
      };

      if (img.complete) {
        img.naturalWidth > 0 ? handleLoad() : handleError();
      } else {
        img.addEventListener('error', handleError, { once: true });
        img.addEventListener('load', handleLoad, { once: true });
      }
    });
  }

  /* ---------- 2. THEME TOGGLE (dark / light) ---------- */
  function initTheme() {
    const toggle = $('#themeToggle');
    const root = document.documentElement;

    const saved = store.get('serenity-theme');
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const initial = saved || (systemDark ? 'dark' : 'light');
    apply(initial);

    toggle?.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      apply(next);
      store.set('serenity-theme', next);
    });

    function apply(theme) {
      root.dataset.theme = theme;
      toggle?.setAttribute('aria-pressed', String(theme === 'dark'));
    }
  }

  /* ---------- 3. STICKY NAV: glass on scroll ---------- */
  function initNavScroll() {
    const nav = $('#nav');
    if (!nav) return;
    const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- 4. MOBILE MENU ---------- */
  function initMobileMenu() {
    const burger = $('#navBurger');
    const links = $('#navLinks');
    if (!burger || !links) return;

    const close = () => {
      links.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Open menu');
    };

    burger.addEventListener('click', () => {
      const open = links.classList.toggle('is-open');
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });

    // Close after choosing a link or pressing Escape
    links.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }

  /* ---------- 5. ACTIVE MENU HIGHLIGHTING ---------- */
  function initActiveNav() {
    const links = $$('.nav__link');
    if (!links.length || !('IntersectionObserver' in window)) return;

    const map = new Map(); // section id -> link
    links.forEach((link) => {
      const id = link.getAttribute('href').slice(1);
      const section = document.getElementById(id);
      if (section) map.set(section, link);
    });

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((l) => l.classList.remove('is-active'));
        map.get(entry.target)?.classList.add('is-active');
      });
    }, { rootMargin: '-40% 0px -55% 0px' });

    map.forEach((_, section) => observer.observe(section));
  }

  /* ---------- 6. SCROLL-REVEAL ANIMATIONS ---------- */
  function initReveal() {
    const items = $$('.reveal');
    if (!items.length) return;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      document.documentElement.classList.remove('js-anim');
      items.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target); // reveal once, stay revealed
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    items.forEach((el) => observer.observe(el));
  }

  /* ---------- 7. TESTIMONIALS CAROUSEL ---------- */
  function initCarousel() {
    const track = $('#carouselTrack');
    const dotsWrap = $('#carouselDots');
    if (!track || !dotsWrap) return;

    const slides = $$('.carousel__slide', track);
    let index = 0;
    let timer = null;

    // Build dots
    slides.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.className = 'carousel__dot';
      dot.setAttribute('aria-label', `Show testimonial ${i + 1}`);
      dot.addEventListener('click', () => go(i, true));
      dotsWrap.appendChild(dot);
    });
    const dots = $$('.carousel__dot', dotsWrap);

    function go(i, user = false) {
      index = (i + slides.length) % slides.length;
      track.style.transform = `translateX(-${index * 100}%)`;
      dots.forEach((d, di) => d.classList.toggle('is-active', di === index));
      if (user) restart();
    }

    function restart() {
      clearInterval(timer);
      if (!prefersReducedMotion) timer = setInterval(() => go(index + 1), 6500);
    }

    $('#carouselPrev')?.addEventListener('click', () => go(index - 1, true));
    $('#carouselNext')?.addEventListener('click', () => go(index + 1, true));

    // Pause auto-play while hovered
    const carousel = $('#carousel');
    carousel?.addEventListener('mouseenter', () => clearInterval(timer));
    carousel?.addEventListener('mouseleave', restart);

    go(0);
    restart();
  }

  /* ---------- 8. GALLERY LIGHTBOX ---------- */
  function initLightbox() {
    const box = $('#lightbox');
    const img = $('#lightboxImg');
    const items = $$('.gallery__item');
    if (!box || !img || !items.length) return;

    let current = 0;
    let lastFocus = null;

    function open(i) {
      current = i;
      img.src = items[current].dataset.full;
      img.alt = $('img', items[current])?.alt || 'Enlarged gallery photo';
      box.hidden = false;
      document.body.style.overflow = 'hidden';
      lastFocus = document.activeElement;
      $('#lightboxClose').focus();
    }

    function close() {
      box.hidden = true;
      document.body.style.overflow = '';
      lastFocus?.focus();
    }

    const step = (dir) => open((current + dir + items.length) % items.length);

    items.forEach((item, i) => item.addEventListener('click', () => open(i)));
    $('#lightboxClose').addEventListener('click', close);
    $('#lightboxPrev').addEventListener('click', () => step(-1));
    $('#lightboxNext').addEventListener('click', () => step(1));
    box.addEventListener('click', (e) => { if (e.target === box) close(); });

    document.addEventListener('keydown', (e) => {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
  }

  /* ---------- 9. CONTACT FORM (frontend only) ---------- */
  function initContactForm() {
    const form = $('#contactForm');
    const status = $('#contactStatus');
    if (!form || !status) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();

      // Minimal, friendly validation
      let valid = true;
      const name = $('#cf-name');
      const email = $('#cf-email');

      [name, email].forEach((field) => {
        const ok = field.checkValidity() && field.value.trim() !== '';
        field.classList.toggle('is-invalid', !ok);
        if (!ok) valid = false;
      });

      if (!valid) {
        status.textContent = 'Please add your name and a valid email so we can reply.';
        return;
      }

      // No backend — simulate a warm confirmation.
      status.textContent = `Thank you, ${name.value.trim().split(' ')[0]} — your mat is saved. We'll email you shortly. 🌿`;
      form.reset();
    });
  }

  /* ---------- 10. BACK-TO-TOP ---------- */
  function initToTop() {
    const btn = $('#toTop');
    if (!btn) return;
    const onScroll = () => btn.classList.toggle('is-visible', window.scrollY > 600);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    btn.addEventListener('click', () =>
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' })
    );
  }

  /* ---------- 11. COOKIE NOTICE ---------- */
  function initCookie() {
    const bar = $('#cookieBar');
    if (!bar) return;
    if (store.get('serenity-cookies')) return; // already answered

    setTimeout(() => { bar.hidden = false; }, 1600);

    const answer = (value) => {
      store.set('serenity-cookies', value);
      bar.hidden = true;
    };
    $('#cookieAccept')?.addEventListener('click', () => answer('accepted'));
    $('#cookieDecline')?.addEventListener('click', () => answer('declined'));
  }

  /* ---------- 12. FOOTER YEAR ---------- */
  function initYear() {
    const el = $('#year');
    if (el) el.textContent = new Date().getFullYear();
  }

  /* ---------- BOOT ----------
     Each module runs independently; if one throws, the rest still work
     and the scroll-reveal safety net keeps all content visible. */
  [initLoader, initImageSlots, initTheme, initNavScroll, initMobileMenu,
   initActiveNav, initReveal, initCarousel, initLightbox, initContactForm,
   initToTop, initCookie, initYear].forEach((init) => {
    try { init(); }
    catch (err) {
      console.error('Serenity init failed:', init.name, err);
      document.documentElement.classList.remove('js-anim');
    }
  });
})();
