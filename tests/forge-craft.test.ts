import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,rewards,step,Invalid,type Run,type Move} from '../lib/forge/run.ts';
import {cleanSweep,echoChoices} from '../lib/forge/journey.ts';
import {firstShot} from '../lib/forge/first-shot.ts';
import {reaction,terrain} from '../lib/forge/reactions.ts';
import {preview} from '../lib/forge/planning.ts';
import type {Battle,Fighter,Order} from '../lib/forge/model.ts';
import {choose,consider} from '../lib/forge/ai.ts';
import {trailCue} from '../lib/forge/trail-cue.ts';
import {habit,readHabit} from '../lib/forge/habits.ts';
import {spells,heroes} from '../lib/forge/content.ts';
import {at,key,same,elements,dirs} from '../lib/forge/model.ts';
import {resolve,issue,danger} from '../lib/forge/engine.ts';
import {tileMap,traceWake} from '../lib/forge/geometry.ts';
function board(){
 const b:Battle={rules:2,pairs:true,craft:true,floor:6,round:3,title:'Test',theme:'fire',seed:'FIRE',units:[],tiles:[]};
 for(let q=-7;q<=7;q++)for(let r=-4;r<=4;r++)if(Math.abs(q+r)<=7)b.tiles.push({q,r,height:0,ground:'grass'});
 const unit=(id:string,q:number,r:number,hero='oh_tipi',book=['jet'])=>{
  const u:Fighter={id,seat:id[0]==='p'?Number(id[1]):-1,q,r,hero,name:hero,spells:book,trait:'',status:{},perks:[],charge:0,hp:10,maxHp:10};
  b.units.push(u);return u;
 };
 const tile=(q:number,r=0)=>tileMap(b).get(key({q,r}))!;
 return {b,unit,tile};
}
const play=(r:Run,seat:number,m:Move)=>step(r,seat,{...m,floor:r.floor});
const build=(hero:string)=>({name:'',hero,sign:'comet' as const});
const fire:Order={unit:'p0',action:'cast',spell:'ember',aim:{q:0,r:0}};

test('The opening comparison is earned by the visible shot. Both plans execute as previewed',()=>{
 const r=play(begin('FIRE',build('oh_tipi')),0,{op:'lock',lane:1});
 const b=r.fronts[0].game!,original=structuredClone(b),seen=choose(b,'foes');
 const shot:Order={unit:'p0',action:'cast',spell:'jet'};
 const options=firstShot(b,0,shot,seen,{});
 assert.ok(options);
 assert.equal(options.stop.mix,'Steam');assert.equal(options.stop.caught,'fire');
 assert.ok(options.hit.loss>0&&options.hit.order.move);
 for(const {order,result} of [options.hit,options.stop]){
  assert.equal(issue(b,order),undefined);
  const next=play(r,0,{op:'ready',round:1,orders:[order]});
  assert.deepEqual(next.fronts[0].game,result.outcome.battle);
 }
 assert.equal(firstShot(b,0,shot,[],{}),undefined);
 assert.equal(firstShot({...b,round:2},0,shot,seen,{}),undefined);
 assert.deepEqual(b,original);
});

test('All 39 starters can compare a catch and a safe hit on six opening boards',()=>{
 for(const seed of ['FIRE','INK','SALT','TIDE','DEW','MOSS'])for(const hero in heroes){
  const r=play(begin(seed,build(hero)),0,{op:'lock',lane:1});
  const b=r.fronts[0].game!,u=b.units[0];
  const options=firstShot(b,u.seat,{unit:u.id,action:'cast',spell:u.spells[0]},choose(b,'foes'),{});
  assert.ok(options?.stop.mix&&options.hit.loss>0,hero+' '+seed);
 }
});

test('All 30 ordered pairs can carry ground in six directions. The original source is required',()=>{
 const {b,tile}=board(),source=tile(0),map=tileMap(b);
 for(const d of dirs)for(const e of elements)for(const base of elements){
  source.field=[base];
  const expected=traceWake(map,{q:-d.q,r:-d.r},source,e);
  if(e===base){assert.ok(!expected);continue}
  assert.deepEqual(expected?.area,[1,2,3].map(n=>({q:d.q*n||0,r:d.r*n||0})));
  assert.equal(reaction(expected!.elements).name,reaction([base,e]).name);
 }
 source.field=['dark','water'];assert.ok(!traceWake(map,tile(-1),source,'fire'));
 source.field=['dark'];assert.ok(!traceWake(map,source,source,'fire'));
});

