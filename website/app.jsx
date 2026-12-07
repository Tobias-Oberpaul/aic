import React,{useEffect,useRef} from 'react';
import {ProductHeader} from '@tobiasoberpaul/design-system/product-header';
import {useCodeBlocks} from '@tobiasoberpaul/design-system/code-block';
import {DocumentationToc} from '@tobiasoberpaul/design-system/documentation-toc';

export function App({base,current,content,mainClass,footer,scripts,sections=[]}){
 const root=useRef(null),article=useRef(null),header=useRef(null);
 const documentation=current==='Documentation';
 const {content:pageContent,controls}=useCodeBlocks(article,content);
 useEffect(()=>{
  // Imperative device and document helpers initialize only after React owns the page.
  for(const script of scripts)import(new URL(script,location.href).href).catch(error=>console.error('Page integration failed:',error));
 },[scripts]);
 const links=[['Overview',base],['Documentation',base+'doku/'],['Setup',base+'download/']];
 return <><a className="skip" href="#main">Skip to content</a>
  <ProductHeader headerRef={header} overlay={documentation} className="top ds-website-header" navigationLabel="Main navigation"
   brand={<a className="brand" href={base}><img src={base+'assets/icon.png'} alt="" width="28" height="28"/> AI Companion</a>}
   navigation={links.map(([label,href])=><a key={label} href={href} aria-current={label===current?'page':undefined}>{label}</a>)}
   actions={<a className="source-link" href="https://github.com/Tobias-Oberpaul/aic-app">App on GitHub</a>}/>
  <>{documentation?<main id="main" className="documentation" data-ds-reader="" ref={root}>
    <DocumentationToc sections={sections} root={root} article={article} header={header}/>
    <article ref={article} className="ds-prose"><div dangerouslySetInnerHTML={pageContent}/>{footer&&<footer className="ds-footer" dangerouslySetInnerHTML={{__html:footer}}/>}</article>
   </main>:<><main id="main" ref={article} className={mainClass||undefined} dangerouslySetInnerHTML={pageContent}/>{footer&&<footer className="ds-footer wrap" dangerouslySetInnerHTML={{__html:footer}}/>}</>}
  </>{controls}
 </>;
}
