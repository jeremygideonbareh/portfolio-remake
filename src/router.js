/* ---------------------------------------------------------------------------
 * SPA History Router & short page transitions.
 * --------------------------------------------------------------------------- */
import { gsap, ScrollTrigger, scrollToTop } from './motion/core.js';
import { isReducedMotion } from './motion/preferences.js';
import { BASE } from './pages/helpers.js';
import { renderHomeHtml, mountHomePage } from './pages/home.js';
import { renderWorkHtml, mountWorkPage } from './pages/work.js';
import { renderProjectHtml, mountProjectPage } from './pages/project.js';
import { renderContactHtml, mountContactPage } from './pages/contact.js';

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
  const motionOff = () => isReducedMotion() || matchMedia('(prefers-reduced-motion: reduce)').matches;

  function revealSection(hash, focus = false) {
    const id = /^#cfg=/.test(hash) ? 'build-yours' : /^#[A-Za-z_][\w-]*$/.test(hash) ? hash.slice(1) : '';
    const target = id ? document.getElementById(id) : null;
    if (!target || !mainEl.contains(target)) return false;
    if (target.matches('details[data-portfolio-section]')) {
      target.open = true;
      if (focus) target.querySelector('summary')?.focus({ preventScroll: true });
    }
    target.scrollIntoView({ behavior: motionOff() ? 'instant' : 'smooth' });
    return true;
  }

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
      document.title = 'Selected work · Jeremy Bareh';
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
      document.title = 'Jeremy Bareh · Personal portfolio';
    }

    if (hash) {
      if (!revealSection(hash, !isInitial)) scrollToTop();
    } else if (!isInitial) scrollToTop();

    if (!isInitial) ScrollTrigger.refresh();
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

    if (nextRel === curRel && url.search === location.search && url.hash && !/^#cfg=/.test(url.hash) && revealSection(url.hash, push)) {
      if (push) history.pushState({}, '', url.pathname + url.search + url.hash);
      return;
    }

    if (push) history.pushState({}, '', url.pathname + url.search + url.hash);

    if (!push || motionOff()) {
      gsap.set(mainEl, { opacity: 1 });
      renderAndMount(nextRel, { hash: url.hash });
      return;
    }

    transitioning = true;
    await gsap.to(mainEl, { opacity: 0, duration: .11, ease: 'power1.in' });
    renderAndMount(nextRel, { hash: url.hash });
    await gsap.fromTo(mainEl, { opacity: 0 }, { opacity: 1, duration: .18, ease: 'power2.out' });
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
