// Horizontal ankle registration in source pixels of the 200 px showcase
// cells. Each quartet gives the frame where a planted pose changes its
// weight, followed by its three successive offsets from the first pose.
// Airborne characters keep the lateral movement of their flight.
const registrations:Record<string,[number,number,number,number]>={
 oh_tipi:[1,-1,0,1],s_wayne:[3,-1,0,1],wa_bidi:[2,1,2,1],steezo:[4,1,2,1],
 treevor_mason:[4,-1,0,1],oll_i:[3,1,2,1],fluup:[3,1,2,1],nico_lai:[4,-1,0,1],
 spai_si:[3,-1,0,1],leaf_hidden:[3,1,2,1],ha_rekt:[2,-1,-2,-1],dr_apex:[2,-1,0,1],
 haara:[3,-1,0,1],hesus_christo:[1,-1,0,1],grimm_bow:[2,1,2,1],biggy_bob:[1,-1,-2,-1],
 jan_wicked:[4,-1,-2,-1],ba_djoh:[4,1,2,1],urzh:[4,-1,0,1],donnok:[3,-1,-2,-1],
 djonah_thaan:[4,-1,0,1],luuh_i_zeh:[3,-1,-2,-1],juul_i_yaina:[4,1,2,1],
 joh_haynes:[3,1,0,-1],fimu_yashiha:[1,-1,-2,-1],sai_laas:[3,1,2,1],
 crokeh_taas:[2,1,2,1],pah_ulusz:[1,1,2,1],
};
export const footing=Object.fromEntries(Object.entries(registrations).map(([id,[start,...offsets]])=>[
 id,Array.from({length:16},(_,i)=>{
  if(id==='nico_lai'&&(i===7||i===15))return 0;
  return offsets[Math.floor((i-start)/4)]??0;
 })
]));
