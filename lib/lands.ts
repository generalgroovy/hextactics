import type {TowerMotif} from './tower-terrain-v44.ts';
import type {Biome} from './arena-v7.ts';

export const PROVINCES=[
 {id:0,name:'Tideglass',races:['seakin','nymph'],cadence:'coral',wash:'#137a89',leaf:'#ed7551',
  lore:'At the river mouth, Seakin masons grow the sea wall one shell at a time. Nymphs leave a gap for the spring tide.',
  ground:'Two side channels feed the ford. Cross on dry ground or turn the water to ice.',sites:['Shell Gate','Tide Steps','Pearl Quay']},
 {id:1,name:'Reedmill',races:['frogfolk'],cadence:'willow',wash:'#66854b',leaf:'#e8d049',
  lore:'Frogfolk millers keep the river moving at night. A lantern on a willow marks a wheel still turning.',
  ground:'Reed beds slow both banks. Take the dry cut or make the enemy wade.',sites:['Lily Lock','Millrace','Willow Weir']},
 {id:2,name:'Embervault',races:['stoneborn','gnome','dwarf'],cadence:'forge',wash:'#ad501f',leaf:'#ffae55',
  lore:'Stoneborn cut the millrace through the mountain. Dwarves forge the gates. The gnomes put in the whistles.',
  ground:'The furnace terraces rise beside the gates. Fight from the lip or break sight behind it.',sites:['Bell Foundry','Kiln Steps','Copper Lift']},
 {id:3,name:'Tuskfield',races:['orc','goblin','troll','minotaur'],cadence:'horn',wash:'#ad7519',leaf:'#f2cf45',
  lore:'The four clans once taxed every iron cart on the pass. Now the goblins race them downhill.',
  ground:'Paired barricades screen the flanks. Step around a corner before aiming.',sites:['Horn Gate','Cart Track','Banner Yard']},
 {id:4,name:'Mossbell',races:['treefolk','elf','werewolf'],cadence:'oak',wash:'#1d6941',leaf:'#9dee64',
  lore:'Treefolk remember the pass before it had a road. Elf runners and the wolf packs still use the old root paths.',
  ground:'Sheltered forest lanes flank the terraces. Watch for fire along the tree line.',sites:['Root Stair','Old Den','Green Bough']},
 {id:5,name:'Cloudreach',races:['sylph','angel','wyrmborn'],cadence:'wind',wash:'#778ac2',leaf:'#ffbadb',
  lore:'Angels raised the signal towers above the snow. Sylphs carry the bells’ notes to the wyrmborn across the divide.',
  ground:'Two high spurs overlook the pass. Aim from above or approach behind a ridge.',sites:['Kite Stair','Skybell','Wing Court']},
 {id:6,name:'Vesper Hollow',races:['undead','vampire','demon','spiderkin'],cadence:'dusk',wash:'#46206a',leaf:'#dda0f7',
  lore:'The last bell rings underground. Spiderkin keep the bridges taut for the night courts and the returning dead.',
  ground:'Offset walls break long shots. Cover both exits before closing in.',sites:['Thorn Chapel','Night Bridge','Bell Crypt']},
 {id:7,name:'Moonkeep',races:['human','hobbit'],cadence:'apple',wash:'#bea043',leaf:'#ffd57c',
  lore:'Hobbits planted an orchard at the headwater. Humans built the keep around it. The first bell of the day still calls the pickers.',
  ground:'Staggered orchard rows offer cover with a clear lane between them.',sites:['Crown Orchard','First Bell','Apple Court']},
] as const;
export type Province=typeof PROVINCES[number];
export const homeland=(race?:string)=>PROVINCES.find(land=>land.races.some(value=>value===race?.toLowerCase()));
export const peopleOf=(land:Province)=>land.races.map(r=>r.charAt(0).toUpperCase()+r.slice(1)).join(' · ');
export const originTip=(race:string)=>{
 const land=homeland(race);return land?land.name+' · '+peopleOf(land)+'\n'+land.lore:undefined;
};
export const provinceArt=(land:Province,part:'wall'|'tree'|'stone')=>'/pixel/lands/'+(land.id*3+({wall:0,tree:1,stone:2}[part]))+'.webp';
const district={crossing:[0,1],courtyard:[2,3,6],grove:[4,5,7]};
export function towerProvince(motif:TowerMotif,offset:number){
 const pool=district[motif];return PROVINCES[pool[offset%pool.length]];
}
export function provinceId(map:string){const code=/^arena:[2-6]:TOWER-R([0-7])-[A-Z0-9]+-[1-9]:m44-(crossing|grove|courtyard)$/.exec(map);return code?Number(code[1]):undefined}
export function provinceForMap(map:string,depth?:number,hostRace?:string):Province {
 const province=provinceId(map);
 if(province!==undefined)return PROVINCES[province];
 // Both forks of the trail share a destination. The roads pass through different lands.
 if(depth!==undefined){
  const high=!map.includes('-B-');
  return PROVINCES[(high?[1,4,2,5,7]:[1,4,0,3,7])[depth]??7];
 }
 const home=homeland(hostRace);
 if(home)return home;
 let n=7;for(const c of map)n=(Math.imul(n,31)+c.charCodeAt(0))>>>0;
 const motif=map.split(':m44-')[1] as TowerMotif|undefined;
 return motif&&district[motif]?towerProvince(motif,n):PROVINCES[n%PROVINCES.length];
}

// Paired flank features are part of the seeded map, never a post-render overlay.
// The original centre, wells, deployment roads and spawns take precedence.
const flanks:readonly (readonly [number,number,Biome][])[]=[
 [[-3,1,'water'],[-3,2,'water'],[-4,2,'water'],[-4,3,'marsh']],
 [[-3,2,'marsh'],[-4,2,'marsh'],[-4,3,'marsh'],[-3,3,'water']],
 [[-3,2,'earth'],[-3,3,'earth'],[-2,3,'earth'],[-4,3,'earth']],
 [[-3,2,'ruins'],[-4,2,'ruins'],[-3,3,'plain'],[-2,3,'plain']],
 [[-3,1,'forest'],[-3,2,'forest'],[-3,3,'forest'],[-4,3,'forest']],
 [[-3,1,'earth'],[-3,2,'earth'],[-4,3,'earth'],[-3,3,'plain']],
 [[-3,2,'ruins'],[-2,3,'plain'],[-2,4,'ruins'],[-3,4,'plain']],
 [[-4,2,'forest'],[-2,2,'forest'],[-3,2,'plain'],[-3,3,'forest']],
];
export function regionalFlanks(id:string,tiles:Map<string,Biome>,protectedCells:ReadonlySet<string>){
 const region=provinceId(id);if(region===undefined)return;
 for(const [x,y,kind] of flanks[region]){
  const a=x+','+y,b=-x+','+-y;
  if(!tiles.has(a)||!tiles.has(b)||protectedCells.has(a)||protectedCells.has(b))continue;
  tiles.set(a,kind);tiles.set(b,kind);
 }
}
