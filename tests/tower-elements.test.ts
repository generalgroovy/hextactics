import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';
import * as A from '../lib/tactics-v22.ts';
import {createSharedTowerBattle} from '../lib/tower-shared-battle-v23.ts';
import {towerPreviewRules} from '../lib/tower-preview-v45.ts';
import {targetImpactPreview} from '../lib/target-impact-v41.ts';
import {fieldChanges} from '../lib/field-change-v44.ts';
import {REACTIONS,combinationFor} from '../lib/element-rules.ts';
import {fieldAnswer,fieldCounter,fieldHint,towerRule,towerEffects} from '../lib/tower-elements.ts';
import {staminaProfile} from '../lib/tower-stamina.ts';

function open(){
 const squad=['oh_tipi','steezo','wa_bidi','oll_i'].map((h,seat)=>({seat,run:T.chooseTowerRoom(T.createTowerRun('FIRE',T.towerHeroStart(h)),'floor-1-0')}));
 const g=createSharedTowerBattle(squad);
 delete g.tower.training;
 g.units.at(-1)!.hp=8;
 return g;
}
const idle={orders:[]};
const point=(q:number,r=0)=>({q,r});
const field=(g:A.SimState,q:number,...mix:A.Element[])=>{
 const c=A.getCell(g,q,0)!;
 return Object.assign(c,A.previewField(c,mix));
};
function release(g:A.SimState,spellId:string,seat=0,at=point(1)){
 const u=g.units[seat];
 const plan={orders:[{unitId:u.id,spellId,cast:at}]};
 const preview=targetImpactPreview({...g,rulesVersion:20} as unknown as Parameters<typeof targetImpactPreview>[0],0,plan,u.id,spellId,at,{rules:towerPreviewRules(g)});
 return {preview,after:A.resolveRound(g,[plan,idle])};
}
test('all 57 mixtures resolve in any order, with distinct effects, a response and a finite lifetime',()=>{
 const keys=new Set<string>(),replies=new Set<string>();
 for(const recipe of REACTIONS){
  const g=open(),tile=field(g,-3,...[...recipe.elements].reverse());
  assert.equal(tile.terrain,recipe.id);
  const fx=towerEffects(tile,A.fieldEffects(tile));
  const signature=JSON.stringify(Object.entries(fx).sort());
  assert.ok(!keys.has(signature),recipe.name);keys.add(signature);
  assert.ok(fieldCounter(recipe.id).length>18);replies.add(fieldCounter(recipe.id));
  const next=fieldAnswer(recipe);
  if(recipe.elements.length===2){
   assert.ok(next);assert.equal(next.mix.elements.length,3);
   assert.equal(A.previewField(tile,[next.element]).terrain,next.mix.id);
   assert.ok(fieldHint(recipe.id).includes(next.mix.name));
  }
  tile.well=false;
  g.units[0].hp=4;g.units[0].flux=0;
  const after=A.resolveRound(g,[idle,idle]);
  const final=after.units[0],expected=4+(fx.heal??0)-Number(fx.hazard==='always'||fx.exposure==='cold');
  assert.equal(final.hp,expected,recipe.id);
  assert.equal(final.flux,3+(fx.flux??0),recipe.id);
  for(const s of fx.statuses??[])assert.equal(final.statuses[s.id]?.turns,s.turns,recipe.id);
  assert.equal(A.getCell(after,-3,0)!.ttl,fx.consume?undefined:1,recipe.id);
  const expired=A.resolveRound(after,[idle,idle]);
  assert.equal(A.getCell(expired,-3,0)!.ttl,undefined);
 }
 assert.equal(keys.size,57);assert.equal(replies.size,57);
});
test('a steam screen allows aiming at the front edge and blocks shooting through it until transformed',()=>{
 const g=open(),hero=g.units[0];
 const can=(q:number)=>A.legalCasts(g,hero.id,undefined,'water_jet').some(p=>p.q===q&&!p.r);
 assert.ok(can(2));field(g,0,'fire','water');assert.ok(can(0));assert.ok(!can(2));
 field(g,0,'air');assert.ok(can(2));assert.equal(A.getCell(g,0,0)?.terrain,'geyser');
});
test('Magma dissolves cairns but not ruins and cannot open a shot retroactively',()=>{
 const g=open(),tile=field(g,0,'earth');tile.barrier=2;
 assert.ok(!A.legalCasts(g,g.units[0].id,undefined,'ember').some(p=>p.q===1&&!p.r));
 const {after}=release(g,'ember',0,point(0));
 assert.equal(A.getCell(after,0,0)?.terrain,'magma');assert.equal(A.getCell(after,0,0)?.barrier,undefined);
 assert.ok(after.lastResolution.some(e=>e.text.includes('melts')));
});
test('Quagmire blocks a forced move immediately. A different recipe frees the landing',()=>{
 const g=open(),enemy=g.units.at(-1)!;Object.assign(enemy,point(1));field(g,1,'earth');
 const {after,preview}=release(g,'undertow');
 assert.equal(after.units.at(-1)!.q,1);assert.ok(after.units.at(-1)!.statuses.wet);
 assert.ok(preview!.targets.find(t=>t.id===enemy.id)?.displacement?.anchored);
 const pull={orders:[{unitId:g.units[0].id,spellId:'undertow',cast:point(1)}]};
 const incoming={orders:[{unitId:enemy.id,spellId:'ember',cast:point(5)}]};
 const pinned=A.resolveRound(g,[pull,incoming]);
 assert.equal(pinned.units.at(-1)!.q,1);assert.ok(pinned.lastResolution.some(e=>e.text.includes('Quagmire holds')));
 field(g,1,'air');
 const second=release(g,'undertow');
 assert.equal(A.resolveRound(g,[pull,incoming]).units.at(-1)!.q,0);
 assert.equal(second.after.units.at(-1)!.q,1); // Guard also resists one pull.
 assert.equal(second.preview!.targets.find(t=>t.id===enemy.id)?.displacement?.withoutGuard.landing.q,0);
});
test('Mirrorwater cleans Burn. Backdraft burns stationary people and singes arrivals only',()=>{
 const g=open();g.units[0].hp=4;g.units[0].statuses.burn={power:1,turns:2};
 field(g,-3,'water','light');
 const a=A.resolveRound(g,[idle,idle]).units[0];
 assert.equal(a.hp,5);assert.ok(a.statuses.wet);assert.ok(!a.statuses.burn);
 const h=open();field(h,-3,'fire','dark');field(h,-2,'fire','dark');
 const wait=A.resolveRound(h,[idle,idle]),step=A.resolveRound(h,[{orders:[{unitId:h.units[0].id,move:point(-2)}]},idle]);
 assert.equal(wait.units[0].hp,8);assert.ok(wait.units[0].statuses.burn);assert.equal(step.units[0].hp,7);
});
test('formation shock only taxes adjacent allies on the first Arcstorm hit',()=>{
 const g=open();g.units[0].flux=0;
 field(g,-3,'air').well=false;
 const shock=release(g,'ember',1,point(-2)).after;
 assert.equal(A.getCell(shock,-3,0)?.terrain,'arcstorm');
 assert.equal(shock.units[0].flux,2);assert.ok(shock.lastResolution.some(e=>e.text.includes('beside an ally')));
 const refreshed=A.resolveRound(shock,[idle,idle]);
 assert.equal(refreshed.units[0].flux,5);
});
test('Penumbra rewards an occupied landing, never above the personal cap',()=>{
 const g=open(),u=g.units[0];u.stamina=3;field(g,-3,'light','dark');
 const {after}=release(g,'water_jet');
 assert.equal(after.units[0].stamina,5);
 const next=A.resolveRound(after,[idle,idle]);assert.equal(next.units[0].stamina,staminaProfile(u).max);
});
test('boosted range is measured from the release tile. Shadowdraft removes the downhill bonus',()=>{
 const g=open(),u=g.units[0],spell=A.battleSpell(g,u.id,'water_jet'),target=A.getCell(g,3,0)!;
 assert.equal(A.spellRange(u,spell,field(g,-3,'light','air'),target),6);
 const shadow=field(g,-2,'dark','air');shadow.height=1;
 assert.equal(A.spellRange(u,spell,shadow,target),5);
 assert.equal(A.spellRange(u,spell,{...shadow,terrain:'plain'},target),6);
});
test('Shield breaking and immediate Crystal Prism cover agree with Guard preview',()=>{
 for(const element of ['air','light'] as const){
  const g=open(),enemy=g.units.at(-1)!;Object.assign(enemy,point(1));enemy.statuses.ward={turns:1,power:2};
  field(g,1,element);
  const {after,preview}=release(g,'stone',3);
  const hit=after.lastResolution.find(e=>e.kind==='damage'&&e.unitId===enemy.id)!;
  assert.equal(preview!.targets.find(t=>t.id===enemy.id)?.damage.min,hit.amount);
  if(element==='air')assert.ok(after.lastResolution.some(e=>e.text.includes('bypasses')));
  else assert.ok(after.units.at(-1)!.statuses.ward);
 }
});
test('adding a third element replaces the old field even when both slide',()=>{
 const g=open(),ice=field(g,1,'dark','water');
 const air=A.previewField(ice,['air']),sun=A.previewField(ice,['light']);
 assert.ok(air.ice&&!sun.ice);assert.equal(fieldChanges([ice],[air])[0].before,'Black Ice');
 assert.equal(fieldChanges([ice],[air])[0].after,'Rimeveil');assert.equal(fieldChanges([ice],[sun])[0].after,'Moonwell');
 assert.equal(combinationFor(['light','dark','water','earth'])!.mechanics.cleanse,true);
 assert.match(towerRule('black_ice'),/Rooted/);
});

