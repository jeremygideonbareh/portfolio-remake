// The pop-up book, drawn with three.js. Folding and paper shader adapted from
// github.com/Dksie09/unfold, MIT License, Copyright (c) 2026 Dakshi (tools/story/LICENSE-unfold.txt).
import {
  DataTexture, BufferAttribute, BufferGeometry, Color, DoubleSide, FrontSide, Group, LinearFilter, LinearMipmapLinearFilter, LinearSRGBColorSpace,
  Mesh, NoColorSpace, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Texture, Vector3, WebGLRenderer,
} from 'three';
import { Line2 } from 'three/examples/jsm/lines/Line2.js';
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import { N, clamp01, dirOf, floorApex, focusAngle, focusOf, normalOf, pageAngles, roomOpenness, smooth } from './fold.js';
import ROOMS from './rooms.json';

const INK = 0x172e72;
const PAGE_GAP = 0.014;
const RAD = Math.PI / 180;
const mix = (a, b, t) => a + (b - a) * t;

const vertexShader = /* glsl */ `
  varying vec2 vUv; varying vec3 vN;
  void main() { vUv = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const fragmentShader = /* glsl */ `
  uniform sampler2D uTex, uPhoto;
  uniform float uCover, uReveal, uInkAmt, uSeed, uBlankBack, uFlat, uOpacity, uPhotoAmt, uPure;
  uniform vec3 uInk, uPaper, uLight;
  varying vec2 vUv; varying vec3 vN;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
  void main() {
    vec4 t = texture2D(uTex, vec2(vUv.x, 1.0 - vUv.y));
    if (t.a < 0.25) discard;
    float ink = clamp((t.a - 0.502) * 2.0, 0.0, 1.0);
    vec3 wash = t.rgb;
    // Map the interior paper illustrations to cobalt ink on cool paper.
    if (uCover < 0.5) {
      float value = dot(wash, vec3(.2126,.7152,.0722));
      wash = mix(vec3(.015,.16,.82),vec3(.96,.985,1.),smoothstep(.25,1.,value));
    }
    if (!gl_FrontFacing && uBlankBack > 0.5) { ink = 0.0; wash = vec3(1.0); }
    float grain = noise(vUv * 420.0 + uSeed) * 0.6 + noise(vUv * 90.0 - uSeed) * 0.4;
    vec3 col = mix(uPaper * (0.968 + 0.04 * grain), vec3(1.0), uPure);
    col *= mix(vec3(1.0), wash, uReveal);
    float l = abs(dot(normalize(vN), uLight));
    col *= mix(mix(0.82 + 0.18 * l, 0.95 + 0.05 * l, uReveal), 1.0, max(uFlat, uPure));
    float dark = clamp((0.78 - l) / 0.45, 0.0, 1.0) * (1.0 - 0.85 * uReveal) * (1.0 - max(uFlat, uPure));
    float s = (vUv.x + vUv.y * 0.55) * 46.0 + sin(vUv.y * 21.0 + uSeed) * 0.18 + noise(vUv * 30.0) * 0.25;
    col = mix(col, uInk, smoothstep(0.075, 0.025, abs(fract(s) - 0.5)) * dark * 0.3);
    col = mix(col, uInk, ink * uInkAmt);
    if (uPhotoAmt > 0.001) {
      // the drawing wipes across the photo corner to corner, with a torn-paper edge
      float edge = (vUv.x + vUv.y) * 0.5 + (noise(vUv * 9.0) - 0.5) * 0.1 + (noise(vUv * 60.0) - 0.5) * 0.025;
      float cut = uPhotoAmt * 1.2 - 0.1;
      vec3 pic = texture2D(uPhoto, vec2((vUv.x - 0.5) * 0.75 + 0.5, 1.0 - vUv.y)).rgb;
      vec3 rim = mix(col, vec3(1.0), smoothstep(0.03, 0.02, edge - cut));
      col = mix(pic, rim, smoothstep(-0.002, 0.002, edge - cut));
    }
    gl_FragColor = vec4(col, uOpacity);
  }`;

const light = new Vector3(-0.55, 0.7, 0.45).normalize();
const inkCol = new Color().setHex(INK, LinearSRGBColorSpace);

// Bitmaps decode off the main thread and can be shrunk for phones. Older Safari mixes the
// colour with the alpha when it makes them, so it gets plain images.
const useBitmaps = (() => {
  const safari = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);
  const v = Number(navigator.userAgent.match(/Version\/(\d+)/)?.[1] || 0);
  return 'createImageBitmap' in window && !(safari && v < 17);
})();

async function loadTexture(url, aniso, scale) {
  let img;
  if (useBitmaps) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`story image missing: ${url}`);
    const blob = await res.blob();
    const opts = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
    img = await createImageBitmap(blob, opts);
    if (scale < 1) {
      const w = Math.round(img.width * scale), h = Math.round(img.height * scale);
      img.close();
      img = await createImageBitmap(blob, { ...opts, resizeWidth: w, resizeHeight: h, resizeQuality: 'high' });
    }
  } else {
    img = new Image();
    img.src = url;
    await img.decode();
  }
  const t = new Texture(img);
  t.colorSpace = NoColorSpace;
  t.flipY = false; // the shader reads pictures top row first
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
}

function wobbleRect(seed) {
  const c = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]];
  const out = [];
  for (let s = 0; s < 4; s++) {
    const [x1, y1] = c[s], [x2, y2] = c[s + 1];
    for (let j = 0; j < 16; j++) {
      const t = j / 16, q = s * 16 + j;
      const o = 0.004 * (Math.sin(seed * 3.1 + q * 0.7) * 0.6 + Math.sin(seed * 1.7 + q * 1.9) * 0.4);
      out.push(x1 + (x2 - x1) * t - (y2 - y1) * o, y1 + (y2 - y1) * t + (x2 - x1) * o, 0);
    }
  }
  return [...out, out[0], out[1], 0];
}

const STEPS = 12;
function writeEdge(arr, at, a, b, seed) {
  const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz) || 1;
  for (let j = 0; j <= STEPS; j++) {
    const t = j / STEPS, i = (at + j) * 3;
    const o = 0.005 * (Math.sin(seed + j * 0.9) * 0.6 + Math.sin(seed * 2.3 + j * 2.1) * 0.4);
    arr[i] = a[0] + dx * t - (dz / len) * o;
    arr[i + 1] = a[1] + (b[1] - a[1]) * t + 0.002;
    arr[i + 2] = a[2] + dz * t + (dx / len) * o;
  }
}

/**
 * @param canvas
 * @param base    url prefix of the baked drawings
 * @param photo   url of the photo the cover starts as
 * @param onUpdate called when a later room's drawings have arrived
 * @returns {{render: Function, resize: Function, dispose: Function}}
 *
 * Resolves once the cover and the first room are in. The other rooms follow, as blank paper until then.
 */
export async function createBook({ canvas, base, photo, scale = 1, onUpdate }) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = LinearSRGBColorSpace; // colours are passed straight through
  renderer.setClearColor(0x000000, 0);
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const load = (n) => loadTexture(`${base}${n}.webp`, aniso, scale);

  const blank = (a) => { const t = new DataTexture(new Uint8Array([255, 255, 255, a]), 1, 1); t.needsUpdate = true; return t; };
  const blankPage = blank(128), blankPop = blank(0);
  const loadRoom = async (r) => {
    const [left, right, floor, ...pops] = await Promise.all([load(`${r.name}-left`), load(`${r.name}-right`), load(`${r.name}-floor`), ...r.popups.map((_, j) => load(`${r.name}-pop${j}`))]);
    return { left, right, floor, pops };
  };
  const [front, back, photoTex, first] = await Promise.all([load('field-cover'), load('field-cover'), loadTexture(photo, aniso, scale), loadRoom(ROOMS[0])]);
  const rooms = ROOMS.map((r, i) => (i ? { left: blankPage, right: blankPage, floor: blankPage, pops: r.popups.map(() => blankPop) } : first));

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 30);
  const logical = (p) => N - 1 - p;
  const paper = new Color().setRGB(0.992, 0.988, 0.968, LinearSRGBColorSpace);
  const material = (tex, o = {}) => new ShaderMaterial({
    vertexShader, fragmentShader, side: o.side ?? FrontSide, transparent: !!o.transparent,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    uniforms: {
      uCover: {value: tex === front || tex === back ? 1 : 0}, uTex: { value: tex }, uPhoto: { value: photoTex }, uPhotoAmt: { value: 0 }, uPure: { value: 0 }, uReveal: { value: 0 }, uInkAmt: { value: 1 }, uSeed: { value: o.seed ?? 1 },
      uBlankBack: { value: o.blankBack ? 1 : 0 }, uOpacity: { value: 1 }, uFlat: { value: o.flat ?? 0 }, uInk: { value: inkCol }, uPaper: { value: paper }, uLight: { value: light },
    },
  });
  const lineMats = [];
  const line = (positions, width) => {
    const geo = new LineGeometry();
    geo.setPositions(positions);
    const mat = new LineMaterial({ color: INK, linewidth: width, transparent: true });
    mat.color.copy(inkCol);
    lineMats.push(mat);
    const l = new Line2(geo, mat);
    l.frustumCulled = false;
    return l;
  };

  const geoFront = new PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
  const geoBack = new PlaneGeometry(1, 1).rotateY(Math.PI).translate(0.5, 0.5, 0);
  const pages = Array.from({ length: N + 1 }, (_, k) => {
    const g = new Group();
    const f = material(k === N ? front : rooms[logical(k)].right, { seed: k * 2, flat: k === N ? 1 : 0 });
    const b = material(k === 0 ? back : rooms[logical(k - 1)].left, { seed: k * 2 + 1, flat: k === 0 ? 1 : 0 });
    const outline = line(wobbleRect(k + 1), 1.7);
    g.add(new Mesh(geoFront, f), new Mesh(geoBack, b), outline);
    scene.add(g);
    return { g, f, b, outline };
  });
  const floors = Array.from({ length: N }, (_, p) => {
    const geo = new BufferGeometry();
    geo.setAttribute('position', new BufferAttribute(new Float32Array(18), 3));
    geo.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), 2));
    const mat = material(rooms[logical(p)].floor, { side: DoubleSide, seed: 40 + p });
    const mesh = new Mesh(geo, mat);
    mesh.frustumCulled = false;
    const buf = new Float32Array((STEPS + 1) * 6), fold = new Float32Array((STEPS + 1) * 3);
    const edge = line(buf, 1.5), crease = line(fold, 1.3);
    scene.add(mesh, edge, crease);
    return { geo, mat, mesh, edge, crease, buf, fold };
  });
  const pops = Array.from({ length: N }, (_, p) => ROOMS[logical(p)].popups.map((spec, j) => {
    const mat = material(rooms[logical(p)].pops[j], { side: DoubleSide, blankBack: true, seed: 60 + p * 4 + j, flat: 0.85, transparent: true });
    const mesh = new Mesh(new PlaneGeometry(spec.size, spec.size).translate(0, spec.size / 2, 0), mat);
    mesh.renderOrder = 10 + j;
    scene.add(mesh);
    return { spec, mat, mesh, v: 0 };
  }));

  let W = 1, H = 1;
  const target = new Vector3();

  function resize(w, h, dpr) {
    W = w; H = h;
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    lineMats.forEach((m) => m.resolution.set(w, h));
  }

  /**
   * s: { f, open, flat, photo, view:{cx,cy,s} on-screen centre and px per unit, tiltX, tiltY }
   * Returns true while something is still moving on its own (pop-ups rising).
   */
  function render(s, dt) {
    const { f, flat } = s;
    const e = smooth(s.open);
    const phi = pageAngles(f, s.open, flat);
    const lineFade = 1 - smooth((flat - 0.55) / 0.4);
    let busy = false;

    pages.forEach((pg, k) => {
      const n = normalOf(phi[k]);
      // shut: pages stacked like a book. flat: everything behind the painting.
      const off = (k - N / 2) * PAGE_GAP * (1 - e) + (k > 1 ? k * 0.004 * flat : 0);
      pg.g.rotation.y = -phi[k];
      pg.g.position.set(n[0] * off, 0, n[2] * off);
      const rf = k === N ? 1 : focusOf(k, f) * e;
      const rb = k === 0 ? 1 : focusOf(k - 1, f) * e;
      pg.f.uniforms.uReveal.value = rf;
      pg.b.uniforms.uReveal.value = rb;
      pg.f.uniforms.uInkAmt.value = k === N ? 1 : 0.5 + 0.5 * rf;
      pg.b.uniforms.uInkAmt.value = k === 0 ? 1 : 0.5 + 0.5 * rb;
      if (k === N) pg.f.uniforms.uPhotoAmt.value = s.photo;
      if (k === 0) pg.f.uniforms.uPure.value = flat;
      if (k === 1) pg.b.uniforms.uPure.value = flat;
      pg.g.visible = !(flat > 0.98 && k > 1);
      const lo = lineFade * (k === N ? 1 - smooth((s.photo - 0.5) / 0.4) : e > 0.02 || s.photo < 0.4 ? 1 : 0);
      pg.outline.material.opacity = lo;
      pg.outline.visible = lo > 0.01;
    });

    for (let p = 0; p < N; p++) {
      const a = phi[p], b = phi[p + 1], fl = floors[p];
      const A = dirOf(a), B = dirOf(b), P = floorApex(a, b), O = [0, 0, 0];
      const fr = focusOf(p, f) * e;
      const show = s.open > 0.01 && flat < 0.9;
      fl.mesh.visible = show;
      fl.edge.visible = show;
      fl.crease.visible = show;
      if (show) {
        const arr = fl.geo.attributes.position.array;
        [O, A, P, O, P, B].forEach((v, i) => { arr[i * 3] = v[0]; arr[i * 3 + 1] = v[1] + 0.0005; arr[i * 3 + 2] = v[2]; });
        fl.geo.attributes.position.needsUpdate = true;
        fl.geo.computeVertexNormals();
        fl.mat.uniforms.uReveal.value = fr;
        fl.mat.uniforms.uInkAmt.value = 0.5 + 0.5 * fr;
        writeEdge(fl.buf, 0, A, P, p * 3 + 1);
        writeEdge(fl.buf, STEPS + 1, P, B, p * 3 + 2);
        writeEdge(fl.fold, 0, O, P, p * 3 + 3);
        fl.edge.geometry.setPositions(fl.buf);
        fl.crease.geometry.setPositions(fl.fold);
        // the crease only shows while the floor is folded
        fl.edge.material.opacity = smooth((s.open - 0.05) / 0.25) * (1 - smooth(flat * 2));
        fl.crease.material.opacity = fl.edge.material.opacity * (1 - smooth((roomOpenness(phi, p) - 0.7) / 0.25));
      }
      // The pop-ups are drawn for this exact view, so they rise once the room is square.
      const square = roomOpenness(phi, p) > 0.97 && s.open > 0.97 && flat < 0.04 ? 1 : 0;
      const mid = (a + b) / 2, dA = dirOf(a), dB = dirOf(b);
      pops[p].forEach((pu, j) => {
        const lead = j === 0 || pops[p][j - 1].v > 0.3 || !square;
        const goal = square && lead ? 1 : 0;
        if (Math.abs(goal - pu.v) > 0.001) {
          pu.v = clamp01(pu.v + (goal ? dt / 0.55 : -dt / 0.16));
          busy = true;
        }
        pu.mesh.visible = pu.v > 0.01;
        if (!pu.mesh.visible) return;
        const [x, z] = pu.spec.at;
        pu.mesh.position.set(dA[0] * x + dB[0] * z, 0.001, dA[2] * x + dB[2] * z);
        pu.mesh.rotation.y = Math.PI / 2 - mid;
        // a paper pop: up past full height, then settle
        const t = pu.v - 1, c = 1.9;
        pu.mesh.scale.y = Math.max(0.01, 1 + (c + 1) * t * t * t + c * t * t);
        pu.mat.uniforms.uOpacity.value = smooth(pu.v * 2.5);
        pu.mat.uniforms.uReveal.value = fr;
      });
    }

    // camera: flat on the cover, then into the room in front, then flat on the painting
    const gF = focusAngle(phi, f);
    const yaw = mix(Math.PI / 2, gF, e) + s.tiltX;
    const pitch = (8 * smooth(1 - s.photo) * (1 - e) + 32 * e) * (1 - smooth(flat)) * RAD + s.tiltY;
    const d = dirOf(gF);
    const room = 1 - smooth(flat);
    target.set(mix(0.5, d[0] * 0.45 * room, e), 0.5, d[2] * 0.45 * e * room);
    camera.position.set(target.x + Math.cos(yaw) * Math.cos(pitch) * 10, target.y + Math.sin(pitch) * 10, target.z + Math.sin(yaw) * Math.cos(pitch) * 10);
    camera.lookAt(target);
    const v = s.view;
    camera.left = -v.cx / v.s;
    camera.right = (W - v.cx) / v.s;
    camera.top = v.cy / v.s;
    camera.bottom = -(H - v.cy) / v.s;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
    return busy;
  }

  // Send everything to the graphics card now, a little per frame, so nothing stutters later.
  const textures = [blankPage, blankPop];
  let gone = false;
  const upload = async (list) => {
    textures.push(...list);
    for (const t of list) {
      if (gone) return;
      renderer.initTexture(t);
      await new Promise((r) => { setTimeout(r, 12); });
    }
  };
  const all = (r) => [r.left, r.right, r.floor, ...r.pops];
  await upload([front, back, photoTex, ...all(first)]);

  (async () => {
    for (let i = 1; i < N; i++) {
      const r = await loadRoom(ROOMS[i]).catch(() => loadRoom(ROOMS[i])); // one more try on a bad connection
      if (gone) { all(r).forEach((t) => { t.dispose(); t.image?.close?.(); }); return; }
      await upload(all(r));
      if (gone) return;
      const p = logical(i);
      pages[p].f.uniforms.uTex.value = r.right;
      pages[p + 1].b.uniforms.uTex.value = r.left;
      floors[p].mat.uniforms.uTex.value = r.floor;
      pops[p].forEach((pu, j) => { pu.mat.uniforms.uTex.value = r.pops[j]; pu.v = 0; });
      onUpdate?.();
    }
  })().catch((err) => console.warn('Some storybook drawings did not load.', err));

  function dispose() {
    gone = true;
    scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
    textures.forEach((t) => { t.dispose(); t.image?.close?.(); });
    renderer.dispose();
    renderer.forceContextLoss();
  }
  return { render, resize, dispose };
}
