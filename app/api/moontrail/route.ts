import {api,body,token} from '../skirmishes-v18/_shared';
import {RoomError,takeRateLimit} from '@/lib/rooms';
import {trailRequest} from '@/lib/moontrail-server';
export const dynamic='force-dynamic';
export async function POST(request:Request){
  return api(request,'read',async db=>{
    const value=await body(request);
    if(!value||typeof value!=='object'||Array.isArray(value))throw new RoomError(400,'INVALID','Use a party link.');
    const input=value as Record<string,unknown>;
    const key=token(request);
    if(input.action!=='read'){
      const create=input.action==='create';
      await takeRateLimit(db,request.headers.get('cf-connecting-ip')??'local-preview',create?'trail-create':'trail-action',create?24:180,create?3600000:60000);
    }
    return trailRequest(db,key,input);
  });
}
