// Measured from the ground to the crown. Cell sizes include the room
// needed for a moving hand. Even the widest pose occupies one hex.
const builds={
 small:{label:'Small',height:59,cell:86,shadow:25},
 middle:{label:'Medium',height:66,cell:95,shadow:31},
 large:{label:'Large',height:73,cell:104,shadow:37}
} as const;
const figure=(size:keyof typeof builds,cell:number,shadow:number)=>({...builds[size],cell,shadow});
const figures:Record<string,ReturnType<typeof figure>>={
 // Give short, stocky actors a broad footprint. Wings, fins, cloaks
 // and tails are never part of the footprint or the selection ring.
 s_wayne:figure('small',84,22),kirtap_reburg:figure('small',85,23),
 wa_bidi:figure('small',85,24),steezo:figure('small',87,25),nico_lai:figure('small',83,24),
 grace_reava:figure('small',86,21),anh_kaah:figure('small',88,22),
 haara:figure('small',87,22),sai_laas:figure('small',88,23),
 fimu_yashiha:figure('small',83,25),luuh_i_zeh:figure('small',88,28),
 juul_i_yaina:figure('small',86,23),crokeh_taas:figure('small',84,26),
 dash_kins:figure('small',86,23),ler_ahh:figure('small',85,23),
 oh_tipi:figure('middle',96,30),din_ihs:figure('middle',94,32),
 spai_si:figure('middle',96,29),leaf_hidden:figure('middle',95,32),
 hesus_christo:figure('middle',98,28),jan_wicked:figure('middle',96,28),
 biggy_bob:figure('middle',93,34),donnok:figure('middle',93,33),
 djonah_thaan:figure('middle',97,29),h_le_ne:figure('middle',96,32),
 faab_i_yaina:figure('middle',97,28),der_scheer:figure('middle',98,30),
 red_baron:figure('large',104,34),treevor_mason:figure('large',106,38),
 oll_i:figure('large',103,36),pah_ulusz:figure('large',102,34),maar_ihk:figure('large',104,37),
 ha_rekt:figure('large',105,35),dr_apex:figure('large',106,39),urzh:figure('large',105,39),
 grimm_bow:figure('large',104,38),ba_djoh:figure('large',106,39),
 fluup:figure('large',103,38),joh_haynes:figure('large',105,37)
};
export const stature=(id:string)=>Object.hasOwn(figures,id)?figures[id]:builds.middle;
export const pronouns:Record<string,string>={dash_kins:'she/her',ler_ahh:'she/her',maar_ihk:'he/him',din_ihs:'he/him',der_scheer:'he/him',sai_laas:'he/him',spai_si:'he/him',fimu_yashiha:'she/her'};
export function identity(id:string){
 return [stature(id).label,pronouns[id]].filter(Boolean).join(' · ');
}
