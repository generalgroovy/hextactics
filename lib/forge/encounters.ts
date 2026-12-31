import {at,key,dist,same,type Battle,type Hex,type Order} from './model.ts';
import {alive,issue,walks} from './geometry.ts';
import {ventDamage} from './terrain.ts';

// Each sentry is a real fighter, not an extra damage phase. Committing
// these ordinary orders in advance makes previews and interceptions exact.
export const crossfireTip='Flare sweeps the sides, then the centre. Wet a vent to silence its sentry.';
export const batteries=[
  {post:{q:3,r:-3},vent:{q:2,r:-3},wing:{q:-1,r:-2}},
  {post:{q:0,r:3},vent:{q:-1,r:3},wing:{q:-3,r:2}},
];
export function sentryOrders(b:Battle):Order[]{
 if(b.rules!==2||b.form!=='crown'||b.winner)return [];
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
