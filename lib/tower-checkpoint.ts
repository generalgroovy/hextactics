/** The visible session and the last saved string can differ if a write
 * failed. Keep the current in-memory turn before a deliberate replacement.
 * The storage adapter chooses durable storage or a per-tab fallback. */
export type ClimbStorage={
 read:(key:string)=>string|null;
 write:(key:string,value:string)=>boolean;
};
export function persistClimb(store:ClimbStorage,key:string,expected:string|null,next:string,previous?:string) {
 const current=store.read(key);
 if(current!==expected)return 'changed';
 if(previous!==undefined && previous!==next){
  const copy=key+'-previous';
  if(!store.write(copy,previous)||store.read(copy)!==previous)return 'backup';
  if(store.read(key)!==expected)return 'changed';
 }
 if(!store.write(key,next)||store.read(key)!==next)return 'failed';
 return 'saved';
}
