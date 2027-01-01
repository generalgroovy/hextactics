import {points} from '../../lib/forge/points.ts';
import {elements,rallyHp,type Element,type Spell} from '../../lib/forge/model.ts';
import {matchLabel,matches} from '../../lib/forge/matches.ts';
import {fieldRules,reaction,statusTips} from '../../lib/forge/reactions.ts';
import {runes} from '../../lib/forge/forms.ts';

export const cap=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1);
export const colors={fire:'#ff9468',water:'#79d5ff',earth:'#eab16d',air:'#b5ed83',light:'#ffdf77',dark:'#dfabff'};
// Short outcome line for a pair. The longer inspector retains all timing,
 // exceptions and conditional effects from reaction().
export function fieldCue(es:Element[],routeShown=false){
 const f=fieldRules(es);
 return [
  f.cover&&'Block 10 spell damage',f.wet&&!f.cleanse&&'Put out Burn',
  f.heal&&'Heal '+points(f.heal)+' HP',f.harm&&'Lose '+points(f.harm)+' HP',
  f.cleanse&&'Clear Burn, Blind and Root',f.burn&&!f.cleanse&&'Burn '+f.burn+' turn'+(f.burn===1?'':'s'),
  !routeShown&&f.wet&&!f.ice&&!f.steam&&(f.mud?'3 steps to enter':'2 steps to enter'),f.ice&&'Slide to the edge',f.vortex&&'Pull inward',
  f.haste&&'+1 step',f.lift&&'Move here to heal 10 HP',f.ward&&'Gain Ward',
  f.blind&&!f.cleanse&&'Blind 1 turn',f.prism&&'+1 spell reach',f.drain&&'Lose '+f.drain+' charge',
 ].filter(Boolean).join(' · ');
}
export const fieldDetail=(detail:string)=>detail.replace(/^(Steam|Cover) blocks /,'Block ').replace('Quench Burn.','Put out Burn.');

