/* ---------------------------------------------------------------------------
 * "How we work" pop-up sketchbook.
 * The photo at the end of the sideways chapter lifts off and becomes the cover,
 * five rooms open one after another, and the last page flattens into the hills.
 * --------------------------------------------------------------------------- */
import { gsap, ScrollTrigger, BREAKPOINT, getLenis } from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { assetUrl } from '../pages/helpers.js';
import { N, clamp01, smooth } from './fold.js';

// Scroll lengths, in screen heights
const ENTER = 0.95, OPEN = 0.75, HOLD = 0.4, TURN = 0.65, FLAT = 0.7, GROW = 0.8, END = 0.5;
const PAGES = ENTER + OPEN + N * HOLD + (N - 1) * TURN;
export const STORY_LENGTH = PAGES + FLAT + GROW + END;
const stageAt = (i) => ENTER + OPEN + i * (HOLD + TURN) + HOLD * 0.5;

// The hills photo, and the 2:1 strip of it that is painted across the last two pages
const PHOTO = { w: 1800, h: 1012, strip: 900 };

const mix = (a, b, t) => a + (b - a) * t;
const inOut = (t) => { const x = clamp01(t); return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2; };

const ARROW = (d) => `<svg viewBox="0 0 18 12" width="16" height="12" fill="none" aria-hidden="true"><path d="${d}" stroke="currentColor" stroke-width="1.4"/></svg>`;

const STAGES = [
  ['Call', 'We start with a 30-minute call about who the site is for and what it has to do.'],
  ['Brief', 'You get a written brief, a timeline and a fixed price before any design starts.'],
  ['Design', 'You see real fonts, colours and layouts, and we settle them before any code is written.'],
  ['Build', 'I write the front end by hand, connect a CMS you can edit, and test it all on real phones.'],
  ['Launch', 'Your site goes live, and I stay on to help with tweaks and updates.'],
];

export function renderStoryHtml() {
  const cloud = (n, c) => `<div class="loc-cloud_layer ${c}"><img src="${assetUrl(`images/scenes/cloud-${n}.webp`)}" alt="" loading="lazy" /><img src="${assetUrl(`images/scenes/cloud-${n}.webp`)}" alt="" loading="lazy" /></div>`;
  return `
      <section class="story theme_on-light" data-bg="light" data-story aria-labelledby="story-title" style="--story-len:${STORY_LENGTH}">
        <div class="story_stage" data-story-stage>
          <div class="story_hills" data-story-hills data-assert="sky-section">
            <div class="story_hills-media" data-story-media>
              <img src="${assetUrl('images/scenes/khasi-hills.webp')}" alt="Layered misty pine ridges of the Khasi Hills in Shillong" loading="lazy" />
              <img src="${assetUrl('images/story/hills-painted.webp')}" alt="" loading="lazy" data-story-painted />
            </div>
            <div class="loc-clouds" data-story-clouds aria-hidden="true">${cloud(1, 'is-1')}${cloud(2, 'is-2')}${cloud(3, 'is-3')}</div>
            <div class="loc-w_caption" data-story-caption><p class="c1" data-assert="c1">Shillong, Meghalaya, India</p></div>
          </div>
          <img class="story_wait" data-story-wait src="${assetUrl('images/scenes/process-studio.webp')}" alt="" loading="lazy" />
          <canvas class="story_canvas" data-story-canvas aria-hidden="true"></canvas>
          <div class="story_grab" data-story-grab aria-hidden="true"></div>
          <div class="story_ui" data-story-ui>
            <div class="story_texts">
              <div class="story_text is-intro" data-story-text="-1">
                <span class="l1 text-muted">How we work</span>
                <h2 class="h3" id="story-title">Five steps to your site</h2>
              </div>
              ${STAGES.map(([t, p], i) => `
              <article class="story_text" data-story-text="${i}">
                <span class="l1 text-muted">Step ${i + 1} of ${N}</span>
                <h3 class="h3">${t}</h3>
                <p class="p1">${p}</p>
              </article>`).join('')}
            </div>
            <div class="story_nav" data-story-nav>
              <div class="story_steps" role="group" aria-label="Steps">
                ${STAGES.map(([t], i) => `<button type="button" class="story_step l1" data-story-go="${i}"><span>${t}</span></button>`).join('')}
              </div>
              <div class="story_arrows">
                <button type="button" class="btn-ico" data-story-prev data-hover-btn aria-label="Previous step"><span class="btn_ico" data-hover="ico">${ARROW('M17 6H1M1 6L6 1M1 6L6 11')}</span><span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span></button>
                <button type="button" class="btn-ico" data-story-next data-hover-btn aria-label="Next step"><span class="btn_ico" data-hover="ico">${ARROW('M1 6H17M17 6L12 1M17 6L12 11')}</span><span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span></button>
              </div>
            </div>
          </div>
        </div>
      </section>`;
}

