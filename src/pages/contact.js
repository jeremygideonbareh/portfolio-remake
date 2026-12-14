/* ---------------------------------------------------------------------------
 * Contact Page (/contact/) — Resend Enquiry Form + Direct Email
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
              <p class="l1 text-muted" data-scroll-reveal="p">Hire a web developer</p>
              <h1 class="h2" data-scroll-reveal="h">Start a project</h1>
              <p class="p1 text-muted" data-scroll-reveal="ctn">I’m Jeremy Bareh — a web developer and founder of Novark in Shillong, Meghalaya, India. Tell me about your business and I’ll build a fast custom website, online store, or web app for your audience anywhere in the world.</p>
              <p class="l2 text-muted">I reply within two working days</p>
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
