import { WORK, assetUrl, routeHref, shotUrl, stripUrl } from '../pages/helpers.js';
import { gsap, ScrollTrigger, getLenis } from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { icon } from './solar.js';
import '../styles/highlights.css';

const art = name => assetUrl('images/picks/'+name+'.webp');
const photo = name => `<img loading="lazy" draggable="false" alt="" src="${art(name)}">`;
const features=[
  ['pariat-decors','Pariat','Decors','Event design showcase',
    'I built the gallery around the way a wedding unfolds, from the first glimpse of the venue to the smallest detail.',
    `<span class="prints">${photo('lamsuk-dawanmi-wedding')}${photo('engagement-rings')}${photo('pratik-shalini-engagement')}</span>`],
  ['the-chicken-wagon','Chicken','Wagon','Food truck concept',
    'An independent storefront concept inspired by a Shillong food truck. Pick your chicken, add the sides and watch the order come together.',
    `<span class="takeaway"><i></i>${photo('bucket')}</span>`],
  ['novark-ink-tide','Novark','Ink & Tide','My studio',
    'I turned our studio site into a coastal journey. Each stop shows a different way a local business can sell online.',
    '<span class="tide-sun"></span>'],
  ['cuppy-cakes-bakery','Cuppy','Cakes','Bakery concept',
    'An independent bakery concept: I rendered a cake in Blender, then tied all 96 frames to the scroll so you can assemble it layer by layer.',
    '<canvas width="564" height="586"></canvas>']
].map(([id,title,subtitle,type,description,artwork])=>({
  work:WORK.find(w=>w.shot===id),title,subtitle,type,description,artwork
}));

export function renderHighlights(){
  return `<section class="highlights" id="highlights" aria-label="Selected work">
    <div class="exhibit" data-scene="0">
      <div class="exhibit-bar">
        <h1><i></i>Selected work <span> / 01—04</span></h1>
        <a href="${routeHref('#selected')}" data-link>All ${WORK.length} projects ${icon('arrow-down')}</a>
      </div>
      ${features.map(({work,title,subtitle,type,description,artwork},i)=>`
        <article class="scene scene-${i}" ${i?'inert hidden':''} aria-label="${work.title}">
          <div class="scene-bg" aria-hidden="true"></div>
          <div class="scene-text">
            <div class="scene-type">0${i+1} &nbsp; / &nbsp; ${type}</div>
            <h3 class="display"><span>${title}</span> <em>${subtitle}</em></h3>
            <p>${description}</p>
            <a href="${routeHref('work/'+work.repo+'/')}" data-link>View project ${icon('arrow-right-up')}</a>
          </div>
          <button class="scene-art" aria-pressed="false" aria-label="Preview ${work.title} website">
            <span class="scene-object" aria-hidden="true">${artwork}</span>
            <span class="proof" aria-hidden="true">
              <img loading="lazy" draggable="false" src="${shotUrl(work)}" alt="${work.title} desktop website preview by Jeremy Bareh">
              <span><img loading="lazy" draggable="false" data-mobile="${stripUrl(work,'phone')}" alt="${work.title} mobile website preview"></span>
            </span>
            <span class="flip-label"><span>See design</span>${icon('arrow-right')}</span>
          </button>
        </article>`).join('')}
      <div class="scene-list" role="group" aria-label="Choose featured project">
        ${features.map(({work,title},i)=>`<button aria-label="${work.title}" aria-pressed="${i===0}"><i></i><span>0${i+1}</span> ${title}</button>`).join('')}
      </div>
    </div>
  </section>`;
}

// Each source sheet contains every eighth frame of the original Blender render.
function cakePlayer(canvas){
  const sheets=[], ctx=canvas.getContext('2d');
  let last=-1, target=0;
  function draw(progress){
    target=Math.round(95*Math.max(0,Math.min(1,progress)));
    const index=sheets[target%8]?.naturalWidth?target:Math.floor(target/8)*8;
    const sheet=sheets[index%8];
    if(!sheet?.naturalWidth || index===last)return;
    const frame=Math.floor(index/8);
    ctx.clearRect(0,0,564,586);
    ctx.drawImage(sheet,frame%4*564,Math.floor(frame/4)*586,564,586,0,0,564,586);
    last=index;
  }
  return {draw, load(){
    if(sheets.length)return;
    for(let i=0;i<8;i++){
      const img=new Image();
      img.onload=()=>draw(target/95);
      img.src=art('hi-'+i);
      sheets.push(img);
    }
  }, destroy(){sheets.forEach(img=>img.onload=null)}};
}

