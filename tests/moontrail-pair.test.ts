import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';
import type {RoomDatabase} from '../lib/rooms.ts';
import {trailRequest} from '../lib/moontrail-server.ts';
import {roundStamp,type TrailRoom} from '../lib/moontrail-room.ts';
import {trailIntent,trailTurn} from '../lib/moontrail.ts';

const NOW=1800000000000;
const host='a'.repeat(64),guest='b'.repeat(64),extra='c'.repeat(64);
function database(){const sql=new DatabaseSync(':memory:');for(const name of readdirSync(new URL('../drizzle/',import.meta.url)).filter(n=>n.endsWith('.sql')).sort())sql.exec(readFileSync(new URL(`../drizzle/${name}`,import.meta.url),'utf8'));const db={prepare(text:string){let values:(string|number|null)[]=[];const statement={bind(...args:(string|number|null)[]){values=args;return statement},async first<T>(){return (sql.prepare(text).get(...values)??null) as T|null},async run(){return sql.prepare(text).run(...values)}};return statement}} as unknown as RoomDatabase;return {db,sql};}

async function start(db:RoomDatabase){
  const pair=['anh_kaah','oh_tipi'];
  const create={action:'create',pair,seed:'MINT'};
  await assert.rejects(trailRequest(db,host,{...create,pair:['anh_kaah','anh_kaah']},NOW));
  const result=await trailRequest(db,host,create,NOW);
  assert.ok('seat' in result);
  assert.equal(result.joined,false);
  assert.equal(result.seat,0);
  assert.equal('keys' in result,false);
  const code=result.code;
  const act=async(who:string,action:string,stamp=roundStamp(result),data:Record<string,unknown>={})=>{
    const room=await trailRequest(db,who,{action,code,stamp,...data},NOW+1);
    assert.ok('seat' in room);
    assert.equal('keys' in room,false);
    return room;
  };
  return {act,code,result};
}

test('party link seats exactly two players, never returns keys, keeps private orders editable and expires',async()=>{
  const {db,sql}=database();
  try{
    const {act,code,result}=await start(db);
    const plan={orders:[]};
    await assert.rejects(act(host,'play',undefined,{plan}),/Waiting/);
    await assert.rejects(act(extra,'read'));
    const joins=await Promise.allSettled([act(guest,'join'),act(extra,'join')]);
    assert.equal(joins.filter(r=>r.status==='fulfilled').length,1);
    const partner=joins[0].status==='fulfilled'?guest:extra;
    const seated=await act(partner,'join');
    assert.equal(seated.seat,1);
    assert.equal(seated.joined,true);
    assert.equal((await act(host,'join')).seat,0);
    await assert.rejects(act(host,'play',undefined,{plan:{orders:[{unitId:result.trail.battle.units[1].id,guard:true}]}}));
    await assert.rejects(act(host,'play',undefined,{plan:{orders:[{unitId:result.trail.battle.units[0].id,move:{q:100,r:0}}]}}));
    const locked=await act(host,'play',undefined,{plan});
    assert.ok(locked.orders[0]?.guard);
    assert.deepEqual((await act(partner,'read')).orders,locked.orders);
    assert.deepEqual((await act(host,'undo')).orders,[null,null]);
    await assert.rejects(trailRequest(db,host,{code,action:'read'},NOW+8*86400000),/expired/);
  }finally{sql.close()}
});

test('both simultaneous writes resolve once, retries cannot cross rounds and results match the local resolver',async()=>{
  const {db,sql}=database();
  try{
    const {act,code,result}=await start(db);
    await act(guest,'join');
    const orders=trailIntent(result.trail.battle,0).orders;
    const payload=(i:number)=>({plan:{orders:[orders[i]]}});
    await Promise.all([act(host,'play',undefined,payload(0)),act(guest,'play',undefined,payload(1))]);
    const round=await act(host,'read');
    assert.equal(round.trail.battle.version,result.trail.battle.version+1);
    assert.deepEqual(round.trail,JSON.parse(JSON.stringify(trailTurn(result.trail,{orders}))));
    assert.deepEqual(round.orders,[null,null]);
    assert.equal((await act(host,'play',undefined,payload(0))).revision,round.revision);
    assert.deepEqual(await trailRequest(db,guest,{code,action:'read',revision:round.revision},NOW+2),{unchanged:true});
  }finally{sql.close()}
});

