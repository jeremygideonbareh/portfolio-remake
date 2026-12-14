/* ---------------------------------------------------------------------------
 * Core Motion Engine: GSAP + CustomEase + SplitText + ScrollTrigger + Lenis
 * Exact ERA curves, durations, 6 reveal & hide primitives, and parallax.
 * --------------------------------------------------------------------------- */
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { CustomEase } from 'gsap/CustomEase';
import { Flip } from 'gsap/Flip';
import Lenis from 'lenis';
import { isReducedMotion } from './preferences.js';

gsap.registerPlugin(ScrollTrigger, SplitText, CustomEase, Flip);

export const BREAKPOINT = 992;
export const DUR_S = 0.4;
export const DUR_M = 0.8;
export const DUR_L = 1.2;
export const STAGGER = 0.1;
export const DELAY_REVEAL = 0.3;

/* A thumb flick passes most of a screen in under a second, so on phones reveals start at once,
   run a little shorter, and long headings never take longer than short ones to write out. */
const onPhone = () => window.innerWidth < BREAKPOINT;
const revealDelay = (d) => d ?? (onPhone() ? 0 : DELAY_REVEAL);
const revealDur = () => (onPhone() ? 0.85 : DUR_L);
const letterStep = (step, count) => (onPhone() ? Math.min(step * 0.6, 0.5 / Math.max(1, count)) : Math.min(step, .72 / Math.max(1, count)));

CustomEase.create('InOut', '0.75,0,0.25,1');
CustomEase.create('Out', '0.25,1,0.5,1');
CustomEase.create('In', '0.5,0,0.75,0');
CustomEase.create('Ease', '0.25,0.1,0.25,1');
CustomEase.create('Write', '0.333,0,0.667,1');
CustomEase.create('diveIn', '0.6,0,0,1');
CustomEase.create('horScroll', '0.25,0,0.75,1');
CustomEase.create(
  'loaderEase',
  'M0,0,C0,0,0.13,0.34,0.238,0.442,0.305,0.506,0.322,0.514,0.396,0.54,0.478,0.568,0.468,0.56,0.522,0.584,0.572,0.606,0.61,0.719,0.714,0.826,0.798,0.912,1,1,1,1'
);

export { gsap, ScrollTrigger, SplitText, Flip };

let lenis = null;
let localLenisInstances = [];

export function getLenis() {
  return lenis;
}

