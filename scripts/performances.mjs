// Pose keys are joint coordinates in ink pixels. The animation clock exposes
// sixteen samples, including the release at eight, to both sprite sheet readers.
import {clamp} from './ink.mjs';
export const columns=16;
// Height to brow, shoulder half span, hip height, stance, permanent lean,
// stride, knee lift, breathing, grip offset, free hand offset, weapon rake.
// Three gestures describe compression, contact and follow through.
// Each key is [hip travel, lift, wrist dx, wrist rise, off hand rise, rake].
export const performances={
 // Separate timing and transfer of weight for each new silhouette.
 reef:[[45,12,16,11,1,9,6,2,2,1,-1,2,-3],
  [-3,-4,-5,2,6,-14],[4,2,8,9,13,16],[2,1,4,6,6,12]],
 tide:[[45,11,16,10,-3,10,5,3,-2,2,1,3,4],
  [-4,1,-7,7,3,-18],[5,4,10,12,6,24],[2,1,5,4,2,14]],
 basaltWolf:[[54,18,24,16,4,12,7,2,2,0,-1,3,8],
  [-5,-4,-7,4,7,-24],[7,1,11,5,3,33],[4,-1,8,1,2,17]],
 lily:[[43,14,16,16,3,10,8,2,2,5,2,3,2],
  [-3,-5,-9,-2,5,-12],[4,8,8,11,11,10],[2,2,6,6,4,4]],
 keeper:[[40,10,16,9,-2,7,5,2,-3,4,2,6,-6],
  [-3,-3,-5,0,5,-17],[5,1,9,8,6,11],[2,1,6,5,4,8]],
 herald:[[56,11,29,6,0,6,3,3,2,4,4,1,-8],
  [-2,-3,-7,2,6,-22],[5,6,10,14,11,18],[3,2,6,7,5,12]],
 sage:[[51,12,12,9,1,0,0,3,0,1,2,2,0],[-2,1,2,4,1,-9],[2,4,5,7,6,15],[0,2,2,4,2,5]],
 oracle:[[49,11,12,9,-2,0,0,3,1,2,3,2,0],[-2,2,1,4,1,-7],[3,3,6,8,5,12],[0,1,3,4,3,4]],
 sun:[[49,12,12,9,4,0,0,4,0,2,2,2,0],[-1,1,2,3,1,-9],[1,5,6,7,7,8],[0,3,2,4,4,4]],
 seakin:[[58,14,30,12,2,10,5,1,1,-2,2,3,-4],
  [-4,-5,-9,-3,6,-14],[5,1,7,9,13,16],[3,0,6,6,4,19]], // low tide, harpoon
 hobbit:[[39,9,15,7,-2,6,4,1,-3,6,3,7,0],
  [-1,1,-4,9,-3,0],[0,2,6,13,1,0],[1,1,8,7,7,0]], // palm orbit
 lich:[[59,16,30,8,0,4,2,3,3,5,3,7,0],
  [0,1,-6,9,11,0],[0,3,7,14,16,0],[0,2,6,12,11,0]], // ascension
 sylph:[[54,8,29,6,1,11,6,3,1,3,5,-2,9],
  [1,-4,-7,-4,6,-8],[6,5,12,7,0,24],[3,2,9,11,3,19]],
 goblin:[[43,8,19,15,5,13,9,2,4,0,2,-4,8],
  [-4,-6,-12,9,6,-16],[7,4,12,0,17,14],[4,-4,7,-5,9,24]],
 sapper:[[40,12,14,10,3,7,4,1,2,-1,-3,6,0],
  [-3,-4,-9,10,9,0],[3,1,10,12,0,0],[5,-2,8,3,-5,0]],
 elder:[[59,21,23,17,-2,8,3,1,-1,2,-2,-2,-3],
  [-3,1,-11,15,3,-16],[3,-7,4,-5,7,11],[4,-6,2,-7,1,14]],
 wolf:[[52,18,24,16,4,12,8,2,2,0,-1,3,8],
  [-4,-6,-15,6,3,-20],[7,1,8,9,8,16],[5,-2,7,-3,3,22]],
 // Pah Ulusz plants a hind foot, brings the gauntlet up under his
 // chin, then rakes down. The trailing shoulder follows two beats late.
 stalker:[[53,17,26,15,6,14,7,2,2,1,-1,4,5],
  [-5,-5,-9,12,1,-23],[6,-2,12,-7,9,23],[4,-4,7,-9,5,12]],
 orc:[[50,20,19,17,5,12,7,2,1,-3,2,-4,11],
  [-3,1,-13,15,1,-11],[5,-6,7,-4,8,24],[4,-7,6,-5,4,26]],
 gnome:[[43,10,17,6,-2,5,3,1,-2,3,1,1,-1],
  [-2,-3,0,6,10,0],[1,2,5,11,4,5],[0,-1,2,8,7,3]],
 imp:[[51,9,29,13,-2,11,6,1,6,4,-4,5,1],
  [-3,-3,-6,1,12,-2],[4,2,8,8,14,0],[2,1,8,6,10,0]],
 druid:[[54,12,26,10,4,7,4,2,-2,-1,4,2,6],
  [1,-6,4,-2,8,15],[-3,3,-4,11,16,-7],[-2,2,-2,8,13,-3]],
 drake:[[55,15,25,11,5,13,8,2,3,0,1,3,0],
  [-4,-7,-7,10,8,0],[5,4,8,8,9,0],[4,1,7,5,4,0]],
 basalt:[[55,22,18,16,0,6,3,1,-2,2,1,4,0],
  [-1,-5,-5,8,12,-4],[2,-3,2,1,17,6],[1,-1,0,-2,14,5]],
 nymph:[[56,8,28,5,-1,7,6,2,3,2,5,1,6],
  [-2,-3,7,2,6,10],[0,4,-7,14,16,-13],[1,3,-2,11,8,-4]],
 elf:[[61,9,33,12,2,13,6,1,2,-1,3,6,-7],
  [-4,-4,-8,0,4,-23],[5,0,11,3,1,19],[4,0,7,1,-5,21]],
 troll:[[54,18,21,18,5,9,5,1,4,2,3,0,2],
  [-5,-6,-2,-3,10,0],[-1,-3,8,7,16,0],[-3,-5,5,4,11,0]],
 dwarf:[[44,16,14,12,-3,6,4,1,0,2,-1,4,3],
  [-5,1,-12,17,-3,-12],[4,-5,6,-5,2,14],[3,-4,4,-4,6,11]],
 duelist:[[58,10,32,14,3,14,5,1,1,0,4,6,18],
  [-3,-4,-14,2,6,21],[6,2,11,10,-4,23],[5,1,9,5,-3,27]],
 minotaur:[[59,21,29,19,3,13,7,2,0,1,0,-3,-8],
  [-4,-8,-14,-2,3,-24],[6,-4,5,13,10,11],[4,2,3,15,6,8]],
 jade:[[60,14,32,9,-2,8,5,1,3,1,2,3,-2],
  [0,-5,3,-2,11,13],[-2,2,-11,13,2,-18],[2,1,-8,9,0,-16]],
 berserker:[[47,14,19,16,4,11,6,2,-1,2,3,6,7],
  [-2,-5,4,-6,12,20],[4,4,-12,15,5,-17],[2,0,-5,9,-3,-7]],
 vampire:[[60,9,32,7,-3,7,3,2,-1,3,2,7,-5],
  [-1,2,-10,11,6,-15],[6,-3,15,3,4,28],[5,-3,12,0,1,25]],
 weaver:[[45,9,19,18,5,14,8,2,5,-2,3,-2,13],
  [2,-6,-11,3,4,-9],[-2,4,9,12,12,14],[3,1,4,10,8,8]],
 fiend:[[49,10,22,11,2,11,7,2,2,4,1,0,0],
  [-4,-4,2,-4,2,0],[5,4,6,13,8,0],[2,1,0,16,9,0]],
 angel:[[56,10,29,4,0,5,3,3,2,4,4,1,-8],
  [0,-2,-4,6,5,-12],[1,4,-9,15,14,-14],[0,2,6,10,8,7]],
 warlord:[[58,19,26,14,-1,9,5,1,-3,3,2,2,-8],
  [-4,-2,-6,8,-3,-14],[4,-4,8,1,12,15],[3,-3,6,-2,9,18]],
 geode:[[54,11,26,6,0,6,4,3,2,-1,3,0,2],
  [-1,-4,-8,1,9,-8],[1,4,5,14,13,0],[0,3,3,9,8,8]],
 rowan:[[51,15,23,13,-4,7,5,2,-2,4,4,-1,-5],
  [-2,1,5,11,4,8],[4,-6,6,-4,14,13],[1,-3,3,1,10,4]],
 seer:[[57,8,27,6,3,6,2,2,1,5,-2,9,0],
  [1,-3,-6,4,4,0],[-2,3,3,14,0,0],[0,2,6,6,11,0]],
 moon:[[52,8,27,5,-3,9,7,3,5,1,4,5,8],
  [3,-4,6,-3,-3,14],[-2,5,-9,12,13,-19],[-1,4,-6,11,7,-14]],
 anuran:[[38,15,12,17,4,14,10,3,4,5,2,-2,0],
  [-3,-5,-10,-1,3,0],[4,9,6,10,9,0],[4,2,7,8,4,0]]
};

