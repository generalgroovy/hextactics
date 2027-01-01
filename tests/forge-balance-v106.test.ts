import test from 'node:test';
import assert from 'node:assert/strict';
import {begin,enroll,step,openingBattle,type Run} from '../lib/forge/run.ts';
import {at,type Order} from '../lib/forge/model.ts';
import {doors,battle,cache,prizes} from '../lib/forge/world.ts';
import {heroes,supportPerk} from '../lib/forge/content.ts';
import {entryHealth,departureHealth,bankRally,partialRally,travel,trailHealth} from '../lib/forge/journey.ts';
import {canLock,crossing,splitOptions} from '../lib/forge/crossing.ts';
import {preview} from '../lib/forge/planning.ts';
import {holdFire} from '../lib/forge/replan.ts';

function group(size=8,linked=false){
 const build=(hero:string)=>({hero,name:'',sign:'comet' as const});
 let r=begin('FIRE',build('oh_tipi'),true);
 for(const id of Object.keys(heroes).slice(1,size))r=enroll(r,build(id));
 if(!linked)r=step(r,0,{op:'mode',floor:1,linked});
 r=step(r,0,{op:'start',floor:1});r.floor=5;
 for(const s of r.seats)s.routes=[1,1,1,1];
 return r;
}

test('Both deployed champions share earned perks, lend different powers and never duplicate their inventory',()=>{
 const r=group(),s=r.seats[0],d=doors(r.seed,5,2)[1];
 s.allies=['steezo'];s.perks=['satchel',supportPerk('steezo')];
 const snapshot=structuredClone(r),open=(run:Run)=>openingBattle(run,d,[s]).units.filter(u=>u.seat>=0);
 const [lead,partner]=open(r);
 assert.deepEqual(lead.perks,s.perks);
 assert.deepEqual(partner.perks,[...s.perks,supportPerk(s.hero)]);
 for(const u of [lead,partner])assert.equal(u.maxHp,heroes[u.hero].hp+2);
 assert.deepEqual(openingBattle(r,d,r.seats).units.filter(u=>u.seat===0).map(u=>u.perks),[s.perks]);
 assert.deepEqual(r,snapshot);
 delete r.partners;
 assert.deepEqual(open(r).map(u=>u.perks),[s.perks,[]]);
});

test('All six benchmark towers preserve the board, opposition, cache and same-seat offers at every headcount',()=>{
 const r=group(),s=r.seats[0];s.allies=['steezo'];
 for(const seed of ['FIRE','MOSS','INK','TIDE','DEW','SALT'])for(let floor=1;floor<=9;floor++){
  r.floor=floor;r.seed=seed;
  for(const d of doors(seed,floor,2)){
   const rewards=prizes(seed,d,s),weapon=cache(seed,d);
   if(d.kind==='camp')continue;
   const fixed=battle(seed,d,[s]);
   for(let n=1;n<=8;n++){
    const game=openingBattle(r,d,r.seats.slice(0,n));
    assert.deepEqual(game.tiles,fixed.tiles);
    assert.deepEqual(game.units.filter(u=>u.seat<0),fixed.units.filter(u=>u.seat<0));
    assert.deepEqual(game.find,fixed.find);
    assert.deepEqual(prizes(seed,d,s),rewards);
    assert.equal(cache(seed,d),weapon);
   }
  }
 }
});

test('Two combat routes heal wounds and restore two max HP once. Three or a rest restore all',()=>{
 const r=group(),s=r.seats[0],id=s.hero;r.floor=6;
 delete r.teamPlays; // This saved climb predates individual travel costs.
 s.wounds={[id]:3};s.fatigue={[id]:6};
 const base=heroes[id].hp;
 r.seats[1].routes.push(0);r.seats[2].routes.push(2);
 for(const a of r.seats)if(a.routes.length<5)a.routes.push(1);
 const before=structuredClone(s),two=r.seats.slice(0,2);
 assert.equal(partialRally(r,two),true);
 assert.deepEqual(entryHealth(r,s,id,two),{hp:base-4,max:base-4,missing:4});
 assert.deepEqual(entryHealth(r,s,id,r.seats),{hp:base,max:base,missing:0});
 assert.deepEqual(entryHealth(r,s,id,[s],true),{hp:base,max:base,missing:0});
 const b=openingBattle(r,doors(r.seed,6,2)[1],two);
 assert.deepEqual(s,before);
 bankRally(r,two);assert.equal(s.fatigue![id],4);
 const leaving=departureHealth(r,s,b,2);
 assert.equal(s.fatigue![id],4);
 travel(s,b,2,true,true);assert.deepEqual(trailHealth(s,id),leaving);
 assert.equal(s.fatigue![id],6);
 for(let i=0;i<5;i++)travel(s,b,3,true,true);
 assert.equal(s.fatigue![id],base-4);
 delete s.travelMin;travel(s,b,3,true,true);
 assert.equal(s.fatigue![id],base-2);
 bankRally(r,r.seats);assert.equal(s.fatigue,undefined);
});

