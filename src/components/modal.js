/* Shared Contact Form + "Book a call" Swing Modal (1.2s in / 0.8s out) */
import { gsap, DUR_M, DUR_L, lockScroll, unlockScroll } from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { SITE } from '../config.js';
import { routeHref } from '../pages/helpers.js';
import { initAllHovers } from './hovers.js';

export function renderContactFormHtml({ idPrefix = 'call', heading = 'Book a call', compact = false } = {}) {
  return `
    <div class="${compact ? 'modal_cta_left' : 'contact-form_left'}">
      <div>
        <h2 id="${idPrefix}-title" class="a2" data-part="a">${heading}</h2>
        <div class="u-16"></div>
        <p class="p1 text-muted">Tell me what you’re building. I’ll reply within two working days with next steps, a rough timeline and a fixed quote.</p>
      </div>
      ${compact ? `<div>
        <p class="l2 text-muted">Direct email</p>
        <div class="u-8"></div>
        <button type="button" class="p1" data-copy-email style="text-decoration: underline;">${SITE.email}</button>
      </div>` : ''}
    </div>
    <div class="${compact ? 'modal_cta_right' : 'contact-form_right'}">
      <form class="jb-form" data-contact-form novalidate>
        <label class="jb-field">
          <span class="l2">Your name</span>
          <input type="text" name="name" autocomplete="name" required />
          <small class="jb-err p2" aria-live="polite"></small>
        </label>
        <label class="jb-field">
          <span class="l2">Email</span>
          <input type="email" name="email" autocomplete="email" required />
          <small class="jb-err p2" aria-live="polite"></small>
        </label>
        <label class="jb-field">
          <span class="l2">WhatsApp / Phone (optional)</span>
          <input type="tel" name="phone" autocomplete="tel" placeholder="+91 ..." />
        </label>
        <label class="jb-field">
          <span class="l2">What are we building?</span>
          <select name="type">
            <option value="Online store">Online store</option>
            <option value="Website">Website</option>
            <option value="Portfolio">Portfolio</option>
            <option value="App">App</option>
            <option value="Not sure yet">Not sure yet</option>
          </select>
        </label>
        <label class="jb-field jb-field--wide">
          <span class="l2">Project scope</span>
          <select name="budget">
            <option value="Ask for a fixed quote">Ask for a fixed quote</option>
            <option value="Landing / Starter site">Landing / Starter site</option>
            <option value="Full small-business site">Full small-business site</option>
            <option value="Online store / CMS">Online store / CMS</option>
            <option value="Custom web app">Custom web app</option>
          </select>
        </label>
        <label class="jb-field jb-field--wide">
          <span class="l2">Tell me about it</span>
          <textarea name="message" required placeholder="What you sell or do, who it's for, and when you'd like to launch."></textarea>
          <small class="jb-err p2" aria-live="polite"></small>
        </label>
        <label class="jb-trap" aria-hidden="true">Company<input type="text" name="company" tabindex="-1" autocomplete="off" /></label>
        <div class="jb-form_foot">
          <button type="button" class="l1" data-copy-email style="min-height:44px">Copy email address</button>
          <button type="submit" class="btn" data-hover-btn>
            <span class="btn_label"><span class="l1" data-hover="text">Send brief</span></span>
            <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
          </button>
        </div>
        <p class="jb-status p1" role="status" aria-live="polite"></p>
      </form>
    </div>
  `;
}

