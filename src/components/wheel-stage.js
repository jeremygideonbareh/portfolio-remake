import { gsap, getLenis, lockScroll, unlockScroll } from '../motion/core.js';
import { WORK } from '../pages/helpers.js';
import { icon } from './solar.js';

export function renderWheelStage(){
  return `<dialog class="spin-stage" data-lenis-prevent aria-label="Browse projects">
    <div class="spin-shade"></div>
    <div class="spin-ui">
      <button class="crate-return" type="button" data-back-crate aria-label="Return record to crate">← Records</button>
      <span class="spin-brand">Work <em>in orbit</em></span>
      <button class="spin-cancel" type="button" aria-label="Cancel and return to previous project">Cancel ${icon('close-circle')}</button>
      <div class="spin-photos">
        <button type="button" data-turn="-1" aria-label="Previous project"></button>
        <button type="button" data-accept aria-label="Show this project"><img alt="" draggable="false"></button>
        <button type="button" data-turn="1" aria-label="Next project"></button>
      </div>
      <div class="spin-info">
        <button type="button" data-turn="-1" class="round" aria-label="Previous project">${icon('arrow-left')}</button>
        <button type="button" data-accept>
          <span class="spin-name"></span>
          <span class="spin-action">Show project ${icon('arrow-down')}</span>
        </button>
        <button type="button" data-turn="1" class="round" aria-label="Next project">${icon('arrow-right')}</button>
      </div>
      <p id="spin-guide">Scroll or swipe to spin · Pause to land</p>
    </div>
    <div class="spin-lift"></div>
  </dialog>`;
}

