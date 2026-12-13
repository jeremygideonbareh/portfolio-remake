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
let sound=enabled('clicks'), haptic=enabled('haptics');
let last=-Infinity;
let globalBuzz=null;
export function triggerHaptic(soft=true){globalBuzz?.(soft)}
function unlock(){
  if(!sound)return;
  try {
    audio??=new AudioContext();
    if(audio.state!=='running')audio.resume().catch(()=>{});
  } catch { /* The dial is usable without Web Audio. */ }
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
