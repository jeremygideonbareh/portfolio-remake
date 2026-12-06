import { Configurator, renderConfigurator } from '../configurator.js';
import { gsap, lockScroll, unlockScroll } from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { assetUrl } from '../pages/helpers.js';
import { renderAction } from './action.js';
import { MARK_SVG } from './mark.js';
import { getBookCallModal } from './modal.js';

export function renderBuilderInvitation() {
  return `
    <section id="build-yours" class="builder-invitation theme_on-dark" aria-labelledby="builder-invite-title">
      <div class="builder-invitation_copy">
        <h3 class="h3" id="builder-invite-title">Start with your idea.</h3>
        <p class="p1">Try your own content, colours and photos in a live website preview.</p>
        <p class="p2" data-builder-shared hidden>This link contains a shared draft.</p>
        ${renderAction({ label: 'Design your website', inverted: true, attrs: 'data-open-builder aria-haspopup="dialog" aria-expanded="false" aria-controls="builder-dialog"' })}
      </div>
      <div class="builder-invitation_details">
        <div class="builder-invitation_mark" aria-hidden="true">${MARK_SVG}</div>
        <ul>
          <li>Four starter templates</li>
          <li>Desktop and phone previews</li>
          <li>Shareable draft and HTML export</li>
        </ul>
      </div>
    </section>
    <dialog id="builder-dialog" class="builder-dialog" aria-labelledby="builder-dialog-title">
      <div class="builder-dialog_scrim" data-builder-scrim aria-hidden="true"></div>
      <div class="builder-dialog_panel" data-builder-panel-shell>
        <header class="builder-dialog_bar">
          <h2 class="l1" id="builder-dialog-title">Website builder</h2>
          <button class="builder-dialog_close" type="button" data-close-builder autofocus>Back to site <span aria-hidden="true">×</span></button>
        </header>
        <div class="builder-dialog_body" data-builder-mount data-lenis-prevent></div>
      </div>
    </dialog>`;
}

export function mountBuilderInvitation(root) {
  const launch = root.querySelector('[data-open-builder]');
  const dialog = root.querySelector('#builder-dialog');
  const panel = dialog.querySelector('[data-builder-panel-shell]');
  const scrim = dialog.querySelector('[data-builder-scrim]');
  const body = dialog.querySelector('[data-builder-mount]');
  const back = dialog.querySelector('[data-close-builder]');
  const events = new AbortController();
  const motionOff = () => isReducedMotion() || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let controller;
  let animation;
  let closing = false;

  root.querySelector('[data-builder-shared]').hidden = !/^#cfg=/.test(location.hash);

  function finishClose(next) {
    dialog.close();
    unlockScroll();
    launch.setAttribute('aria-expanded', 'false');
    launch.focus({ preventScroll: true });
    closing = false;
    next?.();
  }

  function close(next) {
    if (!dialog.open || closing) return;
    closing = true;
    animation?.kill();
    controller?.saveDraft();
    if (motionOff()) {
      finishClose(next);
      return;
    }
    animation = gsap.timeline({ onComplete: () => finishClose(next) })
      .to(panel, { opacity: 0, y: 14, duration: .21, ease: 'power2.in' })
      .to(scrim, { opacity: 0, duration: .2, ease: 'power1.in' }, .055);
  }

  function open() {
    if (dialog.open) return;
    dialog.showModal();
    lockScroll();
    launch.setAttribute('aria-expanded', 'true');
    if (!controller) {
      body.innerHTML = renderConfigurator();
      controller = new Configurator(body.querySelector('[data-config-studio]'), {
        samplePhotoUrl: (path) => new URL(assetUrl(path), location.href).href,
        onSend: (brief, type) => {
          const contact = getBookCallModal();
          if (!contact) return false;
          close(() => contact.open({ message: brief, type }));
          return true;
        },
      });
    }
    back.focus({ preventScroll: true });
    animation?.kill();
    if (motionOff()) {
      gsap.set([panel, scrim], { clearProps: 'opacity,transform' });
      return;
    }
    animation = gsap.timeline()
      .fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: .24, ease: 'power2.out' })
      .fromTo(panel, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: .34, ease: 'power3.out', clearProps: 'transform' }, .035);
  }

  const { signal } = events;
  launch.addEventListener('click', open, { signal });
  back.addEventListener('click', () => close(), { signal });
  scrim.addEventListener('click', () => close(), { signal });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  }, { signal });

  return () => {
    events.abort();
    animation?.kill();
    controller?.destroy();
    if (dialog.open) {
      dialog.close();
      unlockScroll();
    }
  };
}
