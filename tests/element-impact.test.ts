import assert from 'node:assert/strict';
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {IMPACT_HOLDS,impactArt} from '../lib/impact-art.ts';
import {actorClock,RELEASE_COLUMN,routeGait} from '../lib/actor-clock.ts';
import {CAST_ANTICIPATION_MS,PHASE_MS} from '../lib/feedback-v16.ts';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import type {SimEvent} from '../lib/tactics-v16.ts';

test('the six playable impact strips match every pixel of their editable Pixel Forge layers',()=>{
 const script=fileURLToPath(new URL('../scripts/import-impact.mjs',import.meta.url));
 execFileSync(process.execPath,['--experimental-strip-types',script,'--check']);
});

test('the impact strip honours the authored holds and has a still for reduced motion',()=>{
 const css=readFileSync(new URL('../app/components/element-spectacle-v16.css',import.meta.url),'utf8');
 const duration=IMPACT_HOLDS.reduce((a,b)=>a+b,0);
 assert.ok(css.includes('animation:hex-impact-strip '+duration+'ms steps(1,end) var(--px-impact-delay,'+PHASE_MS.impact+'ms)'));
 const frames=css.split('@keyframes hex-impact-strip{')[1].split('\n}')[0];
 const steps=[...frames.matchAll(/([\d.]+)%\{transform:translateX\((-?\d+)(?:px)?\)/g)];
 let at=0;
 for(const [col,hold] of IMPACT_HOLDS.entries()){
  assert.equal(Math.round(Number(steps[col][1])*duration/100),at);
  assert.equal(Number(steps[col][2]),col?-col*32:0);
  at+=hold;
 }
 assert.match(frames,/100%\{[^}]*opacity:0/);
 assert.match(css,/\.hex-impact image\{animation:none!important;transform:translateX\(-64px\)!important/);
});

test('one burst for a shared centre, advanced art before basic, with distinct aim and collision outcomes',()=>{
 const at={q:1,r:-2},rim={q:2,r:-2};
 const jet={event:{kind:'cast',text:'',to:at},spell:{element:'water'}} as const;
 const ice={event:{kind:'cast',text:'',to:at},spell:{element:'water',branch:'Ice'}} as const;
 const ember={event:{kind:'cast',text:'',to:at},spell:{element:'fire'}} as const;
 for(const casts of [[ice,jet],[jet,ice]]){
  const {centers}=impactArt(casts,[],[],[]);
  assert.deepEqual([...centers.values()],[ice.event]);
  assert.equal(centers.get('1,-2'),ice.event);
 }
 const mist:SimEvent={kind:'reaction',terrain:'steam',elements:['fire','water'],text:'',...at};
 const regions=[{id:'puddle',cells:[at,rim]},{id:'pond',cells:[{q:7,r:2}]}];
 const result=impactArt([jet,ember],[{...mist,...rim},mist],[rim],regions);
 assert.equal(result.accents.get('1,-2'),mist,'the actual aim outranks a splash at a fighter');
 assert.equal(result.centers.size,0,'no duplicate bursts under Steam');
 const distant={...mist,q:7,r:2};
 const stopped=impactArt([],[mist,{...mist,kind:'clash',meeting:at},distant],[],regions);
 assert.deepEqual([...stopped.accents.values()],[distant],'an interception only suppresses its own field accent');
});

test('all champions finish a crossing on a planted pose and hold a visible release without delaying the shot',()=>{
 const rhythms=new Set();
 for(const {id} of PLAYABLE_CHAMPIONS){
  let prior=0;
  for(let distance=1;distance<=9;distance++){
   const gait=routeGait(id,distance,PHASE_MS.cast);
   assert.ok(gait.cycles>=prior&&gait.cycles<=5);
   assert.equal(gait.duration*gait.cycles,PHASE_MS.cast);
   assert.equal(gait.secondFoot,gait.duration/2);
   prior=gait.cycles;
  }
  const {frames}=actorClock(id,'cast',CAST_ANTICIPATION_MS);
  assert.equal(frames[RELEASE_COLUMN].at,CAST_ANTICIPATION_MS);
  assert.ok(frames.every((f,i)=>!i||f.at-frames[i-1].at>=20),id+' clips a cel at normal speed');
  assert.ok(frames[RELEASE_COLUMN+1].at-CAST_ANTICIPATION_MS>45);
  rhythms.add(frames.map(f=>f.at).join('/'));
 }
 assert.ok(rhythms.size>15);
 assert.ok(routeGait('wa_bidi',3,PHASE_MS.cast).cycles>routeGait('treevor_mason',3,PHASE_MS.cast).cycles);
});
