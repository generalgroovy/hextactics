import sharp from 'sharp';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../public/pixel/',import.meta.url));

export function canvas(){
  const img=Buffer.alloc(64*64*4);
  function p(x,y,c){x=Math.round(x);y=Math.round(y);if(x>=0&&x<64&&y>=0&&y<64)img.writeUInt32BE(parseInt(c+'ff',16),(x+y*64)*4)}
  function oval(x,y,w,h,c) {
    for(let b=-h;b<=h;b++)for(let a=-w;a<=w;a++)if((a/w)**2+(b/h)**2<=1.05)p(x+a,y+b,c);
  }
  function line(x,y,a,b,w,c){
    const n=Math.max(Math.abs(a-x),Math.abs(b-y),1);
    for(let k=0;k<=n;k++){const u=x+(a-x)*k/n,v=y+(b-y)*k/n; if(w)oval(u,v,w,w,c);else p(u,v,c)}
  }
  return {img,p,oval,line};
}
export function frame(img,bottom=51){
  const out=Buffer.alloc(128*128*4);
  for(let i=0;i<64;i++)for(let j=0;j<=bottom;j++){
    const color=img.readUInt32BE((i+j*64)*4);
    if(!color)continue;
    for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++)
      out.writeUInt32BE(color,4*(2*i+dx+128*(2*(j+51-bottom)+dy)));
  }
  return out;
}
async function sheet(cols,rows,render){
  const frames=[];
  const raw={width:128,height:128,channels:4};
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)
    frames.push({input:await render(r,c),raw,left:128*c,top:128*r});
  return sharp({create:{width:128*cols,height:128*rows,channels:4,background:'#0000'}}).composite(frames);
}

export async function publish(id,draw){
  const originals=[];
  const main=await sheet(6,8,(row,column)=>{
    const image=draw(row,column);
    if(originals.some(other=>other.equals(image)))throw new Error(id+' has a duplicate pose at '+row+','+column);
    originals.push(image);
    let count=0;
    for(let i=3;i<image.length;i+=4){
      if(!image[i])continue;
      count++;
      const x=(i>>2)%128, y=i>>9;
      if(x<2||y<2||x>125||y>125)throw new Error(id+' touches the edge of a cell');
    }
    if(!count)throw new Error(id+' contains an empty cell');
    return image;
  });
  await main.webp({lossless:true}).toFile(root+'animations/'+id+'.webp');
  const raw={width:128,height:128,channels:4};
  const small=await sheet(8,4,async (r,c)=>{
    const view=[0,0,1,2,2,2,1,0][c],img=draw(view+(r===3?3:0),[0,2,4,3][r]);
    return c>=5?sharp(img,{raw}).flop().raw().toBuffer():img;
  });
  await small.png().toFile(root+'champions/'+id+'.png');
}
