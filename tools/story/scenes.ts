// The five stages of working together, drawn for Jeremy's pop-up sketchbook.
// Canvas conventions (0..1, y down): left wall corner at x=1, right wall corner at x=0, floor at y=1.
// Floor: the corner is bottom-left, the right wall runs along the bottom, the left wall up the left side.
import type { Pt, Sketch } from './sketch';
import { isoLayers, type Iso, type V3 } from './iso';

const C = {
  cream: '#f6f2e4', stone: '#ece2c9', stoneD: '#dccfb0', sky: '#c3dae6', skyL: '#e0edf2', blush: '#f8c6d3', pink: '#f09ab4',
  plum: '#8d5f7c', sage: '#bed2ae', sageD: '#94b088', leaf: '#a5c293', wood: '#d6bf9c', woodD: '#b99d78', ink: '#2d3b58', navy: '#56688a', mist: '#dde7e3', white: '#ffffff',
};
const F = (a: number, b: number): Pt => [a, 1 - b];
const TAU = Math.PI * 2;

/** Arch outline: straight sides, half-round top (the shape of the logo). */
function archPts(cx: number, base: number, w: number, h: number): Pt[] {
  const r = w / 2, pts: Pt[] = [[cx - r, base], [cx - r, base - h + r]];
  for (let i = 1; i < 18; i++) { const a = Math.PI + (Math.PI * i) / 18; pts.push([cx + Math.cos(a) * r, base - h + r + Math.sin(a) * r]); }
  pts.push([cx + r, base - h + r], [cx + r, base]);
  return pts;
}
function ridge(x0: number, x1: number, y: number, amp: number, ph: number, bottom: number): Pt[] {
  const p: Pt[] = [];
  for (let i = 0; i <= 26; i++) { const t = i / 26; p.push([x0 + (x1 - x0) * t, y + amp * (Math.sin(ph + t * 5.2) * 0.6 + Math.sin(ph * 2.1 + t * 11) * 0.3)]); }
  return [...p, [x1, bottom], [x0, bottom]];
}
function cloud(s: Sketch, x: number, y: number, r: number) {
  const p: Pt[] = [];
  for (const [dx, dy, k, a0, a1] of [[-1.2, 0, 0.55, 2.6, 4.6], [-0.35, -0.45, 0.75, 3.3, 5.6], [0.65, -0.2, 0.62, 4.0, 6.5]] as number[][]) p.push(...s.ellipsePts(x + dx * r, y + dy * r, k * r, k * r, a0, a1, 10));
  s.fill(p, C.white); s.stroke([...p, [x + 1.2 * r, y + 0.24 * r], [x - 1.6 * r, y + 0.24 * r]], { w: 1.7, closed: true, alpha: 0.75 });
}
function blossom(s: Sketch, x: number, y: number, r: number, mask = false) {
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * TAU) / 5 + s.r() * 0.3; const px = x + Math.cos(a) * r * 0.62, py = y + Math.sin(a) * r * 0.62; s.solid(s.ellipsePts(px, py, r * 0.5, r * 0.5, 0, TAU, 12), s.r() > 0.45 ? C.blush : C.pink); s.ellipse(px, py, r * 0.5, r * 0.5, { w: 1.1, mask, alpha: 0.75 }); }
  s.circle(x, y, r * 0.16, { w: 1.4, mask });
}
function branch(s: Sketch, pts: Pt[], n: number, r: number) {
  s.stroke(pts, { w: 4.5, rough: 1.6 });
  for (let i = 0; i < n; i++) { const t = (i + 0.6) / n * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(t)), f = t - k; blossom(s, pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f + (s.r() - 0.5) * r * 3, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f + (s.r() - 0.5) * r * 3, r * (0.7 + s.r() * 0.5)); }
}
/** An arched opening looking out over the hills, with a stone surround and sill. */
function archWindow(s: Sketch, cx: number, base: number, w: number, h: number, sky = C.sky, sun = false) {
  s.shape(archPts(cx, base + 0.02, w + 0.07, h + 0.055), C.stone, { w: 2.6 });
  const a = archPts(cx, base, w, h);
  s.solid(a, sky);
  s.clip(a, () => {
    const x0 = cx - w / 2 - 0.02, x1 = cx + w / 2 + 0.02;
    if (sun) { s.glow(cx + w * 0.14, base - h * 0.5, w * 0.6, '#fff3dc', 0.95); s.circle(cx + w * 0.14, base - h * 0.5, w * 0.13, { w: 2 }); }
    cloud(s, cx - w * 0.16, base - h * 0.74, w * 0.12);
    [[0.42, C.mist], [0.3, C.sage], [0.16, C.sageD]].forEach(([k, c], i) => { const p = ridge(x0, x1, base - h * (k as number), 0.028, cx * 9 + i * 2.2, base + 0.02); s.solid(p, c as string); s.stroke(p.slice(0, 27), { w: 1.8, alpha: 0.85 }); });
    for (let i = 0; i < 9; i++) { const x = x0 + (x1 - x0) * s.r(), y = base - h * (0.05 + s.r() * 0.14); s.solid(s.ellipsePts(x, y, 0.014, 0.013, 0, TAU, 12), C.blush); s.circle(x, y, 0.014, { w: 1.1, alpha: 0.7 }); }
  });
  s.stroke(a, { w: 2.6, closed: true });
  s.shape(s.rectPts(cx - w / 2 - 0.06, base + 0.015, w + 0.12, 0.032), C.stoneD, { w: 2.4 });
}
const wall = (s: Sketch, c: string) => { s.washAll(c, 0.9); for (let i = 0; i < 7; i++) { const x = s.r(), y = s.r() * 0.8; s.line(x, y, x + 0.04 + s.r() * 0.03, y + 0.004, { w: 1, alpha: 0.28 }); } s.line(-0.02, 0.955, 1.02, 0.955, { w: 1.8, alpha: 0.6 }); };
function tiles(s: Sketch, a: string, b: string, n = 6) {
  s.washAll(a, 0.9);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if ((i + j) % 2) s.fill([F(i / n, j / n), F((i + 1) / n, j / n), F((i + 1) / n, (j + 1) / n), F(i / n, (j + 1) / n)], b, { alpha: 0.75, jitter: 0.4 });
  for (let i = 1; i < n; i++) { s.line(i / n, 0, i / n, 1, { w: 1.4, alpha: 0.5 }); s.line(0, i / n, 1, i / n, { w: 1.4, alpha: 0.5 }); }
}
function boards(s: Sketch) { s.washAll(C.wood, 0.75); for (let i = 1; i < 9; i++) { s.line(0, i / 9, 1, i / 9, { w: 1.6, alpha: 0.6 }); const x = s.r(); s.line(x, (i - 1) / 9, x, i / 9, { w: 1.3, alpha: 0.5 }); } }
function rug(s: Sketch, cx: number, cy: number, r: number, c: string) { s.shadow(s.ellipsePts(cx, cy, r, r), 0.14); s.solid(s.ellipsePts(cx, cy, r, r), c); s.circle(cx, cy, r, { w: 2 }); s.circle(cx, cy, r * 0.82, { w: 1.3, alpha: 0.6 }); for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU; s.line(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cx + Math.cos(a) * r * 1.07, cy + Math.sin(a) * r * 1.07, { w: 1.1, alpha: 0.7 }); } }
function sheet(s: Sketch, x: number, y: number, w: number, h: number, c = C.white) { s.sticker(s.rectPts(x, y, w, h), 2, 0.2, c); s.rect(x, y, w, h, { w: 2 }); }
const pin = (s: Sketch, x: number, y: number) => { s.solid(s.ellipsePts(x, y, 0.011, 0.011, 0, TAU, 12), C.pink); s.circle(x, y, 0.011, { w: 1.6 }); };
const rows = (s: Sketch, x: number, y: number, w: number, n: number, gap = 0.028, o = 0.7) => { for (let i = 0; i < n; i++) s.line(x, y + i * gap, x + w * (0.65 + 0.35 * s.r()), y + i * gap, { w: 1.7, alpha: o }); };
/** A small website: bar with three dots, arch picture, headline lines and a button. */
function sitePts(d: (u: number, v: number) => Pt, s: Sketch, col = true) {
  const R = (u: number, v: number, w: number, h: number): Pt[] => [d(u, v), d(u + w, v), d(u + w, v + h), d(u, v + h)];
  s.solid(R(0, 0, 1, 1), col ? C.cream : C.white);
  if (col) s.fill(R(0, 0, 1, 0.12), C.plum, { alpha: 0.6, jitter: 0.2 });
  s.stroke([d(0, 0.12), d(1, 0.12)], { w: 1.7 });
  for (const u of [0.05, 0.1, 0.15]) s.stroke([d(u, 0.06), d(u + 0.012, 0.06)], { w: 4 });
  const arch = archPts(0.74, 0.93, 0.36, 0.7).map(([u, v]) => d(u, v));
  if (col) s.solid(arch, C.sky);
  s.stroke(arch, { w: 1.9, closed: true });
  const hill = ridge(0.565, 0.915, 0.72, 0.05, 2, 0.925).map(([u, v]) => d(u, v)); if (col) s.solid(hill, C.sage); s.stroke(hill.slice(0, 27), { w: 1.5 });
  for (const [v, w] of [[0.28, 0.36], [0.4, 0.28]]) s.stroke([d(0.07, v), d(0.07 + w, v)], { w: 5 });
  for (const v of [0.53, 0.6]) s.stroke([d(0.07, v), d(0.4, v)], { w: 1.5, alpha: 0.7 });
  const btn = R(0.07, 0.72, 0.22, 0.12); if (col) s.solid(btn, C.blush); s.stroke(btn, { w: 1.8, closed: true });
  s.stroke(R(0, 0, 1, 1), { w: 2.4, closed: true });
}
// ---- cards (isometric pop-ups) ------------------------------------------------
/** Flat drawing on a face that looks out to the left-front (plane xb = y). */
const faceB = (iso: Iso, x: number, y: number, z: number, w: number, h: number) => (u: number, v: number): Pt => iso.p([x + u * w, y, z + (1 - v) * h]);
const faceA = (iso: Iso, x: number, y: number, z: number, w: number, h: number) => (u: number, v: number): Pt => iso.p([x, y + (1 - u) * w, z + (1 - v) * h]);
function table(iso: Iso, x: number, y: number, w: number, d: number, h: number, c = C.wood) {
  for (const [a, b] of [[x + 0.02, y + 0.02], [x + w - 0.04, y + 0.02], [x + 0.02, y + d - 0.04], [x + w - 0.04, y + d - 0.04]]) iso.box(a, b, 0, 0.02, 0.02, h - 0.02, c, { color: c, w: 1.7 });
  iso.box(x, y, h - 0.025, w, d, 0.025, c, { color: c });
}
function chair(iso: Iso, x: number, y: number, back: 'x' | 'y' | 'X' | 'Y', c = C.blush) {
  const w = 0.17, h = 0.16;
  const bk = () => { if (back === 'x') iso.box(x, y, h, 0.022, w, 0.2, c, { color: c }); if (back === 'y') iso.box(x, y, h, w, 0.022, 0.2, c, { color: c }); if (back === 'X') iso.box(x + w - 0.022, y, h, 0.022, w, 0.2, c, { color: c }); if (back === 'Y') iso.box(x, y + w - 0.022, h, w, 0.022, 0.2, c, { color: c }); };
  for (const [a, b] of [[0, 0], [w - 0.02, 0], [0, w - 0.02], [w - 0.02, w - 0.02]]) iso.box(x + a, y + b, 0, 0.02, 0.02, h, C.woodD, { color: C.woodD, w: 1.6 });
  if (back === 'x' || back === 'y') bk();
  iso.box(x, y, h - 0.01, w, w, 0.03, c, { color: c });
  if (back === 'X' || back === 'Y') bk();
}
function cup(iso: Iso, x: number, y: number, z: number) { iso.disc(x, y, z, 0.036, C.white, { w: 1.4 }); iso.cyl(x, y, z + 0.003, 0.018, 0.03, C.woodD, { w: 1.6, r2: 0.023 }); iso.at([x, y, z + 0.05], (s, [px, py], u) => { for (const d of [-0.008, 0.008]) s.stroke([0, 1, 2, 3, 4].map((i) => [px + (d + Math.sin(i * 1.7) * 0.005) * u, py - i * 0.011 * u] as Pt), { w: 1.2, alpha: 0.6, mask: true }); }); }
function laptop(iso: Iso, x: number, y: number, z: number, draw: (d: (u: number, v: number) => Pt, s: Sketch) => void) {
  const w = 0.2; iso.box(x, y, z, w, 0.13, 0.01, '#e8e9ec', { color: '#dfe2e8' }); for (let i = 1; i < 4; i++) iso.line([x + 0.02, y + 0.03 * i, z + 0.011], [x + w - 0.02, y + 0.03 * i, z + 0.011], { w: 1.1, alpha: 0.6 });
  iso.box(x, y - 0.01, z, w, 0.01, 0.14, C.navy, { color: '#c9d1dc' }); if (iso.s) draw(faceB(iso, x + 0.01, y, z + 0.018, w - 0.02, 0.112), iso.s);
}
function tree(iso: Iso, x: number, y: number, h: number, r: number, pot = C.sky) {
  iso.cyl(x, y, 0, 0.06, 0.11, C.woodD, { r2: 0.078, color: pot });
  const tr: V3[] = [[x, y, 0.11], [x + 0.008, y, 0.11 + h * 0.35], [x - 0.006, y, 0.11 + h * 0.62]]; iso.path(tr, { w: 5 });
  iso.line([x, y, 0.11 + h * 0.4], [x + r * 0.5, y - r * 0.4, 0.11 + h * 0.75], { w: 3.4 }); iso.line([x, y, 0.11 + h * 0.45], [x - r * 0.45, y + r * 0.4, 0.11 + h * 0.78], { w: 3.4 });
  // keep the crown inside the measured card
  iso.p([x + r, y - r, 0.11 + h * 0.5]); iso.p([x - r, y + r, 0.11 + h * 0.5]); iso.p([x, y, 0.11 + h + r * 0.5]);
  iso.at([x, y, 0.11 + h * 0.82], (s, [px, py], u) => { for (let i = 0; i < 46; i++) { const a = s.r() * TAU, q = Math.sqrt(s.r()); blossom(s, px + Math.cos(a) * q * r * 1.15 * u, py + Math.sin(a) * q * r * 0.85 * u, 0.026 * u, true); } });
}
function plant(iso: Iso, x: number, y: number, z: number, r: number, pot = C.blush) {
  iso.cyl(x, y, z, r * 0.6, r * 1.1, C.woodD, { r2: r * 0.8, color: pot }); iso.p([x + r * 1.5, y - r * 1.5, z + r]); iso.p([x - r * 1.5, y + r * 1.5, z + r]); iso.p([x, y, z + r * 4.2]);
  iso.at([x, y, z + r * 1.1], (s, [px, py], u) => { for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.34, l = r * (2.1 + s.r() * 0.8) * u; const tx = px + Math.cos(a) * l, ty = py + Math.sin(a) * l, nx = -Math.sin(a) * l * 0.16, ny = Math.cos(a) * l * 0.16, mx = (px + tx) / 2, my = (py + ty) / 2; const q: Pt[] = [[px, py], [mx + nx, my + ny], [tx, ty], [mx - nx, my - ny]]; s.solid(q, i % 2 ? C.leaf : C.sageD); s.stroke(q, { w: 1.6, closed: true, mask: true }); s.stroke([[px, py], [tx, ty]], { w: 1, alpha: 0.6 }); } });
}
// ---------------------------------------------------------------------------------
export type Room = { name: string; left: (s: Sketch) => void; right: (s: Sketch) => void; floor: (s: Sketch) => void; popups: ReturnType<typeof isoLayers> };

