import assert from 'node:assert/strict';
import test from 'node:test';
import {createTowerWriter,enterTowerRoom,fetchTowerRoom,isCredentials,reconcileTowerSnapshot,requestTowerAction,TowerResponseError} from '../lib/tower-client-v23.ts';
import type {TowerRoomSnapshot} from '../lib/tower-rooms-v23.ts';

const code='23456789ABCD',token='a'.repeat(64);
const room={protocolVersion:23,code,version:10,runId:'shared-run',stepId:'turn-1',players:[{},{}],yourSeat:0} as TowerRoomSnapshot;
const body={action:'resolve',requestId:'same-action-80',runId:room.runId,stepId:room.stepId};
const timeout=(error:unknown)=>error instanceof TowerResponseError&&error.code==='TIMEOUT'&&error.status===504;

test('a late acknowledgement rebases the latest local draft onto the newest same-seat plan before a 304',()=>{
 const snapshot=(version:number,guard:boolean)=>({...room,version,
  session:{plan:{orders:[{unitId:'hero',guard}]}},
 }) as TowerRoomSnapshot;
 const initial=snapshot(10,false),delayed=snapshot(11,false),otherTab=snapshot(12,true);
 const local={dirty:true,revision:3};
 const poll=reconcileTowerSnapshot(initial,otherTab,local);
 assert.equal(poll.room,otherTab);
 assert.equal(poll.plan,undefined,'never overwrite an edit that is still in flight');
 const olderEdit=reconcileTowerSnapshot(poll.room,delayed,{...local,ackRevision:2});
 assert.equal(olderEdit.acknowledged,false);
 assert.equal(olderEdit.plan,undefined);
 const ack=reconcileTowerSnapshot(poll.room,delayed,{...local,ackRevision:3});
 assert.equal(ack.room,otherTab);
 assert.equal(ack.acknowledged,true);
 assert.equal(ack.plan,otherTab.session!.plan);
 const unchanged=reconcileTowerSnapshot(ack.room,ack.room,{...local,dirty:false});
 assert.equal(unchanged.plan,undefined);
 assert.equal(reconcileTowerSnapshot(otherTab,otherTab,{...local,ackRevision:3}).plan,ack.plan);
 const next=snapshot(13,false);next.stepId='turn-2';
 assert.equal(reconcileTowerSnapshot(otherTab,next,local).plan,next.session!.plan);
});

test('a blocked poll releases after twelve seconds and its next read can reuse the same authorized view',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const original=globalThis.fetch;
 let calls=0;
 try{
  globalThis.fetch=async(_input,init)=>{
   calls++;
   assert.equal(new Headers(init?.headers).get('X-Tower-View'),'shared-run.10.0.-');
   if(calls===2)return new Response(null,{status:304});
   const signal=init!.signal!;
   return new Promise<Response>((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)));
  };
  const read=()=>fetchTowerRoom(code,token,undefined,undefined,room);
  const poll=read();
  t.mock.timers.tick(12000);
  await assert.rejects(poll,timeout);
  assert.equal((await read()).room,room);
  assert.equal(calls,2);
 }finally{globalThis.fetch=original;}
});

test('a stalled response body is bounded and Retry uses the exact Ready request once',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 const original=globalThis.fetch,requests:unknown[]=[];
 const writer=createTowerWriter(()=>{});
 const send=async()=>{
  try{return (await requestTowerAction(code,token,body)).room.version===room.version;}
  catch(error){assert.ok(timeout(error));return 'retry' as const;}
 };
 try{
  globalThis.fetch=async(_input,init)=>{
   requests.push(init?.body);
   if(requests.length>1)return Response.json({room});
   const signal=init!.signal!;
   return new Response(new ReadableStream({start(stream){signal.addEventListener('abort',()=>stream.error(signal.reason))}}));
  };
  const lock=writer.submit(send);
  await new Promise<void>(resolve=>setImmediate(resolve));
  assert.equal(writer.busy,true);
  t.mock.timers.tick(30000);
  assert.equal(await lock,false);
  assert.equal(writer.busy,false);
  assert.equal(await writer.retry(),true);
  assert.deepEqual(requests,[JSON.stringify(body),JSON.stringify(body)]);
  assert.equal(writer.retry(),undefined);
 }finally{globalThis.fetch=original;}
});

test('leaving a room cancels an outstanding read and a bad reply cannot replace that room',async()=>{
 const original=globalThis.fetch;
 try{
  const leave=new AbortController();
  globalThis.fetch=async(_input,init)=>{
   const signal=init!.signal!;
   return new Promise<Response>((_,reject)=>signal.addEventListener('abort',()=>reject(signal.reason)));
  };
  const request=fetchTowerRoom(code,token,undefined,leave.signal);
  leave.abort();
  await assert.rejects(request,{name:'AbortError'});
  const other='23456789ABCE';
  assert.equal(isCredentials({token,code:other,seat:0},code),false);
  globalThis.fetch=async()=>Response.json({room:{...room,code:other}});
  await assert.rejects(fetchTowerRoom(code,token),{code:'INVALID_RESPONSE'});
  await assert.rejects(enterTowerRoom({action:'join',code,clientToken:token}),{code:'INVALID_RESPONSE'});
  globalThis.fetch=async()=>Response.json({room,seat:1,code});
  await assert.rejects(enterTowerRoom({action:'join',code,clientToken:token}),{code:'INVALID_RESPONSE'});
  globalThis.fetch=async()=>Response.json(null);
  await assert.rejects(enterTowerRoom({action:'join',clientToken:token}),{code:'INVALID_RESPONSE'});
  globalThis.fetch=async()=>new Response('denied',{status:401});
  await assert.rejects(fetchTowerRoom(code,token),{status:401});
 }finally{globalThis.fetch=original;}
});

function hold(){
 let release!:()=>void;
 const pending=new Promise<void>(resolve=>{release=resolve});
 return {pending,release};
}

test('Ready locks editing immediately behind a delayed draft and rejects duplicate submissions',async()=>{
 const states:boolean[]=[],sends:string[]=[];
 const writer=createTowerWriter(value=>states.push(value)),draft=hold();
 const save=writer.submit(async()=>{sends.push('draft');await draft.pending;return true},true);
 assert.equal(writer.busy,false);
 const ready=writer.submit(async()=>{sends.push('ready');return true});
 assert.equal(writer.busy,true);
 assert.equal(await writer.submit(async()=>{sends.push('duplicate');return true}),false);
 assert.deepEqual(sends,['draft']);
 draft.release();
 assert.deepEqual(await Promise.all([save,ready]),[true,true]);
 assert.deepEqual(sends,['draft','ready']);
 assert.deepEqual(states,[true,false]);
});

test('a changed plan, a successful replacement and a new connection invalidate prior retries',async()=>{
 const writer=createTowerWriter(()=>{});
 const failed=async()=>'retry' as const;
 await writer.submit(failed);
 writer.discardRetry();
 assert.equal(writer.retry(),undefined);
 await writer.submit(failed);
 await writer.submit(async()=>true);
 assert.equal(writer.retry(),undefined);

 const old=hold(),current=hold();
 const oldLock=writer.submit(async()=>{await old.pending;return 'retry' as const});
 await Promise.resolve();
 writer.reset();
 const newLock=writer.submit(async()=>{await current.pending;return true});
 old.release();
 assert.equal(await oldLock,false);
 assert.equal(writer.busy,true);
 assert.equal(writer.retry(),undefined);
 current.release();
 assert.equal(await newLock,true);
 assert.equal(writer.busy,false);
});
