import assert from 'node:assert/strict';
import test from 'node:test';
import {interceptionPoint} from '../app/forge/field-hud.ts';
import {flightPath,geometry,lift,world} from '../app/forge/projection.ts';
import {type Battle,type Beat} from '../lib/forge/model.ts';

test('raised countershot preview and playback converge before the field settles',()=>{
 const room:Battle={seed:'TIDE',round:2,floor:6,theme:'tide',title:'Ford',units:[],
  tiles:[{q:0,r:0,height:2,ground:'stone'},{q:2,r:0,height:0,ground:'grass'}]};
 const g=geometry(room);
 const a:Beat={phase:'cast',kind:'cast',actor:'a',from:{q:-2,r:0},to:{q:.21,r:0},area:[],time:.61};
 const z:Beat={...a,actor:'z',from:{q:3,r:0},via:{q:1,r:-1},to:{q:.39,r:0}};
 const clash:Beat={phase:'impact',kind:'clash',actor:'a',target:'z',to:{q:0,r:0},time:.61};
 const field=[a,z,clash];
 const hit=interceptionPoint(g,a,field)!;
 assert.equal(hit.y,-2*lift);
 assert.ok(Math.abs(hit.x-world({q:.3,r:0}).x)<1e-6);
 assert.deepEqual(interceptionPoint(g,z,field),hit);
 assert.deepEqual(interceptionPoint(g,a,[...field].reverse()),hit);
 assert.deepEqual(flightPath(g,a,hit)(.61),flightPath(g,z,hit)(.61));
 assert.equal(interceptionPoint(g,{...a,time:.54},field),undefined);
 assert.equal(interceptionPoint(g,{...a,area:[a.from!]},field),undefined);
 // A third shot at the same instant must choose its own meeting even
 // when a separate collision was recorded first on the other side.
 const other={...clash,actor:'f',target:'g',to:{q:2,r:0}};
 assert.deepEqual(interceptionPoint(g,{...z,actor:'c'},[other,...field]),hit);
});