const call: Room = {
  name: 'call',
  left(s) { wall(s, C.cream); archWindow(s, 0.42, 0.74, 0.4, 0.58, '#f4dfe2', true); },
  right(s) {
    wall(s, C.cream);
    // a half-hour on the clock
    const [cx, cy, r] = [0.27, 0.26, 0.105]; s.sticker(s.ellipsePts(cx, cy, r, r), 2); s.fill([[cx, cy], ...s.ellipsePts(cx, cy, r * 0.82, r * 0.82, -Math.PI / 2, Math.PI / 2, 20)], C.blush, { jitter: 0.3 }); s.circle(cx, cy, r, { w: 3 });
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; s.line(cx + Math.cos(a) * r * 0.84, cy + Math.sin(a) * r * 0.84, cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94, { w: i % 3 ? 1.3 : 2.4 }); } s.line(cx, cy, cx, cy + r * 0.74, { w: 3 }); s.line(cx, cy, cx + r * 0.45, cy - r * 0.22, { w: 3.4 });
    // two speech bubbles
    const bub = (x: number, y: number, w: number, h: number, c: string, dir: number) => { const p: Pt[] = [[x + 0.02, y], [x + w - 0.02, y], [x + w, y + 0.02], [x + w, y + h - 0.02], [x + w - 0.02, y + h], ...(dir > 0 ? ([[x + 0.1, y + h], [x + 0.045, y + h + 0.05], [x + 0.05, y + h]] as Pt[]) : ([[x + w - 0.05, y + h], [x + w - 0.045, y + h + 0.05], [x + w - 0.1, y + h]] as Pt[])), [x + 0.02, y + h], [x, y + h - 0.02], [x, y + 0.02]]; s.sticker(p, 2, 0.2, c); s.stroke(p, { w: 2.2, closed: true }); };
    bub(0.5, 0.14, 0.36, 0.14, C.white, 1); rows(s, 0.54, 0.185, 0.27, 2, 0.045); bub(0.58, 0.36, 0.3, 0.12, C.sky, -1); rows(s, 0.62, 0.4, 0.2, 2, 0.038);
  },
  floor(s) { tiles(s, C.cream, C.stone); rug(s, 0.52, 0.48, 0.34, C.blush); },
  popups: isoLayers([
    (i) => { tree(i, 0.15, 0.16, 0.46, 0.15); },
    (i) => { chair(i, 0.26, 0.4, 'x', C.sky); chair(i, 0.4, 0.22, 'y', C.blush); },
    (i) => { i.cyl(0.55, 0.52, 0, 0.1, 0.015, C.woodD, { color: C.wood }); i.cyl(0.55, 0.52, 0.015, 0.018, 0.22, C.woodD, { color: C.wood }); i.cyl(0.55, 0.52, 0.235, 0.17, 0.02, C.wood, { color: C.wood }); laptop(i, 0.46, 0.45, 0.256, (d, s) => { s.solid([d(0, 0), d(1, 0), d(1, 1), d(0, 1)], C.sky); s.stroke([d(0, 0), d(1, 0), d(1, 1), d(0, 1)], { w: 1.6, closed: true }); s.solid(s.ellipsePts(...d(0.5, 0.42), 0.02, 0.026), C.cream); s.ellipse(...d(0.5, 0.42), 0.02, 0.026, { w: 1.8 }); s.stroke([d(0.24, 0.98), d(0.32, 0.74), d(0.5, 0.68), d(0.68, 0.74), d(0.76, 0.98)], { w: 1.8 }); }); cup(i, 0.66, 0.6, 0.256); cup(i, 0.44, 0.63, 0.256); },
  ]),
};

