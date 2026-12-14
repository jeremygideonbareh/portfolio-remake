import { mountWheelStage, renderWheelStage } from './wheel-stage.js';
import { playSleeveSound } from './audio.js';
import { gsap, ScrollTrigger } from '../motion/core.js';
import { WORK, CATEGORIES, assetUrl, shotUrl } from '../pages/helpers.js';
import { isReducedMotion } from '../motion/preferences.js';

const LABEL_COLORS = {
  '00': '#F53D17',
  '01': '#DFD9CE',
  '02': '#F53D17',
  '03': '#DFD9CE',
  '04': '#F4F1EA',
  '05': '#F4F1EA',
  '06': '#F53D17',
};

// The same images form the sun on the cover, the 7 collectible crate sleeves, and the vinyl discs.
const first = ['gntportraits', 'meghalaya-mun', 'dream-craft', 'ssajin-studio'];
export const films = [
  WORK.find((w) => w.shot === 'pariat-decors'),
  ...first.map((id) => WORK.find((w) => w.shot === id)),
  ...WORK.filter((w) => w.shot !== 'pariat-decors' && !first.includes(w.shot)),
];

export const EDITIONS = [
  {
    id: 'all',
    code: '00',
    title: 'All 59',
    films,
    atlasIndices: films.map((w) => WORK.indexOf(w)),
  },
  ...CATEGORIES.map(([id, title], idx) => {
    const list = films.filter((w) => w.cat === id);
    return {
      id,
      code: String(idx + 1).padStart(2, '0'),
      title,
      films: list,
      atlasIndices: list.map((w) => WORK.indexOf(w)),
    };
  }),
];

export const coverUrl = (w) => (first.includes(w.shot) ? assetUrl('images/edition/' + w.shot + '.webp') : shotUrl(w));
const rows = Math.ceil(WORK.length / 6);

export function rays(list = films) {
  const total = list.length;
  const angle = 360 / total;
  return list.map((w, i) => {
    const idx = WORK.indexOf(w);
    const x = (idx % 6) * 20;
    const y = (Math.floor(idx / 6) * 100) / (rows - 1);
    return `<span class="ray" data-film="${i}" style="--deg:${angle * i}deg;--phase:${(-3 * i / total).toFixed(4)}s;--blade:${Math.tan(Math.PI / total) * 94}%;--tx:${x}%;--ty:${y}%"><i></i></span>`;
  }).join('');
}

export function renderOrbit() {
  const ed0 = EDITIONS[0];
  return `<div class="orbital" data-mode="crate">
    <div class="crate-stage" role="region" aria-label="Vinyl record crate, ${EDITIONS.length} project editions" tabindex="0">
      <div class="crate-fallback" role="group" aria-label="Project categories">
        ${EDITIONS.map((ed, i) => `<button type="button" data-edition="${ed.code}" data-ed-index="${i}" aria-pressed="${i === 0}"><span>${ed.title}</span></button>`).join('')}
      </div>
    </div>

    <div class="crate-meta" aria-live="polite">
      <span class="crate-no">${ed0.code}</span>
      <span class="crate-title">${ed0.title}</span>
      <span class="crate-count">${ed0.films.length} tracks</span>
      <button type="button" class="crate-prompt" data-pull-record>Pull record</button>
    </div>

    <div class="crate-dots" role="group" aria-label="Records">
      ${EDITIONS.map((ed, i) => `<button type="button" data-dot-index="${i}" aria-label="${ed.title}" aria-pressed="${i === 0}">${ed.code}</button>`).join('')}
    </div>

    <div class="dial-slot"><div class="dial" aria-label="Project dial" role="slider" tabindex="0" aria-valuemin="1" aria-valuemax="${ed0.films.length}" aria-valuenow="1" aria-valuetext="${ed0.films[0].title}" aria-describedby="dial-hint">
      <div class="wheel" aria-hidden="true"><div class="rotor">${rays(ed0.films)}</div></div>
      <span class="needle" aria-hidden="true"></span>
      <div class="hub" aria-hidden="true">
        <span>Track</span>
        <b>01</b>
        <span data-hub-total>of ${ed0.films.length}</span>
      </div>
    </div></div>

    ${renderWheelStage()}
    <p id="dial-hint">Tap to lift <span>/</span> Drag to spin</p><span class="hover-title" aria-hidden="true"></span>

    <div class="docked-bar">
      <span class="docked-sleeve" data-edition="${ed0.code}" aria-hidden="true"></span>
      <span class="docked-badge">${ed0.code} · ${ed0.title} · ${ed0.films.length} tracks</span>
      <button type="button" class="crate-return" data-return-crate>← All records</button>
    </div>
  </div>`;
}

