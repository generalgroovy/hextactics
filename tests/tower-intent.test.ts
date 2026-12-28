import test from 'node:test';
import assert from 'node:assert/strict';
import {createTowerRun,chooseTowerRoom} from '../lib/tower-v23.ts';
import {createSharedTowerBattle} from '../lib/tower-shared-battle-v23.ts';
import {towerIntent} from '../lib/tower-intent.ts';
import {resolveRound,restoreSimState,legalMoves,validatePlan} from '../lib/tactics-v22.ts';
import {towerOpposition} from '../lib/tower-squad-plan.ts';

const create=(n:number)=>createSharedTowerBattle(Array.from({length:n},(_,seat)=>({
 seat,run:chooseTowerRoom(createTowerRun('TOWER8','steam',n,(seat%3) as 0|1|2),'floor-1-0')
})));
const queue=(water:{q:number;r:number},fire:{q:number;r:number})=>({orders:[
 {unitId:'seat-0:hero',spellId:'water_jet',cast:water},
 {unitId:'seat-1:hero',spellId:'ember',cast:fire}
]});

test('projected interception replaces both impact areas and agrees with the resolved board',()=>{
 const game=create(2),plan=queue({q:-7,r:-1},{q:-7,r:0}),before=JSON.stringify(game);
 const preview=towerIntent(game,plan);
 assert.equal(JSON.stringify(game),before);
 assert.equal(preview.clashes.length,1);
 assert.equal(preview.marks.size,7);
 assert.equal(preview.marks.get('-5,0')?.meeting,true);
 assert.equal(preview.marks.get('-5,0')?.name,'Steam');
 assert.equal(preview.marks.get('-5,0')?.rule,'Half spell damage · Wet');
 assert.equal(preview.marks.has('-7,0'),false);
 const next=resolveRound(game,[plan,{orders:[]}]);
 const actual=next.cells.filter(c=>c.terrain==='steam').map(c=>c.q+','+c.r).sort();
 assert.deepEqual(actual,[...preview.marks].filter(([,m])=>m.name==='Steam').map(([k])=>k).sort());
});
test('a joint target mixes the footprints without inventing an interception',()=>{
 const game=create(2),plan=queue({q:0,r:0},{q:0,r:0});
 const preview=towerIntent(game,plan);
 assert.equal(preview.clashes.length,0);
 assert.equal(preview.marks.size,19);
 const middle=preview.marks.get('0,0')!;
 assert.deepEqual(middle.casters,['seat-0:hero','seat-1:hero']);
 assert.equal(middle.name,'Steam');
 assert.equal(middle.center,true);
 assert.ok(preview.rows.every(r=>r.action.includes('19 hexes')));
 const solo=towerIntent(game,{orders:plan.orders.slice(0,1)});
 assert.notEqual(solo.marks.get('0,0')?.name,'Steam');
});
test('a double booked landing warns both teammates before they lock',()=>{
 const game=create(2),ids=['seat-0:hero','seat-1:hero'];
 const target=legalMoves(game,ids[0]).find(p=>legalMoves(game,ids[1]).some(x=>x.q===p.q&&x.r===p.r)&&!game.units.some(u=>u.q===p.q&&u.r===p.r))!;
 assert.ok(target);
 const preview=towerIntent(game,{orders:ids.map(unitId=>({unitId,move:{q:target.q,r:target.r}}))});
 assert.equal(preview.rows.length,2);
 assert.ok(preview.rows.every(r=>r.risk==='Blocked move'));
});
test('seven and eight squads start together and opposition can play legal, repeatable turns',()=>{
 for(const size of [7,8]){
  const game=create(size);
  const squad=game.units.filter(u=>u.owner===0);
  for(let i=0;i<squad.length;i+=2){
   const a=squad[i],b=squad[i+1];
   assert.ok(Math.max(Math.abs(a.q-b.q),Math.abs(a.r-b.r),Math.abs(a.q+a.r-b.r-b.q))<=3);
  }
  const plan=towerOpposition(game);
  assert.deepEqual(towerOpposition(game),plan);
  assert.ok(plan.orders.some(o=>o.cast));
  assert.doesNotThrow(()=>validatePlan(game,1,plan));
  const next=resolveRound(game,[{orders:[]},plan]);
  assert.deepEqual(restoreSimState(next),next);
  assert.doesNotThrow(()=>validatePlan(next,1,towerOpposition(next)));
 }
});
