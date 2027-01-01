import test from 'node:test';
import assert from 'node:assert/strict';
import {battleSound} from '../app/forge/board-sound.ts';
import {windup,flight} from '../app/forge/projection.ts';
import type {Beat} from '../lib/forge/model.ts';

// Record source start/stop times without an audio device.
function listen(t:{after:(f:()=>void)=>void}){
 const log:{at:number;end:number;rough:boolean}[]=[];
 const knob={value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){},cancelScheduledValues(){}};
 class Mixer {
  state='running';currentTime=1;sampleRate=48000;
  createGain(){return {gain:knob,connect(){}}}
  createBuffer(){return {duration:.32,getChannelData:()=>new Float32Array(16)}}
  createBiquadFilter(){return {frequency:knob,Q:knob,connect(){}}}
  source(rough:boolean){
   const entry={at:0,end:0,rough};
   return {frequency:knob,connect(){},start(at:number){entry.at=at;log.push(entry)},stop(end:number){entry.end=end}};
  }
  createBufferSource(){return this.source(true)}
  createOscillator(){return this.source(false)}
  async close(){}
 }
 for(const [key,value] of [['window',{AudioContext:Mixer}],['AudioContext',Mixer]] as const){
  const prior=Object.getOwnPropertyDescriptor(globalThis,key);
  Object.defineProperty(globalThis,key,{value,configurable:true});
  t.after(()=>{if(prior)Object.defineProperty(globalThis,key,prior);else Reflect.deleteProperty(globalThis,key)});
 }
 const sound=battleSound();
 t.after(sound.close);
 return {log,sound};
}
const shot:Beat={phase:'cast',kind:'cast',actor:'a',to:{q:0,r:0},elements:['water']};
const steam:Beat={...shot,phase:'impact',kind:'clash',actor:'b',target:'a',time:.46,elements:['fire','water']};

test('one selected interception matches the visual clock and cannot reappear after Skip',t=>{
 const {sound,log}=listen(t);
 const crowd=[...Array<Beat>(8).fill(shot),...Array<Beat>(4).fill({...steam,actor:'c',target:'d',time:.25}),steam];
 sound.cue('cast',crowd,1,'a');
 assert.equal(log.length,0);
 sound.unlock();
 for(const speed of [.65,1,1.6]){
  log.length=0;sound.cue('cast',crowd,speed,'a');
  const contact=1+(windup+flight*steam.time!)/speed/1000;
  assert.equal(log.length,5);
  assert.deepEqual(log.filter(x=>Math.abs(x.at-contact)<1e-6).map(x=>x.rough),[false,true]);
  sound.silence();sound.silence();
  assert.ok(log.every(x=>x.end===1));
 }
});

test('pause, unmute and speed changes retime the pending interception without a second launch',t=>{
 const {sound,log}=listen(t);
 const events=[shot,steam],meeting=windup+flight*steam.time!;
 sound.unlock();
 sound.cue('cast',events,1,'a');
 sound.silence();
 assert.ok(log.every(e=>e.end===1));
 log.length=0;
 sound.followCast(events,1,'a',510);
 const normal=log.slice();
 assert.equal(normal.length,3);
 assert.ok(Math.abs(normal[1].at-(1+(meeting-510)/1000))<1e-6);
 sound.followCast(events,1,'a',520);
 assert.equal(log.length,3);
 sound.followCast(events,1.6,'a',610);
 assert.ok(normal.every(e=>e.end===1));
 assert.equal(log.length,6);
 assert.ok(Math.abs(log[4].at-(1+(meeting-610)/1600))<1e-6);
 sound.silence();
 sound.followCast(events,1,'a',meeting+1);
 assert.equal(log.length,6);
});

test('a stopped strike sounds different from damage and an unused shield plays once',t=>{
 const {sound,log}=listen(t);sound.unlock();
 const strike={...shot,kind:'strike'};
 sound.cue('impact',[strike,{...steam,kind:'blocked'}],1);
 assert.deepEqual(log.map(s=>s.rough),[false]);
 log.length=0;sound.cue('impact',[strike,{...steam,kind:'hit'}],1);
 assert.deepEqual(log.map(s=>s.rough),[false,true]);
 log.length=0;
 const aid=[{...shot,kind:'aid'},{...steam,kind:'aid'}];
 sound.cue('cast',aid,1);sound.cue('impact',aid,1);
 assert.equal(log.length,1);
});