const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

/** @param root page root. @param frame the photo frame in the sideways chapter. */
export function mountStory(root, frame) {
  const sec = root.querySelector('[data-story]');
  if (!sec) return () => {};
  if (isReducedMotion() || !webgl()) {
    sec.classList.add('is-static');
    return () => {};
  }
  const q = (s) => sec.querySelector(s);
  const stage = q('[data-story-stage]'), canvas = q('[data-story-canvas]'), grab = q('[data-story-grab]'), ui = q('[data-story-ui]'), nav = q('[data-story-nav]');
  const hills = q('[data-story-hills]'), media = q('[data-story-media]'), painted = q('[data-story-painted]'), clouds = q('[data-story-clouds]'), caption = q('[data-story-caption]');
  const texts = [...sec.querySelectorAll('[data-story-text]')], steps = [...sec.querySelectorAll('[data-story-go]')];
  const wait = q('[data-story-wait]');
  const photo = assetUrl('images/scenes/process-studio.webp');

  let book = null, dead = false, loading = false;
  let W = 1, H = 1, safe = 1, box = { w: 1, h: 1 }, room = null, flatView = null, cover = null;
  let soft = null; // phones: how far the book has opened, flattened and grown, in its own time
  let f = N - 1, speed = 0, aim = null, dragF = 0, drag = null, shown = -2, key = '', busy = false;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };

  function measure() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    safe = Math.min(H, ui.clientHeight || H); // the part a phone's address bar never covers
    const k = Math.max(W / PHOTO.w, H / PHOTO.h);
    box = { w: PHOTO.w * k, h: PHOTO.h * k };
    Object.assign(media.style, { width: `${box.w}px`, height: `${box.h}px`, left: `${(W - box.w) / 2}px`, top: `${(H - box.h) / 2}px` });
    if (W >= BREAKPOINT || (W > H && H < 520)) { // also a phone held sideways
      room = { cx: W * 0.655, cy: H * 0.565, s: Math.min((H * 0.7) / 1.6, (W * 0.46) / 1.5) };
      cover = { cx: W * 0.655, cy: H * 0.53, s: Math.min(H * 0.6, W * 0.36) };
    } else {
      const top = 76, textTop = texts[0].parentElement.offsetTop;
      const space = Math.max(160, textTop - top - 24);
      room = { cx: W / 2, cy: top + space / 2, s: Math.min(space / 1.62, (W * 0.88) / 1.42) };
      cover = { cx: W / 2, cy: top + space / 2, s: Math.min(space * 0.84, W * 0.7) };
    }
    flatView = { cx: W / 2, cy: H / 2, s: Math.min((W * 0.88) / 2, H * 0.62) };
    wait.style.width = `${cover.s}px`;
    grab.style.cssText = `left:${room.cx - room.s * 0.72}px;top:${room.cy - room.s * 0.8}px;width:${room.s * 1.44}px;height:${room.s * 1.6}px`;
    book?.resize(W, H, Math.min(window.devicePixelRatio || 1, W < BREAKPOINT ? 2 : 1.75));
    key = '';
  }

  async function load() {
    if (loading || dead) return;
    loading = true;
    const img = frame?.querySelector('img');
    if (img) img.loading = 'eager';
    try {
      const { createBook } = await import('./book.js');
      if (dead) return;
      const b = await createBook({ canvas, base: assetUrl('images/story/'), photo, scale: W < BREAKPOINT ? 0.7 : 1, onUpdate: () => { key = ''; } });
      if (dead) { b.dispose(); return; }
      book = b;
      measure();
      sec.classList.add('is-ready');
    } catch (err) {
      console.warn('The storybook could not load, showing the plain version.', err);
      sec.classList.add('is-static');
      if (frame) frame.style.visibility = '';
      ScrollTrigger.refresh();
    }
  }

  const goTo = (i) => {
    if (W < BREAKPOINT && i >= 0 && i < N) aim = { i, until: performance.now() + 1800 }; // turn the page now, the scroll follows
    const y = sec.getBoundingClientRect().top + window.scrollY + stageAt(Math.max(0, Math.min(N - 1, i))) * H;
    const lenis = getLenis();
    if (lenis) lenis.scrollTo(y, { duration: W < BREAKPOINT ? 1.1 : 1.5 });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  };

  const setText = (i) => {
    if (i === shown) return;
    shown = i;
    texts.forEach((t) => {
      const n = Number(t.dataset.storyText);
      t.classList.toggle('is-on', n === i);
      t.classList.toggle('is-past', n < i);
    });
    steps.forEach((s, n) => { s.classList.toggle('is-on', n === i); if (n === i) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); });
    nav.classList.toggle('is-on', i >= 0 && i < N);
    q('[data-story-prev]').disabled = i <= 0;
    q('[data-story-next]').disabled = i >= N - 1;
  };

  const tick = (_, dtMs) => {
    const dt = Math.min(dtMs / 1000, 0.05);
    const r = sec.getBoundingClientRect();
    if (sec.classList.contains('is-static')) return;
    if (r.top > H * 1.2 || r.bottom < -H * 0.2) {
      soft = null;
      if (key !== 'off') { key = 'off'; document.body.classList.remove('in-story'); canvas.style.visibility = 'hidden'; wait.style.visibility = 'hidden'; if (frame) frame.style.visibility = ''; }
      return;
    }
    const p = -r.top / H; // screens scrolled since the stage stuck
    const on = p >= 0;
    document.body.classList.toggle('in-story', p > 0.2 && p < STORY_LENGTH);

    // where in the book are we
    let flat = clamp01((p - PAGES) / FLAT);
    let grow = clamp01((p - PAGES - FLAT) / GROW);
    let open = clamp01((p - ENTER) / OPEN);
    const enter = clamp01(p / ENTER);
    let opening = open >= 0.6, flattening = flat > 0.12;
    const phone = W < BREAKPOINT;
    if (phone) {
      // Like the pages: the scroll says when, then the book opens or lies flat in one go
      opening = open > 0.4;
      flattening = flat > 0.35;
      const to = { open: opening ? 1 : 0, flat: flattening ? 1 : 0, grow };
      const step = (a, b, t) => a + Math.max(-dt / t, Math.min(dt / t, b - a));
      if (!soft || !on) soft = to;
      else {
        soft = { ...soft };
        soft.grow = soft.flat < 1 ? 0 : Math.abs(grow - soft.grow) < 0.002 ? grow : soft.grow + (grow - soft.grow) * (1 - Math.exp(-dt * 14));
        if (soft.grow === 0) soft.flat = step(soft.flat, to.flat, 0.8);
        if (soft.flat === 0) soft.open = step(soft.open, to.open, 0.75);
      }
      ({ open, flat, grow } = soft);
    }

    // and on which page
    const pb = p - ENTER - OPEN;
    const slot = HOLD + TURN;
    const i = Math.max(0, Math.min(N - 1, Math.floor(pb / slot)));
    const turn = i < N - 1 ? clamp01((pb - i * slot - HOLD) / TURN) : 0;
    let pos = pb <= 0 ? 0 : i + smooth(turn);
    if (phone) {
      // A flick can stop anywhere, so pages turn whole: past halfway the next room opens by itself
      pos = Math.round(pos);
      if (aim && (pos === aim.i || performance.now() > aim.until || pb <= 0 || p > PAGES)) aim = null;
      if (aim) pos = aim.i;
      if (flat > 0.05) pos = N - 1; // the last page lies down and gets up before any other turns
      else if (open < 0.9) pos = 0;
    }

    const settled = flat > 0 || open < 1;
    if (!drag) dragF *= Math.exp(-dt * 6);
    if (Math.abs(dragF) < 0.0005) dragF = 0;
    const want = Math.max(0, Math.min(N - 1, N - 1 - pos - dragF));
    if (phone && !drag && !settled) {
      // about 0.8 seconds a page, easing in and out, however fast the scroll was
      const k = 7.5;
      speed = Math.max(-3.4, Math.min(3.4, speed + (k * k * (want - f) - 2 * k * speed) * dt));
      f += speed * dt;
      if (Math.abs(want - f) < 0.0006 && Math.abs(speed) < 0.01) { f = want; speed = 0; }
    } else {
      f += (want - f) * (1 - Math.exp(-dt * (settled ? 16 : 10)));
      if (Math.abs(want - f) < 0.0004) f = want;
      speed = 0;
    }
    ptr.x += (ptr.tx - ptr.x) * (1 - Math.exp(-dt * 5));
    ptr.y += (ptr.ty - ptr.y) * (1 - Math.exp(-dt * 5));

    setText(!on || enter < 0.76 || flattening ? (flattening ? N : -2) : !opening ? -1 : Math.round(pos));
    grab.style.pointerEvents = open === 1 && flat === 0 ? 'auto' : 'none';

    // the hills take over from the flat painting
    const hillsOn = grow > 0;
    hills.style.visibility = hillsOn ? 'visible' : 'hidden';
    if (hillsOn) {
      const g = inOut(grow);
      const k = mix((flatView.s * 2) / box.w, 1, g);
      const cut = ((PHOTO.h - PHOTO.strip) / 2 / PHOTO.h) * 100 * (1 - smooth(grow * 1.6));
      media.style.transform = `translate3d(0,0,0) scale(${k})`;
      media.style.clipPath = cut > 0 ? `inset(${cut}% 0)` : 'none';
      painted.style.opacity = String(1 - smooth((grow - 0.3) / 0.6));
      const late = smooth((grow - 0.75) / 0.25);
      clouds.style.opacity = String(late);
      caption.style.opacity = String(late);
    }

    const drawBook = !!book && on && !hillsOn;
    canvas.style.visibility = drawBook ? 'visible' : 'hidden';
    const waiting = !book && on && !hillsOn; // still loading: the photo stands in for the book
    if (frame) frame.style.visibility = on ? 'hidden' : '';
    wait.style.visibility = waiting ? 'visible' : 'hidden';
    if (!drawBook && !waiting) { key = ''; return; }

    // on-screen place of the book: the photo, the cover, the open room, then the flat painting
    let view = cover;
    let shot = 0;
    if (enter < 1) {
      const a = frame?.getBoundingClientRect();
      const s0 = stage.getBoundingClientRect();
      const t = 1 - (1 - enter) ** 2.2; // leave the panel early, so it never slides under the menu
      if (a) view = { cx: mix(a.left + a.width / 2 - s0.left, cover.cx, t), cy: mix(a.top + a.height / 2 - s0.top, cover.cy, t), s: mix(a.width, cover.s, t) };
      shot = 1 - smooth((enter - 0.3) / 0.55);
    } else if (open > 0) {
      const t = smooth(open);
      view = { cx: mix(cover.cx, room.cx, t), cy: mix(cover.cy, room.cy, t), s: mix(cover.s, room.s, t) };
    }
    if (waiting) {
      wait.style.transform = `translate3d(${view.cx - cover.s / 2}px, ${view.cy - cover.s / 2}px, 0) scale(${view.s / cover.s})`;
      key = '';
      return;
    }
    if (flat > 0) {
      const t = inOut(flat);
      view = { cx: mix(room.cx, flatView.cx, t), cy: mix(room.cy, flatView.cy, t), s: mix(room.s, flatView.s, t) };
    }
    const live = smooth(open) * (1 - smooth(flat * 3));
    const state = { f, open, flat: inOut(flat), photo: shot, view, tiltX: -ptr.x * 0.05 * live, tiltY: ptr.y * 0.03 * live };
    const now = [f, open, flat, shot, view.cx, view.cy, view.s, state.tiltX, state.tiltY, W, H].map((v) => v.toFixed(4)).join();
    if (now === key && !busy) return;
    key = now;
    busy = book.render(state, dt);
  };

  // Drag or swipe sideways to turn a page
  const down = (e) => { if (e.button) return; drag = { x: e.clientX, id: e.pointerId }; grab.setPointerCapture(e.pointerId); grab.classList.add('is-down'); };
  const move = (e) => { if (drag && e.pointerId === drag.id) dragF = Math.max(-0.92, Math.min(0.92, (drag.x - e.clientX) / (room.s * 1.3))); };
  const up = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    grab.classList.remove('is-down');
    if (e.type !== 'pointercancel' && Math.abs(dragF) > 0.14) {
      goTo(Math.max(0, Math.min(N - 1, Math.max(0, shown) + Math.sign(dragF))));
      if (aim) dragF = 0; // the page carries on from where the finger left it
    }
  };
  const hover = (e) => { if (e.pointerType === 'mouse') { ptr.tx = (e.clientX / W) * 2 - 1; ptr.ty = (e.clientY / H) * 2 - 1; } };
  const keys = (e) => {
    if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || shown < 0 || shown >= N) return;
    if (e.target.closest?.('input,textarea,select,[contenteditable],dialog')) return;
    e.preventDefault();
    goTo(shown + (e.key === 'ArrowRight' ? 1 : -1));
  };
  const click = (e) => {
    const go = e.target.closest('[data-story-go]');
    if (go) goTo(Number(go.dataset.storyGo));
    else if (e.target.closest('[data-story-prev]')) goTo(shown - 1);
    else if (e.target.closest('[data-story-next]')) goTo(shown + 1);
  };
  grab.addEventListener('pointerdown', down);
  grab.addEventListener('pointermove', move);
  grab.addEventListener('pointerup', up);
  grab.addEventListener('pointercancel', up);
  sec.addEventListener('click', click);
  window.addEventListener('pointermove', hover, { passive: true });
  window.addEventListener('keydown', keys);

  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '350% 0px' });
  io.observe(sec);
  // Start at the first scroll, so the book is there well before anyone reaches it.
  const early = () => { if (window.scrollY > 40) { window.removeEventListener('scroll', early); load(); } };
  window.addEventListener('scroll', early, { passive: true });
  const ro = new ResizeObserver(measure);
  ro.observe(stage);
  measure();
  setText(-2);
  gsap.ticker.add(tick);

  return () => {
    dead = true;
    document.body.classList.remove('in-story');
    io.disconnect();
    ro.disconnect();
    gsap.ticker.remove(tick);
    window.removeEventListener('scroll', early);
    window.removeEventListener('pointermove', hover);
    window.removeEventListener('keydown', keys);
    book?.dispose();
  };
}
