import {env} from 'cloudflare:workers';
import {RoomError,takeRateLimit,type RoomDatabase} from '@/lib/rooms';
import {towerRequestBody} from '@/lib/tower-http-v22';
import {token} from '../rooms/_shared';
import {Invalid} from '@/lib/forge/run';
import {inspectRoom,writeRoom,type RequestData} from '@/lib/forge/rooms';

export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
async function handle(request:Request,read:boolean){
 try{
  const origin=request.headers.get('origin'),url=new URL(request.url);
  if(origin&&origin!==url.origin)throw new RoomError(403,'ORIGIN','Open the game directly.');
  const db=(env as Cloudflare.Env).DB as RoomDatabase,secret=token(request);
  const address=request.headers.get('cf-connecting-ip')??'local';
  await takeRateLimit(db,address,read?'forge-view':'forge-order',read?1200:500,60000);
  if(read){
   const room=await inspectRoom(db,url.searchParams.get('code')??'',secret,Number(url.searchParams.get('version')??-1));
   return room?Response.json(room,{headers}):new Response(null,{status:304,headers});
  }
  const input=await towerRequestBody(request) as RequestData;
  if(!input)throw new Invalid('Choose a room.');
  if(input.op==='create')await takeRateLimit(db,address,'forge-create',24,3600000);
  return Response.json(await writeRoom(db,input,secret),{headers});
 }catch(e){
  const status=e instanceof Invalid?409:e instanceof RoomError?e.status:503;
  return Response.json({error:status===503?'Room unavailable. Try reconnecting.':(e as Error).message},{status,headers});
 }
}
export const GET=(request:Request)=>handle(request,true);
export const POST=(request:Request)=>handle(request,false);
