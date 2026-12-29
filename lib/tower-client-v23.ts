import {readCampaignStorage,writeCampaignStorage,type CampaignStorage} from './campaign-storage-v20.ts';
import type {TowerRoomSnapshot} from './tower-rooms-v23.ts';
import {towerViewStamp} from './tower-view.ts';
export type TowerCredentials={code:string;token:string;seat:number};
export type TowerResponse={room:TowerRoomSnapshot;code?:string;token?:string;seat?:number};
export class TowerResponseError extends Error{readonly code:string;readonly status:number;constructor(message:string,code:string,status:number){super(message);this.code=code;this.status=status;}}
export const TOWER_PENDING_ENTRY_KEY='hex-tower-coop-pending-v23';
const roomCode=/^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{12}$/;
export function isCredentials(value:unknown,expectedCode?:string):value is TowerCredentials{
 const input=value as TowerCredentials|null;
 return !!input&&typeof input.code==='string'&&roomCode.test(input.code)
  &&(expectedCode===undefined||input.code===expectedCode)
  &&typeof input.token==='string'&&/^[a-f0-9]{64}$/.test(input.token)
  &&Number.isInteger(input.seat)&&input.seat>=0&&input.seat<8;
}
export function isSnapshot(value:unknown):value is TowerRoomSnapshot{
 const input=value as TowerRoomSnapshot|null;
 return !!input&&input.protocolVersion===23&&typeof input.code==='string'&&roomCode.test(input.code)
  &&Number.isSafeInteger(input.version)&&input.version>=0
  &&typeof input.runId==='string'&&typeof input.stepId==='string'
  &&Array.isArray(input.players)&&input.players.length>=2&&input.players.length<=8
  &&Number.isInteger(input.yourSeat)&&input.yourSeat>=0&&input.yourSeat<input.players.length&&!!input.players[input.yourSeat];
}
async function response(reply:Response,code?:string):Promise<TowerResponse>{
 let body:TowerResponse&{error?:string};
 try{body=await reply.json()}catch{
  throw new TowerResponseError('The server response could not be read. Try again.','INVALID_RESPONSE',reply.ok?503:reply.status);
 }
 if(!reply.ok)throw new TowerResponseError(body?.error??'The climb could not be updated.',body?.code??'SERVICE_UNAVAILABLE',reply.status);
 if(!isSnapshot(body?.room)||code!==undefined&&code!==body.room.code
  ||body.code!==undefined&&body.code!==body.room.code||body.seat!==undefined&&body.seat!==body.room.yourSeat)
  throw new TowerResponseError('Reload to use the current tower rules.','INVALID_RESPONSE',503);
 return body;
}
export type TowerTransientRetry={attempt:1|2;delayMs:number;status?:number};
export type TowerTransportOptions={
 onRetry?:(retry:TowerTransientRetry)=>void;
 fetcher?:typeof fetch;
 wait?:(delayMs:number,signal?:AbortSignal)=>Promise<void>;
};
const retryDelays=[250,700] as const;
const transientStatuses=new Set([502,503,504]);
const aborted=(error:unknown,signal?:AbortSignal)=>Boolean(signal?.aborted||error&&typeof error==='object'&&'name' in error&&(error.name==='AbortError'||error.name==='TimeoutError'));
function retryIdentity(method:string,body:BodyInit|null|undefined):boolean {
 if(method==='GET')return body==null;
 if(method!=='POST'||typeof body!=='string')return false;
 try{
  const value=JSON.parse(body);
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const entry=['create','join'].includes(value.action)&&typeof value.clientToken==='string'&&/^[a-f0-9]{64}$/.test(value.clientToken);
  const action=typeof value.action==='string'&&typeof value.requestId==='string'&&/^[a-zA-Z0-9_-]{8,80}$/.test(value.requestId)&&typeof value.runId==='string'&&value.runId.length>0&&typeof value.stepId==='string'&&value.stepId.length>0;
  return ['create','join'].includes(value.action)?entry:action;
 }catch{return false;}
}
function retryWait(delayMs:number,signal?:AbortSignal):Promise<void>{
 return new Promise((resolve,reject)=>{
  if(signal?.aborted){reject(signal.reason??new DOMException('Aborted','AbortError'));return;}
  const stop=()=>{clearTimeout(timer);signal?.removeEventListener('abort',stop);reject(signal?.reason??new DOMException('Aborted','AbortError'));};
  const timer=setTimeout(()=>{signal?.removeEventListener('abort',stop);resolve();},delayMs);
  signal?.addEventListener('abort',stop,{once:true});
 });
}
/** Retries preserve the exact serialized identity and payload. Only requests
 * the service can replay safely receive at most two extra attempts. */
