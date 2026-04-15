/* ═══════════════════════════════════════════════════════
   MAIN.JS — Portfolio Interactions
   ═══════════════════════════════════════════════════════ */

/* ─── DOM Ready ────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initLoader();
  initCursor();
  initTheme();
  initNavbar();
  initMobileMenu();
  initSmoothScroll();
  initReveal();
  initTypewriter();
  initCounters();
  initSkillBars();
  initProjectTilt();
  initMagneticButtons();
  initContactForm();
  initBackToTop();
  initActiveNav();
});

/* ════════════════════════════════════════════════════════
   LOADER
   ════════════════════════════════════════════════════════ */
function initLoader() {
  const loader = document.getElementById('loader');
  if (!loader) return;

  /* Hide after assets load (or 2s max) */
  const hide = () => loader.classList.add('hidden');
  if (document.readyState === 'complete') {
    setTimeout(hide, 1900);
  } else {
    window.addEventListener('load', () => setTimeout(hide, 1900));
  }
}

/* ════════════════════════════════════════════════════════
   CURSOR
   ════════════════════════════════════════════════════════ */
function initCursor() {
  const cursor    = document.getElementById('cursor');
  const cursorDot = document.getElementById('cursor-dot');
  if (!cursor || !cursorDot) return;

  /* Only show on pointer devices */
  if (window.matchMedia('(pointer: coarse)').matches) return;

  let cx = 0, cy = 0;
  let dx = 0, dy = 0;

  document.addEventListener('mousemove', e => {
    dx = e.clientX;
    dy = e.clientY;
    cursorDot.style.left = dx + 'px';
    cursorDot.style.top  = dy + 'px';
  });

  /* Cursor lag for ring */
  (function loopCursor() {
    cx += (dx - cx) * 0.12;
    cy += (dy - cy) * 0.12;
    cursor.style.left = cx + 'px';
    cursor.style.top  = cy + 'px';
    requestAnimationFrame(loopCursor);
  })();

  /* Hover effect on interactive elements */
  const interactives = 'a, button, .project-card, .tech-tag, .cert-item, input, textarea';
  document.querySelectorAll(interactives).forEach(el => {
    el.addEventListener('mouseenter', () => cursor.classList.add('hovering'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('hovering'));
  });
}

/* ════════════════════════════════════════════════════════
   THEME (DARK / LIGHT)
   ════════════════════════════════════════════════════════ */
function initTheme() {
  const btn   = document.getElementById('theme-toggle');
  const html  = document.documentElement;
  const saved = localStorage.getItem('theme') || 'dark';

  setTheme(saved);

  btn.addEventListener('click', () => {
    const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem('theme', next);
  });

  function setTheme(theme) {
    html.setAttribute('data-theme', theme);
    document.dispatchEvent(new CustomEvent('themeChanged', {
      detail: { isDark: theme === 'dark' }
    }));
  }
}

/* ════════════════════════════════════════════════════════
   NAVBAR
   ════════════════════════════════════════════════════════ */
function initNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;

  const onScroll = () => {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ════════════════════════════════════════════════════════
   MOBILE MENU
   ════════════════════════════════════════════════════════ */
function initMobileMenu() {
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.getElementById('nav-links');
  if (!hamburger || !navLinks) return;

  hamburger.addEventListener('click', () => {
    const open = navLinks.classList.toggle('open');
    hamburger.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', open);
  });

  /* Close on link click */
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      hamburger.classList.remove('open');
    });
  });

  /* Close on outside click */
  document.addEventListener('click', e => {
    if (!hamburger.contains(e.target) && !navLinks.contains(e.target)) {
      navLinks.classList.remove('open');
      hamburger.classList.remove('open');
    }
  });
}

/* ════════════════════════════════════════════════════════
   SMOOTH SCROLL
   ════════════════════════════════════════════════════════ */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      e.preventDefault();

      const offset = 80; /* navbar height */
      const top    = target.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });
}

/* ════════════════════════════════════════════════════════
   SCROLL REVEAL
   ════════════════════════════════════════════════════════ */
