// "After Rain" — 32 bars, 80 BPM. Run node tools/score.mjs with FFmpeg on PATH.
// Each voice and the space around it are synthesised here, without samples.
import { mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const rate=44100, beat=.75, length=32*4*beat*rate;
const left=new Float32Array(length),right=new Float32Array(length);
const tau=Math.PI*2;
let seed=713;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function note(voice,at,midi,volume,pan,duration){
  const start=Math.round(at*beat*rate);
  const freq=440*2**((midi-69)/12);
  const angle=tau*freq;
  const phase=random()*tau;
  const L=volume*Math.cos((pan+1)*Math.PI/4), R=volume*Math.sin((pan+1)*Math.PI/4);
  const seconds=duration*beat;
  for(let j=0;j<seconds*rate;j++){
    const t=j/rate, p=angle*t, release=Math.min(1,(seconds-t)/.14);
    let v;
    if(voice==='felt'){
      const strike=Math.exp(-t*5.5);
      v=(1-Math.exp(-t*160))*Math.exp(-1.18*t)*(
        Math.sin(p+.42*strike*Math.sin(p*2.003))+.35*Math.sin(p*1.002)
        +.22*Math.sin(2.005*p)*Math.exp(-t*1.3)+.085*strike*Math.sin(5.08*p));
    } else if(voice==='glass'){
      v=(1-Math.exp(-t*90))*Math.exp(-1.32*t)*(
        Math.sin(p+.22*Math.sin(4*t))+.26*Math.sin(p*2.012)*Math.exp(-2*t)
        +.16*Math.sin(p*3.97)*Math.exp(-3.9*t));
    } else if(voice==='mist'){
      v=Math.sin(Math.PI*t/seconds)**1.6*(
        Math.sin(p+phase)+.55*Math.sin(p*1.003+.32*Math.sin(2.6*t))
        +.28*Math.sin(p*1.997+phase));
    } else if(voice==='bass'){
      v=(1-Math.exp(-t*27))*Math.exp(-t*.69)*(Math.sin(p)+.22*Math.sin(2*p));
    } else if(voice==='pulse'){
      v=Math.exp(-t*11)*Math.sin(315*t+6*(1-Math.exp(-t*42)));
    } else {
      v=(random()-.5)*Math.sin(Math.PI*t/seconds)**2*Math.exp(-t*20);
    }
    const i=(start+j)%length;
    left[i]+=v*release*L;
    right[i]+=v*release*R;
  }
}
// Bass and close piano voicings in D major. The upper line holds through the changes.
const harmony=[
  [38,54,57,61,64],[37,52,57,59,64],[35,50,54,57,61],[33,52,55,59,62],
  [31,50,54,57,59],[42,52,57,61,64],[40,55,59,62,66],[33,52,57,59,62],
  [35,54,57,61,62],[38,52,54,57,61],[31,50,54,59,62],[33,52,56,59,64],
  [40,55,59,62,66],[42,54,57,61,64],[31,50,54,57,62],[33,52,55,59,62]
];
const melody=[
  [[.5,69],[1.75,73],[2.5,76]],[[1,71],[2.5,69]],[[0,66],[1.5,62],[3,64]],[[.5,69]],
  [[0,71],[1.5,74],[2.25,73],[3.25,69]],[[.75,64],[2,66]],[[0,67],[1.5,71],[3,66]],[[1,64]],
  [[0,74],[1,73],[1.75,69],[3,66]],[[.5,64],[2,69],[3.5,73]],[[.5,71],[1.5,66],[3,62]],[[1,64],[2,68],[3,71]],
  [[.5,76],[1.75,74],[2.5,71]],[[.25,73],[2,69]],[[0,66],[1.5,64],[3,62]],[[1,59],[2.5,61]]
];
for(let bar=0;bar<32;bar++){
  const b=bar*4, [root,...chord]=harmony[bar%16];
  note('bass',b,root,.16,0,4.25);
  chord.forEach((tone,i)=>{
    note('mist',b+126.8,tone,.027,(i%2?1:-1)*.6,6.3);
    note('felt',b+i*.04,tone,.055+i*.006,(i-1.5)*.24,4);
  });
  if(bar%4!==3){
    note('felt',b+2.55,chord[2],.062,.3,3);
    note('felt',b+3.05,chord[1],.05,-.35,2);
  }
  if(bar%2===0 || bar>3 && bar<29){
    for(const [offset,pitch] of melody[(bar+(bar>=16?8:0))%16]){
      const tone=bar>=16 && bar%4===0?pitch+12:pitch;
      note('glass',b+offset+.028,tone,bar>=16?.063:.073,.18*Math.sin(b),4);
      note('felt',b+offset,pitch,.05,-.14,3);
    }
  }
  if(bar>=8&&bar<28){
    for(const offset of [0,2.53])note('pulse',b+offset,0,.115,0,.55);
    for(const offset of [.54,1.55,2,3.55])note('brush',b+offset,0,.048,.36*Math.sin(b+offset),.15);
    if(bar>=16&&bar<24) note('bass',b+2.52,root+12,.064,0,1.5);
  }
}
// Circular delay taps carry the final chord across the loop boundary.
const taps=[ [.052,.085],[.081,.075],[.112,.065],[.171,.048],[.256,.055],[beat*.75,.112],[beat*1.5,.064],[beat*2.25,.034] ].map(([t,g])=>[Math.round(rate*t),g]);
const mix=new Float32Array(length*2);
for(let i=0;i<length;i++){
  let l=left[i],r=right[i];
  for(const [n,g] of taps){
    const k=(i+length-n)%length;
    l+=right[k]*g;
    r+=left[k]*g;
  }
  mix[2*i]=.64*Math.tanh(l);
  mix[2*i+1]=.64*Math.tanh(r);
}
mkdirSync('public/audio',{recursive:true});
execFileSync('ffmpeg',['-v','error','-y','-f','f32le','-ar',String(rate),'-ac','2','-i','pipe:0','-codec:a','libmp3lame','-b:a','144k','-metadata','title=After Rain','public/audio/after-rain.mp3'],{input:Buffer.from(mix.buffer)});
