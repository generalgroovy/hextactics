/* Desktop-only visual regression entry. Run desktop/bundle.mjs <check-dir> --forge-board
 * then HEX Tactics.exe --check camera. This never touches player profiles. */
import '../app/globals.css';
import {createRoot} from 'react-dom/client';
import Forge from '../app/forge/Forge.tsx';
import {Trail} from '../app/forge/Trail.tsx';
import {begin,enroll,step,openingBattle} from '../lib/forge/run.ts';
import Board from '../app/forge/Board.tsx';
import {waves} from '../app/forge/volley.ts';
import {frame,geometry,timeline} from '../app/forge/projection.ts';
import {paint,scene,prepareRoom} from '../app/forge/painting.ts';
import {battle,doors} from '../lib/forge/world.ts';
import {heroes} from '../lib/forge/content.ts';
import {choose} from '../lib/forge/ai.ts';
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
 await s.loaded;
 for(const [url,img] of s.art)expect(img.img?.width||img.packed?.pixels.length,'Missing art '+url);
 return s;
}
async function run(){
 // Mount the exact board warmed by Trail. Legacy seed rules generate
 // another map (Twin peaks instead of Ice run). A separate --cold pass
 // below exercises direct entry with no selection screen.
 const build=s=>({hero:s.hero,sign:'comet',name:''});
 let run=begin('FIRE',build(roster[0]),true);
 for(const s of roster.slice(1))run=enroll(run,build(s));
 run.floor=5;run=step(run,0,{op:'start',floor:5});
 for(const s of run.seats){s.lane=0;s.paths=[0,1,2]}
 const crowded=openingBattle(run,doors(run.seed,run.floor,run.rules)[0],run.seats);
 expect(crowded.protect&&crowded.rings,'Expected a current tower room');
 const p=base(crowded);
 expect(crowded.units.filter(u=>u.seat>=0).length===8,'Missing party members');
 // Time a real cold mount without hiding network and image preparation
 // inside a fixture. Keep screenshot capture out of the measured intervals.
 const observer=new PerformanceObserver(list=>{for(const t of list.getEntries())record(['task',Math.round(t.startTime),Math.round(t.duration)])});
 observer.observe({entryTypes:['longtask']});
 const frames=[];
 let id;
 const clock=()=>{frames.push(performance.now());id=requestAnimationFrame(clock)};
 function trace(label){
  if(label.includes('eight'))record({start:Math.round(frames[0]),gaps:frames.flatMap((f,i)=>i&&f-frames[i-1]>42?[[Math.round(f),Math.round(f-frames[i-1])]]:[])});
  const gaps=frames.slice(1).map((ms,i)=>ms-frames[i]).sort((a,b)=>a-b);
  record({label,count:gaps.length,median:+gaps[Math.floor(gaps.length/2)]?.toFixed(1),worst:+gaps.at(-1)?.toFixed(1),over50:gaps.filter(d=>d>=50).map(Math.round)});
  frames.length=0;
 }
 clock();await delay(850);trace('shell');
 const cold=process.env.HEX_COLD==='1';
 if(process.env.HEX_OPENING==='1'){
  history.replaceState(null,'','/tower?seed=FIRE');
  const get=async s=>{
   for(let i=0;i<200;i++){
    const button=document.querySelector(s);
    if(button&&!button.disabled)return button;
    await delay(22);
   }
   throw Error('Missing opening step '+s);
  };
  const track=msg=>record([msg,Math.round(performance.now())]);
  const changes=new MutationObserver(()=>{
   if(document.querySelector('[data-hex-solo]')){track('roster committed');changes.disconnect()}
  });
  changes.observe(document.getElementById('game'),{childList:true,subtree:true});
  if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame')){
   const loaf=new PerformanceObserver(entries=>{
    for(const t of entries.getEntries())record(['long frame',Math.round(t.startTime),Math.round(t.duration),
     Math.round(t.renderStart-t.startTime),Math.round(t.styleAndLayoutStart-t.startTime),t.scripts.map(s=>[s.invoker,Math.round(s.duration)])]);
   });
   loaf.observe({type:'long-animation-frame'});
  }
  track('roster requested');root.render(<Forge/>);const solo=await get('[data-hex-solo]');track('roster available');await delay(850);
  trace('roster');solo.click();const enter=await get('[data-hex-enter]');
  if(!cold)await delay(1250);
  trace('path');
  const draws=[],draw=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(src,...args){
   if(this.canvas.classList.contains('forge-field')&&src instanceof HTMLCanvasElement&&src.width>=400)draws.push(performance.now()-start);
   return draw.call(this,src,...args);
  };
  const start=performance.now();
  enter.click();await get('.forge-field');await delay(1600);
  CanvasRenderingContext2D.prototype.drawImage=draw;
  trace(cold?'immediate solo':'entry solo');cancelAnimationFrame(id);
  expect(draws.length>10,'No first fight');
  record({draws:draws.length,first:+draws[0].toFixed(1),worstDraw:+Math.max(...draws.slice(1).map((t,i)=>t-draws[i])).toFixed(1)});
  data.cameraFrame='complete';return;
 }
 if(!cold){
  root.render(<Forge/>);await delay(2900);trace('title');
  root.render(<main className="x-game"><div className="x-stage"><header className="x-top">Floor 5</header><Trail session={{view:{run,seat:0},send(){}}}/></div></main>);
  await delay(1900);
  trace('full table at fork');
 }
 const mount=performance.now();
 const watchFrames=[];
 const drawFrame=CanvasRenderingContext2D.prototype.drawImage;
 CanvasRenderingContext2D.prototype.drawImage=function(src,...args){
  if(this.canvas.isConnected&&src.width>600)watchFrames.push(performance.now()-mount);
  return drawFrame.call(this,src,...args);
 };
 render(p);await delay(1650);
 CanvasRenderingContext2D.prototype.drawImage=drawFrame;
 record({draws:watchFrames.length,first:+watchFrames[0]?.toFixed(1),worstDraw:+Math.max(...watchFrames.slice(1).map((t,i)=>t-watchFrames[i])).toFixed(1)});
 trace(cold?'cold eight':'eight from map');cancelAnimationFrame(id);
 if(process.env.HEX_STARTUP==='1'){
  expect(watchFrames.length>10,'No playfield');data.cameraFrame='complete';return;
 }
 await snapshot('eight-tide');
 const assets=await load(crowded);record({packed:[...assets.art.values()].filter(a=>a.packed).length});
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
 sample('capture & home');
 const party=choose(crowded,'party'),foes=choose(crowded,'foes');
 expect(party.length===8,'Missing party plans');
 const volley=resolve(crowded,[...party,...foes]);
 const combined={...p,orders:party,revealed:foes,options:[],forecast:volley,mode:'cast'};
 record({orders:party.length+foes.length,casts:volley.events.filter(e=>e.kind==='cast').length});
 render(combined);await delay(200);sample('team orders');
 render({...combined,playback:volley,speed:1});
 for(let i=0;i<70&&!ended;i++)await delay(100);
 expect(ended===1&&phases.join(',')==='move,cast,impact,field','Eight-player playback '+phases);
 sample('eight-player volley');phases.length=0;ended=0;
 const floor=create(1,1,0);const first=base(floor);
 clock();render(first);await delay(1000);trace('cold solo');cancelAnimationFrame(id);
 sample('floor load');await snapshot('first');sample('capture');
 const walkTo=first.options.find(h=>h.cost>0);
 expect(walkTo,'No legal first move');
 const walk=[{unit:first.selected,move:walkTo,action:'guard'}];
 const moved=resolve(floor,walk);
 render({...first,orders:walk,speed:2,playback:moved});
 for(let i=0;i<50&&!ended;i++)await delay(100);
 expect(ended===1&&phases.join(',')==='move,cast,impact,field','Walk playback '+phases);
 record({walking:[...phases],ended});sample('walk');phases.length=0;ended=0;
 const boss=create(8,9,0);
 clock();await prepareRoom(boss);trace('at fork');
 render(base(boss));await delay(700);trace('entry from map');cancelAnimationFrame(id);
 await snapshot('crown');
 const {b,orders,out}=duel();
 const art=await load(b);
 expect(out.events.some(e=>e.kind==='clash'&&e.text==='Steam'),'Missing Steam');
 const plans={...base(b),mode:'cast',orders:orders.slice(0,1),options:[],revealed:orders.slice(1),forecast:out};
 render(plans);await delay(400);await snapshot('forecast');
 await delay(120);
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
 for(const [ms,id] of [[305,'windup'],[335,'launch'],[585,'jet-and-ember'],[1100,'steam']]){
  paint(c,1,v,frame(v,art.g.bounds),art,{...plans,playback:out},1700,timeline(out.events,ms));
  await snapshot(id);
 }
 // A pair of allied orders can paint the same tile without a mid-air clash.
 const pair=structuredClone(b);
 Object.assign(pair.units[1],{id:'p1',seat:1});
 const incoming=[{...orders[0],aim:{q:0,r:0}},{...orders[1],unit:'p1',aim:{q:0,r:0}}];
 const blend=resolve(pair,incoming);
 expect(!blend.events.some(e=>e.kind==='clash')&&waves(blend.events).some(w=>w.event.text==='Steam'&&w.casts.length===2),'Missing friendly Steam');
 const proposed={...plans,battle:pair,orders:incoming,revealed:[],forecast:blend};
 paint(c,1,v,frame(v,art.g.bounds),art,proposed,1700);await snapshot('team-steam-preview');
 paint(c,1,v,frame(v,art.g.bounds),art,{...proposed,playback:blend},1700,timeline(blend.events,1660));
 await snapshot('team-steam');
 const fields=await load(out.battle);
 paint(c,1,v,frame(v,fields.g.bounds),fields,base(out.battle),2000);
 await snapshot('lingering');
 paint(c,1,v,cam,assets,combined,1500);await snapshot('team-plan');
 for(const [phase,offset] of [['cast',590],['impact',180]]){
  paint(c,1,v,cam,assets,{...combined,playback:volley},2100,{phase,offset,flight:phase==='cast'?.38:1,duration:phase==='cast'?1370:775});
  await snapshot('team-'+phase);
 }
 const furnace=battle('FIRE',doors('FIRE',5,2)[1],roster),deck=await load(furnace);
 const spray={unit:'p0',action:'cast',spell:'jet',aim:furnace.rings[0]};
 const heated=resolve(furnace,[spray]),blast=heated.events.find(e=>e.kind==='ring');
 expect(blast?.text==='Steam'&&blast.area.length,'Missing distant Steam');
 const show={...base(furnace),mode:'idle',options:[],orders:[spray],forecast:heated};
 paint(c,1,v,frame(v,deck.g.bounds),deck,show,1100);await snapshot('ring-aim');
 for(const offset of [155,375]){
  paint(c,1,v,frame(v,deck.g.bounds),deck,{...show,playback:heated},1400+offset,{phase:'impact',offset,flight:1,duration:775});
  await snapshot('ring-wave-'+offset);
 }
 const windy=structuredClone(furnace);
 windy.pairs=true;windy.craft=true;
 const source=windy.tiles.find(t=>t.q===-1&&t.r===1);
 Object.assign(source,{field:['fire'],remaining:{fire:2},ttl:2});
 const water={...spray,aim:{q:-1,r:1}};
 const extended=resolve(windy,[water]);
 expect(extended.events.some(e=>e.kind==='wake'&&e.area.length===3&&e.text==='Steam'),'Missing Steam trail');
 const steam={...show,battle:windy,orders:[water],forecast:extended};
 const board=await load(windy);
 paint(c,1,v,frame(v,board.g.bounds),board,steam,1100);await snapshot('trail-aim');
 for(const offset of [105,240,420]){
  paint(c,1,v,frame(v,board.g.bounds),board,{...steam,playback:extended},1400+offset,{phase:'impact',offset,flight:1,duration:775});
  await snapshot('trail-'+offset);
 }
 data.cameraFrame='complete';
}
run().catch(fail);
