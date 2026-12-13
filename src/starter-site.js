import { DEFAULT_CONFIG, DEFAULT_HEADLINES, PALETTES, FONTS } from './config.js';

export const TEMPLATES = {
  store: {
    label: 'Shop landing page', briefType: 'Online store', name: 'Kiln & Co.', photo: 'images/kiln-1.webp',
    eyebrow: 'Small-batch ceramics · Shillong',
    description: 'Small-batch ceramics made for daily rituals, from the first coffee to the last shared meal.',
    buttonLabel: 'Explore the collection', sectionTitle: 'Featured products',
    items: 'Morning mug | A hand-thrown mug with a soft matte glaze.\nEveryday bowl | A generous shape for meals and moments.\nPour-over set | Made for slow mornings and good coffee.',
    about: 'We make each piece in small runs. Subtle variations in glaze and shape are part of the work.',
  },
  website: {
    label: 'Business website', briefType: 'Website', name: 'Fieldwork Studio', photo: 'images/scenes/process-studio.webp',
    eyebrow: 'Independent design & build',
    headline: 'Thoughtful work for the way you live.',
    description: 'An independent studio helping people turn good ideas into welcoming places.',
    buttonLabel: 'Explore our services', sectionTitle: 'Services',
    items: 'Consultation | A focused session to define what you need.\nDesign | A clear plan with practical options.\nDelivery | Hands-on support through the last detail.',
    about: 'We work directly with every client, from the first conversation to the finished project.',
  },
  portfolio: {
    label: 'Portfolio', briefType: 'Portfolio', name: 'Northline Studio', photo: 'images/scenes/cat-portfolio.webp',
    eyebrow: 'Selected archive · 2026',
    description: 'Selected work by an independent designer working across identity, digital and print.',
    buttonLabel: 'See selected work', sectionTitle: 'Selected work',
    items: 'Brand identity | A visual system for a growing independent business.\nEditorial design | A print and digital project rooted in storytelling.\nDigital experience | A portfolio built around the work.',
    about: 'I work with small teams and founders who care about the details.',
  },
  app: {
    label: 'App landing page', briefType: 'App', name: 'Daymark', photo: 'images/scenes/cat-app.webp',
    eyebrow: 'iOS · Android · Web',
    description: 'Make a plan, keep track of what matters, and end the day knowing what you got done.',
    buttonLabel: 'Explore features', sectionTitle: 'Features',
    items: 'Plan your day | Put the most important tasks first.\nKeep notes | Capture ideas beside the work.\nReview progress | See what you finished and what needs attention.',
    about: 'Daymark is built around a simple idea. Your tools should make work easier to see.',
  },
};

export const BLOCK_CATALOG = [
  { type: 'hero', label: 'Hero', category: 'section', desc: 'Headline, intro, CTA & cover photo' },
  { type: 'features', label: 'Feature Grid', category: 'section', desc: 'Responsive 3-column highlight cards' },
  { type: 'bento', label: 'Bento Grid', category: 'section', desc: 'Asymmetric spotlight showcase' },
  { type: 'stats', label: 'Stats Strip', category: 'section', desc: 'Bold proof metrics row' },
  { type: 'gallery', label: 'Photo Strip', category: 'section', desc: 'Visual gallery showcase' },
  { type: 'testimonials', label: 'Quotes', category: 'section', desc: 'Client testimonials & proof' },
  { type: 'pricing', label: 'Pricing', category: 'section', desc: 'Packages & tiers comparison' },
  { type: 'faq', label: 'FAQ', category: 'section', desc: 'Expandable questions accordion' },
  { type: 'about', label: 'About', category: 'section', desc: 'Story & mission editorial band' },
  { type: 'cta', label: 'CTA Banner', category: 'section', desc: 'High-contrast conversion block' },
  { type: 'footer', label: 'Footer', category: 'section', desc: 'Minimal closing bar' },
];