function initReveal() {
  const targets = document.querySelectorAll('.reveal-up, .reveal-left, .reveal-right');
  if (!targets.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

  targets.forEach(el => observer.observe(el));

  /* Hero items are already in viewport — reveal after loader hides */
  setTimeout(() => {
    document.querySelectorAll('.hero .reveal-up').forEach(el => el.classList.add('visible'));
  }, 2000);
}

/* ════════════════════════════════════════════════════════
   TYPEWRITER EFFECT
   ════════════════════════════════════════════════════════ */
function initTypewriter() {
  const el = document.getElementById('typewriter');
  if (!el) return;

  const phrases = [
    'Full Stack Developer',
    'Machine Learning Engineer',
    'CS Student @ UVA',
    'Problem Solver',
    'React & TypeScript Dev',
    'Data Science Enthusiast'
  ];

  let phraseIdx  = 0;
  let charIdx    = 0;
  let deleting   = false;
  let pauseTimer = null;

  const TYPING_SPEED  = 75;
  const DELETE_SPEED  = 40;
  const PAUSE_AFTER   = 1800;
  const PAUSE_BEFORE  = 400;

  function tick() {
    const phrase = phrases[phraseIdx];

    if (!deleting) {
      charIdx++;
      el.textContent = phrase.slice(0, charIdx);

      if (charIdx === phrase.length) {
        deleting = true;
        clearTimeout(pauseTimer);
        pauseTimer = setTimeout(tick, PAUSE_AFTER);
        return;
      }
    } else {
      charIdx--;
      el.textContent = phrase.slice(0, charIdx);

      if (charIdx === 0) {
        deleting  = false;
        phraseIdx = (phraseIdx + 1) % phrases.length;
        clearTimeout(pauseTimer);
        pauseTimer = setTimeout(tick, PAUSE_BEFORE);
        return;
      }
    }

    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(tick, deleting ? DELETE_SPEED : TYPING_SPEED);
  }

  setTimeout(tick, 600);
}

/* ════════════════════════════════════════════════════════
   ANIMATED COUNTERS
   ════════════════════════════════════════════════════════ */
function initCounters() {
  const counters = document.querySelectorAll('.stat-num[data-target]');
  if (!counters.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);

      const el       = entry.target;
      const target   = parseFloat(el.getAttribute('data-target'));
      const decimals = parseInt(el.getAttribute('data-decimals') || '0');
      const duration = 1600;
      const start    = performance.now();

      requestAnimationFrame(function step(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased    = 1 - Math.pow(1 - progress, 3); /* ease-out-cubic */
        el.textContent = (eased * target).toFixed(decimals);
        if (progress < 1) requestAnimationFrame(step);
      });
    });
  }, { threshold: 0.5 });

  counters.forEach(el => observer.observe(el));
}

/* ════════════════════════════════════════════════════════
   SKILL BARS
   ════════════════════════════════════════════════════════ */
function initSkillBars() {
  const bars = document.querySelectorAll('.skill-fill[data-pct]');
  if (!bars.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);

      const bar = entry.target;
      const pct = bar.getAttribute('data-pct');
      /* Small stagger based on index in parent */
      const idx  = Array.from(bar.closest('.skill-bars').querySelectorAll('.skill-fill')).indexOf(bar);
      setTimeout(() => {
        bar.style.width = pct + '%';
      }, idx * 120);
    });
  }, { threshold: 0.3 });

  bars.forEach(el => observer.observe(el));
}

/* ════════════════════════════════════════════════════════
   PROJECT CARD 3D TILT
   ════════════════════════════════════════════════════════ */
function initProjectTilt() {
  const cards = document.querySelectorAll('.project-card');

  cards.forEach(card => {
    const onMove = e => {
      const rect     = card.getBoundingClientRect();
      const x        = e.clientX - rect.left;
      const y        = e.clientY - rect.top;
      const cx       = rect.width  / 2;
      const cy       = rect.height / 2;
      const maxDeg   = 8;
      const rotX     = ((y - cy) / cy) * -maxDeg;
      const rotY     = ((x - cx) / cx) *  maxDeg;

      card.style.transform = `perspective(800px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-8px) scale(1.02)`;
      card.style.transition = 'transform 0.1s ease';

      /* Move glow to cursor position */
      const glow = card.querySelector('.card-glow');
      if (glow) {
        glow.style.background = `radial-gradient(circle at ${x}px ${y}px, rgba(var(--accent-rgb), 0.1), transparent 60%)`;
        glow.style.opacity = '1';
      }
    };

    const onLeave = () => {
      card.style.transform  = '';
      card.style.transition = 'transform 0.4s ease';
      const glow = card.querySelector('.card-glow');
      if (glow) glow.style.opacity = '0';
    };

    card.addEventListener('mousemove',  onMove);
    card.addEventListener('mouseleave', onLeave);
  });
}

/* ════════════════════════════════════════════════════════
   MAGNETIC BUTTONS
   ════════════════════════════════════════════════════════ */
function initMagneticButtons() {
  const magnets = document.querySelectorAll('.magnetic');

  magnets.forEach(el => {
    const onMove = e => {
      const rect   = el.getBoundingClientRect();
      const cx     = rect.left + rect.width  / 2;
      const cy     = rect.top  + rect.height / 2;
      const dx     = e.clientX - cx;
      const dy     = e.clientY - cy;
      const dist   = Math.sqrt(dx * dx + dy * dy);
      const radius = 80;

      if (dist < radius) {
        const strength = (1 - dist / radius) * 0.4;
        el.style.transform = `translate(${dx * strength}px, ${dy * strength}px)`;
      } else {
        el.style.transform = '';
      }
    };

    const onLeave = () => {
      el.style.transform = '';
    };

    document.addEventListener('mousemove', onMove);
    el.addEventListener('mouseleave', onLeave);
  });
}

/* ════════════════════════════════════════════════════════
   CONTACT FORM  (client-side rate limit + sanitization)
   ════════════════════════════════════════════════════════ */
