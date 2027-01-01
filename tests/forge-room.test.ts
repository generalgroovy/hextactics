import test,{type TestContext} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {readFileSync,readdirSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {RoomError,type RoomDatabase} from '../lib/rooms.ts';
import {inspectRoom,writeRoom,type RequestData} from '../lib/forge/rooms.ts';
import {Invalid,type Command} from '../lib/forge/run.ts';
import {heroes} from '../lib/forge/content.ts';

// Exercise real migrations, SQL and version checks. The adapter only converts
// node:sqlite's return values to the two D1 operations used by this service.
function database(t:TestContext){
  const sql=new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  const migrations=new URL('../drizzle/',import.meta.url);
  for(const name of readdirSync(migrations).filter(n=>n.endsWith('.sql')).sort()){
    sql.exec(readFileSync(new URL(name,migrations),'utf8'));
  }
  let collide=false,release:(()=>void)|undefined,conflicts=0;
  const db={
    prepare(text:string){
      const statement=sql.prepare(text);
      return {
        bind(...params:(string|number|null)[]){
          return {
            async first(){return statement.get(...params)??null;},
            async run(){
              const update=/^UPDATE forge_rooms/i.test(text);
              if(collide&&update){
                // Pause the first UPDATE until the second writer also read
                // the old revision. Exactly one must lose and revalidate.
                if(!release)await new Promise<void>(resume=>{release=resume;});
                else {collide=false;release();release=undefined;}
              }
              const {changes}=statement.run(...params);
              if(update&&!changes)conflicts++;
              return {meta:{changes}};
            },
          };
        },
      };
    },
  } as unknown as RoomDatabase;
  return {sql,db,race(){collide=true;},conflicts:()=>conflicts};
}

const secret=()=>randomBytes(32).toString('hex');
const build=(hero:string)=>({name:heroes[hero].name,hero,kit:[...heroes[hero].kit]});
const post=(op:RequestData['op'],code='',command:Command={op:'start',floor:1}):RequestData=>({
  op,code,nonce:randomUUID(),seed:'FIRE',build:build(op==='create'?'oh_tipi':'steezo'),command,
});
const roomError=(status:number,code:string)=>(e:unknown)=>e instanceof RoomError&&e.status===status&&e.code===code;

test('a late retry after a newer action returns the current room without replaying the old order',async t=>{
 const {db,tokens,code}=await pair(t);
 const packet=post('apply',code,{op:'mode',floor:1,linked:false});
 const sent=await writeRoom(db,packet,tokens[0]);
 const newer=await writeRoom(db,post('apply',code,{op:'mode',floor:1,linked:true}),tokens[0]);
 const delayed=await writeRoom(db,packet,tokens[0]);
 assert.equal(newer.version,sent.version+1);
 assert.equal(delayed.version,newer.version);
 assert.equal(delayed.run.linked,true);
 assert.ok(!JSON.stringify(delayed).includes(packet.nonce));
});
async function pair(t:TestContext){
  const store=database(t);
  const tokens=[secret(),secret()];
  const created=await writeRoom(store.db,post('create'),tokens[0]);
  const {code}=created;
  const join=post('join',code);
  const joined=await writeRoom(store.db,join,tokens[1]);
  const send=(seat:number,command:Command)=>writeRoom(store.db,post('apply',code,command),tokens[seat]);
  const see=(seat:number,version=-1)=>inspectRoom(store.db,code,tokens[seat],version);
  return {...store,tokens,code,created,joined,join,see,send};
}

test('A guest can change champion before launch. The host sees the new kit, identity stays private and the first map locks it',async t=>{
 const {db}=database(t);
 const keys=[secret(),secret()];
 const {code}=await writeRoom(db,{...post('create'),build:{hero:'oh_tipi',sign:'comet',name:'Host'}},keys[0]);
 const joined=await writeRoom(db,{...post('join',code),build:{hero:'steezo',sign:'comet',name:'Wren'}},keys[1]);
 const change=post('apply',code,{op:'champion',hero:'red_baron',sign:'moth',floor:1});
 const updated=await writeRoom(db,change,keys[1]);
 assert.equal(updated.seat,1);
 const r=(await inspectRoom(db,code,keys[0],joined.version))!.run;
 assert.deepEqual(r.seats.map(s=>s.name),['Host','Wren']);
 assert.deepEqual(r.seats.map(s=>s.hero),['oh_tipi','red_baron']);
 assert.equal(r.seats[1].sign,'moth');
 assert.ok(r.pairs&&r.seats[1].rules===r.rules);
 await assert.rejects(writeRoom(db,post('apply',code,{op:'champion',hero:'__proto__',sign:'moth',floor:1}),keys[1]),Invalid);
 await writeRoom(db,post('apply',code),keys[0]);
 await assert.rejects(writeRoom(db,post('apply',code,change.command as Command),keys[1]),Invalid);
});

test('private seats reconnect with their own tokens. Polling, scouting and retrying an order never expose credentials',async t=>{
  const {db,sql,tokens,code,created,joined,join,see,send}=await pair(t);
  assert.match(code,/^[A-Z2-9]{7}$/);
  assert.deepEqual([created.seat,created.version,joined.seat,joined.version],[0,1,1,2]);
  assert.deepEqual(await writeRoom(db,join,tokens[1]),joined);
  assert.equal(await see(0,joined.version),null);
  const stranger=secret();
  await assert.rejects(inspectRoom(db,code,stranger,joined.version),roomError(403,'SEAT'));
  await assert.rejects(writeRoom(db,post('apply',code),stranger),roomError(403,'SEAT'));
  await assert.rejects(send(1,{op:'start',floor:1}),Invalid);
  const first=post('apply',code);
  const launched=await writeRoom(db,first,tokens[0]);
  assert.equal(launched.version,3);
  assert.deepEqual(await writeRoom(db,first,tokens[0]),launched);
  const scouted=await send(1,{op:'scout',floor:1,lane:1});
  const again=await writeRoom(db,first,tokens[0]);
  assert.equal(again.version,4);
  assert.deepEqual(again.run,scouted.run);
  assert.equal(again.run.scouts[1].length,1);
  assert.equal(again.run.seats[0].clues,1);
  assert.deepEqual(await see(0,3),again);
  assert.deepEqual(Object.keys(again).sort(),['code','run','seat','version']);
  const record=String(sql.prepare('SELECT data_json FROM forge_rooms WHERE code=?').get(code)?.data_json);
  for(const token of tokens)assert.ok(!record.includes(token));
  for(const digest of JSON.parse(record).keys)assert.ok(!JSON.stringify(again).includes(digest));
});

test('same-revision drafts merge, each seat controls only its own fighter, simultaneous ready resolves once',async t=>{
  const {send,see,race,conflicts}=await pair(t);
  await send(0,{op:'start',floor:1});
  await send(0,{op:'lock',floor:1,lane:1});
  const game=await send(1,{op:'lock',floor:1,lane:1});
  const order=(seat:number,op:'plan'|'ready'):Command=>({
    op,floor:1,round:1,orders:[{unit:'p'+seat,action:'guard'}],
  });
  await assert.rejects(send(1,order(0,'plan')),Invalid);
  await assert.rejects(send(0,order(1,'ready')),Invalid);
  assert.equal(await see(1,game.version),null);
  race();
  const drafts=await Promise.all([send(0,order(0,'plan')),send(1,order(1,'plan'))]);
  assert.equal(conflicts(),1);
  assert.deepEqual(drafts.map(v=>v.version).sort(),[game.version+1,game.version+2]);
  const shared=await see(1);
  assert.deepEqual(shared?.run.fronts[0].draft.map(o=>o.unit),['p0','p1']);
  assert.deepEqual((await see(0))?.run,shared?.run);
  race();
  const turns=await Promise.all([send(0,order(0,'ready')),send(1,order(1,'ready'))]);
  assert.equal(conflicts(),2);
  assert.deepEqual(turns.map(v=>v.run.rounds).sort(),[0,1]);
  const advanced=await see(0);
  assert.equal(advanced?.version,game.version+4);
  const room=advanced!.run.fronts[0];
  assert.equal(room.game?.round,2);
  assert.equal(room.replay?.before.round,1);
  assert.deepEqual(room.ready,[]);
  assert.deepEqual(room.draft,[]);
  await assert.rejects(send(0,order(0,'ready')),Invalid);
  assert.equal(await see(1,advanced!.version),null);
});

test('parallel delivery of one nonce spends exactly one shared scout',async t=>{
  const {db,tokens,send,see,code,race,conflicts}=await pair(t);
  await send(0,{op:'start',floor:1});
  const packet=post('apply',code,{op:'scout',floor:1,lane:0});
  race();
  const [a,b]=await Promise.all([writeRoom(db,packet,tokens[0]),writeRoom(db,packet,tokens[0])]);
  assert.equal(conflicts(),1);
  assert.deepEqual(a,b);
  assert.equal(a.version,4);
  assert.equal(a.run.seats[0].clues,0);
  assert.equal((await see(1))?.run.scouts[0].length,1);
});

test('expired invites reject reads, joins and commands before the next creation cleans up',async t=>{
  const {db,sql,code,join,see,send}=await pair(t);
  sql.prepare('UPDATE forge_rooms SET expires_at=0 WHERE code=?').run(code);
  const gone=roomError(404,'GONE');
  await assert.rejects(see(0),gone);
  await assert.rejects(writeRoom(db,join,secret()),gone);
  await assert.rejects(send(0,{op:'start',floor:1}),gone);
  await writeRoom(db,post('create'),secret());
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM forge_rooms WHERE expires_at=0').get()?.n,0);
});
