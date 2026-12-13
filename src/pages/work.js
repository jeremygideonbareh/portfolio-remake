/* ---------------------------------------------------------------------------
 * All Work Page (/work/) — Filters, Status Filter, Sort, Rolling Count & Grid
 * --------------------------------------------------------------------------- */
import {
  CATEGORIES, WORK,
  assetUrl, routeHref, shotUrl, catLabel, statusOf, countByCategory,
} from './helpers.js';
import {
  gsap, DUR_S, DUR_M, DUR_L,
  initScrollElementsReveal,
} from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { initAllHovers } from '../components/hovers.js';
import { renderFooterHtml, bindFooter } from '../components/footer.js';

const BENEFIT_CARDS = [
  {
    img: assetUrl('images/novark-day.webp'),
    eyebrow: '01 · Clarity',
    title: 'Built around one goal',
    body: 'Every project begins with who it is for and the single action customers need to take.',
  },
  {
    img: assetUrl('images/novark-night.webp'),
    eyebrow: '02 · Craft',
    title: 'Designed & coded together',
    body: 'Real type, responsive motion and clean checkout — without handoff gaps.',
  },
  {
    img: assetUrl('images/scenes/khasi-hills.webp'),
    eyebrow: '03 · Mobile',
    title: 'Tested on real phones',
    body: 'Fast loading and comfortable tap targets on the screen sizes your customers actually use.',
  },
];

function getInitialFilters() {
  const sp = new URLSearchParams(location.search);
  const validCats = new Set(CATEGORIES.map(([k]) => k));
  const rawType = sp.get('type') || 'all';
  const rawStatus = sp.get('status') || 'all';
  const rawSort = sp.get('sort') || 'featured';
  return {
    type: validCats.has(rawType) ? rawType : 'all',
    status: rawStatus === 'live' || rawStatus === 'concept' ? rawStatus : 'all',
    sort: ['featured', 'newest', 'az'].includes(rawSort) ? rawSort : 'featured',
  };
}

function filterAndSort({ type, status, sort }) {
  let list = WORK.filter((w) => {
    if (type !== 'all' && w.cat !== type) return false;
    if (status === 'live' && w.concept) return false;
    if (status === 'concept' && !w.concept) return false;
    return true;
  });
  if (sort === 'newest') {
    list = [...list].sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
  } else if (sort === 'az') {
    list = [...list].sort((a, b) => a.title.localeCompare(b.title));
  } else {
    list = [...list].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  }
  return list;
}

function renderGridCardsHtml(list, isUnfiltered) {
  if (!list.length) {
    return `
      <div class="work-card" style="grid-column:1/-1;text-align:center;padding:var(--u-64);">
        <p class="h5">No projects match those filters.</p>
        <p class="p1 text-muted">Reset the filters to see all ${WORK.length} projects.</p>
      </div>`;
  }
  const out = [];
  let benefitIdx = 0;
  list.forEach((p, idx) => {
    if (isUnfiltered && idx > 0 && idx % 6 === 0 && benefitIdx < BENEFIT_CARDS.length) {
      const b = BENEFIT_CARDS[benefitIdx++];
      out.push(`
        <aside class="work-card work-card--benefit">
          <img src="${b.img}" alt="${b.title}" class="img-cover" style="position:absolute;inset:0;" loading="lazy" />
          <div class="work-card_benefit-body">
            <span class="l2">${b.eyebrow}</span>
            <h2 class="h5" style="color:var(--c-bg);margin:var(--u-8) 0;">${b.title}</h2>
            <p class="p2" style="color:var(--bg-60);">${b.body}</p>
          </div>
        </aside>`);
    }
    const st = statusOf(p);
    out.push(`
      <article class="work-card">
        <a href="${routeHref(`work/${p.repo}/`)}" data-link style="display:flex;flex-direction:column;gap:var(--u-16);height:100%;">
          <div class="work-card_media">
            <img src="${shotUrl(p)}" alt="${p.title} preview" loading="lazy" />
          </div>
          <div style="display:flex;flex-direction:column;gap:var(--u-8);flex:1;">
            <div class="work-card_meta">
              <span class="l2 text-muted">${catLabel(p.cat)}</span>
              <span class="l2">${st} · ${p.year}</span>
            </div>
            <h2 class="h6">${p.title}</h2>
            <p class="p2 text-muted">${p.line || p.summary}</p>
          </div>
        </a>
      </article>`);
  });
  return out.join('');
}