const brief: Room = {
  name: 'brief',
  left(s) {
    wall(s, C.skyL);
    s.shape(s.rectPts(0.1, 0.13, 0.76, 0.5), C.wood, { w: 3 }); s.solid(s.rectPts(0.125, 0.155, 0.71, 0.45), '#eadbc0'); s.rect(0.125, 0.155, 0.71, 0.45, { w: 1.6 });
    sheet(s, 0.16, 0.2, 0.2, 0.28); pin(s, 0.26, 0.21); for (let i = 0; i < 4; i++) { const y = 0.265 + i * 0.05; s.rect(0.185, y - 0.012, 0.024, 0.024, { w: 1.6 }); s.stroke([[0.187, y], [0.196, y + 0.01], [0.215, y - 0.018]], { w: 2.4 }); s.line(0.225, y, 0.33, y, { w: 1.7, alpha: 0.75 }); }
    // a timeline
    sheet(s, 0.4, 0.19, 0.4, 0.16); pin(s, 0.6, 0.2); s.line(0.43, 0.27, 0.77, 0.27, { w: 2.4 }); [0.43, 0.515, 0.6, 0.685, 0.77].forEach((x, i) => { s.solid(s.ellipsePts(x, 0.27, 0.013, 0.013), i < 2 ? C.pink : C.white); s.circle(x, 0.27, 0.013, { w: 2 }); s.line(x - 0.02, 0.31, x + 0.02, 0.31, { w: 1.5, alpha: 0.7 }); });
    // one fixed price, on a tag
    const t: Pt[] = [[0.45, 0.47], [0.5, 0.41], [0.76, 0.41], [0.76, 0.54], [0.5, 0.54]]; s.sticker(t, 2, 0.2, C.blush); s.stroke(t, { w: 2.2, closed: true }); s.circle(0.495, 0.475, 0.012, { w: 2 }); s.text('₹', 0.585, 0.478, 0.095, { weight: 600 }); s.line(0.64, 0.49, 0.725, 0.49, { w: 4.5 }); s.stroke([[0.495, 0.475], [0.45, 0.4], [0.47, 0.37]], { w: 1.5 });
  },
  right(s) { wall(s, C.skyL); archWindow(s, 0.56, 0.6, 0.34, 0.46); },
  floor(s) { boards(s); const p = [F(0.3, 0.25), F(0.92, 0.25), F(0.92, 0.78), F(0.3, 0.78)]; s.shadow(p, 0.14); s.solid(p, C.mist); s.stroke(p, { w: 2, closed: true }); s.stroke([F(0.34, 0.29), F(0.88, 0.29), F(0.88, 0.74), F(0.34, 0.74)], { w: 1.4, closed: true, alpha: 0.6 }); },
  popups: isoLayers([
    (i) => { plant(i, 0.12, 0.13, 0, 0.085, C.blush); },
    (i) => { // plan chest with rolled drawings
      i.box(0.06, 0.42, 0, 0.17, 0.34, 0.26, C.wood, { color: C.wood }); for (const z of [0.07, 0.135, 0.2]) { i.line([0.23, 0.43, z], [0.23, 0.75, z], { w: 1.6 }); i.line([0.232, 0.56, z + 0.033], [0.232, 0.62, z + 0.033], { w: 3 }); }
      i.cyl(0.14, 0.66, 0.26, 0.04, 0.09, C.sky, { color: C.sky }); i.at([0.14, 0.66, 0.35], (s, [x, y], u) => { for (const [a, c] of [[-0.35, C.white], [0.02, C.blush], [0.36, C.white]] as [number, string][]) { const l = 0.16 * u, w = 0.013 * u, dx = Math.sin(a) * l, dy = -Math.cos(a) * l; const q: Pt[] = [[x - w, y], [x + w, y], [x + dx + w, y + dy], [x + dx - w, y + dy]]; s.solid(q, c); s.stroke(q, { w: 1.7, closed: true, mask: true }); } }); },
    (i) => { // the desk with the written brief
      table(i, 0.32, 0.36, 0.52, 0.34, 0.27); const z = 0.272; const P: V3[] = [[0.44, 0.42, z], [0.7, 0.42, z], [0.7, 0.64, z], [0.44, 0.64, z]]; i.face(P, C.white, { w: 2 }); i.line([0.47, 0.455, z], [0.58, 0.455, z], { w: 3.6 }); for (const y of [0.495, 0.525, 0.555, 0.585]) i.line([0.47, y, z], [0.57 + (y * 37 % 0.1), y, z], { w: 1.4, alpha: 0.75 }); i.face([[0.605, 0.49, z], [0.675, 0.49, z], [0.675, 0.6, z], [0.605, 0.6, z]], C.blush, { w: 1.5 }); i.line([0.72, 0.46, z + 0.004], [0.77, 0.6, z + 0.004], { w: 5 }); cup(i, 0.39, 0.63, z);
      i.disc(0.39, 0.43, z, 0.035, C.navy); i.path([[0.39, 0.43, z], [0.37, 0.43, z + 0.16], [0.45, 0.43, z + 0.22]], { w: 2.8 }); i.cyl(0.46, 0.44, z + 0.175, 0.052, 0.05, C.blush, { r2: 0.024, color: C.pink }); },
    (i) => { i.cyl(0.6, 0.83, 0, 0.065, 0.16, C.wood, { color: C.sky }); },
  ]),
};