export function bindContactForm(form, onSuccess) {
  if (!form || form.dataset.bound) return;
  form.dataset.bound = '1';
  const status = form.querySelector('.jb-status');
  const submitBtn = form.querySelector('button[type="submit"]');
  const copyBtns = form.closest('.modal_cta_grid, .contact-w, section, main')?.querySelectorAll('[data-copy-email]') || [];

  form.querySelectorAll('.jb-err').forEach((el, idx) => {
    el.id = `jb-err-${Math.random().toString(36).slice(2, 7)}-${idx}`;
    el.closest('label')?.querySelector('input, textarea')?.setAttribute('aria-describedby', el.id);
  });

  const setErr = (input, msg) => {
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    const slot = input.closest('label')?.querySelector('.jb-err');
    if (slot) slot.textContent = msg || '';
  };

  const validate = () => {
    const { name, email, message } = form.elements;
    let ok = true;
    if (!name.value.trim()) { setErr(name, 'Tell me what to call you.'); ok = false; } else setErr(name, '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) { setErr(email, 'That email doesn’t look right.'); ok = false; } else setErr(email, '');
    if (message.value.trim().length < 10) { setErr(message, 'A sentence or two about the project, please.'); ok = false; } else setErr(message, '');
    return ok;
  };

  const mailtoFrom = (d) =>
    `mailto:${SITE.email}?subject=${encodeURIComponent(`New ${d.type.toLowerCase()} project from ${d.name}`)}&body=${encodeURIComponent(`${d.message}\n\nScope: ${d.budget}\nWhatsApp / Phone: ${d.phone || '—'}\nFrom: ${d.name} <${d.email}>`)}`;

  form.addEventListener('input', (e) => {
    if (e.target.getAttribute('aria-invalid') === 'true') validate();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validate()) {
      form.querySelector('[aria-invalid="true"]')?.focus();
      if (status) status.textContent = 'A couple of fields need a look.';
      return;
    }
    const data = Object.fromEntries(new FormData(form));
    if (submitBtn) submitBtn.disabled = true;
    if (status) status.textContent = 'Sending…';
    if (SITE.formEndpoint) {
      try {
        const { company, ...fields } = data;
        const payload = { ...fields, _subject: `New ${data.type.toLowerCase()} enquiry from ${data.name}`, _gotcha: company };
        const res = await fetch(SITE.formEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(15000),
        });
        if (!res.ok) throw new Error(String(res.status));
        if (status) status.textContent = `Got it, thanks ${data.name.split(' ')[0]}. I’ll reply within two working days.`;
        form.reset();
        onSuccess?.();
      } catch {
        if (status) status.textContent = 'That didn’t send, so I’m opening your email app instead.';
        try { window.location.href = mailtoFrom(data); } catch {}
      }
    } else {
      if (status) status.textContent = 'Opening your email app…';
      try { window.location.href = mailtoFrom(data); } catch {}
    }
    if (submitBtn) submitBtn.disabled = false;
  });

  copyBtns.forEach((btn) => {
    if (btn.dataset.copyBound) return;
    btn.dataset.copyBound = '1';
    btn.addEventListener('click', async () => {
      const orig = btn.textContent;
      try {
        await navigator.clipboard.writeText(SITE.email);
        btn.textContent = 'Copied';
      } catch {
        btn.textContent = SITE.email;
      }
      setTimeout(() => { btn.textContent = orig; }, 2200);
    });
  });
}

let modalApi = null;