export function mountOrbit(root, selectFilm, on, feedback, { onEditionChange, previewLead } = {}) {
  const orbital = root.querySelector('.orbital');
  const crateStage = root.querySelector('.crate-stage');
  const crateNo = root.querySelector('.crate-no');
  const crateTitle = root.querySelector('.crate-title');
  const crateCount = root.querySelector('.crate-count');
  const pullBtn = root.querySelector('[data-pull-record]');
  const dotBtns = Array.from(root.querySelectorAll('[data-dot-index]'));
  const fallbackBtns = Array.from(root.querySelectorAll('.crate-fallback button'));
  const dockedSleeve = root.querySelector('.docked-sleeve');
  const dockedBadge = root.querySelector('.docked-badge');
  const returnCrateBtn = root.querySelector('[data-return-crate]');

  const dial = root.querySelector('.dial');
  const slot = dial.parentElement;
  const rotor = dial.querySelector('.rotor');
  const hub = dial.querySelector('.hub b');
  const hubTotal = dial.querySelector('[data-hub-total]');
  const label = root.querySelector('.hover-title');

  const motion = !isReducedMotion();
  let editionIndex = 0;
  let crateFocus = 0;
  let activeFilms = EDITIONS[0].films;
  let pieces = [...rotor.children];
  let current = 0;
  let position = 0;
  let drag;
  let hover;
  let crateDrag = null;
  let hoverPreviewTimer = null;
  const remembered = new Map(); // editionIndex -> last track index

  const state = {
    raised: 0,
    reveal: 1,
    current: 0,
    over: -1,
    rotation: 0,
    pointer: { x: 0, y: 0 },
    entry: 1,
    exit: 0,
    motion,
  };

  let wheel = null;
  let crate = null;
  let destroyed = false;

  const angle = () => 360 / activeFilms.length;
  const wrap = (v) => gsap.utils.wrap(0, activeFilms.length, v);

  const refresh = () => {
    state.rotation = Number(gsap.getProperty(rotor, 'rotation'));
    wheel?.request();
  };

  function updateCrateUI(idx, { preview = false } = {}) {
    const ed = EDITIONS[idx];
    if (!ed) return;
    crateFocus = idx;
    crateNo.textContent = ed.code;
    crateTitle.textContent = ed.title;
    crateCount.textContent = `${ed.films.length} tracks`;
    dotBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === idx)));
    fallbackBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === idx)));
    clearTimeout(hoverPreviewTimer);
    if (preview && orbital.dataset.mode === 'crate') {
      hoverPreviewTimer = setTimeout(() => {
        if (orbital.dataset.mode === 'crate' && !crate?.busy) {
          previewLead?.(ed.films[remembered.get(idx) || 0]);
        }
      }, 250);
    }
  }

  function applyEditionToWheel(idx) {
    editionIndex = idx;
    const ed = EDITIONS[idx];
    activeFilms = ed.films;
    rotor.innerHTML = rays(activeFilms);
    pieces = [...rotor.children];
    current = 0;
    position = 0;
    state.current = 0;
    state.over = -1;
    pieces[0]?.classList.add('current');
    dial.setAttribute('aria-valuemax', String(activeFilms.length));
    hubTotal.textContent = `of ${activeFilms.length}`;
    dockedSleeve.dataset.edition = ed.code;
    dockedBadge.textContent = `${ed.code} · ${ed.title} · ${activeFilms.length} tracks`;

    wheel?.setEdition(ed.atlasIndices, LABEL_COLORS[ed.code] || '#F53D17', '#f53d17');
    onEditionChange?.(activeFilms);
  }

  function extractEdition(idx, byPointer = false) {
    if (crate?.busy || stage.active) return;
    clearTimeout(hoverPreviewTimer);
    const ed = EDITIONS[idx];
    if (!ed) return;
    updateCrateUI(idx);
    playSleeveSound('pull');

    const handoff = () => {
      applyEditionToWheel(idx);
      const startTrack = Math.min(ed.films.length - 1, remembered.get(idx) || 0);
      selectFilm(startTrack, false, true);
      orbital.dataset.mode = 'docked';
      focusSlice();
      stage.open(null, byPointer, { fromCrate: true });
    };

    if (crate && motion) {
      crate.animatePull(idx, handoff);
    } else {
      handoff();
    }
  }

  function returnToCrate() {
    clearTimeout(hoverPreviewTimer);
    playSleeveSound('return');
    orbital.dataset.mode = 'crate';
    updateCrateUI(editionIndex);
    if (crate) {
      crate.animateReturn(editionIndex);
    }
    crateStage.focus({ preventScroll: true });
  }

  const triggers = motion ? [
    ScrollTrigger.create({
      trigger: slot,
      start: 'top bottom',
      end: () => (innerWidth > innerHeight ? 'center 71%' : 'center 62%'),
      onUpdate: (self) => {
        state.entry = self.progress;
        crate?.setEntry(self.progress);
        refresh();
      },
    }),
    ScrollTrigger.create({
      trigger: slot,
      start: 'center 24%',
      end: 'bottom top',
      onUpdate: (self) => {
        state.exit = self.progress;
        refresh();
      },
    }),
  ] : [];

  const nearby = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || destroyed) return;
    nearby.disconnect();
    const atlas = assetUrl('images/edition/atlas.webp');
    Promise.all([
      import('./project-wheel.js'),
      import('./vinyl-crate.js'),
    ]).then(([{ createWheel }, { createVinylCrate }]) => {
      if (destroyed) return;
      wheel = createWheel(dial, activeFilms.map((w) => WORK.indexOf(w)), atlas, state, WORK.length);
      crate = createVinylCrate(crateStage, EDITIONS, atlas, rows, {
        motion,
        onHover: (idx) => {
          playSleeveSound('flip');
          updateCrateUI(idx, { preview: true });
        },
      });
      crate?.setEntry(state.entry);
      refresh();
    }).catch(() => { /* HTML fallbacks remain fully interactive if WebGL cannot start. */ });
  }, { rootMargin: '120px 0px' });
  const startObserve = () => { if (!destroyed) nearby.observe(orbital); };
  if (document.body.classList.contains('is-loading')) {
    document.addEventListener('cover-ready', startObserve, { once: true });
  } else {
    startObserve();
  }

  function focusSlice(i = -1, x = 0, y = 0) {
    const ray = pieces[i];
    if (ray !== hover) {
      hover?.classList.remove('over');
      hover = ray;
      hover?.classList.add('over');
      state.over = ray ? i : -1;
      label.textContent = ray && activeFilms[i] ? activeFilms[i].title : '';
    }
    if (motion) state.pointer = { x, y };
    wheel?.request();
  }
  pieces[0]?.classList.add('current');

  const rotateTo = gsap.quickTo(rotor, 'rotation', { duration: 0.65, ease: 'power3.out', onUpdate: refresh });
  const rotate = (n, instant = false) => {
    const deg = -angle() * n;
    if (!motion || instant) {
      rotateTo.tween.pause();
      gsap.set(rotor, { rotation: deg });
      refresh();
    } else {
      rotateTo(deg, Number(gsap.getProperty(rotor, 'rotation')));
    }
  };

  function sync(index, live = false) {
    const total = activeFilms.length;
    const safe = gsap.utils.wrap(0, total, index);
    const delta = gsap.utils.wrap(-total / 2, total / 2, safe - current);
    position += delta;
    pieces[current]?.classList.remove('current');
    pieces[safe]?.classList.add('current');
    current = state.current = safe;
    remembered.set(editionIndex, safe);
    if (!live) focusSlice();
    dial.setAttribute('aria-valuenow', String(safe + 1));
    dial.setAttribute('aria-valuetext', activeFilms[safe]?.title || '');
    hub.textContent = String(safe + 1).padStart(2, '0');
    if (!live) {
      rotate(position);
      if (motion) gsap.fromTo(hub, { scale: 0.78 }, { scale: 1, duration: 0.46, ease: 'back.out(1.8)', overwrite: true });
    }
  }

  function atPointer(e, rect) {
    const x = e.clientX - rect.x - rect.width / 2;
    const y = e.clientY - rect.y - rect.height / 2;
    const hit = wheel?.hit(e);
    if (hit != null) return hit;
    if (Math.hypot(x, y) < rect.width * 0.225 || Math.hypot(x, y) > rect.width * 0.52) return null;
    return wrap(Math.round(((Math.atan2(x, -y) * 180) / Math.PI - Number(gsap.getProperty(rotor, 'rotation'))) / angle()));
  }

  const stage = mountWheelStage({
    root,
    dial,
    getFilms: () => activeFilms,
    coverUrl,
    state,
    on,
    select: selectFilm,
    feedback,
    refresh,
    hit: (e) => wheel?.hit(e),
    kickWave: (amt) => wheel?.kickWave(amt),
    onReturnCrate: returnToCrate,
    onLanded: () => { orbital.dataset.mode = 'docked'; },
    read: () => ({ position, index: current }),
    move(value) {
      rotate(value, true);
      if (wrap(Math.round(value)) !== current) selectFilm(Math.round(value), true);
    },
  });

  function lift(hit, byPointer = false) {
    focusSlice();
    stage.open(hit, byPointer);
  }

  // --- Crate Interactions (Desktop hover + Phone thumb scrub + Keyboard + Buttons) ---
  on(crateStage, 'pointermove', (e) => {
    if (orbital.dataset.mode !== 'crate' || !crate || crate.busy) return;
    const r = crateStage.getBoundingClientRect();
    const nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    const ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    crate.setPointer(nx, ny);
    if (crateDrag && e.pointerId === crateDrag.id) {
      const dx = e.clientX - crateDrag.x;
      const dy = e.clientY - crateDrag.y;
      if (!crateDrag.moved) {
        if (Math.abs(dy) > Math.abs(dx) * 1.15) return; // keep native vertical scroll free on phones!
        if (Math.abs(dx) < 8) return;
        crateDrag.moved = true;
        crateStage.classList.add('held');
      }
      const next = gsap.utils.clamp(0, EDITIONS.length - 1, Math.round(crateDrag.origin - dx / 40));
      if (next !== crateFocus) {
        crate.setActive(next);
        playSleeveSound('flip');
        updateCrateUI(next, { preview: true });
      }
      return;
    }
    if (e.pointerType === 'mouse') {
      const hit = crate.pickAt(e);
      crate.setHovered(hit);
    }
  });

  on(crateStage, 'pointerleave', () => {
    if (!crate) return;
    crate.setHovered(-1);
    crate.setPointer(0, 0);
  });

  on(crateStage, 'pointerdown', (e) => {
    if (orbital.dataset.mode !== 'crate' || !crate || crate.busy || e.button !== 0 || !e.isPrimary) return;
    if (e.target.closest('.crate-fallback button')) return;
    const hit = crate.pickAt(e);
    crateDrag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      origin: crateFocus,
      hit,
      moved: false,
      touch: e.pointerType !== 'mouse',
    };
    crateStage.setPointerCapture(e.pointerId);
  });

  function endCratePointer(e) {
    if (!crateDrag || e.pointerId !== crateDrag.id) return;
    const { hit, moved, touch } = crateDrag;
    crateDrag = null;
    crateStage.classList.remove('held');
    if (e.type !== 'pointerup' || moved) return;
    const targetIdx = hit >= 0 ? hit : crateFocus;
    if (touch && targetIdx !== crateFocus) {
      // On touch, tapping another visible sleeve raises it first; tapping the raised sleeve pulls it!
      crate?.setActive(targetIdx);
      playSleeveSound('flip');
      updateCrateUI(targetIdx, { preview: true });
      return;
    }
    extractEdition(targetIdx, true);
  }
  on(crateStage, 'pointerup', endCratePointer);
  on(crateStage, 'pointercancel', endCratePointer);
  on(crateStage, 'lostpointercapture', endCratePointer);

  on(crateStage, 'keydown', (e) => {
    if (orbital.dataset.mode !== 'crate') return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      extractEdition(crateFocus, false);
      return;
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = (crateFocus + 1) % EDITIONS.length;
      crate?.setActive(next);
      playSleeveSound('flip');
      updateCrateUI(next, { preview: true });
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = (crateFocus - 1 + EDITIONS.length) % EDITIONS.length;
      crate?.setActive(next);
      playSleeveSound('flip');
      updateCrateUI(next, { preview: true });
    }
  });

  on(pullBtn, 'click', () => extractEdition(crateFocus, true));
  on(returnCrateBtn, 'click', returnToCrate);

  dotBtns.forEach((btn, i) => {
    on(btn, 'click', () => {
      if (i === crateFocus && orbital.dataset.mode === 'crate') {
        extractEdition(i, true);
      } else {
        crate?.setActive(i);
        playSleeveSound('flip');
        updateCrateUI(i, { preview: true });
      }
    });
  });

  fallbackBtns.forEach((btn, i) => {
    on(btn, 'click', () => {
      if (i === crateFocus) extractEdition(i, true);
      else {
        playSleeveSound('flip');
        updateCrateUI(i, { preview: true });
      }
    });
  });

  // --- Docked Vinyl Wheel Interactions (identical to before!) ---
  on(dial, 'pointerdown', (e) => {
    if (stage.active || orbital.dataset.mode !== 'docked' || e.button !== 0 || !e.isPrimary) return;
    const rect = dial.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      rect,
      hit: atPointer(e, rect),
      origin: position,
      angle: Math.atan2(y, x),
      velocity: 0,
      lastTime: e.timeStamp,
      moved: false,
      amount: 0,
      touch: e.pointerType !== 'mouse',
    };
    focusSlice();
    dial.setPointerCapture(e.pointerId);
    dial.classList.add('held');
  });

  on(dial, 'pointermove', (e) => {
    if (stage.active || orbital.dataset.mode !== 'docked') return;
    if (!drag) {
      if (e.pointerType !== 'mouse') return;
      const rect = dial.getBoundingClientRect();
      focusSlice(atPointer(e, rect) ?? -1, (2 * (e.clientX - rect.left)) / rect.width - 1, (2 * (e.clientY - rect.top)) / rect.height - 1);
      return;
    }
    if (e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved) {
      const dy = e.clientY - drag.y;
      if (drag.touch && Math.abs(dy) > Math.abs(dx)) return;
      if (Math.hypot(dx, dy) < (drag.touch ? 9 : 5)) return;
    }
    drag.moved = true;
    const rect = drag.rect;
    if (drag.touch || drag.hit === null) {
      const amount = -dx / Math.max(28, rect.width * 0.083);
      const dt = Math.max(8, e.timeStamp - drag.lastTime);
      drag.velocity = drag.velocity * 0.32 + 0.68 * ((amount - drag.amount) / dt);
      drag.lastTime = e.timeStamp;
      drag.amount = amount;
    } else {
      const next = Math.atan2(e.clientY - rect.top - rect.height / 2, e.clientX - rect.left - rect.width / 2);
      const change = next - drag.angle;
      drag.amount -= ((Math.atan2(Math.sin(change), Math.cos(change)) * 180) / Math.PI) / angle();
      drag.angle = next;
    }
    const n = drag.origin + drag.amount;
    rotate(n, true);
    if (wrap(Math.round(n)) !== current) selectFilm(Math.round(n), true);
  });

  function endDial(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const { hit, moved, touch, velocity, lastTime } = drag;
    const fling = motion && touch && moved && e.type === 'pointerup' && e.timeStamp - lastTime < 70
      ? Math.round(gsap.utils.clamp(-3, 3, velocity * 56)) : 0;
    dial.classList.remove('held');
    drag = null;
    if (e.type === 'pointerup' && !moved) lift(hit, true);
    else if (moved) selectFilm(current + fling);
  }
  on(dial, 'pointerleave', () => focusSlice());
  on(dial, 'pointerup', endDial);
  on(dial, 'pointercancel', endDial);
  on(dial, 'lostpointercapture', endDial);
  on(dial, 'click', (e) => { if (!stage.active && orbital.dataset.mode === 'docked' && e.detail === 0) lift(); });
  on(dial, 'keydown', (e) => {
    if (stage.active || orbital.dataset.mode !== 'docked') return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); lift(); return; }
    const total = activeFilms.length;
    const keys = { ArrowUp: 1, ArrowDown: -1, ArrowLeft: -1, ArrowRight: 1, PageUp: 5, PageDown: -5, Home: -current, End: total - 1 - current };
    if (!Object.hasOwn(keys, e.key)) return;
    e.preventDefault();
    selectFilm(current + keys[e.key]);
  });

  return {
    sync,
    extractEdition,
    returnToCrate,
    destroy: () => {
      destroyed = true;
      clearTimeout(hoverPreviewTimer);
      stage.destroy();
      nearby.disconnect();
      triggers.forEach((t) => t.kill());
      wheel?.dispose();
      crate?.dispose();
      rotateTo.tween.kill();
      gsap.killTweensOf([rotor, hub]);
    },
  };
}
