// SpriteGen reads the same champion IDs as the expedition. Sheet positions
// follow the source artwork. Never index a painting by the order of the UI.
import {heroes} from '../lib/forge/content.ts';
import {actors,cells,hunterViews} from './folio-source.mjs';
import assert from 'node:assert/strict';
export const champions=Object.values(heroes);
export const seakin=new Set(champions.filter(h=>h.race==='Seakin').map(h=>h.id));
export const spirits=['ohp_ah','ohm_ah','mah_mah'];
export const newcomers=['dash_kins','ler_ahh','maar_ihk','din_ihs','kirtap_reburg','der_scheer'];
export const painted=[...actors,'pah_ulusz',...newcomers];
assert.deepEqual([...painted].sort(),Object.keys(heroes).sort(),'Every champion needs a painted model sheet');
// Centres of the visible lead knuckles in trimmed painting coordinates.
// SE, E, NE, NW, W, SW. Equipment is tracked from these same landmarks.
export const palms={
 s_wayne:[[0.907,0.559],[0.885,0.576],[0.925,0.559],[0.078,0.271],[0.075,0.542],[0.091,0.508]],
 red_baron:[[0.92,0.521],[0.899,0.534],[0.928,0.507],[0.074,0.205],[0.072,0.507],[0.09,0.507]],
 grace_reava:[[0.912,0.508],[0.889,0.542],[0.929,0.492],[0.074,0.186],[0.089,0.508],[0.135,0.475]],
 wa_bidi:[[0.914,0.559],[0.889,0.593],[0.929,0.559],[0.073,0.22],[0.082,0.525],[0.07,0.492]],
 steezo:[[0.911,0.559],[0.87,0.576],[0.912,0.542],[0.073,0.254],[0.083,0.508],[0.096,0.508]],
 treevor_mason:[[0.915,0.603],[0.883,0.63],[0.926,0.548],[0.06,0.26],[0.075,0.575],[0.094,0.521]],
 oll_i:[[0.912,0.603],[0.871,0.603],[0.926,0.548],[0.059,0.274],[0.12,0.603],[0.088,0.534]],
 fluup:[[0.908,0.63],[0.921,0.603],[0.918,0.548],[0.09,0.233],[0.103,0.603],[0.103,0.575]],
 nico_lai:[[0.909,0.61],[0.92,0.61],[0.926,0.593],[0.073,0.305],[0.093,0.593],[0.109,0.525]],
 spai_si:[[0.917,0.621],[0.881,0.621],[0.935,0.591],[0.082,0.303],[0.077,0.576],[0.102,0.561]],
 leaf_hidden:[[0.908,0.606],[0.855,0.621],[0.924,0.591],[0.082,0.303],[0.078,0.576],[0.097,0.576]],
 ha_rekt:[[0.85,0.658],[0.89,0.63],[0.934,0.562],[0.052,0.288],[0.122,0.589],[0.149,0.575]],
 dr_apex:[[0.896,0.575],[0.845,0.589],[0.903,0.575],[0.087,0.233],[0.099,0.562],[0.099,0.507]],
 haara:[[0.911,0.627],[0.893,0.593],[0.93,0.576],[0.069,0.322],[0.07,0.576],[0.074,0.559]],
 hesus_christo:[[0.923,0.636],[0.882,0.606],[0.922,0.606],[0.078,0.288],[0.075,0.591],[0.078,0.53]],
 grimm_bow:[[0.892,0.616],[0.892,0.603],[0.93,0.589],[0.074,0.301],[0.088,0.616],[0.097,0.521]],
 biggy_bob:[[0.908,0.621],[0.841,0.576],[0.91,0.576],[0.065,0.258],[0.072,0.576],[0.086,0.5]],
 jan_wicked:[[0.921,0.576],[0.9,0.606],[0.935,0.576],[0.082,0.273],[0.075,0.561],[0.081,0.485]],
 ba_djoh:[[0.904,0.63],[0.831,0.63],[0.93,0.603],[0.072,0.356],[0.071,0.616],[0.12,0.534]],
 urzh:[[0.897,0.589],[0.806,0.603],[0.903,0.575],[0.083,0.315],[0.087,0.616],[0.096,0.507]],
 donnok:[[0.909,0.576],[0.813,0.591],[0.91,0.561],[0.081,0.273],[0.072,0.606],[0.077,0.515]],
 djonah_thaan:[[0.912,0.576],[0.889,0.606],[0.922,0.591],[0.079,0.288],[0.074,0.576],[0.086,0.515]],
 luuh_i_zeh:[[0.906,0.593],[0.93,0.593],[0.93,0.542],[0.056,0.254],[0.071,0.593],[0.194,0.525]],
 juul_i_yaina:[[0.923,0.61],[0.907,0.627],[0.927,0.576],[0.077,0.305],[0.055,0.593],[0.094,0.542]],
 faab_i_yaina:[[0.819,0.576],[0.879,0.591],[0.928,0.545],[0.079,0.258],[0.063,0.576],[0.185,0.5]],
 joh_haynes:[[0.914,0.63],[0.901,0.63],[0.93,0.562],[0.072,0.301],[0.07,0.616],[0.101,0.521]],
 h_le_ne:[[0.889,0.576],[0.887,0.621],[0.924,0.53],[0.081,0.288],[0.065,0.561],[0.095,0.485]],
 fimu_yashiha:[[0.852,0.61],[0.818,0.627],[0.93,0.61],[0.069,0.305],[0.1,0.593],[0.088,0.559]],
 sai_laas:[[0.929,0.576],[0.875,0.61],[0.946,0.559],[0.091,0.305],[0.071,0.593],[0.088,0.492]],
 anh_kaah:[[0.867,0.525],[0.927,0.576],[0.931,0.525],[0.069,0.22],[0.055,0.576],[0.088,0.475]],
 crokeh_taas:[[0.895,0.559],[0.881,0.593],[0.912,0.559],[0.088,0.271],[0.088,0.576],[0.086,0.492]],
 pah_ulusz:[[0.937,0.616],[0.823,0.658],[0.915,0.644],[0.07,0.671],[0.136,0.658],[0.045,0.63]],
 oh_tipi:[[0.924,0.602],[0.883,0.625],[0.939,0.583],[0.079,0.299],[0.068,0.61],[0.075,0.548]],
 dash_kins:[[0.926,0.565],[0.837,0.559],[0.921,0.518],[0.078,0.498],[0.184,0.559],[0.08,0.566]],
 ler_ahh:[[0.92,0.518],[0.841,0.517],[0.912,0.447],[0.082,0.422],[0.12,0.512],[0.105,0.542]],
 maar_ihk:[[0.925,0.566],[0.926,0.561],[0.942,0.471],[0.049,0.307],[0.065,0.524],[0.092,0.525]],
 din_ihs:[[0.906,0.534],[0.859,0.559],[0.934,0.514],[0.065,0.331],[0.13,0.537],[0.091,0.499]],
 kirtap_reburg:[[0.921,0.553],[0.897,0.446],[0.937,0.44],[0.043,0.332],[0.063,0.505],[0.08,0.484]],
 der_scheer:[[0.929,0.572],[0.916,0.516],[0.947,0.464],[0.065,0.301],[0.051,0.503],[0.072,0.507]]
};
// Width / height targets for the portrait, three-quarter views and
// profile. The remaining columns control foot roll, shoulder rotation,
// and the inertia of a trailing cloak, mane, wing or tail. A little of
// the measured view survives the fit so foreshortening remains visible.
export const builds={
 // Small folk
 s_wayne:       [.89,.87,.82, .76,.90,.70],
 kirtap_reburg: [.86,.90,.86, .86,1.08,1.2],
 wa_bidi:       [.88,.90,.86, 1.1,1.24,1.1],
 steezo:        [1.01,1.01,.97,.79,.92,.78],
 nico_lai:      [.91,.98,.89, .71,.74,.72],
 // Living wood, rock and great beasts
 treevor_mason: [1.01,1.04,.99,.67,.68,.66],
 leaf_hidden:   [.92,.95,.89, .85,.97,1.1],
 fimu_yashiha:  [1.02,1.06,1,.97,1.10,1.3],
 dr_apex:       [1.06,1.07,1,.60,.63,.40],
 urzh:          [1.1,1.09,1,.64,.59,.38],
 h_le_ne:       [.89,.94,.87, .78,.79,.63],
 ba_djoh:       [1.04,1.05,1,.87,1.08,.88],
 fluup:         [1.06,1.07,.98,.95,1.05,.82],
 joh_haynes:    [.97,.96,.93, .86,.95,1.13],
 grimm_bow:     [1.04,1.04,1,.73,.85,.82],
 ha_rekt:       [1.14,1.10,1.04,.90,1.1,1.15],
 oll_i:         [.99,.99,.98, .93,.91,1.10],
 pah_ulusz:     [.82,.86,.89, 1.1,1.09,.93],
 maar_ihk:      [.95,1.02,1.06,.94,1.21,1.22],
 // Winged and airborne
 grace_reava:   [1.06,.96,.91,.72,1.10,1.12],
 anh_kaah:      [1.12,1.03,.96,.79,.9,1.25],
 faab_i_yaina:  [1.13,1.09,1,.78,.87,1.06],
 der_scheer:    [1.07,1.07,1.08,.87,.92,.91],
 red_baron:     [.98,1.01,.93,.68,.66,.85],
 // Shore and river
 oh_tipi:       [.87,.97,.96, .91,1.03,.93],
 dash_kins:     [.76,.88,1,.88,.86,1.07],
 ler_ahh:       [.78,.90,.98,.99,1.14,1.17],
 crokeh_taas:   [1.01,1.03,1.04,1.02,1.08,1.21],
 din_ihs:       [.9,.95,.93, .94,.98,1.09],
 // Travellers
 spai_si:       [.92,.9,.86,1.03,.97,1.13],
 juul_i_yaina:  [.88,.90,.95,1.04,1.22,1.20],
 luuh_i_zeh:    [1.14,1.1,1.08,1.1,.94,1.15],
 haara:         [.82,.88,.89,.83,.88,1.12],
 sai_laas:      [.89,.91,.94,.90,.95,1.28],
 hesus_christo: [.89,.90,.94,1.02,.94,1.16],
 jan_wicked:    [.88,.91,.90,1.05,1.03,1.24],
 djonah_thaan:  [.96,1.01,1,.8,.90,1.16],
 biggy_bob:     [1.09,1.10,1,.69,.79,.50],
 donnok:        [1.01,1.03,1.07,.81,1.02,1.14]
};
assert.deepEqual(Object.keys(builds).sort(),[...painted].sort());
assert.deepEqual(Object.keys(palms).sort(),[...painted].sort());
export async function fitPainting(image,id,width,height,view=-1){
 const build=builds[id];
 if(!build)return image.resize(width,height,{fit:'inside',kernel:'lanczos3'});
 const source=await image.metadata();
 const widthRatio=build[view<0?0:view===1||view===4?2:1];
 const natural=source.width/source.height;
 const measured=seakin.has(id)&&id!=='oh_tipi'?widthRatio:natural;
 const w=Math.min(width,Math.round(height*(widthRatio*.70+measured*.30)));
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
