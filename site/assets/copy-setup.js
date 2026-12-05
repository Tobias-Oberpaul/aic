const button = document.getElementById('copy-setup');
const commands = document.getElementById('setup-commands');
const status = document.getElementById('copy-status');
let resetTimer;
let copying = false;

button.hidden = false;
button.addEventListener('click', async () => {
  if (copying) return;
  copying = true;
  clearTimeout(resetTimer);
  status.classList.add('sr-only');
  status.textContent = '';
  try {
    await navigator.clipboard.writeText(commands.textContent.trim());
    button.setAttribute('data-copied', '');
    status.textContent = 'Commands copied.';
    resetTimer = setTimeout(() => button.removeAttribute('data-copied'), 2000);
  } catch {
    button.removeAttribute('data-copied');
    const selection = window.getSelection();
    if (selection) {
      const range = document.createRange();
      range.selectNodeContents(commands);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    status.textContent = 'Press Ctrl+C or ⌘C to copy the commands.';
    status.classList.remove('sr-only');
  } finally {
    copying = false;
  }
});
