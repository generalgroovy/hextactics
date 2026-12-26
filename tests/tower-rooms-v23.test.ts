import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {RoomError,type RoomDatabase} from '../lib/rooms.ts';
import {createTowerRoom,joinTowerRoom,getTowerRoom,actTowerRoom,TOWER_ROOM_TTL,type TowerRoomSnapshot} from '../lib/tower-rooms-v23.ts';
import {towerHeroStart,towerRoomChoices,towerRewardChoices,createTowerSession,restoreTowerSession} from '../lib/tower-v23.ts';
import {chooseAIPlan,resolveRound,type SimState} from '../lib/tactics-v22.ts';
import {checkTowerOrigin,watchedSeat,towerRequestBody} from '../lib/tower-http-v23.ts';
const NOW=1800000000000,keys=Array.from({length:7},(_,seat)=>(seat+1).toString().repeat(64));
function database(){const sql=new DatabaseSync(':memory:');for(const name of readdirSync(new URL('../drizzle/',import.meta.url)).filter(name=>name.endsWith('.sql')).sort())sql.exec(readFileSync(new URL(`../drizzle/${name}`,import.meta.url),'utf8'));const db={prepare(text:string){let values:(string|number|null)[]=[];const statement={bind(...args:(string|number|null)[]){values=args;return statement;},async first<T>(){return (sql.prepare(text).get(...values)??null) as T|null;},async run(){return sql.prepare(text).run(...values);}};return statement;}} as unknown as RoomDatabase;return {db,sql};}
test('two first-time players see the same win and can finish concurrently even with a lagging replica',async()=>{
 const {sql,db}=database();
 let sessions=0;
 const remote={
  prepare(text:string){
   if(/^SELECT/i.test(text))throw new Error('Unconstrained replica cannot guarantee a fresh room');
   return db.prepare(text);
  },
  withSession(mode:string){assert.equal(mode,'first-primary');sessions++;return db}
 };
 try{
  const {code}=await createTowerRoom(remote,{name:'Host',capacity:2,seed:'TOWER8',starter:towerHeroStart(),clientToken:keys[0]},NOW);
  await joinTowerRoom(remote,code,{name:'Friend',starter:towerHeroStart('steezo'),clientToken:keys[1]},NOW+1);
  const poll=()=>Promise.all([0,1].map(seat=>read(remote,code,seat)));
  const act=(room:TowerRoomSnapshot,action:string,fields={})=>actTowerRoom(remote,code,keys[room.yourSeat],request(room,action,fields),NOW+11);
  await Promise.all((await poll()).map(room=>act(room,'ready',{ready:true})));
  await act(await read(remote,code,0),'start');
  let rooms=await poll();
  for(let turn=0;turn<10&&rooms[0].session!.battle!.winner===null;turn++){
   const battle=rooms[0].session!.battle!,plan=chooseAIPlan(battle,0);
   await Promise.all(rooms.map(room=>act(room,'resolve',{plan:{orders:plan.orders.filter(order=>battle.tower.controllers![order.unitId]===room.yourSeat)}})));
   rooms=await poll();
   assert.equal(rooms[0].version,rooms[1].version);
  }
  assert.ok(rooms.every(room=>room.session!.battle!.winner===0));
  const before=sessions;
  await Promise.all(rooms.map(room=>act(room,'finish')));
  assert.ok(sessions>=before+2);
  assert.ok((await poll()).every(room=>room.session!.run.phase==='reward'));
 }finally{sql.close()}
});

