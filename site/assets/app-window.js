// App demo in the documentation (#app), built like the connection map:
// - Preview: the real app (site/app/, sample data) runs a tour through its pages and scrolls
//   them by itself. It takes no input, so scrolling the page over it scrolls the page. Pause or
//   play with the progress ring, previous and next at the bottom; a tip follows the pointer.
// - A click opens it full screen in a modal <dialog> (top layer: no ancestor transform of the
//   documentation reader applies), interactive, on the page the tour showed. Escape or Close
//   returns; focus goes back to the preview.
// Below the app's 760 px minimum width it renders at that width and zooms out, never below
// MIN_ZOOM so its 44 px targets stay at least 24 CSS px (WCAG 2.5.8); below that the full-screen
// view scrolls sideways.
const MIN_WIDTH = 760;
const MIN_ZOOM = 0.55;
const STEP_MS = 5000;
const DE = document.documentElement.lang === 'de';
const T = DE
  ? { open: 'App ausprobieren', close: 'Schließen', pause: 'Pause', play: 'Abspielen', prev: 'Vorherige Ansicht', next: 'Nächste Ansicht', title: 'AI Companion App mit Beispieldaten',
      steps: ['Überblick: Verbindung, Akku und Schnellbefehle', 'Verbindungen: Computer und Koppeln', 'Verbindungen: Sprache an Agenten', 'Einstellungen: Aussehen und Farbe', 'Einstellungen: Ton, Akku und Updates'] }
  : { open: 'Try the app', close: 'Close', pause: 'Pause', play: 'Play', prev: 'Previous view', next: 'Next view', title: 'AI Companion app with sample data',
      steps: ['Overview: connection, battery and quick commands', 'Connections: computers and pairing', 'Connections: speaking to agents', 'Settings: appearance and colour', 'Settings: sound, battery and updates'] };
// page in the app's navigation (0 Overview, 1 Connections, 2 Settings) and how far to scroll (0..1)
const STEPS = [[0, 0], [1, 0], [1, 0.6], [2, 0], [2, 1]];
const HASH = ['home', 'connections', 'settings'];
const reduced = () => document.documentElement.dataset.reducedMotion === 'true' || matchMedia('(prefers-reduced-motion: reduce)').matches;

const svg = (tag, attrs) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const icon = (name) => {
  const d = { pause: 'M9 6v12M15 6v12', play: 'M8 5l11 7-11 7z', prev: 'M15 6l-6 6 6 6', next: 'M9 6l6 6-6 6', close: 'M6 6l12 12M18 6L6 18', expand: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7' }[name];
  const e = svg('svg', { viewBox: '0 0 24 24', width: '16', height: '16', 'aria-hidden': 'true', fill: name === 'play' ? 'currentColor' : 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  e.append(svg('path', { d }));
  return e;
};
const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'text') e.textContent = v; else e.setAttribute(k, v); } e.append(...kids); return e; };
const control = (cls, label, name) => el('button', { type: 'button', class: `aw-control ds-button ds-button--outline ds-button--size-icon ${cls}`, 'aria-label': label, title: label }, icon(name));

// Desktop layout in any frame: at the app's minimum width, zoomed out to fit.
function fit(box, iframe, scroll) {
  const zoom = Math.max(MIN_ZOOM, Math.min(1, box.clientWidth / MIN_WIDTH));
  iframe.style.width = zoom < 1 ? `${MIN_WIDTH}px` : '';
  iframe.style.height = zoom < 1 ? `${box.clientHeight / zoom}px` : '';
  iframe.style.zoom = zoom < 1 ? String(zoom) : '';
  if (!scroll) return;
  const scrolls = box.scrollWidth > box.clientWidth + 1;
  box.tabIndex = scrolls ? 0 : -1;
  if (!scrolls) box.removeAttribute('tabindex');
}

