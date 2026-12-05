import { DEFAULT_CONFIG, DEFAULT_HEADLINES, PALETTES, FONTS } from './config.js';

export const TEMPLATES = {
  store: {
    label: 'Shop landing page', briefType: 'Online store', name: 'Kiln & Co.', photo: 'images/kiln-1.webp',
    description: 'Small-batch ceramics made for daily rituals, from the first coffee to the last shared meal.',
    buttonLabel: 'Explore the collection', sectionTitle: 'Featured products',
    items: 'Morning mug | A hand-thrown mug with a soft matte glaze.\nEveryday bowl | A generous shape for meals and moments.\nPour-over set | Made for slow mornings and good coffee.',
    about: 'We make each piece in small runs. Subtle variations in glaze and shape are part of the work.',
  },
  website: {
    label: 'Business website', briefType: 'Website', name: 'Fieldwork Studio', photo: 'images/scenes/process-studio.webp',
    headline: 'Thoughtful work for the way you live.',
    description: 'An independent studio helping people turn good ideas into welcoming places.',
    buttonLabel: 'Explore our services', sectionTitle: 'Services',
    items: 'Consultation | A focused session to define what you need.\nDesign | A clear plan with practical options.\nDelivery | Hands-on support through the last detail.',
    about: 'We work directly with every client, from the first conversation to the finished project.',
  },
  portfolio: {
    label: 'Portfolio', briefType: 'Portfolio', name: 'Northline Studio', photo: 'images/scenes/cat-portfolio.webp',
    description: 'Selected work by an independent designer working across identity, digital and print.',
    buttonLabel: 'See selected work', sectionTitle: 'Selected work',
    items: 'Brand identity | A visual system for a growing independent business.\nEditorial design | A print and digital project rooted in storytelling.\nDigital experience | A portfolio built around the work.',
    about: 'I work with small teams and founders who care about the details.',
  },
  app: {
    label: 'App landing page', briefType: 'App', name: 'Daymark', photo: 'images/scenes/cat-app.webp',
    description: 'Make a plan, keep track of what matters, and end the day knowing what you got done.',
    buttonLabel: 'Explore features', sectionTitle: 'Features',
    items: 'Plan your day | Put the most important tasks first.\nKeep notes | Capture ideas beside the work.\nReview progress | See what you finished and what needs attention.',
    about: 'Daymark is built around a simple idea. Your tools should make work easier to see.',
  },
};

export const TEXT_LIMITS = { name: 60, headline: 130, description: 380, buttonLabel: 45, buttonUrl: 350, items: 600, about: 510, imageAlt: 110 };
export const TEMPLATE_FIELDS = ['name', 'headline', 'description', 'buttonLabel', 'items', 'about'];
const LAYOUTS = ['split', 'centered', 'editorial'];
const MOTIONS = ['calm', 'lively', 'max'];
const PHOTO_DATA = /^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/i;

export function templateValue(type, field) {
  return TEMPLATES[type][field] ?? (field === 'headline' ? DEFAULT_HEADLINES[type] : '');
}

export function normalizeDraft(raw = {}) {
  if (!raw || typeof raw !== 'object') raw = {};
  const type = Object.hasOwn(TEMPLATES, raw.type) ? raw.type : DEFAULT_CONFIG.type;
  const state = {
    type,
    palette: Object.hasOwn(PALETTES, raw.palette) ? raw.palette : DEFAULT_CONFIG.palette,
    font: Object.hasOwn(FONTS, raw.font) ? raw.font : DEFAULT_CONFIG.font,
    layout: LAYOUTS.includes(raw.layout) ? raw.layout : DEFAULT_CONFIG.layout,
    motion: MOTIONS.includes(raw.motion) ? raw.motion : DEFAULT_CONFIG.motion,
    radius: Number.isFinite(raw.radius) ? Math.min(32, Math.max(0, raw.radius)) : DEFAULT_CONFIG.radius,
    showItems: raw.showItems !== false,
    showAbout: raw.showAbout !== false,
    samplePhoto: raw.samplePhoto !== false,
    imageData: typeof raw.imageData === 'string' && raw.imageData.length < 1500000 && PHOTO_DATA.test(raw.imageData) ? raw.imageData : '',
  };
  for (const [name, limit] of Object.entries(TEXT_LIMITS)) {
    state[name] = typeof raw[name] === 'string' ? raw[name].slice(0, limit) : templateValue(type, name);
  }
  return state;
}

