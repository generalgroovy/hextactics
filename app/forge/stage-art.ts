// Image.complete can be true before the pixels are available. In a crowded
// room that made the very first draw wait for a dozen 1600 × 3000 decodes.
export const entrance='/pixel/field/entry.webp?v=spritegen109',portraits='/pixel/field/portraits.webp?v=spritegen109';
export const strip=(id:string)=>'/pixel/turns/'+id+'.webp?v='+(id.startsWith('creature-')?'six2':'spritegen109');
export type Packed={cells:Uint32Array;pixels:Uint8ClampedArray};
export type AssetImage=HTMLImageElement|ImageBitmap;
type Asset={img?:AssetImage;packed?:Packed;done:Promise<void>};
const pool=new Map<string,Asset>();
const queue:(()=>void)[]=[];
// Joining a fight directly can otherwise submit a dozen large reads on the
// very frame the compositor allocates the battlefield. Let the first paint
// land. Cached textures and work already running on the map never wait.
let firstPaint:Promise<void>|undefined;
export function beginPresentation(){
 if(firstPaint)return;
 firstPaint=new Promise<void>(resolve=>{
  let last=0,smooth=0,frame=0;
  const finish=()=>{cancelAnimationFrame(frame);window.clearTimeout(fallback);resolve()};
  const fallback=window.setTimeout(finish,260);
  const settle=(now:number)=>{
   smooth=last&&now-last<34?smooth+1:0;
   last=now;
   if(smooth>=3)finish();else frame=requestAnimationFrame(settle);
  };
  frame=requestAnimationFrame(settle);
 }).finally(()=>{firstPaint=undefined});
}
let busy=0;
function pump(){
 while(busy<2&&queue.length){
  busy++;queue.shift()!();
 }
}
export function ready(art:Map<string,Asset>,id:string){return art.get(id)?.img}
let worker:Worker|undefined,disabled=false,serial=0;
const pending=new Map<number,(value?:Packed)=>void>();
function unpack(blob:Blob,entry:boolean){
 if(!window.Worker||!window.OffscreenCanvas||disabled)return Promise.resolve(undefined);
 if(!worker){
  try{
   worker=new Worker('/pixel/field/decode.js');
   worker.onmessage=({data})=>{
    pending.get(data.id)?.(data.cells?data:undefined);
    pending.delete(data.id);
   };
   worker.onerror=()=>{
    disabled=true;worker?.terminate();worker=undefined;
    for(const complete of pending.values())complete();
    pending.clear();
   };
  }catch{disabled=true;return Promise.resolve(undefined)}
 }
 const id=++serial;
 return new Promise<Packed|undefined>(resolve=>{
  pending.set(id,resolve);
  try{worker!.postMessage({id,blob,entry})}catch{pending.delete(id);resolve(undefined)}
 });
}
async function pixels(url:string,asset:Asset){
 // Start the download while the board mounts. Gate the expensive decode,
 // never the network or tiny entrance stills, on those first frames.
 const gate=firstPaint;
 if(typeof createImageBitmap==='function')try{
  const file=await fetch(url);
  if(!file.ok)throw Error('Missing sprite '+url);
  const blob=await file.blob();
  if(gate&&url.startsWith('/pixel/turns/'))await gate;
  if(url===entrance||url.startsWith('/pixel/turns/')){
   asset.packed=await unpack(blob,url===entrance);
   if(asset.packed)return;
  }
  asset.img=await createImageBitmap(blob);return;
 }catch{
  // Some embedded browsers can display a WebP but cannot decode its Blob.
 }
 const el=new Image();
 el.decoding='async';el.src=url;
 await el.decode();
 asset.img=el;
}
function request(url:string){
 const cached=pool.get(url);
 if(cached){
  pool.delete(url);pool.set(url,cached);
  return cached;
 }
 const full=url.startsWith('/pixel/turns/');
 const result:Asset={done:Promise.resolve()};
 result.done=new Promise<void>(resolve=>{
  const start=()=>{
   pixels(url,result).catch(()=>{
    if(pool.get(url)===result)pool.delete(url);
   }).finally(()=>{
    resolve();
    if(full){busy--;pump()}
   });
  };
  if(full){queue.push(start);pump()}else start();
 });
 pool.set(url,result);
 // Keep three islands plus shared art, and a full party with its rivals. The board also
 // holds its own references, so an eviction cannot remove a visible fighter.
 let left=16;
 for(const key of [...pool.keys()].reverse()){
  if(key.startsWith('/pixel/turns/')===full&&--left<0)pool.delete(key);
 }
 return result;
}
export function preparePortraits(){
 request(entrance);request(portraits);
}
export function prepareActors(ids:string[]){
 for(const id of new Set(ids))request(strip(id));
}
export function collect(urls:string[],refresh:()=>void){
 const art=new Map<string,Asset>();
 const work:Array<Promise<void>>=[];
 for(const url of new Set(urls)){
  const asset=request(url);
  art.set(url,asset);
  if(!asset.img&&!asset.packed){
   work.push(asset.done);
   asset.done.then(refresh);
  }
 }
 return {art,loaded:Promise.all(work)};
}
