import { gsap } from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { assetUrl, routeHref } from '../pages/helpers.js';
import { rays } from './orbit.js';
import { icon } from './solar.js';

export function renderCover() {
  const letters = word => [...word].map(char=>'<strong>'+char+'</strong>').join('');
  return `<section class="ridge" data-bg="light" aria-label="Introduction">
    <img class="hills" src="${assetUrl('images/edition/hills.webp')}" srcset="${assetUrl('images/edition/hills-m.webp')} 840w, ${assetUrl('images/edition/hills.webp')} 1672w" sizes="100vw" width="1672" height="941" alt="" fetchpriority="high" decoding="async">
    <div class="disc-track"><div class="sun-shift"><div class="disc"><div class="sun-rays" aria-hidden="true">${rays()}</div></div></div></div>
    <div class="identity">
      <h1 aria-label="Jeremy Bareh" class="display">
        <span aria-hidden="true"><b>${letters("Jeremy")}</b></span>
        <span aria-hidden="true"><b>${letters("Bareh")}<i>.</i></b></span>
      </h1>
      <p>Web developer &amp; designer<br>founder of <a href="https://jeremygideonbareh.github.io/novark-site/" target="_blank" rel="noopener">Novark${icon('arrow-right-up')}</a></p>
    </div>
    <div class="subject"><div><img src="${assetUrl('images/jeremy-bareh.webp')}" srcset="${assetUrl('images/jeremy-bareh-m.webp')} 640w, ${assetUrl('images/jeremy-bareh.webp')} 1145w" sizes="(max-width: 991px) 92vw, 57vw" width="1145" height="1374" fetchpriority="high" decoding="async" draggable="false" alt="Jeremy Bareh — Web developer and founder of Novark in Shillong, India"></div></div>
    <div class="ridge-foot">
      <a class="discover" href="${routeHref('#selected')}" data-link><span class="round">${icon('arrow-down')}</span> Explore the work</a>
      <button type="button" data-light aria-pressed="false" aria-label="Night mode"><span data-light-name>Night mode</span><span class="round">${icon('moon')}</span></button>
    </div>
  </section>`;
}

export function mountCover(root) {
  const ridge = root.querySelector('.ridge');
  const html = document.documentElement;
  const button = ridge.querySelector('[data-light]');
  const events = new AbortController();
  const on = (elem, type, fn) => elem.addEventListener(type, fn, { signal: events.signal, passive: true });
  const motion = !isReducedMotion();
  function syncHeader() {
    html.classList.toggle('at-cover', scrollY < 38);
    ridge.classList.toggle('past', scrollY >= ridge.offsetHeight);
  }
  on(window, 'scroll', syncHeader);
  syncHeader();
  on(button, 'click', () => {
    const night = ridge.classList.toggle('night');
    html.classList.toggle('after-dark', night);
    button.setAttribute('aria-pressed', String(night));
    button.querySelector('[data-light-name]').textContent = night ? 'Day mode' : 'Night mode';
    button.querySelector('.round').innerHTML = icon(night ? 'sun-2' : 'moon');
    if (motion) gsap.fromTo('.disc', {scale:.42, yPercent:16}, {scale:1, yPercent:0, duration:.85, ease:'power3.out',overwrite:true});
  });

  const ctx = gsap.context(() => {
    if (!motion) return;
    gsap.set('.disc-track, .subject',{xPercent:-50,x:0});
    const intro = gsap.timeline({paused:true, defaults:{ease:'power4.out'}})
      .from('.identity strong, .identity i', {yPercent:110, rotation:5, stagger:.028, duration:.78})
      .from('.disc', {scale:.12, yPercent:50, duration:1.1}, 0)
      .from('.subject img', {scale:1.09, yPercent:14, duration:1.22}, .04)
      .from('.identity p, .ridge-foot > *', {y:14, opacity:0, stagger:.05, duration:.55}, .27);
    if (document.body.classList.contains('is-loading')) on(document,'cover-ready',()=>intro.play());
    else intro.play();
    const sunX = gsap.quickTo('.sun-shift','x',{duration:.78,ease:'power3.out'});
    const faceX = gsap.quickTo('.subject > div','x',{duration:1.05,ease:'power3.out'});
    const focus = gsap.quickTo('.sun-rays','rotation',{duration:1.05,ease:'power3.out'});
    on(ridge,'pointermove',e=>{
      if (e.pointerType === 'touch') return;
      const n = e.clientX / innerWidth - .5;
      sunX(n*62);
      focus(30*n);
      faceX(n*-24);
    });
    on(ridge,'pointerleave',()=>{sunX(0);faceX(0)});
    on(ridge,'pointerdown',e=>{
      if(e.target.closest('button,a'))return;
      const n=e.clientX / innerWidth - .5;
      sunX(n*74);
      faceX(n*-22);
    });
    on(ridge,'pointerup',()=>{sunX(0);faceX(0)});
    on(ridge,'pointercancel',()=>{sunX(0);faceX(0)});
    gsap.timeline({defaults:{ease:'none',duration:1},scrollTrigger:{trigger:ridge,start:'top top',end:'bottom top',scrub:true}})
      .to('.sun-rays .ray i',{yPercent:-37,stagger:.005,duration:.58},0)
      .to('.hills',{yPercent:22,scale:1.09},0)
      .to('.disc-track',{yPercent:45,rotation:38,scale:.74},0)
      .to('.identity h1 > span:first-child',{xPercent:-30},0)
      .to('.identity h1 > span:last-child',{xPercent:18},0)
      .to('.identity p',{yPercent:-80,opacity:0,duration:.42},0)
      .to('.subject',{yPercent:10,scale:1.105},0)
      .to('.ridge-foot',{opacity:0,duration:.28},0);
  },ridge);
  return () => {
    events.abort();
    ctx.revert();
    html.classList.remove('at-cover','after-dark');
  };
}
