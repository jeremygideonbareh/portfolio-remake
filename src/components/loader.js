import { gsap, lockScroll, unlockScroll, scrollToTop } from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { MARK_SVG } from './mark.js';

export function shouldSkipLoader() {
  return isReducedMotion() || Boolean(location.hash);
}

// A blue title sheet opens out from the center. The type lands behind
// the portrait, using its measured position rather than a viewport guess.
export function runPreloader({onReadyToMountHero, onRevealRestOfHero, skip}) {
  const el = document.querySelector('[data-preloader]');
  if (!el || skip) {
    el?.remove();
    document.body.classList.remove('is-loading');
    onReadyToMountHero();
    onRevealRestOfHero(true);
    return;
  }
  let repeat = false;
  try {
    repeat = sessionStorage.hasVisited === 'true';
    sessionStorage.hasVisited = 'true';
  } catch {}
  el.querySelector('.preloader_mark').innerHTML = MARK_SVG;
  lockScroll();
  onReadyToMountHero();
  scrollToTop();
  const target = document.querySelector('[data-glide-target]');
  const name = el.querySelector('.preloader_name');
  const percent = el.querySelector('.preloader_pct');
  const track = el.querySelector('.intro-track i');
  const screen = el.querySelector('.preloader_screen');
  const meter = {value:0};
  let done = false;
  const tl = gsap.timeline({paused:true});
  const finish = () => {
    if (done) return;
    done = true;
    tl.kill();
    clearTimeout(timeout);
    el.remove();
    if (target) target.style.removeProperty('opacity');
    document.body.classList.remove('is-loading');
    unlockScroll();
    document.dispatchEvent(new Event('cover-ready'));
    onRevealRestOfHero(false);
  };
  const timeout = setTimeout(finish, 3000);
  el.querySelector('[data-preloader-skip]').addEventListener('click',finish,{once:true});
  if (target) target.style.opacity = 0;
  const duration = repeat || !target ? .3 : .8;
  tl.to(meter,{value:100,duration,ease:'power2.inOut',onUpdate:()=>{
    percent.textContent = String(Math.round(meter.value)).padStart(2,'0');
    track.style.transform = 'scaleX('+meter.value/100+')';
  }})
  .to('.preloader_top,.preloader_bottom,.preloader_script,.intro-track',{opacity:0,duration:.16},'>-.12')
  .to(screen,{clipPath:'inset(0 0 100% 0)',duration:.65,ease:'power3.inOut'},'<')
  .to(name,target ? {
    x:()=>target.getBoundingClientRect().left+target.offsetWidth/2-name.getBoundingClientRect().left-name.offsetWidth/2,
    y:()=>target.getBoundingClientRect().top+target.offsetHeight/2-name.getBoundingClientRect().top-name.offsetHeight/2,
    scale:()=>parseFloat(getComputedStyle(target.querySelector('h1')).fontSize)/parseFloat(getComputedStyle(name).fontSize),
    color:'#101112',duration:.67,ease:'power3.inOut'
  } : {opacity:0,duration:.26},'<')
  .call(finish);
  // Start on a fresh animation frame after the initial layout and trigger measurements.
  requestAnimationFrame(() => { if (!done) tl.play(0); });
}
