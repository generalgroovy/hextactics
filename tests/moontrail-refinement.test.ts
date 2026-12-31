import {duetExample,previewTrail,phaseOrder,interceptExample} from '../lib/trail-guidance.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {CHAMPIONS, getSpell, battleSpell, endgameForecast, validatePlan, legalMoves} from '../lib/tactics-v18.ts';
import {startTrail, takeTrail, trailTurn, studyKit, restoreTrail, trailLesson, trailIntent} from '../lib/moontrail.ts';
import {newDraft, editOrder, restoreEdit, planLanding, previewStep, statusGains, ringWarning, spellHint, spellLine, type Edit} from '../lib/duel-planning.ts';

test('all champions get four different compatible lessons, one optional swap per camp, no extra slots',()=>{
  for(let i=0;i<CHAMPIONS.length;i+=2){
    // With an odd roster, give the final champion a real second player too.
    const pair=[CHAMPIONS[i].id,CHAMPIONS[(i+1)%CHAMPIONS.length].id];
    let trail=startTrail('LESSON'+i,pair);
    const seen=[new Set<string>(),new Set<string>()];
    for(let depth=0;depth<4;depth++){
      assert.equal(trailLesson(trail,0),undefined);
      trail.battle.winner=0;
      const slots=[0,1].map(seat=>{
        const offer=trailLesson(trail,seat)!;
        assert.ok(offer && !seen[seat].has(offer.spell.id));
        seen[seat].add(offer.spell.id);
        const unit=trail.battle.units[seat];
        assert.ok(!unit.loadout.includes(offer.spell.id));
        const slot=offer.choices.indexOf(true);
        assert.ok(slot>=0);
        const kit=studyKit(trail,seat,slot);
        assert.ok(kit.some(id=>getSpell(id).damage>0));
        assert.deepEqual(kit,unit.loadout.map((id,j)=>j===slot?offer.spell.id:id));
        assert.throws(()=>studyKit(trail,seat,4));
        for(const [j,allowed] of offer.choices.entries())if(!allowed)assert.throws(()=>studyKit(trail,seat,j));
        return slot;
      });
      const keep=takeTrail(trail,0);
      assert.deepEqual(keep.battle.units.slice(0,2).map(u=>u.loadout),trail.battle.units.slice(0,2).map(u=>u.loadout));
      const next=takeTrail(trail,depth%2,slots);
      for(const seat of [0,1]){
        assert.deepEqual(next.battle.units[seat].loadout,studyKit(trail,seat,slots[seat]));
        assert.deepEqual(next.battle.units[seat].affinities,trail.battle.units[seat].affinities);
      }
      trail=restoreTrail(JSON.parse(JSON.stringify(next)));
    }
    trail.battle.winner=0;
    assert.equal(trailLesson(trail,0),undefined);
  }
});

test('the first Moon lesson includes a spell seen on the defeated team, legal swaps survive a cast and restore',()=>{
  const trail=startTrail('MOON',['anh_kaah','crokeh_taas']);
  trail.battle.winner=0;
  const offered=trailLesson(trail,0)!;
  assert.equal(offered.mentor,'Ba Djoh');
  assert.equal(offered.spell.name,'Stoneheart');
  const next=takeTrail(trail,0,[1,null]);
  const unit=next.battle.units[0];
  const plan={orders:[{unitId:unit.id,spellId:offered.spell.id,cast:{q:unit.q,r:unit.r}}]};
  assert.doesNotThrow(()=>validatePlan(next.battle,0,plan));
  assert.deepEqual(restoreTrail(trailTurn(next,plan)).battle.units[0].loadout,unit.loadout);
});

test('camp and battle compare the same scaled wards and actual area of effect',()=>{
  const trail=startTrail('MOON',['anh_kaah','crokeh_taas']);
  trail.battle.winner=0;
  const unit=trail.battle.units[0];
  const bulwark=battleSpell(trail.battle,unit.id,unit.loadout[1]);
  const offer=trailLesson(trail,0)!.spell;
  assert.match(spellLine(bulwark),/Ward 4/);
  assert.match(spellLine(offer),/Ward 1/);
  assert.match(spellHint(offer),/19-hex burst/);
  assert.match(spellHint(offer),/1 round to recharge/);
  assert.match(spellHint(offer),/\+1 centre healing/);
  assert.doesNotMatch(spellHint(offer),/One precise hex/);
  const next=takeTrail(trail,0,[1,null]);
  assert.equal(spellHint(offer),spellHint(battleSpell(next.battle,unit.id,offer.id)));
  assert.match(spellHint(getSpell('gust')),/One precise hex/);
});

