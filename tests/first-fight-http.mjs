// Supply a Worker port or the public game origin. Uses two temporary seats
// through the same endpoints as real players. No room codes or keys in output.
import {randomBytes} from 'node:crypto';
import {setDefaultResultOrder} from 'node:dns';
import assert from 'node:assert/strict';
import {roundStamp} from '../lib/moontrail-room.ts';

setDefaultResultOrder('ipv4first');
const dest=process.argv[2]||'8795';
const base=new URL(/^\d+$/.test(dest)?'http://127.0.0.1:'+dest:dest).origin;
const keys=[0,1].map(()=>randomBytes(32).toString('hex'));
async function request(seat,body){
  const res=await fetch(base+'/api/moontrail',{
    method:'POST',redirect:'error',headers:{Origin:base,'Content-Type':'application/json',Authorization:'Bearer '+keys[seat]},
    body:JSON.stringify(body),signal:AbortSignal.timeout(25000)
  });
  assert.equal(res.status,200,body.action+' returned HTTP '+res.status);
  const data=await res.json();
  assert.ok(keys.every(key=>!JSON.stringify(data).includes(key)));
  return data;
}
const created=await request(0,{action:'create',pair:['oh_tipi','steezo'],camp:'together',seed:'FORD',opening:true});
assert.ok(created.opening);
const code=created.code;
assert.equal((await fetch(base+'/?party='+encodeURIComponent(code))).status,200);
let room=await request(1,{action:'join',code});
assert.equal(room.seat,1);
assert.deepEqual(room.opening,created.opening);
const read=seat=>request(seat,{action:'read',code});
for(const picks of [[1,0],[0,0],[0,1]]){
  const stamp=roundStamp(room),beat=room.opening.played.length;
  const act=(seat,kind,pick)=>request(seat,{action:'opening',code,stamp,kind,pick});
  await act(0,'pick',picks[0]);
  assert.deepEqual((await read(1)).opening.picks,[picks[0],null]);
  await act(1,'pick',picks[1]);
  await act(1,'lock');
  assert.deepEqual((await read(0)).opening.ready,[false,true]);
  await act(1,'edit');
  await Promise.all([act(0,'lock'),act(1,'lock')]);
  room=await read(0);
  assert.equal(room.opening.played.length,beat+1);
  assert.deepEqual(room.opening.played[beat],picks);
  assert.deepEqual(room.opening.picks,[null,null]);
  assert.equal((await act(1,'lock')).revision,room.revision);
  assert.deepEqual((await read(1)).opening,room.opening);
}
const start=seat=>request(seat,{action:'opening',kind:'skip',code,stamp:roundStamp(room)});
assert.deepEqual((await start(1)).opening.leave,[false,true]);
const game=await start(0);
assert.equal(game.opening,undefined);
assert.deepEqual(game.trail,created.trail);
assert.deepEqual((await read(1)).trail,game.trail);
await Promise.all([0,1].map(seat=>request(seat,{action:'play',code,stamp:roundStamp(game),plan:{orders:[]}})));
const [host,guest]=await Promise.all([read(0),read(1)]);
assert.deepEqual(host.trail,guest.trail);
assert.equal(host.trail.battle.round,2);
console.log('Passed: two seats, three lessons, shared picks, edits, simultaneous locks, duplicate protection, same-link adventure and first round.');
