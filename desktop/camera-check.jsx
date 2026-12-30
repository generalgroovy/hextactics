/* Development entry point for --check camera only. No account, saves or network. */
import '../app/globals.css';
import {createRoot} from 'react-dom/client';
import TowerBattle from '../app/components/TowerBattleV23';
import TowerLobby from '../app/components/TowerLobby';
import TowerGame,{FinishTrail,TowerRewardChoices} from '../app/components/TowerGameV23';
import {getSpell} from '../lib/spells-v20.ts';
import '../app/components/coop-tower-v23.css';
import Route from '../app/components/TowerRouteMap';
import {scoutFactsForRoom} from '../lib/tower-scouting-state.ts';
import Hints from '../app/components/GameHints';
import '../app/components/handheld.css';
import '../app/components/folio.css';
import '../app/components/clarity.css';
import '../app/components/field-signs.css';
import '../app/components/tower-focus.css';
import '../app/components/highlands.css';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {TILE_STEP_X,surfacePoint,ELEVATION_STEP,TILE_HALF_HEIGHT} from '../lib/battlefield-geometry.ts';
import {createSharedTowerBattle,sharedControlledActorIds} from '../lib/tower-shared-battle-v23.ts';
import {towerChampion,towerRewardChoices,towerRoomChoices,towerFloorRooms,createTowerRun,towerHeroStart,chooseTowerRoom,towerBattleConfig} from '../lib/tower-v23.ts';
import {chooseAIPlan,previewField,resolveRound,createTowerBattle} from '../lib/tactics-v22.ts';

