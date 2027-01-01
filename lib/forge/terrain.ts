import {key,at,dist,same,type Battle,type Beat,type Element,type Fighter,type Hex,type Tile} from './model.ts';
import {add,alive,direction,icy,solid,tileMap} from './geometry.ts';
import {dusk,fieldRules,terrain,ordered,reaction,pairOnTile} from './reactions.ts';
import {runes} from './forms.ts';
import {points,tenths} from './points.ts';
export const ventDamage=(tile:Tile)=>tile.rune==='ember'&&!terrain(tile).includes('water')?2:0;

export type Imprint={area?:Hex[];centre:Hex;elements:Element[];radius:number;iceRun?:boolean;freeze?:boolean;wall?:boolean};
type Timers=Partial<Record<Element,number>>;
type Deposit={life:Timers;iceTurns:number;elements:Element[];ttl:number;iceRun:boolean;freeze:boolean;wall:boolean;centre:Hex};
function change(t:Tile,kind:'wall'|'ice'){
 t.restore??=t.ground;
 t.ground=kind;
}
export function paint(b:Battle,prints:Imprint[],events:Beat[]){
 const marks=new Map<string,Deposit>();
 for(const p of prints)for(const t of b.tiles){
  const ring=dist(p.centre,t);
  if(ring>p.radius||p.area&&!p.area.some(h=>same(h,t)))continue;
  const k=key(t);
  const mark:Deposit=marks.get(k)??{life:{},iceTurns:0,elements:[],ttl:0,iceRun:false,freeze:false,wall:false,centre:p.centre};
  mark.elements=ordered([...mark.elements,...p.elements]);
  mark.wall||=!!p.wall&&!ring;
  mark.freeze||=!!p.freeze;
   mark.iceRun||=!!p.iceRun;
  // Keep the entire ice lane traversable for at least one movement phase.
  const turns=Math.max(p.iceRun?2:1,3-ring);
  mark.ttl=Math.max(mark.ttl,turns);
  if(b.rules===2){
   for(const e of p.elements)mark.life[e]=Math.max(turns,mark.life[e]??0);
   if(p.freeze||p.iceRun)mark.iceTurns=Math.max(mark.iceTurns,turns);
  }
  if(!ring)mark.centre=p.centre;
  marks.set(k,mark);
 }
 const groups=new Map<string,Beat>();
 const pulls=new Map<string,Hex>();
 for(const t of b.tiles){
  const p=marks.get(key(t));
  if(!p)continue;
  const old=terrain(t),mix=b.pairs?pairOnTile(t,p.elements,p.life):ordered([...old,...p.elements]);
  const flame=mix.includes('fire');
  if(t.ground==='tree'&&flame)t.ground='grass';
  if(t.ground==='ice'&&flame){t.ground=t.restore??'water';delete t.restore;delete t.surfaceTurns}
  if((p.iceRun||p.freeze&&old.includes('water'))&&(!b.pairs||mix.includes('water'))&&!flame&&!solid(t)&&!p.wall){
   if(t.ground!=='ice')change(t,'ice');
   if(b.rules===2&&t.restore)t.surfaceTurns=Math.max(t.surfaceTurns??0,p.iceTurns);
  }
  if(p.wall&&!solid(t)&&!b.units.some(u=>alive(u)&&same(u,t))){
   change(t,'wall');
   if(b.rules===2)t.surfaceTurns=3;
  }
  if(b.rules===2){
   // A glancing spell must neither erase an older centre nor inherit its lifetime.
   const life=t.remaining??Object.fromEntries((t.field??[]).map(e=>[e,t.ttl??1])) as Timers;
   for(const e of p.elements)life[e]=Math.max(life[e]??0,p.life[e]!);
   // Displaced residue must not reappear after one member of a pair expires.
   if(b.pairs){
    for(const e of Object.keys(life) as Element[])if(!mix.includes(e))delete life[e];
    // Ice and walls can temporarily hide a natural source. Retain its slot
    // until the real surface is visible again, including between ticks.
    const native=t.restore==='crystal'?'light':t.restore==='water'||t.restore==='ice'?'water':undefined;
    if(native&&t.surfaceTurns&&mix.includes(native))life[native]=Math.max(life[native]??0,t.surfaceTurns);
   }
   t.remaining=life;
   updateTimers(t);
  }else{t.field=mix;t.ttl=p.ttl}
  if(fieldRules(mix).vortex)pulls.set(key(t),p.centre);
  const id=mix.join('/');
  let seen=groups.get(id);
  if(!seen){
   seen={phase:'field',kind:'field',to:at(t),area:[],elements:mix,text:reaction(mix).name};
   groups.set(id,seen);
  }
  seen.area!.push(at(t));
  if(same(t,p.centre))seen.to=at(t);
 }
 events.push(...groups.values());
 return pulls;
}
function updateTimers(t:Tile){
 const timers=t.remaining!;
 const active=Object.keys(timers) as Element[];
 if(!active.length&&!t.surfaceTurns){
  delete t.remaining;delete t.field;delete t.ttl;
  return;
 }
 t.field=terrain({...t,field:active});
 t.ttl=Math.min(t.surfaceTurns??Infinity,...active.map(e=>timers[e]!));
}
function elapse(t:Tile,delta:number){
 const timers=t.remaining!;
 for(const e of Object.keys(timers) as Element[])if((timers[e]!-=delta)<=0)delete timers[e];
 if(t.surfaceTurns&&(t.surfaceTurns-=delta)<=0){
  if(t.restore)t.ground=t.restore;
  delete t.restore;delete t.surfaceTurns;
 }
 updateTimers(t);
}
/** Inspect the next change without advancing the simulation or mutating a save. */
export function nextField(t:Tile){
 if(!t.ttl)return;
 const copy={...t,remaining:{...t.remaining},surfaceTurns:t.surfaceTurns??(t.restore?t.ttl:undefined)};
 elapse(copy,t.ttl);
 const next=reaction(terrain(copy)).name;
 return next===reaction(terrain(t)).name?undefined:next;
}
export function tickFields(b:Battle){
 for(const t of b.tiles)if(t.remaining)elapse(t,1);
 else if(t.ttl!==undefined&&--t.ttl<=0){
  if(t.restore)t.ground=t.restore;
  delete t.field;delete t.ttl;delete t.restore;
 }
}

