/* Shared Footer (Email + Copy, Links, Motion Switch, To Top — zero cookies) */
import { SITE } from '../config.js';
import { routeHref } from '../pages/helpers.js';
import { getLenis, scrollToTop } from '../motion/core.js';
import { initMotionPreferences } from '../motion/preferences.js';
import { MARK_SVG } from './mark.js';

export function renderFooterHtml() {
  const year = new Date().getFullYear();
  return `
    <footer class="section theme_on-dark footer-w" data-bg="dark" data-assert="footer">
      <div class="footer-w_bg" aria-hidden="true"></div>
      <div class="container">
        <a href="#top" class="footer-s_s-top l2" data-to-top>
          <span>To top</span>
          <svg class="s-down_arrow" viewBox="0 0 48 12" width="48" height="12" fill="none" style="transform:rotate(90deg)" aria-hidden="true">
            <path d="M48 6H1M1 6L6 1M1 6L6 11" stroke="currentColor" stroke-width="1.2"/>
          </svg>
        </a>
        <div class="footer-s">
          <div class="u-48"></div>
          <div class="grid">
            <div class="footer-s_email-wrap">
              <div class="logo_symbol" style="width:var(--48px);height:var(--48px);" data-text="ctn">${MARK_SVG}</div>
              <p class="l1 text-muted" data-text="p">Start a conversation</p>
              <a href="mailto:${SITE.email}" class="h2 footer-s_email" data-text="h">${SITE.email}</a>
              <div data-text="ctn">
                <button type="button" class="btn btn--light" data-footer-copy data-hover-btn>
                  <span class="btn_label"><span class="l1" data-hover="text">Copy email</span></span>
                  <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
                </button>
              </div>
            </div>

            <div class="footer-s_bottom">
              <p class="p2 text-muted">&copy; ${year} Jeremy Bareh · Shillong, Meghalaya, India</p>
              <nav class="footer-s_links" aria-label="Footer">
                <a class="l1" href="https://www.linkedin.com/in/jeremygideonbareh/" target="_blank" rel="noopener">LinkedIn ↗</a>
                <a class="l1" href="https://github.com/jeremygideonbareh" target="_blank" rel="noopener">GitHub ↗</a>
                <a class="l1" href="${routeHref('')}" data-link>Home</a>
                <a class="l1" href="${routeHref('work/')}" data-link>All work</a>
                <a class="l1" href="${routeHref('#build-yours')}" data-link>Build yours</a>
                <a class="l1" href="${routeHref('contact/')}" data-link>Contact</a>
              </nav>
              <button type="button" class="motion-toggle l1" data-motion-toggle aria-pressed="true">
                Motion: <span data-motion-state>On</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  `;
}

export function bindFooter(root = document) {
  initMotionPreferences();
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