const root=createRoot(document.getElementById('game'));
const log=[];
const record=value=>{ log.push(value);document.body.dataset.cameraLog=JSON.stringify(log) };
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const expect=(value,message)=>{ if(!value)throw Error(message); };
const get=selector=>document.querySelector(selector);
const noop=()=>{};
window.addEventListener('error',e=>record('render error '+e.message));
async function waitFor(selector){
 for(let i=0;i<60;i++){
  const el=get(selector);
  if(el)return el;
  await pause(75);
 }
 throw Error('Timed out waiting for '+selector+' · '+document.body.innerText.slice(-124));
}
// WebView2 can update activeElement in a background QA window without
// emitting focusin/out. Exercise the same handlers without stealing OS focus.
function previewFocus(el,enter=true){
 const event=enter?'focusin':'focusout';
 let received=false;
 const observe=()=>{received=true};
 el.addEventListener(event,observe);
 if(enter)el.focus();else el.blur();
 el.removeEventListener(event,observe);
 if(!received&&!document.hasFocus()){
  record(['background focus',event,el.className]);
  el.dispatchEvent(new FocusEvent(event,{bubbles:true}));
 }
}
async function frame(name){
 await pause(120);
 document.body.dataset.cameraFrame=name;
 while(document.body.dataset.cameraFrame)await pause(60);
}
function wheel(el,delta){
 const {x,y,width,height}=el.getBoundingClientRect();
 const event=new WheelEvent('wheel',{clientX:x+width*.48,clientY:y+height*.56,deltaY:delta,bubbles:true,cancelable:true});
 el.dispatchEvent(event);expect(event.defaultPrevented,'wheel was not consumed');
}
function drag(el,from,dx,dy){
 // Synthetic pointers lack a native OS capture. Shim only capture negotiation.
 const {x,y,width,height}=from.getBoundingClientRect();
 const send=(target,name,sx,sy)=>target.dispatchEvent(new PointerEvent(name,{clientX:x+width*.5+sx,clientY:y+height*.5+sy,pointerId:8,pointerType:'mouse',isPrimary:true,button:0,buttons:name==='pointerup'?0:1,bubbles:true,cancelable:true}));
 el.setPointerCapture=()=>{};
 send(from,'pointerdown',0,0);send(el,'pointermove',dx,dy);send(el,'pointerup',dx,dy);
 delete el.setPointerCapture;
 from.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,detail:1}));
}
async function tryChoices(){
 const party=['River','Piper','Sven','Robin','Ki','Mint','Cleo','Sage'].map((name,seat)=>({
  name,seat,ready:seat%3===1,start:towerHeroStart(['oh_tipi','steezo','s_wayne','treevor_mason','fluup','oll_i','red_baron','grace_reava'][seat])
 }));
 let pending=party[0].start,editing=false,announced=false;
 const lobby=(count=8)=>root.render(<main className="t22-game tactics c23-game t39-menu td-night">
  <header className="t22-header"><strong>Tower</strong></header>
  <TowerLobby players={party.slice(0,count)} seat={0} host={0} code="EXAMPLE12345" capacity={8}
   busy={false} blocked={false} draft={pending} editing={editing}
   onReady={()=>{announced=true}} onSave={noop} onBegin={noop}
   onDraft={hero=>{pending=hero;lobby()}} onCancel={()=>{editing=false;lobby()}}
   onEdit={()=>{editing=true;lobby()}}/></main>);
 lobby(2);await waitFor('.party-recipe em');await pause(310);
 expect(get('.party-recipe em').textContent==='Steam'&&document.querySelectorAll('.party-players button').length===2,'pair preview');
 await frame('duo');
 lobby();await pause(380);
 const fits=selector=>{const el=get(selector),box=el.getBoundingClientRect();return box.top>=-1&&box.right<=innerWidth+2&&box.bottom<=innerHeight+2};
 expect(get('.party-players button:nth-child(8) .party-spell')&&fits('.party-lobby footer'),'eight seats');
 await frame('lobby');
 get('.party-players button:nth-child(4)').click();await pause(200);
 expect(get('.party-recipe em').textContent!=='Steam'&&!announced,'comparing altered readiness or stale partner');
 get('.party-lobby footer button').click();await waitFor('.th-list button');
 expect(get('.t22-dialog-actions .t22-primary').disabled,'no-op edit can reset readiness');
 const prev=get('.party-recipe em')?.textContent;
 get('.th-list button:nth-child(2)').click();await pause(230);
 expect(get('.party-recipe em')?.textContent!==prev&&pending!==party[0].start,'draft combination did not change');
 expect(!get('.t22-dialog-actions .t22-primary').disabled&&get('.party-reset'),'missing Ready reset message');
 await frame('switch');
 expect(fits('.party-lobby .t22-dialog-actions'),'lobby save offscreen');
 get('.party-lobby .t22-dialog-actions button').click();await pause(180);
 expect(get('.party-spell').textContent.includes('Water Jet')&&!announced,'draft changed party');
 record('two and eight seat lobby, candidate pairing, uncommitted edit, cancel');
 const run=createTowerRun('FIRE',towerHeroStart());
 run.party.push({...createTowerRun('MOSS',towerHeroStart('oll_i')).party[0],id:'extra'});
 run.phase='reward';run.floor=4;
 const prize={id:'spell',spellId:'cauterize',name:getSpell('cauterize').name,kind:'spell',actorId:'hero'};
 const healing={id:'rest',name:'Recovery',kind:'heal',amount:3};
 run.party[0].hp=4;
 let saved;
 root.render(<main className="t22-game tactics t39-menu td-night td-between">
  <header className="t22-header">Tower</header>
  <section className="t22-run-heading"><div><h1>Choose a reward</h1></div></section>
  <div className="t22-run-layout"><section className="t22-floor-content" style={{gridColumn:'1/-1'}}>
   <TowerRewardChoices run={run} rewards={[prize,healing]} onChoose={(r,hero,replace)=>{saved=[hero,replace]}}/>
  </section></div></main>);
 const select=await waitFor('.hx-slot select');
 const info=()=>get('.prize-cast .tp23-spell-stats')?.textContent;
 expect(info().includes('2 Flux · reach 5'),'wrong base prize');
 const quick=get('.prize-equip');
 expect(quick&&quick.getClientRects().length,'missing suggested equip');
 quick.click();
 expect(saved[0]==='hero'&&saved[1]==='cleansing_tide','quick equip swapped the wrong job');
 select.value='4';select.dispatchEvent(new Event('change',{bubbles:true}));await pause(250);
 expect(get('.prize-cast').dataset.caster==='extra'&&info().includes('3 Flux · reach 4')&&get('.prize-change'),'wrong swapped caster');
 await frame('prize');
 get('[data-kind=spell] button.t22-primary').click();
 expect(saved[0]==='extra'&&saved[1]===run.party[1].loadout[0],'wrong equip target');
 select.value='';select.dispatchEvent(new Event('change',{bubbles:true}));await pause(120);
 get('[data-kind=spell] button.t22-primary').click();
 expect(info().includes('2 Flux · reach 5')&&!saved[0]&&!saved[1],'learn-only kept old swap');
 record('reward compare, recipient, actual slot, learn-only reset');
 const kit=createTowerRun('FIRE','steam'),ally=towerChampion('steezo','ally-1');
 kit.phase='reward';kit.floor=4;
 kit.party[0].affinities={water:3,fire:1,air:1};
 ally.affinities={fire:3,light:1,air:1};ally.loadout=['ember','radiant_bolt','tailwind','cauterize'];
 kit.party=[kit.party[0],ally];
 const gust={id:'spell:gust',kind:'spell',spellId:'gust',name:'Gust',description:''};
 const beforeKit=JSON.stringify(kit.party);
 root.render(<main key="kit" className="t22-game tactics t39-menu td-night td-between">
  <header className="t22-header">Tower</header>
  <section className="t22-run-heading"><div><h1>Choose a reward</h1></div></section>
  <div className="t22-run-layout"><section className="t22-floor-content" style={{gridColumn:'1/-1'}}>
   <TowerRewardChoices run={kit} rewards={[gust,healing]} onChoose={noop}/>
  </section></div></main>);
 await pause(310);
 const slot=await waitFor('.hx-slot select');
 expect(get('.prize-new')&&get('.prize-link').textContent.includes('Lightbend')&&get('.prize-use').textContent.includes('Haste')&&slot.value==='','missing new pair or silent equip');
 slot.value='2';slot.dispatchEvent(new Event('change',{bubbles:true}));await pause(240);
 expect(get('.prize-loss')?.textContent.includes('Solar Flare'),'missing risk when replacing Ember');
 expect(fits('.prize-link')&&fits('.prize-loss')&&fits('[data-kind=spell] button.t22-primary'),'reward pair decision offscreen');
 await frame('pair-prize');
 slot.value='0';slot.dispatchEvent(new Event('change',{bubbles:true}));await pause(180);
 expect(!get('.prize-loss')&&beforeKit===JSON.stringify(kit.party),'stale risk or mutated party');
 record('new reaction, swap trade-off, party unchanged');
}
async function checkRidge(){
 const scene=createTowerBattle({...towerBattleConfig(chooseTowerRoom(createTowerRun('FIRE',towerHeroStart()),'floor-1-0')),training:2});
 delete scene.tower.training;
 const at=(q,r)=>scene.cells.find(c=>c.q===q&&c.r===r);
 for(const [q,r] of [[-1,0],[-1,1],[0,1],[1,0],[2,0],[3,-2]]){
  Object.assign(at(q,r),{biome:'earth',height:1,terrain:'earth',well:false});
 }
 for(const [q,r,els] of [[-1,-1,['water']],[-2,-1,['water']],[0,1,['fire']],[1,1,['fire']],[2,-1,['fire','water']]]){
  const c=at(q,r);
  Object.assign(c,previewField({...c,terrain:'plain',elements:[],biome:'plain',well:false},els),{ttl:2});
 }
 let draft={orders:[]};
 const display=()=>root.render(<><TowerBattle key="ridge" battle={scene} plan={draft} title="Ridge" onChange={(_,orders)=>{draft=orders;display()}} onExit={noop} onFinish={noop}/><Hints/></>);
 const event=async (q,kind='click')=>{
   const el=get(q);expect(el,'missing '+q);
   el.dispatchEvent(new PointerEvent(kind,{bubbles:true,pointerType:'mouse',button:0}));await pause(320);
 };
 const hex=id=>'[data-hex="'+id+'"]';
 const floor=id=>'[data-floor="'+id+'"]';
 const reaches=(id,kind)=>{
  expect(get(hex(id))?.dataset.pick===kind&&get(floor(id)+' [data-mark="'+kind+'"]'),'mark disagrees with '+kind+' on '+id);
  const c=at(...id.split(',').map(Number)),atWorld=surfacePoint(c,c.height);
  const ring=get(hex(id)+' polygon').points;
  expect(ring[0].y===atWorld.y-TILE_HALF_HEIGHT,'hit face fell off raised ground');
  const fill=get(floor(id)+' .px-target');
  expect(fill&&fill.parentElement.parentElement.transform.baseVal.getItem(0).matrix.f===atWorld.y,'range fill fell off ground');
  const matrix=get('.px-battlefield').getScreenCTM();
  const top=new DOMPoint(atWorld.x,atWorld.y-12).matrixTransform(matrix);
  expect(document.elementFromPoint(top.x,top.y)?.closest('[data-hex]')?.dataset.hex===id,'rim picked the wrong surface '+id);
  const key=get('.px16-range-key');
  expect(key?.getClientRects().length&&getComputedStyle(key).visibility!=='hidden','map key hidden');
 };
 display();await pause(1050);
 reaches('-1,0','move');
 // The rear plain tile loses its front-right face to the raised tile.
 const back=get(hex('-1,-1')+' polygon').points;
 expect(back[3].y===surfacePoint(at(-1,-1),0).y+TILE_HALF_HEIGHT-ELEVATION_STEP,'back hex paints through the ridge');
 await event(hex('-1,0'),'pointerover');
 expect(get('[data-landing-preview]')?.textContent.includes('AP')&&!draft.orders.length,'hover must price the landing without moving');
 expect(!get(hex('-1,0')).getAttribute('data-tip'),'duplicate ordinary movement tooltip');
 await frame('ridge');
 await event('[data-pick-fighter="enemy-0"]');
 expect(get('[data-enemy-range-boundary]')&&!get('[data-range-boundary]')&&!get('[data-pick]'),'enemy range overlaps move');
 await frame('enemy-ridge');
 await event(hex('-1,0'));
 expect(!draft.orders.length&&get('[data-reach=move]'),'closing enemy range moved the fighter');
 await event(hex('-1,0'));
 expect(draft.orders[0]?.move?.q===-1&&get('main[data-decision=aim]'),'move did not enter aim');
 reaches('1,0','cast');
 expect(get('.bc41-commit').disabled,'an unplaced preview could be submitted');
 await frame('aim-ridge');
 await event(hex('1,0'),'pointerover');
 expect(get('[data-effect-boundary]')&&get(floor('1,0')+' .hx-area-hatch')&&!draft.orders[0].cast,'missing local area or preview committed');
 const hiddenMark=get(floor('1,0')+' .hx-reach-mark');
 expect(!hiddenMark||getComputedStyle(hiddenMark).display==='none','cast diamond obscures forecast');
 expect(get('.pt-result .pt-rule')?.textContent.includes('1–3 turns'),'the field summary should span the actual rings');
 const tones=[3,2,1].map(t=>get('[data-field-rounds="'+t+'"] .px-area-preview'));
 expect(tones.every(Boolean)&&get('.hx-time-key'),'forecast missing field durations');
 const graded=items=>items.every((x,i)=>+getComputedStyle(x).opacity>0&&(!i||+getComputedStyle(x).opacity<+getComputedStyle(items[i-1]).opacity));
 expect(graded(tones),'forecast shading does not track expiry');
 await frame('area');
 await event(hex('1,0'));
 const kept=JSON.stringify(draft);
 expect(get(hex('1,0')).getAttribute('data-tip').includes('3 turns'),'locked centre tooltip missing');
 await event(hex('2,0'),'pointerover');
 expect(get('[data-decision=review]')&&!get('[data-pick]')&&!get('[data-range-boundary]')&&kept===JSON.stringify(draft)&&draft.orders[0].cast.q===1,'review changed the aim');
 const edit=get('.hx-edit-shot'),commit=get('.bc41-commit');
 expect(edit&&commit&&!commit.disabled&&edit.getBoundingClientRect().bottom<=commit.getBoundingClientRect().top,'order tools overlap or cannot confirm');
 await frame('review-aim');
 const shift=get('.hx-spare');
 expect(shift?.textContent.includes('Aim L10')&&shift.getBoundingClientRect().bottom<=commit.getBoundingClientRect().top,'missing adjacent aim');
 const anchored=shift.getBoundingClientRect().top;
 await event('.hx-spare','pointerover');
 expect(get('[data-comparison=save]')&&kept===JSON.stringify(draft)&&get('[data-outcome="enemy-0"]')?.textContent.includes('1 HP'),'save comparison not local or incorrect');
 expect(Math.abs(anchored-shift.getBoundingClientRect().top)<2,'preview moved its own trigger');
 await frame('try-spare');
 await event('.hx-spare','pointerout');
 expect(!get('[data-comparison]')&&kept===JSON.stringify(draft),'pointer left a changed plan');
 await event('.hx-spare');
 expect(draft.orders[0]?.cast?.q===2&&draft.orders[0]?.move?.q===-1&&!get('.hx-spare')&&get('[data-outcome="enemy-0"]')?.textContent.includes('1 HP'),'re-aim did not spare caster');
 await frame('spared');
 await event('[aria-label="Undo order"]');
 expect(JSON.stringify(draft)===kept,'undo must restore the previous aim');
 await event('.hx-edit-shot');
 expect(!draft.orders[0].cast&&draft.orders[0].move.q===-1&&get('[data-reach=cast]'),'edit did not keep landing');
 await event('.bc41-actions button:nth-child(2)');
 expect(draft.orders[0].guard&&!get('[data-pick]')&&!get('[data-effect-boundary]'),'Guard kept stale spell or movement');
 record('high ground hit testing, pinned reach, move, aim, preview, confirm, edit, Guard');
}
async function checkLead(){
 const drill=createTowerBattle({id:'lead',mapId:'RING',fixed:true,variation:1,formation:1,mode:'coop',
   allies:[towerChampion('oh_tipi','a0'),towerChampion('oll_i','a1')],enemies:[towerChampion('steezo','b0')],controllers:{a0:0,a1:1},learnedSpells:[]});
 drill.cells=drill.cells.map(({q,r})=>({q,r,well:false,height:0,biome:'plain',terrain:'plain'}));
 drill.units.forEach((unit,i)=>{[unit.q,unit.r]=[[-2,0],[-3,3],[2,-3]][i];unit.statuses={}});
 let leadPlan={orders:[{unitId:'a0',cast:{q:2,r:-3},spellId:'water_jet'}]},writes=0,locksHere=0;
 const firstAim=JSON.stringify(leadPlan);
 const showLead=()=>root.render(<><TowerBattle key="lead" battle={drill} plan={leadPlan} controlledActorIds={['a0']}
  scouts={[{seat:0,mode:'move',order:{unitId:'b0',move:{q:2,r:0}}}]} title="Aim" onLockPlan={()=>locksHere++}
  onChange={(_,orders)=>{writes++;leadPlan=orders;showLead()}} onExit={noop} onFinish={noop}/><Hints/></>);
 showLead();await pause(590);
 const adjust=await waitFor('[data-try=lead]');
 expect(adjust.textContent.includes('8 → 4 HP'),'wrong before and after');
 await frame('aim-old');
 previewFocus(adjust);await pause(260);
 expect(get('[data-comparison=lead]')&&get('[data-outcome=b0]')?.textContent.includes('4 HP')&&!writes&&!locksHere,'lead preview sent a change');
 await frame('aim-new');
 previewFocus(adjust,false);await pause(210);
 expect(!get('[data-comparison]')&&JSON.stringify(leadPlan)===firstAim,'focus preview changed the draft');
 adjust.click();await pause(310);
 expect(writes===1&&!locksHere&&leadPlan.orders[0].cast.r===0&&!get('[data-try=lead]'),'changing aim must edit once without locking');
 get('[aria-label="Undo order"]').click();await pause(310);
 expect(writes===2&&JSON.stringify(leadPlan)===firstAim&&!locksHere,'undo did not restore exact aim');
 record('visible landing, isolated comparison, one edit, undo');
}

