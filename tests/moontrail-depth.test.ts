import test from 'node:test';
import assert from 'node:assert/strict';
import {generateArena} from '../lib/arena-v17.ts';
import {CHARMS,challengePair,challengePath,restoreTrail,startTrail,takeTrail,trailChoices,trailIntent,trailTurn} from '../lib/moontrail.ts';
import {castAvailability,CHAMPIONS,createSimGame,getChampion,getSignature,validatePlan} from '../lib/tactics-v18.ts';
import {duelImpactReaction} from '../lib/quick-duel.ts';
import {canonicalBuild} from '../lib/character-creation-v17.ts';
import {readVolley,interceptExample} from '../lib/trail-guidance.ts';
import {chooseTowerRoom,createTowerRun,towerRoomChoices,towerBattleConfig} from '../lib/tower-v23.ts';
import {createTowerBattle,restoreSimState} from '../lib/tactics-v22.ts';
import {readCampaignProfile,updateCampaignHero,createCampaignGame,restoreCampaignGame,CAMPAIGN_ENCOUNTERS} from '../lib/story-v20.ts';

const pair=['anh_kaah','oh_tipi'];
const guard={orders:[]};
const build=canonicalBuild(pair[0]);
test('Muun Sheyn protects both allies and retains her signature across all current game types',()=>{
  const hero=getChampion(build.championId);
  assert.equal(hero.race.toLowerCase(),'sylph');
  assert.equal(hero.name,'Muun Sheyn');
  assert.equal(CHAMPIONS.filter(c=>c.id===hero.id).length,1);
  assert.deepEqual(build.affinities,{earth:3,light:1,air:1});
  const run=startTrail('MOON',pair);
  assert.deepEqual(build.loadout,['stone','bulwark','radiant_bolt','gust']);
  const spell=getSignature(hero.id);
  assert.equal(spell.name,'Moonveil');
  const next=trailTurn(run,{orders:[{unitId:run.battle.units[0].id,spellId:spell.id,cast:{q:-3,r:0}}]},guard);
  assert.deepEqual(restoreTrail(next).battle.units.map(u=>u.statuses.ward?.power),[2,2,undefined,undefined]);
  const start=createTowerRun('ENTRANCE',{starterId:'steam',members:[{kind:'champion',build},{kind:'champion',build:canonicalBuild(pair[1])}]});
  const room=chooseTowerRoom(start,towerRoomChoices(start).find(a=>a.enemies.length)!.id);
  const tower=restoreSimState(createTowerBattle(towerBattleConfig(room)));
  assert.equal(tower.units[0].championId,hero.id);
  const profile=updateCampaignHero(readCampaignProfile(null),build);
  assert.equal(restoreCampaignGame(createCampaignGame(profile,CAMPAIGN_ENCOUNTERS[0].id)).units[0].championId,hero.id);
});

test('legacy saves reproduce the previous enemy order and fork IDs',()=>{
  const seed='RIVER',oldPair=['oh_tipi','steezo'];
  const old=trailChoices(seed,oldPair,0,1)[0];
  assert.deepEqual(old.enemies,['treevor_mason','fimu_yashiha']);
  const battle=createSimGame({seed:old.mapId,rosters:[oldPair,old.enemies]});
  const legacy=restoreTrail({version:1,pair:oldPair,seed,path:[],battle});
  legacy.battle.winner=0;
  assert.equal(takeTrail(legacy,0).battle.mapId,'arena:2:MT-WOODS-RIVER-1:duel');
  assert.throws(()=>restoreTrail({...legacy,version:2}));
});

test('each fork changes terrain, covers all rewards and keeps spawns passable',()=>{
  const seen=new Set();
  for(const seed of ['RIVER','SPARK','REED','CHIME','PINE','FIREFLY','FIRE1','SEAL','TOWER','MINT']){
    const offered=new Set();
    for(let depth=1;depth<5;depth++){
      const forks=trailChoices(seed,pair,depth);
      const [high,river]=forks.map(f=>{
        seen.add(f.charm);offered.add(f.charm);
        const fight=createSimGame({seed:f.mapId,rosters:[pair,f.enemies]});
        const map=generateArena(f.mapId);
        assert.equal(map.length,91);
        assert.ok(fight.units.every(u=>map.some(c=>u.q===c.q&&u.r===c.r&&c.biome!=='ruins')));
        return map;
      });
      assert.ok(high.filter(c=>c.height).length>river.filter(c=>c.height).length);
      assert.ok(high.filter(c=>c.biome==='water').length<river.filter(c=>c.biome==='water').length);
    }
    assert.equal(offered.size,8);
  }
  assert.equal(seen.size,Object.keys(CHARMS).length);
});

