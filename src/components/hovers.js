/* Interactive Hovers: Magnetic Pull, Circular Arcs, Nav Item Roll, Link Flip */
import { gsap, SplitText, BREAKPOINT, DUR_M, STAGGER } from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';

export function initMagneticEffect(root = document) {
  if (isReducedMotion() || window.innerWidth < BREAKPOINT) return;
  root.querySelectorAll('[data-magnetic-btn]').forEach((btn) => {
    if (btn.dataset.magBound) return;
    btn.dataset.magBound = '1';
    const inners = btn.querySelectorAll('[data-magnetic-inner]');
    const reset = (el, instant) => {
      gsap.killTweensOf(el);
      (instant ? gsap.set : gsap.to)(el, {
        x: 0, y: 0, force3D: true, clearProps: 'all',
        ...(!instant ? { ease: 'elastic.out(1, 0.3)', duration: 1.6 } : {}),
      });
    };
    btn.addEventListener('mouseenter', () => {
      reset(btn, true);
      inners.forEach((n) => reset(n, true));
    });
    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const s = parseFloat(btn.dataset.magneticStrength) || 25;
      const si = parseFloat(btn.dataset.magneticStrengthInner) || s;
      const dx = (e.clientX - r.left) / (btn.offsetWidth || 1) - 0.5;
      const dy = (e.clientY - r.top) / (btn.offsetHeight || 1) - 0.5;
      gsap.to(btn, { x: `${dx * (s / 16)}em`, y: `${dy * (s / 16)}em`, force3D: true, ease: 'power4.out', duration: 1.6 });
      inners.forEach((n) => {
        gsap.to(n, { x: `${dx * (si / 16)}em`, y: `${dy * (si / 16)}em`, force3D: true, ease: 'power4.out', duration: 2 });
      });
    });
    btn.addEventListener('mouseleave', () => {
      reset(btn, false);
      inners.forEach((n) => reset(n, false));
    });
  });
}

export function initBtnCircleHover(root = document) {
  root.querySelectorAll('[data-hover-btn-circle]').forEach((btn) => {
    if (btn.dataset.arcBound) return;
    btn.dataset.arcBound = '1';
    const arcs = btn.querySelectorAll('[data-arc]');
    if (!arcs.length) return;
    const c = 2 * Math.PI * 103.5;
    const rest = 0.0417 * c;
    gsap.set(arcs, { strokeDasharray: `${rest} ${c}` });
    if (isReducedMotion()) return;
    const tl = gsap.timeline({ paused: true }).to(arcs, { strokeDasharray: `${c / 2} ${c}`, duration: DUR_M, ease: 'InOut' });
    btn.addEventListener('mouseenter', () => tl.play());
    btn.addEventListener('mouseleave', () => tl.reverse());
  });
}

export function initNavItemHover(root = document) {
  if (isReducedMotion()) return;
  const posStagger = (max) => (idx, _, list) => {
    const xs = list.map((n) => n.getBoundingClientRect().left);
    const min = Math.min(...xs);
    const span = Math.max(...xs) - min || 1;
    return ((xs[idx] - min) / span) * max;
  };
  root.querySelectorAll('[data-hover-nav-item]').forEach((el) => {
    if (el.dataset.navHoverBound) return;
    el.dataset.navHoverBound = '1';
    const texts = el.querySelectorAll('[data-hover="text"]');
    if (texts.length < 2) return;
    const s1 = new SplitText(texts[0], { type: 'words,chars', tag: 'span', smartWrap: true, wordsClass: 'split-word', charsClass: 'split-char', mask: 'words' });
    const s2 = new SplitText(texts[1], { type: 'words,chars', tag: 'span', smartWrap: true, wordsClass: 'split-word', charsClass: 'split-char', mask: 'words' });
    gsap.set(s2.chars, { yPercent: 100, opacity: 0 });
    const trig = el.closest('[data-hover-nav-item-trigger]') || el;
    trig.addEventListener('mouseenter', () => {
      gsap.fromTo(s1.chars, { opacity: 1, yPercent: 0 }, { opacity: 0, yPercent: -100, duration: DUR_M, ease: 'Ease', stagger: posStagger(2 * STAGGER), overwrite: true, force3D: true });
      gsap.fromTo(s2.chars, { yPercent: 100, opacity: 0 }, { opacity: 1, yPercent: 0, duration: DUR_M, ease: 'Ease', stagger: posStagger(2 * STAGGER), overwrite: true, force3D: true });
    });
    trig.addEventListener('mouseleave', () => {
      gsap.to(s1.chars, { opacity: 1, yPercent: 0, duration: DUR_M, ease: 'Ease', stagger: posStagger(2 * STAGGER), overwrite: true, force3D: true });
      gsap.to(s2.chars, { opacity: 0, yPercent: 100, duration: DUR_M, ease: 'Ease', stagger: posStagger(2 * STAGGER), overwrite: true, force3D: true });
    });
  });
}

