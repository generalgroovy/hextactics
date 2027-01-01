// Visual measurements only. The board and collision tests use one hex for
// every fighter. A shared ground pivot keeps the toes level at every size.
const small=new Set(['dash_kins','ler_ahh','kirtap_reburg','s_wayne','grace_reava','wa_bidi','steezo','nico_lai','haara','luuh_i_zeh','juul_i_yaina','fimu_yashiha','sai_laas','anh_kaah','crokeh_taas']);
const large=new Set(['maar_ihk','red_baron','treevor_mason','oll_i','fluup','ha_rekt','dr_apex','grimm_bow','ba_djoh','urzh','joh_haynes','pah_ulusz']);
const builds={
 small:{label:'Small',height:59,cell:86,shadow:25},
 middle:{label:'Medium',height:66,cell:95,shadow:31},
 large:{label:'Large',height:73,cell:102,shadow:37}
} as const;
export const stature=(id:string)=>builds[small.has(id)?'small':large.has(id)?'large':'middle'];
export const pronouns:Record<string,string>={dash_kins:'she/her',ler_ahh:'she/her',maar_ihk:'he/him',din_ihs:'he/him',der_scheer:'he/him',sai_laas:'he/him',spai_si:'he/him',fimu_yashiha:'she/her'};
export function identity(id:string){
 return [stature(id).label,pronouns[id]].filter(Boolean).join(' · ');
}
