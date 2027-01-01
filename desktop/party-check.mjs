// Run from the repo with an isolated --party-check bundle and PartyCheck.exe.
// node desktop/party-check.mjs <check-directory> <local-origin|--live> <seed> <late|free|relay>
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import assert from 'node:assert/strict';
const [base,to,seed,route]=process.argv.slice(2);
const destination=new URL(to==='--live'?'https://hex.iffyotp.chatgpt.site':to);
assert(to==='--live'||destination.hostname==='127.0.0.1'&&destination.protocol==='http:');
assert(/^[A-Z0-9-]{1,14}$/.test(seed)&&['late','free','relay'].includes(route));
const assets=path.resolve(base,'game'),id=randomUUID(),prefix='/'+id+'/';
const members=new Set(),results=new Map(),progress=Array(8).fill(0);
let checked=false,dropped='',confirmed=false;
let code='',finished=false,client,origin,version=0,last=0;
const start=Date.now();
let reads=0,writes=0,overlap=0,current=0;
function end(reason){
 if(finished)return;
 finished=true;
 if(reason){console.error(reason);process.exitCode=1}
 clearTimeout(deadline);
 if(client&&!client.killed)client.kill();
 server.close();server.closeAllConnections();
}
const deadline=setTimeout(()=>end('Timeout at floors '+progress+' revision '+version),880000);
const server=createServer(async(req,res)=>{
 const json=(status,body)=>{res.writeHead(status,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify(body))};
 try{
  if(req.headers.host!==new URL(origin).host||req.headers.origin&&req.headers.origin!==origin)return json(403,{});
  const uri=new URL(req.url,origin),key=uri.pathname;
  const list=[];
  for await(const ch of req)list.push(ch);
  const bytes=Buffer.concat(list);
  if(key==='/api/forge'){
   const write=req.method==='POST';
   const packet=write?JSON.parse(bytes.toString()):null;
   if(write)writes++;else reads++;
   if(write)overlap=Math.max(overlap,++current);
   let reply,data;
   try{
    reply=await fetch(destination.origin+key+uri.search,{method:req.method,
     headers:{origin:destination.origin,authorization:req.headers.authorization,'content-type':'application/json'},
     body:write?bytes:undefined,signal:AbortSignal.timeout(17000),redirect:'error'});
    data=Buffer.from(await reply.arrayBuffer());
   }catch(error){
    // A disconnected poll belongs to the individual WebView. Pass it
    // through so the actual session hook exercises its reconnect logic.
    // Never replay a mutation with an unknown result.
    const fault=error.cause?.code||error.name;
    if(packet?.op==='create')throw Error('Room creation interrupted · '+fault);
    console.warn('Room '+(write?'write':'poll')+' interrupted · '+fault+' · floor '+last);
    res.destroy();return;
   }finally{if(write)current--}
   if(reply.status===200)version=Math.max(version,JSON.parse(data).version);
   if(seed==='FIRE'&&route==='relay'&&packet?.op==='apply'&&reply.status===200){
    if(!dropped&&packet.command.op==='plan'){
     dropped=packet.nonce;res.destroy();return;
    }
    if(dropped===packet.nonce&&!confirmed){
     confirmed=true;console.log('Lost plan response recovered with the same command ID');
    }
   }
   res.writeHead(reply.status,{'content-type':'application/json','cache-control':'no-store'});
   res.end(data);return;
  }
  if(key.startsWith(prefix)&&req.method==='POST'){
   const {idx,...input}=JSON.parse(bytes);
   assert(Number.isInteger(idx)&&idx>=0&&idx<8);
   const op=key.slice(prefix.length);
   if(op==='invitation')return json(200,idx===members.size?{ready:true,code,seed,route}:{ready:false});
   if(op==='pair'){
    if(idx===0&&input.tested&&!checked){
     checked=true;console.log('Steam planned across clients, then withdrawn. Local aim retained.');
    }
    return json(200,{checked});
   }
   if(op==='joined'){
    if(idx===0)code=input.code;
    assert(input.code===code&&idx===input.seat&&idx===members.size);
    members.add(idx);
    if(members.size===8)console.log('Eight separate profiles joined');
   }else if(op==='floor'){
    assert(input.floor===progress[idx]+1,'Skipped a floor');
    progress[idx]=input.floor;
    if(Math.min(...progress)>last){
     last++;console.log(JSON.stringify({floor:last,all:members.size,version,reads,writes,seconds:Math.round((Date.now()-start)/1000)}));
    }
   }else if(op==='finish'){
    results.set(idx,input);
    if(results.size===8){
     const seats=Array.from({length:8},(_,i)=>results.get(i).summary);
     const final=seats[0];
     console.log(JSON.stringify({seed,route,phase:final.phase,version:final.version,floor:final.floor,turns:final.turns,reads,writes,overlap,seconds:Math.round((Date.now()-start)/1000),seats}));
     assert(new Set([...results.values()].map(s=>s.digest)).size===1,'Divergent end states');
     assert(seats.every(s=>s.version===final.version&&s.floor===9&&s.phase==='won'&&s.picks===8&&s.shared&&s.boards&&s.seen.length===9),'Incomplete climb');
     assert(seats[7].rejoined&&overlap>1);
     if(seed==='FIRE'&&route==='relay')assert(seats.some(s=>s.trails>0),'No trail seen in the climb');
     if(route==='relay'){
      if(seed==='FIRE'){
       assert(confirmed,'Missed acknowledgement did not recover');
       assert(seats[0].guardTest===2&&seats[1].guardTest===2,'Protect preview or undo missing');
       const fork=final.proposed[0];
       assert([5,7].includes(fork)&&seats.every(s=>s.proposed.length===1&&s.proposed[0]===fork),'Guest suggestion did not reach every profile');
       assert(final.echoPick&&seats.every(s=>s.echoUsed&&s.echoPick===final.echoPick),'Echo choice was not shared');
       console.log('Eight profiles agree on the guest proposal at floor '+fork+' and the '+final.echoPick+' echo at floor '+(fork+1));
       assert(seats.every(s=>s.rings>0),'Missing transmitted field');
       assert(seats.some(s=>s.linkedTurns>0),'No Guard link in the climb');
      }
      assert(seats.every(s=>s.regroups===3&&s.otherRooms>0),'Missing regroup or split');
      assert(seats.some(s=>s.early>0)&&seats.some(s=>s.aid>0),'No cross-room aid');
     }
     if(route==='late')assert(seats.some(s=>s.otherRooms>0));
     console.log('Eight matching final states, all seats won.');
     setTimeout(()=>end(),300);
    }
   }else if(op==='fail'){end('Seat '+idx+', floors '+progress+', revision '+version+' — '+input.error.replaceAll(code||'-------','[invite]'));return}
   return json(200,{ok:true});
  }
  if(req.method!=='GET')return json(404,{});
  const asset=key.startsWith(prefix)&&/^[0-7]$/.test(key.slice(prefix.length))?'/index.html':key;
  const file=path.resolve(assets,'.'+asset);
  if(!file.startsWith(assets+path.sep))return json(404,{});
  const type={'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf','.woff2':'font/woff2','.svg':'image/svg+xml'}[path.extname(file)];
  if(!type)return json(404,{});
  const data=await readFile(file);
  res.writeHead(200,{'content-type':type,'cache-control':'private, max-age=3600'});res.end(data);
 }catch(e){
  if(e.code==='ENOENT')return json(404,{});
  if(!finished)end('Test failed: '+e.message.slice(0,125).replaceAll(code||'-------','[invite]'));
 }
});
server.listen(0,'127.0.0.1',()=>{
 origin='http://127.0.0.1:'+server.address().port;
 const folder=path.resolve(base,'profiles-'+id);
 console.log('Starting',seed,route,'on',destination.origin);
 client=spawn(path.resolve(base,'PartyCheck.exe'),[origin+prefix,folder],{windowsHide:true});
 client.once('exit',code=>{if(!finished)end('WebViews stopped unexpectedly ('+code+')')});
 client.once('error',()=>end('Build PartyCheck.exe first'));
});
