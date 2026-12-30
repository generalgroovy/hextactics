// Local Worker port or public URL. Create independent temporary seats.
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {setDefaultResultOrder} from 'node:dns';
import {towerHeroStart,towerRewardChoices,towerRoomChoices,towerReplaceableActors} from '../lib/tower-v23.ts';
import {chooseAIPlan,battleSpell,bendPoints,bendSource,bendTargets,availableUnitSpellIds} from '../lib/tactics-v22.ts';
import {openCastingLane} from '../lib/tower-alternative.ts';
import {crowdRecoil} from '../lib/tower-company.ts';
import {projectPlan,focusPlan} from '../lib/plan-trace.ts';
import {towerOpeningIntent} from '../lib/tactics-v22.ts';
import {traceTurn} from '../lib/turn-trace.ts';
import {publicGuard} from '../lib/tower-encounters.ts';
import {openingPairs} from '../lib/tower-pairing.ts';
import {comboOffer} from '../lib/tower-intent.ts';
setDefaultResultOrder('ipv4first');
const dest=process.argv[2]||'8795';
const origin=new URL(/^\d+$/.test(dest)?'http://127.0.0.1:'+dest:dest).origin,base=origin+'/api/tower-v23';
const size=Number(process.argv[3]||2);
assert.ok(Number.isInteger(size)&&size>=2&&size<=8);
const split=process.argv[4]==='split';
const full=process.argv[4]==='full'||split;
// Full climbs can exercise a new founder without changing any other seats
// or the Water Jet + Ember fixture used for the combo and scout checks.
const founders=['oh_tipi','steezo','s_wayne','treevor_mason','red_baron','oll_i','wa_bidi','ha_rekt'];
if(full&&process.env.HEX_FOUNDER)founders[0]=process.env.HEX_FOUNDER;
const slots=Array.from({length:size},(_,i)=>i);
async function run(){
 const tokens=slots.map(()=>randomBytes(32).toString('hex'));
 let code;
 const rooms=[];
 async function http(seat,{entry=false,watch,body,status=entry?201:200,stamp}={}){
  const url=entry?base:base+'/'+code+(watch===undefined?'':'?watch='+watch);
  const response=await fetch(url,{headers:{
    Origin:origin,'X-Confluence-Protocol':'23',
    ...(!entry?{Authorization:'Bearer '+tokens[seat]}:{}),
    ...(body?{'Content-Type':'application/json'}:{}),
    ...(stamp?{'X-Tower-View':stamp}:{})
   },method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(60000)});
  const text=await response.text();
  if(!response.headers.get('cache-control')?.includes('no-store')){
   const detail=response.ok?'':text.slice(0,250).replace(/[a-f0-9]{32,}/gi,'[redacted]');
   throw Error('Missing no-store on '+(body?.action??'read')+' for seat '+seat+' · HTTP '+response.status+' '+detail);
  }
  if(status===304){assert.equal(response.status,status);assert.equal(text,'');return;}
  const result=JSON.parse(text);
  assert.equal(response.status,status,'Seat '+seat+' '+(body?.action??'read')+' '+(result.code??'')+' '+(result.error??''));
  if(!response.ok)return result.code;
  assert.equal(result.room.yourSeat,seat);
  assert.ok(!text.includes('enemyPlan')&&!tokens.some(token=>JSON.stringify(result.room).includes(token)));
  rooms[seat]=result.room;
  return result.room;
 }
 async function act(seat,action,fields={},status){
  const {stepId,runId}=rooms[seat];
  return http(seat,{body:{action,stepId,runId,requestId:crypto.randomUUID(),...fields},status});
 }
 const everyone=fn=>Promise.all(slots.map(seat=>fn(seat)));
 async function checkRelay(){
  const b=rooms[0].session.battle;
  assert.equal(rooms[0].session.run.drafts,1);
  const seat=u=>b.tower.controllers[u.id];
  const party=b.units.filter(u=>!u.owner&&u.hp>0);
  for(const a of party)for(const spellId of availableUnitSpellIds(b,a.id)){
   const spell=battleSpell(b,a.id,spellId);
   for(const via of bendPoints(b,a.id,undefined,spellId)){
    const buddy=party.find(u=>seat(u)!==seat(a)&&via.q===u.q&&via.r===u.r);
    if(!buddy)continue;
    const guard={unitId:buddy.id,guard:true};
    const source=bendSource(b,a.id,via,[guard]);
    if(!source.carried||spell.element===source.carried)continue;
    const cast=bendTargets(b,a.id,undefined,spellId,via)[0];
    const shot={unitId:a.id,spellId,via,cast};
    const send=(s,...orders)=>act(s,'draft',{plan:{orders}});
    const read=async(active)=>{
     await everyone(http);
     for(const r of rooms){
      const state=r.session.battle;
      const orders=[...r.session.plan.orders,...r.sharedBattle.teammatePlan.orders];
      assert.deepEqual(orders.find(o=>o.unitId===a.id)?.via,via);
      const view=projectPlan(state,{orders,owned:[a.id]});
      const event=view.after.lastResolution.find(e=>e.kind==='cast'&&e.unitId===a.id);
      assert.ok(event?.via);
      assert.equal(event.relayId,active?buddy.id:undefined);
      if(active)assert.equal(event.carried,source.carried);
      assert.deepEqual(state.units.map(u=>u.stamina),b.units.map(u=>u.stamina));
     }
    };
    await send(seat(buddy),guard);await http(seat(a));
    await send(seat(a),shot);await read(true);
    await send(seat(buddy));await read(false);
    await send(seat(buddy),guard);await read(true);
    await send(seat(a));await http(seat(buddy));
    await send(seat(buddy));await everyone(http);
    console.log(size+' seats saw Bend and Guard, withdrawal and return. No AP spent.');
    return;
   }
  }
  assert.fail('No two-seat relay available in this fixture.');
 }
 for(const seat of slots){
  const room=await http(seat,{entry:true,body:{
   ...(seat?{action:'join',code}:{action:'create',capacity:slots.length,seed:full?'FIRE':'TOWER8'}),
   name:'Explorer '+(seat+1),starter:towerHeroStart(founders[seat]),clientToken:tokens[seat]}});
  code=room.code;
 }
 await everyone(http);
 if(process.argv[4]==='combo'){
  const preview=room=>openingPairs(room.players.filter(Boolean),0).find(p=>p.seat===1)?.pair?.field;
  assert.ok(rooms.every(r=>preview(r)==='Steam'));
  await act(0,'ready',{ready:true});
  await http(1);
  await act(1,'lobby',{name:'Explorer 2',starter:towerHeroStart('treevor_mason')});
  await everyone(http);
  assert.ok(rooms.every(r=>preview(r)==='Quagmire'&&r.players.filter(Boolean).every(p=>!p.ready)));
  await act(1,'lobby',{name:'Explorer 2',starter:towerHeroStart('steezo')});
  await everyone(http);
  assert.ok(rooms.every(r=>preview(r)==='Steam'));
  console.log(size+' seats saw Steam, Quagmire and Steam again, including the readiness reset.');
 }
 await everyone(s=>act(s,'ready',{ready:true}));
 await http(0);
 await act(0,'start');
 await everyone(http);
 for(const room of rooms){
  assert.equal(room.session.run.party.length,1);
  assert.equal(room.session.run.party[0].championId,founders[room.yourSeat]);
  assert.equal(room.sharedBattle.controlledActorIds.length,1);
  assert.equal(room.session.battle.tower.training,1);
  assert.equal(room.session.battle.units.length,slots.length+1);
  assert.equal(room.session.battle.units.filter(u=>u.owner===1).length,1);
  assert.equal(room.session.run.fixedRooms,1);
  assert.equal(room.session.run.formation,1);
  assert.equal(room.session.run.encounters,1);
  assert.equal(room.session.battle.tower.formation,1);
  assert.ok(room.session.battle.units.every(u=>!u.creatureId&&!u.charmId&&!u.scrollSpellId));
 }
 const enemyId=rooms[0].session.battle.units.find(u=>u.owner===1).id;
 if(full){
  // Separate credentials, per-seat orders and acknowledgements. Compare actual
  // responses, not the client-side simulator, at each floor transition.
  let exchanges=0,limited=0,costly=0,sidesteps=0;
  for(let floor=1;floor<=9;floor++){
   if(floor>1){
    const choices=towerRoomChoices(rooms[0].session.run),rank=['recruit','camp','combat','elite','event'];
    const common=choices.filter(c=>rooms.every(r=>towerRoomChoices(r.session.run).some(x=>x.id===c.id)));
    const choiceId=common.sort((a,b)=>rank.indexOf(a.kind)-rank.indexOf(b.kind))[0].id;
    if(split&&floor===4){
     assert.ok(rooms.every(r=>r.gathering.doubleScout&&r.gathering.regroupSeats.includes(1-r.yourSeat%2)&&!r.scoutReports.length));
     await act(0,'scout',{actorId:'hero',choiceId,seen:0});
     assert.equal(await act(1,'scout',{actorId:'hero',choiceId,seen:0},409),'SCOUT_UPDATED');
     await everyone(http);
     assert.ok(rooms.every(r=>r.scoutReports.length===2&&r.scoutFeed.length===2&&r.scoutFeed.every(note=>note.seat===0)));
     assert.ok(rooms[1].session.run.scouting===undefined);
     assert.equal(rooms[0].session.run.scouting.usedActorIds.length,1);
     console.log('Split clears unlocked two clues for one scout. Duplicate claim rejected.');
    }
    if(floor===5)assert.ok(rooms.every(r=>!r.gathering.regroupSeats&&!r.gathering.doubleScout));
    const separate=split&&(floor===3||floor===2&&size>=4);
    if(separate){
     await everyone(s=>act(s,'choose',{choiceId:towerRoomChoices(rooms[s].session.run).find(c=>c.id.endsWith('-'+(s%2)))?.id??'floor-'+floor+'-1'}));
    }else await everyone(s=>act(s,'choose',{choiceId}));
    await everyone(http);
   }
   assert.ok(rooms.every(r=>r.sharedFloor===floor&&r.session.run.floor===floor));
   let turns=0;
   if(split&&floor===2&&size>=4){
    const teams=[slots.filter(s=>s%2===0),slots.filter(s=>s%2===1)];
    for(const [index,team] of teams.entries()){
     let count=0;const seat=team[0];
     assert.deepEqual(rooms[seat].sharedBattle.seats,team);
     while(rooms[seat].session.battle.winner===null){
      assert.ok(++count<17);
      const b=rooms[seat].session.battle,plan=chooseAIPlan(b,0);
      await Promise.all(team.filter(s=>b.units.some(u=>u.owner===0&&u.hp&&b.tower.controllers[u.id]===s))
       .map(s=>act(s,'resolve',{plan:{orders:plan.orders.filter(o=>b.tower.controllers[o.unitId]===s)}})));
      await Promise.all(team.map(s=>http(s)));
     }
     turns+=count;assert.equal(rooms[seat].session.battle.winner,0);
     await Promise.all(team.map(s=>act(s,'finish')));
     if(!index){
      await http(0,{watch:1});
      assert.equal(rooms[0].watch.session.battle.round,1);
      assert.equal(rooms[0].sharedFloor,2);
      assert.deepEqual(rooms[0].battleScouts,[]);
     }
    }
    console.log('Independent fights, spectating and floor lock passed.');
   }else if(rooms[0].session.battle){
    if(floor===4&&process.env.HEX_BEND==='1')await checkRelay();
    if(split&&floor===4){
     const read=rooms[0].battleScouts[0];
     assert.ok(publicGuard(rooms[0].session.battle));
     assert.notEqual(read.order.unitId,publicGuard(rooms[0].session.battle).unitId);
     assert.ok(read.regroup&&read.seat===-1&&!read.mode);
     assert.ok(rooms.every(r=>r.battleScouts.length===1&&r.battleScouts[0].regroup&&r.session.battle.units.every(u=>!u.scouted)));
     const actorId=rooms[0].sharedBattle.controlledActorIds[0],stored=rooms[0].session.battle.units[0].stamina;
     assert.equal(await act(0,'recon',{actorId,enemyId:read.order.unitId,mode:'full'},409),'SCOUT_SHARED');
     await http(0);
     assert.equal(rooms[0].session.battle.units[0].stamina,stored);
     console.log('Reunited on floor 4. One full enemy plan revealed for free.');
    }else assert.ok(rooms.every(r=>!r.battleScouts.length),'free report repeated');
    if(floor>2&&floor<=5&&(!split||floor!==4)){
     const b=rooms[0].session.battle;
     const anchor=publicGuard(b);
     const enemyId=b.units.find(u=>u.owner===1&&u.hp>0&&u.id!==anchor?.unitId).id;
     const actor=s=>b.units.find(u=>u.owner===0&&u.hp>0&&b.tower.controllers[u.id]===s);
     const mode=floor===5?'full':'move';
     if(floor===4){
      assert.ok(anchor);
      assert.equal(await act(0,'recon',{actorId:actor(0).id,enemyId:anchor.unitId,mode},409),'SCOUT_SHARED');
      await http(0);
     }
     await act(0,'recon',{actorId:actor(0).id,enemyId,mode});
     await everyone(http);
     assert.ok(rooms.every(r=>r.session.battle.units.find(u=>u.id===actor(0).id).stamina===actor(0).stamina-(mode==='full'?2:1)));
     if(mode==='move'){
      assert.ok(rooms.every(r=>r.battleScouts[0].mode==='move'&&!r.battleScouts[0].order.cast&&!r.battleScouts[0].order.spellId));
      await act(1,'recon',{actorId:actor(1).id,enemyId,mode:'assist'});await everyone(http);
      assert.ok(rooms.every(r=>r.battleScouts[0].assistSeat===1&&!r.battleScouts[0].mode));
     }
     console.log('Checked paid '+mode+' on floor '+floor);
    }
    while(rooms[0].session.battle.winner===null){
     assert.ok(++turns<=16);
     const b=rooms[0].session.battle,plan=chooseAIPlan(b,0);
     if(process.env.HEX_SPREAD==='1'&&!b.tower.training){
      // Try the same one-click sidestep a human sees. Each participant
      // changes only their own order, with no access to the enemy plan.
      let base=projectPlan(b,{orders:plan.orders,owned:[]});
      for(const order of plan.orders){
       if(!order.cast||!base.pressed.has(order.unitId))continue;
       const fix=openCastingLane(b,{orders:plan.orders,owned:[order.unitId]},base,order.unitId);
       if(!fix)continue;
       order.move=fix.move;sidesteps++;
       base=projectPlan(b,{orders:plan.orders,owned:[]});
      }
     }
     const alive=slots.filter(s=>b.units.some(u=>!u.owner&&u.hp&&b.tower.controllers[u.id]===s));
     await Promise.all(alive.map(s=>act(s,'resolve',{plan:{orders:plan.orders.filter(o=>b.tower.controllers[o.unitId]===s)}})));
     await everyone(http);
     assert.ok(rooms.every(r=>r.battleScouts.length===0));
     limited+=rooms[0].session.battle.lastResolution.filter(e=>e.breakdown?.effectsOnly?.length).length;
     for(const view of rooms){
      assert.equal(view.session.battle.round,rooms[0].session.battle.round);
      assert.deepEqual(view.session.battle.lastResolution,rooms[0].session.battle.lastResolution);
      const review=traceTurn(b,view.session.battle,view.sharedBattle.controlledActorIds);
      for(const actor of review.actors){
       assert.equal(actor.after,view.session.battle.units.find(u=>u.id===actor.id).hp);
       if(actor.crowded){
        assert.ok(actor.amounts.some(x=>x.name.startsWith('Crowded')&&x.amount>=crowdRecoil),'Missing crowd cost');
        if(view.yourSeat===0)costly++;
       }
       assert.equal(actor.side==='mine',view.sharedBattle.controlledActorIds.includes(actor.id));
      }
     }
    }
    assert.equal(rooms[0].session.battle.winner,0,'Lost on floor '+floor);
    await everyone(s=>act(s,'finish'));
   }
   exchanges+=turns;
   if(floor<9){
    await everyone(s=>{
     const r=rooms[s].session.run,choices=towerRewardChoices(r).filter(c=>c.kind!=='recruit'||floor!==3);
     const hurt=r.party.some(u=>u.hp<=(u.maxHp??8)-3);
     const list=['recruit',...(hurt?['heal']:[]),'train','charm','scroll','heal','spell'].map(k=>choices.filter(c=>c.kind===k)).find(q=>q.length);
     const pick=list[floor===2?s%list.length:0];
     const replaceActorId=pick.kind==='recruit'&&r.party.length===3?towerReplaceableActors(r).sort((a,b)=>a.hp-b.hp)[0]?.id:undefined;
     const recipientActorId=['charm','scroll'].includes(pick.kind)?r.party[0].id:undefined;
     return act(s,'reward',{choiceId:pick.id,replaceActorId,recipientActorId});
    });
   }
   await everyone(http);
   assert.ok(rooms.every(r=>floor<9?r.sharedFloor===floor+1:r.session.run.phase==='won'&&r.session.run.history.length===9));
   assert.equal(rooms[0].session.run.party[0].championId,founders[0]);
   console.log('Floor '+floor+' cleared by all '+size+' seats in '+turns+' exchanges with '+founders[0]+' leading.');
  }
  console.log('Crowded casts '+costly+'; open lane corrections '+sidesteps+'.');
  console.log('Two-hit limit applied on '+limited+' targets.');
  console.log('Nine floors, '+size+' players, '+exchanges+' synchronized exchanges.');
  return;
 }
 if(process.argv[4]==='combo'){
  // Two independent drafts. Neither the engine nor the service may need a
  // separate vote from the other six players to resolve the mixed volley.
  const baseline=rooms[0].session.battle;
  const fire={unitId:'seat-1:hero',move:{q:-2,r:1},spellId:'ember',cast:{q:3,r:0}};
  const step={unitId:'seat-0:hero',move:{q:-2,r:0}};
  await act(1,'draft',{plan:{orders:[fire]}});
  const read=async()=>{
   await http(0);
   const ally=rooms[0].sharedBattle.teammatePlan.orders;
   return comboOffer(rooms[0].session.battle,{orders:[step,...ally]},step.unitId,[]);
  };
  assert.equal((await read())?.effect.combo,'together');
  await act(1,'draft',{plan:{orders:[{unitId:fire.unitId,guard:true}]}});
  assert.equal(await read(),undefined);
  await act(1,'resolve',{plan:{orders:[fire]}});
  const offer=await read();
  assert.equal(offer?.effect.name,'Steam');
  assert.equal(rooms[0].session.battle.units[1].stamina,baseline.units[1].stamina);
  const water={...step,cast:offer.at,spellId:offer.spellId};
  const inspect=view=>{
   const g=view.session.battle,shared=view.sharedBattle;
   return projectPlan(g,{orders:[...view.session.plan.orders,...shared.teammatePlan.orders],
    ready:shared.readySeats,revealed:towerOpeningIntent(g).orders,owned:shared.controlledActorIds});
  };
  await act(0,'draft',{plan:{orders:[water]}});
  await everyone(http);
  for(const view of rooms){
   const v=inspect(view),p=focusPlan(v,step.unitId);
   assert.equal(p.contact?.id,'steam');assert.ok(p.combo);
   assert.equal(v.cards.find(c=>c.actor.id===fire.unitId).ready,true);
   assert.equal(v.cards.find(c=>c.actor.id===step.unitId).ready,false);
   assert.equal(v.life[enemyId].after,0);
   assert.equal(v.cards.filter(c=>c.actor.side==='mine').length,1);
   assert.equal(v.cards.filter(c=>c.action==='Planning').length,size-2);
  }
  await act(1,'unlock');
  await act(1,'draft',{plan:{orders:[{unitId:fire.unitId,guard:true}]}});
  await everyone(http);
  for(const view of rooms){
   const v=inspect(view);
   assert.ok(!v.trace.contacts.some(c=>c.id==='steam'));
   assert.ok(!v.cards.some(c=>c.ready));assert.equal(v.life[enemyId].after,1);
   assert.equal(v.cards.find(c=>c.actor.id===fire.unitId).action,'Guard');
  }
  await act(1,'resolve',{plan:{orders:[fire]}});
  if(slots.length>2)await Promise.all(slots.slice(2).map(s=>act(s,'resolve',{plan:{orders:[]}})));
  await http(0);
  const ahead=inspect(rooms[0]);
  assert.ok(ahead.cards.slice(1).every(c=>c.ready));
  assert.equal(ahead.cards.filter(c=>c.action==='Guard').length,size-2);
  console.log(size+' independent seats agreed before release, through unlock, Guard, redirected damage and restored Steam.');
  await act(0,'resolve',{plan:{orders:[{...step,cast:offer.at,spellId:offer.spellId}]}});
  await everyone(http);
  for(const room of rooms){
   const b=room.session.battle;
   const hit=b.lastResolution.find(e=>e.kind==='damage'&&e.unitId===enemyId);
   assert.equal(b.winner,0);
   assert.equal(ahead.life[enemyId].after,b.units.find(a=>a.id===enemyId).hp);
   assert.deepEqual(ahead.trace.contacts.map(c=>[c.id,c.cells.length]),traceTurn(baseline,b,[step.unitId]).contacts.map(c=>[c.id,c.cells.length]));
   assert.equal(hit.amount,4);
   const trace=traceTurn(baseline,b,room.sharedBattle.controlledActorIds);
   const mix=trace.contacts.find(c=>c.id==='steam'&&c.kind==='overlap');
   assert.ok(mix);
   assert.deepEqual([...mix.people].sort(),[step.unitId,fire.unitId]);
   const actors=trace.actors.filter(a=>mix.people.includes(a.id));
   assert.deepEqual(actors.map(a=>a.action).sort(),['Ember','Water Jet']);
   assert.equal(trace.actors.filter(a=>a.side==='mine').length,1);
   assert.equal(trace.actors.filter(a=>a.side==='ally').length,slots.length-1);
   assert.equal(trace.actors.find(a=>a.id===enemyId).after,0);
   assert.equal(hit.breakdown.sources.filter(s=>s.kind==='combo'&&s.amount===1).length,1);
   assert.equal(b.cells.find(c=>c.q===3&&c.r===0).terrain,'steam');
   assert.ok(!b.lastResolution.some(e=>e.cause==='link'));
   assert.deepEqual(b.lastResolution,rooms[0].session.battle.lastResolution);
  }
  console.log(slots.length+' seats matched Steam, both casters, Water Jet and Ember, and the knockout. Guard withdrew the offer. Restoring Ember gave exactly one bonus without a Link vote.');
  return;
 }
 const apAt=(r,s)=>r.session.battle.units.find(u=>u.id==='seat-'+s+':hero').stamina;
 const before=apAt(rooms[0],0),other=apAt(rooms[0],1),step=rooms[0].stepId;
 assert.ok(before>1);
 const drafted={orders:[{unitId:'seat-0:hero',guard:true}]};
 assert.equal(await act(1,'recon',{actorId:'seat-1:hero',enemyId,mode:'assist'},409),'SCOUT_SHARED');
 await act(0,'recon',{actorId:'seat-0:hero',enemyId,plan:drafted,mode:'spell'});
 assert.deepEqual(rooms[0].session.plan.orders,drafted.orders);
 assert.equal(rooms[0].stepId,step);
 await everyone(http);
 for(const room of rooms){
  assert.equal(room.battleScouts.length,1);
  assert.equal(room.battleScouts[0].order.unitId,enemyId);
  assert.deepEqual(room.battleScouts,[{seat:0,order:{unitId:enemyId},mode:'spell',action:'Guard'}]);
  assert.equal(apAt(room,0),before-1);
  assert.equal(apAt(room,1),other);
 }
 assert.equal(await act(1,'recon',{actorId:'seat-1:hero',enemyId},409),'SCOUT_SHARED');
 await act(1,'recon',{actorId:'seat-1:hero',enemyId,mode:'assist'});
 await everyone(http);
 for(const room of rooms){
  assert.ok(room.battleScouts[0].order.guard);
  assert.equal(room.battleScouts[0].assistSeat,1);
  assert.equal(apAt(room,0),before-1);assert.equal(apAt(room,1),other-1);
 }
 console.log('Partial clue → full plan shared to '+slots.length+' players for 1 AP per contributor.');
 if(slots.length===8){
  await everyone(s=>act(s,'resolve',{plan:{orders:[{unitId:'seat-'+s+':hero',guard:true}]}}));
  await everyone(http);
  assert.ok(rooms.every(r=>r.session.battle.round===2&&!r.battleScouts.length));
  const fresh=apAt(rooms[0],0);
  await act(0,'recon',{actorId:'seat-0:hero',enemyId,mode:'aim'});
  await everyone(http);
  for(const room of rooms){
   const report=room.battleScouts[0];
   assert.ok(report.target);assert.equal(report.mode,'aim');
   assert.deepEqual(Object.keys(report).sort(),['mode','order','seat','target']);
   assert.deepEqual(report.order,{unitId:enemyId});
   assert.equal(apAt(room,0),fresh-1);
  }
  await act(7,'recon',{actorId:'seat-7:hero',enemyId,mode:'assist'});
  await everyone(http);
  assert.ok(rooms.every(r=>r.battleScouts[0].assistSeat===7&&r.battleScouts[0].order.spellId));
  console.log('Eight players started together with one hero each and no items. All eight reached round 2.');
  return;
 }
 for(let floor=1;floor<=2;floor++){
  for(let turn=0;turn<16&&rooms[0].session.battle.winner===null;turn++){
   const battle=rooms[0].session.battle;
   const plan=chooseAIPlan(battle,0);
   const plans=slots.map(s=>({orders:plan.orders.filter(o=>battle.tower.controllers[o.unitId]===s)}));
   await everyone(s=>act(s,'resolve',{plan:plans[s]}));
   await everyone(http);
   assert.equal(rooms[0].version,rooms[1].version,'Both reads must see the latest shared turn');
   assert.equal(rooms[0].session.battle.round,rooms[1].session.battle.round);
   assert.equal(rooms[0].session.battle.winner,rooms[1].session.battle.winner);
  }
  assert.equal(rooms[0].session.battle.winner,0);
  await everyone(s=>act(s,'finish'));
  const rewards=rooms.map(room=>towerRewardChoices(room.session.run));
  await act(0,'reward',{choiceId:rewards[0][0].id});
  assert.equal(rooms[0].sharedFloor,floor);
  await act(1,'reward',{choiceId:rewards[1][floor-1].id});
  await everyone(http);
  assert.ok(rooms.every(r=>r.sharedFloor===floor+1));
  if(floor===1){
   const choiceId=towerRoomChoices(rooms[0].session.run)[0].id;
   await act(0,'scout',{actorId:'hero',choiceId,seen:0});
   await http(1);
   // A scouted room now has a single verified enemy roster for every seat.
   assert.equal(rooms[1].scoutFeed.length,1);
   assert.equal(rooms[1].scoutFeed[0].seat,0);
   assert.equal(rooms[1].scoutFeed[0].report.roomId,choiceId);
   await everyone(s=>act(s,'choose',{choiceId}));
   await everyone(http);
   assert.ok(rooms.every(r=>r.session.battle.tower.training===2));
  }
 }
 assert.ok(rooms.every(r=>r.session.run.party.length===2));
 assert.ok(!rooms[0].session.run.party[1].creatureId&&rooms[1].session.run.party[1].creatureId);
 console.log('Two heroes started together, shared scouting and cleared two floors. The champion and pet choices both reached floor 3.');
}
await run();
