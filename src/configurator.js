import './styles/mini-figma-board.css';
import { FONTS, PALETTES, SITE } from './config.js';
import { triggerHaptic } from './components/audio.js';
import {
  actionUrl,
  BLOCK_CATALOG,
  createBlock,
  createFloat,
  decodeDraft,
  defaultBlocksForTemplate,
  encodeDraft,
  escapeHtml,
  FLOAT_CATALOG,
  nextId,
  normalizeDraft,
  renderBlockHtml,
  renderStarterSite,
  TEMPLATES,
} from './starter-site.js';

const DRAFT_KEY = 'jeremy-starter-site-v3';
const MAX_IMAGE_SIZE = 12 * 1024 * 1024;
const DEVICE_WIDTHS = { desktop: 1120, tablet: 768, phone: 390 };
const SECTION_KINDS = new Set(BLOCK_CATALOG.map((b) => b.type));
const FLOAT_KINDS = new Set(FLOAT_CATALOG.map((f) => f.kind));
const PALETTE_SECTIONS = BLOCK_CATALOG.filter((b) => b.type !== 'about');

const ICO = {
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
  redo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>',
  desktop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M12 17v4m-5 0h10"/></svg>',
  tablet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="2" width="16" height="20" rx="2"/><path d="M11 18h2"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/></svg>',
  sliders: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.5" fill="currentColor"/><circle cx="15" cy="17" r="2.5" fill="currentColor"/></svg>',
  palette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><circle cx="9" cy="10" r="1.2" fill="currentColor"/><circle cx="14" cy="9" r="1.2" fill="currentColor"/><circle cx="15.5" cy="13.5" r="1.2" fill="currentColor"/></svg>',
  export: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m0 0-4-4m4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>',
  share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7Z"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
  grip: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>',
  up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m18 15-6-6-6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="m6 9 6 6 6-6"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 3l18 18"/><path d="M10.6 10.6a2.5 2.5 0 0 0 2.8 2.8"/><path d="M6.7 6.7C4.2 8.2 2 12 2 12s3.5 6 10 6c1.9 0 3.5-.5 4.9-1.2"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  unlock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.6-1.6"/></svg>',
};

export function renderConfigurator() {
  return `
    <div class="mf-shell" data-config-studio>
      <header class="mf-topbar mf-ui">
        <span class="mf-brand">Mini <em>Figma</em></span>
        <select data-mf-template aria-label="Starter template">
          ${Object.entries(TEMPLATES).map(([id, t]) => `<option value="${id}">${t.label}</option>`).join('')}
        </select>
        <div class="mf-history" role="group" aria-label="History">
          <button type="button" class="mf-icon" data-mf-undo aria-label="Undo" title="Undo (Ctrl+Z)" disabled>${ICO.undo}</button>
          <button type="button" class="mf-icon" data-mf-redo aria-label="Redo" title="Redo (Ctrl+Shift+Z)" disabled>${ICO.redo}</button>
        </div>
        <div class="mf-devices" role="group" aria-label="Artboard screen size">
          <button type="button" class="mf-icon" data-mf-device="desktop" aria-label="Desktop artboard" aria-pressed="true" title="Desktop (1120px)">${ICO.desktop}</button>
          <button type="button" class="mf-icon mf-desktop" data-mf-device="tablet" aria-label="Tablet artboard" aria-pressed="false" title="Tablet (768px)">${ICO.tablet}</button>
          <button type="button" class="mf-icon" data-mf-device="phone" aria-label="Phone artboard" aria-pressed="false" title="Phone (390px)">${ICO.phone}</button>
        </div>
        <div class="mf-zoom" role="group" aria-label="Canvas zoom">
          <button type="button" class="mf-icon" data-mf-zoom="-0.15" aria-label="Zoom out">−</button>
          <output data-mf-zoom-out>100%</output>
          <button type="button" class="mf-icon" data-mf-zoom="0.15" aria-label="Zoom in">+</button>
          <button type="button" data-mf-zoom="fit" aria-label="Fit artboard">Fit</button>
        </div>
        <div class="mf-actions">
          <button type="button" class="mf-outline mf-desktop" data-mf-action="share" title="Copy shareable preview link">${ICO.share}<span class="mf-label">Share</span></button>
          <button type="button" class="mf-outline mf-desktop" data-mf-action="download" title="Download standalone HTML">${ICO.export}<span class="mf-label">HTML</span></button>
          <button type="button" class="mf-primary" data-mf-action="send" title="Attach draft to project brief">${ICO.send}<span class="mf-label">Send brief</span></button>
          <button type="button" class="mf-icon mf-outline" data-close-builder aria-label="Close builder" title="Back to site (Esc)">${ICO.close}</button>
        </div>
      </header>

      <aside class="mf-left mf-ui" aria-label="Blocks and layers">
        <div class="mf-tabs" role="tablist">
          <button type="button" role="tab" data-mf-left-tab="blocks" aria-selected="true">Add</button>
          <button type="button" role="tab" data-mf-left-tab="layers" aria-selected="false">Layers</button>
        </div>
        <div data-mf-left-body></div>
      </aside>

      <div class="mf-stage" data-mf-stage tabindex="-1">
        <div class="mf-board-space" data-mf-board-space>
          <div class="mf-board" data-mf-board></div>
        </div>
      </div>

      <aside class="mf-right mf-ui" aria-label="Inspector and theme">
        <div class="mf-tabs" role="tablist">
          <button type="button" role="tab" data-mf-right-tab="inspect" aria-selected="true">Inspect</button>
          <button type="button" role="tab" data-mf-right-tab="theme" aria-selected="false">Theme</button>
        </div>
        <div data-mf-right-body></div>
      </aside>

      <div class="mf-drawer mf-ui" data-mf-drawer inert>
        <button type="button" class="mf-grip" data-mf-drawer-grip aria-label="Close panel"></button>
        <div class="mf-drawer-body" data-mf-drawer-body></div>
      </div>

      <nav class="mf-mobile-dock mf-ui" aria-label="Studio tools">
        <button type="button" data-mf-dock="blocks" aria-pressed="false">${ICO.plus}<span>Add</span></button>
        <button type="button" data-mf-dock="layers" aria-pressed="false">${ICO.layers}<span>Layers</span></button>
        <button type="button" data-mf-dock="inspect" aria-pressed="false">${ICO.sliders}<span>Edit</span></button>
        <button type="button" data-mf-dock="theme" aria-pressed="false">${ICO.palette}<span>Theme</span></button>
        <button type="button" data-mf-dock="export" aria-pressed="false">${ICO.export}<span>Export</span></button>
      </nav>
    </div>`;
}

export class Configurator {
  constructor(root, { onSend, samplePhotoUrl }) {
    this.root = root;
    this.stage = root.querySelector('[data-mf-stage]');
    this.boardSpace = root.querySelector('[data-mf-board-space]');
    this.board = root.querySelector('[data-mf-board]');
    this.leftBody = root.querySelector('[data-mf-left-body]');
    this.rightBody = root.querySelector('[data-mf-right-body]');
    this.drawer = root.querySelector('[data-mf-drawer]');
    this.drawerBody = root.querySelector('[data-mf-drawer-body]');
    this.onSend = onSend;
    this.samplePhotoUrl = samplePhotoUrl;
    this.sampleCovers = new Map();
    this.lifetime = new AbortController();

    const shared = decodeDraft(location.hash);
    this.state = shared ?? this.readLocalDraft();
    this.undoStack = [];
    this.redoStack = [];
    this.selected = { kind: 'block', id: this.state.blocks[0]?.id || null };
    this.leftTab = 'blocks';
    this.rightTab = 'inspect';
    this.mobileTab = null;
    this.device = window.innerWidth < 680 ? 'phone' : 'desktop';
    this.zoomMode = 'fit';
    this.zoom = 1;
    this.statusMessage = '';
    this.dragState = null;
    this.spaceDown = false;

    this.resizeObserver = new ResizeObserver(() => this.updateBoardGeometry());
    this.resizeObserver.observe(this.stage);
    this.boardObserver = new ResizeObserver(() => this.syncBoardHeight());
    this.boardObserver.observe(this.board);

    this.syncTemplateSelect();
    this.renderAll();
    this.setDevice(this.device, false);
    this.bind();
  }

