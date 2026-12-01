/* Motion Master — landing page entry point.
   Stack: Vite + TypeScript (vanilla), no framework. GSAP and its ScrollTrigger
   plugin drive the scroll scenes and the section entrances; both are bundled
   from npm and served from this origin, so the page makes no external
   requests. Fonts are self-hosted through @fontsource. */

import '@fontsource/ibm-plex-sans/latin-400.css';
import '@fontsource/ibm-plex-sans/latin-500.css';
import '@fontsource/ibm-plex-sans/latin-600.css';
import '@fontsource/ibm-plex-sans/latin-700.css';
import '@fontsource/ibm-plex-mono/latin-400.css';
import '@fontsource/ibm-plex-mono/latin-500.css';

import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/sections.css';
import './styles/responsive.css';
import './styles/film.css';
import './styles/loop.css';
import './styles/collection.css';

import { initClips } from './modules/clips';
import { initFilm, initHeroFilms, initFilmSound } from './modules/film';
import { initTree } from './modules/tree';
import { initMenu, initMobileBar } from './modules/nav';
import { initRail } from './modules/rail';
import { initMotion } from './modules/motion';
import { initPricing } from './modules/pricing';
import { initLibrary } from './modules/library';
import { initSound } from './modules/sound';
import { initConsole } from './modules/chat';
import { initLoop } from './modules/loop';
import { initPromptEnhancer } from './modules/prompt-enhancer';
import { initLocale } from './modules/locale';
import { initProjectEditor } from './modules/project-editor';
import { initShowcase } from './modules/showcase';
import { initProductShell } from './modules/product-shell';
import './styles/simplified.css';
import './styles/project-editor.css';
import './styles/product-v2.css';

function boot(): void {
  initRail();
  initMotion();
    initFilm();
  initHeroFilms();
  initFilmSound();
  initClips();
  initTree();
  initMenu();
  initPricing();
  initLibrary();
  initSound();
  initConsole();
  initLoop();
  initPromptEnhancer();
  initProjectEditor();
  initShowcase();
  initProductShell();
  initMobileBar();
  initLocale();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
