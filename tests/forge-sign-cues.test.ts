import assert from 'node:assert/strict';
import test from 'node:test';
import {echoCue,scoutCue,signCue} from '../app/forge/signCues.ts';
import {wordTip} from '../app/forge/terms.ts';
import {bendPrice,targets} from '../lib/forge/geometry.ts';
import type {Order,Sign} from '../lib/forge/model.ts';
import {compareEcho,preview} from '../lib/forge/planning.ts';
import {begin,enroll,knownOrders,step} from '../lib/forge/run.ts';
import {signIds,signs} from '../lib/forge/schools.ts';

const build=(sign:Sign,hero='oh_tipi')=>({name:'',hero,sign});
const first=(sign:Sign)=>step(begin('FIRE',build(sign)),0,{op:'lock',floor:1,lane:1});

test('all twelve sign tips preserve the selected rule, including before unlock and after use',()=>{
 assert.equal(signIds.length,12);
 for(const sign of signIds){
  const b=first(sign).fronts[0].game!,u=b.units[0];
  const tip=signCue(b,u)!;
  assert.equal(tip.id,sign);
  assert.ok(tip.tip.includes(signs[sign].detail));
  assert.ok(tip.tip.startsWith(sign==='owl'?'Floor 3':sign==='comet'?'Floor 2':'Available'));
  const used=signCue(b,{...u,signUsed:true})!;
  assert.match(used.tip,/Used/);
  assert.ok(used.tip.includes(signs[sign].detail));
  assert.equal(used.trigger,undefined);
  assert.equal(signCue(b,b.units[1]),undefined);
 }
});

test('Oak announces automatic Guard only in a preview that really grants Ward',()=>{
 const f=first('oak').fronts[0],b=f.game!,u=b.units[0];
 const {outcome}=preview(b,[],knownOrders(f),0,{},true);
 assert.match(signCue(b,u,outcome.events)?.tip??'',/Preview.*Oak.*Ward/);
 assert.match(signCue(b,u,outcome.events,undefined,true)?.tip??'',/Activated.*Oak.*Ward/);
 assert.equal(signCue(b,u,preview(b,[],knownOrders(f),0,{},false).outcome.events)?.trigger,undefined);
});

test('Owl credits only the free scout, to the correct fighter, in planning and the right replay',()=>{
 let r=begin('MOSS',build('owl'));
 r.floor=4;
 r=step(r,0,{op:'lock',floor:4,lane:1});
 const [u,a,b]=r.fronts[0].game!.units;
 assert.match(scoutCue(u,2).tip,/Free with Owl/);
 assert.doesNotMatch(scoutCue(u,0).tip,/1 AP/);
 const read=(target:string)=>step(r,0,{op:'read',floor:4,round:1,unit:u.id,target});
 r=read(a.id);
 const f=r.fronts[0],game=f.game!;
 assert.equal(f.spent[u.id],0);
 assert.match(scoutCue(game.units[0],1).tip,/1 AP/);
 const credit=signCue(game,game.units[0],[],f.freeReads)?.trigger;
 assert.ok(credit?.includes(a.name)&&credit.includes('free'));
 r=read(b.id);
 assert.equal(r.fronts[0].spent[u.id],1);
 r=step(r,0,{op:'ready',floor:4,round:1,orders:[]});
 const front=r.fronts[0],replay=front.replay!;
 assert.deepEqual(replay.freeReads,[{unit:u.id,target:a.id}]);
 assert.equal(front.freeReads,undefined);
 assert.equal(signCue(replay.before,replay.before.units[0],replay.events,replay.freeReads,true)?.trigger,credit);
 assert.equal(signCue(replay.before,replay.before.units[0],replay.events,undefined,true)?.trigger,undefined);
 assert.equal(signCue(front.game!,front.game!.units[0],[],front.freeReads)?.trigger,undefined);
});

test('Moth keeps the first blended echo, then the prompt and replay follow the next spend',()=>{
 let r=first('moth');
 const f=r.fronts[0],b=f.game!,u=b.units[0];
 u.echo='fire';
 const shot:Order={unit:u.id,action:'cast',spell:'jet',aim:{q:2,r:0},echo:true};
 const known=knownOrders(f);
 const {submitted,outcome}=preview(b,[shot],known,0,{},true);
 assert.match(echoCue(u)!.tip,/Moth keeps/);
 assert.match(echoCue(u)!.prompt,/Moth keeps/);
 const comparison=compareEcho(b,[...submitted,...known],outcome,u.id)!;
 assert.match(comparison.detail,/Moth keeps.*1 charge/);
 assert.equal(comparison.plain,'1 charge');
 assert.equal(comparison.blend,'2 charge');
 const capped=structuredClone(b);
 capped.units[0].charge=3;
 assert.doesNotMatch(echoCue(capped.units[0])!.prompt,/\+1 charge/);
 const full=preview(capped,[shot],known,0,{},true);
 assert.match(compareEcho(capped,[...full.submitted,...known],full.outcome,u.id)!.detail,/Both keep your echo/);
 r=step(r,0,{op:'ready',floor:1,round:1,orders:[shot]});
 const after=r.fronts[0],retained=after.game!.units[0],replay=after.replay!;
 assert.match(signCue(replay.before,u,replay.events,undefined,true)?.trigger??'',/Moth.*kept fire/);
 assert.equal(retained.echo,'fire');
 assert.equal(echoCue(retained)?.keep,false);
 assert.doesNotMatch(echoCue(retained)!.tip,/Moth keeps/);
 r=step(r,0,{op:'ready',floor:1,round:2,orders:[shot]});
 assert.equal(echoCue(r.fronts[0].game!.units[0]),undefined);
});

test('Lantern only lights up for a shot that actually needs its longer reach',()=>{
 const f=first('lantern').fronts[0],b=f.game!,u=b.units[0];
 const shot:Order={unit:u.id,action:'cast',spell:'jet'};
 const without=structuredClone(b);
 without.units[0].signUsed=true;
 const normal=targets(without,shot),extended=targets(b,shot);
 const far=extended.find(t=>!normal.some(p=>p.q===t.q&&p.r===t.r))!;
 assert.ok(far);
 const cue=(aim:typeof far)=>signCue(b,u,preview(b,[{...shot,aim}],knownOrders(f),0,{},true).outcome.events)!;
 assert.equal(cue(normal[0]).trigger,undefined);
 assert.match(cue(far).trigger!,/Lantern/);
});

test('a reunion gift is distinguished from an interception and does not use up Comet',()=>{
 let r=enroll(begin('FIRE',build('comet'),true),build('moth','steezo'));
 r=step(r,0,{op:'start',floor:1});
 r.floor=3;
 for(const s of r.seats)s.routes=[1,s.seat];
 for(const s of r.seats)r=step(r,s.seat,{op:'lock',floor:3,lane:1});
 const b=r.fronts[0].game!,u=b.units[0];
 assert.equal(u.echo,'fire');
 assert.equal(bendPrice(b,u),0);
 assert.match(echoCue(u,b)!.prompt,/Reunited.*Fire echo.*Bend free/);
 assert.match(signCue(b,u)!.tip,/without using Comet/);
 assert.doesNotMatch(echoCue(u,{...b,round:2})!.prompt,/Reunited/);
 assert.match(wordTip('Scout')!,/Owl/);
 assert.match(wordTip('Blend')!,/Moth/);
 assert.match(wordTip('Bend')!,/Comet/);
});
