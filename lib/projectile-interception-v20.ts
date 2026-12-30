import {findProjectileClashes as findPointMeetings,nearestClashHex,type Projectile as BaseProjectile,type ProjectileClash} from './projectile-interception-v16.ts';
import type {Element,Point} from './game.ts';
export {interceptionFieldArea,isTravellingProjectile,nearestClashHex} from './projectile-interception-v16.ts';
export type {ProjectileClash};
export type Projectile=BaseProjectile&{elements?:readonly Element[];via?:Point;carried?:Element};
const ORDER:readonly Element[]=['fire','water','earth','air','light','dark'];
/** A material core occupies a quarter hex. Cosmetic sparks and trails cannot
 * intercept a spell, and zoom never changes this world-space envelope. */
export const PROJECTILE_RADIUS=1/4;
const CONTACT_DISTANCE=PROJECTILE_RADIUS*2;
type Fraction={n:number;d:number};
type Candidate={a:Projectile;b:Projectile;time:Fraction};
const ingredients=(projectiles:readonly Projectile[],participants:readonly string[],time=0)=>ORDER.filter(element=>projectiles.some(p=>participants.includes(p.unitId)&&((p.elements??[p.element]).includes(element)||p.via&&time>.5&&p.carried===element)));
const along=(a:Point,b:Point,t:number):Point=>({q:a.q+(b.q-a.q)*t,r:a.r+(b.r-a.r)*t});
export function projectilePosition({from,to,via}:Pick<Projectile,'from'|'to'|'via'>,time:number):Point{
 return !via?along(from,to,time):time<=.5?along(from,via,2*time):along(via,to,2*time-1);
}
/** Average on the numerator grid before converting to display coordinates.
 * A meeting at 2/3 of the volley should still reach an exact integer hex,
 * without roundoff moving a half-hex tie to the wrong side of a wall. */
function meetingAt(members:Projectile[],{n,d}:Fraction):Point{
 if(!members.some(p=>p.via)){
  // Keep the historical order of floating point operations for saved volleys.
  const positions=members.map(projectile=>projectilePosition(projectile,n/d));
  return {q:positions.reduce((sum,p)=>sum+p.q,0)/members.length,r:positions.reduce((sum,p)=>sum+p.r,0)/members.length};
 }
 let q=0,r=0;
 for(const {from,via,to} of members){
  const a=via&&2*n>d?via:from,b=via&&2*n<=d?via:to;
  const step=via?2*n-(2*n>d?d:0):n;
  q+=a.q*d+(b.q-a.q)*step;
  r+=a.r*d+(b.r-a.r)*step;
 }
 return {q:q/(members.length*d),r:r/(members.length*d)};
}

/** The volley has one simultaneous, linear clock. Test the whole relative
 * trajectory, not sampled frames or an intersection of two timeless lines.
 * A contact resolves at closest approach; exact centre meetings retain their
 * established timing, so three-to-six converging elements still fuse once.
 */
function nearest(q:number,r:number,vq:number,vr:number,radius:number):Fraction|undefined{
 const d=2*(vq*vq+vq*vr+vr*vr),n=-(2*q*vq+q*vr+r*vq+2*r*vr);
 if(!d||n<=0||n>=d)return undefined;
 const dq=q*d+vq*n,dr=r*d+vr*n;
 return dq*dq+dq*dr+dr*dr<=radius*radius*d*d?{n,d}:undefined;
}
function contactTime(a:Projectile,b:Projectile):Fraction|undefined {
 // Shared aims are ordinary impacts: their fields combine on the target.
 if(a.to.q===b.to.q&&a.to.r===b.to.r)return undefined;
 const q=a.from.q-b.from.q,r=a.from.r-b.from.r;
 const endQ=a.to.q-b.to.q,endR=a.to.r-b.to.r;
 if(!a.via&&!b.via)return nearest(q,r,endQ-q,endR-r,CONTACT_DISTANCE);
 // Both legs share a half-turn clock. Double coordinates to keep a straight
 // bolt's half-hex midpoint exact for simultaneous groups and replay checks.
 const ma=projectilePosition(a,.5),mb=projectilePosition(b,.5);
 const x=2*(ma.q-mb.q),y=2*(ma.r-mb.r),radius=2*CONTACT_DISTANCE;
 const aq=x-2*q,ar=y-2*r,bq=2*endQ-x,br=2*endR-y;
 const first=nearest(2*q,2*r,aq,ar,radius);
 if(first)return {n:first.n,d:first.d*2};
 // The corner itself can be a minimum even if neither leg has an
 // interior minimum. Arriving on the corner precedes a pickup.
 const slope=(u:number,v:number)=>(2*x+y)*u+(2*y+x)*v;
 if(x*x+x*y+y*y<=radius*radius&&slope(aq,ar)<=0&&slope(bq,br)>=0)return {n:1,d:2};
 const last=nearest(x,y,bq,br,radius);
 if(last)return {n:last.n+last.d,d:last.d*2};
}

/** Only saved pre-volume replays use the historical point solver. */
export function findLegacyProjectileClashes(projectiles:readonly Projectile[],cells:readonly Point[]):ProjectileClash[]{
 return findPointMeetings(projectiles,cells).map(clash=>({...clash,elements:ingredients(projectiles,clash.participants)}));
}

export function findProjectileClashes(projectiles:readonly Projectile[],cells:readonly Point[]):ProjectileClash[]{
 const ordered=[...projectiles].sort((a,b)=>a.unitId.localeCompare(b.unitId));
 if(new Set(ordered.map(projectile=>projectile.unitId)).size!==ordered.length)throw new Error('Each caster releases at most one projectile.');
 const candidates:Candidate[]=[];
 for(let left=0;left<ordered.length;left++)for(let right=left+1;right<ordered.length;right++){
  const a=ordered[left],b=ordered[right],time=contactTime(a,b);if(time)candidates.push({a,b,time});
 }
 candidates.sort((a,b)=>a.time.n*b.time.d-b.time.n*a.time.d||a.a.unitId.localeCompare(b.a.unitId)||a.b.unitId.localeCompare(b.b.unitId));
 const consumed=new Set<string>(),clashes:ProjectileClash[]=[];
 while(candidates.length){
  const time=candidates[0].time,simultaneous:Candidate[]=[];
  while(candidates.length&&candidates[0].time.n*time.d===time.n*candidates[0].time.d)simultaneous.push(candidates.shift()!);
  const remaining=simultaneous.filter(pair=>!consumed.has(pair.a.unitId)&&!consumed.has(pair.b.unitId));
  while(remaining.length){
   const initial=remaining.shift()!,group=new Set([initial.a.unitId,initial.b.unitId]);
   let changed=true;
   while(changed){changed=false;for(let index=remaining.length-1;index>=0;index--){const pair=remaining[index];if(group.has(pair.a.unitId)||group.has(pair.b.unitId)){group.add(pair.a.unitId);group.add(pair.b.unitId);remaining.splice(index,1);changed=true;}}}
   const members=ordered.filter(projectile=>group.has(projectile.unitId)),flightFraction=time.n/time.d;
   const meeting=meetingAt(members,time);
   const anchor=nearestClashHex(cells,meeting);
   clashes.push({participants:members.map(projectile=>projectile.unitId),meeting,flightFraction,q:anchor.q,r:anchor.r,radius:members.length>=3?2:1,elements:ingredients(members,members.map(projectile=>projectile.unitId),flightFraction)});
   members.forEach(projectile=>consumed.add(projectile.unitId));
  }
 }
 return clashes;
}
