import test from 'node:test';
import assert from 'node:assert/strict';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {towerHeroStart,createTowerRun,towerBattleConfig,chooseTowerRoom,createTowerSession,restoreTowerSession} from '../lib/tower-v23.ts';
import {createTowerBattle,resolveRound,scoutEnemy,chooseAIPlan,legalCasts,legalMoves,orderAP,movementAP,validatePlan,restoreSimState,strikeChoices,castAvailability} from '../lib/tactics-v22.ts';
import {staminaLeft,staminaProfile,spellAP,stepAP,staminaNext,actionAP} from '../lib/tower-stamina.ts';
import {readScouts,scoutReports} from '../lib/tower-battle-scout.ts';
const start=(id='oh_tipi')=>chooseTowerRoom(createTowerRun('FIRE',towerHeroStart(id)),'floor-1-0');
const game=(id?:string)=>createTowerBattle(towerBattleConfig(start(id)));
const empty={orders:[]};
const point=(p:{q:number;r:number})=>({q:p.q,r:p.r});
test('all champions can scout, step and cast on the first turn and pay only once',()=>{
 for(const hero of PLAYABLE_CHAMPIONS){
  const g=game(hero.id),[u,e]=g.units,ap=staminaProfile(u);
  const probed=scoutEnemy(g,u.id,e.id,empty);
  const move=point(legalMoves(probed,u.id).find(m=>movementAP(probed,u,m)===1)!);
  const spellId=u.loadout[0],cast=point(legalCasts(probed,u.id,move,spellId)[0]);
  const order={unitId:u.id,move,cast,spellId};
  assert.equal(staminaLeft(u),ap.max);
  assert.equal(staminaLeft(probed.units[0]),ap.max-1);
  assert.equal(probed.units[0].flux,u.flux);
  assert.equal(probed.round,g.round);
  assert.equal(orderAP(probed,u,order),1+spellAP(spellId));
  assert.deepEqual(validatePlan(probed,0,{orders:[order]}).orders[0],order);
  assert.throws(()=>scoutEnemy(probed,u.id,e.id,empty),/One scout/);
  const after=resolveRound(probed,[{orders:[order]},chooseAIPlan(probed,1)]);
  assert.equal(after.units[0].stamina,Math.min(ap.max,ap.max-2-spellAP(spellId)+ap.refresh),hero.id);
  assert.equal(after.units[0].scouted,undefined);
  assert.equal(after.round,2);
  assert.doesNotThrow(()=>scoutEnemy(after,u.id,e.id,empty));
 }
});
test('restoring the first turn preserves scout, cost and draft, old saves get full stamina',()=>{
 const run=start(),g=game(),[u,e]=g.units,plan={orders:[{unitId:u.id,guard:true}]};
 const paid=scoutEnemy(g,u.id,e.id,plan);
 const session=restoreTowerSession(JSON.stringify(createTowerSession(run,paid,plan)));
 assert.deepEqual(session.plan,plan);assert.deepEqual(session.battle,paid);
 const legacy=structuredClone(g);for(const unit of legacy.units)delete unit.stamina;
 assert.deepEqual(restoreSimState(legacy),g);
 const bad=structuredClone(paid);bad.units[0].stamina=99;assert.throws(()=>restoreSimState(bad),/stamina/);
 assert.throws(()=>scoutEnemy(g,e.id,u.id,empty));
 assert.throws(()=>scoutEnemy(g,u.id,u.id,empty));
});
test('AP is reserved from the actual path and draft. Guard and cheap fallback remain legal.',()=>{
 const g=game(),[u,e]=g.units;u.stamina=3;
 const far=point(legalMoves(g,u.id).find(p=>movementAP(g,u,p)===2)!);
 const spellId=u.loadout[0],cast=point(legalCasts(g,u.id,undefined,spellId)[0]);
 assert.equal(castAvailability(g,u.id,spellId,false,far).available,false);
 assert.equal(legalCasts(g,u.id,far,spellId).length,0);
 assert.throws(()=>validatePlan(g,0,{orders:[{unitId:u.id,spellId,cast,move:far}]}),/AP/);
 const short=point(legalMoves(g,u.id).find(p=>movementAP(g,u,p)===1)!);
 assert.throws(()=>scoutEnemy(g,u.id,e.id,{orders:[{unitId:u.id,move:short,cast,spellId}]}),/1 AP/);
 const p=scoutEnemy(g,u.id,e.id,empty);
 assert.equal(staminaLeft(p.units[0]),2);
 assert.ok(legalCasts(p,u.id,undefined,spellId).length);
 assert.equal(strikeChoices(p,u.id,far).length,0);
 const next=resolveRound(p,[empty,empty]);
 assert.equal(next.units[0].stamina,5);
 assert.equal(next.units[0].scouted,undefined);
 assert.equal(actionAP({strike:e.id}),1);
 assert.equal(spellAP('mend'),2);assert.equal(spellAP('ember',true),1);
 assert.equal(staminaNext(u,0),6);assert.equal(stepAP(u,3),1);assert.equal(stepAP(u,4),2);
});
test('the scouted cast is the sealed order, with an intercept where the two shots meet',()=>{
 const first=game(),g=resolveRound(first,[empty,empty]),[u,e]=g.units;
 const paid=scoutEnemy(g,u.id,e.id,empty),ai=chooseAIPlan(paid,1);
 const enemy=ai.orders[0],reports=[{seat:0,order:enemy}];
 assert.ok(enemy.cast);assert.deepEqual(readScouts(paid,[],[]).cards,[]);
 const intel=readScouts(paid,reports,[]);
 assert.equal(intel.cards[0].spell?.id,enemy.spellId);
 assert.ok(intel.marks.get(u.q+','+u.r)?.danger);
 const shot={unitId:u.id,spellId:u.loadout[0],cast:{q:-1,r:0}};
 const preview=readScouts(paid,reports,[shot],u.id);
 const after=resolveRound(paid,[{orders:[shot]},ai]);
 assert.ok(preview.meeting);
 assert.deepEqual(preview.meeting.meeting,after.lastResolution.find(evt=>evt.kind==='clash')?.meeting);
 assert.equal(preview.mixture?.id,'steam');
});

