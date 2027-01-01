// Seakin legs. The old paintings catch a single running stride with the
// rear sole facing the viewer. Set both ankles beneath the pelvis before
// the rig separates the shins, so the passing leg can push off the ground.
// Joint coordinates are in the same 100 px cell as the rest of SpriteGen.
// Each row holds [left knee x, left ankle x, right knee x, right ankle x].
// The views are front, SE, E, NE, NW, W, SW.
const legs={
 oh_tipi:[
  [46,45,65,66],[44,41,63,65],[44,39,65,64],[45,42,63,64],
  [37,35,55,57],[35,36,56,60],[36,34,60,62]
 ],
 dash_kins:[
  [39,38,62,63],[37,36,59,61],[40,36,64,63],[37,35,56,58],
  [45,42,60,63],[36,37,60,63],[40,38,63,65]
 ],
 ler_ahh:[
  [39,38,62,63],[38,36,59,61],[39,36,63,62],[38,36,56,58],
  [42,40,61,64],[35,36,60,63],[40,38,61,63]
 ]
};
const skin={
 oh_tipi:[0x0b2540,0x114965,0x1e718e,0x2496bd,0x52bedb,0x81dffa,0xc0f7ff],
 dash_kins:[0x182744,0x214671,0x38649c,0x5588b6,0x72b5db,0xa0def8,0xdafbff],
 ler_ahh:[0x192743,0x29466c,0x4062a0,0x5683c1,0x7bb8ed,0xaadfff,0xe6fcff]
};
const greave={
 oh_tipi:[0x101324,0x112746,0x17538a,0x207ec7,0x59bfea],
 dash_kins:[0x101324,0x0a3936,0x126546,0x169761,0x60cca6],
 ler_ahh:[0x101324,0x631c25,0xa82d27,0xd93e2e,0xff7748]
};
const binding=[0x180f1d,0x643317,0xb36a14,0xffb521,0xffed87];
// Shallow membranes join the toes behind the tips. The long inner
// digit carries the weight. The outside edge recedes toward the heel.
const toes={
 portrait:[
  '  0000000000',
  '  0123332210',
  '  01234443210',
  '  013455443210',
  '  0234555443310',
  '  123454345433210',
  ' 123455234443443210',
  ' 12455324433234443210',
  ' 124552345433223454210',
  ' 235542345433332223210',
  ' 2455324554322111',
  ' 134422344421',
  '  1221012110',
  '   110'
 ],
 front:[
  ' 011110',
  ' 1234320',
  ' 13454320',
  ' 145455421',
  ' 252562452',
  ' 34234221',
  ' 11011'
 ],
 threeQuarter:[
  '011111',
  '1234320',
  '13455320',
  '134455431',
  '12343544421',
  ' 1223425443',
  '  11111122'
 ],
 profile:[
  '011110',
  '123320',
  '134431',
  '13454421',
  '123454554320',
  '112333456453',
  ' 1111223422'
 ],
 back:[
  ' 011110',
  ' 123431',
  ' 2344321',
  ' 233343321',
  ' 1223344353',
  ' 112122321',
  '  111'
 ],
 heel:[
  '  011110',
  '  123431',
  '  234431',
  ' 13344210',
  ' 1233334421',
  ' 112223211',
  '  11110'
 ]
};
export function seakinFeet(plate,id,scale,view){
 if(!legs[id])return;
 const [lk,la,rk,ra]=legs[id][view+1];
 const big=id==='oh_tipi',front=view===-1;
 const rear=view===2||view===3,profile=view===1||view===4;
 const sign=view<3?1:-1;
 const width=100*scale;
 const put=(x,y,c)=>plate.writeUInt32BE((c*256+255)>>>0,(y*width+x)*4);
 // Preserve Oh Tipi's curl above the old trailing heel. Its bottom edge
 // crosses the calf in the SE, E and NE plates.
 const trim=big?[75,73,75,77,74,71,74][view+1]:0;
 for(let y=64*scale;y<82*scale;y++)for(let x=0;x<width;x++){
  const tail=big&&(sign>0?x<40*scale:x>62*scale);
  const thigh=x<50*scale?lk:rk;
  const cuff=front?74:big?70:Math.abs(x-thigh)>6?65:67;
  if(y>=(tail?trim:cuff)*scale)plate.writeUInt32BE(0,(y*width+x)*4);
 }
 for(const side of [-1,1]){
  const knee=side===-1?lk:rk,ankle=side===-1?la:ra;
  const far=side*sign===(rear?1:-1)&&!front;
  const sole=82-(far?(profile?1:2):0);
  const foot=front?scale===2?'portrait':'front':profile?'profile':rear?far?'back':'heel':far?'threeQuarter':'front';
  const stamp=toes[foot];
  const unit=big?1:foot==='portrait'?.90:.87;
  const w=Math.round(Math.max(...stamp.map(r=>r.length))*unit);
  const h=Math.round(stamp.length*unit);
  const start=scale*sole-h;
  const dir=front||foot==='front'?side:sign;
  const pivot=Math.round((foot==='portrait'?8:foot==='profile'?2.5:foot==='front'?4:3)*unit);
  const arch=skin[id];
  for(let y=0;y<h;y++){
   const line=stamp[Math.floor(y*stamp.length/h)];
   for(let x=0;x<w;x++){
    const c=line[Math.floor(x/unit)];
    if(c===undefined||c===' ')continue;
    put(ankle*scale+dir*(x-pivot),start+y,arch[Math.max(0,+c-Number(far))]);
   }
  }
  // Taper the original greave into a narrow gold ankle band. The light
  // catches the upper-left edge regardless of the character's facing.
  const shin=greave[id];
  const top=(front?73:big?68:66)*scale;
  const length=start+scale-top;
  for(let j=0;j<length;j++){
   const t=j/length;
   // Curve the calf behind the weight-bearing knee. In profile the
   // near foot tucks under the shin, with the far heel left behind.
   const curve=profile&&!far?Math.sin(t*Math.PI):0;
   const mid=Math.round(scale*(knee*(1-t)+ankle*t-sign*curve*.78));
   const width=Math.round(scale*((big?5:4.7)-t*1.95+curve*1.15));
   const band=j>=length-scale-1;
   for(let x=-width;x<=width;x++){
    const u=x/width;
    const light=u+.33+.12*Math.sin(t*Math.PI);
    const i=Math.abs(u)===1?0:u<-.7?2:Math.abs(light)<.19?4:u<.19?3:u<.65?2:1;
    const edge=!front&&j<scale&&Math.abs(u)<.8;
    const metal=band||edge||t>.25&&t<.53&&Math.abs(u)>.65;
    const seam=band&&j===length-1||edge&&j===scale-1&&scale>1||curve>.95&&u>.2;
    const shine=metal&&Math.abs(light)<.15&&!seam;
    const colour=shine?0xfff9c2:(metal?binding:shin)[Math.max(0,i-Number(seam)-Number(far&&i>1))];
    put(mid+x,top+j,colour);
   }
  }
 }
}
