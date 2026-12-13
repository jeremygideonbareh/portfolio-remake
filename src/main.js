/* ---------------------------------------------------------------------------
 * Application Entry: Self-Hosted Fonts, Styles, Lenis, Preloader, HUD, Router
 * --------------------------------------------------------------------------- */
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/anton/latin-400.css';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/jetbrains-mono';

import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/pages.css';

import './styles/cover.css';
import './styles/edition.css';
import './styles/orbit.css';
import './styles/experience.css';
import './styles/wheel-stage.css';
import './styles/vinyl-crate.css';
import './styles/earth.css';
import './styles/mini-figma.css';
import './styles/mini-figma-board.css';

import { mountMusic } from './components/audio.js';
import { ScrollTrigger, initLenis } from './motion/core.js';
import { initMotionPreferences } from './motion/preferences.js';
import { mountHudShell, initMobileMenu, refreshHudForPage, initThemeChange } from './components/hud.js';
import { initBookCallModal } from './components/modal.js';
import { initAllHovers } from './components/hovers.js';

import { shouldSkipLoader, runPreloader } from './components/loader.js';
import { createRouter, normalizeRoutePath } from './router.js';

initMotionPreferences();
initLenis();
mountHudShell();
mountMusic();
initMobileMenu();
initBookCallModal();

const hudEl = document.querySelector('[data-hud]');
if (hudEl) initAllHovers(hudEl);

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
