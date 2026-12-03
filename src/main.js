/* ---------------------------------------------------------------------------
 * Application Entry: Self-Hosted Fonts, Styles, Lenis, Preloader, HUD, Router
 * --------------------------------------------------------------------------- */
import '@fontsource/instrument-serif/400.css';
import '@fontsource/great-vibes/400.css';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/jetbrains-mono';

import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/pages.css';

import { ScrollTrigger, initLenis } from './motion/core.js';
import { initMotionPreferences } from './motion/preferences.js';
import { mountHudShell, initMobileMenu, initLogoRotation, refreshHudForPage } from './components/hud.js';
import { initBookCallModal } from './components/modal.js';
import { initAllHovers } from './components/hovers.js';
import { shouldSkipLoader, runPreloader } from './components/loader.js';
import { createRouter, normalizeRoutePath } from './router.js';

initMotionPreferences();
initLenis();
mountHudShell();
initMobileMenu();
initBookCallModal();

const hudEl = document.querySelector('[data-hud]');
if (hudEl) initAllHovers(hudEl);
initLogoRotation();

const mainEl = document.getElementById('main');
const router = createRouter(mainEl);
const routePath = normalizeRoutePath(location.pathname);

runPreloader({
  skip: shouldSkipLoader(routePath),
  onReadyToMountHero: () => router.mountInitial(),
  onRevealRestOfHero: () => {
    refreshHudForPage(document);
    ScrollTrigger.refresh();
  },
});
