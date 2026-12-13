/* ---------------------------------------------------------------------------
 * History router and page transitions
 * Cover the swap with a short title wipe.
 * popstate (Back button): immediate swap with zero fade delay.
 * --------------------------------------------------------------------------- */
import { gsap, ScrollTrigger, getLenis, animateVisibleElements, scrollToTop } from './motion/core.js';
import { isReducedMotion } from './motion/preferences.js';
import { BASE } from './pages/helpers.js';
import { renderHomeHtml, mountHomePage } from './pages/home.js';
import { renderWorkHtml, mountWorkPage } from './pages/work.js';
import { renderProjectHtml, mountProjectPage } from './pages/project.js';
import { renderHighlights, mountHighlights } from './components/highlights.js';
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
  if (rel === 'selected-work') return { name: 'highlights' };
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
    if (name === 'highlights') {
      mainEl.innerHTML = renderHighlights();
      unmountCurrent = mountHighlights(mainEl);
      document.title = 'Selected work · Jeremy Bareh';
    } else if (name === 'work') {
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
      document.title = 'Jeremy Bareh · Creative developer and founder of Novark';
    }

    if (hash) {
      const anchor = hash==='#highlights' ? '#selected' : hash.startsWith('#cfg=') ? '#build-yours' : hash;
      const target = /^#[a-z][a-z0-9_-]*$/i.test(anchor) && mainEl.querySelector(anchor);
      if (target) {
        const jump = () => { if (target.isConnected) goToSection(target); };
        if (isInitial && document.body.classList.contains('is-loading')) {
          document.addEventListener('cover-ready',jump,{once:true});
        } else requestAnimationFrame(jump);
      }
    } else if (!isInitial) scrollToTop();

    if (!isInitial) {
      refreshHudForPage(document);
      ScrollTrigger.refresh();
    }
  };

  function goToSection(target) {
    const lenis = getLenis();
    if (lenis) {
      lenis.resize();
      lenis.scrollTo(target, { immediate:true, force:true });
    }
    else target.scrollIntoView({behavior:'instant'});
    target.tabIndex = -1;
    target.focus({preventScroll:true});
  }
  async function wipe(swap) {
    transitioning = true;
    const panel = document.querySelector('.page-wipe');
    try {
      await gsap.fromTo(panel,{y:0,yPercent:100,autoAlpha:1},{yPercent:0,duration:.28,ease:'power3.inOut'});
      swap();
      gsap.fromTo(panel.querySelector('.stamp-orbit'),{rotation:-204,scale:.64},{rotation:0,scale:1,duration:.38,ease:'power3.out'});
      gsap.fromTo(panel.querySelector('.edition-stamp'), {scale:.65, y:18}, {scale:1, y:0, duration:.29, ease:'power3.out'});
      await gsap.to(panel,{yPercent:-100,delay:.13,duration:.34,ease:'power3.inOut'});
    } finally {
      gsap.set(panel,{autoAlpha:0});
      transitioning = false;
    }
  }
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
      const target = /^#[a-z][a-z0-9_-]*$/i.test(url.hash) && mainEl.querySelector(url.hash);
      if (target) {
        if (isReducedMotion() || !push) goToSection(target);
        else await wipe(()=>goToSection(target));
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

    animateVisibleElements(mainEl, 'hide');
    await wipe(()=> {
      renderAndMount(nextRel, {hash:url.hash});
      if (!url.hash) mainEl.focus({preventScroll:true});
    });
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-link]');
    if (!a || e.defaultPrevented) return;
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
