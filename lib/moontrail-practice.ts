import {startTrail, trailIntent, trailTurn, type Trail} from './moontrail.ts';
import {type Element, type SimState, type TeamPlan} from './tactics-v18.ts';
import {formatTile} from './board-labels-v17.ts';

// These are normal opening turns, with no alternate combat rules or rewards.
// Judge the exchange, never a particular sequence of clicks or a target list.
export const LESSONS = [
  {
    title:'Sidestep', seed:'FIRE1',
    goal:'Dodge both blasts. Keep both heroes at full HP using movement alone.',
    hint:'Start with Oh Tipi. Pick a safe hex, then do the same for Steezo. Both Guard after moving.',
    example:[['','E8'],['','E4']],
  },
  {
    title:'Catch fire', seed:'FIRE1',
    goal:'Turn a fireball into Steam in midair.',
    hint:'Choose Water Jet. Aim across the red flight path until Steam appears. Both incoming and outgoing hits vanish.',
    example:[['water_jet','E6']],
  },
  {
    title:'Duet', seed:'FIRE1',
    goal:'Reach the spring at F6 with two different allied elements.',
    hint:'Each spell only needs to touch the spring. Even a field created by a collision can count.',
    example:[['cleansing_tide','D6'],['flare','G7']],
  },
  {
    title:'Double catch', seed:'MOON',
    goal:'Intercept both rival shots. Keep both heroes at full HP.',
    hint:'Use the two signatures. Aim at neighbouring hexes so each hero catches a different attack.',
    example:[['signature_anh_kaah','E6'],['signature_crokeh_taas','F6']],
  },
] as const;

export function practiceStart(index:number){
  const lesson=LESSONS[index];
  if(!lesson)throw new RangeError('Unknown practice turn');
  const trail=startTrail(lesson.seed,lesson.seed==='MOON'?['anh_kaah','crokeh_taas']:['oh_tipi','steezo']);
  return {trail,intent:trailIntent(trail.battle)};
}

export type PracticeScore={solved:boolean;label:string;detail:string};
export function practiceScore(index:number,battle:SimState,duet:boolean):PracticeScore {
  const events=battle.lastResolution;
  const heroes=battle.units.filter(u=>u.owner===0);
  const intact=heroes.filter(u=>u.hp===u.maxHp).length;
  const clashes=events.filter(e=>e.kind==='clash'&&heroes.some(u=>e.participants?.includes(u.id))
    &&battle.units.some(u=>u.owner===1&&e.participants?.includes(u.id)));
  const steam=clashes.find(e=>e.terrain==='steam');
  const allSafe=intact===heroes.length;
  const both=clashes.length===2;
  switch(index){
    case 0:{
      const walked=heroes.every(u=>events.some(e=>e.kind==='move'&&e.unitId===u.id));
      const cast=events.some(e=>e.kind==='cast'&&e.owner===0);
      return {solved:allSafe&&walked&&!cast,label:intact+'/2 safe',
        detail:cast?'Try moving without casting.':!walked?'Choose a different landing for each hero.':
          allSafe?'Both attacks hit empty ground.':heroes.find(u=>u.hp<u.maxHp)?.displayName+' is still in danger.'};
    }
    case 1:return {solved:!!steam,label:steam?'Steam in flight':'No Steam catch',
      detail:steam?'Both shots stop at '+formatTile({q:steam.q!,r:steam.r!},battle.boardRadius)+'. Steam halves spell damage.':
        clashes.length?'A catch, but the elements did not make Steam.':'Cross the incoming shot before it lands.'};
    case 2:return {solved:duet,label:duet?'Duet · +1 Flux':'No duet',
      detail:duet?'Both spells reached F6. Each survivor regains 1 Flux up to the cap.':'Check that both element icons light up at F6.'};
    case 3:return {solved:both&&allSafe,label:clashes.length+'/2 caught',
      detail:both&&allSafe?'In a run, intercept the same rival next round for 1 backlash damage.':
        both?'Both shots stopped. Keep the heroes out of harmful fields.':'Catch one shot per hero. Look for two field names.'};
    default:throw new RangeError('Unknown practice turn');
  }
}

export function playPractice(index:number,trail:Trail,intent:TeamPlan,plan:TeamPlan){
  const spring=new Set<Element>();
  const next=trailTurn(trail,plan,intent,(_,element)=>spring.add(element));
  return {next,score:practiceScore(index,next.battle,spring.size>1)};
}
