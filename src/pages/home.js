import { renderEarth, mountEarth } from '../components/earth.js';
import { bindFeedback } from '../components/audio.js';
import { renderCover, mountCover } from '../components/cover.js';
import { WORK, CATEGORIES, FAQS, routeHref, stripUrl, statusOf } from './helpers.js';
import { gsap, ScrollTrigger } from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { MARK_SVG } from '../components/mark.js';
import { icon } from '../components/solar.js';
import { renderFooterHtml, bindFooter } from '../components/footer.js';
import { initAllHovers } from '../components/hovers.js';
import { mountBuilderInvitation, renderBuilderInvitation } from '../components/builder-dialog.js';

import {films,renderOrbit,mountOrbit,coverUrl} from '../components/orbit.js';
const steps = [
  ['Call', 'We spend half an hour on the people you want to reach and the one thing they should be able to do on your site.'],
  ['Brief', 'I put the pages, features, timeline and price in writing. We agree on the scope before design starts.'],
  ['Design', 'I show you the first screen in motion. We try the type, imagery and interactions together on a phone.'],
  ['Build', 'I write the code and connect the parts your team needs, from a booking form to an editable product catalogue.'],
  ['Launch', 'We test the important paths, connect your domain and go live. I walk you through making updates yourself.']
];
const answers = FAQS;
const number = i => String(i+1).padStart(2,'0');
const filmLink = w => routeHref('work/'+w.repo+'/');
const round = (label,arrow,action) => `<button class="round" aria-label="${label}" data-${action}>${icon(arrow)}</button>`;

function showcase() {
  return `<section id="selected" data-bg="dark" class="cinema" aria-label="All projects">
    <div class="show-head">
      <h2 class="display">Work <em>in orbit</em></h2>
      <div class="work-choices">
        <a class="text-link highlights-link" href="${routeHref('selected-work/')}" data-link>Selected work ${icon('arrow-right-up')}</a>
        <a class="text-link work-link" href="${routeHref('work/')}" data-link>Project index (${WORK.length}) ${icon('arrow-right-up')}</a>
      </div>
    </div>
    <p class="archive-note"><strong>Portfolio note:</strong> Most websites here are independent design &amp; development concepts inspired by real businesses — not commissioned client websites or official endorsements. Select live launches and studio tools are clearly marked.</p>
    <div class="reel" aria-label="Project gallery" role="region">
      ${renderOrbit()}
      <div class="player">
        <div class="formats" role="group" aria-label="Preview size and wheel feedback">
          <button type="button" data-format="desktop" aria-pressed="true"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M12 17v4m-5 0h10"/></svg>Desktop</button>
          <button type="button" data-format="phone" aria-pressed="false"><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>Phone</button>
          <button type="button" data-clicks aria-label="Wheel sounds" title="Wheel sounds" aria-pressed="true"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path class="audible" d="M15 8q4 4 0 8m3-11q7 7 0 14"/><path class="silent" d="m16 9 6 6m-6 0 6-6"/></svg></button>
          <button type="button" data-haptics aria-label="Wheel haptics" title="Wheel haptics" aria-pressed="true" hidden><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="8" y="4" width="8" height="16" rx="2"/><path d="M5 6q-3 6 0 12M19 6q3 6 0 12M1 8v8m22-8v8"/></svg></button>
          <label class="haptic-trap" for="jb-haptic-pulse" aria-hidden="true"><input id="jb-haptic-pulse" type="checkbox" switch data-pulse tabindex="-1"></label>
        </div>
        <div class="gate">
          <a data-link draggable="false" class="screen" href="${filmLink(films[0])}" aria-label="View ${films[0].title}">
            ${films.map((w,i)=>`<img class="still" loading="lazy" decoding="async" width="1440" height="900" draggable="false" alt="${w.title} — ${w.kind} ${w.concept ? 'website concept' : 'web build'} by Jeremy Bareh" ${i?'hidden':'src="'+coverUrl(w)+'"'}>`).join('')}
            <img class="strip" alt="" draggable="false" hidden>
            <span class="view">${icon('arrow-right-up')}</span>
          </a>
        </div>
        <div class="transport">
          ${round('Play site preview','play','play')}
          <input type="range" min="0" max="1000" value="0" aria-label="Scrub through website" data-scrub>
          <output data-elapsed>00:00</output>
          ${round('Previous project','arrow-left','prev')}
          ${round('Next project','arrow-right','next')}
        </div>
        <div class="film-caption" aria-live="polite">
          <div><a data-link class="film-title" href="${filmLink(films[0])}">${films[0].title}${icon('arrow-right-up')}</a><p>${films[0].line}</p></div>
          <span data-count>${statusOf(films[0])} · ${films[0].year}</span>
        </div>
      </div>
    </div>
  </section>`;
}

