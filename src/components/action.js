export function renderAction({ label, href, attrs = '', inverted = false }) {
  const tag = href ? 'a' : 'button';
  const target = href ? `href="${href}" data-link` : 'type="button"';
  return `
    <${tag} class="editorial-action${inverted ? ' editorial-action--inverse' : ''}" ${target} ${attrs}>
      <span>${label}</span><span class="editorial-action_arrow" aria-hidden="true">→</span>
    </${tag}>`;
}
