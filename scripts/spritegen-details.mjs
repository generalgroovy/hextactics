import {seakinFeet} from './seakin-feet.mjs';
// Final ink accents in model space. They pass through the same palette,
// outline, joint transforms and contact checks as the rest of each plate.
// Spai's swept horns rise from the temples on either side of his topknot.
// These are separate placements for the front and six turned heads.
const temples=[
 [[43,31,-1,1.08],[57,31,1,1.08]],
 [[67,30,1,.76],[56,31,-1,1]],
 [[70,28,1,.65],[60,30,-1,.99]],
 [[69,27,1,.75],[56,29,-1,1]],
 [[40,27,-1,.78],[52,28,1,.95]],
 [[29,28,-1,.7],[40,30,1,1]],
 [[32,29,-1,.74],[44,30,1,1]]
];
const horn=[
 '   #      ',
 '  #t#     ',
 '  #ht#    ',
 ' #hst#    ',
 ' #gs#     ',
 ' #hsg#    ',
 '  #hgss#  ',
 '  #rhhgs# ',
 '   #rhhgs#',
 '    #rrss#',
 '      ##  '
];
const enamel={'#':0x170f20,t:0xffe6bd,h:0xd2915e,g:0x8c5141,r:0x432136,s:0x693340};

export function details(plate,id,scale,view=-1){
 seakinFeet(plate,id,scale,view);
 const width=100*scale;
 if(id==='spai_si'){
  for(const [x,y,side,ratio] of temples[view+1]){
   const unit=ratio*scale;
   for(let j=0;j<Math.round(11*unit);j++)for(let i=0;i<Math.round(10*unit);i++){
    const ink=enamel[horn[Math.floor(j/unit)]?.[Math.floor(i/unit)]];
    if(!ink)continue;
    const px=x*scale+side*(Math.round(9*unit)-i),py=y*scale+j-Math.round(10*unit);
    plate.writeUInt32BE((ink*256+255)>>>0,(py*width+px)*4);
   }
  }
 }
 if(id==='wa_bidi'){
  // Plum hood and mantle, with the original gilt and green ears.
  // Distinguish the hood from Steezo's brass goggles even from behind.
  for(let i=0;i<width*scale*70;i++){
   const p=i*4,r=plate[p],g=plate[p+1],b=plate[p+2];
   if(!plate[p+3]||r<32||r>200||r<g*1.16||g<=b*1.11||b<g*.23)continue;
   plate[p]=Math.round(r*.88);
   plate[p+1]=Math.round(g*.69);
   plate[p+2]=Math.min(255,Math.round(r*.86+b*.28));
  }
 }
 if(id==='ha_rekt'&&view===1){
  // The near glove in profile catches a warm reflection. Match the
  // blue-grey armour on the other five gauntlets.
  for(let y=48;y<=59;y++)for(let x=74;x<=87;x++){
   const p=4*(100*y+x),r=plate[p],g=plate[p+1],b=plate[p+2];
   if(!plate[p+3]||r<=g||g<=b||b<g*.32)continue;
   plate[p]=b*.83;plate[p+1]=g*.86;plate[p+2]=r*.94;
  }
 }
}
