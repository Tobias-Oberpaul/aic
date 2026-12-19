import {themeInitializationScript} from '@tobiasoberpaul/design-system/theme';
import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join,resolve} from 'node:path';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import React from 'react';
import {renderToString} from 'react-dom/server';
const require=createRequire(import.meta.url);
const source=join(dirname(require.resolve('@tobiasoberpaul/design-system/package.json')),'styles');
await mkdir('site/assets/design-system',{recursive:true});
await cp(require.resolve('@tobiasoberpaul/mdk/motion.css'),'site/assets/motion.css');
await cp(source,'site/assets/design-system',{recursive:true});
const compiled=await build({entryPoints:['website/app.jsx'],bundle:true,platform:'node',format:'cjs',external:['react','react/*','react-dom','react-dom/*'],jsx:'automatic',write:false});
const module={exports:{}};new Function('module','exports','require',compiled.outputFiles[0].text)(module,module.exports,require);
const {App}=module.exports;
await build({entryPoints:['website/client.jsx'],outfile:'site/assets/react-site.js',bundle:true,format:'esm',jsx:'automatic',minify:true,define:{'process.env.NODE_ENV':'"production"'}});
// One stylesheet per page instead of an @import chain (site.css -> design system -> tokens, plus
// motion.css): the browser blocks rendering on a single request. The hash in the URL changes
// with the content, so caches never serve an old version.
const css=await build({stdin:{contents:'@import "./site.css";@import "./motion.css";',resolveDir:'site/assets',loader:'css'},bundle:true,minify:true,write:false,external:['*.svg']});
await writeFile('site/assets/site.bundle.css',css.outputFiles[0].text);
const cssVersion=createHash('sha256').update(css.outputFiles[0].text).digest('hex').slice(0,12);
// Canonical address and link-preview metadata from each page's title and description.
const SITE='https://tobias-oberpaul.github.io/aic/';
const social=(file,template)=>{
 const url=SITE+file.replace(/index\.html$/,'');
 const title=template.match(/<title>([^<]*)<\/title>/)?.[1]??'AI Companion';
 const description=template.match(/<meta name="description" content="([^"]*)"/)?.[1]??'';
 return `<link rel="canonical" href="${url}"><meta property="og:type" content="website"><meta property="og:site_name" content="AI Companion"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${url}"><meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0a0a0a" media="(prefers-color-scheme: dark)">`;
};
const TIP='assets/tooltip.js?v=1';
const routes=[['index.html','Overview',['assets/preview-loader.js?v=2',TIP]],['doku/index.html','Documentation',['../assets/flow-map.js?v=8','../'+TIP]],['download/index.html','Setup',['../assets/app-window.js?v=3','../'+TIP]],['impressum/index.html','Impressum',['../'+TIP]],['datenschutz/index.html','Datenschutz',['../'+TIP]]];
for(const [file,current,script] of routes){
 const template=await readFile('website/pages/'+file,'utf8');
 const base=file.includes('/')?'../':'./';
 const main=template.match(/<main([^>]*)>([\s\S]*?)<\/main>/);
 if(!main)throw new Error('Missing page content: '+file);
 const data={base,current,content:main[2],mainClass:main[1].match(/class="([^"]*)"/)?.[1]??'',footer:template.match(/<footer[^>]*>([\s\S]*?)<\/footer>/)?.[1]??'',scripts:script?[script].flat():[]};
 if(current==='Documentation'){
  data.content=data.content.match(/<article[^>]*>([\s\S]*?)<\/article>/)?.[1]??data.content;
  data.sections=[...data.content.matchAll(/<section id="([^"]+)"[^>]*>\s*<h2[^>]*>([^<]+)<\/h2>/g)].map(([,id,title])=>({id,title}));
 }
 const state=JSON.stringify(data).replace(/</g,'\\u003c');
 const markup=renderToString(React.createElement(App,data));
 const html=template.replace('<head>','<head><script>'+themeInitializationScript+'</script>').replace(/assets\/site\.css\?v=\d+/,'assets/site.bundle.css?v='+cssVersion).replace('</title>','</title>'+social(file,template)).replace(/<body([^>]*)>[\s\S]*?<\/body>/,(_,attributes)=>'<body'+attributes+'><div id="root" class="ds-site-root">'+markup+'</div><script type="application/json" id="site-data">'+state+'</script><script type="module" src="'+base+'assets/react-site.js"></script></body>');
 await mkdir('site/'+file.replace(/[^/]*$/,''),{recursive:true});
 await writeFile('site/'+file,html);
}
console.log('Prerendered and hydrated React website built in site/.');
