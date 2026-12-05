import { FONTS, PALETTES, SITE } from './config.js';
import { actionUrl, decodeDraft, encodeDraft, normalizeDraft, readItems, renderStarterSite, TEMPLATE_FIELDS, TEMPLATES, TEXT_LIMITS, templateValue } from './starter-site.js';

const DRAFT_KEY = 'jeremy-starter-site-v2';
const MAX_IMAGE_SIZE = 12 * 1024 * 1024;
const radio = (name, value, label) => `<label class="config-chip"><input type="radio" name="${name}" value="${value}"><span>${label}</span></label>`;
const radioGroup = (name, label, choices) => `<fieldset class="builder-group"><legend class="l1">${label}</legend><div class="config-chips">${choices.map(([id, nameLabel]) => radio(name, id, nameLabel)).join('')}</div></fieldset>`;
const field = (key, label, { multiline = false, placeholder = '', describedBy = '' } = {}) => `
  <label class="jb-field">
    <span class="l1">${label}</span>
    ${multiline ? `<textarea name="${key}" rows="3" maxlength="${TEXT_LIMITS[key]}" placeholder="${placeholder}"></textarea>` : `<input type="text" name="${key}" maxlength="${TEXT_LIMITS[key]}" placeholder="${placeholder}"${describedBy ? ` aria-describedby="${describedBy}"` : ''}>`}
  </label>`;

export function renderConfigurator() {
  const swatches = Object.entries(PALETTES).map(([id, p]) => `
    <label class="swatch" title="${p.label}">
      <input type="radio" name="palette" value="${id}">
      <span class="swatch__chip" style="--a:${p.bg};--b:${p.accent};--c:${p.ink}" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="swatch__name">${p.label}</span>
    </label>`).join('');
  return `
    <div class="config-studio" data-config-studio>
      <header class="builder-heading">
        <div class="builder-intro">
          <h3 class="h3" id="builder-title">Build your own site</h3>
          <p class="p1">Make a one-page starter with your content, then share the draft or download it as HTML.</p>
        </div>
        <div class="builder-publish">
          <div class="config-actions">
            <button type="button" class="builder-primary" data-action="download">Download HTML</button>
            <button type="button" class="builder-secondary" data-action="share">Copy preview link</button>
          </div>
          <p class="p2" data-cfg-status role="status"></p>
        </div>
      </header>
      <div class="config-studio_stage" id="builder-preview" tabindex="-1">
        <div class="builder-toolbar">
          <span class="l1">Live preview</span>
          <div class="builder-toggle" role="group" aria-label="Preview screen size">
            <button type="button" data-builder-view="desktop" aria-pressed="true">Desktop</button>
            <button type="button" data-builder-view="phone" aria-pressed="false">Phone</button>
          </div>
        </div>
        <div class="builder-viewport" data-lenis-prevent>
          <iframe class="builder-frame" title="Live website preview" sandbox referrerpolicy="no-referrer"></iframe>
        </div>
        <p class="p2 text-muted" data-cfg-summary></p>
      </div>
      <form id="cfg" class="config-studio_form" aria-labelledby="builder-title">
        <div class="builder-toolbar">
          <div class="builder-toggle" role="group" aria-label="Editor panel">
            <button type="button" data-builder-tab="content" aria-pressed="true" aria-controls="builder-content">Content</button>
            <button type="button" data-builder-tab="design" aria-pressed="false" aria-controls="builder-design">Design</button>
          </div>
          <button type="button" class="builder-jump" data-action="preview">View preview</button>
        </div>
        <div class="builder-fields" id="builder-content" data-builder-panel="content">
  <label class="jb-field">
            <span class="l1">Starter template</span>
            <select name="type">${Object.entries(TEMPLATES).map(([id, template]) => `<option value="${id}">${template.label}</option>`).join('')}</select>
          </label>
          ${field('name', 'Site name')}
          ${field('headline', 'Headline')}
          ${field('description', 'Introduction', { multiline: true })}
          <div class="builder-pair">
            ${field('buttonLabel', 'Main button text')}
            ${field('buttonUrl', 'Link or email', { placeholder: 'https://… or you@example.com', describedBy: 'builder-link-error' })}
          </div>
          <p class="p2 builder-error" id="builder-link-error" hidden>Enter a web address, email, or phone link such as tel:+919876543210.</p>
          <details class="builder-details">
            <summary>Page sections</summary>
            <div class="builder-fields">
              <label class="builder-check"><input type="checkbox" name="showItems"><span data-builder-section-label>Featured products</span></label>
              <label class="jb-field">
                <span class="l1">Section entries</span>
                <textarea name="items" rows="4" maxlength="${TEXT_LIMITS.items}" aria-describedby="builder-entries-hint"></textarea>
                <small class="p2" id="builder-entries-hint">Up to six entries, one per line. Use a vertical bar to add a description.</small>
              </label>
              <label class="builder-check"><input type="checkbox" name="showAbout">About section</label>
              ${field('about', 'About text', { multiline: true })}
            </div>
          </details>
          <details class="builder-details">
            <summary>Cover image</summary>
            <div class="builder-fields">
              <label class="builder-dropzone" data-builder-dropzone>
                <input class="sr-only" type="file" name="cover" accept="image/jpeg,image/png,image/webp" aria-label="Upload a cover photo" aria-describedby="builder-photo-note">
                <span class="builder-dropzone_icon" aria-hidden="true">↑</span>
                <span><strong>Choose a cover photo</strong><small>Or drop a JPG, PNG or WebP here</small></span>
              </label>
              ${field('imageAlt', 'Image description', { placeholder: 'Describe the image for screen readers' })}
              <div class="builder-photo-actions">
                <button type="button" data-action="remove-cover">Remove image</button>
                <button type="button" data-action="sample-cover">Use sample image</button>
              </div>
              <p class="p2" id="builder-photo-note" data-builder-photo-note>JPG, PNG or WebP up to 12 MB.</p>
              <p class="p2" data-builder-photo-status role="status"></p>
            </div>
          </details>
        </div>
        <div class="builder-fields" id="builder-design" data-builder-panel="design" hidden>
          <fieldset class="builder-group"><legend class="l1">Palette</legend><div class="swatches">${swatches}</div></fieldset>
          ${radioGroup('font', 'Typography', Object.entries(FONTS).map(([id, value]) => [id, value.label]))}
          ${radioGroup('layout', 'Layout', [['split', 'Split'], ['centered', 'Centered'], ['editorial', 'Editorial']])}
          ${radioGroup('motion', 'Export motion', [['calm', 'Still'], ['lively', 'Gentle'], ['max', 'Photo and text']])}
          <label class="jb-field">
            <span class="l1">Corner radius</span>
            <span class="builder-range"><input type="range" name="radius" min="0" max="32"><output name="radiusOut" class="l1"></output></span>
          </label>
        </div>
        <div class="builder-export">
          <div class="config-actions">
            <button type="button" class="builder-secondary" data-action="send">Send project brief</button>
          </div>
          <p class="p2 text-muted" data-builder-draft>Edits are saved on this device.</p>
        </div>
      </form>
    </div>`;
}

