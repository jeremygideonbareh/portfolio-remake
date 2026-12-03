/* Original Geometric Mark & Rotating Circular Ring for Jeremy Bareh */

export const MARK_SVG = `
<svg viewBox="0 0 40 40" width="100%" height="100%" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <path d="M9 32V17a11 11 0 0 1 22 0v15" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
  <path d="M15 32V19a5 5 0 0 1 10 0v13" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
  <circle cx="20" cy="18" r="2.2" fill="currentColor"/>
</svg>`;

export const RING_SVG = `
<svg viewBox="0 0 136 136" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <path id="hud-ring-path" d="M 68,68 m -54,0 a 54,54 0 1,1 108,0 a 54,54 0 1,1 -108,0" />
  </defs>
  <text fill="currentColor" font-family="Archivo Variable, sans-serif" font-size="7.6" font-weight="700" letter-spacing="2.35">
    <textPath href="#hud-ring-path">JEREMY BAREH • WEBSITES • STORES • APPS •</textPath>
  </text>
</svg>`;

export function renderCircleButton({ label, href = null, attrs = '', extraClass = '' }) {
  const tag = href
    ? `<a href="${href}" data-link class="btn-circle_link" ${attrs} aria-label="${label}"></a>`
    : `<button type="button" class="btn-circle_link" ${attrs} aria-label="${label}"></button>`;
  return `
    <div class="btn-circle ${extraClass}" data-magnetic-btn data-hover-btn-circle data-assert="btn-circle">
      <div class="btn-circle_bg" data-magnetic-inner>
        <svg data-circle viewBox="0 0 208 208" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <circle data-arc cx="104" cy="104" r="103.5" stroke="currentColor" stroke-width="1" fill="none" transform="rotate(-150 104 104)" />
          <circle data-arc cx="104" cy="104" r="103.5" stroke="currentColor" stroke-width="1" fill="none" transform="rotate(30 104 104)" />
          <circle cx="104" cy="104" r="103.5" stroke="currentColor" stroke-opacity="0.32" stroke-width="1" fill="none" />
        </svg>
      </div>
      <span class="btn-circle_label l1" data-magnetic-inner>${label}</span>
      ${tag}
    </div>
  `;
}
