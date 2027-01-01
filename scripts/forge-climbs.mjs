// Run all founders on an identical path against the public-board pilot.
// Usage: node --experimental-strip-types scripts/forge-climbs.mjs FIRE,MOSS 1,2 mixed draft
// Optional founder, route and first teammate follow the reward policy.
// Example: ... FIRE 2 mixed fixed haara 111111111 s_wayne
import {same} from '../lib/forge/model.ts';
import {terrain} from '../lib/forge/reactions.ts';
import {protectPlans} from './forge-protect.mjs';
import {defaultSign,repertoire,signIds} from '../lib/forge/schools.ts';
import {begin,enroll,step,frontOf,rewards,alive} from '../lib/forge/run.ts';
import {issue,resolve} from '../lib/forge/engine.ts';
import {choose} from '../lib/forge/ai.ts';
import {heroes,spells} from '../lib/forge/content.ts';
import assert from 'node:assert/strict';

const [seeds='FIRE,MOSS',sizes='1,2',styles='mixed',policy='draft',who='*',route='111111111',teammate='steezo',sign='comet']=process.argv.slice(2).filter(s=>!s.startsWith('--'));
const roster=Object.keys(heroes);
assert.ok(roster.includes(teammate),'Unknown teammate '+teammate);
const party=[teammate,...['steezo','s_wayne','treevor_mason','red_baron','oll_i','wa_bidi','ha_rekt'].filter(h=>h!==teammate)];
const schedule=['star','haara','net','lens','bell','boots','mail','cinder'];
// A paired benchmark needs exactly the same reserve in every run. When
// Haara leads, the ordinary roster guard omits a second Haara. Give only
// that synthetic reserve a local alias with identical mechanics. The
// production game and draft runs never admit duplicate recruits.
const twin='fixed_haara';
if(policy==='fixed')heroes[twin]=heroes.haara;
assert.ok(sign==='default'||sign==='legacy'||signIds.includes(sign));
const build=hero=>({hero,name:'',...(sign==='legacy'?{kit:heroes[hero].kit}:{sign:sign==='default'?defaultSign(hero):sign})});
function run(seed,size,style,id){
 const start=Date.now();
 let r=begin(seed,build(id),size>1);
 let signUses=0,companionUses=0,reads=0,retargets=0;
 const act=(seat,m)=>r=step(r,seat,{...m,floor:r.floor});
 if(size>1){
  for(const hero of party.slice(0,size-1))r=enroll(r,build(hero));
  // This paired comparator deliberately holds everyone on one route.
  act(0,{op:'mode',linked:false});act(0,{op:'start'});
 }
 const log=[],picks=[],totals={matches:{},echoes:0,infused:0,pickups:0,armedStrikes:0,borrowed:0,casts:0,guard:0,bend:0,strike:0,clash:0,burst:0,ko:0};
 for(let i=1;i<=9;i++){
  assert.equal(r.floor,i);assert.equal(r.phase,'map');
  for(const s of r.seats)act(s.seat,{op:'lock',lane:Number(route[i-1])});
  let f=frontOf(r,0),n=0;
  if(policy==='fixed'&&i>=3&&f.game&&size===1){
   assert.equal(alive(f.game,0).length,2,'Paired fixture lost its reserve');
  }
  while(f.game&&!f.game.winner){
   assert.ok(++n<=20);
   let plans=choose(f.game,'party',style);
   // Optional matched sign experiment. Only use information paid for by
   // the free Owl report. A scout may reveal that a planned hit would miss.
   if(process.argv.includes('--read')&&f.game.floor>2){
    for(const reader of f.game.units.filter(u=>u.hp>0&&u.sign==='owl'&&!u.signUsed&&u.seat>=0)){
     const rival=f.game.units.find(v=>v.hp>0&&v.seat<0&&!f.reports.some(o=>o.unit===v.id));
     if(!rival)break;
     act(reader.seat,{op:'read',unit:reader.id,target:rival.id,round:f.game.round});
     f=frontOf(r,0);reads++;
     if(reader.id==='p0')signUses++;else if(reader.id==='a0')companionUses++;
    }
    for(const report of f.reports.filter(o=>o.move)){
     const value=os=>resolve(f.game,[...os,...f.reports]).battle.units.reduce((n,u)=>n+(u.hp+(u.hp?2:0))*(u.seat<0?-1:1),0);
     for(const plan of plans)if(plan.spell&&spells[plan.spell].damage){
      const adjusted={...plan,aim:report.move};
      if(issue(f.game,adjusted))continue;
      const next=plans.map(p=>p===plan?adjusted:p);
      if(value(next)>value(plans)){plans=next;retargets++}
     }
    }
   }
   plans=protectPlans(f,plans,totals);
   for(const s of r.seats){
    const units=alive(f.game,s.seat);if(!units.length)continue;
    const orders=plans.filter(o=>units.some(u=>u.id===o.unit));
    act(s.seat,{op:'ready',round:f.game.round,orders});
   }
   f=frontOf(r,0);assert.equal(f.game.round,n+1);
   const {orders,events,before}=f.replay;
   for(const e of events)if(e.kind==='protect'){totals.protect=(totals.protect??0)+1;totals.shielded=(totals.shielded??0)+e.amount}
   for(const e of events)if(e.kind==='wake'){
    const k=before.units.find(u=>u.id===e.actor)?.seat>=0?'wakes':'rivalWakes';
    if(before.currents&&terrain(before.tiles.find(t=>same(t,e.from))).length===2){
     const team=k==='wakes'?'carried':'rivalCarried';
     totals[team]=(totals[team]??0)+1;
    }
    totals[k]=(totals[k]??0)+1;
   }
   for(const e of events)if(e.kind==='ring'||e.kind==='ringCharge'){
    const stat=e.kind==='ringCharge'?'linkCharges':before.units.find(u=>u.id===e.actor)?.seat>=0?'rings':'foeRings';
    totals[stat]=(totals[stat]??0)+1;
   }
   signUses+=events.filter(e=>e.kind==='sign'&&e.actor==='p0').length;
   companionUses+=events.filter(e=>e.kind==='sign'&&e.actor==='a0').length;
   totals.echoes+=events.filter(e=>e.kind==='echo').length;
   totals.infused+=orders.filter(o=>o.echo).length;
   totals.pickups+=events.filter(e=>e.kind==='pickup').length;
   totals.armedStrikes+=events.filter(e=>e.kind==='strike'&&e.elements?.length&&before.units.find(u=>u.id===e.actor)?.seat>=0).length;
   totals.borrowed+=orders.filter(o=>o.spell&&before.units.some(u=>u.seat>=0&&u.id===o.unit&&u.weapon&&!heroes[u.hero]?.elements.includes(spells[o.spell].element))).length;
   for(const o of orders.filter(o=>alive(before,0).some(u=>u.id===o.unit))){
    if(o.guard||o.action==='guard')totals.guard++;
    if(o.action==='strike')totals.strike++;
    if(o.action==='cast')totals.casts++;
    if(o.via)totals.bend++;
    if(o.spell?.startsWith('art_'))totals.burst++;
   }
   for(const e of events)if(e.kind==='surge'){
    const k=(before.units.find(u=>u.id===e.actor)?.seat>=0?'party ':'rival ')+e.text;
    totals.matches[k]=(totals.matches[k]??0)+1;
   }
   totals.clash+=events.filter(e=>e.kind==='clash').length;
   totals.ko+=before.units.filter(u=>u.seat>=0&&u.hp>0&&!f.game.units.find(a=>a.id===u.id).hp).length;
  }
  log.push([f.door.id,n,f.game?.winner??'camp']);
  if(r.phase==='won'||r.phase==='lost')break;
  if(policy==='fixed'){
   // An offline fixture. The early ally and all perk choices are kept
   // identical even when the ordinary draft does not contain them.
   const fixed=schedule[i-1];picks.push(fixed);
   for(const s of r.seats){
    if(i===2){
     const reserve=s.hero===fixed?twin:fixed;
     s.allies=[reserve];s.reserves={[reserve]:s.sign?repertoire(fixed):heroes[fixed].kit};
    }
    else s.perks.push(fixed);
    s.paths=f.door.paths;s.locked=false;s.routes.push(s.lane);delete s.lane;
   }
   r.floor++;r.fronts=[];r.phase='map';
  }else{
   const group=[];
   for(const s of r.seats){
    const list=rewards(r,s),p=list.find(x=>policy==='forms'?x.kind==='spell':x.kind!=='spell')??list[0];
    group.push(p.value);act(s.seat,{op:'prize',id:p.id,...(!s.sign?{slot:3}:{})});
   }
   picks.push(group);
  }
 }
 assert.ok(['won','lost'].includes(r.phase));
 if(r.partners&&policy!=='fixed')assert.equal(r.falls??0,totals.ko);
 console.log(JSON.stringify({seed,size,policy,style,sign,signUses,companionUses,reads,retargets,chosenSign:build(id).sign,id,teammate:size>1?teammate:undefined,log,picks,clear:r.phase==='won',floor:r.floor,turns:r.rounds,...totals,ms:Date.now()-start}));
}
for(const seed of seeds.split(','))for(const size of sizes.split(',').map(Number))for(const style of styles.split(','))
 for(const hero of who==='*'?roster:who.split(','))run(seed,size,style,hero);
