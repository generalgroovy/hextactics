// The combat sheets stay lossless. Decode outside the presentation thread,
// retain only non-empty rectangles and transfer the buffers without copying.
// The first two directional poses are packed in entry.webp, the rest arrive
// one actor at a time. No gameplay or player data enters this worker.
let sheet;
self.onmessage=async({data:{id,blob,entry}})=>{
 let image;
 try{
  image=await createImageBitmap(blob);
  const w=image.width,h=image.height;
  if(w!==1600||h%100)throw Error('Unknown cell size');
  if(!sheet||sheet.canvas.height!==h)sheet=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true});
  sheet.globalCompositeOperation='copy';
  sheet.drawImage(image,0,0);
  image.close();
  const data=sheet.getImageData(0,0,w,h).data;
  const cells=new Uint32Array(16*h/100*5),pixels=new Uint8ClampedArray(data.length);
  let at=0;
  for(let i=0;i<cells.length/5;i++){
   const off=i%16*400+Math.floor(i/16)*100*w*4;
   let l=100,t=100,r=0,b=0;
   for(let y=0;y<100;y++){
    const a=off+4*w*y;
    let x=0;
    while(x<100&&!data[a+4*x+3])++x;
    if(x===100)continue;
    if(x<l)l=x;
    if(y<t)t=y;
    b=y+1;
    x=99;
    while(x>=0&&!data[a+4*x+3])--x;
    if(x>=r)r=x+1;
   }
   if(l===100)continue;
   cells.set([at,l,t,r-l,b-t],5*i);
   for(let y=t;y<b;y++){
    const start=off+4*(w*y+l),length=4*(r-l);
    pixels.set(data.subarray(start,start+length),at);
    at+=length;
   }
  }
  const compact=pixels.slice(0,at);
  self.postMessage({id,cells,pixels:compact},[cells.buffer,compact.buffer]);
  if(entry)sheet=undefined;
 }catch{
  image?.close();
  self.postMessage({id});
 }
};
