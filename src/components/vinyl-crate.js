import {
  BoxGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, Group,
  HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera,
  PlaneGeometry, Raycaster, ShaderMaterial, SRGBColorSpace, Vector2, WebGLRenderer,
  Scene, DoubleSide,
} from 'three';
import { gsap } from '../motion/core.js';

export const TIMBER = {
  walnut: '#915633',
  teak: '#A66B42',
  streak: '#4B2918',
  bevel: '#CB9160',
  shadow: '#643A24',
  felt: '#292D28',
  floor: '#51321F',
  brass: '#B78553',
  dowel: '#F53D17',
};

export const SLEEVE_THEMES = {
  '00': { bg: '#F4F1EA', text: '#141411', obi: '#F53D17', obiText: '#141411', label: '#F53D17' },
  '01': { bg: '#141411', text: '#F4F1EA', obi: '#DFD9CE', obiText: '#141411', label: '#DFD9CE' },
  '02': { bg: '#DFD9CE', text: '#24211C', obi: '#24211C', obiText: '#F4F1EA', label: '#F53D17' },
  '03': { bg: '#2D3530', text: '#F4F1EA', obi: '#F4F1EA', obiText: '#2D3530', label: '#DFD9CE' },
  '04': { bg: '#F4F1EA', text: '#2D3530', obi: '#2D3530', obiText: '#F4F1EA', label: '#F4F1EA' },
  '05': { bg: '#24211C', text: '#DFD9CE', obi: '#F53D17', obiText: '#141411', label: '#F4F1EA' },
  '06': { bg: '#DFD9CE', text: '#141411', obi: '#141411', obiText: '#DFD9CE', label: '#F53D17' },
};

// Procedural walnut/teak horizontal woodgrain texture matching Astra's timber palette.
function makeWoodTexture(seed = 1, engraved = false) {
  const c = document.createElement('canvas');
  const w = 512;
  const h = engraved ? 128 : 512;
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, TIMBER.teak);
  grad.addColorStop(0.45, TIMBER.walnut);
  grad.addColorStop(1, TIMBER.shadow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Organic horizontal grain fibers
  const lines = engraved ? 44 : 160;
  for (let i = 0; i < lines; i++) {
    const y = (i / lines) * h;
    const wave = Math.sin(i * 0.35 + seed * 3.1) * (engraved ? 2.5 : 6);
    ctx.strokeStyle = i % 5 === 0 ? 'rgba(75,41,24,0.34)' : i % 3 === 0 ? 'rgba(203,145,96,0.16)' : 'rgba(75,41,24,0.16)';
    ctx.lineWidth = i % 7 === 0 ? 2.2 : 1.0;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y + wave, 340, y - wave * 0.7, w, y + wave * 0.35);
    ctx.stroke();
  }
  // Subtle wood pores & warm satin sheen
  for (let i = 0; i < (engraved ? 160 : 420); i++) {
    const x = ((i * 73 + seed * 91) % w);
    const y = ((i * 197 + seed * 43) % h);
    ctx.fillStyle = i % 2 ? 'rgba(75,41,24,0.2)' : 'rgba(203,145,96,0.12)';
    ctx.fillRect(x, y, 8 + (i % 16), 1.2);
  }
  // Top bevel highlight strip
  ctx.fillStyle = 'rgba(203,145,96,0.42)';
  ctx.fillRect(0, 0, w, engraved ? 5 : 8);

  if (engraved) {
    // Crisp proportional brass-inlaid front archive nameplate
    ctx.fillStyle = 'rgba(20,15,11,0.72)';
    ctx.fillRect(104, 34, 304, 58);
    ctx.strokeStyle = TIMBER.brass;
    ctx.lineWidth = 2;
    ctx.strokeRect(104, 34, 304, 58);
    ctx.fillStyle = '#F4F1EA';
    ctx.font = '600 20px "JetBrains Mono Variable", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('JB — ARCHIVE / 00–06', 256, 64);
  }

  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