const fault=(code:string)=>(error:unknown)=>error instanceof RoomError&&error.code===code;
const request=(room:TowerRoomSnapshot,action:string,fields:Record<string,unknown>={},requestId=crypto.randomUUID())=>({action,runId:room.runId,stepId:room.stepId,requestId,...fields});
const read=(db:RoomDatabase,code:string,seat:number,watch?:number)=>getTowerRoom(db,code,keys[seat],NOW+10,watch).then(result=>result.room);
async function lobby(db:RoomDatabase,count=6,capacity=count){const host=await createTowerRoom(db,{name:'Host',starter:'steam',seed:'SIX-TEST',capacity,clientToken:keys[0]},NOW);for(let seat=1;seat<count;seat++)await joinTowerRoom(db,host.code,{name:`Player ${seat}`,starter:['steam','stone','dusk'][seat%3],clientToken:keys[seat]},NOW+seat);return host.code;}
async function start(db:RoomDatabase,count=6){const code=await lobby(db,count);const saved=await db.prepare('SELECT data_json FROM tower_rooms_v23 WHERE code = ?').bind(code).first<{data_json:string}>();const legacy=JSON.parse(saved!.data_json);delete legacy.sharedRules;await db.prepare('UPDATE tower_rooms_v23 SET data_json = ? WHERE code = ?').bind(JSON.stringify(legacy),code).run();const rooms=await Promise.all(Array.from({length:count},(_,seat)=>read(db,code,seat)));await Promise.all(rooms.map((room,seat)=>actTowerRoom(db,code,keys[seat],request(room,'ready',{ready:true}),NOW+11)));const host=await read(db,code,0);await actTowerRoom(db,code,keys[0],request(host,'start'),NOW+12);return code;}
async function battles(db:RoomDatabase,count=6){const code=await start(db,count),rooms=await Promise.all(Array.from({length:count},(_,seat)=>read(db,code,seat)));await Promise.all(rooms.map((room,seat)=>actTowerRoom(db,code,keys[seat],request(room,'choose',{choiceId:towerRoomChoices(room.session!.run)[seat%3].id}),NOW+13)));return code;}
const privateData=(sql:DatabaseSync,code:string)=>JSON.parse(String(sql.prepare('SELECT data_json FROM tower_rooms_v23 WHERE code = ?').get(code)!.data_json));
const store=(sql:DatabaseSync,code:string,data:unknown)=>sql.prepare('UPDATE tower_rooms_v23 SET data_json = ?, version = version + 1 WHERE code = ?').run(JSON.stringify(data),code);
function kill(unit:SimState['units'][number]){unit.hp=0;unit.flux=0;unit.cooldowns={};unit.statuses={};delete unit.guard;}
function terminalFixtures(sql:DatabaseSync,code:string,losers:number[]=[]){const data=privateData(sql,code);for(const player of data.players.filter(Boolean)){const state=player.session.battle as SimState;if(losers.includes(player.seat)){state.units.filter(unit=>unit.owner===0).forEach(kill);kill(state.units.find(unit=>unit.owner===1)!);}else state.units.filter(unit=>unit.owner===1).forEach(kill);const terminal=resolveRound(state,[{orders:[]},{orders:[]}]);player.session=createTowerSession(player.session.run,terminal);player.enemyPlan=null;player.step++;}store(sql,code,data);}

test('six private seats survive concurrent joins; a seventh cannot join or read private records',async()=>{const {db,sql}=database();try{const host=await createTowerRoom(db,{name:'Host',starter:'steam',seed:'JOIN-SIX',capacity:6,clientToken:keys[0]},NOW);const outcomes=await Promise.allSettled(keys.slice(1).map((key,index)=>joinTowerRoom(db,host.code,{name:`Guest ${index}`,starter:'dusk',clientToken:key},NOW+1)));assert.equal(outcomes.filter(result=>result.status==='fulfilled').length,5);assert.ok(outcomes.some(result=>result.status==='rejected'&&fault('ROOM_FULL')(result.reason)));const room=await read(db,host.code,0),wire=JSON.stringify(room),stored=JSON.stringify(privateData(sql,host.code));assert.equal(room.players.filter(Boolean).length,6);for(const key of keys){assert.ok(!wire.includes(key));assert.ok(!stored.includes(key));}for(const field of ['tokenHash','enemyPlan','receipts'])assert.ok(!wire.includes(field));assert.equal(room.session,null);await assert.rejects(getTowerRoom(db,host.code,'f'.repeat(64),NOW+2),fault('UNAUTHORIZED'));const retry=await createTowerRoom(db,{name:'Host',starter:'steam',seed:'JOIN-SIX',capacity:6,clientToken:keys[0]},NOW+2);assert.equal(retry.code,host.code);}finally{sql.close();}});

test('host explicitly starts two to six ready players and freezes late joins',async()=>{const {db,sql}=database();try{const code=await lobby(db,2,6),host=await read(db,code,0),guest=await read(db,code,1);await assert.rejects(actTowerRoom(db,code,keys[1],request(guest,'start'),NOW+11),fault('HOST_ONLY'));await assert.rejects(actTowerRoom(db,code,keys[0],request(host,'start'),NOW+11),fault('NOT_READY'));await actTowerRoom(db,code,keys[0],request(host,'ready',{ready:true}),NOW+12);await actTowerRoom(db,code,keys[1],request(guest,'ready',{ready:true}),NOW+12);assert.equal((await read(db,code,0)).status,'waiting');await actTowerRoom(db,code,keys[0],request(host,'start'),NOW+13);assert.equal((await read(db,code,0)).status,'active');await assert.rejects(joinTowerRoom(db,code,{name:'Late',starter:'stone',clientToken:keys[2]},NOW+14),fault('CLIMB_STARTED'));const reconnect=await joinTowerRoom(db,code,{name:'Same guest',starter:'dusk',clientToken:keys[1]},NOW+14);assert.equal(reconnect.seat,1);}finally{sql.close();}});

