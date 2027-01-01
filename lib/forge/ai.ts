import {dist,at,key,same,type Battle,type Element,type Fighter,type Hex,type Order,type Tile,type Spell} from './model.ts';
import {matchArea,matchLabel} from './matches.ts';
import {arrivalElement} from './traits.ts';
import {nearestPatient,relaySchool} from './weapons.ts';
import {canStrike,terrainLoan,traceWake} from './geometry.ts';
import {spells} from './content.ts';
import {walks,tileMap,alive,canCast,active,issue,sight,solid,direction,add,guarding,bendPrice} from './geometry.ts';
import {dusk,fieldRules,terrain,pair,pairOnTile} from './reactions.ts';
import {healingBonus,attackBonus,pushBonus,guardBonus} from './traits.ts';
import {pulseElements,ringArea} from './rings.ts';
import {ventDamage} from './terrain.ts';
import {habit,approachValue,preyValue} from './habits.ts';
import {sentryOrders} from './encounters.ts';

type Style='attack'|'control'|'defend'|'mixed';
const byId=(a:Fighter,b:Fighter)=>a.id<b.id?-1:a.id>b.id?1:0;
const sorted=(b:Battle,side:'party'|'foes')=>b.units.filter(v=>alive(v)&&(side==='party'?v.seat>=0:v.seat<0)).sort(byId);
function training(b:Battle,u:Fighter,enemies:Fighter[],taken:Set<string>):Order{
 const first=active(u)[0];
 const closest=[...enemies].sort((a,c)=>dist(a,u)-dist(c,u))[0];
 if(b.round===1&&first){
  const shot:Order={unit:u.id,action:'cast',spell:first.id,aim:at(closest)};
  if(!issue(b,shot))return shot;
 }
 if(b.round===2)return {unit:u.id};
 const steps=[...walks(b,u).values()].filter(w=>!taken.has(key(w.tile)));
 const square=[u,...steps.map(w=>w.tile)].sort((a,c)=>dist(a,closest)-dist(c,closest))[0];
 const o:Order={unit:u.id,...(!same(square,u)?{move:at(square)}:{})};
 const close:Order={...o,action:'strike',aim:at(closest)};
 return issue(b,close)?o:close;
}
/** Score actual landing candidates, not wishes. No draft turn or opposing
 * order is accepted as input. Rotate the first party planner on crowded
 * turns to distribute early targets as well as late support jobs. */
export function choose(b:Battle,side:'party'|'foes',style:Style='mixed'):Order[]{
 const job=consider(b,side,style);
 for(;;){
  const step=job.next();
  if(step.done)return step.value;
 }
}

