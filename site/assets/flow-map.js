import { pointerTip } from './pointer-tip.js';
// Map of what flows between the agents, the AI Companion app and the device, drawn inline in
// #flow-map (documentation page) with the site's design tokens (light and dark theme) and the device colour.
// Tour (default): a preview that zooms from one part to the next on a timer; pause and
// progress at the bottom left, previous / next at the bottom right, "Explore the system"
// follows the pointer. A click opens it interactively: the whole map, where hovering,
// focusing or tapping an item focuses it and its connections and explains it in the card.
// Layout, copy and tour: #flow-map-data in the page.
const data = JSON.parse(document.getElementById('flow-map-data')?.textContent || 'null');
const host = document.getElementById('flow-map');
const MIN_SCALE = 0.67;                                // explore: below this the map scrolls; keeps 36 px nodes at least 24 px (WCAG 2.5.8)
const STEP_MS = 6500;                                  // tour: time per part
const PAD = 90;                                        // tour: space around the part in view
const MAX_ZOOM = 1.5;                                  // tour: at most this much closer than the whole map
const TOUR_HEIGHT = 0.62;                              // tour frame height: share of the window
// Reduce animations: the site header toggle or the system setting (html[data-reduced-motion]).
const reducedMotion = { get matches() { return document.documentElement.dataset.reducedMotion === 'true' || matchMedia('(prefers-reduced-motion: reduce)').matches; } };
const SVG = 'http://www.w3.org/2000/svg';
const R = 8;                                            // corner radius of the connections

const el = (tag, attrs = {}, ...children) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k === 'style') Object.assign(e.style, v);
    else e.setAttribute(k, v);
  }
  e.append(...children.filter(Boolean));
  return e;
};
const svg = (tag, attrs = {}) => {
  const e = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};

// Point on a side of a box, shifted along the side by `offset`.
function anchor(b, side, offset = 0) {
  if (side === 'left') return [b.x, b.y + b.h / 2 + offset];
  if (side === 'right') return [b.x + b.w, b.y + b.h / 2 + offset];
  if (side === 'top') return [b.x + b.w / 2 + offset, b.y];
  return [b.x + b.w / 2 + offset, b.y + b.h];
}
const vertical = (side) => side === 'top' || side === 'bottom';

// Orthogonal route with rounded corners: both sides horizontal -> turn at the middle x,
// both vertical -> middle y (or a lane beyond both for the same side), mixed -> one corner.
function route(a, as, b, bs, via) {
  let pts;
  if (via) {
    pts = [a, ...via, b];                               // authored corners
  } else if (vertical(as) && vertical(bs)) {
    const y = as === bs ? (as === 'bottom' ? Math.max(a[1], b[1]) + 24 : Math.min(a[1], b[1]) - 24) : (a[1] + b[1]) / 2;
    pts = [a, [a[0], y], [b[0], y], b];
  } else if (!vertical(as) && !vertical(bs)) {
    const x = as === bs ? (as === 'right' ? Math.max(a[0], b[0]) + 24 : Math.min(a[0], b[0]) - 24) : (a[0] + b[0]) / 2;
    pts = [a, [x, a[1]], [x, b[1]], b];
  } else if (vertical(as)) {
    pts = [a, [a[0], b[1]], b];
  } else {
    pts = [a, [b[0], a[1]], b];
  }
  pts = pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, c, n] = [pts[i - 1], pts[i], pts[i + 1]];
    const r = Math.min(R, Math.hypot(c[0] - p[0], c[1] - p[1]) / 2, Math.hypot(n[0] - c[0], n[1] - c[1]) / 2);
    const k = (q) => [Math.sign(q[0] - c[0]) * r, Math.sign(q[1] - c[1]) * r];
    const [ax, ay] = k(p), [bx, by] = k(n);
    d += ` L${c[0] + ax} ${c[1] + ay} Q${c[0]} ${c[1]} ${c[0] + bx} ${c[1] + by}`;
  }
  const last = pts[pts.length - 1];
  return d + ` L${last[0]} ${last[1]}`;
}

