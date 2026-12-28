/** Plain text in and out. Used by React, focus cards and the transient DOM tooltip. */
const vocabulary={
 fire:['fire','ember','embers','burn','burned','burning','burns','scorched','scorch','lightning'],
 water:['water','river','flood','flooded','floods','flooding','wet','soak','soaks','soaked','tide'],
 frost:['ice','frost','frostbite','frozen','freeze','chill','chilled','slide','steam','mist'],
 air:['air','wind','gust','haste','current','tailwind','push','pushes','pull','pulls'],
 earth:['earth','stone','rock','wall','walls','barrier','metal','concussion','concussed','root','rooted','anchored'],
 light:['light','radiance','clarity','flux','centre','center','clash','clashes','intercept','interception','signature'],
 shade:['dark','darkness','void','shadow','blind','blinded','blindness','wither','withered','cooldown'],
 danger:['damage','critical','crit','strike','strikes','defeat','knocked out','enemy','enemies','rival','rivals'],
 life:['hp','health','heal','healing','heals','healed','restore','recovery','ally','allies','scout','scouting'],
 guard:['ward','warded','guard','guarding','guarded','shield','shields','resolve','block','blocks','blocked','reach','affinity'],
};
type Tone=keyof typeof vocabulary;
export type Piece={value:string;tone?:Tone};
const terms=new Map<string,Tone>();
for(const tone of Object.keys(vocabulary) as Tone[])for(const word of vocabulary[tone])terms.set(word,tone);
const pattern=new RegExp('\\b('+[...terms.keys()].sort((a,b)=>b.length-a.length).join('|')+')\\b','gi');
export function combatInk(text:string):Piece[]{
 const parts:Piece[]=[];
 let cursor=0;
 for(const match of text.matchAll(pattern)){
  const value=match[0],word=value.toLowerCase(),index=match.index!;
  if(word==='current'&&/^( health| hp| round| turn| party| room| target| floor| character| move| phase| position| plan| spell| state| run)/i.test(text.slice(index+value.length)))continue;
  if((word==='dark'||word==='light')&&/^ (?:blue|red|green|gold|orange|yellow|brown|teal|grey|gray)\b/i.test(text.slice(index+value.length)))continue;
  if(word==='resolve'&&value==='resolve')continue;
  if(cursor<index)parts.push({value:text.slice(cursor,index)});
  parts.push({value,tone:terms.get(word)});
  cursor=index+value.length;
 }
 if(cursor<text.length)parts.push({value:text.slice(cursor)});
 return parts;
}
