/* ---------------------------------------------------------------------------
 * Project Detail Page (/work/<slug>/)
 * Desktop/Laptop/Phone switchers + Smooth Scroll Player + Category Prev/Next
 * --------------------------------------------------------------------------- */
import {
  WORK, PAGES_HOST,
  routeHref, shotUrl, loadStrip, catLabel, statusOf,
} from './helpers.js';
import {
  gsap, BREAKPOINT,
  initScrollElementsReveal,
} from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { initAllHovers } from '../components/hovers.js';
import { getBookCallModal } from '../components/modal.js';
import { renderFooterHtml, bindFooter } from '../components/footer.js';

const DEVICE_STORE_KEY = 'jb-device';

function getPreferredDevice() {
  try {
    const saved = localStorage.getItem(DEVICE_STORE_KEY);
    if (saved === 'desktop' || saved === 'laptop' || saved === 'phone') return saved;
  } catch {}
  return window.innerWidth < BREAKPOINT ? 'phone' : 'desktop';
}

function createPlayer(viewport, img, reduced, onStateChange) {
  const st = { y: 0, max: 0, auto: null, idle: 0, token: 0, playing: false };
  const clamp = (v) => Math.max(0, Math.min(st.max, v));
  const setY = (y) => {
    st.y = clamp(y);
    gsap.set(img, { y: -st.y });
  };
  const measure = () => {
    st.max = Math.max(0, img.offsetHeight - viewport.clientHeight);
    setY(st.y);
  };
  const play = (explicit = false) => {
    st.auto?.kill();
    st.auto = null;
    st.playing = false;
    onStateChange?.(false);
    if ((reduced && !explicit) || st.max < 8) return;
    st.playing = true;
    onStateChange?.(true);
    const dur = Math.max(6, st.max / 150);
    st.auto = gsap
      .timeline({ repeat: -1, yoyo: true, repeatDelay: 1.4, delay: 0.9 })
      .to(st, {
        y: st.max,
        duration: dur * (1 - st.y / (st.max || 1)) + 0.01,
        ease: 'sine.inOut',
        onUpdate: () => gsap.set(img, { y: -st.y }),
      });
  };
  const pause = (resumeAfter = false) => {
    st.auto?.kill();
    st.auto = null;
    st.playing = false;
    onStateChange?.(false);
    clearTimeout(st.idle);
    if (resumeAfter && !reduced) st.idle = setTimeout(play, 4000);
  };

  const onWheel = (e) => {
    if ((st.y <= 0 && e.deltaY < 0) || (st.y >= st.max - 1 && e.deltaY > 0)) return;
    e.preventDefault();
    e.stopPropagation();
    pause(true);
    setY(st.y + e.deltaY);
  };

  let drag = null;
  const onDown = (e) => {
    if (e.pointerType === 'touch') return; // let touch users scroll page effortlessly
    drag = { y: e.clientY, from: st.y };
    viewport.setPointerCapture?.(e.pointerId);
    pause(true);
  };
  const onMove = (e) => {
    if (drag) setY(drag.from - (e.clientY - drag.y) * 1.6);
  };
  const onUp = () => {
    drag = null;
  };
  const onKey = (e) => {
    const step = {
      ArrowDown: 120,
      ArrowUp: -120,
      PageDown: viewport.clientHeight * 0.9,
      PageUp: -viewport.clientHeight * 0.9,
      ' ': viewport.clientHeight * 0.9,
      Home: -1e6,
      End: 1e6,
    }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    pause(true);
    gsap.to(st, {
      y: clamp(st.y + step),
      duration: reduced ? 0 : 0.45,
      ease: 'power3.out',
      onUpdate: () => gsap.set(img, { y: -st.y }),
    });
  };

  viewport.addEventListener('wheel', onWheel, { passive: false });
  viewport.addEventListener('pointerdown', onDown);
  viewport.addEventListener('pointermove', onMove);
  viewport.addEventListener('pointerup', onUp);
  viewport.addEventListener('pointercancel', onUp);
  viewport.addEventListener('keydown', onKey);

  return {
    async load(project, device) {
      const token = ++st.token;
      pause(false);
      st.y = 0;
      gsap.set(img, { y: 0 });
      try {
        const loaded = await loadStrip(project, device);
        if (token !== st.token) return;
        img.src = loaded.src;
        await img.decode?.().catch(() => {});
      } catch {}
      if (token !== st.token) return;
      measure();
      play();
    },
    togglePlay() {
      if (st.playing) pause(false);
      else play(true);
    },
    toTop() {
      pause(false);
      gsap.to(st, { y: 0, duration: reduced ? 0 : 0.6, ease: 'power3.out', onUpdate: () => gsap.set(img, { y: -st.y }) });
    },
    measure,
    destroy() {
      ++st.token;
      st.auto?.kill();
      clearTimeout(st.idle);
      viewport.removeEventListener('wheel', onWheel);
      viewport.removeEventListener('pointerdown', onDown);
      viewport.removeEventListener('pointermove', onMove);
      viewport.removeEventListener('pointerup', onUp);
      viewport.removeEventListener('pointercancel', onUp);
      viewport.removeEventListener('keydown', onKey);
    },
  };
}