function build() {
  const byId = new Map();
  for (const g of data.groups) byId.set(g.id, { ...g, kind: g.kind || 'group' });
  for (const n of data.nodes) byId.set(n.id, n);
  // A node inside a group shares the group's connections.
  const owner = (id) => byId.get(id)?.group ?? null;
  const edgesOf = (id) => data.edges.filter((e) => e.from === id || e.to === id || e.from === owner(id) || e.to === owner(id));

  const canvas = el('div', { class: 'fm-canvas', style: { width: `${data.width}px`, height: `${data.height}px` } });
  const lines = svg('svg', { class: 'fm-lines', width: data.width, height: data.height, viewBox: `0 0 ${data.width} ${data.height}`, 'aria-hidden': 'true' });

  for (const b of data.boundaries || []) {
    canvas.append(el('div', { class: 'fm-boundary', style: { left: `${b.x}px`, top: `${b.y}px`, height: `${b.h}px` } },
      el('span', { text: b.label })));
  }
  const boxes = new Map();
  const place = (item, node) => {
    Object.assign(node.style, { left: `${item.x}px`, top: `${item.y}px`, width: `${item.w}px`, height: `${item.h}px` });
    node.dataset.id = item.id;
    boxes.set(item.id, node);
    canvas.append(node);
  };
  for (const g of data.groups) {
    const head = el('span', { class: 'fm-group-title', text: g.label });
    const node = el(g.info ? 'button' : 'div', { class: `fm-group fm-group--${g.style || 'section'}`, type: g.info ? 'button' : undefined }, head);
    if (!g.info) node.removeAttribute('type');
    place(g, node);
  }
  canvas.append(lines);                                  // above the sections, below the nodes
  for (const n of data.nodes) {
    const node = el('button', { type: 'button', class: `fm-node fm-node--${n.kind || 'chip'}` },
      el('span', { class: 'fm-label', text: n.label }),
      n.tag ? el('span', { class: 'fm-tag', text: n.tag }) : null,
      n.sub ? el('span', { class: 'fm-sub', text: n.sub }) : null);
    place(n, node);
  }
  const paths = data.edges.map((e) => {
    const a = byId.get(e.from), b = byId.get(e.to);
    const d = route(anchor(a, e.fromSide, e.fromOffset), e.fromSide, anchor(b, e.toSide, e.toOffset), e.toSide, e.via);
    const g = svg('g', { class: `fm-edge fm-edge--${e.tone || 'out'}` });
    g.append(svg('path', { class: 'fm-wire', d }));
    g.append(svg('path', { class: 'fm-pulse', d, pathLength: '100' }));
    if (e.both) g.append(svg('path', { class: 'fm-pulse fm-pulse--back', d, pathLength: '100' }));
    lines.append(g);
    return { e, g };
  });

  // ---- focus: hover, keyboard focus or a tap pins one item ----
  const card = el('aside', { class: 'fm-card', 'aria-live': 'polite', hidden: '' });
  // a chip without its own text explains its group
  const about = (id) => { const item = byId.get(id); return item?.info ? item : byId.get(item?.group)?.info ? byId.get(item.group) : null; };
  const show = (id, withCard = true) => {
    const item = byId.get(id), text = about(id);
    if (!text) return clear();
    const related = new Set([id]);
    if (item.group) related.add(item.group);
    for (const n of data.nodes) if (n.group === id) related.add(n.id);
    const edges = edgesOf(id);
    for (const e of edges) { related.add(e.from); related.add(e.to); }
    // the contents of connected groups light up too, siblings of the hovered item do not
    for (const n of data.nodes) if (related.has(n.group) && n.group !== item.group) related.add(n.id);
    canvas.classList.add('is-focused');
    for (const [bid, node] of boxes) {
      node.classList.toggle('is-active', bid === id);
      node.classList.toggle('is-related', related.has(bid) && bid !== id);
    }
    for (const { e, g } of paths) g.classList.toggle('is-on', edges.includes(e));
    const flows = edges.map((e) => {
      const out = e.from === id || e.from === item.group;
      const other = byId.get(out ? e.to : e.from);
      return el('li', { class: out ? 'out' : 'in' }, el('span', { class: 'fm-dir', text: e.both ? '⇄' : out ? '→' : '←' }),
        el('span', {}, el('strong', { text: other.label }), ': ', e.label));
    });
    card.replaceChildren(...[
      text.kicker ? el('p', { class: 'fm-kicker', text: text.kicker }) : null,
      el('h3', { text: text === item ? (item.title || item.label) : `${item.label} · ${text.label}` }),
      el('p', { text: text.info }),
      flows.length ? el('ul', { class: 'fm-flows' }, ...flows) : null].filter(Boolean));
    card.hidden = !withCard;
    // The card sits in a bottom corner; for items in the right half it moves to the left
    // corner so it never covers what it explains (or the item's neighbours).
    const box = boxes.get(id)?.getBoundingClientRect(), area = frame.getBoundingClientRect();
    card.classList.toggle('is-left', !!box && box.left + box.width / 2 > area.left + area.width / 2);
    // Narrow full screen: the card is a bottom sheet; scroll the item above it if it is covered.
    if (withCard && mode === 'explore' && box && matchMedia('(max-width: 767px)').matches) {
      requestAnimationFrame(() => {
        const sheet = card.getBoundingClientRect(), b = boxes.get(id).getBoundingClientRect();
        if (b.bottom > sheet.top - 12) scroller.scrollBy({ top: b.bottom - sheet.top + 24, behavior: 'smooth' });
      });
    }
  };
  const clear = () => {
    canvas.classList.remove('is-focused');
    for (const node of boxes.values()) node.classList.remove('is-active', 'is-related');
    for (const { g } of paths) g.classList.remove('is-on');
    card.hidden = true;
  };
  let pinned = null;
  let mode = 'tour';
  const idOf = (t) => t.closest?.('[data-id]')?.dataset.id;
  canvas.addEventListener('pointerover', (ev) => { if (mode === 'explore' && ev.pointerType === 'mouse' && !pinned) { const id = idOf(ev.target); id ? show(id) : clear(); } });
  canvas.addEventListener('pointerleave', () => { if (mode === 'explore' && !pinned) clear(); });
  canvas.addEventListener('focusin', (ev) => { const id = idOf(ev.target); if (id && mode === 'explore') { pinned = null; show(id); } });
  canvas.addEventListener('click', (ev) => {
    if (mode !== 'explore') return;
    const id = idOf(ev.target);
    if (!id || !about(id) || pinned === id) { pinned = null; clear(); return; }
    pinned = id;
    show(id);
  });

  // ---- frame: tour (preview, zooms through the parts) or explore (interactive) ----
  const icon = (name) => {
    const paths = { pause: 'M9 6v12M15 6v12', play: 'M8 5l11 7-11 7z', prev: 'M15 6l-6 6 6 6', next: 'M9 6l6 6-6 6', close: 'M6 6l12 12M18 6L6 18' };
    const e = svg('svg', { viewBox: '0 0 24 24', width: '16', height: '16', 'aria-hidden': 'true', fill: name === 'play' ? 'currentColor' : 'none',
      stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    e.append(svg('path', { d: paths[name] }));
    return e;
  };
  const button = (cls, label, name) => {
    const b = el('button', { type: 'button', class: `fm-control ds-button ds-button--outline ds-button--size-icon ${cls}`, 'aria-label': label, title: label });
    b.append(icon(name));
    return b;
  };
  const steps = data.tour;
  const ring = svg('svg', { class: 'fm-ring', viewBox: '0 0 36 36', 'aria-hidden': 'true' });
  ring.append(svg('circle', { cx: '18', cy: '18', r: '16', class: 'fm-ring-track' }), svg('circle', { cx: '18', cy: '18', r: '16', class: 'fm-ring-bar', pathLength: '100', transform: 'rotate(-90 18 18)' }));
  const play = button('fm-play', data.pause, 'pause');
  play.prepend(ring);
  const stepTitle = el('p', { class: 'fm-step', 'aria-live': 'polite' });
  const prev = button('fm-prev', data.previous, 'prev');
  const next = button('fm-next', data.next, 'next');
  const close = el('button', { type: 'button', class: 'fm-close ds-button ds-button--outline ds-button--size-sm' }, icon('close'), data.backToTour);
  const tip = pointerTip('fm-tip', data.explore);
  const opener = el('button', { type: 'button', class: 'fm-opener', 'aria-label': data.explore });
  const controls = el('div', { class: 'fm-controls' }, el('div', { class: 'fm-controls-start' }, play, stepTitle), el('div', { class: 'fm-controls-end' }, prev, next));
  const scroller = el('div', { class: 'fm-scroller' }, el('div', { class: 'fm-stage' }, canvas));
  const bar = el('div', { class: 'fm-bar' }, el('p', { class: 'fm-bar-title', text: data.title }),
    el('ul', { class: 'fm-legend' }, ...data.legend.map((l) => el('li', { class: `fm-legend--${l.tone}`, text: l.label }))), close);
  const frame = el('div', { class: 'fm-frame is-tour' }, bar, scroller, opener, controls, card);
  const legend = el('ul', { class: 'fm-legend' }, ...data.legend.map((l) => el('li', { class: `fm-legend--${l.tone}`, text: l.label })));
  host.replaceChildren(legend, frame);
  const stage = scroller.firstChild;
  const placeholder = el('div', { class: 'fm-placeholder' });
  // In the tour the map is a moving picture: not focusable and hidden from assistive tech (its
  // dimmed parts are not targets). The opener and the tour controls are the controls.
  const tourOnly = () => { scroller.inert = true; scroller.setAttribute('aria-hidden', 'true'); };
  tourOnly();
  // pans and zooms are transitions on the canvas; they stay off while resizing
  const fitScale = () => scroller.clientWidth / data.width;
  const view = (box) => {
    const W = scroller.clientWidth, H = stage.clientHeight;
    const k = Math.min(W / (box.w + 2 * PAD), H / (box.h + 2 * PAD), fitScale() * MAX_ZOOM);
    // centred on the part; the map edge never comes into view unless the whole map is smaller
    const axis = (size, view, centre) => (size * k <= view ? (view - size * k) / 2
      : Math.min(0, Math.max(view - size * k, view / 2 - centre * k)));
    const x = axis(data.width, W, box.x + box.w / 2);
    const y = axis(data.height, H, box.y + box.h / 2);
    canvas.style.transform = `translate(${x}px, ${y}px) scale(${k})`;
  };
  const whole = { x: 0, y: 0, w: data.width, h: data.height };

  let step = 0, started = 0, elapsed = 0, paused = reducedMotion.matches, raf = 0;
  const target = (s) => (s.id ? byId.get(s.id) : whole);
  const goTo = (i) => {
    step = (i + steps.length) % steps.length;
    elapsed = 0;
    started = performance.now();
    const s = steps[step];
    stepTitle.textContent = s.title;
    view(target(s));
    if (s.id) show(s.id, false); else clear();
  };
  const setPaused = (on) => {
    paused = on;
    if (!on) started = performance.now() - elapsed;
    play.replaceChildren(ring, icon(on ? 'play' : 'pause'));
    play.setAttribute('aria-label', on ? data.play : data.pause);
    play.title = on ? data.play : data.pause;
  };
  // Turning on Reduce animations stops a running tour; turning it off does not restart it.
  new MutationObserver(() => { if (reducedMotion.matches && !paused) setPaused(true); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-reduced-motion'] });
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    if (mode !== 'tour' || paused || document.hidden) return;
    elapsed = now - started;
    ring.lastChild.style.strokeDashoffset = String(100 - Math.min(100, elapsed / STEP_MS * 100));
    if (elapsed >= STEP_MS) goTo(step + 1);
  };
  play.addEventListener('click', () => setPaused(!paused));
  prev.addEventListener('click', () => goTo(step - 1));
  next.addEventListener('click', () => goTo(step + 1));

  const layout = () => {
    canvas.classList.add('no-anim');
    if (mode === 'tour') {
      stage.style.width = '100%';
      stage.style.height = `${Math.round(Math.min(data.height * fitScale(), Math.max(320, innerHeight * TOUR_HEIGHT)))}px`;
      view(target(steps[step]));
    } else {
      // full screen: the whole map fits the window (below MIN_SCALE it scrolls)
      const k = Math.max(MIN_SCALE, Math.min(1, (scroller.clientWidth - 48) / data.width, (scroller.clientHeight - 48) / data.height));
      stage.style.width = `${data.width * k}px`;
      stage.style.height = `${data.height * k}px`;
      canvas.style.transform = `scale(${k})`;
    }
    requestAnimationFrame(() => canvas.classList.remove('no-anim'));
  };
  const explore = () => {
    mode = 'explore';
    tip.hide();
    frame.classList.replace('is-tour', 'is-explore');
    scroller.inert = false;
    scroller.removeAttribute('aria-hidden');
    frame.setAttribute('role', 'dialog');
    frame.setAttribute('aria-modal', 'true');
    frame.setAttribute('aria-label', data.title);
    document.documentElement.classList.add('fm-fullscreen');
    // out of the article while full screen: no ancestor transform or prose style applies
    placeholder.style.height = `${frame.offsetHeight}px`;
    frame.replaceWith(placeholder);
    document.body.append(frame);
    clear();
    layout();
    close.focus();
  };
  const tour = () => {
    mode = 'tour';
    pinned = null;
    frame.classList.replace('is-explore', 'is-tour');
    tourOnly();
    for (const a of ['role', 'aria-modal', 'aria-label']) frame.removeAttribute(a);
    document.documentElement.classList.remove('fm-fullscreen');
    if (placeholder.isConnected) placeholder.replaceWith(frame);
    scroller.scrollLeft = 0;
    layout();
    goTo(step);
    opener.focus();
  };
  opener.addEventListener('click', explore);
  close.addEventListener('click', tour);
  frame.addEventListener('pointermove', (ev) => {
    if (mode !== 'tour' || ev.target.closest('.fm-controls')) { tip.hide(); return; }
    const r = frame.getBoundingClientRect();
    tip.move(ev);
  });
  frame.addEventListener('pointerleave', () => tip.hide());
  addEventListener('scroll', () => tip.hide(), { capture: true, passive: true });
  frame.addEventListener('keydown', (ev) => {
    if (mode === 'explore' && ev.key === 'Tab') {
      // keep focus in the full-screen map
      const items = [close, ...canvas.querySelectorAll('button')];
      const i = items.indexOf(document.activeElement);
      if (ev.shiftKey && i <= 0) { ev.preventDefault(); items[items.length - 1].focus(); }
      else if (!ev.shiftKey && i === items.length - 1) { ev.preventDefault(); items[0].focus(); }
      return;
    }
    if (ev.key !== 'Escape') return;
    if (mode === 'explore' && pinned) { pinned = null; clear(); } else if (mode === 'explore') tour();
  });
  new ResizeObserver(layout).observe(scroller);
  addEventListener('resize', layout);
  setPaused(paused);
  layout();
  goTo(0);
  raf = requestAnimationFrame(tick);
  if (new URLSearchParams(location.search).get('map') === 'open') { host.scrollIntoView({ block: 'start' }); explore(); }
}

// Accent: the colour set on the Companion in the overview preview (preview.js keeps it for
// the other pages), so the map has the device colour on the documentation page too.
if (host && !getComputedStyle(document.documentElement).getPropertyValue('--device-accent').trim()) {
  try {
    const c = localStorage.getItem('aic-device-accent');
    if (/^#[0-9a-f]{6}$/i.test(c || '')) document.documentElement.style.setProperty('--device-accent', c);
  } catch { /* storage blocked */ }
}
if (data && host) build();
