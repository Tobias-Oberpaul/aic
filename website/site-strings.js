// Texts of the shared shell (header, footer, open-source card) in both languages. Page
// content lives in the page templates (website/pages and website/pages/de).
export const STRINGS = {
  en: {
    skip: 'Skip to content',
    mainNav: 'Main navigation',
    legalNav: 'Legal',
    nav: { home: 'Overview', docs: 'Documentation', setup: 'Setup' },
    legal: { legal: 'Legal notice', privacy: 'Privacy' },
    switchTo: { label: 'DE', name: 'Deutsch', tip: 'Auf Deutsch lesen' },
    openSource: 'Open source',
    openSourceTitle: 'Open Source',
    builtWith: 'Built with',
    onGitHub: (name) => `${name} on GitHub`,
    licence: 'Source code under the MIT License.',
    sources: { app: 'App', website: 'Website', ds: 'Design system' },
    credits: { speech: 'Speech recognition', firmware: 'Firmware', display: 'Display' },
  },
  de: {
    skip: 'Zum Inhalt springen',
    mainNav: 'Hauptnavigation',
    legalNav: 'Rechtliches',
    nav: { home: 'Überblick', docs: 'Dokumentation', setup: 'Einrichtung' },
    legal: { legal: 'Impressum', privacy: 'Datenschutz' },
    switchTo: { label: 'EN', name: 'English', tip: 'Read in English' },
    openSource: 'Open Source',
    openSourceTitle: 'Open Source',
    builtWith: 'Erstellt mit',
    onGitHub: (name) => `${name} auf GitHub`,
    licence: 'Quellcode unter der MIT-Lizenz.',
    sources: { app: 'App', website: 'Website', ds: 'Design System' },
    credits: { speech: 'Spracherkennung', firmware: 'Firmware', display: 'Display' },
  },
};
