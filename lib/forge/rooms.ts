import {begin,enroll,step,check,Invalid,type Build,type Run,type Command} from './run.ts';
import {RoomError,hashSecret,type RoomDatabase} from '../rooms.ts';

type Book={run:Run;keys:string[];last:string[]};
type RecordRow={version:number;data_json:string};
const lifetime=7*86400000;
function code(){
 const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 return Array.from(crypto.getRandomValues(new Uint8Array(7)),x=>chars[x%chars.length]).join('');
}
const view=(code:string,version:number,book:Book,seat:number)=>({code,version,seat,run:book.run});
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
export async function inspectRoom(db:RoomDatabase,key:string,token:string,version:number){
 const {version:v,book}=await read(db,key),seat=auth(book,await hashSecret(token));
 return v===version?null:view(key,v,book,seat);
}
export type RequestData={op:'create'|'join'|'apply';code:string;seed:string;build:Build;command:Command;nonce:string};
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
   if(seat>=0)return view(k,v,book,seat);
   seat=book.run.seats.find(s=>s.retired)?.seat??book.keys.length;
   book.run=enroll(book.run,data.build);
   book.keys[seat]=digest;book.last[seat]='';
  }else{
   auth(book,digest);
   check(data.command&&typeof data.nonce==='string'&&/^[a-z0-9-]{8,48}$/.test(data.nonce));
   if(book.last[seat]===data.nonce)return view(k,v,book,seat);
   book.run=step(book.run,seat,data.command);book.last[seat]=data.nonce;
  }
  const write=await db.prepare('UPDATE forge_rooms SET version=?,data_json=?,expires_at=? WHERE code=? AND version=?').bind(v+1,JSON.stringify(book),Date.now()+lifetime,k,v).run();
  if(write.meta.changes)return view(k,v+1,book,seat);
 }
 throw new RoomError(409,'RETRY','Another player moved. Try again.');
}