test('one path offers a third recruit, the other prices its training, and returning saves retain the offer',()=>{
 let run=T.createTowerRun('FIRE',T.towerHeroStart());
 const clear=(id:string)=>{
  run=T.chooseTowerRoom(run,id);
  let b=T.createTowerSession(run).battle!;
  while(b.winner===null){
   assert.ok(b.round<=14);
   b=A.resolveRound(b,[A.chooseAIPlan(b,0),A.chooseAIPlan(b,1)]);
  }
  assert.equal(b.winner,0);
  run=T.finishTowerBattle(run,b);
 };
 clear('floor-1-0');
 run=T.claimTowerReward(run,T.towerRewardChoices(run)[0].id);
 const elite=T.towerRoomChoices(run).find(room=>room.kind==='elite')!;
 clear(elite.id);
 const options=T.towerRewardChoices(run);
 assert.equal(options.length,3);
 run=T.claimTowerReward(run,options[0].id);
 const rooms=T.towerRoomChoices(run);
 const event=T.chooseTowerRoom(run,rooms.find(r=>r.kind==='event')!.id);
 assert.equal(event.party[0].hp,run.party[0].hp-2);
 assert.ok(T.towerRewardChoices(event).some(p=>p.kind==='train'));
 const camp=T.chooseTowerRoom(run,rooms.find(r=>r.kind==='camp')!.id);
 const offers=T.towerRewardChoices(camp),hire=offers.find(p=>p.kind==='recruit')!;
 assert.ok(hire.actor?.creatureId);
 assert.deepEqual(T.towerRewardChoices(T.restoreTowerSession(JSON.parse(JSON.stringify(T.createTowerSession(camp)))).run),offers);
 const joined=T.claimTowerReward(camp,hire.id);
 assert.equal(joined.party.length,3);assert.equal(joined.floor,4);
 assert.ok(joined.learnedSpells.includes(hire.actor!.loadout[0]));
});
test('Solar Flare grants Clarity and removes existing Wither',()=>{
 const g=open(),u=g.units[0];u.hp=4;u.statuses.wither={turns:2,power:1};
 field(g,-3,'fire','light');
 const next=A.resolveRound(g,[idle,idle]);
 assert.ok(!next.units[0].statuses.wither);
 assert.ok(next.units[0].statuses.clarity);
 assert.ok(next.lastResolution.some(e=>e.text.includes('Solar Flare clears Wither')));
});