export const FLOAT_CATALOG = [
  { kind: 'badge', label: 'Badge', desc: 'Draggable tag sticker' },
  { kind: 'button', label: 'Button', desc: 'Floating action button' },
  { kind: 'note', label: 'Note', desc: 'Floating callout card' },
  { kind: 'shape', label: 'Shape', desc: 'Graphic accent orb' },
  { kind: 'image', label: 'Image', desc: 'Floating photo card' },
];

export const TEXT_LIMITS = { name: 60, headline: 130, description: 380, buttonLabel: 45, buttonUrl: 350, items: 600, about: 510, imageAlt: 110 };
export const TEMPLATE_FIELDS = ['name', 'headline', 'description', 'buttonLabel', 'items', 'about'];
const LAYOUTS = ['split', 'centered', 'editorial'];
const MOTIONS = ['calm', 'lively', 'max'];
const PHOTO_DATA = /^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/i;
const VALID_BLOCK_TYPES = new Set(BLOCK_CATALOG.map((b) => b.type));
const VALID_FLOAT_KINDS = new Set(FLOAT_CATALOG.map((f) => f.kind));

let uidCounter = 1;
export function nextId(prefix = 'b') {
  return `${prefix}_${(Date.now() % 100000).toString(36)}_${(uidCounter++).toString(36)}`;
}

export function templateValue(type, field) {
  return TEMPLATES[type][field] ?? (field === 'headline' ? DEFAULT_HEADLINES[type] : '');
}

export function createBlock(type, templateType = 'store') {
  const tpl = TEMPLATES[templateType] || TEMPLATES.store;
  const id = nextId('blk');
  switch (type) {
    case 'hero':
      return {
        id, type: 'hero', hidden: false,
        eyebrow: tpl.eyebrow || 'Crafted for the web',
        headline: templateValue(templateType, 'headline'),
        description: tpl.description,
        buttonLabel: tpl.buttonLabel,
        buttonUrl: '',
        showCover: true,
        layout: 'split',
      };
    case 'features':
      return {
        id, type: 'features', hidden: false,
        heading: tpl.sectionTitle || 'Highlights',
        items: tpl.items,
      };
    case 'bento':
      return {
        id, type: 'bento', hidden: false,
        heading: 'Built to stand out',
        items: 'Signature craft | Custom layouts tailored to how your visitors actually browse.\nFast on mobile | Crisp typography, instant loads and thumb-first interactions.\nEasy updates | Edit copy, swap photos and launch without touching code.',
      };
    case 'stats':
      return {
        id, type: 'stats', hidden: false,
        items: '48h | First live prototype\n99% | Mobile speed score\n24/7 | Always-on enquiry capture',
      };
    case 'gallery':
      return {
        id, type: 'gallery', hidden: false,
        heading: 'Visual reel',
        caption: 'Curated snapshots from the collection — drop in your own cover photo anytime.',
        columns: 2,
      };
    case 'testimonials':
      return {
        id, type: 'testimonials', hidden: false,
        heading: 'Kind words',
        items: '“Our enquiries doubled in the first week — visitors finally understood what we make.” | Maya R., Founder\n“Clean, effortless on phones, and launched faster than we thought possible.” | Daniel K., Studio Lead',
      };
    case 'pricing':
      return {
        id, type: 'pricing', hidden: false,
        heading: 'Simple packages',
        items: 'Starter | ₹18,000 | One-page launch site, mobile polish & WhatsApp CTA\nSignature | ₹38,000 | Multi-section motion site, CMS & custom visuals\nCommerce | ₹62,000 | Full store with catalogue, UPI & order flows',
      };
    case 'faq':
      return {
        id, type: 'faq', hidden: false,
        heading: 'Common questions',
        items: 'How fast can we launch? | Most one-page sites go live within one to two weeks.\nCan I edit text and photos later? | Yes — every block is structured cleanly for quick updates.\nWill it feel great on phones? | Every section is designed mobile-first from day one.',
      };
    case 'about':
      return {
        id, type: 'about', hidden: false,
        heading: 'About',
        body: tpl.about,
      };
    case 'cta':
      return {
        id, type: 'cta', hidden: false,
        heading: 'Ready to bring this to life?',
        body: 'Send this draft straight to Jeremy with your layout, blocks and palette attached.',
        buttonLabel: 'Start a project',
        buttonUrl: '',
      };
    case 'footer':
      return {
        id, type: 'footer', hidden: false,
        note: 'Crafted in Shillong · All rights reserved.',
      };
    default:
      return createBlock('about', templateType);
  }
}

