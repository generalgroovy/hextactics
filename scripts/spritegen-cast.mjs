// SpriteGen reads the same champion IDs as the expedition. Sheet positions
// follow the source artwork. Never index a painting by the order of the UI.
import {heroes} from '../lib/forge/content.ts';
import {actors,cells,hunterViews} from './folio-source.mjs';
import assert from 'node:assert/strict';
export const champions=Object.values(heroes);
export const spirits=['ohp_ah','ohm_ah','mah_mah'];
export const newcomers=['dash_kins','ler_ahh','maar_ihk','din_ihs','kirtap_reburg','der_scheer'];
export const painted=[...actors,'pah_ulusz',...newcomers];
assert.deepEqual([...painted].sort(),Object.keys(heroes).sort(),'Every champion needs a painted model sheet');
// Centres of the visible lead knuckles in trimmed painting coordinates.
// SE, E, NE, NW, W, SW. Equipment is tracked from these same landmarks.
export const palms={
 dash_kins:[[0.908,0.57],[0.817,0.551],[0.92,0.519],[0.079,0.505],[0.186,0.543],[0.084,0.57]],
 ler_ahh:[[0.89,0.516],[0.833,0.506],[0.922,0.438],[0.083,0.405],[0.126,0.491],[0.094,0.523]],
 maar_ihk:[[0.925,0.566],[0.926,0.561],[0.942,0.471],[0.049,0.307],[0.065,0.524],[0.092,0.525]],
 din_ihs:[[0.906,0.534],[0.859,0.559],[0.934,0.514],[0.065,0.331],[0.13,0.537],[0.091,0.499]],
 kirtap_reburg:[[0.921,0.553],[0.897,0.446],[0.937,0.44],[0.043,0.332],[0.063,0.505],[0.08,0.484]],
 der_scheer:[[0.929,0.572],[0.916,0.516],[0.947,0.464],[0.065,0.301],[0.051,0.503],[0.072,0.507]]
};
// The Seakin sheets have a narrower drawing scale. Keep one correction
// across every view, at both portrait scales and in the battle rig.
const breadth={dash_kins:1.32,ler_ahh:1.26};
export async function fitPainting(image,id,width,height){
 const factor=breadth[id];
 if(!factor)return image.resize(width,height,{fit:'inside',kernel:'lanczos3'});
 const source=await image.metadata();
 const w=Math.min(width,Math.round(height*source.width*factor/source.height));
 return image.resize(w,height,{fit:'fill',kernel:'lanczos3'});
}
export const motions={
 dash_kins:'reef',ler_ahh:'tide',maar_ihk:'basaltWolf',din_ihs:'lily',
 kirtap_reburg:'keeper',der_scheer:'herald',ohp_ah:'sage',ohm_ah:'oracle',mah_mah:'sun'
};
// Keep companions and spirits on the same ink, palette and joint path.
// Spirits have no turn orders, so only the front plate carries their art.
export async function paintedSheet(angle,hunter){
 const front=angle==='front';
 const main=await cells('unarmed/'+angle,8,4);
 const extra=await cells('unarmed/expedition/'+angle,3,front?3:2);
 const sheets=main.concat([hunter],extra);
 const ids=front?painted.concat(spirits):painted;
 assert.equal(sheets.length,ids.length);
 return new Map(ids.map((id,i)=>[id,sheets[i]]));
}
export async function frontSheet(){
 return paintedSheet('front',(await hunterViews())[0]);
}
