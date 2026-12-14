import { WebGLRenderer, Scene, OrthographicCamera, PlaneGeometry, Mesh, ShaderMaterial, TextureLoader, Vector2, RepeatWrapping, DataTexture } from 'three';
import {assetUrl} from '../pages/helpers.js';

// Intersect each camera ray with a unit sphere. Every level uses the same
// geographic coordinates, switching to a precision tangent plane on final approach
// so mobile 32-bit floats stay crisp down to individual Shillong rooftops.
const fragmentShader=`
precision highp float;
uniform sampler2D world, region, hills, valley, city, district, houses;
uniform vec2 resolution;
uniform float progress, longitude, latitude, tick;
varying vec2 screen;
const float PI=3.14159265;
const vec2 home=vec2(91.884,25.57);
const float COS_HOME=0.902059;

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
  float u=clamp((progress-.04)/.94,0.,1.);
  float t=mix(u,u*u*(3.-2.*u),.4);
  float nearView=smoothstep(.02,.25,progress);
  float height=2.32*exp(-10.87*t);
  vec2 xy=(screen-.5)*vec2(aspect,1.);
  xy-=mix(aspect>1.05?vec2(.128*aspect,0.):vec2(0.,.06),vec2(0.),nearView);
  float field=mix(.86/min(1.,aspect),1.19/max(1.,aspect),smoothstep(.4,.93,progress));
  vec3 d=normalize(vec3(xy*field,-1.));
  float onePlusH=1.+height;
  float r2=dot(d.xy,d.xy);
  float b=d.z*onePlusH;
  float c=height*(2.+height);
  // Algebraically equivalent to b*b - c without catastrophic cancellation at small height.
  float disc=1.-r2*onePlusH*onePlusH;
  float rim=exp(-abs(disc)*18.);
  vec2 sky=screen*resolution/2.;
  float star=smoothstep(.995,1.,noise(floor(sky)))*(1.-smoothstep(.03,.48,length(fract(sky)-.5)));
  vec3 color=vec3(.046,.046,.042)+star*(.54+.24*sin(tick+sky.y));
  color+=vec3(.52,.27,.115)*rim*.58;
  if(disc>0.){
    float rayT=c/(-b+sqrt(disc));
    vec2 pxy=d.xy*rayT;
    vec3 p=vec3(pxy,onePlusH+d.z*rayT);
    float lat=radians(latitude);
    vec3 point=vec3(p.x,p.y*cos(lat)+p.z*sin(lat),p.z*cos(lat)-p.y*sin(lat));
    vec2 ll=vec2(longitude+degrees(atan(point.x,point.z)),degrees(asin(clamp(point.y,-1.,1.))));
    vec2 uv=ll/vec2(360.,180.)+.5;
    vec3 tex=texture2D(world,uv).rgb;
    vec2 deltaFar=ll-home;
    vec2 deltaFine=vec2(degrees(pxy.x)/COS_HOME,degrees(pxy.y));
    vec2 delta=mix(deltaFar,deltaFine,smoothstep(.24,.30,progress));
    tex=detail(region,tex,delta,32.,smoothstep(.18,.34,progress));
    tex=detail(hills,tex,delta,5.,smoothstep(.32,.45,progress));
    tex=detail(valley,tex,delta,.8,smoothstep(.45,.58,progress));
    tex=detail(city,tex,delta,.135,smoothstep(.58,.70,progress));
    tex=detail(district,tex,delta,.025,smoothstep(.69,.81,progress));
    tex=detail(houses,tex,delta,.0045,smoothstep(.80,.91,progress));
    float close=smoothstep(.28,.59,progress);
    float rooftop=smoothstep(.78,.95,progress);
    float light=dot(normalize(vec3(.73,.48,.52)),p);
    float facing=clamp(dot(-d,p),0.,1.);
    float edge=pow(1.-facing,2.7);
    vec3 luma=vec3(dot(tex,vec3(.23,.62,.15)));
    vec3 grade=mix(luma,tex,mix(.74,1.04,rooftop));
    grade=pow(max(grade,vec3(.001)),vec3(mix(.8,.95,rooftop)));
    vec3 split=mix(vec3(.090,.129,.149),vec3(1.,.710,.541),smoothstep(.12,.88,luma.x));
    grade=mix(grade*vec3(1.12,1.03,.93),clamp((grade-.5)*1.06+.5,0.,1.)*mix(vec3(1.),split*1.12,.14),rooftop);
    color=grade*mix(.19+1.13*smoothstep(-.23,.97,light),mix(1.18,1.03,rooftop),close);
    color+=vec3(.92,.59,.34)*edge*(.52+.45*light)+vec3(.07,.105,.15)*pow(1.-facing,1.32);
    vec2 lines=abs(fract(ll/15.+.5)-.5)/max(fwidth(ll/15.),vec2(.00001));
    color+=vec3(.21,.18,.14)*(1.-smoothstep(.05,.76,min(lines.x,lines.y)))*(1.-nearView)*facing;
    color=mix(color,vec3(.96,.50,.26),.44*rim*(1.-close));
    // A location beacon stays attached to the coordinates while the globe spins,
    // then opens into a soft ring as rooftops come into focus.
    float dist=length(delta*vec2(COS_HOME,1.))*resolution.y/height*.017453/field;
    float r=4.+mod(tick*10.,22.);
    float ring=(1.-smoothstep(.25,1.3,abs(dist-r)))*(1.-r/27.);
    float pinFade=1.-.78*rooftop;
    color=mix(color,vec3(1.,.97,.9),max((1.-smoothstep(5.,6.,dist))*pinFade,ring*(1.-.45*rooftop)));
    color=mix(color,vec3(1.,.25,.065),(1.-smoothstep(3.,4.,dist))*pinFade);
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
  color*=1.-.36*smoothstep(.32,.78,length(screen-.5));
  gl_FragColor=vec4(color,1.);
}`;

export async function makePlanet(canvas,draw){
  const loader=new TextureLoader();
  const maps=[];
  const names=['world','region','hills','valley','city','district','houses'];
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
    const context=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});
    if(!context)throw Error('WebGL unavailable');
    renderer=new WebGLRenderer({canvas,context});
    const maxAniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    const blank=new DataTexture(new Uint8Array([12,12,10,255]),1,1);
    blank.needsUpdate=true;
    maps.push(blank);
    for(const name of names) uniforms[name]={value:blank};
    const worldMap=await loader.loadAsync(assetUrl('images/earth/world.webp'));
    if(disposed){worldMap.dispose();return}
    worldMap.wrapS=RepeatWrapping;
    worldMap.anisotropy=maxAniso;
    maps.push(worldMap);
    uniforms.world.value=worldMap;
    geo=new PlaneGeometry(2,2);
    material=new ShaderMaterial({uniforms,fragmentShader,
      vertexShader:'varying vec2 screen; void main(){ screen=uv; gl_Position=vec4(position.xy,0.,1.); }'});
    scene.add(new Mesh(geo,material));
    function resize(){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      const ratio=Math.min(1.8,devicePixelRatio,2048/Math.max(w,h));
      renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
      uniforms.resolution.value.set(w,h);
      draw();
    }
    const observer=new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    // Stream deeper zoom layers in the background so the globe renders immediately.
    for(const name of names.slice(1)){
      loader.loadAsync(assetUrl('images/earth/'+name+'.webp')).then(map=>{
        if(disposed){map.dispose();return}
        map.anisotropy=maxAniso;
        maps.push(map);
        uniforms[name].value=map;
        draw();
      }).catch(()=>{});
    }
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
