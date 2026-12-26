// The supplied drawing is a sprite source, never a texture over the board.
// Coordinates here are in source pixels. The masks exclude adjacent labels and spell marks.
import sharp from 'sharp';
import {readFileSync} from 'node:fs';
export const input=name=>readFileSync(new URL('./folio/'+name+'.png',import.meta.url));
export async function sheet(name){
 const {data,info:{width:w,height:h}}=await sharp(input(name)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 return {data,w,h};
}
const outlines={
 oh_tipi:[54,126,69,144,76,115,85,128,88,149,101,129,105,173,85,193,90,211,113,216,119,189,111,140,130,148,151,119,145,143,194,120,176,154,209,152,188,171,210,182,193,190,211,207,212,221,223,227,223,205,250,222,254,265,231,283,198,289,200,303,165,303,144,283,134,301,82,300,71,244,68,181,49,164],
 s_wayne:[299,171,311,154,330,163,332,184,317,205,339,218,360,193,367,185,359,148,381,127,411,126,434,144,430,185,455,203,474,216,485,245,467,265,477,298,326,301,347,252,304,237],
 red_baron:[551,137,566,122,589,143,609,127,633,133,654,121,682,119,700,140,723,127,732,151,743,132,763,145,779,122,793,142,780,180,745,166,724,158,736,201,722,214,735,224,778,188,778,222,759,251,781,293,725,288,714,302,617,302,625,288,576,292,604,256,564,250,560,215,580,172,598,219,609,220,617,186,605,168,569,179,548,166],
 steezo:[832,179,853,139,865,175,858,196,881,209,881,187,860,157,892,161,908,148,937,146,951,162,989,149,970,187,995,179,1006,219,990,276,971,273,974,300,867,300,879,269,834,273,825,255,826,227,839,204],
 treevor_mason:[1027,238,1041,180,1061,160,1097,177,1105,160,1091,129,1115,135,1123,120,1143,133,1151,119,1180,124,1198,161,1178,178,1211,194,1211,172,1228,146,1255,174,1233,223,1241,294,1091,301,1100,264,1049,277],
 fluup:[51,492,77,527,92,464,121,453,154,439,180,443,185,466,207,437,218,457,248,444,242,479,255,505,246,550,247,582,216,584,217,610,91,609,96,583,56,575,51,544],
 nico_lai:[555,499,574,476,601,494,602,532,621,508,614,464,633,468,641,445,653,457,667,438,679,453,698,437,699,464,714,470,703,503,722,544,751,537,771,571,763,606,588,608,573,534],
 leaf_hidden:[1031,464,1058,428,1082,466,1072,494,1084,531,1102,501,1083,451,1116,458,1141,438,1169,453,1191,439,1181,485,1214,511,1224,543,1208,578,1212,609,1075,610,1058,573,1043,515],
 ha_rekt:[1250,517,1257,473,1295,433,1333,439,1345,469,1354,434,1367,467,1390,439,1401,472,1429,458,1424,483,1451,432,1483,444,1519,482,1521,527,1492,517,1480,550,1493,584,1463,585,1492,601,1416,611,1316,613,1328,567,1275,584,1277,545,1297,511,1278,522],
 dr_apex:[19,766,39,722,65,724,82,789,90,754,100,774,121,741,149,745,163,774,179,739,201,786,238,809,233,878,210,903,198,893,190,918,70,919,40,866,24,851],
 haara:[278,757,305,726,329,756,317,797,339,801,359,763,374,748,402,746,432,763,451,815,464,875,436,875,450,922,318,922,299,819],
 grimm_bow:[773,812,802,722,819,728,808,791,833,774,835,750,861,753,880,736,906,753,932,742,931,781,962,764,971,799,993,831,986,891,967,898,968,925,794,924],
 biggy_bob:[1017,798,1015,758,1046,735,1060,752,1093,757,1098,781,1114,750,1145,744,1176,764,1194,789,1211,782,1243,858,1241,910,1213,911,1218,926,1067,926,1066,904,1022,891,1039,854,1043,827],
 jan_wicked:[1271,708,1300,746,1327,814,1346,798,1342,756,1375,742,1403,743,1424,797,1442,835,1458,813,1438,792,1453,765,1488,764,1495,799,1473,823,1479,863,1454,871,1480,917,1459,915,1457,932,1313,931,1297,907,1312,874,1297,846]
};
function inside(p,x,y){
 let ok=false;
 for(let a=0,b=p.length-2;a<p.length;b=a,a+=2){
  if((p[a+1]>y)!==(p[b+1]>y)&&x<(p[b]-p[a])*(y-p[a+1])/(p[b+1]-p[a+1])+p[a])ok=!ok;
 }
 return ok;
}
// Connected components also prevent a neighbouring weapon from leaking into a cell.
export function parts(data,w,h,alpha){
 const mark=new Int32Array(w*h),queue=new Int32Array(w*h),all=[];
 for(let i=0;i<mark.length;i++){
  if(mark[i]||data[i*4+3]<alpha)continue;
  const id=all.length+1;
  mark[i]=id;queue[0]=i;
  let left=w,top=h,right=0,bottom=0,n=1;
  for(let j=0;j<n;j++){
   const k=queue[j],x=k%w,y=Math.floor(k/w);
   left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const t=k+dx+dy*w;
    if(x+dx<0||x+dx>=w||t<0||t>=mark.length||mark[t]||data[t*4+3]<alpha)continue;
    mark[t]=id;queue[n++]=t;
   }
  }
  all.push({id,n,left,top,right,bottom,x:(left+right)/2,y:(top+bottom)/2});
 }
 return {mark,all:all.sort((a,b)=>b.n-a.n)};
}
export function cut({data,w},mark,list){
 const left=Math.min(...list.map(p=>p.left)),top=Math.min(...list.map(p=>p.top));
 const width=Math.max(...list.map(p=>p.right))-left+1,height=Math.max(...list.map(p=>p.bottom))-top+1;
 const cells=new Set(list.map(p=>p.id)),out=Buffer.alloc(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const i=(y+top)*w+x+left;
  if(cells.has(mark[i])){const k=(y*width+x)*4;out.writeUInt32LE(data.readUInt32LE(4*i),k);out[k+3]=255}
 }
 return sharp(out,{raw:{width,height,channels:4}});
}
export function split(sheet,count,threshold=116){
 const {mark,all}=parts(sheet.data,sheet.w,sheet.h,threshold);
 const sorted=all.slice(0,count).sort((a,b)=>a.y-b.y);
 const sprites=[];
 for(let r=0;r<count;r+=5)for(const obj of sorted.slice(r,r+5).sort((a,b)=>a.x-b.x)){
  if(obj.n<1000)throw Error('Small sprite '+obj.n);
  sprites.push(cut(sheet,mark,[obj]));
 }
 return sprites;
}
export function heroCut(sheet,id){
 const p=outlines[id];
 if(!p)return;
 const xs=p.filter((_,i)=>!(i%2)),ys=p.filter((_,i)=>i%2);
 const x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,h=Math.max(...ys)-y0;
 const data=Buffer.alloc(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(!inside(p,x+x0,y+y0))continue;
  const i=((y+y0)*sheet.w+x+x0)*4,[r,g,b]=sheet.data.subarray(i,i+3);
  const paper=r>=166&&g>=143&&b>=108&&r>g&&g>b&&r-g<42&&g-b<69;
  if(!paper)data.writeUInt32LE(sheet.data.readUInt32LE(i),(y*w+x)*4);
 }
 // Recover enclosed face, eye and metal highlights without the surrounding vellum.
 const holes=Buffer.alloc(data.length);
 for(let i=3;i<data.length;i+=4)holes[i]=255-data[i];
 const bg=parts(holes,w,h,127);
 for(const a of bg.all)if(a.n<1550&&a.left>0&&a.right<w-1&&a.top>0&&a.bottom<h-1){
  for(let y=a.top;y<=a.bottom;y++)for(let x=a.left;x<=a.right;x++)if(bg.mark[y*w+x]===a.id){
   data.writeUInt32LE(sheet.data.readUInt32LE(((y+y0)*sheet.w+x+x0)*4),(y*w+x)*4);
  }
 }
 const {mark,all}=parts(data,w,h,127);
 return cut({data,w},mark,all.filter((item,i)=>i===0||item.n>230));
}
