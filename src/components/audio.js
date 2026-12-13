import {assetUrl} from '../pages/helpers.js';

function enabled(name, fallback=true) {
  try {return (localStorage.getItem('jb-'+name)??String(fallback))==='true'} catch {return fallback}
}
function remember(name,value) {
  try { localStorage.setItem('jb-'+name,String(value)); } catch {}
}

// The persistent header owns the player, so route changes never restart the piece.
export function mountMusic(){
  const button=document.querySelector('[data-music]');
  const track=new Audio();
  track.preload='none';
  track.loop=true;
  track.src=assetUrl('audio/after-rain.mp3');
  let wanted=enabled('music',false);
  function display(on){
    button.setAttribute('aria-pressed',String(on));
    button.title=(on?'Pause':'Play')+' After Rain';
    button.querySelector('[data-track-state]').textContent=on?'On':'Off';
  }
  async function start(){
    if(!wanted||document.hidden)return;
    try {await track.play()} catch {display(false)}
  }
  track.addEventListener('play',()=>display(true));
  track.addEventListener('pause',()=>display(false));
  track.addEventListener('error',()=>display(false));
  button.addEventListener('click',()=>{
    wanted=track.paused;
    remember('music',wanted);
    if(wanted)start();
    else track.pause();
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) track.pause();
    else start();
  });
  if(wanted)start();
}

let audio;
let noiseBuf;
let sound=enabled('clicks'), haptic=enabled('haptics');
let last=-Infinity;
let lastFlip=-Infinity;
let globalBuzz=null;
export function triggerHaptic(soft=true){globalBuzz?.(soft)}
function unlock(){
  if(!sound)return;
  try {
    audio??=new AudioContext();
    if(audio.state!=='running')audio.resume().catch(()=>{});
  } catch { /* The dial is usable without Web Audio. */ }
}
function getNoise(){
  if(noiseBuf || !audio)return noiseBuf;
  const len=Math.floor(audio.sampleRate*.22);
  noiseBuf=audio.createBuffer(1,len,audio.sampleRate);
  const data=noiseBuf.getChannelData(0);
  for(let i=0;i<len;i++)data[i]=Math.random()*2-1;
  return noiseBuf;
}
// Short dry cardboard/paper sleeve rustle + wooden crate thump for digging & extracting records.
export function playSleeveSound(kind='flip'){
  const nowMs=performance.now();
  if(kind==='flip' && nowMs-lastFlip<55)return;
  lastFlip=nowMs;
  globalBuzz?.(kind==='flip');
  if(!sound)return;
  if(!audio || audio.state!=='running')unlock();
  if(!audio)return;
  try {
    const now=audio.currentTime;
    const buf=getNoise();
    if(buf){
      const src=audio.createBufferSource();
      src.buffer=buf;
      const filter=audio.createBiquadFilter();
      filter.type='bandpass';
      const gain=audio.createGain();
      const dur=kind==='flip'?.065:kind==='pull'?.19:.16;
      const f0=kind==='flip'?1350:kind==='pull'?920:1480;
      const f1=kind==='flip'?900:kind==='pull'?2150:760;
      const peak=kind==='flip'?.045:.068;
      filter.frequency.setValueAtTime(f0,now);
      filter.frequency.exponentialRampToValueAtTime(f1,now+dur);
      filter.Q.value=kind==='flip'?1.8:1.25;
      gain.gain.setValueAtTime(.0001,now);
      gain.gain.exponentialRampToValueAtTime(peak,now+.012);
      gain.gain.exponentialRampToValueAtTime(.0001,now+dur);
      src.connect(filter).connect(gain).connect(audio.destination);
      src.start(now);
      src.stop(now+dur+.01);
    }
    // Subtle warm woody tap / sleeve click.
    const osc=audio.createOscillator(), env=audio.createGain();
    const baseHz=kind==='flip'?260:kind==='pull'?340:210;
    osc.type='triangle';
    osc.frequency.setValueAtTime(baseHz,now);
    osc.frequency.exponentialRampToValueAtTime(baseHz*.52,now+.042);
    env.gain.setValueAtTime(.0001,now);
    env.gain.exponentialRampToValueAtTime(kind==='flip'?.028:.048,now+.004);
    env.gain.exponentialRampToValueAtTime(.0001,now+.045);
    osc.connect(env).connect(audio.destination);
    osc.start(now);
    osc.stop(now+.05);
  } catch { /* Non-fatal audio synthesis error */ }
}
function click(index,soft){
  if(!audio || !sound)return;
  const now=audio.currentTime;
  const pitch=[880,988,1109,1319,1480][index%5];
  for(const [hz,volume,decay] of [[pitch,.07,.045],[pitch*2.14,.021,.018]]){
    const tone=audio.createOscillator(), envelope=audio.createGain();
    tone.frequency.setValueAtTime(hz,now);
    tone.frequency.exponentialRampToValueAtTime(hz*.62,now+decay);
    envelope.gain.setValueAtTime(.0001,now);
    envelope.gain.exponentialRampToValueAtTime(soft?volume*.55:volume,now+.002);
    envelope.gain.exponentialRampToValueAtTime(.0001,now+decay);
    tone.connect(envelope).connect(audio.destination);
    tone.start(now);
    tone.stop(now+decay+.005);
  }
}
export function bindFeedback(root,on){
  // iOS 17.4+ Safari plays a Taptic Engine pulse when clicking a rendered <label>
  // tied to an <input type="checkbox" switch> (display:none suppresses haptics).
  const native=root.querySelector('[data-pulse]');
  const label=native?.closest('label');
  const isIPhone=/iPhone|iPod/i.test(navigator.userAgent);
  const canVibrate=typeof navigator.vibrate==='function';
  const canSwitch=Boolean(native && label && ('switch' in native || isIPhone));
  const supported=canVibrate || canSwitch;
  if(label) on(label,'click',e=>e.stopPropagation());
  const buzz=soft=>{
    if(!haptic||!supported || document.hidden)return;
    try {
      if(canVibrate) navigator.vibrate(soft?7:13);
      else if(canSwitch) {
        // Keep the switch inside the active top-layer <dialog> so it is never inert on iOS Safari.
        const openDialogs=document.querySelectorAll('dialog[open]');
        const host=openDialogs[openDialogs.length-1] || document.body;
        if(label.parentElement!==host) host.append(label);
        label.click();
      }
    } catch { /* OS preference or browser restriction */ }
  };
  globalBuzz=buzz;
  const clicks=root.querySelector('[data-clicks]');
  const vibration=root.querySelector('[data-haptics]');
  vibration.hidden=!supported;
  const update=()=>{
    clicks.setAttribute('aria-pressed',String(sound));
    vibration.setAttribute('aria-pressed',String(haptic));
  };
  update();
  on(clicks,'click',()=>{
    sound=!sound;
    remember('clicks',sound);
    update();
    if(sound){unlock();click(2,false)}
  });
  on(vibration,'click',()=>{
    haptic=!haptic;
    remember('haptics',haptic);
    update();
    buzz(false);
  });
  const reel=root.querySelector('.reel');
  on(reel,'pointerdown',unlock);
  on(reel,'pointerup',unlock);
  on(reel,'keydown',unlock);
  return (index,soft)=>{
    const now=performance.now();
    if(soft && now-last<48)return;
    last=now;
    if(sound && (!audio || audio.state!=='running'))unlock();
    click(index,soft);
    buzz(soft);
  };
}
