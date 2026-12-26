/** Accepts the private room code or a copied H.E.X. invite URL. */
export function normalizeTowerInvite(value:string):string {
 const input=value.trim();if(!input)return '';
 let code=input;
 try {
  const parsed=new URL(input,'https://hex.invalid');
  const inviteCode=parsed.searchParams.get('code');
  if(inviteCode)code=inviteCode;
 } catch {}
 return code.toUpperCase().replace(/[\s-]/g,'');
}

export function towerEntryFromUrl(search:string,lastRoomCode:string):{code:string;join:boolean;resumeCode:string} {
 const params=new URLSearchParams(search),code=normalizeTowerInvite(params.get('code')??''),forcedJoin=params.get('join')==='1';
 return {code,join:!!code||forcedJoin,resumeCode:code||(!forcedJoin?normalizeTowerInvite(lastRoomCode):'')};
}
