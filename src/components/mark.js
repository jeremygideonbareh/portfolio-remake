/* Original Geometric Mark & Rotating Circular Ring for Jeremy Bareh */

export const MARK_SVG = '<svg viewBox="-26 -26 52 52" width="100%" height="100%" aria-hidden="true">'+Array.from({length:6},(_,i)=>'<path transform="rotate('+i*30+')" stroke="currentColor" stroke-width="5.6" d="M0 -25V25"/>').join('')+'</svg>';

export const RING_SVG = `
<svg viewBox="0 0 136 136" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <path id="hud-ring-path" d="M 68,68 m -54,0 a 54,54 0 1,1 108,0 a 54,54 0 1,1 -108,0" />
  </defs>
  <text fill="currentColor" font-family="Archivo Variable, sans-serif" font-size="7.6" font-weight="700" letter-spacing="2.35">
    <textPath href="#hud-ring-path">JEREMY BAREH • FOUNDER OF NOVARK •</textPath>
  </text>
</svg>`;
