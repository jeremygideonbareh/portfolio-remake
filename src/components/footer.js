/* Shared Footer (Email + Copy, Links, Motion Switch, To Top — zero cookies) */
import { SITE } from '../config.js';
import { routeHref } from '../pages/helpers.js';
import { ridges } from './ridges.js';
import { getLenis, scrollToTop, gsap } from '../motion/core.js';
import { initMotionPreferences, isReducedMotion } from '../motion/preferences.js';


export function renderFooterHtml() {
  const year = new Date().getFullYear();
  return `
    <footer class="closing theme_on-dark" data-bg="dark">
      ${ridges()}
      <a href="#top" data-to-top>Back to top ↑</a>
      <h2 class="display"><a href="${routeHref('contact/')}" data-link>Let’s <em>talk</em> ↗</a></h2>
      <div class="mail-row"><a href="mailto:${SITE.email}">${SITE.email}</a><button type="button" data-footer-copy><span data-hover="text">Copy email</span></button></div>
      <div class="colophon">
        <p>© ${year} Jeremy Bareh · Web Developer, Shillong, India</p>
        <a href="${routeHref('')}" data-link>Home</a>
        <a href="${routeHref('selected-work/')}" data-link>Selected work</a>
        <a href="${routeHref('work/')}" data-link>All work</a>
        <a href="${routeHref('contact/')}" data-link>Contact</a>
        <a href="https://www.linkedin.com/in/jeremygideonbareh/" target="_blank" rel="noopener">LinkedIn ↗</a>
        <a href="https://github.com/jeremygideonbareh" target="_blank" rel="noopener">GitHub ↗</a>
        <button type="button" data-motion-toggle aria-pressed="true">Motion <span data-motion-state>On</span></button>
      </div>
      <p class="colophon-note">Portfolio transparency: Most websites showcased here are independent design &amp; engineering concepts inspired by real businesses, alongside select live client launches and studio tools. Concepts are unaffiliated with the brands depicted.</p>
    </footer>
  `;
}

export function bindFooter(root = document) {
  initMotionPreferences();
  const footer=root.querySelector('.closing');
  if(footer && !isReducedMotion()){
    const landscape=footer.querySelector('.khasi');
    const rise=gsap.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:footer,start:'top bottom',end:'bottom bottom',scrub:true}});
    for(const [name,offset] of [['setting-sun',50],['distant',12],['middle',24],['near',40]]){
      rise.from(landscape.querySelector('.'+name),{yPercent:offset,duration:1},0);
    }
  }
  const copyBtn = root.querySelector('[data-footer-copy]');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const txt = copyBtn.querySelector('[data-hover="text"]');
      try {
        await navigator.clipboard.writeText(SITE.email);
        if (txt) txt.textContent = 'Copied';
      } catch {
        if (txt) txt.textContent = SITE.email;
      }
      setTimeout(() => { if (txt) txt.textContent = 'Copy email'; }, 2200);
    });
  }
  const topBtn = root.querySelector('[data-to-top]');
  if (topBtn) {
    topBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(0, { duration: 1.6 });
      else scrollToTop();
    });
  }
}
