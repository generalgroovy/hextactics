/* Desktop-only visual regression entry. Run desktop/bundle.mjs <check-dir> --forge-board
 * then HEX Tactics.exe --check camera. This never touches player profiles. */
import '../app/globals.css';
import {createRoot} from 'react-dom/client';
import Board from '../app/forge/Board.tsx';
import {frame,geometry,timeline} from '../app/forge/projection.ts';
import {paint,scene} from '../app/forge/painting.ts';
import {battle,doors} from '../lib/forge/world.ts';
import {heroes} from '../lib/forge/content.ts';
import {moves,resolve} from '../lib/forge/engine.ts';
const roster=Object.values(heroes).slice(0,8).map((h,i)=>({hero:h.id,seat:i,kit:h.kit,allies:[],perks:[]}));
const create=(count,f=4,lane=1)=>battle('FIRE',doors('FIRE',f)[lane],roster.slice(0,count));
function duel(){
 const b=create(1);
 b.units=b.units.slice(0,2);
 Object.assign(b.units[0],{q:-2,r:0}); Object.assign(b.units[1],{q:2,r:0,spells:['ember'],hero:'steezo',trait:'steezo',name:'Steezo',creature:undefined});
 for(const t of b.tiles)if(Math.abs(t.r)<=1&&Math.abs(t.q)<=3)Object.assign(t,{ground:'grass',height:0});
 const orders=[{unit:'p0',action:'cast',spell:'jet',aim:{q:2,r:0}},{unit:'e0',action:'cast',spell:'ember',aim:{q:-2,r:0}}];
 const out=resolve(b,orders);
 return {b,orders,out}
}
const root=createRoot(document.getElementById('game'));
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const expect=(yes,why)=>{if(!yes)throw Error(why)};
const data=document.body.dataset;
const log=[];
function record(entry){log.push(entry);data.cameraLog=JSON.stringify(log)}
function fail(error){record(String(error?.stack||error));data.cameraFrame='failed'}
window.addEventListener('error',e=>fail(e.error));
window.addEventListener('unhandledrejection',e=>fail(e.reason));
async function snapshot(id){
 record(id);
 data.cameraFrame=id;
 while(data.cameraFrame)await delay(60);
}
const phases=[];
let hover,picked,ended=0;
function base(b){
 return {battle:b,seat:0,selected:'p0',orders:[],revealed:[],options:moves(b,'p0'),mode:'move',
  onHover:h=>hover=h,onPick:h=>picked=h,muted:true,speed:1,reset:0,onEnd:()=>ended++,onPhase:p=>phases.push(p)};
}
const box={position:'fixed',inset:'46px 0 124px'};
const render=p=>root.render(<div style={box}><Board {...p}/></div>);
async function load(b){
 const s=scene(b,geometry(b),()=>{});
 await Promise.all([...s.art].map(async([url,img])=>{try{await img.decode()}catch{throw Error('Missing art '+url)}}));
 return s;
}
async function run(){
 const crowded=create(8,5,0);
 const p=base(crowded);
 expect(crowded.units.filter(u=>u.seat>=0).length===8,'Missing party members');
 await load(crowded);render(p);await delay(750);
 await snapshot('eight-tide');
 const el=document.querySelector('canvas'),r=el.getBoundingClientRect();
 const ctx=el.getContext('2d');
 const draw=ctx.drawImage,samples=[];
 ctx.drawImage=function(source,...args){
  // Sample the projected ground as it is painted, outside the game code.
  if(source instanceof HTMLCanvasElement&&source.width>600){
   const {a,e,f}=this.getTransform();
   samples.push({a,e,f,ms:performance.now(),phase:ended?'end':phases.at(-1)});
  }
  return draw.call(this,source,...args);
 };
 const sample=label=>{
  const zooms=samples.map(p=>p.a),deltas=samples.slice(1).map((p,i)=>p.ms-samples[i].ms).sort((a,b)=>a-b);
  const gaps=samples.flatMap(({ms,phase},i)=>i&&ms-samples[i-1].ms>45?[[i,phase,Math.round(ms-samples[i-1].ms)]]:[]);
  record({label,frames:samples.length,distinct:new Set(zooms).size,medianMs:deltas[Math.floor(deltas.length/2)]?.toFixed(2),worstMs:deltas.at(-1)?.toFixed(2),gaps});
  samples.length=0;
  return zooms;
 };
 const v={w:r.width,h:r.height},g=geometry(crowded),cam=frame(v,g.bounds),u=crowded.units[0],at=g.place(u);
 const point={clientX:r.left+r.width/2+(at.x-cam.x)*cam.scale,clientY:r.top+r.height/2+(at.y-cam.y)*cam.scale};
 el.dispatchEvent(new PointerEvent('pointermove',point));
 expect(hover?.q===u.q&&hover?.r===u.r,'Picking misses hero');
 render({...p,hover});await delay(120);
 el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));
 expect(picked?.q===u.q&&picked?.r===u.r,'Keyboard select failed');
 sample('planning');
 for(let i=0;i<2;++i)el.dispatchEvent(new WheelEvent('wheel',{...point,deltaY:-210,cancelable:true}));
 await delay(400);
 const wheel=sample('wheel');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 expect(reduced||new Set(wheel).size>=3,'Wheel jumped to final scale');
 expect(wheel.every((z,i)=>!i||z>=wheel[i-1]),'Wheel reversed');
 await snapshot('zoom');
 el.dispatchEvent(new KeyboardEvent('keydown',{key:'Home'}));
 await delay(350);
 el.dispatchEvent(new PointerEvent('pointermove',point));
 expect(hover?.q===u.q&&hover?.r===u.r,'Home did not reset the view');
 record('Pointer, wheel & keyboard');
 const floor=create(1,1,0);const first=base(floor);
 await load(floor);render(first);await delay(600);await snapshot('first');sample('floor load');
 const step=first.options.find(h=>h.cost>0);
 expect(step,'No legal first move');
 const walk=[{unit:first.selected,move:step,action:'guard'}];
 const moved=resolve(floor,walk);
 render({...first,orders:walk,speed:2,playback:moved});
 for(let i=0;i<50&&!ended;i++)await delay(100);
 expect(ended===1&&phases.join(',')==='move,cast,impact,field','Walk playback '+phases);
 record({walking:[...phases],ended});sample('walk');phases.length=0;ended=0;
 const boss=create(8,9,0);
 await load(boss);render(base(boss));await delay(500);await snapshot('crown');
 const {b,orders,out}=duel();
 const art=await load(b);
 expect(out.events.some(e=>e.kind==='clash'&&e.text==='Steam'),'Missing Steam');
 const plans={...base(b),mode:'cast',orders:orders.slice(0,1),options:[],revealed:orders.slice(1),forecast:out};
 render(plans);await delay(400);await snapshot('forecast');
 sample('setup');
 render({...plans,speed:1.75,playback:out,onEnd:()=>{
  ended++;
  render({...plans,battle:out.battle,orders:[],revealed:[],forecast:undefined});
 }});
 for(let i=0;i<60&&!ended;i++)await delay(100);
 expect(ended===1&&phases.join(',')==='cast,impact,field','Playback sequence '+phases);
 await delay(500);
 const replay=sample('replay');
 const home=frame(v,geometry(b).bounds).scale*devicePixelRatio;
 expect(Math.abs(replay.at(-1)-home)<.001,'Camera never returned to the planning view');
 expect(reduced||replay.every((s,i)=>!i||Math.abs(s-replay[i-1])<home*.18),'Scale discontinuity');
 record({phases,ended});
 phases.length=0;ended=0;
 render({...plans,speed:1,playback:out,onEnd:()=>{
  ended++;
  render({...plans,battle:out.battle,orders:[],revealed:[],forecast:undefined});
 }});
 for(let i=0;i<60&&!ended;i++)await delay(100);
 expect(ended===1&&phases.join(',')==='cast,impact,field','Replay failed');
 await delay(350);sample('repeat');ctx.drawImage=draw;
 root.render(<div style={box}><canvas width={r.width} height={r.height}/></div>);await delay(160);
 const c=document.querySelector('canvas').getContext('2d');
 for(const [ms,id] of [[585,'jet-and-ember'],[1100,'steam']]){
  paint(c,1,v,frame(v,art.g.bounds),art,{...plans,playback:out},1700,timeline(out.events,ms));
  await snapshot(id);
 }
 const fields=await load(out.battle);
 paint(c,1,v,frame(v,fields.g.bounds),fields,base(out.battle),2000);
 await snapshot('lingering');
 data.cameraFrame='complete';
}
run().catch(fail);
