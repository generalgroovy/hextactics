import {dist,key,at,type Tile,type Hex,type Element,type Door} from './model.ts';
import {carve} from './forms.ts';
import {batteries} from './encounters.ts';

// Reserve all eight approach squares even in a solo climb. A different
// group size uses exactly the same board, cover, enemies and heights.
export function shore(floor:number):Hex[]{
  const q=floor<=2?-2:-3;
  return [{q,r:0},{q:q+1,r:-2},{q:q-1,r:2},{q:q-1,r:-1},
    {q:q-2,r:1},{q:q-2,r:0},{q,r:-3},{q:q-3,r:3}];
}

function reflection(seed:string,door:Door){
  let sum=door.lane*503+door.floor;
  for(let i=0;i<seed.length;i++)sum+=seed.charCodeAt(i)*(i+1);
  return sum%2===0;
}
function flip(p:Hex,invert:boolean):Hex{
  return invert?{q:p.q+p.r,r:-p.r}:at(p);
}

export function enemyPosts(seed:string,door:Door){
  if(door.rules===2&&door.form==='crown'){
    return [{q:3,r:-1},{q:2,r:1},...batteries.map(p=>at(p.post))];
  }
  const layouts:Record<number,Hex[]>={
    1:[{q:2,r:0}], 2:[{q:2,r:0}],
    3:[{q:3,r:0},{q:3,r:-1}],
    4:[{q:2,r:0},{q:3,r:1}],
    5:[{q:4,r:-2},{q:1,r:2},{q:3,r:0}],
    6:[{q:3,r:0},{q:2,r:-2},{q:1,r:2}],
    7:[{q:3,r:-2},{q:1,r:2},{q:4,r:0}],
    8:[{q:5,r:-3},{q:0,r:3},{q:4,r:0}],
    9:[{q:4,r:0},{q:1,r:3},{q:3,r:-3}],
  };
  return layouts[door.floor].map(p=>flip(p,reflection(seed,door)));
}

