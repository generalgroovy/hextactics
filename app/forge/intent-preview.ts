import type {Battle,Order} from '../../lib/forge/model.ts';
import {choose,consider} from '../../lib/forge/ai.ts';
import {orderHints,type Front} from '../../lib/forge/run.ts';

// During the first two floors the game openly shows every rival order.
// Later the only public preview is the coarse hint, plus actual scout reports.
// A streamed draft or ready flag alone never changes the enemy decision.
// Cache only what can be displayed. The resolver always computes its own plan.
const recent=new Map<string,{visible:Order[];hints:ReturnType<typeof orderHints>}>();
function remember(id:string,b:Battle,orders:Order[]){
 const result=b.floor<=2?{visible:orders,hints:[]}:{visible:[],hints:orderHints(orders)};
 if(recent.size>=3)recent.delete(recent.keys().next().value!);
 recent.set(id,result);
 return result;
}
function read(b:Battle){
 const id=JSON.stringify(b);
 return recent.get(id)??remember(id,b,choose(b,'foes'));
}
export function prepareOpening(b:Battle){
 if(b.winner)return;
 const id=JSON.stringify(b);
 if(recent.has(id))return;
 const job=consider(b,'foes','mixed',true);
 let timer:ReturnType<typeof setTimeout>;
 function slice(){
  if(recent.has(id))return;
  const until=performance.now()+2;
  do{
   const step=job.next();
   if(step.done){remember(id,b,step.value);return}
  }while(performance.now()<until);
  timer=setTimeout(slice,0);
 }
 slice();
 return ()=>clearTimeout(timer);
}
export function publicPreview(f:Front){
 const b=f.game!;
 const {visible,hints}=read(b);
 return {exact:b.floor<=2?visible:f.reports,hints};
}