test('a recommended interception actually cancels Water Jet and Backdraft at their contact',()=>{
  const run=startTrail('FIRE1',['oh_tipi','steezo']);
  const intent=trailIntent(run.battle);
  const order=interceptExample(run,intent,run.battle.units[0].id,[])!;
  assert.ok(order);
  const plan={orders:[order]};
  validatePlan(run.battle,0,plan);
  const next=trailTurn(run,plan,intent);
  const forecast=readVolley(run.battle,next.battle);
  assert.match(forecast.note!,/Water Jet.*Backdraft.*Steam/);
  assert.equal(forecast.blocked.size,2);
  assert.equal(forecast.lines.filter(line=>line.meeting).length,2);
  assert.equal(forecast.fields.size,7);
  assert.deepEqual(restoreTrail(next),next);
  assert.equal(run.battle.round,1);
});

test('spring requires different allied elements and can interrupt the next keeper shield',()=>{
  let run=startTrail('MOON',pair);
  for(let i=0;i<4;i++){run.battle.winner=0;run=takeTrail(run,1)}
  const orders=run.battle.units.slice(0,2).map((u,i)=>({unitId:u.id,spellId:i?'water_jet':'signature_anh_kaah',cast:{q:-1,r:0}}));
  const alone=trailTurn(run,{orders:orders.slice(0,1)},guard);
  assert.equal(alone.battle.units[3].statuses.ward?.power,2);
  const together=trailTurn(run,{orders},guard);
  assert.equal(together.battle.units[3].statuses.ward,undefined);
  assert.match(readVolley(run.battle,together.battle).note!,/duet/);
  assert.ok(together.battle.units[0].flux>alone.battle.units[0].flux);
  assert.deepEqual(restoreTrail(together),together);
});

