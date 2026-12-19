import {themeInitializationScript} from '@tobiasoberpaul/design-system/theme';
import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import {build} from 'esbuild';
import {createHash} from 'node:crypto';
import React from 'react';
import {renderToString} from 'react-dom/server';
import {PAGES,LANGS,SHARED_SCRIPTS,MOVED,SITE,dirOf,rootOf} from '../website/site-pages.mjs';
import {INSTALL} from '../website/install.mjs';
const esc=(t)=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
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
const LOCALE={en:'en_US',de:'de_DE'};
// Canonical address, language alternates and link-preview metadata for each page.
const head=(page,lang,template)=>{
 const url=SITE+dirOf(PAGES[page][lang]);
 const title=template.match(/<title>([^<]*)<\/title>/)?.[1]??'AI Companion';
 const description=template.match(/<meta name="description" content="([^"]*)"/)?.[1]??'';
 const alternates=LANGS.map(l=>`<link rel="alternate" hreflang="${l}" href="${SITE+dirOf(PAGES[page][l])}">`).join('')+`<link rel="alternate" hreflang="x-default" href="${SITE+dirOf(PAGES[page].en)}">`;
 return `<link rel="canonical" href="${url}">${alternates}<meta property="og:type" content="website"><meta property="og:site_name" content="AI Companion"><meta property="og:locale" content="${LOCALE[lang]}"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${url}"><meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0a0a0a" media="(prefers-color-scheme: dark)">`;
};
for(const [page,def] of Object.entries(PAGES))for(const lang of LANGS){
 const file=def[lang],root=rootOf(file);
 // Templates write {{root}} for the way back to the site root, so one template works at any depth.
 const template=(await readFile('website/pages/'+file,'utf8')).replaceAll('{{root}}',root).replaceAll('{{installPrompt}}',esc(INSTALL[lang].prompt)).replaceAll('{{installCommands}}',esc(INSTALL[lang].commands));
 if(!template.includes(`<html lang="${lang}">`))throw new Error(`${file}: expected <html lang="${lang}">`);
 const main=template.match(/<main([^>]*)>([\s\S]*?)<\/main>/);
 if(!main)throw new Error('Missing page content: '+file);
 const data={root,page,lang,content:main[2],mainClass:main[1].match(/class="([^"]*)"/)?.[1]??'',scripts:[...(def.scripts||[]),...SHARED_SCRIPTS].map(s=>root+s)};
 if(def.reader){
  data.content=data.content.match(/<article[^>]*>([\s\S]*?)<\/article>/)?.[1]??data.content;
  data.sections=[...data.content.matchAll(/<section id="([^"]+)"[^>]*>\s*<h2[^>]*>([^<]+)<\/h2>/g)].map(([,id,title])=>({id,title}));
 }
 const state=JSON.stringify(data).replace(/</g,'\\u003c');
 const markup=renderToString(React.createElement(App,data));
 const html=template.replace('<head>','<head><script>'+themeInitializationScript+'</script>').replace(/assets\/site\.css\?v=\d+/,'assets/site.bundle.css?v='+cssVersion).replace('</title>','</title>'+head(page,lang,template)).replace(/<body([^>]*)>[\s\S]*?<\/body>/,(_,attributes)=>'<body'+attributes+'><div id="root" class="ds-site-root">'+markup+'</div><script type="application/json" id="site-data">'+state+'</script><script type="module" src="'+root+'assets/react-site.js"></script></body>');
 await mkdir('site/'+dirOf(file),{recursive:true});
 await writeFile('site/'+file,html);
}
// Former addresses: a small page that forwards to the new one (GitHub Pages has no redirects).
for(const [file,target] of Object.entries(MOVED)){
 const to=rootOf(file)+target;
 await mkdir('site/'+dirOf(file),{recursive:true});
 await writeFile('site/'+file,`<!doctype html>\n<html lang="${file.startsWith('de/')||/impressum|datenschutz/.test(file)?'de':'en'}">\n<head>\n<meta charset="utf-8">\n<meta name="robots" content="noindex">\n<meta http-equiv="refresh" content="0; url=${to}">\n<link rel="canonical" href="${SITE+target}">\n<title>AI Companion</title>\n</head>\n<body>\n<p><a href="${to}">${SITE+target}</a></p>\n</body>\n</html>\n`);
}
console.log('Prerendered and hydrated React website built in site/.');