// Lift the active vinyl disc into the browser's top layer. Supports dynamic category editions.
export function mountWheelStage({root,dial,getFilms,coverUrl,state,on,read,move,select,feedback,refresh,hit,kickWave,onReturnCrate,onLanded}){
  const modal=root.querySelector('.spin-stage');
  const lift=modal.querySelector('.spin-lift');
  const shade=modal.querySelector('.spin-shade');
  const ui=modal.querySelector('.spin-ui');
  const title=modal.querySelector('.spin-name');
  const photos=modal.querySelector('.spin-photos');
  const still=photos.querySelector('img');
  const slot=dial.parentElement;
  const player=root.querySelector('.player');
  const motion=state.motion;
  const cursor={value:0};
  let startIndex, target, drag, landing, travel, previewTimer, returning=false, displayed=-1;
  let settleTimer, snapTimer, pointerReturn=false;

  const wrap = (v) => gsap.utils.wrap(0, getFilms().length, v);

  function preview(index){
    const films=getFilms();
    const safe=wrap(index);
    if(displayed===safe)return;
    displayed=safe;
    const project=films[safe];
    if(!project)return;
    title.textContent=project.title;
    Array.from(photos.children).forEach((button,i)=>{
      const film=films[wrap(safe+i-1)];
      const n=WORK.indexOf(film);
      button.style.backgroundPosition=(n%6*20)+'% '+(Math.floor(n/6)*100/(Math.ceil(WORK.length/6)-1))+'%';
      button.setAttribute('aria-label',(i===1?'Show ':'Browse to ')+film.title);
    });
    clearTimeout(previewTimer);
    still.hidden=true;
    previewTimer=setTimeout(()=>{
      still.src=coverUrl(project);
      if(still.complete && still.naturalWidth)still.hidden=false;
    },130);
    if(motion)gsap.fromTo(title,{opacity:.65,y:4},{opacity:1,y:0,duration:.2,overwrite:true});
  }
  on(still,'load',()=>{
    const films=getFilms();
    if(displayed>=0 && films[displayed] && still.getAttribute('src')===coverUrl(films[displayed]))still.hidden=false;
  });
  function clearLanding(){
    clearTimeout(settleTimer);
    clearTimeout(snapTimer);
    landing?.kill();
    modal.style.setProperty('--landing',0);
  }
  function steer(value,duration=.17){
    target=value;
    gsap.killTweensOf(cursor);
    const render=()=>{
      move(cursor.value);
      preview(wrap(Math.round(cursor.value)));
    };
    if(!motion || !duration){cursor.value=value;render();return}
    gsap.to(cursor,{value,duration,ease:'power2.out',onUpdate:render});
  }
  function settle(delay=1200){
    clearLanding();
    if(!Number.isInteger(target))snapTimer=setTimeout(()=>steer(Math.round(target),.21),120);
    if(motion)landing=gsap.to(modal,{'--landing':1,duration:delay/1000,ease:'none'});
    settleTimer=setTimeout(()=>finish(false),delay);
  }
  function step(amount){
    if(returning)return;
    const next=Math.round(target)+amount;
    feedback(wrap(next),false);
    steer(next,.28);
    settle();
  }
  function offset(){
    const from=slot.getBoundingClientRect();
    const to=modal.getBoundingClientRect();
    const x=to.left+to.width/2, y=to.top+to.height*.535;
    return {x:from.left+from.width/2-x,y:from.top+from.height/2-y,scale:from.width/Math.max(1,lift.offsetWidth)};
  }
  function flight(up,complete,{fromCrate=false}={}){
    travel?.kill();
    const home=offset();
    if(!motion){
      state.raised=up?1:0;
      state.reveal=1;
      gsap.set(lift,up?{x:0,y:0,scale:1}:home);
      gsap.set([shade,ui],{opacity:up?1:0});
      refresh();
      complete?.();
      return;
    }
    const duration=up ? (fromCrate ? .58 : .62) : .47;
    if(up){
      if(fromCrate){
        // Disc emerges slightly elevated above the crate, matching the pulled vinyl trajectory
        gsap.set(lift,{x:home.x+24,y:home.y-74,scale:home.scale*.92});
        state.reveal=0;
      } else {
        gsap.set(lift,home);
        state.reveal=1;
      }
    }
    travel=gsap.timeline({onComplete:complete})
      .to(lift,{...(up?{x:0,y:0,scale:1}:home),duration,ease:up?'back.out(1.14)':'power3.inOut'},0)
      .to(state,{raised:up?1:0,duration,onUpdate:refresh,ease:'power2.inOut'},0)
      .to(shade,{opacity:up?1:0,duration:duration*.76},up?0:duration*.24)
      .to(ui,{opacity:up?1:0,y:up?0:12,duration:duration*.5},up?duration*.42:0);
    if(up && fromCrate){
      travel.to(state,{reveal:1,duration:.42,ease:'power2.out',onUpdate:refresh},.18)
        .call(()=>kickWave?.(.85),null,.36);
    }
  }
  function open(hit,byPointer=false,{fromCrate=false}={}){
    if(modal.open)return;
    pointerReturn=byPointer;
    startIndex=read().index;
    returning=false;
    displayed=-1;
    if(hit!=null && hit!==startIndex)select(hit);
    else if(!fromCrate) feedback(startIndex,false);
    target=cursor.value=read().position;
    preview(read().index);
    lockScroll();
    lift.append(dial);
    dial.setAttribute('aria-describedby','spin-guide');
    gsap.set([shade,ui],{opacity:0});
    modal.showModal();
    dial.focus({preventScroll:true});
    flight(true,undefined,{fromCrate});
  }
  function release(){
    clearLanding();
    clearTimeout(previewTimer);
    gsap.killTweensOf([cursor,title]);
    drag=null;
    if(!modal.open)return;
    slot.append(dial);
    dial.setAttribute('aria-describedby','dial-hint');
    modal.close();
    unlockScroll();
    state.raised=0;
    state.reveal=1;
    returning=false;
    refresh();
  }
  function reveal(){
    const bounds=player.getBoundingClientRect();
    const top=Math.max(68,innerHeight*.1);
    const gap=innerHeight-bounds.bottom;
    if(gap<0 || bounds.top<top){
      const delta=bounds.height>innerHeight-top || bounds.top<top ? bounds.top-top : 20-gap;
      const y=window.scrollY+delta;
      const lenis=getLenis();
      if(lenis)lenis.scrollTo(y,{duration:.55});
      else window.scrollTo({top:y,behavior:motion?'smooth':'instant'});
    }
    if(motion)gsap.fromTo(player.querySelector('.gate'),{scale:.97},{scale:1,duration:.45,ease:'power3.out',overwrite:'auto'});
  }
  function finish(cancel, backToCrate=false){
    if(returning || !modal.open)return;
    returning=true;
    clearLanding();
    drag=null;
    gsap.killTweensOf(cursor);
    const index=cancel?startIndex:wrap(Math.round(target));
    select(index,false,true);
    if(!cancel && !backToCrate)feedback(index,false);
    if(backToCrate && motion){
      gsap.to(state,{reveal:0,duration:.24,ease:'power2.in',onUpdate:refresh});
    }
    flight(false,()=>{
      release();
      if(backToCrate){
        onReturnCrate?.();
        return;
      }
      onLanded?.();
      dial.classList.toggle('pointer-return',pointerReturn);
      dial.focus({preventScroll:true});
      if(!cancel)reveal();
    });
  }
  on(dial,'blur',()=>dial.classList.remove('pointer-return'));
  on(dial,'keydown',()=>dial.classList.remove('pointer-return'));
  on(modal,'cancel',e=>{e.preventDefault();finish(true)});
  on(modal.querySelector('.spin-cancel'),'click',()=>finish(true));
  on(modal.querySelector('[data-back-crate]'),'click',()=>finish(false,true));
  for(const el of modal.querySelectorAll('[data-turn]'))on(el,'click',()=>step(Number(el.dataset.turn)));
  for(const el of modal.querySelectorAll('[data-accept]'))on(el,'click',()=>finish(false));
  on(modal,'keydown',e=>{
    pointerReturn=false;
    if(returning)return;
    if(e.key==='Enter'||e.key===' '){
      if(e.target===dial){e.preventDefault();finish(false)}
      return;
    }
    const films=getFilms();
    const i=wrap(Math.round(target));
    const keys={ArrowUp:-1,ArrowDown:1,ArrowLeft:-1,ArrowRight:1,PageUp:-5,PageDown:5,Home:-i,End:films.length-1-i};
    if(!Object.hasOwn(keys,e.key))return;
    e.preventDefault();
    step(keys[e.key]);
  });
  on(modal,'wheel',e=>{
    if(e.ctrlKey)return;
    e.preventDefault();
    if(returning || drag)return;
    const raw=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    if(!raw)return;
    const pixels=raw*(e.deltaMode===1?28:e.deltaMode===2?460:1);
    steer(target+gsap.utils.clamp(-4,4,pixels/100));
    settle();
  });
  on(modal,'pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || returning)return;
    clearLanding();
    pointerReturn=true;
    const button=e.target.closest('button');
    if(button?.matches('.spin-cancel,[data-back-crate]'))return;
    gsap.killTweensOf(cursor);
    target=cursor.value;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,origin:target,last:e.timeStamp,velocity:0,axis:null,button,inside:dial.contains(e.target),slice:dial.contains(e.target)?hit(e):null};
    if(!button)modal.setPointerCapture(e.pointerId);
  });
  on(modal,'pointermove',e=>{
    if(!drag || e.pointerId!==drag.id || returning)return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.axis && Math.hypot(dx,dy)<6)return;
    if(!drag.axis && drag.button)modal.setPointerCapture(e.pointerId);
    drag.axis??=Math.abs(dx)>Math.abs(dy)?'x':'y';
    const span=gsap.utils.clamp(30,64,lift.offsetWidth*.082);
    const next=drag.origin-(drag.axis==='x'?dx:dy)/span;
    const dt=Math.max(8,e.timeStamp-drag.last);
    drag.velocity=.35*drag.velocity+.65*(next-target)/dt;
    drag.last=e.timeStamp;
    steer(next,0);
  });
  function end(e){
    if(!drag || e.pointerId!==drag.id)return;
    const {axis,last,velocity,inside,slice,button}=drag;
    drag=null;
    if(!axis){
      if(button)return;
      if(e.type==='pointerup' && inside){
        const films=getFilms();
        const delta=slice==null?0:gsap.utils.wrap(-films.length/2,films.length/2,slice-wrap(Math.round(target)));
        if(delta)step(delta);
        else finish(false);
      }
      else settle();
      return;
    }
    const momentum=motion && e.type==='pointerup' && e.timeStamp-last<85 ? gsap.utils.clamp(-6,6,velocity*94) : 0;
    steer(Math.round(target+momentum),.42);
    settle(1350);
  }
  on(modal,'pointerup',end);
  on(modal,'pointercancel',end);
  on(modal,'lostpointercapture',e=>{if(e.target===modal)end(e)});
  return {
    open,
    closeToCrate:()=>finish(false,true),
    get active(){return modal.open},
    destroy(){travel?.kill();release()}
  };
}
