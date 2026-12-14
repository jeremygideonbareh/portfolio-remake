import { gsap, ScrollTrigger, getLenis } from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';

export function renderEarth(){
  return `<section class="earth" id="home-city" data-bg="dark" aria-label="My hometown, Shillong, Meghalaya, India">
    <div class="earth-stage">
      <canvas aria-hidden="true"></canvas>
      <div class="earth-reticle" aria-hidden="true"><span></span></div>
      <div class="earth-telemetry" aria-hidden="true">
        <span class="earth-alt" data-altitude>ALT 36,000 KM</span>
        <div class="earth-scale"><span class="earth-scale-rule"></span><span data-scale>50 M</span></div>
      </div>
      <div class="earth-intro">
        <h2 class="display">Where I<br><em>come from</em></h2>
        <p>Drag to rotate &nbsp; / &nbsp; Scroll to zoom</p>
      </div>
      <div class="arrival"><h2 class="display">Shillong</h2><p>Central Shillong · Meghalaya, India</p></div>
      <button type="button" data-fly>Fly to Shillong ↓</button>
      <div class="coordinates">25.570° N &nbsp; 91.884° E</div>
      <small class="earth-credit">NASA Blue Marble · <a href="https://cloudless.eox.at" target="_blank" rel="noopener">EOxCloudless</a> (Sentinel-2) · Esri World Imagery (Maxar, Earthstar Geographics)</small>
    </div>
  </section>`;
}

export function mountEarth(root,on){
  const section=root.querySelector('.earth');
  const stage=section.querySelector('.earth-stage');
  const canvas=stage.querySelector('canvas');
  const fly=stage.querySelector('[data-fly]');
  const alt=stage.querySelector('[data-altitude]');
  const scaleEl=stage.querySelector('[data-scale]');
  const motion=!isReducedMotion();
  let planet,progress=motion?0:1,visible=false,disposed=false,raf=0,angle=0,drag,previous=0;
  function updateTelemetry(p){
    const u=Math.min(1,Math.max(0,(p-.04)/.94));
    const t=u*.6+(u*u*(3-2*u))*.4;
    if(alt){
      const km=36000*Math.exp(-11.764*t);
      if(km>=100) alt.textContent='ALT '+Math.round(km).toLocaleString('en-US')+' KM';
      else if(km>=1) alt.textContent='ALT '+km.toFixed(1)+' KM';
      else alt.textContent='ALT '+Math.max(280,Math.round(km*1000))+' M';
    }
    if(scaleEl){
      const h=2.32*Math.exp(-10.87*t);
      const w=stage.clientWidth||1200, hh=stage.clientHeight||800;
      const aspect=w/hh;
      const field=1.19/Math.max(1,aspect);
      const meters=h*6371000*field*(84/hh);
      scaleEl.textContent=meters>=1000?(meters/1000).toFixed(1)+' KM':Math.max(10,Math.round(meters/5)*5)+' M';
    }
  }
  function draw(){
    if(visible && !disposed && !raf)raf=requestAnimationFrame(frame);
  }
  function frame(now){
    raf=0;
    if(!visible || disposed || !planet)return;
    if(progress!==previous || drag || now-last>40 || !motion || progress>=.26){
      planet.render(progress,angle,motion?now/1000:0);
      stage.classList.add('ready');
      last=now;
      previous=progress;
    }
    if(motion && progress<.26)draw();
  }
  let last=-Infinity;
  function update(t){
    progress=t;
    stage.style.setProperty('--intro',Math.max(0,1-t*4));
    stage.style.setProperty('--arrival',Math.min(1,Math.max(0,(t-.78)*6)));
    stage.style.setProperty('--rooftop',Math.min(1,Math.max(0,(t-.78)/.16)));
    stage.style.setProperty('--dusk',Math.max(0,t-.88)*2.8);
    stage.classList.toggle('at-city',t>.26);
    updateTelemetry(t);
    if(fly.dataset.direction!==String(t>.55)){
      fly.dataset.direction=String(t>.55);
      fly.textContent=t>.55?'Back to orbit ↑':'Fly to Shillong ↓';
    }
    draw();
  }
  const trigger=motion?ScrollTrigger.create({trigger:section,start:'top top',end:'bottom bottom',
    onRefresh:s=>update(s.progress),onUpdate:s=>update(s.progress)}):null;
  update(trigger?.progress??1);
  const screen=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;draw()});
  screen.observe(stage);
  const nearby=new IntersectionObserver(async ([entry])=>{
    if(!entry.isIntersecting)return;
    nearby.disconnect();
    stage.classList.add('near-view');
    try{
      const module=await import('./planet.js');
      if(disposed)return;
      planet=await module.makePlanet(canvas,draw);
      if(disposed)planet.destroy();
      else draw();
    } catch {stage.classList.add('no-gl')}
  },{rootMargin:'500px'});
  nearby.observe(section);
  on(canvas,'webglcontextlost',()=>stage.classList.add('no-gl'));
  on(fly,'click',()=>{
    angle=0;
    if(!motion){update(progress>.55?0:1);return}
    const destination=progress>.55?trigger.start:trigger.end;
    const lenis=getLenis();
    if(lenis)lenis.scrollTo(destination,{duration:2.4,easing:t=>t*t*(3-2*t)});
    else window.scrollTo({top:destination,behavior:'smooth'});
  });
  on(canvas,'pointerdown',e=>{
    if(!e.isPrimary || e.button!==0 || progress>.26)return;
    drag={x:e.clientX,origin:angle,id:e.pointerId};
    canvas.setPointerCapture(e.pointerId);
  });
  on(canvas,'pointermove',e=>{
    if(!drag || e.pointerId!==drag.id)return;
    angle=gsap.utils.wrap(-180,180,drag.origin+(drag.x-e.clientX)*195/canvas.clientWidth);
    draw();
  });
  on(canvas,'lostpointercapture',()=>{drag=null});
  return ()=>{
    disposed=true;
    cancelAnimationFrame(raf);
    nearby.disconnect();
    screen.disconnect();
    trigger?.kill();
    planet?.destroy();
  };
}