export function initLenis() {
  if (lenis) return lenis;
  if (isReducedMotion()) return null;
  lenis = new Lenis({
    wrapper: window,
    duration: .76,
    smoothWheel: true,
    touchMultiplier: 1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    infinite: false,
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(1000 * time));
  gsap.ticker.lagSmoothing(0);
  if (import.meta.env.DEV) window.__lenis = lenis;
  return lenis;
}

export function initLocalLenis(root = document) {
  if (isReducedMotion()) return;
  root.querySelectorAll('[data-lenis-scroll]').forEach((el) => {
    const inst = new Lenis({
      wrapper: el,
      duration: 0.6,
      smoothWheel: true,
      touchMultiplier: 2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      infinite: false,
    });
    const fn = (time) => inst.raf(1000 * time);
    gsap.ticker.add(fn);
    inst._ticker = fn;
    localLenisInstances.push(inst);
  });
}

export function destroyLocalLenis() {
  localLenisInstances.forEach((inst) => {
    if (inst._ticker) gsap.ticker.remove(inst._ticker);
    inst.destroy();
  });
  localLenisInstances = [];
}

export function lockScroll() {
  const sb = window.innerWidth - document.documentElement.clientWidth;
  document.documentElement.style.setProperty('--scrollbar-width', `${sb}px`);
  document.body.style.paddingRight = 'var(--scrollbar-width)';
  document.documentElement.style.overflow = 'hidden';
  lenis?.stop();
}

export function unlockScroll() {
  document.documentElement.style.removeProperty('--scrollbar-width');
  document.body.style.paddingRight = '';
  document.documentElement.style.overflow = '';
  lenis?.start();
}

export function scrollToTop() {
  window.scrollTo(0, 0);
  document.body.scrollTop = 0;
  document.documentElement.scrollTop = 0;
  lenis?.scrollTo(0, { immediate: true });
}

/* Preserve real accessible text on every split element without ARIA-prohibited attrs */
function ensureAccessibleLabel(el) {
  const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
  if (!txt) return;
  if (/^H[1-6]$/.test(el.tagName) || el.matches('a,button') || el.hasAttribute('role')) {
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', txt);
  } else if (!el.querySelector(':scope > .sr-only')) {
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = txt;
    el.prepend(sr);
  }
}

/* 1. Script Accents (a): swing in from x:10rem, rotateX:90deg, 1.2s, 0.1s stagger */
export function animateTextA(target, mode, delayOverride) {
  const els = gsap.utils.toArray(target);
  if (!els.length) return;
  if (isReducedMotion()) {
    gsap.set(els, { opacity: mode === 'hide' ? 0 : 1, clearProps: 'transform' });
    return;
  }
  els.forEach((el, idx) => {
    if (!el.textContent.trim()) return;
    ensureAccessibleLabel(el);
    if (!el._split) {
      el._split = new SplitText(el, { type: 'chars', tag: 'span', aria: 'none', charsClass: 'split-char', smartWrap: true });
      el._split.chars.forEach((c) => c.setAttribute('aria-hidden', 'true'));
    }
    const offset = idx * STAGGER;
    if (mode === 'reveal') {
      gsap.fromTo(
        el._split.chars,
        { opacity: 0, rotateX: 90, x: '10rem', transformOrigin: 'center bottom' },
        { opacity: 1, rotateX: 0, x: '0rem', duration: revealDur(), delay: revealDelay(delayOverride) + offset, stagger: letterStep(STAGGER, el._split.chars.length), ease: 'Out', overwrite: true }
      );
    } else if (mode === 'hide') {
      gsap.to(el._split.chars, {
        opacity: 0, rotateX: -90, x: '-10rem', transformOrigin: 'center top',
        duration: DUR_S, delay: delayOverride ?? 0, stagger: 0.5 * STAGGER, ease: 'In', overwrite: true,
      });
    } else if (mode === 'initial') {
      gsap.set(el._split.chars, { opacity: 0, rotateX: 90, x: '10rem', transformOrigin: 'center bottom' });
    }
  });
}

/* 2. Headings (h): chars fade in, rise 50%, turn from rotateY(90deg), 1.2s, 0.05s stagger */
export function animateTextH(target, mode, delayOverride) {
  const els = gsap.utils.toArray(target);
  if (!els.length) return;
  if (isReducedMotion()) {
    gsap.set(els, { opacity: mode === 'hide' ? 0 : 1, clearProps: 'transform' });
    return;
  }
  els.forEach((el, idx) => {
    if (!el.textContent.trim()) return;
    ensureAccessibleLabel(el);
    if (!el._split) {
      el._split = new SplitText(el, { type: 'words,chars', tag: 'span', aria: 'none', wordsClass: 'split-word', charsClass: 'split-char', smartWrap: true });
      el._split.words.forEach((w) => w.setAttribute('aria-hidden', 'true'));
    }
    const offset = idx * STAGGER;
    if (mode === 'reveal') {
      gsap.fromTo(
        el._split.chars,
        { opacity: 0, yPercent: 50, rotateY: 90 },
        { opacity: 1, yPercent: 0, rotateY: 0, duration: revealDur(), delay: revealDelay(delayOverride) + offset, stagger: letterStep(0.5 * STAGGER, el._split.chars.length), ease: 'Out', overwrite: true }
      );
    } else if (mode === 'hide') {
      gsap.to(el._split.chars, {
        opacity: 0, yPercent: -50, rotateY: -90,
        duration: DUR_S, delay: delayOverride ?? 0, stagger: 0.25 * STAGGER, ease: 'In', overwrite: true,
      });
    } else if (mode === 'initial') {
      gsap.set(el._split.chars, { opacity: 0, yPercent: 50, rotateY: 90 });
    }
  });
}

/* 3. Paragraphs (p): masked lines slide up from 110%, 1.2s, 0.1s stagger */
export function animateTextP(target, mode, delayOverride) {
  const els = gsap.utils.toArray(target);
  if (!els.length) return;
  if (isReducedMotion()) {
    gsap.set(els, { opacity: mode === 'hide' ? 0 : 1, clearProps: 'transform' });
    return;
  }
  els.forEach((el, idx) => {
    if (!el.textContent.trim()) return;
    ensureAccessibleLabel(el);
    if (!el._split) {
      el._split = new SplitText(el, { type: 'lines,words', tag: 'span', aria: 'none', linesClass: 'split-line', wordsClass: 'split-word', mask: 'lines' });
      el._split.lines.forEach((l) => l.setAttribute('aria-hidden', 'true'));
    }
    const offset = idx * STAGGER;
    if (mode === 'reveal') {
      gsap.fromTo(
        el._split.lines,
        { yPercent: 110 },
        {
          yPercent: 0, duration: revealDur(), delay: revealDelay(delayOverride) + offset, stagger: onPhone() ? 0.06 : STAGGER, ease: 'Out', overwrite: true,
          // back to plain text, so it re-wraps when the screen turns or resizes
          onComplete: () => { el._split?.revert(); el._split = null; },
        }
      );
    } else if (mode === 'hide') {
      gsap.to(el._split.lines, {
        yPercent: -110, duration: DUR_S, delay: delayOverride ?? 0, stagger: 0.5 * STAGGER, ease: 'In', overwrite: true,
      });
    } else if (mode === 'initial') {
      gsap.set(el._split.lines, { yPercent: 110 });
    }
  });
}

/* 4. Blocks & Buttons (ctn): fade and rise 3.333rem (11.54rem phone), 1.2s */
export function animateCtn(target, mode, delayOverride) {
  const els = gsap.utils.toArray(target);
  if (!els.length) return;
  if (isReducedMotion()) {
    gsap.set(els, { opacity: mode === 'hide' ? 0 : 1, y: 0 });
    return;
  }
  const dist = window.innerWidth >= BREAKPOINT ? '3.333rem' : '11.54rem';
  if (mode === 'reveal') {
    gsap.fromTo(els, { opacity: 0, y: dist }, { opacity: 1, y: '0rem', duration: revealDur(), delay: revealDelay(delayOverride), stagger: STAGGER, ease: 'Out', overwrite: true });
  } else if (mode === 'hide') {
    gsap.to(els, { opacity: 0, y: '0rem', duration: DUR_S, delay: delayOverride ?? 0, stagger: 0.5 * STAGGER, ease: 'In', overwrite: true });
  } else if (mode === 'initial') {
    gsap.set(els, { opacity: 0, y: dist });
  }
}

/* 5. Vertical Lines (line): clip downwards, 1.2s */
export function animateLine(target, mode, delayOverride) {
  const els = gsap.utils.toArray(target);
  if (!els.length) return;
  if (isReducedMotion()) {
    gsap.set(els, { clipPath: 'inset(0% 0% 0% 0%)' });
    return;
  }
  if (mode === 'reveal') {
    gsap.fromTo(els, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: revealDur(), delay: revealDelay(delayOverride), stagger: STAGGER, ease: 'Out', overwrite: true });
  } else if (mode === 'hide') {
    gsap.to(els, { clipPath: 'inset(100% 0% 0% 0%)', duration: DUR_S, delay: delayOverride ?? 0, stagger: 0.5 * STAGGER, ease: 'In', overwrite: true });
  } else if (mode === 'initial') {
    gsap.set(els, { clipPath: 'inset(0% 0% 100% 0%)' });
  }
}