async function checkDiscovery(){
 // The --check host isolates this profile from the player's saves.
 const key='hex.tower.practice.v1';
 const prior=localStorage.getItem(key);
 const run={...createTowerRun('FIRE',towerHeroStart()),floor:4};
 run.party.push(towerChampion('steezo','ally'));
 const currentRoom=towerFloorRooms(run)[0];
 const first=createTowerBattle(towerBattleConfig({...run,currentRoom,phase:'battle'}));
 const cast={q:3,r:0},orders=[
  {unitId:'hero',move:{q:-2,r:0},spellId:'water_jet',cast},
  {unitId:'ally',move:{q:-2,r:1},spellId:'ember',cast}];
 let writes=0,scene=0;
 const draw=(battle=first,plan={orders:[]},previous)=>root.render(<><TowerBattle key={'lesson'+scene}
  battle={battle} previous={previous} plan={plan} title="Floor 4" onExit={noop} onFinish={noop}
  onChange={(...args)=>{writes++;draw(...args)}}/><Hints/></>);
 try{
  localStorage.removeItem(key);
  for(let n=0;n<3;n++){
   scene++;draw();await waitFor('.hx-guard-focus');await pause(290);
   const button=get('[data-hint=pair]');
   expect(get('[data-rival-guard="enemy-0"]')&&!get('[data-rival-guard="enemy-1"]'),'only the public defender gets a shield');
   if(!n)expect(!button&&document.body.innerText.includes('Aim two elements'),'first example absent');
   else expect(Number(button?.dataset.level)===n,'expected hint level '+n+' · '+localStorage.getItem(key));
   await frame(['pair-first','pair-clue','pair-hint'][n]);
   if(n===2){
    button.click();await pause(220);
    expect(document.body.innerText.includes('Aim two elements')&&writes===2,'hint changed plan');
    get('.hx-guard-focus').click();await pause(260);
    expect(writes===2,'rival focus changed the plan');
    break;
   }
   draw(first,{orders});await pause(330);
   const commit=await waitFor('.bc41-commit');
   expect(!commit.disabled,'cannot resolve the pair');commit.click();
   for(let i=0;i<60&&JSON.parse(localStorage.getItem(key)||'{}').scores?.pair!==n+1;i++)await pause(90);
   expect(JSON.parse(localStorage.getItem(key)||'{}').scores?.pair===n+1,'pair credit missing '+localStorage.getItem(key));
   expect(writes===n+1,'expected a single resolved turn');
  }
  get('.ff-menu summary').click();await pause(160);
  get('[aria-label="Battle help and animation settings"]').click();
  const select=await waitFor('[aria-label="Tactical hints"]');
  select.value='always';select.dispatchEvent(new Event('change',{bubbles:true}));
  await pause(210);
  expect(JSON.parse(localStorage.getItem(key)).mode==='always','always mode unavailable');
  get('.hx-hint-settings button').click();await pause(140);
  expect(!Object.keys(JSON.parse(localStorage.getItem(key)).scores).length&&writes===2,'reset affected game');
  record('pair on two resolved turns, example to clue to request, settings and reset without AP');
 } finally {
  if(prior===null)localStorage.removeItem(key);else localStorage.setItem(key,prior);
 }
}