type Ground=Tile['ground'];
type Setting={land:Ground;feature:Ground;mark:Element};
const province:Record<string,Setting>={
  tide:{land:'sand',feature:'water',mark:'water'},
  grove:{land:'grass',feature:'tree',mark:'earth'},
  dusk:{land:'grass',feature:'ice',mark:'dark'},
  kiln:{land:'stone',feature:'wall',mark:'fire'},
  spire:{land:'stone',feature:'bridge',mark:'air'},
  crag:{land:'sand',feature:'stone',mark:'earth'},
  sun:{land:'grass',feature:'crystal',mark:'light'},
  crown:{land:'stone',feature:'crystal',mark:'dark'},
};
export function mapFor(seed:string,door:Door,rng:()=>number):Tile[]{
  const floor=door.floor,region=province[door.theme],invert=reflection(seed,door);
  const positions=[...shore(floor),...enemyPosts(seed,door)];
  const kept=new Set(positions.map(key));
  const map=new Map<string,Tile>();
  const band=floor>=7?4:3;
  const half=floor>=7?6:5;
  for(let r=-band;r<=band;r++)for(let q=-half-2;q<=half+2;q++){
    const x=Math.abs(q+r/2);
    if(x>half+.5||Math.abs(r)===band&&x>half-.5)continue;
    const k=key({q,r}),edge=x>=half-.5||Math.abs(r)===band;
    const feature=edge&&!kept.has(k)&&rng()<.28?'stone':region.land;
    map.set(k,{q,r,ground:feature,height:0});
  }
  const stamps=new Set<string>();
  function paint(q:number,r:number,ground:Ground,height=0,element?:Element,ttl=3){
    const p=flip({q,r},invert),k=key(p);
    if(!map.has(k)||kept.has(k))return;
    stamps.add(k);
    map.set(k,{...p,ground,height,...(element?{field:[element],ttl}:{})});
  }
  function mark(q:number,r:number,e:Element,turns=3){
    paint(q,r,e==='water'?'water':e==='light'?'crystal':region.land,0,e,turns);
  }
  const wall:Ground=door.theme==='grove'?'tree':'wall';
  const inner=region.land;
  // Authored silhouettes place the relevant pieces before seeded variation.
  // Never occupy a spawn or put an obstacle in a lesson's critical ray.
  switch(floor){
    case 1:
      for(const s of [-1,1]){
        paint(-s,2*s,region.feature,region.feature==='stone'?1:0);
        paint(1-s,2*s,inner);
      }
      break;
    case 2:
      for(const r of [-2,-1,1,2])paint(-Math.floor(r/2),r,'water');
      paint(0,0,'bridge');mark(-1,-1,region.mark);paint(2,1,'wall');
      break;
    case 3:
      // Pair the central rivals against a backstop, inviting a wall shove.
      paint(4,0,wall);paint(4,-1,wall);
      mark(-1,-1,region.mark);mark(0,1,'air');
      paint(-1,2,'stone',1);paint(2,-2,'stone',1);
      break;
    case 4:
      // Two visible corners around the central shield. Both can lend
      // elements to a bent shot, but neither obscures the other lane.
      paint(0,0,wall);mark(0,-1,'water');mark(-1,1,'fire');
      paint(2,-2,wall);paint(0,2,wall);paint(4,0,inner,1);
      break;
    case 5:
      for(const q of [-1,0,1])paint(q,0,'ice');
      paint(2,0,'wall');mark(3,-1,'fire');mark(1,1,'fire');
      paint(4,-3,wall);paint(1,3,wall);
      break;
    case 6:
      for(const side of [-1,1]){
        paint(-side,side,'stone',1);paint(-side-1,side,'stone',1);
        paint(-side-1,2*side,'stone',2);
        mark(0,2*side,region.mark);
      }
      paint(0,0,'water');paint(-1,0,'water');paint(1,0,'water');
      break;
    case 7:
      // An open relay lane separates the two wings.
      paint(-1,-1,'tree');paint(-2,1,'tree');
      paint(1,-1,wall);paint(0,1,wall);
      mark(-1,0,region.mark);mark(1,0,'light');
      paint(1,-3,'bridge');paint(-2,3,'bridge');
      break;
    case 8:
      for(const r of [-4,-3,-2,-1,0,1,2,3,4]){
        const q=-Math.round(r/2);
        paint(q,r,Math.abs(r)===2?'bridge':r===0?wall:'water');
      }
      mark(2,-2,'dark');mark(0,2,'water');paint(2,0,'stone',1);
      break;
    case 9:
      if(door.rules===2)break; // Authored firing lanes below.
      paint(0,0,'crystal',1,'light',4);
      paint(1,0,'stone',1);paint(-1,0,'stone',1);
      for(const r of [-2,2]){
        paint(-r/2,r,wall);
        mark(1-r/2,r,region.mark);
        mark(-1-r/2,r,r<0?'water':'fire');
        paint(-r/2,1.5*r,'ice');
      }
      paint(3,0,'bridge');
      break;
  }
  // Procedural banks influence movement and angles without erasing a
  // route. Keep the centre of early rooms open and starting lines clear.
  for(const t of map.values()){
    const k=key(t);
    if(kept.has(k)||stamps.has(k)||Math.abs(t.r)<2||
      positions.some(p=>dist(p,t)===1))continue;
    const turn=rng();
    if(turn<.11){
      t.ground=region.feature;
      if(t.ground==='stone')t.height=1;
    }else if(turn<.27){t.ground='stone';t.height=1;}
    else if(turn<.32)t.ground=region.land==='sand'?'grass':'sand';
  }
  carve(map,door,kept,invert);
  if(door.rules===2&&door.form==='crown'){
    // Both sentries need clear sight of the wing and the central beacon.
    // Cover on the outside works as a backstop against a shove.
    for(const {post,vent,wing} of batteries){
      for(const t of map.values()){
        if(Math.sign(t.r)!==Math.sign(post.r)||Math.abs(t.r)>3||kept.has(key(t)))continue;
        const x=t.q+t.r/2;
        if(x>=wing.q+wing.r/2&&x<=1.5)map.set(key(t),{...at(t),ground:'stone',height:0});
      }
      map.set(key(vent),{...vent,ground:'stone',height:0,rune:'ember'});
    }
  }
  return [...map.values()];
}
