import test from 'node:test';
import assert from 'node:assert/strict';
import {hasAction,reopenOrder,shownAim,waitingLabel} from '../lib/tower-plan-ui.ts';
import {actionAP,staminaNext} from '../lib/tower-stamina.ts';
import type {Order,TeamPlan} from '../lib/tactics-v22.ts';

const move={q:1,r:-1},cast={q:0,r:2},hover={q:2,r:0},targets=[cast,hover];
const scroll:Order={unitId:'A',move,spellId:'water',cast,scroll:true};
const ally:Order={unitId:'B',guard:true};

test('changing a target preserves the move, other fighters, inventory choices and vote',()=>{
 const original:TeamPlan={orders:[scroll,ally],link:true,loadouts:[{unitId:'B',spells:['ice']}]};
 for(const action of [scroll,{unitId:'A',move,strike:'C'},{unitId:'A',move,guard:true}]){
  const plan={...original,orders:[action,ally]};
  const next=reopenOrder(plan,'A','action');
  assert.deepEqual(next,{...original,orders:[{unitId:'A',move},ally]});
  assert.equal(actionAP(next.orders[0]),0);
  assert.equal(hasAction(next.orders[0]),false);
  assert.deepEqual(reopenOrder(next,'A','move'),{...original,orders:[ally]});
  assert.equal(hasAction(plan.orders[0]),true);
 }
 assert.equal(actionAP(scroll),1);
});

test('a stationary cast can be retracted without leaving an empty order',()=>{
 assert.deepEqual(reopenOrder({orders:[{...scroll,move:undefined}]},'A','action'),{orders:[]});
 assert.deepEqual(reopenOrder({orders:[scroll,ally]},'A','move'),{orders:[ally]});
});

test('guidance holds a placed shot while the pointer moves, free aim follows only legal tiles',()=>{
 assert.deepEqual(shownAim('cast','water',true,scroll,hover,targets,true),cast);
 assert.deepEqual(shownAim('cast','water',true,scroll,hover,targets,false),hover);
 assert.deepEqual(shownAim('cast','water',true,scroll,move,targets,false),cast);
 assert.equal(shownAim('cast','water',true,undefined,move,targets,true),undefined);
 assert.equal(shownAim('cast','water',false,scroll,null,targets,true),undefined);
 assert.equal(shownAim('cast','ice',true,scroll,null,targets,true),undefined);
 assert.equal(shownAim('move','water',true,scroll,hover,targets,true),undefined);
 assert.equal(shownAim('cast','water',false,ally,hover,targets,true),undefined);
});

test('an aim suggestion is free and changing the order refunds only reserved AP',()=>{
 const fighter={championId:'oh_tipi',stamina:3};
 const step=1;
 const plan=reopenOrder({orders:[scroll]},'A','action');
 assert.equal(staminaNext(fighter,step+actionAP(scroll)),4);
 assert.equal(staminaNext(fighter,step+actionAP(plan.orders[0])),5);
 assert.equal(fighter.stamina,3);
});

test('only name automatic Guards for fighters who still need an action',()=>{
 assert.equal(waitingLabel(1,1),'');
 assert.equal(waitingLabel(0,2),'Guard all');
 assert.equal(waitingLabel(1,2),'1 will Guard');
 assert.equal(waitingLabel(1,3),'2 will Guard');
});
