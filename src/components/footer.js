/* Shared compact portfolio footer. */
import { SITE } from '../config.js';
import { routeHref } from '../pages/helpers.js';
import { initMotionPreferences } from '../motion/preferences.js';

export function renderFooterHtml() {
  return `
    <footer class="portfolio-footer">
      <div class="portfolio-shell portfolio-footer_inner">
        <p>&copy; ${new Date().getFullYear()} Jeremy Bareh · Personal portfolio</p>
        <nav aria-label="Footer">
          <a href="mailto:${SITE.email}">Email</a>
          <button type="button" data-footer-copy><span data-hover="text">Copy email</span></button>
          <a href="${routeHref('contact/')}" data-link>Contact</a>
          <button type="button" data-motion-toggle aria-pressed="true">Motion <span data-motion-state>On</span></button>
        </nav>
      </div>
    </footer>`;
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
}