function equipped(seed:number,side:number,id:string) {
  const run=startTrail('CHARM'+seed,pair);
  run.battle.winner=0;
  assert.equal(trailChoices(run.seed,pair,1)[side].charm,id);
  return takeTrail(run,side);
}
function cast(hero:{id:string},spellId:string,at:{q:number;r:number}){
  return {orders:[{unitId:hero.id,spellId,cast:{q:at.q,r:at.r}}]};
}
test('Shared shadow exchanges positions in the lethal spell batch and spends the rescue',()=>{
  const run=equipped(3,1,'shadow');
  run.memories=['Mossbell Woods · Muun Sheyn intercepted a shot.'];
  run.highlight=2;
  const [a,b,,rival]=run.battle.units;
  Object.assign(a,{q:-1,r:0,hp:1});
  Object.assign(rival,{q:0,r:0});
  const result=trailTurn(run,guard,cast(rival,'ember',a));
  const [saved,rescuer]=result.battle.units;
  assert.equal(saved.hp,1);
  assert.deepEqual([saved.q,saved.r],[b.q,b.r]);
  assert.deepEqual([rescuer.q,rescuer.r],[a.q,a.r]);
  assert.ok(result.battle.lastResolution.some(e=>e.amount===2&&e.unitId===b.id&&e.kind==='damage'));
  assert.equal(result.memories!.length,1);
  assert.match(result.memories![0],/save Muun Sheyn/);
  assert.equal(restoreTrail(result).highlight,9);
  assert.throws(()=>restoreTrail({...result,highlight:15}));
  assert.deepEqual(restoreTrail(result).spent,['shadow']);
  const spent=trailTurn({...run,spent:['shadow']},guard,cast(rival,'ember',a));
  assert.equal(spent.battle.units[0].hp,0);
});
test('Storm boots follow wet movement, Root bell checks the actual high landing',()=>{
  const run=equipped(11,1,'boots');
  const [a,,rival]=run.battle.units;
  Object.assign(rival,{q:0,r:0});
  const stepped=trailTurn(run,{orders:[{unitId:a.id,guard:true,move:{q:-1,r:1}}]},guard);
  assert.equal(stepped.battle.units[2].hp,rival.hp-1);
  assert.equal(trailTurn(run,guard,guard).battle.units[2].hp,rival.hp);
  const ridge=equipped(4,1,'root');
  Object.assign(ridge.battle.units[2],{q:0,r:-1});
  const rooted=trailTurn(ridge,{orders:[{unitId:a.id,guard:true,move:{q:-1,r:-2}}]},guard);
  assert.equal(restoreTrail(rooted).battle.units[2].statuses.rooted?.turns,1);
});
test('Rain barrel washes a partner and Silver braid requires actual healing',()=>{
  const run=equipped(3,0,'rain');
  const partner=run.battle.units[1];
  delete partner.statuses.wet;
  partner.statuses.burn={power:1,turns:2};
  assert.equal(trailTurn(run,guard,guard).battle.units[1].statuses.burn,undefined);
  const lace=equipped(17,1,'lace');
  const [a,b]=lace.battle.units;
  a.hp=3;
  const healed=trailTurn(lace,cast(b,'cleansing_tide',a),guard);
  assert.ok(healed.battle.units.slice(0,2).every(u=>u.statuses.ward?.power===1));
  assert.equal(restoreTrail(healed).battle.units[0].hp,7);
});
test('Kindling heart uses the burning caster and Second wick requires a burn from their own spell',()=>{
  for(const [side,id] of ['heart','wick'].entries()){
    const run=equipped(5,side,id);
    const [a,b,x]=run.battle.units;
    // Exercise the carried Fire kit from a pre-Sylph run.
    Object.assign(a,{q:-1,r:0,affinities:{earth:3,light:1,fire:1},loadout:['stone','bulwark','radiant_bolt','ember']}); Object.assign(x,{q:0,r:0});
    b.cooldowns.signature_oh_tipi=3;
    if(!side)a.statuses.burn={power:1,turns:1};
    const result=restoreTrail(trailTurn(run,cast(a,'ember',x),guard));
    assert.deepEqual([result.battle.units[2].hp,result.battle.units[1].cooldowns.signature_oh_tipi],side===0?[1,2]:[2,1]);
  }
});
test('Mirror scale only fires once and successive counters punish the same rival',()=>{
  const run=equipped(8,0,'mirror');
  const intent=trailIntent(run.battle);
  const order=interceptExample(run,intent,run.battle.units[0].id,[])!;
  const result=trailTurn(run,{orders:[order]},intent);
  assert.deepEqual(restoreTrail(result).spent,['mirror']);
  assert.ok(result.battle.lastResolution.some(e=>e.text.includes('Mirror scale')&&e.amount===2));
  const first=startTrail('RIVER',['oh_tipi','steezo']);
  const second=trailTurn(first,trailIntent(first.battle,0));
  const third=trailTurn(second,trailIntent(second.battle,0));
  const backlash=third.battle.lastResolution.find(e=>e.text.includes('Backlash'));
  assert.ok(backlash?.unitId);
  for(const r of [second,third])assert.ok(r.battle.lastResolution.some(e=>e.kind==='clash'&&e.participants?.includes(backlash.unitId!)));
});

test('Crokeh Taas blinds the inner target, feeds a partner Flux and respects existing protection',()=>{
  const keeper=canonicalBuild('crokeh_taas');
  assert.equal(keeper.name,'Crokeh Taas');
  assert.deepEqual(keeper.affinities,{light:3,fire:2});
  assert.equal(getSignature(keeper.championId).name,'Firefly Flash');
  const run=startTrail('MINT',[keeper.championId,'anh_kaah']);
  const [frog,ally,target,rim]=run.battle.units;
  Object.assign(frog,{q:-1,r:0});
  Object.assign(ally,{q:0,r:-1,flux:0});
  Object.assign(target,{q:0,r:0});
  Object.assign(rim,{q:2,r:0});
  const flash=cast(frog,'signature_crokeh_taas',target);
  const after=restoreTrail(trailTurn(run,flash,guard)).battle;
  const baseline=trailTurn(run,guard,guard).battle;
  assert.equal(after.units[1].flux-baseline.units[1].flux,2);
  assert.equal(after.units[2].statuses.blind?.turns,1);
  assert.equal(after.units[3].statuses.blind,undefined);
  assert.equal(after.units[3].statuses.clarity?.turns,1);
  target.statuses.clarity={power:1,turns:1};
  assert.equal(trailTurn(run,flash,guard).battle.units[2].statuses.blind,undefined);
  const start=createTowerRun('FIRELIGHT',{starterId:'steam',members:[{kind:'champion',build:keeper},{kind:'champion',build}]});
  const room=chooseTowerRoom(start,towerRoomChoices(start).find(a=>a.enemies.length)!.id);
  assert.equal(restoreSimState(createTowerBattle(towerBattleConfig(room))).units[0].championId,keeper.championId);
  const profile=updateCampaignHero(readCampaignProfile(null),keeper);
  assert.equal(restoreCampaignGame(createCampaignGame(profile,CAMPAIGN_ENCOUNTERS[0].id)).units[0].championId,keeper.championId);
});

