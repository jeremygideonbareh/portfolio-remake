/* Motion is on by default, even when the OS asks for reduced motion. The footer toggle turns it off. */
let stored = null;
try {
  stored = localStorage.getItem('motion');
} catch {}

export const isReducedMotion = () => stored === 'off';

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
}
