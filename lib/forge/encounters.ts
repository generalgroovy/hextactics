import {at,key,dist,same,type Battle,type Hex,type Order,type Door} from './model.ts';
import {active,alive,issue,walks,solid} from './geometry.ts';
import {ventDamage} from './terrain.ts';

// The same three approaches rotate across floors and doors. These are
// starting formations, with no change to stats, prizes or enemy counts.
export function approach(seed:string,d:Door){
 if(!d.form||d.form==='crown'||d.floor<4)return;
 let offset=0;
 for(const c of seed)offset=(offset*17+c.charCodeAt(0))>>>0;
 return (['guard','wings','posts'] as const)[(offset+d.floor+d.lane)%3];
}
export function deployRivals(b:Battle,d:Door){
 const shape=approach(b.seed,d);
 if(!shape||!b.rings)return;
 const foes=b.units.filter(u=>u.seat<0);
 if(foes.length<2)return;
 const x=(t:Hex)=>t.q+t.r/2;
 const space=b.tiles.filter(t=>x(t)>=1.5&&x(t)<=4.5&&!solid(t)&&!t.field?.length&&!t.rune&&
  t.ground!=='ice'&&t.ground!=='water'&&!foes.some(u=>same(u,t)));
 const [first,second]=foes;
 if(shape==='guard'){
  const cover=space.filter(t=>dist(t,first)===1).sort((a,z)=>x(z)-x(a)||dist(a,second)-dist(z,second))[0];
  if(cover)Object.assign(second,at(cover));
  b.formation='guard';
 }else if(shape==='wings'){
  // Use two distinct balconies even when the ordinary spawn is in
  // the middle. Preserve an existing wing whenever it already fits.
  const side=first.r>0?1:-1;
  for(const [u,sign] of [[first,side],[second,-side]] as const){
   if(u.r*sign>=2)continue;
   const wing=space.filter(t=>t.r*sign>=2)
    .sort((a,z)=>dist(a,u)-dist(z,u)||z.height-a.height||Math.abs(x(a)-2.5)-Math.abs(x(z)-2.5))[0];
   if(wing)Object.assign(u,at(wing));
  }
  b.formation='wings';
 }else b.formation='posts';
}

// An ordinary, interruptible shot demonstrates the rings at the first
// fork. Aim away from the party toward the far end of the circuit.
function firstRingShot(b:Battle):Order[]{
 if(!b.rings||b.round!==1||b.floor!==3)return [];
 for(const u of b.units.filter(u=>u.seat<0&&alive(u)).reverse()){
  for(const aim of [...b.rings].sort((a,z)=>dist(a,u)-dist(z,u))){
   for(const s of active(u)){
    if(!s.damage||!s.range||s.effect?.includes('wall'))continue;
    const cast:Order={unit:u.id,action:'cast',spell:s.id,aim:at(aim)};
    const braced={...cast,guard:true};
    if(!issue(b,braced))return [braced];
   }
  }
 }
 return [];
}

// Each sentry is a real fighter, not an extra damage phase. Committing
// these ordinary orders in advance makes previews and interceptions exact.
export const crossfireTip='Flare sweeps the sides, then the centre. Wet a vent to silence its sentry.';
export const batteries=[
  {post:{q:3,r:-3},vent:{q:2,r:-3},wing:{q:-1,r:-2}},
  {post:{q:0,r:3},vent:{q:-1,r:3},wing:{q:-3,r:2}},
];
export function sentryOrders(b:Battle):Order[]{
 if(b.rules!==2||b.winner)return [];
 if(b.form!=='crown')return firstRingShot(b);
 const orders:Order[]=[];
 const reserved=new Set<string>();
 for(const [i,{post,vent,wing}] of batteries.entries()){
  const u=b.units.find(x=>x.id==='e'+(i+2)&&x.brain==='sentry'&&alive(x));
  if(!u)continue;
  const wait:Order={unit:u.id};
  if(!same(u,post)){
   // A shove costs the sentry a shot. Holding its post denies the return.
   const back=[...walks(b,u).values()].filter(w=>!reserved.has(key(w.tile))&&dist(w.tile,post)<dist(u,post))
    .sort((a,c)=>dist(a.tile,post)-dist(c.tile,post)||a.cost-c.cost)[0]?.tile;
   if(back)reserved.add(key(back));
   orders.push(back?{...wait,move:at(back)}:wait);
   continue;
  }
  const fuel=b.tiles.find(t=>same(t,vent));
  const aim:Hex=b.round%2?at(wing):{q:0,r:0};
  const cast:Order={unit:u.id,action:'cast',spell:'flare',aim};
  orders.push(fuel&&ventDamage(fuel)&&!issue(b,cast)?cast:wait);
 }
 return orders;
}
