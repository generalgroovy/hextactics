import {validateTowerRun,type TowerRun,type TowerActor} from './tower-v23.ts';
import {towerCharm} from './tower-supplies-v45.ts';
import {getSpell} from './spells-v20.ts';

export type TradeSlot='charm'|'scroll';
export type TowerOffer={
  id:string; window:string; from:number; to:number; fromId:string; toId:string;
  slot:TradeSlot; give:string; take:string|null;
};
export type TowerExchange={peers:number[];offers:TowerOffer[]};
export function supply(actor:TowerActor|undefined,slot:TradeSlot){
  return (slot==='charm'?actor?.charmId:actor?.scrollSpellId)??null;
}
export function supplyName(id:string|null,slot:TradeSlot){
  return id===null?'Gift':slot==='charm'?towerCharm(id).name:getSpell(id).name+' scroll';
}
export function supplyHint(id:string,slot:TradeSlot){
  return slot==='charm'?towerCharm(id).description:getSpell(id).description.replace(/\.\./g,'.')+' · Free once';
}

export function matchesTrade(a:TowerRun,b:TowerRun,offer:TowerOffer){
  const source=a.party.find(actor=>actor.id===offer.fromId);
  const target=b.party.find(actor=>actor.id===offer.toId);
  return !!source && !!target && a.suppliesModel==='v45' && b.suppliesModel==='v45'
    && !!offer.give && offer.give!==offer.take
    && supply(source,offer.slot)===offer.give && supply(target,offer.slot)===offer.take;
}

// One slot on each side. An empty destination is a gift. Read both items
// again at acceptance, before either party can see the new equipment.
export function tradeSupplies(a:TowerRun,b:TowerRun,offer:TowerOffer):[TowerRun,TowerRun]{
  if(!matchesTrade(a,b,offer))throw new Error('These items have changed.');
  const field=offer.slot==='charm'?'charmId':'scrollSpellId';
  function equip(run:TowerRun,id:string,value:string|null){
    const party=run.party.map(actor=>{
      if(actor.id!==id)return actor;
      const updated={...actor};
      delete updated[field];
      return value?{...updated,[field]:value}:updated;
    });
    return validateTowerRun({...run,party});
  }
  return [equip(a,offer.fromId,offer.take),equip(b,offer.toId,offer.give)];
}
