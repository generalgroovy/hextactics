import {championSlug,championKey,MUUN_SHEYN,CHAMPIONS as originalHeroes} from './roster-v11.ts';
import {canonicalBuild} from './character-creation-v17.ts';
import {formatTile} from './board-labels-v17.ts';
import {CHAMPIONS, SPELLS, spellAccess, getSpell, combinationFor, fieldCombination, endgameForecast, collapseDamageAt, movementPath, getCell, type SimUnit, battleSpell, createSimGame, distance, getSignature, legalCasts, legalMoves, plannedProjectileClashes, resolveRound, restoreSimState, spellArea, type ExchangeRules, type Order, type SimState, type TeamPlan} from './tactics-v18.ts';
import {duelMapId} from './arena-v17.ts';

export const STOPS = ['Firefly Ford', 'Mossbell Woods', 'The Old Steps', 'Lantern Pass', 'Moonkeep'];
const TERRAIN = ['', 'WOODS', 'STEPS', 'PASS', 'KEEP'];
export const CHARMS = {
  shell: {name: 'River shell', element: 'water', text: 'After a midair clash involving your team, both survivors heal 1 HP.'},
  wing: {name: 'Swift feather', element: 'air', text: 'Move one extra hex on the first two turns of each battle.'},
  stone: {name: 'Twin stones', element: 'earth', text: 'End a round next to each other to gain 1 Ward each.'},
  lantern: {name: 'Sun lantern', element: 'light', text: 'Block 2 damage from your first hit in the opening two turns.'},
  coal: {name: 'Pocket ember', element: 'fire', text: 'When one guards, their partner recovers 2 extra Flux.'},
  seed: {name: 'Moonseed', element: 'dark', text: 'Once per fight, a lone survivor gains 2 HP and Haste.'},
  tea: {name: 'Meadow tea', element: 'light', text: 'Heal 2 extra HP before this fight and every fight after it.'},
  kite: {name: 'Storm kite', element: 'air', text: 'End on high ground to gain Haste for your next turn.'},
  mirror: {name:'Mirror scale',element:'light',text:'Your first interception each fight sends 2 damage back to the rival caster.'},
  boots: {name:'Storm boots',element:'air',text:'Cross ice or finish a move on water to zap the nearest rival within 3 hexes for 1.'},
  heart: {name:'Kindling heart',element:'fire',text:'While burning, your Fire spells deal 1 more damage per target.'},
  shadow: {name:'Shared shadow',element:'dark',text:'Once per fight, swap with a partner felled by spells. They return at 1 HP. You pay 2 HP if you have at least 3.'},
  root: {name:'Root bell',element:'earth',text:'Guard on high ground to root the nearest rival within 2 hexes for one round.'},
  rain: {name:'Rain barrel',element:'water',text:'Start each battle Wet. While Wet, a guard washes Burn and Blind off your partner.'},
  wick: {name:'Second wick',element:'fire',text:'When your spell burns an enemy, refresh your partner’s longest cooldown by one turn.'},
  lace: {name:'Silver braid',element:'light',text:'Heal your partner with a spell to give both of you 1 Ward next round.'},
} as const;
const legacyLoot:Charm[]=['shell','wing','stone','lantern','coal','seed','tea','kite'];
export type Charm = keyof typeof CHARMS;
type TrailVersion=1|2|3;
export type Trail = {
  version: TrailVersion;
  memories?:string[];
  highlight?:number;
  spent?:Charm[];
  seed: string;
  pair: string[];
  path: number[];
  battle: SimState;
};
export const validSeed = (value: string) => /^[A-Z0-9]{1,10}$/.test(value);
export function challengePair(value?:string){
  if(!value||value.length>90)return;
  const ids=value.split(',').map(championKey);
  if(ids.length===2 && ids[0]!==ids[1] && ids.every(id=>CHAMPIONS.some(c=>c.id===id)))return ids;
}
export function challengePath(run:Pick<Trail,'pair'|'seed'>){
  if(!validSeed(run.seed)||!challengePair(run.pair.join(',')))throw new Error('Invalid challenge.');
  return '/?trail='+run.seed+'&pair='+run.pair.map(championSlug).join(',');
}
export const finalStop = (trail: Trail) => trail.path.length === STOPS.length - 1;
export const trailFinished = (trail: Trail) => trail.battle.winner !== null && (trail.battle.winner !== 0 || finalStop(trail));

