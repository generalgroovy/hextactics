import {readFile,readdir,access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const files=['README.md','docs/expedition-v113.md','docs/spritegen.md','docs/expedition-v106.md','docs/expedition-v105.md','docs/expedition-v104.md','docs/expedition-v94.md','docs/expedition-v93.md','docs/expedition-reference.md','LEARNING.md','desktop/README.md','docs/tower-formation-v79.md'].map(name=>path.join(root,name));
for(const dir of ['docs/handbook','docs/field-guide']){
 const folder=path.join(root,dir);
 files.push(...(await readdir(folder)).filter(name=>name.endsWith('.md')).map(name=>path.join(folder,name)));
}
const headings=new Map();
async function anchors(file){
 if(!headings.has(file)){
  const source=await readFile(file,'utf8');
  const ids=new Set(Array.from(source.matchAll(/<a\s+(?:name|id)="([^"]+)"/g),m=>m[1]));
  for(const [,title] of source.matchAll(/^#{1,6}\s+(.+)$/gm)){
   ids.add(title.trim().toLowerCase().replace(/[^\p{L}\p{N} _-]/gu,'').replaceAll(' ','-'));
  }
  headings.set(file,ids);
 }
 return headings.get(file);
}
let links=0;const missing=[];
for(const file of files){
 const source=await readFile(file,'utf8');
 const references=[...source.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g),...source.matchAll(/!?\[[^\]]*\]\((<[^>]+>|[^)\s]+)(?:\s+"[^"]*")?\)/g)];
 for(const match of references){
  const href=match[1].replace(/^<|>$/g,'');
  if(/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(href))continue;
  const target=decodeURIComponent(href.split('#')[0].split('?')[0]);
  const dest=target?path.resolve(path.dirname(file),target):file;
  const fragment=decodeURIComponent(href.split('#')[1]||'');
  links++;
  try{
   await access(dest);
   if(fragment && files.includes(dest) && !file.includes('handbook') && !(await anchors(dest)).has(fragment)){
    missing.push(`${path.relative(root,file)} -> ${href}`);
   }
  }catch{missing.push(`${path.relative(root,file)} -> ${href}`)}
 }
}
if(missing.length){console.error(missing.join('\n'));process.exitCode=1}
else console.log(`Handbook links passed: ${links} local targets in ${files.length} documents.`);
