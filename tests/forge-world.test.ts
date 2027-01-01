import test from 'node:test';
import assert from 'node:assert/strict';
import {heroes,spells,options,perks,bonds,supportPerk,imprints} from '../lib/forge/content.ts';
import {battle,doors,prizes,face} from '../lib/forge/world.ts';
import {dist,key,dirs,elements,at,type Squad,type Battle,type Tile} from '../lib/forge/model.ts';
import {attackBonus,guardBonus,pushBonus,reachBonus,stepBonus,arrivalElement} from '../lib/forge/traits.ts';
import {issue,resolve} from '../lib/forge/engine.ts';
import {choose} from '../lib/forge/ai.ts';
import {PLAYABLE_CHAMPIONS} from '../lib/roster-v13.ts';
import {CREATURES} from '../lib/campaign-creatures-v20.ts';
import {getSignature} from '../lib/spells-v20.ts';

const solo=(hero='oh_tipi',seat=0):Squad=>({hero,seat,kit:heroes[hero].kit.slice(),allies:[],perks:[]});
const team=Object.keys(heroes).slice(0,8).map((id,i)=>solo(id,i));
const centre=(floor:number,seed='FIRE')=>doors(seed,floor).find(d=>d.lane===1)!;

test('all 33 original identities retain schools and signatures with two early attacking elements',()=>{
  const roster=Object.values(heroes);
  assert.equal(roster.length,39);
  for(const column of ['trait','passive','role','signature'] as const)assert.equal(new Set(roster.map(c=>c[column])).size,roster.length);
  for(const old of PLAYABLE_CHAMPIONS){
    const c=heroes[old.id],special=spells[c.signature];
    assert.equal(c.name,old.name);
    assert.equal(c.race.toLowerCase(),old.race);
    assert.deepEqual([...c.elements].sort(),old.id==='oh_tipi'?['air','water']:Object.keys(old.affinities).sort());
    assert.equal(c.elements[0],old.element);
    assert.equal(special.name,getSignature(c.id).name);
    assert.equal(special.element,old.element);
    assert.equal(special.signature,true);
    assert.equal(new Set(c.kit).size,4);
    const pool=options(c.id);
    assert.equal(new Set(pool).size,6);
    assert.deepEqual(pool.slice(0,4),c.kit);
    assert.ok(pool.every(s=>!spells[s].signature&&c.elements.includes(spells[s].element)));
    const opening=c.kit.slice(0,2).map(id=>spells[id]);
    assert.ok(opening.every(s=>s.damage>0&&s.range>=3&&s.ap===2));
    assert.notEqual(opening[0].element,opening[1].element);
    assert.ok(!!perks[supportPerk(c.id)]);
  }
  for(const element of elements){
    assert.equal(Object.values(spells).filter(s=>!s.signature&&s.element===element).length,4);
    assert.ok(CREATURES.some(c=>c.id==='creature-'+element+'-'+bonds[element]));
  }
});

test('each early choice respects kit and school, three recruits teach three different reactions',()=>{
  for(const [seat,profile] of Object.values(heroes).entries()){
    const s=solo(profile.id,seat%8);
    for(let i=1;i<9;i++){
      const d=centre(i);
      const offers=prizes('FIRE',d,s);
      assert.equal(offers.length,3);
      assert.equal(new Set(offers.map(v=>v.value)).size,3);
      assert.deepEqual(offers,prizes('FIRE',d,structuredClone(s)));
      if(i===2){
        assert.ok(offers.every(p=>p.kind==='hero'&&p.value!==s.hero));
        assert.equal(new Set([...offers.map(p=>heroes[p.value].elements[0]),profile.elements[0]]).size,4);
        s.allies=[offers[0].value];
      }else{
        assert.ok(offers.every(p=>p.kind==='spell'
          ?profile.elements.includes(spells[p.value].element)&&!s.kit.includes(p.value)
          :p.kind==='perk'&&!s.perks.includes(p.value)&&perks[p.value]));
        s.perks.push(offers.find(p=>p.kind==='perk')!.value);
      }
    }
    assert.equal(prizes('FIRE',centre(9),s).length,0);
  }
});

