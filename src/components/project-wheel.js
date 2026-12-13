import {
  BufferGeometry, Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh,
  Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial,
  Object3D, PerspectiveCamera, Raycaster, Scene, ShaderMaterial, SRGBColorSpace,
  TextureLoader, TorusGeometry, Vector2, WebGLRenderer,
} from 'three';

// One draw for the whole fan. The front of each solid samples the centre of
// its own project photograph. The rim and walls catch light independently.
function fan(cells, map) {
  const count = cells.length;
  const slope = Math.tan(Math.PI / count) * .94;
  const vertices = [], uv = [], surfaces = [];
  const face = (a,b,c,d,side) => {
    for (const p of [a,b,c,a,c,d]) {
      vertices.push(...p);
      uv.push(.5 + p[0], (p[1]-.435)/.565);
      surfaces.push(side);
    }
  };
  const point = (r,side,z) => [side*r*slope, r, z];
  const a=point(.435,-1,0), b=point(.435,1,0), c=point(1,1,0), d=point(1,-1,0);
  const e=point(.435,-1,-.135), f=point(.435,1,-.135), g=point(1,1,-.135), h=point(1,-1,-.135);
  face(a,b,c,d,0);
  face(b,a,e,f,1);
  face(c,b,f,g,2);
  face(d,c,g,h,3);
  face(a,d,h,e,4);
  face(h,g,f,e,5);
  const geo = new BufferGeometry();
  geo.setAttribute('position',new Float32BufferAttribute(vertices,3));
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
  geo.setAttribute('surface',new Float32BufferAttribute(surfaces,1));
  geo.computeVertexNormals();
  const rows = Math.ceil(count/6);
  const atlas = cells.flatMap(i=>[i%6, rows-1-Math.floor(i/6)]);
  geo.setAttribute('cell',new InstancedBufferAttribute(new Float32Array(atlas),2));
  geo.setAttribute('lift',new InstancedBufferAttribute(new Float32Array(count),1));
  const mat = new ShaderMaterial({
    uniforms:{atlas:{value:map}, rows:{value:rows}, accent:{value:new Color('#ff4b20')}},
    vertexShader:`
      attribute vec2 cell;
      attribute float surface, lift;
      varying vec2 tex, local;
      varying float wall, light, raised, depth;
      uniform float rows;
      void main() {
        local = uv;
        tex = (cell + vec2(uv.x, .02 + uv.y*.96)) / vec2(6., rows);
        wall = surface;
        depth = 1. + position.z / .135;
        raised = lift;
        vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        light = max(dot(n, normalize(vec3(-.55,.8,.75))),0.);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      uniform vec3 accent;
      varying vec2 tex, local;
      varying float wall, light, raised, depth;
      void main() {
        vec3 metal = vec3(.085,.078,.067) + light*.35;
        vec3 edge = mix(metal,accent,smoothstep(.3,.85,raised));
        vec3 color = edge*(.12 + .88*depth*depth);
        if(wall<.5) {
          color = texture2D(atlas,tex).rgb;
          color *= (.64 + .32*local.y + raised*.38);
          if(local.y>.976 || local.y<.016) color = edge;
          if(raised>.7 && local.y>.916) color = accent;
        } else if(depth>.92) color = edge*1.65;
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new InstancedMesh(geo,mat,count);
  mesh.frustumCulled=false;
  return mesh;
}

export function createWheel(dial, cells, atlas, state) {
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context) return;
  const renderer=new WebGLRenderer({canvas,context,alpha:true,antialias:true});
  canvas.setAttribute('aria-hidden','true');
  canvas.className='wheel-gl';
  const scene=new Scene(), body=new Group();
  const camera=new PerspectiveCamera(35,1,.1,10);
  camera.position.z=4.1;
  scene.add(body);
  const key=new DirectionalLight(0xfff4dc,3);
  key.position.set(-2,3,3);
  scene.add(key,new HemisphereLight(0xfff8ee,0x514a47,1.75));
  function metal(geometry,color,z) {
    const part=new Mesh(geometry,new MeshStandardMaterial({color,roughness:.37,metalness:.42}));
    part.position.z=z;
    body.add(part);
    return part;
  }
  metal(new CylinderGeometry(.414,.425,.15,96),0x221f1c,-.02).rotation.x=Math.PI/2;
  metal(new TorusGeometry(.403,.007,8,100),0xaba299,.054);
  metal(new TorusGeometry(.369,.003,6,100),0x82766b,.058);
  metal(new TorusGeometry(.415,.009,8,100),0xf04b1c,-.044);

  let ready=false, visible=false, disposed=false, frame=0, time=0;
  let rotation=state.rotation, energy=0, phase=0, direction=1;
  const map=new TextureLoader().load(atlas,()=>{
    if(disposed) return;
    ready=true;
    request();
  },undefined,dispose);
  map.colorSpace=SRGBColorSpace;
  const blades=fan(cells,map);
  body.add(blades);
  const count=cells.length, step=2*Math.PI/count;
  const pose=new Object3D(), lifts=blades.geometry.attributes.lift;
  const pointer=new Vector2(), ray=new Raycaster();
  const tilt=new Vector2();
  const size=new ResizeObserver(()=>{
    const pixels=Math.min(1780,Math.ceil(dial.clientWidth*1.28*Math.min(devicePixelRatio,2)));
    if(pixels>0) renderer.setSize(pixels,pixels,false);
    request();
  });
  const viewport=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;request()},{rootMargin:'100px'});
  size.observe(dial);
  viewport.observe(dial);
  dial.prepend(canvas);
  canvas.addEventListener('webglcontextlost',dispose);
  function request() {
    if(!disposed && ready && visible && !frame) frame=requestAnimationFrame(draw);
  }
  function draw(now) {
    frame=0;
    if(!visible || disposed) return;
    const dt=Math.min(.05,(now-time)/1000);
    time=now;
    const raised=state.raised;
    const t=state.entry+(1-state.entry)*raised, exiting=state.exit*(1-raised);
    // A passing crest propagates around the individual solids. Flicks drive
    // the amplitude, which decays after the rotor stops without an idle loop.
    const change=(state.rotation-rotation)*Math.PI/180;
    rotation=state.rotation;
    if(Math.abs(change)>.0001)direction=Math.sign(change);
    const speed=Math.min(1,Math.abs(change)/Math.max(.001,dt)/3.2);
    energy=state.motion?Math.min(1,energy*Math.exp(-2.65*dt)+speed*dt*12):0;
    phase+=direction*dt*(4.5+energy*3.2);
    const k=state.motion?1-Math.exp(-14*dt):1;
    tilt.lerp(state.pointer,k);
    let moving=Math.abs(tilt.x-state.pointer.x)+Math.abs(tilt.y-state.pointer.y)>.001;
    // From an edge-on stack into a readable face, with a brief overshoot.
    const pulse=Math.sin(Math.PI*t);
    const liftWave=state.motion?Math.sin(Math.PI*raised):0;
    const amplitude=(energy*(.28+.72*raised)+liftWave*.65)*.4;
    moving ||= energy>.005;
    body.scale.setScalar(.53+.47*t+.215*pulse-.16*exiting-.045*raised);
    body.rotation.set(-1.32+.77*t-.35*exiting+tilt.y*.19-.41*raised-.06*liftWave,tilt.x*.35+.28*(1-t)+liftWave*.18,0);
    dial.style.setProperty('--hub-scale',String(Math.min(1,body.scale.x*Math.cos(body.rotation.x)/.88)));
    blades.rotation.z=-state.rotation*Math.PI/180+2.7*(1-t)+.48*exiting;
    for(let i=0;i<count;i++) {
      const radians=-step*i;
      const distance=Math.abs(i-state.over);
      const over=Math.min(distance,count-distance);
      const target=i===state.current?1:state.over<0?0:over===0?.87:over===1?.34:over===2?.13:0;
      const lift=lifts.getX(i)+(target-lifts.getX(i))*k;
      lifts.setX(i,lift);
      if(Math.abs(target-lift)>.001) moving=true;
      const ripple=pulse*(.5+.5*Math.cos(radians*3+t*10));
      // Give raised tiles on the near edge room inside the camera frustum.
      const near=Math.max(0,-Math.cos(radians+blades.rotation.z));
      const arc=radians+blades.rotation.z;
      const wave=amplitude*(.72*Math.sin(arc*3+phase)+.28*Math.sin(arc*5+phase*1.4));
      const stretch=1+(.21-.14*near)*lift+.10*ripple+.096*wave;
      pose.rotation.set(-lift*.14+wave*.09,0,radians,'ZXY');
      pose.scale.set(1+lift*.54-.07*raised,stretch,1+raised*.68);
      pose.position.set(0,0,(.41-.15*near)*lift+.18*ripple+.205*wave);
      pose.updateMatrix();
      blades.setMatrixAt(i,pose.matrix);
    }
    lifts.needsUpdate=true;
    blades.instanceMatrix.needsUpdate=true;
    blades.boundingSphere=null;
    renderer.render(scene,camera);
    dial.classList.add('has-depth');
    if(moving) request();
  }
  function hit(event) {
    if(!ready || !visible) return;
    const r=canvas.getBoundingClientRect();
    pointer.set((event.clientX-r.left)/r.width*2-1,1-(event.clientY-r.top)/r.height*2);
    ray.setFromCamera(pointer,camera);
    return ray.intersectObject(blades,false)[0]?.instanceId;
  }
  function dispose() {
    if(disposed) return;
    disposed=true;
    cancelAnimationFrame(frame);
    size.disconnect();
    viewport.disconnect();
    canvas.removeEventListener('webglcontextlost',dispose);
    canvas.remove();
    dial.classList.remove('has-depth');
    for(const mesh of body.children) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    blades.dispose();
    map.dispose();
    renderer.dispose();
  }
  return {request, hit, dispose};
}