test('a fallen hero never blocks the survivor, both players must replay, and the lead alternates at forks',async()=>{
  const {db,sql}=database();
  try{
    const {act,code}=await start(db);
    let room=await act(guest,'join');
    // Set a completed fixture without letting clients inject state via the route.
    function fixture(room:TrailRoom,winner:0|1|null){
      const row=sql.prepare('SELECT data_json FROM moontrail_rooms WHERE code=?').get(code)!;
      const data=JSON.parse(row.data_json as string);
      const battle=data.trail.battle;
      battle.winner=winner;
      battle.version=battle.round+Number(winner!==null);
      for(const u of battle.units)if(u.id===battle.units[0].id||(winner!==null&&u.owner!==winner)){
        Object.assign(u,{hp:0,flux:0,guard:undefined,statuses:{},cooldowns:{}});
      }
      sql.prepare('UPDATE moontrail_rooms SET data_json=? WHERE code=?').run(JSON.stringify(data),room.code);
    }
    fixture(room,null);
    room=await act(guest,'play',roundStamp(room),{plan:{orders:[]}});
    assert.equal(room.trail.battle.round,2);
    fixture(room,0);
    room=await act(host,'read');
    await assert.rejects(act(guest,'path',roundStamp(room),{side:1}),/partner leads/);
    room=await act(host,'path',roundStamp(room),{side:1});
    assert.deepEqual(room.trail.path,[1]);
    fixture(room,0);
    room=await act(host,'read');
    room=await act(guest,'path',roundStamp(room),{side:0});
    assert.deepEqual(room.trail.path,[1,0]);
    fixture(room,1);
    room=await act(host,'read');
    room=await act(guest,'replay',roundStamp(room));
    assert.deepEqual(room.replay,[false,true]);
    room=await act(host,'replay',roundStamp(room));
    assert.deepEqual(room.trail.path,[]);
    assert.equal(room.attempt,2);
    assert.deepEqual(room.replay,[false,false]);
  }finally{sql.close()}
});

test('shared camps keep both lesson choices through a split vote, with stamps, per-seat marks and a rotating guide',async()=>{
  const {db,sql}=database();
  try{
    const initial=await trailRequest(db,host,{action:'create',pair:['anh_kaah','crokeh_taas'],seed:'MOON',camp:'together'},NOW);
    assert.ok('seat' in initial);
    const code=initial.code;
    const act=async(who:string,action:string,stamp:string,data:Record<string,unknown>={})=>{
      const response=await trailRequest(db,who,{action,code,stamp,...data},NOW+1);
      assert.ok('seat' in response);
      return response;
    };
    const first=roundStamp(initial);
    await act(guest,'join',first);
    await assert.rejects(act(host,'mark',first,{q:9,r:-8}));
    const ping=await act(host,'mark',first,{q:0,r:0,seat:1});
    assert.deepEqual(ping.marks,[{q:0,r:0},null]);
    assert.deepEqual((await act(guest,'read',first)).marks,ping.marks);
    assert.deepEqual((await act(host,'mark',first,{q:0,r:0})).marks,[null,null]);
    await act(guest,'mark',first,{q:1,r:0});
    await act(host,'play',first,{plan:{orders:[]}});
    const after=await act(guest,'play',first,{plan:{orders:[]}});
    assert.deepEqual(after.marks,[null,null]);
    const won=async()=>{
      const record=sql.prepare('SELECT data_json FROM moontrail_rooms WHERE code=?').get(code)!;
      const data=JSON.parse(record.data_json as string);
      const battle=data.trail.battle;
      battle.winner=0;
      battle.version=battle.round+1;
      battle.units.filter((u:{owner:number})=>u.owner===1).forEach((u:object)=>Object.assign(u,{hp:0,flux:0,statuses:{},cooldowns:{},guard:undefined}));
      sql.prepare('UPDATE moontrail_rooms SET data_json=? WHERE code=?').run(JSON.stringify(data),code);
      return act(host,'read',first);
    };
    const camp=await won(),stamp=roundStamp(camp);
    await assert.rejects(act(guest,'path',stamp,{slot:7,side:1}));
    const one=await act(guest,'path',stamp,{slot:0,side:1});
    assert.deepEqual(one.votes,[null,{slot:0,side:1}]);
    assert.equal(one.trail.path.length,0);
    assert.deepEqual((await act(guest,'reconsider',stamp)).votes,[null,null]);
    await Promise.all([act(host,'path',stamp,{side:0,slot:1}),act(guest,'path',stamp,{side:1,slot:0})]);
    const next=await act(host,'read',stamp);
    assert.deepEqual(next.trail.path,[0]);
    assert.deepEqual(next.votes,[null,null]);
    assert.equal(next.trail.battle.units[0].loadout[1],'stoneheart');
    assert.equal(next.trail.battle.units[1].loadout[0],'cauterize');
    assert.equal((await act(host,'path',stamp,{side:0})).revision,next.revision);
    const fork=await won(),second=roundStamp(fork);
    await act(host,'path',second,{side:0});
    const third=await act(guest,'path',second,{side:1});
    assert.deepEqual(third.trail.path,[0,1]);
    assert.equal(third.trail.battle.units[0].loadout[1],'stoneheart');
  }finally{sql.close()}
});

