/**
 * Run against a local Wrangler preview with the D1 migrations applied.
 * node --experimental-strip-types tests/http-tower-eight.mjs 8792
 * Only disposable local seats are created. No seat secrets are logged.
 */
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {towerViewStamp} from '../lib/tower-view.ts';
const port=Number(process.argv[2]??8792);
assert.ok(Number.isInteger(port)&&port>0&&port<=65535);
const origin='http://127.0.0.1:'+port,base=origin+'/api/tower-v23';
const slots=Array.from({length:8},(_,i)=>i);
async function run(split){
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
  assert.match(response.headers.get('cache-control')??'',/no-store/);
  const text=await response.text();
  if(status===304){assert.equal(response.status,status);assert.equal(text,'');return;}
  const result=JSON.parse(text);
  assert.equal(response.status,status,'Seat '+seat+' '+(body?.action??'read')+' '+(result.code??''));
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
 for(const seat of slots){
  const room=await http(seat,{entry:true,body:{
   ...(seat?{action:'join',code}:{action:'create',capacity:8,seed:'TOWER8'}),
   name:'Explorer '+(seat+1),starter:'steam',clientToken:tokens[seat]}});
  code=room.code;
 }
 await everyone(http);
 await everyone(s=>act(s,'ready',{ready:true}));
 await http(0);
 await act(0,'start');
 await everyone(http);
 assert.ok(rooms.every(room=>room.scoutFeed.length===0&&room.scoutReports.length===0));
 const scout=(seat,seen,status)=>act(seat,'scout',{actorId:rooms[seat].session.run.party[0].id,choiceId:'floor-1-0',seen},status);
 const oldStamp=towerViewStamp(rooms[1]);
 await scout(0,0);
 await http(1,{stamp:oldStamp});
 await everyone(http);
 const notes=rooms[0].scoutFeed;
 assert.equal(notes.length,1);
 assert.equal(notes[0].name,rooms[0].players[0].name);
 assert.ok(notes[0].report.detail);
 for(const room of rooms.slice(1)){
  assert.deepEqual(room.scoutFeed,notes);
  assert.equal(room.session.run.scouting?.usedActorIds.length??0,0);
 }
 assert.equal(await scout(1,0,409),'SCOUT_UPDATED');
 await http(1);assert.equal(rooms[1].session.run.scouting?.usedActorIds.length??0,0);
 await scout(1,1);
 await everyone(http);
 assert.ok(rooms.every(room=>room.scoutFeed.length===2&&room.scoutFeed[0].report.id!==room.scoutFeed[1].report.id));
 await everyone(s=>act(s,'choose',{choiceId:'floor-1-'+(split&&s>=4?1:0)}));
 await everyone(http);
 assert.equal(rooms[0].sharedBattle.seats.length,split?4:8);
 const common=rooms[0];
 const stamp=towerViewStamp(common);
 await http(0,{stamp,status:304});
 const watched=await http(0,{stamp,watch:7});
 assert.equal(watched.watch.seat,7);
 const {players}=common;
 const offer={to:1,slot:'scroll',fromId:'hero',toId:'hero',give:players[0].party[0].scrollSpellId,take:players[1].party[0].scrollSpellId};
 if(split)assert.equal(await act(0,'offer',{...offer,to:7},409),'TRADE_CLOSED');
 const sent=await act(0,'offer',offer);
 const offerId=sent.exchange.offers[0].id;
 const accepted=await act(1,'accept',{offerId});
 assert.equal(accepted.session.run.party[0].scrollSpellId,offer.give);
 await everyone(http);
 const plans=slots.map(i=>({orders:[{unitId:'seat-'+i+':hero',guard:true}]}));
 if(!split){
  plans[0].orders=[{unitId:'seat-0:hero',spellId:'water_jet',cast:{q:1,r:-4}}];
  plans[1].orders=[{unitId:'seat-1:hero',spellId:'ember',cast:{q:1,r:-4}}];
 }
 await everyone(s=>act(s,'draft',{plan:plans[s]}));
 const live=await http(0,{watch:7});
 assert.equal(live.watch.session.plan.orders.length,split?4:8);
 assert.equal(live.sharedBattle.teammatePlan.orders.length,split?3:7);
 if(split){
  await Promise.all(slots.slice(0,4).map(s=>act(s,'resolve',{plan:plans[s]})));
  const checkpoint=await http(0,{watch:7});
  assert.equal(checkpoint.session.battle.round,2);
  assert.equal(checkpoint.watch.session.battle.round,1);
 }
 await Promise.all(slots.slice(split?4:0).map(s=>act(s,'resolve',{plan:plans[s]})));
 await everyone(http);
 for(const room of rooms){
  assert.equal(room.session.battle.round,2);
  const peer=rooms[room.sharedBattle.seats[0]];
  assert.deepEqual(room.session.battle,peer.session.battle);
 }
 console.log(split?'4 + 4 split':'8 shared','passed · same battle state per room · round two');
}
await run(false);
await run(true);
