// Isolated WebView profile. Exercise real screens and save / resume, with
// a late expedition fixture to check the full spell dock on a dense board.
import '../app/globals.css';
import {createRoot} from 'react-dom/client';
import GameHints from '../app/components/GameHints';
import Forge from '../app/forge/Forge';
import {Trail,Payout} from '../app/forge/Trail';
import {doors} from '../lib/forge/world.ts';
import Arena from '../app/forge/Arena';
import {begin,enroll,step} from '../lib/forge/run.ts';
import {heroes} from '../lib/forge/content.ts';
import {geometry,frame} from '../app/forge/projection.ts';
const el=document.getElementById('game'),root=createRoot(el),data=document.body.dataset;
const delay=ms=>new Promise(r=>setTimeout(r,ms)),log=[];
function record(entry){log.push(entry);data.cameraLog=JSON.stringify(log)}
function fail(e){record(String(e?.stack||e));data.cameraFrame='failed'}
window.addEventListener('error',e=>fail(e.error));
window.addEventListener('unhandledrejection',e=>fail(e.reason));
const q=s=>document.querySelector(s),btn=t=>[...document.querySelectorAll('button')].find(x=>x.textContent.startsWith(t));
async function wait(get){
 for(let n=0;n<150;n++){if(get())return get();await delay(60)}
 throw Error(String(get)+' '+el.innerText.slice(-280))
}
async function press(get){const b=await wait(get);if(b.disabled)throw Error('disabled '+get);b.click();await delay(165)}
const stored=()=>JSON.parse(localStorage.getItem('hex.expedition.1'));
async function shot(name){
 await delay(350);record([name,el.innerText.slice(0,68)]);
 const sc=q('.x-game');
 if(sc.scrollWidth>innerWidth+2||sc.scrollHeight>innerHeight+2)throw Error('Overflow '+name+' '+sc.scrollWidth+'×'+sc.scrollHeight);
 data.cameraFrame=name;while(data.cameraFrame)await delay(70);
}
async function run(){
 history.replaceState(null,'','/tower?seed=FIRE');
 root.render(<><Forge/><GameHints/></>);
 await wait(()=>q('[data-hex-solo]'));await delay(570);await shot('roster');
 for(const [name,scale,label] of [['Sy Laas','Small','sy'],['Spai Si Meetboll','Medium','spai'],['Mifu','Small','mifu']]){
  await press(()=>q('.x-gallery button[aria-label="'+name+'"]'));
  await wait(()=>q('.x-model .pf-champion[data-animation-ready="true"]'));
  if(q('.x-identity h2').textContent!==name||q('.x-model').dataset.scale!==scale)throw Error('Incorrect champion '+name);
  await shot(label);
 }
 await press(()=>q('.x-gallery button[aria-label="Oh Tipi"]'));
 await press(()=>btn('Edit spells'));await shot('book');await press(()=>btn('Done'));
 await press(()=>q('[data-hex-solo]'));await press(()=>btn('Scout'));await shot('map');
 await press(()=>q('[data-hex-enter]'));await wait(()=>q('.forge-field'));await shot('planning');
 await press(()=>q('[data-hex-spell]'));
 const b=stored().run.fronts[0].game;
 const c=q('.forge-field'),r=c.getBoundingClientRect(),g=geometry(b),cam=frame({w:r.width,h:r.height},g.bounds);
 const a=g.place(b.units.at(-1)),p={clientX:r.left+r.width/2+(a.x-cam.x)*cam.scale,clientY:r.top+r.height/2+(a.y-cam.y)*cam.scale};
 c.dispatchEvent(new PointerEvent('pointermove',p));await delay(175);
 await shot('aim');
 c.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));await delay(170);
 if(!stored().run.fronts[0].draft[0]?.spell)throw Error('missing committed aim '+el.innerText);
 await press(()=>q('[data-hex-ready]'));await shot('casting');
 await wait(()=>!q('.x-play'));await shot('aftermath');
 await press(()=>btn('Replay'));await wait(()=>btn('Skip'));await press(()=>btn('Skip'));
 await press(()=>btn('Menu'));await press(()=>btn('Save &'));
 await press(()=>btn('Resume'));await wait(()=>btn('Replay'));record('Resume OK');
 const build=h=>({hero:h.id,kit:h.kit,name:''});
 let run=begin('FIRE',build(heroes.oh_tipi),true);
 for(const id of ['s_wayne','red_baron','fimu_yashiha','sai_laas','spai_si','treevor_mason','pah_ulusz'])run=enroll(run,build(heroes[id]));
 let scout=step(run,0,{op:'start',floor:1});
 scout.floor=4;
 for(const s of scout.seats){
  scout=step(scout,s.seat,{op:'pick',lane:[1,0,2][s.seat%3],floor:4});
 }
 scout.scouts={0:[0,1,2],1:[0,1,2],2:[0,1,2]};
 for(const s of scout.seats){
  s.routes=[1,1,s.seat%3];s.clues=2;s.perks= [];
 }
 for(const i of [1,2,3])scout=step(scout,i,{op:'lock',lane:scout.seats[i].lane,floor:4});
 const screen=(floor,child)=>root.render(<main className="x-game"><div className="x-stage"><header className="x-top">Floor {floor}</header>{child}</div></main>);
 screen(4,<Trail session={{view:{run:scout,seat:0},send(){}}}/>);
 await wait(()=>q('.x-count'));
 await shot('crossing');
 if(q('.x-routepanel').getBoundingClientRect().bottom>innerHeight+1||q('.x-count').children.length!==5)throw Error('Clipped map');
 const camp=doors('FIRE',3).find(d=>d.kind==='camp').lane;
 let group=step(run,0,{op:'start',floor:1});
 group.floor=3;
 for(const s of group.seats)s.routes=[1,1];
 for(let i=0;i<8;i++)group=step(group,i,{op:'lock',floor:3,lane:i===0?camp:i===7?2-camp:1});
 let viewing;
 screen(3,<Payout session={{view:{run:group,seat:0},send(){}}} watch={n=>viewing=n}/>);
 await press(()=>q('.x-rescue button'));
 const f=group.fronts.find(g=>g.seats.includes(viewing));
 if(!f)throw Error('No watch target');
 const offer={view:{run:group,seat:0},send(m){group=step(group,0,{...m,floor:3})}};
 screen(3,<Arena key="aid" session={offer} f={f} muted speed={1} playing={false} end={()=>{}} onPhase={()=>{}}/>);
 await wait(()=>q('.x-aid button'));await shot('assist');await press(()=>q('.x-aid button'));
 if(!group.fronts.some(t=>t.game?.aid?.length))throw Error('No shield');
 run.floor=8;run=step(run,0,{op:'start',floor:8});
 for(const s of run.seats)s.routes=[1,1,1,1,1,1,s.seat%3];
 for(let i=0;i<8;i++)run=step(run,i,{op:'lock',floor:8,lane:1});
 run=step(run,1,{op:'plan',floor:8,round:1,orders:[{unit:'p1',guard:true}]});
 root.render(<main className="x-game"><div className="x-stage"><header className="x-top">Floor 8</header><Arena session={{view:{run,seat:0},send(){}}} f={run.fronts[0]} muted speed={1} playing={false} end={()=>{}} onPhase={()=>{}}/></div></main>);
 await delay(630);await shot('coop');
 await press(()=>q('[data-hex-spell]'));await shot('relay');
 if(!btn('Bend')?.textContent.includes('Free'))throw Error('Reunion did not waive Bend cost');
 await press(()=>q('.x-bend button+button'));await shot('corner');
 data.cameraFrame='complete'
}
run().catch(fail);