function assertGeometry(b:Battle){
  const grid=new Map(b.tiles.map(t=>[key(t),t]));
  assert.equal(grid.size,b.tiles.length);
  const deployed=new Set(b.units.map(key));
  assert.equal(deployed.size,b.units.length);
  const empty=(t:Tile|undefined):t is Tile=>!!t&&t.ground!=='tree'&&t.ground!=='wall';
  const neighbors=(t:Tile)=>dirs.map(p=>grid.get((t.q+p.q)+','+(t.r+p.r))).filter(empty).filter(n=>n.height<=t.height+1);
  const queue=[grid.get(key(b.units[0]))!],seen=new Set(queue.map(key));
  for(const t of queue)for(const n of neighbors(t))if(!seen.has(key(n))){queue.push(n);seen.add(key(n));}
  for(const u of b.units){
    const t=grid.get(key(u));
    assert.ok(empty(t)&&!t.field&&seen.has(key(u)));
    assert.ok(neighbors(t).some(n=>!deployed.has(key(n))));
    assert.ok(heroes[u.hero]);
    assert.ok(u.spells.every(s=>spells[s]));
    if(u.creature)assert.ok(CREATURES.some(c=>c.id===u.creature&&c.name===u.name&&face(u.creature!).name===u.name));
  }
}
test('nine floors reconnect. Eight seats share the same legal geography, opposition and prizes as one',()=>{
  const provinces=new Set<string>(),foes=new Set<string>(),geometry=new Set<string>();
  for(const seed of ['FIRE','MOSS','DEW','EGG','INK','SALT','WIND','EMBER','Z7','COPPER']){
    let paths=[0,1,2];
    for(let i=1;i<=9;i++){
      const map=doors(seed,i);
      assert.deepEqual(doors(seed,i),map);
      assert.deepEqual(map.map(d=>d.lane),paths);
      assert.equal(new Set(map.map(d=>d.theme)).size,map.length);
      assert.ok(map.every(d=>i===9?!d.paths.length:d.paths.includes(1)));
      paths=[...new Set(map.flatMap(d=>d.paths))].sort();
      for(const d of map){
        provinces.add(d.theme);
        assert.equal(d.floor,i);
        assert.ok(d.lane!==1||d.kind!=='camp');
        if(d.kind==='camp'){
          assert.throws(()=>battle(seed,d,[team[0]]));continue;
        }
        const one=battle(seed,d,[team[0]]),eight=battle(seed,d,team.slice().reverse());
        assert.deepEqual(one.tiles,eight.tiles);
        assert.deepEqual(one.units.filter(u=>u.seat===-1),eight.units.filter(u=>u.seat===-1));
        assert.deepEqual(eight.units.map(u=>u.id),team.map(s=>'p'+s.seat).concat(d.enemies.map((_,j)=>'e'+j)));
        assertGeometry(eight);
        assert.equal(one.units[0].spells.length,i<=2?i:5);
        for(const e of d.enemies)foes.add(e);
        geometry.add(JSON.stringify(one.tiles));
      }
    }
  }
  assert.equal(provinces.size,8);
  assert.ok(foes.size>45);
  assert.ok(geometry.size>130);
});

test('switching and splitting retain a companion kit. A shared room gives only the elemental bond',()=>{
  const roster={...solo('steezo',6),allies:['oh_tipi'],reserves:{oh_tipi:['jet','ash','tide','freeze']}};
  const only=battle('FIRE',centre(4),[roster]);
  assert.deepEqual(only.units[1].spells,[...roster.reserves.oh_tipi,heroes.oh_tipi.signature]);
  const together=battle('FIRE',centre(4),[roster,team[1]]);
  assert.ok(!together.units.some(u=>u.id==='a6'));
  assert.ok(together.units.find(u=>u.id==='p6')!.perks.includes(supportPerk('oh_tipi')));
  assert.deepEqual(roster.perks,[]);
  assert.deepEqual(together,battle('FIRE',centre(4),[team[1],roster]));
});

