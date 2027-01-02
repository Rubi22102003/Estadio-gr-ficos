// el servidor lleva el mismo motor que la web: se copia de src, nunca se escribe dos veces
import {readFileSync as r,writeFileSync as w} from 'node:fs';import {execSync} from 'node:child_process';
const q=f=>r('src/'+f+'.js','utf8').split('\n').filter(l=>!l.startsWith('if (typeof module')).join('\n').replace("typeof PJS !== 'undefined' ? PJS : require('./personajes.js').PJS",'PJS').replace("typeof FUT !== 'undefined' ? FUT : require('./partido-sim.js')",'FUT');
// del reparto, el servidor solo necesita las cifras: los textos y dibujos se quedan en la web
import {createRequire} from 'node:module';import {tmpdir} from 'node:os';w(tmpdir()+'/pjs.cjs',r('src/personajes.js','utf8'));const {PJS}=createRequire(import.meta.url)(tmpdir()+'/pjs.cjs');
const cifras=Object.fromEntries(Object.entries(PJS).map(([k,v])=>[k,{rol:v.rol,st:v.st,hab:Object.fromEntries(['id','re','pre','dur','tipo'].map(q=>[q,v.hab[q]]))}]));
w('copas/motor.js','// se genera solo (copas/build.mjs)\n'+'const PJS='+JSON.stringify(cifras).replace(/"(\w+)":/g,'$1:')+';\n'+['partido-sim','red-sim'].map(q).join('\n')+'\nexport {FUT,RED,PJS};\n');
execSync('npx esbuild copas/worker.js --bundle --format=esm --charset=utf8 --minify --external:cloudflare:workers --outfile=copas/sale.js --log-level=warning',{cwd:'/home/claude/real',stdio:'inherit'});
