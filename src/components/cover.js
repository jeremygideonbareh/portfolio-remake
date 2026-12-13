import { gsap } from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { assetUrl, routeHref, shotUrl, WORK } from '../pages/helpers.js';

const selection = ['ri-and-last','the-ark-music-shillong','beenabakehouse','ssajin-studio','meghalaya-mun']
  .map(repo => WORK.find(item => item.repo === repo));
const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><path d="M2 12h19m-8-8 8 8-8 8"/></svg>';
const star = `<svg viewBox="-26 -26 52 52" aria-hidden="true" class="spark">${Array.from({length:6},(_,i)=>`<path transform="rotate(${i*30})" d="M0 -25V25" stroke="currentColor" stroke-width="5.6"/>`).join('')}</svg>`;

export function renderCover() {
  return `<section class="cover" data-bg="light" aria-label="Introduction">
    <div class="cover-sky" aria-hidden="true"></div>
    <div class="cover-heading" data-glide-target>
      <h1 class="cover-name hero-s_title_h1" aria-label="Jeremy Bareh"><span>Jeremy</span> <span>Bareh</span></h1>
    </div>
    <div class="cover-photo"><div class="photo-track"><img src="${assetUrl('images/jeremy-bareh.webp')}" alt="Jeremy Bareh, founder of Novark" fetchpriority="high" draggable="false"></div></div>
    <div class="cover-bio">
      ${star}
      <p>Creative developer<br>&amp; founder of <a href="https://jeremygideonbareh.github.io/novark-site/" target="_blank" rel="noopener">Novark${arrow}</a></p>
      <a class="work-link" href="${routeHref('work/')}" data-link>View all work ${arrow}</a>
    </div>
    <div class="feature" role="region" aria-label="Selected work" aria-roledescription="carousel">
      <div class="deck">${selection.map((w,i)=>`<a class="sheet" href="${routeHref('work/'+w.repo+'/')}" data-link draggable="false" aria-label="Open ${w.title}" ${i?'inert':''}><img draggable="false" src="${shotUrl(w)}" alt=""><span>${arrow}</span></a>`).join('')}</div>
      <div class="deck-nav"><button aria-label="Previous project">${arrow}</button><span>Selected work</span><button aria-label="Next project">${arrow}</button></div>
      <span class="sr-only" aria-live="polite" data-selection></span>
    </div>
    <div class="place">
      <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true"><circle cx="14" cy="14" r="12"/><ellipse cx="14" cy="14" rx="5.5" ry="12"/><path d="M2 14h24M4 7.5q10 4 20 0M4 20.5q10-4 20 0"/></svg>
      <span>Shillong, India</span><time></time>
    </div>
    <a class="explore" href="${routeHref('#studio')}" data-link>Scroll to explore ${arrow}</a>
  </section>`;
}