export function renderWorkHtml() {
  const counts = countByCategory();
  const state = getInitialFilters();
  const initialList = filterAndSort(state);
  const unfiltered = state.type === 'all' && state.status === 'all';

  return `
    <div class="page theme_on-light" data-page="work">
      <section class="section work-hero theme_on-light" data-bg="light">
        <div class="container">
          <div class="grid">
            <div class="work-hero_top">
              <div>
                <p class="l1 text-muted" data-scroll-reveal="p">Selected launches &amp; concepts</p>
                <div class="u-16"></div>
                <h1 class="h1" data-scroll-reveal="h">All work</h1>
              </div>
              <div class="work-count_wrap">
                <span class="l2 text-muted">Showing</span>
                <span class="h2" data-work-count>${String(initialList.length).padStart(2, '0')}</span>
                <button type="button" class="btn" data-modal-cta-btn="book-a-call" data-hover-btn style="margin-top:var(--u-8);">
                  <span class="btn_label"><span class="l1" data-hover="text">Book a call</span></span>
                  <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                </button>
              </div>
            </div>

            <div class="work-controls">
              <select class="work-select l1 work-category" data-category aria-label="Filter by category">
                <option value="all">All categories (${WORK.length})</option>
                ${CATEGORIES.map(([id,label]) => `<option value="${id}" ${state.type===id ? "selected" : ""}>${label} (${counts[id] || 0})</option>`).join("")}
              </select>
              <div class="work-filters" role="group" aria-label="Filter by category">
                <button type="button" class="work-filter-btn l1 ${state.type === 'all' ? 'is-active' : ''}" data-work-type="all">
                  All (${WORK.length})
                </button>
                ${CATEGORIES.map(([id, label]) => `
                  <button type="button" class="work-filter-btn l1 ${state.type === id ? 'is-active' : ''}" data-work-type="${id}">
                    ${label} (${counts[id] || 0})
                  </button>`).join('')}
              </div>

              <div class="work-secondary">
                <div class="work-filters" role="group" aria-label="Filter by status">
                  <button type="button" class="work-filter-btn l1 ${state.status === 'all' ? 'is-active' : ''}" data-work-status="all">All</button>
                  <button type="button" class="work-filter-btn l1 ${state.status === 'live' ? 'is-active' : ''}" data-work-status="live">Live</button>
                  <button type="button" class="work-filter-btn l1 ${state.status === 'concept' ? 'is-active' : ''}" data-work-status="concept">Concept</button>
                </div>

                <select class="work-select l1" data-work-sort aria-label="Sort projects">
                  <option value="featured" ${state.sort === 'featured' ? 'selected' : ''}>Featured</option>
                  <option value="newest" ${state.sort === 'newest' ? 'selected' : ''}>Newest</option>
                  <option value="az" ${state.sort === 'az' ? 'selected' : ''}>A – Z</option>
                </select>

                <button type="button" class="btn btn--ghost" data-work-reset data-hover-btn>
                  <span class="btn_label"><span class="l1" data-hover="text">Reset</span></span>
                  <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                </button>

                <button type="button" class="btn" data-work-random data-hover-btn>
                  <span class="btn_label"><span class="l1" data-hover="text">Random pick</span></span>
                  <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="section work-grid-section theme_on-light" data-bg="light">
        <div class="container">
          <div class="grid">
            <div class="work-grid" data-work-grid>
              ${renderGridCardsHtml(initialList, unfiltered)}
            </div>
          </div>
        </div>
      </section>

      ${renderFooterHtml()}
    </div>
  `;
}

export function mountWorkPage(root, { navigate }) {
  const reduced = isReducedMotion();
  const state = getInitialFilters();
  const grid = root.querySelector('[data-work-grid]');
  const countEl = root.querySelector('[data-work-count]');
  const sortEl = root.querySelector('[data-work-sort]');

  const category = root.querySelector('[data-category]');
  category.addEventListener('change', () => {
    state.type = category.value;
    applyFilter();
  });

  const syncUrl = () => {
    const sp = new URLSearchParams();
    if (state.type !== 'all') sp.set('type', state.type);
    if (state.status !== 'all') sp.set('status', state.status);
    if (state.sort !== 'featured') sp.set('sort', state.sort);
    const qs = sp.toString();
    history.replaceState({}, '', `${routeHref('work/')}${qs ? `?${qs}` : ''}`);
  };

  const setActive = (button, active) => {
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  };
  const updateControlClasses = () => {
    root.querySelectorAll('[data-work-type]').forEach((b) => setActive(b, b.dataset.workType === state.type));
    root.querySelectorAll('[data-work-status]').forEach((b) => setActive(b, b.dataset.workStatus === state.status));
    if (sortEl) sortEl.value = state.sort;
    category.value = state.type;
  };

  const applyFilter = () => {
    syncUrl();
    updateControlClasses();
    const list = filterAndSort(state);
    const unfiltered = state.type === 'all' && state.status === 'all';
    const prevCount = Number(countEl?.textContent || list.length) || 0;
    const targetCount = list.length;

    const swapIn = () => {
      if (grid) grid.innerHTML = renderGridCardsHtml(list, unfiltered);
      initAllHovers(grid);
      if (countEl) {
        if (reduced) {
          countEl.textContent = String(targetCount).padStart(2, '0');
        } else {
          const obj = { v: prevCount };
          gsap.to(obj, {
            v: targetCount,
            duration: DUR_M,
            ease: 'Out',
            onUpdate: () => { countEl.textContent = String(Math.round(obj.v)).padStart(2, '0'); },
          });
        }
      }
      if (grid) {
        if (reduced) {
          gsap.set(grid, { opacity: 1, y: 0 });
        } else {
          gsap.fromTo(grid, { opacity: 0, y: '10rem' }, { opacity: 1, y: '0rem', duration: DUR_L, ease: 'Out' });
        }
      }
    };

    if (reduced || !grid) {
      swapIn();
    } else {
      gsap.to(grid, { opacity: 0, duration: DUR_S, ease: 'In', onComplete: swapIn });
    }
  };

  root.querySelectorAll('[data-work-type]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.type = btn.dataset.workType;
      applyFilter();
    });
  });

  root.querySelectorAll('[data-work-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.status = btn.dataset.workStatus;
      applyFilter();
    });
  });

  sortEl?.addEventListener('change', () => {
    state.sort = sortEl.value;
    applyFilter();
  });

  root.querySelector('[data-work-reset]')?.addEventListener('click', () => {
    state.type = 'all';
    state.status = 'all';
    state.sort = 'featured';
    applyFilter();
  });

  root.querySelector('[data-work-random]')?.addEventListener('click', () => {
    const pool = filterAndSort(state);
    const list = pool.length ? pool : WORK;
    const pick = list[Math.floor(Math.random() * list.length)];
    if (pick && navigate) navigate(routeHref(`work/${pick.repo}/`));
  });

  updateControlClasses();
  initScrollElementsReveal(root);
  initAllHovers(root);
  bindFooter(root);
  return () => {};
}
