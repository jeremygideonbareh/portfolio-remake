// Folding maths for the pop-up book, adapted from github.com/Dksie09/unfold
// MIT License, Copyright (c) 2026 Dakshi (full text: tools/story/LICENSE-unfold.txt)
//
// Pages radiate from a vertical spine at the origin. Page k sits at angle phi[k]. Room p lives
// between page p and page p+1. Its floor is creased along the diagonal: flat when the walls are
// 90 degrees apart, rising like a tent as they close.
export const N = 5;
const RIGHT = Math.PI / 2;

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const smooth = (x) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
export const dirOf = (a) => [Math.cos(a), 0, Math.sin(a)];
export const normalOf = (a) => [-Math.sin(a), 0, Math.cos(a)];
export const focusOf = (i, f) => smooth(1 - Math.abs(i - f));

/** Page angles for focus f (0..N-1), openness (0..1) and flat (0..1: room 0 lies down as one sheet). */
export function pageAngles(f, open, flat = 0) {
  const b = [], g = [], want = [];
  let sb = 0, sg = 0;
  for (let i = 0; i < N; i++) {
    const d = Math.abs(i - f);
    b.push(smooth(1 - d));
    want.push(RIGHT * (i === 0 ? 1 + flat : 1) * b[i]);
    sb += want[i];
    g.push((1 - b[i]) * Math.exp(-0.9 * d) + 1e-4);
    sg += g[i];
  }
  const rest = Math.max(0, Math.PI - sb);
  const phi = [0];
  for (let i = 0; i < N; i++) phi.push(phi[i] + (want[i] + (rest * g[i]) / sg) * open);
  return phi;
}

/** The angle the camera looks along: the middle of the room in front. */
export function focusAngle(phi, f) {
  const i = Math.max(0, Math.min(N - 2, Math.floor(f)));
  const t = clamp01(f - i);
  const a = (phi[i] + phi[i + 1]) / 2;
  return a + ((phi[i + 1] + phi[i + 2]) / 2 - a) * t;
}

/** The floor corner furthest from the spine, for walls at angles a and b. */
export function floorApex(a, b) {
  const th = Math.min(b - a, RIGHT);
  const u = dirOf((a + b) / 2);
  const x = 1 / Math.cos(th / 2);
  const y = Math.sqrt(Math.max(0, 2 - x * x));
  return [u[0] * x, y, u[2] * x];
}

export const roomOpenness = (phi, p) => Math.min(1, (phi[p + 1] - phi[p]) / RIGHT);
