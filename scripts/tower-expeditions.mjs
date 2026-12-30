// Deterministic complete expeditions. Both plans read public board state only.
// node --experimental-strip-types scripts/tower-expeditions.mjs 1,2,3,4,5,6,7,8 party FIRE MOSS
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import * as S from '../lib/tower-shared-battle-v23.ts';
import {crowded,usesFormation} from '../lib/tower-company.ts';
import {towerOpposition} from '../lib/tower-squad-plan.ts';

const sizes=(process.argv[2]||'1,2,3,4,5,6,7,8').split(',').map(Number);
const policy=process.argv[3]||'party',seeds=process.argv.length>4?process.argv.slice(4):['FIRE','MOSS','SALT'];
const trace=policy==='trace';
// Hold the simulated player constant for before/after comparisons. Only
// change this side for an explicit experiment. Opponents use live tactics.
const pilot=process.env.HEX_PILOT??'impact';
assert.ok(['field','impact'].includes(pilot));
const offset=Number(process.env.HEX_OFFSET??0);
assert.ok(sizes.length&&sizes.every(n=>Number.isInteger(n)&&n>=1&&n<=8));
assert.ok(['party','split','trace','camp','rotation','companions','regroup'].includes(policy));
const heroes=['oh_tipi','steezo','s_wayne','treevor_mason','red_baron','oll_i','wa_bidi','ha_rekt'];
// A starter's rotation index also picks a route and prize preference.
// Swap two leads while holding those choices fixed to test that confound.
const swap=process.env.HEX_SWAP?.split(',');
if(swap){
 assert.ok(sizes.every(n=>n===1)&&(policy==='rotation'||policy==='companions'));
 assert.ok(swap.length===2&&new Set(swap).size===2&&swap.every(id=>heroes.includes(id)));
}
const emit=data=>console.log(JSON.stringify(data));
function reward(run,seat,variant){
 const options=T.towerRewardChoices(run).filter(p=>run.floor!==3||p.kind!=='recruit'||policy==='camp'||policy==='companions'||policy==='split'||policy==='regroup');
 const hurt=run.party.some(u=>u.hp<=(u.maxHp??8)-3);
 const preferred=['recruit',...(hurt?['heal']:[]),'train','charm','scroll','heal','spell'];
 const list=preferred.map(kind=>options.filter(choice=>choice.kind===kind)).find(l=>l.length);
 const pick=list[run.floor===2?(seat+variant)%list.length:0];
 const drop=pick.kind==='recruit'&&run.party.length===3?T.towerReplaceableActors(run).sort((a,b)=>a.hp-b.hp)[0]?.id:undefined;
 const recipient=['charm','scroll'].includes(pick.kind)?run.party[0].id:undefined;
 return T.claimTowerReward(run,pick.id,drop,recipient);
}
function choose(run,seat,variant,peers){
 const kinds=variant%3===2?['elite','recruit','combat','camp','event']:['recruit','camp','combat','elite','event'];
 const rooms=T.towerRoomChoices(run).sort((a,b)=>kinds.indexOf(a.kind)-kinds.indexOf(b.kind));
 const choices=rooms.filter(room=>room.kind!=='event'||T.towerTuitionActor(run).hp>=3);
 assert.ok(choices.length,'no affordable door');
 // Use the same opening split and reward policy, then prefer a common
 // reachable route from the first full fight. Compare like-for-like seeds.
 if(policy==='regroup'&&run.floor>=4){
  const together=choices.find(room=>peers.every(p=>p.some(r=>r.id===room.id)));
  assert.ok(together,'missing common path');
  return together;
 }
 const separate=policy==='split'&&run.floor>1&&run.floor!==3||policy==='regroup'&&run.floor===2;
 return choices[separate?seat%Math.min(choices.length,2):0];
}
function fight(entries){
 const shared=entries.length>1;
 let b=shared?S.createSharedTowerBattle(entries):T.createTowerSession(entries[0].run).battle;
 const initial=b.units.filter(u=>!u.owner).reduce((sum,u)=>sum+u.hp,0);
 const m={seats:entries.length,foes:b.units.filter(u=>u.owner).length,turns:0,bends:0,rivalBends:0,pickups:0,loss:0,combos:0,crowded:0,fields:[],ko:0,acts:0,hurt:0,enemyHurt:0,overlap:0,collapse:0,fieldHits:0,fieldSteps:0,rescues:0,turnMax:0,expired:0,foeHeals:0,partyHeals:0,stall:0,drops:0,foeCasts:0,clock:[]};
 const fields=new Set();
 while(b.winner===null){
  assert.ok(++m.turns<=16);
  const plan=A.chooseAIPlan(b,0,pilot);
  const started=performance.now();
  const foe=shared?towerOpposition(b):A.chooseAIPlan(b,1);
  m.turnMax=Math.max(m.turnMax,Math.ceil(performance.now()-started));
  if(shared){
   const parts=entries.map(({seat})=>S.validateSharedTowerPlan(b,seat,{orders:plan.orders.filter(o=>b.tower.controllers[o.unitId]===seat)}));
   plan.orders=parts.flatMap(p=>p.orders);
  }
  m.bends+=plan.orders.filter(o=>o.via).length;
  m.rivalBends+=foe.orders.filter(o=>o.via).length;
  m.acts+=plan.orders.filter(o=>o.cast||o.strike).length;
  const before=b;
  b=A.resolveRound(b,[plan,foe]);
  m.pickups+=b.lastResolution.filter(e=>e.kind==='cast'&&e.carried).length;
  if(usesFormation(before.tower)){
   const release=before.units.map(u=>({...u,...b.lastResolution.find(e=>e.kind==='move'&&e.unitId===u.id)?.to}));
   m.crowded+=release.filter(u=>u.owner===0&&crowded(u,release)&&b.lastResolution.some(e=>e.kind==='cast'&&e.unitId===u.id)).length;
  }
  const delta=before.units.map((u,i)=>u.hp-b.units[i].hp);
  if(!delta.some(n=>n>0))m.stall++;
  m.drops+=delta.filter(n=>n>0).length;
  m.foeCasts+=foe.orders.filter(o=>o.cast).length;
  // Measure resolved HP changes instead of nominal healing, which includes overheal.
  m.clock.push({loss:delta.reduce((a,n)=>a+Math.max(0,n),0),gains:-delta.reduce((a,n)=>a+Math.min(0,n),0),
   guards:[plan,foe].map(p=>p.orders.filter(o=>o.guard).length),
   clashes:b.lastResolution.filter(e=>e.kind==='clash').length});
  for(const event of b.lastResolution){
   if(event.kind==='heal'&&event.amount>0)m[event.owner?'foeHeals':'partyHeals']+=event.amount;
   if(event.kind==='damage'&&event.amount>0){m[event.owner?'enemyHurt':'hurt']+=event.amount;if(event.cause==='collapse')m.collapse+=event.amount;}
   if(event.kind==='surface'&&event.terrain&&event.amount===1&&event.text.includes('hurts'))m.fieldHits++;
   if(event.breakdown?.effectsOnly)m.overlap+=event.breakdown.effectsOnly.length;
  }
  for(const actor of before.units.filter(u=>u.owner===1&&u.hp)){
   const now=b.units.find(u=>u.id===actor.id);
   const startedHot=A.fieldEffects(A.getCell(before,actor.q,actor.r)).hazard==='always';
   const hot=A.fieldEffects(A.getCell(before,now.q,now.r)).hazard==='always';
   if(hot)m.fieldSteps++;
   if(startedHot&&!hot)m.rescues++;
  }
  for(const [i,c] of before.cells.entries()){
   const next=b.cells[i];assert.equal(c.q,next.q);assert.equal(c.r,next.r);
   if(next.ttl!==undefined)assert.ok(Number.isInteger(next.ttl)&&next.ttl>=1&&next.ttl<=3);
   if(c.ttl===1&&!next.ttl)m.expired++;
  }
  if(trace&&entries[0].run.floor>2) console.log([entries[0].run.floor,m.turns,...[...plan.orders,...foe.orders].map(o=>{
   const u=b.units.find(x=>x.id===o.unitId);return u.championId+' '+u.hp+'@'+u.q+','+u.r+' '+(o.spellId??(o.strike?'strike':'G'))+(o.cast?'→'+o.cast.q+','+o.cast.r:'');
  }),...b.lastResolution.filter(e=>e.kind==='clash').map(e=>e.terrain)].join(' | '));
  m.combos+=b.lastResolution.filter(e=>e.breakdown?.sources?.some(s=>s.kind==='combo')).length;
  for(const c of b.cells)if(c.elements?.length>=2)fields.add(c.terrain);
 }
 m.loss=initial-b.units.filter(u=>!u.owner).reduce((sum,u)=>sum+u.hp,0);
 m.ko=b.units.filter(u=>!u.owner&&!u.hp).length;
 m.fields=[...fields].sort();
 for(const entry of entries)entry.run=shared?S.finishSharedTowerBattle(entry.run,b,entry.seat):T.finishTowerBattle(entry.run,b);
 return {...m,win:b.winner===0};
}
function climb(seed,n,variant){
 const t=Date.now();
 const lead=heroes[variant%heroes.length];
 if(swap&&!swap.includes(lead))return;
 const other=swap?.find(id=>id!==lead);
 const seats=Array.from({length:n},(_,seat)=>({seat,run:T.createTowerRun(seed,T.towerHeroStart(other??heroes[(seat+variant)%heroes.length]),n)}));
 const log=[];
 for(let floor=1;floor<=T.TOWER_FLOORS;floor++){
  const groups=new Map();
  const peers=policy==='regroup'?seats.filter(e=>e.run.phase!=='lost').map(e=>T.towerRoomChoices(e.run).filter(r=>r.kind!=='event'||T.towerTuitionActor(e.run).hp>=3)):[];
  for(const entry of seats){
   if(entry.run.phase==='lost')continue;
   assert.equal(entry.run.floor,floor);
   const room=choose(entry.run,entry.seat,variant,peers);
   entry.run=T.chooseTowerRoom(entry.run,room.id);
   if(!groups.has(room.id))groups.set(room.id,[]);
   groups.get(room.id).push(entry);
  }
  for(const group of groups.values()){
   const room=group[0].run.currentRoom;
   const result=group[0].run.phase==='battle'?fight(group):{seats:group.length,win:true,turns:0};
   log.push({floor,kind:room.kind,lane:room.id.at(-1),...result});
  }
  const survivors=seats.filter(e=>e.run.phase!=='lost');
  if(!survivors.length)break;
  for(const entry of survivors)if(entry.run.phase==='reward')entry.run=reward(entry.run,entry.seat,variant);
  if(n>1&&floor<9)for(const e of survivors)e.run=T.shareTowerSpells(e.run,seats.flatMap(s=>s.run.learnedSpells));
 }
 const won=seats.filter(e=>e.run.phase==='won').length;
 for(const e of seats){assert.ok(['lost','won'].includes(e.run.phase));if(e.run.phase==='won')assert.equal(e.run.history.length,9)}
 emit({n,seed,policy,pilot,won,...(swap?{replaces:lead}:{}),lead:seats[0].run.party[0].championId,ms:Date.now()-t,log});
}
for(const [i,seed] of seeds.entries())for(const n of sizes){
 if(policy==='rotation'||policy==='companions')for(let j=0;j<heroes.length;j++)climb(seed,n,j);
 else climb(seed,n,i+offset);
}
