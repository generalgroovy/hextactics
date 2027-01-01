import {exchange} from '../../lib/forge/transport';
import {useCallback,useEffect,useRef,useState} from 'react';
import {begin,step,type Build,type Run,type Move} from '../../lib/forge/run';
import type {Checks,RecoveryMove} from '../../lib/forge/recovery';
import {heroes,isGift,type SummitGift} from '../../lib/forge/content';

const STORE='hex.expedition.1';
export type View={run:Run;seat:number;code:string;version:number;recovery?:{checks:Checks;now:number;received?:number}};
type Local={view?:View;recent?:string};
function stored(key:string){
 try{return localStorage.getItem(key)??''}catch{return ''}
}
function save(k:string,v:string){
 try{localStorage.setItem(k,v);return true}catch{return false}
}
function previous():Local{
 let view:View|undefined;
 try{
  const v=JSON.parse(stored(STORE));
  if(v?.run?.format==='forge-1'&&v.seat===0&&!v.code&&v.run.seats.length===1&&heroes[v.run.seats[0].hero]&&
   ['rooms','map'].includes(v.run.phase))view=v;
 }catch{}
 return {view,recent:stored(STORE+'.last')};
}
function randomToken(){
 return Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('');
}
async function request(code:string,token:string,body?:object,version=-1,live=()=>true):Promise<View|undefined>{
 const path='/api/forge'+(!body?'?code='+encodeURIComponent(code)+'&version='+version:'');
 const bytes=body&&JSON.stringify({...body,code});
 const data=await exchange<View>(()=>fetch(path,{method:body?'POST':'GET',cache:'no-store',signal:AbortSignal.timeout(18000),
  headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},
  body:bytes}),body,live);
 if(!data)return;
 if(data.recovery)data.recovery.received=Date.now();
 return data;
}
const giftKey=STORE+'.mah';
export function keepGift(gift:SummitGift){
 return save(giftKey,gift);
}
export function useSession(){
 const [local,setLocal]=useState<Local>({});
 const [view,setView]=useState<View>();
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const current=useRef<View|undefined>(undefined),key=useRef(''),epoch=useRef(0),queue=useRef(Promise.resolve()),count=useRef(0);
 useEffect(()=>{setLocal(previous())},[]);
 const accept=useCallback((v:View)=>{
  current.current=v;setView(v);
  if(!v.code){
   if(!save(STORE,JSON.stringify(v)))setError('Storage full. Keep this window open.');
   setLocal(previous());
  }
 },[]);
 function home(){
  epoch.current++;current.current=undefined;key.current='';queue.current=Promise.resolve();count.current=0;
  setView(undefined);setError('');setBusy(false);setLocal(previous());
  if(location.search)window.history.replaceState(null,'',location.pathname);
 }
 function resume(){if(local.view)accept(local.view)}
 async function start(build:Build,seed:string,mode:'solo'|'host'|'join'|'resume',invite=''){
  const gen=++epoch.current;
  setBusy(true);setError('');
  try{
   const gift=stored(giftKey);
   if(mode!=='resume'&&isGift(gift)&&build.sign)build={...build,gift};
   const consume=(v:View)=>{
    if(v.run.phase!=='won'&&v.run.phase!=='lost'&&v.run.seats[v.seat]?.gift===gift&&stored(giftKey)===gift)save(giftKey,'');
   };
   if(mode==='solo'){const game={run:begin(seed,build),seat:0,version:1,code:''};accept(game);consume(game);return}
   const saved=invite&&stored(STORE+'.'+invite);
   key.current=saved||randomToken();
   const v=await request(invite,key.current,mode==='resume'?undefined:{op:mode==='host'?'create':'join',build,seed},-1,()=>gen===epoch.current);
   if(!v||epoch.current!==gen)return;
   if(!save(STORE+'.'+v.code,key.current))setError('Rejoin unavailable. Keep this window open.');
   save(STORE+'.last',v.code);
   window.history.replaceState(null,'','/tower?join='+v.code);
   accept(v);if(mode!=='resume')consume(v);
  }catch(e){if(epoch.current===gen)setError((e as Error).message)}
  finally{if(epoch.current===gen)setBusy(false)}
 }
 // Fetches never replace a newer snapshot, even after a local rejoin.
 useEffect(()=>{
  if(!view?.code)return;
  let live=true,timer=0,miss=0;
  const poll=async()=>{
   const v=current.current;if(!v?.code||!live)return;
   try{
    const reply=await request(v.code,key.current,undefined,v.version);
    if(live&&reply&&reply.version>(current.current?.version??0))accept(reply);
    if(live&&miss>=2)setError('');miss=0;
   }catch{if(live&&++miss>=2)setError('Reconnecting…')}
   if(live)timer=window.setTimeout(poll,document.hidden?4000:miss?2500:v.run.phase==='rooms'||v.run.phase==='lobby'?500:850);
  };
  timer=window.setTimeout(poll,750);
  return ()=>{live=false;clearTimeout(timer)};
 },[view?.code,accept]);
 function send(move:Move|RecoveryMove){
  const v=current.current;
  if(!v)return;
  const command={...move,floor:v.run.floor};
  setError('');
  if(!v.code){
   if(command.op==='ping'||command.op==='cover')return;
   try{accept({...v,run:step(v.run,v.seat,command),version:v.version+1})}
   catch(e){setError((e as Error).message)}
   return;
  }
  const gen=epoch.current,nonce=randomToken().slice(0,20);
  if(move.op!=='plan'){count.current++;setBusy(true)}
  queue.current=queue.current.then(async()=>{
   if(gen!==epoch.current)return;
   try{
    const reply=await request(v.code,key.current,{op:'apply',command,nonce},-1,()=>gen===epoch.current);
    if(gen===epoch.current&&reply&&reply.version>(current.current?.version??0))accept(reply);
   }catch(e){
    if(gen===epoch.current)setError((e as Error).message);
   }finally{
    if(gen===epoch.current&&move.op!=='plan'&&--count.current===0)setBusy(false);
   }
  });
 }
 return {view,local,start,resume,home,busy,error,send,setError};
}
export type Session=ReturnType<typeof useSession>;
