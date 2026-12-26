import type {Opening} from './first-fight.ts';
import type {Trail} from './moontrail.ts';
import type {Order,Point} from './tactics-v18.ts';

export type RoadVote={side:0|1;slot:number|null};
export type SharedDraft={seq:number;order:Order|null};
export const emptyDrafts=():SharedDraft[]=>[{seq:0,order:null},{seq:0,order:null}];
export type TrailRoom={
  code:string; revision:number; seat:0|1; joined:boolean; trail:Trail;
  opening?:Opening;
  attempt:number; orders:(Order|null)[]; replay:boolean[];
  drafts?:SharedDraft[];
  scouts?:(0|1|null)[];
  votes?:(RoadVote|null)[]; marks?:(Point|null)[];
};
export const roundStamp=(room:Pick<TrailRoom,'attempt'|'trail'|'opening'>)=>
  room.opening?'first-'+room.attempt+'-'+room.opening.played.length:[room.attempt,room.trail.path.length,room.trail.battle.version].join('-');
export const pathPicker=(trail:Trail)=>trail.path.length%2;
export const partyCode=(value:string)=>/^[a-f0-9]{20}$/.test(value);
export const partyLink=(code:string)=>'/?party='+encodeURIComponent(code);