test('teammates can see editable plans before locking, stale updates cannot lock or replay a turn',async()=>{
  const {db,sql}=database();
  try{
    const initial=await trailRequest(db,host,{action:'create',pair:['anh_kaah','crokeh_taas'],seed:'MOON',camp:'together'},NOW);
    assert.ok('seat' in initial);
    const code=initial.code,stamp=roundStamp(initial);
    const call=async(who:string,action:string,seq=0,orders:unknown[]=[])=>{
      const result=await trailRequest(db,who,{code,action,stamp,plan:{orders},seq},NOW+1);
      assert.ok('seat' in result);
      return result;
    };
    await call(guest,'join');
    const [moon,light]=initial.trail.battle.units;
    const a={unitId:moon.id,spellId:'signature_anh_kaah',cast:{q:-1,r:0}};
    const b={unitId:light.id,spellId:'signature_crokeh_taas',cast:{q:0,r:0}};
    await assert.rejects(call(host,'draft',1,[b]),/your own/);
    await assert.rejects(call(guest,'draft',1,[{...b,cast:{q:9,r:-1}}]),/legal/);
    await assert.rejects(call(guest,'draft',1,[a,b]),/your own/);
    await Promise.all([call(host,'draft',2,[a]),call(guest,'draft',1,[b])]);
    const both=await call(guest,'read');
    assert.deepEqual(both.orders,[null,null]);
    assert.deepEqual(both.drafts?.map(d=>d.order),[a,b]);
    assert.equal(both.trail.battle.round,1);
    assert.equal((await call(host,'draft',1,[])).revision,both.revision);
    assert.equal((await call(guest,'draft',2,[])).drafts![1].order,null);
    const lock=await call(host,'play',4,[a]);
    assert.deepEqual(lock.orders,[a,null]);
    assert.equal(lock.trail.battle.round,1);
    assert.deepEqual((await call(guest,'join')).orders,lock.orders);
    assert.equal((await call(host,'draft',3)).drafts![0].order,null);
    const undo=await call(host,'undo');
    assert.deepEqual(undo.orders,[null,null]);
    assert.deepEqual(undo.drafts![0].order,a);
    assert.deepEqual((await call(host,'draft',3,[])).drafts![0].order,a);
    await call(guest,'play',3,[b]);
    const resolved=await call(host,'play',5,[a]);
    assert.equal(resolved.trail.battle.round,2);
    assert.ok(resolved.trail.battle.units.slice(0,2).every(u=>u.hp===8));
    assert.deepEqual(resolved.drafts?.map(d=>d.order),[null,null]);
    assert.equal((await call(host,'draft',6,[a])).revision,resolved.revision);
  }finally{sql.close()}
});