/* 6. Images (slide): slanted clip wipe from right + 1.5x scale & 25% offset, 1.2s, InOut */
export function animateSlide(target, mode, delayOverride) {
  const els = gsap.utils.toArray(target);
  if (!els.length) return;
  const children = els.map((e) => e.firstElementChild).filter(Boolean);
  if (isReducedMotion()) {
    gsap.set(els, { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)' });
    gsap.set(children, { scale: 1, xPercent: 0 });
    return;
  }
  if (mode === 'reveal') {
    gsap.fromTo(els, { clipPath: 'polygon(100% 0%, 100% 0%, 101% 100%, 125% 100%)' }, { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', duration: revealDur(), delay: revealDelay(delayOverride), ease: onPhone() ? 'Out' : 'InOut', overwrite: true });
    gsap.fromTo(children, { scale: 1.5, xPercent: 25 }, { scale: 1, xPercent: 0, duration: revealDur() + (onPhone() ? 0.25 : 0), delay: revealDelay(delayOverride), ease: onPhone() ? 'Out' : 'InOut', overwrite: true });
  } else if (mode === 'hide') {
    gsap.fromTo(els, { clipPath: 'polygon(0% 0%, 100% 0%, 125% 100%, 0% 100%)' }, { clipPath: 'polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)', duration: DUR_L, delay: delayOverride ?? 0, ease: 'InOut', overwrite: true });
    gsap.to(children, { scale: 1.5, xPercent: -25, duration: DUR_L, delay: delayOverride ?? 0, ease: 'InOut', overwrite: true });
  } else if (mode === 'initial') {
    gsap.set(els, { clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set(children, { scale: 1.5, xPercent: 25 });
  }
}

export function animateVisibleElements(root = document, mode = 'hide') {
  const map = { a: animateTextA, h: animateTextH, p: animateTextP, ctn: animateCtn, line: animateLine, slide: animateSlide };
  Object.keys(map).forEach((key) => {
    const items = root.querySelectorAll(`[data-scroll-reveal="${key}"], [data-part="${key}"]`);
    items.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) map[key](el, mode, 0);
    });
  });
}

export function initScrollElementsReveal(root = document) {
  if (isReducedMotion()) return;
  const fns = { a: animateTextA, h: animateTextH, p: animateTextP, ctn: animateCtn, line: animateLine, slide: animateSlide };
  Object.entries(fns).forEach(([kind, fn]) => {
    const nodes = root.querySelectorAll(`[data-scroll-reveal="${kind}"]`);
    if (!nodes.length) return;
    // Lines can only be measured once the real font is in, or they break in odd places
    if (kind === 'p' && document.fonts && document.fonts.status !== 'loaded') {
      gsap.set(nodes, { autoAlpha: 0 });
      document.fonts.ready.then(() => { if (nodes[0].isConnected) { gsap.set(nodes, { clearProps: 'opacity' }); reveal(kind, fn, nodes); } });
      return;
    }
    reveal(kind, fn, nodes);
  });

  function reveal(kind, fn, nodes) {
    const groups = new Map();
    nodes.forEach((el) => {
      // Blocks stack on phones, so each piece waits until it is on screen itself
      const trig = onPhone() ? el : el.closest('[data-scroll-reveal="w"]') || el;
      if (!groups.has(trig)) groups.set(trig, []);
      groups.get(trig).push(el);
    });
    groups.forEach((items, trig) => {
      gsap.set(items, { visibility: 'visible' });
      fn(items, 'initial');
      const isFirstHor = trig.hasAttribute('data-hor-first');
      const horHost = isFirstHor || onPhone() ? null : trig.closest('[data-scroll-horizontal]');
      ScrollTrigger.create({
        trigger: trig,
        containerAnimation: horHost?._horizontalTween,
        start: onPhone() ? 'top 97%' : horHost ? 'left bottom' : isFirstHor ? 'top 96%' : 'top 88%',
        onEnter: () => fn(items, 'reveal', isFirstHor ? 0.05 : undefined),
        onLeaveBack: () => fn(items, 'initial'),
      });
    });
  }
}

export function initAllParallax(root = document) {
  if (isReducedMotion()) return;
  const mobile = () => window.innerWidth < BREAKPOINT;
  const skip = (wrap) => {
    const m = mobile();
    return (m && wrap.dataset.mob === 'off') || (!m && wrap.dataset.desk === 'off');
  };

  gsap.utils.toArray('[data-parallax="img"]', root).forEach((el) => {
    const w = el.closest('[data-parallax="w"]');
    if (!w || skip(w)) return;
    gsap.fromTo(el, { yPercent: -15, translateZ: 10 }, { yPercent: 15, translateZ: 10, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', scrub: 0.5 } });
  });
  gsap.utils.toArray('[data-parallax="img-out"]', root).forEach((el) => {
    const w = el.closest('[data-parallax="w"]');
    if (!w || skip(w)) return;
    gsap.fromTo(el, { yPercent: 0, translateZ: 10 }, { yPercent: 20, translateZ: 10, ease: 'none', scrollTrigger: { trigger: w, start: 'bottom bottom', end: 'bottom top', scrub: 0.5 } });
  });
  gsap.utils.toArray('[data-parallax="img-in"]', root).forEach((el) => {
    const w = el.closest('[data-parallax="w"]');
    if (!w || skip(w)) return;
    gsap.fromTo(el, { yPercent: -20, translateZ: 10 }, { yPercent: 0, translateZ: 10, ease: 'none', scrollTrigger: { trigger: w, start: 'top bottom', end: 'bottom bottom', scrub: true } });
  });
  gsap.utils.toArray('[data-parallax="ctn-down"]', root).forEach((el) => {
    if (skip(el)) return;
    gsap.fromTo(el, { yPercent: -10 }, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: el, start: 'top 125%', end: 'bottom -25%', scrub: 0.5 } });
  });
  gsap.utils.toArray('[data-parallax="ctn-up"]', root).forEach((el) => {
    if (skip(el)) return;
    gsap.fromTo(el, { yPercent: 10 }, { yPercent: -10, ease: 'none', scrollTrigger: { trigger: el, start: 'top 125%', end: 'bottom -25%', scrub: 0.5 } });
  });
}

export function fitAllText(root = document) {
  // Measured with a fallback font, the size comes out wrong. Measure again once the real one is in.
  if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => fitAllText(root));
  root.querySelectorAll('[data-fit-text]').forEach((el) => {
    el.style.whiteSpace = 'nowrap';
    el.style.fontSize = '';
    el.style.width = 'max-content';
    const pw = el.parentElement?.clientWidth || window.innerWidth;
    const w = el.offsetWidth || 1;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    el.style.width = '';
    el.style.fontSize = `${fs * (pw / w)}px`;
  });
}
