// ── Theme toggle ───────────────────────────────────────────
const THEME_KEY = 'jt-theme';
const root      = document.documentElement;
const toggleBtn       = document.getElementById('themeToggle');
const toggleBtnMobile = document.getElementById('themeToggleMobile');

function applyTheme(theme) {
  root.setAttribute('data-theme', theme);
  localStorage.setItem(THEME_KEY, theme);
  const isDark = theme === 'dark';
  [toggleBtn, toggleBtnMobile].forEach(btn => {
    if (!btn) return;
    const iconEl = btn.querySelector('.theme-toggle-icon');
    if (iconEl) iconEl.textContent = isDark ? '' : '';
    const labelEl = btn.querySelector('.theme-toggle-label');
    if (labelEl) labelEl.textContent = isDark ? 'Light' : 'Dark';
  });
}

// Load saved preference, default to dark
applyTheme(localStorage.getItem(THEME_KEY) || 'dark');

[toggleBtn, toggleBtnMobile].forEach(btn => {
  if (!btn) return;
  btn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
  });
});

// ── Prevent default form submission (moved from inline handlers) ──
document.querySelectorAll('.newsletter-form, .inquiry-form').forEach(form => {
  form.addEventListener('submit', e => e.preventDefault());
});

// ── Email obfuscation (anti-scraping) ──
document.querySelectorAll('.email-link[data-user]').forEach(el => {
  const addr = el.dataset.user + '@' + el.dataset.domain;
  el.href = 'mailto:' + addr;
  el.textContent = addr;
});

// ── Homepage logo active state ─────────────────────────────
(function () {
  const path = window.location.pathname;
  const isHome = path === '/' || path === '' ||
                 path.endsWith('/index.html') ||
                 path.endsWith('/index');
  if (isHome) {
    const logo = document.querySelector('a.nav-logo');
    if (logo) {
      logo.classList.add('nav-logo-home');
      logo.setAttribute('aria-current', 'page');
    }
  }
})();

// ── Nav scroll behavior ────────────────────────────────────
const nav = document.querySelector('.nav');
if (nav) {
  const onScroll = () => nav.classList.toggle('scrolled', window.scrollY > 20);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

// ── Mobile menu toggle ─────────────────────────────────────
const hamburger = document.querySelector('.nav-hamburger');
const mobileMenu = document.querySelector('.nav-mobile');
if (hamburger && mobileMenu) {
  hamburger.addEventListener('click', () => {
    mobileMenu.classList.toggle('open');
    const spans = hamburger.querySelectorAll('span');
    const isOpen = mobileMenu.classList.contains('open');
    spans[0].style.transform = isOpen ? 'translateY(7px) rotate(45deg)' : '';
    spans[1].style.opacity   = isOpen ? '0' : '1';
    spans[2].style.transform = isOpen ? 'translateY(-7px) rotate(-45deg)' : '';
  });
  document.addEventListener('click', e => {
    if (!nav.contains(e.target)) mobileMenu.classList.remove('open');
  });
}

// ── Smooth scroll with sticky-nav offset ──────────────────
function scrollToEl(target) {
  if (!target) return;
  const navH      = document.querySelector('.nav')?.offsetHeight || 68;
  const spaceNavH = document.querySelector('.space-nav-bar')?.offsetHeight || 0;
  const offset    = navH + spaceNavH + 16;
  const top       = target.getBoundingClientRect().top + window.scrollY - offset;
  window.scrollTo({ top, behavior: 'smooth' });
}

document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const href = a.getAttribute('href');
    // Ignore bare "#" — those are placeholder stubs, not real anchors
    if (!href || href === '#') return;
    const target = document.querySelector(href);
    if (target) {
      e.preventDefault();
      scrollToEl(target);
      mobileMenu?.classList.remove('open');
    }
  });
});

// ── Space tab switcher (Rent page) ─────────────────────────
const tabs   = document.querySelectorAll('.space-tab');
const panels = document.querySelectorAll('.space-panel');
if (tabs.length) {
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      const target = document.getElementById(tab.dataset.target);
      if (target) target.classList.add('active');
    });
  });
}

// ── Hourly spaces (show time fields) ──────────────────────
const HOURLY_SPACES = ['The Studio', 'Lobby & Bar'];

