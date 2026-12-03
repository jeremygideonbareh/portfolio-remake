/* ---------------------------------------------------------------------------
 * Preloader Choreography: Plum screen -> real-load uneven progress (0.7s..1.4s)
 * -> 0.8s arch rise -> 1.4s diveIn + seamless shared-element glide of
 * JEREMY BAREH + websites directly into the Hero title (zero flicker/jump).
 * --------------------------------------------------------------------------- */
import {
  gsap, BREAKPOINT, DUR_S, DUR_L,
  lockScroll, unlockScroll, scrollToTop,
  animateTextA, animateTextH, animateTextP, animateCtn, animateLine,
} from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { MARK_SVG } from './mark.js';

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
  const archStartW = desktop ? '24vw' : '40vw';
  const archMidW = desktop ? '36vw' : '50vw';
  const heroStartScale = desktop ? 0.75 : 1.15;

  setTimeout(scrollToTop, 60);
  lockScroll();

  // Mount Home right behind the plum screen so hero targets can be measured
  onReadyToMountHero?.();
  const heroBg = document.querySelector('.hero-w_bg_master_img');
  const heroTarget = document.querySelector('[data-glide-target]');
  const heroTitleH = heroTarget?.querySelector('.hero-s_title_h1');
  const heroTitleScript = heroTarget?.querySelector('.hero-s_logo_a');

  if (heroBg) gsap.set(heroBg, { scale: heroStartScale, transformOrigin: 'center top' });
  // Hide hero title & secondary hero items initially until glide finishes
  if (heroTarget) gsap.set(heroTarget, { opacity: 0 });
  document.querySelectorAll('.hero-s [data-hero-late]').forEach((n) => gsap.set(n, { opacity: 0 }));

  // Failsafe: never trap anyone on loader past 5s total
  let finished = false;
  const finishCleanly = () => {
    if (finished) return;
    finished = true;
    if (heroTarget) gsap.set(heroTarget, { opacity: 1, clearProps: 'opacity' });
    document.querySelectorAll('.hero-s [data-hero-late]').forEach((n) => gsap.set(n, { opacity: 1, clearProps: 'opacity' }));
    if (heroBg) gsap.set(heroBg, { scale: 1 });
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
    const bgDecor = el.querySelector('.preloader_bg_decor');
    if (ctn) ctn.style.display = 'none';
    if (heroTarget) gsap.set(heroTarget, { opacity: 1 });
    document.querySelectorAll('.hero-s [data-hero-late]').forEach((n) => gsap.set(n, { opacity: 1 }));

    const tl = gsap.timeline({ onComplete: () => { clearTimeout(failsafe); finishCleanly(); } });
    tl.set(el, { '--arch-w': archStartW, '--arch-y': '104vh' })
      .fromTo(bgA, { opacity: 0 }, { opacity: 0.05, duration: DUR_L, ease: 'Out' })
      .fromTo(bgDecor, { opacity: 0 }, { opacity: 1, duration: DUR_L, ease: 'Out' }, '<')
      .fromTo(el, { '--arch-w': archStartW, '--arch-y': '104vh' }, { '--arch-w': archMidW, '--arch-y': '15vh', duration: 0.7, ease: 'InOut' }, '<')
      .to(el, { '--arch-w': '125vw', '--arch-y': '-100vh', duration: 1.3, ease: 'diveIn' }, '<90%')
      .add(() => {
        if (heroBg) gsap.fromTo(heroBg, { scale: heroStartScale }, { scale: 1, duration: 0.9, ease: 'InOut' });
        onRevealRestOfHero?.(false);
      }, '<');
    return;
  }

  // First visit: reveal loader mark, JEREMY BAREH, websites, Design & Build
  const partA = el.querySelectorAll('[data-part="a"]');
  const partH = el.querySelectorAll('[data-part="h"]');
  const partP = el.querySelectorAll('[data-part="p"]');
  const partCtn = el.querySelectorAll('[data-part="ctn"]');
  const partLine = el.querySelectorAll('[data-part="line"]');
  const bgA = el.querySelector('.preloader_bg_a');
  const bgDecor = el.querySelector('.preloader_bg_decor');
  const track = el.querySelector('.preloader_progress_track');
  const pctEl = el.querySelector('.preloader_pct');
  const sourceWrap = el.querySelector('[data-glide-source]');
  const sourceName = el.querySelector('.preloader_name');
  const sourceScript = el.querySelector('.preloader_script');

  // Real asset readiness (fonts + hero image) clamped between 0.7s and 1.4s
  const waitFonts = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1400))]) : Promise.resolve();
  const waitHeroImg = heroBg && !heroBg.complete
    ? Promise.race([new Promise((r) => { heroBg.addEventListener('load', r, { once: true }); heroBg.addEventListener('error', r, { once: true }); }), new Promise((r) => setTimeout(r, 1400))])
    : Promise.resolve();

  const tStart = performance.now();
  gsap.set(el, { '--arch-w': archStartW, '--arch-y': '104vh' });
  animateTextA(partA, 'reveal', 0.1);
  animateTextH(partH, 'reveal', 0.1);
  animateTextP(partP, 'reveal', 0.1);
  animateCtn(partCtn, 'reveal', DUR_S);
  animateLine(partLine, 'reveal', 0.1);
  gsap.fromTo(bgA, { opacity: 0 }, { opacity: 0.05, duration: DUR_L, ease: 'Out', delay: 0.3 });
  gsap.fromTo(bgDecor, { opacity: 0 }, { opacity: 1, duration: DUR_L, ease: 'Out', delay: 0.3 });

  // Progress bar tracks real load with ERA's uneven loaderEase, guaranteed >= 0.7s and <= 1.4s
  const progObj = { p: 0 };
  const progressTw = gsap.fromTo(
    track,
    { yPercent: -100 },
    {
      yPercent: -8,
      duration: 1.4,
      ease: 'loaderEase',
      onUpdate: () => {
        progObj.p = Math.round((1 + gsap.getProperty(track, 'yPercent') / 100) * 100);
        if (pctEl) pctEl.textContent = String(Math.min(92, Math.max(0, progObj.p))).padStart(3, '0');
      },
    }
  );

  await Promise.all([waitFonts, waitHeroImg]);
  const elapsed = (performance.now() - tStart) / 1000;
  const remainingMin = Math.max(0, 0.7 - elapsed);
  if (remainingMin > 0) await new Promise((r) => setTimeout(r, remainingMin * 1000));

  progressTw.kill();
  await new Promise((resolve) => {
    gsap.to(track, {
      yPercent: 0,
      duration: 0.2,
      ease: 'Out',
      onUpdate: () => {
        const val = Math.round((1 + gsap.getProperty(track, 'yPercent') / 100) * 100);
        if (pctEl) pctEl.textContent = String(Math.min(100, Math.max(0, val))).padStart(3, '0');
      },
      onComplete: resolve,
    });
  });

  // Arch rises over 0.8s, then diveIn over 1.4s while the SAME name & script glide to hero target
  const tl = gsap.timeline({
    onComplete: () => {
      clearTimeout(failsafe);
      finishCleanly();
    },
  });

  tl.fromTo(el, { '--arch-w': archStartW, '--arch-y': '104vh' }, { '--arch-w': archMidW, '--arch-y': '15vh', duration: 0.8, ease: 'InOut' })
    .add(() => {
      // Fade loader chrome (progress, captions, mark) out gently as dive starts
      gsap.to([el.querySelector('.preloader_top'), el.querySelector('.preloader_bottom')], { opacity: 0, duration: 0.3, ease: 'In' });
    }, '<75%')
    .to(el, { '--arch-w': '125vw', '--arch-y': '-100vh', duration: 1.4, ease: 'diveIn' }, '<90%')
    .add(() => {
      if (heroBg) gsap.fromTo(heroBg, { scale: heroStartScale }, { scale: 1, duration: 0.9, ease: 'InOut' });

      // Measure loader name vs hero target and glide the SAME letters seamlessly
      if (sourceName && heroTitleH && sourceWrap) {
        const sr = sourceName.getBoundingClientRect();
        const tr = heroTitleH.getBoundingClientRect();
        const dx = (tr.left + tr.width / 2) - (sr.left + sr.width / 2);
        const dy = (tr.top + tr.height / 2) - (sr.top + sr.height / 2);
        const sc = tr.width && sr.width ? tr.width / sr.width : 1;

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
        const sc = tr.width && sr.width ? tr.width / sr.width : 1;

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