export function encodeDraft(state) {
  const { imageData, ...shareable } = state;
  return 'v2.' + encodeURIComponent(JSON.stringify(shareable));
}

export function decodeDraft(hash) {
  const match = hash.match(/^#cfg=([^&]+)/);
  if (!match) return null;
  const value = match[1];
  try {
    if (value.startsWith('v2.')) {
      const state = JSON.parse(decodeURIComponent(value.slice(3)));
      if (!state || typeof state !== 'object' || Array.isArray(state)) return null;
      return normalizeDraft({ ...state, imageData: '' });
    }
    const compact = value.match(/^(\w+)\.(\w+)\.(\w+)\.(\w+)\.(\d+)\.(\w+)~([^~]*)~?(.*)$/);
    if (compact) {
      const [, type, palette, font, layout, radius, motion, name, headline] = compact;
      return normalizeDraft({ type, palette, font, layout, radius: Number(radius), motion, name: decodeURIComponent(name), headline: decodeURIComponent(headline) });
    }
    const bytes = Uint8Array.from(atob(value), (character) => character.charCodeAt(0));
    const legacy = JSON.parse(new TextDecoder().decode(bytes));
    return normalizeDraft({ ...legacy, imageData: '' });
  } catch {
    return null;
  }
}

export function readItems(value) {
  return value.split('\n').map((row) => {
    const [title, ...rest] = row.split('|');
    return { title: title.trim(), description: rest.join('|').trim() };
  }).filter((item) => item.title).slice(0, 6);
}

export function actionUrl(value) {
  const text = value.trim();
  if (/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(text)) return 'mailto:' + text;
  if (/^mailto:[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(text)) return text;
  if (/^tel:\+?[\d(). -]{6,24}$/i.test(text)) return text;
  try {
    const url = new URL(text);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password ? url.href : '';
  } catch {
    return '';
  }
}

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

function starterStyles(state) {
  const { bg, ink, surface, accent } = PALETTES[state.palette];
  const { display, body, weight, tracking } = FONTS[state.font];
  return `
:root {
  color-scheme: ${"noir" === state.palette || "night" === state.palette ? "dark" : "light"};
  --bg:${bg}; --ink:${ink}; --surface:${surface}; --accent:${accent};
  --display:${display}; --body:${body}; --radius:${state.radius}px;
}
*, *::before, *::after { box-sizing:border-box; }
html { scroll-behavior:smooth; }
body { margin:0; background:var(--bg); color:var(--ink); font:400 1rem/1.55 var(--body); }
a { color:inherit; }
:focus-visible { outline:2px solid var(--accent); outline-offset:4px; }
h1,h2,h3,p,figure { margin:0; overflow-wrap:anywhere; }
h1,h2,h3 { font-family:var(--display); font-weight:${weight}; letter-spacing:${tracking}em; line-height:1.04; }
h1 { font-size:clamp(2.45rem,6.25vw,6.8rem); max-width:16ch; }
h2 { font-size:clamp(1.7rem,4vw,3.25rem); }
h3 { font-size:clamp(1.15rem,2vw,1.5rem); }
.shell { width:min(100% - clamp(2.5rem,9vw,10rem), 76rem); margin-inline:auto; }
.mast { min-height:4.8rem; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:.6rem 1.3rem; padding-block:.8rem; border-bottom:1px solid color-mix(in srgb,var(--ink) 24%,transparent); }
.mast a { text-decoration:none; }
.mast nav { display:flex; flex-wrap:wrap; column-gap:1.1rem; font-size:.9rem; }
.mast nav a { padding-block:.45rem; }
.brand { font-weight:700; font-size:1.12rem; }
.hero { padding-block:clamp(2.5rem,8vw,8rem); display:grid; align-items:center; gap:clamp(1.8rem,5vw,4rem); }
.hero-copy { display:grid; justify-items:start; gap:1.1rem; }
.hero-copy p, .about p { max-width:58ch; white-space:pre-line; }
.split .has-cover { grid-template-columns:minmax(0,1fr) minmax(0,.85fr); }
.centered .hero-copy { justify-items:center; text-align:center; }
.centered .cover { width:min(100%,48rem); justify-self:center; aspect-ratio:2; }
.editorial .cover { aspect-ratio:2.3; }
.cover { overflow:hidden; aspect-ratio:4/3; border-radius:var(--radius); background:var(--surface); }
.cover img { display:block; width:100%; height:100%; object-fit:cover; }
.action { display:inline-flex; align-items:center; min-height:44px; padding:.55rem 1.2rem; border-radius:var(--radius); color:var(--bg); background:var(--accent); font-weight:700; text-decoration:none; }
.band { padding-block:clamp(2.2rem,6.5vw,5.4rem); border-top:1px solid color-mix(in srgb,var(--ink) 24%,transparent); display:grid; gap:1.3rem; }
.items { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr)); gap:1rem; margin:0; padding:0; list-style:none; }
.items li { background:var(--surface); border-radius:var(--radius); padding:1.3rem; display:grid; align-content:start; gap:.65rem; }
.contact { justify-items:start; }
.foot { margin-top:2rem; padding-block:1.3rem; border-top:1px solid color-mix(in srgb,var(--ink) 24%,transparent); font-size:.9rem; }
@media (max-width:560px) {
  .split .has-cover { grid-template-columns:minmax(0,1fr); }
  .centered .cover, .editorial .cover { aspect-ratio:4/3; }
}
@media (prefers-reduced-motion:no-preference) {
  .motion-lively .hero-copy, .motion-max .hero-copy { animation:arrive .45s ease-out both; }
  .motion-max .cover { animation:arrive .7s .08s ease-out both; }
  @keyframes arrive { from { opacity:0; transform:translateY(12px); } }
}
@media (prefers-reduced-motion:reduce) { html { scroll-behavior:auto; } }
`;
}

export function renderStarterSite(state, { imageSrc = '', preview = false } = {}) {
  const template = TEMPLATES[state.type];
  const name = escapeHtml(state.name.trim() || template.name);
  const headline = escapeHtml(state.headline.trim() || templateValue(state.type, 'headline'));
  const description = escapeHtml(state.description.trim());
  const items = state.showItems ? readItems(state.items) : [];
  const about = state.showAbout ? escapeHtml(state.about.trim()) : '';
  const destination = actionUrl(state.buttonUrl);
  const anchor = items.length ? '#highlights' : about ? '#about' : '';
  const href = preview ? (destination ? '#contact' : anchor) : destination || anchor;
  const buttonLabel = escapeHtml(state.buttonLabel.trim() || (destination ? 'Get in touch' : 'Learn more'));
  const photo = imageSrc ? '<figure class="cover"><img src="' + escapeHtml(imageSrc) + '" alt="' + escapeHtml(state.imageAlt) + '" width="1200" height="900"></figure>' : '';
  const nav = [
    items.length ? '<a href="#highlights">' + template.sectionTitle + '</a>' : '',
    about ? '<a href="#about">About</a>' : '',
    destination ? '<a href="#contact">Contact</a>' : '',
  ].join('');
  return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<meta name="description" content="' + description + '">\n' +
    '<meta name="theme-color" content="' + PALETTES[state.palette].bg + '">\n' +
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data: http: https:">\n' +
    '<title>' + name + '</title><style>' + starterStyles(state) + '</style></head>\n' +
    '<body class="' + state.layout + ' motion-' + (preview ? 'calm' : state.motion) + '">\n' +
    '<header class="shell mast"><a class="brand" href="#top">' + name + '</a>' + (nav ? '<nav aria-label="Main">' + nav + '</nav>' : '') + '</header>\n' +
    '<main id="top" class="shell"><section class="hero' + (photo ? ' has-cover' : '') + '"><div class="hero-copy"><h1>' + headline + '</h1>' +
    (description ? '<p>' + description + '</p>' : '') +
    (href ? '<a class="action" href="' + escapeHtml(href) + '">' + buttonLabel + '</a>' : '') + '</div>' + photo + '</section>\n' +
    (items.length ? '<section class="band" id="highlights"><h2>' + template.sectionTitle + '</h2><ul class="items">' +
      items.map(({ title, description }) => '<li><h3>' + escapeHtml(title) + '</h3>' +
        (description ? '<p>' + escapeHtml(description) + '</p>' : '') + '</li>').join('') + '</ul></section>\n' : '') +
    (about ? '<section class="band about" id="about"><h2>About</h2><p>' + about + '</p></section>\n' : '') +
    (destination ? '<section class="band contact" id="contact"><h2>Get in touch</h2>' +
      (preview ? '<span class="action">' + buttonLabel + '</span>' : '<a class="action" href="' + escapeHtml(destination) + '">' + buttonLabel + '</a>') +
      '</section>\n' : '') + '</main>\n' +
    '<footer class="shell foot">' + name + '</footer></body></html>';
}
