import test from 'node:test';
import assert from 'node:assert/strict';
import {annotate,guideTerms,searchGuide,terms,wordTip} from '../app/forge/terms.ts';
import {moveTip,moveBill} from '../app/forge/movement.ts';
import {previewEquip,previewTrade} from '../app/forge/loadout.ts';
import {begin,enroll,step} from '../lib/forge/run.ts';
import {elements,type Fighter,type Battle,type Tile} from '../lib/forge/model.ts';
import {reaction,statusTips} from '../lib/forge/reactions.ts';
import {matches} from '../lib/forge/matches.ts';
import {cost,walks,tileMap} from '../lib/forge/geometry.ts';

test('Look up a short term, a retired term, a match and all fifteen pairs without rewriting the text',()=>{
 const entries=Object.entries({...terms,...guideTerms});
 for(const [query,result] of Object.entries({effort:'Steps',ap:'AP',HP:'HP','action points':'AP',flood:'Water',step:'Steps',Move:'Move',spring:'Spring'})){
  assert.equal(searchGuide(entries,query)[0][0],result);
 }
 assert.equal(searchGuide([['Splash','Fire'],['Prepare','map'],['AP','points']],'ap').length,1);
 for(const [i,e] of elements.entries()){
  assert.equal(wordTip(matches[e].name),matches[e].detail);
  for(const z of elements.slice(i+1)){
   const mix=reaction([e,z]);
   assert.ok(wordTip(mix.name)?.includes(' + '),mix.name);
   assert.equal(searchGuide(entries,mix.name)[0][0],mix.name);
  }
 }
 const text='The current plan makes Current. 2 steps, then 1 step. Steam blocks the hit.';
 const parts=annotate(text);
 assert.equal(parts.map(p=>p.value).join(''),text);
 assert.deepEqual(parts.flatMap(p=>p.detail?[p.name]:[]),['Current','Steps','Steam']);
 assert.doesNotMatch(JSON.stringify([terms,guideTerms,statusTips]),/effort/i);
});

function lane(){
 const u:Fighter={id:'p0',q:0,r:0,hp:8,maxHp:8,charge:0,name:'Pilot',hero:'oh_tipi',
  status:{},perks:[],seat:0,trait:'',spells:['jet']};
 const tiles:Tile[]=Array.from({length:7},(_,q)=>({q,r:0,height:0,ground:'grass'}));
 const b:Battle={title:'Test',theme:'garden',floor:3,seed:'TIDE',round:2,tiles,units:[u]};
 const bill=(to:number)=>{
  const w=walks(b,u).get(to+',0')!;
  assert.equal(cost(b,{unit:u.id,move:tiles[to]}),w.cost);
  return moveBill(tileMap(b),tiles[0],w);
 };
 return {u,tiles,bill,b};
}
test('Quoted AP includes the entire route and respects the selected champion’s step limits',()=>{
 const {tiles,u,bill,b}=lane();
 assert.equal(bill(1),'1 AP · 1 step');
 tiles[1].ground='water';
 assert.equal(bill(2),'2 AP · 3 steps · 1 extra for Flood');
 u.status.haste=1;
 assert.match(moveTip(u,tiles[0]),/up to 3 steps/);
 assert.equal(bill(2),'1 AP · 3 steps · 1 extra for Flood');
 tiles[1].field=['water','earth'];tiles[1].height=1;
 assert.equal(bill(2),'2 AP · 5 steps · 2 extra for Mud · 1 extra uphill');
 assert.equal(walks(b,u,1).has('2,0'),false);
 tiles[1].field=['fire','water'];
 assert.equal(bill(2),'1 AP · 3 steps · 1 extra uphill');
 u.status.root=1;
 assert.equal(walks(b,u).size,0);
 assert.match(moveTip(u,tiles[0]),/Root/);
});
test('Connected ice is one step, even across a raised segment',()=>{
 const {tiles,bill}=lane();
 for(let i=1;i<=4;i++)tiles[i].ground='ice';
 tiles[2].height=1;
 assert.equal(bill(4),'1 AP · 1 step · Ice saves 3');
 assert.equal(bill(5),'1 AP · 2 steps · Ice saves 3');
});
test('Gift and equip previews use the actual non-stacking bonus, even on a reunion',()=>{
 const build=(hero:string)=>({hero,name:'',sign:'comet' as const});
 const r=step(enroll(begin('TIDE',build('oh_tipi'),true),build('steezo')),0,{op:'start',floor:1});
 r.floor=8;
 for(const s of r.seats){s.routes=[1,1,1,1,1,1,s.seat];s.lane=1}
 const me=r.seats[0];
 me.weapons=['trident','bow','maul'];me.hands={oh_tipi:'trident'};
 const gift=()=>previewTrade(r,{from:0,to:1,weapon:'bow'})[0].changes[0].hp;
 assert.equal(gift(),-4);
 assert.equal(previewEquip(r,me,me.hero,null)[0].hp,-4);
 for(const s of r.seats)s.reserveReady=true;
 assert.equal(gift(),-2);
 assert.equal(previewEquip(r,me,me.hero,null)[0].hp,-2);
 assert.equal(me.weapons.length,3);
});
