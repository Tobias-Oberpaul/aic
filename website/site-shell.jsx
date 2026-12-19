// Shared shell for every page: header (brand, navigation, theme and motion toggles, language
// switch, open source), the open-source card and the footer. Pages differ only in their main
// content; nothing in here is page-specific except which entry is current.
import React, {useEffect} from 'react';
import {ProductHeader} from '@tobiasoberpaul/design-system/product-header';
import {Button} from '@tobiasoberpaul/design-system/ui/button';
import {CodeXml} from 'lucide-react';
import {PAGES, NAV, LEGAL, dirOf} from './site-pages.mjs';
import {STRINGS} from './site-strings.js';

const SOURCES = [['app', 'aic-app', 'https://github.com/Tobias-Oberpaul/aic-app'], ['website', 'aic', 'https://github.com/Tobias-Oberpaul/aic'], ['ds', 'design-system', 'https://github.com/Tobias-Oberpaul/design-system']];
const CREDITS = [['speech', 'whisper.cpp (MIT)', 'https://github.com/ggml-org/whisper.cpp'], ['firmware', 'ESP-IDF (Apache 2.0)', 'https://github.com/espressif/esp-idf'], ['display', 'LVGL (MIT)', 'https://github.com/lvgl/lvgl']];

// Link to another page in the same language, relative to the current page.
const href = (root, page, lang) => root + dirOf(PAGES[page][lang]);

export function SiteHeader({root, page, lang, mark, headerRef, overlay, onThemeChange}) {
  const s = STRINGS[lang];
  const other = lang === 'en' ? 'de' : 'en';
  return <ProductHeader headerRef={headerRef} overlay={overlay} className="top ds-website-header" navigationLabel={s.mainNav} onThemeChange={onThemeChange}
    brand={<a className="brand" href={href(root, 'home', lang)}><img src={mark} alt="" width="28" height="28"/> AI Companion</a>}
    navigation={NAV.map((p) => <a key={p} href={href(root, p, lang)} aria-current={p === page ? 'page' : undefined}>{s.nav[p]}</a>)}
    actions={<>
      <a className="ds-lang-toggle" href={href(root, page, other)} hrefLang={other} lang={other} aria-label={s.switchTo.name} title={s.switchTo.tip}>{s.switchTo.label}</a>
      <Button type="button" variant="ghost" size="icon" className="ds-oss-toggle" data-open-source="" popoverTarget="open-source" aria-haspopup="dialog" aria-label={s.openSource} title={s.openSource}><CodeXml aria-hidden="true"/></Button>
    </>}/>;
}

// Native popover (click outside or Escape closes it, focus returns to the button), placed
// under the button when it opens.
export function OpenSourceCard({lang}) {
  const s = STRINGS[lang];
  useEffect(() => {
    const card = document.getElementById('open-source'), button = document.querySelector('[data-open-source]');
    if (!card || !button) return undefined;
    const place = (event) => {
      if (event.newState !== 'open') return;
      const b = button.getBoundingClientRect();
      card.style.top = `${Math.round(b.bottom + 8)}px`;
      card.style.right = `${Math.max(16, Math.round(document.documentElement.clientWidth - b.right))}px`;
    };
    card.addEventListener('beforetoggle', place);
    return () => card.removeEventListener('beforetoggle', place);
  }, []);
  return <div id="open-source" className="oss-card" popover="auto" role="dialog" aria-labelledby="open-source-title">
    <h2 id="open-source-title">{s.openSourceTitle}</h2>
    <dl>{SOURCES.map(([key, name, url]) => <div key={key}><dt>{s.sources[key]}</dt><dd><a href={url}>{s.onGitHub(name)}</a></dd></div>)}</dl>
    <p className="oss-licence">{s.licence}</p>
    <h3>{s.builtWith}</h3>
    <dl>{CREDITS.map(([key, name, url]) => <div key={key}><dt>{s.credits[key]}</dt><dd><a href={url}>{name}</a></dd></div>)}</dl>
  </div>;
}

export function SiteFooter({root, page, lang}) {
  const s = STRINGS[lang];
  return <footer className="site-footer">
    <span>© 2026 Tobias Oberpaul</span>
    <nav aria-label={s.legalNav}>
      {LEGAL.map((p) => <a key={p} href={href(root, p, lang)} aria-current={p === page ? 'page' : undefined}>{s.legal[p]}</a>)}
      <a href="https://github.com/Tobias-Oberpaul/aic">GitHub</a>
    </nav>
  </footer>;
}

export const skipLabel = (lang) => STRINGS[lang].skip;