export function mountHighlights(root){
  const controller=new AbortController();
  const on=(element,type,listen)=>element.addEventListener(type,listen,{signal:controller.signal});
  const section=root.querySelector('.highlights');
  const stage=section.querySelector('.exhibit');
  const scenes=[...stage.querySelectorAll('.scene')];
  const tabs=[...stage.querySelectorAll('.scene-list button')];
  const cake=cakePlayer(stage.querySelector('canvas'));
  const motion=!isReducedMotion();
  let active=0, transition, scroll, swipe;
  function show(i){
    if(i===active)return;
    const old=scenes[active], next=scenes[i], direction=i>active?1:-1;
    transition?.progress(1).kill();
    old.inert=true;
    next.inert=false;
    next.hidden=false;
    stage.dataset.scene=i;
    tabs[active].setAttribute('aria-pressed','false');
    tabs[i].setAttribute('aria-pressed','true');
    active=i;
    if(!motion){old.hidden=true;return}
    next.style.zIndex=2;
    transition=gsap.timeline({onComplete:()=>{
      old.hidden=true;
      next.style.removeProperty('z-index');
      next.style.removeProperty('clip-path');
    }})
      .fromTo(next,{clipPath:'circle(0% at 72% 48%)'},{clipPath:'circle(130% at 72% 48%)',duration:.74,ease:'power3.inOut'})
      .fromTo(next.querySelectorAll('.scene-type,h3 span,h3 em,p,a'),{yPercent:direction*60,opacity:0},
        {yPercent:0,opacity:1,duration:.54,stagger:.044,ease:'power3.out'},.19)
      .fromTo(next.querySelector('.scene-art'),{scale:.58,rotation:direction*10},{scale:1,rotation:0,duration:.85,ease:'back.out(1.35)'},.08);
  }
  function update(progress){
    const position=progress*features.length;
    const i=Math.min(scenes.length-1,Math.floor(position));
    show(i);
    const t=position-i;
    stage.style.setProperty('--chapter',t);
    if(i>=2) cake.load();
    if(i===3) cake.draw(motion?t:1);
  }
  function jump(i){
    if(!motion){update((i+.42)/scenes.length);return}
    const y=scroll.start+(scroll.end-scroll.start)*(i+.42)/scenes.length;
    // Land on the intended scene without flashing the projects in between.
    const lenis=getLenis();
    if(lenis)lenis.scrollTo(y,{immediate:true,force:true});
    else window.scrollTo({top:y,behavior:'instant'});
    update((i+.42)/scenes.length);
  }
  const ctx=gsap.context(()=>{
    if(!motion)return;
    scroll=ScrollTrigger.create({trigger:section,start:'top top',end:'bottom bottom',onUpdate:s=>update(s.progress),onRefresh:s=>update(s.progress)});
    update(scroll.progress);
    gsap.from('.prints img',{yPercent:65,rotation:24,stagger:.13,ease:'power2.out',
      scrollTrigger:{trigger:section,start:'top bottom',end:'top top',scrub:true}});
    gsap.from('.scene-0 .scene-bg',{scale:1.32,scrollTrigger:{trigger:section,start:'top bottom',end:'top top',scrub:true}});
    const x=gsap.quickTo(stage,'--lean-x',{duration:.6,ease:'power3.out'});
    const y=gsap.quickTo(stage,'--lean-y',{duration:.6,ease:'power3.out'});
    on(stage,'pointermove',e=>{
      if(e.pointerType!=='mouse')return;
      const rect=stage.getBoundingClientRect();
      const u=(e.clientX-rect.left)/rect.width;
      x(u*2-1);y((e.clientY-rect.top)/rect.height*2-1);
      if(active===3 && u>.43)cake.draw((u-.45)*2);
    });
    on(stage,'pointerleave',()=>{x(0);y(0)});
  },section);
  tabs.forEach((tab,i)=>on(tab,'click',()=>jump(i)));
  for(const scene of scenes){
    const button=scene.querySelector('.scene-art');
    const mobile=button.querySelector('[data-mobile]');
    on(button,'click',()=>{
      const open=button.getAttribute('aria-pressed')!=='true';
      if(open && !mobile.hasAttribute('src'))mobile.src=mobile.dataset.mobile;
      button.setAttribute('aria-pressed',String(open));
      button.querySelector('.flip-label span').textContent=open?'Back to art':'See design';
    });
  }
  on(stage,'keydown',e=>{
    if(e.key!=='ArrowLeft' && e.key!=='ArrowRight')return;
    e.preventDefault();
    const next=gsap.utils.wrap(0,scenes.length,active+(e.key==='ArrowRight'?1:-1));
    jump(next);
    tabs[next].focus({preventScroll:true});
  });
  on(stage,'touchstart',e=>{
    swipe=e.touches.length===1 ? e.touches[0] : null;
  });
  on(stage,'touchcancel',()=>{swipe=null});
  on(stage,'touchend',e=>{
    if(!swipe)return;
    const dx=e.changedTouches[0].clientX-swipe.clientX;
    const dy=e.changedTouches[0].clientY-swipe.clientY;
    swipe=null;
    if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(dy)*1.4)
      jump(gsap.utils.wrap(0,scenes.length,active+(dx<0?1:-1)));
  });
  return ()=>{controller.abort();transition?.kill();ctx.revert();cake.destroy()};
}