export async function towerTransport(url:string|URL,init:RequestInit={},options:TowerTransportOptions={}):Promise<Response>{
 const target=String(url),request={...init,headers:new Headers(init.headers)},signal=init.signal??undefined,method=(init.method??'GET').toUpperCase();
 const safe=retryIdentity(method,request.body),fetcher=options.fetcher??fetch,wait=options.wait??retryWait;
 for(let attempt=0;;attempt++){
  if(signal?.aborted)throw signal.reason??new DOMException('Aborted','AbortError');
  let reply:Response;
  try{reply=await fetcher(target,request);}catch(error){
   if(!safe||attempt>=retryDelays.length||aborted(error,signal))throw error;
   options.onRetry?.({attempt:(attempt+1) as 1|2,delayMs:retryDelays[attempt]});
   await wait(retryDelays[attempt],signal);continue;
  }
  if(!safe||attempt>=retryDelays.length||!transientStatuses.has(reply.status))return reply;
  if(signal?.aborted)throw signal.reason??new DOMException('Aborted','AbortError');
  try{await reply.body?.cancel();}catch{/* A failed response body is discarded before the retry. */}
  options.onRetry?.({attempt:(attempt+1) as 1|2,delayMs:retryDelays[attempt],status:reply.status});
  await wait(retryDelays[attempt],signal);
 }
}
const endpoint=(code:string,watch?:number)=>`/api/tower-v23/${encodeURIComponent(code)}${watch===undefined?'':`?watch=${watch}`}`;
const headers=(token?:string)=>({'X-Confluence-Protocol':'23',...(token?{Authorization:`Bearer ${token}`}:{})});
// One deadline covers headers, retries, backoff and the response stream. A lost
// acknowledgement must release both the poller and the ordered write queue.
async function roomRequest(url:string,init:RequestInit,code?:string,view?:TowerRoomSnapshot):Promise<TowerResponse>{
 const caller=init.signal,controller=new AbortController();
 const cancel=()=>controller.abort(caller?.reason);
 if(caller?.aborted)cancel();
 else caller?.addEventListener('abort',cancel,{once:true});
 const timeout=new TowerResponseError('Connection timed out. Retry to check the same request.','TIMEOUT',504);
 const timer=setTimeout(()=>controller.abort(timeout),init.method==='POST'?30000:12000);
 try{
  const reply=await towerTransport(url,{...init,signal:controller.signal});
  const result=reply.status===304&&view?{room:view}:await response(reply,code);
  controller.signal.throwIfAborted();
  return result;
 }catch(error){
  if(controller.signal.aborted)throw controller.signal.reason;
  throw error;
 }finally{
  clearTimeout(timer);
  caller?.removeEventListener('abort',cancel);
 }
}
export async function enterTowerRoom(body:Record<string,unknown>):Promise<TowerResponse>{
 const code=body.action==='join'&&typeof body.code==='string'?body.code.trim().toUpperCase():undefined;
 return roomRequest('/api/tower-v23',{method:'POST',headers:{...headers(),'Content-Type':'application/json'},body:JSON.stringify(body)},code);
}
export async function fetchTowerRoom(code:string,token:string,watch?:number,signal?:AbortSignal,previous?:TowerRoomSnapshot):Promise<TowerResponse>{
 const view=previous?.code===code&&previous.watch?.seat===watch?previous:undefined;
 return roomRequest(endpoint(code,watch),{headers:{...headers(token),...(view?{'X-Tower-View':towerViewStamp(view)}:{})},cache:'no-store',signal},code,view);
}
export async function requestTowerAction(code:string,token:string,body:Record<string,unknown>,watch?:number):Promise<TowerResponse>{
 return roomRequest(endpoint(code,watch),{method:'POST',headers:{...headers(token),'Content-Type':'application/json'},body:JSON.stringify(body)},code);
}

