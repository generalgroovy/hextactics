// The outer rows of each 24px plate are clear. Keep the star cores
// separate so a selected sign can glint without moving the silhouette.
function plate(shades:string[],rows:string[]){
  const ink=[...shades,'#ffca65','#fffef2'];
  const paths=ink.map(()=>'');
  rows.forEach((row,y)=>{
    for(const run of row.matchAll(/([a-eg*])\1*/g)){
      const color='abcdeg*'.indexOf(run[1]),width=run[0].length;
      paths[color]+='M'+run.index+' '+(y+1)+'h'+width+'v1h-'+width+'Z';
    }
  });
  return paths.map((d,i)=>d?<path key={i} d={d} fill={ink[i]} className={i===6?'x-sign-spark':undefined}/>:null);
}

const signs={
  comet:plate(['#512c28','#9d4220','#e87925','#ffc653','#ffef95'],[
    '...................c....',
    '..................cd....',
    '.................cdc....',
    '...............cddc..c..',
    '.....c........ceddc.cd..',
    '....d*d......ceddc.cdc..',
    '.....c.....bcdddc.cdc...',
    '..........bcededccdc....',
    '.........bcededcddc.....',
    '.......bbcededcedc......',
    '......bccdedcceddc......',
    '.....bccdedcdeedc...c...',
    '....bcdddeddeedca..d*d..',
    '...bcdddeeededc.....c...',
    '...bcccee*eeec..........',
    '..bcdeee***eeedc........',
    '...bcccee*eeec..........',
    '...bcdddeeedcc..........',
    '....bccdedccba..........',
    '.....bccedcba...........',
    '......bbcbb.............',
    '........a...............',
  ]),
  oak:plate(['#103435','#175c50','#2ea47f','#65e6ad','#c2ffd0'],[
    '...........cd...........',
    '..........de*ec.........',
    '.........bdedccb........',
    '........bcdeccbb........',
    '.....cdeecdcddedecc.....',
    '....bcdddcbbccd*eccb....',
    '....ccbbbdeebbcdddcb....',
    '...bdeecbdcccbabbcba....',
    '..ccdedbcbcccbcdeeedc...',
    '.bcedcbaccbabdcddedccb..',
    '.bc*edcbbdabbcdcbbcdbb..',
    '.acddcbbcdaedcbccdebba..',
    '..bbbaaddccecbababbbb...',
    '......bccdedccbdb.......',
    '.......abddcccbc...c....',
    '.........becba....d*d...',
    '....c....cdcb......c....',
    '...d*d...cdccba.........',
    '....c...cdceceb.........',
    '......cddeccbcedc.......',
    '....bcddcbbabbcdccba....',
    '........................',
  ]),
  owl:plate(['#231d42','#443676','#7754aa','#be91ea','#f0cdff'],[
    '............d...........',
    '...e.......d*d......e...',
    '...de.......d......ed...',
    '...dec....bccb....ced...',
    '...deec.abcddcba.ceed...',
    '...bdedccdee*edccdedb...',
    '...bccdeedceedceedccb...',
    '...bcdccdeeddeedccdcb...',
    '...bcdeeeccddcceeedcb...',
    '...cdecggedbbdeggcedc...',
    '...cdcg*ageddega*gcdc...',
    '...bccgaageddegaagccb...',
    '...bcbcggdcggcdggcbcb...',
    '..abcdcccbdggdbcccdcba..',
    '..bcdcbbaaeaaeaabbcdcb..',
    '..bcdbbecddeeddcebbdcb..',
    '..bccabcebddddbecbaccb..',
    '..bcb.abdcbeebcdba.bcb..',
    '..bb..abccdccdccba..bb..',
    '..a....abbccccbba....a..',
    '........ggg..ggg........',
    '........................',
  ]),
};

const light=`
@keyframes x-sign-glint{0%,75%,100%{opacity:1}84%{opacity:.42}93%{opacity:1}}
@media(prefers-reduced-motion:no-preference){
  :is([aria-pressed=true],:focus) .x-sign-spark{animation:x-sign-glint 3.2s ease-in-out infinite}
}`;

export function SignIcon({id,size=32}:{id:keyof typeof signs;size?:number}){
  return <>
    <style href="hex-sign-glint" precedence="game">{light}</style>
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24"
      shapeRendering="crispEdges" style={{flexShrink:0,verticalAlign:'middle',pointerEvents:'none'}}>
      {signs[id]}
    </svg>
  </>;
}
