import {elements,type Element,type Spell} from '../../lib/forge/model.ts';
import {matchLabel} from '../../lib/forge/matches.ts';
import {fieldRules,reaction,statusTips} from '../../lib/forge/reactions.ts';
import {runes} from '../../lib/forge/forms.ts';

export const cap=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1);
export const colors={fire:'#ff9468',water:'#79d5ff',earth:'#eab16d',air:'#b5ed83',light:'#ffdf77',dark:'#dfabff'};
// Short outcome line for a pair. The longer inspector retains all timing,
 // exceptions and conditional effects from reaction().
export function fieldCue(es:Element[]){
 const f=fieldRules(es);
 return [
  f.cover&&'Block 1 spell damage',f.wet&&!f.cleanse&&'Put out Burn',
  f.heal&&'Heal '+f.heal+' HP',f.harm&&'Lose '+f.harm+' HP',
  f.cleanse&&'Clear Burn, Blind and Root',f.burn&&!f.cleanse&&'Burn '+f.burn+' turn'+(f.burn===1?'':'s'),
  f.wet&&!f.ice&&!f.steam&&(f.mud?'+2 effort to enter':'+1 effort to enter'),f.ice&&'Slide to the edge',f.vortex&&'Pull inward',
  f.haste&&'+1 move',f.lift&&'Move here to heal 1 HP',f.ward&&'Gain Ward',
  f.blind&&!f.cleanse&&'Blind 1 turn',f.prism&&'+1 spell reach',f.drain&&'Lose '+f.drain+' charge',
 ].filter(Boolean).join(' · ');
}
export const fieldDetail=(detail:string)=>detail.replace(/^(Steam|Cover) blocks /,'Block ').replace('Quench Burn.','Put out Burn.');