export function mountCover(root) {
  const cover = root.querySelector('.cover');
  const reduced = isReducedMotion();
  const $ = s => cover.querySelector(s);
  const cards = [...cover.querySelectorAll('.sheet')];
  const deck = $('.deck');
  const format = new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Kolkata', hour:'2-digit', minute:'2-digit', hour12:true});
  const clock = () => $('time').textContent = format.format(new Date());
  clock();
  const timer = setInterval(clock, 10000);
  const controller = new AbortController();
  const on = (el, name, fn) => el.addEventListener(name,fn,{signal:controller.signal});
  let active = 0, moving = false, startX, swiped = false;
  const order = (i) => (i-active+cards.length)%cards.length;
  function arrange(instant=false) {
    cards.forEach((el,i)=>{
      const j=order(i);
      el.inert = j!==0;
      el.style.zIndex = cards.length-j;
      gsap.to(el, { xPercent:[0,4,-3,0,0][j], yPercent:[0,-6,-10,0,0][j],
        rotation:[0,7,-7,0,0][j], scale: j===0 ? 1 : .98, autoAlpha:j<3?1:0,
        duration:instant||reduced?0:.47,ease:'power3.out',overwrite:true });
    });
    $('[data-selection]').textContent=selection[active].title;
  }
  function step(dir) {
    if(moving) return;
    const old=cards[active], refocus=old===document.activeElement;
    const swap=()=>{
      active=(active+dir+cards.length)%cards.length;
      arrange();
      if(refocus) cards[active].focus({preventScroll:true});
      moving=false;
    };
    if(reduced) return swap();
    moving=true;
    gsap.to(old,{xPercent:-dir*65,rotation:-dir*19,autoAlpha:0,duration:.25,ease:'power2.in',onComplete:swap,overwrite:true});
  }
  arrange(true);
  on($('.deck-nav button:first-child'),'click',()=>step(-1));
  on($('.deck-nav button:last-child'),'click',()=>step(1));
  on($('.feature'),'keydown',e=>{
    if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
  });
  on(deck,'pointerdown',e=>{startX=e.clientX;swiped=false;e.target.setPointerCapture(e.pointerId)});
  on(deck,'pointercancel',()=>{startX=null});
  on(deck,'pointerup',e=>{
    if(startX!=null && Math.abs(e.clientX-startX)>26){swiped=true;step(e.clientX<startX?1:-1)}
    startX=null;
  });
  on(deck,'click',e=>{if(swiped && e.detail){e.preventDefault();e.stopPropagation();swiped=false}});
  const html=document.documentElement;
  const atTop=()=>{
    html.classList.toggle('at-cover',scrollY<cover.clientHeight*.81);
    cover.classList.toggle('sleep',scrollY>cover.clientHeight);
  };
  on(window,'scroll',atTop);
  on(window,'resize',atTop);
  atTop();
  const ctx=gsap.context(()=>{
    if(reduced) return;
    const appear=()=>{
      gsap.from($('.photo-track img'),{yPercent:16,scale:1.06,ease:'power4.out',duration:1.1});
      gsap.from(cover.querySelectorAll('.cover-bio > *, .deck-nav'),{y:23,opacity:0,stagger:.055,duration:.7,ease:'power3.out',clearProps:'opacity,transform'});
      gsap.from(deck,{rotation:11,scale:.82,duration:.9,ease:'back.out(1.5)'});
    };
    if(document.body.classList.contains('is-loading')) {
      on(document,'cover-ready',appear);
    } else appear();
    const move=gsap.quickTo($('.photo-track'),'x',{duration:.9,ease:'power3.out'});
    const tilt=gsap.quickTo(deck,'rotation',{duration:.7,ease:'power3.out'});
    on(cover,'pointermove',e=>{
      if(e.pointerType!=='mouse')return;
      const x=e.clientX/innerWidth-.5;
      move(x*24);tilt(x*6);
    });
    on(cover,'pointerleave',()=>{move(0);tilt(0)});
    const tl=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{
      trigger:cover,start:'top top',end:'bottom top',scrub:true
    }});
    tl.to('.cover-name span:first-child',{xPercent:-44,yPercent:35,duration:1},0)
      .to('.cover-name span:last-child',{xPercent:44,yPercent:35,duration:1},0)
      .to('.cover-photo',{yPercent:26,scale:1.18,duration:1},0)
      .to('.feature',{rotation:14,yPercent:-85,duration:1},0)
      .to('.cover-bio',{yPercent:-60,duration:1},0)
      .to('.cover-sky',{yPercent:20,duration:1},0)
      .to('.feature, .cover-bio',{autoAlpha:0,duration:.16},.12)
      .to('.place,.explore',{autoAlpha:0,duration:.19},.35);
    gsap.fromTo(root.querySelector('.hero-w'),{clipPath:'inset(0 13% 0 13% round 1vw 1vw 0 0)'},{clipPath:'inset(0 0% 0 0% round 0vw 0vw 0 0)',ease:'none',scrollTrigger:{trigger:cover,start:'top top',end:'bottom top',scrub:true}});
  },cover);
  return ()=>{
    controller.abort();
    clearInterval(timer);
    ctx.revert();
    html.classList.remove('at-cover');
    gsap.killTweensOf([...cards,deck,...cover.querySelectorAll('*')]);
  };
}