/** Snapshot freshness and local edit acknowledgement are independent. If a
 * poll overtook the final draft reply, adopt the newest own-seat plan now.
 * The next poll can return 304, with no new object to trigger a rebase. */
export function reconcileTowerSnapshot(
 current:TowerRoomSnapshot|null,incoming:TowerRoomSnapshot,
 local:{dirty:boolean;revision:number;ackRevision?:number},
){
 const room=current&&current.code===incoming.code&&current.version>incoming.version?current:incoming;
 const changed=!current||current.runId!==room.runId||current.stepId!==room.stepId;
 const acknowledged=local.ackRevision===local.revision;
 const adopt=changed||(local.dirty?acknowledged:room!==current);
 return {room,changed,acknowledged,plan:adopt?(room.session?.plan??{orders:[]}):undefined};
}

type TowerWrite=()=>Promise<boolean|'retry'>;
/** Drafts can queue without freezing the board. A deliberate action such as
 * Ready locks editing immediately, even while a previous draft is in flight.
 * A manual retry runs the original task, including its identity and guards. */
export function createTowerWriter(onBusy:(busy:boolean)=>void){
 let tail=Promise.resolve(),generation=0,busy=false,pending:TowerWrite|undefined;
 function submit(write:TowerWrite,draft=false):Promise<boolean>{
  if(!draft&&busy)return Promise.resolve(false);
  const active=generation;
  if(!draft){pending=undefined;busy=true;onBusy(true);}
  const send=async()=>{
   if(active!==generation)return false;
   try{
    const outcome=await write();
    if(active!==generation)return false;
    if(!draft&&outcome==='retry')pending=write;
    return outcome===true;
   }finally{
    if(!draft&&active===generation){busy=false;onBusy(false);}
   }
  };
  const result=tail.then(send);
  tail=result.then(()=>{},()=>{});
  return result;
 }
 return {
  submit,
  get busy(){return busy;},
  retry:()=>pending?submit(pending):undefined,
  discardRetry:()=>{pending=undefined;},
  // An old room must neither delay nor unlock a new room's writes.
  reset(){generation++;tail=Promise.resolve();pending=undefined;busy=false;onBusy(false);},
 };
}
export function prepareTowerEntry(fingerprint:string,newToken:()=>string,local:CampaignStorage,session:CampaignStorage):string{let token:string|undefined;try{const saved=JSON.parse(readCampaignStorage(TOWER_PENDING_ENTRY_KEY,local,session)??'null');if(saved?.fingerprint===fingerprint&&typeof saved.token==='string'&&/^[a-f0-9]{64}$/.test(saved.token))token=saved.token;}catch{}token??=newToken();writeCampaignStorage(TOWER_PENDING_ENTRY_KEY,JSON.stringify({fingerprint,token}),local,session);return token;}
export function acknowledgeTowerEntry(local:CampaignStorage,session:CampaignStorage):void{writeCampaignStorage(TOWER_PENDING_ENTRY_KEY,'null',local,session);}
export function preservesTowerEditor(previous:TowerRoomSnapshot|null,next:TowerRoomSnapshot):boolean{return !!previous&&previous.code===next.code&&previous.runId===next.runId&&previous.session?.run.phase==='route'&&next.session?.run.phase==='route'&&previous.session.run.floor===next.session.run.floor;}
