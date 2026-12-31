import {build} from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
const dest=path.resolve(process.argv[2],'game');
// Keep Classic's scenes and styles off the critical path of Expedition.
const entry=process.argv.includes('--party-check')?'desktop/party-client.jsx':process.argv.includes('--forge-board')?'desktop/forge-board-check.jsx':process.argv.includes('--forge-check')?'desktop/forge-check.jsx':process.argv.includes('--camera-check')?'desktop/camera-check.jsx':'desktop/main.jsx';
const shipping=entry==='desktop/main.jsx';
await build({
 absWorkingDir:root,entryPoints:shipping?{engine:entry,legacy:'desktop/legacy.jsx'}:{engine:entry},bundle:true,outdir:dest,
 minify:true, legalComments:'external', target:'chrome112', jsx:'automatic', format:'iife',
 define:{'process.env.NODE_ENV':'"production"','process.env.HEX_OPENING':JSON.stringify(process.argv.includes('--opening')?'1':''),'process.env.HEX_STARTUP':JSON.stringify(process.argv.includes('--startup')?'1':''),'process.env.HEX_COLD':JSON.stringify(process.argv.includes('--cold')?'1':'')}, external:['/pixel/*','/fonts/*','/art/*','/portraits/*'],
 plugins:[{name:'desktop-styles',setup(ctx){
   ctx.onLoad({filter:/globals\.css$/},({path:file})=>({loader:'css',resolveDir:path.dirname(file),contents:fs.readFileSync(file,'utf8').replace('@import "tailwindcss";',
    '*,:before,:after{box-sizing:border-box;border:0 solid}body,h1,h2,h3,p,ul,ol,figure{margin:0}button,input,select,textarea{font:inherit;color:inherit;background:transparent}img,svg{vertical-align:middle}a{color:inherit;text-decoration:inherit}button{cursor:pointer}')}))
 }}],
});
// The native shell runs this small bundle only on its offline profile pages.
await build({
 absWorkingDir:root,entryPoints:['desktop/profile.ts'],bundle:true,
 outfile:path.join(dest,'profile.js'),format:'iife',globalName:'HexProfile',
 minify:true,target:'chrome112',
});
fs.cpSync(path.join(root,'public'),dest,{recursive:true,force:true});
const opening='<link rel="preload" href="/fonts/source-sans-3-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/cinzel-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" as="image" href="/pixel/field/roster.webp"><link rel="preload" as="image" href="/pixel/showcase/oh_tipi.webp?v=bare1">';
function page(name,prefix,hints){
 fs.writeFileSync(path.join(dest,name),'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>HEX Tactics</title>'+hints+'<link rel="stylesheet" href="/'+prefix+'.css"></head><body class="antialiased"><div id="game"></div><script src="/'+prefix+'.js"></script></body></html>');
}
page('index.html','engine',opening);
if(shipping)page('legacy.html','legacy','');