test('hovered landings preserve a legal order and warn if the landing cancels an aim',()=>{
  const trail=startTrail('MOON',['anh_kaah','crokeh_taas']);
  const state=trail.battle,unit=state.units[0];
  const old={unitId:unit.id,spellId:'signature_anh_kaah',cast:{q:-1,r:0}};
  const rivals=trailIntent(state);
  let kept=0,dropped=0;
  for(const target of legalMoves(state,unit.id)){
    const order=planLanding(state,unit,target,old);
    const next=trailTurn(trail,{orders:[order]},rivals).battle;
    const message=previewStep(state,next,order,old,1);
    if(order.spellId){kept++;assert.deepEqual(order.cast,old.cast)}
    else{dropped++;assert.match(message.text,/Drops Moonveil/)}
    assert.ok(message.text.includes(next.units[0].hp===0?'KO':'HP'));
    assert.equal(message.blocked,!!order.move&&!next.lastResolution.some(e=>e.unitId===unit.id&&e.kind==='move'));
  }
  assert.ok(kept>0&&dropped>0);
  const withStatus=structuredClone(unit);
  withStatus.statuses.burn={power:1,turns:1};
  assert.deepEqual(statusGains(unit,withStatus).map(s=>s.id),['burn']);
});

test('undo and redo restore the acting champion, roll back one change and never carry into the next round',()=>{
  const fresh=newDraft('room/1');
  const a:Edit={orders:[],hero:'a',mode:'move'};
  const first=editOrder(fresh,a,{unitId:'a',guard:true});
  const b:Edit={orders:first.orders,hero:'b',mode:'choose',spell:'ember'};
  const second=editOrder(first,b,{unitId:'b',guard:true});
  const now:Edit={orders:second.orders,hero:'a',mode:'choose'};
  const back=restoreEdit(second,now,'undo')!;
  assert.deepEqual(back.restored,b);
  assert.deepEqual(back.draft.orders,first.orders);
  assert.deepEqual(restoreEdit(back.draft,b,'redo')!.draft.orders,now.orders);
  assert.equal(editOrder(back.draft,b,null).redo.length,0);
  assert.equal(restoreEdit(newDraft('room/2'),a,'undo'),undefined);
});

test('each ring change is shown before it lands and the last safe hex is named',()=>{
  const state=startTrail('MOON',['anh_kaah','crokeh_taas']).battle;
  const warning=(round:number)=>ringWarning(endgameForecast({...state,round}),state.boardRadius);
  assert.equal(warning(1),'');
  assert.match(warning(6),/Amber.*1 HP next/);
  assert.match(warning(8),/Red.*1 HP.*Amber.*2 HP/);
  assert.match(warning(10),/only F6/);
  assert.match(warning(11),/8 HP outside F6/);
});

test('after a contested spring the healthier pair can cover it instead of bouncing again',()=>{
  const state=startTrail('MOON',['anh_kaah','crokeh_taas']).battle;
  state.round=9;
  const spring={q:0,r:0};
  const [a,b,c,d]=state.units;
  Object.assign(a,{q:-1,r:0,hp:3});
  Object.assign(b,{hp:0});
  Object.assign(c,{q:1,r:0,hp:4});
  Object.assign(d,{hp:0});
  state.lastResolution=[a,c].map(u=>({kind:'bounce',unitId:u.id,to:spring,text:'Blocked'}));
  const before=structuredClone(state);
  const attackers=trailIntent(state);
  const allies=trailIntent(state,0);
  assert.doesNotThrow(()=>validatePlan(state,1,attackers));
  assert.notDeepEqual(attackers.orders[0].move,spring);
  assert.deepEqual(allies.orders[0].move,spring);
  assert.deepEqual(state,before);
  Object.assign(c,spring);
  state.round=11;
  assert.equal(trailIntent(state).orders[0].move,undefined);
});

test('duet suggestions prime and complete a real Steam duet from separate aims without changing a partner’s order',()=>{
  const trail=startTrail('FIRE1',['oh_tipi','steezo']);
  const [a,b]=trail.battle.units;
  const before=structuredClone(trail),enemy=trailIntent(trail.battle);
  const first=duetExample(trail,enemy,a.id,[])!;
  assert.ok(first);
  const one=previewTrail(trail,[first],enemy);
  assert.equal(one.duet,false);
  assert.equal(one.spring.get(a.id),'water');
  const unedited=structuredClone(first);
  const second=duetExample(trail,enemy,b.id,[first])!;
  assert.ok(second);
  assert.deepEqual(first,unedited);
  assert.notDeepEqual(first.cast,second.cast);
  const orders=[first,second],two=previewTrail(trail,orders,enemy);
  assert.equal(two.duet,true);
  assert.equal(two.field?.id,'steam');
  assert.equal(two.spring.get(b.id),'fire');
  assert.deepEqual(two.battle,trailTurn(trail,{orders},enemy).battle);
  assert.ok(two.battle.lastResolution.some(e=>e.text.startsWith('Spring duet')));
  assert.deepEqual(trail,before);
  assert.equal(duetExample(trail,enemy,b.id,[first],'water_jet'),undefined);
  b.hp=0;
  assert.equal(duetExample(trail,enemy,a.id,[]),undefined);
});

