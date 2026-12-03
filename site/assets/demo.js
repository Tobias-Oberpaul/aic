const device = document.querySelector('.device');
const controls = Array.from(document.querySelectorAll('[data-demo]'));

for (const control of controls) {
  control.addEventListener('click', () => {
    const listening = control.dataset.demo === 'listen';
    device.dataset.mode = control.dataset.demo;
    device.setAttribute('aria-label', listening
      ? 'Companion zeigt die Wellenform beim Zuhören'
      : 'Companion mit leuchtenden Augen');
    for (const other of controls) {
      other.setAttribute('aria-pressed', String(other === control));
    }
  });
}
