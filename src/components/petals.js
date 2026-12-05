/* ---------------------------------------------------------------------------
 * Cherry blossom petals over the loader, the hero and the hills.
 * They drift on a breeze and swirl away from the pointer or a finger. A tap
 * shakes a few loose. By night they turn into fireflies.
 * --------------------------------------------------------------------------- */
import { gsap, BREAKPOINT } from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';

let api = null;

const TINTS = [['#fbd3de', '#f29bb6'], ['#fde6ec', '#f8bbcb'], ['#f7b4c8', '#e2809f']];

const INTRO_TINTS = [['#D5E2F3', '#8BA8CC'], ['#DFE9F7', '#C3D6EF'], ['#B0C7E3', '#7894B9']];

function petalSprite([light, deep], vein = 'rgba(190,90,125,.22)') {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.translate(32, 32);
  g.beginPath();
  g.moveTo(0, 28);
  g.bezierCurveTo(-24, 12, -22, -20, -7, -27);
  g.quadraticCurveTo(-2, -24, 0, -17); // the notch at the tip
  g.quadraticCurveTo(2, -24, 7, -27);
  g.bezierCurveTo(22, -20, 24, 12, 0, 28);
  const f = g.createLinearGradient(0, -28, 0, 28);
  f.addColorStop(0, light);
  f.addColorStop(1, deep);
  g.fillStyle = f;
  g.fill();
  g.strokeStyle = vein;
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(0, 24);
  g.lineTo(0, -10);
  g.stroke();
  return c;
}

function glowSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const f = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  f.addColorStop(0, 'rgba(255,252,225,1)');
  f.addColorStop(0.12, 'rgba(250,240,170,.95)');
  f.addColorStop(0.4, 'rgba(225,232,150,.28)');
  f.addColorStop(1, 'rgba(225,232,150,0)');
  g.fillStyle = f;
  g.fillRect(0, 0, 64, 64);
  return c;
}

