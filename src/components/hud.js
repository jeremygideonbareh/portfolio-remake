/* Persistent HUD: Rotating Circular Mark, Scrollbar 00-100, Dynamic Theme, Mobile Menu */
import {
  gsap, ScrollTrigger, BREAKPOINT, DUR_M, DUR_L,
  getLenis, lockScroll, unlockScroll,
  animateTextA, animateTextH, animateTextP, animateCtn,
} from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { MARK_SVG, RING_SVG } from './mark.js';
import { routeHref } from '../pages/helpers.js';

let logoTickerFn = null;
let menuInitialized = false;

export function mountHudShell() {
  const markEl = document.querySelector('[data-logo-mark]');
  const ringEl = document.querySelector('[data-logo-ring]');
  if (markEl) markEl.innerHTML = MARK_SVG;
  if (ringEl) ringEl.innerHTML = RING_SVG;

  document.querySelectorAll('.site-hud a[data-link], #mobile-menu a[data-link]').forEach((a) => {
    const raw = a.getAttribute('href') || '';
    if (raw.startsWith('./') || raw === '' || raw === '#build-yours') {
      a.setAttribute('href', routeHref(raw));
    }
  });
}

export function initLogoRotation() {
  const ring = document.querySelector('.header-logo_bg');
  if (!ring || isReducedMotion()) return;
  if (logoTickerFn) gsap.ticker.remove(logoTickerFn);

  const state = { speed: 30 };
  let dir = 1;
  let rot = 0;
  let settleTimer = null;
  let userScrolled = false;

  const markScroll = () => { userScrolled = true; };
  window.addEventListener('wheel', markScroll, { once: true, passive: true });
  window.addEventListener('touchmove', markScroll, { once: true, passive: true });

  logoTickerFn = (_, dt) => {
    const clamped = Math.min(dt, 100);
    rot += state.speed * (clamped / 1000);
    gsap.set(ring, { rotation: rot, transformOrigin: 'center center' });
  };
  gsap.ticker.add(logoTickerFn);

  const lenis = getLenis();
  if (lenis && !ring.dataset.lenisBound) {
    ring.dataset.lenisBound = '1';
    lenis.on('scroll', ({ velocity }) => {
      if (!userScrolled) return;
      if (velocity !== 0) dir = velocity > 0 ? 1 : -1;
      const target = dir * (30 + 10 * Math.abs(velocity));
      gsap.to(state, { speed: target, duration: 0.3, ease: 'Out', overwrite: true });
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        gsap.to(state, { speed: 30 * dir, duration: DUR_L, ease: 'Out' });
      }, 100);
    });
  }
}

export function initScrollBar() {
  if (window.innerWidth < BREAKPOINT) return;
  const bar = document.querySelector('[data-s-bar]');
  if (!bar) return;
  const thumb = bar.querySelector('[data-s-bar-thumb]');
  const label = bar.querySelector('[data-s-bar-label]');

  const updateProgress = (progress) => {
    const p = Math.max(0, Math.min(1, progress));
    const pct = Math.round(p * 100);
    bar.style.setProperty('--progress', `${p * 100}%`);
    if (label) label.textContent = String(pct).padStart(2, '0');
  };

  ScrollTrigger.create({
    trigger: document.body,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (st) => updateProgress(st.progress),
  });

  if (!bar.dataset.winScrollBound) {
    bar.dataset.winScrollBound = '1';
    window.addEventListener('scroll', () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const p = window.scrollY / max;
      updateProgress(p);
      const sDown = document.querySelector('.s-down');
      if (sDown) {
        sDown.style.opacity = window.scrollY > window.innerHeight * 1.5 ? '0' : '1'; // a hint for the first screens only
        sDown.style.transition = 'opacity 0.35s ease';
      }
    }, { passive: true });
  }

  if (bar.dataset.dragBound) return;
  bar.dataset.dragBound = '1';
  let dragging = false;
  thumb.addEventListener('pointerenter', () => { document.body.style.cursor = 'grab'; });
  thumb.addEventListener('pointerleave', () => { if (!dragging) document.body.style.cursor = ''; });
  thumb.addEventListener('pointerdown', (e) => {
    dragging = true;
    thumb.setPointerCapture(e.pointerId);
    document.body.style.cursor = 'grabbing';
  });
  thumb.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const rect = bar.getBoundingClientRect();
    const p = Math.max(0, Math.min(1, (e.clientY - rect.top) / (rect.height || 1)));
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(p * maxScroll, { duration: 1.6 });
    else window.scrollTo(0, p * maxScroll);
  });
  thumb.addEventListener('pointerup', () => {
    dragging = false;
    document.body.style.cursor = 'grab';
  });
}

