import {begin,enroll,step,frontOf,savedReward,check,Invalid,type Build,type Run,type Command} from './run.ts';
import {cover,grace,waiting,type Checks,type RecoveryMove} from './recovery.ts';
import {RoomError,hashSecret,type RoomDatabase} from '../rooms.ts';

type Book={run:Run;keys:string[];last:string[];recent?:Record<number,string[]>;checks?:Checks};
type RecordRow={version:number;data_json:string};
const lifetime=7*86400000;
function code(){
 const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 return Array.from(crypto.getRandomValues(new Uint8Array(7)),x=>chars[x%chars.length]).join('');
}
const view=(code:string,version:number,book:Book,seat:number)=>({code,version,seat,run:book.run,
 ...(book.checks?{recovery:{checks:book.checks,now:Date.now()}}:{})});
function present(book:Book,seat:number){
 if(!book.checks?.[seat])return;
 // A commitment made for this seat is still editable until everyone
 // confirms. Keep the chosen path or draft, never rewind a resolved turn.
 const r=book.run,f=frontOf(r,seat);
 if(r.phase==='map')r.seats[seat].locked=false;
 if(f)f.ready=f.ready.filter(i=>i!==seat);
 delete book.checks[seat];
 if(!Object.keys(book.checks).length)delete book.checks;
}
function auth(book:Book,digest:string){
 const seat=book.keys.indexOf(digest);
 if(seat<0)throw new RoomError(403,'SEAT','Open your own invite to reconnect.');
 return seat;
}
async function read(db:RoomDatabase,key:string){
 if(!/^[A-Z2-9]{7}$/.test(key))throw new Invalid('Enter a seven character invite.');
 const row=await db.prepare('SELECT version,data_json FROM forge_rooms WHERE code=? AND expires_at>?').bind(key,Date.now()).first<RecordRow>();
 if(!row)throw new RoomError(404,'GONE','This expedition has ended or the invite is incorrect.');
 return {version:row.version,book:JSON.parse(row.data_json) as Book};
}
async function update(db:RoomDatabase,k:string,v:number,book:Book){
 const write=await db.prepare('UPDATE forge_rooms SET version=?,data_json=?,expires_at=? WHERE code=? AND version=?').bind(v+1,JSON.stringify(book),Date.now()+lifetime,k,v).run();
 return write.meta.changes;
}
async function reconnect(db:RoomDatabase,key:string,digest:string,version:number){
 // Ordinary polls are read-only. An authenticated poll from the missing
 // seat answers an explicit connection check, even on a pre-update client.
 // A racing cover and a rejoin cannot both commit at the same revision.
 for(let i=0;i<12;i++){
  const {version:v,book}=await read(db,key),seat=auth(book,digest);
  if(!book.checks?.[seat])return v===version?null:view(key,v,book,seat);
  present(book,seat);
  if(await update(db,key,v,book))return view(key,v+1,book,seat);
 }
 throw new RoomError(409,'RETRY','Another player moved. Try again.');
}
export async function inspectRoom(db:RoomDatabase,key:string,token:string,version:number){
 return reconnect(db,key,await hashSecret(token),version);
}
export type RequestData={op:'create'|'join'|'apply';code:string;seed:string;build:Build;command:Command|(RecoveryMove&{floor:number});nonce:string};
export async function writeRoom(db:RoomDatabase,data:RequestData,token:string){
 const digest=await hashSecret(token);
 if(data.op==='create'){
  const run=begin(data.seed,data.build,true);
  const book:Book={run,keys:[digest],last:['']};
  await db.prepare('DELETE FROM forge_rooms WHERE expires_at<=?').bind(Date.now()).run();
  for(let i=0;i<4;i++){
   const k=code();
   const write=await db.prepare('INSERT OR IGNORE INTO forge_rooms(code,version,data_json,expires_at) VALUES(?,1,?,?)').bind(k,JSON.stringify(book),Date.now()+lifetime).run();
   if(write.meta.changes)return view(k,1,book,0);
  }
  throw new Invalid('Please create a fresh invite.');
 }
 check(typeof data.code==='string'&&(data.op==='join'||data.op==='apply'));
 const k=data.code;
 // Retry independent drafts against the latest snapshot. The rules
 // verify seat, membership, floor and turn on every single attempt.
 for(let i=0;i<12;i++){
  const {version:v,book}=await read(db,k);
  let seat=book.keys.indexOf(digest);
  if(data.op==='join'){
   if(seat>=0)return book.checks?.[seat]?(await reconnect(db,k,digest,-1))!:view(k,v,book,seat);
   seat=book.run.seats.find(s=>s.retired)?.seat??book.keys.length;
   book.run=enroll(book.run,data.build);
   book.keys[seat]=digest;book.last[seat]='';if(book.recent)delete book.recent[seat];
  }else{
   auth(book,digest);
   check(data.command&&typeof data.nonce==='string'&&/^[a-z0-9-]{8,48}$/.test(data.nonce));
   if(book.last[seat]===data.nonce||book.recent?.[seat]?.includes(data.nonce))return book.checks?.[seat]?(await reconnect(db,k,digest,-1))!:view(k,v,book,seat);
   present(book,seat);
   const m=data.command,r=book.run;
   if(m.op==='ping'||m.op==='cover'){
    const s=r.seats[m.target];
    check(m.floor===r.floor&&Number.isInteger(m.target)&&seat!==m.target&&!r.seats[seat].retired&&s&&waiting(r,s),'That player is already ready.');
    const deadline=book.checks?.[s.seat];
    if(m.op==='ping'){
     check(!deadline,'Already checking this connection.');
     (book.checks??={})[s.seat]=Date.now()+grace;
    }else{
     check(m.revision===v,'The party changed. Check the latest turn.');
     check(deadline&&Date.now()>=deadline,'Wait for a connection check first.');
     book.run=cover(r,s,m.lane);
    }
   }else{
    check(!savedReward(r,r.seats[seat])||m.op==='leave'||m.op==='prize','Collect your saved rewards first. Refresh if needed.');
    book.run=step(r,seat,m);
   }
   if(book.run.phase==='lost'||book.run.phase==='won')delete book.checks;
   // A second tab may have sent a later action before a retry arrived.
   const recent=book.recent??={};
   if(book.last[seat])recent[seat]=[...(recent[seat]??[]),book.last[seat]].slice(-12);
   book.last[seat]=data.nonce;
  }
  if(await update(db,k,v,book))return view(k,v+1,book,seat);
 }
 throw new RoomError(409,'RETRY','Another player moved. Try again.');
}
