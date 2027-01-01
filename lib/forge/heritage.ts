import {heroes} from './content.ts';
import {dist,type Battle,type Fighter,type Tile} from './model.ts';

type Perk={name:string;detail:string};
type Rule=Perk&{
  move?:(u:Fighter,t:Tile)=>boolean;
  cast?:(u:Fighter,t:Tile)=>boolean;
  guard?:(u:Fighter,t:Tile,b:Battle)=>boolean;
  shove?:(u:Fighter,target:Fighter)=>boolean;
};

// Each ancestry affects one existing choice. Movement reads the departure
// tile, casting and Guard use the landing, and shoves use the struck rival.
// The predicates read the same positions in the planner and resolver.
const races:Readonly<Record<string,Rule>>={
  Angel:{name:'High watch',detail:'Guard blocks 1 more on high ground.',
    guard:(_,t)=>t.height>0},
  Demon:{name:'Rift step',detail:'Move 1 farther from a mixed field.',
    move:(_,t)=>(t.field?.length??0)>1},
  Dwarf:{name:'Stone sense',detail:'Cast 1 farther from stone tiles.',
    cast:(_,t)=>t.ground==='stone'},
  Elf:{name:'Bridge sight',detail:'Cast 1 farther from a bridge.',
    cast:(_,t)=>t.ground==='bridge'},
  Frogfolk:{name:'Spring legs',detail:'Move 1 farther while Wet.',
    move:u=>!!u.status.wet},
  Gnome:{name:'Springboard',detail:'Move 1 farther from a rune.',
    move:(_,t)=>!!t.rune},
  Goblin:{name:'Hotfoot',detail:'Move 1 farther from Fire.',
    move:(_,t)=>!!t.field?.includes('fire')},
  Hobbit:{name:'Hedgerow',detail:'Guard blocks 1 more beside a tree.',
    guard:(u,_,b)=>b.tiles.some(t=>t.ground==='tree'&&dist(u,t)===1)},
  Human:{name:'Focus',detail:'Cast 1 farther at full charge.',
    cast:u=>u.charge>=3},
  Merfolk:{name:'Undercurrent',detail:'Push or pull 1 farther while Wet.',
    shove:u=>!!u.status.wet},
  Minotaur:{name:'Stand fast',detail:'Guard blocks 1 more beside two or more rivals.',
    guard:(u,_,b)=>b.units.filter(v=>v.hp>0&&v.seat<0&&dist(u,v)===1).length>=2},
  Nymph:{name:'Ripple',detail:'Guard blocks 1 more on Water.',
    guard:(_,t)=>t.ground==='water'||t.ground==='ice'||!!t.field?.includes('water')},
  Orc:{name:'Second wind',detail:'Move 1 farther at half HP or less.',
    move:u=>u.hp*2<=u.maxHp},
  Seakin:{name:'Tidecall',detail:'Cast 1 farther while Wet.',
    cast:u=>!!u.status.wet},
  Spiderkin:{name:'Silk screen',detail:'Guard blocks 1 more beside a rooted rival.',
    guard:(u,_,b)=>b.units.some(v=>v.hp>0&&v.seat<0&&v.status.root&&dist(u,v)===1)},
  Stoneborn:{name:'Fault step',detail:'Move 1 farther from Earth.',
    move:(_,t)=>!!t.field?.includes('earth')},
  Sylph:{name:'Updraft',detail:'Cast 1 farther from Air.',
    cast:(_,t)=>!!t.field?.includes('air')},
  Treefolk:{name:'Sunstride',detail:'Move 1 farther from Light.',
    move:(_,t)=>t.ground==='crystal'||!!t.field?.includes('light')},
  Troll:{name:'Long arms',detail:'Push or pull adjacent rivals 1 farther.',
    shove:(u,target)=>dist(u,target)===1},
  Undead:{name:'Pyre sight',detail:'Cast 1 farther while burning.',
    cast:u=>!!u.status.burn},
  Vampire:{name:'Night vision',detail:'Cast 1 farther from Dark.',
    cast:(_,t)=>!!t.field?.includes('dark')},
  Werewolf:{name:'Pack bond',detail:'Guard blocks 1 more beside a hurt ally.',
    guard:(u,_,b)=>b.units.some(v=>v.hp>0&&v.hp<v.maxHp&&v.seat>=0&&v.id!==u.id&&dist(u,v)===1)},
  Wyrmborn:{name:'Wingbeat',detail:'Push or pull 1 farther with Haste.',
    shove:u=>!!u.status.haste},
};

export function heritage(heroId:string):Perk{
  const rule=Object.hasOwn(heroes,heroId)?races[heroes[heroId].race]:undefined;
  return rule?{name:rule.name,detail:rule.detail}:{name:'',detail:''};
}

// Signs identify the new player rules. Keep unmarked old battles, summoned
// creatures and opponents on their original movement and combat values.
export function raceRule(u:Fighter):Rule|undefined{
  return u.sign&&u.seat>=0&&!u.creature?races[heroes[u.hero]?.race]:undefined;
}
