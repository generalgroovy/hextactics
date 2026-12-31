// Tiny working drawings. The coordinate origin lies inside the clenched hand.
// Rows shade the facets, golden bindings, sockets and elemental gems. Rotate
// before adding the ink edge to keep a one-pixel silhouette even on a diagonal.
import type {WeaponId} from './weapons.ts';

export const alloys={
 saber:   ['741624','c32a19','f14b1c','ff8832','ffd774','fff5cc'],
 trident: ['102950','164674','197fae','27c8ed','90efff','efffff'],
 maul:    ['40212a','844024','bb6125','e79237','ffcc78','fff2cb'],
 bow:     ['17362d','25643d','459441','81cf4c','d0ff80','f3ffd4'],
 staff:   ['742b12','ad5a16','e59725','ffd645','fff591','fffef1'],
 sickle:  ['351647','583187','9243c6','d177fa','f7baff','fffaff']
} as const;
// Facing away from the light leaves one dark bevel. Scintillation runs from
// the pommel to the striking edge, not across the whole actor.
const common={x:'160f1c',t:'382431',u:'664139',g:'996125',a:'e1a22c',A:'ffe78f',h:'fffbd4',k:'323348',s:'5e6076',v:'a5aabe',w:'f3f5ff'};
const rgba=(rgb:string)=>parseInt(rgb.slice(0,2),16)+256*parseInt(rgb.slice(2,4),16)+65536*parseInt(rgb.slice(4),16)+0xff000000;
const sheets=new Map<string,Drawing>();
export type Drawing={pixels:Uint32Array;minX:number;maxX:number;minY:number;maxY:number};
export const pitch=81;
export const address=(x:number,y:number)=>(y+47)*pitch+x+40;
export const outline=rgba(common.x);
export function drawing(id:WeaponId,pulled=false,shadow=false){
 const key=id+Number(pulled)+Number(shadow);
 const cached=sheets.get(key);if(cached)return cached;
 const art:Drawing={pixels:new Uint32Array(pitch*pitch),minX:100,maxX:-100,minY:100,maxY:-100};
 const colors:Record<string,number>={};
 for(const [k,v] of Object.entries(common))colors[k]=rgba(v);
 for(let i=0;i<6;i++)colors[i]=rgba(alloys[id][shadow&&i>0&&i!==5?i-1:i]);
 function dot(x:number,y:number,k:string){
  art.pixels[address(x,y)]=colors[k];
  art.minX=Math.min(art.minX,x);art.minY=Math.min(art.minY,y);
  art.maxX=Math.max(art.maxX,x);art.maxY=Math.max(art.maxY,y);
 }
 function rows(x:number,y:number,...lines:string[]){
  for(const s of lines){
   for(let p=0;p<s.length;p++)if(s[p]!=='.')dot(x+p,y,s[p]);
   y++;
  }
 }
 function pole(top:number,bottom:number){
  for(let y=top;y<=bottom;y++){
   rows(-1,y,Math.abs(y)<6?['ugt','gut','uut'][((y%3)+3)%3]:y%5===0?'120':'230');
  }
  rows(-2,-6,'uAaga','xggut');
  rows(-2,5,'uAagg','xggut');
 }
 switch(id){
  case 'saber':
   pole(-11,9);
   // Charred fuller set into an incandescent, curved cutting edge.
   rows(-4,-36,
    '..........4','.........43','........542','.......5431','......54431',
    '.....544320','....544321','...5434321','...4523430','..54313420',
    '..54212420','.54310321','.54210321','.53210320','.53101320',
    '.53101320','.53101320','.54101320','.54101320','.54101320',
    '.54102310','.431g2310','.33aAa210','..2guu20','...gag.');
   rows(-8,-12,'A...............a','aA.....h.......Ag','gAa...aAa....aAag',
    '.gAAaaAxAaaaAAgg','..ugggx5xgggggu','......g3g','.......u');
   rows(-2,8,'.gAg.','gA3ag','.gag.','..g..');
   break;
  case 'trident':
   pole(-25,17);
   rows(-9,-42,
    '.........5','........543','........542','........541','...4...54321...4',
    '..43...54321...34','.542...54321...245','5421....543....1245','5421....542....1245',
    '.430....542....034','.430....532....034','.430....532....034','.432....532....234',
    '..532...531...235','...532..531..235','....54315311354','.....435553344',
    '......23A4321','.......g5ag','.......aAag','........gu');
   rows(-3,-22,'gAAaagg','.ggagu.','.gA3au.','..2au..');
   rows(-2,14,'gAaug','.gAg.','.531.','.431.','..3..','..2..');
   break;
  case 'maul':
   pole(-29,11);
   rows(-11,-31,
    '...vwv...aAAa...vwv','..vwvsaagAaaagaaawvs','..ssvgAuuggguggaAvss',
    '.vwvsAkvswwwwvskAwvvs','vwvvsakssgvvugskavvvvs','vvsssgksgAaaagskgvssss',
    'ssvkkgkgA3222agkgsvkkk','vsskkukaA3532Agkuvskkk','sskkkukgA3332agkukskkk',
    'skkkkuksgAaaagskukkkkk','kksskgkksugguskkgkskkk','.kkkugssskkkksssgukkk',
    '..sskggggauuuggggkss','...kkk...gagg...kkk');
   rows(-3,-18,'ugAAagu','.ggagu.','.ugggu.');
   rows(-2,9,'gAaag','ag2gu','ggAgu','.ugu.');
   break;
  case 'bow':{
   // Recurved limbs project past the knuckles. The string pulls back
   // independently, then snaps forward as the projectile leaves.
   pole(-5,5);
   for(const sign of [-1,1]){
    for(let i=0;i<20;i++){
     const x=-6-(pulled?Math.round((19-i)*.37):0);
     dot(x,sign*i,pulled?'5':'4');
    }
    const limb=['..43530.','...aAag.','....gAag','.....2532','......5432',
     '.......5321','........5421','........5431','........5321','.......4321',
     '......5431','.....5431','....5431','...5431','..5431','.5431','5431'];
    for(let i=0;i<limb.length;i++)rows(-3,sign*(i+2),limb[i]);
    rows(-5,sign*19,'gAag');
    rows(-7,sign*20,'gAag');
    rows(-7,sign*21,'A42');
    rows(-7,sign*22,'.43');
    rows(-7,sign*23,'..4');
   }
   if(pulled){
    rows(-14,-2,'44','2423','444444444444444444444444442','2423','44');
    rows(10,-3,'4','543','5432','535554','5432','543','4');
   }
   break;
  }
  case 'staff':
   pole(-28,18);
   rows(-9,-43,
    '.........5','.........5','........545','...4....545....4','...34...434...43',
    '....24.aahaag.42','.....gA5434Aag','....aA4555543ag','...aA455555543ag',
    '...aA355555543ag','444aA355555432ag444','...ga344444332gg','....ga3333332gg',
    '.A...gg22222gg...a','.Aa...ugggggu...ag','..aAa...543...aag','...aAaa.443.aaag',
    '....uaAg353gagu','......ugA3Agg','.......gAAag','........gug');
   rows(-2,-23,'aAag.','ugaag','.gga.','..g..');
   rows(-2,15,'gaAag','.gag.','.442.','.431.','..3..','..2..');
   break;
  case 'sickle':
   pole(-25,11);
   rows(-5,-33,
    '.......544443','.....5544433332','...55443333322210','..5443322222111110',
    '.543322211000001110','543322100......0011','543210...........011','542210............01',
    '54210..............1','54210..............2','54210..............3','54210..............4',
    '543210','543210','.543210','.543210','..43210','...210');
   rows(-4,-22,'.gAAagg','.aAg3ag.','.gg353gg','..ag3a..','..gagg..');
   rows(-2,10,'.gAg.','gA3ag','.333.','..3..','..4..');
   break;
 }
 sheets.set(key,art);return art;
}