export function renderHomeHtml() {
  return `<div class="page edition" data-page="home" style="--atlas-height:${Math.ceil(WORK.length/6)*100}%">
    ${renderCover()}
    ${showcase()}
    <section class="profile" id="studio" data-bg="light">
      <div class="kicker"><span>${MARK_SVG}</span> About me</div>
      <h2>I’m Jeremy Bareh, a web developer and founder of <a href="https://jeremygideonbareh.github.io/novark-site/" target="_blank" rel="noopener">Novark${icon('arrow-right-up')}</a>. I design and build custom websites, online stores and web apps from <em>Shillong, India.</em></h2>
      <div class="practice">
        <div class="personal">
          <p>A local shop needs a fast way to sell online. A founder needs a site that turns visits into calls. Most projects in this archive are self-initiated concept sites modeled around real businesses to show how I design and engineer — alongside select live client builds for teams across India and worldwide.</p>
          <nav aria-label="Browse by industry">${CATEGORIES.map(([id,label])=>`<a href="${routeHref('work/?type='+id)}" data-link>${label}${icon('arrow-right-up')}</a>`).join('')}</nav>
        </div>
        <div class="notes" role="region" aria-label="My process">
          <div class="notes-top">How I work <span data-step-count>01 / 05</span></div>
          <div class="leaf" aria-live="polite">
            <h3 class="display">${steps[0][0]}</h3>
            <p>${steps[0][1]}</p>
          </div>
          <div class="notes-nav">
            <div class="ticks">${steps.map(([title],i)=>`<button aria-label="Step ${i+1}, ${title}" data-step="${i}" aria-pressed="${!i}"></button>`).join('')}</div>
            ${round('Previous step','arrow-left','back')}
            ${round('Next step','arrow-right','forward')}
          </div>
        </div>
      </div>
    </section>
    ${renderBuilderInvitation()}
    <section class="questions" data-bg="light">
      <h2 class="display">Before <em>we start</em></h2>
      <div>${answers.map(([q,a])=>`<details name="questions"><summary>${q}${icon('add-circle')}</summary><p>${a}</p></details>`).join('')}</div>
    </section>
    ${renderEarth()}
    ${renderFooterHtml()}
  </div>`;
}