export const terms:Record<string,string>={
 AP:'Action points. Each fighter gets 4 at the start of every turn. Leftovers expire.',
 HP:'Health points. At zero, a fighter is out for this room.',
 Hex:'One six-sided space on the map. Every fighter occupies one, regardless of size.',
 Effort:'Steps a move uses. On flat ground 1 AP buys two steps, 2 AP buys four. Floods and slopes use extra steps.',
 Reach:'Farthest hex you can aim at from where you finish moving. Cast downhill for +1 reach, uphill for −1.',
 Radius:'How many rings around the aim are affected. Damage and healing drop by 1 per ring, to a minimum of 1.',
 Protect:'From floor 3, spend 1 AP instead of Guard to block 3 direct damage for a friend anywhere. Pierce, ground and pushes still apply.',
 Guard:'Spend 1 AP to block 2 damage and resist pushes and pulls. Adjacent allies without Guard block 1.',
 Strike:'Spend 1 AP to hit a nearby rival for 2. If they move out of reach, the hit misses.',
 Survey:'Scout a known fight to reveal terrain, any weapon and one enemy plan. If all opening plans are visible, see one on turn 2 instead.',
 Scout:'On the map, uncover a room clue. From floor 3, spend 1 AP in battle to show everyone a rival’s plan. Owl gets one free scout per fight.',
 Bend:'From floor 2, turn a damaging shot around a corner for 1 extra AP. Free on the turn friends reunite or once per fight with Comet.',
 Relay:'Bend through a guarding ally without an echo. Borrow their weapon or first element after the corner. They gain Ward.',
 Intercept:'Opposing shots that meet at the same time stop there and leave a patch of their elements.',
 Echo:'Intercept a different element to catch it. Reuniting from floor 3 also gives an echo. Hold one at a time until you spend it or leave the room.',
 Blend:'Add your echo to another element for no extra AP. This spends it. Moth keeps the echo and adds 1 charge on the first blend each fight.',
 Charge:'Guard, land an attack, help an ally or intercept a shot to gain 1 per turn. Save 3 for your signature.',
 Signature:'Your champion’s special spell. Available from floor 3. It costs 3 AP and spends 3 charge.',
 Form:'A spell in an element. Choose the element first, then the spell. Learned spells stay with that champion for this climb.',
 Field:'Ground magic affects either team. Two elements mix per hex. Each fades on its own timer.',
 Cover:'Ground that stops 1 spell damage this turn. A piercing attack ignores it.',
 Cleanse:'Remove Burn, Blind and Root.',
 Drain:'The caster recovers 1 HP for each rival hit.',
 Pierce:'Ignore Guard, Protect, Ward and cover.',
 Freeze:'Turn wet ground into ice. Slide to the end of the ice. Fire melts it.',
 Wall:'Aim at an empty hex to raise a temporary obstacle. It blocks movement and sight.',
 Push:'Move a rival away from impact. A wall or tree collision costs them 2 HP. Guard stops the push.',
 Pull:'Drag a rival toward impact. A direct hit pulls toward the caster or the last corner. Guard stops the pull.',
 Mark:'A harmful effect such as Burn, Blind or Root.',
 Dusk:'From turn 9, healing is halved. Everyone loses 1 HP at the end of turn 9, 2 on turn 10 and so on.',
 Sign:'One bonus for each of your champions in every fight. You can change it after a camp.',
 Perk:'A bonus for your active champion. Swap leaders and the perk follows the new leader.',
 Companion:'Your second champion fights with you in solo rooms. With friends, they lend a perk instead.',
 Affinity:'A weapon gives spells of its element 1 extra hex of reach.',
 Keepsake:'A champion’s favourite weapon lends them a special spell while equipped.',
 Rune:'A marked hex. Finish the turn on it to trigger its effect.',
 Crossings:'Cover the marked paths over two floors. Camps count. With 6+ players, cover all available paths on floor 8, then reunite.',
 Seed:'A map code. Use the same code to play the same tower again.',
 ...Object.fromEntries(Object.entries(statusTips).map(([k,v])=>[cap(k),v])),
 Burn:'Lose 1 HP each turn. Wet or Cleanse ends it.',
 Haste:'Take one extra step when moving. Uphill or flooded ground still slows you.',
 Ward:'Block 1 damage each turn while active. Guard blocks 2 more.',
 Wet:'Puts out Burn. Some champions gain extra movement or spell reach while Wet.',
 ...Object.fromEntries(Object.values(runes).map(r=>[r.name,r.detail])),
 ...Object.fromEntries(elements.map(e=>[cap(e),fieldDetail(reaction([e]).detail)])),
};
const aliases:Record<string,string>={
 'action points':'AP',burning:'Burn',wets:'Wet',rooted:'Root',shielded:'Ward',guarding:'Guard',guards:'Guard',
 'bent shots':'Bend',affinities:'Affinity',pierces:'Pierce',piercing:'Pierce',cleanses:'Cleanse',marks:'Mark',forms:'Form',
 pushes:'Push',pulls:'Pull',hexes:'Hex',runes:'Rune',intercepting:'Intercept',perks:'Perk',fields:'Field',
 wind:'Air',flood:'Water',flooded:'Water',
};
const lookup=new Map([...Object.keys(terms).map(k=>[k.toLowerCase(),k] as const),...Object.entries(aliases)]);
const expression=new RegExp('\\b('+[...lookup.keys()].sort((a,b)=>b.length-a.length).join('|')+')\\b','gi');
export const wordTip=(word:string)=>terms[lookup.get(word.toLowerCase())??''] as string|undefined;
const palette:Record<string,string>={
 Wet:'water',Burn:'fire',Haste:'air',Ward:'water',Root:'earth',Blind:'dark',Charge:'light',
 HP:'water',AP:'light',Guard:'water',Protect:'water',Bend:'light',Echo:'dark',Blend:'dark',Cleanse:'light',
};
export function annotate(text:string){
 const seen=new Set<string>();
 return text.split(expression).map((value,index)=>{
  const name=index%2?lookup.get(value.toLowerCase()):undefined;
  if(!name||seen.has(name))return {value};
  seen.add(name);
  return {value,name,detail:terms[name],color:colors[(palette[name]??name.toLowerCase()) as Element]};
 });
}

export function description(s:Spell){
 return [s.damage?s.damage+' damage':'',s.heal?'+'+s.heal+' HP':'',s.push?(s.push>0?'Push ':'Pull ')+Math.abs(s.push):'',s.effect?.split(' ').map(cap).join(' · ')].filter(Boolean).join(' · ');
}
export function spellTip(s:Spell){
 // Signature descriptions already contain the same tags as the stat line.
 const tags=s.effect?.split(' ').map(k=>wordTip(k)).filter(Boolean);
 const extra=matchLabel(s);
 return [s.name+' · '+cap(s.element)+' · '+s.ap+' AP',description(s),!s.signature&&s.description,
  'Reach '+s.range+' · '+(s.radius?'Radius '+s.radius+' · weaker at the edge':'One hex'),
  ...(tags??[]),extra&&('Floor 2 · Aim at '+extra.field+' for '+extra.name+'. '+extra.detail)].filter(Boolean).join('\n');
}
