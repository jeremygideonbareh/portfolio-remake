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
  const safety = setTimeout(finish,850);
  if (skip || !el) return finish();
  el.querySelector('button').addEventListener('click',finish);
  sequence = gsap.timeline({paused:true,onComplete:finish})
    .from('[data-preloader] .stamp-orbit',{rotation:-180,scale:.45,opacity:.8,duration:.34,ease:'power3.out'})
    .from('[data-preloader] .edition-stamp b',{yPercent:40,opacity:0,stagger:.04,duration:.24,ease:'power3.out'},.03)
    .from('[data-preloader] .stamp-name',{letterSpacing:'.38em',opacity:0,duration:.26},.06)
    .from('[data-preloader] .edition-stamp i',{scale:0,duration:.2,ease:'back.out(2)'},.14)
    .to('[data-preloader] .edition-stamp, [data-preloader] .stamp-name',{opacity:0,y:-10,duration:.16},.26)
    .call(reveal,[],.28)
    .to(el,{clipPath:'inset(0 0 100% 0)',duration:.24,ease:'power3.inOut'},.28);
  requestAnimationFrame(()=>{if(!complete)sequence.play()});
}