test('A pool sends Steam beyond splash and cools a distant vent. The trail cannot hit twice or trigger another ring',()=>{
 const {b,unit,tile}=board();
 unit('p0',-3,0,'red_baron',['ember']);unit('e0',3,0);
 tile(0).ground='water';tile(3).rune='ember';b.rings=[at(tile(3)),at(tile(-1))];b.form='forge';
 const out=resolve(b,[fire]),e=out.events.find(e=>e.kind==='wake')!;
 assert.deepEqual(e.area,[1,2,3].map(q=>({q,r:0})));
 assert.equal(e.text,'Steam');assert.equal(out.battle.units[1].hp,10);
 assert.ok(out.events.some(x=>x.text==='Cooled'));
 assert.ok(!out.events.some(x=>x.kind==='ring'||x.kind==='hit'));
 const fields=tileMap(out.battle);
 assert.equal(fields.get('1,0')!.ttl,1);
 assert.ok(!fields.get('2,0')!.ttl);
 assert.equal(tile(1).field,undefined);
 for(const legacy of [{...b,floor:3},{...b,craft:undefined}]){
  const before=resolve(legacy,[fire]);
  assert.equal(before.battle.units[1].hp,8);
  assert.ok(!before.events.some(x=>x.kind==='wake'));
 }
});

test('A bend steers the trail. Intercepts, solid terrain, a rise and a different field each cut it off',()=>{
 const {b,unit,tile}=board();
 unit('p0',-2,0,'red_baron',['ember']);unit('e0',2,0);
 tile(0).ground='water';
 const bent={...fire,via:at(tile(0,-2))};
 assert.equal(issue(b,bent),undefined);
 const actual=resolve(b,[bent]).events.find(e=>e.kind==='wake')!;
 assert.deepEqual(actual.to,{q:0,r:3});
 for(const block of [{ground:'wall'},{ground:'tree'},{ground:'grass',height:1},{height:0,field:['dark']}]){
  Object.assign(tile(2),block);
  assert.equal(resolve(b,[fire]).events.find(e=>e.kind==='wake')!.area!.length,1);
 }
 const stopped=resolve(b,[fire,{unit:'e0',action:'cast',spell:'jet',aim:at(tile(0))}]);
 assert.ok(stopped.events.some(e=>e.kind==='clash'));
 assert.ok(!stopped.events.some(e=>e.kind==='wake'));
});

test('The contextual trail button offers a legal cast and disappears for an announced interception',()=>{
 const {b,unit,tile}=board();
 unit('p0',-2,0,'red_baron',['ember']);unit('e0',2,0);
 tile(0).ground='water';
 // Steam on the rival would give it free cover.
 assert.equal(trailCue(b,0,fire,[tile(0)],[],[],{}),undefined);
 b.units[1].r=1;
 const sample=trailCue(b,0,fire,[tile(0)],[],[],{});
 assert.equal(sample?.text,'Steam');
 assert.deepEqual(sample?.order,fire);
 assert.deepEqual(sample?.result.outcome,resolve(b,[fire]));
 const seen:Order={unit:'e0',action:'cast',spell:'jet',aim:at(tile(0))};
 assert.equal(trailCue(b,0,fire,[tile(0)],[],[seen],{}),undefined);
 assert.ok(!b.tiles.some(t=>t.field));
});
test('Magma works past spell range. The threat display includes the extension but stops at a wall',()=>{
 const {b,unit,tile}=board();
 const attacker=unit('e0',-5,0,'red_baron',['ember']);attacker.status.root=1;
 unit('p0',3,0);
 tile(0).field=['earth'];tile(0).remaining={earth:1};tile(0).ttl=1;
 const order={...fire,unit:'e0'};
 assert.equal(issue(b,order),undefined);
 assert.ok(danger(b,'e0').some(h=>same(h,tile(3))));
 const out=resolve(b,[order]);
 assert.equal(out.battle.units[1].hp,8);
 assert.equal(out.events.find(e=>e.kind==='hit')?.text,'Magma −20');
 assert.deepEqual(preview(b,[],[order],0,{},true).outcome.battle.units[1].hp,8);
 tile(2).ground='wall';
 assert.ok(!danger(b,'e0').some(h=>same(h,tile(3))));
});