  readLocalDraft() {
    try {
      const saved = localStorage.getItem(DRAFT_KEY) || localStorage.getItem('jeremy-starter-site-v2');
      return normalizeDraft(JSON.parse(saved));
    } catch {
      return normalizeDraft();
    }
  }

  saveDraft() {
    if (!this.unsaved) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(this.state));
      this.unsaved = false;
    } catch {
      this.setStatus('Storage full — copy link or download HTML to keep changes.');
    }
  }

  snapshot() {
    this.undoStack.push(JSON.stringify(this.state));
    if (this.undoStack.length > 40) this.undoStack.shift();
    this.redoStack.length = 0;
    this.updateHistoryButtons();
  }

  undo() {
    if (!this.undoStack.length) return;
    this.redoStack.push(JSON.stringify(this.state));
    this.state = normalizeDraft(JSON.parse(this.undoStack.pop()));
    this.ensureSelectionValid();
    this.unsaved = true;
    triggerHaptic(true);
    this.renderAll();
    this.scheduleSave();
  }

  redo() {
    if (!this.redoStack.length) return;
    this.undoStack.push(JSON.stringify(this.state));
    this.state = normalizeDraft(JSON.parse(this.redoStack.pop()));
    this.ensureSelectionValid();
    this.unsaved = true;
    triggerHaptic(true);
    this.renderAll();
    this.scheduleSave();
  }

  updateHistoryButtons() {
    const u = this.root.querySelector('[data-mf-undo]');
    const r = this.root.querySelector('[data-mf-redo]');
    if (u) u.disabled = !this.undoStack.length;
    if (r) r.disabled = !this.redoStack.length;
  }

  ensureSelectionValid() {
    if (!this.selected?.id) return;
    if (this.selected.kind === 'block' && !this.state.blocks.some((b) => b.id === this.selected.id)) {
      this.selected = { kind: 'block', id: this.state.blocks[0]?.id || null };
    }
    if (this.selected.kind === 'float' && !this.state.floats.some((f) => f.id === this.selected.id)) {
      this.selected = { kind: 'block', id: this.state.blocks[0]?.id || null };
    }
  }

  mutate(fn, { record = true, rerenderInspector = true } = {}) {
    if (record) this.snapshot();
    fn();
    if (/^#cfg=/.test(location.hash)) history.replaceState(history.state, '', '#build-yours');
    this.unsaved = true;
    this.renderBoard();
    this.renderLeftPanel();
    if (rerenderInspector) this.renderRightPanel();
    this.renderMobileDrawer();
    this.updateHistoryButtons();
    this.scheduleSave();
  }

  scheduleSave() {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => this.saveDraft(), 320);
  }

  syncTemplateSelect() {
    const sel = this.root.querySelector('[data-mf-template]');
    if (sel) sel.value = this.state.type;
  }

  setDevice(device, animate = true) {
    if (!DEVICE_WIDTHS[device]) return;
    const prevWidth = DEVICE_WIDTHS[this.device] || 1120;
    const nextWidth = DEVICE_WIDTHS[device];
    this.device = device;
    this.root.querySelectorAll('[data-mf-device]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.mfDevice === device));
    });
    this.boardSpace.style.setProperty('--mf-width', `${nextWidth}px`);
    this.zoomMode = 'fit';
    this.updateBoardGeometry();
    if (animate && prevWidth !== nextWidth) {
      this.board.style.setProperty('--mf-from', String(prevWidth / nextWidth));
      this.board.classList.remove('is-switching');
      void this.board.offsetWidth;
      this.board.classList.add('is-switching');
      setTimeout(() => this.board.classList.remove('is-switching'), 260);
    }
    triggerHaptic(true);
  }

  updateBoardGeometry() {
    const boardWidth = DEVICE_WIDTHS[this.device] || 1120;
    const avail = Math.max(260, this.stage.clientWidth - (window.innerWidth <= 960 ? 36 : 64));
    if (this.zoomMode === 'fit') {
      this.zoom = Math.min(1, Math.max(0.28, avail / boardWidth));
    }
    this.boardSpace.style.setProperty('--mf-width', `${boardWidth}px`);
    this.boardSpace.style.setProperty('--mf-scale', String(this.zoom));
    const out = this.root.querySelector('[data-mf-zoom-out]');
    if (out) out.textContent = `${Math.round(this.zoom * 100)}%`;
    this.syncBoardHeight();
  }

  syncBoardHeight() {
    const h = this.board.offsetHeight;
    if (h > 0) this.boardSpace.style.setProperty('--mf-height', `${Math.ceil(h * this.zoom)}px`);
  }

  sampleCover(type) {
    if (this.sampleCovers.has(type)) return this.sampleCovers.get(type);
    const cover = { data: '' };
    cover.ready = (async () => {
      try {
        const res = await fetch(this.samplePhotoUrl(TEMPLATES[type].photo), { signal: this.lifetime.signal });
        if (!res.ok) return '';
        const blob = await res.blob();
        cover.data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        return cover.data;
      } catch {
        return '';
      }
    })();
    this.sampleCovers.set(type, cover);
    return cover;
  }

  activeImageUrl() {
    if (this.state.imageData) return this.state.imageData;
    if (!this.state.samplePhoto) return '';
    return this.samplePhotoUrl(TEMPLATES[this.state.type].photo);
  }

  renderAll() {
    this.renderBoard();
    this.renderLeftPanel();
    this.renderRightPanel();
    this.renderMobileDrawer();
    this.updateHistoryButtons();
    this.syncTemplateSelect();
  }

  renderBoard() {
    const s = this.state;
    const pal = PALETTES[s.palette];
    const font = FONTS[s.font];
    this.board.style.setProperty('--b-bg', pal.bg);
    this.board.style.setProperty('--b-surface', pal.surface);
    this.board.style.setProperty('--b-ink', pal.ink);
    this.board.style.setProperty('--b-accent', pal.accent);
    this.board.style.setProperty('--b-display', font.display);
    this.board.style.setProperty('--b-body', font.body);
    this.board.style.setProperty('--b-weight', String(font.weight));
    this.board.style.setProperty('--b-tracking', `${font.tracking}em`);
    this.board.style.setProperty('--b-radius', `${s.radius}px`);

    const imgUrl = this.activeImageUrl();
    const siteName = escapeHtml(s.name.trim() || TEMPLATES[s.type].name);
    const navLinks = s.blocks
      .filter((b) => !b.hidden && ['features', 'bento', 'pricing', 'faq', 'about', 'cta'].includes(b.type))
      .slice(0, 4)
      .map((b) => `<span>${escapeHtml(b.heading || b.type)}</span>`)
      .join('');

    const blocksHtml = s.blocks.map((block, index) => {
      const isSelected = this.selected?.kind === 'block' && this.selected.id === block.id;
      const cls = ['mf-block', isSelected && 'is-selected', block.hidden && 'is-hidden', block.locked && 'is-locked'].filter(Boolean).join(' ');
      return `<div class="${cls}" data-block-id="${block.id}" data-block-index="${index}">
        <div class="mf-block-bar" role="toolbar" aria-label="Section actions">
          <button type="button" class="mf-grip" data-block-drag="${block.id}" aria-label="Drag to reorder section" title="Drag to reorder">${ICO.grip}</button>
          <button type="button" data-block-move="-1" aria-label="Move section up" ${index === 0 ? 'disabled' : ''}>${ICO.up}</button>
          <button type="button" data-block-move="1" aria-label="Move section down" ${index === s.blocks.length - 1 ? 'disabled' : ''}>${ICO.down}</button>
          <button type="button" data-block-dup="${block.id}" aria-label="Duplicate section">${ICO.copy}</button>
          <button type="button" class="mf-danger" data-block-del="${block.id}" aria-label="Delete section" ${s.blocks.length <= 1 ? 'disabled' : ''}>${ICO.trash}</button>
        </div>
        ${renderBlockHtml(block, s, { imageSrc: imgUrl, preview: true })}
      </div>`;
    }).join('');

    const floatsHtml = s.floats.map((flt) => {
      const isSelected = this.selected?.kind === 'float' && this.selected.id === flt.id;
      const cls = ['mf-float', `tone-${flt.tone}`, isSelected && 'is-selected', flt.hidden && 'is-hidden', flt.locked && 'is-locked'].filter(Boolean).join(' ');
      const pxW = Math.round((flt.w / 100) * (DEVICE_WIDTHS[this.device] || 1120));
      let content = '';
      if (flt.kind === 'image') {
        content = imgUrl ? `<img src="${escapeHtml(imgUrl)}" alt="">` : `<span>${escapeHtml(flt.text || 'Photo')}</span>`;
      } else if (flt.kind !== 'shape') {
        content = `<strong>${escapeHtml(flt.text)}</strong>${flt.subtext ? `<span style="font-size:.82em;opacity:.8">${escapeHtml(flt.subtext)}</span>` : ''}`;
      }
      const heightCss = ['image', 'shape', 'note'].includes(flt.kind) ? `height:${flt.h}px;` : `min-height:${flt.h}px;`;
      return `<div class="${cls}" data-float-id="${flt.id}" data-float-kind="${flt.kind}" style="left:${flt.x}%;top:${flt.y}px;width:${flt.w}%;${heightCss}">
        <div class="mf-float-inner">${content}</div>
        <div class="mf-handle nw" data-mf-resize="nw" aria-hidden="true"></div>
        <div class="mf-handle ne" data-mf-resize="ne" aria-hidden="true"></div>
        <div class="mf-handle sw" data-mf-resize="sw" aria-hidden="true"></div>
        <div class="mf-handle se" data-mf-resize="se" aria-hidden="true"></div>
        <span class="mf-size">${pxW} × ${Math.round(flt.h)}</span>
      </div>`;
    }).join('');

    this.board.innerHTML = `
      <div class="mf-mast"><span class="mf-mast-brand">${siteName}</span><div class="mf-mast-nav">${navLinks}</div></div>
      ${blocksHtml}
      ${floatsHtml}
      <div class="mf-drop-indicator" data-mf-drop hidden></div>
      <div class="mf-guide-x" data-mf-gx hidden></div>
      <div class="mf-guide-y" data-mf-gy hidden></div>
    `;
    requestAnimationFrame(() => this.syncBoardHeight());
  }

  renderBlocksMarkup() {
    return `
      <div class="mf-group">
        <span class="mf-title">Sections · Drag or tap</span>
        <div class="mf-palette-grid">
          ${PALETTE_SECTIONS.map((b) => `<button type="button" class="mf-card" data-kind="${b.type}" title="${b.desc}"><span class="mf-wire" aria-hidden="true"></span><span>${b.label}</span></button>`).join('')}
        </div>
      </div>
      <div class="mf-group">
        <span class="mf-title">Floating canvas elements</span>
        <div class="mf-palette-grid">
          ${FLOAT_CATALOG.map((f) => `<button type="button" class="mf-card" data-kind="${f.kind}" title="${f.desc}"><span class="mf-wire" aria-hidden="true"></span><span>${f.label}</span></button>`).join('')}
        </div>
      </div>`;
  }

  renderLayersMarkup() {
    const floatRows = this.state.floats.map((f) => {
      const sel = this.selected?.kind === 'float' && this.selected.id === f.id;
      const cls = ['mf-layer', sel && 'is-selected', f.hidden && 'is-hidden', f.locked && 'is-locked'].filter(Boolean).join(' ');
      const label = f.text || f.kind;
      return `<div class="${cls}" data-layer-kind="float" data-layer-id="${f.id}">
        <button type="button" class="mf-layer-name" data-layer-select="float:${f.id}">◇ ${escapeHtml(label)}</button>
        <div class="mf-layer-tools">
          <button type="button" class="mf-icon" data-layer-toggle="hide" aria-label="${f.hidden ? 'Show' : 'Hide'} layer">${f.hidden ? ICO.eyeOff : ICO.eye}</button>
          <button type="button" class="mf-icon" data-layer-toggle="lock" aria-label="${f.locked ? 'Unlock' : 'Lock'} layer">${f.locked ? ICO.lock : ICO.unlock}</button>
          <button type="button" class="mf-icon mf-danger" data-layer-del aria-label="Delete layer">${ICO.trash}</button>
        </div>
      </div>`;
    }).join('');

    const blockRows = this.state.blocks.map((b, i) => {
      const sel = this.selected?.kind === 'block' && this.selected.id === b.id;
      const cls = ['mf-layer', sel && 'is-selected', b.hidden && 'is-hidden', b.locked && 'is-locked'].filter(Boolean).join(' ');
      const label = BLOCK_CATALOG.find((c) => c.type === b.type)?.label || b.type;
      return `<div class="${cls}" data-layer-kind="block" data-layer-id="${b.id}">
        <button type="button" class="mf-layer-name" data-layer-select="block:${b.id}">${String(i + 1).padStart(2, '0')} · ${escapeHtml(label)}</button>
        <div class="mf-layer-tools">
          <button type="button" class="mf-icon" data-layer-move="-1" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>${ICO.up}</button>
          <button type="button" class="mf-icon" data-layer-move="1" aria-label="Move down" ${i === this.state.blocks.length - 1 ? 'disabled' : ''}>${ICO.down}</button>
          <button type="button" class="mf-icon" data-layer-toggle="hide" aria-label="${b.hidden ? 'Show' : 'Hide'} section">${b.hidden ? ICO.eyeOff : ICO.eye}</button>
          <button type="button" class="mf-icon mf-danger" data-layer-del aria-label="Delete section" ${this.state.blocks.length <= 1 ? 'disabled' : ''}>${ICO.trash}</button>
        </div>
      </div>`;
    }).join('');

    return `<div class="mf-layer-list">${floatRows}${blockRows}</div>`;
  }

  renderInspectorMarkup() {
    const sel = this.selected;
    if (sel?.kind === 'float') {
      const flt = this.state.floats.find((f) => f.id === sel.id);
      if (flt) {
        return `
          <div class="mf-group">
            <span class="mf-title">Floating · ${escapeHtml(flt.kind)}</span>
            ${flt.kind !== 'shape' ? `<label class="mf-field">Label<input type="text" data-mf-prop="text" value="${escapeHtml(flt.text)}" maxlength="90"></label>` : ''}
            ${flt.kind === 'note' ? `<label class="mf-field">Note text<textarea data-mf-prop="subtext" maxlength="140">${escapeHtml(flt.subtext)}</textarea></label>` : ''}
            <div class="mf-field">Tone
              <div class="mf-chips">
                ${['accent', 'ink', 'paper', 'surface'].map((tone) => `<button type="button" data-mf-chip="tone:${tone}" aria-pressed="${flt.tone === tone}">${tone}</button>`).join('')}
              </div>
            </div>
            <div class="mf-row">
              <label class="mf-field">X %<input type="number" data-mf-num="x" min="1" max="92" value="${Math.round(flt.x)}"></label>
              <label class="mf-field">Y px<input type="number" data-mf-num="y" min="8" max="3200" value="${Math.round(flt.y)}"></label>
            </div>
            <div class="mf-row">
              <label class="mf-field">Width %<input type="number" data-mf-num="w" min="10" max="80" value="${Math.round(flt.w)}"></label>
              <label class="mf-field">Height px<input type="number" data-mf-num="h" min="32" max="480" value="${Math.round(flt.h)}"></label>
            </div>
            <div class="mf-row">
              <button type="button" class="mf-outline" data-mf-sel-dup>Duplicate</button>
              <button type="button" class="mf-outline mf-danger" data-mf-sel-del>Delete</button>
            </div>
          </div>
          ${flt.kind === 'image' ? this.renderCoverUploadMarkup() : ''}`;
      }
    }

    const block = this.state.blocks.find((b) => b.id === sel?.id) || this.state.blocks[0];
    if (!block) return `<div class="mf-group"><p class="mf-caption">Tap any block on the canvas to edit it.</p></div>`;
    const meta = BLOCK_CATALOG.find((c) => c.type === block.type);
    const fields = [];

    if ('eyebrow' in block) fields.push(`<label class="mf-field">Eyebrow<input type="text" data-mf-prop="eyebrow" value="${escapeHtml(block.eyebrow)}"></label>`);
    if ('headline' in block) fields.push(`<label class="mf-field">Headline<input type="text" data-mf-prop="headline" value="${escapeHtml(block.headline)}"></label>`);
    if ('heading' in block) fields.push(`<label class="mf-field">Section title<input type="text" data-mf-prop="heading" value="${escapeHtml(block.heading)}"></label>`);
    if ('description' in block) fields.push(`<label class="mf-field">Introduction<textarea data-mf-prop="description">${escapeHtml(block.description)}</textarea></label>`);
    if ('body' in block) fields.push(`<label class="mf-field">Body copy<textarea data-mf-prop="body">${escapeHtml(block.body)}</textarea></label>`);
    if ('caption' in block) fields.push(`<label class="mf-field">Caption<textarea data-mf-prop="caption">${escapeHtml(block.caption)}</textarea></label>`);
    if ('note' in block) fields.push(`<label class="mf-field">Footer note<input type="text" data-mf-prop="note" value="${escapeHtml(block.note)}"></label>`);
    if ('items' in block) {
      const hint = block.type === 'pricing'
        ? 'One tier per line: Name | Price | Details'
        : 'One entry per line. Use | to separate title & text.';
      fields.push(`<label class="mf-field">Entries<textarea data-mf-prop="items" rows="5">${escapeHtml(block.items)}</textarea><span class="mf-caption">${hint}</span></label>`);
    }
    if ('buttonLabel' in block) {
      fields.push(`<div class="mf-row">
        <label class="mf-field">Button text<input type="text" data-mf-prop="buttonLabel" value="${escapeHtml(block.buttonLabel)}"></label>
        <label class="mf-field">Link / email<input type="text" data-mf-prop="buttonUrl" value="${escapeHtml(block.buttonUrl || '')}" placeholder="https://… or mail"></label>
      </div>`);
    }
    if ('layout' in block) {
      fields.push(`<div class="mf-field">Hero layout
        <div class="mf-chips">
          ${[['split', 'Split'], ['centered', 'Center'], ['editorial', 'Wide']].map(([val, lbl]) => `<button type="button" data-mf-chip="layout:${val}" aria-pressed="${block.layout === val}">${lbl}</button>`).join('')}
        </div>
      </div>`);
    }
    if ('columns' in block) {
      fields.push(`<div class="mf-field">Columns
        <div class="mf-chips">
          ${[2, 3].map((c) => `<button type="button" data-mf-chip="columns:${c}" aria-pressed="${block.columns === c}">${c} Cols</button>`).join('')}
        </div>
      </div>`);
    }
    if ('showCover' in block) {
      fields.push(`<label class="mf-check"><input type="checkbox" data-mf-check="showCover" ${block.showCover ? 'checked' : ''}>Show cover photo</label>`);
    }

    return `
      <div class="mf-group">
        <span class="mf-title">${escapeHtml(meta?.label || block.type)}</span>
        ${fields.join('')}
        <div class="mf-row">
          <button type="button" class="mf-outline" data-mf-sel-dup>Duplicate</button>
          <button type="button" class="mf-outline mf-danger" data-mf-sel-del ${this.state.blocks.length <= 1 ? 'disabled' : ''}>Delete</button>
        </div>
      </div>
      ${['hero', 'gallery'].includes(block.type) ? this.renderCoverUploadMarkup() : ''}`;
  }

  renderCoverUploadMarkup() {
    const imgUrl = this.activeImageUrl();
    return `
      <div class="mf-group">
        <span class="mf-title">Cover photo</span>
        <label class="mf-dropzone" data-mf-dropzone>
          <input type="file" accept="image/jpeg,image/png,image/webp" data-mf-file aria-label="Upload cover photo">
          ${imgUrl ? `<img src="${escapeHtml(imgUrl)}" alt="">` : ''}
          <span>Drop JPG / PNG / WebP or tap to upload</span>
        </label>
        <div class="mf-row">
          <button type="button" class="mf-outline" data-mf-action="sample-cover">Sample</button>
          <button type="button" class="mf-outline mf-danger" data-mf-action="remove-cover">Remove</button>
        </div>
      </div>`;
  }

  renderThemeMarkup() {
    const s = this.state;
    return `
      <div class="mf-group">
        <span class="mf-title">Site & template</span>
        <label class="mf-field">Site name<input type="text" data-mf-global="name" value="${escapeHtml(s.name)}" maxlength="60"></label>
        <label class="mf-field">Starter preset
          <select data-mf-template-panel>
            ${Object.entries(TEMPLATES).map(([id, t]) => `<option value="${id}" ${s.type === id ? 'selected' : ''}>${t.label}</option>`).join('')}
          </select>
        </label>
      </div>
      <div class="mf-group">
        <span class="mf-title">Color palette</span>
        <div class="mf-swatches">
          ${Object.entries(PALETTES).map(([id, p]) => `<button type="button" class="mf-swatch" data-mf-global-btn="palette:${id}" aria-pressed="${s.palette === id}" title="${p.label}"><i style="--color:${p.bg}"></i><i style="--color:${p.accent}"></i><i style="--color:${p.ink}"></i></button>`).join('')}
        </div>
      </div>
      <div class="mf-group">
        <span class="mf-title">Typography</span>
        <div class="mf-chips">
          ${Object.entries(FONTS).map(([id, f]) => `<button type="button" data-mf-global-btn="font:${id}" aria-pressed="${s.font === id}">${f.label}</button>`).join('')}
        </div>
      </div>
      <div class="mf-group">
        <label class="mf-field">Corner radius · ${s.radius}px
          <input type="range" min="0" max="32" value="${s.radius}" data-mf-global-range="radius">
        </label>
        <div class="mf-field">Export motion
          <div class="mf-chips">
            ${[['calm', 'Still'], ['lively', 'Gentle'], ['max', 'Expressive']].map(([id, lbl]) => `<button type="button" data-mf-global-btn="motion:${id}" aria-pressed="${s.motion === id}">${lbl}</button>`).join('')}
          </div>
        </div>
      </div>
      ${this.renderCoverUploadMarkup()}
      <div class="mf-group">
        <p class="mf-status" data-mf-status role="status">${escapeHtml(this.statusMessage)}</p>
        <span class="mf-caption">Autosaved locally on this device.</span>
      </div>`;
  }

  renderExportMarkup() {
    return `
      <div class="mf-group">
        <span class="mf-title">Share or export draft</span>
        <button type="button" class="mf-primary" data-mf-action="send">${ICO.send} Send draft to Jeremy</button>
        <div class="mf-row">
          <button type="button" class="mf-outline" data-mf-action="download">${ICO.export} Download HTML</button>
          <button type="button" class="mf-outline" data-mf-action="share">${ICO.share} Copy link</button>
        </div>
        <p class="mf-status" data-mf-status role="status">${escapeHtml(this.statusMessage)}</p>
        <span class="mf-caption">Includes your custom block order, floating elements, palette & uploaded photo.</span>
      </div>`;
  }

  renderLeftPanel() {
    this.leftBody.innerHTML = this.leftTab === 'layers' ? this.renderLayersMarkup() : this.renderBlocksMarkup();
    this.root.querySelectorAll('[data-mf-left-tab]').forEach((t) => {
      t.setAttribute('aria-selected', String(t.dataset.mfLeftTab === this.leftTab));
    });
  }

  renderRightPanel() {
    this.rightBody.innerHTML = this.rightTab === 'theme' ? this.renderThemeMarkup() : this.renderInspectorMarkup();
    this.root.querySelectorAll('[data-mf-right-tab]').forEach((t) => {
      t.setAttribute('aria-selected', String(t.dataset.mfRightTab === this.rightTab));
    });
  }

  renderMobileDrawer() {
    if (!this.mobileTab) return;
    const views = {
      blocks: () => this.renderBlocksMarkup(),
      layers: () => this.renderLayersMarkup(),
      inspect: () => this.renderInspectorMarkup(),
      theme: () => this.renderThemeMarkup(),
      export: () => this.renderExportMarkup(),
    };
    this.drawerBody.innerHTML = views[this.mobileTab]?.() || '';
  }

  openMobileTab(tab) {
    if (this.mobileTab === tab) {
      this.closeMobileDrawer();
      return;
    }
    this.mobileTab = tab;
    this.renderMobileDrawer();
    this.drawerBody.scrollTop = 0;
    this.drawer.inert = false;
    this.drawer.style.setProperty('--mf-drag', '0px');
    this.drawer.classList.add('is-open');
    this.root.querySelectorAll('[data-mf-dock]').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.mfDock === tab));
    });
    triggerHaptic(true);
  }

  closeMobileDrawer() {
    this.mobileTab = null;
    this.drawer.classList.remove('is-open', 'is-dragging');
    this.drawer.style.setProperty('--mf-drag', '0px');
    this.drawer.inert = true;
    this.root.querySelectorAll('[data-mf-dock]').forEach((b) => b.setAttribute('aria-pressed', 'false'));
  }

  selectItem(kind, id, { scroll = false } = {}) {
    this.selected = { kind, id };
    this.rightTab = 'inspect';
    this.renderBoard();
    this.renderLeftPanel();
    this.renderRightPanel();
    this.renderMobileDrawer();
    if (scroll) {
      const target = this.board.querySelector(kind === 'block' ? `[data-block-id="${id}"]` : `[data-float-id="${id}"]`);
      target?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  addKind(kind, insertAt = null, dropCoords = null) {
    if (SECTION_KINDS.has(kind)) {
      const block = createBlock(kind, this.state.type);
      this.mutate(() => {
        if (insertAt !== null && insertAt >= 0 && insertAt <= this.state.blocks.length) {
          this.state.blocks.splice(insertAt, 0, block);
        } else {
          const curIdx = this.selected?.kind === 'block'
            ? this.state.blocks.findIndex((b) => b.id === this.selected.id)
            : -1;
          const idx = curIdx >= 0 ? curIdx + 1 : this.state.blocks.length;
          this.state.blocks.splice(idx, 0, block);
        }
        this.selected = { kind: 'block', id: block.id };
      });
      triggerHaptic(false);
      if (window.innerWidth <= 960 && this.mobileTab === 'blocks') this.closeMobileDrawer();
      const el = this.board.querySelector(`[data-block-id="${block.id}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else if (FLOAT_KINDS.has(kind)) {
      const flt = createFloat(kind, this.state.floats.length);
      if (dropCoords) {
        flt.x = Math.min(92 - flt.w * 0.5, Math.max(2, dropCoords.x - flt.w / 2));
        flt.y = Math.max(16, Math.round(dropCoords.y - flt.h / 2));
      }
      this.mutate(() => {
        this.state.floats.push(flt);
        this.selected = { kind: 'float', id: flt.id };
      });
      triggerHaptic(false);
      if (window.innerWidth <= 960 && this.mobileTab === 'blocks') this.closeMobileDrawer();
    }
  }

  moveBlock(id, delta) {
    const idx = this.state.blocks.findIndex((b) => b.id === id);
    const next = idx + delta;
    if (idx < 0 || next < 0 || next >= this.state.blocks.length) return;
    this.mutate(() => {
      const [item] = this.state.blocks.splice(idx, 1);
      this.state.blocks.splice(next, 0, item);
    });
    triggerHaptic(true);
  }

  duplicateSelected(kind = this.selected?.kind, id = this.selected?.id) {
    if (!id) return;
    if (kind === 'block') {
      const idx = this.state.blocks.findIndex((b) => b.id === id);
      if (idx < 0) return;
      const copy = { ...this.state.blocks[idx], id: nextId('blk') };
      this.mutate(() => {
        this.state.blocks.splice(idx + 1, 0, copy);
        this.selected = { kind: 'block', id: copy.id };
      });
    } else if (kind === 'float') {
      const item = this.state.floats.find((f) => f.id === id);
      if (!item) return;
      const copy = { ...item, id: nextId('flt'), x: Math.min(82, item.x + 4), y: item.y + 24 };
      this.mutate(() => {
        this.state.floats.push(copy);
        this.selected = { kind: 'float', id: copy.id };
      });
    }
    triggerHaptic(true);
  }

  deleteSelected(kind = this.selected?.kind, id = this.selected?.id) {
    if (!id) return;
    if (kind === 'block') {
      if (this.state.blocks.length <= 1) return;
      const idx = this.state.blocks.findIndex((b) => b.id === id);
      if (idx < 0) return;
      this.mutate(() => {
        this.state.blocks.splice(idx, 1);
        const fallback = this.state.blocks[Math.max(0, idx - 1)] || this.state.blocks[0];
        this.selected = { kind: 'block', id: fallback?.id || null };
      });
    } else if (kind === 'float') {
      const idx = this.state.floats.findIndex((f) => f.id === id);
      if (idx < 0) return;
      this.mutate(() => {
        this.state.floats.splice(idx, 1);
        this.selected = { kind: 'block', id: this.state.blocks[0]?.id || null };
      });
    }
    triggerHaptic(false);
  }

  switchTemplate(type) {
    if (!TEMPLATES[type]) return;
    this.mutate(() => {
      this.state.type = type;
      this.state.name = TEMPLATES[type].name;
      this.state.blocks = defaultBlocksForTemplate(type);
      this.selected = { kind: 'block', id: this.state.blocks[0]?.id || null };
    });
    this.syncTemplateSelect();
    triggerHaptic(true);
  }

  // Convert client pointer position to artboard-local coordinates (pre-scale CSS pixels).
  boardPoint(clientX, clientY) {
    const r = this.board.getBoundingClientRect();
    const bw = DEVICE_WIDTHS[this.device] || 1120;
    const scale = r.width / bw;
    return {
      inside: clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom,
      xPx: (clientX - r.left) / scale,
      yPx: (clientY - r.top) / scale,
      xPct: ((clientX - r.left) / r.width) * 100,
      scale,
      bw,
    };
  }

  findDropSlot(yPx) {
    const blockEls = Array.from(this.board.querySelectorAll('.mf-block'));
    let insertAt = blockEls.length;
    let lineY = this.board.offsetHeight;
    for (let i = 0; i < blockEls.length; i++) {
      const el = blockEls[i];
      const top = el.offsetTop;
      const mid = top + el.offsetHeight * 0.5;
      if (yPx < mid) {
        insertAt = i;
        lineY = top;
        break;
      }
      lineY = top + el.offsetHeight;
    }
    return { insertAt, lineY };
  }

  showDropIndicator(yPx) {
    const ind = this.board.querySelector('[data-mf-drop]');
    if (!ind) return;
    if (yPx == null) {
      ind.hidden = true;
      return;
    }
    ind.hidden = false;
    ind.style.top = `${yPx}px`;
  }

  showGuides(gxPct, gyPx) {
    const gx = this.board.querySelector('[data-mf-gx]');
    const gy = this.board.querySelector('[data-mf-gy]');
    if (gx) {
      gx.hidden = gxPct == null;
      if (gxPct != null) gx.style.left = `${gxPct}%`;
    }
    if (gy) {
      gy.hidden = gyPx == null;
      if (gyPx != null) gy.style.top = `${gyPx}px`;
    }
  }

  bind() {
    const { signal } = this.lifetime;

    // Click delegation across topbar, left/right panels, mobile dock, and board controls.
    this.root.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (btn) {
        if (btn.hasAttribute('data-mf-undo')) return this.undo();
        if (btn.hasAttribute('data-mf-redo')) return this.redo();
        if (btn.dataset.mfDevice) return this.setDevice(btn.dataset.mfDevice);
        if (btn.dataset.mfZoom) {
          if (btn.dataset.mfZoom === 'fit') {
            this.zoomMode = 'fit';
          } else {
            this.zoomMode = 'manual';
            this.zoom = Math.min(1.5, Math.max(0.35, Number((this.zoom + Number(btn.dataset.mfZoom)).toFixed(2))));
          }
          return this.updateBoardGeometry();
        }
        if (btn.dataset.mfLeftTab) {
          this.leftTab = btn.dataset.mfLeftTab;
          return this.renderLeftPanel();
        }
        if (btn.dataset.mfRightTab) {
          this.rightTab = btn.dataset.mfRightTab;
          return this.renderRightPanel();
        }
        if (btn.dataset.mfDock) return this.openMobileTab(btn.dataset.mfDock);
        if (btn.hasAttribute('data-mf-drawer-grip')) return this.closeMobileDrawer();
        if (btn.dataset.kind && !this.suppressCardClick) return this.addKind(btn.dataset.kind);
        if (btn.dataset.layerSelect) {
          const [kind, id] = btn.dataset.layerSelect.split(':');
          return this.selectItem(kind, id, { scroll: true });
        }
        const layerRow = btn.closest('.mf-layer');
        if (layerRow) {
          const kind = layerRow.dataset.layerKind;
          const id = layerRow.dataset.layerId;
          if (btn.dataset.layerMove) return this.moveBlock(id, Number(btn.dataset.layerMove));
          if (btn.dataset.layerToggle === 'hide') {
            return this.mutate(() => {
              const list = kind === 'block' ? this.state.blocks : this.state.floats;
              const item = list.find((x) => x.id === id);
              if (item) item.hidden = !item.hidden;
            });
          }
          if (btn.dataset.layerToggle === 'lock') {
            return this.mutate(() => {
              const list = kind === 'block' ? this.state.blocks : this.state.floats;
              const item = list.find((x) => x.id === id);
              if (item) item.locked = !item.locked;
            });
          }
          if (btn.hasAttribute('data-layer-del')) return this.deleteSelected(kind, id);
        }
        if (btn.dataset.blockMove) {
          const id = btn.closest('.mf-block')?.dataset.blockId;
          return this.moveBlock(id, Number(btn.dataset.blockMove));
        }
        if (btn.dataset.blockDup) return this.duplicateSelected('block', btn.dataset.blockDup);
        if (btn.dataset.blockDel) return this.deleteSelected('block', btn.dataset.blockDel);
        if (btn.hasAttribute('data-mf-sel-dup')) return this.duplicateSelected();
        if (btn.hasAttribute('data-mf-sel-del')) return this.deleteSelected();
        if (btn.dataset.mfChip) {
          const [prop, rawVal] = btn.dataset.mfChip.split(':');
          const val = prop === 'columns' ? Number(rawVal) : rawVal;
          return this.mutate(() => {
            const item = this.selectedItem();
            if (item) item[prop] = val;
          });
        }
        if (btn.dataset.mfGlobalBtn) {
          const [prop, val] = btn.dataset.mfGlobalBtn.split(':');
          triggerHaptic(true);
          return this.mutate(() => { this.state[prop] = val; });
        }
        if (btn.dataset.mfAction) {
          const act = btn.dataset.mfAction;
          if (act === 'download') return this.download(btn);
          if (act === 'share') return this.share();
          if (act === 'send') return this.send();
          if (act === 'remove-cover') return this.setPhoto('', false, 'Cover image removed.');
          if (act === 'sample-cover') return this.setPhoto('', true, 'Sample cover restored.');
        }
        return;
      }

      // Clicking canvas blocks / floats selects them; clicking empty stage deselects.
      const fltEl = e.target.closest('.mf-float');
      if (fltEl && this.board.contains(fltEl)) {
        return this.selectItem('float', fltEl.dataset.floatId);
      }
      const blkEl = e.target.closest('.mf-block');
      if (blkEl && this.board.contains(blkEl)) {
        return this.selectItem('block', blkEl.dataset.blockId);
      }
      if (e.target === this.stage) {
        this.selected = null;
        this.renderBoard();
        this.renderLeftPanel();
      }
    }, { signal });

    // Form inputs & selects (live zero-flicker update).
    this.root.addEventListener('change', (e) => {
      const el = e.target;
      if (el.matches('[data-mf-template], [data-mf-template-panel]')) {
        return this.switchTemplate(el.value);
      }
      if (el.matches('[data-mf-file]')) {
        return this.uploadCover(el.files[0]);
      }
      if (el.dataset.mfCheck) {
        return this.mutate(() => {
          const item = this.selectedItem();
          if (item) item[el.dataset.mfCheck] = el.checked;
        });
      }
    }, { signal });

    this.root.addEventListener('input', (e) => {
      const el = e.target;
      if (el.dataset.mfProp) {
        const item = this.selectedItem();
        if (!item) return;
        this.mutate(() => { item[el.dataset.mfProp] = el.value; }, { record: false, rerenderInspector: false });
      } else if (el.dataset.mfNum) {
        const item = this.selectedItem();
        if (!item) return;
        const n = Number(el.value);
        if (!Number.isFinite(n)) return;
        this.mutate(() => { item[el.dataset.mfNum] = n; }, { record: false, rerenderInspector: false });
      } else if (el.dataset.mfGlobal) {
        this.mutate(() => { this.state[el.dataset.mfGlobal] = el.value; }, { record: false, rerenderInspector: false });
      } else if (el.dataset.mfGlobalRange) {
        const prop = el.dataset.mfGlobalRange;
        this.mutate(() => { this.state[prop] = el.valueAsNumber; }, { record: false, rerenderInspector: false });
        const label = el.closest('.mf-field');
        if (label && label.firstChild) label.firstChild.textContent = `Corner radius · ${el.valueAsNumber}px`;
      }
    }, { signal });

    // Drag-and-drop file upload on dropzones.
    this.root.addEventListener('dragover', (e) => {
      const dz = e.target.closest('[data-mf-dropzone]');
      if (!dz) return;
      e.preventDefault();
      dz.classList.add('is-dragging');
    }, { signal });
    this.root.addEventListener('dragleave', (e) => {
      const dz = e.target.closest('[data-mf-dropzone]');
      if (dz && !dz.contains(e.relatedTarget)) dz.classList.remove('is-dragging');
    }, { signal });
    this.root.addEventListener('drop', (e) => {
      const dz = e.target.closest('[data-mf-dropzone]');
      if (!dz) return;
      e.preventDefault();
      dz.classList.remove('is-dragging');
      if (e.dataTransfer.files[0]) this.uploadCover(e.dataTransfer.files[0]);
    }, { signal });

    // Pointer-based drag & drop (palette cards, section reorder grip, floating element move/resize, mobile drawer drag, canvas pan).
    this.root.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary || e.button > 1) return;

      // 1. Mobile drawer swipe-to-dismiss on grip
      if (e.target.closest('[data-mf-drawer-grip]')) {
        this.dragState = { mode: 'drawer', id: e.pointerId, startY: e.clientY, dy: 0 };
        this.drawer.classList.add('is-dragging');
        this.drawer.setPointerCapture(e.pointerId);
        return;
      }

      // 2. Palette card drag onto canvas
      const card = e.target.closest('.mf-card[data-kind]');
      if (card && e.button === 0) {
        this.dragState = {
          mode: 'palette',
          id: e.pointerId,
          kind: card.dataset.kind,
          label: card.textContent.trim(),
          startX: e.clientX,
          startY: e.clientY,
          started: false,
          ghost: null,
          insertAt: null,
        };
        return;
      }

      // 3. Block reorder drag handle
      const grip = e.target.closest('[data-block-drag]');
      if (grip && e.button === 0) {
        e.preventDefault();
        this.dragState = {
          mode: 'reorder',
          id: e.pointerId,
          blockId: grip.dataset.blockDrag,
          startX: e.clientX,
          startY: e.clientY,
          insertAt: null,
        };
        grip.setPointerCapture(e.pointerId);
        return;
      }

      // 4. Floating element corner resize
      const handle = e.target.closest('[data-mf-resize]');
      if (handle && e.button === 0) {
        const fltEl = handle.closest('.mf-float');
        const flt = this.state.floats.find((f) => f.id === fltEl?.dataset.floatId);
        if (!flt || flt.locked) return;
        e.preventDefault();
        e.stopPropagation();
        this.snapshot();
        this.dragState = {
          mode: 'resize',
          id: e.pointerId,
          corner: handle.dataset.mfResize,
          flt,
          fltEl,
          startX: e.clientX,
          startY: e.clientY,
          orig: { x: flt.x, y: flt.y, w: flt.w, h: flt.h },
        };
        handle.setPointerCapture(e.pointerId);
        return;
      }

      // 5. Floating element freeform drag
      const fltEl = e.target.closest('.mf-float');
      if (fltEl && this.board.contains(fltEl) && e.button === 0) {
        const flt = this.state.floats.find((f) => f.id === fltEl.dataset.floatId);
        if (!flt || flt.locked) return;
        e.preventDefault();
        if (this.selected?.kind !== 'float' || this.selected.id !== flt.id) {
          this.selectItem('float', flt.id);
        }
        const activeEl = this.board.querySelector(`[data-float-id="${flt.id}"]`) || fltEl;
        this.dragState = {
          mode: 'float',
          id: e.pointerId,
          flt,
          fltEl: activeEl,
          startX: e.clientX,
          startY: e.clientY,
          origX: flt.x,
          origY: flt.y,
          snapped: false,
          moved: false,
        };
        activeEl.setPointerCapture(e.pointerId);
        return;
      }

      // 6. Canvas pan (middle mouse or Space + drag)
      if ((e.button === 1 || this.spaceDown) && this.stage.contains(e.target)) {
        e.preventDefault();
        this.stage.classList.add('is-panning');
        this.dragState = {
          mode: 'pan',
          id: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          scrollLeft: this.stage.scrollLeft,
          scrollTop: this.stage.scrollTop,
        };
        this.stage.setPointerCapture(e.pointerId);
      }
    }, { signal });

    window.addEventListener('pointermove', (e) => {
      const d = this.dragState;
      if (!d || e.pointerId !== d.id) return;

      if (d.mode === 'drawer') {
        d.dy = Math.max(0, e.clientY - d.startY);
        this.drawer.style.setProperty('--mf-drag', `${d.dy}px`);
        return;
      }

      if (d.mode === 'pan') {
        this.stage.scrollLeft = d.scrollLeft - (e.clientX - d.startX);
        this.stage.scrollTop = d.scrollTop - (e.clientY - d.startY);
        return;
      }

      if (d.mode === 'palette') {
        if (!d.started && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 9) return;
        if (!d.started) {
          d.started = true;
          d.ghost = document.createElement('div');
          d.ghost.className = 'mf-drag-ghost';
          d.ghost.textContent = `+ ${d.label}`;
          document.body.append(d.ghost);
          if (window.innerWidth <= 960 && this.mobileTab === 'blocks') {
            this.drawer.style.opacity = '0.2';
          }
        }
        d.ghost.style.left = `${e.clientX}px`;
        d.ghost.style.top = `${e.clientY}px`;
        const pt = this.boardPoint(e.clientX, e.clientY);
        if (pt.inside && SECTION_KINDS.has(d.kind)) {
          const slot = this.findDropSlot(pt.yPx);
          d.insertAt = slot.insertAt;
          this.showDropIndicator(slot.lineY);
        } else {
          d.insertAt = null;
          this.showDropIndicator(null);
        }
        return;
      }

      if (d.mode === 'reorder') {
        const pt = this.boardPoint(e.clientX, e.clientY);
        const slot = this.findDropSlot(pt.yPx);
        d.insertAt = slot.insertAt;
        this.showDropIndicator(slot.lineY);
        return;
      }

      if (d.mode === 'float') {
        const pt = this.boardPoint(e.clientX, e.clientY);
        const dxPct = ((e.clientX - d.startX) / (pt.bw * pt.scale)) * 100;
        const dyPx = (e.clientY - d.startY) / pt.scale;
        if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) < 4) return;
        if (!d.moved) {
          d.moved = true;
          this.snapshot();
        }
        let nx = Math.min(98 - d.flt.w, Math.max(1, d.origX + dxPct));
        let ny = Math.max(8, Math.round(d.origY + dyPx));

        // Magnetic smart snap guides (center 50%, margins 4%/96%, sibling edges/centers).
        const tolX = 1.6;
        const tolY = 8;
        let gx = null;
        let gy = null;
        const centerX = nx + d.flt.w / 2;
        if (Math.abs(centerX - 50) < tolX) { nx = 50 - d.flt.w / 2; gx = 50; }
        else if (Math.abs(nx - 4) < tolX) { nx = 4; gx = 4; }
        else if (Math.abs(nx + d.flt.w - 96) < tolX) { nx = 96 - d.flt.w; gx = 96; }

        for (const other of this.state.floats) {
          if (other.id === d.flt.id || other.hidden) continue;
          if (gx == null && Math.abs(nx - other.x) < tolX) { nx = other.x; gx = other.x; }
          if (gy == null && Math.abs(ny - other.y) < tolY) { ny = other.y; gy = other.y; }
        }
        const nowSnapped = gx != null || gy != null;
        if (nowSnapped && !d.snapped) triggerHaptic(true);
        d.snapped = nowSnapped;

        d.flt.x = Number(nx.toFixed(2));
        d.flt.y = Math.round(ny);
        d.fltEl.style.left = `${d.flt.x}%`;
        d.fltEl.style.top = `${d.flt.y}px`;
        this.showGuides(gx, gy);
        return;
      }

      if (d.mode === 'resize') {
        const pt = this.boardPoint(e.clientX, e.clientY);
        const dxPct = ((e.clientX - d.startX) / (pt.bw * pt.scale)) * 100;
        const dyPx = (e.clientY - d.startY) / pt.scale;
        let { x, y, w, h } = d.orig;
        if (d.corner.includes('e')) w = Math.min(84, Math.max(10, w + dxPct));
        if (d.corner.includes('w')) {
          const nextW = Math.min(84, Math.max(10, w - dxPct));
          x = Math.max(1, x + (w - nextW));
          w = nextW;
        }
        if (d.corner.includes('s')) h = Math.min(480, Math.max(32, h + dyPx));
        if (d.corner.includes('n')) {
          const nextH = Math.min(480, Math.max(32, h - dyPx));
          y = Math.max(8, y + (h - nextH));
          h = nextH;
        }
        d.flt.x = Number(x.toFixed(2));
        d.flt.y = Math.round(y);
        d.flt.w = Number(w.toFixed(2));
        d.flt.h = Math.round(h);
        d.fltEl.style.left = `${d.flt.x}%`;
        d.fltEl.style.top = `${d.flt.y}px`;
        d.fltEl.style.width = `${d.flt.w}%`;
        d.fltEl.style.height = `${d.flt.h}px`;
        const sizeEl = d.fltEl.querySelector('.mf-size');
        if (sizeEl) sizeEl.textContent = `${Math.round((d.flt.w / 100) * pt.bw)} × ${d.flt.h}`;
      }
    }, { signal });

    const finishDrag = (e) => {
      const d = this.dragState;
      if (!d || e.pointerId !== d.id) return;
      this.dragState = null;

      if (d.mode === 'drawer') {
        this.drawer.classList.remove('is-dragging');
        if (d.dy > 64) this.closeMobileDrawer();
        else this.drawer.style.setProperty('--mf-drag', '0px');
        return;
      }
      if (d.mode === 'pan') {
        this.stage.classList.remove('is-panning');
        return;
      }
      if (d.mode === 'palette') {
        d.ghost?.remove();
        this.drawer.style.opacity = '';
        this.showDropIndicator(null);
        if (d.started) {
          this.suppressCardClick = true;
          setTimeout(() => { this.suppressCardClick = false; }, 50);
          const pt = this.boardPoint(e.clientX, e.clientY);
          if (pt.inside) {
            this.addKind(d.kind, d.insertAt, { x: pt.xPct, y: pt.yPx });
          }
        }
        return;
      }
      if (d.mode === 'reorder') {
        this.showDropIndicator(null);
        if (d.insertAt != null) {
          const from = this.state.blocks.findIndex((b) => b.id === d.blockId);
          if (from >= 0) {
            let to = d.insertAt;
            if (to > from) to -= 1;
            if (to !== from) {
              this.mutate(() => {
                const [item] = this.state.blocks.splice(from, 1);
                this.state.blocks.splice(to, 0, item);
              });
              triggerHaptic(false);
            }
          }
        }
        return;
      }
      if (d.mode === 'float' || d.mode === 'resize') {
        this.showGuides(null, null);
        this.unsaved = true;
        this.renderRightPanel();
        this.renderMobileDrawer();
        this.scheduleSave();
      }
    };
    window.addEventListener('pointerup', finishDrag, { signal });
    window.addEventListener('pointercancel', finishDrag, { signal });

    // Keyboard shortcuts (Undo, Redo, Delete selected, Space to pan).
    this.root.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !e.target.matches('input,textarea,select,button')) {
        this.spaceDown = true;
      }
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z') {
        if (e.target.matches('input,textarea')) return;
        e.preventDefault();
        if (e.shiftKey) this.redo();
        else this.undo();
      } else if (mod && e.key.toLowerCase() === 'y') {
        if (e.target.matches('input,textarea')) return;
        e.preventDefault();
        this.redo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && !e.target.matches('input,textarea,select')) {
        if (this.selected?.kind === 'float') {
          e.preventDefault();
          this.deleteSelected();
        }
      }
    }, { signal });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') this.spaceDown = false;
    }, { signal });
    window.addEventListener('pagehide', () => this.saveDraft(), { signal });
  }

  selectedItem() {
    if (!this.selected?.id) return null;
    if (this.selected.kind === 'float') return this.state.floats.find((f) => f.id === this.selected.id) || null;
    return this.state.blocks.find((b) => b.id === this.selected.id) || null;
  }

  setPhoto(imageData, samplePhoto, message) {
    this.mutate(() => {
      this.state.imageData = imageData;
      this.state.samplePhoto = samplePhoto;
    });
    this.setStatus(message);
  }

  async uploadCover(file) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > MAX_IMAGE_SIZE) {
      return this.setStatus('Choose a JPG, PNG or WebP under 12 MB.');
    }
    try {
      const photo = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(photo.width, photo.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(photo.width * scale));
      canvas.height = Math.max(1, Math.round(photo.height * scale));
      canvas.getContext('2d').drawImage(photo, 0, 0, canvas.width, canvas.height);
      photo.close();
      const image = canvas.toDataURL('image/webp', 0.78);
      if (image.length >= 1500000) throw new Error('Too large');
      this.setPhoto(image, false, 'Cover image added to your draft.');
    } catch {
      this.setStatus('Could not load that image. Try a smaller JPG, PNG or WebP.');
    }
  }

  shareUrl() {
    const url = new URL(location.href);
    url.hash = '#cfg=' + encodeDraft(this.state);
    return url.href;
  }

  async share() {
    const url = this.shareUrl();
    const note = this.state.imageData ? ' Uploaded photos export inside HTML only.' : '';
    try {
      await navigator.clipboard.writeText(url);
      this.setStatus('Preview link copied.' + note);
    } catch {
      history.replaceState(history.state, '', url);
      this.setStatus('Preview link placed in your address bar.' + note);
    }
    triggerHaptic(true);
  }

  async download(button) {
    if (button) button.disabled = true;
    const draft = { ...this.state };
    const embedded = draft.imageData || (draft.samplePhoto ? await this.sampleCover(draft.type).ready : '');
    if (button) button.disabled = false;
    if (this.lifetime.signal.aborted) return;
    const html = renderStarterSite(draft, { imageSrc: embedded });
    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    const slug = draft.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    link.download = `${slug || 'starter-site'}.html`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    this.setStatus('Standalone HTML downloaded.');
    triggerHaptic(false);
  }

  send() {
    const s = this.state;
    const template = TEMPLATES[s.type];
    const sectionList = s.blocks.filter((b) => !b.hidden).map((b) => b.type).join(' → ');
    const hero = s.blocks.find((b) => b.type === 'hero');
    const brief = [
      `Project: ${s.name.trim() || template.name} · ${template.label}`,
      hero?.headline && `Headline: ${hero.headline}`,
      `Sections (${s.blocks.filter((b) => !b.hidden).length}): ${sectionList}`,
      s.floats.length && `Floating elements: ${s.floats.map((f) => `${f.kind}${f.text ? ` (${f.text})` : ''}`).join(', ')}`,
      `Style: ${PALETTES[s.palette].label}, ${FONTS[s.font].label}, ${s.radius}px radius`,
      `Interactive draft: ${this.shareUrl()}`,
    ].filter(Boolean).join('\n');
    if (this.onSend?.(brief, template.briefType)) this.setStatus('Draft attached to your project brief.');
    else location.href = `mailto:${SITE.email}?subject=${encodeURIComponent('New Mini-Figma site brief')}&body=${encodeURIComponent(brief)}`;
  }

  setStatus(message) {
    this.statusMessage = message;
    this.root.querySelectorAll('[data-mf-status]').forEach((el) => { el.textContent = message; });
  }

  destroy() {
    this.saveDraft();
    this.resizeObserver.disconnect();
    this.boardObserver.disconnect();
    clearTimeout(this.saveTimer);
    document.querySelectorAll('.mf-drag-ghost').forEach((g) => g.remove());
    this.lifetime.abort();
  }
}