function shuffled<T>(values: T[], seed: string) {
  let bits = 2166136261;
  for (const letter of seed) bits = Math.imul(bits ^ letter.charCodeAt(0), 16777619) >>> 0;
  for (let i = values.length - 1; i > 0; i--) {
    bits = (Math.imul(bits, 1664525) + 1013904223) >>> 0;
    const j = Math.floor(bits / 4294967296 * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

export function trailChoices(seed: string, pair: string[], depth: number, version:TrailVersion=3) {
  // The challenge seed depends on the ordered rival pool, even for heroes
  // never drawn. Keep playable additions out of existing trail versions.
  const cast=version>=2?[...originalHeroes,MUUN_SHEYN]:originalHeroes;
  const pool=cast.map(hero=>hero.id).filter(id=>!pair.includes(id));
  const rivals = shuffled(pool, seed + '-party');
  // Give the lantern keeper a seeded visit from the Old Steps onward.
  // Leave the opening, the first fork and existing roster versions intact.
  if(version>=3 && !pair.includes('crokeh_taas')){
    const positions=Array.from({length:12},(_,i)=>i+6);
    rivals.splice(shuffled(positions,seed+'-lantern')[0],0,'crokeh_taas');
  }
  const charms = shuffled(version===1 ? legacyLoot : Object.keys(CHARMS) as Charm[], seed + '-loot');
  return [0, 1].map(side => {
    const index = depth === 0 ? 0 : (depth - 1) * 2 + side + 1;
    return {
      enemies: rivals.slice(index * 2, index * 2 + 2),
      charm: charms[index - 1] as Charm | undefined,
      route: depth && version>=2 ? side===0?'High road':'River road' : '',
      mapId: depth && version>=2 ? duelMapId('M2-'+TERRAIN[depth]+'-'+(side?'B':'A')+'-'+seed+'-'+index) : duelMapId((depth ? 'MT-' + TERRAIN[depth] + '-' : '') + seed + '-' + index),
    };
  });
}
export function trailCharms(trail: Pick<Trail, 'seed' | 'pair' | 'path'> & {version?:TrailVersion}) {
  return trail.path.map((side, i) => trailChoices(trail.seed, trail.pair, i + 1,trail.version)[side].charm!);
}
export function campHealth(hp: number, charms: Charm[], version:TrailVersion=3) {
  return Math.min(8, Math.max(hp + 3, version>=2 ? 5 : 3) + (charms.includes('tea') ? 2 : 0));
}

export type StudySlot=number|null;

// Never offer a previously equipped starter or repeat an offer in one run.
// The two roads have different guardians, so revisiting a seed on the other
// road can teach a different spell. Neither previews nor skipping reroll it.
export function trailLesson(run:Pick<Trail,'pair'|'seed'|'path'|'version'|'battle'>,seat:number){
  const unit=run.battle.units[seat];
  if(!unit || unit.owner!==0 || run.battle.winner!==0 || run.path.length>=STOPS.length-1)return;
  // A pre-Sylph run keeps its original Fire slot until a fresh start.
  const legacy=unit.championId===MUUN_SHEYN.id && unit.affinities.fire;
  const hero=legacy?{championId:unit.championId,loadout:['stone','bulwark','radiant_bolt','ember'],affinities:unit.affinities}:canonicalBuild(unit.championId);
  const pool=shuffled(SPELLS.filter(s=>!hero.loadout.includes(s.id) &&
    spellAccess(hero.championId,s.id,hero.affinities).unlocked),run.seed+'-lesson-'+hero.championId);
  for(let floor=0;floor<=run.path.length;floor++){
    const guardians=trailChoices(run.seed,run.pair,floor,run.version)[run.path[floor-1]??0].enemies.map(canonicalBuild);
    // Prefer a technique seen in this fight, then a matching discipline.
    const seen=pool.find(s=>guardians.some(g=>g.loadout.includes(s.id)));
    const offer=seen??pool.find(s=>guardians.some(g=>g.affinities[s.element]))??pool[0];
    if(!offer)return;
    pool.splice(pool.indexOf(offer),1);
    if(floor!==run.path.length)continue;
    if(unit.loadout.includes(offer.id))return;
    const spell=battleSpell(run.battle,unit.id,offer.id);
    const mentor=guardians.find(g=>g.loadout.includes(offer.id))?.name;
    // Support builds must still have a damage option outside their signature.
    const choices=unit.loadout.map((_,slot)=>spell.damage>0 || unit.loadout.some((id,i)=>i!==slot && getSpell(id).damage>0));
    return {spell,mentor,choices};
  }
}

export function studyKit(run:Trail, seat:number, slot:StudySlot){
  const kit=run.battle.units[seat].loadout;
  if(slot===null)return [...kit];
  const lesson=trailLesson(run,seat);
  if(!Number.isInteger(slot)||!lesson?.choices[slot])throw new Error('Pick a replaceable spell and keep one attack.');
  return kit.map((id,i)=>slot===i?lesson.spell.id:id);
}

function enterBattle(seed:string,pair:string[],path:number[],priorRun?:Trail,study:readonly StudySlot[]=[null,null]): Trail {
  const version=priorRun?.version??3, last=priorRun?.battle;
  const depth = path.length;
  const encounter = trailChoices(seed, pair, depth,version)[path.at(-1) ?? 0];
  const loadouts=priorRun ? [Object.fromEntries(pair.map((hero,i)=>[hero,studyKit(priorRun,i,study[i])])),{}] : undefined;
  const affinities=last?[Object.fromEntries(last.units.filter(u=>u.owner===0).map(u=>[u.championId,u.affinities])),{}]:undefined;
  const battle = createSimGame({seed: encounter.mapId, rosters: [pair, encounter.enemies],loadouts,affinities});
  const charms = trailCharms({seed, pair, path,version});
  for (const unit of battle.units) {
    if (unit.owner === 1) {
      unit.hp = [4, 5, 6, 7, 8][depth];
      if (depth === 4 && unit.championId === encounter.enemies[0]) unit.statuses.ward = {power: 2, turns: 1};
    } else {
      const prior = last?.units.find(hero => hero.id === unit.id);
      if (prior) unit.hp = campHealth(prior.hp, charms,version);
      if (charms.includes('rain')) unit.statuses.wet={turns:2,power:1};
      if (charms.includes('wing')) unit.statuses.haste = {turns: 2, power: 1};
      if (charms.includes('lantern')) unit.statuses.ward = {turns: 2, power: 2};
    }
  }
  return {version, seed, pair, path, battle,spent:[],memories:priorRun?.memories??[]};
}
export function startTrail(seed: string, pair: string[]) {
  if (!validSeed(seed)) throw new Error('Use up to ten letters or digits.');
  return enterBattle(seed, [...pair], []);
}
export function takeTrail(trail: Trail, side: number, study:readonly StudySlot[]=[null,null]) {
  if (trail.battle.winner !== 0 || finalStop(trail) || ![0, 1].includes(side)) throw new Error('That path is closed.');
  if(study.length!==2)throw new Error('Choose a kit for each champion.');
  return enterBattle(trail.seed, trail.pair, [...trail.path, side], trail,study);
}

// In a closing ring, don't keep throwing both parties at a contested
// spring. The healthier side can take an angle and cover it with a spell.
// Only use public landings from the last round, never another player's draft.
function coverSpring(state:SimState,side:0|1,zone:ReturnType<typeof endgameForecast>){
  if(zone.phase!=='closing')return false;
  const firstCast=state.lastResolution.findIndex(e=>e.kind==='cast'||e.kind==='fizzle');
  const movement=firstCast<0?state.lastResolution:state.lastResolution.slice(0,firstCast);
  const contenders=state.units.filter(unit=>unit.hp && movement.some(event=>
    event.kind==='bounce' && event.unitId===unit.id && event.to && !distance(event.to,zone.centre)));
  if(!contenders.some(u=>u.owner===0)||!contenders.some(u=>u.owner===1))return false;
  contenders.sort((a,b)=>b.hp-a.hp||distance(a,zone.centre)-distance(b,zone.centre)||a.owner-b.owner);
  return contenders[0].owner===side;
}

// Rivals commit before the player's draft exists. The first takes the centre,
// the second looks for a high flank. Only one offensive spell per rival per turn.
export function trailIntent(state: SimState, side: 0 | 1 = 1): TeamPlan {
  const orders: Order[] = [];
  if (state.winner !== null) return {orders};
  const targets = state.units.filter(unit => unit.owner !== side && unit.hp > 0);
  const zone=endgameForecast(state),centre=zone.centre;
  const cover=coverSpring(state,side,zone);
  const rivals = state.units.filter(unit => unit.owner === side && unit.hp > 0);
  for (const [index, unit] of rivals.entries()) {
    const wasStopped=state.lastResolution.some(e=>e.kind==='clash'&&e.participants?.includes(unit.id));
    const jammed=state.lastResolution.some(e=>e.kind==='bounce'&&e.unitId===unit.id);
    // Break the line of a previous interception instead of mirroring it
    // forever. A different opponent or an oblique angle also leaves the
    // previous landing open to a returning partner.
    const flank=wasStopped && side===1 && state.round%3===0 && state.round<7;
    const shift=flank ? 1:0;
    const target = targets[(index + shift + Math.floor((state.round - 1) / 2)) % targets.length];
    const steps = legalMoves(state, unit.id).filter(cell =>
      (!cover || distance(cell,centre)>0) &&
      !orders.some(order => order.move && !distance(order.move, cell)) &&
      !state.units.some(other => other.hp && !distance(cell, other)));
    const position = (cell: typeof steps[number]) => {
      const pressure = zone.damage ? 6 : 1;
      const changeAngle=flank
        ? Math.min(3,Math.abs((cell.q-unit.q)*(target.r-unit.r)-(cell.r-unit.r)*(target.q-unit.q))) : 0;
      const contest=jammed && state.lastResolution.some(e=>e.kind==='bounce'&&e.unitId===unit.id&&e.to&&!distance(e.to,cell));
      return distance(cell, centre) * pressure + Math.abs(distance(cell,target) - (index ? 3 : 2)) * 2
        - cell.height * (index ? 2 : 1) - Number(cell.biome === 'forest') * .6
        - changeAngle * .9 + Number(contest && !zone.damage)*3;
    };
    steps.sort((a,b) => position(a) - position(b));
    const stay = state.cells.find(cell => !distance(cell,unit))!;
    // If a support spell was aimed at this fighter, keep the rendezvous.
    const rescued = orders.some(o=>o.cast && !distance(o.cast,unit) && o.spellId && (
      battleSpell(state,o.unitId,o.spellId).heal || battleSpell(state,o.unitId,o.spellId).friendly?.length ||
      battleSpell(state,o.unitId,o.spellId).cleanse));
    const candidates = rescued ? [stay] : [stay,...steps.slice(0,7)].sort((a,b) => position(a) - position(b));
    // Keep an occupied spring through the last contraction. Don't step
    // into certain collapse damage just to find a better firing lane.
    const holding=zone.nextSafeRadius===0 && !distance(stay,centre);
    const safe=zone.damage?candidates.filter(cell=>distance(cell,centre)<=zone.safeRadius):candidates;
    const landings=holding?[stay]:safe.length?safe:candidates;
    const kit = [...unit.loadout, getSignature(unit.championId).id];
    const arsenal=kit.map(id=>battleSpell(state,unit.id,id));
    const spells=arsenal.filter(spell=>spell.damage>0);
    // A single support action per turn. Protect an advancing partner, never heal
    // opening handicaps back to full or loop heals through the closing ring.
    const partner=rivals.find(other=>other.id!==unit.id);
    const partnerMove=orders.find(order=>order.unitId===partner?.id)?.move;
    const opening=state.round===1, protectTurn=state.round<=5 && (state.round+index)%2===0;
    const needsHelp=partner && !opening && (partner.hp<=3 || partner.statuses.burn || partner.statuses.blind);
    const supporting=orders.some(o=>o.spellId&&!battleSpell(state,o.unitId,o.spellId).damage);
    const first = landings[0];
    let best: Order = {unitId:unit.id,guard:true,move:first === stay ? undefined : {q:first.q,r:first.r}};
    let score = holding ? 0 : -Infinity;
    for (const cell of landings) {
      for (const [i, spell] of spells.entries()) {
        const legal = legalCasts(state, unit.id, cell, spell.id);
        // At close quarters a safe burst cast at the user's feet cannot
        // be intercepted. Try this after a clash if the rival is in range.
        const pulse=wasStopped && zone.nextSafeRadius===0 && spell.shape==='burst' && spell.harm==='enemy'
          && distance(cell,target) <= spell.radius;
        const aim = (pulse ? legal.find(tile=>!distance(tile,cell)) : undefined)
          ?? (cover && spell.shape==='burst' ? legal.find(tile=>!distance(tile,centre)) : undefined)
          ?? legal.find(tile => !distance(tile,target)) ?? legal.sort((a,b) => distance(a,target) - distance(b,target))[0];
        if (!aim) continue;
        const footprint = spellArea(state,unit.id,spell.id,aim,cell);
        const hits = targets.filter(enemy => footprint.some(tile => !distance(tile,enemy))).length;
        const ambush=cover && !distance(aim,centre);
        if (!hits && !ambush) continue;
        const friendlyFire=spell.harm==='all' && footprint.some(at=>!distance(at,cell) || (partner && !distance(at,partnerMove??partner)));
        const value = (pulse?4:ambush?5:0) + hits * 2 + spell.damage - (friendlyFire?6:0) + (distance(aim,target) === 0 ? 2 : 0)
          + ((state.round+index) % spells.length === i ? 1.5 : 0) - position(cell) * .75;
        if (value <= score) continue;
        const candidate = {unitId:unit.id, move:cell === stay ? undefined : {q:cell.q,r:cell.r}, spellId:spell.id,cast:{q:aim.q,r:aim.r}};
        if (orders.length && plannedProjectileClashes(state,{orders:[...orders,candidate]}).length) continue;
        score = value;
        best = candidate;
      }
    }
    if(partner && !supporting && state.round<6 && (needsHelp || protectTurn)){
      const partnerAt=partnerMove??partner;
      const emergency=Boolean(needsHelp && state.round%2===0);
      for(const ward of arsenal){
        const healing=emergency && ward.heal>0 && partner.hp<4;
        const clean=ward.cleanse && (partner.statuses.burn || partner.statuses.blind);
        const guard=protectTurn && !partner.statuses.ward && ward.friendly?.some(effect=>effect.id==='ward');
        if(!healing&&!clean&&!guard)continue;
        for(const cell of landings) {
          if(!legalCasts(state,unit.id,cell,ward.id).some(at=>!distance(at,partnerAt)))continue;
          const play:Order={unitId:unit.id,move:cell===stay?undefined:{q:cell.q,r:cell.r},cast:{q:partnerAt.q,r:partnerAt.r},spellId:ward.id};
          if(plannedProjectileClashes(state,{orders:[...orders,play]}).length)continue;
          const worth=(clean?6:0)+(healing?Math.min(3,ward.heal)*3:0)+(guard?6:0)-position(cell)*.3;
          if(worth>score || (emergency&&healing&&score<8)){best=play;score=worth;}
          break;
        }
      }
    }
    orders.push(best);
  }
  return {orders};
}

// Two consecutive interceptions of the same opponent produce a backlash.
// An allied-only crossing can never charge or trigger it.
export function interceptedRivals(state:SimState){
  const foes=new Set<string>();
  for(const event of state.lastResolution){
    if(event.kind!=='clash'||!event.participants)continue;
    const active=state.units.filter(unit=>event.participants!.includes(unit.id));
    if(active.some(u=>u.owner===0))for(const unit of active)if(unit.owner===1)foes.add(unit.id);
  }
  return foes;
}

export function trailTurn(trail: Trail, orders: TeamPlan, intent = trailIntent(trail.battle), onSpringArrival?:ExchangeRules['onSpringArrival']): Trail {
  const charms = trailCharms(trail);
  const spent=new Set(trail.spent), memories=[...(trail.memories??[])];
  const before=trail.battle;
  // A quiet opening should never overwrite a later rescue. Only keep one
  // moment per stop and give a repeated tactic room to yield to another.
  const heading=STOPS[trail.path.length]+' · ';
  let highlight=trail.highlight??0;
  const remember=(line:string,priority:number)=>{
    if(priority<=highlight || memories.some(s=>s.endsWith(' · '+line)))return;
    const index=memories.findIndex(s=>s.startsWith(heading));
    memories[index<0?memories.length:index]=heading+line;
    highlight=priority;
  };
  let linked=false;
  const battle = resolveRound(before,[orders,intent],{
    onSpringArrival,
    onSpringMix:trail.version>=2?()=>{linked=true}:undefined,
    fiery:charms.includes('heart'),
    beforeDefeat(next){
      const team=next.units.filter(u=>!u.owner && before.units.some(v=>v.id===u.id && v.hp));
      const rivals=next.units.filter(u=>u.owner && before.units.some(v=>v.id===u.id && v.hp));
      const strike=(target:SimUnit,n:number,name:string)=>{
        target.hp=Math.max(0,target.hp-n);
        next.lastResolution.push({kind:'damage',unitId:target.id,owner:target.owner,q:target.q,r:target.r,amount:n,text:name+' · '+target.displayName+' loses '+n+' HP.'});
      };
      if(trail.version>=2){
        const charged=interceptedRivals(before);
        if(charged.size)for(const id of interceptedRivals(next)){
          const rival=rivals.find(u=>u.id===id);
          if(rival && charged.has(id))strike(rival,1,'Backlash');
        }
      }
      if(charms.includes('mirror')&&!spent.has('mirror')){
        const intercepted=next.lastResolution.find(e=>e.kind==='clash'&&team.some(u=>e.participants?.includes(u.id))&&rivals.some(u=>e.participants?.includes(u.id)));
        const caster=rivals.find(u=>intercepted?.participants?.includes(u.id));
        if(caster){strike(caster,2,'Mirror scale');spent.add('mirror');remember('Reflected '+caster.displayName+'’s shot.',6)}
      }
      for(const hero of team){
        const old=before.units.find(u=>u.id===hero.id)!;
        const cell=getCell(before,hero.q,hero.r)!;
        const nearest=rivals.slice().sort((a,b)=>distance(hero,a)-distance(hero,b))[0];
        if(!nearest)continue;
        if(charms.includes('boots') && distance(old,hero)>0 && distance(hero,nearest)<=3 &&
          (cell.terrain==='water'||cell.elements?.includes('water')||movementPath(before,hero.id,hero)?.some(c=>c.ice))){
          strike(nearest,1,'Storm boots');
        }
        if(charms.includes('root')&&hero.guard&&cell.height&&distance(hero,nearest)<=2&&!nearest.statuses.clarity&&!nearest.statuses.resolve){
          nearest.statuses.rooted={turns:1,power:1};nearest.statuses.resolve={turns:2,power:1};
          next.lastResolution.push({kind:'surface',unitId:nearest.id,status:'rooted',text:'Root bell pins '+nearest.displayName+'.'});
        }
      }
      if(charms.includes('shadow') && !spent.has('shadow') && team.length===2){
        const fallen=team.find(u=>u.hp===0), rescuer=team.find(u=>u.hp>=3);
        if(fallen && rescuer){
          const a={q:fallen.q,r:fallen.r},b={q:rescuer.q,r:rescuer.r};
          Object.assign(fallen,b,{hp:1});Object.assign(rescuer,a);strike(rescuer,2,'Shared shadow');
          next.lastResolution.push({kind:'push',unitId:fallen.id,from:a,to:b,text:'Shared shadow swaps the pair.'},
           {kind:'push',unitId:rescuer.id,from:b,to:a,text:rescuer.displayName+' steps in.'},
           {kind:'heal',unitId:fallen.id,amount:1,text:'Shared shadow saves '+fallen.displayName+'.'});
          spent.add('shadow');remember(rescuer.displayName+' traded places to save '+fallen.displayName+'.',9);
        }
      }
    }
  });
  if(linked){
    for(const ally of battle.units)if(ally.owner===0&&ally.hp)ally.flux=Math.min(ally.maxFlux,ally.flux+1);
    const disrupted=finalStop(trail)&&battle.units.filter(u=>u.owner===1 && u.hp).length===2;
    remember(disrupted?'A spring duet broke the keepers’ shield.':'Both spells reached the spring together.',disrupted?8:5);
    battle.lastResolution.push({kind:'surface',q:0,r:0,owner:0,text:disrupted?'Spring duet · +1 Flux each · next keeper Ward interrupted.':'Spring duet · +1 Flux each.'});
  }
  if (!linked && finalStop(trail) && battle.winner === null) {
    const keepers = battle.units.filter(hero => hero.owner === 1 && hero.hp);
    if (keepers.length === 2) {
      const warded = keepers[(battle.round - 1) % 2];
      const prior = warded.statuses.ward;
      warded.statuses.ward = {power: Math.max(2, prior?.power ?? 0), turns: prior?.turns ?? 1};
    }
  }
  const living = battle.units.filter(hero => hero.owner === 0 && hero.hp);
  const paired = living.length === 2 && distance(living[0], living[1]) === 1;
  const firstLoss = living.length === 1 && trail.battle.units.filter(hero => hero.owner === 0 && hero.hp).length === 2;
  const clash = battle.lastResolution.some(event => event.kind === 'clash' && event.participants?.some(id => battle.units.some(hero => hero.owner === 0 && hero.id === id)));
  for (const hero of living) {
    const partner=living.find(u=>u!==hero);
    if(partner){
      const old=trail.battle.units.find(u=>u.id===hero.id)!;
      if(charms.includes('rain')&&hero.guard&&old.statuses.wet){delete partner.statuses.burn;delete partner.statuses.blind}
      if(charms.includes('wick') && battle.lastResolution.some(burn=>burn.owner===1 && burn.status==='burn' &&
        battle.lastResolution.some(e=>e.unitId===burn.unitId && e.kind==='damage' &&
          e.breakdown?.sources.some(s=>s.unitId===hero.id && s.spellId && battleSpell(before,hero.id,s.spellId).harmful?.some(a=>a.id==='burn'))))){
        const longest=Object.entries(partner.cooldowns).sort((a,b)=>b[1]-a[1])[0];
        if(longest&&--partner.cooldowns[longest[0]]<=0)delete partner.cooldowns[longest[0]];
      }
      const aid=battle.lastResolution.find(e=>e.unitId===partner.id&&e.kind==='heal'&&e.breakdown?.sources.some(s=>s.unitId===hero.id && s.amount>0));
      if(aid){
        remember(hero.displayName+' tended '+partner.displayName+'’s wounds.',4);
        if(charms.includes('lace'))for(const ally of living)ally.statuses.ward??={turns:1,power:1};
      }
    }
    const priorHp = hero.hp;
    if (charms.includes('shell') && clash) hero.hp++;
    if (charms.includes('seed') && firstLoss) hero.hp += 2;
    hero.hp = Math.min(hero.hp, hero.maxHp - collapseDamageAt(before,hero));
    if (hero.hp > priorHp) battle.lastResolution.push({kind:'heal', unitId:hero.id, owner:0, amount:hero.hp-priorHp, text:hero.displayName + ' recovers from a charm.'});
    if (charms.includes('stone') && paired && !hero.statuses.ward) hero.statuses.ward = {power: 1, turns: 1};
    const high = battle.cells.some(cell => cell.height && distance(hero, cell) === 0);
    if ((charms.includes('seed') && firstLoss || charms.includes('kite') && high) && !hero.statuses.haste) hero.statuses.haste = {power: 1, turns: 1};
    if (charms.includes('coal') && living.some(ally => ally !== hero && ally.guard)) hero.flux = Math.min(hero.maxFlux, hero.flux + 2);
  }
  if(clash){
    for(const hit of battle.lastResolution){
      if(hit.kind!=='clash'||hit.q===undefined||hit.r===undefined)continue;
      const player=battle.units.find(u=>!u.owner&&hit.participants?.includes(u.id));
      if(!player)continue;
      const at={q:hit.q,r:hit.r},tile=getCell(battle,at.q,at.r);
      const mix=combinationFor(hit.elements??[]);
      const field=tile&&fieldCombination(tile);
      const where=formatTile(at,battle.boardRadius);
      if(field && field.elements.length>(mix?.elements.length??0)){
        remember(field.name+' formed at '+where+' after the clash.',5);
      }
      const rival=battle.units.find(u=>u.owner && hit.participants?.includes(u.id));
      if(rival)remember(player.displayName+' intercepted '+rival.displayName+' at '+where+'.',2);
      else if(mix)remember('The pair made '+mix.name+' at '+where+'.',2);
    }
  }
  if(firstLoss)remember(living[0].displayName+' held the line alone.',3);
  if(battle.winner===0){
    const foes=before.units.filter(u=>u.owner===1 && u.hp>0);
    if(living.length===1)remember(living[0].displayName+' won alone on '+living[0].hp+' HP.',7);
    if(foes.length===2)remember('Both rivals fell in round '+before.round+'.',4);
    remember('Defeated '+foes.map(u=>u.displayName).join(' and ')+'.',1);
  }else if(battle.winner!==null){
    remember(battle.winner==='draw'?'Neither side survived round '+before.round+'.':'The last stand ended in round '+before.round+'.',1);
  }
  return {...trail,battle,spent:[...spent],memories,highlight};

}

const trailText=(text:string)=>text.replaceAll('Anh Kaah',MUUN_SHEYN.name).replaceAll('Hearthguard','Moonveil');
function restoreTrailNames(battle:SimState){
  // The current save is already validated and copied at this point.
  if(!battle.units.some(u=>u.championId===MUUN_SHEYN.id && u.displayName==='Anh Kaah'))return;
  for(const hero of battle.units)if(hero.championId===MUUN_SHEYN.id && hero.displayName==='Anh Kaah')hero.displayName=MUUN_SHEYN.name;
  battle.log=battle.log.map(trailText);
  for(const e of battle.lastResolution)e.text=trailText(e.text);
}

export function restoreTrail(input: unknown): Trail {
  const run = input as Trail;
  if ((run?.version !== 1 && run?.version !== 2 && run?.version !== 3) || typeof run.seed !== 'string' || !validSeed(run.seed) ||
      !Array.isArray(run.path) || run.path.length >= STOPS.length || !run.path.every(side => side === 0 || side === 1) ||
      !Array.isArray(run.pair) || run.pair.length !== 2 || new Set(run.pair).size !== 2 || !run.pair.every(id => CHAMPIONS.some(hero => hero.id === id))) throw new Error('Invalid trail.');
  const battle = restoreSimState(run.battle);
  restoreTrailNames(battle);
  const route = trailChoices(run.seed, run.pair, run.path.length,run.version)[run.path.at(-1) ?? 0];
  const oldMap = duelMapId(run.seed + '-' + (run.path.length ? (run.path.length - 1)*2 + run.path.at(-1)! + 1 : 0));
  if ((battle.mapId !== route.mapId && (run.version!==1 || battle.mapId !== oldMap)) || battle.units.some((unit, i) => unit.championId !== [...run.pair, ...route.enemies][i] || unit.owner !== Math.floor(i / 2))) throw new Error('Wrong encounter.');
  if(run.memories!==undefined&&(!Array.isArray(run.memories)||run.memories.length>5||run.memories.some(s=>typeof s!=='string'||s.length>160)))throw new Error('Invalid journey.');
  if(run.spent!==undefined&&(!Array.isArray(run.spent)||run.spent.length>2||run.spent.some(id=>!['mirror','shadow'].includes(id)||!trailCharms(run).includes(id))))throw new Error('Invalid charms.');
  if(run.highlight!==undefined&&(!Number.isInteger(run.highlight)||run.highlight<0||run.highlight>9))throw new Error('Invalid highlight.');
  return {version:run.version,...(run.highlight!==undefined?{highlight:run.highlight}:{}), path:run.path, seed:run.seed, pair:run.pair, battle,spent:run.spent??[],memories:run.memories?.map(trailText)??[]};
}