export const terms:Record<string,string>={
 AP:'Action points. Each fighter gets 4 at the start of every turn. Leftovers expire.',
 HP:'Health points. At zero, a fighter is out for this room.',
 Hex:'One six-sided space on the map. Every fighter occupies one, regardless of size.',
 Steps:'How far you can move. Normally 1 AP buys up to 2 steps, 2 AP up to 4. Flood takes 2 steps, Mud takes 3. Uphill adds 1.',
 Ice:'Slide to the far edge in one step. A fighter or cliff can stop you early. Fire melts ice.',
 Height:'Uphill adds 1 step. Cast downhill for +1 reach, uphill for −1. Trees, walls and tall ridges block sight.',
 Splash:'Hexes around the aim. Each ring away from the centre loses 10 damage or healing and 1 turn of ground magic.',
 'Auto Guard':'Ending the turn without attacking spends 1 remaining AP on Guard if possible. Choosing an attack can use that point.',
 'Direct damage':'A hit from a spell or Strike. Guard helps against these hits. Ground damage, collisions and Burn get through.',
 'Gold ring':'Aim at one. Its partner spreads your spell element and the room element. Guard the far ring for a friend to gain 1 charge each.',
 'Twin marks':'From floor 4, land a spell here to spread a pair up to 3 hexes forward. Follow the preview to see which way.',
 'Focus fire':'Only the two strongest direct hits count. A third gives the target Ward and charge. Switch targets or Guard.',
 'High ground':'A raised hex. Standing above your target increases spell reach by 1.',
 Counterplay:'Turn a threat into an advantage. For example, cast Water on Fire for Steam. It stops ground damage and blocks 10 spell damage.',
 'Summit support':'Fight on your own path on floor 7. On floors 8 and 9, carrying 3 different weapons gives each armed champion another 20 HP. This replaces the reunion HP bonus.',
 'Clean sweep':'Win three fights on the same floor without a knockout. Camps do not count.',
 'Free climb':'Take any path. With 3 or more players, injuries can carry between rooms. Rest a fighter or visit camp to recover.',
 'Max HP':'The most health a fighter can have. Healing cannot go above it.',
 KO:'Knocked out. This fighter cannot act again until the next fight.',
 Imprint:'A perk that adds an element when a spell lands. Each hex can hold up to two elements.',
 Wounds:'Lost HP carried into the next fight. Swap leaders in a group or visit camp to heal.',
 'Team play':'Protect a friend from damage, bend a two-element hit through a guarding ally, or land a Strike and a spell on the same rival together. Both fighters avoid the 20 max HP travel cost. Once per fighter per room.',
 Pincer:'A Strike and a spell from different allies both damage the same rival in one turn.',
 Reinforce:'Join the suggested path. Only your pick changes. Everyone can adjust until ready.',
 'Line of sight':'The route a shot needs to reach its target. Ridges, trees and walls block it. Bend can go around a corner.',
 Reach:'Farthest hex you can aim at from where you finish moving. Cast downhill for +1 reach, uphill for −1.',
 Radius:'How many rings around the aim are affected. Damage and healing drop by 10 per ring, to a minimum base of 10.',
 Protect:'From floor 3, spend 1 AP instead of Guard to block 30 direct damage for a friend anywhere. Pierce, ground and pushes still apply.',
 Guard:'Spend 1 AP to block 20 damage and resist pushes and pulls. Adjacent allies without Guard block 10.',
 Strike:'Spend 1 AP for a close attack. Unarmed, hit an adjacent rival for 20 base damage. A weapon can change the reach and hit. Moving out of reach dodges it.',
 Survey:'Scout a known fight to reveal terrain, any weapon and one enemy plan. If all opening plans are visible, see one on turn 2 instead.',
 Scout:'On the map, uncover a clue for everyone. One look per champion per floor. From floor 3, spend 1 AP in battle to show everyone a rival’s plan. Owl gets one free scout per fight.',
 Bend:'From floor 2, turn a damaging shot around a corner for 1 extra AP. Free on the turn friends reunite or once per fight with Comet.',
 Relay:'Bend through a guarding ally without an echo. Borrow their weapon or first element after the corner. They gain Ward.',
 Intercept:'Opposing shots that meet at the same time stop there and leave a patch of their elements.',
 Echo:'Intercept a different element to catch it. Reuniting from floor 3 also gives an echo. Hold one at a time until you spend it or leave the room.',
 Blend:'Add your echo to another element for no extra AP. This spends it. Moth keeps the echo and adds 1 charge on the first blend each fight.',
 Crit:'A critical hit deals 25% more after protection. Each fighter has a 5% chance per turn. Fully blocked hits stay blocked.',
 'Damage roll':'After protection, a direct hit may vary by 1 point. One roll per fighter each turn. The preview uses that roll, even if you change targets. Healing and ground effects stay fixed.',
 Charge:'Guard, land an attack, help an ally or intercept a shot to gain 1 per turn. Save 3 for your signature.',
 Signature:'Your champion’s special spell. Available from floor 3. It costs 3 AP and spends 3 charge.',
 Form:'A spell in an element. Choose the element first, then the spell. Learned spells stay with that champion for this climb.',
 Field:'Ground magic affects either team. Two elements mix per hex. Each fades on its own timer.',
 Cover:'Ground that stops 10 spell damage this turn. A piercing attack ignores it.',
 Cleanse:'Remove Burn, Blind and Root.',
 Drain:'A Drain spell heals the caster 10 HP per rival hit. Dark ground removes signature charge.',
 Pierce:'Ignore Guard, Protect, Ward and cover.',
 Freeze:'Turn wet ground into ice. Slide to the end of the ice. Fire melts it.',
 Wall:'Aim at an empty hex to raise a temporary obstacle. It blocks movement and sight.',
 Push:'Move a rival away from impact. A wall or tree collision costs them 20 HP. Guard stops the push.',
 Pull:'Drag a rival toward impact. A direct hit pulls toward the caster or the last corner. Guard stops the pull.',
 Mark:'A harmful effect such as Burn, Blind or Root.',
 Dusk:'From turn 9, healing is halved. Everyone loses 10 HP at the end of turn 9, 20 on turn 10 and so on.',
 Sign:'One bonus for each of your champions in every fight. You can change it after a camp.',
 Perk:'A bonus for your active champion. Swap leaders and the perk follows the new leader.',
 Companion:'Your second champion fights with you in solo rooms. With friends, they lend a perk instead.',
 Affinity:'A weapon gives spells of its element 1 extra hex of reach.',
 Keepsake:'A champion’s favourite weapon lends them a special spell while equipped.',
 Rune:'A marked hex. Finish the turn on it to trigger its effect.',
 Rally:'The first ally who would fall ends the turn with up to '+points(rallyHp)+' HP. Once per fight, shared by the team.',
 Crossings:'Cover the marked paths over two floors. Camps count. With 6+ players, cover all available paths on floor 8, then reunite.',
 Seed:'A map code. Use the same code to play the same tower again.',
 ...Object.fromEntries(Object.entries(statusTips).map(([k,v])=>[cap(k),v])),
 Burn:'Lose 10 HP each turn. Wet or Cleanse ends it.',
 Haste:'Take one extra step when moving. Uphill or flooded ground still slows you.',
 Ward:'Block 10 damage each turn while active. Guard blocks 20 more.',
 Wet:'Puts out Burn. Some champions gain extra movement or spell reach while Wet.',
 ...Object.fromEntries(Object.values(runes).map(r=>[r.name,r.detail])),
 ...Object.fromEntries(elements.map(e=>[cap(e),fieldDetail(reaction([e]).detail)])),
 ...Object.fromEntries(elements.map(e=>[matches[e].name,matches[e].detail])),
 ...Object.fromEntries(elements.flatMap((e,i)=>elements.slice(i+1).map(z=>{
  const mix=reaction([e,z]);
  return [mix.name,cap(e)+' + '+cap(z)+' · '+fieldDetail(mix.detail)];
 }))),
};
const aliases:Record<string,string>={
 'action points':'AP',burning:'Burn',wets:'Wet',rooted:'Root',shielded:'Ward',guarding:'Guard',guards:'Guard',
 'bent shots':'Bend',affinities:'Affinity',pierces:'Pierce',piercing:'Pierce',cleanses:'Cleanse',marks:'Mark',forms:'Form',
 pushes:'Push',pulls:'Pull',hexes:'Hex',runes:'Rune',intercepting:'Intercept',perks:'Perk',fields:'Field',
 critical:'Crit','critical hit':'Crit','critical hits':'Crit',roll:'Damage roll',rolls:'Damage roll',crits:'Crit',wind:'Air',imprints:'Imprint',flood:'Water',flooded:'Water',stone:'Earth',effort:'Steps',step:'Steps',knockout:'KO',
 'gold rings':'Gold ring','max health':'Max HP',wound:'Wounds','health points':'HP','action point':'AP',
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
  if(!name||seen.has(name)||name==='Current'&&value==='current')return {value};
  seen.add(name);
  return {value,name,detail:terms[name],color:colors[(palette[name]??name.toLowerCase()) as Element]};
 });
}

