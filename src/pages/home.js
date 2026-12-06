import { WORK, assetUrl, routeHref, statusOf } from './helpers.js';
import { SITE } from '../config.js';
import { renderAction } from '../components/action.js';
import { bindFooter, renderFooterHtml } from '../components/footer.js';
import { renderBuilderInvitation, mountBuilderInvitation } from '../components/builder-dialog.js';
import { showcaseFrame } from '../motion/showcase-frame.js';

const PORTRAIT_STUDIO = '(max-width: 991px) and (orientation: portrait)';
const STUDIO_PROJECTS = [
  { repo: 'the-ark-music-shillong', desktop: [29.58, 64.42], portrait: [23.03, 70.91] },
  { repo: 'ri-and-last', desktop: [50.94, 68.23], portrait: [51.24, 74.03] },
  { repo: 'robert-junior-patisserie', desktop: [67.36, 63.87], portrait: [72.94, 70.47] },
];

const SERVICES = [
  ['Business websites', 'Clear websites that explain your offer and give customers a direct way to enquire or book.'],
  ['Online stores', 'Product pages and checkout for shops that sell online, with WhatsApp ordering where it fits.'],
  ['Portfolios', 'Project-led sites for studios, photographers and independent creatives.'],
  ['Web apps', 'Focused tools for tasks like bookings, internal workflows and customer self-service.'],
];
const PROCESS = [
  ['Agree on the brief', 'We talk through your audience, the main thing the site needs to do, and the budget.'],
  ['Review a design', 'You see the layout and get a written scope, timeline and quote before the build.'],
  ['Build, test and launch', 'I build and test the site on desktop and phone, then walk you through how to update it.'],
];

function renderStudio() {
  const lights = ['day', 'night'].map(mode => `
    <div class="hero-w_light is-${mode}" data-studio-layer="${mode}">
      <picture>
        <source media="${PORTRAIT_STUDIO}" srcset="${assetUrl('images/scenes/hero-' + mode + '-m.webp')}">
        <img src="${assetUrl('images/scenes/hero-' + mode + '.webp')}" alt="${mode === 'day' ? 'A veranda studio overlooking the Khasi Hills, with three portfolio projects on the desk' : 'The same veranda studio at dusk'}"
          class="hero-w_bg-img" ${mode === 'day' ? 'fetchpriority="high"' : 'loading="lazy"'}>
      </picture>
      <span class="hero-w_monitor-bezel" aria-hidden="true"></span>
    </div>`).join('');
  const pins = STUDIO_PROJECTS.map(({ repo, desktop: [x, y], portrait: [mx, my] }) => {
    const project = WORK.find(item => item.repo === repo);
    return `<a href="${routeHref('work/' + repo + '/')}" class="hero-pin" data-link
      style="--pin-l:${x}%;--pin-t:${y}%;--pin-l-m:${mx}%;--pin-t-m:${my}%"
      aria-label="${project.title} · ${statusOf(project)}" title="${project.title} · ${statusOf(project)}">
      <span class="hero-pin_dot" aria-hidden="true"></span>
    </a>`;
  }).join('');
  return `
    <figure class="portfolio-studio" data-portfolio-studio>
      <div class="portfolio-studio_view">
        <div class="hero-w_bg-inner">
          <div class="hero-w_photo">${lights}<div class="hero-pins">${pins}</div></div>
        </div>
      </div>
      <figcaption>
        <span>Studio in Shillong</span>
        <div class="studio-lighting" role="group" aria-label="Studio lighting">
          <button type="button" data-studio-mode="day" aria-pressed="true">Day</button>
          <button type="button" data-studio-mode="night" aria-pressed="false">Night</button>
        </div>
      </figcaption>
    </figure>`;
}

