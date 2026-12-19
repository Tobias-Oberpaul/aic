// Interactive map of what flows between the agents, the AI Companion app and the device.
// Opens full screen from [data-flow-map-open] or ?map=open. Hovering, focusing or tapping a
// node brings it and its connections into focus, dims the rest and explains it in the card
// at the bottom right. The copy and layout are authored in the page (#flow-map-data).
const data = JSON.parse(document.getElementById('flow-map-data')?.textContent || 'null');
const openers = document.querySelectorAll('[data-flow-map-open]');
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
    const head = el('span', { class: 'fm-group-title' },
      g.badge ? el('span', { class: 'fm-badge', text: g.badge }) : null, g.label);
    const node = el(g.info ? 'button' : 'div', { class: `fm-group fm-group--${g.style || 'section'}`, type: g.info ? 'button' : undefined }, head);
    if (!g.info) node.removeAttribute('type');
    place(g, node);
  }
  canvas.append(lines);                                  // above the sections, below the nodes
  for (const n of data.nodes) {
    const node = el('button', { type: 'button', class: `fm-node fm-node--${n.kind || 'chip'}` },
      el('span', { class: 'fm-label', text: n.label }),
      n.tag ? el('span', { class: 'fm-tag', text: n.tag }) : null,
      n.sub ? el('span', { class: 'fm-sub', text: n.sub }) : null,
      n.code ? el('span', { class: 'fm-code', text: n.code }) : null);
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
  const show = (id) => {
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
    card.replaceChildren(
      text.kicker ? el('p', { class: 'fm-kicker', text: text.kicker }) : null,
      el('h3', { text: text === item ? (item.title || item.label) : `${item.label} · ${text.label}` }),
      el('p', { text: text.info }),
      flows.length ? el('ul', { class: 'fm-flows' }, ...flows) : null);
    card.hidden = false;
  };
  const clear = () => {
    canvas.classList.remove('is-focused');
    for (const node of boxes.values()) node.classList.remove('is-active', 'is-related');
    for (const { g } of paths) g.classList.remove('is-on');
    card.hidden = true;
  };
  let pinned = null;
  const idOf = (t) => t.closest?.('[data-id]')?.dataset.id;
  canvas.addEventListener('pointerover', (ev) => { if (ev.pointerType === 'mouse' && !pinned) { const id = idOf(ev.target); id ? show(id) : clear(); } });
  canvas.addEventListener('pointerleave', () => { if (!pinned) clear(); });
  canvas.addEventListener('focusin', (ev) => { const id = idOf(ev.target); if (id) { pinned = null; show(id); } });
  canvas.addEventListener('click', (ev) => {
    if (moved) return;
    const id = idOf(ev.target);
    if (!id || !about(id) || pinned === id) { pinned = null; clear(); return; }
    pinned = id;
    show(id);
  });

  // ---- overlay: drag or scroll to look around ----
  const viewport = el('div', { class: 'fm-viewport', tabindex: '-1' }, canvas);
  const close = el('button', { type: 'button', class: 'fm-close ds-button ds-button--secondary ds-button--size-sm', text: data.close });
  const legend = el('ul', { class: 'fm-legend' }, ...data.legend.map((l) => el('li', { class: `fm-legend--${l.tone}`, text: l.label })));
  const dialog = el('div', { class: 'fm-dialog', role: 'dialog', 'aria-modal': 'true', 'aria-label': data.title, hidden: '' },
    el('div', { class: 'fm-top' }, el('p', { class: 'fm-title', text: data.title }), legend, close), viewport, card);
  document.body.append(dialog);

  let drag = null, moved = false;
  viewport.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return;
    drag = { x: ev.clientX, y: ev.clientY, l: viewport.scrollLeft, t: viewport.scrollTop, id: ev.pointerId };
    moved = false;
  });
  viewport.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    if (!moved) { moved = true; viewport.setPointerCapture(ev.pointerId); viewport.classList.add('is-dragging'); }
    viewport.scrollLeft = drag.l - dx;
    viewport.scrollTop = drag.t - dy;
  });
  const end = () => { drag = null; viewport.classList.remove('is-dragging'); setTimeout(() => { moved = false; }, 0); };
  viewport.addEventListener('pointerup', end);
  viewport.addEventListener('pointercancel', end);

  let opener = null;
  const setParam = (on) => {
    const url = new URL(location.href);
    if (on) url.searchParams.set('map', 'open'); else url.searchParams.delete('map');
    history.replaceState(history.state, '', url);
  };
  const open = (from) => {
    opener = from || document.activeElement;
    dialog.hidden = false;
    document.documentElement.classList.add('fm-open');
    // fit the whole map on screen when it is smaller (down to 60 %), then centre it
    canvas.style.zoom = String(Math.min(1, Math.max(0.6, (viewport.clientWidth - 48) / data.width)));
    viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
    viewport.scrollTop = 0;
    close.focus();
    setParam(true);
  };
  const shut = () => {
    dialog.hidden = true;
    document.documentElement.classList.remove('fm-open');
    pinned = null;
    clear();
    setParam(false);
    opener?.focus?.();
  };
  close.addEventListener('click', shut);
  dialog.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') { ev.preventDefault(); shut(); return; }
    if (ev.key !== 'Tab') return;
    // keep focus inside the dialog
    const items = [close, ...dialog.querySelectorAll('.fm-canvas button')];
    const i = items.indexOf(document.activeElement);
    if (ev.shiftKey && i <= 0) { ev.preventDefault(); items[items.length - 1].focus(); }
    else if (!ev.shiftKey && i === items.length - 1) { ev.preventDefault(); items[0].focus(); }
  });
  for (const b of openers) b.addEventListener('click', () => open(b));
  if (new URLSearchParams(location.search).get('map') === 'open') open();
}

if (data && openers.length) build();
