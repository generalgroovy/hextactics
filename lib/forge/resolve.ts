import {matchArea,matches} from './matches.ts';
import {direction} from './hex-grid.ts';
import {wake} from './wake.ts';
import {ringWaves,pulseElements} from './rings.ts';
import {spells} from './content.ts';
import {arm,nearestPatient,relaySchool,weapons,type WeaponId} from './weapons.ts';
import {canStrike,protectBlock,terrainLoan} from './geometry.ts';
import {at,key,same,dist,rallyHp,type Battle,type Beat,type Element,type Fighter,type Hex,type Order,type Outcome,type Sign} from './model.ts';
import {alive,canCast,guarding,hostile,issue,path,tileMap} from './geometry.ts';
import {contacts,ingredients,flying,type Shot} from './flight.ts';
import {dusk,fieldRules,terrain,ordered,reaction,pair} from './reactions.ts';
import {ground,paint,tickFields,shove,displace,mark,cleanse,type Force,type Imprint} from './terrain.ts';
import {healingBonus,attackBonus,guardBonus,pushBonus,arrivalElement} from './traits.ts';
import {points,tenths} from './points.ts';
import {stream} from './world.ts';

type Blow={actor:string;amount:number;pierce?:boolean;elements?:Element[];weapon?:WeaponId;centre?:boolean};
type RecordOfHits={blows:Blow[];heals:Blow[];marks:string[]};
function stable(a:Fighter,b:Fighter){return a.id<b.id?-1:a.id>b.id?1:0}

// One draw per caster and round. Re-aiming, editing an order, hovering
// a preview or changing the number of targets cannot change the result.
export function damageRoll(b:Pick<Battle,'rolls'|'seed'|'floor'|'round'>,actor:string){
 if(!b.rolls)return {crit:false,offset:0};
 const draw=stream(b.seed+'/damage/'+b.floor+'/'+b.round+'/'+actor);
 const crit=draw()<.05,spread=draw();
 return {crit,offset:spread<.25?-1:spread<.75?0:1};
}

/** Orders are validated against the original snapshot. A failed movement
 * can change a shot's reach, never its original aim. No effect can silence
 * or defeat a caster before the whole volley has been launched. */