export function initBookCallModal() {
  if (modalApi) return modalApi;
  const modal = document.querySelector('[data-modal-cta="book-a-call"]');
  if (!modal) return null;

  const mount = modal.querySelector('#modal-form-mount');
  if (mount) {
    mount.innerHTML = renderContactFormHtml({ idPrefix: 'modal-call', heading: 'Book a call', compact: true });
    bindContactForm(mount.querySelector('[data-contact-form]'));
    initAllHovers(mount);
  }

  const container = modal.querySelector('[data-modal-container]');
  const over = modal.querySelector('[data-modal-over]');
  const closes = modal.querySelectorAll('[data-modal-close="book-a-call"]');
  container.setAttribute('data-lenis-prevent','');
  let isOpen = false;
  let lastOpener = null;

  gsap.set(container, { transformPerspective: 1000 });

  const open = (prefill = null, opener = null) => {
    if (isOpen) return;
    isOpen = true;
    lastOpener = opener || document.activeElement;
    if (prefill && mount) {
      const form = mount.querySelector('[data-contact-form]');
      if (prefill.message && form?.elements?.message) form.elements.message.value = prefill.message;
      if (prefill.type && form?.elements?.type) {
        const opt = [...form.elements.type.options].find((o) => o.value === prefill.type);
        if (opt) form.elements.type.value = prefill.type;
      }
    }
    modal.hidden = false;
    gsap.set([modal, over], { display: 'block' });
    if (isReducedMotion()) {
      gsap.set(container, { scale: 1, rotateX: 0, yPercent: 0, rotate: 0, opacity: 1 });
      gsap.set(over, { opacity: 1 });
    } else {
      gsap.fromTo(container, { scale: 0, rotateX: -90, yPercent: -100, rotate: -25 }, { scale: 1, rotateX: 0, yPercent: 0, rotate: 0, duration: DUR_L, ease: 'Out', overwrite: true });
      gsap.fromTo(over, { opacity: 0 }, { opacity: 1, duration: DUR_L, ease: 'Out', overwrite: true });
    }
    lockScroll();
    modal.querySelector('input, button')?.focus({ preventScroll: true });
  };

  const close = () => {
    if (!isOpen) return;
    isOpen = false;
    const done = () => {
      modal.hidden = true;
      gsap.set([modal, over], { display: 'none' });
      unlockScroll();
      lastOpener?.focus?.({ preventScroll: true });
    };
    if (isReducedMotion()) return done();
    gsap.to(container, { scale: 1, rotateX: 90, yPercent: 200, rotate: 25, duration: DUR_M, ease: 'In', onComplete: done, overwrite: true });
    gsap.to(over, { opacity: 0, duration: DUR_M, ease: 'In', overwrite: true });
  };

  document.addEventListener('click', (e) => {
    const trig = e.target.closest('[data-modal-cta-btn="book-a-call"]');
    if (trig) {
      e.preventDefault();
      open(null, trig);
    }
  });
  closes.forEach((c) => c.addEventListener('click', close));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) close();
    if (e.key === 'Tab' && isOpen) {
      const items = [...modal.querySelectorAll('button,input,select,textarea,a[href]')].filter(n=>n.tabIndex>=0 && !n.disabled && n.getClientRects().length);
      if (e.shiftKey && document.activeElement===items[0]) { e.preventDefault(); items.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement===items.at(-1)) { e.preventDefault(); items[0].focus(); }
    }
  });

  modalApi = {
    open,
    openWithBrief: (brief, opener = null) => open({ message: brief }, opener),
    close,
    get isOpen() { return isOpen; },
  };
  return modalApi;
}

export function getBookCallModal() {
  return modalApi;
}

let tipInitialized = false;
export function openMobilePinTip({ repo, title, line, shot }) {
  const modal = document.querySelector('[data-modal-tip="pin"]');
  const body = modal?.querySelector('[data-modal-tip-body]');
  const container = modal?.querySelector('[data-modal-container]');
  const over = modal?.querySelector('[data-modal-over]');
  if (!modal || !body) return;

  body.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:var(--u-16);">
      <img src="${shot}" alt="${title}" style="width:100%;aspect-ratio:16/10;object-fit:cover;" />
      <h3 class="h5">${title}</h3>
      <p class="p1 text-muted">${line}</p>
      <a href="${routeHref(`work/${repo}/`)}" data-link data-modal-close="pin" class="btn" data-hover-btn>
        <span class="btn_label"><span class="l1" data-hover="text">Inspect project</span></span>
        <span class="btn_bg"><span class="btn_bg_fill" data-hover="bg"></span></span>
      </a>
    </div>
  `;
  initAllHovers(body);

  modal.opener = document.activeElement;
  const closeTip = () => {
    modal.opener?.focus?.({preventScroll:true});
    modal.hidden = true;
    gsap.set([modal, over], { display: 'none' });
    unlockScroll();
  };

  if (!tipInitialized) {
    tipInitialized = true;
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-modal-close="pin"]') && !modal.hidden) closeTip();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) closeTip();
    });
  }

  modal.hidden = false;
  gsap.set([modal, over], { display: 'block', opacity: 1 });
  if (container && !isReducedMotion()) {
    gsap.fromTo(container, { yPercent: 100 }, { yPercent: 0, duration: DUR_M, ease: 'Out', overwrite: true });
  }
  lockScroll();
  modal.querySelector('button')?.focus({preventScroll:true});
}
