// Browser integration entry. Only the test bundle includes this driver.
// This profile starts, joins, polls, plans and reconnects via the same hook as
// a human player. Other clients can only see actions via the actual room API.
import '../app/globals.css';
import {createRoot} from 'react-dom/client';
import {useEffect,useRef} from 'react';
import {Expedition} from '../app/forge/Forge';
import {useSession} from '../app/forge/session';
import {frontOf,alive,canClaim,rewards} from '../lib/forge/run';
import {suggestions,splitOptions} from '../lib/forge/crossing';
import {wideHealth,trailHealth} from '../lib/forge/travel-health';
import {targets} from '../lib/forge/geometry';
import {opportunity} from '../app/forge/pairing';
import {publicPreview} from '../app/forge/intent-preview';
import {choose} from '../lib/forge/ai';

const idx=Number(location.pathname.split('/').pop());
const service=location.pathname.slice(0,location.pathname.lastIndexOf('/')+1);
const builds=['oh_tipi','steezo','s_wayne','treevor_mason','dash_kins','ler_ahh','maar_ihk','din_ihs'];
const build={name:'Seat '+(idx+1),hero:idx===7?'der_scheer':builds[idx],sign:'comet'};
const pause=n=>new Promise(r=>setTimeout(r,n));
const post=(op,info)=>fetch(service+op,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({idx,...info})});
const failed=e=>post('fail',{error:String(e?.message??e).slice(0,130)});
window.addEventListener('error',e=>failed(e.error));
window.addEventListener('unhandledrejection',e=>failed(e.reason));
localStorage.setItem('hex.quiet','1');
let seed,route,linkStage=0,checked=false,guardTest=0,echoPick='',echoUsed=false;
const trails=new Set(),transmissions=new Set(),linkedTurns=new Set(),proposals=new Set(),wings=new Map(),restored=new Set(),aided=new Set(),early=new Set();
function lane(floor,i){
 if(route==='relay')return wings.get(floor)?.[i]??1;
 if(route==='free'||floor<2||floor>7)return 1;
 if(floor===4)return [1,0,1][i%3];
 return floor%2?[1,0,2][i%3]:1;
}
const seen=new Set(),pending=new Set(),casts=new Set(),acquired=new Set(),ready=new Set(),shared=new Set();
let last=0,ended=false,screenTime=0,joined=false,joinedAgain=false;
const paired=new Set();
const seenFloor=new Set(),painted=new Set(),observed=new Set();
function Player(){
 const session=useSession();
 const ref=useRef(session);
 ref.current=session;
 useEffect(()=>{
  let stopped=false;
  async function enter(){
   if(localStorage.getItem('hex.expedition.1.last'))throw Error('Profile reused');
   for(;;){
    const q=await (await post('invitation',{})).json();
    if(q.ready){
     seed=q.seed;route=q.route;
     await session.start(build,seed,idx===0?'host':'join',q.code);
     break;
    }
    await pause(240);
   }
  }
  async function tick(){
   if(stopped||ended)return;
   try{
    const {view,busy,error,send,start}=ref.current;
    if(error==='Reconnecting…')return;
    if(error){
     // An aid target may fall while the other room is submitting orders.
     // Only tolerate the documented stale-target response for that command.
     if(view&&pending.has(view.run.floor+'/0/aid')&&/Pick a living ally|That fight has moved on/.test(error)){
      ref.current.setError('');return;
     }
     throw Error(error);
    }
    if(!view||busy)return;
    const {code,run:r,version,seat}=view;
    if(seat!==idx||r.seed!==seed||last>version)throw Error('Seat, seed or revision changed');
    last=version;
    if(!joined){await post('joined',{code,seat});joined=true;return}
    const {floor,phase}=r,me=r.seats[seat];
    if(phase==='won'||phase==='lost'){
     const summary={trails:trails.size,clean:r.cleanFloors?.length??0,guardTest,echoUsed,echoPick,version,phase,floor,pairFloors:paired.size,turns:r.rounds,seen:[...seenFloor],resolved:casts.size,regroups:restored.size,rings:transmissions.size,linkedTurns:linkedTurns.size,proposed:[...proposals],aid:aided.size,early:early.size,
      boards:painted.size,otherRooms:observed.size,picks:acquired.size,locks:ready.size,shared:shared.size,rejoined:joinedAgain};
     // Verify the exact terminal snapshot on every profile without logging any private data.
     const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(r)));
     localStorage.removeItem('hex.expedition.1.'+code);
     localStorage.removeItem('hex.expedition.1.last');
     await post('finish',{summary,digest:Array.from(new Uint8Array(bytes)).join('.')});
     ended=true;return;
    }
    function act(m){
     const key=[floor,m.round??0,m.op].join('/');
     if(pending.has(key))return;
     pending.add(key);send(m);
    }
    if(phase==='lobby'){
     if(!r.pairs)throw Error('Unexpected rules');
     if(r.seats.length<8)return;
     if(idx===7&&me.hero!==builds[7]){act({op:'champion',hero:builds[7],sign:'comet'});return}
     if(idx||r.seats[7].hero!==builds[7])return;
     if(!document.querySelector('[data-pair]'))return;
     if(route!=='late'&&r.linked)act({op:'mode',linked:false});
     else act({op:'start'});
     return;
    }
    if(r.seats.length!==8||r.seats.some(s=>s.retired))throw Error('Missing teammate');
    if(r.seats[7].hero!==builds[7]&&!r.seats[7].allies.includes(builds[7]))throw Error('Guest champion update lost');
    if(phase==='map'){
     if(!seenFloor.has(floor)){
      seenFloor.add(floor);
      await post('floor',{floor,version});return;
     }
     if(floor===3&&idx===7&&!joinedAgain){
      joinedAgain=true;
      await start(build,seed,'resume',code);return;
     }
     if(!r.scouts[1]?.length){
      if(!seat)act({op:'scout',lane:1,seen:0});
      return;
     }
     if(route==='relay'&&floor>=3&&floor<9){
      if(!r.relay||!r.fatigue)throw Error('Missing Free climb rules');
      for(const side of [0,2])if(!r.scouts[side]?.includes(1)){
       const scout=r.seats.find(s=>s.paths.includes(side)&&s.clues===1+s.allies.length);
       if(!scout)throw Error('Missing eligible scout');
       if(idx===scout.seat)act({op:'scout',lane:side,seen:0});
       return;
      }
      if(r.partners&&(floor===5||floor===7)&&!proposals.size&&!r.proposal){
       // A player can bring a rested partner to a three-way split.
       const tired=r.seats.filter(s=>s.allies.length&&trailHealth(s,s.hero).hp<wideHealth&&trailHealth(s,s.allies[0]).hp>=wideHealth);
       if(tired.length){
        if(tired.some(s=>s.seat===idx))act({op:'switch'});
        return;
       }
      }
      if(!wings.has(floor)){
       // Identical plan on all profiles, including the rejoining guest.
       const blank={...r,seats:r.seats.map(s=>({...s,locked:false,lane:undefined}))};
       // A wounded team can be below the 6 HP threshold at the middle fork.
       // Exercise the first legal three-route proposal, then its actual reunion.
       if((floor===5||floor===7)&&!proposals.size&&splitOptions(blank)){
        if(!r.proposal){
         if(idx===2)document.querySelector('[data-spread="3"]:not(:disabled)')?.click();
         return;
        }
        if(r.proposal.seat!==2||r.proposal.paths!==3)throw Error('Shared route proposal changed');
        proposals.add(floor);
       }
       const plan=suggestions(blank);
       if(!plan)throw Error('No suggested route');
       wings.set(floor,plan);
      }
     }
     const path=lane(floor,idx);
     if(!me.locked&&me.lane!==path){act({op:'pick',lane:path});return}
     if(r.seats.some(s=>s.lane!==lane(floor,s.seat)))return;
     if(route==='relay'&&proposals.has(floor-1)){
      if(!r.seats[0].borrow){
       if(!idx)document.querySelector('[data-echo-pick][aria-pressed=false]:not(:disabled)')?.click();
       return;
      }
      echoPick=r.seats[0].borrow;
     }
     if(!me.locked)act({op:'lock',lane:path});
     return;
    }
    const f=frontOf(r,seat),b=f.game;
    if(document.querySelector('.forge-field')?.width>1)painted.add(floor);
    // Compare the rendered result over two independent network sessions.
    // Do this before the normal pilot moves, then restore both original drafts.
    if(!checked&&floor===1&&b.round===1){
     const mine=b.units.find(u=>u.seat===0),ally=b.units.find(u=>u.seat===1);
     const own=f.draft.find(o=>o.unit===mine.id),other=f.draft.find(o=>o.unit===ally.id);
     if(idx===1&&linkStage===0){
      const o={unit:ally.id,action:'cast',spell:'ember'};
      const aim=targets(b,o).find(h=>opportunity(b,[{...o,aim:h}],publicPreview(f).exact,0,f.spent,{unit:mine.id}));
      if(!aim)throw Error('No opening Steam test available');
      send({op:'plan',round:1,orders:[{...o,aim}]});linkStage=1;
     }else if(idx===0&&linkStage===0&&other){
      const action=document.querySelector('[data-team-plan="Steam"]');
      if(!action)return;
      action.click();linkStage=1;
     }else if(idx===0&&linkStage===1&&own?.spell==='jet'&&other&&document.querySelector('[data-paired="Steam"]')){
      // Confirm to the guest with an actual order change so the guest can
      // distinguish this state from a packet merely in transit.
      send({op:'plan',round:1,orders:[{...own,guard:true}]});linkStage=2;
     }else if(idx===1&&linkStage===1&&own?.guard&&own.spell==='jet'){
      send({op:'plan',round:1,orders:[]});linkStage=2;
     }else if(idx===0&&linkStage===2&&own?.guard&&!other&&!document.querySelector('[data-paired]')){
      if(own.spell!=='jet')throw Error('Teammate undo cleared local cast');
      send({op:'plan',round:1,orders:[]});linkStage=3;
     }
     checked=(await (await post('pair',{tested:idx===0&&linkStage===3&&!f.draft.length})).json()).checked;
     return;
    }
    // At the first reunion one player lends protection. Their partner
    // must see the shield before replying. Withdraw both drafts afterwards.
    if(route==='relay'&&floor===4&&b?.round===1&&idx<2&&guardTest<2){
     const protects=f.draft.some(o=>o.unit==='p0'&&o.protect==='p1');
     const answers=f.draft.some(o=>o.unit==='p1'&&o.guard);
     if(!idx&&!guardTest){
      send({op:'plan',round:1,orders:[{unit:'p0',protect:'p1'}]});guardTest=1;
     }else if(idx&&!guardTest&&protects&&document.querySelector('[data-shield="protected"]')){
      send({op:'plan',round:1,orders:[{unit:'p1',guard:true}]});guardTest=1;
     }else if(!idx&&guardTest===1&&answers&&protects){
      send({op:'plan',round:1,orders:[]});guardTest=2;
     }else if(idx&&guardTest===1&&!protects&&answers){
      send({op:'plan',round:1,orders:[]});guardTest=2;
     }
     return;
    }
    if(proposals.has(floor-1)&&echoPick&&b?.round===1){
     if(b.units.find(u=>u.id==='p0')?.echo!==echoPick)throw Error('Selected echo missing in battle');
     echoUsed=true;
    }
    if(r.fronts.some(t=>t!==f&&t.game&&!t.game.winner))observed.add(floor);
    if(document.querySelector('[data-team-plan],[data-paired]'))paired.add(floor);
    if(f.replay){
     if(f.replay.events.some(e=>e.elements?.length>2))throw Error('Three-way event');
     if(!b.pairs||b.tiles.some(t=>t.field?.length>2))throw Error('Invalid field');
     const stamp=floor+'/'+f.replay.before.round;
     for(const e of f.replay.events)if(e.kind==='wake'){
      if(!e.from||!e.text||e.elements?.length!==2||!e.area?.length||e.area.length>3)throw Error('Invalid trail');
      trails.add(stamp);
     }
     if(f.replay.events.some(e=>e.kind==='ring'&&e.area?.length&&e.text))transmissions.add(stamp);
     if(f.replay.events.some(e=>e.kind==='ringCharge'&&b.units.find(u=>u.id===e.target)?.seat>=0))linkedTurns.add(stamp);
     if(!casts.has(stamp)){casts.add(stamp);screenTime=performance.now()}
     if(document.querySelector('.x-play')&&performance.now()-screenTime<7000)return;
    }
    if(route==='relay'){
     if(f.sent)aided.add(floor);
     if(b?.reunion){
      restored.add(floor);
      if(b.round===1&&b.units.some(u=>u.seat>=0&&(u.hp!==u.maxHp||!u.echo)))throw Error('Incomplete recovery');
     }
     const help=document.querySelector('[data-help]');
     if(help&&idx===f.seats[0]&&!pending.has(floor+'/0/aid')&&!f.sent&&!canClaim(f)){
      pending.add(floor+'/0/aid');early.add(floor);help.click();return;
     }
    }
    if(canClaim(f)){
     if(me.claimed||floor===9)return;
     if(f.seats[0]===idx&&!f.sent&&!pending.has(floor+'/0/aid')){
      const target=r.fronts.flatMap(g=>g!==f&&!canClaim(g)?g.game.units.filter(u=>u.hp&&u.seat>=0&&!g.game.aid?.some(a=>a.unit===u.id)):[]).sort((a,b)=>a.hp-b.hp)[0];
      if(target){
       const other=frontOf(r,target.seat);
       pending.add(floor+'/0/aid');send({op:'aid',door:other.door.id,target:target.id,round:other.game.round});return;
      }
     }
     const list=rewards(r,me),item=list.find(x=>x.kind!=='spell')??list[0];
     acquired.add(floor);act({op:'prize',id:item.id});return;
    }
    if(!b||b.winner||f.ready.includes(seat))return;
    const own=alive(b,seat);if(!own.length)return;
    const round=b.round,key=floor+'/'+round;
    if(round===1&&f.draft.some(o=>!own.some(u=>u.id===o.unit)))shared.add(floor);
    if(round===1&&pending.has(floor+'/1/plan')&&b.units.some(u=>u.seat>=0&&u.hp&&!f.draft.some(o=>o.unit===u.id)))return;
    if(!seen.has(key)){
     seen.add(key);
     const orders=choose(b,'party').filter(o=>own.some(u=>u.id===o.unit));
     if(!orders.length)throw Error('No action');
     if(round===1){act({op:'plan',round,orders});return}
     ready.add(key);act({op:'ready',round,orders});return;
    }
    if(round===1&&!ready.has(key)){
     ready.add(key);act({op:'ready',round,orders:f.draft.filter(o=>own.some(u=>u.id===o.unit))});
    }
   }catch(e){ended=true;await failed(e)}
   finally{if(!stopped&&!ended)window.setTimeout(tick,140+idx*12)}
  }
  enter().then(tick).catch(failed);
  return ()=>{stopped=true};
 },[]);
 return <main className="x-game">{session.view&&<Expedition session={session} guide={()=>{}}/>}</main>;
}
createRoot(document.getElementById('game')).render(<Player/>);