test('the lantern keeper has one late invitation, no duplicates, and no effect on earlier trail formats',()=>{
  const pair=['anh_kaah','oh_tipi'];
  const forks=(version:1|2|3)=>[1,2,3,4].flatMap(d=>trailChoices('REED',pair,d,version)).flatMap(o=>o.enemies);
  assert.equal(forks(2).includes('crokeh_taas'),false);
  assert.deepEqual(forks(3).slice(0,4),forks(2).slice(0,4));
  assert.equal(forks(3).filter(id=>id==='crokeh_taas').length,1);
  const older=trailChoices('REED',pair,3,2)[0];
  const battle=createSimGame({seed:older.mapId,rosters:[pair,older.enemies]});
  assert.equal(restoreTrail({version:2,seed:'REED',pair,path:[1,1,0],battle}).version,2);
});

test('shared challenge preselects both heroes and contains no room or seat data',()=>{
  const run=startTrail('MOON',['anh_kaah','crokeh_taas']);
  const path=challengePath(run);
  assert.equal(path,'/?trail=MOON&pair=muun_sheyn,crokeh_taas');
  assert.deepEqual(challengePair(path.split('pair=')[1]),run.pair);
  assert.deepEqual(challengePair('anh_kaah,crokeh_taas'),run.pair);
  assert.equal(challengePair('anh_kaah,muun_sheyn'),undefined);
  assert.equal(challengePair('oh_tipi,oh_tipi'),undefined);
  assert.equal(challengePair('missing,oh_tipi'),undefined);
});

test('the MOON opener previews two separate meetings before the combined field, then counts down to the actual return round',()=>{
  const trail=startTrail('MOON',['anh_kaah','crokeh_taas']);
  const [shield,lantern]=trail.battle.units;
  const orders=[
    {unitId:shield.id,spellId:'signature_anh_kaah',cast:{q:-1,r:0}},
    {unitId:lantern.id,spellId:'signature_crokeh_taas',cast:{q:0,r:0}},
  ];
  const landed=trailTurn(trail,{orders});
  assert.match(landed.memories![0],/Mourning Sun formed at D5/);
  const after=landed.battle;
  const forecast=readVolley(trail.battle,after);
  assert.deepEqual(forecast.labels.map(l=>l.name).sort(),['Magma','Penumbra']);
  assert.equal(duelImpactReaction(after)?.field.name,'Mourning Sun');
  assert.equal(forecast.blocked.size,4);
  assert.ok(after.units.slice(0,2).every(u=>u.hp===u.maxHp));
  assert.equal(castAvailability(after,lantern.id,'signature_crokeh_taas').reason,'Ready round 5');
});

test('old saves keep their four spells and Fire affinity, including the next camp, while fresh runs learn Gust',()=>{
  const run=startTrail('MOON',['anh_kaah','crokeh_taas']);
  const hero=run.battle.units[0];
  assert.ok(hero.loadout.includes('gust'));
  Object.assign(hero,{displayName:'Anh Kaah',affinities:{earth:3,light:1,fire:1},loadout:['stone','bulwark','radiant_bolt','ember']});
  run.memories=['Firefly Ford · Anh Kaah cast Hearthguard.'];
  const restored=restoreTrail(run);
  assert.equal(restored.battle.units[0].displayName,'Muun Sheyn');
  assert.equal(hero.displayName,'Anh Kaah');
  assert.equal(restored.memories![0],'Firefly Ford · Muun Sheyn cast Moonveil.');
  restored.battle.winner=0;
  const next=takeTrail(restored,0);
  assert.deepEqual(next.battle.units[0].affinities,hero.affinities);
  assert.deepEqual(next.battle.units[0].loadout,hero.loadout);
  assert.deepEqual(restoreTrail(next),next);
});
