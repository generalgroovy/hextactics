// Deterministic complete expeditions. Both plans read public board state only.
// node --experimental-strip-types scripts/tower-expeditions.mjs 1,2,3,4,5,6 party FIRE MOSS
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import * as S from '../lib/tower-shared-battle-v23.ts';
import {towerOpposition} from '../lib/tower-squad-plan.ts';

const sizes=(process.argv[2]||'1,2,3,4,5,6').split(',').map(Number);
const policy=process.argv[3]||'party',seeds=process.argv.length>4?process.argv.slice(4):['FIRE','MOSS','SALT'];
const trace=policy==='trace';
const heroes=['oh_tipi','steezo','s_wayne','treevor_mason','red_baron','oll_i','wa_bidi','ha_rekt'];
const emit=data=>console.log(JSON.stringify(data));
function reward(run,seat,variant){
 const options=T.towerRewardChoices(run).filter(p=>run.floor!==3||p.kind!=='recruit'||policy==='camp'||policy==='split');
 const hurt=run.party.some(u=>u.hp<=(u.maxHp??8)-3);
 const preferred=['recruit',...(hurt?['heal']:[]),'train','charm','scroll','heal','spell'];
 const list=preferred.map(kind=>options.filter(choice=>choice.kind===kind)).find(l=>l.length);
 const pick=list[run.floor===2?(seat+variant)%list.length:0];
 const drop=pick.kind==='recruit'&&run.party.length===3?T.towerReplaceableActors(run).sort((a,b)=>a.hp-b.hp)[0]?.id:undefined;
 const recipient=['charm','scroll'].includes(pick.kind)?run.party[0].id:undefined;
 return T.claimTowerReward(run,pick.id,drop,recipient);
}
function choose(run,seat,variant){
 const kinds=variant%3===2?['elite','recruit','combat','camp','event']:['recruit','camp','combat','elite','event'];
 const rooms=T.towerRoomChoices(run).sort((a,b)=>kinds.indexOf(a.kind)-kinds.indexOf(b.kind));
 return rooms[policy==='split'&&run.floor>1&&run.floor!==3?seat%Math.min(rooms.length,2):0];
}
function fight(entries){
 const shared=entries.length>1;
 let b=shared?S.createSharedTowerBattle(entries):T.createTowerSession(entries[0].run).battle;
 const initial=b.units.filter(u=>!u.owner).reduce((sum,u)=>sum+u.hp,0);
 const m={seats:entries.length,foes:b.units.filter(u=>u.owner).length,turns:0,loss:0,combos:0,fields:[],ko:0,acts:0};
 const fields=new Set();
 while(b.winner===null){
  assert.ok(++m.turns<=16);
  const plan=A.chooseAIPlan(b,0);
  const foe=shared?towerOpposition(b):A.chooseAIPlan(b,1);
  if(shared){
   const parts=entries.map(({seat})=>S.validateSharedTowerPlan(b,seat,{orders:plan.orders.filter(o=>b.tower.controllers[o.unitId]===seat)}));
   plan.orders=parts.flatMap(p=>p.orders);
  }
  m.acts+=plan.orders.filter(o=>o.cast||o.strike).length;
  b=A.resolveRound(b,[plan,foe]);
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
 const seats=Array.from({length:n},(_,seat)=>({seat,run:T.createTowerRun(seed,T.towerHeroStart(heroes[(seat+variant)%heroes.length]),n)}));
 const log=[];
 for(let floor=1;floor<=T.TOWER_FLOORS;floor++){
  const groups=new Map();
  for(const entry of seats){
   if(entry.run.phase==='lost')continue;
   assert.equal(entry.run.floor,floor);
   const room=choose(entry.run,entry.seat,variant);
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
 emit({n,seed,policy,won,lead:seats[0].run.party[0].championId,ms:Date.now()-t,log});
}
for(const [i,seed] of seeds.entries())for(const n of sizes)climb(seed,n,i);
