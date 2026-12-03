/* ---------------------------------------------------------------------------
 * Home Page (15 ERA-matched sections, 10% Jeremy Bareh brand & projects)
 * --------------------------------------------------------------------------- */
import { CATEGORIES, PALETTES, FONTS, WORK, catLabel, countByCategory, shotUrl, routeHref, assetUrl } from './helpers.js';
import {
  gsap,
  ScrollTrigger,
  BREAKPOINT,
  DUR_S,
  DUR_M,
  DUR_L,
  animateTextA,
  animateTextH,
  animateTextP,
  animateCtn,
  animateSlide,
  initScrollElementsReveal,
  initAllParallax,
  fitAllText,
} from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { MARK_SVG, renderCircleButton } from '../components/mark.js';
import { renderFooterHtml, bindFooter } from '../components/footer.js';
import { initAllHovers } from '../components/hovers.js';
import { openMobilePinTip, getBookCallModal } from '../components/modal.js';
import { Configurator } from '../configurator.js';

const HERO_PINS = [
  { project: 'the-ark-music-shillong', leftPct: 29.58, topPct: 69.8, leftMob: 23.03, topMob: 70.91, role: 'Music Academy' },
  { project: 'ri-and-last', leftPct: 50.94, topPct: 74.2, leftMob: 51.24, topMob: 74.03, role: 'Artisan Store' },
  { project: 'robert-junior-patisserie', leftPct: 67.36, topPct: 69.5, leftMob: 72.94, topMob: 70.47, role: 'Bakery & Cafe' },
];

const REASONS = [
  {
    num: '01 / 03',
    title: 'One person',
    body: "I design and build sites on my own, mostly for small businesses, studios and founders. You deal with me from the first call to launch day, so nothing gets lost between a designer and a developer.",
  },
  {
    num: '02 / 03',
    title: 'Fixed quote',
    body: 'Every project begins by clarifying who it is for and what it has to do. You get a written brief, a timeline and a fixed price before any design starts.',
  },
  {
    num: '03 / 03',
    title: 'Tested on phones',
    body: 'I write the front end by hand, set up Shopify or custom stores, and connect a CMS you can edit yourself. Everything is tested on real phones before it goes live.',
  },
];

function buildWhatIBuildSlides() {
  const byCat = {
    brand: WORK.filter((w) => w.cat === 'brand'),
    store: WORK.filter((w) => w.cat === 'store'),
    portfolio: WORK.filter((w) => w.cat === 'portfolio'),
    app: WORK.filter((w) => w.cat === 'app'),
  };
  return [
    {
      num: '01 / 04',
      title: 'Websites',
      count: `${byCat.brand.length} shipped`,
      example: byCat.brand[0],
      filterHref: routeHref('work/?type=brand'),
      body: 'Business sites and landing pages built around one clear idea, written and structured so visitors know what to do next.',
    },
    {
      num: '02 / 04',
      title: 'Online stores',
      count: `${byCat.store.length} shipped`,
      example: byCat.store[0],
      filterHref: routeHref('work/?type=store'),
      body: 'Shopify and custom stores with product storytelling and a checkout that stays out of the way.',
    },
    {
      num: '03 / 04',
      title: 'Portfolios',
      count: `${byCat.portfolio.length} shipped`,
      example: byCat.portfolio[0],
      filterHref: routeHref('work/?type=portfolio'),
      body: 'Image-first sites for photographers, designers and studios with editable CMS galleries and calm pacing.',
    },
    {
      num: '04 / 04',
      title: 'Apps',
      count: `${byCat.app.length} shipped`,
      example: byCat.app[0],
      filterHref: routeHref('work/?type=app'),
      body: 'Web and mobile tools built from the first sketch through dashboards, workflows and live release.',
    },
  ];
}

const CAT_SCENE_IMG = {
  store: { src: assetUrl('images/scenes/cat-store.webp'), cta: (n) => `See all ${n} stores` },
  food: { src: assetUrl('images/scenes/cat-food.webp'), cta: (n) => `See all ${n} food & bakeries` },
  brand: { src: assetUrl('images/scenes/cat-brand.webp'), cta: (n) => `See all ${n} brands` },
  learn: { src: assetUrl('images/scenes/cat-learn.webp'), cta: (n) => `See all ${n} schools & events` },
  portfolio: { src: assetUrl('images/scenes/cat-portfolio.webp'), cta: (n) => `See all ${n} portfolios` },
  app: { src: assetUrl('images/scenes/cat-app.webp'), cta: (n) => `See all ${n} apps & games` },
};

const CAT_DESCS = {
  store: 'Online stores & local shops built for clear browsing and easy checkout.',
  food: 'Menus, tables, delivery and bakeries designed to convert hungry visitors.',
  brand: 'Clear business websites grounded in who you are and what customers came to do.',
  learn: 'Admissions, event registrations and schedules structured for parents and students.',
  portfolio: 'Image-first showcases for studios, photographers and creative work.',
  app: 'Web tools, interactive calculators and utilities built to run fast in the browser.',
};

const FAQ_ITEMS = [
  {
    q: 'What it costs',
    a: "Tell me what you're working on and I'll reply within two working days with next steps, a rough timeline and a price range. Before any design starts, you get a written brief, a timeline and a fixed quote.",
  },
  {
    q: 'How long it takes',
    a: 'Every project starts with a 30-minute call, followed by a written plan and timeline before design begins. After you share your brief, I send a realistic timeline within two working days.',
  },
  {
    q: 'Can I update it myself?',
    a: 'Yes. Websites and online stores can be connected to Shopify or a headless CMS you can edit yourself, so you can update copy, products and new work on your own.',
  },
  {
    q: 'After launch',
    a: 'Everything is tested on real phones before it goes live, and I stay on after launch to help with tweaks, updates and keeping the site fast.',
  },
];

