// Browser integration entry. Only the test bundle includes this driver.
// This profile starts, joins, polls, plans and reconnects via the same hook as
// a human player. Other clients can only see actions via the actual room API.
import '../app/globals.css';
import {createRoot} from 'react-dom/client';
import {useEffect,useRef} from 'react';
import {Expedition} from '../app/forge/Forge';
import {useSession} from '../app/forge/session';
import {frontOf,alive,canClaim,rewards} from '../lib/forge/run';
import {choose} from '../lib/forge/ai';

const idx=Number(location.pathname.split('/').pop());
const service=location.pathname.slice(0,location.pathname.lastIndexOf('/')+1);
const builds=['oh_tipi','steezo','s_wayne','treevor_mason','red_baron','oll_i','wa_bidi','ha_rekt'];
const build={name:'Seat '+(idx+1),hero:builds[idx],sign:'comet'};
const pause=n=>new Promise(r=>setTimeout(r,n));
const post=(op,info)=>fetch(service+op,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({idx,...info})});
const failed=e=>post('fail',{error:String(e?.message??e).slice(0,130)});
window.addEventListener('error',e=>failed(e.error));
window.addEventListener('unhandledrejection',e=>failed(e.reason));
localStorage.setItem('hex.quiet','1');
let seed,route;
function lane(floor,i){
 if(route==='free'||floor<2||floor>7)return 1;
 if(floor===4)return [1,0,1][i%3];
 return floor%2?[1,0,2][i%3]:1;
}
const seen=new Set(),pending=new Set(),casts=new Set(),acquired=new Set(),ready=new Set(),shared=new Set();
let last=0,ended=false,screenTime=0,joined=false,joinedAgain=false;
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
     const summary={version,phase,floor,turns:r.rounds,seen:[...seenFloor],resolved:casts.size,
      boards:painted.size,otherRooms:observed.size,picks:acquired.size,locks:ready.size,shared:shared.size,rejoined:joinedAgain};
     // Verify the exact terminal snapshot on every profile without logging any private data.
     const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(r)));
     await post('finish',{summary,digest:Array.from(new Uint8Array(bytes)).join('.')});
     ended=true;return;
    }
    function act(m){
     const key=[floor,m.round??0,m.op].join('/');
     if(pending.has(key))return;
     pending.add(key);send(m);
    }
    if(phase==='lobby'){
     if(idx||r.seats.length<8)return;
     if(route==='free'&&r.linked)act({op:'mode',linked:false});
     else act({op:'start'});
     return;
    }
    if(r.seats.length!==8||r.seats.some(s=>s.retired))throw Error('Missing teammate');
    if(phase==='map'){
     if(!seenFloor.has(floor)){
      seenFloor.add(floor);
      await post('floor',{floor,version});return;
     }
     if(floor===3&&idx===7&&!joinedAgain){
      joinedAgain=true;
      await start(build,seed,'resume',code);return;
     }
     const path=lane(floor,idx);
     if(!r.scouts[1]?.length){
      if(!seat)act({op:'scout',lane:1,seen:0});
      return;
     }
     if(!me.locked&&me.lane!==path){act({op:'pick',lane:path});return}
     if(r.seats.some(s=>s.lane!==lane(floor,s.seat)))return;
     if(!me.locked)act({op:'lock',lane:path});
     return;
    }
    const f=frontOf(r,seat),b=f.game;
    if(document.querySelector('.forge-field')?.width>1)painted.add(floor);
    if(r.fronts.some(t=>t!==f&&t.game&&!t.game.winner))observed.add(floor);
    if(f.replay){
     const stamp=floor+'/'+f.replay.before.round;
     if(!casts.has(stamp)){casts.add(stamp);screenTime=performance.now()}
     if(document.querySelector('.x-play')&&performance.now()-screenTime<7000)return;
    }
    if(canClaim(f)){
     if(me.claimed||floor===9)return;
     if(f.seats[0]===idx&&!f.sent&&!pending.has(floor+'/0/aid')){
      const target=r.fronts.flatMap(g=>!canClaim(g)?g.game.units.filter(u=>u.hp&&u.seat>=0&&!g.game.aid?.some(a=>a.unit===u.id)):[]).sort((a,b)=>a.hp-b.hp)[0];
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
