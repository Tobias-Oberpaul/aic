import {cp,mkdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
const require=createRequire(import.meta.url);
const source=join(dirname(require.resolve('@tobiasoberpaul/design-system/package.json')),'styles');
await mkdir('site/assets/design-system',{recursive:true});
await cp(source,'site/assets/design-system',{recursive:true});
console.log('AIC website uses the pinned shared design system.');
