import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {generateArena,arenaStarts} from '../lib/arena-v17.ts';
import {PROVINCES,provinceForMap,provinceArt,provinceId,homeland,regionalFlanks} from '../lib/lands.ts';
import {towerFloorRooms,createTowerRun,chooseTowerRoom,createTowerSession,restoreTowerSession} from '../lib/tower-v23.ts';

test('every champion belongs to one named culture with three shipped landmarks',()=>{
 for(const character of PLAYABLE_CHAMPIONS){
  assert.ok(homeland(character.race),character.name);
  assert.equal(PROVINCES.filter(p=>p.races.some(r=>r===character.race)).length,1);
 }
 for(const region of PROVINCES)for(const kind of ['tree','stone','wall'] as const){
  assert.ok(existsSync(new URL('../public'+provinceArt(region,kind),import.meta.url)));
 }
});
test('all provinces generate reproducible connected boards at every shared map radius',()=>{
 const found=new Set<number>(),run=createTowerRun('LANDS','steam',8);
 for(let floor=1;floor<=9;floor++)for(const room of towerFloorRooms({...run,floor})){
  const land=provinceForMap(room.mapId);
  assert.ok(room.name.startsWith(land.name));
  if(found.has(land.id))continue;
  found.add(land.id);
  for(let n=2;n<=6;n++){
   const id=room.mapId.replace('arena:2:','arena:'+n+':');
   assert.equal(provinceId(id),land.id);
   const area=generateArena(id),cells=new Set(area.filter(t=>t.biome!=='ruins').map(t=>[t.q,t.r].join(',')));
   assert.deepEqual(area,generateArena(id));
   const seen=new Set(['0,0']);
   for(const at of seen){
    const [q,r]=at.split(',').map(Number);
    for(const [x,y] of [[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]]){
     const key=(q+x)+','+(r+y);if(cells.has(key))seen.add(key);
    }
   }
   assert.deepEqual(seen,cells);
   for(const p of arenaStarts(id).flat())assert.ok(seen.has(p.q+','+p.r));
  }
 }
 assert.equal(found.size,8);
});
test('flank shapes respect protected routes and old seeds restore unchanged',()=>{
 const legacy=createTowerRun('HERITAGE');delete legacy.atlas;
 const first=towerFloorRooms(legacy)[0];
 assert.equal(provinceId(first.mapId),undefined);
 const session=createTowerSession(chooseTowerRoom(legacy,first.id));
 assert.deepEqual(restoreTowerSession(JSON.stringify(session)),session);
 const blocked=new Set(['3,-2']);
 const shape=new Map([['-3,2','plain'],['3,-2','plain']] as const);
 regionalFlanks('arena:2:TOWER-R3-MILL-3:m44-courtyard',shape,blocked);
 assert.equal(shape.get('-3,2'),'plain');
 regionalFlanks('arena:2:TOWER-R3-MILL-3:m44-courtyard',shape,new Set());
 assert.equal(shape.get('-3,2'),'ruins');assert.equal(shape.get('3,-2'),'ruins');
});