export function renderProjectHtml(slug) {
  const p = WORK.find((w) => w.repo === slug);
  if (!p) {
    return `
      <div class="page theme_on-light" data-page="project-404">
        <section class="section proj-hero theme_on-light" data-bg="light">
          <div class="container">
            <div class="grid">
              <div class="proj-head">
                <p class="l1 text-muted">Project not found</p>
                <h1 class="h2">No match for "${slug}"</h1>
                <div>
                  <a href="${routeHref('work/')}" data-link class="btn" data-hover-btn>
                    <span class="btn_label"><span class="l1" data-hover="text">Back to all work</span></span>
                    <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
        ${renderFooterHtml()}
      </div>
    `;
  }

  const sameCat = WORK.filter((w) => w.cat === p.cat);
  const idx = sameCat.findIndex((w) => w.repo === p.repo);
  const prev = sameCat.length > 1 ? sameCat[(idx - 1 + sameCat.length) % sameCat.length] : null;
  const next = sameCat.length > 1 ? sameCat[(idx + 1) % sameCat.length] : null;
  const similar = sameCat.filter((w) => w.repo !== p.repo).slice(0, 3);
  const initialDevice = getPreferredDevice();

  return `
    <div class="page theme_on-light" data-page="project" data-project-slug="${p.repo}">
      <section class="section proj-hero theme_on-light" data-bg="light">
        <div class="container">
          <div class="grid">
            <div class="proj-head">
              <nav aria-label="Breadcrumb" class="l1 text-muted" style="display:flex;gap:var(--u-12);align-items:center;">
                <a href="${routeHref('work/')}" data-link data-hover-link>
                  <span class="link_label"><span data-hover="text">All work</span><span class="is-2" data-hover="text" aria-hidden="true">All work</span></span>
                  <span class="link_line"></span>
                </a>
                <span>/</span>
                <a href="${routeHref(`work/?type=${p.cat}`)}" data-link data-hover-link>
                  <span class="link_label"><span data-hover="text">${catLabel(p.cat)}</span><span class="is-2" data-hover="text" aria-hidden="true">${catLabel(p.cat)}</span></span>
                  <span class="link_line"></span>
                </a>
              </nav>

              <h1 class="h2" data-scroll-reveal="h">${p.title}</h1>
              <p class="p1 text-muted" style="max-width:min(540px, 100%);">${p.line || p.summary}</p>

              <div class="proj-meta-bar">
                <div style="display:flex;flex-wrap:wrap;gap:var(--u-16);align-items:center;">
                  <span class="l1">${p.kind}</span>
                  <span class="l1 text-muted">${statusOf(p)}</span>
                  <span class="l1 text-muted">${p.year}</span>
                </div>

                <div class="proj-devices" role="group" aria-label="Preview viewport">
                  ${['desktop', 'laptop', 'phone'].map((d) => `
                    <button type="button" class="work-filter-btn l1 ${initialDevice === d ? 'is-active' : ''}" data-device-btn="${d}">
                      ${d[0].toUpperCase() + d.slice(1)}
                    </button>`).join('')}
                </div>

                <div style="display:flex;flex-wrap:wrap;gap:var(--u-12);align-items:center;">
                  <button type="button" class="btn btn--ghost" data-similar-cta-top data-hover-btn>
                    <span class="btn_label"><span class="l1" data-hover="text">Start a similar project</span></span>
                    <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                  </button>
                  <a href="${p.url}" target="_blank" rel="noopener" class="btn" data-hover-btn>
                    <span class="btn_label"><span class="l1" data-hover="text">${p.concept ? 'Open concept demo' : (p.url.startsWith(PAGES_HOST) ? 'Open live demo' : 'Visit live site')} ↗</span></span>
                    <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section proj-stage-section theme_on-light" data-bg="light">
        <div class="container">
          <div class="grid">
            <div class="proj-stage-wrap">
              <div class="proj-frame is-${initialDevice}" data-proj-frame>
                <div class="proj-player_viewport" tabindex="0" role="region" aria-label="${p.title} scrollable preview" data-proj-viewport>
                  <div class="proj-player_track">
                    <img src="${shotUrl(p)}" alt="${p.title} — ${p.kind} ${p.concept ? 'website concept' : 'web build'} full-page capture by Jeremy Bareh" data-proj-img />
                  </div>
                </div>
              </div>

              <div class="proj-controls">
                <button type="button" class="btn btn--ghost" data-player-toggle data-hover-btn>
                  <span class="btn_label"><span class="l1" data-hover="text" data-player-toggle-label>Pause</span></span>
                  <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                </button>
                <button type="button" class="btn btn--ghost" data-player-top data-hover-btn>
                  <span class="btn_label"><span class="l1" data-hover="text">Back to top</span></span>
                  <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                </button>
              </div>
            </div>

            <div class="proj-details-grid">
              <div class="proj-details_summary">
                <p class="l1 text-muted">About this build</p>
                <p class="p1">${p.summary || p.line}</p>
                <p class="proj-provenance p2 text-muted">${
                  p.concept
                    ? 'Independent concept study — designed and developed by Jeremy Bareh around a real business scenario. Not commissioned by, endorsed by, or affiliated with the business shown.'
                    : (!p.url.startsWith(PAGES_HOST)
                      ? 'Live published website engineered by Jeremy Bareh.'
                      : 'Published showcase build by Jeremy Bareh — part of an archive that consists mainly of independent concepts based on real businesses alongside select live launches and studio tools.')
                }</p>
              </div>
              <div class="proj-details_actions">
                <p class="l1 text-muted">Want something similar?</p>
                <button type="button" class="btn" data-similar-cta data-hover-btn>
                  <span class="btn_label"><span class="l1" data-hover="text">Start a similar project</span></span>
                  <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                </button>
              </div>
            </div>

            <nav class="proj-pager" aria-label="Adjacent projects in category">
              ${prev ? `
                <a href="${routeHref(`work/${prev.repo}/`)}" data-link class="l1" data-hover-link data-proj-prev>
                  <span class="link_label"><span data-hover="text">&larr; Previous: ${prev.title}</span><span class="is-2" data-hover="text" aria-hidden="true">&larr; Previous: ${prev.title}</span></span>
                  <span class="link_line"></span>
                </a>` : '<span></span>'}
              ${next ? `
                <a href="${routeHref(`work/${next.repo}/`)}" data-link class="l1" data-hover-link data-proj-next>
                  <span class="link_label"><span data-hover="text">Next: ${next.title} &rarr;</span><span class="is-2" data-hover="text" aria-hidden="true">Next: ${next.title} &rarr;</span></span>
                  <span class="link_line"></span>
                </a>` : '<span></span>'}
            </nav>

            ${similar.length ? `
              <div class="proj-similar">
                <h2 class="h4">More in ${catLabel(p.cat)}</h2>
                <div class="proj-similar_grid">
                  ${similar.map((s) => `
                    <a href="${routeHref(`work/${s.repo}/`)}" data-link class="work-card">
                      <div class="work-card_media"><img src="${shotUrl(s)}" alt="${s.title} — ${s.kind} ${s.concept ? 'website concept' : 'web build'} preview" loading="lazy" /></div>
                      <span class="l2 text-muted">${statusOf(s)} · ${s.year}</span>
                      <h3 class="h6">${s.title}</h3>
                    </a>`).join('')}
                </div>
              </div>` : ''}
          </div>
        </div>
      </section>

      ${renderFooterHtml()}
    </div>
  `;
}

