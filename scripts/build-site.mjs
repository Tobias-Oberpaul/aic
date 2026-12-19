import {themeInitializationScript} from '@tobiasoberpaul/design-system/theme';
import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join,resolve} from 'node:path';
import {build} from 'esbuild';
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
const routes=[['index.html','Overview','assets/preview-loader.js?v=2'],['doku/index.html','Documentation','../assets/flow-map.js?v=6'],['download/index.html','Setup','../assets/app-window.js?v=1']];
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
 const html=template.replace('<head>','<head><script>'+themeInitializationScript+'</script>').replace('</head>','<link rel="stylesheet" href="'+base+'assets/motion.css"></head>').replace(/<body([^>]*)>[\s\S]*?<\/body>/,(_,attributes)=>'<body'+attributes+'><div id="root" class="ds-site-root">'+markup+'</div><script type="application/json" id="site-data">'+state+'</script><script type="module" src="'+base+'assets/react-site.js"></script></body>');
 await writeFile('site/'+file,html);
}
console.log('Prerendered and hydrated React website built in site/.');
