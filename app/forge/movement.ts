import {icy,stepLimits,waterSteps,type Walk} from '../../lib/forge/geometry.ts';
import {key,type Fighter,type Tile} from '../../lib/forge/model.ts';

export function moveTip(unit:Fighter,home:Tile){
 if(unit.status.root)return 'Root prevents movement this turn. You can still cast.';
 const {short,long}=stepLimits(unit,home);
 return 'M · One dot costs 1 AP (up to '+short+' steps). Two dots cost 2 AP (up to '+long+' steps).'+
  '\nFlood takes 2 steps, Mud takes 3. Uphill adds 1 step. Slide across ice in one step.';
}

// Quote the route the engine chose, including any earlier expensive hex.
// Continuing straight over connected ice is part of the preceding step.
export function moveBill(tiles:Map<string,Tile>,home:Tile,w:Walk){
 let prev=home,last:Tile|undefined,up=0,wet=0,mud=0,slide=0;
 for(const h of w.path){
  const t=tiles.get(key(h))!;
  if(last&&icy(prev)&&icy(t)&&prev.q-last.q===t.q-prev.q&&prev.r-last.r===t.r-prev.r)slide++;
  else{
   const water=waterSteps(t);
   if(water===2)mud+=water;
   else wet+=water;
   if(t.height>prev.height)up++;
  }
  last=prev;prev=t;
 }
 const why=[wet&&wet+' extra for Flood',mud&&mud+' extra for Mud',up&&up+' extra uphill',slide&&'Ice saves '+slide].filter(Boolean);
 return [w.cost+' AP',w.effort+(w.effort===1?' step':' steps'),...why].join(' · ');
}