const design: Room = {
  name: 'design',
  left(s) {
    wall(s, '#f7ecec');
    // type specimen + wireframe
    sheet(s, 0.08, 0.13, 0.27, 0.36, C.white); pin(s, 0.215, 0.145); s.text('Aa', 0.215, 0.275, 0.19, { weight: 500 }); rows(s, 0.12, 0.4, 0.19, 3, 0.025);
    s.sticker(s.rectPts(0.42, 0.12, 0.46, 0.38), 2); sitePts((u, v) => [0.42 + u * 0.46, 0.12 + v * 0.38], s, false);
    s.stroke([[0.36, 0.62], [0.4, 0.585], [0.415, 0.54]], { w: 2 }); s.stroke([[0.4, 0.555], [0.416, 0.538], [0.43, 0.556]], { w: 2 });
  },
  right(s) {
    wall(s, '#f7ecec');
    // swatches taped in a row
    [C.plum, C.pink, C.blush, C.sky, C.sage, C.stone].forEach((c, i) => { const x = 0.12 + i * 0.125; s.sticker(s.rectPts(x, 0.14, 0.1, 0.17), 2, 0.2, c); s.rect(x, 0.14, 0.1, 0.17, { w: 1.9 }); s.line(x + 0.02, 0.285, x + 0.07, 0.285, { w: 1.5, alpha: 0.7 }); });
    s.shape(s.rectPts(0.14, 0.56, 0.68, 0.028), C.wood, { w: 2.2 }); [[0.2, C.sky], [0.3, C.pink], [0.4, C.sage]].forEach(([x, c]) => { const X = x as number; s.solid(s.rectPts(X - 0.035, 0.475, 0.07, 0.085), C.white); s.fill(s.rectPts(X - 0.035, 0.505, 0.07, 0.055), c as string, { jitter: 0.2 }); s.rect(X - 0.035, 0.475, 0.07, 0.085, { w: 2 }); s.line(X - 0.04, 0.475, X + 0.04, 0.475, { w: 3.4 }); });
    [0.52, 0.552, 0.586, 0.618].forEach((x, i) => { const h = 0.12 + (i % 3) * 0.018; s.solid(s.rectPts(x, 0.56 - h, 0.03, h), [C.plum, C.stone, C.blush, C.sky][i]); s.rect(x, 0.56 - h, 0.03, h, { w: 1.8 }); }); s.solid(s.ellipsePts(0.735, 0.52, 0.035, 0.04), C.cream); s.ellipse(0.735, 0.52, 0.035, 0.04, { w: 2 }); branch(s, [[0.735, 0.48], [0.72, 0.42], [0.75, 0.365]], 4, 0.018);
  },
  floor(s) { boards(s); rug(s, 0.55, 0.45, 0.33, C.sky); for (const [x, y, r, c] of [[0.2, 0.22, 0.03, C.pink], [0.24, 0.17, 0.014, C.pink], [0.85, 0.76, 0.024, C.sage]] as [number, number, number, string][]) { s.solid(s.ellipsePts(x, y, r, r * 0.9), c); s.ellipse(x, y, r, r * 0.9, { w: 1.6 }); } },
  popups: isoLayers([
    (i) => { tree(i, 0.15, 0.15, 0.36, 0.12, C.blush); },
    (i) => { // the easel with the homepage on it
      i.line([0.5, 0.2, 0], [0.5, 0.3, 0.72], { w: 4 }); i.line([0.3, 0.46, 0], [0.4, 0.34, 0.7], { w: 4 }); i.line([0.7, 0.46, 0], [0.6, 0.34, 0.7], { w: 4 });
      i.box(0.24, 0.36, 0.21, 0.52, 0.035, 0.025, C.wood, { color: C.wood }); i.box(0.26, 0.36, 0.235, 0.48, 0.02, 0.36, C.white, {}); if (i.s) sitePts(faceB(i, 0.265, 0.38, 0.24, 0.47, 0.35), i.s); },
    (i) => { i.cyl(0.3, 0.68, 0, 0.055, 0.085, C.pink, { color: C.sky }); i.disc(0.3, 0.68, 0.086, 0.045, C.sky); i.cyl(0.42, 0.78, 0, 0.055, 0.085, C.pink, { color: C.pink }); i.disc(0.42, 0.78, 0.086, 0.045, C.pink); i.line([0.42, 0.78, 0.08], [0.37, 0.86, 0.2], { w: 4.4 });
      i.cyl(0.76, 0.66, 0, 0.065, 0.19, C.wood, { color: C.wood }); i.cyl(0.76, 0.66, 0.19, 0.085, 0.02, C.blush, { color: C.blush }); },
  ]),
};