export function resolve(b:Battle,orders:Order[]):Outcome{
 const battle:Battle=structuredClone(b);
 const events:Beat[]=[];
 if(b.winner)return {battle,events};
 const valid=new Map<string,Order>();
 for(const o of orders)if(!issue(b,o)&&!valid.has(o.unit))valid.set(o.unit,o);
 const actors=battle.units.filter(alive).sort(stable);
 const action=(u:Fighter)=>valid.get(u.id);
 const original=(u:Fighter)=>b.units.find(x=>x.id===u.id)!;
 const tiles=tileMap(battle),cell=(u:Hex)=>tiles.get(key(u))!;
 const guards=new Set(actors.filter(u=>action(u)&&guarding(action(u)!)).map(u=>u.id));
 const held=new Set<string>(),spent=new Set<string>(),reflected=new Set<string>();
 const impacts:Beat[]=[],fields:Beat[]=[];
 function activate(u:Fighter,id:Sign,phase:Beat['phase'],element:Element,text:string){
  if(u.sign!==id||u.signUsed)return false;
  u.signUsed=true;
  const list=phase==='field'?fields:phase==='impact'?impacts:events;
  list.push({phase,kind:'sign',actor:u.id,target:u.id,to:at(u),elements:[element],text});
  return true;
 }
 const hunts=new Set<string>(),kept=new Set<string>();
 const misses=(u:Fighter,text:string)=>events.push({phase:'cast',kind:'miss',actor:u.id,to:at(u),text});
 for(const u of actors){
  const o=action(u);
  if(!o?.move||same(o.move,u))continue;
  const from=at(u),to=at(o.move);
  if(actors.some(v=>v!==u&&action(v)?.move&&same(action(v)!.move!,to))){
   events.push({phase:'move',kind:'bounce',actor:u.id,from,to,text:'Blocked'});
  }else{
   Object.assign(u,to);
   events.push({phase:'move',kind:'move',actor:u.id,from,to,path:path(b,o)});
   activate(u,'hare','move','air','Hare · +2 move');
  }
 }
 // A shield follows its recipient, even if a move bounced. Apply it
 // once after terrain and ordinary block, before any hit effects.
 const shields=new Map<string,Beat>();
 for(const u of actors){
  const aim=action(u)?.protect;
  if(!aim||shields.has(aim))continue;
  const ally=actors.find(a=>a.id===aim)!;
  const shield:Beat={phase:'cast',kind:'protect',actor:u.id,target:aim,from:at(u),to:at(ally),amount:0,text:'Protect'};
  events.push(shield);
  shields.set(aim,shield);
 }
 const shots:Shot[]=[],paints:Imprint[]=[],force=new Map<string,Force>();
 const lenders=new Map<string,Fighter>();
 const ledger=new Map(actors.map(u=>[u.id,{blows:[],heals:[],marks:[]} as RecordOfHits]));
 const book=(u:Fighter)=>ledger.get(u.id)!;
 for(const u of actors){
  const o=action(u);
  if(!o)continue;
  if(guards.has(u.id)){
   held.add(u.id);
   if(u.sign==='oak'&&!u.signUsed){
    u.signUsed=true;
    for(const ally of actors)if(!hostile(u,ally)&&dist(u,ally)<=1)book(ally).marks.push('ward');
    events.push({phase:'cast',kind:'sign',actor:u.id,target:u.id,to:at(u),text:'Oak · shared Ward',elements:['earth']});
   }
   events.push({phase:'cast',kind:'guard',actor:u.id,to:at(u),text:'Guard'});
  }
  if(o.action==='strike'){
   const target=actors.find(x=>hostile(x,u)&&same(original(x),o.aim!));
   if(!target||!canStrike(tiles,u,cell(u),cell(target))){
    misses(u,'Out of reach');continue;
   }
   held.add(u.id);
   const w=u.weapon&&weapons[u.weapon];
   events.push({phase:'cast',kind:'strike',actor:u.id,target:target.id,from:at(u),to:at(target),text:w?w.name:'Strike',...(w?{elements:[w.element]}:{})});
   book(target).blows.push({actor:u.id,amount:2+attackBonus(u,target,battle,undefined),weapon:u.weapon,pierce:u.weapon==='sickle'});
  }
  if(o.action!=='cast')continue;
  const spell=spells[o.spell!],aim=at(o.aim!);
  if(!canCast(tiles,u,spell,cell(u),cell(aim),o.via)||
     spell.effect?.includes('wall')&&actors.some(v=>same(v,aim))){
   misses(u,'Cast blocked');continue;
  }
  const via=o.via&&at(o.via);
  let borrowed:Element|undefined;
  if(via&&!(b.pairs&&o.echo)){
   const relay=actors.find(v=>same(v,via)&&!hostile(u,v)&&guards.has(v.id));
   if(relay)lenders.set(u.id,relay);
   borrowed=relay?relaySchool(relay):terrainLoan(cell(via),spell.element,b.currents);
  }
  if(via&&u.sign==='comet'&&!u.signUsed&&!(b.reunion&&b.round===1)){
   u.signUsed=true;
   events.push({phase:'cast',kind:'sign',actor:u.id,target:u.id,to:at(u),text:'Comet · free Bend',elements:['air']});
  }
  // An echo rides the whole flight. A relay joins only after the corner.
  // Never spend a stored element on a cast that failed to launch.
  shots.push({source:u,spell,aim,via,borrowed,echo:o.echo?u.echo:undefined});
  // A short spell does not spend the extra reach. Test the actual firing
  // position, including a failed move and the two segments of a Bend.
  if(u.sign==='lantern'&&!u.signUsed&&!canCast(tiles,{...u,signUsed:true},spell,cell(u),cell(aim),via)){
   activate(u,'lantern','cast','light','Lantern · +2 range');
  }
  if(o.echo&&u.echo){
   if(activate(u,'moth','cast',u.echo,'Moth · kept '+u.echo+' · +1 charge'))kept.add(u.id);
   else delete u.echo;
  }
  if(spell.signature)spent.add(u.id);
 }
 // Interceptions paint fields but cannot deliver direct effects.
 const clashes=contacts(shots,b.pairs);
 for(const clash of clashes){
  const {time,tile,shots:group,elements}=clash;
  for(const s of group){
   const u=s.source;
   held.add(u.id);
   if(activate(u,'mirror','impact','light','Mirror · Ward + charge')){
    reflected.add(u.id);
    book(u).marks.push('ward');
   }
   if(!u.sign||u.seat<0||u.echo)continue;
   // Catch a rival's cast, never a teammate's or the element we threw.
   // Preserve the first unspent echo even if more projectiles meet.
   const other=group.find(x=>hostile(x.source,u)&&x.spell.element!==s.spell.element);
   if(other){
    u.echo=other.spell.element;
    fields.push({phase:'field',kind:'echo',actor:u.id,target:u.id,to:at(u),elements:[u.echo],text:'Caught '+u.echo});
   }
  }
  const area=battle.tiles.filter(t=>dist(t,tile)<=1).map(at);
  if(tiles.has(key(tile)))paints.push({centre:tile,elements,radius:1});
  impacts.push({phase:'impact',kind:'clash',actor:group[0].source.id,target:group[1].source.id,to:tile,area,elements,time,text:reaction(elements).name});
 }
 for(const s of shots){
  const {source:u,spell,aim,via}=s;
  const contact=clashes.find(c=>c.shots.includes(s));
  const time=contact?.time??1;
  const lender=lenders.get(u.id);
  if(lender&&time>.5&&s.borrowed){
   book(lender).marks.push('ward');
   events.push({phase:'cast',kind:'relay',actor:u.id,target:lender.id,to:at(lender),elements:[s.borrowed],text:'Relay · Ward'});
  }
  const infusion=contact?undefined:arrivalElement(u,spell,cell(u),via);
  const elements=b.pairs?pair(spell.element,s.echo,time>.5?s.borrowed:undefined,infusion)
   :ordered([...ingredients(s,time),...(infusion?[infusion]:[])]);
  const area=contact?[]:battle.tiles.filter(t=>dist(t,aim)<=spell.radius).map(at);
  // A pair joins after the corner. Keep its origin for the replay so a
  // chosen echo, Guard relay or early interception cannot receive credit.
  const carried=b.currents&&via&&s.borrowed&&!lender&&time>.5&&terrain(cell(via)).length===2?s.borrowed:undefined;
  events.push({phase:'cast',kind:'cast',actor:u.id,from:at(u),to:contact?flying(s,time):aim,
   via,area,elements,time,text:spell.name,...(carried?{carried}:{})});
  if(contact)continue;
  const tags=spell.effect?.split(' ')??[];
  paints.push({centre:aim,elements,radius:spell.radius,freeze:tags.includes('freeze'),wall:tags.includes('wall')});
  // A match is a consequence of this exact landing, never an extra attack.
  // Read every source before applying any terrain or force. Reuse the normal
  // ledger for Guard, simultaneous healing, opposing pushes and overtime.
  if(battle.surges&&elements.length===1){
   const e=spell.element,from=via??u;
   const extra=matchArea(battle,tiles,spell,from,cell(aim));
   if(extra.length){
    impacts.push({phase:'impact',kind:'surge',actor:u.id,from:aim,to:aim,area:extra,elements:[e],text:matches[e].name});
    if(e==='earth'){
     for(const centre of extra)paints.push({centre,elements,radius:0,wall:true});
    }else if(e==='fire'||e==='water'){
     paints.push({centre:aim,elements,radius:2,area:extra,iceRun:e==='water'});
    }else{
     for(const v of actors){
      if(!extra.some(t=>same(t,v)))continue;
      if(e==='light'&&!hostile(u,v)){
       book(v).marks.push('cleanse');
       if(dist(v,aim)===2)book(v).heals.push({actor:u.id,amount:1,elements});
       if(v.hp<v.maxHp||v.status.burn||v.status.blind||v.status.root)held.add(u.id);
      }else if(hostile(u,v)&&(e==='air'||e==='dark')){
       if(e==='dark')shove(force,v,aim,-1,u.id);
       else {
        const d=direction(v,aim);
        shove(force,v,{q:v.q-d.q,r:v.r-d.r},2,u.id);
       }
       held.add(u.id);
      }
     }
    }
   }
  }
  for(const v of actors){
   const ring=dist(v,aim);
   if(ring>spell.radius)continue;
   const hit=book(v);
   if(!hostile(v,u)){
    if(spell.heal){
     hit.heals.push({actor:u.id,amount:Math.max(1,spell.heal-ring)+healingBonus(u,v),elements});
     if(v.hp<v.maxHp)held.add(u.id);
    }
    for(const k of ['haste','ward','cleanse'])if(tags.includes(k)){
     hit.marks.push(k);held.add(u.id);
    }
    continue;
   }
   held.add(u.id);
   if(spell.damage){
    const amount=Math.max(1,spell.damage-ring)+attackBonus(u,v,battle,spell,via);
    hit.blows.push({actor:u.id,amount,elements,pierce:tags.includes('pierce'),centre:ring===0});
    if(tags.includes('drain'))book(u).heals.push({actor:u.id,amount:1,elements});
   }
   for(const k of ['burn','wet','root','blind'])if(tags.includes(k))hit.marks.push(k);
   if(spell.push){
    const amount=Math.sign(spell.push)*(Math.abs(spell.push)+pushBonus(u,v,battle));
    shove(force,v,ring?aim:via??u,amount,u.id);
   }
  }
 }
 if(battle.craft&&battle.floor>=4)for(const e of events){
  if(e.kind!=='cast'||!e.area?.length)continue;
  const u=actors.find(a=>a.id===e.actor)!;
  const trail=wake(tiles,e,spells[action(u)!.spell!].element,battle.currents);
  if(!trail)continue;
  // Deposit only the line. Distance from the source determines lifetime,
  // and a Vortex always pulls back toward that source.
  paints.push({centre:trail.from!,area:trail.area,elements:trail.elements!,radius:3});
  impacts.push(trail);
 }
 // Only an actual landing can sound a ring. Splash, a passing ray, a
 // collision and the far wave itself must never retrigger the mechanism.
 const waves=ringWaves(battle,events),charged=new Map<string,string>();
 for(const wave of waves){
  const guard=actors.find(a=>same(a,wave.to)&&guards.has(a.id));
  for(const id of wave.actors!){
   const u=actors.find(a=>a.id===id)!;
   const elements=pulseElements(battle,spells[action(u)!.spell!].element);
   paints.push({centre:wave.to,elements,radius:1,area:wave.area});
   if(guard&&u!==guard&&!hostile(u,guard)){
    charged.set(u.id,guard.id);charged.set(guard.id,u.id);
   }
  }
  impacts.push(wave);
 }
 // Compute cover from the shared landing and old board, before impacts
 // or any health changes. Every target spends its protection only once.
 const cover=new Map<string,number>();
 for(const u of actors){
  const ally=actors.find(v=>v!==u&&!hostile(u,v)&&guards.has(v.id)&&dist(u,v)===1);
  const aid=b.aid?.find(a=>a.unit===u.id);
  cover.set(u.id,(guards.has(u.id)?2+guardBonus(u,battle):Number(!!ally))+Number(!!u.status.ward)+(aid?2:0));
  if(aid){
   if(aid.heal)book(u).heals.push({actor:u.id,amount:2,elements:['light']});
   events.push({phase:'cast',kind:'aid',target:u.id,to:at(u),text:'Shield +'+points(2)+(aid.heal?' · heal':'')});
  }
 }
 delete battle.aid;
 const pulls=paint(battle,paints,fields);
 // Another landing can melt the lane or turn part of it into Steam.
 // The art and the planner must promise only the ice that actually formed.
 for(let i=impacts.length-1;i>=0;i--){
  const beat=impacts[i];
  if(beat.kind!=='surge'||beat.elements?.[0]!=='water')continue;
  beat.area=beat.area!.filter(h=>cell(h).ground==='ice');
  if(!beat.area.length)impacts.splice(i,1);
 }
 for(const trail of impacts)if(trail.kind==='wake'){
  // Another simultaneous landing may take precedence on part of the line.
  // Show the actual result on each tile through the ordinary field beats.
  trail.text=reaction(trail.elements!).name;
 }
 for(const wave of waves){
  // The actual surface wins over any predicted pair, including two
  // simultaneous casts on the same endpoint or a field already there.
  wave.elements=terrain(cell(wave.to));
  wave.text=reaction(wave.elements).name;
  // Dark can reverse a bridge gust. Let the actual Vortex pull act
  // once instead of silently cancelling it with the outward gust.
  if(battle.form==='ford')for(const v of actors){
   if(wave.area!.some(h=>same(h,v))&&!pulls.has(key(v)))shove(force,v,wave.to,1);
  }
 }
 const losses=new Map<string,number>(),chargeDelta=new Map<string,number>(),drained=new Map<string,number>();
 const change=(u:Fighter,n:number)=>chargeDelta.set(u.id,(chargeDelta.get(u.id)??0)+n);
 for(const u of actors){
  const pull=pulls.get(key(u));
  if(pull)shove(force,u,pull,-1);
  const h=book(u),f=fieldRules(terrain(cell(u)));
  let sharedBlock=cover.get(u.id)!,spellBlock=f.cover;
  const shield=shields.get(u.id);
  let blocked=0,harm=0;
  // Two direct hits per target on either side. Other attacks still
  // paint, push, apply marks and intercept. Prefer piercing blows
  // on a tie, then the stable actor order.
  if(h.blows.length>2){h.marks.push('ward');change(u,1)}
  const ranked=h.blows.length<=2?h.blows:[...h.blows].sort((a,b)=>b.amount-a.amount||Number(!!b.pierce)-Number(!!a.pierce));
  for(const blow of ranked.slice(2)){
   impacts.push({phase:'impact',kind:'excess',actor:blow.actor,target:u.id,to:at(u),elements:blow.elements,text:'Hit limit · Ward + charge'});
  }
  for(const blow of ranked.slice(0,2)){
   let amount=blow.amount;
   if(!blow.pierce){
    const fromCell=blow.elements?Math.min(amount,spellBlock):0;
    amount-=fromCell;spellBlock-=fromCell;
    const fromGuard=Math.min(amount,sharedBlock);
    amount-=fromGuard;sharedBlock-=fromGuard;
    blocked+=fromGuard+fromCell;
    if(shield&&amount){
     const soak=Math.min(amount,protectBlock-shield.amount!);
     amount-=soak;blocked+=soak;shield.amount!+=soak;
    }
   }
   if(amount){
    // Connecting hits only. A blocked or excess hit cannot spend a sign.
    // Health still reflects the start of the volley, so Wolf is independent
    // of which target or spell happens to appear first in the order list.
    const w=blow.weapon,source=actors.find(a=>a.id===blow.actor)!;
    if(!blow.elements){
     if(activate(source,'ram','impact','earth','Ram · +'+points(2)+' damage, push 1')){
      amount+=2;
      shove(force,u,source,1,source.id);
     }
    }else{
     if(blow.centre&&activate(source,'sun','impact','light','Sun · +'+points(1)+' centre damage'))amount++;
     if(u.hp<u.maxHp&&source.sign==='wolf'&&!source.signUsed)hunts.add(source.id);
    }
    // Roll only the unblocked portion. A hit can spend a sign, a block
    // cannot. Keep the sum exact across simultaneous fractional hits.
    const {crit,offset}=damageRoll(b,source.id);
    const loss=Math.round(points(amount)*(crit?1.25:1))+offset;
    harm=tenths(harm+loss/10);
    impacts.push({phase:'impact',kind:'hit',actor:blow.actor,target:u.id,to:at(u),elements:w?[weapons[w].element]:blow.elements,
     amount:loss/10,...(crit?{crit:true as const}:{}),text:(crit?'Crit ':'')+'−'+loss});
    // Effects require a connecting hit. Stage them before applying any
    // health or charge change, even if the patient acts earlier in the list.
    if(w){
     if(w==='saber')h.marks.push('ignite');
     if(w==='trident'){
      h.marks.push('wet');
      if(dist(source,u)===2)shove(force,u,source,-1,source.id);
     }
     if(w==='maul')shove(force,u,source,2,source.id);
     if(w==='staff')book(nearestPatient(actors,source)).heals.push({actor:source.id,amount:2,elements:['light']});
     if(w==='sickle'&&!spent.has(u.id)&&u.charge>(drained.get(u.id)??0)&&source.charge<3){
      drained.set(u.id,(drained.get(u.id)??0)+1);
      change(u,-1);change(source,1);
      impacts.push({phase:'impact',kind:'steal',actor:source.id,target:u.id,to:at(u),text:'Charge −1',elements:['dark']});
     }
    }
   }
  }
  // Guard and personal Ward absorb first. If neither point of help
  // from another room was needed, retain one Ward for the next turn.
  if(sharedBlock>=2&&b.aid?.some(a=>a.unit===u.id&&a.reserve)&&!h.marks.includes('ward')){
   h.marks.push('ward');
   impacts.push({phase:'impact',kind:'aid',target:u.id,to:at(u),text:'Shield → Ward'});
  }
  if(blocked)impacts.push({phase:'impact',kind:'blocked',target:u.id,to:at(u),amount:blocked,text:'Blocked '+points(blocked)});
  losses.set(u.id,harm);
 }
 for(const u of actors){
  const h=book(u),f=fieldRules(terrain(cell(u)));
  let harm=losses.get(u.id)!;
  const purge=h.marks.includes('cleanse')||f.cleanse;
  const burn=u.status.burn&&!u.status.wet&&!f.wet&&!purge&&!h.marks.includes('wet');
  const previous=u.status;
  u.status={};
  for(const [id,n] of Object.entries(previous))if(n>1)u.status[id]=n-1;
  for(const k of h.marks)if(k==='ignite')mark(u,'burn',2);else if(k!=='cleanse')mark(u,k);
  if(purge)cleanse(u);
  if(u.status.wet)delete u.status.burn;
  if(burn){
   harm=tenths(harm+1);
   impacts.push({phase:'impact',kind:'hit',target:u.id,to:at(u),elements:['fire'],amount:1,text:'Burn −'+points(1)});
  }
  // Apply all direct damage and all healing together, even across a
  // would-be knockout. Overtime reduces this volley of healing once.
  let offered=h.heals.reduce((sum,h)=>sum+h.amount,0);
  // A simultaneous hit can make Wolf useful even at full starting HP.
  const missing=tenths(u.maxHp-u.hp+harm);
  if(hunts.has(u.id)&&missing>(dusk(b.round)?Math.floor(offered/2):offered)){
   activate(u,'wolf','impact','dark','Wolf · heal');
   h.heals.push({actor:u.id,amount:2,elements:['dark']});
   offered+=2;
  }
  let healing=Math.min(missing,dusk(b.round)?Math.floor(offered/2):offered);
  u.hp=Math.max(0,tenths(u.hp+healing-harm));
  for(const offer of h.heals){
   const amount=Math.min(healing,offer.amount);
   if(!amount)continue;
   impacts.push({phase:'impact',kind:'heal',actor:offer.actor,target:u.id,to:at(u),elements:offer.elements,amount,text:'+'+points(amount)});
   healing=tenths(healing-amount);
  }
  const charge=spent.has(u.id)?Number(h.blows.length>2):u.charge+Number(held.has(u.id))+(chargeDelta.get(u.id)??0);
  u.charge=Math.min(3,charge+Number(reflected.has(u.id))+Number(kept.has(u.id)));
  // All forces have now been summed. Guard or opposing forces cancelling
  // one another should leave Anchor available for a later turn.
  const dir=force.get(u.id)?.dir;
  if(alive(u)&&dir&&(dir.q||dir.r)&&!guards.has(u.id)&&activate(u,'anchor','impact','earth','Anchor · held ground, Ward')){
   force.delete(u.id);
   mark(u,'ward');
  }
 }
 // A Rally catches one would-be defeat. Reserve that fighter's landing
 // through the shove phase so another body can't move onto their tile.
 // Resolve ties in the same stable order as every other simultaneous hit.
 const armed=battle.rally&&!battle.rally.spent;
 const down=()=>actors.find(u=>u.seat>=0&&!alive(u));
 const struck=armed?down():undefined;
 displace(battle,force,guards,impacts,struck);
 const fallen=struck??(armed?down():undefined);
 for(const u of actors){
  if(alive(u))ground(battle,u,!same(u,original(u)),fields);
  if(alive(u)&&u.hp*2<=u.maxHp&&activate(u,'spring','field','water','Spring · recover')){
   const amount=Math.min(tenths(u.maxHp-u.hp),dusk(b.round)?1:2);
   u.hp=tenths(u.hp+amount);
   fields.push({phase:'field',kind:'heal',actor:u.id,target:u.id,to:at(u),amount,elements:['water'],text:'+'+points(amount)});
  }
  if(alive(u)&&charged.has(u.id)&&u.charge<3){
   u.charge++;
   fields.push({phase:'field',kind:'ringCharge',actor:charged.get(u.id),target:u.id,to:at(u),amount:1,text:'Guard link · +1 charge'});
  }
  if(!alive(u)&&u.seat>=0&&battle.rally&&!battle.rally.spent&&(!fallen||fallen===u)){
   u.hp=Math.min(u.maxHp,rallyHp);
   battle.rally.spent=true;
   fields.push({phase:'field',kind:'rally',target:u.id,to:at(u),amount:u.hp,text:'Rally · '+points(u.hp)+' HP'});
  }
  if(!alive(u)){
   fields.push({phase:'field',kind:'defeat',target:u.id,to:at(u),text:u.name+' down'});
   u.status={};
  }else for(const id of Object.keys(u.status))if(!original(u).status[id]){
   fields.push({phase:'field',kind:'status',target:u.id,to:at(u),text:id});
  }
 }
 // Collect once after movement, knockback and ground damage. A pickup
 // cannot change the cost or range of the order that collected it.
 const find=battle.find;
 if(find){
  const taker=actors.find(a=>a.hp>0&&a.seat>=0&&same(a,find)&&!find.ineligible.includes(a.seat));
  if(taker){
   const w=find.weapon,packed=!!taker.weapon;
   if(!packed)arm(taker,w);
   fields.push({phase:'field',kind:'pickup',actor:taker.id,target:taker.id,to:at(taker),elements:[weapons[w].element],
    text:weapons[w].name+(packed?' · packed':' · equipped')});
   delete battle.find;
  }
 }
 tickFields(battle);
 battle.round++;
 if(!actors.some(u=>u.seat>=0&&alive(u)))battle.winner='foes';
 else if(!actors.some(u=>u.seat<0&&alive(u)))battle.winner='party';
 return {battle,events:[...events,...impacts,...fields]};
}
