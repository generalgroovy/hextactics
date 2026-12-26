import {distance,type Point} from './game.ts';
import {availableUnitSpellIds,battleSpell,castAvailability,chooseAIPlan,fieldEffects,legalCasts,legalMoves,
  spellArea,terrainCover,validatePlan,type Order,type SimState,type TeamPlan} from './tactics-v22.ts';
import {spellAtCell} from './spell-profile-v42.ts';
import {endgamePositionValue} from './tower-endgame-v22.ts';

const point=({q,r}:Point)=>({q,r});
const key=(p:Point)=>p.q+','+p.r;

// At raid size the two-squad lookahead grows faster than the party. Plan
// one formation first, then compare a bounded set of aims per equipped spell.
// This function receives only the public position, never the incoming drafts.
export function towerOpposition(state:SimState):TeamPlan {
  const team=state.units.filter(u=>u.owner===1&&u.hp);
  if(state.tower.training||team.length<7)return chooseAIPlan(state,1);
  const rivals=state.units.filter(u=>!u.owner&&u.hp);
  if(!rivals.length)return {orders:[]};
  const cells=new Map(state.cells.map(cell=>[key(cell),cell]));
  const taken=new Set(state.units.filter(u=>u.hp).map(key));
  const group=team.map((actor,i)=>{
    const start=cells.get(key(actor))!;
    const spells=availableUnitSpellIds(state,actor.id).filter(id=>castAvailability(state,actor.id,id).available)
      .map(id=>battleSpell(state,actor.id,id));
    const range=Math.min(4,Math.max(1,...spells.filter(s=>s.damage).map(s=>s.range-1)));
    let best=-Infinity,at=start;
    for(const cell of [start,...legalMoves(state,actor.id)]){
      if(cell!==start&&taken.has(key(cell)))continue;
      const nearest=Math.min(...rivals.map(rival=>distance(rival,cell)));
      const gap=nearest-range;
      const fx=fieldEffects(cell);
      const score=endgamePositionValue(state,cell,actor.hp)+terrainCover(cell)*.95+cell.height*.65+
        (fx.heal&&actor.hp<actor.maxHp?1:0)-(fx.hazard?2:0)-(gap>0?gap*2.7:-gap*.32)
        -distance(start,cell)*.09+Number(cell.well)*.28-Math.abs(cell.r-rivals[i%rivals.length].r)*.035;
      if(score>best){best=score;at=cell}
    }
    taken.add(key(at));
    return {actor,at,spells};
  });
  const pressure=new Map<string,number>(),healing=new Map<string,number>();
  const orders:Order[]=[];
  for(const {actor,at,spells} of group){
    const order:Order={unitId:actor.id,...(distance(actor,at)?{move:point(at)}:{})};
    let best=.18,commit=()=>{};
    for(const spell of spells){
      const aims=legalCasts(state,actor.id,at,spell.id);
      if(!aims.length)continue;
      const friends=spell.heal||spell.friendly?.length;
      const marks=[...(spell.damage||spell.harmful?.length||spell.push?rivals:[]),...(friends?group.filter(g=>!spell.heal||g.actor.hp<g.actor.maxHp).map(g=>g.at):[])];
      if(!marks.length)continue;
      const options=aims.map(cell=>({cell,rank:marks.reduce((total,t)=>total+Math.max(0,3-distance(cell,t)),0)}))
        .sort((a,b)=>b.rank-a.rank).slice(0,7);
      for(const {cell} of options){
        const area=new Set(spellArea(state,actor.id,spell.id,cell,at).map(key));
        let score=-spell.cost*.10;
        const hits:[string,number][]=[],heals:[string,number][]=[];
        for(const target of rivals){
          if(!area.has(key(target)))continue;
          const local=spellAtCell(spell,cell,target);
          const hp=target.hp-(pressure.get(target.id)??0);
          const damage=Math.max(0,local.damage-(local.pierce?0:terrainCover(cells.get(key(target))!)));
          score+=hp>0?Math.min(hp,damage)*2+Number(damage>=hp)*2+(local.harmful?.length??0)*.8+Number(!!local.push)*.55:damage*.16;
          hits.push([target.id,damage]);
        }
        for(const friend of group){
          if(!area.has(key(friend.at)))continue;
          const local=spellAtCell(spell,cell,friend.at);
          const health=Math.max(0,friend.actor.maxHp-friend.actor.hp-(healing.get(friend.actor.id)??0));
          const gain=Math.min(health,local.heal);
          score+=gain*1.6+(local.friendly?.length??0)*.42;
          if(local.harm==='all')score-=2.2*local.damage+(local.harmful?.length??0);
          heals.push([friend.actor.id,gain]);
        }
        if(score>best){
          best=score;order.spellId=spell.id;order.cast=point(cell);
          commit=()=>{
            for(const [id,n] of hits)pressure.set(id,(pressure.get(id)??0)+n);
            for(const [id,n] of heals)healing.set(id,(healing.get(id)??0)+n);
          };
        }
      }
    }
    commit();
    if(!order.cast)order.guard=true;
    orders.push(order);
  }
  return validatePlan(state,1,{orders});
}
