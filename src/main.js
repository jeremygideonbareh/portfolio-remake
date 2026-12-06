/* ---------------------------------------------------------------------------
 * Application Entry: Self-Hosted Fonts, Styles, Lenis, Preloader, HUD, Router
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
import './styles/story.css';

import { ScrollTrigger, initLenis } from './motion/core.js';
import { initMotionPreferences } from './motion/preferences.js';
import { mountHudShell, initMobileMenu, initLogoRotation, refreshHudForPage, initThemeChange } from './components/hud.js';
import { initBookCallModal } from './components/modal.js';
import { initAllHovers } from './components/hovers.js';
import { initPetals } from './components/petals.js';
import { shouldSkipLoader, runPreloader } from './components/loader.js';
import { createRouter, normalizeRoutePath } from './router.js';

initMotionPreferences();
initLenis();
mountHudShell();
initMobileMenu();
initBookCallModal();
initPetals();

const hudEl = document.querySelector('[data-hud]');
if (hudEl) initAllHovers(hudEl);
initLogoRotation();

const mainEl = document.getElementById('main');
const router = createRouter(mainEl);
const routePath = normalizeRoutePath(location.pathname);

runPreloader({
  skip: shouldSkipLoader(routePath),
  onReadyToMountHero: () => { router.mountInitial(); initThemeChange(document); },
  onRevealRestOfHero: () => {
    refreshHudForPage(document);
    ScrollTrigger.refresh();
  },
});