for (const frame of document.querySelectorAll('.app-window')) {
  const iframe = frame.querySelector('iframe');
  const src = iframe.getAttribute('src').replace(/#.*$/, '');
  // ---- preview ----
  iframe.tabIndex = -1;
  iframe.setAttribute('aria-hidden', 'true');
  iframe.inert = true;
  frame.classList.add('is-preview');
  const ring = svg('svg', { class: 'aw-ring', viewBox: '0 0 36 36', 'aria-hidden': 'true' });
  ring.append(svg('circle', { cx: '18', cy: '18', r: '16', class: 'aw-ring-track' }), svg('circle', { cx: '18', cy: '18', r: '16', class: 'aw-ring-bar', pathLength: '100', transform: 'rotate(-90 18 18)' }));
  const play = control('aw-play', T.pause, 'pause');
  play.prepend(ring);
  const prev = control('', T.prev, 'prev'), next = control('', T.next, 'next');
  const label = el('p', { class: 'aw-step', 'aria-live': 'polite' });
  const opener = el('button', { type: 'button', class: 'aw-opener', 'aria-label': `${T.open} (${T.title})`, 'aria-haspopup': 'dialog' });
  const tip = el('span', { class: 'aw-tip', 'aria-hidden': 'true' }, icon('expand'), el('span', { text: T.open }));
  const controls = el('div', { class: 'aw-controls' }, el('div', {}, play, label), el('div', {}, prev, next));
  frame.append(opener, tip, controls);

  let step = 0, started = 0, elapsed = 0, paused = reduced(), visible = false;
  const doc = () => { try { return iframe.contentDocument; } catch { return null; } };
  const show = (i) => {
    step = (i + STEPS.length) % STEPS.length;
    elapsed = 0;
    started = performance.now();
    label.textContent = T.steps[step];
    const d = doc(), [page, depth] = STEPS[step];
    const nav = d?.querySelectorAll('nav button');
    if (!nav?.length) return;
    if (!nav[page].hasAttribute('aria-current')) nav[page].click();
    const main = d.querySelector('main');
    setTimeout(() => main?.scrollTo({ top: (main.scrollHeight - main.clientHeight) * depth, behavior: reduced() ? 'auto' : 'smooth' }), 120);
  };
  const setPaused = (on) => {
    paused = on;
    if (!on) started = performance.now() - elapsed;
    play.replaceChildren(ring, icon(on ? 'play' : 'pause'));
    play.setAttribute('aria-label', on ? T.play : T.pause);
    play.dataset.tooltip = on ? T.play : T.pause;
  };
  setPaused(paused);
  new MutationObserver(() => { if (reduced() && !paused) setPaused(true); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-reduced-motion'] });
  // runs only while the preview is on screen and the tab is visible
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) started = performance.now() - elapsed; }).observe(frame);
  const tick = (now) => {
    requestAnimationFrame(tick);
    if (paused || !visible || document.hidden || dialog?.open) return;
    elapsed = now - started;
    ring.lastChild.style.strokeDashoffset = String(100 - Math.min(100, elapsed / STEP_MS * 100));
    if (elapsed >= STEP_MS) show(step + 1);
  };
  iframe.addEventListener('load', () => show(0));
  if (doc()?.readyState === 'complete') show(0);
  requestAnimationFrame(tick);
  play.addEventListener('click', () => setPaused(!paused));
  prev.addEventListener('click', () => show(step - 1));
  next.addEventListener('click', () => show(step + 1));
  frame.addEventListener('pointermove', (ev) => {
    if (ev.target.closest('.aw-controls')) { tip.classList.remove('is-on'); return; }
    const r = frame.getBoundingClientRect();
    tip.style.transform = `translate(${ev.clientX - r.left + 14}px, ${ev.clientY - r.top + 18}px)`;
    tip.classList.add('is-on');
  });
  frame.addEventListener('pointerleave', () => tip.classList.remove('is-on'));
  const resize = new ResizeObserver(() => fit(frame, iframe, false));
  resize.observe(frame);

  // ---- full screen ----
  let dialog = null;
  const open = () => {
    if (!dialog) {
      const live = el('iframe', { title: T.title, lang: 'en' });
      const box = el('div', { class: 'aw-full-box' }, live);
      const close = el('button', { type: 'button', class: 'ds-button ds-button--outline ds-button--size-sm aw-close' }, icon('close'), el('span', { text: T.close }));
      dialog = el('dialog', { class: 'aw-full', 'aria-label': T.title }, el('div', { class: 'aw-full-bar' }, el('p', { class: 'aw-full-title', text: T.title }), close), box);
      document.body.append(dialog);
      close.addEventListener('click', () => dialog.close());
      dialog.addEventListener('close', () => opener.focus());
      new ResizeObserver(() => fit(box, live, true)).observe(box);
      // Escape inside the app (focus is in the iframe) closes as well.
      live.addEventListener('load', () => live.contentWindow.addEventListener('keydown', (e) => { if (e.key === 'Escape') dialog.close(); }));
      dialog.live = live;
    }
    dialog.live.src = `${src}#${HASH[STEPS[step][0]]}`;
    dialog.showModal();
    dialog.querySelector('.aw-close').focus();
  };
  opener.addEventListener('click', open);
}
