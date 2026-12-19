// Tooltips for the whole site: any element with a title (icon buttons in the header, the
// preview's colour and shape buttons, the connection map's controls) shows its text in an
// inverted bubble instead of the browser's native tooltip.
// - Mouse: after a short delay on hover. Keyboard: at once on focus. Touch: never (the
//   label is already read out via aria-label, and a tap must not leave a bubble behind).
// - WCAG 1.4.13: the bubble can be hovered, Escape dismisses it, it stays until the pointer
//   or focus leaves.
// Titles set later (theme toggle, play/pause) are picked up by a MutationObserver.
const DELAY_MS = 450;
const GAP = 8;
const tip = document.createElement('div');
tip.className = 'site-tooltip';
tip.id = 'site-tooltip';
tip.setAttribute('role', 'tooltip');
tip.hidden = true;
document.body.append(tip);

let owner = null;
let timer = 0;

// title -> data-tooltip, so the native tooltip does not appear as well. The text stays the
// accessible name (aria-label) or, if the element already has another name, its description.
function adopt(el) {
  const text = el.getAttribute('title');
  if (!text) return;
  el.removeAttribute('title');
  el.dataset.tooltip = text;
  if (!el.hasAttribute('aria-label') && !el.textContent.trim() && !el.querySelector('[aria-label]')) el.setAttribute('aria-label', text);
  if (owner === el) place(el);
}
const scan = (root) => {
  if (root.nodeType !== 1) return;
  // iframe titles are their accessible name, not a hint: leave them alone.
  const skip = (el) => el.closest('svg') || el.tagName === 'IFRAME';
  if (root.hasAttribute('title') && !skip(root)) adopt(root);
  for (const el of root.querySelectorAll('[title]')) if (!skip(el)) adopt(el);
};
scan(document.body);
new MutationObserver((records) => {
  for (const r of records) {
    if (r.type === 'attributes') { if (r.target.hasAttribute('title') && r.target.tagName !== 'IFRAME') adopt(r.target); }
    else for (const n of r.addedNodes) scan(n);
  }
}).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['title'] });

function place(el) {
  const label = el.getAttribute('aria-label');
  tip.textContent = el.dataset.tooltip;
  // Announce as a description only when it adds something to the name.
  if (label !== el.dataset.tooltip) el.setAttribute('aria-describedby', tip.id);
  tip.hidden = false;
  const b = el.getBoundingClientRect(), t = tip.getBoundingClientRect();
  const W = document.documentElement.clientWidth, H = document.documentElement.clientHeight;
  const below = b.bottom + GAP + t.height <= H || b.top - GAP - t.height < 0;
  const top = below ? b.bottom + GAP : b.top - GAP - t.height;
  const left = Math.min(W - t.width - GAP, Math.max(GAP, b.left + b.width / 2 - t.width / 2));
  tip.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
}
function show(el, wait) {
  clearTimeout(timer);
  if (owner && owner !== el) hide();
  owner = el;
  timer = setTimeout(() => owner === el && el.isConnected && place(el), wait ? DELAY_MS : 0);
}
function hide() {
  clearTimeout(timer);
  if (owner?.getAttribute('aria-describedby') === tip.id) owner.removeAttribute('aria-describedby');
  owner = null;
  tip.hidden = true;
}
const target = (e) => e.target.closest?.('[data-tooltip]');

document.addEventListener('pointerover', (e) => {
  if (e.pointerType !== 'mouse') return;
  const el = target(e);
  if (el && el !== owner) show(el, true);
});
document.addEventListener('pointerout', (e) => {
  if (!owner || e.pointerType !== 'mouse') return;
  const to = e.relatedTarget;
  if (to && (owner.contains(to) || tip.contains(to))) return;
  if (tip.contains(e.target) && to && owner.contains(to)) return;
  hide();
});
tip.addEventListener('pointerleave', (e) => { if (owner && !owner.contains(e.relatedTarget)) hide(); });
document.addEventListener('focusin', (e) => {
  const el = target(e);
  if (el && el.matches(':focus-visible')) show(el, false);
  else if (owner) hide();
});
document.addEventListener('focusout', (e) => { if (owner && e.target === owner) hide(); });
document.addEventListener('pointerdown', () => owner && hide(), true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && owner) hide(); });
addEventListener('scroll', () => owner && hide(), { capture: true, passive: true });
addEventListener('resize', () => owner && hide());

// Height of the sticky header, for in-page anchors (scroll-padding-top in site.css).
const header = document.querySelector('[data-ds-header]');
if (header) new ResizeObserver(() => document.documentElement.style.setProperty('--site-header', `${header.offsetHeight}px`)).observe(header);
