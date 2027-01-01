// Generate a navigable rules reference from the same data used by the game.
// Run with Node 22.13+ and --experimental-strip-types. Pass --check in CI.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {points} from '../lib/forge/points.ts';
import {identity} from '../lib/forge/appearance.ts';
import {heroes,spells,perks,bonds,imprints,supportPerk} from '../lib/forge/content.ts';
import {elements} from '../lib/forge/model.ts';
import {heritage} from '../lib/forge/heritage.ts';
import {baseCast,defaultSign,learned,repertoire,signs,signIds} from '../lib/forge/schools.ts';
import {matches} from '../lib/forge/matches.ts';
import {bySchool,keepsake,weapons} from '../lib/forge/weapons.ts';
import {reaction,statusTips} from '../lib/forge/reactions.ts';
import {forms,runes} from '../lib/forge/forms.ts';
import {crossfireTip} from '../lib/forge/encounters.ts';
import {cap,fieldDetail,terms} from '../app/forge/terms.ts';

const file=new URL('../docs/expedition-reference.md',import.meta.url);
const sorted=items=>items.slice().sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
const cast=sorted(Object.values(heroes));
const races=[...new Set(cast.map(h=>h.race))].sort();
const owner=new Map(cast.map(h=>[h.signature,h]));
const book=Object.values(spells);
const recipes=Array.from({length:2**elements.length-1},(_,i)=>elements.filter((_,k)=>(i+1)&1<<k))
 .filter(es=>es.length<=2).sort((a,b)=>a.length-b.length);
const lines=['# Expedition reference'];
const anchors=new Set();
function anchor(id){
 assert(!anchors.has(id),'Duplicate anchor '+id);
 anchors.add(id);
 return '<a name="'+id+'"></a>';
}
function link(label,id){
 assert(label&&id,'Missing link definition');
 return '['+label+'](#'+id+')';
}
const champion=id=>link(heroes[id].name,'hero-'+id);
const spell=id=>link(spells[id].name,'spell-'+id);
const perk=id=>link(perks[id].name,'perk-'+id);
const weapon=id=>link(weapons[id].name,'weapon-'+id);
const school=el=>link(cap(el),el+'-spells');
function note(...text){lines.push('',...text)}
function chapter(title,detail){
 const id=title.toLowerCase().replaceAll(' ','-');
 assert(!anchors.has(id));
 anchors.add(id);
 note('## '+title);
 if(detail)note(detail);
}
function table(columns,rows){
 const render=row=>'| '+row.map(value=>String(value).replaceAll('|','\\|')).join(' | ')+' |';
 assert(rows.length>0,columns[0]);
 for(const row of rows){
  assert(row.length===columns.length&&row.every(item=>item!==undefined&&item!==null),JSON.stringify(row));
 }
 note(render(columns),render(columns.map(()=>'---')),...rows.map(render));
}

note('[First climb](../README.md#first-climb) · [Play FIRE](https://hex.iffyotp.chatgpt.site/tower?seed=FIRE) · [Co-op](../README.md#with-friends) · [How turns work](../README.md#combat)');
note('Select a champion’s name to see when their spells open. Select a spell for its numbers, a race for its shared trait or a sign for its trigger. The search box in **Field guide** uses the same names.');
table(['Look up','Where to start'],[
 ['Build a champion',link(cast.length+' champions','champions')+' · '+link(races.length+' races','ancestry')+' · '+link('Starting spells','spellbooks')+' · '+link(signIds.length+' signs','signs')],
 ['Plan an attack',link('Rivals','rivals')+' · '+elements.map(school).join(' · ')],
 ['Read a tile',link(recipes.length+' fields','fields')+' · '+link('Statuses','statuses')+' · '+link('Spell effects','spell-effects')+' · '+link('Battlefields','battlefields')+' · '+link('Runes','runes')],
 ['Choose a reward',link('Weapons','weapons')+' · '+link('Keepsakes','keepsakes')+' · '+link('Perks and bonds','perks-and-bonds')],
]);

chapter('Champions','HP is starting health before perks and equipment. All sizes occupy one hex and refresh 4 AP each turn. The first element is the one an unarmed Guard lends to a teammate’s shot. Each player champion has both a personal trait and a race trait.');
table(['Champion','Race','Size','HP','Elements','Suggested sign','Personal trait'],cast.map(h=>{
 const sign=defaultSign(h.id);
 return [anchor('hero-'+h.id)+link(h.name,'book-'+h.id)+'<br>'+h.role,link(h.race,'race-'+h.race),identity(h.id),points(h.hp),
  h.elements.map(school).join(', '),link(signs[sign].name,'sign-'+sign),h.passive];
}));

chapter('Ancestry','Movement checks the starting hex. Casting and Guard check the landing after movement. A shove checks the rival’s position before displacement.');
table(['Race','Trait','When it helps'],races.map(race=>{
 const h=cast.find(h=>h.race===race),rule=heritage(h.id);
 return [anchor('race-'+race)+race,rule.name,rule.detail];
}));

