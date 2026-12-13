import { WebGLRenderer, Scene, OrthographicCamera, PlaneGeometry, Mesh, ShaderMaterial, TextureLoader, Vector2, RepeatWrapping } from 'three';
import {assetUrl} from '../pages/helpers.js';

// Intersect each camera ray with a unit sphere. Every level uses the same
// geographic coordinates, including the final few kilometres over Shillong.
const fragmentShader=`
uniform sampler2D world, region, hills, valley, city;
uniform vec2 resolution;
uniform float progress, longitude, latitude, tick;
varying vec2 screen;
const float PI=3.14159265;
const vec2 home=vec2(91.884,25.57);

float noise(vec2 p){
  vec3 q=fract(p.xyx*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
vec3 detail(sampler2D layer,vec3 base,vec2 offset,float span,float zoom){
  vec2 p=offset/span;
  float blend=(1.-smoothstep(.31,.498,max(abs(p.x),abs(p.y))))*zoom;
  return mix(base,texture2D(layer,p+.5).rgb,blend);
}
void main(){
  float aspect=resolution.x/resolution.y;
  float t=smoothstep(.085,.96,progress);
  float nearView=smoothstep(.02,.25,progress);
  float height=2.32*exp(-7.44*t);
  vec2 xy=(screen-.5)*vec2(aspect,1.);
  xy-=mix(aspect>1.05?vec2(.128*aspect,0.):vec2(0.,.06),vec2(0.),nearView);
  float field=mix(.86/min(1.,aspect),1.19/max(1.,aspect),smoothstep(.4,.93,progress));
  vec3 d=normalize(vec3(xy*field,-1.));
  float b=d.z*(1.+height);
  float c=height*(2.+height);
  float disc=b*b-c;
  float rim=exp(-abs(disc)*18.);
  vec2 sky=screen*resolution/2.;
  float star=smoothstep(.995,1.,noise(floor(sky)))*(1.-smoothstep(.03,.48,length(fract(sky)-.5)));
  vec3 color=vec3(.046,.046,.042)+star*(.54+.24*sin(tick+sky.y));
  color+=vec3(.52,.27,.115)*rim*.58;
  if(disc>0.){
    // Rationalised near root avoids precision loss on mobile GPUs.
    vec3 p=vec3(0.,0.,1.+height)+d*c/(-b+sqrt(disc));
    float lat=radians(latitude);
    vec3 point=vec3(p.x,p.y*cos(lat)+p.z*sin(lat),p.z*cos(lat)-p.y*sin(lat));
    vec2 ll=vec2(longitude+degrees(atan(point.x,point.z)),degrees(asin(clamp(point.y,-1.,1.))));
    vec2 uv=ll/vec2(360.,180.)+.5;
    vec3 tex=texture2D(world,uv).rgb;
    vec2 delta=ll-home;
    tex=detail(region,tex,delta,32.,smoothstep(.26,.46,progress));
    tex=detail(hills,tex,delta,5.,smoothstep(.43,.58,progress));
    tex=detail(valley,tex,delta,.8,smoothstep(.56,.72,progress));
    tex=detail(city,tex,delta,.135,smoothstep(.69,.87,progress));
    float close=smoothstep(.28,.59,progress);
    float light=dot(normalize(vec3(.73,.48,.52)),p);
    float facing=clamp(dot(-d,p),0.,1.);
    float edge=pow(1.-facing,2.7);
    vec3 grade=mix(vec3(dot(tex,vec3(.23,.62,.15))),tex,.74);
    grade=pow(max(grade,vec3(.001)),vec3(.8))*vec3(1.12,1.03,.93);
    color=grade*mix(.19+1.13*smoothstep(-.23,.97,light),1.18,close);
    color+=vec3(.92,.59,.34)*edge*(.52+.45*light)+vec3(.07,.105,.15)*pow(1.-facing,1.32);
    vec2 lines=abs(fract(ll/15.+.5)-.5)/max(fwidth(ll/15.),vec2(.00001));
    color+=vec3(.21,.18,.14)*(1.-smoothstep(.05,.76,min(lines.x,lines.y)))*(1.-nearView)*facing;
    color=mix(color,vec3(.96,.50,.26),.44*rim*(1.-close));
    // A location beacon stays attached to the coordinates while the globe spins.
    float dist=length(delta*vec2(.902,1.))*resolution.y/height*.017453/field;
    float r=4.+mod(tick*10.,22.);
    float ring=(1.-smoothstep(.25,1.3,abs(dist-r)))*(1.-r/27.);
    color=mix(color,vec3(1.,.97,.9),max(1.-smoothstep(5.,6.,dist),ring));
    color=mix(color,vec3(1.,.25,.065),1.-smoothstep(3.,4.,dist));
  }
  // The satellite traces the near side of the orbit, then passes behind Earth.
  if(progress<.245){
    vec2 orbit=mat2(.93358,-.35837,.35837,.93358)*xy/min(1.,aspect);
    orbit.y*=3.2;
    float radius=.53;
    float band=abs(length(orbit)-radius)/max(.0001,fwidth(length(orbit)));
    float phase=tick*.39+4.45;
    float satellite=length((orbit-radius*vec2(cos(phase),sin(phase)))*vec2(1.,.3125));
    float front=disc<0. || orbit.y<0. ? 1. : 0.;
    float fade=front*(1.-smoothstep(.015,.245,progress));
    color=mix(color,vec3(1.,.58,.37),fade*.6*(1.-smoothstep(.02,.82,band)));
    color+=fade*vec3(1.,.28,.075)*(.35*exp(-satellite*93.)+1.-smoothstep(.004,.0065,satellite));
  }
  color*=1.-.4*smoothstep(.3,.74,length(screen-.5));
  gl_FragColor=vec4(color,1.);
}`;

