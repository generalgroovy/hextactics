// Anh Kaah, a minotaur of the sun forge. Coordinates are in 64px drawing space.
// Every frame is drawn from the joints out, with a fixed floor at y = 52.
import {canvas,frame,publish} from './paint-champion.mjs';
const ink='241627', dark='472336', skin='985036', copper='c56d3a', rose='efaa78',
      wine='76263c', red='cc3934', flare='ff7236', bronze='a85523', gold='f1a932',
      sun='fff2a1', horn='ffe2a5', shadow='524054', metal='918094';
function draw(row,f) {
  const {img,p,oval,line}=canvas();
  const view=row%3, walk=row<3, cast=row>=3&&row<6, hit=row===6, down=row===7,
    rear=view===2&&!hit&&!down,side=view===1&&!down, lean=cast?[0,-1,-2,3,2,1][f]:hit?[-1,-4,-3,-2,-1,0][f]:down?[0,-2,-3,-5,-6,-7][f]:0,
    step=walk?[-2,-1,1,2,1,0][f]:0, sink=down?[0,3,7,10,13,14][f]:hit?[0,2,3,2,1,0][f]:cast?[0,1,2,-1,0,1][f]:[0,1,0,0,-1,0][f],
    push=cast?[-1,-1,0,6,4,1][f]:hit?[0,2,1,0,-1,-1][f]:down?[2,3,4,4,5,5][f]:0,
    x=30+lean,y=34+sink, head=y-10, hx=x+(side?3:1), swish=[-1,0,1,2,0,-2][f];
  // Tufted tail and split cape.
  line(x-4,y+3,x-12,y+7,1,ink);line(x-12,y+7,x-16,y+3+swish,1,dark);
  oval(x-16,y+2+swish,2,3,ink);line(x-16,y+swish,x-17,y+2+swish,1,red);
  oval(x,y+3,10,9,ink);oval(x,y+3,9,8,wine);
  for(const d of [-1,1]){
    const foot=x+d*(side?4+step*2:5)+ (down?f:0), knee=x+d*5;
    const floor=51-(walk&&((d<0&&f===1)||(d>0&&f===4))?2:0);
    line(knee,y+3,foot,floor-3,3,ink);line(knee,y+3,foot,floor-3,2,skin);
    oval(foot,floor-4,3,2,shadow);line(foot-2,floor-5,foot+2,floor-5,0,gold);
    oval(foot+1,floor-1,4,1,ink);line(foot,floor-2,foot+3,floor-2,0,metal);
  }
  oval(x,y,9,8,ink);oval(x,y,8,7,shadow);oval(x,y-1,7,5,metal);
  for(let k=-6;k<=6;k++) {
    line(x+k,y+3,x+k,y+8-Math.abs(k)/2,0,Math.abs(k)>4?bronze:k%3?wine:red);
    p(x+k,y+3,gold);p(x+k,y+2,dark);
    p(x+k,y+Math.round(1-Math.abs(k)/2),gold);
  }
  oval(x,y+3,2,2,ink);oval(x,y+3,1,1,sun);
  for(const d of [-1,1]){
    const a=x+d*(side?5:9),b=y-1;
    line(a,b,a+d,y+5,3,ink);line(a,b,a+d,y+5,2,copper);
    oval(a+d,y+5,3,3,ink);oval(a+d,y+4,2,2,bronze);
    line(a+d-2,y+3,a+d+2,y+3,0,gold);
    oval(a,b,5,4,ink);oval(a,b,4,3,bronze);oval(a,b-1,3,2,gold);p(a,b-2,sun);
  }
  // Fire-coloured mane, ears, ivory horns and gold rings.
  oval(x-1,head,10,10,ink);oval(x-1,head-1,9,8,wine);
  for (const d of [-1,1]) {
    const a=hx+d*(side?5:7), b=head-4;
    line(a,b+4,a+d*5,b+2,2,ink);line(a,b+4,a+d*4,b+3,1,copper);
    p(a+d*4,b+5,gold);p(a+d*4,b+6,sun);
    for(const [w,c] of [[3,ink],[2,'ba7747'],[1,horn]]){
      const offset=c===horn?-1:0;
      line(a,b+offset,a+d*5,b-1+offset,w,c);
      line(a+d*5,b-1+offset,a+d*7,b-5+offset,w-1,c);
      line(a+d*7,b-5,a+d*6,b-8,0,c===horn?sun:ink);
    }
    line(a+d*2,b-2,a+d*3,b+1,0,bronze);p(a+d*2,b-1,gold);
  }
  oval(hx,head,8,8,ink);oval(hx,head,7,7,skin);
  if(!rear){
    oval(hx+1,head,6,6,copper);
    const snout=hx+(side?5:1);
    for(const d of side?[-1]:[-1,1]){
      const a=snout+d*(side?4:3);
      oval(a,head,2,2,ink);if(!(hit&&f<3)&&!(down&&f>1)){p(a,head,gold);p(a+1,head-1,sun)}
      line(a,head-1,a+d*2,head-2,0,ink);
    }
    oval(snout,head+4,5,3,ink);oval(snout,head+4,4,2,rose);
    for(const d of [-1,1])p(snout+d*2,head+3,dark);
    p(snout,head+6,gold);p(snout+1,head+6,sun);
  } else {oval(hx,head,7,7,wine);oval(hx-1,head-1,6,6,red)}
  for(let k=0;k<4;k++){
    const a=hx-4+k*2;
    line(a,head-6,a-2,head-3,2,wine);line(a,head-7,a-2,head-5,1,red);p(a-1,head-7,flare);
  }
  oval(hx,head-5,1,2,gold);p(hx,head-6,sun);
  for(let k=0;k<5;k++){
    const a=hx-(rear?2:7)-(k%2)+Math.round(swish*k/6),b=head+k*3;
    oval(a,b,3,3,ink);oval(a,b,2,2,k===3?gold:wine);line(a-1,b-1,a+1,b,0,k===3?sun:flare);
  }
  // Sun disc rises through the cast; the rim catches the light on release.
  const a=x+(side?10:11)+push,b=y+3-(cast?[1,2,4,7,5,1][f]:hit?[2,3,1,0,-1,1][f]:down?[-2,-3,-5,-5,-5,-5][f]:0);
  for(const [r,c] of [[8,ink],[7,bronze],[6,gold],[5,ink],[4,wine]])oval(a,b,r,r,c);
  for(let k=0;k<8;k++){const t=k*Math.PI/4;line(a,b,a+4*Math.cos(t),b+4*Math.sin(t),0,gold)}
  oval(a,b,2,2,gold);oval(a,b-1,1,1,sun);
  if(cast&&f>=2&&f<5){
    const size=f===3?10:6;
    for(let k=0;k<8;k++){const t=(k+f*.4)*Math.PI/4;line(a+size*Math.cos(t),b+size*Math.sin(t),a+(size+2)*Math.cos(t),b+(size+2)*Math.sin(t),0,sun)}
    oval(a,b,3,3,sun);
  }
  if(hit&&f===1)for(let i=0;i<img.length;i+=4)if(img[i+3])img[i]=Math.min(255,img[i]+69);
  // Align the lowest hoof, or the dropped shield, to the common baseline.
  let bottom=63;while(!img.subarray(bottom*256,(bottom+1)*256).some(Boolean))bottom--;
  return frame(img,bottom);
}
await publish('anh_kaah',draw);
