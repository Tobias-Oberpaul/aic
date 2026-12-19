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
