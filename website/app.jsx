import React,{useEffect} from 'react';
import {ProductHeader} from '@tobiasoberpaul/design-system/product-header';

export function App({base,current,content,mainClass,footer,scripts}){
 useEffect(()=>{
  // Imperative device and document helpers initialize only after React owns the page.
  for(const script of scripts)import(new URL(script,location.href).href).catch(error=>console.error('Page integration failed:',error));
 },[scripts]);
 const links=[['Overview',base],['Documentation',base+'doku/'],['Setup',base+'download/']];
 return <><a className="skip" href="#main">Skip to content</a>
  <ProductHeader className="top ds-website-header" navigationLabel="Main navigation"
   brand={<a className="brand" href={base}><img src={base+'assets/icon.png'} alt="" width="28" height="28"/> AI Companion</a>}
   navigation={links.map(([label,href])=><a key={label} href={href} aria-current={label===current?'page':undefined}>{label}</a>)}
   actions={<a className="source-link" href="https://github.com/Tobias-Oberpaul/aic-app">App on GitHub</a>}/>
  <main id="main" className={mainClass||undefined} dangerouslySetInnerHTML={{__html:content}}/>
  {footer&&<footer className="footer wrap" dangerouslySetInnerHTML={{__html:footer}}/>}
 </>;
}