test('legacy six squads choose independently and concurrent real rounds do not change another squad',async(t)=>{const {db,sql}=database();try{const code=await battles(db),before=await Promise.all(keys.slice(0,6).map((_,seat)=>read(db,code,seat)));for(let seat=0;seat<6;seat++){assert.equal(before[seat].session!.run.currentRoom!.id,towerRoomChoices({...before[seat].session!.run,phase:'route'})[seat%3].id);assert.equal(before[seat].session!.run.party.length,2);}const commands=before.map(room=>request(room,'resolve',{plan:{orders:[]}}));await Promise.all(commands.map((body,seat)=>actTowerRoom(db,code,keys[seat],body,NOW+15)));const after=await Promise.all(keys.slice(0,6).map((_,seat)=>read(db,code,seat)));assert.ok(after.every(room=>room.session!.battle!.round===2));const rowBytes=Buffer.byteLength(JSON.stringify(privateData(sql,code)));assert.ok(rowBytes<1000000,'Six current+previous battle states fit comfortably below the2MB D1 row limit');t.diagnostic(`Six squads at round2: ${rowBytes} persisted bytes; ${Buffer.byteLength(JSON.stringify(await read(db,code,0,1)))} bytes for own+watched snapshot.`);const retry=await actTowerRoom(db,code,keys[0],commands[0],NOW+16);assert.equal(retry.room.version,after[0].version);const otherStep=after[1].stepId;await actTowerRoom(db,code,keys[0],request(after[0],'resolve',{plan:{orders:[]}}),NOW+17);assert.equal((await read(db,code,1)).stepId,otherStep);assert.equal((await read(db,code,1)).session!.battle!.round,2);const watched=await read(db,code,0,1);assert.equal(watched.watch!.seat,1);assert.equal(watched.watch!.session.battle!.round,2);assert.equal(watched.session!.battle!.round,3);assert.equal(JSON.stringify(watched).includes('enemyPlan'),false);await assert.rejects(actTowerRoom(db,code,keys[0],request(watched,'resolve',{plan:{orders:[]},seat:1}),NOW+18),fault('INVALID_INPUT'));await assert.rejects(actTowerRoom(db,code,keys[0],request(after[1],'resolve',{plan:{orders:[]}}),NOW+18),fault('STALE_STEP'));const enemy=watched.session!.battle!.units.find(unit=>unit.owner===1)!;await assert.rejects(actTowerRoom(db,code,keys[0],request(watched,'draft',{plan:{orders:[{unitId:enemy.id,guard:true}]}}),NOW+18),fault('INVALID_PLAN'));}finally{sql.close();}});

test('different finish/reward order gates the next floor once and shares fallen discoveries without healing',async()=>{const {db,sql}=database();try{const code=await battles(db,6);terminalFixtures(sql,code,[0]); // Synthetic terminal fixtures test protocol transitions, not combat balance.
 for(const seat of [0,4,2,5,1,3]){const room=await read(db,code,seat);await actTowerRoom(db,code,keys[seat],request(room,'finish'),NOW+20);}
 const fallen=await read(db,code,0);assert.equal(fallen.session!.run.phase,'lost');assert.equal(fallen.players[0]!.alive,false);assert.deepEqual(fallen.waitingFor,[1,2,3,4,5]);
 const otherRewards=await Promise.all([3,4,5].map(seat=>read(db,code,seat)));await Promise.all(otherRewards.map((room,index)=>actTowerRoom(db,code,keys[index+3],request(room,'reward',{choiceId:towerRewardChoices(room.session!.run)[0].id}),NOW+21)));
 const room2=await read(db,code,2),offer2=towerRewardChoices(room2.session!.run)[0],command2=request(room2,'reward',{choiceId:offer2.id});await actTowerRoom(db,code,keys[2],command2,NOW+21);const early=await read(db,code,2);assert.equal(early.session!.run.floor,2);assert.equal(early.canEnter,false);assert.equal(early.players[2]!.phase,'barrier');assert.deepEqual(early.waitingFor,[1]);await assert.rejects(actTowerRoom(db,code,keys[2],request(early,'choose',{choiceId:towerRoomChoices(early.session!.run)[0].id}),NOW+22),fault('FLOOR_BARRIER'));
 const hp=early.session!.run.party.map(actor=>actor.hp),room1=await read(db,code,1),command1=request(room1,'reward',{choiceId:towerRewardChoices(room1.session!.run)[0].id});const released=await actTowerRoom(db,code,keys[1],command1,NOW+23);assert.equal(released.room.sharedFloor,2);assert.equal(released.room.canEnter,true);const joined=await read(db,code,2);assert.deepEqual(joined.session!.run.party.map(actor=>actor.hp),hp);for(const id of fallen.session!.run.learnedSpells)assert.ok(joined.session!.run.learnedSpells.includes(id));assert.deepEqual(joined.session!.run.learnedSpells,released.room.session!.run.learnedSpells);assert.deepEqual(restoreTowerSession(joined.session),joined.session);const repeated=await actTowerRoom(db,code,keys[1],command1,NOW+24);assert.equal(repeated.room.version,released.room.version);assert.equal(repeated.room.sharedFloor,2);await assert.rejects(actTowerRoom(db,code,keys[0],request(fallen,'choose',{choiceId:'anything'}),NOW+24),fault('SPECTATOR_ONLY'));assert.equal((await read(db,code,0,1)).watch!.seat,1);
 }finally{sql.close();}});

