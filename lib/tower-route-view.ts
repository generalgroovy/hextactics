import {canonicalScoutReport,scoutFactsForRoom,type ScoutNote,type ScoutReport} from './tower-scouting-state.ts';
import {towerRewardPreview} from './tower-reward-preview-v42.ts';
import {towerRewardChoices,towerTuitionActor,type TowerRoom,type TowerRun} from './tower-v23.ts';

/**
 * Project a single reachable door. The map and the preview use the same
 * evidence. A room ID alone (reused on every seed) cannot reveal its kind.
 * Never generate a second floor just to count the remaining clues.
 */
export function routeClues(run:TowerRun,room:TowerRoom,shared:readonly ScoutReport[]=[],feed:readonly ScoutNote[]=[]){
 const facts=scoutFactsForRoom(run,room),verified=new Map<string,ScoutReport>();
 const local=run.scouting?.floor===run.floor?run.scouting.reports:[];
 for(const report of [...local,...shared]){
  if(report.roomId!==room.id)continue;
  const fact=canonicalScoutReport(report,facts);
  if(fact)verified.set(fact.id,fact);
 }
 const notes=feed.filter(note=>note.report.roomId===room.id&&(
  // Legacy runs can have separate enemy lineups on a single shared path.
  // Their feed is shown as a friend's observation, never as our own facts.
  !run.fixedRooms||canonicalScoutReport(note.report,facts)
 ));
 const reports=[...verified.values()];
 return {reports,notes,known:reports.length>0||notes.length>0,remaining:facts.length-reports.length};
}

export type RouteClues=ReturnType<typeof routeClues>;

export function doorRisk(run:TowerRun,room:TowerRoom,count=room.enemies.length){
 if(room.kind==='camp')return {label:'Rest',detail:'Rest · no fight'};
 if(room.kind==='recruit')return {label:'Recruit',detail:'Recruit · no fight'};
 if(room.kind==='event')return towerTuitionActor(run).hp>=3
  ?{label:'−2 HP',detail:'Event · first fighter pays 2 HP'}
  :{label:'Need 3',detail:'Event · first fighter needs 3 HP'};
 const label=room.floor===9?'Final':room.kind==='elite'?'Elite':'Battle';
 return {label,detail:label+' · '+count+(count===1?' enemy':' enemies')};
}

/** Camps have no combat or toll. Only summarize the categories that the
 * actual reward chooser will offer, without disclosing any individual draft. */
export function campOffer(run:TowerRun,room:TowerRoom){
 const rewardRun:TowerRun={...run,phase:'reward',currentRoom:room};
 const options=new Set<string>();
 for(const reward of towerRewardChoices(rewardRun)){
  if(reward.kind==='heal'){
   const preview=towerRewardPreview(rewardRun,reward);
   if(preview?.kind==='heal')options.add('Rest +'+preview.total+' HP total');
  }
  if(reward.kind==='recruit')options.add('Recruit');
  if(reward.kind==='train')options.add('Train');
  if(reward.kind==='spell')options.add('Learn');
 }
 return [...options].join(' · ');
}
