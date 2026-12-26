import test from 'node:test';
import assert from 'node:assert/strict';
import {newCampaignJourney,storyPartyAfterWin,applyCampaignProgress,campaignEncounters,campaignFieldEncounters,availableCampaignCreatures,createCampaignGame,readCampaignProfile,restoreCampaignGame,storyDuel,updateCampaignCompanions,validateCampaignProfile} from '../lib/story-v20.ts';
import {createCampaignSession,restoreCampaignSession} from '../lib/campaign-storage-v20.ts';
import {availableUnitSpellIds,chooseAIPlan,legalMoves,resolveRound,spellArea,storyOpeningIntent,validatePlan} from '../lib/tactics-v20.ts';
import {openingMarks,openingResult} from '../lib/opening-feedback.ts';

test('new Story opens without companions, field fights or hidden spell shortcuts',()=>{
 const p=newCampaignJourney(),g=createCampaignGame(p,'oh_tipi');
 assert.deepEqual(p.companions,[]);
 assert.equal(availableCampaignCreatures(p).length,0);
 assert.equal(campaignFieldEncounters(p).length,0);
 assert.throws(()=>updateCampaignCompanions(p,['creature-water-puddle']));
 assert.throws(()=>createCampaignGame(p,'field:creature-water-puddle'));
 assert.equal(g.units.length,2);
 const hero=g.units[0];
 assert.equal(hero.displayName,'Steezo');
 assert.deepEqual(availableUnitSpellIds(g,hero.id),['ember']);
 const at=legalMoves(g,hero.id)[0],move={q:at.q,r:at.r};
 assert.throws(()=>validatePlan(g,0,{orders:[{unitId:hero.id,spellId:hero.loadout[1],cast:move}]}),/not equipped/);
 const draft={orders:[{unitId:hero.id,move}]};
 const reload=restoreCampaignSession(JSON.stringify(createCampaignSession(p,g,draft)));
 assert.deepEqual(reload.match?.plan,draft);
 assert.deepEqual(reload.match?.state,g);
 assert.throws(()=>restoreCampaignGame({...g,units:[...g.units,g.units[0]]}));
});

test('both duels resolve with the advertised intent, teach spells and introduce a first ally only after two victories',()=>{
 let p=newCampaignJourney();
 for(const entry of campaignEncounters(p).slice(0,2)){
  let g=createCampaignGame(p,entry.id);
  assert.equal(g.units.length,2);
  assert.equal(storyDuel(p),entry.index+1);
  assert.equal(availableUnitSpellIds(g,g.units[0].id).length,entry.index+1);
  let attacks=0;
  while(g.winner===null&&g.round<10){
   const rival=storyOpeningIntent(g),move=chooseAIPlan(g,0);
   assert.deepEqual(rival,chooseAIPlan(g,1));
   const marks=openingMarks(rival.orders,(u,s,t)=>spellArea(g,u,s,t));
   if(rival.orders[0].cast){
    assert.ok(marks.size>0);
    assert.ok(marks.get(g.units[0].q+','+g.units[0].r)?.danger);
    attacks++;
   }else assert.equal(marks.size,0);
   const preview=resolveRound(g,[move,rival]),actual=restoreCampaignGame(resolveRound(g,[move,chooseAIPlan(g,1)]));
   assert.deepEqual(preview,actual);
   assert.ok(openingResult(g.units,actual,g.units[0].id,u=>u.displayName??u.id));
   g=actual;
  }
  assert.ok(attacks);
  assert.equal(g.winner,0);
  const win=applyCampaignProgress(p,g);
  assert.equal(win.learned.length,1);
  assert.equal(win.affinityGained,1);
  assert.equal(win.profile.companions.length,entry.index);
  p=restoreCampaignSession(JSON.stringify(createCampaignSession(win.profile,g))).profile;
  assert.deepEqual(p,win.profile);
  assert.deepEqual(applyCampaignProgress(p,g).profile,p);
 }
 assert.deepEqual(p.companions,['creature-water-puddle']);
 assert.equal(storyDuel(p),undefined);
 assert.ok(campaignFieldEncounters(p).length>0);
 for(const id of ['red_baron',campaignFieldEncounters(p)[0].id]){
  const g=restoreCampaignGame(createCampaignGame(p,id));
  assert.equal(g.units.length,4);
  assert.equal(g.units.filter(u=>u.owner===1).length,2);
  assert.ok(availableUnitSpellIds(g,g.units[0].id).length>=4);
 }
});

test('a different first recruit cannot cause a duplicate, and old saves keep both companions',()=>{
 const original=readCampaignProfile(null);
 assert.equal(original.companions.length,2);
 const old=createCampaignGame(original,'oh_tipi');
 assert.equal(old.units.length,6);
 assert.deepEqual(restoreCampaignGame(old),old);
 const stage=validateCampaignProfile({...newCampaignJourney(),defeated:['oh_tipi','s_wayne','red_baron'],companions:['creature-fire-cinder']});
 const defeated=[...stage.defeated,'grace_reava'];
 const profile=validateCampaignProfile({...stage,defeated,companions:storyPartyAfterWin(stage,defeated)});
 assert.deepEqual(profile.companions,['creature-fire-cinder','creature-water-puddle']);
 const next=campaignEncounters(profile).find(e=>!e.completed)!;
 assert.equal(restoreCampaignGame(createCampaignGame(profile,next.id)).units.length,6);
});