export function initLinkHover(root = document) {
  if (isReducedMotion()) return;
  root.querySelectorAll('[data-hover-link]').forEach((el) => {
    if (el.dataset.linkHoverBound) return;
    el.dataset.linkHoverBound = '1';
    const texts = el.querySelectorAll('[data-hover="text"]');
    if (texts.length < 2) return;
    const s1 = new SplitText(texts[0], { type: 'lines,words,chars', tag: 'span', linesClass: 'split-line', wordsClass: 'split-word', charsClass: 'split-char', smartWrap: true });
    const s2 = new SplitText(texts[1], { type: 'words,chars', tag: 'span', wordsClass: 'split-word', charsClass: 'split-char', smartWrap: true });
    const lines = s1.lines.map((ln) => {
      const sp = document.createElement('span');
      sp.className = 'link_line';
      ln.appendChild(sp);
      return sp;
    });
    gsap.set(lines, { scaleX: 1, transformOrigin: 'right center' });
    gsap.set(s2.chars, { opacity: 0, x: '-0.4em', yPercent: 25, rotateY: 90 });
    const trig = el.closest('[data-hover-link-trigger]') || el;
    trig.addEventListener('mouseenter', () => {
      gsap.fromTo(s1.chars, { opacity: 1, x: '0em', yPercent: 0, rotateY: 0 }, { opacity: 0, x: '0.4em', yPercent: -25, rotateY: -90, duration: DUR_M, ease: 'Out', stagger: STAGGER / 4, overwrite: true, force3D: true });
      gsap.fromTo(s2.chars, { opacity: 0, x: '-0.4em', yPercent: 25, rotateY: 90 }, { opacity: 1, x: '0em', yPercent: 0, rotateY: 0, duration: DUR_M, ease: 'Out', delay: 0.2, stagger: STAGGER / 4, overwrite: true, force3D: true });
      gsap.fromTo(lines, { scaleX: 1, transformOrigin: 'right center' }, { scaleX: 0, duration: DUR_M, ease: 'Out', stagger: STAGGER, overwrite: true });
    });
    trig.addEventListener('mouseleave', () => {
      gsap.to(s1.chars, { opacity: 1, x: '0em', yPercent: 0, rotateY: 0, duration: DUR_M, ease: 'Out', delay: 0.2, stagger: STAGGER / 4, overwrite: true, force3D: true });
      gsap.to(s2.chars, { opacity: 0, x: '-0.4em', yPercent: 25, rotateY: 90, duration: DUR_M, ease: 'Out', stagger: STAGGER / 4, overwrite: true, force3D: true });
      gsap.to(lines, { scaleX: 1, transformOrigin: 'left center', duration: DUR_M, ease: 'Out', stagger: STAGGER, overwrite: true });
    });
  });
}

export function initAllHovers(root = document) {
  initMagneticEffect(root);
  initBtnCircleHover(root);
  initNavItemHover(root);
  initLinkHover(root);
}