function renderDisclosure(id, heading, entries, ordered = false) {
  const list = ordered ? 'ol' : 'ul';
  return `
    <details class="portfolio-disclosure" id="${id}" data-portfolio-section>
      <summary><span>${heading}</span><span class="disclosure-plus" aria-hidden="true">+</span></summary>
      <${list} class="portfolio-detail-list">
        ${entries.map(([title, body]) => `<li><h3>${title}</h3><p>${body}</p></li>`).join('')}
      </${list}>
    </details>`;
}

export function renderHomeHtml() {
  return `
    <div class="page portfolio-home theme_on-light" data-page="home">
      <section class="portfolio-shell portfolio-intro" id="about" aria-labelledby="portfolio-title">
        <div class="portfolio-intro_copy">
          <p class="portfolio-eyebrow">Personal portfolio · Shillong, India</p>
          <h1 id="portfolio-title">Jeremy Bareh</h1>
          <p class="portfolio-lead">I design and build websites, online stores, portfolios and web apps for small businesses and founders.</p>
          <p class="portfolio-founder">I’m also founding <a href="${SITE.agency.url}" target="_blank" rel="noopener">${SITE.agency.name}</a>, a web design and development agency.</p>
          <div class="portfolio-actions">
            ${renderAction({ label: 'See the work', href: routeHref('work/'), attrs: 'data-primary-action' })}
            ${renderAction({ label: 'Start a project', href: routeHref('contact/') })}
          </div>
        </div>
        ${renderStudio()}
      </section>
      <section class="portfolio-shell portfolio-overview" aria-labelledby="portfolio-work-title">
        <div class="portfolio-overview_copy">
          <h2 id="portfolio-work-title">About the work</h2>
          <p>I’ve worked with around 15–20 clients. Most of the examples in this portfolio are independent demos and design studies, alongside projects I’ve done for clients.</p>
        </div>
        <div class="portfolio-overview_actions">
          ${renderAction({ label: 'Browse demos', href: routeHref('work/?status=demo') })}
        </div>
      </section>
      <section class="portfolio-shell portfolio-sections" aria-label="Explore the portfolio">
        ${renderDisclosure('services', 'What I build', SERVICES)}
        ${renderDisclosure('process', 'How I work', PROCESS, true)}
        ${renderBuilderInvitation()}
      </section>
      ${renderFooterHtml()}
    </div>`;
}

export function mountHomePage(root) {
  const studio = root.querySelector('[data-portfolio-studio]');
  const viewport = studio.querySelector('.portfolio-studio_view');
  const photo = studio.querySelector('.hero-w_photo');
  const scene = studio.querySelector('.hero-w_bg-inner');
  const portrait = matchMedia(PORTRAIT_STUDIO);
  const night = studio.querySelector('[data-studio-layer="night"]');
  const controls = studio.querySelectorAll('[data-studio-mode]');
  const events = new AbortController();
  const { signal } = events;
  const positionStudio = () => {
    if (!viewport.clientWidth || !viewport.clientHeight) return;
    const { x, y, scale } = showcaseFrame(viewport, scene, photo, { portrait: portrait.matches, zoom: 1.47 });
    scene.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
  };
  positionStudio();
  const observer = new ResizeObserver(positionStudio);
  observer.observe(viewport);
  portrait.addEventListener('change', positionStudio, { signal });
  studio.addEventListener('click', async event => {
    const button = event.target.closest('[data-studio-mode]');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    controls.forEach(control => control.setAttribute('aria-pressed', String(control === button)));
    if (button.dataset.studioMode === 'night') {
      const image = night.querySelector('img');
      image.loading = 'eager';
      try { await image.decode(); }
      catch { controls.forEach(control => control.setAttribute('aria-pressed', String(control.dataset.studioMode === 'day'))); return; }
    }
    if (!signal.aborted && button.getAttribute('aria-pressed') === 'true') studio.dataset.studioMode = button.dataset.studioMode;
  }, { signal });
  const unmountBuilder = mountBuilderInvitation(root);
  bindFooter(root);
  return () => {
    events.abort();
    observer.disconnect();
    unmountBuilder();
  };
}
