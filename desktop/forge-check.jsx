// Isolated WebView profile. Exercise real screens and save / resume, with
// a late expedition fixture to check the full spell dock on a dense board.
import '../app/globals.css';
import {createRoot} from 'react-dom/client';
import GameHints from '../app/components/GameHints';
import Forge,{Expedition} from '../app/forge/Forge';
import {Trail,Payout} from '../app/forge/Trail';
import {doors} from '../lib/forge/world.ts';
import {routeAdvice,suggestions} from '../lib/forge/crossing.ts';
import Arena from '../app/forge/Arena';
import {begin,enroll,step} from '../lib/forge/run.ts';
import {corners,moves} from '../lib/forge/geometry.ts';
import {same} from '../lib/forge/model.ts';
import {Lobby} from '../app/forge/Home';
import {Party} from '../app/forge/Party';
import {reaction} from '../lib/forge/reactions.ts';
import {heroes} from '../lib/forge/content.ts';
import {weaponIds} from '../lib/forge/weapons.ts';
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
async function narrowParty(run){
 const host=document.createElement('iframe');
 host.style.cssText='position:fixed;inset:0 auto auto 0;width:886px;height:720px;border:none;z-index:5000;background:#081926';
 document.body.append(host);
 const doc=host.contentDocument;
 for(const rule of document.querySelectorAll('style,link[rel="stylesheet"]'))doc.head.append(rule.cloneNode(true));
 const container=doc.createElement('div');
 doc.body.style.margin=0;doc.body.append(container);
 const test=createRoot(container);
 test.render(<main className="x-game"><div className="x-stage"><header className="x-top">Floor 8</header><Arena session={{view:{run,seat:0},send(){}}} f={run.fronts[0]} muted speed={1} playing={false} end={()=>{}} onPhase={()=>{}}/></div></main>);
 await wait(()=>doc.querySelector('.x-commands'));await doc.fonts.ready;
 for(const [w,h,label] of [[886,720,'narrow-party'],[547,492,'pane-party']]){
  host.style.width=w+'px';host.style.height=h+'px';
  await shot(label);
 const shell=doc.querySelector('.x-game');
 const overflow=[...doc.querySelectorAll('.x-commands,.x-commands button,.x-rail')].filter(n=>n.scrollWidth>n.clientWidth+3).map(n=>n.className+' '+n.textContent.slice(0,14));
 const buttons=Array.from(doc.querySelectorAll('.friends .x-combatant'));
 const portraits=buttons.length;
 const positions=()=>buttons.map(b=>b.getBoundingClientRect().y);
 const before=positions();
 const focus=buttons[3];
 host.focus({preventScroll:true});
 focus.focus({preventScroll:true});
 await wait(()=>doc.activeElement===focus&&focus.matches('[data-inspect]'));
 await delay(110);
 if(!focus.matches('[data-inspect]')||positions().some((y,i)=>Math.abs(y-before[i])>1))throw Error('Focus moved a player card '+JSON.stringify({before,after:positions(),focus:focus.matches('[data-inspect]')}));
 focus.blur();
 const last=doc.querySelector('.friends .x-combatant:last-child').getBoundingClientRect();
 const top=doc.querySelector('.x-commands').getBoundingClientRect().top;
 record({width:shell.scrollWidth,height:shell.scrollHeight,overflow,portraits});
 if(shell.scrollWidth>w+2||shell.scrollHeight>h+2||last.bottom>top||portraits!==8||overflow.length)throw Error('Crowded split window '+JSON.stringify(overflow));
 }
 test.unmount();host.remove();
}
async function shot(name){
 await delay(350);record([name,el.innerText.slice(0,68)]);
 const sc=q('.x-game');
 if(sc.scrollWidth>innerWidth+2||sc.scrollHeight>innerHeight+2)throw Error('Overflow '+name+' '+sc.scrollWidth+'×'+sc.scrollHeight);
 data.cameraFrame=name;while(data.cameraFrame)await delay(70);
}
// Render the real roster in split and full windows, using the same assets
// and fonts as the desktop profile. No game state is written in this frame.
async function checkWidths(){
 const iframe=document.createElement('iframe');
 iframe.src='/index.html?roster-check';
 iframe.style.cssText='position:fixed;top:0;left:0;border:0;pointer-events:none';
 const loaded=new Promise(done=>iframe.onload=done);
 document.body.append(iframe);await loaded;
 const doc=iframe.contentDocument,find=s=>doc.querySelector(s);
 await wait(()=>find('.x-model'));
 await doc.fonts.ready;
 const tick=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
 const faults=[];
 const sizes=[[760,640],[886,798],[1024,640],[1280,720],[1920,1080]];
 for(const [w,h] of sizes){
  iframe.width=w;iframe.height=h;
  find('.x-filter button').click();await tick();
  const top=()=>find('.x-gallery').getBoundingClientRect().top,feet=()=>find('.x-model').getBoundingClientRect().top;
  const y=top(),anchor=feet(),game=find('.x-game');
  for(const card of doc.querySelectorAll('.x-picks button')){
   if(card.scrollHeight>card.clientHeight+1||card.scrollWidth>card.clientWidth+1)faults.push([w,'starter',card.ariaLabel]);
  }
  find('.x-filter button:last-child').click();await tick();
  const cards=[...doc.querySelectorAll('.x-all button')];
  if(cards.length!==Object.keys(heroes).length)throw Error('Missing champions at '+w);
  for(const card of cards){
   card.click();await tick();
   if(game.scrollHeight>h+1||game.scrollWidth>w+1||Math.abs(y-top())>1||Math.abs(anchor-feet())>1)
    faults.push([w,card.ariaLabel,game.scrollWidth,game.scrollHeight,top()-y,feet()-anchor]);
  }
 }
 iframe.remove();
 record({widths:sizes.map(([w])=>w),faults:faults.slice(0,7)});
 if(faults.length)throw Error('Roster layout '+JSON.stringify(faults.slice(0,7)));
}
async function run(){
 history.replaceState(null,'','/tower?seed=FIRE');
 root.render(<><Forge/><GameHints/></>);
 await wait(()=>q('[data-hex-solo]'));await delay(570);await shot('roster');
 const first=Array.from(document.querySelectorAll('.x-picks button'));
 const top=()=>q('.x-gallery').getBoundingClientRect().top;
 const feet=()=>q('.x-model').getBoundingClientRect().top;
 const galleryTop=top(),footLine=feet();
 const markers=()=>[...document.querySelectorAll('.x-gallery button')].map(button=>{
  const hero=Object.values(heroes).find(h=>h.name===button.getAttribute('aria-label'));
  if(!hero||button.querySelector('[data-affinities]')?.dataset.affinities!==hero.elements.join(' '))throw Error('Incorrect miniature affinities');
  return hero;
 });
 if(markers().length!==8)throw Error('Missing starter hex');
 const sheet=q('.x-model img');
 q('.x-spot').click();
 await wait(()=>q('.x-spot[data-casting="true"]'));
 await shot('affinity');
 await wait(()=>q('.x-spot[data-casting="false"]'));
 if(sheet!==q('.x-model img')||feet()!==footLine)throw Error('The cast replaced the sprite or moved its anchor');
 if(first.map(b=>b.getAttribute('aria-label')).join('|')!=="Oh Tipi|S. Wayne|The Red Baron|Steezo|Treevor the Mason|Oll' I|Waka Aren Si|Wa Bidi")throw Error('Missing first pick');
 for(const card of first)if(card.scrollWidth>card.clientWidth+1||card.scrollHeight>card.clientHeight+1)throw Error('Clipped starter '+card.getAttribute('aria-label'));
 first[0].dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowDown',bubbles:true}));
 await wait(()=>q('.x-identity h2').textContent==='Treevor the Mason');
 await press(()=>q('.x-recipes button'));
 await wait(()=>q('.x-mixbook'));
 if(q('.x-mixbook').children.length!==4||!q('.x-mixbook').textContent.includes('Sandstorm'))throw Error('Missing pair mix');
 await shot('mixes');await press(()=>q('.x-modal button'));
 await press(()=>q('.x-filter button:last-child'));await shot('all');
 const all=markers(),buttons=[...document.querySelectorAll('.x-all button')];
 if(all.length!==Object.keys(heroes).length)throw Error('Missing champion');
 for(const [i,h] of all.entries()){
  if(h.elements.length!==1+Math.floor(i/13))throw Error('Wrong affinity row for '+h.name);
 }
 const drift=[];
 for(const [i,h] of all.entries()){
  buttons[i].click();
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  if(q('.x-spot [data-affinities]')?.dataset.affinities!==h.elements.join(' ')||
    q('.x-model .pf-champion')?.dataset.character!==h.id)throw Error('Incorrect hero hex '+h.id);
  const els=h.elements,pairs=els.flatMap((e,j)=>els.slice(j+1).map(f=>[e,f]));
  if(els.length===1&&!q('.x-recipes').textContent.includes('Specialist'))throw Error('Missing specialist cue '+h.id);
  const recipes=[...document.querySelectorAll('.x-recipes [data-mix]')];
  if(pairs.length!==recipes.length||pairs.some(es=>!recipes.some(r=>r.dataset.mix===es.join(' ')&&r.dataset.tip.includes(reaction(es).name))))throw Error('Wrong mixes for '+h.name);
  if(q('.x-recipes').scrollWidth>q('.x-showcase').clientWidth+1)throw Error('Recipes overflow '+h.name);
  if(Math.abs(top()-galleryTop)>1||Math.abs(feet()-footLine)>1)drift.push([h.id,top()-galleryTop,feet()-footLine]);
 }
 record({checked:all.length,drift});
 if(drift.length)throw Error('Selection jumps '+JSON.stringify(drift));
 await checkWidths();
 for(const [name,scale,label] of [['Dash Kins','Small','dash'],['Ler Ahh','Small','ler'],['Maar Ihk','Large','maar'],['Din Ihs','Medium','din'],['Kirtap Reburg','Small','kirtap'],['Der Scheer','Medium','scheer'],['Sy Laas','Small','sy'],['Spai Si Meetboll','Medium','spai'],['Mifu','Small','mifu']]){
  await press(()=>q('.x-gallery button[aria-label="'+name+'"]'));
  await wait(()=>q('.x-model .pf-champion[data-animation-ready="true"]'));
  if(q('.x-identity h2').textContent!==name||q('.x-model').dataset.scale!==scale)throw Error('Incorrect champion '+name);
  if((label==='dash'||label==='ler')&&(
   q('.x-identity .x-line span')?.textContent!=='Small Seakin'||!q('.x-heritage')?.textContent.includes('Cast 1 farther while Wet')
  ))throw Error('Missing Seakin identity or Tidecall '+name);
  await shot(label);
 }
 await press(()=>q('.x-gallery button[aria-label="Oh Tipi"]'));
 if(q('.x-spot [data-affinities]')?.dataset.affinities!=='water')throw Error('Oh Tipi must start with Water only');
 await press(()=>q('[data-specialist="water"]'));await wait(()=>q('[data-turn="0"]'));
 for(let i=1;i<=6;i++){
  await press(()=>q('.x-match-book'));if(q('.x-match-book').dataset.turn!==String(i%6))throw Error('Match diagram failed to turn');
 }
 await shot('ice-run');await press(()=>btn('Close'));
 await press(()=>q('[data-hex-signs]'));if(document.querySelectorAll('[data-star]').length!==12)throw Error('Missing signs');await shot('signs');await press(()=>q('[data-star="oak"]'));await shot('oak');
 await press(()=>q('[data-hex-signs]'));await press(()=>q('[data-star="owl"]'));await shot('owl');
 await press(()=>q('[data-hex-signs]'));await press(()=>q('[data-star="comet"]'));
 await press(()=>btn('Spellbook'));await shot('book');await press(()=>btn('Close'));
 await press(()=>q('[data-hex-solo]'));await press(()=>btn('Scout'));await shot('map');
 await press(()=>q('[data-hex-enter]'));await wait(()=>q('.forge-field'));await shot('planning');
 await press(()=>btn('Field guide'));await shot('guide');await press(()=>btn('Elements'));await shot('elements');await press(()=>btn('Spells'));await wait(()=>q('.x-match-book'));
 if(!q('.x-match-book').textContent.includes('Ice Run'))throw Error('No matching field technique in book');
 await shot('matches');await press(()=>btn('Close'));
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'/',bubbles:true,cancelable:true}));
 const search=await wait(()=>q('[data-find]'));
 await wait(()=>document.activeElement===search);
 const query=async (term,match)=>{
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(search,term);
  search.dispatchEvent(new Event('input',{bubbles:true}));
  await wait(()=>q('.x-guide dt')?.textContent===match);
 };
 await query('effort','Steps');await shot('steps');
 await query('AP','AP');await query('steam','Steam');
 await press(()=>btn('Close'));
 record('Field guide shortcut, focus, old movement term, AP and Steam OK');
 await press(()=>q('[data-hex-spell]'));
 await wait(()=>q('[data-shot="hit"]'));
 await shot('two-plans');
 q('[data-shot="hit"]').focus();await delay(145);
 await wait(()=>q('[data-shot-preview="hit"]'));
 await shot('step-preview');
 if(stored().run.fronts[0].draft.length)throw Error('Comparison changed the saved plan');
 await press(()=>q('[data-shot="hit"]'));
 await wait(()=>stored().run.fronts[0].draft[0]?.move);
 await press(()=>btn('Undo'));
 await wait(()=>!stored().run.fronts[0].draft.length);
 await press(()=>q('[data-hex-spell]'));
 const b=stored().run.fronts[0].game;
 const c=q('.forge-field'),r=c.getBoundingClientRect(),g=geometry(b),cam=frame({w:r.width,h:r.height},g.bounds);
 const a=g.place(b.units.at(-1)),p={clientX:r.left+r.width/2+(a.x-cam.x)*cam.scale,clientY:r.top+r.height/2+(a.y-cam.y)*cam.scale};
 c.dispatchEvent(new PointerEvent('pointermove',p));await delay(175);
 await shot('aim');
 c.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));await delay(170);
 if(!stored().run.fronts[0].draft[0]?.spell)throw Error('missing committed aim '+el.innerText);
 await press(()=>q('[data-hex-ready]'));await shot('casting');await press(()=>btn('Pause'));await delay(400);await press(()=>btn('Resume turn'));
 await wait(()=>!q('.x-play'));await shot('aftermath');
 if(!stored().run.fronts[0].game.units[0].echo)throw Error('No echo on Fire contact');
 await press(()=>q('[data-hex-blend]'));await shot('blend');
 if(q('[data-hex-blend]').getAttribute('aria-pressed')!=='true')throw Error('Blend not armed');
 c.dispatchEvent(new PointerEvent('pointermove',p));
 await wait(()=>q('[data-echo-compare]'));
 if(!q('[data-echo-compare]').textContent.includes('Plain 10 HP')||!q('[data-echo-compare]').textContent.includes('Blend 20 HP'))throw Error('Incorrect echo comparison');
 await shot('compare');
 await press(()=>btn('Replay'));await wait(()=>btn('Skip'));await press(()=>btn('Skip'));
 await press(()=>btn('Menu'));await press(()=>btn('Save &'));
 await press(()=>btn('Resume'));await wait(()=>btn('Replay'));record('Resume OK');
 const build=h=>({hero:h.id,sign:'comet',name:''});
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
 // A hidden door stays hidden even while the party is weighing the early split.
 const fork=step(run,0,{op:'start',floor:1});
 fork.floor=5;
 for(const s of fork.seats){s.routes=[1,1,1,s.seat%3];s.clues=2}
 screen(5,<Trail key="early-bonus" session={{view:{run:fork,seat:0},send(){}}}/>);
 await wait(()=>q('.x-route-goal p')?.textContent.includes('1 fewer'));
 if(q('.x-door.seen'))throw Error('Coverage revealed a door');
 const scoutLanes=[...document.querySelectorAll('.x-scout[data-scout-seat]')];
 if(scoutLanes.length!==3||new Set(scoutLanes.map(el=>el.dataset.scoutSeat)).size!==3)throw Error('Missing or duplicated route volunteer');
 await shot('early-crossing');
 const bonusRun=begin('TIDE',build(heroes.oh_tipi));
 bonusRun.floor=8;
 Object.assign(bonusRun.seats[0],{routes:[1,1,1,1,1,1,1],weapons:['trident','bow','maul'],hands:{oh_tipi:'trident'}});
 screen(8,<Trail key="support-stats" session={{view:{run:bonusRun,seat:0},send(){}}}/>);
 await wait(()=>q('[data-summit-support="2"]')?.textContent==='+40 HP');
 await shot('summit-support');
 await press(()=>q('.x-open-pack'));await wait(()=>q('.x-stock')?.textContent.includes('+40 HP'));
 await press(()=>btn('Close'));
 record('Optional crossing, concealed doors and summit HP in inventory OK');
 const five=structuredClone(run);five.seats=five.seats.slice(0,5);
 let split=step(five,0,{op:'start',floor:1});
 split.floor=5;
 for(const s of split.seats){s.routes=[1,1,1,1];s.clues=2}
 split.scouts={0:[1],2:[1]};
 screen(5,<Trail key="advice" session={{view:{run:split,seat:0},send(){}}}/>);
 await wait(()=>q('.x-suggestion'));await shot('advice');
 const dangerous=doors('FIRE',5,split.rules).find(d=>d.kind==='elite').lane;
 split=step(split,1,{op:'pick',floor:5,lane:dangerous});
 screen(5,<Trail key="elite" session={{view:{run:split,seat:0},send(){}}}/>);
 await wait(()=>q('.x-route-goal [data-danger]')?.textContent.includes('rivals'));await shot('backup');
 // A full TIDE draft sends three to camp and two to the elite. One
 // volunteer can take the public invitation without moving a teammate.
 let wing=step({...run,seed:'TIDE'},0,{op:'start',floor:1});
 wing.floor=6;
 for(const p of wing.seats){
  const last=[0,1,1][p.seat%3];
  p.routes=[1,1,1,p.seat%3,last];p.paths=last?[0,1,2]:[0,1];
  p.clues=2;p.lane=[1,0,2][p.seat%3];
 }
 let volunteer=0;
 const drawWing=()=>screen(6,<Trail key="tide" session={{view:{run:wing,seat:volunteer},send(m){wing=step(wing,volunteer,{...m,floor:6});drawWing()}}}/>);
 drawWing();await wait(()=>q('[aria-label="Scout West"]'));
 if(q('.x-door.seen')||q('[data-reinforce]'))throw Error('Hidden door leaked into advice');
 await press(()=>q('[aria-label="Scout West"]'));
 wing=step(wing,2,{op:'scout',floor:6,lane:2,seen:0});
 const plan=suggestions(wing);
 const volunteers=wing.seats.filter(s=>routeAdvice(wing,s.seat,plan).reinforce===2);
 if(volunteers.length!==1)throw Error('Expected one volunteer, got '+volunteers.length);
 volunteer=volunteers[0].seat;
 drawWing();await wait(()=>q('.x-matchup[data-under]'));
 if(q('[data-reinforce]')||q('[data-state="Suggested"]'))throw Error('Automatic plan overrode player picks');
 await press(()=>q('[data-show-plan]'));
 await wait(()=>q('[data-reinforce="2"]'));if(!q('.x-matchup[data-under]')?.textContent.includes('2 vs 3'))throw Error('Missing public matchup');
 await shot('reinforce');
 const before=wing.seats.map(s=>s.lane);
 await press(()=>q('[data-reinforce="2"]'));await wait(()=>!q('[data-reinforce]'));
 if(wing.seats[volunteer].lane!==2||wing.seats.some(s=>s.locked||s.seat!==volunteer&&s.lane!==before[s.seat]))throw Error('Reinforcement changed another seat');
 await shot('supported');record('Shared scout and one-player reinforcement OK');
 const caller=volunteer;
 await press(()=>q('[data-call="2"]'));
 if(!wing.seats[caller].calling)throw Error('Call did not open');
 volunteer=wing.seats.find(s=>s.lane!==2&&s.paths.includes(2)).seat;
 drawWing();await wait(()=>q('[data-answer]'));await shot('friend-call');
 await press(()=>q('[data-answer]').closest('button'));
 if(wing.seats[caller].calling||wing.seats[volunteer].lane!==2||wing.seats[volunteer].locked)throw Error('Call did not resolve');
 record('A friend answered a call without committing the team');
 let free=step(step(five,0,{op:'mode',floor:1,linked:false}),0,{op:'start',floor:1});
 free.floor=6;
 for(const s of free.seats){s.routes=[1,1,1,1,s.seat%2];s.clues=2}
 Object.assign(free.seats[0],{wounds:{oh_tipi:7},allies:['haara'],reserves:{haara:heroes.haara.kit}});
 free=step(free,1,{op:'pick',floor:6,lane:1});
 const journey=()=>screen(6,<Trail key="endurance" session={{view:{run:free,seat:0},send(m){free=step(free,0,{...m,floor:6});journey()}}}/>);
 journey();await wait(()=>q('.x-bio-link')?.textContent.includes('40/110 HP'));await wait(()=>q('[data-recovery-preview]')?.textContent.includes('40 → 110 HP'));
 await shot('wounds');
 await press(()=>q('.x-door:nth-child(2) .x-pick'));
 await wait(()=>q('.x-bio-link')?.textContent.includes('110/110 HP')&&q('.x-return')?.textContent.includes('echo'));
 await shot('reunion');
 let trip=step(step(run,0,{op:'mode',floor:1,linked:false}),0,{op:'start',floor:1});
 trip.floor=6;
 for(const s of trip.seats){
  s.routes=[1,1,1,1,s.seat%3];s.clues=2;s.lane=1;
 }
 trip.scouts={1:[1,2]};
 const seeEcho=()=>screen(6,<Trail key="echoes" session={{view:{run:trip,seat:0},send(m){trip=step(trip,0,{...m,floor:6});seeEcho()}}}/>);
 seeEcho();
 const choiceEcho=await wait(()=>q('[data-echo-pick][aria-pressed=false]'));
 await press(()=>choiceEcho);
 if(trip.seats[0].borrow!==choiceEcho.dataset.echoPick||choiceEcho.getAttribute('aria-pressed')!=='true')throw Error('Echo choice on regroup');
 await shot('echo-choice');
 trip.cleanFloors=[5];seeEcho();
 await wait(()=>document.querySelectorAll('[data-echo-pick]').length===6);
 await shot('clean-sweep');
 record('Echo selection and three-room reward OK');
 // Take a real knockout opportunity before either fight ends.
 let rescue=step(step(run,0,{op:'mode',floor:1,linked:false}),0,{op:'start',floor:1});
 rescue.floor=5;
 for(const s of rescue.seats){s.routes=[1,1,1,1];s.clues=2}
 for(let i=0;i<8;i++)rescue=step(rescue,i,{op:'lock',floor:5,lane:1+i%2});
 rescue.fronts[0].game.units.find(u=>u.seat<0).hp=0;
 rescue.fronts[1].game.units.find(u=>u.seat===3).hp=2;
 function onFront(){
  root.render(<main className="x-game"><Expedition session={{view:{run:rescue,seat:0,version:1,code:'RIVER42'},send(m){rescue=step(rescue,0,{...m,floor:5});onFront()}}} guide={()=>{}}/></main>);
 }
 onFront();await wait(()=>q('[data-help="p3"]'));await delay(640);await shot('early-aid');
 await press(()=>q('[data-help="p3"]'));
 if(!rescue.fronts[1].game.aid?.[0]?.heal||q('[data-help]'))throw Error('Shield was not spent');
 if(rescue.fronts[1].game.rally?.from!==0)throw Error('Missing credit on the receiving path');
 {
  // A five-friend reunion, first with hidden rooms, then a lethal burn.
  let joined=step(five,0,{op:'start',floor:1});
  joined.floor=5;
  for(const s of joined.seats){s.routes=[1,1,1,s.seat%2];s.clues=2}
  const lanes=[1,1,2,2,2];
  for(const [i,lane] of lanes.entries())joined=step(joined,i,{op:'pick',floor:5,lane});
  const present=()=>screen(5,<Trail key="rally-route" session={{view:{run:joined,seat:0},send(){}}}/>);
  present();
  await wait(()=>q('[data-map-rally]'));
  if(q('.x-door.seen')||!q('[data-rally-path]')?.dataset.tip.includes('if this is a fight'))throw Error('Rally revealed a hidden room');
  joined=structuredClone(joined);
  joined.scouts={0:[1],1:[1],2:[1]};present();await wait(()=>q('.x-door.seen'));
  await shot('rally-route');
  for(const [i,lane] of lanes.entries())joined=step(joined,i,{op:'lock',floor:5,lane});
  const f=joined.fronts.find(g=>g.seats.includes(0)),b=f.game;
  if(b.rally?.from!=='reunion')throw Error('Reunion did not match preview');
  const unit=b.units.find(u=>u.id==='p1');
  Object.assign(unit,{hp:1,status:{burn:1},perks:[],sign:'comet'});
  Object.assign(b.tiles.find(t=>same(t,unit)),{ground:'grass',field:undefined,rune:undefined});
  f.reports=[];
  screen(5,<Arena key="rally-lifeline" session={{view:{run:joined,seat:0},send(){throw Error('Rally committed')}}} f={f} muted speed={1} playing={false} end={()=>{}} onPhase={()=>{}}/>);
  await wait(()=>q('[data-rally="p1"]')?.textContent.includes('30 HP'));
  if(b.rally.spent)throw Error('Preview spent the rescue');
  await shot('rally-forecast');
  record('Early aid, private route preview and one shared Rally OK');
 }
 // A five-seat group can still change its mind before committing.
 let warning=step(five,0,{op:'start',floor:1});
 warning.floor=4;
 for(const s of warning.seats){s.routes=[1,1,s.seat%2];s.clues=2;s.lane=1}
 screen(4,<Trail key="outlook" session={{view:{run:warning,seat:0},send(){}}}/>);
 await wait(()=>q('.x-route-goal')?.textContent.includes('all 3 paths next floor'));
 await shot('outlook');
 let trek=step(step(run,0,{op:'mode',floor:1,linked:false}),0,{op:'start',floor:1});
 trek.floor=5;
 for(const s of trek.seats){s.routes=[1,1,1,1];s.clues=2;s.fatigue={[s.hero]:4}}
 Object.assign(trek.seats[0],{wounds:{oh_tipi:1},allies:['haara'],reserves:{haara:heroes.haara.kit}});
 const drawTrail=()=>screen(5,<Trail key="long" session={{view:{run:trek,seat:0},send(m){trek=step(trek,0,{...m,floor:5});drawTrail()}}}/>);
 drawTrail();await wait(()=>q('.x-fatigue'));await shot('strained');
 if(q('.x-door.seen'))throw Error('An unscouted room is exposed');
 await press(()=>q('[aria-label="Scout Centre"]'));await wait(()=>q('[aria-label="Survey Centre"]'));
 if(q('.x-door .x-sketch'))throw Error('Layout leaked on first scout');
 await press(()=>q('[aria-label="Survey Centre"]'));
 if(!q('.x-door .x-sketch')||q('[aria-label="Survey Centre"]'))throw Error('Survey did not finish');
 trek=step(trek,2,{op:'scout',lane:0,floor:5});trek=step(trek,3,{op:'scout',lane:2,floor:5});
 const fresh=trek;
 trek=structuredClone(trek);trek.seats[0].wounds.oh_tipi=2;
 drawTrail();await wait(()=>q('[data-wide-rest]'));await shot('hp-gate');
 if(q('[data-spread="3"]'))throw Error('Suggested a third fight at 50 HP');
 if(!q('[data-rest-swap]'))throw Error('Missing swap to a rested recruit');
 trek=fresh;
 drawTrail();await wait(()=>q('[data-show-plan]'));
 if(q('[data-state="Suggested"]')||!q('[data-hex-enter]').disabled)throw Error('Unrequested plan picked a route');
 const door=q('[data-lane="1"] .x-pick');
 door.focus();await wait(()=>q('[data-arrival="1"]')?.textContent.includes('HP'));await shot('compare');
 if(trek.seats.some(s=>s.lane!==undefined))throw Error('Preview changed a path');
 await press(()=>q('[data-show-plan]'));await wait(()=>q('.x-suggestion'));await shot('survey');
 if(!q('[data-spread="2"][aria-pressed="true"]'))throw Error('Third scout escalated risk');
 await press(()=>q('[data-spread="3"]'));
 await wait(()=>q('[data-spread="3"][aria-pressed="true"]'));
 if(trek.proposal?.paths!==3||trek.seats.some(s=>s.lane!==undefined||s.locked))throw Error('Advisory path picked for a player');
 await shot('wide');
 await press(()=>q('[data-spread="2"]'));
 await wait(()=>q('[data-spread="2"][aria-pressed="true"]'));
 await press(()=>q('[data-hex-enter]'));
 if(trek.seats[0].lane===undefined||trek.seats[0].locked)throw Error('Suggestion should pick without locking');
 await press(()=>q('.x-swap'));
 if(trek.seats[0].hero!=='haara'||q('.x-fatigue'))throw Error('A rested substitute inherited fatigue');
 const me=scout.seats[0];
 me.weapons=['trident','bow','maul','staff','saber'];
 me.hands={oh_tipi:'trident'};
 me.allies=['fimu_yashiha'];me.reserves={fimu_yashiha:heroes.fimu_yashiha.kit};
 scout.seats[6].weapons=['sickle'];scout.seats[6].hands={treevor_mason:'sickle'};
 function route(){
  screen(4,<Trail session={{view:{run:scout,seat:0},send(m){scout=step(scout,0,{...m,floor:4});route()}}}/>);
 }
 route();
 await wait(()=>q('.x-count'));
 await shot('crossing');
 if(q('.x-routepanel').getBoundingClientRect().bottom>innerHeight+1||q('.x-count').children.length!==5)throw Error('Clipped map');
 await press(()=>q('.x-open-pack'));await press(()=>q('.x-rack [data-weapon="bow"]')?.closest('button'));
 await press(()=>q('.x-turn'));await shot('pack');
 await press(()=>btn('Equip on'));if(scout.seats[0].hands.oh_tipi!=='bow')throw Error('Equip failed');
 await press(()=>q('.x-open-pack'));await press(()=>btn('Trade'));
 const who=q('[aria-label="Trade with"]');
 who.value='6';who.dispatchEvent(new Event('change',{bubbles:true}));await delay(200);
 await press(()=>q('.x-modal .x-tabs [data-weapon="sickle"]')?.closest('button'));
 await shot('exchange');await press(()=>btn('Offer swap'));
 await shot('pending');
 screen(4,<Trail key="recipient" session={{view:{run:scout,seat:6},send(){}}}/>);
 await wait(()=>q('.x-deal'));await shot('recipient');
 scout=step(scout,6,{op:'accept',floor:4,from:0,weapon:'bow',want:'sickle'});
 if(scout.seats[0].hands.oh_tipi!=='sickle'||scout.seats[6].hands.treevor_mason!=='bow')throw Error('Swap failed');
 let find=begin('MOSS',build(heroes.oh_tipi));find.floor=2;
 find=step(find,0,{op:'lock',floor:2,lane:1});
 const play=()=>screen(2,<Arena key="drop" session={{view:{run:find,seat:0},send(m){find=step(find,0,{...m,floor:2});play()}}} f={find.fronts[0]} muted speed={1} playing={false} end={()=>{}} onPhase={()=>{}}/>);
 play();await wait(()=>q('.forge-field'));await delay(400);
 const bb=find.fronts[0].game,canvas=q('.forge-field'),box=canvas.getBoundingClientRect(),grid=geometry(bb);
 const frame2=frame({w:box.width,h:box.height},grid.bounds),z=grid.place(bb.find);
 canvas.dispatchEvent(new PointerEvent('pointermove',{clientX:box.left+box.width/2+(z.x-frame2.x)*frame2.scale,clientY:box.top+box.height/2+(z.y-frame2.y)*frame2.scale}));
 await wait(()=>q('.x-float')?.textContent.includes('Finish here'));await shot('pickup');
 canvas.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));await delay(150);await press(()=>q('[data-hex-ready]'));
 if(find.seats[0].weapons?.[0]!==bb.find.weapon)throw Error('Pickup command missed weapon');
 await wait(()=>q('.x-grip'));await shot('picked');
 const camp=doors('FIRE',3,run.rules).find(d=>d.kind==='camp').lane;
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
 // The last crossing needs three paths. Use Free climb for the separate
 // eight-in-one-room test, and verify both options here.
 const final=step(run,0,{op:'start',floor:1});final.floor=8;
 final.scouts={0:[1],1:[1],2:[1]};
 for(const s of final.seats)s.routes=[1,1,1,1,1,1,s.seat%3];
 screen(8,<Trail key="final" session={{view:{run:final,seat:0},send(){}}}/>);
 await wait(()=>q('.x-count')&&q('[data-show-plan]'));await shot('free-picks');
 await press(()=>q('[data-show-plan]'));await wait(()=>q('.x-suggestion'));await shot('final-fork');
 await press(()=>q('[data-show-plan]'));if(q('[data-state="Suggested"]')||final.seats.some(s=>s.lane!==undefined))throw Error('Hide plan changed the party');
 record('Optional plans, live picks and arrival preview OK');
 run=step(run,0,{op:'mode',floor:1,linked:false});
 run.floor=8;run=step(run,0,{op:'start',floor:8});
 for(const s of run.seats){
  const w=['maul','sickle','saber','bow','staff','trident',...weaponIds][s.seat];
  s.weapons=[w];s.hands={[s.hero]:w};
 }
 for(const s of run.seats)s.routes=[1,1,1,1,1,1,s.seat%3];
 for(let i=0;i<8;i++)run=step(run,i,{op:'lock',floor:8,lane:1});
 const circle=run.fronts[0].game;
 const turns=corners(circle,{unit:'p0',action:'cast',spell:'jet'});
 const lender=circle.units.find(u=>u.seat>0&&turns.some(t=>same(t,u)));
 if(!lender)throw Error('No guard can lend at this position');
 run=step(run,lender.seat,{op:'plan',floor:8,round:1,orders:[{unit:lender.id,guard:true}]});
 root.render(<main className="x-game"><div className="x-stage"><header className="x-top">Floor 8</header><Arena session={{view:{run,seat:0},send(){}}} f={run.fronts[0]} muted speed={1} playing={false} end={()=>{}} onPhase={()=>{}}/></div></main>);
 await delay(630);await shot('coop');
 if(q('.x-ability b').textContent.endsWith('0')||document.querySelectorAll('button[data-element]').length!==2||document.querySelectorAll('.x-ability').length!==4)throw Error('Incorrect affinity display');
 if([...document.querySelectorAll('.x-commands button')].some(b=>b.scrollWidth>b.clientWidth+2))throw Error('Dock overflow');
 await press(()=>q('button[data-element="earth"]'));
 if(!q('[data-hex-spell="stone"]'))throw Error('Wrong school');
 await press(()=>q('button[data-element="water"]'));
 await press(()=>q('[data-hex-spell="freeze"]'));await shot('form');
 await narrowParty(run);
 await press(()=>q('[data-hex-spell="jet"]'));await shot('relay');
 if(!btn('Bend')?.textContent.includes('Free'))throw Error('Reunion did not waive Bend cost');
 await press(()=>q('.x-bend button+button'));await shot('corner');
 screen(8,<Party session={{view:{run,seat:0,version:21,code:'RIVER42'},send(){}}} close={()=>{}}/>);
 await wait(()=>q('dialog'));await shot('party');
 let summit=step(begin('FIRE',build(heroes.der_scheer),true),0,{op:'mode',linked:false,floor:1});
 summit=enroll(summit,build(heroes.kirtap_reburg));
 summit=step(summit,0,{op:'start',floor:1});summit.floor=9;
 for(const i of [0,1])summit=step(summit,i,{op:'lock',floor:9,lane:1});
 screen(9,<Arena key="summit" session={{view:{run:summit,seat:0},send(){}}} f={summit.fronts[0]} muted speed={1} playing={false} end={()=>{}} onPhase={()=>{}}/>);
 await wait(()=>q('.forge-field'));await delay(400);await shot('summit');
 // Preview a different pick against another player, then check a live draft.
 let lobby=begin('FIRE',build(heroes.oh_tipi),true);
 for(const id of ['red_baron','s_wayne','fimu_yashiha','sai_laas','spai_si','treevor_mason','pah_ulusz'])lobby=enroll(lobby,build(heroes[id]));
 const compare=()=>screen(1,<Lobby session={{view:{run:lobby,seat:0,code:'RIVER42'},send(m){lobby=step(lobby,0,{...m,floor:1});compare()}}}/>);
 compare();await wait(()=>q('[data-pair="fire water"]'));await shot('lobby');
 await press(()=>q('[data-seat="6"]'));
 await press(()=>btn('Change champion'));
 await press(()=>q('.x-party-edit button[aria-label="S. Wayne"]'));
 await wait(()=>q('.x-party-pairs')?.children.length>=4);
 await shot('partners');
 await press(()=>q('.x-party-edit .x-filter button:last-child'));
 await press(()=>q('.x-party-edit button[aria-label="Steezo"]'));
 await shot('partner-all');
 await press(()=>q('.x-party-edit .x-primary'));
 if(lobby.seats[0].hero!=='steezo'||lobby.seats[6].hero!=='treevor_mason')throw Error('Failed to switch champion independently');
 const link=()=>screen(8,<Arena key="shared" session={{view:{run,seat:0},send(m){run=step(run,0,{...m,floor:8});link()}}} f={run.fronts[0]} muted speed={1} playing={false} end={()=>{}} onPhase={()=>{}}/>);
 const battle=run.fronts[0].game;
 for(const t of battle.tiles){t.height=0;t.ground='grass'}
 const partner=battle.units.find(u=>u.seat===2);
 const aim=battle.units.find(u=>u.seat===0);
 const propose=orders=>{run=step(run,2,{op:'plan',round:1,floor:8,orders});link()};
 // Isolate player pairing from revealed enemy attacks. A competing rescue
 // can rightly veto Steam if it costs even one HP. Test intercepts below.
 run.fronts[0].reports=[];
 run.fronts[0].draft=[];
 propose([{unit:partner.id,action:'cast',spell:'ember',aim:{q:aim.q,r:aim.r}}]);
 await wait(()=>q('[data-team-plan="Steam"]'));
 await press(()=>q('[data-hex-spell="jet"]'));
 await shot('link');
 propose([]);await wait(()=>!q('[data-team-plan]'));
 propose([{unit:partner.id,action:'cast',spell:'ember',aim:{q:aim.q,r:aim.r}}]);
 await press(()=>q('[data-team-plan="Steam"]'));
 await wait(()=>q('[data-paired="Steam"]'));await shot('linked');
 await press(()=>btn('Undo'));await wait(()=>q('[data-team-plan="Steam"]'));
 record('Lobby, changed draft, plan and undo OK');
 const conflict=run.fronts[0],zone=conflict.game;
 conflict.reports=[];
 const steps=moves(zone,aim.id);
 const common=steps.find(h=>moves(zone,partner.id).some(t=>same(t,h))&&steps.some(t=>
  t.cost<=h.cost&&Math.max(Math.abs(h.q-t.q),Math.abs(h.r-t.r),Math.abs(h.q+h.r-t.q-t.r))===1));
 if(!common)throw Error('Missing collision fixture');
 const destination={q:common.q,r:common.r};
 conflict.draft=[{unit:aim.id,move:destination},{unit:partner.id,move:destination}];
 const revise=()=>screen(8,<Arena key="edit" session={{view:{run,seat:0},send(m){run=step(run,0,{...m,floor:8});revise()}}} f={run.fronts[0]} muted speed={1} playing={false} end={()=>{}} onPhase={()=>{}}/>);
 revise();await delay(350);
 await press(()=>q('.x-commands button[data-auto]'));
 const correction=await wait(()=>q('[data-replan="collision"]'));
 await shot('sidestep');
 correction.focus();
 await wait(()=>q('.x-float')?.textContent.includes('Your path is clear'));
 await shot('sidestep-preview');
 const ownMove=()=>run.fronts[0].draft.find(o=>o.unit===aim.id).move;
 if(!same(ownMove(),destination))throw Error('Inspect changed the order');
 await press(()=>correction);
 if(same(ownMove(),destination)||q('[data-replan]'))throw Error('Collision remained');
 await press(()=>btn('Undo'));
 if(!same(ownMove(),destination))throw Error('Undo did not restore the blocked order');
 record('Preview, sidestep and undo OK');
 const chamberRun=(floor,friend=heroes.steezo)=>{
  let r=enroll(begin('FIRE',build(heroes.oh_tipi),true),build(friend));
  r=step(r,0,{op:'start',floor:1});r.floor=floor;
  for(const seat of [0,1])r=step(r,seat,{op:'lock',floor,lane:1});
  return r;
 };
 let pulse=chamberRun(3);
 const rings=()=>screen(pulse.floor,<Arena key={'rings-'+pulse.floor} session={{view:{run:pulse,seat:0},send(m){pulse=step(pulse,0,{...m,floor:pulse.floor});rings()}}} f={pulse.fronts[0]} muted speed={1} playing={false} end={()=>{}} onPhase={()=>{}}/>);
 rings();await delay(590);
 await shot('ring-opener');
 if(!q('[data-side="foe"][data-habit]')||!q('[data-habit]').dataset.tip.includes(q('[data-habit]').dataset.habit))throw Error('Missing tactical counter');
 const placeRival=pulse.fronts[0].game;
 const lean=q('.forge-field'),areaBox=lean.getBoundingClientRect(),spot=geometry(placeRival),view=frame({w:areaBox.width,h:areaBox.height},spot.bounds);
 const rivalHex=spot.place(placeRival.units.find(x=>x.id==='e0'));
 lean.dispatchEvent(new PointerEvent('pointermove',{clientX:areaBox.left+areaBox.width/2+(rivalHex.x-view.x)*view.scale,clientY:areaBox.top+areaBox.height/2+(rivalHex.y-view.y)*view.scale}));
 await wait(()=>q('[data-rival-habit]'));await shot('read-rival');
 pulse=chamberRun(5);
 const lane=pulse.fronts[0].game;
 Object.assign(lane.tiles.find(t=>t.q===-1&&t.r===1),{field:['fire'],remaining:{fire:2},ttl:2});
 rings();await delay(400);
 await press(()=>q('[data-hex-spell="jet"]'));
 const trailOffer=await wait(()=>q('[data-trail-choice]'));
 trailOffer.focus();await wait(()=>q('[data-trail]'));await shot('trail-offer');
 await press(()=>trailOffer);
 if(!pulse.fronts[0].draft[0]?.aim)throw Error('Trail button did not set a plan');
 await press(()=>btn('Undo'));
 await press(()=>q('[data-hex-spell="jet"]'));
 const field=q('.forge-field'),laneBox=field.getBoundingClientRect(),place=geometry(lane),centre=frame({w:laneBox.width,h:laneBox.height},place.bounds);
 const here=place.place({q:-1,r:1});
 field.dispatchEvent(new PointerEvent('pointermove',{clientX:laneBox.left+laneBox.width/2+(here.x-centre.x)*centre.scale,clientY:laneBox.top+laneBox.height/2+(here.y-centre.y)*centre.scale}));
 await wait(()=>q('[data-trail="Steam"]'));
 await shot('steer');
 if(pulse.fronts[0].draft.length)throw Error('Trail hover sent an order');
 record('Rival habits, three-hex Steam preview and clean sweep OK');
 // A forecast changes when a cast matches Flood rather than meeting Fire.
 pulse=chamberRun(5);
 {
 const basin=pulse.fronts[0].game;
 for(const t of basin.tiles)Object.assign(t,{ground:'grass',height:0,field:undefined,ttl:undefined,remaining:undefined});
 Object.assign(basin.units.find(u=>u.id==='p0'),{q:-3,r:0});
 const pool={q:-1,r:0};
 Object.assign(basin.tiles.find(t=>same(t,pool)),{ground:'water'});
 // Start with a fresh actor so this case tests pointer aim before any commitment.
 screen(5,<Arena key="match" session={{view:{run:pulse,seat:0},send(){}}} f={pulse.fronts[0]} muted speed={1} playing={false} end={()=>{}} onPhase={()=>{}}/>);
 await wait(()=>q('[data-hex-spell="jet"][data-glint="star"]'));
 await delay(500);
 const canvas=q('.forge-field'),box=canvas.getBoundingClientRect(),fieldLayout=geometry(basin),
  camera=frame({w:box.width,h:box.height},fieldLayout.bounds),point=fieldLayout.place(pool);
 const movePointer=()=>canvas.dispatchEvent(new PointerEvent('pointermove',{clientX:box.left+box.width/2+(point.x-camera.x)*camera.scale,clientY:box.top+box.height/2+(point.y-camera.y)*camera.scale}));
 movePointer();await wait(()=>q('[data-move-bill]')?.textContent.includes('3 steps · 1 extra for Flood'));
 if(!q('[data-move-bill]').textContent.startsWith('2 AP')||pulse.fronts[0].draft.length)throw Error('Incorrect Flood cost or draft changed');
 await shot('move-cost');canvas.dispatchEvent(new PointerEvent('pointerleave'));
 await press(()=>q('[data-hex-spell="jet"]'));
 await wait(()=>q('[data-match-ready="Ice Run"]'));
 canvas.dispatchEvent(new PointerEvent('pointermove',{clientX:box.left+box.width/2+(point.x-camera.x)*camera.scale,clientY:box.top+box.height/2+(point.y-camera.y)*camera.scale}));
 await wait(()=>q('[data-match="Ice Run"]'));await shot('ice-plan');
 if(pulse.fronts[0].draft.length)throw Error('Match hover committed an order');
 // Exercise the real pointer path with three versions of the same hex.
 // No hidden enemy orders or commands are sent by the hints.
 async function inspectPool(steam){
  const front=structuredClone(pulse.fronts[0]),b=front.game;
  const t=b.tiles.find(t=>same(t,pool));
  Object.assign(t,{ground:'grass',...(steam?{field:['fire','water'],ttl:2,remaining:{fire:2,water:2}}:{})});
  const key=steam?'steam':'setup';
  screen(5,<Arena key={key} session={{view:{run:{...pulse,fronts:[front]},seat:0},send(){throw Error('Hint changed the draft')}}} f={front} muted speed={1} playing={false} end={()=>{}} onPhase={()=>{}}/>);
  await wait(()=>q('.forge-field')!==canvas&&q('[data-hex-spell="jet"]'));await delay(400);
  if(steam)await wait(()=>q('[data-hex-spell="jet"][data-glint="trail"]'));
  await press(()=>q('[data-hex-spell="jet"]'));
  const surface=q('.forge-field');
  const hoverPool=()=>{
   const rect=surface.getBoundingClientRect(),g=geometry(b),view=frame({w:rect.width,h:rect.height},g.bounds),p=g.place(pool);
   surface.dispatchEvent(new PointerEvent('pointermove',{clientX:rect.left+rect.width/2+(p.x-view.x)*view.scale,clientY:rect.top+rect.height/2+(p.y-view.y)*view.scale}));
  };
  await delay(350);hoverPool();
  await wait(()=>q(steam?'[data-carry][data-trail="Steam"]':'[data-follow="Ice Run"]'));
  await shot(steam?'spread-steam':'flood-setup');
  if(steam){
   await press(()=>q('.x-bend button'));await delay(350);hoverPool();
   await wait(()=>q('[data-corner-mix="Steam"]'));await shot('carry-steam');
  }
 }
 await inspectPool(false);await inspectPool(true);
 record('Next-turn Flood setup and both Steam actions preview without commits');
 }
 pulse=chamberRun(4);
 const assist=pulse.fronts[0],counterFighter=id=>assist.game.units.find(u=>u.id===id);
 Object.assign(counterFighter('p0'),{q:-2,r:0});
 Object.assign(counterFighter('p1'),{q:-2,r:1,hp:2});
 Object.assign(counterFighter('e0'),{q:2,r:0,spells:['ember'],trait:''});
 assist.reports=[{unit:'e0',action:'cast',spell:'ember',aim:{q:-2,r:0}}];assist.spent.p0=1;
 rings();await delay(410);await press(()=>q('[data-hex-spell="jet"]'));
 const intercept=await wait(()=>q('[data-countershot="e0"]'));
 intercept.focus();await wait(()=>q('[data-counter-preview="e0"]')?.textContent.includes('Steam'));
 await shot('counter');
 if(assist.draft.length)throw Error('Focus sent an intercept');
 await press(()=>intercept);
 if(!pulse.fronts[0].draft[0]?.aim)throw Error('No intercept sent');
 await press(()=>btn('Undo'));
 if(pulse.fronts[0].draft.length)throw Error('Intercept remains');
 record('Shared report, Steam intercept and undo OK');
 pulse=chamberRun(5);
 {
 const rescue=pulse.fronts[0].game;
 for(const t of rescue.tiles)Object.assign(t,{ground:'grass',height:0,rune:undefined,field:undefined,ttl:undefined,remaining:undefined});
 Object.assign(rescue.units.find(u=>u.id==='p0'),{q:-3,r:0});
 Object.assign(rescue.units.find(u=>u.id==='p1'),{q:-1,r:0,status:{burn:2},hp:1});
 pulse.fronts[0].reports=[];
 rings();await delay(400);
 const inspectFriend=q('[data-side="ally"]');
 inspectFriend.focus();await wait(()=>q('[data-inspect-counter="p1"]'));
 if(!inspectFriend.querySelector('[data-tip*="2 turns"]'))throw Error('Missing Burn duration');
 inspectFriend.blur();await delay(90);
 await press(()=>q('[data-hex-spell="jet"]'));
 const save=await wait(()=>q('[data-counterplay="Put out Burn"]'));
 if(!save.textContent.includes('KO → 10 HP'))throw Error('Incorrect Burn prediction');
 save.focus();await wait(()=>q('[data-save-preview]'));
 if(pulse.fronts[0].draft.length)throw Error('Preview cast a spell');
 await shot('save-friend');await press(()=>save);
 if(pulse.fronts[0].draft[0]?.spell!=='jet')throw Error('Missing Water draft');
 await press(()=>btn('Undo'));
 if(pulse.fronts[0].draft.length)throw Error('Water rescue not reversible');
 record('Real movement cost, counterplay preview and reversible rescue OK');
 }
 // A fresh fight with a known critical Water Jet. Inspect the same roll
 // twice without spending a point or editing the draft.
 {
 const criticalRun=chamberRun(5),front=criticalRun.fronts[0],criticalBattle=front.game;
 criticalBattle.seed='BOLT8';
 for(const t of criticalBattle.tiles)Object.assign(t,{ground:'grass',height:0,rune:undefined,field:undefined,ttl:undefined,remaining:undefined});
 criticalBattle.units=criticalBattle.units.filter(u=>['p0','p1','e0'].includes(u.id));
 for(const u of criticalBattle.units)Object.assign(u,{q:u.id==='p0'?-3:u.id==='p1'?-3:0,r:u.id==='p1'?2:0,
   perks:[],trait:'',status:{},weapon:undefined,sign:'comet',hp:10,maxHp:10});
 front.reports=[];front.draft=[{unit:'p0',action:'cast',spell:'jet',aim:{q:0,r:0}}];
 screen(5,<Arena key="crit" session={{view:{run:criticalRun,seat:0},send(){throw Error('Inspected roll committed')}}} f={front} muted speed={1} playing={false} end={()=>{}} onPhase={()=>{}}/>);
 await wait(()=>q('[data-side="foe"] [data-crit]')?.textContent.includes('39'));
 const target=q('[data-side="foe"]');
 if(!target.dataset.tip.includes('Crit from Oh Tipi')||!target.textContent.includes('100'))throw Error('Missing critical damage or HP');
 target.focus();await delay(200);target.blur();await shot('crit-preview');
 if(!q('[data-side="foe"] [data-crit]')?.textContent.includes('39'))throw Error('Preview rerolled the critical');
 record('Seeded critical 39, 100 HP and stable forecast OK');
 }
 // A Light bolt can safely activate the far ring without igniting the receiver's tile.
 pulse=chamberRun(8,heroes.nico_lai);
 const shotRing={unit:'p1',spell:'bolt',aim:pulse.fronts[0].game.rings[1],action:'cast'};
 const invite=orders=>{pulse=step(pulse,1,{op:'plan',floor:8,round:1,orders});rings()};
 invite([shotRing]);
 const acceptRing=await wait(()=>q('[data-replan="guardLink"]'));
 await shot('guard-offer');
 acceptRing.focus();await wait(()=>q('.x-float')?.textContent.includes('Guard with'));
 await shot('guard-preview');
 if(pulse.fronts[0].draft.length!==1)throw Error('Focus sent a move');
 await press(()=>acceptRing);
 if(!pulse.fronts[0].draft.find(o=>o.unit==='p0'&&o.move&&o.guard))throw Error('Guard link did not commit');
 await wait(()=>q('[data-ring-linked]'));
 await shot('guard-linked');
 await press(()=>btn('Undo'));
 await wait(()=>q('[data-replan="guardLink"]'));
 invite([]);await wait(()=>!q('[data-replan="guardLink"]'));
 if(pulse.fronts[0].draft.length)throw Error('Guard link did not clear');
 record('Ring opener, link preview, Guard, Undo and withdrawal OK');
 pulse=chamberRun(5);
 const danger=pulse.fronts[0],injured=danger.game.units.find(v=>v.id==='p1'),rival=danger.game.units.find(v=>v.id==='e0');
 Object.assign(injured,{q:-1,r:1,hp:3});
 Object.assign(rival,{q:2,r:1,spells:['jet'],trait:''});
 danger.reports=[{unit:'e0',action:'cast',spell:'jet',aim:{q:-1,r:1}}];
 danger.plays=[]; // The same exposed pair in a large expedition.
 danger.warning={fighter:'p1',rival:'e0',round:1};
 rings();
 const save=await wait(()=>q('[data-replan="protect"]'));
 await shot('protect-offer');
 save.focus();await wait(()=>q('.x-float')?.textContent.includes('prevent'));
 await shot('protect-preview');
 if(danger.draft.length)throw Error('Focus sent an order');
 await press(()=>save);await wait(()=>q('[data-protecting="p1"]'));
 await wait(()=>q('[data-team-play="Protect"][data-banked="false"]'));
 if(pulse.fronts[0].plays.length)throw Error('Preview granted a real rest');
 await shot('protected');
 await press(()=>btn('Undo'));
 if(q('[data-team-play]'))throw Error('Undo retained the promised rest');
 await press(()=>q('.x-protect'));
 await wait(()=>q('.x-combatant[data-shield="target"]'));
 await shot('protect-target');
 await press(()=>q('.x-combatant[data-shield="target"]'));
 if(pulse.fronts[0].draft[0]?.protect!=='p1')throw Error('Protect via the portrait');
 await press(()=>q('.x-protect'));
 if(pulse.fronts[0].draft[0]?.protect)throw Error('Cancel Protect');
 record('Protect preview, Undo, portrait pick and cancel OK');

 const opening=step(begin('FIRE',build(heroes.dash_kins)),0,{op:'lock',floor:1,lane:1});
 opening.fronts[0].game.winner='party';
 screen(1,<Payout session={{view:{run:opening,seat:0},send(){}}} watch={()=>{}}/>);
 await wait(()=>q('[data-spirit="Ohp Ah"]')&&q('[data-spirit="Ohm Ah"]'));await shot('sages');
 const giftKey='hex.expedition.1.mah',old=localStorage.getItem(giftKey);
 const end=structuredClone(run);end.floor=9;end.phase='won';end.rounds=42;
 end.seats[0].perks=['pip','boots','cinder','bell','pebble','wick','net'];
 root.render(<main className="x-game"><Expedition session={{view:{run:end,seat:0,version:95,code:'RIVER42'},send(){}}} guide={()=>{}}/></main>);
 await wait(()=>q('[data-spirit="Mah Mah"]'));await press(()=>btn('Spare spark'));
 if(!q('[data-climb-result]')?.textContent.includes('Clean climb'))throw Error('Missing clean climb result');
 if(localStorage.getItem(giftKey)!=='star')throw Error('Missing gift');
 if(q('.x-legacy').getBoundingClientRect().bottom>innerHeight)throw Error('Summit reward below fold');
 await shot('mah');
 if(old===null)localStorage.removeItem(giftKey);else localStorage.setItem(giftKey,old);
 // A third strike against one target can turn into a Guard without
 // touching either teammate's order. Hover first, apply, then undo.
 {
 let cap=structuredClone(fresh);
 for(const s of cap.seats)cap=step(cap,s.seat,{op:'lock',floor:5,lane:1});
 const room=cap.fronts[0],grid=room.game;
 const [first,second,last]=grid.units,mark=grid.units.find(u=>u.seat<0);
 grid.tiles=[];
 for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++)if(Math.abs(q+r)<=4)grid.tiles.push({q,r,height:0,ground:'grass'});
 Object.assign(last,{q:0,r:0});Object.assign(first,{q:1,r:1});Object.assign(second,{q:2,r:0});
 Object.assign(mark,{q:1,r:0,hp:15,maxHp:15});grid.units=[first,second,last,mark];
 room.reports=[];room.draft=[first,second,last].map(u=>({unit:u.id,action:'strike',aim:{q:1,r:0}}));
 const watchCap=()=>screen(5,<Arena key="cap" session={{view:{run:cap,seat:last.seat},send(m){cap=step(cap,last.seat,{...m,floor:5});watchCap()}}} f={cap.fronts[0]} muted speed={1} playing={false} end={()=>{}} onPhase={()=>{}}/>);
 const getOrder=()=>cap.fronts[0].draft.find(o=>o.unit===last.id);
 watchCap();await delay(400);
 const guardOption=await wait(()=>q('[data-replan="rest"]'));
 guardOption.focus();await wait(()=>q('.x-float')?.textContent.includes('save up to 10 max HP'));
 if(getOrder().action!=='strike')throw Error('Guard preview changed a plan');
 await shot('hold-fire');
 await press(()=>guardOption);await wait(()=>getOrder().guard&&!getOrder().action);
 await press(()=>btn('Undo'));await wait(()=>getOrder().action==='strike');
 record('Final Guard preview and Undo OK');
 }
 data.cameraFrame='complete'
}
if(window.parent===window)run().catch(fail);
else root.render(<Forge/>);