test('Only new 6–8 player Crossings require a late 3+2 or 2+3. There is always a legal finish',()=>{
 for(const n of [4,5,6,7,8]){
  const r=group(n,true);r.floor=6;
  assert.equal(crossing(r)?.goal,n>=6?5:n===4?3:4);
  if(n<6)continue;
  const prior=structuredClone(r);delete prior.partners;
  assert.equal(crossing(prior)?.goal,4);
  for(const starts of [[1,0],[1,0,2]]){
   const f=structuredClone(r);
   for(const a of f.seats){
    const l=starts[a.seat%starts.length];assert.ok(canLock(f,a.seat,l));
    a.lane=l;a.locked=true;
   }
   for(const a of f.seats){
    a.routes=[1,1,1,1,1,a.lane!];a.paths=doors(f.seed,6,2).find(d=>d.lane===a.lane)!.paths;
    a.locked=false;delete a.lane;
   }
   f.floor=7;
   for(const a of f.seats){
    const l=a.paths.find(p=>canLock(f,a.seat,p));assert.notEqual(l,undefined);
    a.lane=l;a.locked=true;
   }
   assert.equal(crossing(f)?.remaining,0);
  }
 }
});

test('A third path suggestion checks visible health with gear and perks after scouting, never restricts a choice',()=>{
 const r=group(),s=r.seats[0];s.fatigue={[s.hero]:heroes[s.hero].hp-5};
 r.scouts={0:[1],1:[1],2:[1]};
 assert.ok(!splitOptions(r));assert.ok(canLock(r,0,0));
 s.perks=['satchel'];assert.ok(splitOptions(r));
 delete r.scouts[2];assert.ok(!splitOptions(r));
});

test('Seven friends can balance the two smaller wings without moving volunteers or overriding a lock',()=>{
 const r=group(7),hp=[10,9,8,7,6,6,6];r.scouts={0:[1],1:[1],2:[1]};
 for(const s of r.seats)s.wounds={[s.hero]:heroes[s.hero].hp-hp[s.seat]};
 const prior=structuredClone(r),advice=splitOptions(r)![3];
 assert.deepEqual(r,prior);
 const pairTotals=(plan:number[])=>[0,1,2].map(n=>hp.filter((_,i)=>plan[i]===n))
   .filter(a=>a.length===2).map(([a,b])=>a+b).sort();
 assert.deepEqual(pairTotals(advice),[15,15]);
 delete prior.partners;
 assert.deepEqual(pairTotals(splitOptions(prior)![3]),[14,15]);
 r.seats[3].lane=0;r.seats[6].lane=2;r.seats[6].locked=true;
 const voted=splitOptions(r)![3];
 assert.equal(voted[3],0);assert.equal(voted[6],2);
});

test('Solo reports the first fall once, without imposing travel fatigue or changing a saved run',()=>{
 const r=begin('FIRE',{name:'',hero:'oh_tipi',sign:'comet'});r.floor=5;
 r.seats[0].allies=['steezo'];
 const start=step(r,0,{op:'lock',floor:5,lane:1}),f=start.fronts[0],b=f.game!;
 const lead=b.units.find(u=>u.id==='p0')!;lead.hp=1;lead.status.burn=2;
 b.round=12;
 const ready=(run:Run)=>step(run,0,{op:'ready',floor:5,round:12,orders:[]});
 const result=ready(start);
 assert.deepEqual(result.firstFall,{floor:5,hero:'oh_tipi'});assert.equal(result.falls,1);
 assert.equal(result.phase,'rooms');assert.equal(result.fronts[0].strain,undefined);
 delete start.partners;
 const old=ready(start);assert.equal(old.falls,undefined);assert.equal(old.firstFall,undefined);
});

test('A redundant Strike can become Guard, with the predicted HP saved, no hidden orders and no auto-commit',()=>{
 const r=group(),b=openingBattle(r,doors(r.seed,5,2)[1],r.seats);
 const [a,c,you]=b.units,foe=b.units.find(u=>u.seat<0)!;
 b.tiles=[];
 for(let q=-4;q<=4;q++)for(let r=-4;r<=4;r++)if(Math.abs(q+r)<=4)b.tiles.push({q,r,height:0,ground:'grass'});
 Object.assign(you,{q:0,r:0});Object.assign(a,{q:1,r:1});Object.assign(c,{q:2,r:0});
 Object.assign(foe,{q:1,r:0,hp:15,maxHp:15});b.units=[you,a,c,foe];
 const hit=(unit:string):Order=>({unit,action:'strike',aim:at(foe)});
 const orders=[hit(you.id),hit(a.id),hit(c.id)];
 const current=preview(b,orders,[],you.seat,{},true),snapshot=structuredClone(current);
 const offer=(strain=0,o=orders[0])=>holdFire(r,strain,b,current,[],you.seat,{},o);
 const edit=offer()!;
 assert.equal(edit.reason,'rest');assert.equal(edit.gain,1);
 assert.deepEqual(edit.order,{unit:you.id,guard:true});
 assert.deepEqual(edit.result,preview(b,[edit.order,...orders.slice(1)],[],you.seat,{},true));
 assert.deepEqual(current,snapshot);
 assert.equal(offer(3),undefined);assert.equal(offer(0,{...orders[0],echo:true}),undefined);
 b.floor=9;assert.equal(offer(),undefined);
 b.floor=5;delete r.partners;assert.equal(offer(),undefined);
});
