import {changeOpening,openFight,type OpeningInput} from './first-fight.ts';
import {DUEL_STARTERS} from './quick-duel.ts';
import {RoomError,hashSecret,type RoomDatabase} from './rooms.ts';
import {studyKit,restoreTrail,startTrail,takeTrail,trailFinished,trailTurn,validSeed} from './moontrail.ts';
import {CHAMPIONS,validatePlan} from './tactics-v18.ts';
import {emptyDrafts,partyCode,pathPicker,roundStamp,type TrailRoom} from './moontrail-room.ts';

type Private=Omit<TrailRoom,'code'|'revision'|'joined'|'seat'>&{keys:string[]};
type Row={code:string;version:number;data_json:string};
const ttl=7*24*60*60*1000;
const reject=(message:string,status=400):never=>{throw new RoomError(status,'TRAIL',message)};
function snapshot(code:string,revision:number,data:Private,seat:0|1):TrailRoom{
  const {keys,...publicState}=data;
  if(publicState.trail.battle.units.some(u=>u.displayName==='Anh Kaah'))publicState.trail=restoreTrail(publicState.trail);
  return {code,revision,seat,joined:keys.length===2,...publicState};
}
type TrailDatabase=RoomDatabase & {withSession?:(constraint:'first-primary')=>RoomDatabase};
export async function trailRequest(db:TrailDatabase,token:string,body:Record<string,unknown>,now=Date.now()){
  if(!/^[a-f0-9]{64}$/.test(token))return reject('Reopen the link on this device.',401);
  const secret=await hashSecret(token);
  const {action,code,seed,pair}=body;
  if(action==='create'){
    if(typeof seed!=='string'||!validSeed(seed)||!Array.isArray(pair)||pair.length!==2||pair[0]===pair[1]||
      !pair.every(id=>CHAMPIONS.some(hero=>hero.id===id)))return reject('Choose two different champions and a valid seed.');
    if(body.opening===true&&(body.camp!=='together'||!DUEL_STARTERS.every((id,i)=>pair[i]===id)))return reject('Start the first battle with Oh Tipi and Steezo.');
    const data:Private={...(body.opening===true?{opening:openFight()}:{}),trail:startTrail(seed,pair),attempt:1,keys:[secret],orders:[null,null],replay:[false,false],...(body.camp==='together'?{votes:[null,null],marks:[null,null],drafts:emptyDrafts()}:{})};
    const id=Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>b.toString(16).padStart(2,'0')).join('');
    await db.prepare('DELETE FROM moontrail_rooms WHERE expires_at<=?').bind(now).run();
    await db.prepare('INSERT INTO moontrail_rooms(code,version,data_json,expires_at) VALUES (?,1,?,?)').bind(id,JSON.stringify(data),now+ttl).run();
    return snapshot(id,1,data,0);
  }
  if(typeof code!=='string'||!partyCode(code))return reject('Invalid invitation.');
  for(let n=0;n<6;n++){
    // A partner can confirm, edit or start the next turn between two polls.
    // Read the latest committed room even on a retry after a competing update.
    const current=db.withSession?.('first-primary')??db;
    const row=await current.prepare('SELECT code,version,data_json FROM moontrail_rooms WHERE code=? AND expires_at>?').bind(code,now).first<Row>();
    if(!row)return reject('That invitation has expired.',404);
    const data=JSON.parse(row.data_json) as Private;
    const index=data.keys.indexOf(secret);
    const seat=index===0?0:1;
    if(index<0){
      if(action!=='join')return reject('Open the invitation in the browser you joined with.',403);
      if(data.keys.length===2)return reject('Both champions have a player.',409);
      data.keys.push(secret);
    }else if(action==='read'||action==='join'){
      if(action==='read'&&row.version===body.revision)return {unchanged:true as const};
      return snapshot(code,row.version,data,seat);
    }else{
      if(data.keys.length!==2)return reject('Waiting for your friend.',409);
      if(body.stamp!==roundStamp(data))return snapshot(code,row.version,data,seat);
      const trail=restoreTrail(data.trail), battle=trail.battle;
      if(data.opening){
        if(action!=='opening')return reject('Finish or skip the first battle together.',409);
        const input={kind:body.kind,pick:body.pick} as OpeningInput;
        try{
          const next=changeOpening(data.opening,seat,input);
          if(next)data.opening=next;
          else delete data.opening;
        }catch(e){return reject(e instanceof Error?e.message:'Check your choice.')}
      }else if(action==='scout'){
        if(trailFinished(trail)||battle.winner!==0||data.votes?.[seat])return reject('Scout before choosing a road.',409);
        if(body.side!==0&&body.side!==1)return reject('Choose a road.');
        const scouts=data.scouts??=[null,null];
        // Two allies can spot the same path between polls. The later one
        // sees the current report and keeps their action for the other road.
        if(scouts.includes(body.side))return snapshot(code,row.version,data,seat);
        if(scouts[seat]!==null)return reject('Your champion already scouted.',409);
        scouts[seat]=body.side;
      }else if(action==='mark' && data.marks){
        if(battle.winner!==null)return reject('This battle is over.');
        const position=battle.cells.find(c=>c.q===body.q&&c.r===body.r);
        if(!position)return reject('Point to a hex on this board.');
        const prior=data.marks[seat];
        data.marks[seat]=prior?.q===position.q && prior.r===position.r ? null : {q:position.q,r:position.r};
      }else if(action==='play'||action==='undo'||action==='draft'){
        const unit=battle.units[seat];
        if(battle.winner!==null||!unit.hp)return reject('That champion is out of this battle.');
        const draft=data.drafts?.[seat];
        if(action==='undo'){
          if(draft && data.orders[seat])draft.order=data.orders[seat];
          data.orders[seat]=null;
        }else{
          if(data.orders[seat])return snapshot(code,row.version,data,seat);
          let plan;
          try{plan=validatePlan(battle,0,body.plan)}catch{return reject('Choose a legal landing and spell.')}
          const raw=body.plan as {orders:{unitId:string;guard?:true}[]};
          if(raw.orders.length>1||raw.orders.some(order=>order.unitId!==unit.id))return reject('Order your own champion only.',403);
          const order=plan.orders.find(o=>o.unitId===unit.id)!;
          // The client may finish an edit while an earlier request is in
          // flight. Serial numbers belong to a single seat in a single turn.
          const serial=typeof body.seq==='number' && Number.isSafeInteger(body.seq) && body.seq>0 ? body.seq:0;
          if(action==='draft'){
            if(!draft||!serial)return reject('This invitation cannot share that draft.');
            if(serial<=draft.seq)return snapshot(code,row.version,data,seat);
            draft.seq=serial;
            // A move previews Guard but is still awaiting a spell choice.
            if(!raw.orders[0]?.guard)delete order.guard;
            draft.order=raw.orders.length?order:null;
          }else{
            data.orders[seat]=order;
            if(draft){draft.seq=Math.max(draft.seq,serial);draft.order=null}
            if(battle.units.slice(0,2).every((u,i)=>!u.hp||data.orders[i])){
              data.trail=trailTurn(trail,{orders:data.orders.flatMap(order=>order?[order]:[])});
              data.orders=[null,null];
              if(data.marks)data.marks=[null,null];
              if(data.drafts)data.drafts=emptyDrafts();
            }
          }
        }
      }else if(action==='path' || action==='reconsider'){
        if(trailFinished(trail)||battle.winner!==0)return reject('Win the fight before leaving camp.',409);
        if(action==='reconsider'){
          if(!data.votes)return reject('This camp has a single guide.');
          data.votes[seat]=null;
        }else if(body.side!==0&&body.side!==1)return reject('Choose one of the two roads.');
        else if(data.votes){
          // A vote includes only the submitting seat's slot. Never take a
          // spell id or either hero's build from a browser.
          const slot=body.slot===undefined?null:body.slot;
          if(slot!==null && typeof slot!=='number')return reject('Invalid spell slot.');
          try{studyKit(trail,seat,slot)}catch{return reject('Choose a legal spell to replace.')}
          data.votes[seat]={side:body.side,slot};
          if(data.votes.every(Boolean)){
            const guide=data.votes[pathPicker(trail)]!;
            data.trail=takeTrail(trail,guide.side,data.votes.map(v=>v!.slot));
            data.votes=[null,null];
            if(data.drafts)data.drafts=emptyDrafts();
          }
        }else{
          // Invitations issued before shared camps keep the single-leader flow.
          if(seat!==pathPicker(trail))return reject('Your partner leads this fork.',409);
          data.trail=takeTrail(trail,body.side);
        }
        if(data.trail.path.length!==trail.path.length)delete data.scouts;
      }else if(action==='replay'){
        if(!trailFinished(trail))return reject('Finish the run first.');
        data.replay[seat]=true;
        if(data.replay.every(Boolean)){
          data.trail=startTrail(trail.seed,trail.pair);data.attempt++;delete data.scouts;data.replay=[false,false];
          if(data.votes)data.votes=[null,null];
          if(data.drafts)data.drafts=emptyDrafts();
          if(data.marks)data.marks=[null,null];
        }
      }else return reject('Unknown action.');
    }
    const saved=await current.prepare('UPDATE moontrail_rooms SET version=version+1,data_json=?,expires_at=? WHERE code=? AND version=? RETURNING version')
      .bind(JSON.stringify(data),now+ttl,code,row.version).first<{version:number}>();
    if(saved)return snapshot(code,saved.version,data,seat);
  }
  return reject('Both players acted together. Try again.',409);
}