chapter('Spellbooks','Each column shows what opens on that floor. Earlier spells stay available. The final column is the perk the champion lends your leader when this champion stays in reserve in a shared room.');
table(['Champion','Floor 1','Added on 2','Added on 3','Signature from 3','Reserve perk'],cast.map(h=>{
 const kit=repertoire(h.id);
 const opens=floor=>learned(kit,floor).filter(id=>floor===1||!learned(kit,floor-1).includes(id)).map(spell).join(', ')||'—';
 return [anchor('book-'+h.id)+champion(h.id),opens(1),opens(2),opens(3),spell(h.signature),perk(supportPerk(h.id))];
}));
note('Choose a champion’s name on the map for their current spellbook and '+link('keepsake','keepsakes')+'. A spell learned as a prize stays with that champion throughout the climb. A borrowed spell depends on the equipped weapon.');

chapter('Signs','Each deployed champion can trigger your chosen sign once per fight. Your recruit uses the same sign. You can change it on the map after resting at camp. The suggested pairings below are starting ideas.');
table(['Sign','Trigger and benefit','Suggested for'],signIds.map(id=>[
 anchor('sign-'+id)+signs[id].name,signs[id].detail,cast.filter(h=>defaultSign(h.id)===id).map(h=>champion(h.id)).join(', ')||'—',
]));

chapter('Spell effects','Reach is the base distance from your landing to the centre. Radius counts rings around it. Radius 0 affects one hex, 1 reaches up to 7 hexes and 2 reaches up to 19. Damage to rivals and healing for allies drop by 10 per ring, to a minimum of 10 for a positive base value. The numbers below exclude equipment, traits, protection and ground effects.');
table(['Effect','Rule'],['Damage roll','Crit','Push','Pull','Cleanse','Drain','Pierce','Freeze','Wall','Signature','Charge','Guard','Protect','Scout','Intercept','Echo','Blend','Bend','Relay'].map(k=>[k,terms[k]]));
note('The tables contain '+(book.length-owner.size)+' common spells and '+owner.size+' signatures. A dash means no direct damage or healing. Each spell also leaves its element on the affected ground. A signature belongs to the champion named in the final column.');
chapter('Match the ground','From floor 2, aim your basic spell at a star. The target must already hold its single element. A pair takes precedence. A stopped projectile never triggers the extra effect.');
table(['Spell','Aim at','Technique','Result'],elements.map(e=>{
 const m=matches[e];
 return [spell(baseCast[e]),m.field,m.name,m.detail];
}));
for(const el of elements){
 chapter(cap(el)+' spells');
 table(['Spell','AP','Reach','Radius','Damage','Healing','Other effects','Owner'],book.filter(s=>s.element===el).map(s=>{
  const h=owner.get(s.id);
  assert(Boolean(s.signature)===Boolean(h),s.id);
  const force=s.push?(s.push>0?'Push ':'Pull ')+Math.abs(s.push):'';
  const effects=[force,...(s.effect||'').split(' ').filter(Boolean).map(cap)].filter(Boolean);
  return [anchor('spell-'+s.id)+s.name,s.ap,s.range,s.radius,points(s.damage)||'—',points(s.heal??0)||'—',effects.join(', ')||s.description||'—',h?champion(h.id):'—'];
 }));
}

chapter('Statuses','A status travels with its fighter. A field stays on the hex. Cleanse removes Burn, Blind and Root. Wet puts out Burn.');
table(['Status','While active'],Object.keys(statusTips).map(k=>[cap(k),terms[cap(k)]]));
note('**Dusk** · '+terms.Dusk);

chapter('Fields','Both teams use the same ground effects. Spell cover applies during impact. Movement costs matter when entering. Most other effects apply where a fighter finishes after pushes and pulls. Each ingredient keeps its own duration, so a mixture can change before it disappears.');
note('A new centre lasts three turns including impact. The first ring lasts two turns and the second ring lasts one. Another hit with the same element keeps the longer duration. The dots count down to the next change. Water and ice supply Water, and natural crystals supply Light.');
note('**Two elements per hex.** The natural surface takes the first place. Fresh casts outrank lingering fields. Centres beat edges. Equal fresh hits follow the order Fire, Water, Earth, Air, Light, Dark. The two spells take priority when projectiles collide.');
for(let n=1;n<=2;n++){
 const rows=recipes.filter(es=>es.length===n).map(es=>{
  const field=reaction(es);
  return [es.map(cap).join(' + '),field.name,fieldDetail(field.detail)];
 });
 table([n===1?'Element':'Ingredients','Field','Effect'],rows);
}
chapter('Battlefields','Scout for the room shape in solo. In new co-op parties, Scout reveals rivals and Survey shows the layout. Floors 3–8 use six different layouts, mixed by seed. The last floor always uses Sky throne.');
table(['Layout','Key rune','What to look for'],Object.entries(forms).map(([id,f])=>[f.name,runes[f.rune].name,id==='crown'?crossfireTip:f.tip]));
chapter('Runes','A rune is a permanent mark on a hex. A spell can change the ground beneath it. A Spring rune and the Water + Light field named Spring can both heal a fighter on the same tile.');
table(['Mark','Effect'],Object.values(runes).map(r=>[r.name,r.detail]));

