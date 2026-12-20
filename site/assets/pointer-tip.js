// A tooltip that follows the pointer (connection map, app demo). It lives in <body>, not in the
// clipped frame it describes, and is placed in viewport coordinates: below right of the pointer,
// flipped to the left or above when it would leave the window, never cut off.
const GAP_X = 14, GAP_Y = 18, MARGIN = 8;
export function pointerTip(className, ...content) {
  const tip = document.createElement('span');
  tip.className = className;
  tip.setAttribute('aria-hidden', 'true');
  tip.append(...content);
  document.body.append(tip);
  return {
    el: tip,
    move(ev) {
      tip.classList.add('is-on');
      const w = tip.offsetWidth, h = tip.offsetHeight;
      const W = document.documentElement.clientWidth, H = document.documentElement.clientHeight;
      let x = ev.clientX + GAP_X, y = ev.clientY + GAP_Y;
      if (x + w > W - MARGIN) x = ev.clientX - GAP_X - w;
      if (y + h > H - MARGIN) y = ev.clientY - GAP_Y - h;
      tip.style.transform = `translate(${Math.round(Math.max(MARGIN, x))}px, ${Math.round(Math.max(MARGIN, y))}px)`;
    },
    hide() { tip.classList.remove('is-on'); },
    text(t) { tip.textContent = t; },
  };
}
