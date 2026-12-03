const rail = document.querySelector('.docs-toc');
const links = [...rail.querySelectorAll('a[href^="#"]')];
const sections = links.map((link) => document.getElementById(link.hash.slice(1)));
const compact = matchMedia('(max-width: 1023px)');
let scheduled = false;
let current = -1;

function update() {
  scheduled = false;
  const railBottom = compact.matches ? rail.getBoundingClientRect().bottom : 0;
  const viewportBottom = document.documentElement.clientHeight;
  const atBottom = window.scrollY > 0 && window.scrollY + viewportBottom >= document.documentElement.scrollHeight - 2;
  const bounds = sections.map((section) => section.getBoundingClientRect());
  const visible = bounds.map(({ top, bottom }) => bottom > Math.max(0, railBottom) && top < viewportBottom);
  const cutoff = atBottom ? viewportBottom : Math.max(0, railBottom) + 32;
  const reached = bounds.findLastIndex(({ top }) => top <= cutoff);
  const active = reached < 0 ? visible.indexOf(true) : reached;
  links.forEach((link, index) => {
    link.dataset.marker = visible[index] ? 'active' : visible[index - 1] || visible[index + 1] ? 'nearby' : 'idle';
    if (active === index) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  if (compact.matches && active !== current && active >= 0) {
    const edge = rail.getBoundingClientRect();
    const position = links[active].getBoundingClientRect();
    rail.scrollLeft += Math.min(0, position.left - edge.left) + Math.max(0, position.right - edge.right);
  }
  current = active;
}

function schedule() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(update);
}

window.addEventListener('scroll', schedule, { passive: true });
window.addEventListener('resize', schedule);
window.addEventListener('hashchange', schedule);
schedule();
