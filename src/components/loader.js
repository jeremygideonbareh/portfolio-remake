/* ---------------------------------------------------------------------------
 * Preloader: an arched window draws itself on a navy screen as the page loads,
 * the view rises inside it, and the visitor moves through the window while the
 * name glides into its place in the hero. Petals drift across all of it.
 * --------------------------------------------------------------------------- */
import { gsap, BREAKPOINT, DUR_L, lockScroll, unlockScroll, scrollToTop } from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { MARK_SVG } from './mark.js';

const fontPx = (n) => parseFloat(getComputedStyle(n).fontSize);

export function shouldSkipLoader(routePath) {
  if (isReducedMotion()) return true;
  if (location.hash && /cfg=/.test(location.hash)) return true;
  const clean = routePath.replace(/^\/+|\/+$/g, '');
  if (clean && clean !== '') return true; // direct link to /work, /work/<slug>, /contact
  return false;
}

export async function runPreloader({ onReadyToMountHero, onRevealRestOfHero, skip = false }) {
  const el = document.querySelector('[data-preloader]');
  if (!el) return;

  if (skip) {
    el.remove();
    document.body.classList.remove('is-loading');
    onReadyToMountHero?.();
    onRevealRestOfHero?.(true);
    return;
  }

  const markSlot = el.querySelector('.preloader_mark');
  if (markSlot) markSlot.innerHTML = MARK_SVG;

  let visited = false;
  try {
    visited = sessionStorage.getItem('hasVisited') === 'true';
    sessionStorage.setItem('hasVisited', 'true');
  } catch {}

  const desktop = window.innerWidth >= BREAKPOINT;
  const archMid = desktop ? 50 : 78; // vw
  const archTop = desktop ? 14 : 17; // vh
  const archMidW = `${archMid}vw`;
  const archMidY = `${archTop}vh`;
  const heroStartScale = desktop ? 0.75 : 1.15;

  const introScroll = setTimeout(scrollToTop, 60);
  lockScroll();

  // Mount Home right behind the navy screen so hero targets can be measured
  onReadyToMountHero?.();
  const heroBg = document.querySelector('[data-hero-day-layer]');
  const heroImage = heroBg?.querySelector('img');
  const heroTarget = document.querySelector('[data-glide-target]');
  const heroTitleH = heroTarget?.querySelector('.hero-s_title_h1');
  const heroTitleScript = heroTarget?.querySelector('.hero-s_logo_a');

  if (heroBg) gsap.set(heroBg, { scale: heroStartScale, transformOrigin: 'center top' });
  // Hide hero title & secondary hero items initially until glide finishes
  if (heroTarget) gsap.set(heroTarget, { opacity: 0 });
  document.querySelectorAll('.hero-s [data-hero-late]').forEach((n) => gsap.set(n, { opacity: 0 }));

  // Failsafe: never trap anyone on loader past 5s total
  let finished = false;
  let introTimeline;
  let progressTween;
  const finishCleanly = () => {
    if (finished) return;
    finished = true;
    clearTimeout(introScroll);
    clearTimeout(failsafe);
    introTimeline?.kill();
    progressTween?.kill();
    if (heroTarget) gsap.set(heroTarget, { opacity: 1, clearProps: 'opacity' });
    document.querySelectorAll('.hero-s [data-hero-late]').forEach((n) => gsap.set(n, { opacity: 1, clearProps: 'opacity' }));
    if (heroBg) {
      gsap.killTweensOf(heroBg);
      gsap.set(heroBg, { clearProps: 'transform,transformOrigin' });
    }
    unlockScroll();
    document.body.classList.remove('is-loading');
    el.style.display = 'none';
    el.remove();
    onRevealRestOfHero?.(false);
  };
  el.querySelector('[data-preloader-skip]')?.addEventListener('click', finishCleanly, { once: true });
  const failsafe = setTimeout(finishCleanly, 5000);

  if (visited) {
    // Repeat visit in same session: ERA's shorter version
    const ctn = el.querySelector('.preloader_ctn');
    const bgA = el.querySelector('.preloader_bg_a');
    if (ctn) ctn.style.display = 'none';
    el.querySelector('.preloader_arch').style.display = 'none';
    if (heroTarget) gsap.set(heroTarget, { opacity: 1 });
    document.querySelectorAll('.hero-s [data-hero-late]').forEach((n) => gsap.set(n, { opacity: 1 }));

    const tl = introTimeline = gsap.timeline({ onComplete: finishCleanly });
    tl.fromTo(bgA, { opacity: 0 }, { opacity: 1, duration: DUR_L, ease: 'Out' })
      .fromTo(el, { '--arch-w': archMidW, '--arch-y': '104vh' }, { '--arch-y': archMidY, duration: 0.7, ease: 'InOut' }, '<')
      .to(el, { '--arch-w': '125vw', '--arch-y': '-100vh', duration: 1.3, ease: 'diveIn' }, '<90%')
      .add(() => {
        if (heroBg) gsap.fromTo(heroBg, { scale: heroStartScale }, { scale: 1, duration: 0.9, ease: 'InOut' });
        onRevealRestOfHero?.(false);
      }, '<');
    return;
  }

  // First visit. The name and captions fade in with CSS, so they are there before this script is.
  const bgA = el.querySelector('.preloader_bg_a');
  const pctEl = el.querySelector('.preloader_pct');
  const archEl = el.querySelector('.preloader_arch');
  const archLines = [...el.querySelectorAll('[data-arch-line]')];
  const drawArch = () => {
    // the same shape as the opening in the navy screen, each half drawn from the sill up to the crown
    const W = window.innerWidth, H = window.innerHeight;
    const half = (gap, side) => {
      const r = (W * archMid) / 200 + gap, cx = W / 2, top = (H * archTop) / 100 - gap;
      return `M${cx + side * r} ${H + 4}V${top + r}A${r} ${r} 0 0 ${side < 0 ? 1 : 0} ${cx} ${top}`;
    };
    [[0, -1], [0, 1], [12, -1], [12, 1]].forEach(([gap, side], i) => archLines[i].setAttribute('d', half(gap, side)));
  };
  drawArch();
  const sourceWrap = el.querySelector('[data-glide-source]');
  const sourceName = el.querySelector('.preloader_name');
  const sourceScript = el.querySelector('.preloader_script');

  // Real asset readiness (fonts + hero image) clamped between 0.7s and 1.4s
  const waitFonts = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1400))]) : Promise.resolve();
  const waitHeroImg = heroImage && !heroImage.complete
    ? Promise.race([new Promise((r) => { heroImage.addEventListener('load', r, { once: true }); heroImage.addEventListener('error', r, { once: true }); }), new Promise((r) => setTimeout(r, 1400))])
    : Promise.resolve();

  const tStart = performance.now();
  gsap.set(el, { '--arch-w': archMidW, '--arch-y': '104vh' });
  gsap.fromTo(bgA, { opacity: 0 }, { opacity: 1, duration: DUR_L, ease: 'Out', delay: 0.2 });

  // The window draws itself with the real load, at least 0.7s and at most 1.4s
  const load = { p: 0 };
  const show = () => {
    archLines.forEach((l, i) => { l.style.strokeDashoffset = String(1 - Math.max(0, Math.min(1, i < 2 ? load.p : load.p * 1.25 - 0.25))); });
    if (pctEl) pctEl.textContent = String(Math.round(load.p * 100));
  };
  progressTween = gsap.to(load, { p: 0.92, duration: 1.4, ease: 'loaderEase', onUpdate: show });

  await Promise.all([waitFonts, waitHeroImg]);
  const elapsed = (performance.now() - tStart) / 1000;
  const remainingMin = Math.max(0, 0.7 - elapsed);
  if (remainingMin > 0) await new Promise((r) => setTimeout(r, remainingMin * 1000));
  if (finished) return;

  progressTween.kill();
  await new Promise((resolve) => { gsap.to(load, { p: 1, duration: 0.3, ease: 'Out', onUpdate: show, onComplete: resolve }); });
  if (finished) return;

  // The view rises inside the window, then we move through it while the same letters glide to the hero
  const tl = introTimeline = gsap.timeline({ onComplete: finishCleanly });

  tl.to(el, { '--arch-y': archMidY, duration: 0.85, ease: 'InOut' })
    .add(() => {
      // Fade loader chrome (progress, captions, mark) out gently as dive starts
      gsap.to([el.querySelector('.preloader_top'), el.querySelector('.preloader_bottom')], { opacity: 0, duration: 0.3, ease: 'In' });
      gsap.to(archEl, { scale: 1.35, opacity: 0, transformOrigin: '50% 60%', duration: 0.7, ease: 'In' });
    }, '<72%')
    .to(el, { '--arch-w': '125vw', '--arch-y': '-100vh', duration: 1.4, ease: 'diveIn' }, '<90%')
    .add(() => {
      if (heroBg) gsap.fromTo(heroBg, { scale: heroStartScale }, { scale: 1, duration: 0.9, ease: 'InOut' });

      // Measure loader name vs hero target and glide the SAME letters seamlessly
      if (sourceName && heroTitleH && sourceWrap) {
        const sr = sourceName.getBoundingClientRect();
        const tr = heroTitleH.getBoundingClientRect();
        const dx = (tr.left + tr.width / 2) - (sr.left + sr.width / 2);
        const dy = (tr.top + tr.height / 2) - (sr.top + sr.height / 2);
        const sc = fontPx(heroTitleH) / fontPx(sourceName);

        gsap.to(sourceName, {
          x: dx,
          y: dy,
          scale: sc,
          transformOrigin: 'center center',
          duration: 0.9,
          ease: 'InOut',
        });
      }
      if (sourceScript && heroTitleScript) {
        const sr = sourceScript.getBoundingClientRect();
        const tr = heroTitleScript.getBoundingClientRect();
        const dx = (tr.left + tr.width / 2) - (sr.left + sr.width / 2);
        const dy = (tr.top + tr.height / 2) - (sr.top + sr.height / 2);
        const sc = fontPx(heroTitleScript) / fontPx(sourceScript);

        gsap.to(sourceScript, {
          x: dx,
          y: dy,
          scale: sc,
          transformOrigin: 'center center',
          duration: 0.9,
          ease: 'InOut',
        });
      }
    }, '<')
    .add(() => {
      // Seamless handoff at exact settled position (zero jump/flicker)
      if (heroTarget) gsap.set(heroTarget, { opacity: 1 });
      if (sourceWrap) gsap.set(sourceWrap, { opacity: 0 });
      document.querySelectorAll('.hero-s [data-hero-late]').forEach((n) => {
        gsap.fromTo(n, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, ease: 'Out', clearProps: 'transform,opacity' });
      });
      onRevealRestOfHero?.(false);
    }, '<0.9');
}
