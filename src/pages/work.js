/* ---------------------------------------------------------------------------
 * All Work Page (/work/) — Filters, Status Filter, Sort, Rolling Count & Grid
 * --------------------------------------------------------------------------- */
import {
  CATEGORIES, WORK,
  routeHref, shotUrl, catLabel, statusOf, countByCategory,
} from './helpers.js';
import {
  gsap, ScrollTrigger,
  initScrollElementsReveal,
} from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { initAllHovers } from '../components/hovers.js';
import { renderFooterHtml, bindFooter } from '../components/footer.js';

function getInitialFilters() {
  const sp = new URLSearchParams(location.search);
  const validCats = new Set(CATEGORIES.map(([k]) => k));
  const rawType = sp.get('type') || 'all';
  const rawStatus = sp.get('status') || 'all';
  const rawSort = sp.get('sort') || 'featured';
  return {
    search: sp.get('q') || '',
    list: sp.get('view') === 'list',
    type: validCats.has(rawType) ? rawType : 'all',
    status: rawStatus === 'live' || rawStatus === 'concept' ? rawStatus : 'all',
    sort: ['featured', 'newest', 'az'].includes(rawSort) ? rawSort : 'featured',
  };
}

function filterAndSort({ type, status, sort, search }) {
  const fold = text => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const terms = fold(search).trim().split(/\s+/);
  let list = WORK.filter((w) => {
    const haystack = fold([w.title,w.line,w.kind,w.summary,catLabel(w.cat)].join(' '));
    if (!terms.every(term => haystack.includes(term))) return false;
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

function renderGridCardsHtml(list) {
  if (!list.length) {
    return `
      <div class="work-card" style="grid-column:1/-1;text-align:center;padding:var(--u-64);">
        <p class="h5">No projects match those filters.</p>
        <p class="p1 text-muted">Reset the filters to see all ${WORK.length} projects.</p>
      </div>`;
  }
  const out = [];
  list.forEach(p => {
    const st = statusOf(p);
    out.push(`
      <article class="work-card">
        <a href="${routeHref(`work/${p.repo}/`)}" data-link class="archive-link">
          <div class="work-card_media">
            <img src="${shotUrl(p)}" alt="${p.title} — ${p.kind} ${p.concept ? 'website concept' : 'web build'} by Jeremy Bareh" loading="lazy" />
          </div>
          <div class="archive-caption">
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

  return `
    <div class="page theme_on-light" data-page="work">
      <section class="section work-hero theme_on-light" data-bg="light">
        <div class="container">
          <div class="grid">
            <div class="work-hero_top">
              <div>
                <p class="l1 text-muted" data-scroll-reveal="p">Concepts &amp; live builds</p>
                <div class="u-16"></div>
                <h1 class="h1" data-scroll-reveal="h">Project index</h1>
                <p class="work-disclaimer p2 text-muted">Most websites in this index are independent design and development concepts modeled around real businesses — not commissioned client websites or official endorsements. Filter by status to browse concepts or live builds.</p>
              </div>
              <div class="work-count_wrap">
                <span class="l2 text-muted">Showing</span>
                <span class="h2" data-work-count>${String(initialList.length).padStart(2, '0')}</span>

              </div>
            </div>

            <div class="archive-tools">
              <input type="search" data-search aria-label="Search projects" placeholder="Search the index" autocomplete="off" maxlength="96">
              <div role="group" aria-label="Display">
                <button type="button" data-layout="grid">Grid</button>
                <button type="button" data-layout="list">List</button>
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
                  <button type="button" class="work-filter-btn l1 ${state.status === 'live' ? 'is-active' : ''}" data-work-status="live">Live builds</button>
                  <button type="button" class="work-filter-btn l1 ${state.status === 'concept' ? 'is-active' : ''}" data-work-status="concept">Concepts</button>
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
              ${renderGridCardsHtml(initialList)}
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

  const search = root.querySelector('[data-search]');
  const layouts = root.querySelectorAll('[data-layout]');
  const category = root.querySelector('[data-category]');
  search.value = state.search;
  search.addEventListener('input', () => {
    state.search = search.value;
    applyFilter();
  });
  layouts.forEach(button => button.addEventListener('click', () => {
    state.list = button.dataset.layout === 'list';
    syncUrl();
    updateControlClasses();
    revealCards();
  }));
  category.addEventListener('change', () => {
    state.type = category.value;
    applyFilter();
  });

  const syncUrl = () => {
    const sp = new URLSearchParams();
    if (state.type !== 'all') sp.set('type', state.type);
    if (state.status !== 'all') sp.set('status', state.status);
    if (state.sort !== 'featured') sp.set('sort', state.sort);
    if (state.search) sp.set('q',state.search);
    if (state.list) sp.set('view','list');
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
    grid.classList.toggle('as-list',state.list);
    layouts.forEach(b => setActive(b, (b.dataset.layout==='list')===state.list));
  };

  let counterTween;
  function revealCards() {
    if (!reduced) {
      const leading = [...grid.children].slice(0,8);
      gsap.fromTo(leading,{y:24,opacity:.4},{y:0,opacity:1,stagger:.032,duration:.42,ease:'power3.out',overwrite:true,clearProps:'opacity,transform'});
    }
    ScrollTrigger.refresh();
  }
  function applyFilter() {
    syncUrl();
    updateControlClasses();
    const list = filterAndSort(state);
    counterTween?.kill();
    const count = { v:Number(countEl.textContent) };
    counterTween = gsap.to(count,{
      v:list.length, duration:reduced?0:.42, ease:'power2.out',
      onUpdate:()=>{countEl.textContent=String(Math.round(count.v)).padStart(2,'0')},
    });
    grid.innerHTML = renderGridCardsHtml(list);
    revealCards();
  }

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
    state.search = search.value = '';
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
  return () => {counterTween?.kill()};
}
