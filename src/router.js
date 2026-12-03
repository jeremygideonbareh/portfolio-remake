/* ---------------------------------------------------------------------------
 * SPA History Router & ERA Page Transitions
 * Internal click: visible hide (0.4s) -> fade out (0.8s) -> swap -> fade in (0.8s)
 * popstate (Back button): immediate swap with zero fade delay.
 * --------------------------------------------------------------------------- */
import { gsap, ScrollTrigger, DUR_S, DUR_M, animateVisibleElements, scrollToTop } from './motion/core.js';
import { isReducedMotion } from './motion/preferences.js';
import { BASE } from './pages/helpers.js';
import { renderHomeHtml, mountHomePage } from './pages/home.js';
import { renderWorkHtml, mountWorkPage } from './pages/work.js';
import { renderProjectHtml, mountProjectPage } from './pages/project.js';
import { renderContactHtml, mountContactPage } from './pages/contact.js';
import { refreshHudForPage } from './components/hud.js';

export function normalizeRoutePath(pathname = location.pathname) {
  const baseTrimmed = BASE.replace(/\/$/, '');
  let rel = pathname;
  if (baseTrimmed && rel.startsWith(baseTrimmed)) rel = rel.slice(baseTrimmed.length);
  rel = rel.replace(/index\.html$/i, '');
  rel = rel.replace(/^\/+|\/+$/g, '');
  return rel;
}

function matchRoute(rel) {
  if (!rel) return { name: 'home', params: {} };
  if (rel === 'work') return { name: 'work', params: {} };
  if (rel.startsWith('work/')) return { name: 'project', params: { slug: rel.slice(5).replace(/\/+$/, '') } };
  if (rel === 'contact') return { name: 'contact', params: {} };
  return { name: 'home', params: {} };
}

export function createRouter(mainEl) {
  let unmountCurrent = null;
  let transitioning = false;

  const renderAndMount = (rel, { hash = '', isInitial = false } = {}) => {
    if (unmountCurrent) {
      try { unmountCurrent(); } catch {}
      unmountCurrent = null;
    }
    ScrollTrigger.getAll().forEach((st) => st.kill());

    const { name, params } = matchRoute(rel);
    if (name === 'work') {
      mainEl.innerHTML = renderWorkHtml();
      unmountCurrent = mountWorkPage(mainEl, { navigate });
      document.title = 'All work · Jeremy Bareh';
    } else if (name === 'project') {
      mainEl.innerHTML = renderProjectHtml(params.slug);
      unmountCurrent = mountProjectPage(mainEl, { params, navigate });
      const title = mainEl.querySelector('h1')?.textContent || params.slug;
      document.title = `${title} · Jeremy Bareh`;
    } else if (name === 'contact') {
      mainEl.innerHTML = renderContactHtml();
      unmountCurrent = mountContactPage(mainEl, { navigate });
      document.title = 'Contact · Jeremy Bareh';
    } else {
      mainEl.innerHTML = renderHomeHtml();
      unmountCurrent = mountHomePage(mainEl, { navigate });
      document.title = 'Jeremy Bareh · Websites, online stores & apps';
    }

    if (hash) {
      if (/^#cfg=/.test(hash)) {
        const buildSec = mainEl.querySelector('#build-yours');
        if (buildSec) setTimeout(() => buildSec.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth' }), 60);
      } else if (/^#[A-Za-z_][\w-]*$/.test(hash)) {
        const target = mainEl.querySelector(hash);
        if (target) setTimeout(() => target.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth' }), 60);
        else scrollToTop();
      } else {
        scrollToTop();
      }
    } else if (!isInitial) {
      scrollToTop();
    }

    if (!isInitial) {
      refreshHudForPage(document);
      ScrollTrigger.refresh();
    }
  };

  async function navigate(urlStr, { push = true } = {}) {
    if (transitioning) return;
    const url = new URL(urlStr, location.origin);
    if (url.origin !== location.origin) {
      window.open(url.href, '_blank', 'noopener');
      return;
    }

    const nextRel = normalizeRoutePath(url.pathname);
    const curRel = normalizeRoutePath(location.pathname);

    if (nextRel === curRel && url.search === location.search && url.hash) {
      const target = mainEl.querySelector(url.hash);
      if (target) {
        target.scrollIntoView({ behavior: isReducedMotion() ? 'auto' : 'smooth' });
        if (push) history.pushState({}, '', url.pathname + url.search + url.hash);
        return;
      }
    }

    if (push) history.pushState({}, '', url.pathname + url.search + url.hash);

    if (!push || isReducedMotion()) {
      gsap.set(mainEl, { opacity: 1 });
      renderAndMount(nextRel, { hash: url.hash });
      return;
    }

    transitioning = true;
    animateVisibleElements(mainEl, 'hide');
    await new Promise((r) => setTimeout(r, DUR_S * 1000));
    await gsap.to(mainEl, { opacity: 0, duration: DUR_M, ease: 'In' });
    renderAndMount(nextRel, { hash: url.hash });
    await gsap.fromTo(mainEl, { opacity: 0 }, { opacity: 1, duration: DUR_M, ease: 'InOut' });
    transitioning = false;
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-link]');
    if (!a) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    const href = a.getAttribute('href');
    if (!href) return;
    e.preventDefault();
    navigate(a.href, { push: true });
  });

  window.addEventListener('popstate', () => {
    navigate(location.href, { push: false });
  });

  return {
    mountInitial: () => {
      renderAndMount(normalizeRoutePath(location.pathname), { hash: location.hash, isInitial: true });
    },
    navigate,
  };
}
