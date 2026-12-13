import { mountWheelStage, renderWheelStage } from './wheel-stage.js';
import { gsap, ScrollTrigger } from '../motion/core.js';
import { WORK, assetUrl, shotUrl } from '../pages/helpers.js';
import { isReducedMotion } from '../motion/preferences.js';

// The same images form the sun on the cover and the archive's rotating index.
// The atlas is ordered by WORK. The wheel leads with Pariat and four original captures.
const first = ['gntportraits','meghalaya-mun','dream-craft','ssajin-studio'];
export const films = [
  WORK.find(w=>w.shot==='pariat-decors'),
  ...first.map(id=>WORK.find(w=>w.shot===id)),
  ...WORK.filter(w=>w.shot!=='pariat-decors' && !first.includes(w.shot))
];
export const coverUrl = w => first.includes(w.shot) ? assetUrl('images/edition/'+w.shot+'.webp') : shotUrl(w);
const total=films.length;
const angle=360/total;
const wrap=gsap.utils.wrap(0,total);
const rows=Math.ceil(total/6);

export function rays() {
  return films.map((w,i)=>{
    const idx=WORK.indexOf(w);
    const x=idx%6*20;
    const y=Math.floor(idx/6)*100/(rows-1);
    return `<span class="ray" data-film="${i}" style="--deg:${angle*i}deg;--phase:${(-3*i/total).toFixed(4)}s;--blade:${Math.tan(Math.PI/total)*94}%;--tx:${x}%;--ty:${y}%"><i></i></span>`;
  }).join('');
}

export function renderOrbit() {
  return `<div class="orbital">
    <div class="dial-slot"><div class="dial" aria-haspopup="dialog" aria-label="Project dial" role="slider" tabindex="0" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="1" aria-valuetext="${films[0].title}" aria-describedby="dial-hint">
      <div class="wheel" aria-hidden="true"><div class="rotor">${rays()}</div></div>
      <span class="needle" aria-hidden="true"></span>
      <div class="hub" aria-hidden="true">
        <span>Project</span>
        <b>01</b>
        <span>of ${total}</span>
      </div>
    </div></div>
    ${renderWheelStage()}
    <p id="dial-hint">Tap to lift <span>/</span> Drag to spin</p><span class="hover-title" aria-hidden="true"></span>
  </div>`;
}