export async function makePlanet(canvas,draw){
  const loader=new TextureLoader();
  const maps=[];
  const names=['world','region','hills','valley','city'];
  const scene=new Scene(), camera=new OrthographicCamera(-1,1,1,-1,0,2);
  const uniforms={resolution:{value:new Vector2()},progress:{value:0},longitude:{value:0},latitude:{value:0},tick:{value:0}};
  let renderer,geo,material,disposed=false;
  function dispose(){
    disposed=true;
    maps.forEach(map=>map.dispose());
    geo?.dispose();
    material?.dispose();
    renderer?.dispose();
  }
  try {
    await Promise.all(names.map(async name=>{
      const map=await loader.loadAsync(assetUrl('images/earth/'+name+'.webp'));
      if(disposed){map.dispose();return}
      if(name==='world') map.wrapS=RepeatWrapping;
      maps.push(map);
      uniforms[name]={value:map};
    }));
    const context=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});
    if(!context)throw Error('WebGL unavailable');
    renderer=new WebGLRenderer({canvas,context});
    geo=new PlaneGeometry(2,2);
    material=new ShaderMaterial({uniforms,fragmentShader,
      vertexShader:'varying vec2 screen; void main(){ screen=uv; gl_Position=vec4(position.xy,0.,1.); }'});
    scene.add(new Mesh(geo,material));
    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      const ratio=Math.min(1.6,devicePixelRatio,1760/Math.max(w,h));
      renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
      uniforms.resolution.value.set(w,h);
      draw();
    }
    const observer=new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    return {
      render(progress,rotation,time){
        const free=1-Math.min(1,progress/.255);
        uniforms.progress.value=progress;
        uniforms.longitude.value=91.884+(rotation-32+Math.sin(time*.153)*6)*free*free;
        uniforms.latitude.value=25.57-7*free*free;
        uniforms.tick.value=time;
        renderer.render(scene,camera);
      },
      destroy(){observer.disconnect();dispose()}
    };
  } catch(error){dispose();throw error}
}