export function renderHomeHtml() {
  const counts = countByCategory();
  const buildSlides = buildWhatIBuildSlides();

  const pinsHtml = HERO_PINS.map((pin) => {
    const p = WORK.find((w) => w.repo === pin.project) || WORK[0];
    return `
      <a href="${routeHref(`work/${p.repo}/`)}" data-link class="hero-pin"
         style="--pin-l:${pin.leftPct}%;--pin-t:${pin.topPct}%;--pin-l-m:${pin.leftMob}%;--pin-t-m:${pin.topMob}%;"
         data-pin-repo="${p.repo}" data-pin-title="${p.title}" data-pin-line="${p.line}"
         data-pin-shot="${shotUrl(p)}"
         aria-label="Inspect ${p.title} (${p.kind})">
        <span class="hero-pin_pulse" aria-hidden="true"></span>
        <span class="hero-pin_dot" aria-hidden="true"></span>
      </a>`;
  }).join('');

  const reasonSlidesHtml = REASONS.map((r, i) => `
    <article class="slider-slide ${i === 0 ? 'is-active' : ''}" data-slide-idx="${i}">
      <div class="slider-slide_left">
        <span class="l1 text-muted" data-part="p" ${i === 0 ? 'data-assert="l1"' : ''}>${r.num}</span>
        <div class="u-16"></div>
        <h2 class="h2" data-part="h" ${i === 0 ? 'data-assert="h2"' : ''}>${r.title}</h2>
      </div>
      <div class="slider-slide_right">
        <p class="p1" data-part="p" ${i === 0 ? 'data-assert="p1"' : ''}>${r.body}</p>
      </div>
    </article>`).join('');

  const buildSlidesHtml = buildSlides.map((b, i) => `
    <article class="slider-slide ${i === 0 ? 'is-active' : ''}" data-slide-idx="${i}">
      <div class="slider-slide_left">
        <span class="l1 text-muted" data-part="p">${b.num} · ${b.count}</span>
        <div class="u-16"></div>
        <h3 class="h2" data-part="h">${b.title}</h3>
      </div>
      <div class="slider-slide_right">
        <p class="p1" data-part="p">${b.body}</p>
        ${b.example ? `<p class="l1" data-part="p">Example: <a href="${routeHref(`work/${b.example.repo}/`)}" data-link data-hover-link><span class="link_label"><span data-hover="text">${b.example.title}</span><span class="is-2" data-hover="text" aria-hidden="true">${b.example.title}</span></span><span class="link_line"></span></a></p>` : ''}
        <div data-part="ctn">
          <a class="btn" href="${b.filterHref}" data-link data-hover-btn ${i === 0 ? 'data-assert="btn-pill"' : ''}>
            <span class="btn_label"><span class="l1" data-hover="text">Open ${b.title.toLowerCase()}</span></span>
            <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
          </a>
        </div>
      </div>
    </article>`).join('');

  const catTabsHtml = CATEGORIES.map(([id, label], i) => {
    const n = counts[id] || 0;
    return `
      <button type="button" class="amen-tab_btn h5 ${i === 0 ? 'is-active' : ''}" data-cat-tab="${id}" data-cat-idx="${i}">
        <span>${label}</span>
        <span class="l1">${String(n).padStart(2, '0')}</span>
      </button>`;
  }).join('');

  const catMediaHtml = CATEGORIES.map(([id, label, desc], i) => {
    const meta = CAT_SCENE_IMG[id] || CAT_SCENE_IMG.brand;
    return `
      <div class="amen-slide-bg ${i === 0 ? 'is-active' : ''}" data-cat-panel="${id}" data-cat-idx="${i}">
        <img src="${meta.src}" alt="${label} showcase monitor" class="img-cover" loading="${i === 0 ? 'eager' : 'lazy'}" />
      </div>`;
  }).join('');

  const radioChip = (name, val, label) => `
    <label class="config-chip l1">
      <input type="radio" name="${name}" value="${val}" class="sr-only" />
      <span>${label}</span>
    </label>`;

  const fontChipsHtml = Object.entries(FONTS).map(([k, v]) => radioChip('font', k, v.label)).join('');

  const typeChipsHtml = [
    ['store', 'Store'],
    ['website', 'Website'],
    ['portfolio', 'Portfolio'],
    ['app', 'App'],
  ].map(([k, label]) => radioChip('type', k, label)).join('');

  const layoutChipsHtml = [
    ['split', 'Split'],
    ['centered', 'Centered'],
    ['editorial', 'Editorial'],
  ].map(([k, label]) => radioChip('layout', k, label)).join('');

  const motionChipsHtml = [
    ['calm', 'Calm'],
    ['lively', 'Lively'],
    ['max', 'Max'],
  ].map(([k, label]) => radioChip('motion', k, label)).join('');

  const faqHtml = FAQ_ITEMS.map((item, idx) => `
    <div class="faq-item" data-accordion-card>
      <button type="button" class="faq-btn" aria-expanded="false" aria-controls="faq-panel-${idx}" data-accordion-btn>
        <span class="h4" ${idx === 0 ? 'data-assert="h4"' : ''}>${item.q}</span>
        <span class="faq-plus" aria-hidden="true"></span>
      </button>
      <div id="faq-panel-${idx}" class="faq-panel" data-accordion-panel>
        <div class="faq-panel_body">
          <p class="p1 text-muted">${item.a}</p>
        </div>
      </div>
    </div>`).join('');

  return `
    <div class="page" data-page="home">
      <!-- SECTION 2: HERO (580vh desktop) -->
      <section class="hero-scroll-area theme_on-dark" data-bg="dark">
        <div class="hero-w hero-s theme_on-dark" id="hero">
          <div class="hero-w_bg">
            <div class="hero-w_bg-inner" data-hero-bg>
              <picture>
                <source media="(max-width: 991px)" srcset="${assetUrl('images/scenes/hero-day-m.webp')}" />
                <img src="${assetUrl('images/scenes/hero-day.webp')}" alt="Jeremy Bareh creative studio desk overlooking Khasi Hills by day" class="hero-w_bg-img hero-w_bg_master_img is-day" data-hero-day fetchpriority="high" />
              </picture>
              <picture>
                <source media="(max-width: 991px)" srcset="${assetUrl('images/scenes/hero-night-m.webp')}" />
                <img src="${assetUrl('images/scenes/hero-night.webp')}" alt="Jeremy Bareh studio desk overlooking Shillong lights by night" class="hero-w_bg-img is-night" data-hero-night loading="lazy" />
              </picture>
              <div class="hero-pins" data-hero-pins data-hero-late>${pinsHtml}</div>
            </div>
            <div class="hero-w_scrim" aria-hidden="true"></div>
          </div>

          <div class="container hero-w_ctn">
            <div class="hero-w_copy" data-hero-copy>
              <div class="hero-title_wrap" data-glide-hero data-glide-target>
                <h1 class="h1 hero_h1 hero-s_title_h1" data-assert="hero-h1" data-hero-part="h">JEREMY BAREH</h1>
                <span class="a1 hero_script hero-s_logo_a" data-assert="hero-script" data-hero-part="a">websites</span>
              </div>
              <div class="hero_line_w" data-hero-part="ctn" data-hero-late>
                <span class="p1">A site —</span>
                <div class="hero_switch" role="group" aria-label="Studio lighting">
                  <button type="button" class="hero_switch_btn l1 is-active" data-tab-trigger="day" aria-pressed="true">by day</button>
                  <button type="button" class="hero_switch_btn l1" data-tab-trigger="night" aria-pressed="false">by night</button>
                </div>
                <span class="p1">— that works for you</span>
              </div>
            </div>

            <div class="hero_bottom_cta" data-hero-part="ctn" data-hero-late>
              ${renderCircleButton({ label: 'See the work', href: routeHref('work/'), extraClass: 'theme_on-dark' })}
            </div>
          </div>
        </div>
      </section>

      <!-- Hover tooltip element for Hero pins (desktop) -->
      <div class="hero-tip" data-hero-tip aria-hidden="true">
        <img class="hero-tip_thumb" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/%3E" alt="" data-tip-img />
        <p class="h6" data-tip-title></p>
        <p class="p2 text-muted" data-tip-line></p>
      </div>

      <!-- SECTION 3: ARCH INTRO -->
      <section class="section arch theme_on-light benefits-intro-w" data-bg="light" data-assert="arch">
        <svg class="benefits-intro_curve" viewBox="0 0 1000 220" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
          <defs>
            <path id="arch-curve-path" d="M 60 205 A 450 450 0 0 1 940 205" />
          </defs>
          <text class="benefits-intro_curve-text" text-anchor="middle">
            <textPath href="#arch-curve-path" startOffset="50%" data-curved-text>Three reasons to work with me</textPath>
          </text>
        </svg>
        <span class="sr-only">Three reasons to work with me</span>
      </section>

      <!-- SECTION 4: REASONS SLIDER -->
      <section class="section theme_on-light slider-section" data-bg="light" data-slider="reasons">
        <div class="container">
          <div class="slider-shell">
            <div class="slider-progress"><div class="slider-progress_bar" data-slider-bar></div></div>
            <div class="slider-stage">${reasonSlidesHtml}</div>
            <div class="slider-nav">
              <div class="slider-dots">
                ${REASONS.map((r, i) => `<button type="button" class="slider-dot l1 ${i === 0 ? 'is-active' : ''}" data-slider-dot="${i}">${String(i + 1).padStart(2, '0')}</button>`).join('')}
              </div>
              <div class="slider-arrows">
                <button type="button" class="btn-ico" data-slider-prev data-hover-btn aria-label="Previous reason">
                  <span class="btn_ico" data-hover="ico"><svg viewBox="0 0 18 12" width="16" height="12" fill="none" aria-hidden="true"><path d="M17 6H1M1 6L6 1M1 6L6 11" stroke="currentColor" stroke-width="1.4"/></svg></span>
                  <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                </button>
                <button type="button" class="btn-ico" data-slider-next data-hover-btn aria-label="Next reason">
                  <span class="btn_ico" data-hover="ico"><svg viewBox="0 0 18 12" width="16" height="12" fill="none" aria-hidden="true"><path d="M1 6H17M17 6L12 1M17 6L12 11" stroke="currentColor" stroke-width="1.4"/></svg></span>
                  <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 5: QUOTE OVER IMAGE -->
      <section class="section theme_on-dark quote-w" data-bg="dark" data-parallax="w">
        <div class="quote-w_bg">
          <picture>
            <source media="(max-width: 991px)" srcset="${assetUrl('images/scenes/quote-bg-m.webp')}" />
            <img src="${assetUrl('images/scenes/quote-bg.webp')}" alt="Warm plastered studio wall and natural stone shelf" class="img-cover" data-parallax="img-out" loading="lazy" />
          </picture>
        </div>
        <div class="quote-w_scrim" aria-hidden="true"></div>
        <div class="container quote-w_ctn">
          <div class="grid" data-assert="grid">
            <div class="quote-w_inner" data-scroll-reveal="w">
              <p class="l1 text-muted" data-scroll-reveal="p">Working principle</p>
              <blockquote class="h3" data-assert="h3" data-scroll-reveal="h">You deal with me from the first call to launch day, so nothing gets lost between a designer and a developer.</blockquote>
              <p class="a2" data-scroll-reveal="a">Jeremy</p>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 6: SIDEWAYS CHAPTER (3 PANELS PINNED) -->
      <section class="loc-scroll-area theme_on-light" data-bg="light" data-scroll-horizontal>
        <div class="loc-pin" data-hor-pin>
          <div class="loc-track" data-hor-track>
            <!-- Panel 1: Who I am -->
            <div class="loc-panel loc-panel--intro">
              <div class="flower flower--loc-info" data-blossom aria-hidden="true">
                <img src="${assetUrl('media/blossom-1.webp')}" alt="" loading="lazy" />
              </div>
              <div class="grid fill" data-scroll-reveal="w" data-hor-first>
                <div class="loc-panel_col1">
                  <span class="l1 text-muted" data-scroll-reveal="p">Shillong, Meghalaya</span>
                  <h2 class="h3" data-scroll-reveal="h">Independent designer &amp; developer.</h2>
                  <p class="p1" data-scroll-reveal="p">I design and build websites, online stores, portfolios and apps for small businesses, studios and founders. They load quickly, work well on phones and are easy to update.</p>
                </div>
                <div class="loc-panel_col2" data-scroll-reveal="ctn">
                  ${renderCircleButton({ label: 'Get in touch', href: routeHref('contact/') })}
                </div>
              </div>
            </div>

            <!-- Panel 2: FROM / SKETCH / TO LIVE -->
            <div class="loc-panel loc-panel--title">
              <div class="flower flower--loc-intro" data-blossom aria-hidden="true">
                <img src="${assetUrl('media/blossom-2.webp')}" alt="" loading="lazy" />
              </div>
              <div class="grid fill" data-scroll-reveal="w">
                <div class="loc-drift-lines">
                  <span class="h2" data-drift-line="0" data-scroll-reveal="h">FROM</span>
                  <span class="h2" data-drift-line="1" data-scroll-reveal="h">SKETCH</span>
                  <span class="h2" data-drift-line="2" data-scroll-reveal="h">TO LIVE</span>
                </div>
                <div class="loc-panel_media">
                  <div class="loc-process-frame" data-scroll-reveal="slide">
                    <img src="${assetUrl('images/scenes/process-studio.webp')}" alt="Sketchpad with pencil beside laptop displaying real client website" class="img-cover" loading="lazy" />
                  </div>
                  <div data-scroll-reveal="ctn">
                    ${renderCircleButton({ label: 'See the work', href: routeHref('work/') })}
                  </div>
                </div>
              </div>
            </div>

            <!-- Panel 3: 5-stop Process Path -->
            <div class="loc-panel loc-panel--path">
              <div class="flower flower--loc-path" data-blossom aria-hidden="true">
                <img src="${assetUrl('media/blossom-3.webp')}" alt="" loading="lazy" />
              </div>
              <div class="grid fill" data-scroll-reveal="w">
                <div class="loc-path_wrap">
                  <h3 class="h4" data-scroll-reveal="h">The site you wanted yours this year</h3>
                  <div class="loc-path_svg-box" data-path-draw>
                    <svg viewBox="0 0 1100 120" width="1100" height="120" fill="none" aria-hidden="true">
                      <path d="M20 90 C 160 10, 260 110, 410 60 C 560 10, 660 110, 820 55 C 930 20, 1020 75, 1080 35" stroke="currentColor" stroke-width="1.5" />
                      <circle cx="20" cy="90" r="5" fill="currentColor" />
                      <circle cx="285" cy="76" r="5" fill="currentColor" />
                      <circle cx="550" cy="40" r="5" fill="currentColor" />
                      <circle cx="820" cy="55" r="5" fill="currentColor" />
                      <circle cx="1080" cy="35" r="5" fill="currentColor" />
                    </svg>
                  </div>
                  <ol class="loc-path_stops">
                    <li class="loc-path_stop" data-scroll-reveal="ctn"><span class="l1">01 · Call</span><p class="p2 text-muted">A 30-minute call to align on goals.</p></li>
                    <li class="loc-path_stop" data-scroll-reveal="ctn"><span class="l1">02 · Brief</span><p class="p2 text-muted">Written brief, timeline and fixed price.</p></li>
                    <li class="loc-path_stop" data-scroll-reveal="ctn"><span class="l1">03 · Design</span><p class="p2 text-muted">Real fonts, colours and layout before code.</p></li>
                    <li class="loc-path_stop" data-scroll-reveal="ctn"><span class="l1">04 · Build</span><p class="p2 text-muted">Hand-coded front end tested on phones.</p></li>
                    <li class="loc-path_stop" data-scroll-reveal="ctn"><span class="l1">05 · Launch</span><p class="p2 text-muted">Go live with clean handoff and support.</p></li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 7: CLOUDS & KHASI HILLS LANDSCAPE -->
      <section class="section loc-w theme_on-brand" data-bg="light" data-assert="sky-section">
        <picture>
          <source media="(max-width: 991px)" srcset="${assetUrl('images/scenes/khasi-hills-m.webp')}" />
          <img src="${assetUrl('images/scenes/khasi-hills.webp')}" alt="Layered misty pine ridges of the Khasi Hills in Shillong" class="loc-w_img" data-hills-img loading="lazy" />
        </picture>
        <div class="loc-clouds" aria-hidden="true">
          <div class="loc-cloud_layer is-1"><img src="${assetUrl('images/scenes/cloud-1.webp')}" alt="" loading="lazy" /><img src="${assetUrl('images/scenes/cloud-1.webp')}" alt="" loading="lazy" /></div>
          <div class="loc-cloud_layer is-2"><img src="${assetUrl('images/scenes/cloud-2.webp')}" alt="" loading="lazy" /><img src="${assetUrl('images/scenes/cloud-2.webp')}" alt="" loading="lazy" /></div>
          <div class="loc-cloud_layer is-3"><img src="${assetUrl('images/scenes/cloud-3.webp')}" alt="" loading="lazy" /><img src="${assetUrl('images/scenes/cloud-3.webp')}" alt="" loading="lazy" /></div>
        </div>
        <div class="loc-w_caption" data-scroll-reveal="w">
          <p class="c1" data-assert="c1" data-scroll-reveal="h">Shillong, Meghalaya, India</p>
        </div>
      </section>

      <!-- SECTION 8: WHAT I BUILD SLIDER -->
      <section class="section theme_on-light slider-section slider-section--angled" data-bg="light" data-slider="what">
        <div class="container">
          <div class="slider-shell">
            <div class="slider-progress"><div class="slider-progress_bar" data-slider-bar></div></div>
            <div class="slider-stage">${buildSlidesHtml}</div>
            <div class="slider-nav">
              <div class="slider-dots">
                ${buildSlides.map((b, i) => `<button type="button" class="slider-dot l1 ${i === 0 ? 'is-active' : ''}" data-slider-dot="${i}">${b.title}</button>`).join('')}
              </div>
              <div class="slider-arrows">
                <button type="button" class="btn-ico" data-slider-prev data-hover-btn aria-label="Previous discipline">
                  <span class="btn_ico" data-hover="ico"><svg viewBox="0 0 18 12" width="16" height="12" fill="none" aria-hidden="true"><path d="M17 6H1M1 6L6 1M1 6L6 11" stroke="currentColor" stroke-width="1.4"/></svg></span>
                  <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                </button>
                <button type="button" class="btn-ico" data-slider-next data-hover-btn aria-label="Next discipline">
                  <span class="btn_ico" data-hover="ico"><svg viewBox="0 0 18 12" width="16" height="12" fill="none" aria-hidden="true"><path d="M1 6H17M17 6L12 1M17 6L12 11" stroke="currentColor" stroke-width="1.4"/></svg></span>
                  <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 9: SHORT STATEMENT -->
      <section class="section theme_on-light loc-info-w" data-bg="light" data-short-statement>
        <div class="flower flower--apart-info" data-parallax="ctn-down" aria-hidden="true">
          <img src="${assetUrl('media/blossom-2.webp')}" alt="" loading="lazy" />
        </div>
        <div class="container">
          <div class="grid">
            <div class="loc-info_inner" data-scroll-reveal="w">
              <div class="loc-info_line" data-scroll-reveal="line"></div>
              <p class="h4" data-scroll-reveal="h">${WORK.length} shipped websites, online stores, portfolios and apps — each one built around the people behind it.</p>
              <div style="width:var(--48px);height:var(--48px);" data-scroll-reveal="ctn">${MARK_SVG}</div>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 10: 6 WORK CATEGORIES PINNED -->
      <section class="amen-scroll-area theme_on-dark" data-bg="dark" data-amen-section>
        <div class="amen-pin">
          <div class="amen-stage" data-amen-stage>
            <div class="amen-media-layer" data-amen-media>${catMediaHtml}</div>
            <div class="container amen-ui">
              <div class="grid fill" style="align-items:center;">
                <div class="amen-tabs_list" role="tablist" aria-label="Project categories" data-amen-tabs>
                  <div class="amen-tab_highlight" data-amen-highlight aria-hidden="true"></div>
                  ${catTabsHtml}
                </div>
                <div class="amen-detail" data-amen-detail>
                  <span class="l1 text-muted" data-cat-desc-count>${counts[CATEGORIES[0][0]] || 0} projects</span>
                  <p class="h5" data-assert="h5" data-cat-desc>${CAT_DESCS[CATEGORIES[0][0]]}</p>
                  <div data-cat-cta-wrap>
                    ${renderCircleButton({
                      label: CAT_SCENE_IMG[CATEGORIES[0][0]].cta(counts[CATEGORIES[0][0]] || 0),
                      href: routeHref(`work/?type=${CATEGORIES[0][0]}`),
                      extraClass: 'theme_on-dark',
                      attrs: 'data-cat-cta data-assert="btn-circle"',
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 11: ARCH "THE SITE TO MAKE YOURS" + BUILD YOURS -->
      <section class="section arch theme_on-light make-yours-arch" id="build-yours" data-bg="light">
        <div class="flower flower--interior" data-parallax="ctn-up" aria-hidden="true">
          <img src="${assetUrl('media/blossom-2.webp')}" alt="" loading="lazy" />
        </div>
        <div class="container">
          <div class="grid">
            <div class="make-yours_head" data-scroll-reveal="w">
              <h2 class="h2" data-scroll-reveal="h">The site to Make yours</h2>
            </div>

            <div class="make-yours_cols">
              <div class="make-yours_col-l" data-parallax="ctn-down">
                <div class="make-yours_img-frame" data-scroll-reveal="slide">
                  <img src="${assetUrl('images/scenes/arch-showcase-1.webp')}" alt="Mynséra bespoke invitations website on studio monitor" class="img-cover" loading="lazy" />
                </div>
                <h3 class="h6" data-assert="h6">Mynséra — Wedding Stationery &amp; Keepsakes</h3>
                <p class="p2 text-muted">Warm editorial typography and instant WhatsApp quote flow for a Shillong studio.</p>
                <a href="${routeHref('work/dream_craft/')}" data-link class="l1" data-hover-link>
                  <span class="link_label"><span data-hover="text">Inspect case</span><span class="is-2" data-hover="text" aria-hidden="true">Inspect case</span></span>
                  <span class="link_line"></span>
                </a>
              </div>

              <div class="make-yours_col-r" data-parallax="ctn-up">
                <div class="make-yours_img-frame" data-scroll-reveal="slide">
                  <img src="${assetUrl('images/scenes/arch-showcase-2.webp')}" alt="Meghalaya Model United Nations conference site on display" class="img-cover" loading="lazy" />
                </div>
                <h3 class="h6">Meghalaya MUN — Conference Edition</h3>
                <p class="p2 text-muted">High-impact typography and delegation registration flow built for speed on mobile.</p>
                <a href="${routeHref('work/meghalaya-mun/')}" data-link class="l1" data-hover-link>
                  <span class="link_label"><span data-hover="text">Inspect case</span><span class="is-2" data-hover="text" aria-hidden="true">Inspect case</span></span>
                  <span class="link_line"></span>
                </a>
              </div>
            </div>

            <!-- Interactive Build Yours Tool -->
            <div class="config-studio">
              <div class="config-studio_stage">
                <div class="config-studio_canvas-wrap">
                  <canvas id="preview-canvas" class="config-studio_canvas" width="1200" height="825" aria-label="Live interactive website preview canvas"></canvas>
                </div>
                <p class="p2 text-muted" data-cfg-summary></p>
                <p class="l2 text-muted" data-cfg-status aria-live="polite"></p>
              </div>

              <form id="cfg" class="config-studio_form">
                <div>
                  <p class="l1 text-muted">Interactive configurator</p>
                  <h3 class="h4">Build your brief</h3>
                </div>

                <label class="jb-field">
                  <span class="l1">Business name</span>
                  <input type="text" name="name" placeholder="Your studio or shop name" />
                </label>

                <label class="jb-field">
                  <span class="l1">Headline idea</span>
                  <input type="text" name="headline" placeholder="What should visitors read first?" />
                </label>

                <div class="jb-field">
                  <span class="l1">Type</span>
                  <div class="config-chips">${typeChipsHtml}</div>
                </div>

                <div class="jb-field">
                  <span class="l1">Palette</span>
                  <div class="swatches"></div>
                </div>

                <div class="jb-field">
                  <span class="l1">Typography</span>
                  <div class="config-chips">${fontChipsHtml}</div>
                </div>

                <div class="jb-field">
                  <span class="l1">Layout</span>
                  <div class="config-chips">${layoutChipsHtml}</div>
                </div>

                <div class="jb-field">
                  <span class="l1">Motion</span>
                  <div class="config-chips">${motionChipsHtml}</div>
                </div>

                <label class="jb-field">
                  <span class="l1">Corner radius</span>
                  <div style="display:flex;gap:var(--u-16);align-items:center;">
                    <input type="range" name="radius" min="0" max="32" value="14" aria-label="Corner radius" />
                    <output name="radiusOut" class="l1" style="min-width:3.5rem;">14px</output>
                  </div>
                </label>

                <div class="config-actions">
                  <button type="button" class="btn" data-action="random" data-hover-btn>
                    <span class="btn_label"><span class="l1" data-hover="text">Shuffle look</span></span>
                    <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                  </button>
                  <button type="button" class="btn" data-action="share" data-hover-btn>
                    <span class="btn_label"><span class="l1" data-hover="text">Copy preview link</span></span>
                    <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                  </button>
                  <button type="button" class="btn" data-action="send" data-hover-btn>
                    <span class="btn_label"><span class="l1" data-hover="text">Send this brief</span></span>
                    <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 12: CRAFTSMANSHIP TWO-WINDOW ZOOM -->
      <section class="arch-scroll-area theme_on-dark" data-bg="dark" data-craft-section>
        <div class="arch-pin">
          <div class="flower flower--arch-l" aria-hidden="true">
            <img src="${assetUrl('media/blossom-1.webp')}" alt="" loading="lazy" />
          </div>
          <div class="flower flower--arch-r" aria-hidden="true">
            <img src="${assetUrl('media/blossom-2.webp')}" alt="" loading="lazy" />
          </div>
          <div class="arch-windows">
            <picture>
              <source media="(max-width: 991px)" srcset="${assetUrl('images/scenes/craft-full-m.webp')}" />
              <img src="${assetUrl('images/scenes/craft-full.webp')}" alt="Ri & Last website shown together on laptop and docked phone" class="arch-full-bg" data-craft-full loading="eager" />
            </picture>
            <div class="arch-win is-left" data-craft-left>
              <img src="${assetUrl('images/scenes/craft-laptop.webp')}" alt="Ri & Last responsive laptop view" class="img-cover" loading="eager" />
            </div>
            <div class="arch-win is-right" data-craft-right>
              <img src="${assetUrl('images/scenes/craft-phone.webp')}" alt="Ri & Last responsive phone view" class="img-cover" loading="eager" />
            </div>
          </div>
          <div class="arch-title_bar">
            <h2 class="arch-title_text" data-fit-text>CRAFTSMANSHIP</h2>
          </div>
        </div>
      </section>

      <!-- SECTION 13: ACCORDION FAQ -->
      <section class="section theme_on-light faq-section" data-bg="light">
        <div class="container">
          <div class="grid">
            ${faqHtml}
          </div>
        </div>
      </section>

      <!-- SECTION 14: CLOSING CALL -->
      <section class="section theme_on-dark closing-call" data-bg="dark" data-closing-section data-parallax="w">
        <div class="closing-call_bg">
          <picture>
            <source media="(max-width: 991px)" srcset="${assetUrl('images/scenes/closing-studio-m.webp')}" />
            <img src="${assetUrl('images/scenes/closing-studio.webp')}" alt="Jeremy Bareh veranda workspace overlooking twilight hills" class="img-cover" data-parallax="img-in" loading="lazy" />
          </picture>
        </div>
        <div class="closing-call_scrim" aria-hidden="true"></div>
        <div class="closing-call_ctn" data-scroll-reveal="w">
          <p class="l2 text-muted" data-assert="l2" data-scroll-reveal="p">Ready when you are</p>
          <h2 class="h1" data-scroll-reveal="h">Let's build yours</h2>
          <div data-scroll-reveal="ctn">
            ${renderCircleButton({
              label: 'Book a call',
              href: routeHref('contact/'),
              extraClass: 'theme_on-dark',
              attrs: 'data-closing-cta',
            })}
          </div>
        </div>
      </section>

      <!-- SECTION 15: FOOTER -->
      ${renderFooterHtml()}
    </div>
  `;
}