export function initThemeChange(root = document) {
  const hudTargets = [...document.querySelectorAll('[data-theme]')];
  if (!hudTargets.length) return;

  const setHudTheme = (target, bgMode) => {
    const cls = bgMode === 'dark' ? 'theme_on-dark' : bgMode === 'color' ? 'theme_on-color' : 'theme_on-light';
    target.classList.add(cls);
    ['theme_on-dark', 'theme_on-light', 'theme_on-color']
      .filter((c) => c !== cls)
      .forEach((c) => target.classList.remove(c));
  };

  const syncHudThemes = () => {
    const sections = [...root.querySelectorAll('[data-bg]')].filter((s) => getComputedStyle(s).display !== 'none');
    if (!sections.length) return;
    hudTargets.forEach((hud) => {
      const hr = hud.getBoundingClientRect();
      const cy = hr.bottom < 0 ? 46 : hr.top + hr.height / 2; // slipped away on phones: use where it comes back to
      const cx = hr.left + hr.width / 2;
      let matched = null;
      for (const sec of sections) {
        const sr = sec.getBoundingClientRect();
        if (cy >= sr.top && cy <= sr.bottom && cx >= sr.left - 4 && cx <= sr.right + 4) {
          matched = sec; // later sections slide over earlier ones
        }
      }
      if (matched) setHudTheme(hud, matched.dataset.bg || 'light');
    });
  };

  syncHudThemes();
  if (!window.__jbHudThemeScrollBound) {
    window.__jbHudThemeScrollBound = () => syncHudThemes();
    window.addEventListener('scroll', window.__jbHudThemeScrollBound, { passive: true });
    window.addEventListener('resize', window.__jbHudThemeScrollBound);
  }
}

