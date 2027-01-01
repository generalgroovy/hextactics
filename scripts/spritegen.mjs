// The only entry point for the playable cast, spirits, and creature art.
// No source generation, external service, or GUI is required to reproduce it.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {champions,newcomers} from './spritegen-cast.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const args=process.argv.slice(2);
const requested=args.filter(arg=>!arg.startsWith('--'));
for(const arg of args)if(!['--check','--expedition'].includes(arg)&&!champions.some(h=>h.id===arg)){
 throw Error('Unknown SpriteGen option or champion '+arg);
}
if(requested.length&&args.includes('--expedition'))throw Error('Choose a list of champions or --expedition');
const mode=args.includes('--check')?['--check']:[];
const ids=args.includes('--expedition')?newcomers:requested;
for(const stage of ['showcase','turns','folio-actors','weapon-grips','forge-roster','forge-panels','field-cells','field-guide']){
 const subset=stage==='field-guide'?['--portraits-only']:stage==='forge-panels'?['--plinths']:['showcase','turns','folio-actors'].includes(stage)?ids:[];
 const result=spawnSync(process.execPath,['--experimental-strip-types','scripts/'+stage+'.mjs',...mode,...subset],{cwd:root,stdio:'inherit'});
 if(result.error)throw result.error;
 if(result.status!==0)throw Error('SpriteGen failed during '+stage);
}
