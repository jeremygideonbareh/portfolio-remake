import { CATEGORIES, WORK, routeHref, shotUrl, catLabel, statusOf } from './helpers.js';
import { renderAction } from '../components/action.js';
import { renderFooterHtml, bindFooter } from '../components/footer.js';

const PAGE_SIZE = 9;
const STATUSES = [['all', 'All examples'], ['demo', 'Demos'], ['project', 'Other projects']];
const SORTS = [['featured', 'Featured first'], ['newest', 'Newest first'], ['az', 'A to Z']];

function getInitialFilters() {
  const sp = new URLSearchParams(location.search);
  const type = sp.get('type');
  const sort = sp.get('sort');
  const status = { concept: 'demo', live: 'project' }[sp.get('status')] || sp.get('status');
  const page = Number(sp.get('page'));
  return {
    type: CATEGORIES.some(([id]) => id === type) ? type : 'all',
    status: STATUSES.some(([id]) => id === status) ? status : 'all',
    sort: SORTS.some(([id]) => id === sort) ? sort : 'featured',
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

function filteredWork({ type, status, sort }) {
  let list = WORK.filter((item) => {
    if (type !== 'all' && item.cat !== type) return false;
    if (status === 'demo' && !item.concept) return false;
    if (status === 'project' && item.concept) return false;
    return true;
  });
  if (sort === 'newest') list.sort((a, b) => Number(b.year || 0) - Number(a.year || 0));
  else if (sort === 'az') list.sort((a, b) => a.title.localeCompare(b.title));
  else list.sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  return list;
}

function getResults(state) {
  const items = filteredWork(state);
  const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  state.page = Math.min(state.page, pages);
  const index = (state.page - 1) * PAGE_SIZE;
  const rows = items.slice(index, index + PAGE_SIZE);
  return { rows, pages, summary: items.length ? `Showing ${index + 1}–${index + rows.length} of ${items.length} examples` : 'No examples match these filters' };
}

function renderCards(rows) {
  if (!rows.length) return '<p class="work-empty">Try another category or clear your filters.</p>';
  return rows.map(item => `
    <article class="work-card">
      <a href="${routeHref('work/' + item.repo + '/')}" data-link>
        <div class="work-card_media"><img src="${shotUrl(item)}" alt="" loading="lazy" width="960" height="600"></div>
        <div class="work-card_meta">
          <span>${catLabel(item.cat)}</span><span>${statusOf(item)}</span>
        </div>
        <h2>${item.title}</h2>
        <p>${item.line || item.summary}</p>
      </a>
    </article>`).join('');
}

function filters(items, type, active) {
  return items.map(([id, label]) => `<button type="button" class="work-filter-btn" data-work-${type}="${id}" aria-pressed="${String(id === active)}">${label}</button>`).join('');
}

export function renderWorkHtml() {
  const state = getInitialFilters();
  const results = getResults(state);
  return `
    <div class="page theme_on-light compact-work" data-page="work">
      <section class="portfolio-shell compact-work_intro" aria-labelledby="work-title">
        <div>
          <p class="portfolio-eyebrow">Personal portfolio</p>
          <h1 id="work-title">Selected work</h1>
          <p class="portfolio-lead">Websites, shops, portfolios and apps. Most of these examples are independent demos and design studies.</p>
        </div>
        <div>${renderAction({ label: 'Start a project', href: routeHref('contact/') })}</div>
      </section>
      <section class="portfolio-shell compact-work_results" aria-label="Work examples">
        <div class="compact-work_controls">
          <div class="work-filters" role="group" aria-label="Filter by project type">${filters(STATUSES, 'status', state.status)}</div>
          <div class="work-filters" role="group" aria-label="Filter by category">${filters([['all', 'All categories'], ...CATEGORIES], 'type', state.type)}</div>
          <div class="compact-work_order">
            <p data-work-count aria-live="polite" tabindex="-1">${results.summary}</p>
            <label>Sort <select data-work-sort>${SORTS.map(([id,label]) => `<option value="${id}" ${id === state.sort ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
            <button type="button" data-work-reset>Clear filters</button>
          </div>
        </div>
        <div class="compact-work_grid" data-work-grid>${renderCards(results.rows)}</div>
        <nav class="work-pagination" aria-label="Example pages" ${results.pages === 1 ? 'hidden' : ''}>
          <button type="button" class="editorial-action" data-work-page="-1" ${state.page === 1 ? 'disabled' : ''}>Previous</button>
          <span data-work-page-count>Page ${state.page} of ${results.pages}</span>
          <button type="button" class="editorial-action" data-work-page="1" ${state.page === results.pages ? 'disabled' : ''}>Next</button>
        </nav>
      </section>
      ${renderFooterHtml()}
    </div>`;
}

export function mountWorkPage(root) {
  const state = getInitialFilters();
  getResults(state);
  const result = root.querySelector('[data-work-count]');
  const grid = root.querySelector('[data-work-grid]');
  const pagination = root.querySelector('.work-pagination');
  const sort = root.querySelector('[data-work-sort]');
  const events = new AbortController();
  const { signal } = events;

  function update({ jump = false } = {}) {
    const { rows, pages, summary } = getResults(state);
    const sp = new URLSearchParams();
    if (state.type !== 'all') sp.set('type', state.type);
    if (state.status !== 'all') sp.set('status', state.status);
    if (state.sort !== 'featured') sp.set('sort', state.sort);
    if (state.page !== 1) sp.set('page', state.page);
    history.replaceState(history.state, '', routeHref('work/') + (sp.size ? '?' + sp : ''));
    grid.innerHTML = renderCards(rows);
    result.textContent = summary;
    sort.value = state.sort;
    root.querySelectorAll('[data-work-type], [data-work-status]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.workType === state.type || button.dataset.workStatus === state.status));
    });
    pagination.hidden = pages === 1;
    pagination.querySelector('[data-work-page-count]').textContent = `Page ${state.page} of ${pages}`;
    pagination.querySelector('[data-work-page="-1"]').disabled = state.page === 1;
    pagination.querySelector('[data-work-page="1"]').disabled = state.page === pages;
    if (jump) {
      result.focus({ preventScroll: true });
      result.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }

  root.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { workType, workStatus, workPage } = button.dataset;
    if (workType || workStatus || button.hasAttribute('data-work-reset')) {
      if (workType) state.type = workType;
      else if (workStatus) state.status = workStatus;
      else Object.assign(state, { type: 'all', status: 'all', sort: 'featured' });
      state.page = 1;
      update();
    } else if (workPage) {
      state.page += Number(workPage);
      update({ jump: true });
    }
  }, { signal });
  sort.addEventListener('change', () => {
    state.sort = sort.value;
    state.page = 1;
    update();
  }, { signal });

  bindFooter(root);
  return () => events.abort();
}
