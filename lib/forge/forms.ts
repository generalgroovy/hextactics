import type {Door,Form,Tile,Hex,Rune} from './model.ts';
import {key} from './model.ts';

export const runes:Record<Rune,{name:string;detail:string;color:string}>={
 spring:{name:'Spring',detail:'Finish here to recover 20 HP.',color:'#77ffce'},
 spark:{name:'Beacon',detail:'Finish here for 1 signature charge.',color:'#ffdc68'},
 shield:{name:'Bulwark',detail:'Finish here for Ward next turn.',color:'#9cdaff'},
 stride:{name:'Slipway',detail:'Finish here for Haste next turn.',color:'#baf781'},
 ember:{name:'Vent',detail:'Lose 20 HP here. Water cools the vent.',color:'#ff8352'},
};
export const forms:Record<Form,{name:string;tip:string;rune:Rune;icon:string[]}> = {
 ford:{name:'Split river',tip:'The two bridges grant Haste.',rune:'stride',icon:['1110111','1112111','1110111','1112111','1110111']},
 roost:{name:'Twin peaks',tip:'Climb the ridges to gain charge.',rune:'spark',icon:['0110110','0120210','1111111','0110110','0011100']},
 forge:{name:'Furnace',tip:'Push onto vents. Water cools them.',rune:'ember',icon:['1100011','1112111','1111111','1112111','1100011']},
 garden:{name:'Sunken pools',tip:'Recover 20 HP at the springs.',rune:'spring',icon:['0111110','1121011','1101011','1101211','0111110']},
 gate:{name:'Shield gate',tip:'Hold a shield tile for Ward.',rune:'shield',icon:['1110111','1120211','1111111','1120211','1110111']},
 mirror:{name:'Ice run',tip:'Slide to the ends for Haste.',rune:'stride',icon:['0001111','0011121','1111111','1211100','1111000']},
 crown:{name:'Sky throne',tip:'The centre feeds charge. Both flanks burn.',rune:'spark',icon:['1010101','1112111','1111111','0111110','0011100']},
};
export function formFor(seed:string,floor:number,lane:number,shuffle?:(deck:Form[])=>Form[]):Form|undefined{
 if(floor===9)return 'crown';
 if(floor<3)return;
 const cycle:Form[]=['ford','roost','forge','garden','gate','mirror'];
 // Shuffle once per expedition. Each lane still visits every form and
 // adjacent doors always make different offers, independent of attendance.
 if(shuffle)return shuffle(cycle)[(floor-3+[2,0,4][lane])%cycle.length];
 const offset=[...seed].reduce((n,c)=>n+c.charCodeAt(0),0);
 return cycle[(offset+floor+[2,0,4][lane])%6];
}
// The centres and cutouts are authored in horizontal screen coordinates.
// Vertical reflection changes the approach without moving a spawn.
export function carve(map:Map<string,Tile>,door:Door,kept:Set<string>,mirror:boolean){
 const form=door.form;
 if(!form)return;
 const band=door.floor>=7?4:3;
 const set=(x:number,y:number,ground:Tile['ground'],height=0,rune?:Rune)=>{
  const r=mirror?-y:y;
  const p:Hex={q:Math.round(x-y/2)+(mirror?y:0),r};
  const k=key(p);if(!map.has(k)||kept.has(k))return;
  map.set(k,{...p,ground,height,...(rune?{rune}:{})});
 };
 // Contour the banks. Preserve a clear route around every landing square.
 for(const [k,t] of map){
  if(kept.has(k)||Math.abs(t.r)!==band)continue;
  const x=t.q+t.r/2,y=t.r*(mirror?-1:1);
  const cut=form==='forge'?Math.abs(x)<=2:form==='roost'?Math.abs(x)<1.5:
   form==='garden'?Math.abs(x)>3.5:form==='mirror'?x*Math.sign(y)>1.5:
   form==='crown'?Math.abs(Math.abs(x)-2)<1:form==='gate'?Math.abs(x)<.75:false;
  if(cut)map.delete(k);
 }
 const wall=door.theme==='grove'?'tree':'wall';
 switch(form){
  case 'ford':
   for(let i=-band;i<=band;i++){
    const bridge=Math.abs(i)===1;
    set(0,i,bridge?'bridge':'water',0,bridge?'stride':undefined);
    if(!bridge)set(-1,i,'water');
   }
   set(0,0,'water');break;
  case 'roost':
   for(const side of [-1,1]){
    for(const x of [-1,0,1])set(x,side*2,'stone',1,x===0?'spark':undefined);
    set(0,side,'stone',1);
   }
   set(0,0,'grass');break;
  case 'forge':
   for(const side of [-1,1]){
    set(0,side*2,wall);set(0,side,'stone',0,'ember');
    set(-1,side,'stone');set(1,side,'stone');
   }
   set(0,0,'stone');break;
  case 'garden':
   for(const side of [-1,1]){
    set(side,side*2,'grass',0,'spring');
    set(0,side*2,'water');set(-side,side*2,'tree');set(0,side,'grass');
   }
   set(0,0,'water');break;
  case 'gate':
   // The upper gate spans a second river. Leave shallow crossings outside
   // the two pylons so a shove need not end in a wall on either bank.
   for(const i of [-2,-1,1,2]){
    const sluice=door.rules===2&&door.floor>=7&&Math.abs(i)===2;
    set(0,i,sluice?'water':wall);
   }
   set(0,0,'bridge');set(-1,0,'stone',0,'shield');set(1,0,'stone',0,'shield');
   break;
  case 'mirror':
   for(const j of [-2,0,2])for(const x of [-2,-1,0,1,2])set(x,j,'ice',0,Math.abs(x)===2?'stride':undefined);
   break;
  case 'crown':
   set(0,0,'crystal',1,'spark');
   for(const side of [-1,1]){
    if(door.rules===2){
     set(3,side*2,wall);
     set(-3,side,'stone',0,'shield');
     continue;
    }
    set(0,side*2,wall);set(0,side*3,'stone',0,'ember');set(-side,side,'stone',0,'shield');
   }
   break;
 }
}
