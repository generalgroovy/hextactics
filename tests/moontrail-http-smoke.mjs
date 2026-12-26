// Local integration fixture for the built Worker and migrated D1. No test
// endpoints or seeded database rows. Each seat can only submit its own move.
import assert from 'node:assert/strict';
import {parseTile} from '../lib/board-labels-v17.ts';
import {roundStamp,pathPicker} from '../lib/moontrail-room.ts';
import {startTrail,trailTurn,takeTrail,trailFinished} from '../lib/moontrail.ts';

// Each line is a simultaneous round, given as landing, spell and target.
// "-" is stay or no target. Take the high road after every victory.
const route=[
  [
    ['- signature E6','- signature F6'],
    ['D6 radiant_bolt F6','E4 ember E6'],
    ['F7 guard -','- radiant_bolt E6'],
    ['E5 stone E7','- backdraft E7'],
  ],
  [
    ['D6 stone I5','D7 ember G5'],
    ['F6 signature F6','- signature G6'],
    ['E6 radiant_bolt G6','G8 radiant_bolt G5'],
    ['D6 stone G6','D4 radiant_bolt F5'],
    ['E6 radiant_bolt F5','E4 radiant_bolt F5'],
    ['F5 gust G5','F6 signature F3'],
    ['E5 signature E6','- radiant_bolt G5'],
    ['F5 radiant_bolt E6','- ember E6'],
  ],
  [
    ['D6 stone G5','D7 backdraft G5'],
    ['F6 signature F5','E6 signature G4'],
    ['E7 guard -','D6 radiant_bolt F5'],
    ['- stone G5','E6 ember G5'],
  ],
  [
    ['D6 stone G4','D7 backdraft G4'],
    ['F6 radiant_bolt F5','E7 signature G5'],
    ['E6 signature G6','D6 radiant_bolt F5'],
  ],
  [
    ['E6 radiant_bolt I5','D6 backdraft I7'],
    ['- radiant_bolt G6','E5 ember G6'],
    ['- radiant_bolt F5','- radiant_bolt G6'],
    ['F6 stone F7','D6 radiant_bolt F5'],
    ['E6 gust D7','E5 backdraft D7'],
    ['- radiant_bolt F5','D6 radiant_bolt F7'],
  ],
];
const port=Number(process.argv[2]??8790);
assert.ok(Number.isInteger(port)&&port>0&&port<65536);
const base='http://127.0.0.1:'+port;
const newSeat=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
const seats=[newSeat(),newSeat(),newSeat()];
const pair=['anh_kaah','crokeh_taas'];
async function request(seat,body,status=200){
  const res=await fetch(base+'/api/moontrail',{
    method:'POST',redirect:'error',headers:{Origin:base,'Content-Type':'application/json',Authorization:'Bearer '+seats[seat]},
    body:JSON.stringify(body)
  });
  const reply=await res.json();
  assert.equal(res.status,status,reply.message??body.action);
  assert.ok(!('keys' in reply) && seats.every(key=>!JSON.stringify(reply).includes(key)));
  return reply;
}
const {code}=await request(0,{action:'create',pair,seed:'MOON',camp:'together'});
assert.equal((await fetch(base+'/?party='+code)).status,200);
let room=await request(1,{action:'join',code});
await request(2,{action:'join',code},409);
const read=seat=>request(seat,{action:'read',code});
const send=(seat,action,extra={})=>request(seat,{code,action,stamp:roundStamp(room),...extra});
const clean=value=>JSON.parse(JSON.stringify(value));
let solo=startTrail('MOON',pair);
let rounds=0;
for(const [floor,fight] of route.entries()){
  if(floor){
    const lead=pathPicker(solo);
    assert.ok(!room.scouts);
    const discovery=await send(lead,'scout',{side:0});
    assert.equal(discovery.scouts[lead],0);
    const partner=await read(1-lead);
    assert.deepEqual(partner.scouts,discovery.scouts);
    assert.equal((await send(1-lead,'scout',{side:0})).scouts[1-lead],null);
    assert.equal((await send(1-lead,'scout',{side:1})).scouts[1-lead],1);
    const waiting=await send(1-lead,'path',{side:1,slot:null});
    assert.equal(waiting.votes[1-lead].side,1);
    assert.deepEqual(waiting.trail,clean(solo));
    room=await send(lead,'path',{side:0,slot:null});
    assert.equal(room.scouts,undefined);
    assert.deepEqual(room.votes,[null,null]);
    solo=takeTrail(solo,0);
  }
  assert.deepEqual(room.trail,clean(solo));
  for(const plan of fight){
    const orders=plan.map((command,i)=>{
      const [to,spell,aim]=command.split(' ');
      const unit=solo.battle.units[i];
      const position=label=>{
        const tile=parseTile(label,solo.battle.boardRadius);
        assert.ok(tile,'Unknown tile '+label);
        return tile;
      };
      return {unitId:unit.id,...(to==='-'?{}:{move:position(to)}),
        ...(spell==='guard'?{guard:true}:{spellId:spell==='signature'?'signature_'+unit.championId:spell,cast:position(aim)})};
    });
    const commit=i=>send(i,'play',{plan:{orders:[orders[i]]}});
    if(!rounds){
      // Try both plans in the invitation first. Neither player has locked.
      await Promise.all(orders.map((order,i)=>send(i,'draft',{seq:1,plan:{orders:[order]}})));
      const proposed=await read(0);
      assert.deepEqual(proposed.drafts.map(d=>d.order),orders);
      assert.deepEqual(proposed.orders,[null,null]);
      assert.equal(proposed.trail.battle.round,1);
      assert.deepEqual((await request(1,{action:'join',code})).drafts,proposed.drafts);
      await send(0,'mark',{q:0,r:0});
      assert.deepEqual((await read(1)).marks,[{q:0,r:0},null]);
      await commit(1);
      assert.equal((await read(0)).orders[1].spellId,'signature_crokeh_taas');
      await send(1,'undo');
      assert.deepEqual((await read(0)).orders,[null,null]);
    }
    await Promise.all([commit(0),commit(1)]);
    solo=trailTurn(solo,{orders});
    room=await read(rounds++%2);
    assert.deepEqual(room.trail,clean(solo),'Local/online mismatch on turn '+rounds);
    assert.deepEqual(room.orders,[null,null]);
    assert.deepEqual(room.marks,[null,null]);
    assert.deepEqual(room.drafts.map(d=>d.order),[null,null]);
    if(rounds===1)assert.equal(solo.battle.lastResolution.filter(e=>e.kind==='clash').length,2);
  }
  assert.equal(solo.battle.winner,0,'Expected to win stop '+(floor+1));
  console.log(solo.memories.at(-1),fight.length+' rounds');
}
assert.ok(trailFinished(solo));
assert.equal(new Set(solo.memories.map(line=>line.split(' · ')[1])).size,5);
const pending=await send(0,'replay');
assert.deepEqual(pending.replay,[true,false]);
const fresh=await send(1,'replay');
assert.equal(fresh.attempt,2);
assert.deepEqual(fresh.trail,clean(startTrail('MOON',pair)));
console.log(rounds+' matching rounds across two seats, five wins and a shared restart.');