// Render a crisp on-brand Japanese-obi editorial vinyl sleeve onto a 512x512 canvas,
// sampling real project artwork cells directly from the shared atlas image.
function makeSleeveTexture(edition, atlasImg, atlasRows) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const theme = SLEEVE_THEMES[edition.code] || SLEEVE_THEMES['00'];

  // Cardstock base
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle top paper sheen & right edge crease
  const topGrad = ctx.createLinearGradient(0, 0, 0, 140);
  topGrad.addColorStop(0, 'rgba(255,255,255,0.12)');
  topGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, 512, 140);

  // Left vertical Japanese obi strip (width 88px)
  ctx.fillStyle = theme.obi;
  ctx.fillRect(0, 0, 88, 512);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(88, 0, 4, 512);

  // Obi edition number at very top (clearly visible when tucked inside crate!)
  ctx.fillStyle = theme.obiText;
  ctx.font = '700 32px "JetBrains Mono Variable", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(edition.code, 44, 18);

  // Vertical mono track count & archive mark on obi
  ctx.save();
  ctx.translate(44, 286);
  ctx.rotate(-Math.PI / 2);
  ctx.font = '600 16px "JetBrains Mono Variable", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${String(edition.films.length).padStart(2, '0')} TRACKS  ·  JB ARCHIVE`, 0, 0);
  ctx.restore();

  // Top header title strip (visible even when nestled inside the crate!)
  ctx.fillStyle = theme.text;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  const titleText = edition.title.toUpperCase();
  const titleSize = titleText.length > 13 ? 42 : 52;
  ctx.font = `400 ${titleSize}px "Anton", Impact, sans-serif`;
  ctx.fillText(titleText, 112, 18, 380);

  // Hairline rule below title
  ctx.fillStyle = theme.text;
  ctx.globalAlpha = 0.24;
  ctx.fillRect(112, 82, 376, 2);
  ctx.globalAlpha = 1;

  // Subtitle / track count line right below rule
  ctx.fillStyle = theme.text;
  ctx.globalAlpha = 0.72;
  ctx.font = '500 15px "JetBrains Mono Variable", monospace';
  ctx.fillText(`EDITION ${edition.code} · ${edition.films.length} PROJECTS`, 112, 92);
  ctx.globalAlpha = 1;

  // Real project photography collage cropped cleanly from atlas.webp
  const artX = 112, artY = 126, artW = 376, artH = 356;
  if (atlasImg && atlasImg.naturalWidth > 0) {
    const cellW = atlasImg.naturalWidth / 6;
    const cellH = atlasImg.naturalHeight / atlasRows;
    const drawCell = (atlasIdx, dx, dy, dw, dh) => {
      const col = atlasIdx % 6;
      const row = Math.floor(atlasIdx / 6);
      ctx.save();
      ctx.beginPath();
      ctx.rect(dx, dy, dw, dh);
      ctx.clip();
      const aspectSrc = cellW / cellH;
      const aspectDst = dw / dh;
      let sw = cellW, sh = cellH, sx = col * cellW, sy = row * cellH;
      if (aspectSrc > aspectDst) {
        sw = cellH * aspectDst;
        sx += (cellW - sw) * 0.5;
      } else {
        sh = cellW / aspectDst;
        sy += (cellH - sh) * 0.5;
      }
      ctx.drawImage(atlasImg, sx, sy, sw, sh, dx, dy, dw, dh);
      ctx.restore();
    };

    const picks = edition.atlasIndices;
    if (edition.code === '00') {
      // Anthology: bold 3x3 contact sheet + giant vermilion/black 59 stamp
      const gap = 6;
      const cw = (artW - gap * 2) / 3;
      const ch = (artH - gap * 2) / 3;
      for (let i = 0; i < 9; i++) {
        drawCell(picks[i % picks.length], artX + (i % 3) * (cw + gap), artY + Math.floor(i / 3) * (ch + gap), cw, ch);
      }
      ctx.fillStyle = 'rgba(20,20,17,0.58)';
      ctx.fillRect(artX, artY + artH - 108, artW, 108);
      ctx.fillStyle = '#F4F1EA';
      ctx.font = '400 84px "Anton", Impact, sans-serif';
      ctx.fillText('59', artX + 16, artY + artH - 98);
      ctx.font = 'italic 400 28px "Instrument Serif", Georgia, serif';
      ctx.fillText('Complete works', artX + 118, artY + artH - 64);
    } else if (edition.code === '05') {
      // Portfolios: one dominant hero frame + clean editorial caption
      drawCell(picks[0], artX, artY, artW, 286);
      ctx.fillStyle = theme.text;
      ctx.font = 'italic 400 34px "Instrument Serif", Georgia, serif';
      ctx.fillText('Selected stories', artX, artY + 306);
    } else {
      // 1 hero top + 2 side-by-side detail frames underneath
      const gap = 8;
      const topH = 210;
      drawCell(picks[0], artX, artY, artW, topH);
      const botW = (artW - gap) / 2;
      const botH = artH - topH - gap;
      drawCell(picks[1 % picks.length], artX, artY + topH + gap, botW, botH);
      drawCell(picks[2 % picks.length], artX + botW + gap, artY + topH + gap, botW, botH);
    }
  } else {
    // Clean geometric graphic fallback before atlas finishes loading
    ctx.fillStyle = theme.text;
    ctx.globalAlpha = 0.08;
    ctx.fillRect(artX, artY, artW, artH);
    ctx.globalAlpha = 1;
  }

  // Subtle cardboard edge border
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 510, 510);

  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  return tex;
}

