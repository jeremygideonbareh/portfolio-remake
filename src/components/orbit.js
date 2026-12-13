import { gsap } from '../motion/core.js';
import { WORK, assetUrl, shotUrl } from '../pages/helpers.js';
import { isReducedMotion } from '../motion/preferences.js';

// The same images form the sun on the cover and the archive's rotating index.
// The atlas is ordered by WORK. The wheel starts with four original captures.
const first = ['gntportraits','meghalaya-mun','dream-craft','ssajin-studio'];
export const films = [
  ...first.map(id=>WORK.find(w=>w.shot===id)),
  ...WORK.filter(w=>!first.includes(w.shot))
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
    return `<span class="ray" data-film="${i}" style="--deg:${angle*i}deg;--tx:${x}%;--ty:${y}%"><i></i></span>`;
  }).join('');
}

export function renderOrbit() {
  return `<div class="orbital">
    <div class="dial" aria-label="Project dial" role="slider" tabindex="0" aria-valuemin="1" aria-valuemax="${total}" aria-valuenow="1" aria-valuetext="${films[0].title}" aria-describedby="dial-hint">
      <div class="wheel" aria-hidden="true"><div class="rotor">${rays()}</div></div>
      <span class="needle" aria-hidden="true"></span>
      <div class="hub" aria-hidden="true">
        <span>Project</span>
        <b>01</b>
        <span>of ${total}</span>
      </div>
    </div>
    <p id="dial-hint">Drag to spin <span>/</span> Tap to select</p>
  </div>`;
}

export function mountOrbit(root,select,on) {
  const dial=root.querySelector('.dial');
  const rotor=dial.querySelector('.rotor');
  const hub=dial.querySelector('.hub b');
  const pieces=[...rotor.children];
  const motion=!isReducedMotion();
  let current=0, position=0, drag, hover;
  pieces[0].classList.add('current');
  const rotateTo=gsap.quickTo(rotor,'rotation',{duration:.65,ease:'power3.out'});
  const rotate=(n,instant=false)=>{
    if(!motion||instant) {
      rotateTo.tween.pause();
      gsap.set(rotor,{rotation:-angle*n});
    } else rotateTo(-angle*n, Number(gsap.getProperty(rotor,'rotation')));
  };
  function sync(index,live=false) {
    const delta=gsap.utils.wrap(-total/2,total/2,index-current);
    position+=delta;
    pieces[current].classList.remove('current');
    pieces[index].classList.add('current');
    current=index;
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
    if(Math.hypot(x,y)<rect.width*.225 || Math.hypot(x,y)>rect.width*.52)return null;
    return wrap(Math.round((Math.atan2(x,-y)*180/Math.PI-Number(gsap.getProperty(rotor,'rotation')))/angle));
  }
  on(dial,'pointerdown',e=>{
    if(e.button!==0 || !e.isPrimary)return;
    const rect=dial.getBoundingClientRect();
    const x=e.clientX-rect.left-rect.width/2, y=e.clientY-rect.top-rect.height/2;
    drag={center:Math.hypot(x,y)<rect.width*.2,id:e.pointerId,x:e.clientX,y:e.clientY,rect,hit:atPointer(e,rect),origin:position,
      angle:Math.atan2(y,x),moved:false,amount:0,touch:e.pointerType!=='mouse'};
    dial.setPointerCapture(e.pointerId);
    dial.classList.add('held');
  });
  on(dial,'pointermove',e=>{
    if(!drag) {
      if(e.pointerType!=='mouse')return;
      const ray=pieces[atPointer(e,dial.getBoundingClientRect())];
      if(ray!==hover) {
        hover?.classList.remove('over');
        hover=ray;
        hover?.classList.add('over');
      }
      return;
    }
    if(e.pointerId!==drag.id)return;
    const dx=e.clientX-drag.x;
    if(!drag.moved && Math.hypot(dx,e.clientY-drag.y)<6)return;
    drag.moved=true;
    const rect=drag.rect;
    // Horizontal drags on a phone leave native vertical scrolling available.
    if(drag.touch||drag.hit===null) drag.amount=-dx/Math.max(14,rect.width*.046);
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
    const {hit,moved,center}=drag;
    dial.classList.remove('held');
    drag=null;
    if(e.type==='pointerup' && !moved && hit!==null) select(hit);
    else if(e.type==='pointerup' && !moved && center) select(current+1);
    else if(moved) select(current);
  }
  on(dial,'pointerleave',()=>{hover?.classList.remove('over');hover=null});
  on(dial,'pointerup',end);
  on(dial,'pointercancel',end);
  on(dial,'lostpointercapture',end);
  on(dial,'keydown',e=>{
    const keys={ArrowUp:1,ArrowDown:-1,ArrowLeft:-1,ArrowRight:1,PageUp:5,PageDown:-5,Home:-current,End:total-1-current};
    if(!Object.hasOwn(keys,e.key))return;
    e.preventDefault();
    select(current+keys[e.key]);
  });
  return {sync, destroy:()=>{rotateTo.tween.kill();gsap.killTweensOf([rotor,hub]);}};
}