export function initPetals() {
  if (api || isReducedMotion()) return api;
  const cv = document.createElement('canvas');
  cv.className = 'petals';
  cv.setAttribute('aria-hidden', 'true');
  document.body.append(cv);
  const g = cv.getContext('2d');
  const sprites = TINTS.map((tint) => petalSprite(tint));
  const introSprites = INTRO_TINTS.map((tint) => petalSprite(tint, 'rgba(52,79,112,.22)'));
  const glow = glowSprite();
  const list = [];
  const ptr = { x: -999, y: -999, vx: 0, vy: 0, t: 0 };
  let W = 1, H = 1, dpr = 1, count = 30, amount = 0, night = 0, nightGoal = 0, lastY = window.scrollY, clean = true;

  const size = () => {
    W = window.innerWidth;
    H = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    count = W < BREAKPOINT ? 20 : 38;
  };
  const make = (x, y, extra = false) => {
    const z = 0.45 + Math.random() ** 1.6 * 0.75;
    return { x, y, z, s: (W < BREAKPOINT ? 13 : 17) * z, vx: 0, vy: 0, rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 1.6, ph: Math.random() * 6.28, flip: 0.8 + Math.random() * 1.6, k: (Math.random() * sprites.length) | 0, extra, life: 1 };
  };
  size();
  for (let i = 0; i < count; i++) list.push(make(Math.random() * W * 1.2 - W * 0.1, Math.random() * H));

  // Petals belong to the loader, the hero and the end of the storybook
  const zone = () => {
    const hero = document.querySelector('.hero-scroll-area');
    if (hero) {
      const arch = document.querySelector('.benefits-intro-w')?.getBoundingClientRect().top ?? 0;
      if (arch > H * 0.35) return 1;
    }
    const hills = document.querySelector('[data-story-hills]');
    if (hills && hills.style.visibility === 'visible' && hills.getBoundingClientRect().bottom > H * 0.5) return 0.8;
    return 0;
  };

  const tick = (time, dtMs) => {
    const dt = Math.min(dtMs / 1000, 0.05);
    const isLoading = document.body.classList.contains('is-loading');
    const goal = document.hidden ? 0 : (isLoading ? 1 : zone());
    amount += (goal - amount) * (1 - Math.exp(-dt * 3));
    if (amount < 0.01 && !goal) {
      amount = 0;
      if (!clean) { g.clearRect(0, 0, cv.width, cv.height); clean = true; }
      lastY = window.scrollY;
      return;
    }
    clean = false;
    night += (nightGoal - night) * (1 - Math.exp(-dt * 2.2));
    const dy = Math.max(-90, Math.min(90, window.scrollY - lastY));
    lastY = window.scrollY;
    const wind = 26 + Math.sin(time * 0.35) * 16 + Math.sin(time * 0.9 + 2) * 8;
    const stir = Math.exp(-(performance.now() - ptr.t) / 260);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, cv.width, cv.height);

    const daySprites = isLoading ? introSprites : sprites;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      const day = 1 - night;
      // breeze by day, slow wandering by night
      const tx = (wind + Math.sin(time * 1.1 + p.ph) * 22) * p.z * day + Math.sin(time * 0.5 + p.ph * 3) * 16 * night;
      const ty = (34 + Math.cos(time * 1.4 + p.ph) * 12) * p.z * day + Math.cos(time * 0.43 + p.ph * 5) * 13 * night;
      p.vx += (tx - p.vx) * (1 - Math.exp(-dt * 1.5));
      p.vy += (ty - p.vy) * (1 - Math.exp(-dt * 1.5));
      // the pointer pushes the air: along its path, with a curl around it
      const ox = p.x - ptr.x, oy = p.y - ptr.y, d = Math.hypot(ox, oy), R = W < BREAKPOINT ? 130 : 190;
      if (stir > 0.02 && d < R) {
        const f = (1 - d / R) ** 2 * stir * dt * 60, sp = Math.min(1400, Math.hypot(ptr.vx, ptr.vy));
        const side = Math.sign(ptr.vx * oy - ptr.vy * ox) || 1;
        p.vx += (ptr.vx * 0.05 + (ox / (d + 1)) * sp * 0.035 - (oy / (d + 1)) * side * sp * 0.02) * f;
        p.vy += (ptr.vy * 0.05 + (oy / (d + 1)) * sp * 0.035 + (ox / (d + 1)) * side * sp * 0.02) * f;
        p.spin += side * f * 0.12;
      }
      p.spin *= Math.exp(-dt * 0.5);
      p.x += p.vx * dt;
      p.y += p.vy * dt - dy * 0.35 * p.z;
      p.rot += (p.spin + 0.25) * dt;
      p.ph += dt * p.flip;
      const m = 40;
      if (p.extra) {
        p.life -= dt / 5;
        if (p.life <= 0 || p.y > H + m) { list.splice(i, 1); continue; }
      } else {
        if (p.y > H + m) { p.y = -m; p.x = Math.random() * W * 1.1 - W * 0.15; }
        else if (p.y < -m * 2) p.y = H + m * 0.5;
        if (p.x > W + m) p.x = -m;
        else if (p.x < -m * 1.5) p.x = W + m * 0.5;
      }
      const a = amount * Math.min(1, p.life * 2.5);
      if (day > 0.02) {
        const tilt = Math.cos(p.ph);
        const c = Math.cos(p.rot), s = Math.sin(p.rot), k = (p.s / 64) * dpr, ky = k * (0.25 + 0.75 * Math.abs(tilt));
        g.globalAlpha = a * day * (0.55 + 0.45 * p.z);
        g.setTransform(c * k, s * k, -s * ky, c * ky, p.x * dpr, p.y * dpr);
        g.drawImage(daySprites[p.k], -32, -32);
      }
      if (night > 0.02 && i % 2 === 0) {
        const r = p.s * 0.85 * dpr;
        g.globalAlpha = a * night * (0.25 + 0.75 * Math.max(0, Math.sin(time * 1.3 + p.ph * 0.3 + i)) ** 2);
        g.setTransform(1, 0, 0, 1, p.x * dpr, p.y * dpr);
        g.drawImage(glow, -r, -r, r * 2, r * 2);
      }
    }
    g.globalAlpha = 1;
  };

  const stirAt = (x, y) => {
    const now = performance.now(), dt = Math.max(8, now - ptr.t);
    if (dt < 120) {
      ptr.vx = ((x - ptr.x) / dt) * 1000;
      ptr.vy = ((y - ptr.y) / dt) * 1000;
    } else { ptr.vx = 0; ptr.vy = 0; }
    ptr.x = x;
    ptr.y = y;
    ptr.t = now;
  };
  window.addEventListener('pointermove', (e) => stirAt(e.clientX, e.clientY), { passive: true });
  window.addEventListener('touchmove', (e) => stirAt(e.touches[0].clientX, e.touches[0].clientY), { passive: true });
  window.addEventListener('pointerup', (e) => {
    if (amount < 0.3 || list.length > count + 70 || e.target.closest?.('a,button,input,[role="button"],dialog,.modal')) return;
    for (let i = 0; i < 12; i++) {
      const p = make(e.clientX, e.clientY, true), a = Math.random() * 6.28, v = 80 + Math.random() * 190;
      p.vx = Math.cos(a) * v;
      p.vy = Math.sin(a) * v - 70;
      list.push(p);
    }
  }, { passive: true });
  window.addEventListener('resize', size);
  gsap.ticker.add(tick);

  api = { setNight: (on) => { nightGoal = on ? 1 : 0; } };
  return api;
}

export const getPetals = () => api;