export function createFloat(kind, index = 0) {
  const id = nextId('flt');
  const offset = (index % 4) * 5;
  switch (kind) {
    case 'badge':
      return { id, kind, text: 'NEW · 2026', subtext: '', x: 64 + offset, y: 84 + offset * 6, w: 22, h: 36, tone: 'accent', hidden: false, locked: false };
    case 'note':
      return { id, kind, text: 'Pin a note', subtext: 'Drag or resize me anywhere', x: 54 + offset, y: 220 + offset * 6, w: 30, h: 96, tone: 'paper', hidden: false, locked: false };
    case 'button':
      return { id, kind, text: 'Book a call ↗', subtext: '', x: 60 + offset, y: 150 + offset * 6, w: 24, h: 46, tone: 'ink', hidden: false, locked: false };
    case 'shape':
      return { id, kind, text: '', subtext: '', x: 74 + offset, y: 110 + offset * 6, w: 16, h: 120, tone: 'accent', hidden: false, locked: false };
    case 'image':
      return { id, kind, text: 'Photo card', subtext: '', x: 58 + offset, y: 270 + offset * 6, w: 28, h: 160, tone: 'surface', hidden: false, locked: false };
    default:
      return createFloat('badge', index);
  }
}

export function defaultBlocksForTemplate(type = 'store') {
  const hero = createBlock('hero', type);
  const features = createBlock('features', type);
  const stats = createBlock('stats', type);
  const about = createBlock('about', type);
  const cta = createBlock('cta', type);
  const footer = createBlock('footer', type);
  return [hero, features, stats, about, cta, footer];
}

function normalizeBlock(raw, fallbackType) {
  if (!raw || typeof raw !== 'object' || !VALID_BLOCK_TYPES.has(raw.type)) return null;
  const base = createBlock(raw.type, fallbackType);
  const clean = { ...base, id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 32) : base.id, hidden: raw.hidden === true, locked: raw.locked === true };
  for (const key of Object.keys(base)) {
    if (key === 'id' || key === 'type' || key === 'hidden' || key === 'locked') continue;
    if (typeof base[key] === 'boolean') clean[key] = raw[key] !== undefined ? Boolean(raw[key]) : base[key];
    else if (typeof base[key] === 'number') clean[key] = Number.isFinite(raw[key]) ? raw[key] : base[key];
    else if (typeof raw[key] === 'string') clean[key] = raw[key].slice(0, 700);
  }
  return clean;
}

function normalizeFloat(raw) {
  if (!raw || typeof raw !== 'object' || !VALID_FLOAT_KINDS.has(raw.kind)) return null;
  const base = createFloat(raw.kind);
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id.slice(0, 32) : base.id,
    kind: raw.kind,
    text: typeof raw.text === 'string' ? raw.text.slice(0, 90) : base.text,
    subtext: typeof raw.subtext === 'string' ? raw.subtext.slice(0, 140) : base.subtext,
    x: Number.isFinite(raw.x) ? Math.min(92, Math.max(1, raw.x)) : base.x,
    y: Number.isFinite(raw.y) ? Math.min(3200, Math.max(8, raw.y)) : base.y,
    w: Number.isFinite(raw.w) ? Math.min(80, Math.max(10, raw.w)) : base.w,
    h: Number.isFinite(raw.h) ? Math.min(480, Math.max(32, raw.h)) : base.h,
    tone: ['accent', 'ink', 'paper', 'surface'].includes(raw.tone) ? raw.tone : base.tone,
    hidden: raw.hidden === true,
    locked: raw.locked === true,
  };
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
  if (Array.isArray(raw.blocks) && raw.blocks.length) {
    const blocks = raw.blocks.map((b) => normalizeBlock(b, type)).filter(Boolean).slice(0, 16);
    state.blocks = blocks.length ? blocks : defaultBlocksForTemplate(type);
  } else {
    // Hydrate legacy v2 draft into structured Mini-Figma blocks.
    const blocks = defaultBlocksForTemplate(type);
    const hero = blocks.find((b) => b.type === 'hero');
    const feat = blocks.find((b) => b.type === 'features');
    const about = blocks.find((b) => b.type === 'about');
    if (hero) {
      hero.headline = state.headline;
      hero.description = state.description;
      hero.buttonLabel = state.buttonLabel;
      hero.buttonUrl = state.buttonUrl;
      hero.layout = state.layout;
    }
    if (feat) {
      feat.items = state.items;
      feat.hidden = !state.showItems;
    }
    if (about) {
      about.body = state.about;
      about.hidden = !state.showAbout;
    }
    state.blocks = blocks;
  }
  state.floats = Array.isArray(raw.floats)
    ? raw.floats.map(normalizeFloat).filter(Boolean).slice(0, 12)
    : [];
  return state;
}

