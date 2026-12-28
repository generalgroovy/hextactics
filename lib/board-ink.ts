/** Player-facing marks on the board, HUD and roster. Never mutate the battle. */
import {fieldCombination,isCellSolid,isIce,type SimCell} from './tactics-v16.ts';
import {combinationById} from './element-rules.ts';
import {towerRule} from './tower-elements.ts';
import type {FieldRegion} from './element-clarity-v22.ts';
import {surfacePoint} from './battlefield-geometry.ts';

export const SIDES={
 mine:{name:'Yours',kind:'shield',color:'#006259',ink:'#73f7d8',shape:'M-9-9H9V1L6 6 0 10-6 6-9 1Z'},
 ally:{name:'Allies',kind:'flag',color:'#234795',ink:'#94c4ff',shape:'M-11-8H6L11 0 6 8H-11L-8 0Z'},
 foe:{name:'Enemies',kind:'diamond',color:'#9d2430',ink:'#ff9681',shape:'M0-11 11 0 0 11-11 0Z'}
} as const;
export type Relation=keyof typeof SIDES;
export function sideOf(friendly:boolean,commandable:boolean):Relation{
 return !friendly?'foe':commandable?'mine':'ally';
}
export const groundColors={
 fire:'#ff8055',water:'#74c8ff',ice:'#a1f7ff',earth:'#ffba78',air:'#baf681',
 light:'#ffe575',dark:'#dbacff',steam:'#eef5ff',cover:'#93deba',heal:'#8ef4bf',wall:'#dfceb1',plain:'#ecddb6'
};
type Stamp=keyof typeof groundColors;
export type GroundNote={id:string;name:string;rule:string;stamp:Stamp;color:string;rounds?:number};
const base:Record<string,[string,string,Stamp]>={
 fire:['Embers','−1 HP after pushes','fire'],
 water:['Flood','2 move · Wet · move while Wet +1 HP','water'],
 ice:['Ice','Slide · stay on ice −1 HP','ice'],
 earth:['Rough','2 move · Guard in place +1 HP','earth'],
 air:['Current','Start here for +1 move','air'],
 light:['Radiance','Clarity · after control +1 HP','light'],
 dark:['Gloom','Wither · already Withered −1 HP','dark']
};
const natural:Record<string,[string,string,Stamp]>={
 plain:['Meadow','','plain'],earth:['High ground','Earth base','earth'],water:['Shallows','Water base · normal movement','water'],
 marsh:['Marsh','2 move to enter','water'],forest:['Forest','1 cover against spells','cover'],ruins:['Ruins','Blocks movement and sight','wall']
};
export function fieldNote(id:string,tower=true):GroundNote{
 const mix=combinationById(id),m=mix?.mechanics;
 const stamp:Stamp=m?.movement==='ice'?'ice':m?.movement==='flood'?'water':id==='steam'?'steam':
  m?.hazard||id==='backdraft'?'fire':m?.exposure==='decay'?'dark':m?.heal?'heal':m?.cover||m?.damageScale?'cover':
  m?.movement==='rough'?'earth':m?.movement==='current'?'air':mix?.elements.includes('dark')?'dark':
  mix?.elements.includes('light')?'light':mix?.elements[0]??'plain';
 const [name,rule,key]=base[id]??[mix?.name??id,tower?towerRule(id):mix?.shortRule??'',stamp];
 return {id,name,rule,stamp:key,color:groundColors[key]};
}
export function groundNote(cell:SimCell,tower=true):GroundNote{
 if(isCellSolid(cell))return {id:'wall',name:cell.barrier?'Wall':'Ruins',rule:'Blocks movement and sight',stamp:'wall',color:groundColors.wall,rounds:cell.barrier};
 const f=cell.ttl&&cell.ttl>0?fieldCombination(cell):undefined;
 if(f)return {...fieldNote(f.id==='water'&&isIce(cell)?'ice':f.id,tower),rounds:cell.ttl};
 const [name,rule,stamp]=natural[cell.biome]??natural.plain;
 return {id:cell.biome,name,rule:cell.height?'Climb 2 · +1 reach downhill':rule,stamp,color:groundColors[stamp]};
}
export const duration=(n:number)=>n+' round'+(n===1?'':'s');
type Pos={x:number;y:number};
type Bounds={x:number;y:number;width:number;height:number};
/** One mark per connected field. Reposition away from sprites, springs, labels and the camera edge.
 * Never average different remaining durations or put the mark outside its actual footprint. */
export function fieldMarks(regions:FieldRegion[],fighters:Pos[],view:Bounds,scale:number,inspect:boolean,tower:boolean){
 const placed:{at:Pos;half:number}[]=[];
 const result:{at:Pos;region:FieldRegion;note:GroundNote;half:number}[]=[];
 for(const region of [...regions].sort((a,b)=>a.cells.length-b.cells.length)){
  const note=fieldNote(region.material,tower),cells=region.cells;
  if(cells.every(c=>c.ttl===cells[0].ttl))note.rounds=cells[0].ttl;
  const half=inspect?Math.ceil(note.name.length*4.25+28):note.rounds?21:12;
  const points=cells.map(c=>surfacePoint(c,c.height)),cx=points.reduce((s,p)=>s+p.x,0)/points.length,cy=points.reduce((s,p)=>s+p.y,0)/points.length;
  let closest=Infinity,best:Pos|undefined;
  for(let i=0;i<points.length;i++){
   const p=points[i],cell=cells[i];
   if(isCellSolid(cell)||Math.abs(p.x-view.x)>view.width/2-(half+3)*scale||Math.abs(p.y-view.y)>view.height/2-14*scale)continue;
   if(placed.some(b=>Math.abs(p.x-b.at.x)<(half+b.half+5)*scale&&Math.abs(p.y-b.at.y)<27*scale))continue;
   const occupied=fighters.some(u=>Math.abs(u.x-p.x)<64+half*scale&&p.y>u.y-158&&p.y<u.y+47);
   if(!inspect&&(occupied||cell.well))continue;
   const cost=(p.x-cx)**2+(p.y-cy)**2+Number(occupied)*1e7+Number(cell.well)*1e6;
   if(cost<closest){closest=cost;best=p}
  }
  if(best){placed.push({at:best,half});result.push({at:best,region,note,half})}
 }
 return result;
}

/** Player-facing origin first. The same school can be used by either side. */
export function intentSource(mark:{rule:string;danger:boolean;meeting?:boolean}){
 if(mark.meeting)return 'Collision';
 if(mark.rule==='Scouted target · effect unknown')return 'Effect unknown';
 if(mark.rule==='Incoming spell'||mark.rule==='Enemy aim')return 'Incoming';
 if(mark.rule==='Enemy support')return 'Enemy support';
 return mark.danger?'Friendly fire':'Team plan';
}
