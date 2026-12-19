import React,{useEffect,useRef,useState} from 'react';
import {useMdkReveal} from '@tobiasoberpaul/design-system/site-motion';
import {useCodeBlocks} from '@tobiasoberpaul/design-system/code-block';
import {DocumentationToc} from '@tobiasoberpaul/design-system/documentation-toc';
import {SiteHeader,SiteFooter,OpenSourceCard,skipLabel} from './site-shell.jsx';

// Every page: the shared header and footer from site-shell.jsx around the page's content. The
// documentation page scrolls inside its reader, so the footer sits at the end of the reader.
export function App({root:base,page,lang,content,mainClass,scripts,sections=[]}){
 const reader=useRef(null),article=useRef(null),header=useRef(null);
 const documentation=page==='docs';
 const [theme,setTheme]=useState(null);
 const mark=base+'assets/favicon.svg'+(theme?`?theme=${theme}#${theme}`:'');
 const {content:pageContent,controls}=useCodeBlocks(article,content);
 useMdkReveal(article,{key:page,selector:page==='home'?':scope > .hero > *':documentation?':scope > div':':scope > *'});
 useEffect(()=>{
  setTheme(document.documentElement.dataset.theme);
 },[]);
 useEffect(()=>{
  const favicon=document.querySelector('link[rel="icon"]');
  if(favicon)favicon.href=mark;
 },[mark]);
 useEffect(()=>{
  // Imperative device and document helpers initialize only after React owns the page.
  for(const script of scripts)import(new URL(script,location.href).href).catch(error=>console.error('Page integration failed:',error));
 },[scripts]);
 const footer=<SiteFooter root={base} page={page} lang={lang}/>;
 return <><a className="skip" href="#main">{skipLabel(lang)}</a>
  <SiteHeader root={base} page={page} lang={lang} mark={mark} headerRef={header} overlay={documentation} onThemeChange={setTheme}/>
  {documentation?<main id="main" className="documentation" data-ds-reader="" ref={reader}>
    <DocumentationToc sections={sections} root={reader} article={article} header={header}/>
    <article ref={article} className="ds-prose"><div dangerouslySetInnerHTML={pageContent}/></article>
    {footer}
   </main>:<><main id="main" ref={article} className={mainClass||undefined} dangerouslySetInnerHTML={pageContent}/>{footer}</>}
  {controls}
  <OpenSourceCard lang={lang}/>
 </>;
}