test('a friend reading immediately after a move sees the committed plan',async()=>{
  const {db,sql}=database();
  try{
    const room=await trailRequest(db,host,{action:'create',pair:['oh_tipi','steezo'],camp:'together',seed:'FORD',opening:true},NOW);
    assert.ok('seat' in room&&room.opening);
    let primaryReads=0;
    const replicated={
      prepare(){throw Error('Unpinned reads may return the previous plan.')},
      withSession(mode:string){assert.equal(mode,'first-primary');primaryReads++;return db}
    };
    const code=room.code;
    await trailRequest(replicated,guest,{action:'join',code},NOW+1);
    const mine=await trailRequest(replicated,host,{action:'opening',code,stamp:roundStamp(room),kind:'pick',pick:1},NOW+2);
    const theirs=await trailRequest(replicated,guest,{action:'read',code},NOW+3);
    assert.ok('seat' in mine&&'seat' in theirs);
    assert.equal(theirs.revision,mine.revision);
    assert.deepEqual(theirs.opening?.picks,[1,null]);
    assert.equal(primaryReads,3);
  }finally{sql.close()}
});

test('a shared first battle keeps the real expedition intact and starts it only once',async()=>{
  const {db,sql}=database();
  try{
    const opts={action:'create',pair:['oh_tipi','steezo'],camp:'together',seed:'FORD',opening:true};
    const room=await trailRequest(db,host,opts,NOW);
    assert.ok('seat' in room&&room.opening);
    const act=async(who:string,action:string,stamp:string,fields:Record<string,unknown>={})=>{
      const result=await trailRequest(db,who,{code:room.code,action,stamp,...fields},NOW+1);
      assert.ok('seat' in result);
      return result;
    };
    const initial=roundStamp(room);
    await assert.rejects(act(host,'opening',initial,{kind:'pick',pick:1}));
    const joined=await act(guest,'join',initial);
    assert.deepEqual(room.opening,joined.opening);
    await assert.rejects(act(host,'play',initial,{plan:{orders:[]}}));
    await assert.rejects(act(host,'opening',initial,{kind:'lock'}));
    await assert.rejects(act(guest,'opening',initial,{kind:'pick',pick:3}));
    const again=await act(guest,'opening',initial,{kind:'skip'});
    assert.deepEqual(again.opening?.leave,[false,true]);
    await act(guest,'opening',initial,{kind:'stay'});
    let current=joined;
    for(let beat=0;beat<3;beat++){
      const stamp=roundStamp(current);
      const send=(key:string,kind:string,pick?:number)=>act(key,'opening',stamp,{kind,pick});
      await send(host,'pick',0);
      const watch=await act(guest,'read',stamp);
      assert.deepEqual(watch.opening?.picks,[0,null]);
      if(beat===1)await assert.rejects(send(host,'pick',1));
      await send(guest,'pick',beat===1?0:1);
      await send(guest,'lock');
      await assert.rejects(send(guest,'pick',0));
      await send(guest,'edit');
      await Promise.all([send(host,'lock'),send(guest,'lock')]);
      current=await act(host,'join',stamp);
      assert.equal(current.opening?.played.length,beat+1);
      assert.deepEqual(current.opening?.picks,[null,null]);
      assert.deepEqual(current.trail,room.trail);
      const stale=await send(guest,'lock');
      assert.equal(stale.revision,current.revision);
    }
    const last=roundStamp(current);
    const first=await act(guest,'opening',last,{kind:'skip'});
    assert.deepEqual(first.opening?.leave,[false,true]);
    const released=await act(host,'opening',last,{kind:'skip'});
    assert.equal(released.opening,undefined);
    assert.deepEqual(released.trail,room.trail);
    const retry=await act(guest,'opening',last,{kind:'skip'});
    assert.equal(retry.revision,released.revision);
    const stamp=roundStamp(released);
    await act(host,'play',stamp,{plan:{orders:[]}});
    const turn=await act(guest,'play',stamp,{plan:{orders:[]}});
    assert.equal(turn.trail.battle.round,2);
  }finally{sql.close()}
});