// Include useful everyday search words without decorating every verb on screen.
export const guideTerms:Record<string,string>={
 Move:'Pick a teal hex. One dot costs 1 AP, two dots cost 2 AP. If two fighters pick the same landing, both stay put.',
 Turn:'Plan together. Everyone moves, then spells fly together, then the ground affects both teams.',
 Aim:'The centre of your spell. Aim where a rival will finish moving. The striped hexes show the splash.',
 Estimate:'Striped health shows the current plan. Hidden rivals may act and friends may still change their plans.',
 'Guard link':'Guard the far gold ring when a friend casts directly on its partner. Both gain 1 charge.',
 'Trail':'From floor 4, aim at a different element to spread a pair forward. Hit either element in a pair to spread it again.',
 Star:'A star marks a stronger version of your basic spell. From floor 2, aim at a matching single element.',
 'Spring rune':runes.spring.detail,
 'Crystal ground':'Counts as Light for spells. Earth makes Crystal cover. Water makes a healing Spring.',
 'Clean climb':'Reach the summit without a champion or companion being knocked out.',
 'Camp':'Collect a reward without a fight, heal wounds and change your sign on the next map.',
 'Summit':'Floor 9. Wet a vent or push a sentry away from its post to silence it.',
 'Regroup':'Meet after separate paths for a free Bend on turn one. From floor 3 also borrow an echo.',
 'Elite':'A tougher room. Scout to see who is inside. A teammate can join your path before the group enters.',
 'Fatigue':'With 6–8 players, fights on floors 3–8 cost 20 max HP unless you earn a team play. Free climb also charges for extra attacks. Rest or camp to clear fatigue. Max HP stays at least 40.',
 'Wounded':'Once per fight, a hit that leaves a friend at half HP or less reveals the attacker’s next order.',
};
export function searchGuide<T extends [string,string,...unknown[]]>(entries:T[],input:string){
 const query=input.trim().toLowerCase(),alias=lookup.get(query)?.toLowerCase();
 const contains=(s:string)=>query.length<=2?s.split(/[^a-z0-9]+/).includes(query):s.includes(query);
 const rank=([title]:T)=>{
  const name=title.toLowerCase();
  return name===query||name===alias?0:name.startsWith(query)?1:name.includes(query)?2:3;
 };
 return entries.filter(row=>rank(row)===0||contains(row[0].toLowerCase())||contains(row[1].toLowerCase()))
  .sort((a,b)=>rank(a)-rank(b));
}

export function description(s:Spell){
 return [s.damage?points(s.damage)+' damage':'',s.heal?'+'+points(s.heal)+' HP':'',s.push?(s.push>0?'Push ':'Pull ')+Math.abs(s.push):'',s.effect?.split(' ').map(cap).join(' · ')].filter(Boolean).join(' · ');
}
export function spellTip(s:Spell){
 // Signature descriptions already contain the same tags as the stat line.
 const tags=s.effect?.split(' ').map(k=>wordTip(k)).filter(Boolean);
 const extra=matchLabel(s);
 return [s.name+' · '+cap(s.element)+' · '+s.ap+' AP',description(s),!s.signature&&s.description,
  'Reach '+s.range+' · '+(s.radius?'Radius '+s.radius+' · weaker at the edge':'One hex'),
  ...(tags??[]),s.damage>0&&'Base damage · ±1 after protection · 5% chance of a critical hit (+25%).',extra&&('Floor 2 · Aim at '+extra.field+' for '+extra.name+'. '+extra.detail)].filter(Boolean).join('\n');
}
