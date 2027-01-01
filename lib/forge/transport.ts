// A lost acknowledgement mustn't create another room or another turn.
// Join is keyed by the original seat token. Apply carries one nonce per command.
type Packet={op?:string;nonce?:string};
export async function exchange<T>(send:()=>Promise<Response>,packet?:Packet,live=()=>true,pause=(ms:number)=>new Promise<void>(ok=>setTimeout(ok,ms))):Promise<T|undefined>{
 const retry=packet?.op==='join'||packet?.op==='apply'&&!!packet.nonce;
 for(let n=0;;n++){
  let reply:Response|undefined,data:T&{error?:string};
  try{
   reply=await send();
   if(reply.status===304)return;
   if([502,503,504].includes(reply.status))throw Error('Connection interrupted.');
   data=await reply.json();
  }catch(error){
   if(!retry||n>=2||!live()||reply&&!reply.ok&&![502,503,504].includes(reply.status))throw error;
   await pause(450*(n+1));
   if(!live())return;
   continue;
  }
  if(!reply.ok)throw Error(data.error||'Try reconnecting.');
  return data;
 }
}