test('retirement needs explicit confirmation and removes only that squad from a floor barrier',async()=>{const {db,sql}=database();try{const code=await battles(db,2),guest=await read(db,code,1);await assert.rejects(actTowerRoom(db,code,keys[1],request(guest,'retire'),NOW+20),fault('CONFIRM_RETIRE'));const retired=await actTowerRoom(db,code,keys[1],request(guest,'retire',{confirm:true}),NOW+21);assert.equal(retired.room.players[1]!.phase,'retired');assert.equal(retired.room.session!.run.phase,'battle');assert.equal(retired.room.players[1]!.alive,false);assert.deepEqual(retired.room.waitingFor,[0]);const host=await read(db,code,0);const done=await actTowerRoom(db,code,keys[0],request(host,'retire',{confirm:true}),NOW+22);assert.equal(done.room.status,'finished');assert.deepEqual(done.room.waitingFor,[]);}finally{sql.close();}});

test('six-player writes use isolated tables and expire; HTTP rejects incorrect protocol and spectator queries',async()=>{const {db,sql}=database();try{const code=await lobby(db,2);assert.equal(sql.prepare('SELECT count(*) AS n FROM tower_rooms').get()!.n,0);assert.equal(sql.prepare('SELECT count(*) AS n FROM skirmishes').get()!.n,0);await assert.rejects(getTowerRoom(db,code,keys[0],(await read(db,code,0)).expiresAt),fault('ROOM_NOT_FOUND'));assert.throws(()=>checkTowerOrigin(new Request('https://game.test/api/tower-v23',{headers:{Origin:'https://evil.test'}})),fault('ORIGIN_REJECTED'));assert.throws(()=>checkTowerOrigin(new Request('https://game.test/api/tower-v23',{headers:{'X-Confluence-Protocol':'22'}})),fault('CLIENT_UPGRADE_REQUIRED'));assert.equal(watchedSeat(new Request('https://game.test/api/tower-v23?watch=7')),7);for(const value of ['8','-1','0.5','undefined'])assert.throws(()=>watchedSeat(new Request(`https://game.test/api/tower-v23?watch=${value}`)),fault('INVALID_SPECTATOR'));await assert.rejects(towerRequestBody(new Request('https://game.test',{method:'POST',headers:{'content-type':'application/json'},body:'x'.repeat(17000)})),fault('BODY_TOO_LARGE'));}finally{sql.close();}});