export function initMobileMenu() {
  if (menuInitialized) return;
  menuInitialized = true;
  const btn = document.querySelector('[data-modal-menu-btn="mob"]');
  const modal = document.querySelector('[data-modal-menu="mob"]');
  if (!btn || !modal) return;

  const container = modal.querySelector('[data-modal-container]');
  const over = modal.querySelector('[data-modal-over]');
  const closes = modal.querySelectorAll('[data-modal-close="mob"]');
  const partA = modal.querySelectorAll('[data-part="a"]');
  const partH = modal.querySelectorAll('[data-part="h"]');
  const partP = modal.querySelectorAll('[data-part="p"]');
  const partCtn = modal.querySelectorAll('[data-part="ctn"]');
  const labels = btn.querySelectorAll('.btn-menu_label');
  const i1 = btn.querySelector('[data-ico-menu="is-1"]');
  const i2 = btn.querySelector('[data-ico-menu="is-2"]');
  const themes = document.querySelectorAll('[data-theme]');
  let isOpen = false;

  gsap.set([i1, i2], { rotate: 180 });
  gsap.set(i1, { y: -3 });
  gsap.set(i2, { y: 3 });

  const open = () => {
    if (isOpen) return;
    isOpen = true;
    modal.hidden = false;
    gsap.set([modal, over], { display: 'block' });
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', 'Close menu');
    themes.forEach((t) => {
      if (!t.classList.contains('theme_on-dark')) {
        t.classList.add('theme_on-dark');
        t.setAttribute('data-modal-themed', '1');
      }
    });
    labels.forEach((l) => l.classList.toggle('is-active'));
    if (isReducedMotion()) {
      gsap.set([container, over], { opacity: 1 });
    } else {
      gsap.fromTo(container, { opacity: 0, yPercent: 4 }, { opacity: 1, yPercent: 0, duration: DUR_L, ease: 'Out', overwrite: true });
      gsap.to(i1, { y: 0, rotate: -45, duration: DUR_M, ease: 'InOut', overwrite: true });
      gsap.to(i2, { y: 0, rotate: 45, duration: DUR_M, ease: 'InOut', overwrite: true });
      gsap.fromTo(over, { opacity: 0 }, { opacity: 1, duration: DUR_M, ease: 'Out', overwrite: true });
      animateTextA(partA, 'reveal');
      animateTextH(partH, 'reveal');
      animateTextP(partP, 'reveal');
      animateCtn(partCtn, 'reveal');
    }
    lockScroll();
    modal.querySelector('a, button')?.focus({ preventScroll: true });
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Open menu');
    themes.forEach((t) => {
      if (t.hasAttribute('data-modal-themed')) {
        t.classList.remove('theme_on-dark');
        t.removeAttribute('data-modal-themed');
      }
    });
    labels.forEach((l) => l.classList.toggle('is-active'));
    const done = () => {
      if (isOpen) return;
      modal.hidden = true;
      if (modal.contains(document.activeElement)) btn.focus({preventScroll:true});
      gsap.set([modal, over], { display: 'none' });
      if (document.querySelector('[data-modal-cta]')?.hidden) unlockScroll();
    };
    if (isReducedMotion()) return done();
    gsap.to(container, { opacity: 0, duration: DUR_M, ease: 'In', onComplete: done, overwrite: true });
    gsap.to(i1, { y: -3, rotate: 180, duration: DUR_M, ease: 'InOut', overwrite: true });
    gsap.to(i2, { y: 3, rotate: 180, duration: DUR_M, ease: 'InOut', overwrite: true });
    gsap.to(over, { opacity: 0, duration: DUR_M, ease: 'In', overwrite: true });
    animateTextA(partA, 'hide');
    animateTextH(partH, 'hide');
    animateTextP(partP, 'hide');
    animateCtn(partCtn, 'hide');
  };

  btn.addEventListener('click', () => (isOpen ? close() : open()));
  closes.forEach((c) => c.addEventListener('click', close));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) close();
    if (e.key === 'Tab' && isOpen) {
      const focusables = [btn, ...modal.querySelectorAll('a[href], button:not([disabled])')];
      const idx = focusables.indexOf(document.activeElement);
      const next = e.shiftKey ? (idx <= 0 ? focusables.length - 1 : idx - 1) : (idx === focusables.length - 1 ? 0 : idx + 1);
      e.preventDefault();
      focusables[next]?.focus();
    }
  });
}

/* On phones the logo and menu slip away while reading down, and come back on the way up */
function initHudHide() {
  if (window.__jbHudHide) return;
  window.__jbHudHide = true;
  const root = document.documentElement;
  let last = window.scrollY;
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    const end = y + window.innerHeight > root.scrollHeight - 80;
    if (window.innerWidth >= BREAKPOINT || y < window.innerHeight * 0.5 || end) { root.classList.remove('hud-away'); last = y; return; }
    if (Math.abs(y - last) < 10) return; // ignore tiny wobbles
    root.classList.toggle('hud-away', y > last);
    last = y;
  }, { passive: true });
}

export function refreshHudForPage(root = document) {
  initHudHide();
  document.documentElement.classList.remove('hud-away');
  initThemeChange(root);
  initScrollBar();
  initLogoRotation();
}
