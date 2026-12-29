import {towerRoomChoices,type TowerRun} from './tower-v23.ts';
import {scoutFactsForRoom,type ScoutReport} from './tower-scouting-state.ts';

type Trail=Pick<TowerRun,'history'|'encounters'|'formation'|'variation'|'fixedRooms'|'seed'|'floor'>;
function matching(left:Trail,right:Trail){
 return left.encounters===right.encounters&&left.formation===right.formation&&left.variation===1&&right.variation===1&&left.fixedRooms===1&&right.fixedRooms===1
  &&left.seed===right.seed&&left.floor===right.floor&&left.history.length===left.floor-1&&right.history.length===right.floor-1;
}

// Each trail comes from a validated session. Choosing or withdrawing a room
// never earns a benefit. The first shared fight consumes the reunion naturally.
export function canRegroup(left:Trail,right:Trail):boolean{
 if(!matching(left,right))return false;
 for(let i=left.history.length-1;i>=0;i--){
  const a=left.history[i],b=right.history[i];
  if(a.id!==b.id)return true;
  if(a.enemies.length)return false;
 }
 return false;
}
export function splitLastFloor(left:Trail,right:Trail){
 return matching(left,right)&&left.history.at(-1)?.id!==right.history.at(-1)?.id;
}

// Never generate a hidden clue until a real champion scouts. The additional
// fact stays in the server's team feed, preserving one action per scout.
export function secondClue(run:TowerRun,first:ScoutReport):ScoutReport|undefined{
 if(run.phase!=='route'||run.floor<=1||run.variation!==1||!run.fixedRooms)return;
 const target=towerRoomChoices(run).find(r=>r.id===first.roomId);
 if(!target?.enemies.length)return;
 const facts=scoutFactsForRoom(run,target);
 const other=facts.filter(f=>f.id!==first.id);
 if(!facts.some(f=>f.id===first.id))return;
 return other.find(f=>f.kind==='environment')??other.find(f=>f.kind==='spell')??other.find(f=>f.kind==='identity')??other[0];
}
