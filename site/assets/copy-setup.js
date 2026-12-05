const button = document.getElementById('copy-setup');
const commands = document.getElementById('setup-commands');
const status = document.getElementById('copy-status');

button.hidden = false;
button.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(commands.textContent.trim());
    status.textContent = 'Commands copied.';
  } catch {
    const selection = window.getSelection();
    if (selection) {
      const range = document.createRange();
      range.selectNodeContents(commands);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    status.textContent = 'Press Ctrl+C or ⌘C to copy the commands.';
  }
});