// Custom shader for realistic grooved dark-graphite vinyl with anisotropic sheen & colored center label.
function makeVinylMaterial(labelHex) {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: {
      labelColor: { value: new Color(labelHex) },
      sheenAngle: { value: 0.4 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNorm;
      void main() {
        vUv = uv;
        vNorm = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 labelColor;
      uniform float sheenAngle;
      varying vec2 vUv;
      varying vec3 vNorm;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);
        // Deep grooved vinyl with anisotropic hourglass reflection
        float grooves = 0.5 + 0.5 * sin(r * 230.0);
        float aniso = pow(abs(cos(ang * 2.0 + sheenAngle)), 5.0) * smoothstep(0.35, 0.96, r);
        float light = max(dot(vNorm, normalize(vec3(-0.5, 0.85, 0.7))), 0.2);
        vec3 col = vec3(0.068, 0.064, 0.060) * (0.65 + 0.55 * light) + grooves * 0.032 + vec3(0.32, 0.28, 0.24) * aniso * 0.42;
        // Polished outer rim highlight
        col += vec3(0.26, 0.22, 0.19) * smoothstep(0.955, 0.995, r);
        // Inner run-out groove ring
        if (r < 0.41 && r > 0.37) col = vec3(0.045);
        // Colored center paper label
        if (r < 0.37) {
          col = labelColor * (0.78 + 0.28 * light);
          // Subtle label inner ring
          float ring = 1.0 - smoothstep(0.0, 0.012, abs(r - 0.31));
          col = mix(col, vec3(0.08), ring * 0.35);
        }
        // Center spindle hole
        if (r < 0.048) col = vec3(0.03);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

export function createVinylCrate(container, editions, atlasUrl, atlasRows, { motion, onHover, onExtract }) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  canvas.setAttribute('aria-hidden', 'true');

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 20);
  camera.position.set(0.18, 1.48, 3.74);
  camera.lookAt(0, 0.22, 0);

  // Warm upper-left softbox + rear rim light for tactile wood & vinyl sheen.
  const key = new DirectionalLight(0xfff3de, 2.75);
  key.position.set(-2.4, 3.8, 2.8);
  const rim = new DirectionalLight(0xffbe98, 1.25);
  rim.position.set(2.2, 1.8, -2.6);
  const hemi = new HemisphereLight(0xfff7ea, 0x3b2c22, 1.35);
  scene.add(key, rim, hemi);

  const root = new Group();
  scene.add(root);

  // --- Handcrafted Warm Walnut / Teak Crate ---
  const woodSideTex = makeWoodTexture(1, false);
  const woodFrontTex = makeWoodTexture(2, true);
  const woodMat = new MeshStandardMaterial({ map: woodSideTex, roughness: 0.56, metalness: 0.04 });
  const frontMat = new MeshStandardMaterial({ map: woodFrontTex, roughness: 0.52, metalness: 0.05 });
  const trimMat = new MeshStandardMaterial({ color: TIMBER.bevel, roughness: 0.45, metalness: 0.06 });
  const floorMat = new MeshStandardMaterial({ color: TIMBER.floor, roughness: 0.72, metalness: 0.02 });
  const feltMat = new MeshStandardMaterial({ color: TIMBER.felt, roughness: 0.94, metalness: 0.0 });
  const brassMat = new MeshStandardMaterial({ color: TIMBER.brass, roughness: 0.28, metalness: 0.78 });
  const dowelMat = new MeshStandardMaterial({ color: TIMBER.dowel, roughness: 0.34, metalness: 0.12 });

  const crateGroup = new Group();
  root.add(crateGroup);

  const W = 1.22, D = 1.42, H = 0.56, T = 0.046;
  const part = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    crateGroup.add(m);
    return m;
  };

  // Floor + interior dark felt pad
  part(new BoxGeometry(W, T, D), floorMat, 0, -H / 2 + T / 2, 0);
  part(new BoxGeometry(W - T * 2.1, 0.014, D - T * 2.1), feltMat, 0, -H / 2 + T + 0.007, 0);

  // Back wall
  part(new BoxGeometry(W, H * 0.92, T), woodMat, 0, -H * 0.04, -D / 2 + T / 2);
  part(new BoxGeometry(W + 0.006, 0.014, T + 0.006), trimMat, 0, H * 0.42, -D / 2 + T / 2);

  // Low front wooden rail exposing the front sleeve's artwork + brass-inlaid badge
  const frontH = H * 0.5;
  part(new BoxGeometry(W, frontH, T), frontMat, 0, -H / 2 + frontH / 2, D / 2 - T / 2);
  part(new BoxGeometry(W + 0.006, 0.015, T + 0.008), trimMat, 0, -H / 2 + frontH, D / 2 - T / 2);

  // Left & Right side walls: lower walnut viewing rails with recessed slat gap so all 7 sleeves show clearly from the 3/4 sideways angle
  const sideRailH = H * 0.62;
  for (const side of [-1, 1]) {
    const sx = side * (W / 2 - T / 2);
    // Lower full-length walnut plank
    part(new BoxGeometry(T, sideRailH * 0.52, D), woodMat, sx, -H / 2 + sideRailH * 0.26, 0);
    // Upper rail plank with fine reveal gap
    part(new BoxGeometry(T, sideRailH * 0.42, D), woodMat, sx, -H / 2 + sideRailH * 0.77, 0);
    // Warm top bevel trim along side rail
    part(new BoxGeometry(T + 0.008, 0.015, D + 0.006), trimMat, sx, -H / 2 + sideRailH, 0);
    // Taller rear corner posts framing the back wall
    part(new BoxGeometry(T, H * 0.92, 0.12), woodMat, sx, -H * 0.04, -D / 2 + 0.06);
    // Brass corner joinery pins (front + back)
    const pinGeo = new CylinderGeometry(0.012, 0.012, T + 0.012, 16);
    part(pinGeo, brassMat, sx, -H / 2 + 0.09, D / 2 - 0.07, 0, 0, Math.PI / 2);
    part(pinGeo, brassMat, sx, -H / 2 + 0.09, -D / 2 + 0.07, 0, 0, Math.PI / 2);
    part(pinGeo, brassMat, sx, H * 0.32, -D / 2 + 0.07, 0, 0, Math.PI / 2);
    // Signature vermilion corner dowel on front-upper edge
    part(new CylinderGeometry(0.014, 0.014, T + 0.016, 16), dowelMat, sx, -H / 2 + frontH - 0.06, D / 2 - 0.07, 0, 0, Math.PI / 2);
  }

  // --- 7 Stepped Vinyl Sleeves + Grooved Vinyl Discs ---
  const count = editions.length;
  const sleeveGeo = new BoxGeometry(1.04, 1.04, 0.024);
  const discGeo = new PlaneGeometry(0.98, 0.98);
  const pickGeo = new PlaneGeometry(1.08, 1.08);
  const pickMat = new MeshBasicMaterial({ visible: false });

  const slots = [];
  const pickTargets = [];
  const sleeveTextures = [];
  const vinylMats = [];
  const edgeMat = new MeshStandardMaterial({ color: '#1b1916', roughness: 0.72 });

  const zFront = D * 0.40;
  const zBack = -D * 0.40;

  for (let i = 0; i < count; i++) {
    const ed = editions[i];
    const frac = i / Math.max(1, count - 1);
    const baseZ = zFront + (zBack - zFront) * frac;
    // Gentle step upward toward the back so all 7 horizontal slots fan cleanly in 3/4 sideways view
    const baseY = 0.21 + frac * 0.11;

    const tex = makeSleeveTexture(ed, null, atlasRows);
    sleeveTextures.push(tex);
    const faceMat = new MeshStandardMaterial({ map: tex, roughness: 0.62, metalness: 0.03 });
    const mats = [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, faceMat];

    const sleeveGroup = new Group();
    sleeveGroup.position.set(0, baseY, baseZ);
    root.add(sleeveGroup);

    const sleeveMesh = new Mesh(sleeveGeo, mats);
    sleeveGroup.add(sleeveMesh);

    // Grooved vinyl disc nested inside the sleeve, peeking ~9% above its top edge
    const theme = SLEEVE_THEMES[ed.code] || SLEEVE_THEMES['00'];
    const vMat = makeVinylMaterial(theme.label);
    vinylMats.push(vMat);
    const discMesh = new Mesh(discGeo, vMat);
    discMesh.position.set(0, 0.10, -0.016);
    sleeveGroup.add(discMesh);

    // Stationary invisible picking plane in the slot so hover lifting never flickers onto neighbors!
    const pick = new Mesh(pickGeo, pickMat);
    pick.position.set(0, baseY + 0.08, baseZ + 0.02);
    pick.userData.index = i;
    root.add(pick);
    pickTargets.push(pick);

    slots.push({
      index: i,
      edition: ed,
      group: sleeveGroup,
      sleeve: sleeveMesh,
      disc: discMesh,
      faceMat,
      vMat,
      baseY,
      baseZ,
      // Current animated spring state
      y: baseY,
      z: baseZ,
      rx: -0.05,
      discX: 0,
      discY: 0.10,
      discZ: -0.016,
      discRotZ: 0,
      discRotX: 0,
      discScale: 1,
      sleeveOffsetY: 0,
    });
  }

  // Load shared atlas.webp once and repaint all 7 crisp sleeve textures with real project photography!
  const atlasImg = new Image();
  atlasImg.crossOrigin = 'anonymous';
  atlasImg.onload = () => {
    if (disposed) return;
    slots.forEach((s, idx) => {
      const nextTex = makeSleeveTexture(s.edition, atlasImg, atlasRows);
      s.faceMat.map?.dispose();
      s.faceMat.map = nextTex;
      s.faceMat.needsUpdate = true;
      sleeveTextures[idx] = nextTex;
    });
    request();
  };
  atlasImg.src = atlasUrl;

  let activeIndex = 0;
  let hoveredIndex = -1;
  let pointer = new Vector2(0, 0);
  let targetPointer = new Vector2(0, 0);
  let entry = motion ? 0 : 1;
  let visible = false;
  let disposed = false;
  let frame = 0;
  let time = 0;
  let mode = 'idle'; // 'idle' | 'pulling' | 'returning'
  let activeTimeline = null;
  const ray = new Raycaster();
  const rayNd = new Vector2();

  function cancelReturn() {
    if (mode !== 'returning') return;
    activeTimeline?.kill();
    activeTimeline = null;
    mode = 'idle';
    // Snap any mid-return disc cleanly inside its sleeve before new interaction
    for (let i = 0; i < count; i++) {
      const s = slots[i];
      s.discX = 0;
      s.discZ = -0.016;
      s.discRotX = 0;
      s.discScale = 1;
      s.sleeveOffsetY = 0;
    }
    request();
  }

  const sizeObserver = new ResizeObserver(() => {
    const w = container.clientWidth;
    const h = container.clientHeight || w;
    if (w <= 0 || h <= 0) return;
    const dpr = Math.min(devicePixelRatio, 2);
    renderer.setSize(Math.min(1400, Math.ceil(w * dpr)), Math.min(1400, Math.ceil(h * dpr)), false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    request();
  });
  const visObserver = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) request();
  }, { rootMargin: '120px' });

  sizeObserver.observe(container);
  visObserver.observe(container);
  container.prepend(canvas);
  container.classList.add('has-crate-gl');
  canvas.addEventListener('webglcontextlost', dispose);

  function request() {
    if (!disposed && visible && !frame) frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    frame = 0;
    if (!visible || disposed) return;
    const dt = Math.min(0.05, Math.max(0.004, (now - time) / 1000));
    time = now;
    const k = motion ? 1 - Math.exp(-12.5 * dt) : 1;
    const kSlow = motion ? 1 - Math.exp(-8.5 * dt) : 1;

    pointer.lerp(targetPointer, kSlow);
    let moving = Math.abs(pointer.x - targetPointer.x) + Math.abs(pointer.y - targetPointer.y) > 0.001;

    // Crate scroll-arrival + 3/4 sideways horizontal digging angle (~49 deg) with subtle pointer follow
    const eEase = 1 - Math.pow(1 - entry, 3);
    root.position.y = -0.12 - (1 - eEase) * 0.22;
    root.rotation.y = -0.84 + pointer.x * 0.09 + (1 - eEase) * 0.18;
    root.rotation.x = 0.02 + pointer.y * 0.05 + (1 - eEase) * 0.22;

    const focusIdx = hoveredIndex >= 0 ? hoveredIndex : activeIndex;

    if (mode === 'idle') {
      for (let i = 0; i < count; i++) {
        const s = slots[i];
        const dist = i - focusIdx;
        const absDist = Math.abs(dist);
        const isFocus = i === focusIdx;
        const isHover = i === hoveredIndex;

        // Hovered/focused sleeve rises boldly above its neighbors while adjacent sleeves part along the crate
        const liftY = isHover ? 0.34 : isFocus ? 0.20 : 0;
        const spreadZ = absDist === 1 ? Math.sign(dist) * -0.08 : absDist === 2 ? Math.sign(dist) * -0.032 : 0;
        const tiltX = isHover ? 0.14 : isFocus ? 0.07 : absDist === 1 ? -Math.sign(dist) * 0.11 : absDist === 2 ? -Math.sign(dist) * 0.045 : -0.04;
        const targetDiscY = isHover ? 0.21 : isFocus ? 0.145 : 0.095;
        const targetDiscRot = isHover ? -0.24 : isFocus ? -0.08 : 0;

        const ty = s.baseY + liftY;
        const tz = s.baseZ + spreadZ;

        s.y += (ty - s.y) * k;
        s.z += (tz - s.z) * k;
        s.rx += (tiltX - s.rx) * k;
        s.discY += (targetDiscY - s.discY) * kSlow;
        s.discRotZ += (targetDiscRot - s.discRotZ) * kSlow;
        s.discX += (0 - s.discX) * k;
        s.discZ += (-0.016 - s.discZ) * k;
        s.discRotX += (0 - s.discRotX) * k;
        s.discScale += (1 - s.discScale) * k;
        s.sleeveOffsetY += (0 - s.sleeveOffsetY) * k;

        if (
          Math.abs(ty - s.y) > 0.001 ||
          Math.abs(tz - s.z) > 0.001 ||
          Math.abs(tiltX - s.rx) > 0.001 ||
          Math.abs(targetDiscY - s.discY) > 0.001
        ) {
          moving = true;
        }
      }
    } else {
      moving = true;
    }

    for (let i = 0; i < count; i++) {
      const s = slots[i];
      s.group.position.set(0, s.y, s.z);
      s.group.rotation.set(s.rx, 0, 0);
      s.sleeve.position.y = s.sleeveOffsetY;
      s.disc.position.set(s.discX, s.discY, s.discZ);
      s.disc.rotation.set(s.discRotX, 0, s.discRotZ);
      s.disc.scale.setScalar(s.discScale);
      s.vMat.uniforms.sheenAngle.value = 0.4 + pointer.x * 0.9 + s.discRotZ * 1.4;
    }

    renderer.render(scene, camera);
    if (moving) request();
  }

  function pickAt(event) {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return -1;
    rayNd.set(((event.clientX - r.left) / r.width) * 2 - 1, 1 - ((event.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(rayNd, camera);
    const hits = ray.intersectObjects(pickTargets, false);
    return hits.length ? hits[0].object.userData.index : -1;
  }

  function setHovered(idx) {
    if (mode === 'pulling' || idx === hoveredIndex) return;
    if (idx >= 0) cancelReturn();
    hoveredIndex = idx;
    container.classList.toggle('is-over', idx >= 0);
    if (idx >= 0) {
      activeIndex = idx;
      onHover?.(idx);
    }
    request();
  }

  function setActive(idx) {
    if (idx < 0 || idx >= count || mode === 'pulling') return;
    cancelReturn();
    activeIndex = idx;
    request();
  }

  function setPointer(nx, ny) {
    targetPointer.set(nx, ny);
    request();
  }

  function setEntry(p) {
    entry = Math.min(1, Math.max(0, p));
    request();
  }

  // Signature 1.35s Pull-Out choreography: press -> lift sleeve -> slide vinyl diagonally out ->
  // drop sleeve back into crate -> hand off seamlessly to the fullscreen 3D vinyl wheel!
  function animatePull(index, onHandoff) {
    if (mode === 'pulling') return;
    cancelReturn();
    activeTimeline?.kill();
    activeIndex = index;
    hoveredIndex = -1;
    container.classList.remove('is-over');
    const s = slots[index];
    if (!motion || !s) {
      onHandoff?.(index);
      return;
    }
    mode = 'pulling';
    request();
    activeTimeline = gsap.timeline({
      onUpdate: request,
      onComplete: () => {
        mode = 'idle';
        // Reset disc cleanly inside sleeve while stage takes over
        s.discX = 0;
        s.discY = 0.145;
        s.discZ = -0.016;
        s.discRotX = 0;
        s.discRotZ = 0;
        s.discScale = 1;
        s.sleeveOffsetY = 0;
        s.y = s.baseY + 0.17;
        request();
      },
    });
    // 0-140ms: Tactile press down
    activeTimeline.to(s, { y: s.baseY + 0.12, duration: 0.12, ease: 'power2.in' }, 0);
    // 110-440ms: Sleeve rises clear of the wooden crate; neighbors close behind it
    activeTimeline.to(s, { y: s.baseY + 0.56, rx: 0.04, duration: 0.34, ease: 'power3.out' }, 0.11);
    for (let i = 0; i < count; i++) {
      if (i !== index) {
        activeTimeline.to(slots[i], { z: slots[i].baseZ, rx: -0.05, y: slots[i].baseY, duration: 0.34, ease: 'power2.out' }, 0.14);
      }
    }
    // 320-740ms: Vinyl disc glides diagonally upward out of the sleeve inside the frame
    activeTimeline.to(s, {
      discY: 0.74,
      discX: 0.14,
      discZ: 0.20,
      discRotZ: -0.78,
      discRotX: -0.42,
      discScale: 1.1,
      duration: 0.44,
      ease: 'power2.inOut',
    }, 0.31);
    // 500-820ms: Empty cardboard sleeve drops smoothly back into its wooden slot
    activeTimeline.to(s, { sleeveOffsetY: -0.38, duration: 0.34, ease: 'power2.in' }, 0.49);
    // 640ms: Hand off seamlessly into the rising 3D spinning vinyl wheel stage!
    activeTimeline.call(() => onHandoff?.(index), null, 0.64);
  }

  // Smooth Return-to-Crate animation: sleeve rises, disc slides back inside, settles with neighbor ripple.
  function animateReturn(index, onDone) {
    activeTimeline?.kill();
    activeIndex = index;
    const s = slots[index];
    if (!motion || !s) {
      mode = 'idle';
      request();
      onDone?.();
      return;
    }
    mode = 'returning';
    s.y = s.baseY + 0.42;
    s.discY = 0.86;
    s.discX = 0.12;
    s.discZ = 0.18;
    s.discRotZ = -0.6;
    s.discRotX = -0.35;
    s.discScale = 1.12;
    s.sleeveOffsetY = 0;
    request();

    activeTimeline = gsap.timeline({
      onUpdate: request,
      onComplete: () => {
        mode = 'idle';
        request();
        onDone?.();
      },
    });
    activeTimeline.to(s, {
      discY: 0.145,
      discX: 0,
      discZ: -0.016,
      discRotZ: -0.08,
      discRotX: 0,
      discScale: 1,
      duration: 0.42,
      ease: 'power2.inOut',
    }, 0);
    activeTimeline.to(s, { y: s.baseY + 0.17, rx: 0.09, duration: 0.36, ease: 'back.out(1.2)' }, 0.28);
    // Subtle physical ripple through neighboring sleeves as it lands
    for (const delta of [-1, 1]) {
      const n = slots[index + delta];
      if (n) {
        activeTimeline.to(n, { rx: -delta * 0.13, duration: 0.18, ease: 'power2.out' }, 0.36)
          .to(n, { rx: -delta * 0.07, duration: 0.28, ease: 'power3.out' }, 0.54);
      }
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    activeTimeline?.kill();
    cancelAnimationFrame(frame);
    sizeObserver.disconnect();
    visObserver.disconnect();
    canvas.removeEventListener('webglcontextlost', dispose);
    canvas.remove();
    container.classList.remove('has-crate-gl', 'is-over', 'held');
    woodSideTex.dispose();
    woodFrontTex.dispose();
    sleeveTextures.forEach((t) => t.dispose());
    vinylMats.forEach((m) => m.dispose());
    sleeveGeo.dispose();
    discGeo.dispose();
    pickGeo.dispose();
    pickMat.dispose();
    woodMat.dispose();
    frontMat.dispose();
    trimMat.dispose();
    floorMat.dispose();
    feltMat.dispose();
    brassMat.dispose();
    dowelMat.dispose();
    edgeMat.dispose();
    renderer.dispose();
  }

  return {
    pickAt,
    setHovered,
    setActive,
    setPointer,
    setEntry,
    animatePull,
    animateReturn,
    request,
    dispose,
    get activeIndex() { return activeIndex; },
    get busy() { return mode === 'pulling'; },
  };
}
