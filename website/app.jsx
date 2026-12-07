import React,{useEffect,useRef,useState} from 'react';
import {useMdkReveal} from '@tobiasoberpaul/design-system/site-motion';
import {ProductHeader} from '@tobiasoberpaul/design-system/product-header';
import {useCodeBlocks} from '@tobiasoberpaul/design-system/code-block';
import {DocumentationToc} from '@tobiasoberpaul/design-system/documentation-toc';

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
  // Imperative device and document helpers initialize only after React owns the page.
  for(const script of scripts)import(new URL(script,location.href).href).catch(error=>console.error('Page integration failed:',error));
 },[scripts]);
 const links=[['Overview',base],['Documentation',base+'doku/'],['Setup',base+'download/']];
 return <><a className="skip" href="#main">Skip to content</a>
  <ProductHeader headerRef={header} overlay={documentation} className="top ds-website-header" navigationLabel="Main navigation" onThemeChange={setTheme}
   brand={<a className="brand" href={base}><img src={mark} alt="" width="28" height="28"/> AI Companion</a>}
   navigation={links.map(([label,href])=><a key={label} href={href} aria-current={label===current?'page':undefined}>{label}</a>)}
   />
  <>{documentation?<main id="main" className="documentation" data-ds-reader="" ref={root}>
    <DocumentationToc sections={sections} root={root} article={article} header={header}/>
    <article ref={article} className="ds-prose"><div dangerouslySetInnerHTML={pageContent}/>{footer&&<footer className="ds-footer" dangerouslySetInnerHTML={{__html:footer}}/>}</article>
   </main>:<><main id="main" ref={article} className={mainClass||undefined} dangerouslySetInnerHTML={pageContent}/>{footer&&<footer className="ds-footer wrap" dangerouslySetInnerHTML={{__html:footer}}/>}</>}
  </>{controls}
 </>;
}
