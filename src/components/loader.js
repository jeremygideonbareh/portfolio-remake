import { gsap, scrollToTop } from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';

export const shouldSkipLoader = () => isReducedMotion();

export function runPreloader({ onReadyToMountHero, onRevealRestOfHero, skip }) {
  const el = document.querySelector('[data-preloader]');
  if (!location.hash) scrollToTop();
  if (skip) document.body.classList.remove('is-loading');
  onReadyToMountHero();
  let complete = false;
  let sequence;
  let revealed = false;
  function reveal() {
    if (!revealed) document.dispatchEvent(new Event("cover-ready"));
    revealed = true;
  }
  const finish = () => {
    if (complete) return;
    complete = true;
    sequence?.kill();
    clearTimeout(safety);
    el?.remove();
    document.body.classList.remove('is-loading');
    reveal();
    onRevealRestOfHero(skip);
  };
  const safety = setTimeout(finish,2200);
  if (skip || !el) return finish();
  el.querySelector('button').addEventListener('click',finish);
  sequence = gsap.timeline({paused:true,onComplete:finish})
    .from('[data-preloader] .edition-stamp i',{scale:.55, duration:.36, ease:'back.out(1.8)'})
    .from('[data-preloader] .edition-stamp b',{yPercent:60, stagger:.06, duration:.32, ease:'power3.out'},.04)
    .to('[data-preloader] .edition-stamp',{y:-10,scale:.88,duration:.27},.44)
    .call(reveal,[],.51)
    .to(el,{clipPath:'inset(0 0 100% 0)',duration:.42,ease:'power3.inOut'},.42);
  requestAnimationFrame(()=>{if(!complete)sequence.play()});
}