test('the duet readout respects a projectile stopped short of the spring and ignores duplicate elements',()=>{
  const trail=startTrail('MOON',['anh_kaah','crokeh_taas']);
  const [a,b]=trail.battle.units;
  const shots=[a,b].map(u=>({unitId:u.id,spellId:'radiant_bolt',cast:{q:0,r:0}}));
  const clear=previewTrail(trail,shots,{orders:[]});
  assert.equal(clear.spring.size,2);
  assert.equal(clear.duet,false);
  const clash=previewTrail(trail,shots,trailIntent(trail.battle));
  assert.ok(clash.battle.lastResolution.some(e=>e.kind==='clash'));
  assert.ok(clash.spring.size<2);
  assert.equal(clash.duet,false);
});

test('portrait captions reveal movement, aim, collision and health in their own phases',()=>{
  const trail=startTrail('MOON',['anh_kaah','crokeh_taas']);
  const before=trail.battle;
  const [muun,crokeh,rival]=before.units;
  const {battle}=trailTurn(trail,{orders:[
    {unitId:muun.id,spellId:'signature_anh_kaah',cast:{q:-1,r:0}},
    {unitId:crokeh.id,spellId:'signature_crokeh_taas',cast:{q:0,r:0}},
  ]},trailIntent(before));
  assert.equal(phaseOrder(battle,muun.id,'move'),undefined);
  assert.match(phaseOrder(battle,rival.id,'move')!,/ → F6$/);
  assert.equal(phaseOrder(battle,muun.id,'cast'),'Moonveil → E6');
  assert.equal(phaseOrder(battle,crokeh.id,'cast'),'Firefly Flash → F6');
  assert.match(phaseOrder(battle,muun.id,'impact')!,/^Magma · /);
  assert.match(phaseOrder(battle,crokeh.id,'impact')!,/^Penumbra · /);
  assert.equal(phaseOrder(battle,muun.id,'settle',before),undefined);
  const damaged=trailTurn(trail,{orders:[]},trailIntent(before)).battle;
  assert.equal(phaseOrder(damaged,muun.id,'cast'),'Guard');
  assert.equal(phaseOrder(damaged,muun.id,'settle',before),'−3 HP');
});

test('a later blocked push never reads as failed voluntary movement',()=>{
  const state=startTrail('MOON',['anh_kaah','crokeh_taas']).battle;
  const unitId=state.units[0].id;
  const blocked={kind:'bounce' as const,unitId,to:{q:-1,r:0},text:'Blocked'};
  const lost={kind:'fizzle' as const,unitId,spellId:'gust',text:'Fizzle'};
  state.lastResolution=[blocked,lost];
  assert.equal(phaseOrder(state,unitId,'move'),'E6 blocked');
  assert.equal(phaseOrder(state,unitId,'cast'),'Gust fizzled');
  assert.equal(phaseOrder(state,unitId,'impact'),'Flux kept');
  state.lastResolution=[{kind:'cast',unitId,spellId:'gust',text:'Gust'},blocked];
  assert.equal(phaseOrder(state,unitId,'move'),undefined);
});

test('a second intercept preserves a partner’s catch and never costs the team more HP than guarding',()=>{
  const trail=startTrail('MOON',['anh_kaah','crokeh_taas']);
  const [muun,crokeh]=trail.battle.units;
  const second=trailTurn(trail,{orders:[
    {unitId:muun.id,spellId:'signature_anh_kaah',cast:{q:-1,r:0}},
    {unitId:crokeh.id,spellId:'signature_crokeh_taas',cast:{q:0,r:0}},
  ]},trailIntent(trail.battle));
  const intent=trailIntent(second.battle);
  const stone={unitId:muun.id,spellId:'stone',cast:{q:-3,r:0}};
  const guarded=trailTurn(second,{orders:[stone]},intent).battle;
  assert.deepEqual(guarded.units.slice(0,2).map(u=>u.hp),[8,6]);
  const first=guarded.lastResolution.find(e=>e.kind==='clash')!;
  assert.ok(first.participants!.includes(muun.id));
  const order=interceptExample(second,intent,crokeh.id,[stone]);
  const result=trailTurn(second,{orders:order?[stone,order]:[stone]},intent).battle;
  const hits=result.lastResolution.filter(e=>e.kind==='clash');
  assert.equal(hits.length,order?2:1);
  assert.ok(hits.some(e=>first.participants!.every(id=>e.participants?.includes(id))));
  for(const i of [0,1])assert.ok(result.units[i].hp>=guarded.units[i].hp,'the second catch protects both fighters');
  assert.ok(order,'A second independent interception is available');
  const lead=interceptExample(second,intent,muun.id,[])!;
  const support=interceptExample(second,intent,crokeh.id,[lead])!;
  const both=trailTurn(second,{orders:[lead,support]},intent).battle;
  assert.equal(both.lastResolution.filter(e=>e.kind==='clash').length,2);
  assert.deepEqual(both.units.map(u=>u.hp),[8,8,3,3]);
});
