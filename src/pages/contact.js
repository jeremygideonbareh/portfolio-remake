/* ---------------------------------------------------------------------------
 * Contact Page (/contact/) — Formspree Enquiry Form + Direct Email
 * --------------------------------------------------------------------------- */
import { SITE } from './helpers.js';
import { initScrollElementsReveal } from '../motion/core.js';
import { initAllHovers } from '../components/hovers.js';
import { renderContactFormHtml, bindContactForm } from '../components/modal.js';
import { renderFooterHtml, bindFooter } from '../components/footer.js';

export function renderContactHtml() {
  return `
    <div class="page theme_on-light" data-page="contact">
      <section class="section contact-hero theme_on-light" data-bg="light">
        <div class="container">
          <div class="grid contact-grid">
            <div class="contact-left">
              <p class="l1 text-muted" data-scroll-reveal="p">Contact</p>
              <h1 class="h2" data-scroll-reveal="h">Start a project</h1>
              <p class="p1 text-muted" data-scroll-reveal="ctn">Based in Shillong, Meghalaya. Working with small businesses, studios and founders directly from first call to launch day.</p>
              <p class="l2 text-muted">Response time: within two working days</p>
              <div>
                <a href="mailto:${SITE.email}" class="p1" style="text-decoration:underline;">${SITE.email}</a>
              </div>
            </div>

            <div class="contact-right">
              <div class="grid">
                ${renderContactFormHtml({ idPrefix: 'page-contact', heading: 'Send a brief', compact: false })}
              </div>
            </div>
          </div>
        </div>
      </section>

      ${renderFooterHtml()}
    </div>
  `;
}

export function mountContactPage(root) {
  const form = root.querySelector('[data-contact-form]');
  if (form) {
    const sp = new URLSearchParams(location.search);
    const brief = sp.get('brief');
    if (brief && form.elements?.message) form.elements.message.value = brief;
    bindContactForm(form);
  }
  initScrollElementsReveal(root);
  initAllHovers(root);
  bindFooter(root);
  return () => {};
}