export function mountHomePage(root) {
  const cleanups = [];
  const reduced = isReducedMotion();

  // 1. Hero Day / Night Switch + Clip Wipe
  const heroSection = root.querySelector('.hero-scroll-area');
  const heroDay = root.querySelector('[data-hero-day]');
  const heroNight = root.querySelector('[data-hero-night]');
  root.querySelectorAll('[data-tab-trigger]').forEach((btn) => {
    const onClick = () => {
      const mode = btn.dataset.tabTrigger;
      root.querySelectorAll('[data-tab-trigger]').forEach((b) => {
        const active = b.dataset.tabTrigger === mode;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      if (heroNight && heroDay) {
        gsap.to(heroNight, { opacity: mode === 'night' ? 1 : 0, duration: reduced ? 0 : DUR_M, ease: 'InOut' });
      }
    };
    btn.addEventListener('click', onClick);
    cleanups.push(() => btn.removeEventListener('click', onClick));
  });

  // 2. Hero Pins Tooltip (desktop pointer-following tooltip / mobile bottom sheet)
  const tip = root.querySelector('[data-hero-tip]');
  const tipImg = root.querySelector('[data-tip-img]');
  const tipTitle = root.querySelector('[data-tip-title]');
  const tipLine = root.querySelector('[data-tip-line]');
  root.querySelectorAll('[data-pin-repo]').forEach((pin) => {
    const onEnter = () => {
      if (window.innerWidth < BREAKPOINT || !tip) return;
      tipImg.src = pin.dataset.pinShot;
      tipImg.alt = pin.dataset.pinTitle;
      tipTitle.textContent = pin.dataset.pinTitle;
      tipLine.textContent = pin.dataset.pinLine;
      tip.classList.add('is-visible');
      tip.setAttribute('aria-hidden', 'false');
    };
    const onMove = (e) => {
      if (window.innerWidth < BREAKPOINT || !tip) return;
      tip.style.left = `${e.clientX}px`;
      tip.style.top = `${e.clientY}px`;
    };
    const onLeave = () => {
      tip?.classList.remove('is-visible');
      tip?.setAttribute('aria-hidden', 'true');
    };
    const onClick = (e) => {
      if (window.innerWidth < BREAKPOINT) {
        e.preventDefault();
        openMobilePinTip({
          repo: pin.dataset.pinRepo,
          title: pin.dataset.pinTitle,
          line: pin.dataset.pinLine,
          shot: pin.dataset.pinShot,
        });
      }
    };
    pin.addEventListener('mouseenter', onEnter);
    pin.addEventListener('mousemove', onMove);
    pin.addEventListener('mouseleave', onLeave);
    pin.addEventListener('click', onClick);
    cleanups.push(() => {
      pin.removeEventListener('mouseenter', onEnter);
      pin.removeEventListener('mousemove', onMove);
      pin.removeEventListener('mouseleave', onLeave);
      pin.removeEventListener('click', onClick);
    });
  });

  // 3. Hero Pinned Pan & 1->2 Zoom
  if (!reduced && heroSection) {
    const heroPin = heroSection.querySelector('#hero');
    const heroBg = heroSection.querySelector('[data-hero-bg]');
    const heroCopy = heroSection.querySelector('[data-hero-copy]');
    if (heroPin && heroBg && heroCopy) {
      const mm = gsap.matchMedia();
      mm.add(`(min-width: ${BREAKPOINT}px)`, () => {
        const bgH = heroBg.offsetHeight || window.innerHeight * 1.44;
        const vh = window.innerHeight;
        const panDist = Math.max(80, bgH - vh);
        const tl = gsap.timeline({
          scrollTrigger: { trigger: heroSection, start: 'top top', end: 'bottom bottom', scrub: true },
        });
        tl.to(heroBg, { y: -panDist, ease: 'Ease', duration: 0.45 }, 0)
          .to(heroCopy, { y: -(panDist * 1.25), opacity: 0, ease: 'Ease', duration: 0.45 }, 0)
          .to(heroBg, { scale: 2, transformOrigin: '50% 75%', ease: 'In', duration: 0.55 }, 0.45);
      });
      mm.add(`(max-width: ${BREAKPOINT - 1}px)`, () => {
        gsap.to(heroBg, {
          scale: 1.5,
          transformOrigin: '50% 75%',
          ease: 'In',
          scrollTrigger: { trigger: heroSection, start: 'top top', end: 'bottom bottom', scrub: true },
        });
      });
      ScrollTrigger.create({
        trigger: heroSection,
        start: 'top top',
        end: 'bottom bottom',
        pin: heroPin,
        pinSpacing: false,
      });
      cleanups.push(() => mm.revert());
    }
  }

  // 4. Curved SVG textPath word spacing (0rem -> 10rem)
  const curveText = root.querySelector('[data-curved-text]');
  const curveSec = root.querySelector('.benefits-intro-w');
  if (!reduced && curveText && curveSec) {
    gsap.fromTo(
      curveText,
      { attr: { wordSpacing: '0rem' } },
      {
        attr: { wordSpacing: '10rem' },
        ease: 'none',
        scrollTrigger: { trigger: curveSec, start: 'top bottom', end: 'bottom top', scrub: true },
      }
    );
  }

  // 5. Shared Sliders (Reasons & What I build — 6s auto + arrows + Pause offscreen)
  root.querySelectorAll('[data-slider]').forEach((wrap) => {
    const slides = [...wrap.querySelectorAll('.slider-slide')];
    const dots = [...wrap.querySelectorAll('[data-slider-dot]')];
    const bar = wrap.querySelector('[data-slider-bar]');
    const prevBtn = wrap.querySelector('[data-slider-prev]');
    const nextBtn = wrap.querySelector('[data-slider-next]');
    let current = 0;
    let inView = false;
    let timerTween = null;

    const showSlide = (nextIdx, instant = false) => {
      const targetIdx = (nextIdx + slides.length) % slides.length;
      if (targetIdx === current && !instant) return;
      const outSlide = slides[current];
      const inSlide = slides[targetIdx];
      current = targetIdx;

      dots.forEach((d, idx) => d.classList.toggle('is-active', idx === current));

      const revealIn = () => {
        outSlide.classList.remove('is-active');
        inSlide.classList.add('is-active');
        if (!reduced && !instant) {
          animateTextH(inSlide.querySelectorAll('[data-part="h"]'), 'reveal', 0.05);
          animateTextP(inSlide.querySelectorAll('[data-part="p"]'), 'reveal', 0.12);
          animateCtn(inSlide.querySelectorAll('[data-part="ctn"]'), 'reveal', 0.2);
        }
      };

      if (reduced || instant) {
        revealIn();
      } else {
        animateTextH(outSlide.querySelectorAll('[data-part="h"]'), 'hide', 0);
        animateTextP(outSlide.querySelectorAll('[data-part="p"]'), 'hide', 0);
        animateCtn(outSlide.querySelectorAll('[data-part="ctn"]'), 'hide', 0);
        gsap.delayedCall(DUR_S, revealIn);
      }
      restartProgress();
    };

    const restartProgress = () => {
      timerTween?.kill();
      if (!bar || reduced) return;
      gsap.set(bar, { width: '0%' });
      if (!inView) return;
      timerTween = gsap.to(bar, {
        width: '100%',
        duration: 6,
        ease: 'none',
        onComplete: () => showSlide(current + 1),
      });
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries.some((e) => e.isIntersecting);
        if (inView) restartProgress();
        else timerTween?.pause();
      },
      { threshold: 0.2 }
    );
    io.observe(wrap);

    const onPrev = () => showSlide(current - 1);
    const onNext = () => showSlide(current + 1);
    prevBtn?.addEventListener('click', onPrev);
    nextBtn?.addEventListener('click', onNext);
    dots.forEach((d) => {
      const fn = () => showSlide(Number(d.dataset.sliderDot));
      d.addEventListener('click', fn);
      cleanups.push(() => d.removeEventListener('click', fn));
    });
    cleanups.push(() => {
      io.disconnect();
      timerTween?.kill();
      prevBtn?.removeEventListener('click', onPrev);
      nextBtn?.removeEventListener('click', onNext);
    });
  });

  // 6. Sideways Chapter (Desktop pinned horizontal scroll + 2.4s SVG path draw)
  const horHost = root.querySelector('[data-scroll-horizontal]');
  const horPin = root.querySelector('[data-hor-pin]');
  const horTrack = root.querySelector('[data-hor-track]');
  const pathBox = root.querySelector('[data-path-draw]');
  if (horHost && horPin && horTrack) {
    if (!reduced) {
      const mm = gsap.matchMedia();
      mm.add(`(min-width: ${BREAKPOINT}px)`, () => {
        const getScrollDist = () => -(horTrack.scrollWidth - horPin.clientWidth);
        const horTween = gsap.to(horTrack, {
          x: getScrollDist,
          ease: 'horScroll',
          scrollTrigger: {
            trigger: horHost,
            start: '2.5% top',
            end: '97.5% bottom',
            scrub: 0.25,
            invalidateOnRefresh: true,
          },
        });
        horHost._horizontalTween = horTween;

        ScrollTrigger.create({
          trigger: horHost,
          start: 'top top',
          end: 'bottom bottom',
          pin: horPin,
          pinSpacing: false,
        });

        const offsets = [[-5, 5], [25, -25], [-15, 25]];
        horHost.querySelectorAll('[data-drift-line]').forEach((line, idx) => {
          const [f, t] = offsets[idx % offsets.length];
          gsap.fromTo(line, { xPercent: f }, { xPercent: t, ease: 'none', scrollTrigger: { trigger: line, containerAnimation: horTween, start: 'left right', end: 'right left', scrub: true } });
        });

        horHost.querySelectorAll('[data-blossom]').forEach((bl) => {
          gsap.to(bl, { xPercent: -25, ease: 'none', scrollTrigger: { trigger: horHost, start: 'top bottom', end: 'bottom top', scrub: true } });
        });

        if (pathBox) {
          ScrollTrigger.create({
            trigger: pathBox,
            containerAnimation: horTween,
            start: 'left bottom',
            once: true,
            onEnter: () => gsap.to(pathBox, { clipPath: 'inset(0% 0% 0% 0%)', duration: 2.4, delay: 0.8, ease: 'Out' }),
          });
        }
      });
      mm.add(`(max-width: ${BREAKPOINT - 1}px)`, () => {
        horHost._horizontalTween = null;
        if (pathBox) {
          ScrollTrigger.create({
            trigger: pathBox,
            start: 'top 90%',
            once: true,
            onEnter: () => gsap.to(pathBox, { clipPath: 'inset(0% 0% 0% 0%)', duration: 2.0, ease: 'Out' }),
          });
        }
      });
      cleanups.push(() => mm.revert());
    } else if (pathBox) {
      pathBox.style.clipPath = 'inset(0% 0% 0% 0%)';
    }
  }

  // Mobile horizontal drag for process path
  if (pathBox) {
    let pStart = 0;
    let pCur = 0;
    const onPDown = (e) => { if (window.innerWidth < BREAKPOINT) pStart = e.clientX - pCur; };
    const onPMove = (e) => {
      if (window.innerWidth >= BREAKPOINT || !pStart) return;
      pCur = Math.max(-80, Math.min(80, e.clientX - pStart));
      pathBox.style.transform = `translate3d(${pCur}px,0,0)`;
    };
    const onPUp = () => { pStart = 0; pCur = 0; gsap.to(pathBox, { x: 0, duration: DUR_M, ease: 'Out' }); };
    pathBox.addEventListener('pointerdown', onPDown);
    pathBox.addEventListener('pointermove', onPMove);
    pathBox.addEventListener('pointerup', onPUp);
    cleanups.push(() => {
      pathBox.removeEventListener('pointerdown', onPDown);
      pathBox.removeEventListener('pointermove', onPMove);
      pathBox.removeEventListener('pointerup', onPUp);
    });
  }

  // 7. Clouds & Khasi Hills Settle (1.15 -> 1) + Draggable on Mobile
  const hillsSec = root.querySelector('.loc-w');
  const hillsImg = root.querySelector('[data-hills-img]');
  if (hillsSec && hillsImg) {
    if (!reduced) {
      gsap.fromTo(
        hillsImg,
        { scale: 1.15 },
        { scale: 1, ease: 'Ease', scrollTrigger: { trigger: hillsSec, start: 'top bottom', end: 'bottom bottom', scrub: 0.25 } }
      );
    }
    let startX = 0;
    let curX = 0;
    const onDown = (e) => {
      if (window.innerWidth >= BREAKPOINT) return;
      startX = e.clientX - curX;
      hillsSec.setPointerCapture?.(e.pointerId);
    };
    const onMove = (e) => {
      if (window.innerWidth >= BREAKPOINT || !startX) return;
      curX = Math.max(-60, Math.min(60, e.clientX - startX));
      hillsImg.style.transform = `translate3d(${curX}px,0,0) scale(1.12)`;
    };
    const onUp = () => {
      startX = 0;
      curX = 0;
      gsap.to(hillsImg, { x: 0, duration: DUR_M, ease: 'Out' });
    };
    hillsSec.addEventListener('pointerdown', onDown);
    hillsSec.addEventListener('pointermove', onMove);
    hillsSec.addEventListener('pointerup', onUp);
    cleanups.push(() => {
      hillsSec.removeEventListener('pointerdown', onDown);
      hillsSec.removeEventListener('pointermove', onMove);
      hillsSec.removeEventListener('pointerup', onUp);
    });
  }

  // 9. Short Statement Scale Reveal (0.75 -> 1)
  const shortSec = root.querySelector('[data-short-statement]');
  if (shortSec && !reduced) {
    gsap.fromTo(
      shortSec.querySelector('.loc-info_inner'),
      { opacity: 0, scale: 0.75 },
      { opacity: 1, scale: 1, ease: 'none', scrollTrigger: { trigger: shortSec, start: 'top 30%', end: 'bottom bottom', scrub: 0.5 } }
    );
  }

  // 10. 6 Work Categories Tabs + Sliding Highlight + Slanted Wipe + Pinned Zoom
  const amenSec = root.querySelector('[data-amen-section]');
  const amenStage = root.querySelector('[data-amen-stage]');
  const amenHighlight = root.querySelector('[data-amen-highlight]');
  const catDesc = root.querySelector('[data-cat-desc]');
  const catCount = root.querySelector('[data-cat-desc-count]');
  const catCtaWrap = root.querySelector('[data-cat-cta-wrap]');
  const counts = countByCategory();

  const moveHighlight = (btn, instant = false) => {
    if (!amenHighlight || !btn) return;
    gsap.to(amenHighlight, {
      y: btn.offsetTop,
      height: btn.offsetHeight,
      duration: instant || reduced ? 0 : DUR_S,
      ease: 'InOut',
    });
  };

  const firstTab = root.querySelector('[data-cat-tab].is-active');
  if (firstTab) requestAnimationFrame(() => moveHighlight(firstTab, true));

  root.querySelectorAll('[data-cat-tab]').forEach((btn) => {
    const onClick = () => {
      const catId = btn.dataset.catTab;
      const cat = CATEGORIES.find((c) => c[0] === catId);
      const panels = [...root.querySelectorAll('[data-cat-panel]')];
      const nextPanel = panels.find((p) => p.dataset.catPanel === catId);
      const curPanel = panels.find((p) => p.classList.contains('is-active'));
      if (!nextPanel || nextPanel === curPanel) return;

      root.querySelectorAll('[data-cat-tab]').forEach((b) => b.classList.toggle('is-active', b === btn));
      moveHighlight(btn);

      if (curPanel) {
        if (!reduced) animateSlide(curPanel, 'hide', 0);
        setTimeout(() => curPanel.classList.remove('is-active'), reduced ? 0 : 1200);
      }
      nextPanel.classList.add('is-active');
      if (!reduced) animateSlide(nextPanel, 'reveal', 0.05);

      const n = counts[catId] || 0;
      const meta = CAT_SCENE_IMG[catId] || CAT_SCENE_IMG.brand;
      if (catDesc) catDesc.textContent = CAT_DESCS[catId] || '';
      if (catCount) catCount.textContent = `${n} projects`;
      if (catCtaWrap) {
        catCtaWrap.innerHTML = renderCircleButton({
          label: meta.cta(n),
          href: routeHref(`work/?type=${catId}`),
          extraClass: 'theme_on-dark',
          attrs: 'data-cat-cta',
        });
        initAllHovers(catCtaWrap);
      }
    };
    btn.addEventListener('click', onClick);
    cleanups.push(() => btn.removeEventListener('click', onClick));
  });

  if (amenSec && amenStage && !reduced) {
    ScrollTrigger.create({
      trigger: amenSec,
      start: 'top top',
      end: 'bottom bottom',
      pin: amenSec.querySelector('.amen-pin'),
      pinSpacing: false,
    });
    gsap.fromTo(
      amenStage,
      { scale: 1, opacity: 1 },
      { scale: 2, opacity: 0, ease: 'In', scrollTrigger: { trigger: amenSec, start: '60% top', end: 'bottom bottom', scrub: true } }
    );
  }

  // 11. Build Yours Configurator
  const cfgForm = root.querySelector('#cfg');
  const cfgCanvas = root.querySelector('#preview-canvas');
  if (cfgForm && cfgCanvas) {
    const configurator = new Configurator({
      form: cfgForm,
      canvas: cfgCanvas,
      summaryEl: root.querySelector('[data-cfg-summary]'),
      statusEl: root.querySelector('[data-cfg-status]'),
      onSend: (brief, typeLabel) => {
        const modal = getBookCallModal();
        if (modal) modal.open({ message: brief, type: typeLabel });
      },
    });

    let rafId = 0;
    const tick = (now) => {
      configurator.tick(now / 1000, 1 / 60);
      rafId = requestAnimationFrame(tick);
    };
    const cfgIo = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        if (!rafId) rafId = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    });
    cfgIo.observe(cfgCanvas);

    if (/cfg=/.test(location.hash) || location.hash === '#build-yours') {
      setTimeout(() => root.querySelector('#build-yours')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }), 350);
    }

    cleanups.push(() => {
      cancelAnimationFrame(rafId);
      cfgIo.disconnect();
    });
  }

  // 12. Craftsmanship Two-Window Zoom (desktop >= 992px only)
  const craftSec = root.querySelector('[data-craft-section]');
  if (craftSec && !reduced) {
    const winL = craftSec.querySelector('[data-craft-left]');
    const winR = craftSec.querySelector('[data-craft-right]');
    const fullImg = craftSec.querySelector('[data-craft-full]');
    const pinEl = craftSec.querySelector('.arch-pin');
    const mm = gsap.matchMedia();
    mm.add(`(min-width: ${BREAKPOINT}px)`, () => {
      ScrollTrigger.create({ trigger: craftSec, start: 'top top', end: 'bottom bottom', pin: pinEl, pinSpacing: false });
      const tl = gsap.timeline({
        scrollTrigger: { trigger: craftSec, start: 'top bottom', end: 'bottom bottom', scrub: true },
      });
      tl.fromTo(winL, { yPercent: -10, xPercent: 0 }, { yPercent: 0, xPercent: 0, ease: 'none', duration: 0.40 }, 0)
        .fromTo(winR, { yPercent: 10, xPercent: 0 }, { yPercent: 0, xPercent: 0, ease: 'none', duration: 0.40 }, 0)
        .to(winL, { opacity: 0, xPercent: -26, scale: 1.45, ease: 'InOut', duration: 0.45 }, 0.40)
        .to(winR, { opacity: 0, xPercent: 26, scale: 1.45, ease: 'InOut', duration: 0.45 }, 0.40)
        .fromTo(fullImg, { opacity: 0, scale: 1 }, { opacity: 1, scale: 1.12, ease: 'InOut', duration: 0.55 }, 0.42);
    });
    cleanups.push(() => mm.revert());
  }

  // 13. Single-open 1.2s FAQ Accordion + rotating plus icon
  const faqCards = [...root.querySelectorAll('[data-accordion-card]')];
  faqCards.forEach((card) => {
    const btn = card.querySelector('[data-accordion-btn]');
    const panel = card.querySelector('[data-accordion-panel]');
    const plus = card.querySelector('.faq-plus');
    const onClick = () => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      faqCards.forEach((other) => {
        const ob = other.querySelector('[data-accordion-btn]');
        const op = other.querySelector('[data-accordion-panel]');
        const oi = other.querySelector('.faq-plus');
        if (other !== card && ob.getAttribute('aria-expanded') === 'true') {
          ob.setAttribute('aria-expanded', 'false');
          gsap.to(op, { height: 0, duration: reduced ? 0 : DUR_M, ease: 'InOut' });
          gsap.to(oi, { rotate: 0, duration: reduced ? 0 : DUR_M, ease: 'InOut' });
        }
      });
      btn.setAttribute('aria-expanded', String(!open));
      gsap.to(panel, { height: open ? 0 : 'auto', duration: reduced ? 0 : DUR_L, ease: 'Out' });
      gsap.to(plus, { rotate: open ? 0 : -45, duration: reduced ? 0 : DUR_M, ease: 'InOut' });
    };
    btn.addEventListener('click', onClick);
    cleanups.push(() => btn.removeEventListener('click', onClick));
  });

  // 14-15. Closing Call Clip & Footer Scale-in Reveal
  const closingSec = root.querySelector('[data-closing-section]');
  const footerWrap = root.querySelector('.footer-w');
  const footerInner = root.querySelector('.footer-s');
  if (closingSec && footerWrap && footerInner && !reduced) {
    const mm = gsap.matchMedia();
    mm.add(`(min-width: ${BREAKPOINT}px)`, () => {
      gsap.fromTo(
        closingSec,
        { clipPath: 'inset(0% 0% 0% 0% round 0px)' },
        { clipPath: 'inset(8% 22% 8% 22% round 24px)', ease: 'none', scrollTrigger: { trigger: footerWrap, start: 'top 95%', end: 'bottom bottom', scrub: 0.5 } }
      );
      gsap.fromTo(
        footerInner,
        { scale: 0.75, opacity: 0 },
        { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: footerWrap, start: 'top 90%', end: 'bottom bottom', scrub: 0.5 } }
      );
    });
    mm.add(`(max-width: ${BREAKPOINT - 1}px)`, () => {
      gsap.fromTo(
        closingSec,
        { clipPath: 'inset(0% 0% 0% 0% round 0px)' },
        { clipPath: 'inset(6% 28% 18% 28% round 16px)', ease: 'none', scrollTrigger: { trigger: footerWrap, start: 'top 95%', end: 'bottom bottom', scrub: 0.5 } }
      );
      gsap.fromTo(
        footerInner,
        { scale: 0.85, opacity: 0 },
        { scale: 1, opacity: 1, ease: 'none', scrollTrigger: { trigger: footerWrap, start: 'top 90%', end: 'bottom bottom', scrub: 0.5 } }
      );
    });
    cleanups.push(() => mm.revert());
  }

  // Closing CTA also supports opening Book a Call or navigating
  initScrollElementsReveal(root);
  initAllParallax(root);
  fitAllText(root);
  initAllHovers(root);
  bindFooter(root);

  const onResize = () => fitAllText(root);
  window.addEventListener('resize', onResize);
  cleanups.push(() => window.removeEventListener('resize', onResize));

  return () => cleanups.forEach((fn) => fn());
}