test('Wakes only borrow from the old board. Overlapping shots are order independent and retain at most two elements',()=>{
 const {b,unit,tile}=board();
 unit('p0',-2,0,'red_baron',['ember']);unit('p1',1,-2);unit('e0',3,0);
 const jet:Order={unit:'p1',spell:'jet',action:'cast',aim:at(tile(1))};
 assert.ok(!resolve(b,[fire,jet]).events.some(e=>e.kind==='wake'));
 tile(0).ground='water';
 const a=resolve(b,[fire,jet]),z=resolve(b,[jet,fire]);
 assert.deepEqual(a,z);assert.equal(a.events.filter(e=>e.kind==='wake').length,1);
 assert.ok(a.battle.tiles.every(t=>terrain(t).length<=2));
});

test('The same board and stats elicit different choices from a flanker and a tracker',()=>{
 const {b,unit}=board();
 const foe=unit('e0',0,0,'jan_wicked',['lance']);
 const hurt=unit('p0',3,-1);hurt.hp=7;
 unit('p1',3,0);
 const isolated=unit('p2',-3,0);
 assert.match(readHabit(b,foe)!.tip,/isolated/);
 const flank=choose(b,'foes')[0];assert.deepEqual(flank.aim,at(isolated));
 foe.hero='pah_ulusz';
 assert.match(readHabit(b,foe)!.tip,/wounded/);
 const hunt=choose(b,'foes')[0];assert.deepEqual(hunt.aim,at(hurt));
 const job=consider(b,'foes','mixed',true);
 let next=job.next();while(!next.done)next=job.next();
 assert.deepEqual(next.value,[hunt]);
 assert.ok(!issue(b,hunt)&&!issue(b,flank));
});

test('A keeper shields, a medic heals and a brawler runs in on the same board. Every champion has a habit',()=>{
 const {b,unit}=board();b.round=2;
 const foe=unit('e0',0,0,'treevor_mason',['jet','mend']);
 const friend=unit('e1',-1,0);friend.hp=3;unit('p0',2,0);
 const plan=()=>choose(b,'foes')[0];
 assert.ok(plan().guard);
 foe.hero='haara';assert.equal(plan().spell,'mend');assert.deepEqual(plan().aim,at(friend));
 foe.hero='oll_i';assert.equal(plan().action,'strike');
 for(const h of Object.values(heroes)){
  foe.hero=h.id;foe.spells=h.kit;
  const card=habit(foe);assert.ok(card?.tip,h.id);
  if(card.pattern==='driver')assert.ok(h.kit.some(k=>spells[k].push));
 }
 foe.brain='sentry';assert.equal(habit(foe),undefined);
});

function three(floor:number,loss=false){
 let r=enroll(enroll(begin('FIRE',build('oh_tipi'),true),build('steezo')),build('s_wayne'));
 r=play(play(r,0,{op:'mode',linked:false}),0,{op:'start'});r.floor=floor;
 for(const s of r.seats){s.routes=Array(floor-1).fill(1);s.paths=[0,1,2]}
 for(const seat of [0,1,2])r=play(r,seat,{op:'lock',lane:seat});
 for(const f of r.fronts)if(f.game){
  f.game.winner='party';
  for(const u of f.game.units)if(u.seat<0)u.hp=0;
 }
 if(loss)r.fronts[1].game!.units.find(u=>u.seat>=0)!.hp=0;
 for(const i of [2,0,1])r=play(r,i,{op:'prize',id:rewards(r,r.seats[i])[0].id});
 for(const seat of [0,1,2])r=play(r,seat,{op:'pick',lane:1});
 return r;
}
test('An optional clean sweep offers every element exactly once, only on the next reunion',()=>{
 let r=three(5);
 const fallen=three(5,true),camp=three(6);
 assert.ok(cleanSweep(r)&&!cleanSweep(fallen)&&!cleanSweep(camp));
 const opts=echoChoices(r,r.seats[0],r.seats);
 assert.deepEqual(new Set(opts.map(o=>o.element)),new Set(elements));
 assert.equal(opts.length,6);assert.ok(!echoChoices(r,r.seats[0],[r.seats[0]]).length);
 const choice:Move={op:'borrow',element:opts.find(o=>o.wild)!.element,lane:1};
 assert.throws(()=>play(fallen,0,choice),Invalid);
 r=play(r,0,choice);
 for(const seat of [2,1,0])r=play(r,seat,{op:'lock',lane:1});
 assert.equal(r.fronts[0].game!.units.find(v=>v.id==='p0')?.echo,choice.element);
 assert.ok(!cleanSweep({...r,floor:7}));
});
