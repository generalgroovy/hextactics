import assert from 'node:assert/strict';
import test from 'node:test';
import {arenaResolutionSlice} from '../lib/arena-resolution-v18.ts';
import type {SimEvent} from '../lib/tactics-v16.ts';

const event=(kind:SimEvent['kind'],text:string,extra:Partial<SimEvent>={}):SimEvent=>({kind,text,...extra});

test('arena phase readout follows the visible playback clock through contact, terrain, and results',()=>{
 const events=[
  event('move','Oh Tipi moved'),
  event('cast','Water spell released'),
  event('clash','Water and fire met',{flightFraction:.5}),
  event('reaction','Steam formed'),
  event('surface','Steam covers the landing',{terrain:'steam'}),
  event('damage','Steezo took 2 damage',{amount:2}),
  event('defeat','Steezo was defeated'),
  event('score','Treevor scored',{amount:1}),
 ];

 assert.deepEqual(arenaResolutionSlice(events,'move').all.map(item=>item.text),['Oh Tipi moved']);
 assert.deepEqual(arenaResolutionSlice(events,'cast').all.map(item=>item.text),['Water spell released','Water and fire met']);
 assert.deepEqual(arenaResolutionSlice(events,'impact').all.map(item=>item.text),['Steam formed','Steam covers the landing']);
 assert.deepEqual(arenaResolutionSlice(events,'settle').all.map(item=>item.text),['Steezo took 2 damage','Steezo was defeated','Treevor scored']);
});

test('arena excerpt prioritizes decisive events but preserves their visible sequence and retains the full phase log',()=>{
 const events=[
  event('damage','First hit',{amount:1}),
  event('defeat','A fighter fell'),
  event('score','A spring scored',{amount:1}),
  event('heal','A fighter recovered',{amount:1}),
 ];
 const result=arenaResolutionSlice(events,'settle',2);
 assert.deepEqual(result.visible.map(item=>item.text),['A fighter fell','A spring scored']);
 assert.deepEqual(result.all.map(item=>item.text),events.map(item=>item.text));
 assert.equal(result.hidden,2);
 assert.equal(arenaResolutionSlice(events,'settle',0).visible.length,0);
});

test('empty phases stay empty and event order is stable when playback times match',()=>{
 const events=[event('cast','First cast'),event('fizzle','Second action fizzled'),event('guard','Third action guarded')];
 assert.deepEqual(arenaResolutionSlice(events,'move').all,[]);
 assert.deepEqual(arenaResolutionSlice(events,'cast').all.map(item=>item.text),['First cast','Second action fizzled','Third action guarded']);
});

test('exchange review can surface decisive events from every playback phase',()=>{
 const events=[event('move','A fighter moved'),event('cast','A spell launched'),event('reaction','Steam formed'),event('surface','The field spread'),event('damage','A rival was hurt'),event('defeat','A rival fell')];
 const review=arenaResolutionSlice(events,'all',4);
 assert.equal(review.scope,'exchange');
 assert.deepEqual(review.visible.map(item=>item.text),['Steam formed','The field spread','A rival was hurt','A rival fell']);
 assert.deepEqual(review.all.map(item=>item.text),events.map(item=>item.text));
 assert.equal(review.hidden,2);
});