test('the first FIRE interception happens in the actual deployment, then gives a clean landing',()=>{
  const b=battle('FIRE',centre(1),[solo()]);
  const enemy=b.units[1];
  assert.equal(enemy.creature,'creature-fire-cinder');
  const shot={unit:'p0',action:'cast' as const,spell:'jet',aim:at(enemy)};
  assert.equal(issue(b,shot),undefined);
  const turn=resolve(b,[shot,...choose(b,'foes')]);
  assert.ok(turn.events.some(e=>e.kind==='clash'&&e.elements?.includes('water')&&e.elements.includes('fire')));
  assert.deepEqual(turn.battle.units.map(u=>u.hp),b.units.map(u=>u.hp));
  const reply=resolve(turn.battle,[shot,...choose(turn.battle,'foes')]);
  assert.ok(reply.battle.units[1].hp<enemy.hp);
  assert.equal(dist(b.units[0],enemy),4);
});

test('passive skills and bonds affect their intended tactical contexts without affecting enemies',()=>{
  const g=battle('FIRE',centre(4),[{...solo('steezo'),perks:['pebble','pip','star','satchel']}]);
  const [u,v]=g.units;
  assert.equal(u.hp,heroes.steezo.hp+2);assert.equal(u.charge,1);
  assert.deepEqual(u.status,{ward:2,haste:2});
  assert.equal(attackBonus(u,v,g,spells.ember),0);
  assert.equal(attackBonus(u,v,g,spells.ember,{q:0,r:1}),1);
  u.trait='pah_ulusz';v.hp=1;assert.equal(attackBonus(u,v,g,spells.shade),1);
  u.trait='oll_i';assert.equal(attackBonus(u,v,g,undefined),1);
  assert.equal(attackBonus(u,v,g,spells.stone),0);
  u.trait='oh_tipi';assert.equal(stepBonus(u,{...u,ground:'water',height:0}),1);
  u.trait='juul_i_yaina';v.status.wet=1;assert.equal(pushBonus(u,v,g),1);
  u.trait='grimm_bow';u.hp=1;assert.equal(guardBonus(u,g),1);
  u.trait='leaf_hidden';assert.equal(reachBonus(u,{...u,ground:'grass',height:0}),1);
  assert.deepEqual(v.perks,[]);
});

test('elite rewards can add all six elements and never force a second imprint on the player',()=>{
  const elite=doors('FIRE',4).find(d=>d.kind==='elite')!;
  const seat=solo();
  assert.ok(imprints.includes(prizes('FIRE',elite,seat)[0].value));
  const b=battle('FIRE',elite,[seat]),u=b.units[0];
  u.status={ward:1,wet:1};u.hp=1;
  for(const [index,id] of ['coal','bottle','drum','quill','halo','fang'].entries()){
    const element=elements[index],spell=id==='quill'?spells.current:spells.gust;
    u.perks=[id];
    assert.equal(arrivalElement(u,spell,{...u,ground:'grass',height:1},{q:0,r:0}),element);
    assert.ok(!prizes('FIRE',elite,{...seat,perks:[id]}).some(p=>imprints.includes(p.value)));
  }
});

test('Live coal turns a bent Jet into steam at landing but not during an interception',()=>{
  const b=battle('FIRE',centre(1),[{...solo(),perks:['coal']}]);
  const via={q:-1,r:1};
  const shot={unit:'p0',action:'cast' as const,spell:'jet',aim:at(b.units[1]),via};
  assert.equal(issue(b,shot),undefined);
  const landing=resolve(b,[shot]);
  assert.deepEqual(landing.battle.tiles.find(t=>key(t)===key(shot.aim))?.field,['fire','water']);
  b.units[1].spells=['stone'];
  const counter={unit:'e0',action:'cast' as const,spell:'stone',aim:at(b.units[0]),via};
  assert.equal(issue(b,counter),undefined);
  const caught=resolve(b,[shot,counter]);
  assert.deepEqual(caught.events.find(e=>e.kind==='clash')?.elements,['water','earth']);
});

test('concentrated trades never leave a full inventory with a dead prize',()=>{
  const receiver={...solo(),perks:Object.keys(perks)};
  for(const d of doors('FIRE',6)){
    const offers=prizes('FIRE',d,receiver);
    assert.equal(new Set(offers.map(p=>p.id)).size,3);
    assert.ok(offers.every(p=>p.kind==='spell'&&spells[p.value]&&!receiver.kit.includes(p.value)));
  }
});
