// German labels for the design-system controls on German pages (html[lang="de"]).
// The shared components (theme and motion toggles, copy button, documentation contents)
// render English text and have no label props yet; this replaces their known strings in
// attributes and text after React renders, and again whenever React writes them back.
// Remove an entry once the design system accepts labels for that component.
if (document.documentElement.lang === 'de') {
  const DE = new Map([
    ['Dark mode', 'Dunkles Design'],
    ['Toggle color theme', 'Farbschema wechseln'],
    ['Switch to light mode', 'Zum hellen Design wechseln'],
    ['Switch to dark mode', 'Zum dunklen Design wechseln'],
    ['Reduced motion', 'Reduzierte Bewegung'],
    ['Reduced motion is enabled by your system', 'Reduzierte Bewegung ist im System eingestellt'],
    ['Enable animations', 'Animationen einschalten'],
    ['Reduce animations', 'Animationen reduzieren'],
    ['Copy code', 'Code kopieren'],
    ['Copy', 'Kopieren'],
    ['Copied', 'Kopiert'],
    ['Commands copied.', 'Befehle kopiert.'],
    ['Select the code and press Ctrl+C or ⌘C to copy.', 'Code markieren und mit Strg+C oder ⌘C kopieren.'],
    ['Documentation sections', 'Abschnitte'],
    ['Documentation contents', 'Inhalt'],
  ]);
  const ATTRS = ['aria-label', 'title', 'data-tooltip'];
  const SCOPE = '.ds-theme-toggle, .ds-motion-toggle, .ds-copy-button, .ds-copy-button *, [role="status"], [data-ds-toc]';
  const fix = (el) => {
    if (el.nodeType !== 1 || !el.matches(SCOPE)) return;
    for (const a of ATTRS) {
      const v = el.getAttribute(a);
      if (v && DE.has(v)) el.setAttribute(a, DE.get(v));
    }
    for (const n of el.childNodes) if (n.nodeType === 3 && DE.has(n.nodeValue.trim())) n.nodeValue = DE.get(n.nodeValue.trim());
  };
  const scan = (root) => { if (root.nodeType !== 1) return; fix(root); for (const el of root.querySelectorAll(SCOPE)) fix(el); };
  scan(document.body);
  new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === 'attributes') fix(r.target);
      else if (r.type === 'characterData') fix(r.target.parentElement);
      else { fix(r.target); for (const n of r.addedNodes) scan(n); }
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

// Remember the language of the last page read; the site root (index.html) opens it next time.
try { localStorage.setItem('aic-lang', document.documentElement.lang === 'de' ? 'de' : 'en'); } catch { /* storage blocked */ }
