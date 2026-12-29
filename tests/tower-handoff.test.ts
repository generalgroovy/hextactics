import test from 'node:test';
import assert from 'node:assert/strict';
import {completed,read,receive,marker} from '../desktop/profile.ts';
import {linkedSeed,shareTowerMap,towerSeedPath} from '../lib/tower-seed.ts';
import {persistClimb} from '../lib/tower-checkpoint.ts';
import {createTowerRun,towerRoomChoices,towerHeroStart,validateTowerRun,TOWER_SESSION_KEY as key,chooseTowerRoom} from '../lib/tower-v23.ts';

function storage(){
 const data=new Map<string,string>();
 return {
  get length(){return data.size},
  key:(i:number)=>[...data.keys()][i]??null,
  getItem:(k:string)=>data.get(k)??null,
  setItem:(k:string,v:string)=>{data.set(k,v)},
  removeItem:(k:string)=>{data.delete(k)},
 };
}
function stores(){return {local:storage(),session:storage()}}
test('a map link carries no saved seat, room code, old query, or fragment',()=>{
 const link=shareTowerMap('https://demo.invalid/tower?play=friends&code=ABCDEFGHJKLM#secret',' cold dawn-7 ');
 assert.equal(link,'https://demo.invalid/tower?seed=COLD+DAWN-7');
 assert.equal(linkedSeed(new URL(link).search),'COLD DAWN-7');
 assert.equal(towerSeedPath('fire',true),'/tower?play=friends&seed=FIRE');
 assert.equal(linkedSeed('?seed=X&code=ABCDEFGHJKLM'),undefined);
 assert.equal(linkedSeed('?join=1&seed=BAD!'),undefined);
 for(const q of ['?seed=','?seed=a&seed=b','?seed=../../a','?seed='+('a'.repeat(25))])assert.throws(()=>linkedSeed(q),/seed|letters/);
 const first=createTowerRun('cold dawn-7',towerHeroStart());
 const second=createTowerRun(linkedSeed(new URL(link).search)!,towerHeroStart(),8);
 assert.deepEqual(towerRoomChoices(first),towerRoomChoices(second));
});

test('a replacement preserves the previous turn and refuses stale tabs, no-op storage or a failed backup',()=>{
 const local=storage(),copy=key+'-previous',store={read:local.getItem,write:(k:string,v:string)=>{local.setItem(k,v);return true}};
 assert.equal(persistClimb(store,key,null,'FIRE'),'saved');
 assert.equal(persistClimb({...store,write:()=>true},key,'FIRE','XX'),'failed');
 assert.equal(persistClimb({...store,write:()=>false},key,'FIRE','NEW','FIRE'),'backup');
 assert.equal(store.read(key),'FIRE');
 assert.equal(persistClimb(store,key,'FIRE','MOSS','FIRE'),'saved');
 assert.equal(store.read(copy),'FIRE');
 assert.equal(persistClimb(store,key,'FIRE','OLD TAB','FIRE'),'changed');
 assert.equal(store.read(key),'MOSS');
 assert.equal(persistClimb(store,key,'MOSS',store.read(copy)!,'MOSS'),'saved');
 assert.equal(store.read(key),'FIRE');
 assert.equal(store.read(copy),'MOSS');
});

test('desktop profiles import only approved keys, preserve conflicts and never resurrect a deleted save',()=>{
 const old=stores(),current=stores();
 old.local.setItem(key,'older');
 old.local.setItem(key+'-previous','backup');
 old.local.setItem('unrelated','private');
 old.local.setItem('hex-tower-coop-name-v23','Ada');
 current.session.setItem(key,'newer');
 const data=read(old);
 assert.ok(!data.includes('private'));
 assert.equal(receive(data,current),true);
 assert.equal(completed(current),true);
 assert.equal(current.local.getItem(key),null);
 assert.equal(current.session.getItem(key),'newer');
 assert.equal(current.local.getItem(key+'-previous'),'backup');
 assert.equal(current.local.getItem('unrelated'),null);
 current.local.removeItem('hex-tower-coop-name-v23');
 receive(data,current);
 assert.equal(current.local.getItem('hex-tower-coop-name-v23'),null);
 assert.equal(old.local.getItem(key),'older');
 assert.equal(old.local.getItem(marker),null);
});

test('a failed profile copy rolls back, does not mark success, and can retry',()=>{
 const old=stores(),current=stores();
 old.local.setItem('confluence-name','name');
 old.local.setItem(key,'session');
 const real=current.local.setItem;
 current.local.setItem=(k,v)=>{if(k===key)throw Error('quota');real(k,v)};
 assert.throws(()=>receive(read(old),current));
 assert.equal(current.local.length,0);
 assert.equal(completed(current),false);
 current.local.setItem=real;
 assert.equal(receive(read(old),current),true);
 assert.equal(current.local.getItem(key),'session');
});

test('restoring one lane checks mechanics, exact room ID, floor and lane even with legacy party size',()=>{
 for(const players of [1,8]){
  const start=createTowerRun('FIRE',players===1?towerHeroStart():'steam',players);
  const known=towerRoomChoices(start);
  for(const room of known){
   const battle=chooseTowerRoom(start,room.id);
   assert.deepEqual(validateTowerRun(battle),battle);
   for(const id of ['floor-1-0x','floor-1-00','floor-2-0','floor-1--1','floor-1-55']){
    assert.throws(()=>validateTowerRun({...battle,currentRoom:{...room,id}}));
   }
   assert.throws(()=>validateTowerRun({...battle,currentRoom:{...room,enemies:[]}}));
   assert.throws(()=>validateTowerRun({...battle,currentRoom:{...room,mapId:'another'}}));
  }
 }
});
