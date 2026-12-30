import {crowded,usesFormation} from './tower-company.ts';
import {availableUnitSpellIds,battleSpell,castAvailability,castIssue,distance,isAlive,legalMoves,spellElements,
 type Element,type Point,type SimState} from './tactics-v22.ts';
import {evadedShot,type TurnTrace} from './turn-trace.ts';
import {groundResult} from './tower-ground-play.ts';

/** A device preference. No seat identifiers, room codes, orders or scout
 * reports are saved, and nothing here can affect the resolver. */
export const PRACTICE_KEY='hex.tower.practice.v1';
export const principles={
 approach:'Step into range',
 center:'Centre your shot',
 dodge:'Move clear of danger',
 intercept:'Cross their shot',
 lead:'Aim where they land',
 lane:'Spread out before casting',
 pair:'Mix two hits',
 bend:'Borrow an element',
 brace:'Hold your ground to heal',
 flow:'Move through Water to heal',
 relief:'Find Light to heal',
 shove:'Aim for a wall or hazard'
};
export type Skill=keyof typeof principles;
export type HintMode='auto'|'always'|'request';
export type Practice={mode:HintMode;scores:Partial<Record<Skill,1|2>>};
export function readPractice(raw?:string|null):Practice{
 const scores:Practice['scores']={};
 try{
  const {mode,scores:saved}=JSON.parse(raw??'{}');
  for(const key of Object.keys(principles) as Skill[]){
   const score=saved?.[key];
   if(score===1||score===2)scores[key]=score;
  }
  return {mode:mode==='always'||mode==='request'?mode:'auto',scores};
 }catch{return {mode:'auto',scores}}
}

/** 0 demonstrates an answer, 1 gives the idea, 2 waits for a request. */
export function hintLevel(practice:Practice,skill?:Skill){
 if(!skill||practice.mode==='always')return 0;
 return practice.mode==='request'?2:practice.scores[skill]??0;
}

const same=(a:Point,b:Point)=>a.q===b.q&&a.r===b.r;

/** Do not propose two elements to a lone caster or a mono-element squad.
 * Check today’s kits, AP, range and terrain. A short list of clear starting
 * tiles bounds work even in a full lobby. The real forecast handles changes
 * of plan, interceptions, friendly fire and the final field. */
export function guardPair(game:SimState,target:Point){
 const shots:{element:Element;at:Point}[]=[];
 const living=game.units.filter(isAlive);
 for(const ally of living){
  if(ally.owner!==0)continue;
  const ready:{element:Element;at:Point}[]=[];
  let steps:Point[]|undefined;
  for(const id of availableUnitSpellIds(game,ally.id)){
   const spell=battleSpell(game,ally.id,id);
   if(!spell.damage||!spell.range||!castAvailability(game,ally.id,id).available)continue;
   const starts:Point[]=[];
   if(!castIssue(game,ally,id,false,undefined,target))starts.push(ally);
   else{
    steps??=legalMoves(game,ally.id).filter(p=>!living.some(a=>same(a,p)))
     .sort((a,b)=>distance(a,target)-distance(b,target)).slice(0,4);
    for(const step of steps){
     if(!castIssue(game,ally,id,false,step,target))starts.push(step);
     if(starts.length===2)break;
    }
   }
   for(const at of starts){
    if(shots.some(s=>s.element!==spell.element&&!same(s.at,at)))return true;
    ready.push({element:spell.element,at});
   }
  }
  shots.push(...ready);
 }
 return false;
}

/** Only the live Ready/Play transition can spend a ticket. In particular,
 * replay, loading a save and watching another room never grant practice. */
export function practiceTicket(game:SimState,owned:readonly string[],asked:ReadonlySet<Skill>){
 return {battle:game.tower.id,version:game.version,owned:new Set(owned),asked:new Set(asked)};
}
export type PracticeTicket=ReturnType<typeof practiceTicket>;

/** Use the positions at release, before shoves, and the actual contributors
 * to HP loss. Seeing a friend's play or touching a preview is not a success. */
export function learnTurn(practice:Practice,ticket:PracticeTicket,before:SimState,after:SimState,trace:TurnTrace):Practice{
 if(ticket.battle!==before.tower.id||ticket.battle!==after.tower.id||before.version!==ticket.version||
  after.version!==before.version+1||before.winner!==null||!after.lastResolution.length)return practice;
 const success=new Set<Skill>(),retry=new Set<Skill>();
 const rivals=trace.actors.filter(a=>a.side==='foe');
 for(const me of trace.actors){
  if(me.side!=='mine'||!ticket.owned.has(me.id))continue;
  const ground=groundResult(after,trace,me);
  if(ground)success.add(ground.kind);
  const moved=!same(me.origin,me.release);
  if(moved&&rivals.some(a=>a.kind==='cast'&&a.spell?.damage&&a.area.some(p=>same(p,me.origin))&&
     !a.area.some(p=>same(p,me.release))))success.add('dodge');
  if(me.kind!=='cast')continue;
  if(after.lastResolution.some(e=>e.kind==='cast'&&e.unitId===me.id&&e.via&&e.carried&&me.spell&&!spellElements(me.spell).includes(e.carried)))
   success.add('bend');
  if(me.crowded)retry.add('lane');
  else if(moved&&usesFormation(before.tower)&&crowded(me.unit,before.units))success.add('lane');
  if(me.meeting){
   // An ally-only collision isn't an interception. Require an opposing
   // projectile that had been aimed at a friendly fighter.
   if(trace.contacts.some(c=>c.kind==='flight'&&c.people.includes(me.id)&&
    rivals.some(a=>c.people.includes(a.id)&&a.spell?.damage&&a.target&&
     trace.actors.some(b=>b.side!=='foe'&&same(b.release,a.target!)))))success.add('intercept');
   continue;
  }
  if(!me.spell?.damage||!me.target)continue;
  const target=rivals.find(a=>same(a.release,me.target!)&&a.after<a.before&&
   a.amounts.some(x=>x.from===me.id&&!x.heal&&x.name===me.action&&x.amount>0));
  if(target){
   success.add('center');
   if(moved)success.add('approach');
   if(!same(target.release,target.origin))success.add('lead');
   if(target.amounts.some(x=>x.name==='Combo'&&x.amount>0)&&trace.actors.some(a=>
    a.side!=='foe'&&a.id!==me.id&&a.kind==='cast'&&!a.meeting&&a.spell?.damage&&a.spell.element!==me.spell?.element&&
    a.target&&same(a.target,target.release)))success.add('pair');
  }else if(evadedShot(trace,me,'scout'))retry.add('lead');
 }
 // Several fighters can demonstrate a skill in the same volley. Count it
 // once. Taking another example cannot finish the independent step.
 const scores={...practice.scores};
 let changed=false;
 for(const key of success){
  if(!scores[key]){scores[key]=1;changed=true}
  else if(scores[key]===1&&practice.mode!=='always'&&!ticket.asked.has(key)){
   scores[key]=2;changed=true;
  }
 }
 for(const key of retry)if(!success.has(key)&&scores[key]){
  if(scores[key]===2)scores[key]=1;
  else delete scores[key];
  changed=true;
 }
 return changed?{...practice,scores}:practice;
}