export type Force={dir:Hex;actor?:string};
export function shove(forces:Map<string,Force>,unit:Fighter,from:Hex,steps:number,actor?:string){
 if(!steps||same(from,unit))return;
 const d=direction(from,unit);
 const f=forces.get(unit.id)??{dir:{q:0,r:0},actor};
 f.dir.q+=steps*d.q;f.dir.r+=steps*d.r;
 if(f.actor!==actor)delete f.actor;
 forces.set(unit.id,f);
}

/** Forces from all shots sum before displacement. During each substep,
 * blocked destinations and ties stop the participating bodies together. */
export function displace(b:Battle,forces:Map<string,Force>,guards:Set<string>,events:Beat[],reserved?:Hex){
 const tiles=tileMap(b);
 const pending=b.units.filter(u=>alive(u)&&!guards.has(u.id)&&forces.has(u.id)).map(u=>{
  const f=forces.get(u.id)!;
  return {u,actor:f.actor,d:direction({q:0,r:0},f.dir),left:dist({q:0,r:0},f.dir),path:[] as Hex[],start:at(u),crash:0};
 });
 while(pending.some(p=>p.left>0)){
  const next=pending.filter(p=>p.left>0).map(p=>({p,z:tiles.get(key(add(p.u,p.d)))}));
  const taken=new Set(b.units.filter(alive).map(key));
  if(reserved)taken.add(key(reserved));
  for(const {p,z} of next){
   const start=tiles.get(key(p.u))!;
   if(!z||solid(z)||z.height>start.height+1||taken.has(key(z))||next.some(x=>x.p!==p&&x.z===z)){
    p.left=0;p.crash=!z||solid(z)?2:1;
    continue;
   }
   Object.assign(p.u,at(z));p.path.push(at(z));p.left--;
   const onward=tiles.get(key(add(z,p.d)));
   if(!p.left&&icy(z)&&onward&&icy(onward))p.left=1;
  }
 }
 for(const p of pending){
  const {u,actor,path,start,crash}=p;
  if(path.length)events.push({phase:'impact',kind:'push',actor,target:u.id,from:start,to:at(u),path,text:'Pushed '+path.length});
  if(crash){
   u.hp=Math.max(0,tenths(u.hp-crash));
   events.push({phase:'impact',kind:'hit',actor,target:u.id,to:at(u),amount:crash,text:'Impact −'+points(crash)});
  }
 }
}

export function mark(u:Fighter,id:string,turns=1){
 u.status[id]=Math.max(u.status[id]??0,turns);
}
export function cleanse(u:Fighter){
 for(const id of ['burn','blind','root'])delete u.status[id];
}
export function ground(b:Battle,u:Fighter,moved:boolean,events:Beat[]){
 const tile=b.tiles.find(t=>same(u,t))!;
 const es=terrain(tile),f=fieldRules(es);
 const night=dusk(b.round);
 if(f.wet)mark(u,'wet');
 if(f.burn)mark(u,'burn',f.burn);
 if(f.haste)mark(u,'haste');
 if(f.ward)mark(u,'ward');
 if(f.blind)mark(u,'blind');
 if(f.cleanse)cleanse(u);
 if(u.status.wet)delete u.status.burn;
 u.charge=Math.max(0,u.charge-f.drain);
 if(tile.rune){
  const kind=tile.rune;
  const damage=ventDamage(tile);
  if(kind==='spark')u.charge=Math.min(3,u.charge+1);
  if(kind==='stride')mark(u,'haste');
  if(kind==='shield')mark(u,'ward');
  if(damage){
   u.hp=Math.max(0,tenths(u.hp-damage));
   events.push({phase:'field',kind:'hit',to:at(u),target:u.id,amount:damage,text:'Vent −'+points(damage),elements:['fire']});
   if(!alive(u))return;
  }else if(kind!=='spring')events.push({phase:'field',kind:'rune',to:at(u),target:u.id,text:kind==='ember'?'Cooled':runes[kind].name});
 }
 const recovery=f.heal+Number(f.lift&&moved)+(tile.rune==='spring'?2:0);
 const gain=Math.min(tenths(u.maxHp-u.hp),night?Math.floor(recovery/2):recovery);
 const effect=tile.rune==='spring'?'Spring':reaction(es).name;
 if(gain){
  u.hp=tenths(u.hp+gain);
  events.push({phase:'field',kind:'heal',target:u.id,to:at(u),amount:gain,elements:es,text:effect+' +'+points(gain)});
 }
 if(f.harm){
  u.hp=Math.max(0,tenths(u.hp-f.harm));
  events.push({phase:'field',kind:'hit',target:u.id,to:at(u),amount:f.harm,elements:es,text:effect+' −'+points(f.harm)});
 }
 if(night&&alive(u)){
  u.hp=Math.max(0,tenths(u.hp-night));
  events.push({phase:'field',kind:'hit',target:u.id,to:at(u),amount:night,text:'Dusk −'+points(night)});
 }
}
