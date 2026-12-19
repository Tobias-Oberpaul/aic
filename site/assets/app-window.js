// The app demo on the setup page is the desktop layout. In a frame narrower than the
// app's minimum width it renders at that width and is scaled down to fit, like a
// screenshot, instead of squeezing the sidebar and content.
const MIN_WIDTH = 760;
for (const frame of document.querySelectorAll('.app-window')) {
  const iframe = frame.querySelector('iframe');
  const fit = () => {
    const scale = Math.min(1, frame.clientWidth / MIN_WIDTH);
    iframe.style.width = scale < 1 ? `${MIN_WIDTH}px` : '';
    iframe.style.height = scale < 1 ? `${frame.clientHeight / scale}px` : '';
    iframe.style.transform = scale < 1 ? `scale(${scale})` : '';
  };
  new ResizeObserver(fit).observe(frame);
  fit();
}
