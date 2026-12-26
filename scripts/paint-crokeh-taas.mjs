// Crokeh Taas. Ink a low springy silhouette, then hang a small lamp
// from his pole. The tassel, flame and scarf arrive after the body.
import {canvas,frame,publish} from './paint-champion.mjs';
const ink='172132',pine='145045',shadow='223952',coat='167374',pool='42bca2',
  green='699936',lime='a5d44f',lemon='e3f078',jaw='fff09c',moss='326036',
  ember='ac3531',orange='f37526',gold='ffbe35',sun='fffbb3',brass='a8622c',white='fffce1';

function draw(row,f){
  const {p,img,oval,line}=canvas();
  const view=row%3,back=view===2,side=view===1&&row!==7;
  const walking=row<3,casting=row>=3&&row<6,hurt=row===6,fallen=row===7;
  const step=[0,1,3,2,-1,-2][f],wind=[-1,0,2,1,-1,-2][f];
  const lean=walking?[0,-1,0,1,1,0][f]:casting?[-1,-2,-1,2,1,1][f]:hurt?[-2,-4,-3,-1,0,1][f]:[-2,-3,-3,-4,-4,-4][f];
  const bob=walking?[0,1,0,-2,-2,-1][f]:casting?[1,2,0,-4,-2,0][f]:hurt?[0,-2,0,1,1,0][f]:[1,3,5,7,9,10][f];
  const x=29+lean,y=37+bob,hx=x+(side?3:0),hy=y-10;
  // Hem, frog's folded knees, splayed golden toes.
  oval(x,y+5,9,6,ink);oval(x,y+4,8,6,shadow);
  for(const d of [-1,1]){
    const a=x+d*(side?5:8)+(walking?d*step:0);
    const floor=51-(walking?Math.max(0,d*step):casting?Math.max(0,-bob-1):0);
    const knee=y+5-(walking&&d*step>0?2:0);
    oval(a,knee,4,4,ink);oval(a,knee,3,3,moss);
    line(a-2,knee-1,a+1,knee-2,1,green);p(a,knee-2,lime);
    line(a+1,knee+2,a-2,floor-3,1,ink);
    for(let i=-1;i<=1;i++){
      const end=a+i*3+1;
      line(a,floor-3,end,floor-1,1,ink);line(a,floor-3,end,floor-1,0,orange);p(end,floor-1,gold);
    }
  }
  oval(x,y+2,8,8,ink);oval(x,y+2,7,7,coat);
  line(x-4,y,x-5,y+5,1,pool);line(x+4,y,x+5,y+6,1,pine);
  line(x-7,y+6,x+6,y+6,0,brass);line(x-6,y+5,x+4,y+5,0,gold);
  if(!back){
    line(x-4,y-2,x+4,y+5,1,shadow);line(x-4,y-2,x+3,y+4,0,brass);
    oval(x,y+1,2,2,ink);oval(x,y+1,1,1,gold);p(x,y,sun);
  }
  const knot=x-7,top=y-2;
  const flutter=fallen?3:wind-(casting?3:0);
  for(const [w,c] of [[3,ink],[2,ember],[1,orange]]){
    line(knot,top,knot-6,top+2+flutter,w,c);
    line(knot-6,top+2+flutter,knot-10,top+flutter,w,c);
  }
  line(knot-10,top+flutter,knot-13,top+flutter+2,1,ink);
  p(knot-13,top+flutter+2,gold);
  oval(x,y-2,10,3,ink);oval(x,y-2,9,2,ember);
  line(x-6,y-2,x+8,y-3,1,orange);line(x-6,y-2,x-4,y-1,0,gold);
  // Two eye ridges and a pale, wide lower lip.
  oval(hx,hy,12,8,ink);oval(hx,hy,11,7,moss);oval(hx,hy-1,10,6,green);
  oval(hx+1,hy-2,8,4,lime);
  if(!back){
    oval(hx+(side?3:0),hy+2,9,4,lemon);
    oval(hx+(side?3:0),hy+3,7,3,jaw);
    const snout=hx+(side?5:1);
    line(snout-6,hy+2,snout-4,hy+3,0,ink);line(snout-4,hy+3,snout+4,hy+3,0,ink);
    p(snout+5,hy+2,ink);p(snout-1,hy+1,moss);p(snout+2,hy+1,moss);
    if(casting && f===3){oval(snout,hy+3,3,2,ink);line(snout-1,hy+4,snout+1,hy+4,0,orange)}
  }else{
    for(const d of [-1,1]){oval(hx+d*6,hy+1,2,1,moss);oval(hx+d*4,hy-3,1,1,green)}
    line(hx-3,hy+5,hx+3,hy+5,0,lime);
  }
  const shut=hurt&&f<3||fallen&&f>=2||walking&&f===1;
  for(const d of [-1,1]){
    const a=hx+d*(side?6:7)+(side?2:0),b=hy-5;
    oval(a,b,5,5,ink);oval(a,b,4,4,green);oval(a,b-1,3,3,lime);
    if(side&&d>0){oval(a,b,2,3,ink);line(a+1,b-2,a+1,b+1,0,shut?ink:gold);if(!shut)p(a,b-2,sun);continue}
    if(back){p(a-2,b-2,lemon);p(a-1,b-3,lemon);continue}
    if(shut){line(a-3,b+1,a+3,b,0,ink);line(a-2,b,a,b,0,ink)}
    else{
      oval(a+1,b,3,4,ink);oval(a+1,b,2,3,gold);oval(a+1,b,1,3,ink);
      p(a,b-2,white);p(a+1,b-2,white);p(a,b-1,sun);p(a+2,b+2,orange);
    }
    line(a-2,b+5,a,b+5,0,orange);
  }
  // Crooked brass hook and a swinging paper globe.
  const swing=casting?[0,-1,1,4,3,1][f]:hurt?[-1,-2,-1,0,1,2][f]:wind;
  const post=x+12+(casting?lean:0),postTop=fallen?y-6:y-16-(casting?[1,1,3,5,4,1][f]:0);
  const hook=post+1+(fallen?f:0),lamp=hook+6+swing,ly=postTop+9+(fallen?0:Math.sign(wind));
  for(const [w,c] of [[1,ink],[0,brass]]){
    line(post-2,Math.min(50,y+10),hook,postTop,w,c);
    line(hook,postTop,hook+4,postTop-2,w,c);
    line(hook+4,postTop-2,hook+7,postTop,w,c);
  }
  p(hook+4,postTop-2,sun);p(hook,postTop,gold);
  line(hook+7,postTop,lamp,ly-4,0,ink);
  line(x+6,y,post-1,y+1,2,ink);line(x+6,y,post-1,y+1,1,coat);
  oval(post-1,y+1,2,2,ink);line(post-2,y,post,y,0,lime);line(post-2,y+2,post,y+2,0,green);
  oval(lamp,ly,5,6,ink);oval(lamp,ly,4,5,ember);oval(lamp,ly,3,4,orange);
  oval(lamp,ly,2,3,gold);oval(lamp,ly+1,1,2,casting?white:sun);
  for(const d of [-1,1]){
    line(lamp-3,ly+d*4,lamp+3,ly+d*4,0,ink);
    line(lamp-2,ly+d*5,lamp+2,ly+d*5,0,brass);p(lamp+1,ly+d*5,gold);
  }
  line(lamp,ly+6,lamp+wind,ly+8,0,ember);p(lamp+wind,ly+8,gold);
  if(casting&&f>0){
    for(let i=0;i<3;i++){
      const t=(i+1)*1.6+f*.42,dist=f===3?10:7;
      const a=lamp+Math.round(dist*Math.cos(t)),b=ly+Math.round(dist*Math.sin(t));
      line(a-1,b,a+1,b,0,gold);line(a,b-1,a,b+1,0,sun);p(a,b,white);
    }
  }
  if(hurt&&f===1)for(let i=0;i<img.length;i+=4)if(img[i+3])img[i]=Math.min(255,img[i]+76);
  return frame(img,fallen?Math.max(51,ly+8,y+11):51);
}
await publish('crokeh_taas',draw);
