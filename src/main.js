/* ---------------------------------------------------------------------------
 * Application Entry: Self-Hosted Fonts, Styles, Navigation, Router
 * --------------------------------------------------------------------------- */
import '@fontsource/instrument-serif/400.css';
import '@fontsource/great-vibes/400.css';
import '@fontsource/cormorant/500.css';
import '@fontsource/cormorant/500-italic.css';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/jetbrains-mono';

import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/portfolio.css';

import { ScrollTrigger } from './motion/core.js';
import { initMotionPreferences } from './motion/preferences.js';
import { initBookCallModal } from './components/modal.js';
import { MARK_SVG } from './components/mark.js';
import { createRouter } from './router.js';

initMotionPreferences();
initBookCallModal();
document.querySelector('[data-logo-mark]').innerHTML = MARK_SVG;

const menu = document.querySelector('[data-portfolio-menu]');
document.addEventListener('click', event => {
  if (menu.open && (!menu.contains(event.target) || event.target.closest('a'))) menu.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.open) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});

const router = createRouter(document.getElementById('main'));
router.mountInitial();
ScrollTrigger.refresh();
