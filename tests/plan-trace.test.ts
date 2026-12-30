import test from 'node:test';
import assert from 'node:assert/strict';
import {projectPlan,focusPlan,mixKey} from '../lib/plan-trace.ts';
import {createSharedTowerBattle} from '../lib/tower-shared-battle-v23.ts';
import {towerHeroStart,createTowerRun,chooseTowerRoom} from '../lib/tower-v23.ts';
import {towerOpeningIntent,chooseAIPlan,resolveRound,type SimState} from '../lib/tactics-v22.ts';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {traceTurn,inspectedPlay} from '../lib/turn-trace.ts';
const room=(n=2)=>createSharedTowerBattle((n===2?['oh_tipi','steezo']:PLAYABLE_CHAMPIONS.slice(0,n).map(x=>x.id)).map((id,seat)=>({seat,run:chooseTowerRoom(createTowerRun('FIRE',towerHeroStart(id),n),'floor-1-0')})));
const g=room(),[a,b,z]=g.units;
const move={q:-2,r:0},cast={q:3,r:0},water={unitId:a.id,move,cast,spellId:'water_jet'},fire={unitId:b.id,move:{q:-2,r:1},cast,spellId:'ember'};
const opts={orders:[water,fire],revealed:towerOpeningIntent(g).orders,owned:[a.id],names:{[b.id]:'Piper'}};
test('Guard relays agree for both seats and review while the splash retains its own element',()=>{
 const state=room(),[caster,guard,rival]=state.units,via={q:-1,r:1},target={q:2,r:0};
 delete state.tower.training;state.tower.stage=4;state.tower.formation=1;
 Object.assign(caster,{q:-2,r:0});Object.assign(guard,via);Object.assign(rival,target);
 const orders=[{unitId:caster.id,spellId:'water_jet',cast:target,via},{unitId:guard.id,guard:true}];
 const view=projectPlan(state,{orders,owned:[caster.id],names:{[guard.id]:'Piper'}});
 const other=projectPlan(state,{orders,owned:[guard.id]});
 const plan=focusPlan(view,caster.id);
 assert.deepEqual(plan.contact?.cells,[target]);
 assert.deepEqual(plan.contact?.elements,['fire','water']);
 assert.deepEqual(plan.contact?.carriedBy,[caster.id]);
 assert.deepEqual(plan.contact?.people,[caster.id]);
 assert.deepEqual(plan.contact?.relayIds,[guard.id]);
 assert.equal(plan.contact?.base,undefined);
 assert.equal(plan.contact?.id,'steam');
 assert.deepEqual(focusPlan(other,guard.id).contact,plan.contact,'the Guard can follow the same play without selecting their partner first');
 assert.ok(plan.points.some(p=>p.q===via.q&&p.r===via.r));
 assert.match(plan.card!.help,/Fire from Piper’s Guard.+centre only/);
 assert.match(view.cards.find(c=>c.actor.id===guard.id)!.help,/Fire to Oh Tipi/);
 const end=resolveRound(state,[{orders},{orders:[]}]);
 const trace=traceTurn(state,end,[caster.id],{[guard.id]:'Piper'});
 assert.deepEqual(trace.actors[0].via,via);
 assert.equal(inspectedPlay(trace,guard.id).contact?.id,'steam');
 assert.equal(trace.actors[0].bendNote,plan.card!.actor.bendNote);
 assert.equal(trace.contacts.filter(c=>c.carriedBy?.length).length,1);
 assert.deepEqual(trace.contacts.find(c=>c.carriedBy)?.cells,[target]);
 const withdrawn=projectPlan(state,{orders:orders.slice(0,1),owned:[caster.id]});
 assert.equal(withdrawn.trace.actors[0].carried,undefined);
 assert.ok(!withdrawn.trace.contacts.some(c=>c.carriedBy));
});
test('two drafts show both casters, the exact regions, damage after Guard, and a single bonus',()=>{
 const snapshot=JSON.stringify([g,opts]);
 const v=projectPlan(g,opts),p=focusPlan(v,a.id);
 assert.deepEqual(v.cards.map(c=>[c.actor.label,c.action,c.ready]),[['Oh Tipi','Water Jet',false],['Piper','Ember',false]]);
 assert.equal(p.contact?.name,'Steam');assert.equal(p.contact?.kind,'overlap');
 assert.deepEqual(p.contact.people,[a.id,b.id]);assert.equal(p.cells.length,18);
 assert.ok(p.combo);assert.equal(v.life[z.id].after,0);
 assert.equal(p.impact[0].blocked,5);
 assert.equal(p.count,2);
 const second=focusPlan(v,a.id,undefined,mixKey(v.trace.contacts[1]));
 assert.equal(second.contact?.name,'Hot Spring');assert.equal(second.cells.length,1);
 assert.ok(!second.combo);
 assert.equal(JSON.stringify([g,opts]),snapshot);
});
test('a remote Guard cancels an offer and withdraws its paint immediately',()=>{
 const p=projectPlan(g,{...opts,orders:[water,{unitId:b.id,guard:true}],ready:[1]});
 assert.equal(p.cards[1].action,'Guard');assert.equal(p.cards[1].ready,true);
 assert.ok(!p.trace.contacts.some(c=>c.id==='steam'));
 assert.ok(![...p.marks.values()].some(m=>m.casters.includes(b.id)));
 assert.equal(p.life[z.id].after,1);
 assert.equal(focusPlan(p,a.id).contact,undefined);
 assert.ok(!focusPlan(p,a.id).combo);
});
test('move-only, implicit Guard on Ready, manual Guard and private trials are separate',()=>{
 const partial={...opts,orders:[{unitId:b.id,move:fire.move}]};
 const open=projectPlan(g,partial);
 assert.equal(open.cards[0].action,'Planning');assert.equal(open.cards[1].action,'Move');
 assert.equal(open.cards[1].actor.kind,'wait');assert.equal(open.covered.size,0);
 const sealed=projectPlan(g,{...partial,ready:[1]});
 assert.equal(sealed.cards[1].actor.kind,'guard');assert.deepEqual(sealed.cards[1].actor.release,fire.move);
 const unsealed=projectPlan(g,{...opts,trial:a.id});
 assert.deepEqual(unsealed.cards.map(c=>c.trial),[true,false]);
 assert.ok(!unsealed.cards.some(c=>c.ready));assert.equal(unsealed.uncertain,false);
});
test('no invented opponent Guard or attack and no crit in an open forecast',()=>{
 const publicView=projectPlan(g,{orders:[water],owned:[a.id]});
 assert.ok(publicView.uncertain);assert.equal(publicView.rays.length,0);
 assert.equal(publicView.trace.actors.at(-1)?.kind,'wait');
 assert.equal(publicView.trace.actors.at(-1)?.blocked,0);
 assert.equal(publicView.life[z.id].after,0);
 const sealed=resolveRound(g,[{orders:[water]},{orders:[]}],{preview:true});
 assert.equal(sealed.units.at(-1)?.hp,1);
});
test('a revealed opposing shot stops both rays and removes the original target footprints',()=>{
 const v=projectPlan(g,{...opts,orders:[water],revealed:[{unitId:z.id,spellId:'ember',cast:move}]});
 const p=focusPlan(v,a.id);
 assert.equal(p.contact?.kind,'flight');assert.equal(p.cells.length,7);
 assert.deepEqual(p.contact.meeting,v.rays[0].to);assert.equal(p.combo,false);
 assert.equal(v.marks.size,7);
 for(const actor of p.actors){
  assert.deepEqual(actor.stop,p.contact.meeting);assert.equal(actor.area.length,0);
  assert.equal(actor.after,actor.before);
 }
 assert.ok(!v.marks.has('3,0'));
});
test('competing landings report a block and show only a legally released spell',()=>{
 const v=projectPlan(g,{...opts,orders:[water,{...fire,move}]});
 assert.ok(v.cards.some(c=>c.warning==='Move blocked'));
 const stopped=v.cards.filter(c=>c.actor.kind==='fizzle');
 assert.ok(stopped.length>0);
 for(const c of stopped)assert.ok(![...v.marks.values()].some(m=>m.casters.includes(c.actor.id)));
});
test('all seats agree on the volley when sealed, including crowded rooms and name collisions',()=>{
 for(let n=2;n<=8;n++){
  const battle:SimState=room(n);
  const own=chooseAIPlan(battle,0),foe=towerOpeningIntent(battle);
  const sealed=resolveRound(battle,[own,foe],{preview:true});
  for(let seat=0;seat<n;seat++){
   const id=battle.units[seat].id;
   const v=projectPlan(battle,{orders:own.orders,owned:[id],revealed:foe.orders,ready:Array.from({length:n},(_,i)=>i),names:Object.fromEntries(battle.units.map(u=>[u.id,'Same']))});
   assert.deepEqual(v.after.lastResolution,sealed.lastResolution);
   assert.deepEqual(v.trace.contacts,traceTurn(battle,sealed,[id]).contacts);
   assert.ok(v.cards.every(c=>c.ready));assert.equal(v.cards[0].actor.id,id);
   assert.equal(new Set(v.cards.map(c=>c.actor.label)).size,n);
   for(const c of v.cards)assert.equal(focusPlan(v,id,c.actor.id).focus,c.actor.id);
  }
 }
});
