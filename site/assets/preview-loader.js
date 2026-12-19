const status = document.querySelector('#case-status');
const label = document.querySelector('#case-version');
const de = document.documentElement.lang === 'de';

async function loadPreview() {
  const response = await fetch(new URL('./preview-build.json', import.meta.url), { cache: 'no-store' });
  if (!response.ok) throw new Error(`Preview manifest returned HTTP ${response.status}`);
  const { firmwareVersion, channel, revision } = await response.json();
  if (!/^\d+\.\d+\.\d+$/.test(firmwareVersion) || !/^[a-f0-9]{20}$/.test(revision) ||
      !['preview', 'stable'].includes(channel)) throw new Error('Invalid preview version');
  await import(new URL(`./preview.js?v=${revision}`, import.meta.url));
  label.textContent = `Firmware ${firmwareVersion}${channel === 'preview' ? (de ? ' · Entwicklungsvorschau' : ' · Development preview') : ''}`;
  label.hidden = false;
}

loadPreview().catch((error) => {
  console.warn('Firmware preview failed to load', error);
  status.textContent = de ? 'Die Firmware-Vorschau konnte nicht geladen werden.' : 'The firmware preview could not be loaded.';
});

// Tap hint on the display: a hand with a pulse until the visitor first touches, drags, scrolls
// or uses the keyboard on the preview. Shown once (aic-tap-hint), decorative (aria-hidden: the
// preview's own label explains the controls), still with reduced motion (CSS).
function tapHint() {
  const stage = document.querySelector('#case-stage');
  try { if (localStorage.getItem('aic-tap-hint')) return; } catch { /* storage blocked */ }
  const de = document.documentElement.lang === 'de';
  const hint = document.createElement('div');
  hint.className = 'tap-hint';
  hint.setAttribute('aria-hidden', 'true');
  hint.innerHTML = '<span class="tap-hint-ring"></span><svg viewBox="0 0 24 24"><path d="M22 14a8 8 0 0 1-8 8"/><path d="M18 11v-1a2 2 0 0 0-4 0"/><path d="M14 10V9a2 2 0 0 0-4 0v1"/><path d="M10 9.5V4a2 2 0 0 0-4 0v10"/><path d="M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg><span class="tap-hint-label"></span>';
  hint.querySelector('.tap-hint-label').textContent = de ? 'Tippen oder wischen' : 'Tap or swipe';
  stage.append(hint);
  const done = () => {
    hint.classList.add('is-gone');
    setTimeout(() => hint.remove(), 300);
    try { localStorage.setItem('aic-tap-hint', '1'); } catch { /* storage blocked */ }
    for (const t of ['pointerdown', 'wheel', 'keydown']) stage.removeEventListener(t, done, true);
  };
  for (const t of ['pointerdown', 'wheel', 'keydown']) stage.addEventListener(t, done, { capture: true, passive: true });
}
const ready = setInterval(() => { if (document.querySelector('#case-stage canvas')) { clearInterval(ready); tapHint(); } }, 200);
