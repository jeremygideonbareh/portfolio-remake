import { gsap, lockScroll, unlockScroll } from '../motion/core.js';
import { isReducedMotion } from '../motion/preferences.js';
import { assetUrl } from '../pages/helpers.js';
import { renderAction } from './action.js';
import { MARK_SVG } from './mark.js';
import { getBookCallModal } from './modal.js';

export function renderBuilderInvitation() {
  return `
    <section id="build-yours" class="builder-invitation theme_on-dark" data-bg="dark" aria-labelledby="builder-invite-title">
      <div class="builder-invitation_copy">
        <h2 class="h3" id="builder-invite-title">Build a site with me.</h2>
        <p class="p1">Drag sections, drop floating elements, resize with snap guides and export your live website draft — desktop or phone.</p>
        <p class="p2" data-builder-shared hidden>This link contains a shared draft.</p>
        ${renderAction({ label: 'Open Mini Figma', inverted: true, attrs: 'data-open-builder aria-haspopup="dialog" aria-expanded="false" aria-controls="builder-dialog"' })}
      </div>
      <div class="builder-invitation_details">
        <div class="builder-invitation_mark" aria-hidden="true">${MARK_SVG}</div>
        <ul>
          <li>Drag-and-drop sections &amp; floating stickers</li>
          <li>Resize handles, smart snap guides &amp; undo</li>
          <li>Phone-first dock, share link &amp; HTML export</li>
        </ul>
      </div>
    </section>
    <dialog id="builder-dialog" class="builder-dialog" aria-label="Mini Figma website builder">
      <div class="builder-dialog_scrim" data-builder-scrim aria-hidden="true"></div>
      <div class="builder-dialog_panel" data-builder-panel-shell>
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
  const events = new AbortController();
  const motionOff = () => isReducedMotion();
  let controller;
  let loadingBuilder = false;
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

  async function open() {
    if (dialog.open) return;
    dialog.showModal();
    lockScroll();
    launch.setAttribute('aria-expanded', 'true');
    if (!controller && !loadingBuilder) {
      loadingBuilder = true;
      try {
        const { Configurator, renderConfigurator } = await import('../configurator.js');
        if (!dialog.open) return;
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
      } finally {
        loadingBuilder = false;
      }
    }
    dialog.querySelector('[data-close-builder]')?.focus({ preventScroll: true });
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
  dialog.addEventListener('click', (event) => {
    if (event.target.closest('[data-close-builder]')) close();
  }, { signal });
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