export function encodeDraft(state) {
  const { imageData, ...shareable } = state;
  return 'v3.' + encodeURIComponent(JSON.stringify(shareable));
}

export function decodeDraft(hash) {
  const match = hash.match(/^#cfg=([^&]+)/);
  if (!match) return null;
  const value = match[1];
  try {
    if (value.startsWith('v3.') || value.startsWith('v2.')) {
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
  return String(value || '').split('\n').map((row) => {
    const parts = row.split('|').map((p) => p.trim());
    return { title: parts[0] || '', description: parts[1] || '', extra: parts[2] || '' };
  }).filter((item) => item.title).slice(0, 6);
}

export function actionUrl(value) {
  const text = String(value || '').trim();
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

export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[character]));

function starterStyles(state) {
  const { bg, ink, surface, accent } = PALETTES[state.palette];
  const { display, body, weight, tracking } = FONTS[state.font];
  return `
:root {
  color-scheme: ${'noir' === state.palette || 'night' === state.palette ? 'dark' : 'light'};
  --bg:${bg}; --ink:${ink}; --surface:${surface}; --accent:${accent};
  --display:${display}; --body:${body}; --radius:${state.radius}px;
}
*, *::before, *::after { box-sizing:border-box; }
html { scroll-behavior:smooth; }
body { margin:0; background:var(--bg); color:var(--ink); font:400 1rem/1.55 var(--body); position:relative; }
a { color:inherit; }
h1,h2,h3,p,figure { margin:0; overflow-wrap:anywhere; }
h1,h2,h3 { font-family:var(--display); font-weight:${weight}; letter-spacing:${tracking}em; line-height:1.04; }
h1 { font-size:clamp(2.2rem,5.4vw,5.4rem); max-width:16ch; }
h2 { font-size:clamp(1.6rem,3.4vw,2.8rem); }
h3 { font-size:clamp(1.1rem,1.8vw,1.35rem); }
.shell { width:min(100% - clamp(2rem,8vw,8rem), 72rem); margin-inline:auto; position:relative; }
.mast { min-height:4.5rem; display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:.6rem 1.2rem; padding-block:.8rem; border-bottom:1px solid color-mix(in srgb,var(--ink) 20%,transparent); }
.mast a { text-decoration:none; }
.mast nav { display:flex; flex-wrap:wrap; gap:.5rem 1.1rem; font-size:.9rem; opacity:.85; }
.brand { font-weight:700; font-size:1.1rem; }
.eyebrow { font-size:.78rem; text-transform:uppercase; letter-spacing:.12em; opacity:.68; font-weight:700; }
.hero { padding-block:clamp(2.4rem,7vw,6.4rem); display:grid; align-items:center; gap:clamp(1.6rem,4vw,3.4rem); }
.hero-copy { display:grid; justify-items:start; gap:1rem; }
.hero-copy p, .about p { max-width:56ch; white-space:pre-line; opacity:.86; }
.hero.is-split.has-cover { grid-template-columns:minmax(0,1fr) minmax(0,.88fr); }
.hero.is-centered .hero-copy { justify-items:center; text-align:center; }
.hero.is-centered .cover { width:min(100%,44rem); justify-self:center; aspect-ratio:16/9; }
.hero.is-editorial .cover { aspect-ratio:21/9; }
.cover { overflow:hidden; aspect-ratio:4/3; border-radius:var(--radius); background:var(--surface); }
.cover img { display:block; width:100%; height:100%; object-fit:cover; }
.action { display:inline-flex; align-items:center; min-height:44px; padding:.6rem 1.3rem; border-radius:var(--radius); color:var(--bg); background:var(--accent); font-weight:700; text-decoration:none; }
.band { padding-block:clamp(2rem,5.5vw,4.5rem); border-top:1px solid color-mix(in srgb,var(--ink) 18%,transparent); display:grid; gap:1.3rem; }
.items { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr)); gap:1rem; margin:0; padding:0; list-style:none; }
.items li { background:var(--surface); border-radius:var(--radius); padding:1.3rem; display:grid; align-content:start; gap:.55rem; }
.bento { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:1rem; }
.bento article { background:var(--surface); border-radius:var(--radius); padding:1.5rem; display:grid; gap:.6rem; }
.bento article:first-child { grid-column:1 / -1; background:color-mix(in srgb,var(--accent) 13%,var(--surface)); }
.stats { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,10rem),1fr)); gap:1rem; }
.stats div { background:var(--surface); border-radius:var(--radius); padding:1.25rem; }
.stats strong { display:block; font-family:var(--display); font-size:clamp(1.8rem,4vw,3rem); color:var(--accent); line-height:1; margin-bottom:.35rem; }
.gallery-grid { display:grid; grid-template-columns:repeat(var(--cols,2),minmax(0,1fr)); gap:1rem; }
.gallery-grid figure { aspect-ratio:4/3; border-radius:var(--radius); overflow:hidden; background:var(--surface); }
.gallery-grid img { width:100%; height:100%; object-fit:cover; display:block; }
.quotes { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr)); gap:1rem; }
.quotes blockquote { margin:0; background:var(--surface); border-radius:var(--radius); padding:1.4rem; display:grid; gap:.8rem; }
.quotes cite { font-style:normal; font-size:.85rem; opacity:.72; font-weight:600; }
.pricing { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,14rem),1fr)); gap:1rem; }
.tier { background:var(--surface); border-radius:var(--radius); padding:1.4rem; display:grid; gap:.6rem; align-content:start; border:1px solid transparent; }
.tier.is-featured { border-color:var(--accent); }
.tier .price { font-family:var(--display); font-size:1.9rem; color:var(--accent); }
.faq details { border-top:1px solid color-mix(in srgb,var(--ink) 18%,transparent); padding-block:.9rem; }
.faq summary { font-weight:700; cursor:pointer; }
.faq p { margin-top:.55rem; opacity:.82; }
.cta-card { background:var(--ink); color:var(--bg); border-radius:var(--radius); padding:clamp(1.8rem,4vw,3rem); display:grid; justify-items:start; gap:1rem; }
.cta-card .action { background:var(--accent); color:var(--bg); }
.foot { padding-block:1.6rem; border-top:1px solid color-mix(in srgb,var(--ink) 18%,transparent); display:flex; justify-content:space-between; flex-wrap:wrap; gap:.6rem; font-size:.88rem; opacity:.75; }
.canvas-float { position:absolute; z-index:4; border-radius:var(--radius); pointer-events:auto; }
.canvas-float--badge { padding:.42rem .9rem; border-radius:999px; font-size:.76rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; }
.canvas-float--note { padding:.9rem 1rem; box-shadow:0 12px 30px rgb(0 0 0 / 16%); }
.canvas-float--button { padding:.65rem 1.2rem; border-radius:999px; font-weight:700; text-align:center; }
.canvas-float--stat { padding:.85rem 1rem; box-shadow:0 12px 26px rgb(0 0 0 / 14%); }
.canvas-float--shape { aspect-ratio:1; border-radius:50%; opacity:.28; pointer-events:none; }
.tone-accent { background:var(--accent); color:var(--bg); }
.tone-ink { background:var(--ink); color:var(--bg); }
.tone-paper { background:#fff7dc; color:#1c1914; }
.tone-surface { background:var(--surface); color:var(--ink); border:1px solid color-mix(in srgb,var(--ink) 16%,transparent); }
@media (max-width:560px) {
  .hero.is-split.has-cover, .bento, .gallery-grid { grid-template-columns:minmax(0,1fr); }
  .canvas-float { max-width:70%; }
}
@media (prefers-reduced-motion:no-preference) {
  .motion-lively .hero-copy, .motion-max .hero-copy { animation:arrive .45s ease-out both; }
  .motion-max .cover { animation:arrive .7s .08s ease-out both; }
  @keyframes arrive { from { opacity:0; transform:translateY(12px); } }
}
`;
}

export function renderBlockHtml(block, state, { imageSrc = '', preview = false } = {}) {
  const esc = escapeHtml;
  const siteName = esc(state.name.trim() || TEMPLATES[state.type].name);
  switch (block.type) {
    case 'hero': {
      const dest = actionUrl(block.buttonUrl || state.buttonUrl);
      const href = preview ? '#cta' : (dest || '#top');
      const photo = block.showCover && imageSrc
        ? `<figure class="cover"><img src="${esc(imageSrc)}" alt="${esc(state.imageAlt)}" width="1200" height="900"></figure>`
        : '';
      const lay = block.layout || state.layout || 'split';
      return `<section class="hero is-${esc(lay)}${photo ? ' has-cover' : ''}"><div class="hero-copy">${block.eyebrow ? `<span class="eyebrow">${esc(block.eyebrow)}</span>` : ''}<h1>${esc(block.headline)}</h1>${block.description ? `<p>${esc(block.description)}</p>` : ''}${block.buttonLabel ? `<a class="action" href="${esc(href)}">${esc(block.buttonLabel)}</a>` : ''}</div>${photo}</section>`;
    }
    case 'features': {
      const items = readItems(block.items);
      return `<section class="band" id="highlights"><h2>${esc(block.heading || 'Highlights')}</h2><ul class="items">${items.map((it) => `<li><h3>${esc(it.title)}</h3>${it.description ? `<p>${esc(it.description)}</p>` : ''}</li>`).join('')}</ul></section>`;
    }
    case 'bento': {
      const items = readItems(block.items);
      return `<section class="band"><h2>${esc(block.heading || 'Showcase')}</h2><div class="bento">${items.map((it) => `<article><h3>${esc(it.title)}</h3>${it.description ? `<p>${esc(it.description)}</p>` : ''}</article>`).join('')}</div></section>`;
    }
    case 'stats': {
      const items = readItems(block.items);
      return `<section class="band"><div class="stats">${items.map((it) => `<div><strong>${esc(it.title)}</strong><span>${esc(it.description)}</span></div>`).join('')}</div></section>`;
    }
    case 'gallery': {
      const cols = block.columns === 3 ? 3 : 2;
      const frames = Array.from({ length: cols }, (_, i) => imageSrc
        ? `<figure><img src="${esc(imageSrc)}" alt="${esc(state.imageAlt || `Gallery ${i + 1}`)}"></figure>`
        : `<figure></figure>`).join('');
      return `<section class="band"><h2>${esc(block.heading || 'Gallery')}</h2>${block.caption ? `<p>${esc(block.caption)}</p>` : ''}<div class="gallery-grid" style="--cols:${cols}">${frames}</div></section>`;
    }
    case 'testimonials': {
      const items = readItems(block.items);
      return `<section class="band"><h2>${esc(block.heading || 'Testimonials')}</h2><div class="quotes">${items.map((it) => `<blockquote><p>${esc(it.title)}</p>${it.description ? `<cite>— ${esc(it.description)}</cite>` : ''}</blockquote>`).join('')}</div></section>`;
    }
    case 'pricing': {
      const items = readItems(block.items);
      return `<section class="band"><h2>${esc(block.heading || 'Pricing')}</h2><div class="pricing">${items.map((it, idx) => `<div class="tier${idx === 1 ? ' is-featured' : ''}"><h3>${esc(it.title)}</h3><div class="price">${esc(it.description)}</div>${it.extra ? `<p>${esc(it.extra)}</p>` : ''}</div>`).join('')}</div></section>`;
    }
    case 'faq': {
      const items = readItems(block.items);
      return `<section class="band faq"><h2>${esc(block.heading || 'FAQ')}</h2>${items.map((it) => `<details><summary>${esc(it.title)}</summary><p>${esc(it.description)}</p></details>`).join('')}</section>`;
    }
    case 'about':
      return `<section class="band about" id="about"><h2>${esc(block.heading || 'About')}</h2><p>${esc(block.body)}</p></section>`;
    case 'cta': {
      const dest = actionUrl(block.buttonUrl || state.buttonUrl);
      const href = preview ? '#top' : (dest || '#top');
      return `<section class="band" id="cta"><div class="cta-card"><h2>${esc(block.heading || 'Start a project')}</h2>${block.body ? `<p>${esc(block.body)}</p>` : ''}${block.buttonLabel ? `<a class="action" href="${esc(href)}">${esc(block.buttonLabel)}</a>` : ''}</div></section>`;
    }
    case 'footer':
      return `<footer class="foot"><strong>${siteName}</strong><span>${esc(block.note || '')}</span></footer>`;
    default:
      return '';
  }
}

export function renderStarterSite(state, { imageSrc = '', preview = false } = {}) {
  const s = normalizeDraft(state);
  const template = TEMPLATES[s.type];
  const name = escapeHtml(s.name.trim() || template.name);
  const visibleBlocks = s.blocks.filter((b) => !b.hidden);
  const visibleFloats = s.floats.filter((f) => !f.hidden);
  const navLinks = visibleBlocks
    .filter((b) => ['features', 'about', 'cta', 'pricing', 'faq'].includes(b.type))
    .slice(0, 4)
    .map((b) => `<a href="#${b.type === 'features' ? 'highlights' : b.type}">${escapeHtml(b.heading || b.type)}</a>`)
    .join('');

  const floatsHtml = visibleFloats.map((f) => {
    let inner = '';
    if (f.kind === 'image') {
      inner = imageSrc ? `<img src="${escapeHtml(imageSrc)}" alt="${escapeHtml(f.text || 'Card photo')}" style="width:100%;height:100%;object-fit:cover;display:block;border-radius:inherit">` : `<div style="display:grid;place-items:center;height:100%;opacity:.6">${escapeHtml(f.text || 'Photo')}</div>`;
    } else if (f.kind !== 'shape') {
      inner = `<strong>${escapeHtml(f.text)}</strong>${f.subtext ? `<div style="font-size:.82em;opacity:.8;margin-top:.2rem">${escapeHtml(f.subtext)}</div>` : ''}`;
    }
    const hStyle = f.kind === 'image' || f.kind === 'shape' || f.kind === 'note' ? `;height:${f.h}px` : '';
    return `<div class="canvas-float canvas-float--${escapeHtml(f.kind)} tone-${escapeHtml(f.tone)}" style="left:${f.x}%;top:${f.y}px;width:${f.w}%${hStyle}">${inner}</div>`;
  }).join('\n');

  return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<meta name="theme-color" content="' + PALETTES[s.palette].bg + '">\n' +
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data: http: https:">\n' +
    '<title>' + name + '</title><style>' + starterStyles(s) + '</style></head>\n' +
    '<body class="' + s.layout + ' motion-' + (preview ? 'calm' : s.motion) + '">\n' +
    '<header class="shell mast"><a class="brand" href="#top">' + name + '</a>' + (navLinks ? '<nav aria-label="Main">' + navLinks + '</nav>' : '') + '</header>\n' +
    '<main id="top" class="shell">\n' +
    visibleBlocks.map((b) => renderBlockHtml(b, s, { imageSrc, preview })).join('\n') +
    '\n' + floatsHtml + '\n</main></body></html>';
}
