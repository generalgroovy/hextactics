// node --experimental-strip-types scripts/tower-matched.mjs controlled FIRE,MOSS 1,2
// A matched block changes the founder in seat zero only. The controlled
// schedule is a test fixture, never an input accepted by the room service.
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import * as S from '../lib/tower-shared-battle-v23.ts';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {crowded} from '../lib/tower-company.ts';
import {towerOpposition} from '../lib/tower-squad-plan.ts';

const [design='controlled',seedList='FIRE,MOSS',sizes='1,2',which='*',shard='0/1']=process.argv.slice(2);
const [part,total]=shard.split('/').map(Number);
const ids=PLAYABLE_CHAMPIONS.map(c=>c.id);
assert.equal(new Set(ids).size,33);
const founders=which==='*'?ids:which.split(',');
const friends=['steezo','s_wayne','treevor_mason','red_baron','oll_i','wa_bidi','ha_rekt'];
const lanes='000001220';
// A second, fully staffed solo panel checks whether results depend on
// the controller companion. Keep this lineup identical across founders too.
const schedule=design==='support'
 ?['heal:3','creature-earth-cairnback','creature-light-wick','river-stone','frostbite','heal:4','clear-lens','heal:4']
 :['heal:3','creature-air-vaneheron','heal:4','river-stone','frostbite','creature-fire-ashwing','clear-lens','heal:4'];
assert.ok(['controlled','support','draft'].includes(design)&&Number.isInteger(part)&&Number.isInteger(total)&&part>=0&&part<total);
function fixedReward(run){
 const floor=run.floor,grant=schedule[floor-1],copy=structuredClone(run);
 if(grant.startsWith('heal:')){
  for(const a of copy.party)a.hp=Math.min(a.maxHp??8,a.hp+Number(grant.at(-1)));
 }else if(grant.startsWith('creature-')){
  const ally=T.towerCreature(grant,'recruit-'+floor+'-creature');
  copy.party.push(ally);
  copy.learnedSpells=[...new Set([...copy.learnedSpells,...ally.loadout])].sort();
 }else if(floor===5)copy.party[0].scrollSpellId=grant;
 else copy.party[floor===4?0:1].charmId=grant;
 copy.history.push(copy.currentRoom);
 return T.validateTowerRun({...copy,phase:'route',floor:floor+1,currentRoom:null});
}
function advance(run,record){
 if(design!=='draft'){
  record.push(schedule[run.floor-1]);
  return fixedReward(run);
 }
 const choices=T.towerRewardChoices(run);
 const preference=['recruit','heal','train','charm','scroll','spell'];
 const pick=preference.flatMap(kind=>choices.filter(c=>c.kind===kind))[0];
 assert.ok(pick);
 const drop=pick.kind==='recruit'&&run.party.length===3?T.towerReplaceableActors(run)[0]?.id:undefined;
 const user=['charm','scroll'].includes(pick.kind)?run.party[0].id:undefined;
 record.push(pick.actor?.creatureId??pick.actor?.championId??pick.id);
 return T.claimTowerReward(run,pick.id,drop,user);
}
function fight(entries){
 const shared=entries.length>1;
 let game=shared?S.createSharedTowerBattle(entries):T.createTowerSession(entries[0].run).battle;
 const me=shared?'seat-0:hero':'hero';
 const lead=()=>game.units.find(a=>a.id===me);
 const m={rounds:0,turns:0,guard:0,cast:0,strike:0,spent:0,hit:0,heal:0,clash:0,bend:0,effects:0,crowd:0,ko:0,
   start:lead().hp,foes:game.units.filter(a=>a.owner).map(a=>a.creatureId??a.championId)};
 while(game.winner===null){
  assert.ok(++m.rounds<=24);
  const plan=A.chooseAIPlan(game,0,'field');
  if(shared)plan.orders=entries.flatMap(({seat})=>S.validateSharedTowerPlan(game,seat,
   {orders:plan.orders.filter(o=>game.tower.controllers[o.unitId]===seat)}).orders);
  const rival=shared?towerOpposition(game):A.chooseAIPlan(game,1);
  const action=plan.orders.find(o=>o.unitId===me);
  if(lead().hp>0){
   m.turns++;m.guard+=Number(!!action?.guard);m.strike+=Number(!!action?.strike);
   m.cast+=Number(!!action?.cast);m.bend+=Number(!!action?.via);m.spent+=A.orderAP(game,lead(),action);
  }
  const before=game;
  game=A.resolveRound(game,[plan,rival]);
  if(game.lastResolution.some(e=>e.kind==='cast'&&e.unitId===me)){
   const release=before.units.map(u=>({...u,...game.lastResolution.find(e=>e.kind==='move'&&e.unitId===u.id)?.to}));
   m.crowd+=Number(crowded(release.find(a=>a.id===me),release));
  }
  for(const e of game.lastResolution){
   if(e.kind==='clash'&&e.participants.includes(me))m.clash++;
   if(e.breakdown?.effectsOnly?.includes(me))m.effects++;
   if(e.kind==='heal'||e.kind==='damage'&&game.units.find(a=>a.id===e.unitId)?.owner)
    for(const s of e.breakdown?.sources??[])if(s.unitId===me)m[e.kind==='heal'?'heal':'hit']+=s.amount;
  }
 }
 for(const e of entries)e.run=shared?S.finishSharedTowerBattle(e.run,game,e.seat):T.finishTowerBattle(e.run,game);
 return {...m,ko:Number(!lead().hp),end:lead().hp,clear:game.winner===0};
}
function climb(seed,n,id){
 const started=Date.now();
 const seats=[id,...friends.slice(0,n-1)].map((hero,seat)=>({seat,run:T.createTowerRun(seed,T.towerHeroStart(hero),n),choices:[]}));
 assert.equal(seats.length,n);
 const rooms=[];
 for(let floor=1;floor<=9;floor++){
  const key='floor-'+floor+'-'+lanes[floor-1];
  for(const e of seats)e.run=T.chooseTowerRoom(e.run,key);
  const room=seats[0].run.currentRoom;
  const m=room.enemies.length?fight(seats):{clear:true};
  rooms.push({floor,id:key,map:room.mapId,...m});
  if(!m.clear)break;
  if(floor<9)for(const e of seats)e.run=advance(e.run,e.choices);
  if(n>1&&floor<9)for(const e of seats)e.run=T.shareTowerSpells(e.run,seats.flatMap(s=>s.run.learnedSpells));
 }
 const clear=seats.every(e=>e.run.phase==='won');
 for(const e of seats){
  assert.equal(e.run.phase,clear?'won':'lost');
  assert.equal(e.run.history.length,clear?9:rooms.length-1);
  if(design!=='draft')assert.deepEqual(e.choices,schedule.slice(0,Math.min(e.run.history.length,8)));
 }
 console.log(JSON.stringify({design,seed,id,n,clear,floor:rooms.length,ms:Date.now()-started,
  helpers:friends.slice(0,n-1),rewards:seats.map(e=>e.choices),rooms}));
}
for(const seed of seedList.split(','))for(const n of sizes.split(',').map(Number))
 for(const [i,id] of founders.entries())if(i%total===part)climb(seed,n,id);
