import test from 'node:test';
import assert from 'node:assert/strict';
import {nextPlay,pairAims,pairCorners,spellGlints} from '../lib/forge/field-plays.ts';
import {corners,targets,tileMap} from '../lib/forge/geometry.ts';
import {trailCue} from '../lib/forge/trail-cue.ts';
import {preview,relayCredit} from '../lib/forge/planning.ts';
import {at,key,same,type Battle,type Fighter,type Hex,type Order} from '../lib/forge/model.ts';
const point=(q:number,r=0)=>({q,r});
const source=point(0);
const shot:Order={unit:'me',action:'cast',spell:'jet',aim:source};
function fixture(){
 const unit=(id:string,q:number,seat:number):Fighter=>({id,q,r:0,hp:8,maxHp:8,charge:0,name:id,hero:'oh_tipi',
  status:{},perks:[],seat,trait:'',spells:['jet','ember','bolt','stone']});
 const b:Battle={title:'Test',theme:'garden',floor:5,seed:'TIDE',round:2,tiles:[],rules:2,pairs:true,craft:true,currents:true,surges:true,
  units:[unit('me',-3,0),unit('rival',4,-1)]};
 for(let q=-6;q<=6;q++)for(let r=-4;r<=4;r++)b.tiles.push({q,r,height:0,ground:'grass'});
 const cell=(h:Hex)=>tileMap(b).get(key(h))!;
 const steam=()=>Object.assign(cell(source),{remaining:{water:2,fire:1},field:['water','fire'],ttl:1});
 const glints=(seen:Order[]=[],spent=0)=>spellGlints(b,0,{unit:'me'},[],seen,{me:spent});
 const aim=(o=shot,seen:Order[]=[])=>pairAims(b,0,o,targets(b,o),[],seen,{},3);
 const forecast=(o:Order,seen:Order[]=[])=>preview(b,[o],seen,0,{},true).outcome;
 const corner=()=>pairCorners(b,shot,corners(b,shot),[]);
 return {b,cell,steam,glints,aim,forecast,corner,unit};
}

test('A star exists before choosing a school, only for a legal, affordable landing',()=>{
 const {cell,glints,b}=fixture();
 assert.deepEqual(glints(),{});
 cell(source).ground='water';
 const copy=structuredClone(b);
 assert.deepEqual(glints(),{jet:{kind:'star',name:'Ice Run'}});
 assert.deepEqual(glints([],3),{});
 assert.deepEqual(b,copy);
 b.units[0].perks.push('bottle');b.units[0].status.wet=1;
 cell(source).ground='grass';cell(source).field=['fire'];
 assert.ok(!glints().ember);
});
test('Both ingredients can spread Steam. A third, a visible interception and an incompatible echo cannot',()=>{
 const {b,glints,steam,aim,corner}=fixture();
 steam();
 const snapshot=structuredClone(b);
 assert.equal(glints().jet?.kind,'trail');
 assert.equal(glints().ember?.name,'Steam');
 assert.ok(!glints().bolt);
 assert.deepEqual(aim().map(at),[source]);
 assert.deepEqual(corner().map(at),[source]);
 const clash:Order={unit:'rival',action:'cast',spell:'ember',aim:source};
 assert.deepEqual(aim(shot,[clash]),[]);
 assert.equal(glints([clash]).jet,undefined);
 assert.deepEqual(snapshot,b);
 b.units[0].sign='moth';b.units[0].echo='light';
 assert.deepEqual(aim({...shot,echo:true}),[]);
 delete b.currents;
 assert.deepEqual(aim(),[]);assert.deepEqual(corner(),[]);
});
test('Respects a guarding ally at the corner, cliffs, a wall and an old climb',()=>{
 const {steam,cell,unit,b,aim}=fixture();steam();
 b.units.push(unit('mate',0,1));
 assert.deepEqual(pairCorners(b,shot,corners(b,shot),[{unit:'mate',guard:true}]),[]);
 cell(point(2)).height=1;assert.deepEqual(aim(),[]);
 cell(point(2)).height=0;cell(point(1)).ground='wall';assert.deepEqual(aim(),[]);
 delete b.surges;
 assert.deepEqual(spellGlints(b,0,{unit:'me'},[],[],{}),{});
});
test('The next-turn hint checks the post-tick surface and a real second cast',()=>{
 const {b,forecast,cell}=fixture();
 const first=forecast(shot);
 const next=nextPlay(b,shot,first)!;
 assert.equal(next.name,'Flood');assert.equal(next.effect,'Ice Run');
 assert.ok(preview(first.battle,[shot],[],0,{},true).outcome.events.some(e=>e.kind==='surge'&&e.text===next.effect));
 first.battle.units[0].hp=0;
 assert.equal(nextPlay(b,shot,first),undefined);
 const current=cell(source);
 current.field=['fire'];current.remaining={fire:1};current.ttl=1;
 cell(point(1)).height=1;
 assert.equal(nextPlay(b,shot,forecast(shot))?.name,'Flood');
 cell(point(1)).height=0;
 const intercepted=forecast(shot,[{unit:'rival',action:'cast',spell:'ember',aim:source}]);
 assert.equal(nextPlay(b,shot,intercepted),undefined);
});
test('A teammate making Steam teaches a follow-up. Unrelated damage does not conceal that tactic',()=>{
 const {b,forecast,unit,steam}=fixture();
 const mate=unit('mate',0,1);mate.r=-3;b.units.push(mate);
 const fired=forecast(shot,[{unit:'mate',action:'cast',spell:'ember',aim:source}]);
 assert.equal(nextPlay(b,shot,fired)?.effect,'Steam trail');
 steam();mate.status.burn=1;
 const plan=trailCue(b,0,shot,targets(b,shot),[],[],{});
 assert.ok(plan?.repeat&&same(plan.order.aim!,source));
 assert.equal(plan.text,'Steam');assert.equal(plan.source,'fire');
});
test('The replay names the fighter and distinguishes carrying a pair from spreading it or using an echo',()=>{
 const {b,forecast,steam}=fixture();steam();
 const plan:Order={...shot,via:source,aim:point(1,1)};
 const summary=(o:Order)=>relayCredit(b,forecast(o).events,id=>id);
 assert.deepEqual(summary(shot),['me spreads Steam']);
 assert.deepEqual(summary(plan),['me carries Steam']);
 b.units[0].sign='moth';b.units[0].echo='fire';
 assert.deepEqual(summary({...plan,echo:true}),[]);
});