export function mountProjectPage(root, { params }) {
  const p = WORK.find((w) => w.repo === params?.slug);
  initScrollElementsReveal(root);
  initAllHovers(root);
  bindFooter(root);
  if (!p) return () => {};

  const reduced = isReducedMotion();
  const frame = root.querySelector('[data-proj-frame]');
  const viewport = root.querySelector('[data-proj-viewport]');
  const img = root.querySelector('[data-proj-img]');
  const toggleBtn = root.querySelector('[data-player-toggle]');
  const toggleLbl = root.querySelector('[data-player-toggle-label]');
  const topBtn = root.querySelector('[data-player-top]');
  const similarBtn = root.querySelector('[data-similar-cta]');

  const player = createPlayer(viewport, img, reduced, (playing) => {
    if (toggleLbl) toggleLbl.textContent = playing ? 'Pause' : 'Play';
  });

  const setDevice = (dev) => {
    try { localStorage.setItem(DEVICE_STORE_KEY, dev); } catch {}
    root.querySelectorAll('[data-device-btn]').forEach((b) => b.classList.toggle('is-active', b.dataset.deviceBtn === dev));
    frame.classList.remove('is-desktop', 'is-laptop', 'is-phone');
    frame.classList.add(`is-${dev}`);
    player.load(p, dev);
    setTimeout(() => player.measure(), 600);
  };

  root.querySelectorAll('[data-device-btn]').forEach((b) => {
    b.addEventListener('click', () => setDevice(b.dataset.deviceBtn));
  });

  toggleBtn?.addEventListener('click', () => player.togglePlay());
  topBtn?.addEventListener('click', () => player.toTop());
  root.querySelectorAll('[data-similar-cta], [data-similar-cta-top]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const modal = getBookCallModal();
      if (modal) modal.open({ message: `Interested in a ${p.kind.toLowerCase()} similar to ${p.title}.` }, btn);
    });
  });

  const onResize = () => player.measure();
  window.addEventListener('resize', onResize);
  player.load(p, getPreferredDevice());

  return () => {
    window.removeEventListener('resize', onResize);
    player.destroy();
  };
}