chapter('Rivals','A rival champion uses a different book from your starting champion. The map can reveal who is behind a door. In battle, scouting reveals what they are about to do. The first two floors show every enemy order for free.');
table(['Floor','Ordinary room','Elite side room'],[
 ['1–2','One elemental. On floor 1 it has a single spell.','—'],
 ['3–4','One champion with 20 fewer HP and one elemental.','The champion carries a weapon. The elemental has 60 HP.'],
 ['5–6','One champion and one 60 HP elemental.','Two armed champions and an elemental. The leader has Ward, 1 charge and a signature.'],
 ['7–8','Two champions. On floor 7 the second one has 20 fewer HP.','Two armed champions and an elemental. Both have signatures.'],
 ['9','Two champions start with 2 charge. The second is armed. Two sentries use '+spell('flare')+'.','—'],
]);
note('Elementals can change a technique to suit the room. Expect pushes or pulls near ice and vents, and spells that block, pin or blind at gates and bridges.');
note('<details>','<summary>Rival spellbooks and weapons by champion</summary>');
note('The first two columns of spells show the base attacks before equipment. All rival champions have their signature from floor 7. A weapon lends the basic spell of its element if the rival lacks one in that school. Only player champions get keepsake spells.');
table(['Rival','From floor 3','Added on 5','Signature','When armed'],cast.map(h=>[
 champion(h.id),h.kit.slice(0,2).map(spell).join(', '),h.kit.slice(2).map(spell).join(', '),spell(h.signature),weapon(bySchool(h.elements[0])),
]));
note('</details>');

chapter('Weapons','A Strike costs 1 AP and deals 20 base damage. Weapon effects need a hit that gets through protection. Holding a weapon gives matching spells +1 reach. It supplies the spell below only if the champion currently lacks an ordinary spell of that element.');
table(['Weapon','Element','Strike reach','Loan','On a landed hit'],Object.entries(weapons).map(([id,w])=>[
 anchor('weapon-'+id)+w.name,school(w.element),w.reach,spell(w.spell),w.detail,
]));
note('Guard lends the held weapon’s element. With three or more different weapons in your inventory each armed champion starts the next fight with 20 extra HP. After clearing your own path on floor 7, that rises to 40 on floors 8 and 9.');
chapter('Keepsakes','Each favourite weapon also lends a particular spell while equipped. If the champion already learned it, the book keeps one copy through trades.');
table(['Champion','Weapon','Borrowed spell','Use'],cast.map(h=>{
 const b=keepsake(h.id);
 return [champion(h.id),weapon(b.weapon),spell(b.spell),spells[b.spell].description];
}));

chapter('Perks and bonds','Each partner lends the other a perk from their first element. With friends, your reserve still lends a perk. On a path alone, both your champions also use the perks you earned. Duplicate bonuses apply once.');
table(['Perk','Type','Effect'],Object.entries(perks).map(([id,p])=>{
 const source=elements.find(el=>bonds[el]===id);
 return [anchor('perk-'+id)+p.name,source?cap(source)+' reserve or reward':imprints.includes(id)?'Imprint':'Reward',p.detail];
}));
note('An imprint adds an element when a spell arrives. Interception stops the spell before the imprint joins it. If trades give a champion multiple imprints, the first usable one applies.');
note('[Back to the player guide](../README.md) · [Read the simulation](../lib/forge/engine.ts) · [Regenerate these tables](../scripts/forge-handbook.mjs)');

const body=lines.join('\n')+'\n';
for(const [,id] of body.matchAll(/\]\(#([^)]+)\)/g))assert(anchors.has(id),'Missing target #'+id);
assert(!body.includes('undefined'),'Incomplete catalogue row');
const guide=readFileSync(new URL('../README.md',import.meta.url),'utf8');
for(const [,id] of guide.matchAll(/\]\(docs\/expedition-reference\.md#([^)]+)\)/g))assert(anchors.has(id),'Unknown reference in README #'+id);
if(process.argv.includes('--check')){
 if(body!==readFileSync(file,'utf8').replaceAll('\r\n','\n'))throw Error('Refresh docs/expedition-reference.md with node --experimental-strip-types scripts/forge-handbook.mjs');
}else writeFileSync(file,body);
console.log(cast.length,'champions',races.length,'ancestries',signIds.length,'signs',book.length,'spells',recipes.length,'fields',Object.keys(perks).length,'perks',anchors.size,'links and headings');
