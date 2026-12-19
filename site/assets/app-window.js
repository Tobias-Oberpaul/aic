// The app demo on the setup page is the desktop layout. In a frame narrower than the
// app's minimum width it renders at that width and is zoomed out to fit, instead of
// squeezing the sidebar and content. It never zooms below MIN_ZOOM, so the app's 44 px
// targets stay at least 24 CSS px (WCAG 2.5.8); below that the frame scrolls sideways.
const MIN_WIDTH = 760;
const MIN_ZOOM = 0.55;
for (const frame of document.querySelectorAll('.app-window')) {
  const iframe = frame.querySelector('iframe');
  const fit = () => {
    const zoom = Math.max(MIN_ZOOM, Math.min(1, frame.clientWidth / MIN_WIDTH));
    iframe.style.width = zoom < 1 ? `${MIN_WIDTH}px` : '';
    iframe.style.height = zoom < 1 ? `${frame.clientHeight / zoom}px` : '';
    iframe.style.zoom = zoom < 1 ? String(zoom) : '';
    // When it scrolls sideways, the frame is reachable by keyboard to scroll it (WCAG 2.1.1).
    const scrolls = frame.scrollWidth > frame.clientWidth + 1;
    if (scrolls) {
      frame.tabIndex = 0;
      frame.setAttribute('role', 'region');
      frame.setAttribute('aria-label', `${iframe.title}, ${document.documentElement.lang === 'de' ? 'seitlich scrollbar' : 'scrolls sideways'}`);
    } else {
      frame.removeAttribute('tabindex');
      frame.removeAttribute('role');
      frame.removeAttribute('aria-label');
    }
  };
  new ResizeObserver(fit).observe(frame);
  fit();
}
