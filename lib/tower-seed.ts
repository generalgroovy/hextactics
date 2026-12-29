/** A seed describes public geography. Build share URLs from the origin, never
 * from the current URL, which might contain a private room code. */
export function towerSeed(input:string):string {
 if(typeof input==='string'){
  const seed=input.trim().toUpperCase();
  if(/^[A-Z0-9][A-Z0-9 -]{0,23}$/.test(seed))return seed;
 }
 throw new Error('Use 1–24 letters or numbers. Spaces and hyphens are allowed after the first character.');
}

export function linkedSeed(search:string):string|undefined {
 const query=new URLSearchParams(search);
 if(query.has('code')||query.get('join')==='1'||!query.has('seed'))return;
 if(query.getAll('seed').length!==1)throw new Error('Use one map seed per link.');
 return towerSeed(query.get('seed')!);
}
export function towerSeedPath(seed:string,friends=false){
 const query=new URLSearchParams();
 if(friends)query.set('play','friends');
 query.set('seed',towerSeed(seed));
 return '/tower?'+query.toString();
}
export function shareTowerMap(origin:string,seed:string){
 return new URL(towerSeedPath(seed),new URL(origin).origin).href;
}
