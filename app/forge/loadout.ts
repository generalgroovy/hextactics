import {heroes,spells} from '../../lib/forge/content.ts';
import {step,type Deal,type Run,type Seat} from '../../lib/forge/run.ts';
import {learned} from '../../lib/forge/schools.ts';
import {keepsake,stockBonus,weapons,type WeaponId} from '../../lib/forge/weapons.ts';

// A learned spell survives a trade. A borrowed one is only available while
// the weapon is held. Check the current floor before looking up the loan.
export function loans(hero:string,book:string[],weapon?:WeaponId,modern=true){
 if(!weapon)return [];
 const w=weapons[weapon],bond=modern?keepsake(hero):undefined;
 const ids:string[]=book.some(k=>!spells[k].signature&&spells[k].element===w.element)?[]:[w.spell];
 if(bond&&bond.weapon===weapon&&!book.includes(bond.spell)&&!ids.includes(bond.spell))ids.push(bond.spell);
 return ids;
}

function stats(s:Seat,hero:string,floor:number){
 const item=s.hands?.[hero],kit=hero===s.hero?s.kit:s.reserves[hero];
 const open=s.sign?learned(kit,floor):floor<3?kit.slice(0,floor):kit;
 return {item,hp:item?stockBonus(s):0,
  spells:loans(hero,open,item,!!s.sign)};
}
export type Change={
 hero:string;before?:WeaponId;after?:WeaponId;
 hp:number;learn:string[];lose:string[];
};
export function compare(from:Seat,to:Seat,floor:number){
 const result:Change[]=[];
 for(const hero of [from.hero,...from.allies]){
  const a=stats(from,hero,floor),b=stats(to,hero,floor);
  if(a.item===b.item&&a.hp===b.hp)continue;
  result.push({hero,before:a.item,after:b.item,hp:b.hp-a.hp,
   learn:b.spells.filter(k=>!a.spells.includes(k)),lose:a.spells.filter(k=>!b.spells.includes(k))});
 }
 return result;
}
// The exact same command path as the real action determines who receives
// each weapon. This also accounts for a gift going straight into the pack.
export function previewEquip(run:Run,s:Seat,hero:string,weapon:WeaponId|null){
 if(s.locked||!heroes[hero])return [];
 const next=step(run,s.seat,{op:'equip',floor:run.floor,hero,weapon});
 return compare(s,next.seats[s.seat],run.floor);
}
export function previewTrade(run:Run,deal:Deal){
 const {from,to,weapon,want}=deal,floor=run.floor;
 const next=step({...run,deals:[deal]},to,{op:'accept',from,weapon,want,floor});
 return [from,to].map(i=>({seat:i,changes:compare(run.seats[i],next.seats[i],floor),
  packed:(next.seats[i].weapons??[]).find(k=>!run.seats[i].weapons?.includes(k)&&!Object.values(next.seats[i].hands??{}).includes(k))}));
}
