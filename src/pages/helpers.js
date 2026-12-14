/* Shared Data Helpers (derived dynamically from src/config.js) */
import {
  SITE,
  FAQS,
  PALETTES,
  FONTS,
  DEFAULT_HEADLINES,
  DEFAULT_CONFIG,
  CATEGORIES,
  PAGES_HOST,
  WORK,
} from '../config.js';

export {
  SITE,
  FAQS,
  PALETTES,
  FONTS,
  DEFAULT_HEADLINES,
  DEFAULT_CONFIG,
  CATEGORIES,
  PAGES_HOST,
  WORK,
};

export const BASE = import.meta.env.BASE_URL || '/';

export function assetUrl(rel) {
  return `${BASE}${String(rel || '').replace(/^\.?\//, '')}`;
}

export function routeHref(rel) {
  const clean = String(rel || '').replace(/^\.?\//, '');
  return clean ? `${BASE}${clean}` : BASE;
}

const alternateViews = new Set(['the-ark-music-shillong','ri-and-last','robert-junior-patisserie']);
export function shotUrl(w, suffix = '') {
  if (!suffix && alternateViews.has(w.shot)) return assetUrl('images/edition/'+w.shot+'.webp');
  return `${BASE}images/work/${w.shot}${suffix}.webp`;
}

export function stripUrl(w, device = 'laptop') {
  const suffix = device === 'desktop' ? '-d' : device === 'phone' ? '-m' : '';
  return `${BASE}images/work/strips/${w.shot}${suffix}.webp`;
}

export function catTuple(catId) {
  return CATEGORIES.find(([k]) => k === catId) || [catId, catId, ''];
}

export function catLabel(catId) {
  return catTuple(catId)[1];
}

export function catDesc(catId) {
  return catTuple(catId)[2];
}

export function statusOf(w) {
  return w?.concept ? 'Concept study' : 'Live build';
}

export function countByCategory() {
  const counts = {};
  for (const [id] of CATEGORIES) counts[id] = 0;
  for (const w of WORK) {
    counts[w.cat] = (counts[w.cat] || 0) + 1;
  }
  return counts;
}

const imgCache = new Map();

export function loadImage(url) {
  if (!imgCache.has(url)) {
    imgCache.set(
      url,
      new Promise((resolve, reject) => {
        const im = new Image();
        im.decoding = 'async';
        im.onload = () => resolve(im);
        im.onerror = () => {
          imgCache.delete(url);
          reject(new Error(`Failed to load ${url}`));
        };
        im.src = url;
      })
    );
  }
  return imgCache.get(url);
}

export function loadStrip(w, device = 'laptop') {
  return loadImage(stripUrl(w, device))
    .catch(() => loadImage(stripUrl(w, 'laptop')))
    .catch(() => loadImage(shotUrl(w)));
}
