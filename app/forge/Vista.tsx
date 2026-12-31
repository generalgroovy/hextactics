import {useEffect,useRef} from 'react';

let backdrop:{w:number;h:number;dusk:boolean;canvas:HTMLCanvasElement;embers:number[][]}|undefined;

// Paint a low-resolution valley once per resize. Only sparks, lit windows
// and broken reflections change from frame to frame.
export default function Vista({dusk=false}:{dusk?:boolean}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current!,ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})!;
  const layer=document.createElement('canvas'),g=layer.getContext('2d',{alpha:false,willReadFrequently:true})!;
  let embers:number[][]=[],W=0,H=0,horizon=0,moon=0;
  let seed=812;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const draw=()=>{
   seed=812;
   if(backdrop?.canvas===layer)backdrop=undefined;
   W=canvas.width=layer.width=Math.max(350,Math.round(canvas.clientWidth/2.5));
   H=canvas.height=layer.height=Math.max(220,Math.round(canvas.clientHeight/2.5));
   horizon=Math.round(H*.67);moon=Math.round(W*.245);
   if(backdrop&&W===backdrop.w&&H===backdrop.h&&backdrop.dusk===dusk){
    g.drawImage(backdrop.canvas,0,0);embers=backdrop.embers;return;
   }
   const rect=(x:number,y:number,w:number,h:number,c:string)=>{
    g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),Math.floor(w),Math.floor(h));
   };
   const sky=g.createLinearGradient(0,0,0,horizon);
   [dusk?'#211732':'#071b32','#1c4264','#35748e',dusk?'#d27868':'#f1ae72'].forEach((c,i)=>sky.addColorStop(i/3,c));
   g.fillStyle=sky;g.fillRect(0,0,W,H);
   for(let i=0;i<220;i++)rect(rand()*W,rand()*horizon,1,1,rand()<.75?'#a1e9fa70':'#fff5cd');
   const r=Math.floor(Math.min(W*.082,H*.13)),cy=H*.28;
   const glow=g.createRadialGradient(moon,cy,2,moon,cy,r*2.7);
   glow.addColorStop(0,'#ffecb78c');glow.addColorStop(1,'#ffedcd00');g.fillStyle=glow;g.fillRect(0,0,W,H);
   for(let y=-r;y<=r;y++){
    const span=Math.round(Math.sqrt(r*r-y*y));
    rect(moon-span,cy+y,span*2,1,y<r/2?'#ffebbf':'#f9dba7');
   }
   for(let i=0;i<40;i++){
    const x=rand()*W,y=H*(.14+.37*rand());
    for(let j=0;j<7;j++)rect(x+rand()*40,y+rand()*6,rand()*31,1+rand()*2,'#90ccda1c');
   }
   function pine(x:number,y:number,h:number,c:string){
    rect(x,y-h,1,h,c);
    for(let i=0;i<h*.82;i++){
     const w=(i%5*.28+i*.19)*(.6+rand()*.65);
     rect(x-w,y-h+i,1+w*2,1,c);
    }
   }
   ['#33617b','#21465e','#15364b'].forEach((color,i)=>{
    let offset=0;
    for(let x=0;x<W;x++){
     offset=offset*.94+rand()*2-1;
     const y=horizon-H*(.2+.06*Math.sin((x+44*i)*.046)+.078*Math.sin((x+70*i)*.024)-i*.065)+offset;
     rect(x,y,1,horizon-y+1,color);
     if(i===2&&rand()<.32)pine(x,y,3+rand()*9,color);
    }
   });
   const tower=(x:number,y:number,h:number,w:number)=>{
    const top=y-h;
    rect(x-w,top,w*2,h,'#14283e');rect(x-w,top,2,h,'#37647a');
    rect(x+1,top,w-1,h,'#0e2032');rect(x-w-2,top-3,w*2+4,4,'#102233');
    for(let p=0;p<=w+3;p++)rect(x-p,top-4-(w+3-p)*2,p*2+1,2,'#102337');
    rect(x,top-w*2-18,1,16,'#101d2d');rect(x+1,top-w*2-17,8,3,'#ec824a');
    for(let i=4;i<h-4;i+=10)for(let k=-w+3;k<w-1;k+=4)
     rect(x+k,top+i,1,3,rand()>.42?'#ffc069':'#34556b');
   };
   const citadel=moon+Math.round(r*.79);
   tower(citadel-15,horizon,Math.round(H*.12),6);
   tower(citadel,horizon,Math.round(H*.24),8);
   tower(citadel+12,horizon,Math.round(H*.16),5);
   for(let x=-42;x<50;x++){
    const h=(46-Math.abs(x))*.56+rand()*5;
    rect(citadel+x,horizon-h,1,h+1,'#112737');
    if(rand()<.25)pine(citadel+x,horizon-h+1,rand()*12,'#112737');
   }
   const lake=g.createLinearGradient(0,horizon,0,H);
   lake.addColorStop(0,'#34758a');lake.addColorStop(.75,'#0a3344');lake.addColorStop(1,'#051b2a');
   g.fillStyle=lake;g.fillRect(0,horizon,W,H-horizon);
   for(let i=0;i<1400;i++){
    const x=rand()*W,y=rand()*(H-horizon);
    rect(x,horizon+y,1+rand()*12,1,Math.abs(moon-x)<r*.7+rand()*12?'#edb37248':'#9ce5df1e');
   }
   for(let i=0;i<2;i++)for(let x=0;x<W;x++){
    const h=(Math.abs(x-moon)/W-.09)*H*(.86+i*.4)+Math.sin(x*.043)*4-i*37;
    const c=i?'#061625':'#092739';
    if(h>0){rect(x,horizon+22-h,1,h+3,c);if(rand()<.27)pine(x,horizon+20-h,4+rand()*(i?39:19),c)}
   }
   for(let x=0;x<W;x++){
    const y=H*.87+Math.sin(x*.05)*5+rand()*3;
    rect(x,y,1,H-y+2,'#061725');
    if(rand()<.35)pine(x,y+7,rand()*22,'#061725');
   }
   embers=Array.from({length:42},()=>[rand()*W,rand()*H,rand()*8]);
   backdrop={w:W,h:H,dusk,canvas:layer,embers};
  };
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let raf=0,last=-Infinity;
  const paint=(ms:number)=>{
   if(!reduce.matches)raf=requestAnimationFrame(paint);
   if(ms-last<32)return;
   last=ms;
   ctx.drawImage(layer,0,0);const t=ms/900;
   for(const [x,y,z] of embers){
    ctx.fillStyle='rgba(255,215,132,'+(.34+.31*Math.sin(t+z))+')';
    ctx.fillRect(x+Math.sin(t*.7+z)*3,(y+H-t*1.1%H)%H,1,1);
   }
   ctx.fillStyle='#ffda9577';
   for(let i=0;i<12;i++)ctx.fillRect(moon+Math.sin(i*9+t*.46)*19,horizon+i*4+1,3+i%5,1);
  };
  const reset=()=>{cancelAnimationFrame(raf);last=-Infinity;paint(reduce.matches?0:performance.now())};
  const resize=new ResizeObserver(()=>{draw();reset()});resize.observe(canvas);
  reduce.addEventListener('change',reset);
  return ()=>{cancelAnimationFrame(raf);resize.disconnect();reduce.removeEventListener('change',reset)};
 },[dusk]);
 return <canvas aria-hidden className="x-vista" ref={ref}/>;
}
