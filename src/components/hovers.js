/* Interactive Hovers: Nav Item Roll, Link Flip */
import { gsap, SplitText, DUR_M, STAGGER } from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';

export function initNavItemHover(root = document) {
  if (isReducedMotion() || !window.matchMedia('(hover: hover)').matches) return;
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
    const labelText = (texts[0].textContent || '').replace(/\s+/g, ' ').trim();
    if (labelText && el.matches('a,button') && !el.hasAttribute('aria-label')) {
      el.setAttribute('aria-label', labelText);
    }
    const s1 = new SplitText(texts[0], { type: 'words,chars', tag: 'span', aria: 'none', smartWrap: true, wordsClass: 'split-word', charsClass: 'split-char', mask: 'words' });
    const s2 = new SplitText(texts[1], { type: 'words,chars', tag: 'span', aria: 'none', smartWrap: true, wordsClass: 'split-word', charsClass: 'split-char', mask: 'words' });
    texts[0].setAttribute('aria-hidden', 'true');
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
  if (isReducedMotion() || !window.matchMedia('(hover: hover)').matches) return;
  root.querySelectorAll('[data-hover-link]').forEach((el) => {
    if (el.dataset.linkHoverBound) return;
    el.dataset.linkHoverBound = '1';
    const texts = el.querySelectorAll('[data-hover="text"]');
    if (texts.length < 2) return;
    const labelText = (texts[0].textContent || '').replace(/\s+/g, ' ').trim();
    if (labelText && el.matches('a,button') && !el.hasAttribute('aria-label')) {
      el.setAttribute('aria-label', labelText);
    }
    const s1 = new SplitText(texts[0], { type: 'lines,words,chars', tag: 'span', aria: 'none', linesClass: 'split-line', wordsClass: 'split-word', charsClass: 'split-char', smartWrap: true });
    const s2 = new SplitText(texts[1], { type: 'words,chars', tag: 'span', aria: 'none', wordsClass: 'split-word', charsClass: 'split-char', smartWrap: true });
    texts[0].setAttribute('aria-hidden', 'true');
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
  initNavItemHover(root);
  initLinkHover(root);
}