test('movement, spell and target share only their purchased fact, including a stationary guard',()=>{
 const g=game(),[u,e]=g.units;
 const at={q:u.q,r:u.r},move={q:e.q-1,r:e.r},spellId=e.loadout[0],unitId=e.id;
 const ai={orders:[{unitId,move,spellId,cast:at}]};
 for(const mode of ['move','spell','aim','full'] as const){
  const before=staminaLeft(u),after=scoutEnemy(g,u.id,e.id,empty,mode);
  const reports=scoutReports(after,ai),intel=readScouts(after,reports,[]);
  assert.equal(staminaLeft(after.units[0]),before-(mode==='full'?2:1));
  assert.deepEqual(restoreSimState(JSON.parse(JSON.stringify(after))),after);
  if(mode==='full'){assert.deepEqual(reports,[{seat:0,order:ai.orders[0]}]);continue}
  assert.deepEqual(reports,[{seat:0,mode,order:{unitId,...(mode==='move'?{move}:{})},
   ...(mode==='spell'?{spellId}:mode==='aim'?{target:at}:{})}]);
  assert.equal(intel.cards[0].spell?.id,mode==='spell'?spellId:undefined);
  assert.equal(intel.steps.length,Number(mode==='move'));assert.equal(intel.rays.length,0);
  assert.equal(intel.marks.size,Number(mode==='aim'));assert.equal(intel.meeting,undefined);
  const guard=readScouts(after,scoutReports(after,{orders:[{unitId,guard:true}]}),[]).cards[0];
  assert.equal(guard.label,mode==='aim'?'No target':mode==='move'?'Stays':'Guard');
 }
});
test('full scouting cannot displace an existing action, change rival intent, or repeat next to a partial',()=>{
 const g=game(),[u,e]=g.units;delete g.tower.training;
 const before=chooseAIPlan(g,1);
 for(const mode of ['full','move','spell','aim'] as const){
  const paid=scoutEnemy(g,u.id,e.id,empty,mode);
  assert.deepEqual(chooseAIPlan(paid,1),before);
  assert.throws(()=>scoutEnemy(paid,u.id,e.id,empty,'assist'),/One scout/);
  const after=resolveRound(paid,[empty,before]);
  assert.ok(after.units.every(u=>!u.scouted&&!u.scoutMode));
 }
 assert.throws(()=>scoutEnemy(g,u.id,e.id,empty,'assist'),/partial/);
 assert.throws(()=>scoutEnemy(g,u.id,e.id,empty,'cheap' as never),/option/);
 const spellId=u.loadout[0];u.stamina=spellAP(spellId)+1;
 const draft={orders:[{unitId:u.id,spellId,cast:point(legalCasts(g,u.id,undefined,spellId)[0])}]};
 assert.throws(()=>scoutEnemy(g,u.id,e.id,draft,'full'),/2 AP/);
 assert.throws(()=>scoutEnemy(g,u.id,e.id,draft),/2 AP/);
 const paid=scoutEnemy(g,u.id,e.id,draft,'aim');
 assert.deepEqual(validatePlan(paid,0,draft),draft);
 assert.throws(()=>restoreSimState({...paid,units:paid.units.map((a,i)=>i?a:{...a,scoutMode:'assist'})}));
});
