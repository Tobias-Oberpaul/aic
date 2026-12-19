// Home page install box: switch between the agent prompt and the terminal commands, copy the
// full text (kept in <template data-install>, the same text as in the documentation).
for (const box of document.querySelectorAll('.install-box')) {
  const copy = box.querySelector('.install-copy');
  const status = box.querySelector('[role="status"]');
  let mode = 'prompt', timer = 0;
  const set = (next) => {
    mode = next;
    for (const line of box.querySelectorAll('.install-line')) line.hidden = line.dataset.for !== mode;
    const label = mode === 'prompt' ? box.dataset.copyPrompt : box.dataset.copyCommands;
    copy.setAttribute('aria-label', label);
    copy.dataset.tooltip = label;
    copy.removeAttribute('title');
  };
  for (const input of box.querySelectorAll('input[name="install-mode"]')) input.addEventListener('change', () => set(input.value));
  copy.addEventListener('click', async () => {
    const text = box.querySelector(`template[data-install="${mode}"]`).content.textContent.trim();
    try {
      await navigator.clipboard.writeText(text);
      copy.classList.add('is-done');
      status.textContent = box.dataset.copied;
      clearTimeout(timer);
      timer = setTimeout(() => { copy.classList.remove('is-done'); status.textContent = ''; }, 2000);
    } catch {
      // Clipboard blocked: show the text in the documentation instead.
      location.href = box.querySelector('.install-note a').href;
    }
  });
  set('prompt');
}
