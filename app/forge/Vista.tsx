import {useEffect,useRef} from 'react';

// scripts/forge-panels.mjs bakes the valley. Only the points of light
// move. Keep them on the same pixel grid at every viewport size.
const W=548,H=308,moon=Math.round(W*.245),horizon=Math.round(H*.67);
function sparks(){
 let seed=812;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 return Array.from({length:42},()=>[rand()*W,rand()*H,rand()*8]);
}
const embers=sparks();
export default function Vista(){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const ctx=ref.current!.getContext('2d',{willReadFrequently:true})!;
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let raf=0,last=-Infinity;
  const paint=(ms:number)=>{
   if(!reduce.matches)raf=requestAnimationFrame(paint);
   if(ms-last<32)return;
   last=ms;
   ctx.clearRect(0,0,W,H);const t=ms/900;
   for(const [x,y,z] of embers){
    ctx.fillStyle='rgba(255,215,132,'+(.34+.31*Math.sin(t+z))+')';
    ctx.fillRect(x+Math.sin(t*.7+z)*3,(y+H-t*1.1%H)%H,1,1);
   }
   ctx.fillStyle='#ffda9577';
   for(let i=0;i<12;i++)ctx.fillRect(moon+Math.sin(i*9+t*.46)*19,horizon+i*4+1,3+i%5,1);
  };
  const reset=()=>{cancelAnimationFrame(raf);last=-Infinity;paint(reduce.matches?0:performance.now())};
  reset();
  reduce.addEventListener('change',reset);
  return ()=>{cancelAnimationFrame(raf);reduce.removeEventListener('change',reset)};
 },[]);
 return <canvas aria-hidden className="x-vista" width={W} height={H} ref={ref}/>;
}