test('scout is a same-room action with atomic, idempotent AP payment and private unscouted orders',async()=>{
 const {sql,db}=database();
 try{
  const {code}=await createTowerRoom(db,{name:'Host',capacity:2,seed:'TOWER8',starter:towerHeroStart(),clientToken:keys[0]},NOW);
  await joinTowerRoom(db,code,{name:'Friend',starter:towerHeroStart('steezo'),clientToken:keys[1]},NOW+1);
  const poll=()=>Promise.all([0,1].map(s=>read(db,code,s)));
  const act=(r:TowerRoomSnapshot,action:string,fields={})=>actTowerRoom(db,code,keys[r.yourSeat],request(r,action,fields),NOW+11);
  await Promise.all((await poll()).map(r=>act(r,'ready',{ready:true})));
  await act(await read(db,code,0),'start');
  const rooms=await poll(),battle=rooms[0].session!.battle!,enemyId=battle.units.find(u=>u.owner===1)!.id;
  const ids=rooms.map(r=>r.sharedBattle!.controlledActorIds[0]);
  const stamina=(r:TowerRoomSnapshot,id:string)=>r.session!.battle!.units.find(u=>u.id===id)!.stamina!;
  const costBefore=ids.map(id=>stamina(rooms[0],id));
  const probes=rooms.map((r,s)=>request(r,'recon',{actorId:ids[s],enemyId}));
  assert.deepEqual(rooms[0].battleScouts,[]);
  await assert.rejects(act(rooms[0],'recon',{actorId:ids[1],enemyId}),fault('NOT_YOURS'));
  await assert.rejects(act(rooms[1],'recon',{actorId:ids[1],enemyId:ids[0]}),fault('INVALID_ENEMY'));
  const draft={orders:[{unitId:ids[0],guard:true}]};
  await act(rooms[0],'draft',{plan:draft});
  const probe=(s:number)=>actTowerRoom(db,code,keys[s],probes[s],NOW+12);
  const result=await Promise.allSettled([probe(0),probe(1)]);
  const winner=result.findIndex(r=>r.status==='fulfilled'),other=1-winner;
  assert.ok(winner>=0);assert.equal(result[other].status,'rejected');
  assert.equal((result[other] as PromiseRejectedResult).reason.code,'SCOUT_SHARED');
  await probe(winner);
  const fresh=await poll();
  assert.deepEqual(fresh[0].session!.plan,draft);
  for(const [s,r] of fresh.entries()){
   assert.equal(r.stepId,rooms[s].stepId);assert.equal(r.battleScouts?.length,1);
   assert.deepEqual(r.battleScouts,[{seat:winner,order:chooseAIPlan(battle,1).orders[0]}]);
   assert.equal(stamina(r,ids[s]),costBefore[s]-Number(s===winner));
   assert.ok(!JSON.stringify(r).includes('enemyPlan'));
  }
  await assert.rejects(act(fresh[winner],'recon',{actorId:ids[winner],enemyId}),fault('SCOUT_USED'));
  await act(fresh[winner],'resolve',{plan:{orders:[]}});
  const locked=await read(db,code,winner);
  await assert.rejects(act(locked,'recon',{actorId:ids[winner],enemyId}),fault('PLAN_LOCKED'));
  await act(locked,'unlock');
  assert.deepEqual((await read(db,code,winner)).battleScouts,fresh[winner].battleScouts);
  await Promise.all((await poll()).map(r=>act(r,'resolve',{plan:{orders:[]}})));
  const next=await poll();
  assert.ok(next.every(r=>r.session!.battle!.round===2&&r.battleScouts?.length===0));
  await assert.rejects(act(next[other],'recon',{actorId:ids[other],enemyId,mode:'unknown'}),fault('INVALID_SCOUT'));
  await assert.rejects(act(next[winner],'recon',{actorId:ids[winner],enemyId,mode:'assist'}),fault('SCOUT_SHARED'));
  const first=await act(next[other],'recon',{actorId:ids[other],enemyId,mode:'aim'});
  const partial=first.room.battleScouts![0];
  assert.ok(partial.target);assert.deepEqual(partial.order,{unitId:enemyId});
  assert.equal(partial.spellId,undefined);
  assert.deepEqual((await read(db,code,winner)).battleScouts,first.room.battleScouts);
  await assert.rejects(act(first.room,'recon',{actorId:ids[other],enemyId,mode:'assist'}),fault('SCOUT_USED'));
  const finish=request(next[winner],'recon',{actorId:ids[winner],enemyId,mode:'assist'});
  for(let i=0;i<2;i++)await actTowerRoom(db,code,keys[winner],finish,NOW+14);
  const shared=await poll();
  for(const view of shared){
   const report=view.battleScouts![0];assert.equal(report.assistSeat,winner);
   assert.deepEqual(report.order.cast,partial.target);assert.ok(report.order.spellId);
   ids.forEach(id=>assert.equal(stamina(view,id),stamina(next[0],id)-1));
  }
  await act(shared[other],'retire',{confirm:true});
  const retained=await read(db,code,winner);
  assert.deepEqual(retained.battleScouts![0].order,shared[winner].battleScouts![0].order);
 }finally{sql.close()}
});