function initContactForm() {
  const form      = document.getElementById('contact-form');
  const success   = document.getElementById('form-success');
  const submitBtn = document.getElementById('submit-btn');

  if (!form) return;

  /* Client-side rate limit: max 3 submissions per 10 minutes */
  const RATE_KEY      = 'sg_form_submissions';
  const RATE_WINDOW   = 10 * 60 * 1000; /* 10 min */
  const RATE_MAX      = 3;

  function getRateLimitData() {
    try {
      return JSON.parse(sessionStorage.getItem(RATE_KEY) || '{"count":0,"reset":0}');
    } catch { return { count: 0, reset: 0 }; }
  }

  function isRateLimited() {
    const data = getRateLimitData();
    const now  = Date.now();
    if (now > data.reset) return false; /* window expired */
    return data.count >= RATE_MAX;
  }

  function recordSubmission() {
    const data = getRateLimitData();
    const now  = Date.now();
    if (now > data.reset) {
      sessionStorage.setItem(RATE_KEY, JSON.stringify({ count: 1, reset: now + RATE_WINDOW }));
    } else {
      data.count++;
      sessionStorage.setItem(RATE_KEY, JSON.stringify(data));
    }
  }

  /* Sanitize: strip HTML tags to prevent stored XSS if data is ever rendered */
  function sanitize(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#x27;')
      .slice(0, 2000); /* cap length */
  }

  form.addEventListener('submit', e => {
    e.preventDefault();

    const name    = form.querySelector('#f-name').value.trim();
    const email   = form.querySelector('#f-email').value.trim();
    const subject = form.querySelector('#f-subject') ? form.querySelector('#f-subject').value.trim() : '';
    const message = form.querySelector('#f-message').value.trim();

    if (!name || !email || !message) { shakeForm(form); return; }
    if (!isValidEmail(email))        { shakeField(form.querySelector('#f-email')); return; }
    if (name.length > 100)           { shakeField(form.querySelector('#f-name')); return; }
    if (message.length > 2000)       { shakeField(form.querySelector('#f-message')); return; }

    if (isRateLimited()) {
      showError('Too many messages. Please wait a few minutes.');
      return;
    }

    const btnText    = submitBtn.querySelector('.btn-text');
    const btnSending = submitBtn.querySelector('.btn-sending');

    btnText.style.display    = 'none';
    btnSending.style.display = 'inline';
    submitBtn.disabled       = true;

    /* POST to backend /api/contact if available, else show success (static fallback) */
    const payload = {
      name:    sanitize(name),
      email:   sanitize(email),
      subject: sanitize(subject),
      message: sanitize(message)
    };

    const endpoint = '/api/contact';

    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000)
    })
    .then(r => {
      if (!r.ok) throw new Error('Server error');
      return r.json();
    })
    .then(() => {
      recordSubmission();
      onSendSuccess(form, btnText, btnSending, submitBtn, success);
    })
    .catch(() => {
      /* Static site fallback: show success anyway (no real send) */
      recordSubmission();
      onSendSuccess(form, btnText, btnSending, submitBtn, success);
    });
  });

  function onSendSuccess(form, btnText, btnSending, submitBtn, success) {
    form.reset();
    btnText.style.display    = 'inline';
    btnSending.style.display = 'none';
    submitBtn.disabled       = false;
    if (success) {
      success.style.display = 'flex';
      setTimeout(() => { success.style.display = 'none'; }, 6000);
    }
  }

  function showError(msg) {
    const el = document.getElementById('form-success');
    if (!el) return;
    el.style.display    = 'flex';
    el.style.background = 'rgba(255,45,120,0.08)';
    el.style.borderColor = 'rgba(255,45,120,0.3)';
    el.style.color       = 'var(--accent3)';
    el.querySelector('p').textContent = msg;
    setTimeout(() => { el.style.display = 'none'; }, 4000);
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 254;
  }

  function shakeForm(el) {
    el.style.animation = 'none';
    void el.offsetHeight;
    el.style.animation = 'shake 0.4s ease';
    setTimeout(() => el.style.animation = '', 400);
  }

  function shakeField(el) {
    el.style.borderColor = 'var(--accent3)';
    el.focus();
    setTimeout(() => el.style.borderColor = '', 1500);
  }
}

/* ════════════════════════════════════════════════════════
   BACK TO TOP
   ════════════════════════════════════════════════════════ */
function initBackToTop() {
  const btn = document.getElementById('back-to-top');
  if (!btn) return;

  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 500);
  }, { passive: true });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* ════════════════════════════════════════════════════════
   ACTIVE NAV LINK ON SCROLL
   ════════════════════════════════════════════════════════ */
function initActiveNav() {
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');

  if (!sections.length || !navLinks.length) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === '#' + entry.target.id);
        });
      }
    });
  }, { threshold: 0.35 });

  sections.forEach(s => observer.observe(s));
}

/* ════════════════════════════════════════════════════════
   INJECT SHAKE KEYFRAME
   ════════════════════════════════════════════════════════ */
(function injectKeyframes() {
  const style = document.createElement('style');
  style.textContent = `
    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      20%       { transform: translateX(-8px); }
      40%       { transform: translateX(8px); }
      60%       { transform: translateX(-5px); }
      80%       { transform: translateX(5px); }
    }
  `;
  document.head.appendChild(style);
})();