export function mountHomePage(root) {
  const $ = s => root.querySelector(s);
  const all = s => Array.from(root.querySelectorAll(s));
  const motion = !isReducedMotion();
  const controller = new AbortController();
  const on = (el,name,fn) => el.addEventListener(name,fn,{signal:controller.signal});
  const disposeCover = mountCover(root);
  const disposeBuilder = mountBuilderInvitation(root);
  const disposeEarth=mountEarth(root,on);
  bindFooter(root);
  initAllHovers(root);
  const screen = $('.screen'), strip = $('.strip'), slider = $('[data-scrub]');
  const play = $('[data-play]'), stills = all('.still');
  const feedback=bindFeedback(root,on);
  let activeList = films;
  let active = 0, displayedMaster = 0, step = 0, running = false, progress = 0, last = 0, raf = 0, length = 0;
  const player=$('.player'), gate=$('.gate');
  let device='desktop', previewDelay;
  const currentFilm = () => activeList[active] || films[0];
  const orbit = mountOrbit(root,select,on,feedback,{
    onEditionChange(nextList){
      activeList = nextList;
      active = 0;
    },
    previewLead(film){
      if(!film) return;
      const masterIdx = films.indexOf(film);
      if(masterIdx < 0 || masterIdx === displayedMaster) return;
      showFilm(film, masterIdx, false, masterIdx < displayedMaster);
    }
  });
  const measure = () => {
    if (strip.complete && strip.naturalWidth) strip.style.opacity=1;
    length = Math.max(0, strip.offsetHeight-screen.clientHeight);
    strip.style.transform = 'translateY('+(-progress*length)+'px)';
  };
  function seek(value) {
    progress = Math.min(1,Math.max(value,0));
    strip.hidden = !progress && device==='desktop';
    const film = currentFilm();
    if(!strip.hidden && strip.style.opacity==='0' && strip.complete && strip.naturalWidth) measure();
    if(!strip.hidden && strip.getAttribute('src')!==stripUrl(film,device)){
      strip.style.opacity=0;
      strip.src=stripUrl(film,device);
      measure();
    }
    strip.style.transform = 'translateY('+(-progress*length)+'px)';
    slider.value = Math.round(progress*1000);
    slider.style.setProperty('--played',progress*100+'%');
    $('[data-elapsed]').textContent = '00:'+String(Math.floor(progress*14)).padStart(2,'0');
  }
  function stop() {
    cancelAnimationFrame(raf);
    running = false;
    play.innerHTML=icon('play');
    play.setAttribute('aria-label','Play site preview');
  }
  function advance(now) {
    seek(progress + Math.min(80,now-last)/14000);
    last = now;
    if (progress>=1) stop();
    else raf = requestAnimationFrame(advance);
  }
  on(play,'click',()=>{
    if(running) return stop();
    if(progress>=1) seek(0);
    running = true;
    play.innerHTML=icon('pause');
    play.setAttribute('aria-label','Pause site preview');
    last = performance.now();
    raf = requestAnimationFrame(advance);
  });
  on(strip,'load',measure);
  on(strip,'error',()=>{
    stop();
    strip.hidden=true;
    player.classList.add('capture-error');
  });
  function format(next) {
    clearTimeout(previewDelay);
    shutters?.kill();
    screen.querySelector('.shutters')?.remove();
    device=next;
    player.classList.remove('capture-error');
    player.classList.toggle('is-phone',device==='phone');
    for(const btn of all('[data-format]')) btn.setAttribute('aria-pressed',String(btn.dataset.format===device));
    gate.style.setProperty('--poster-image','url("'+coverUrl(currentFilm())+'")');
    seek(progress);
    measure();
    if(motion) gsap.fromTo(screen,{scale:.92,rotationY:12},{scale:1,rotationY:0,duration:.52,ease:'power3.out',overwrite:true});
    ScrollTrigger.refresh();
  }
  for(const button of all('[data-format]')) on(button,'click',()=>{
    format(button.dataset.format);
    try { localStorage.setItem('jb-device',device); } catch {}
  });
  on(window,'resize',measure);
  on(slider,'input',()=>{stop();seek(Number(slider.value)/1000)});
  on(document,'visibilitychange',()=>{if(document.hidden)stop()});
  const viewport = new IntersectionObserver(([entry])=>{if(!entry.isIntersecting && running)stop()});
  viewport.observe(screen);
  // Five shutters lift off the outgoing image, keeping the frame filled during a change.
  let shutters;
  function transitionFrame(from, to, backwards) {
    shutters?.kill();
    screen.querySelector('.shutters')?.remove();
    if (!motion || from===to || !stills[from].hasAttribute('src')) return;
    const frame=document.createElement('span');
    frame.className='shutters';
    frame.setAttribute('aria-hidden','true');
    for(let i=0;i<5;i++) {
      const band=document.createElement('span');
      const photo=stills[from].cloneNode(false);
      photo.hidden=false;
      photo.className='';
      photo.style.left=(-100*i)+'%';
      band.append(photo);
      frame.append(band);
    }
    screen.insertBefore(frame, $('.view'));
    shutters=gsap.timeline({onComplete:()=>frame.remove()})
      .to(frame.children, {yPercent:backwards?101:-101,stagger:{each:.038,from:backwards?'end':'start'},duration:.49,ease:'power3.inOut'})
      .fromTo(stills[to], {scale:1.09}, {scale:1,duration:.79,ease:'power3.out',overwrite:true},0);
  }
  function showFilm(film, masterIdx, live=false, backwards=false) {
    stop();
    clearTimeout(previewDelay);
    player.classList.remove('capture-error');
    const prevMaster = displayedMaster;
    displayedMaster = masterIdx;
    if(device==='phone'){
      if(live) strip.style.opacity=0;
      if(live) previewDelay=setTimeout(()=>seek(0),100);
      else {
        gate.style.setProperty('--poster-image','url("'+coverUrl(film)+'")');
        seek(0);
      }
    } else seek(0);
    if(!live && device==='desktop') transitionFrame(prevMaster,masterIdx,backwards);
    else {shutters?.kill();screen.querySelector('.shutters')?.remove()}
    stills.forEach((img,i)=>{img.hidden=i!==masterIdx});
    const idx=WORK.indexOf(film);
    screen.style.backgroundPosition=(idx%6*20)+'% '+(Math.floor(idx/6)*100/(Math.ceil(WORK.length/6)-1))+'%';
    if(!live && !stills[masterIdx].hasAttribute('src')) stills[masterIdx].src=coverUrl(film);
    stills[masterIdx].hidden=!stills[masterIdx].hasAttribute('src');
    const title=$('.film-title');
    title.innerHTML=film.title+icon('arrow-right-up');
    title.href=screen.href=filmLink(film);
    screen.setAttribute('aria-label','View '+film.title);
    $('.film-caption p').textContent=film.line;
    $('[data-count]').textContent=statusOf(film)+' · '+film.year;
    if(!live && history.state?.project !== film.repo) {
      history.replaceState({...history.state, project: film.repo}, '');
    }
    if(motion&&!live) {
      gsap.fromTo('.film-caption > div',{y:10,opacity:0},{y:0,opacity:1,duration:.42,overwrite:true});
    }
  }
  function select(next,live=false,quiet=false) {
    const previous=active;
    active=gsap.utils.wrap(0,activeList.length,next);
    if(!quiet && active!==previous)feedback(active,live);
    orbit.sync(active, live);
    const film=currentFilm();
    const masterIdx=films.indexOf(film);
    showFilm(film, masterIdx>=0?masterIdx:0, live, next<previous);
  }
  const restored = films.findIndex(w=>w.repo===history.state?.project);
  if (restored>0) select(restored,false,true);
  try { if(localStorage.getItem('jb-device')==='phone') format('phone'); } catch {}

  function swipe(el,cycle) {
    let start, changed=false;
    on(el,'pointerdown',e=>{start=[e.clientX,e.clientY];changed=false;el.setPointerCapture(e.pointerId)});
    on(el,'dragstart',e=>e.preventDefault());
    on(el,'pointercancel',()=>{start=null});
    on(el,'pointerup',e=>{
      if(!start)return;
      const dx=e.clientX-start[0],dy=e.clientY-start[1];
      if(Math.abs(dx)>36 && Math.abs(dx)>Math.abs(dy)*1.3){changed=true;cycle(dx<0?1:-1)}
      start=null;
    });
    on(el,'click',e=>{if(changed && e.detail){e.preventDefault();e.stopPropagation();changed=false}});
    on(el,'keydown',e=>{
      if(e.target.matches('input'))return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();cycle(e.key==='ArrowRight'?1:-1)}
    });
  }
  on($('[data-prev]'),'click',()=>select(active-1));
  on($('[data-next]'),'click',()=>select(active+1));
  swipe(screen,n=>select(active+n));
  const leaf=$('.leaf');
  function turn(n) {
    step=(n+steps.length)%steps.length;
    $('.leaf h3').textContent=steps[step][0];
    $('.leaf p').textContent=steps[step][1];
    $('[data-step-count]').textContent=number(step)+' / 05';
    all('[data-step]').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===step)));
    if(motion) gsap.fromTo(leaf.children,{opacity:0,y:20,rotation:1.6},{opacity:1,y:0,rotation:0,duration:.5,stagger:.06,ease:'power3.out',overwrite:true});
  }
  all('[data-step]').forEach((el,i)=>on(el,'click',()=>turn(i)));
  on($('[data-back]'),'click',()=>turn(step-1));
  on($('[data-forward]'),'click',()=>turn(step+1));
  swipe(leaf,n=>turn(step+n));
  all('details').forEach(el=>on(el,'toggle',()=>{
    if(el.open && motion) gsap.fromTo(el.querySelector('p'),{y:-8,opacity:0},{y:0,opacity:1,duration:.32,overwrite:true});
    ScrollTrigger.refresh();
  }));
  const ctx = gsap.context(()=>{
    if(!motion)return;
    function scrub(trigger, end='top 55%') {
      return {trigger,start:'top bottom',end,scrub:true};
    }
    // Lift each incoming edge from a shallow arch into a straight seam.
    for(const section of all('.cinema,.profile,.builder-invitation,.questions,.earth')){
      gsap.fromTo(section,{'--arch':'7svh'},{'--arch':'0svh',ease:'none',scrollTrigger:scrub(section,'top 52%')});
    }
    gsap.from('.show-head h2',{xPercent:-14,ease:'none',scrollTrigger:scrub('.cinema')});
    gsap.from('.gate',{clipPath:'inset(18% 12% 0% 12%)',ease:'none',scrollTrigger:scrub('.gate','top 66%')});
    gsap.from('.wheel',{rotation:-118,scale:.44,ease:'power2.out',scrollTrigger:scrub('.orbital','center 65%')});
    gsap.from('.dial .ray i',{yPercent:80,opacity:.1,stagger:.014,ease:'power3.out',scrollTrigger:scrub('.orbital','center 64%')});
    gsap.from('.profile h2',{opacity:.3,y:40,scrollTrigger:scrub('.profile h2','center 68%')});
    gsap.from('.kicker span',{rotation:-150,scrollTrigger:scrub('.profile','top 38%')});
    gsap.from('.builder-invitation_copy',{xPercent:-9,opacity:.25,scrollTrigger:scrub('#build-yours','top 55%')});
    gsap.from('.notes',{rotation:7,y:55,scrollTrigger:scrub('.practice','center 60%')});
    gsap.from('.personal nav a',{x:30,opacity:.25,stagger:.15,scrollTrigger:scrub('.personal nav','center 67%')});
    gsap.from('.builder-invitation_mark',{rotation:-110,scale:.55,scrollTrigger:scrub('#build-yours','bottom 30%')});
    gsap.from('.questions details',{opacity:.25,y:26,stagger:.16,scrollTrigger:scrub('.questions details','top 60%')});
    gsap.from('.closing h2',{yPercent:32,scale:.88,ease:'none',scrollTrigger:scrub('.closing','bottom bottom')});
    const x=gsap.quickTo('.view','x',{duration:.35}), y=gsap.quickTo('.view','y',{duration:.35});
    on(screen,'pointermove',e=>{
      if(e.pointerType!=='mouse'||device==='phone')return;
      const rect=screen.getBoundingClientRect();
      x(e.clientX-rect.right+48);y(e.clientY-rect.bottom+48);
    });
    on(screen,'pointerleave',()=>{x(0);y(0)});
  },root);
  return () => {
    stop();
    shutters?.kill();
    clearTimeout(previewDelay);
    gsap.killTweensOf(screen);
    orbit.destroy();
    viewport.disconnect();
    controller.abort();
    ctx.revert();
    disposeBuilder();
    disposeEarth();
    disposeCover();
  };
}
