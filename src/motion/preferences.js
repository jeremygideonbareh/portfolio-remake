/* Motion On/Off Preference & OS Reduced-Motion Handling */
const osReduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let stored = null;
try {
  stored = localStorage.getItem('motion');
} catch {}

export const isReducedMotion = () => stored === 'off' || (stored !== 'on' && osReduced);

export function setMotionPreference(on) {
  try {
    localStorage.setItem('motion', on ? 'on' : 'off');
  } catch {}
  location.reload();
}

export function initMotionPreferences() {
  const reduced = isReducedMotion();
  document.documentElement.classList.toggle('reduced', reduced);

  document.querySelectorAll('[data-motion-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(!reduced));
    const st = btn.querySelector('[data-motion-state]');
    if (st) st.textContent = reduced ? 'Off' : 'On';
    if (!btn.dataset.bound) {
      btn.dataset.bound = '1';
      btn.addEventListener('click', () => setMotionPreference(reduced));
    }
  });

  if (reduced && osReduced && stored !== 'off') {
    const banner = document.querySelector('.motion-banner');
    if (banner) {
      banner.hidden = false;
      banner.querySelector('[data-motion-on]')?.addEventListener('click', () => setMotionPreference(true));
      banner.querySelector('[data-motion-dismiss]')?.addEventListener('click', () => {
        banner.hidden = true;
        try { localStorage.setItem('motion', 'off'); } catch {}
      });
    }
  }
}
