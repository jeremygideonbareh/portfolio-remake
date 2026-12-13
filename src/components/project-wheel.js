import {
  BufferGeometry, Float32BufferAttribute, InstancedBufferAttribute, InstancedMesh,
  Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight, Mesh, MeshStandardMaterial,
  Object3D, PerspectiveCamera, Raycaster, Scene, ShaderMaterial, SRGBColorSpace,
  TextureLoader, TorusGeometry, Vector2, WebGLRenderer,
} from 'three';

// One draw for the whole vinyl fan. Curved subdivided sectors keep small category EPs
// (5–10 tracks) perfectly round with concentric vinyl grooves, while sampling each
// project's exact cell in the global 59-project atlas.
function fan(cells, map, atlasRows) {
  const count = cells.length;
  const halfAngle = (Math.PI / count) * (count <= 12 ? 0.965 : 0.94);
  const segs = Math.max(1, Math.min(18, Math.ceil(64 / count)));
  const rIn = 0.435;
  const rOut = 1.0;
  const zBack = -0.135;

  const vertices = [], uv = [], surfaces = [];
  const pushQuad = (a, b, c, d, uva, uvb, uvc, uvd, side) => {
    vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
    uv.push(...uva, ...uvb, ...uvc, ...uva, ...uvc, ...uvd);
    for (let k = 0; k < 6; k++) surfaces.push(side);
  };
  const pt = (r, a, z) => [Math.sin(a) * r, Math.cos(a) * r, z];
  const uvMap = (r, u) => [u, (r - rIn) / (rOut - rIn)];

  for (let s = 0; s < segs; s++) {
    const t0 = s / segs;
    const t1 = (s + 1) / segs;
    const a0 = -halfAngle + t0 * halfAngle * 2;
    const a1 = -halfAngle + t1 * halfAngle * 2;

    const fIn0 = pt(rIn, a0, 0), fIn1 = pt(rIn, a1, 0);
    const fOut0 = pt(rOut, a0, 0), fOut1 = pt(rOut, a1, 0);
    const bIn0 = pt(rIn, a0, zBack), bIn1 = pt(rIn, a1, zBack);
    const bOut0 = pt(rOut, a0, zBack), bOut1 = pt(rOut, a1, zBack);

    // Front face (side 0) — sample center band of project screenshot cleanly
    const u0 = 0.14 + t0 * 0.72;
    const u1 = 0.14 + t1 * 0.72;
    pushQuad(fIn0, fIn1, fOut1, fOut0, uvMap(rIn, u0), uvMap(rIn, u1), uvMap(rOut, u1), uvMap(rOut, u0), 0);
    // Inner arc wall (side 1)
    pushQuad(fIn1, fIn0, bIn0, bIn1, [u1, 0], [u0, 0], [u0, 0], [u1, 0], 1);
    // Outer arc rim (side 3)
    pushQuad(fOut0, fOut1, bOut1, bOut0, [u0, 1], [u1, 1], [u1, 1], [u0, 1], 3);
    // Back face (side 5)
    pushQuad(bOut0, bOut1, bIn1, bIn0, [u0, 1], [u1, 1], [u1, 0], [u0, 0], 5);

    // Left & right radial side walls on first/last segment
    if (s === 0) {
      pushQuad(fIn0, fOut0, bOut0, bIn0, [0, 0], [0, 1], [0, 1], [0, 0], 4);
    }
    if (s === segs - 1) {
      pushQuad(fOut1, fIn1, bIn1, bOut1, [1, 1], [1, 0], [1, 0], [1, 1], 2);
    }
  }

  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(vertices, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geo.setAttribute('surface', new Float32BufferAttribute(surfaces, 1));
  geo.computeVertexNormals();

  const atlas = cells.flatMap((i) => [i % 6, atlasRows - 1 - Math.floor(i / 6)]);
  const order = cells.map((_, i) => i / Math.max(1, count));
  geo.setAttribute('cell', new InstancedBufferAttribute(new Float32Array(atlas), 2));
  geo.setAttribute('lift', new InstancedBufferAttribute(new Float32Array(count), 1));
  geo.setAttribute('order', new InstancedBufferAttribute(new Float32Array(order), 1));

  const mat = new ShaderMaterial({
    uniforms: {
      atlas: { value: map },
      rows: { value: atlasRows },
      accent: { value: new Color('#f53d17') },
      reveal: { value: 1 },
      dense: { value: count <= 14 ? 1 : 0 },
    },
    vertexShader: `
      attribute vec2 cell;
      attribute float surface, lift, order;
      varying vec2 tex, local;
      varying float wall, light, raised, depth, seq;
      uniform float rows;
      void main() {
        local = uv;
        tex = (cell + vec2(uv.x, .02 + uv.y*.96)) / vec2(6., rows);
        wall = surface;
        depth = 1. + position.z / .135;
        raised = lift;
        seq = order;
        vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * normal);
        light = max(dot(n, normalize(vec3(-.55,.8,.75))),0.);
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D atlas;
      uniform vec3 accent;
      uniform float reveal, dense;
      varying vec2 tex, local;
      varying float wall, light, raised, depth, seq;
      void main() {
        vec3 metal = vec3(.085,.078,.067) + light*.35;
        vec3 edge = mix(metal,accent,smoothstep(.3,.85,raised));
        vec3 color = edge*(.12 + .88*depth*depth);
        if(wall<.5) {
          vec3 photo = texture2D(atlas,tex).rgb;
          photo *= (.66 + .30*local.y + raised*.36);
          // Concentric vinyl micro-grooves + subtle specular band, stronger on small EPs and while emerging
          float grooves = .5 + .5*sin(local.y * 155.);
          float sheen = pow(max(0., 1. - abs(local.x - .52)*2.4), 3.0) * .16;
          vec3 vinyl = vec3(.072,.068,.064) + grooves*.028 + sheen + light*.11;
          float sectorVis = smoothstep(seq * .72, seq * .72 + .28, reveal);
          // Subtle radial divider hairlines inside wide EP sectors
          float trackLine = dense * (1. - smoothstep(.0, .012, abs(fract(local.y * 3.) - .5))) * .12;
          color = mix(vinyl, photo * (1. - grooves * (.035 + .035 * dense)) + sheen * .45 - trackLine, sectorVis);
          if(local.y>.976 || local.y<.016) color = edge;
          if(raised>.7 && local.y>.916) color = accent;
        } else if(depth>.92) color = edge*1.65;
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  return mesh;
}

export function createWheel(dial, cells, atlas, state, atlasTotal = cells.length) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!context) return;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  canvas.setAttribute('aria-hidden', 'true');
  canvas.className = 'wheel-gl';
  const scene = new Scene(), body = new Group();
  const camera = new PerspectiveCamera(35, 1, 0.1, 10);
  camera.position.z = 4.1;
  scene.add(body);
  const key = new DirectionalLight(0xfff4dc, 3);
  key.position.set(-2, 3, 3);
  scene.add(key, new HemisphereLight(0xfff8ee, 0x514a47, 1.75));
  function metal(geometry, color, z) {
    const part = new Mesh(geometry, new MeshStandardMaterial({ color, roughness: 0.37, metalness: 0.42 }));
    part.position.z = z;
    body.add(part);
    return part;
  }
  const hubDisc = metal(new CylinderGeometry(0.414, 0.425, 0.15, 96), 0x221f1c, -0.02);
  hubDisc.rotation.x = Math.PI / 2;
  metal(new TorusGeometry(0.403, 0.007, 8, 100), 0xaba299, 0.054);
  metal(new TorusGeometry(0.369, 0.003, 6, 100), 0x82766b, 0.058);
  const rimRing = metal(new TorusGeometry(0.415, 0.009, 8, 100), 0xf53d17, -0.044);

  const atlasRows = Math.ceil(atlasTotal / 6);
  let ready = false, visible = false, disposed = false, frame = 0, time = 0;
  let rotation = state.rotation, energy = 0, phase = 0, direction = 1;
  let currentCells = cells;
  let blades = null;
  let lifts = null;
  let count = cells.length;
  let step = (2 * Math.PI) / count;

  const map = new TextureLoader().load(atlas, () => {
    if (disposed) return;
    ready = true;
    request();
  }, undefined, dispose);
  map.colorSpace = SRGBColorSpace;

  function mountBlades(nextCells, labelHex = '#f53d17', accentHex = '#f53d17') {
    if (blades) {
      body.remove(blades);
      blades.geometry.dispose();
      blades.material.dispose();
      blades.dispose();
    }
    currentCells = nextCells;
    count = nextCells.length;
    step = (2 * Math.PI) / count;
    blades = fan(nextCells, map, atlasRows);
    blades.material.uniforms.accent.value.set(accentHex);
    // Keep center hub satin obsidian so TRACK / 01 / OF N stays crisp on every edition;
    // tint the bevelled spindle ring with the edition's label accent!
    hubDisc.material.color.set('#1f1c19');
    rimRing.material.color.set(labelHex);
    body.add(blades);
    lifts = blades.geometry.attributes.lift;
    rotation = state.rotation;
    energy = 0;
    request();
  }
  mountBlades(cells);

  const pose = new Object3D();
  const pointer = new Vector2(), ray = new Raycaster();
  const tilt = new Vector2();
  const size = new ResizeObserver(() => {
    const pixels = Math.min(1780, Math.ceil(dial.clientWidth * 1.28 * Math.min(devicePixelRatio, 2)));
    if (pixels > 0) renderer.setSize(pixels, pixels, false);
    request();
  });
  const viewport = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; request(); }, { rootMargin: '100px' });
  size.observe(dial);
  viewport.observe(dial);
  dial.prepend(canvas);
  canvas.addEventListener('webglcontextlost', dispose);

  function request() {
    if (!disposed && ready && visible && !frame) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (!visible || disposed || !blades) return;
    const dt = Math.min(0.05, (now - time) / 1000);
    time = now;
    const raised = state.raised;
    const t = state.entry + (1 - state.entry) * raised, exiting = state.exit * (1 - raised);
    const change = (state.rotation - rotation) * Math.PI / 180;
    rotation = state.rotation;
    if (Math.abs(change) > 0.0001) direction = Math.sign(change);
    const speed = Math.min(1, Math.abs(change) / Math.max(0.001, dt) / 3.2);
    energy = state.motion ? Math.min(1, energy * Math.exp(-2.65 * dt) + speed * dt * 12) : 0;
    phase += direction * dt * (4.5 + energy * 3.2);
    const k = state.motion ? 1 - Math.exp(-14 * dt) : 1;
    tilt.lerp(state.pointer, k);
    let moving = Math.abs(tilt.x - state.pointer.x) + Math.abs(tilt.y - state.pointer.y) > 0.001;
    const pulse = Math.sin(Math.PI * t);
    const liftWave = state.motion ? Math.sin(Math.PI * raised) : 0;
    const amplitude = (energy * (0.28 + 0.72 * raised) + liftWave * 0.65) * 0.4;
    moving ||= energy > 0.005;
    blades.material.uniforms.reveal.value = state.reveal ?? 1;
    body.scale.setScalar(0.53 + 0.47 * t + 0.215 * pulse - 0.16 * exiting - 0.045 * raised);
    body.rotation.set(-1.32 + 0.77 * t - 0.35 * exiting + tilt.y * 0.19 - 0.41 * raised - 0.06 * liftWave, tilt.x * 0.35 + 0.28 * (1 - t) + liftWave * 0.18, 0);
    dial.style.setProperty('--hub-scale', String(Math.min(1, body.scale.x * Math.cos(body.rotation.x) / 0.88)));
    blades.rotation.z = -state.rotation * Math.PI / 180 + 2.7 * (1 - t) + 0.48 * exiting;
    const liftScaleX = count <= 12 ? 0.07 : 0.54;
    for (let i = 0; i < count; i++) {
      const radians = -step * i;
      const distance = Math.abs(i - state.over);
      const over = Math.min(distance, count - distance);
      const target = i === state.current ? 1 : state.over < 0 ? 0 : over === 0 ? 0.87 : over === 1 ? 0.34 : over === 2 ? 0.13 : 0;
      const lift = lifts.getX(i) + (target - lifts.getX(i)) * k;
      lifts.setX(i, lift);
      if (Math.abs(target - lift) > 0.001) moving = true;
      const ripple = pulse * (0.5 + 0.5 * Math.cos(radians * 3 + t * 10));
      const near = Math.max(0, -Math.cos(radians + blades.rotation.z));
      const arc = radians + blades.rotation.z;
      const wave = amplitude * (0.72 * Math.sin(arc * 3 + phase) + 0.28 * Math.sin(arc * 5 + phase * 1.4));
      const stretch = 1 + (0.21 - 0.14 * near) * lift + 0.10 * ripple + 0.096 * wave;
      pose.rotation.set(-lift * 0.14 + wave * 0.09, 0, radians, 'ZXY');
      pose.scale.set(1 + lift * liftScaleX - 0.04 * raised, stretch, 1 + raised * 0.68);
      pose.position.set(0, 0, (0.41 - 0.15 * near) * lift + 0.18 * ripple + 0.205 * wave);
      pose.updateMatrix();
      blades.setMatrixAt(i, pose.matrix);
    }
    lifts.needsUpdate = true;
    blades.instanceMatrix.needsUpdate = true;
    blades.boundingSphere = null;
    renderer.render(scene, camera);
    dial.classList.add('has-depth');
    if (moving) request();
  }
  function hit(event) {
    if (!ready || !visible || !blades) return;
    const r = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - r.left) / r.width) * 2 - 1, 1 - ((event.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(pointer, camera);
    return ray.intersectObject(blades, false)[0]?.instanceId;
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    size.disconnect();
    viewport.disconnect();
    canvas.removeEventListener('webglcontextlost', dispose);
    canvas.remove();
    dial.classList.remove('has-depth');
    for (const mesh of body.children) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    blades?.dispose();
    map.dispose();
    renderer.dispose();
  }
  return {
    request,
    hit,
    dispose,
    setEdition: mountBlades,
    kickWave(amount = 0.85) {
      if (!state.motion) return;
      energy = Math.max(energy, amount);
      request();
    },
  };
}
