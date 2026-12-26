import {createSimGame,resolveRound,spellArea,type SimState,type Order} from './tactics-v18.ts';
import {duelMapId} from './arena-v17.ts';
import {DUEL_STARTERS} from './quick-duel.ts';

// A short, repeatable spar before Moontrail. The room holds only a transcript of
// choices. The board and every preview are resolved by the normal combat engine.
export type Seat=0|1;
type Pair<T>=[T,T];
export type Opening={
  played:Pair<number>[];
  picks:Pair<number|null>;
  ready:Pair<boolean>;
  leave:Pair<boolean>;
};
export type OpeningInput={kind:'pick';pick:number|null}|{kind:'lock'|'edit'|'skip'|'stay'};
export const OPENING_KEY='hex-first-fight-v1';
export const BEATS=['Dodge','Aim','Combine'] as const;
export const openFight=():Opening=>({played:[],picks:[null,null],ready:[false,false],leave:[false,false]});

export function changeOpening(current:Opening,slot:Seat,input:OpeningInput):Opening|undefined{
  const beat=current.played.length;
  const next=structuredClone(current);
  if(input.kind==='skip'||input.kind==='stay'){
    next.leave[slot]=input.kind==='skip';
    return next.leave.every(Boolean)?undefined:next;
  }
  if(beat>=BEATS.length)throw Error('The fight is over.');
  next.leave[slot]=false;
  switch(input.kind){
    case 'pick':{
      const pick=input.pick;
      if(next.ready[slot])throw Error('Change your plan before picking again.');
      if(pick!==null&&pick!==0&&!(beat!==1&&pick===1))throw Error('Choose a marked action.');
      next.picks[slot]=pick;
      break;
    }
    case 'lock':
      if(next.picks[slot]===null)throw Error('Choose a move first.');
      next.ready[slot]=true;
      if(next.ready.every(Boolean)){
        next.played.push([next.picks[0]!,next.picks[1]!]);
        next.picks=[null,null];
        next.ready=[false,false];
        next.leave=[false,false];
      }
      break;
    case 'edit': next.ready[slot]=false;break;
    default:throw Error('Unknown practice action.');
  }
  return next;
}

export function openingBoard(){
  const state=createSimGame({seed:duelMapId('FORD'),rosters:[[...DUEL_STARTERS],['red_baron','joh_haynes']]});
  // Empty meadow. Keep the duel radius for range checks and the endgame clock.
  state.cells=state.cells.map(({q,r})=>({q,r,well:false,biome:'plain',terrain:'plain',height:0}));
  const [water,fire,baron,joh]=state.units;
  Object.assign(water,{q:0,r:-1});Object.assign(fire,{q:-1,r:1});
  Object.assign(baron,{q:2,r:-1,hp:5,maxHp:5});Object.assign(joh,{q:1,r:2,hp:3,maxHp:3});
  return state;
}
export function openingChoices(s:SimState,slot:Seat):Order[]{
  const [,,baron,joh]=s.units, unitId=s.units[slot].id;
  if(s.round===1)return (slot===0?[[0,-3],[1,-3]]:[[-3,3],[-2,3]])
    .map(([q,r])=>({unitId,move:{q,r},guard:true}));
  if(s.round>3)return [];
  const {q,r}=s.round===2&&slot===1?joh:baron;
  const spells=slot?['ember','radiant_bolt']:['water_jet','ember'];
  return spells.slice(0,s.round===2?1:2).map(spellId=>({unitId,cast:{q,r},spellId}));
}
export function openingRival(s:SimState){
  const [hero,,baron]=s.units;
  const attack=s.round===1?{q:-1,r:0}:s.round===3?{q:hero.q,r:hero.r}:null;
  const orders:Order[]=attack?[{unitId:baron.id,cast:attack,spellId:'ember'}]:[];
  const danger=attack?spellArea(s,baron.id,'ember',attack,baron):[];
  return {orders,danger};
}
export function openingForecast(s:SimState,picks:Opening['picks']){
  const orders=picks.flatMap((pick,i)=>pick===null?[]:[openingChoices(s,i as Seat)[pick]]);
  const {orders:enemy,danger}=openingRival(s);
  return {orders,danger,after:resolveRound(s,[{orders},{orders:enemy}])};
}
export function openingScene(history:Opening['played']){
  let board=openingBoard(),previous:SimState|null=null;
  for(const picks of history){
    previous=board;
    board=openingForecast(board,picks).after;
  }
  return {board,previous};
}