const smooth=t=>t*t*(3-2*t);
const mix=(a,b,t)=>a+(b-a)*t;
const zero=[0,0,0,0,0,0];
const TAU=Math.PI*2;
export function motion(kind,row,col,beast=false){
 const [shape,wind,contact,follow]=performances[kind];
 const [h,width,legs,stance,lean,stride,flex,breath,grip,guard,guardX,guardY,rake]=shape;
 const idle=row<3,cast=row>=3&&row<6,hit=row===6,out=row===7,walk=row>=8;
 const view=walk?row-8:row%3,t=col/columns,a=TAU*t;
 const heavy=width>15,loft=['lich','moon','angel','sylph','geode','herald','sage','oracle','sun'].includes(kind);
 const phase=lean*.32+guard*.08;
 const keys=[zero,wind,contact,follow,zero],at=[0,heavy?4:5,8,10,15];
 const j=Math.max(0,at.findIndex(f=>f>=col)-1);
 const r=(col-at[j])/(at[j+1]-at[j]);
 const [dx,dy,gx,gy,sy,rot]=keys[j].map((p,k)=>mix(p,keys[j+1][k],smooth(r)));
 const push=cast?Math.sin(Math.PI*clamp((col-4)/8,0,1)):0;
 const recoil=hit?Math.sin(Math.min(1,t*1.1)*Math.PI)*Math.exp(-2*t)*2.1:0;
 const fall=out?smooth(clamp((col-1)/12,0,1)):0;
 const cycle=Math.sin(a),swing=Math.sin(a-.62);
 const step=walk?Math.cos(a):0;
 const wave=Math.sin(a+phase);
 const rise=cast?dy:hit?recoil*(2-6*t):out?-fall*Math.min(legs-4,17):walk?
   (loft?wave*3:Math.abs(cycle)*(heavy?2.2:flex*.68)):(wave+1)*breath*.59;
 const shift=cast?dx:hit?-recoil*(heavy?4:7):out?-5*fall:walk?swing*(heavy?2:1):Math.sin(a+phase)*.7;
 const trail=cast?Math.sin((t-.38)*Math.PI*2)*3:walk?Math.sin(2*a-.8)*2+1:out?-2:Math.sin(a-.8)*1.6;
 const lift=cast?gy:hit?5*recoil:out?-5*fall:idle?Math.cos(a+phase)*1.28:0;
 return {i:cast?(col===8?3:col===9?4:col===6?2:col<8?1:5):Math.min(5,Math.floor(t*6)),
  h,width,legs,stance,lean,flex,stride,grip,guard,guardX,guardY,loft,heavy,
  idle,cast,hit,out,walk,side:view===1&&!out,back:view===2&&!out,
  step,fall,push,cycle,wave,shift:Math.round(shift),rise:Math.round(rise),lift:Math.round(lift),
  trail:Math.round(trail),swing:walk?swing:0,turn:Math.round(cast?rot:rake+wave*(idle?1:walk?3:0)+recoil*8+fall*16),
  lead:Math.round(cast?gx:walk?step*stride*.43:idle?Math.sin(a)*1.1:-4*recoil),
  off:Math.round(cast?sy:hit?recoil*guardX:walk?step*3:idle?Math.sin(a+phase-.8)*1.65:0),
  blink:out||hit&&col<5||idle&&col===13,fold:beast?Math.round(fall*3):out&&col>=10?2:out&&col>=7?1:0,
  col,angle:a,lag:Math.round(Math.sin(a+phase-.62)*2)};
}