const build: Room = {
  name: 'build',
  left(s) {
    wall(s, '#eef2e6');
    const p = s.rectPts(0.1, 0.13, 0.62, 0.45); s.shape(s.rectPts(0.075, 0.105, 0.67, 0.5), C.wood, { w: 2.8 }); s.solid(p, '#c8d3e0'); s.stroke(p, { w: 2 });
    s.text('</>', 0.2, 0.205, 0.085, { weight: 600 }); [[0.14, 0.2, C.pink], [0.18, 0.32, C.white], [0.22, 0.24, C.sage], [0.22, 0.34, C.white], [0.18, 0.18, C.pink], [0.14, 0.12, C.white]].forEach(([x, w, c], i) => { const y = 0.285 + i * 0.046; s.stroke([[x as number, y], [(x as number) + (w as number), y]], { w: 4.2 }); s.solid(s.rectPts((x as number) + (w as number) + 0.025, y - 0.009, 0.05, 0.018), c as string); });
    // a phone, tested and ticked
    s.sticker(s.rectPts(0.79, 0.22, 0.15, 0.3), 2); s.rect(0.79, 0.22, 0.15, 0.3, { w: 2.6 }); s.solid(s.rectPts(0.805, 0.25, 0.12, 0.235), C.skyL); s.rect(0.805, 0.25, 0.12, 0.235, { w: 1.5 }); s.solid(s.ellipsePts(0.865, 0.355, 0.04, 0.04), C.sage); s.circle(0.865, 0.355, 0.04, { w: 2 }); s.stroke([[0.845, 0.355], [0.86, 0.372], [0.888, 0.335]], { w: 4 });
  },
  right(s) { wall(s, '#eef2e6'); archWindow(s, 0.62, 0.6, 0.34, 0.46); s.line(0.22, 0.08, 0.22, 0.26, { w: 2 }); s.solid([[0.15, 0.33], [0.18, 0.26], [0.26, 0.26], [0.29, 0.33]], C.pink); s.stroke([[0.15, 0.33], [0.18, 0.26], [0.26, 0.26], [0.29, 0.33]], { w: 2.4, closed: true }); s.glow(0.22, 0.36, 0.1, '#fff7dd', 0.9); },
  floor(s) { tiles(s, C.cream, C.mist, 5); for (let i = 0; i < 26; i++) { const x = 0.25 + s.r() * 0.65, y = 0.1 + s.r() * 0.7; s.line(x, y, x + 0.015, y + 0.008, { w: 1.6, alpha: 0.6 }); } },
  popups: isoLayers([
    (i) => { // a web page going up, block by block
      const y = 0.26, d = 0.13; i.box(0.2, y, 0, 0.62, d, 0.07, C.stone, { color: C.stone });
      [[0.2, 0.07, 0.2, C.sky], [0.41, 0.07, 0.2, C.blush], [0.62, 0.07, 0.2, C.sage], [0.2, 0.21, 0.31, C.blush], [0.52, 0.21, 0.3, C.sky], [0.2, 0.35, 0.2, C.sage], [0.41, 0.35, 0.2, C.stone]].forEach(([x, z, w, c]) => i.box(x as number, y, z as number, w as number, d, 0.135, c as string, { color: c as string }));
      i.box(0.2, y, 0.49, 0.41, d, 0.07, C.plum, { color: '#b68ea6' }); for (const x of [0.235, 0.265, 0.295]) i.at([x, y + d, 0.525], (s, [px, py], u) => { s.solid(s.ellipsePts(px, py, 0.011 * u, 0.011 * u), C.white); s.circle(px, py, 0.011 * u, { w: 1.5, mask: true }); }); },
    (i) => { // the crane's next block, and the ladder
      for (const x of [0.64, 0.74]) i.line([x, 0.56, 0], [x, 0.41, 0.5], { w: 3.8 }); for (let k = 1; k < 7; k++) { const t = k / 7; i.line([0.64, 0.56 - 0.15 * t, 0.5 * t], [0.74, 0.56 - 0.15 * t, 0.5 * t], { w: 2.6 }); }
      i.line([0.72, 0.4, 0.94], [0.72, 0.4, 0.7], { w: 1.8 }); i.path([[0.63, 0.4, 0.6], [0.72, 0.4, 0.7], [0.81, 0.4, 0.6]], { w: 1.8 }); i.box(0.63, 0.35, 0.465, 0.18, 0.1, 0.135, C.blush, { color: C.pink }); },
    (i) => { i.box(0.22, 0.62, 0, 0.22, 0.15, 0.09, C.sky, { color: C.sky }); i.box(0.22, 0.62, 0.09, 0.22, 0.15, 0.02, C.navy, { color: '#9fb4c8' }); i.path([[0.28, 0.695, 0.11], [0.28, 0.695, 0.16], [0.38, 0.695, 0.16], [0.38, 0.695, 0.11]], { w: 3.6 }); i.box(0.56, 0.74, 0, 0.12, 0.1, 0.09, C.blush, { color: C.blush }); i.box(0.69, 0.7, 0, 0.1, 0.1, 0.07, C.sage, { color: C.sage }); },
  ]),
};

