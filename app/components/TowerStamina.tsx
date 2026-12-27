import {scoutCost,staminaLeft,staminaNext,staminaProfile} from '../../lib/tower-stamina';
import type {SimUnit} from '../../lib/tactics-v22';

// Count only orders the player has actually placed. Hover costs belong to the tile.
export function TowerStamina({unit,move=0,action=0}:{unit:SimUnit;move?:number;action?:number}){
 const {max,refresh,stride}=staminaProfile(unit),now=staminaLeft(unit),spent=move+action,left=now-spent,next=staminaNext(unit,spent);
 const tip=['AP · stamina for this fighter','Green is available · gold is reserved',move+' move + '+action+' action'+(unit.scouted?' · '+scoutCost(unit.scoutMode)+' spent scouting':''),
  'Move up to '+stride+' effort for 1 AP. Longer moves cost 2 AP.',
  'Scout 1–2 · strike or scroll 1 · Guard 0 · spells 2–3',
  'Recover '+refresh+' each round, up to '+max+'.'].join('\n');
 return <div className="fs-energy" tabIndex={0} data-tip={tip} data-short={left<0}
  aria-label={left+' action points left, '+next+' next round. '+tip}>
   <b className="hx-stamina">Stamina <strong>{left} AP</strong></b>
   <span aria-hidden="true">{Array.from({length:max},(_,i)=><i key={i} data-charge={i<left?'ready':i<now?'held':'spent'}/>)}</span>
   <small>{spent?'Next '+next:'+'+refresh+' / turn'}</small>
 </div>;
}
