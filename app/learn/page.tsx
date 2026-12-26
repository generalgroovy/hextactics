import {redirect} from 'next/navigation';

// Bookmarks shared before Tower taught its own opening still start a real run.
export default async function Learn({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){
 const {play,code}=await searchParams;
 if(typeof code==='string')redirect('/tower?play=friends&code='+encodeURIComponent(code));
 redirect(play==='friends'?'/tower?play=friends':'/tower');
}