const launch: Room = {
  name: 'launch',
  left(s) { s.washAll(C.sky); }, right(s) { s.washAll(C.sky); }, // replaced by the painted hills
  floor(s) { tiles(s, C.cream, C.stone, 5); for (let i = 0; i < 34; i++) { const x = s.r(), y = s.r(), a = s.r() * 3, r = 0.014; const p = s.ellipsePts(x, y, r, r * 0.55).map(([X, Y]) => [x + (X - x) * Math.cos(a) - (Y - y) * Math.sin(a), y + (X - x) * Math.sin(a) + (Y - y) * Math.cos(a)] as Pt); s.solid(p, i % 2 ? C.blush : C.pink); s.stroke(p, { w: 1.1, closed: true, alpha: 0.7 }); } },
  popups: isoLayers([
    (i) => { tree(i, 0.17, 0.5, 0.42, 0.14, C.blush); },
    (i) => { // the finished site, live on the desk
      table(i, 0.36, 0.28, 0.5, 0.26, 0.25); i.box(0.55, 0.36, 0.25, 0.12, 0.08, 0.012, '#e6e8ec', { color: '#dfe2e8' }); i.box(0.595, 0.385, 0.262, 0.03, 0.02, 0.06, '#e6e8ec', { color: '#dfe2e8' }); i.box(0.4, 0.38, 0.31, 0.42, 0.022, 0.3, C.navy, { color: '#c9d1dc' }); if (i.s) sitePts(faceB(i, 0.415, 0.403, 0.325, 0.39, 0.27), i.s); plant(i, 0.42, 0.47, 0.25, 0.03, C.pink); cup(i, 0.79, 0.48, 0.25); },
    (i) => { chair(i, 0.52, 0.62, 'Y', C.sky); },
  ]),
};
export const ROOMS: Room[] = [call, brief, design, build, launch];

export function cover(s: Sketch) {
  s.washAll(C.cream, 0.8); s.fill(s.rectPts(0, 0, 0.085, 1), C.plum, { alpha: 0.75, jitter: 0 }); s.line(0.085, 0, 0.085, 1, { w: 2.2 });
  s.rect(0.14, 0.055, 0.805, 0.89, { w: 2 }); s.rect(0.16, 0.075, 0.765, 0.85, { w: 1.1, alpha: 0.6 });
  archWindow(s, 0.54, 0.6, 0.34, 0.45, '#f4dfe2', true); branch(s, [[0.93, 0.1], [0.84, 0.17], [0.75, 0.2], [0.68, 0.26]], 11, 0.026); branch(s, [[0.15, 0.6], [0.23, 0.55], [0.28, 0.47]], 7, 0.022);
  s.text('From sketch', 0.54, 0.735, 0.088, { weight: 500 }); s.text('to live', 0.54, 0.82, 0.088, { weight: 500 });
}
export function back(s: Sketch) { s.washAll(C.plum, 0.6); s.stroke(archPts(0.5, 0.6, 0.18, 0.26), { w: 3.4 }); s.stroke(archPts(0.5, 0.6, 0.09, 0.17), { w: 3.4 }); }
