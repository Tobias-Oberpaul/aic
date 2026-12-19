import React,{useEffect,useRef,useState} from 'react';
import {useMdkReveal} from '@tobiasoberpaul/design-system/site-motion';
import {ProductHeader} from '@tobiasoberpaul/design-system/product-header';
import {useCodeBlocks} from '@tobiasoberpaul/design-system/code-block';
import {DocumentationToc} from '@tobiasoberpaul/design-system/documentation-toc';
import {Button} from '@tobiasoberpaul/design-system/ui/button';
import {CodeXml} from 'lucide-react';

export function App({base,current,content,mainClass,footer,scripts,sections=[]}){
 const root=useRef(null),article=useRef(null),header=useRef(null);
 const documentation=current==='Documentation';
 const [theme,setTheme]=useState(null);
 const mark=base+'assets/favicon.svg'+(theme?`?theme=${theme}#${theme}`:'');
 const {content:pageContent,controls}=useCodeBlocks(article,content);
 useMdkReveal(article,{key:current,selector:current==='Overview'?':scope > .hero > *':documentation?':scope > div':':scope > *'});
 useEffect(()=>{
  setTheme(document.documentElement.dataset.theme);
 },[]);
 useEffect(()=>{
  const favicon=document.querySelector('link[rel="icon"]');
  if(favicon)favicon.href=mark;
 },[mark]);
 useEffect(()=>{
  const card=document.getElementById('open-source'),button=document.querySelector('[data-open-source]');
  if(!card||!button)return;
  const place=(event)=>{
   if(event.newState!=='open')return;
   const b=button.getBoundingClientRect();
   card.style.top=`${Math.round(b.bottom+8)}px`;
   card.style.right=`${Math.max(16,Math.round(document.documentElement.clientWidth-b.right))}px`;
  };
  card.addEventListener('beforetoggle',place);
  return()=>card.removeEventListener('beforetoggle',place);
 },[]);
 useEffect(()=>{
  // Imperative device and document helpers initialize only after React owns the page.
  for(const script of scripts)import(new URL(script,location.href).href).catch(error=>console.error('Page integration failed:',error));
 },[scripts]);
 // Open-source notice: an icon button in the header next to the theme and motion toggles. The
 // card is a native popover (click outside or Escape closes it, focus returns to the button),
 // placed under the button when it opens.
 const sources=[['App','aic-app','https://github.com/Tobias-Oberpaul/aic-app'],['Website','aic','https://github.com/Tobias-Oberpaul/aic'],['Design system','design-system','https://github.com/Tobias-Oberpaul/design-system']];
 const credits=[['Speech recognition','whisper.cpp (MIT)','https://github.com/ggml-org/whisper.cpp'],['Firmware','ESP-IDF (Apache 2.0)','https://github.com/espressif/esp-idf'],['Display','LVGL (MIT)','https://github.com/lvgl/lvgl']];
 // Site footer on every page: copyright and the legal pages (German law: Impressum, Datenschutz).
 const legal=<footer className="site-footer"><span>© 2026 Tobias Oberpaul</span><nav aria-label="Legal"><a href={base+'impressum/'} aria-current={current==='Impressum'?'page':undefined} lang="de">Impressum</a><a href={base+'datenschutz/'} aria-current={current==='Datenschutz'?'page':undefined} lang="de">Datenschutz</a><a href="https://github.com/Tobias-Oberpaul/aic">GitHub</a></nav></footer>;
 const links=[['Overview',base],['Documentation',base+'doku/'],['Setup',base+'download/']];
 return <><a className="skip" href="#main">Skip to content</a>
  <ProductHeader headerRef={header} overlay={documentation} className="top ds-website-header" navigationLabel="Main navigation" onThemeChange={setTheme}
   brand={<a className="brand" href={base}><img src={mark} alt="" width="28" height="28"/> AI Companion</a>}
   navigation={links.map(([label,href])=><a key={label} href={href} aria-current={label===current?'page':undefined}>{label}</a>)}
   actions={<Button type="button" variant="ghost" size="icon" className="ds-oss-toggle" data-open-source="" popoverTarget="open-source" aria-haspopup="dialog" aria-label="Open source" title="Open source"><CodeXml aria-hidden="true"/></Button>}
   />
  <>{documentation?<main id="main" className="documentation" data-ds-reader="" ref={root}>
    <DocumentationToc sections={sections} root={root} article={article} header={header}/>
    <article ref={article} className="ds-prose"><div dangerouslySetInnerHTML={pageContent}/>{legal}</article>
   </main>:<><main id="main" ref={article} className={mainClass||undefined} dangerouslySetInnerHTML={pageContent}/>{legal}</>}
  </>{controls}
  <div id="open-source" className="oss-card" popover="auto" role="dialog" aria-labelledby="open-source-title">
   <h2 id="open-source-title">Open Source</h2>
   <dl>{sources.map(([label,name,href])=><div key={label}><dt>{label}</dt><dd><a href={href}>{name} on GitHub</a></dd></div>)}</dl>
   <h3>Built with</h3>
   <dl>{credits.map(([label,name,href])=><div key={label}><dt>{label}</dt><dd><a href={href}>{name}</a></dd></div>)}</dl>
  </div>
 </>;
}