// The server runs to completion. While choosing a path or watching a
// replay, the client can yield between candidates. Time never affects
// scores, ordering or which candidates are considered.
export function* consider(b:Battle,side:'party'|'foes',style:Style='mixed',sliced=false):Generator<void,Order[]>{
 if(b.winner)return [];
 const friends=sorted(b,side),enemies=sorted(b,side==='party'?'foes':'party');
 if(!enemies.length)return [];
 const modern=b.rules===2&&b.floor>2;
 if(modern&&side==='party'&&friends.length>2){
  const priority=(u:Fighter)=>(u.seat+b.floor+b.round)%8;
  friends.sort((a,c)=>priority(a)-priority(c));
 }
 const salvos=sentryOrders(b);
 const tiles=tileMap(b),cell=(p:Hex)=>tiles.get(key(p))!;
 const taken=new Set<string>(),focus=new Map<string,number>(),escort=new Map<string,Fighter>();
 if(side==='foes')for(const s of salvos)if(s.move)taken.add(key(s.move));
 const links=new Map<string,{inlet:Tile;outlet:Tile;area:Set<string>}>();
 if(b.rings)for(const [i,h] of b.rings.entries()){
  const inlet=cell(h),outlet=cell(b.rings[1-i]);
  if(!solid(inlet)&&!solid(outlet))links.set(key(h),{inlet,outlet,area:new Set(ringArea(b,outlet).map(key))});
 }
 // Find real sources once for the whole volley.
 const singles:Tile[]=[],sources:Tile[]=[];
 const matches=b.surges?new Map<Tile,Element>():undefined;
 const trails=b.craft&&b.floor>=4;
 if(matches||trails)for(const t of b.tiles){
  if(solid(t))continue;
  const es=terrain(t);
  if(matches&&es.length===1){matches.set(t,es[0]);singles.push(t)}
  if(trails&&(es.length===1||b.currents&&es.length===2))sources.push(t);
 }
 function cornerLoan(via:Tile,e:Element){
  const relay=escort.get(key(via));
  return relay?relaySchool(relay):terrainLoan(via,e,b.currents);
 }
 const orders:Order[]=[];
 const pressureCount=new Map<string,number>();
 for(const u of friends){
  const order=yield* pick(u);
  orders.push(order);
  const end=order.move??u;
  taken.add(key(end));
  if(guarding(order))escort.set(key(end),u);
  if(order.aim){
   const spell=spells[order.spell??''];
   if(order.action==='strike'||spell?.damage)for(const e of enemies)if(dist(e,order.aim)<=(spell?.radius??0)){
    pressureCount.set(e.id,(pressureCount.get(e.id)??0)+1);
   }
   const foe=enemies.find(v=>same(v,order.aim!));
   if(foe){
    const value=order.action==='strike'?2:spells[order.spell!]?.damage??0;
    focus.set(foe.id,(focus.get(foe.id)??0)+value);
   }
  }
 }
 return orders;
 function* pick(u:Fighter):Generator<void,Order>{
  const announced=salvos.find(o=>o.unit===u.id);
  if(announced||u.brain==='sentry')return announced??{unit:u.id};
  if(u.brain==='training')return training(b,u,enemies,taken);
  if(u.brain==='guard'&&b.round===1)return {unit:u.id,action:'guard'};
  const home=cell(u),book=active(u),turnCost=bendPrice(b,u);
  const enemy=side==='foes';
  const role=b.craft&&enemy?habit(u)?.pattern:undefined;
  const escorting=role==='keeper'||role==='medic';
  const patient=escorting?friends.filter(a=>a!==u&&a.hp<a.maxHp&&a.brain!=='sentry')
   .sort((a,c)=>a.hp/a.maxHp-c.hp/c.maxHp)[0]:undefined;
  const patientAt=patient&&(orders.find(o=>o.unit===patient.id)?.move??patient);
  const wants=role?new Map(enemies.map(v=>[v,preyValue(role,v,enemies)])):undefined;
  const formation=(b.round+friends.indexOf(u))%3;
  const hunter=role?role==='brawler':u.brain==='hunter',sniper=role?role==='lookout':u.brain==='sniper';
  const defensiveness=style==='defend'?1.5:style==='attack' ? .45 : 1;
  const control=style==='control'?2:style==='attack' ? .25 : modern&&enemy&&u.brain==='support'?1.5:1;
  const night=dusk(b.round);
  const setup=role==='medic'?1.85:u.brain==='support'?1.32:1;
  // Keep useful terrain unless another firing lane is worth the move.
  // Rotate approach priorities so a duel can break a head-on stalemate.
  const approach=(b.round+u.id.charCodeAt(u.id.length-1))%3;
  // Evaluate the receiving end as terrain, not another direct hit. Use
  // our earlier teammates' decisions and opponents' public positions only.
  const linkScores=new Map<string,number>();
  function linkValue(spell:Spell,aim:Tile,start:Tile){
   const link=links.get(key(aim));
   if(!link)return 0;
   const code=key(aim)+'/'+spell.element+'/'+key(start);
   if(linkScores.has(code))return linkScores.get(code)!;
   let score=0;
   const elements=pulseElements(b,spell.element);
   for(const v of [...friends,...enemies]){
    const own=(u.seat>=0)===(v.seat>=0);
    const pos=v===u?start:own?orders.find(o=>o.unit===v.id)?.move??v:v;
    if(!link.area.has(key(pos)))continue;
    const t=cell(pos),old=fieldRules(terrain(t));
    const f=fieldRules(pairOnTile(t,elements));
    const aid=Math.min(v.maxHp-v.hp,f.heal)-Math.min(v.maxHp-v.hp,old.heal);
    const ward=(f.cover-old.cover)*.42+Number(f.ward)*.3;
    const harm=f.harm-old.harm+(f.burn-old.burn)*.45+Number(f.blind)*.3;
    const drain=Math.min(v.charge,f.drain)*.54;
    const charge=own&&same(pos,link.outlet)&&escort.has(key(pos))&&v.charge<3 ? .82 : 0;
    const vent=t.rune==='ember'&&f.wet?ventDamage(t):0;
    score+=(own?1:-1)*((night?0:aid)+ward-harm-drain+charge+vent);
   }
   if(orders.some(o=>o.action==='cast'&&o.aim&&same(o.aim,aim)))score=Math.min(score,0);
   linkScores.set(code,score);
   return score;
  }
  // Aiming at empty ground can still rescue a friend or catch a rival
  // beyond normal reach. Only score occupants outside the direct splash.
  const targetsInLine=[...friends,...enemies].filter(v=>v!==u).map(v=>{
   const own=(u.seat>=0)===(v.seat>=0);
   return {v,own,pos:own?orders.find(o=>o.unit===v.id)?.move??v:v};
  });
  const viable=sources.filter(t=>targetsInLine.some(({pos})=>dist(t,pos)<=3));
  // Don't peek at unsubmitted plans. Value an extra lane only for the
  // occupants we can see, using the exact same footprint as resolution.
  const near=matches?singles.filter(t=>targetsInLine.some(({pos})=>dist(t,pos)<=(matches.get(t)==='air'?6:2))):[];
  function fieldValue(s:Spell,aim:Tile,start:Tile,via?:Tile){
   const e=s.element;
   if(e==='water'||e==='earth'||!matches||matches.get(aim)!==e||!matchLabel(s))return 0;
   const loan=via&&cornerLoan(via,e);
   if(loan&&loan!==e||arrivalElement(u,s,start,via))return 0;
   const area=matchArea(b,tiles,s,via??start,aim);
   if(!area.length)return 0;
   let score=0;
   for(const {own,v,pos} of [...targetsInLine,{own:true,v:u,pos:start}]){
    if(!area.some(h=>same(h,pos)))continue;
    if(e==='light'&&own){
     if(v.status.root||v.status.burn||v.status.blind)score+=.94;
     if(!night&&dist(aim,pos)===2&&v.hp<v.maxHp)score+=1;
    }else if(e==='fire'&&dist(aim,pos)>s.radius){
     const t=cell(pos),now=fieldRules(terrain(t)),next=fieldRules(pairOnTile(t,['fire']));
     score+=(own?-1:1)*(next.harm-now.harm);
    }else if(!own&&(e==='dark'||e==='air')){
     // The pull is the inverse of the outward direction. Rounding the
     // reverse vector independently disagrees on the six sector boundaries.
     const outward=direction(aim,pos);
     const d=e==='dark'?{q:-outward.q,r:-outward.r}:direction(pos,aim);
     let p=cell(pos),value=.32;
     for(let i=0;i<(e==='air'?2:1);i++){
      const z=tiles.get(key(add(p,d)));
      if(!z||solid(z)){value=1.25;break}
      if(z.height>p.height+1||b.units.some(a=>alive(a)&&same(a,z))){value=.88;break}
      p=z;
      value=.32+fieldRules(terrain(p)).harm+ventDamage(p);
     }
     score+=value;
    }
   }
   return score;
  }
  const wakeScores=new Map<string,number>();
  function trailValue(spell:Spell,aim:Tile,start:Tile,via?:Tile,echo=false){
   if(!sources.length||spell.effect?.includes('wall'))return 0;
   const companion=terrainLoan(aim,spell.element,b.currents);
   if(!companion||companion===spell.element)return 0;
   // A third ingredient at impact cancels this trace. Check the actual
   // flight's precedence before reusing a geometric score, including echoes.
   const loan=via&&cornerLoan(via,spell.element);
   const extra=echo?u.echo:loan&&loan!==spell.element?loan:
    b.currents?arrivalElement(u,spell,start,via):undefined;
   if(extra&&extra!==companion)return 0;
   const code=spell.element+spell.radius+'/'+key(start)+'/'+key(via??start)+'/'+key(aim);
   const cached=wakeScores.get(code);
   if(cached!==undefined)return cached;
   const trace=traceWake(tiles,via??start,aim,spell.element,b.currents);
   let score=0;
   if(trace){
    const f=fieldRules(trace.elements);
    for(const {v,own,pos} of [...targetsInLine,{v:u,own:true,pos:start}]){
     if(dist(aim,pos)<=spell.radius||!trace.area.some(h=>same(pos,h)))continue;
     const t=cell(pos),old=fieldRules(terrain(t));
     const heal=(night?0:Math.min(v.maxHp-v.hp,f.heal)-Math.min(v.maxHp-v.hp,old.heal));
     const relief=(f.wet?ventDamage(t)+Number(!!v.status.burn):0);
     const damage=f.harm-old.harm+(f.burn-old.burn)*.45+Number(f.blind)*.5;
     score+=(own?1:-1)*(heal+relief+(f.cover-old.cover)*.42-damage-Math.min(v.charge,f.drain)*.54);
    }
   }
   wakeScores.set(code,score);
   return score;
  }
  const all=[{tile:home,cost:0},...walks(b,u).values()];
  const positions=all.filter(p=>!taken.has(key(p.tile))).map(({tile,cost})=>{
   const range=Math.min(...enemies.map(v=>dist(tile,v)));
   const f=fieldRules(terrain(tile));
   const site=tile.rune;
   const ground=(Math.min(u.maxHp-u.hp,f.heal+(site==='spring'?1.5:0))-f.harm-ventDamage(tile)-f.burn*.4+f.cover*.4+Number(f.haste)*.18
    +Number(site==='shield')*.46+Number(site==='spark'&&u.charge<3)*.33+Number(site==='stride')*.18)*defensiveness;
   const lane=approach===0?0:Math.min(1,Math.abs(tile.r-home.r)*.6)*.37;
   const gap=hunter?1:sniper?4:3;
   const commit=enemy&&formation!==0&&(!hunter||range===1)&&!fieldRules(terrain(home)).harm;
   const pickup=!enemy&&b.find&&!u.weapon&&!b.find.ineligible.includes(u.seat)&&same(b.find,tile)?1.05:0;
   // Only the same public volley available to every human is considered.
   let risk=0;
   if(!enemy)for(const o of salvos)if(o.aim&&o.spell){
    const s=spells[o.spell],d=dist(tile,o.aim);
    if(d<=s.radius)risk+=Math.max(1,s.damage-d)+Number(!f.wet);
   }
   const preference=role?approachValue(role,u,tile,range,patientAt?dist(tile,patientAt):Infinity,
    (u.hero==='treevor_mason'||u.hero==='joh_haynes')&&b.tiles.some(t=>solid(t)&&dist(t,tile)===1)):0;
   const utility=preference+pickup+ground+tile.height*.16+lane-cost*(commit?1.9:.13)-Math.max(0,range-gap)*(hunter ? .43 : .2)-Math.max(0,gap-range)*.09-risk*defensiveness;
   return {tile,cost,utility,range};
  });
  const shortlist=positions.sort((a,c)=>c.utility-a.utility).slice(0,7);
  const closest=[...positions].sort((a,c)=>a.range-c.range||c.utility-a.utility)[0];
  for(const p of [closest,positions.find(p=>p.cost===0)])if(p&&!shortlist.includes(p))shortlist.push(p);
  let best=-Infinity,selected:Order={unit:u.id};
  const guard=(.49+guardBonus(u,b)*.24+(u.hp<=3 ? .35 : 0))*defensiveness;
  const bends=b.floor>2&&(!enemy||formation===1||role==='bank');
  // A hunter advances to put pressure on a flank. A sniper plants their
  // feet between relocations. Alternate shield windows so opponents can
  // read the timing without peeking at the actual destination.
  const shieldLine=enemy&&b.formation==='guard'&&b.round===1&&u===friends[0];
  const shieldTurn=role==='keeper'&&!!patient&&b.round%2===0;
  const brace=shieldLine||shieldTurn||!enemy||u.hp*2<=u.maxHp&&formation===0;
  // A staggered front makes a defeated enemy's absence count. One
  // supporting creature in a three-unit formation spends a visible
  // beat guarding a friend instead of adding another simultaneous shot.
  if(enemy&&friends.length>=3&&u.creature&&formation===0){
   const ally=friends.find(a=>a!==u&&a.hp<a.maxHp)??friends[0];
   const safe=positions.filter(p=>dist(p.tile,ally)===1&&!fieldRules(terrain(p.tile)).harm);
   if(safe.length)return {unit:u.id,action:'guard',...(safe[0].cost?{move:at(safe[0].tile)}:{})};
  }
  if(enemy&&b.floor===2&&b.round%3===0)return {unit:u.id};
  for(const {tile:start,cost,utility,range} of shortlist){
   if(sliced)yield;
   if(enemy&&b.floor===2&&cost&&formation!==0)continue;
   if(enemy&&cost>1&&formation!==0&&!fieldRules(terrain(home)).harm)continue;
   const available=4-cost;
   const order:Order={unit:u.id,...(cost?{move:at(start)}:{})};
   const accept=(potential:number,candidate:Order,ap:number)=>{
    const acts=brace&&available>ap&&candidate.action!=='guard';
    const protecting=shieldLine&&(acts||guarding(candidate))&&friends.some(v=>v!==u&&dist(v,start)===1);
    const help=shieldTurn&&patientAt&&dist(start,patientAt)===1&&(acts||guarding(candidate));
    const score=potential+utility+(help?1.32:0)+(acts?guard:0)+(protecting?1.1:0);
    if(score>best){
     selected=acts?{...candidate,guard:true}:candidate;
     best=score;
    }
   };
   accept(guard+Number(!!u.brain&&u.brain==='support'&&range<3)*.2,{...order,action:'guard'},1);
   for(const v of enemies)if(canStrike(tiles,u,start,cell(v))){
    const direct=2+attackBonus({...u,...at(start)},v,b,undefined);
    const worth=(pressureCount.get(v.id)??0)>=2 ? .05 : (focus.get(v.id)??0)>=v.hp ? .15 : 1;
    const urgency=v.hp<=direct?2:fieldRules(terrain(cell(v))).cover?1.1:0;
    const patient=u.weapon==='staff'?nearestPatient(friends,{...u,...at(start)}):undefined;
    const bonus=patient?Math.min(2,patient.maxHp-patient.hp)*(night ? .5 : 1):
     u.weapon==='saber'&&!v.status.burn&&!v.status.wet?1.3:
     u.weapon==='sickle'?Number(v.charge>0)+Number(!!v.status.ward):
     u.weapon==='maul'?1.1:u.weapon==='trident'&&dist(start,v)===2 ? .35 : 0;
    accept((direct+bonus+(hunter?1.8:0)+urgency+.46+(wants?.get(v)??0))*worth,{...order,action:'strike',aim:at(v)},1);
   }
   const viaTiles=bends&&available>=2+turnCost?b.tiles.filter(z=>!solid(z)&&!same(start,z)&&dist(start,z)<=3&&sight(tiles,start,z)).sort((a,c)=>{
    const prior=(z:Tile)=>Number(escort.has(key(z)))*8+Number(!!z.field)*4+Number(z.r!==start.r);
    return prior(c)-prior(a);
   }).slice(0,12):[];
   for(const spell of book){
    if(spell.ap>available)continue;
    if(sliced)yield;
    if(spell.effect?.includes('wall')){
     // Block a live firing lane towards a threatened friend instead of
     // aiming a wall at an occupied tile. It rises after this volley.
     if(modern&&enemy&&!night&&friends.length>1&&formation!==0){
      for(const ally of friends){
       if(ally===u||ally.brain==='sentry')continue;
       const protect=cell(ally);
       const threats=enemies.filter(v=>dist(v,protect)>=2&&dist(v,protect)<=6&&sight(tiles,cell(v),protect));
       if(!threats.length||threats.length===1&&ally.hp>ally.maxHp/2)continue;
       const screen=tiles.get(key(add(protect,direction(protect,threats[0]))));
       if(!screen||screen.rune||taken.has(key(screen))||b.units.some(v=>alive(v)&&same(v,screen))||!canCast(tiles,u,spell,start,screen))continue;
       const blocked=threats.filter(v=>same(add(protect,direction(protect,v)),screen)).length;
       accept(1+blocked*1.6+Number(ally.hp<=ally.maxHp/2)*1.6,{...order,action:'cast',spell:spell.id,aim:at(screen)},spell.ap);
      }
     }
     continue;
    }
    const aims=new Map<string,Tile>();
    if(spell.damage)for(const v of enemies){
     aims.set(key(v),cell(v));
     if(spell.radius)for(const next of enemies)if(v!==next&&dist(v,next)<=spell.radius*2){
      const midpoint=tiles.get(key(add(v,direction(v,next))));
      if(midpoint)aims.set(key(midpoint),midpoint);
     }
    }
    if(spell.heal)for(const ally of friends)if(ally.hp<ally.maxHp){
     const t=ally===u?start:cell(ally);
     aims.set(key(t),t);
    }
    for(const {inlet} of links.values())if(linkValue(spell,inlet,start)>.25)aims.set(key(inlet),inlet);
    if(matches&&matchLabel(spell))for(const t of near){
     if(matches.get(t)===spell.element&&!aims.has(key(t))&&dist(start,t)<=spell.range+3&&fieldValue(spell,t,start)>.65)aims.set(key(t),t);
    }
    if(!spell.effect?.includes('wall'))for(const t of viable){
     if(aims.has(key(t))||dist(start,t)>spell.range+3)continue;
     if(trailValue(spell,t,start)>.65||
        b.currents&&u.echo&&u.echo!==spell.element&&trailValue(spell,t,start,undefined,true)>.65)aims.set(key(t),t);
    }
    for(const aim of aims.values()){
     const straight=canCast(tiles,u,spell,start,aim);
     if(straight)scoreSpell(spell,aim);
     if(!spell.damage||spell.ap+turnCost>available)continue;
     // Keep the best distinct corner. Redirect first through a useful
     // field or guarding friend, otherwise around a rock or on a flank.
     let bestRoute=-Infinity,corner:Tile|undefined;
     for(const via of viaTiles){
      if(!canCast(tiles,u,spell,start,aim,via))continue;
      const relay=escort.get(key(via));
      const borrowed=cornerLoan(via,spell.element);
      const changed=borrowed&&borrowed!==spell.element;
      const detour=dist(start,via)+dist(via,aim)>dist(start,aim);
      if(straight&&role!=='bank'&&!changed&&!(detour&&approach===1)&&(u.trait!=='steezo'&&!u.perks.some(p=>['lens','morrow','coal'].includes(p))))continue;
      const bonus=(role==='bank'&&changed?1.12:0)+(changed ? .36*control : 0)+(detour&&approach===1 ? .62 : 0)+(relay?.hp ? .16 : 0)-turnCost*.12;
      if(bonus>bestRoute){bestRoute=bonus;corner=via}
     }
     if(corner)scoreSpell(spell,aim,corner,bestRoute);
    }
   }
   function scoreSpell(spell:Spell,aim:Tile,via?:Tile,bonus=0,echo=false){
    if(!echo&&u.echo&&u.echo!==spell.element)scoreSpell(spell,aim,via,bonus-.1,true);
    let value=bonus+(links.size?linkValue(spell,aim,start):0);
    if((!echo||b.currents)&&sources.length)value+=trailValue(spell,aim,start,via,echo);
    if(!echo&&matches)value+=fieldValue(spell,aim,start,via);
    const source={...u,...at(start)};
    if(spell.damage)for(const v of enemies){
     const ring=dist(aim,v);
     if(ring>spell.radius)continue;
     const assigned=focus.get(v.id)??0;
     const loan=via&&cornerLoan(via,spell.element);
     const f=fieldRules(b.pairs?
      pairOnTile(cell(v),pair(spell.element,echo?u.echo:undefined,loan,arrivalElement(source,spell,start,via))):
      [...terrain(cell(v)),spell.element,...(loan?[loan]:[]),...(echo?[u.echo!]:[])]);
     const power=Math.max(1,spell.damage-ring)+attackBonus(source,v,b,spell,via);
     const capped=(pressureCount.get(v.id)??0)>=2;
     const harm=(capped?0:power)+f.harm-f.heal-(spell.effect?.includes('pierce')?0:f.cover+Number(!!v.status.ward));
     let push=0;
     if(spell.push){
      const away=ring?aim:via??start;
      const dir=spell.push<0?direction(v,away):direction(away,v);
      let p=cell(v);
      for(let j=0;j<Math.abs(spell.push)+pushBonus(source,v,b);j++){
       const z=tiles.get(key(add(p,dir)));
       if(!z||solid(z)){push=1.7;break}
       if(b.units.some(a=>alive(a)&&same(a,z))){push=1;break}
       p=z;
       push=fieldRules(terrain(p)).harm*.8+ventDamage(p);
      }
     }
     if(role==='driver'&&spell.push)push+=push>0?1.32:.44;
     const effect=Number(!!spell.effect?.match(/root|blind|burn/))*.55+f.burn*.6+Number(f.blind)*.3+f.drain*.15+Number(!!spell.effect?.includes('drain')&&u.hp<u.maxHp)*.5;
     if(modern&&enemy&&!capped){
      if(spell.effect?.includes('root')&&!v.status.root)value+=f.harm||range<=2?1.4:.6;
      if(spell.effect?.includes('blind')&&!v.status.blind&&dist(v,start)>=4)value+=.75;
      if(spell.effect?.includes('pierce')&&v.status.ward)value+=.6;
      if(spell.effect?.includes('burn')&&(v.status.wet||f.wet))value-=.55;
     }
     const pressure=(v.hp-assigned<=harm&&v.hp>assigned?1.3:0)+Number(v.hp<v.maxHp)*.25;
     // Never spend a third hit purely for damage. An important push
     // can still justify giving the target a defensive response.
     value+=capped?control*(push+effect)-1.5:(Math.max(.15,harm)+pressure+(wants?.get(v)??0)+control*(push+effect))*(v.hp<=assigned ? .1 : 1);
    }
    if(spell.heal)for(const v of friends){
     const r=dist(v.id===u.id?start:v,aim);
     if(r<=spell.radius)value+=Math.min(v.maxHp-v.hp,Math.max(1,spell.heal-r)+healingBonus(u,v))*(night ? .4 : 1)*setup*defensiveness;
    }
    accept(value+(spell.signature ? .28 : 0),{...order,action:'cast',spell:spell.id,aim:at(aim),...(echo?{echo:true}:{}),...(via?{via:at(via)}:{})},spell.ap+(via?turnCost:0));
   }
  }
  return selected;
 }
}
