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