function syncTimeGroup() {
  const spaceSelect = document.getElementById('space');
  const timeGroup   = document.getElementById('time-group');
  if (!spaceSelect || !timeGroup) return;
  const isHourly = HOURLY_SPACES.includes(spaceSelect.value);
  timeGroup.style.display = isHourly ? '' : 'none';
  if (!isHourly) {
    const ts = document.getElementById('time-start');
    const te = document.getElementById('time-end');
    if (ts) ts.value = '';
    if (te) te.value = '';
  }
}

function syncEventTypeOther() {
  const eventSelect  = document.getElementById('event-type');
  const otherGroup   = document.getElementById('event-type-other-group');
  if (!eventSelect || !otherGroup) return;
  const isOther = eventSelect.value === 'other';
  otherGroup.style.display = isOther ? '' : 'none';
  if (!isOther) {
    const otherInput = document.getElementById('event-type-other');
    if (otherInput) otherInput.value = '';
  }
}

const spaceSelectEl = document.getElementById('space');
if (spaceSelectEl) spaceSelectEl.addEventListener('change', syncTimeGroup);

const eventTypeSelectEl = document.getElementById('event-type');
if (eventTypeSelectEl) eventTypeSelectEl.addEventListener('change', syncEventTypeOther);

// ── Shared: pre-fill form, scroll, highlight ───────────────
function fillAndScrollToInquiry(space, eventType) {
  const spaceSelect  = document.getElementById('space');
  const eventSelect  = document.getElementById('event-type');
  const otherInput   = document.getElementById('event-type-other');
  const otherGroup   = document.getElementById('event-type-other-group');

  if (spaceSelect && space) {
    Array.from(spaceSelect.options).forEach(opt => {
      if (opt.text.trim() === space.trim() || opt.value.trim() === space.trim()) {
        spaceSelect.value = opt.value;
      }
    });
    syncTimeGroup();
  }

  if (eventSelect && eventType) {
    let matched = false;
    Array.from(eventSelect.options).forEach(opt => {
      if (opt.text.trim() === eventType.trim() || opt.value.trim() === eventType.trim()) {
        eventSelect.value = opt.value;
        matched = true;
      }
    });
    if (!matched) {
      eventSelect.value = 'other';
      if (otherGroup) otherGroup.style.display = '';
      if (otherInput) otherInput.value = eventType;
    } else {
      syncEventTypeOther();
    }
  }

  const inquirySection = document.getElementById('inquiry');
  if (inquirySection) {
    scrollToEl(inquirySection);
    const form = document.querySelector('.inquiry-form');
    if (form) {
      form.style.transition = 'box-shadow 0.3s ease';
      form.style.boxShadow  = '0 0 0 3px rgba(192,69,53,0.35)';
      setTimeout(() => { form.style.boxShadow = ''; }, 1200);
    }
  }
}

// ── Activity cards → pre-fill inquiry ─────────────────────
document.querySelectorAll('.activity-card[data-space]').forEach(card => {
  card.addEventListener('click', () => {
    fillAndScrollToInquiry(card.dataset.space, card.dataset.event || '');
  });
});

// ── "Inquire About X" buttons → pre-fill + scroll ─────────
document.querySelectorAll('[data-prefill-space]').forEach(btn => {
  btn.addEventListener('click', e => {
    e.preventDefault();
    fillAndScrollToInquiry(btn.dataset.prefillSpace, '');
  });
});

// ── Inquiry form submit feedback ───────────────────────────
const inquiryForm = document.querySelector('.inquiry-form');
if (inquiryForm) {
  inquiryForm.addEventListener('submit', e => {
    e.preventDefault();
    const btn = inquiryForm.querySelector('button[type="submit"]');
    btn.textContent = 'Request Sent!';
    btn.style.background = '#2d7a4f';
    btn.disabled = true;
    setTimeout(() => {
      btn.textContent = 'Send Inquiry';
      btn.style.background = '';
      btn.disabled = false;
      inquiryForm.reset();
    }, 4000);
  });
}

// ── Fade-in on scroll ──────────────────────────────────────
const fadeEls = document.querySelectorAll('.fade-in');
if (fadeEls.length) {
  const revealEl = el => {
    el.classList.add('visible');
    // Cancel any frozen CSS animation so inline styles can take effect
    el.style.animation = 'none';
    el.style.opacity = '1';
    el.style.transform = 'none';
  };

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        revealEl(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -40px 0px', threshold: 0.05 });

  fadeEls.forEach(el => observer.observe(el));

  // Fallback: reveal any still-hidden elements after 600ms
  setTimeout(() => fadeEls.forEach(revealEl), 600);
}
