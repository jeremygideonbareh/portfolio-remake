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
    .from('[data-preloader] .stamp-orbit',{rotation:-295,scale:.37,opacity:.78,duration:.89,ease:'power3.out'})
    .from('[data-preloader] .edition-stamp b',{yPercent:55,opacity:0,stagger:.075,duration:.48,ease:'power3.out'},.1)
    .from('[data-preloader] .stamp-name',{letterSpacing:'.55em',opacity:0,duration:.52},.17)
    .from('[data-preloader] .edition-stamp i',{scale:0,duration:.35,ease:'back.out(2)'},.46)
    .to('[data-preloader] .stamp-orbit',{scale:5,opacity:0,duration:.49,ease:'power2.in'},.79)
    .to('[data-preloader] .edition-stamp, [data-preloader] .stamp-name',{opacity:0,y:-14,duration:.27},.95)
    .call(reveal,[],1.08)
    .to(el,{clipPath:'inset(0 0 100% 0)',duration:.47,ease:'power3.inOut'},.99);
  requestAnimationFrame(()=>{if(!complete)sequence.play()});
}