async function checkBend(){
 const battle=createTowerBattle({id:'Bend',mapId:'RING',fixed:true,variation:1,formation:1,stage:7,mode:'coop',
  allies:[towerChampion('oh_tipi','a'),towerChampion('steezo','b')],enemies:[towerChampion('s_wayne','c')],
  learnedSpells:[],controllers:{a:0,b:1}});
 Object.assign(battle.units[0],{q:-3,r:0});
 Object.assign(battle.units[1],{q:-1,r:1});
 Object.assign(battle.units[2],{q:2,r:0});
 let draft={orders:[]},guard=true,writes=0;
 const draw=()=>root.render(<><TowerBattle key="bend" battle={battle} plan={draft} title="Floor 7"
  controlledActorIds={['a']} onLockPlan={noop} teammatePlan={{orders:guard?[{unitId:'b',guard:true}]:[]}}
  onChange={(_,orders)=>{draft=orders;writes++;draw()}} onExit={noop} onFinish={noop}/><Hints/></>);
 const event=async (q,kind='click')=>{
  const el=await waitFor(q);
  el.dispatchEvent(new PointerEvent(kind,{bubbles:true,pointerType:'mouse',button:0}));await pause(280);
 };
 const key=async (key,options={})=>{window.dispatchEvent(new KeyboardEvent('keydown',{key,...options}));await pause(280)};
 draw();await waitFor('[data-hex="-1,1"]');await pause(530);
 await event('.bc41-spells button');
 const button=get('.hx-bend');
 expect(button&&button.getClientRects().length&&button.scrollWidth<=button.clientWidth+1,'Bend missing or clipped');
 await event('.hx-bend');
 const via='[data-hex="-1,1"]',end='[data-hex="2,0"]';
 expect(get(via).dataset.pick==='cast'&&!writes,'ally cannot lend or early submit');
 await event(via,'pointerover');
 expect(get('[data-bend-source]')?.textContent.includes('Steam'),'no live Steam preview');
 await frame('bend-pick');
 await event(via);
 expect(!writes&&get(end).dataset.pick==='cast','no second leg');
 await key('Escape');
 expect(get(via).dataset.pick==='cast'&&!writes,'Escape skipped corner');
 await key('Escape');
 expect(get('.hx-bend')?.getAttribute('aria-pressed')==='false'&&!writes,'Escape kept Bend');
 await key('b');
 await event(via);
 guard=false;draw();await pause(300);
 expect(!get('[data-bend-source]')&&!writes,'withdrawn Guard still lent Fire');
 guard=true;draw();await pause(300);
 expect(get('[data-bend-source]')?.textContent.includes('Steam')&&!writes,'Guard failed to return');
 await event(end,'pointerover');
 await frame('bend-aim');
 await event(end);
 expect(writes===1&&draft.orders[0]?.via?.q===-1&&draft.orders[0].cast.q===2,'wrong bent order');
 expect(get('.hx-edit-shot')?.textContent.includes('via'),'turn missing from review');
 await frame('bend-review');
 await key('z',{ctrlKey:true});
 expect(!draft.orders.length,'undo lost pre-Bend plan');
 await key('z',{ctrlKey:true,shiftKey:true});
 expect(draft.orders[0]?.via?.r===1,'redo lost corner');
 await event('.hx-edit-shot');
 await event('.bc41-actions button:nth-child(2)');
 expect(draft.orders[0]?.guard&&!draft.orders[0].via,'Guard inherited the shot');
 record('Bend, teammate Guard withdrawal, Steam, Esc, hotkey, one write, undo, redo and edit');
}
async function checkHunter(){
 // Exercise the real picker, lazy portrait, cast preview and saved start.
 root.render(<><TowerGame/><Hints/></>);
 const select=await waitFor('.th-pages select');
 expect([...select.options].some(o=>o.value==='pah_ulusz'&&o.textContent.includes('Wither Bolt')),'hunter missing from champion directory');
 select.value='pah_ulusz';
 select.dispatchEvent(new Event('change',{bubbles:true}));
 const ready='[data-character=pah_ulusz][data-animation-ready=true]';
 await waitFor('.th-actor '+ready+'[data-cell-size="200"]');
 await waitFor('.th-list button[aria-pressed=true] '+ready);
 expect(get('.th-choice h2').textContent==='Pah Ulusz'&&get('.th-basic').textContent.includes('Wither Bolt'),'wrong initial spell');
 await frame('pah-picker');
 get('.th-actor button').click();
 await waitFor('.th-actor '+ready+'[data-frame-action=cast]');
 get('.th-start button[type=submit]').click();
 await waitFor('.px-board .pf-turn'+ready);
 await frame('pah-opening');
 record('Pah Ulusz in directory, preview, portrait strip and battle');
}
async function run(){
 await checkHunter();
 await checkDiscovery();
 await checkBend();
 await checkLead();
 await checkRidge();
 await tryChoices();
 const entries=Array.from({length:8},(_,seat)=>{
  const run=createTowerRun('FIRE',towerHeroStart(PLAYABLE_CHAMPIONS[seat].id),8);
  return {seat,run:chooseTowerRoom(run,towerRoomChoices(run)[0].id)};
 });
 const route=createTowerRun('FIRE','steam',2);
 root.render(<main className="t22-game tactics t39-menu td-night t43-route-screen"><div className="t22-run-layout"><section className="t22-floor-content" style={{gridColumn:'1/-1'}}><Route run={route} cooperative roomActionLabel={id=>id==='floor-1-0'?'Join':'Choose path'} onScout={noop} onChoose={noop} roomPlayers={{'floor-1-0':['Piper','Leaf']}}/></section></div></main>);
 await pause(600);
 const chart=get('.trm-chart'),layer=get('.hx-route-layer'),choice=get('.trm-node[aria-pressed=false]');
 expect(chart&&choice,'route did not render');
 record(['route',chart.offsetWidth,chart.offsetHeight]);
 await frame('route');
 expect(!get('.hex-lookout,.td-chart,.fs-path-pointer'),'decorative route art');
 expect(!get('.trm-doors').getClientRects().length,'fit duplicated the picker');
 const letter=get('.trm-node[data-current=true][data-company=true] .trm-path-letter').getBoundingClientRect();
 const name=get('.trm-node[data-current=true][data-company=true] .fx-path>span').getBoundingClientRect();
 expect(name.width>0&&letter.right<=name.left,'friend name overlapped the route');
 const active=get('.trm-node[aria-pressed=true]');
 const arrow=async (target,key)=>{
  target.focus();target.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
  await pause(160);
 };
 await arrow(active,'ArrowRight');
 expect(document.activeElement===choice&&choice.getAttribute('aria-pressed')==='true','path keys did not update the preview');
 await arrow(choice,'ArrowLeft');
 expect(active.getAttribute('aria-pressed')==='true','return to path failed');
 wheel(chart,-140);await pause(240);
 expect(get('.hx-map-fit'),'missing fit');
 expect(get('.trm-doors').getClientRects().length,'zoom hid the path list');
 const transform=layer.style.transform;
 drag(chart,choice,35,-28);await pause(170);
 expect(layer.style.transform!==transform&&choice.getAttribute('aria-pressed')==='false','drag selected a door or failed to pan');
 await frame('zoom');
 get('.hx-map-fit').click();await pause(160);
 expect(!get('.hx-map-fit'),'fit did not reset');choice.click();await pause(160);
 expect(choice.getAttribute('aria-pressed')==='true','click after pan failed');
 record('route zoom, drag, fit, click');
 const names=['Piper','Leaf','Ada','Nico','Cleo','Sven','Ren'];
 const room=towerRoomChoices(route)[0];
 const renderParty=(reports=[])=>root.render(<main className="t22-game tactics t39-menu td-night t43-route-screen"><div className="t22-run-layout"><section className="t22-floor-content" style={{gridColumn:'1/-1'}}><Route key="party" run={route} cooperative roomActionLabel={id=>id===room.id?'Join':'Choose path'} onScout={noop} onChoose={noop} scoutReports={reports} roomPlayers={{[room.id]:names}}/></section></div></main>);
 renderParty();await pause(380);
 expect(!get('.trm-doors').getClientRects().length&&names.every(who=>get('.trp43-together')?.textContent.includes(who)),'duplicate path list or missing names');
 expect(!get('.trp43-threats')&&get('.trp43-enter').textContent==='Join','room leaked before a clue or Join missing');
 await frame('route-party');
 renderParty(scoutFactsForRoom(route,room).slice(0,2));await pause(320);
 expect(get('.trp43-reward')&&get('.trp43-enter').getBoundingClientRect().bottom<=innerHeight+1,'scouted room information outside screen');
 await frame('route-known');
 const afterSplit=createTowerRun('FIRE',towerHeroStart());
 while(afterSplit.floor<4){
  const first=towerRoomChoices(afterSplit)[0];
  afterSplit.history.push(first);afterSplit.floor++;
 }
 const paths=towerRoomChoices(afterSplit),path=paths[0];
 root.render(<main className="t22-game tactics t39-menu td-night t43-route-screen"><div className="t22-run-layout"><section className="t22-floor-content" style={{gridColumn:'1/-1'}}>
  <Route key="split" run={afterSplit} cooperative doubleScout regroupSeats={[1]} roomSeats={{[path.id]:[1]}} roomActionLabel={id=>id===path.id?'Join':'Choose path'} onScout={noop} onChoose={noop} roomPlayers={{[path.id]:['Piper']}}/>
 </section></div></main>);
 await pause(450);
 expect(!get('.trp43-threats')&&get('.trp43-together')?.textContent.includes('Regroup')&&get('.hex-road-hint')?.textContent.includes('2 clues'),'unscouted regroup or extra clue');
 await frame('regroup');
 get('[data-path-id="'+paths[1].id+'"]').click();await pause(290);
 expect(get('.hx-trail[data-split=true]')&&!get('.trp43-threats'),'separate route hint');
 expect(get('.trm-node[data-meet=true]')&&!get('.trm-node[data-meet=true] [data-sign]'),'regroup path missing or disclosed a room');
 await frame('split');
 const stop={...afterSplit,phase:'lost',currentRoom:path};
 root.render(<main className="t22-game tactics t39-menu td-night td-between"><article className="t22-summary"><h2>Party defeated</h2><FinishTrail run={stop}/></article></main>);
 await waitFor('.hx-run-record');
 expect(get('.hx-run-record [data-stopped=true]')&&get('.hx-run-record code').textContent==='FIRE','missing run record');
 await frame('trail');
 const prizeRun=chooseTowerRoom(createTowerRun('FIRE',towerHeroStart('oll_i')),'floor-1-0');
 prizeRun.phase='reward';prizeRun.party[0].hp--;
 root.render(<main className="t22-game tactics t39-menu td-night td-between">
  <header className="t22-header">Tower</header><section className="t22-run-heading"><div><h1>Choose a reward</h1></div></section>
  <div className="t22-run-layout"><section className="t22-floor-content" style={{gridColumn:'1/-1'}}>
  <TowerRewardChoices run={prizeRun} rewards={towerRewardChoices(prizeRun)} onChoose={noop}/></section></div></main>);
 await waitFor('.th-prizes');
 expect(get('.th-prizes').textContent.includes('Ember')&&get('.th-prizes').textContent.includes('Floor 2'),'delayed upgrade in opening');
 const gain=get('.th-prizes .tc-gain small');
 await frame('first-prize');
 record(['gain',getComputedStyle(gain).fontSize,getComputedStyle(gain).color,getComputedStyle(gain).webkitTextFillColor]);
 expect(gain&&parseFloat(getComputedStyle(gain).fontSize)>=16&&getComputedStyle(gain).color==='rgb(183, 246, 232)','first gain contrast or size');
 record('split and regroup decisions without early information');
 // A close exchange with three different body classes at the same camera scale.
 const closeFight=createSharedTowerBattle(['oh_tipi','s_wayne','treevor_mason'].map((id,seat)=>({
  seat,run:chooseTowerRoom(createTowerRun('FIRE',towerHeroStart(id),3),'floor-1-0')
 })));
 const spots=[[-1,0],[-2,1],[0,-1],[2,0]];
 closeFight.units.forEach((unit,i)=>{[unit.q,unit.r]=spots[i]});
 // Directional frames are 100px cells, anchored at 81.25. Exclude
 // transparent padding, measure badges and callouts from the actual DOM.
 const checkSpacing=scene=>{
  const svg=get('.px-battlefield');
  const bounds=[];
  for(const sprite of svg.querySelectorAll('[data-folio-size]')){
   const b=sprite.getBoundingClientRect();
   const id=sprite.closest('[data-actor-id]')?.dataset.actorId;
   bounds.push({left:b.left+.06*b.width,right:b.right-.06*b.width,top:b.top,bottom:b.top+b.height*.884,id:'model '+id});
  }
  for(const badge of svg.querySelectorAll('.hx-life,.px-status-stack,[data-combat-callout],.fs-target')){
   const b=badge.getBoundingClientRect();
   if(!b.width||!b.height||getComputedStyle(badge).visibility==='hidden')continue;
   if(badge.dataset.unit&&['three players','surrounded, high ground','eight players'].includes(scene)){
    const area=svg.getBoundingClientRect();
    expect(b.left>=area.left&&b.right<=area.right&&b.top>=area.top&&b.bottom<=area.bottom,scene+' clipped health for '+badge.dataset.unit);
   }
   bounds.push({left:b.left,right:b.right,top:b.top,bottom:b.bottom,id:badge.dataset.unit||badge.dataset.statusUnit||badge.textContent});
  }
  for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++){
   const a=bounds[i],b=bounds[j];
   expect(Math.min(a.right,b.right)-Math.max(a.left,b.left)<1||Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<1,
    scene+' overlap: '+JSON.stringify([a,b]));
  }
  record(['spacing',scene,bounds.length]);
 };
 const measureFormation=()=>{
  const svg=get('.px-battlefield'), edge=svg.getBoundingClientRect();
  const hex=TILE_STEP_X*svg.getScreenCTM().a;
  const bodies=Array.from(svg.querySelectorAll('.px-unit[data-actor-id]'),actor=>{
   const sprite=actor.querySelector('[data-folio-size]'), box=sprite.getBoundingClientRect();
   const x=box.left+box.width/2,y=box.top+box.height*.8125;
   expect(x-box.width*.4>=edge.left-1&&x+box.width*.4<=edge.right+1&&box.top>=edge.top-1&&y<edge.bottom,'cropped '+actor.dataset.actorId);
   return [actor.dataset.actorId,actor.dataset.body,Math.round(box.width)];
  });
  record(['formation',hex,bodies]);
  return {hex,bodies};
 };
 root.render(<><TowerBattle key="model-sizes" battle={closeFight} controlledActorIds={sharedControlledActorIds(closeFight,0)}
  plan={{orders:[]}} title="Shared" onChange={noop} onFinish={noop} onLockPlan={noop} onExit={noop}/><Hints/></>);
 // Wait for the camera to finish fitting the party. Under load a timer
 // alone can fire before the view has painted even one animation frame.
 await waitFor('.px-battlefield [data-pick-fighter="enemy-0"]');
 const fitsParty=()=>{
  const svg=get('.px-battlefield');
  return TILE_STEP_X*svg.getScreenCTM().a>=Math.min(210,svg.clientWidth/5.35);
 };
 for(let i=0;i<100&&!fitsParty();i++)await pause(80);
 await pause(120);
 const compact=measureFormation();
 checkSpacing('three players');
 const hit=get('[data-pick-fighter="enemy-0"]').getBoundingClientRect();
 expect(document.elementFromPoint(hit.x+hit.width/2,hit.y+hit.height*.22)?.dataset.pickFighter==='enemy-0','click above the feet selected the tile behind');
 const widths=closeFight.units.map(u=>compact.bodies.find(([id])=>id===u.id)?.[2]);
 const hint=get('[data-play-cue="move"]').getBoundingClientRect(),playArea=get('.px-battlefield').getBoundingClientRect();
 expect(hint.left>=playArea.left&&hint.right<=playArea.right,'move hint clipped at the edge');
 expect(Math.max(widths[1],widths[3])<widths[0]&&widths[0]<widths[2],'small, middle, large order on screen');
 expect(compact.hex>=Math.min(210,get('.px-battlefield').clientWidth/5.35),'compact hex size');
 await frame('atlas');
 const battle=createSharedTowerBattle(entries),controlledActorIds=sharedControlledActorIds(battle,0);
 const packed=structuredClone(battle);
 const cluster=[[0,0],[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1],[1,1],[2,0]];
 packed.units.forEach((unit,i)=>{[unit.q,unit.r]=cluster[i]});
 packed.cells.forEach(c=>{if(Math.abs(c.r)<=1&&Math.abs(c.q)<=2)c.height=c.r===1?1:0});
 root.render(<><TowerBattle key="crowd" battle={packed} controlledActorIds={controlledActorIds} plan={{orders:[]}}
  title="Shared" onChange={noop} onFinish={noop} onLockPlan={noop} onExit={noop}/><Hints/></>);
 await pause(950);
 checkSpacing('surrounded, high ground');
 expect(document.querySelectorAll('.hx-life').length===9,'missing health in crowded scene');
 await frame('packed');
 const next=resolveRound(battle,[chooseAIPlan(battle,0),chooseAIPlan(battle,1)]);
 const count=kind=>next.lastResolution.filter(e=>e.kind===kind).length;
 record(['orders',count('move'),count('cast')]);
 const render=after=>root.render(<><TowerBattle battle={after?next:battle} previous={after?battle:undefined} plan={{orders:[]}} controlledActorIds={controlledActorIds}
  title="Shared" onChange={noop} onFinish={noop} onLockPlan={noop} onExit={noop}/><Hints/></>);
 render(false);await pause(1250);
 const field=get('.px-battlefield');
 expect(field,'battle did not load');
 const box=()=>field.getAttribute('viewBox'),original=box();
 record(['board',field.clientWidth,field.clientHeight,original]);
 expect(measureFormation().bodies.length===battle.units.length,'missing actor in a full room');
 checkSpacing('eight players');
 const logBox=q=>{const el=get(q);if(!el)return;const d=el.getBoundingClientRect(),sty=getComputedStyle(el);record([q,d.x,d.y,d.width,d.height,sty.display,sty.visibility,sty.color,sty.opacity,el.textContent.slice(0,55)])};
 ['.bc41-phase-header','.bc41-phase-flow','.bc41-phase-caption','.pt-face','.s18-header','.pt-act'].forEach(logBox);
 await frame('orders');
 const fits=(q)=>{const a=get(q);expect(a&&a.scrollWidth<=a.clientWidth+2,'horizontal clip '+q+': '+a?.scrollWidth+' > '+a?.clientWidth)};
 fits('.px-board-toolbar');
 expect(field.clientWidth>=innerWidth*.78 && field.clientHeight>=innerHeight*.76,'field too small');
 expect(!get('.px-world-prop,.px24-distant-woods,.px24-ground-texture,.px-world-surface'),'scenery on playable hexes');
 expect(!get('.px-camera-tools').getClientRects().length&&!get('.s18-opponents').getClientRects().length,'tools obscured the field');
 const tap=(q)=>{const a=get(q);expect(a&&a.getClientRects().length,'hidden control '+q);a.click()};
 tap('.hx-how');await waitFor('.hx-turn-key');await pause(230);
 expect(get('dialog[open] .hx-turn-key')&&document.querySelectorAll('.hx-turn-key .tc-glyph').length===3,'turn help missing');
 await frame('howto');
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'?',bubbles:true,cancelable:true}));await pause(230);
 expect(!get('dialog[open]'),'question shortcut did not close help');
 tap('.ff-menu summary');await pause(100);expect(get('.ff-menu nav button').getClientRects().length,'options missing');
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));await pause(180);expect(!get('details.ff-menu').open,'options stayed open');
 tap('.ff-view');await pause(190);await frame('view');
 for(const b of document.querySelectorAll('.px-camera-tools button,.bm-teams button')){
  const r=b.getBoundingClientRect();
  expect(r.width&&r.bottom<=innerHeight+1&&r.right<=innerWidth+1,'clipped view control '+b.getAttribute('aria-label'));
 }
 expect(document.querySelectorAll('.hx-life[data-relation="mine"]').length===1&&document.querySelectorAll('.hx-life[data-relation="ally"]').length===7&&document.querySelectorAll('.hx-life[data-relation="foe"]').length===1,'seat identities');
 const pin=get('.bm-teams button[data-team="ally"]');
 tap('.bm-teams button[data-team=ally]');await pause(230);
 expect(pin.getAttribute('aria-pressed')==='true'&&get('.px-board[data-emphasis=ally]'),'highlight allies');
 await frame('teams');
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));await pause(240);
 expect(!get('.px-board[data-emphasis]')&&!get('.px-board[data-reading]'),'highlight did not reset');
 record('ally count, side isolation and release');

 tap('.ff-rivals');await pause(250);await frame('rivals');
 const tip=get('.td-enemy-kit [data-tip]')||get('.s18-opponents [data-tip]');
 tip?.dispatchEvent(new PointerEvent('pointerover',{pointerType:'mouse',bubbles:true}));
 for(let i=0;i<62&&!get('#hex-explanation');i++)await pause(80);
 record(['words',get('#hex-explanation')?.innerText,document.querySelectorAll('#hex-explanation .hx-keyword').length]);
 expect(document.querySelectorAll('#hex-explanation .hx-keyword').length>0,'missing tooltip keyword ink');
 await frame('tip');
 const narrow=field.clientWidth;
 tap('.ff-rivals');tap('.ff-view');await pause(220);tap('.hx-expand');await pause(380);
 expect(field.clientWidth>narrow+120,'expand did not release the command rail');
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));await pause(380);
 expect(field.clientWidth===narrow,'Escape did not restore commands');
 record('expand and restore');
 const occupant=get('.px-cell-hit[data-tip*="health"]');
 expect(occupant,'missing unit details');
 occupant.dispatchEvent(new PointerEvent('pointerover',{pointerType:'mouse',bubbles:true}));
 for(let i=0;i<64&&get('#hex-explanation')?.textContent!==occupant.dataset.tip;i++)await pause(80);
 expect(get('#hex-explanation .hx-keyword')&&get('#hex-explanation')?.textContent===occupant.dataset.tip,'tile tooltip did not appear');
 record('tile help and ink');

 wheel(field,-140);await pause(230);
 expect(!get('#hex-explanation'),'tooltip remained visible while zooming');
 const zoom=box();expect(zoom!==original,'wheel missed board');
 const tile=get('.px-cell-hit');
 drag(field,tile,82,24);await pause(230);
 const panned=box();expect(panned!==zoom,'pan missed board');
 record(['pan',panned]);
 // Pause on mount. A slow rendering pass must not move this fixture to
 // another phase while the test runner waits on a polling interval.
 const button=()=>get('.playback-v44 button');
 const once=new MutationObserver(()=>{
  if(!button())return;
  once.disconnect();button().click();
 });
 once.observe(document.getElementById('game'),{childList:true,subtree:true});
 render(true);await waitFor('.playback-v44 button[aria-pressed=true]');
 await pause(230);
 expect(button().getAttribute('aria-pressed')==='true','failed to pause');
 for(const phase of ['move','cast','impact','settle']){
   if(phase!=='move')get('.playback-v44 button:nth-child(2)').click();
   await waitFor('.px-board[data-playback-phase="'+phase+'"]');
   await pause(300);
   const name=get('.px-board').dataset.playbackPhase;
   expect(name===phase,'expected '+phase+', saw '+name);
   record([name,box()]);await frame(name);checkSpacing(name);
   if(phase==='cast'){
    expect(document.querySelectorAll('.tt-actor').length===9,'missing live actions');
    expect(document.querySelectorAll('[data-release]').length===count('cast'),'one cast emblem per release');
    fits('.tt-rail');
    const auto=box();wheel(field,-170);await pause(290);
    expect(auto!==box()&&get('[aria-label="Follow the action"]'),'manual override failed');
    await frame('manual');
    get('[aria-label="Follow the action"]').click();await pause(250);
    expect(box()===auto,'follow did not resume');
   }
 }
 get('.playback-v44 button:last-child').click();await waitFor('.tt-review');await pause(420);
 expect(document.documentElement.scrollWidth<=innerWidth+2,'horizontal page overflow');
 record('all phases, manual override and resume');
 expect(get('[data-review] .tt-review')&&get('[data-cause=overlap]'),'review failed to identify overlapping casts');
 expect(document.querySelectorAll('.tt-actor').length===9,'missing participant in review');
 fits('.tt-rail');fits('.tt-review');
 const inFrame=q=>{const el=get(q),r=el?.getBoundingClientRect();return !!r&&r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1};
 const panelFits=()=>{const el=get('.s18-orders');return [el.clientHeight,el.scrollHeight]};
 record(['dense review',...panelFits()]);
 expect(inFrame('.tt-next')&&inFrame('.c20-review-actions .s18-primary'),'review tools outside screen');
 expect(document.querySelectorAll('.tt-sources .tt-mini').length===count('cast'),'all contributions accounted for');
 await frame('chain');
 const firstName=get('.tt-ground strong').textContent;
 get('.tt-next').click();await pause(380);
 expect(get('.tt-ground strong').textContent!==firstName,'next mix did not change selection');
 const picking=[...document.querySelectorAll('.tt-actor')].find(b=>b.textContent.includes('Guard'));
 picking.click();await pause(300);
 expect(get('[data-trace-focus]')?.dataset.traceFocus===picking.dataset.actor,'wrong fighter selected');
 await frame('carrier');
 record('nine actors, three mixes, individual selection');
 const exercise=async (scene,from,left,right,ids,names)=>{
  const final=resolveRound(from,[{orders:left},{orders:right}]);
  const draw=done=>root.render(<><TowerBattle key={scene} battle={done?final:from} previous={done?from:undefined} plan={{orders:[]}} controlledActorIds={ids}
    allyNames={names} title={scene} onChange={noop} onFinish={noop} onLockPlan={noop} onExit={noop}/><Hints/></>);
  draw(false);await pause(510);draw(true);await waitFor('.playback-v44 button');await pause(210);
  expect(get('.playback-v44 button'),'no live playback '+scene);
  if(scene==='clash'){
   // Use the player's slow playback option so the capture can observe
   // the actual approach and impact even under a busy WebView renderer.
   const speed=get('.playback-v44 select');
   speed.value='.5';speed.dispatchEvent(new Event('change',{bubbles:true}));await pause(50);
   get('.playback-v44 button:nth-child(2)').click();await pause(320);
   get('.tt-actor').click();await pause(260);
   expect(get('[data-trace-paths=flight]')&&get('.playback-v44 button[aria-pressed=true]'),'paused caster route');
   await frame('launch');
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    const shots=[...document.querySelectorAll('[data-projectile-launch]')];
    expect(shots.length===2,'two projectiles required');
    const launch=Number(shots[0].dataset.projectileLaunch),meet=Number(get('[data-clash-at]').dataset.clashAt);
    const heads=shots.map(s=>s.querySelector('.px-v9-flight-head'));
    const control=()=>get('.playback-v44 button');
    const freeze=async ms=>{
     const anim=get('[data-clash-at] .hx-flash-frames image').getAnimations()[0];expect(anim,'missing clash clock');
     control().click();
     for(let i=0;i<210&&Number(anim.currentTime)<ms;i++)await new Promise(requestAnimationFrame);
     control().click();await pause(130);
     expect(control().getAttribute('aria-pressed')==='true','could not freeze live flight');
    };
    await freeze(launch+(meet-launch)*.46);
    record(['sampled shot',launch,meet,heads.map(h=>getComputedStyle(h).opacity)]);
    expect(heads.every(h=>h.querySelector('.hx-flight')&&getComputedStyle(h).opacity==='1'),'invisible projectile');
    // A nested SVG's DOM bounding box may include the whole clipped atlas.
    // Measure the visible 80×80 frame through its actual screen transform.
    const bounds=heads.map(h=>{
     const m=h.querySelector('.hx-flight').getScreenCTM();
     const center=new DOMPoint(40,40).matrixTransform(m);
     const half=40*Math.hypot(m.a,m.b);
     return new DOMRect(center.x-half,center.y-half,2*half,2*half);
    });
    record(['flight windows',bounds.map(r=>[r.x,r.y,r.width,r.height]),heads.map(h=>[getComputedStyle(h).offsetDistance,h.getCTM().e,h.getCTM().f])]);
    // Measure visible pixels in world coordinates after camera and CSS motion.
    // Both shots cross a raised row and meet between two elevated centres.
    const boardPoint=point=>point.matrixTransform(get('.px-resolution').getScreenCTM().inverse());
    const crest=surfacePoint({q:0,r:0},1).y;
    const flightY=bounds.map(r=>boardPoint(new DOMPoint(r.x+r.width/2,r.y+r.height/2)).y);
    expect(flightY.every(y=>y<crest),'shot below ridge '+JSON.stringify({flightY,crest}));
    await frame('flight');
    await freeze(meet+315);
    const plume=get('[data-clash-revealed=true] .hx-flash-frames[data-ink-material=steam] image');
    expect(plume&&plume.getBoundingClientRect().width>0&&get('.px-board').dataset.playbackPhase==='cast'&&Number(getComputedStyle(plume).opacity)>.6,'missing steam formation during flight');
    expect(heads.every(h=>Number(getComputedStyle(h).opacity)===0),'projectile continued after collision');
    const contact=boardPoint(new DOMPoint(0,0).matrixTransform(get('[data-clash-meeting]').getScreenCTM()));
    expect(contact.y<crest,'interception below ridge '+contact.y);
    record(['ridge flight and interception',crest,flightY,contact.x,contact.y]);
    await frame('intercept');
    expect(bounds.every(r=>r.width>20&&r.left>0&&r.right<innerWidth+2),'projectile outside viewing area '+JSON.stringify(bounds.map(r=>[r.x,r.y,r.width])));
   }
  }
  get('.playback-v44 button:last-child').click();await waitFor('.tt-review');await pause(460);
  fits('.tt-review');fits('.tt-rail');
  expect(get('.c20-review-actions .s18-primary').getBoundingClientRect().bottom<=innerHeight+1,'Continue offscreen '+scene);
  await frame(scene);
 };
 const firstGame=createTowerBattle(towerBattleConfig(chooseTowerRoom(createTowerRun('FIRE',towerHeroStart()),'floor-1-0')));
 const jet={unitId:'hero',move:{q:-2,r:0},spellId:'water_jet',cast:{q:3,r:0}};
 const ridgeGame=structuredClone(firstGame);
 for(const cell of ridgeGame.cells)if(cell.r===0)cell.height=1;
 await exercise('clash',ridgeGame,[jet],[{unitId:'enemy-0',spellId:'ember',cast:jet.move}],['hero']);
 expect(get('.tt-recipe')?.textContent.includes('Water Jet')&&get('.tt-recipe')?.textContent.includes('Ember'),'pair caption lacks spell names');
 expect(get('[data-actual-meeting=steam]')&&get('[data-cause=flight]')&&get('.tt-rail').textContent.includes('Water Jet')&&get('.tt-rail').textContent.includes('Ember'),'flight cause/stop');
 await exercise('guarded',firstGame,[jet],[{unitId:'enemy-0',guard:true}],['hero']);
 expect(get('[data-change=enemy-0]').textContent.includes('4 → 1 HP')&&get('[data-change=enemy-0]').textContent.includes('1 blocked'),'lost guard mitigation');
 record('in-flight cancellation, Guard, capped health');
 await exercise('evaded',firstGame,[jet],[{unitId:'enemy-0',move:{q:-1,r:2},guard:true}],['hero']);
 expect(get('[data-evade="enemy-0"]')?.textContent.includes('Aim at the landing'),'clean dodge missing from review');
 const run=chooseTowerRoom(createTowerRun('FIRE','steam'),'floor-1-0');
 let s=createTowerBattle(towerBattleConfig(run)),plan={orders:[]};
 const update=(state,orders)=>{s=state;plan=orders;show()};
 const show=()=>root.render(<><TowerBattle key="advanced" battle={s} plan={plan} title="Advanced" onChange={update} onFinish={noop} onExit={noop}/><Hints/></>);
 show();await pause(780);
 const stamina=s.units[0].stamina;
 expect(document.querySelectorAll('.fs-intel[data-scout=ready]').length===2,'expected two scout options');
 await frame('advanced');
 fits('.px-board-toolbar');fits('.s18-opponents');
 tap('.ff-view');await pause(200);
 const overview=get('[aria-label="Overview"]');
 if(overview){
  overview.click();await pause(480);
  expect(get('.px-overview-units [data-relation="foe"]'),'zoomed out enemy');
  await frame('overview');tap('.ff-view');await pause(150);tap('[aria-label="Focus"]');await pause(380);
 }
 tap('.ff-rivals');await pause(240);tap('.fs-intel[data-scout=ready]');await pause(325);
 expect(s.units[0].stamina===stamina&&document.querySelectorAll('.scout-option').length===4,'looking at scout options charged AP');
 fits('.scout-menu');await frame('intel');
 const advanced=s;
 tap('.scout-option[data-mode=aim]');await pause(520);
 expect(s.units[0].stamina===stamina-1&&!get('[data-incoming]')&&!get('[data-scout-move]')&&get('[data-origin="Effect unknown"]'),'target leaked spell or move');
 await frame('target');
 s=advanced;show();await pause(390);
 tap('.ff-rivals');await pause(200);tap('.fs-intel[data-scout=ready]');await pause(220);tap('.scout-option[data-mode=full]');await pause(650);
 expect(s.units[0].stamina===stamina-2&&!plan.orders.length,'Scout should only spend two AP');
 expect(!get('.fs-intel[data-scout=ready]')&&get('.fs-intel[data-scout=known]'),'scouting budget');
 expect(get('[data-scout-move]')&&get('[data-incoming]')&&get('[data-team-field]'),'intent path or effect missing');
 tap('.ff-rivals');await pause(240);tap('.fs-intel[data-scout=known]');await pause(380);
 expect(get('[data-origin="Enemy support"]')&&get('.px-cell-hit[data-tip*="Enemy support · Puddle Splash"]')&&!get('.px-cell-hit[data-tip*="Friendly fire"]'),'shown as ally attack');
 await frame('scouted');
 get('.bc41-actions button:nth-of-type(2)').click();await pause(300);
 expect(plan.orders[0]?.guard&&s.units[0].scouted,'guard lost the scout');
 expect(document.documentElement.scrollWidth<=innerWidth+2,'scout page overflow');
 record('scouted movement, cast, area and independent Guard');
 const lane=createTowerBattle({...advanced.tower,variation:1,fixed:true,environment:'plain'});
 root.render(<><TowerBattle key="lane" battle={lane} plan={{orders:[]}} title="Cairns" onChange={noop} onFinish={noop} onExit={noop}/><Hints/></>);
 await pause(670);
 expect(lane.cells.filter(c=>c.barrier).length===2&&get('.bc41-phase-caption')?.textContent.includes('two rounds'),'cover or lane cue missing');
 const tab=get('.s18-unit-tabs button');
 expect(tab.querySelector('.hx-portrait').getBoundingClientRect().right<=tab.querySelector('strong').getBoundingClientRect().left+1,'portrait covers the party name');
 await frame('lane');
 const [pilot,mate,rival]=lane.units;
 const report={seat:1,order:{unitId:rival.id},mode:'aim',target:{q:pilot.q,r:pilot.r}};
 let bought;
 root.render(<><TowerBattle key="intel-coop" battle={lane} scouts={[report]} controlledActorIds={[pilot.id]} plan={{orders:[]}} title="Scout" onScout={(...args)=>{bought=args}} onLockPlan={noop} onChange={noop} onFinish={noop} onExit={noop}/><Hints/></>);
 await pause(500);tap('.ff-rivals');await pause(320);
 expect(get('.scout-option[data-mode=assist]')&&!bought,'missing ally completion or auto charge');
 await frame('report-pair');tap('.scout-option[data-mode=assist]');await pause(230);
 expect(bought?.[0]===pilot.id&&bought[1]===rival.id&&bought[2]==='assist','wrong scout charged');
 record('timed cover, teammate target and one-AP completion');
 const tutorial=createTowerBattle(towerBattleConfig(chooseTowerRoom(createTowerRun('FIRE',towerHeroStart()),'floor-1-0')));
 let draft={orders:[]};
 const guided=()=>root.render(<><TowerBattle key="guide" battle={tutorial} plan={draft} title="Guided" onChange={(_,orders)=>{draft=orders;guided()}} onFinish={noop} onExit={noop}/><Hints/></>);
 const press=async selector=>{
  const button=get(selector);expect(button&&!button.disabled,'missing '+selector);
  button.click();await pause(290);
 };
 const budget=()=>get('.fs-energy strong')?.textContent;
 const short=createTowerBattle(towerBattleConfig(chooseTowerRoom(createTowerRun('FIRE',towerHeroStart('fluup')),'floor-1-0')));
 root.render(<TowerBattle key="reach" battle={short} plan={{orders:[]}} title="Range" onChange={noop} onFinish={noop} onExit={noop}/>);
 await waitFor('.tc-example[data-cue=move]');
 expect(get('.bc41-phase-caption').textContent.includes('Move into range'),'unreachable rival');
 await frame('range');
 guided();await pause(580);
 expect(budget()==='6 AP','initial reserve');
 expect(get('.tt-steps [aria-current=step]')?.textContent==='Move'&&get('.bc41-phase-caption')?.textContent.includes('Defeat Steezo'),'first objective');
 expect(get('[data-opening-trade]')?.textContent.includes('centre hit +1 damage'),'missing step vs splash comparison');
 await frame('trade');
 const moveOffer=get('.tc-example[data-cue=move]'),hereOffer=get('.tc-attacks button');
 expect(moveOffer.textContent.includes('1 + 2 AP')&&moveOffer.textContent.includes('Then hit for 3')&&hereOffer.textContent.includes('Splash for 2'),'opening difference');
 previewFocus(moveOffer);await waitFor('[data-plan-ray=water_jet]');await pause(320);
 expect(get('[data-rehearsal]')?.textContent.includes('3 AP left'),'full move and shot cost');
 await frame('compare');
 expect(!draft.orders.length&&budget()==='6 AP'&&get('.fs-swings')?.textContent.includes('1 HP')&&get('[data-plan-ray=water_jet]')&&!get('.tc-play'),'move preview incorrect or sent');
 previewFocus(hereOffer);await pause(250);
 expect(get('[data-rehearsal]')?.textContent.includes('4 AP left'),'stay and shoot cost');
 await frame('stay');
 expect(!draft.orders.length&&budget()==='6 AP'&&get('.fs-swings')?.textContent.includes('2 HP'),'stay preview incorrect or sent');
 previewFocus(hereOffer,false);await pause(200);
 expect(!draft.orders.length&&!get('.fs-swings'),'preview did not clear');
 await press('.tc-example[data-cue=move]');
 await press('.tc-history button');
 expect(!draft.orders.length&&budget()==='6 AP','undo did not refund AP');
 await press('.tc-history button');
 expect(!!draft.orders[0]?.move&&budget()==='5 AP','redo did not restore AP');
 record('preview both choices without committing, undo and redo with AP');
 const destination=draft.orders[0]?.move;
 expect(get('.tt-steps [aria-current=step]')?.textContent==='Aim'&&get('.fs-flight[data-planned=false]'),'suggestion looks committed');
 expect(destination&&!draft.orders[0].cast&&budget()==='5 AP','aim charged before placement');
 expect(get('[data-selected-landing] text')?.textContent.endsWith('1 AP'),'landing price differs from the planned move');
 await press('.tc-example');
 expect(draft.orders[0].cast&&budget()==='3 AP','shot cost');
 expect(get('.tt-steps [aria-current=step]')?.textContent==='Play'&&get('.fs-flight[data-planned=true]'),'committed order not evident');
 await press('.tt-steps [aria-label="Change your action"]');
 expect(draft.orders[0].move===destination&&!draft.orders[0].cast&&budget()==='5 AP','lost move or charged for cancelled shot');
 await press('.tc-secondary');
 expect(draft.orders[0].guard&&draft.orders[0].move===destination&&budget()==='5 AP','guard after retarget');
 await press('.fx-order[aria-label="Planned move"] button');
 expect(!draft.orders.length&&budget()==='6 AP','move edit');
 await press('.tc-attacks button');
 get('.px-battlefield').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));
 await pause(270);
 expect(get('.tc-example[data-cue=move]')&&!draft.orders.length&&budget()==='6 AP','right click should cancel aim');
 await press('.tc-attacks button');
 expect(get('.tc-attacks [aria-pressed=true]')&&!draft.orders.length&&budget()==='6 AP','aim from current tile');
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await pause(190);
 expect(get('.tc-example[data-cue=move]')&&!draft.orders.length,'Escape did not leave aim');
 record('move, aim, replace shot, guard, reset, stationary aim, Escape and AP');
 expect(get('.fs-intel[data-revealed=true]')&&!get('.fs-intel[data-scout=ready]'),'opening intel costs AP');
 const pair=createSharedTowerBattle(['oh_tipi','steezo'].map((id,seat)=>({seat,run:chooseTowerRoom(createTowerRun('FIRE',towerHeroStart(id),2),'floor-1-0')})));
 const [water,fire]=pair.units;
 let mine={orders:[{unitId:water.id,move:{q:-2,r:0}}]};
 let theirs={orders:[{unitId:fire.id,move:{q:-2,r:1},spellId:'ember',cast:{q:3,r:0}}]};
 let ready=0;
 const share=()=>root.render(<><TowerBattle key="new-pair" battle={pair} readySeats={[1]} networkStatus="1/2 ready" squadMenu={<details className="pt-watch"><summary>Squads</summary></details>} controlledActorIds={[water.id]} teammatePlan={theirs} allyNames={{[fire.id]:'Piper'}} plan={mine} title="Together" onChange={(_,orders)=>{mine=orders;share()}} onFinish={noop} onExit={noop} onLockPlan={()=>{ready++}}/><Hints/></>);
 share();await pause(660);
 expect(get('.tc-example')?.textContent.includes('Piper')&&get('.tc-moment')?.textContent.includes('Combo +1'),'no shared aim');
 expect(!get('.t23-link-toggle')&&!get('[data-scout=ready]'),'unnecessary input');
 record(['pair aim',...panelFits()]);
 expect(get('.tt-steps [aria-current=step]')?.textContent==='Aim'&&inFrame('.tc-moment'),'suggested co-op aim outside viewport');
 expect(get('[data-stage=Preview]')&&get('[data-stage=Ready]')&&get('[data-plan-cause=overlap]'),'draft and ready signals');
 expect(get('[data-plan-ray=ember]')&&get('[data-plan-cells="18"]'),'missing teammate ray or steam area');
 expect(get('.tc-moment[data-field-response=steam] .hx-reply')?.textContent.includes('Strike'),'opening Steam needs a counter');
 await frame('pair');
 const unchanged=JSON.stringify(mine);
 await press('.tc-moment[data-field-response=steam]');
 expect(get('.hx-mix-outcome h3')?.textContent==='Steam','direct Mix opens on wrong field');
 await press('.hx-mix-inputs button:nth-child(3)');
 expect(get('.hx-mix-outcome h3')?.textContent==='Hot Spring','mixer missed third ingredient');
 await press('[aria-label="Close combat reference"]');
 expect(JSON.stringify(mine)===unchanged&&get('[data-plan-cause=overlap]'),'trying a counter changed the draft');
 await press('.pt-seat[data-stage=Ready]');
 expect(get('.hx-team-play')?.dataset.partner===fire.id&&!get('.tc-example'),'missing or duplicated partner offer');
 previewFocus(get('.hx-team-play'));await pause(420);
 expect(get('[data-stage=Preview]')&&get('[data-plan-cause=overlap]')&&!mine.orders[0]?.cast&&!ready,'preview changed orders');
 expect(get('.hx-team-play .hx-mix-use')?.textContent.includes('blocks sight'),'co-op Steam effect missing');
 await frame('assist');
 await press('.hx-team-play');
 expect(!ready&&mine.orders[0]?.cast?.q===3&&budget()==='3 AP','joint aim must remain editable');
 expect(inFrame('.tc-play')&&get('.tt-steps [aria-current=step]')?.textContent==='Ready','Ready hidden or stage mismatch');
 await frame('pair-ready');fits('.px-board-toolbar');fits('.px24-readout');
 expect(!get('[data-stage=Preview]')&&get('[data-stage=Draft]'),'chosen Water Jet should be shared');
 const kept=JSON.stringify(mine);
 await press('.pt-signal .pt-next');
 expect(get('[data-plan-field=hot_spring]')&&get('[data-plan-cells="1"]'),'wrong secondary interaction');
 expect(inFrame('.pt-signal')&&inFrame('.tc-play'),'mix selection displaced play');
 await frame('plan-detail');
 await press('.pt-seat[data-stage=Ready]');
 expect(get('[data-plan-layer]').getAttribute('data-plan-layer')===fire.id,'could not follow named player');
 expect(get('.pt-seat[aria-pressed=true]')?.textContent.includes('Piper'),'player pin lost');
 expect(JSON.stringify(mine)===kept&&!ready,'following changed plan');
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));await pause(320);
 expect(!get('.pt-seat[aria-pressed=true]')&&JSON.stringify(mine)===kept,'Escape should exit reading only');
 await press('.fx-order[aria-label="Planned action"] button');
 theirs={orders:[{unitId:fire.id,guard:true}]};share();await pause(400);
 expect(!get('.tc-moment')?.textContent.includes('Combo +1')&&get('[data-covered]'),'stale combo or missing Guard');
 expect(!get('[data-plan-ray=ember]')&&!get('[data-plan-field=steam]'),'withdrawn action still drawn');
 record('shared aim, mix selection, pin, escape, partner change and Guard');
 const cross=structuredClone(pair);delete cross.tower.training;
 const free=[{seat:-1,regroup:true,order:{unitId:'enemy-0',move:{q:2,r:0},spellId:'ember',cast:{q:water.q,r:water.r}}}];
 let reaction={orders:[]},locks=0;
 const replyView=()=>root.render(<><TowerBattle key="reply" battle={cross} controlledActorIds={[water.id]} teammatePlan={{orders:[]}}
   allyNames={{[fire.id]:'Piper'}} plan={reaction} scouts={free} onScout={noop} onChange={(_,orders)=>{reaction=orders;replyView()}}
   title="Regroup" onLockPlan={()=>{locks++}} onFinish={noop} onExit={noop}/><Hints/></>);
 replyView();await pause(790);
 const counterButton=get('.scout-play[data-response=intercept]');
 expect(['Water Jet','Ember','Steam'].every(name=>counterButton?.textContent.includes(name)),'interception missing ingredients');
 expect(counterButton&&inFrame('.scout-play')&&get('.ff-rivals[data-regroup=true]'),'missing free intercept');
 const rect=counterButton.getBoundingClientRect();
 expect(counterButton.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2)),'response not clickable');
 previewFocus(counterButton);await pause(350);
 expect(!reaction.orders.length&&get('[data-stage=Preview]')&&!locks,'response sent on hover');
 await frame('answer');
 await press('.scout-play');
 expect(!locks&&reaction.orders[0]?.spellId==='water_jet'&&get('[data-stage=Draft]'),'editable intercept');
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'z',ctrlKey:true}));await pause(400);
 expect(!reaction.orders.length&&!locks&&get('.scout-play'),'undo lost free report');
 record('free report, private intercept, editable order and undo');
 const fullOrders=chooseAIPlan(battle,0).orders;
 const seatNames=Object.fromEntries(battle.units.filter(u=>!u.owner).map((u,i)=>[u.id,['You','Piper','Ari','Talia','Nico','Cleo','Sven','Ren'][i]]));
 const seatOwn=fullOrders.filter(o=>controlledActorIds.includes(o.unitId));
 const seatTeam=fullOrders.filter(o=>!controlledActorIds.includes(o.unitId));
 const showParty=locked=>root.render(<><TowerBattle key="eight-plan" battle={battle} controlledActorIds={controlledActorIds}
   plan={{orders:seatOwn}} teammatePlan={{orders:seatTeam}} allyNames={seatNames} readySeats={locked?[0,1,3,7]:[1,3,7]} networkStatus={(locked?4:3)+'/8 ready'}
   squadMenu={<details className="pt-watch"><summary>Squads</summary></details>} locked={locked} onUnlockPlan={locked?noop:undefined}
   title="Shared" onChange={noop} onFinish={noop} onLockPlan={noop} onExit={noop}/><Hints/></>);
 showParty(false);await pause(750);
 expect(document.querySelectorAll('.pt-seat').length===8&&document.querySelectorAll('.pt-seat[data-stage=Ready]').length===3,'ready count');
 expect(get('[data-plan-field=black_squall]')&&get('[data-plan-cause=overlap]'),'wrong party mix');
 fits('.pt-strip');fits('.bc41-phase-caption');fits('.px-board-toolbar');
 expect(inFrame('.tc-play')&&inFrame('.pt-signal'),'party decision clipped');
 expect(panelFits()[1]<=panelFits()[0]+2,'team plan needs vertical scroll');
 expect(get('.tc-moment>strong').getBoundingClientRect().height<48,'reaction title wrapped into a column');
 expect(get('.pt-signal').getBoundingClientRect().height>0,'hidden planned effect');
 expect([...document.querySelectorAll('.pt-seat')].every(b=>b.getBoundingClientRect().height>=27),'seat collapsed');
 expect(document.querySelectorAll('[data-plan-from]').length<=3,'too many simultaneous paths');
 logBox('[data-plan-field]');logBox('[data-plan-field] path:last-child');
 checkSpacing('shared spell preview');await frame('plan-eight');
 showParty(true);await pause(500);
 expect(get('.t22-network-status button')&&get('[data-plan-layer]')&&get('[data-hp-preview]'),'locking hid the decision');
 await frame('plan-locked');
 const counterGame={...firstGame,round:2};
 root.render(<><TowerBattle key="clash-pending" battle={counterGame} plan={{orders:[jet]}} title="Counter" onChange={noop} onFinish={noop} onExit={noop}/><Hints/></>);
 await pause(620);
 expect(get('[data-plan-cause=flight]')&&get('[data-plan-field=steam]')&&get('[data-collision-preview]')&&!get('[data-hp-preview]'),'predicted interception');
 const sceneBounds=get('.px-battlefield').getBoundingClientRect();
 const sources=Array.from(document.querySelectorAll('.hx-life[data-unit]')).map(e=>e.getBoundingClientRect());
 expect(sources.length===2&&sources.every(r=>r.left>=sceneBounds.left&&r.right<=sceneBounds.right),'interception cropped a shooter');
 expect(get('[data-field-response=steam]')?.textContent.includes('No direct hits'),'missing lost direct hits');
 await frame('plan-clash');
 record('eight player preview, readiness, focus and collision footprint');
 await exercise('joined',pair,[{...jet,unitId:water.id},{unitId:fire.id,move:{q:-2,r:1},spellId:'ember',cast:jet.cast}],[],[water.id],{[fire.id]:'Piper'});
 expect(get('[data-cause=overlap]')&&get('.tt-rail').textContent.includes('Piper')&&get('.tt-ground').textContent.includes('Steam'),'named shared ground mix');
 expect(get('.tt-ground [data-field-response=steam] .hx-reply')?.textContent.includes('Strike'),'missing replay counter');
 expect(get('[data-mix-footprint=steam]'),'missing replay field outline');
 record('teammate and overlapping area attribution');
 const assembly={...pair.tower,training:undefined,allies:[water,fire,water,fire].map((u,i)=>({...pair.tower.allies[i%2],id:'captain'+i})),
   controllers:{captain0:0,captain1:1,captain2:2,captain3:3}};
 const close=createTowerBattle(assembly);
 close.cells=close.cells.map(({q,r})=>({q,r,well:false,height:0,biome:'plain',terrain:'plain'}));
 close.units.forEach((unit,i)=>{[unit.q,unit.r]=[[-2,0],[-3,1],[-3,0],[-2,-1],[2,0]][i]});
 const shot={unitId:'captain0',cast:{q:2,r:0},spellId:'water_jet'};
 let corrected={orders:[shot]};
 const correct=()=>root.render(<><TowerBattle key="flank" battle={close} plan={corrected} controlledActorIds={['captain0']} teammatePlan={{orders:[]}}
   title="Formation" onLockPlan={noop} onChange={(_,orders)=>{corrected=orders;correct()}} onFinish={noop} onExit={noop}/><Hints/></>);
 correct();await pause(740);
 expect(get('.hx-formation[data-risk]')&&get('[data-open-lane]'),'missing formation fix');
 await frame('crowded-cast');
 previewFocus(get('[data-open-lane]'));await pause(310);
 expect(get('[data-comparison=lane]')&&!get('.hx-formation[data-risk]')&&!corrected.orders[0].move,'lane preview already changed the move');
 await frame('try-lane');
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));await pause(180);
 expect(get('.hx-formation[data-risk]')&&!get('[data-comparison]')&&corrected.orders[0]?.cast,'Escape discarded original draft');
 await press('[data-open-lane]');
 expect(corrected.orders[0]?.move&&corrected.orders[0].cast.q===2&&!get('.hx-formation[data-risk]'),'flank changed the aim or failed to clear the cost');
 await frame('open-lane');
 await press('.pt-rule [data-field-response=water]');
 expect(get('.hx-mix-outcome h3')?.textContent==='Water','single-element reader opened the wrong field');
 await press('[aria-label="Close combat reference"]');
 window.dispatchEvent(new KeyboardEvent('keydown',{key:'F1',bubbles:true,cancelable:true}));await pause(250);
 expect(get('.hx-guide')?.textContent.includes('Crowded'),'formation missing from guide');
 await frame('guide-formation');
 await press('[aria-label="Close combat reference"]');
 record('clear casting lane, same shot and live crowd warning');
 const solo=createTowerBattle({...towerBattleConfig(chooseTowerRoom(createTowerRun('FIRE',towerHeroStart()),'floor-1-0')),training:2});
 solo.units[1].hp=8;
 const wet=resolveRound(solo,[{orders:[{unitId:'hero',move:{q:-2,r:0},spellId:'water_jet',cast:{q:3,r:0}}]},{orders:[]}]);
 // The second duel now answers on its opening exchange. The actual
 // recovery turn follows immediately, while Water Jet's centre is still wet.
 expect(wet.round===2,'second-duel recovery turn');
 let single={orders:[]};
 const follow=()=>root.render(<><TowerBattle key="next-spell" battle={wet} plan={single} title="Solo" onChange={(_,orders)=>{single=orders;follow()}} onFinish={noop} onExit={noop}/><Hints/></>);
 follow();await pause(500);
 expect(get('.hx-team-play')?.textContent.includes('Ember'),'no prepared-field follow-up');
 expect(/Water|Flood/.test(get('.hx-team-play .hx-partner')?.textContent??'')&&get('.hx-mix-use')?.textContent.includes('blocks sight'),'prepared field did not explain recipe and effect');
 await frame('setup');
 await press('.hx-team-play');
 expect(single.orders[0]?.spellId==='ember'&&get('.tc-moment')?.textContent.includes('Combo +1'),'follow-up did not use the offered spell');
 record('one-click follow-up from the equipped kit');
 tap('.ff-menu summary');await pause(160);await frame('hud');
 tap('.cr-open[aria-label="Combat reference"]');await pause(400);
 expect(get('.hx-guide-mix').getClientRects().length,'reference behind menu');
 await press('.hx-guide-mix');
 await press('.hx-mix-tools button');
 const pick=async n=>press('.hx-mix-inputs button:nth-child('+n+')');
 await pick(2);
 await press('.hx-frost-switch');
 expect(get('.hx-mix-outcome h3')?.textContent==='Ice'&&!get('.hx-mix-outcome').textContent.includes('Wet'),'dry ice retains liquid rules');
 await pick(6);
 expect(get('.hx-mix-outcome h3')?.textContent==='Black Ice','missing Black Ice');
 expect(get('.hx-mix-parts')?.textContent.includes('Rooted')&&get('.hx-mix-parts')?.textContent.includes('stay on ice'),'missing cost of staying on ice');
 await frame('cold');
 expect(get('.hx-mix-shift')?.textContent.includes('Moonwell'),'incorrect thaw');
 await frame('mix');
 await pick(4);
 expect(get('.hx-mix-outcome h3')?.textContent==='Rimeveil','ice change hidden');
 await pick(1);await pick(3);await pick(5);
 expect(get('.hx-mix-outcome h3')?.textContent==='Worldseed','all six');
 expect(document.querySelectorAll('.hx-mix-parts>div').length===6&&get('.hx-mix-parts')?.textContent.includes('Disperses'),'incomplete Worldseed');
 const boxMix=get('.hx-mix-table');
 expect(boxMix.scrollWidth<=boxMix.clientWidth+1&&boxMix.scrollHeight<=boxMix.clientHeight+1,'mixture clipping');
 await frame('worldseed');
 await press('[aria-label="Close combat reference"]');
 expect(single.orders[0]?.spellId==='ember'&&budget()==='4 AP','checking elements changed the draft');
 record('mixture table, counters, all six elements and draft preservation');
 const scene=structuredClone(solo);
 scene.round=4;delete scene.tower.training;
 const patch=(q,r,els,t=2)=>{
   const c=scene.cells.find(f=>f.q===q&&f.r===r);
   if(!c)throw Error('missing fixture hex');
   Object.assign(c,previewField({...c,terrain:'plain',elements:[],biome:'plain',height:0,well:false},els),{ttl:t});
 };
 patch(-1,0,['water','dark']);patch(-1,1,['water','air','dark']);patch(-2,1,['water','air','dark']);
 patch(1,0,['fire'],3);patch(2,0,['fire']);patch(1,-1,['water'],1);patch(2,-1,['water'],1);
 patch(0,-1,['fire','water']);patch(1,-2,['fire','water']);patch(0,1,['earth','water']);
 const inspectScene=()=>root.render(<><TowerBattle key="ink" battle={scene} plan={{orders:[]}} title="Meadow" onChange={noop} onExit={noop} onFinish={noop}/><Hints/></>);
 inspectScene();await pause(800);
 for(const id of ['rimeveil','black_ice','steam','fire','water','quagmire'])expect(get('[data-field-material="'+id+'"]'),'lost boundary '+id);
 const fore=get('.s18-frontier');
 if(fore)record(['warning',getComputedStyle(fore).backgroundColor,getComputedStyle(fore.querySelector('span')).color]);
 const kit=get('.td-enemy-kit');
 if(kit)expect(kit.getBoundingClientRect().height<=get('.s18-header').getBoundingClientRect().height,'enemy spells cropped');
 for(const [id,colour] of [['fire','rgb(255, 73, 54)'],['water','rgb(25, 129, 255)']]){
  const edge=getComputedStyle(get('[data-field-material="'+id+'"] .px22-field-edge'));
  expect(parseFloat(edge.strokeWidth)>=6&&edge.stroke===colour,id+' outline overridden: '+edge.strokeWidth+' '+edge.stroke);
 }
 const fields=[3,2,1].map(t=>get('[data-floor][data-turns="'+t+'"] .hx-timed-ground'));
 expect(fields.every(Boolean)&&+getComputedStyle(fields[0]).opacity>+getComputedStyle(fields[1]).opacity&&+getComputedStyle(fields[1]).opacity>+getComputedStyle(fields[2]).opacity,'timed fields look identical');
 await frame('fields');
 const hoverIce=get('.px-cell-hit[data-tip*="Black Ice"]');
 hoverIce.dispatchEvent(new PointerEvent('pointerover',{pointerType:'mouse',bubbles:true}));await pause(230);
 expect(get('.px24-readout').textContent.includes('Black Ice')&&get('.px24-readout').textContent.includes('Rooted'),'mixed ice display');
 expect(get('.bc41-phase-caption').textContent.includes('Black Ice'),'caption disagrees with terrain');
 await frame('readout');
 get('.px-battlefield').dispatchEvent(new PointerEvent('pointerout',{pointerType:'mouse',bubbles:true}));
 hoverIce.dispatchEvent(new PointerEvent('pointerout',{pointerType:'mouse',bubbles:true}));
 await pause(225);
 expect(get('.px24-tile-insight').textContent.includes('Black Ice'),'lost hex on way to details');
 tap('.ff-view');await pause(200);tap('.bm-inspect');await pause(400);
 expect(get('[data-reading=true]')&&get('[data-field-tag=black_ice]')&&get('[data-field-tag=rimeveil]'),'no ground callouts');
 fits('.px-board-toolbar');fits('.px24-readout');await frame('ground');
 tap('.ff-reset');await pause(280);
 expect(!get('[data-reading=true]')&&budget()==='6 AP','ground changed orders');
 record('field identity, ground labels, inspect and release');
 document.body.dataset.cameraFrame='complete';
}
run().catch(error=>{record(String(error));document.body.dataset.cameraFrame='failed'});