export class Configurator {
  constructor(root, { onSend, samplePhotoUrl }) {
    this.root = root;
    this.form = root.querySelector('#cfg');
    this.frame = root.querySelector('.builder-frame');
    this.viewport = root.querySelector('.builder-viewport');
    this.onSend = onSend;
    this.samplePhotoUrl = samplePhotoUrl;
    this.sampleCovers = new Map();
    this.lifetime = new AbortController();
    const shared = decodeDraft(location.hash);
    this.state = shared ?? this.readLocalDraft();
    this.syncForm();
    this.setView(this.viewport.clientWidth < 560 ? 'phone' : 'desktop');
    this.previewObserver = new ResizeObserver(() => this.sizeDesktopPreview());
    this.previewObserver.observe(this.viewport);
    this.render();
    this.bind();
  }

  readLocalDraft() {
    try { return normalizeDraft(JSON.parse(localStorage.getItem(DRAFT_KEY))); }
    catch { return normalizeDraft(); }
  }

  saveDraft() {
    if (!this.unsaved) return;
    const draftMessage = this.root.querySelector('[data-builder-draft]');
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(this.state));
      this.unsaved = false;
      draftMessage.textContent = 'Draft saved on this device.';
    } catch {
      draftMessage.textContent = 'This browser could not save the draft. Copy a link or download your site.';
    }
  }

  syncForm() {
    const { elements } = this.form;
    for (const key of [...Object.keys(TEXT_LIMITS), 'type', 'palette', 'font', 'layout', 'motion', 'radius']) elements.namedItem(key).value = this.state[key];
    for (const key of ['showItems', 'showAbout']) elements.namedItem(key).checked = this.state[key];
  }

  bind() {
    const { signal } = this.lifetime;
    const actions = {
      download: (button) => this.download(button),
      share: () => this.share(),
      send: () => this.send(),
      preview: () => this.root.querySelector('#builder-preview').focus(),
      'remove-cover': () => this.setPhoto('', false, 'Cover image removed.'),
      'sample-cover': () => this.setPhoto('', true, 'Sample cover added.'),
    };
    this.root.addEventListener('click', (event) => {
      const button = event.target.closest('button');
      if (!button) return;
      const { builderView, builderTab, action } = button.dataset;
      if (builderView) this.setView(builderView);
      if (builderTab) {
        this.root.querySelectorAll('[data-builder-tab]').forEach((item) => item.setAttribute('aria-pressed', item === button));
        this.root.querySelectorAll('[data-builder-panel]').forEach((panel) => { panel.hidden = panel.dataset.builderPanel !== builderTab; });
      }
      actions[action]?.(button);
    }, { signal });
    this.form.addEventListener('submit', (event) => event.preventDefault(), { signal });
    this.form.addEventListener('input', (event) => {
      const { name, type, value, checked } = event.target;
      if (!Object.hasOwn(this.state, name)) return;
      if (name === 'type') {
        for (const key of TEMPLATE_FIELDS) {
          if (this.state[key] === templateValue(this.state.type, key)) this.state[key] = templateValue(value, key);
        }
      }
      this.state[name] = type === 'range' ? event.target.valueAsNumber : type === 'checkbox' ? checked : value;
      if (name === 'type') this.syncForm();
      this.changed();
    }, { signal });
    const dropzone = this.root.querySelector('[data-builder-dropzone]');
    this.form.elements.cover.addEventListener('change', (event) => this.uploadCover(event.target.files[0]), { signal });
    dropzone.addEventListener('dragover', (event) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      dropzone.classList.add('is-dragging');
    }, { signal });
    dropzone.addEventListener('dragleave', (event) => {
      if (!dropzone.contains(event.relatedTarget)) dropzone.classList.remove('is-dragging');
    }, { signal });
    dropzone.addEventListener('drop', (event) => {
      event.preventDefault();
      dropzone.classList.remove('is-dragging');
      this.uploadCover(event.dataTransfer.files[0]);
    }, { signal });
    window.addEventListener('pagehide', () => this.saveDraft(), { signal });
  }

  setView(view) {
    this.viewport.dataset.view = view;
    this.sizeDesktopPreview();
    this.root.querySelectorAll('[data-builder-view]').forEach((button) => button.setAttribute('aria-pressed', button.dataset.builderView === view));
  }

  sizeDesktopPreview() {
    const width = this.viewport.clientWidth;
    const scale = width / 880;
    this.viewport.classList.toggle('is-scaled', width > 0 && width < 560);
    if (scale > 0) {
      this.viewport.style.setProperty('--desktop-scale', scale);
      this.viewport.style.setProperty('--desktop-height', `${Math.ceil(this.viewport.clientHeight / scale)}px`);
    }
  }

  changed() {
    if (/^#cfg=/.test(location.hash)) history.replaceState(history.state, '', '#build-yours');
    this.unsaved = true;
    clearTimeout(this.previewTimer);
    clearTimeout(this.saveTimer);
    this.previewTimer = setTimeout(() => this.render(), 100);
    this.saveTimer = setTimeout(() => this.saveDraft(), 320);
  }

  sampleCover(type) {
    if (this.sampleCovers.has(type)) return this.sampleCovers.get(type);
    const cover = { data: '' };
    cover.ready = (async () => {
      try {
        const response = await fetch(this.samplePhotoUrl(TEMPLATES[type].photo), { signal: this.lifetime.signal });
        if (!response.ok) return '';
        const blob = await response.blob();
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

  render() {
    const s = this.state;
    const cover = s.samplePhoto && !s.imageData ? this.sampleCover(s.type) : null;
    if (cover && !cover.data && this.previewCover !== cover) {
      cover.ready.then((data) => {
        if (data && this.previewCover === cover && !this.lifetime.signal.aborted) this.render();
      });
    }
    this.previewCover = cover;
    this.frame.srcdoc = renderStarterSite(s, { imageSrc: s.imageData || cover?.data, preview: true });
    this.form.elements.radiusOut.value = `${s.radius}px`;
    this.root.querySelector('[data-builder-section-label]').textContent = TEMPLATES[s.type].sectionTitle;
    this.root.querySelector('[data-cfg-summary]').textContent = `${TEMPLATES[s.type].label} · ${PALETTES[s.palette].label} · ${FONTS[s.font].label}`;
    this.root.querySelector('[data-builder-photo-note]').textContent = s.imageData ?
      'Your uploaded photo is saved on this device and included in the HTML download.' : 'JPG, PNG or WebP up to 12 MB.';
    this.validateLink();
  }

  validateLink() {
    const error = !!this.state.buttonUrl.trim() && !actionUrl(this.state.buttonUrl);
    this.form.elements.buttonUrl.setAttribute('aria-invalid', error);
    this.root.querySelector('#builder-link-error').hidden = !error;
    return !error;
  }

  setPhoto(imageData, samplePhoto, message) {
    this.photoRequest = null;
    Object.assign(this.state, { imageData, samplePhoto, imageAlt: '' });
    this.form.elements.cover.value = '';
    this.form.elements.imageAlt.value = '';
    this.photoStatus(message);
    this.changed();
  }

  async uploadCover(file) {
    const control = this.form.elements.cover;
    if (!file) return;
    const request = Symbol();
    this.photoRequest = request;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > MAX_IMAGE_SIZE) {
      this.photoStatus('Choose a JPG, PNG or WebP under 12 MB.');
      control.value = '';
      return;
    }
    try {
      const photo = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(photo.width, photo.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(photo.width * scale));
      canvas.height = Math.max(1, Math.round(photo.height * scale));
      canvas.getContext('2d').drawImage(photo, 0, 0, canvas.width, canvas.height);
      photo.close();
      const image = canvas.toDataURL('image/webp', .78);
      if (image.length >= 1500000) throw new Error('Photo is too large to save.');
      if (this.photoRequest !== request) return;
      this.setPhoto(image, false, 'Cover image added.');
    } catch {
      if (this.photoRequest === request) {
        this.photoStatus('That photo could not be loaded. Try a smaller JPG, PNG or WebP.');
        control.value = '';
      }
    }
  }

  shareUrl() {
    const url = new URL(location.href);
    url.hash = '#cfg=' + encodeDraft(this.state);
    return url.href;
  }

  async share() {
    const url = this.shareUrl();
    const photoNote = this.state.imageData ? ' Uploaded photos are included in the HTML download only.' : '';
    try {
      await navigator.clipboard.writeText(url);
      this.status('Preview link copied.' + photoNote);
    } catch {
      history.replaceState(history.state, '', url);
      this.status('Copy the preview link from your address bar.' + photoNote);
    }
  }

  async download(button) {
    if (!this.validateLink()) {
      this.root.querySelector('[data-builder-tab="content"]').click();
      this.form.elements.buttonUrl.focus();
      this.status('Fix or clear the main button link to download.');
      return;
    }
    button.disabled = true;
    const draft = { ...this.state };
    const embedded = draft.imageData || (draft.samplePhoto ? await this.sampleCover(draft.type).ready : '');
    button.disabled = false;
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
    this.status(draft.samplePhoto && !embedded ?
      'HTML downloaded. The sample photo was unavailable.' : 'HTML downloaded. Open the file in any browser.');
  }

  send() {
    const s = this.state;
    const template = TEMPLATES[s.type];
    const brief = [
      `Project: ${s.name.trim() || template.name} · ${template.label}`,
      `Headline: ${s.headline.trim() || templateValue(s.type, 'headline')}`,
      s.description && `Introduction: ${s.description}`,
      actionUrl(s.buttonUrl) && `Main button: ${s.buttonLabel || 'Get in touch'} (${actionUrl(s.buttonUrl)})`,
      s.showItems && readItems(s.items).length && `${template.sectionTitle}: ${readItems(s.items).map((item) => item.title).join(', ')}`,
      s.showAbout && s.about && `About: ${s.about}`,
      `Design: ${PALETTES[s.palette].label}, ${FONTS[s.font].label}, ${s.layout} layout`,
      `Preview: ${this.shareUrl()}`,
    ].filter(Boolean).join('\n');
    if (this.onSend?.(brief, template.briefType)) this.status('Your starter is attached as a link in the project brief.');
    else location.href = `mailto:${SITE.email}?subject=${encodeURIComponent('New project brief')}&body=${encodeURIComponent(brief)}`;
  }

  status(message) {
    this.root.querySelector('[data-cfg-status]').textContent = message;
  }

  photoStatus(message) {
    this.root.querySelector('[data-builder-photo-status]').textContent = message;
  }

  destroy() {
    this.saveDraft();
    this.photoRequest = null;
    this.previewObserver.disconnect();
    clearTimeout(this.previewTimer);
    clearTimeout(this.saveTimer);
    this.lifetime.abort();
  }
}
