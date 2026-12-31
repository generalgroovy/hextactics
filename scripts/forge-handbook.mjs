// Run from the repository root with Node 22.13+ and --experimental-strip-types.
import {readFileSync,writeFileSync} from 'node:fs';
import {identity} from '../lib/forge/appearance.ts';
import {heroes,spells,perks,supportPerk} from '../lib/forge/content.ts';
import {elements} from '../lib/forge/model.ts';
import {heritage} from '../lib/forge/heritage.ts';
import {defaultSign,repertoire,signs,signIds} from '../lib/forge/schools.ts';
import {keepsake,weapons} from '../lib/forge/weapons.ts';
import {reaction,statusTips} from '../lib/forge/reactions.ts';
const f='docs/expedition-reference.md';
const lines=['# Expedition reference','','[Quick start](../README.md) · [Combat and architecture](rebuild-v87.md) · [Play FIRE](https://hex.iffyotp.chatgpt.site/tower?seed=FIRE)',
 '', 'This reference comes from the same definitions used by the roster, simulator and game. Run `node --experimental-strip-types scripts/forge-handbook.mjs` after changing rules or content.'];
function table(head,columns,rows){
 lines.push('','## '+head,'','| '+columns.join(' | ')+' |','|'+columns.map(()=>'---').join('|')+'|',...rows.map(a=>'| '+a.join(' | ')+' |'));
}
lines.push('','A new Expedition starts with one cast. Floor two opens a second element and any matching techniques. From floor three you have your full book and a signature. Learn a form to keep it on that champion for this climb. An interception can also give you one enemy element to Blend into a different spell for free. Unused echoes fade after the fight.');
table('Signs',['Sign','Once per fighter per fight'],signIds.map(id=>[signs[id].name,signs[id].detail]));
lines.push('','Your sign applies to your companion too. After taking a camp reward, use Change sign on the map before you ready up. A free reunion Bend preserves Comet.');
table('Champions',['Champion','Race · HP','Size · pronouns','Schools','Default sign','Passive','Starting forms','Signature','Reserve perk'],Object.values(heroes).map(h=>
 [h.name,h.race+' · '+h.hp,identity(h.id),h.elements.join(', '),signs[defaultSign(h.id)].name,h.passive,repertoire(h.id).map(k=>spells[k].name).join(', '),spells[h.signature].name,perks[supportPerk(h.id)].name]));
const cast=Object.values(heroes);
const ancestries=[...new Set(cast.map(h=>h.race))].sort();
table('Ancestry',['Race','Perk','Trigger and benefit'],ancestries.map(race=>{
 const h=cast.find(h=>h.race===race),rule=heritage(h.id);
 return [race,rule.name,rule.detail];
}));
lines.push('','Movement checks the starting tile. Casting and Guard check the landing tile. Displacement checks the struck rival.');
table('Keepsakes',['Champion','Hold','Borrow this form','Use'],cast.map(h=>{
 const b=keepsake(h.id),s=spells[b.spell];
 return [h.name,weapons[b.weapon].name,s.name,s.description];
}));
lines.push('','Any champion can use any weapon. A keepsake also lends the listed form while equipped. Learning it as a reward keeps it available after a trade. A form only appears once.');
lines.push('','A spell has one centre. Its range is measured from the projected position after moving. Aim and splash are different. Power falls off from the centre. A centre lasts three turns including impact. The first ring lasts two, the outer ring one. Mixed ingredients expire independently. Pips count down to the next change. Signature spells need three charge.');
for(const el of elements){
 table(el[0].toUpperCase()+el.slice(1)+' spells',['Name','AP','Range','Radius','Hit','Heal','Action','Signature owner'], Object.values(spells).filter(s=>s.element===el).map(s=>[
  s.name,s.ap,s.range,s.radius,s.damage||'–',s.heal||'–',s.description,Object.values(heroes).find(h=>h.signature===s.id)?.name||'–']));
}
const recipes=Array.from({length:63},(_,i)=>elements.filter((_,k)=>(i+1)&1<<k)).sort((a,b)=>a.length-b.length);
lines.push('','Extra ingredients add or change effects. Water quenches Fire. Dark turns water to ice and suppresses Light healing. The table describes the finished ground, independently of any spell hits or displacement.');
table('Fields',['Elements','Result','Effect'],recipes.map(es=>[es.join(' + '),reaction(es).name,reaction(es).detail]));
table('Weapons',['Weapon','Affinity','Lent spell','Strike reach','On a landed hit'],Object.values(weapons).map(w=>[w.name,'+1 '+w.element,spells[w.spell].name,w.reach,w.detail]));
lines.push('','Weapons grant +1 range on matching ranged spells. The basic lent spell appears only if you lack a regular spell of that element. Guard relays use the held element. With three different weapons in your inventory each armed champion starts with two extra HP.');
table('Statuses',['Name','Effect'],Object.entries(statusTips));
table('Perks and bonds',['Name','Effect'],Object.values(perks).map(p=>[p.name,p.detail]));
const body=lines.join('\n')+'\n';
if(process.argv.includes('--check')){
 if(body!==readFileSync(f,'utf8').replaceAll('\r\n','\n'))throw Error('Refresh '+f);
}else writeFileSync(f,body);
console.log(cast.length,'champions',ancestries.length,'ancestries',signIds.length,'signs',Object.keys(spells).length,'spells',recipes.length,'fields',Object.keys(perks).length,'perks');