export function mountOrbit(root,select,on,feedback) {
  const dial=root.querySelector('.dial');
  const slot=dial.parentElement;
  const rotor=dial.querySelector('.rotor');
  const hub=dial.querySelector('.hub b');
  const pieces=[...rotor.children];
  const motion=!isReducedMotion();
  let current=0, position=0, drag, hover;
  const label=root.querySelector('.hover-title');
  const state={raised:0,current:0, over:-1, rotation:0, pointer:{x:0,y:0}, entry:1, exit:0, motion};
  let wheel, destroyed=false;
  const refresh=()=>{
    state.rotation=Number(gsap.getProperty(rotor,'rotation'));
    wheel?.request();
  };
  const triggers=motion ? [
    ScrollTrigger.create({trigger:slot,start:'top bottom',end:()=>innerWidth>innerHeight?'center 71%':'center 62%',onUpdate:self=>{state.entry=self.progress;refresh()}}),
    ScrollTrigger.create({trigger:slot,start:'center 24%',end:'bottom top',onUpdate:self=>{state.exit=self.progress;refresh()}})
  ] : [];
  const nearby=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting || destroyed)return;
    nearby.disconnect();
    import('./project-wheel.js').then(({createWheel})=>{
      if(destroyed)return;
      wheel=createWheel(dial,films.map(w=>WORK.indexOf(w)),assetUrl('images/edition/atlas.webp'),state);
      refresh();
    }).catch(()=>{/* The HTML dial remains interactive if WebGL cannot start. */});
  },{rootMargin:'850px'});
  nearby.observe(dial);
  function focusSlice(i=-1,x=0,y=0) {
    const ray=pieces[i];
    if(ray!==hover){
      hover?.classList.remove('over');
      hover=ray;
      hover?.classList.add('over');
      state.over=ray?i:-1;
      label.textContent=ray?films[i].title:'';
    }
    if(motion) state.pointer={x,y};
    wheel?.request();
  }
  pieces[0].classList.add('current');
  const rotateTo=gsap.quickTo(rotor,'rotation',{duration:.65,ease:'power3.out',onUpdate:refresh});
  const rotate=(n,instant=false)=>{
    if(!motion||instant) {
      rotateTo.tween.pause();
      gsap.set(rotor,{rotation:-angle*n});
      refresh();
    } else rotateTo(-angle*n, Number(gsap.getProperty(rotor,'rotation')));
  };
  function sync(index,live=false) {
    const delta=gsap.utils.wrap(-total/2,total/2,index-current);
    position+=delta;
    pieces[current].classList.remove('current');
    pieces[index].classList.add('current');
    current=state.current=index;
    if(!live)focusSlice();
    dial.setAttribute('aria-valuenow',index+1);
    dial.setAttribute('aria-valuetext',films[index].title);
    hub.textContent=String(index+1).padStart(2,'0');
    if(!live) {
      rotate(position);
      if(motion)gsap.fromTo(hub,{scale:.78},{scale:1,duration:.46,ease:'back.out(1.8)',overwrite:true});
    }
  }
  function atPointer(e,rect) {
    const x=e.clientX-rect.x-rect.width/2, y=e.clientY-rect.y-rect.height/2;
    const hit=wheel?.hit(e);
    if(hit!=null)return hit;
    if(Math.hypot(x,y)<rect.width*.225 || Math.hypot(x,y)>rect.width*.52)return null;
    return wrap(Math.round((Math.atan2(x,-y)*180/Math.PI-Number(gsap.getProperty(rotor,'rotation')))/angle));
  }
  const stage=mountWheelStage({
    root,dial,films,coverUrl,state,on,select,feedback,refresh,
    read:()=>({position,index:current}),
    hit:e=>wheel?.hit(e),
    move(value){
      rotate(value,true);
      if(wrap(Math.round(value))!==current)select(Math.round(value),true);
    }
  });
  function lift(hit,byPointer=false){
    focusSlice();
    stage.open(hit,byPointer);
  }
  on(dial,'pointerdown',e=>{
    if(stage.active || e.button!==0 || !e.isPrimary)return;
    const rect=dial.getBoundingClientRect();
    const x=e.clientX-rect.left-rect.width/2, y=e.clientY-rect.top-rect.height/2;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,rect,hit:atPointer(e,rect),origin:position,
      angle:Math.atan2(y,x),velocity:0,lastTime:e.timeStamp,moved:false,amount:0,touch:e.pointerType!=='mouse'};
    focusSlice();
    dial.setPointerCapture(e.pointerId);
    dial.classList.add('held');
  });
  on(dial,'pointermove',e=>{
    if(stage.active)return;
    if(!drag) {
      if(e.pointerType!=='mouse')return;
      const rect=dial.getBoundingClientRect();
      focusSlice(atPointer(e,rect)??-1,2*(e.clientX-rect.left)/rect.width-1,2*(e.clientY-rect.top)/rect.height-1);
      return;
    }
    if(e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x;
    if(!drag.moved) {
      const dy=e.clientY-drag.y;
      if(drag.touch && Math.abs(dy)>Math.abs(dx))return;
      if(Math.hypot(dx,dy)<(drag.touch?9:5))return;
    }
    drag.moved=true;
    const rect=drag.rect;
    // Horizontal drags on a phone leave native vertical scrolling available.
    if(drag.touch||drag.hit===null) {
      const amount=-dx/Math.max(28,rect.width*.083);
      const dt=Math.max(8,e.timeStamp-drag.lastTime);
      drag.velocity=drag.velocity*.32+.68*(amount-drag.amount)/dt;
      drag.lastTime=e.timeStamp;
      drag.amount=amount;
    }
    else {
      const next=Math.atan2(e.clientY-rect.top-rect.height/2,e.clientX-rect.left-rect.width/2);
      const change=next-drag.angle;
      drag.amount-=Math.atan2(Math.sin(change),Math.cos(change))*180/Math.PI/angle;
      drag.angle=next;
    }
    const n=drag.origin+drag.amount;
    rotate(n,true);
    if(wrap(Math.round(n))!==current)select(Math.round(n),true);
  });
  function end(e) {
    if(!drag||drag.id!==e.pointerId)return;
    const {hit,moved,touch,velocity,lastTime}=drag;
    const fling=motion && touch && moved && e.type==='pointerup' && e.timeStamp-lastTime<70
      ? Math.round(gsap.utils.clamp(-3,3,velocity*56)) : 0;
    dial.classList.remove('held');
    drag=null;
    if(e.type==='pointerup' && !moved) lift(hit,true);
    else if(moved) select(current+fling);
  }
  on(dial,'pointerleave',()=>focusSlice());
  on(dial,'pointerup',end);
  on(dial,'pointercancel',end);
  on(dial,'lostpointercapture',end);
  on(dial,'click',e=>{if(!stage.active && e.detail===0)lift()});
  on(dial,'keydown',e=>{
    if(stage.active)return;
    if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();lift();return}
    const keys={ArrowUp:1,ArrowDown:-1,ArrowLeft:-1,ArrowRight:1,PageUp:5,PageDown:-5,Home:-current,End:total-1-current};
    if(!Object.hasOwn(keys,e.key))return;
    e.preventDefault();
    select(current+keys[e.key]);
  });
  return {sync, destroy:()=>{
    destroyed=true;
    stage.destroy();
    nearby.disconnect();
    triggers.forEach(t=>t.kill());
    wheel?.dispose();
    rotateTo.tween.kill();
    gsap.killTweensOf([rotor,hub]);
  }};
}
