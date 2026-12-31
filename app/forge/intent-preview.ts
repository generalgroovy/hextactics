import type {Battle,Order} from '../../lib/forge/model.ts';
import {choose} from '../../lib/forge/ai.ts';
import {intents,type Front} from '../../lib/forge/run.ts';

// During the first two floors the game openly shows every rival order.
// Later the only public preview is the coarse hint, plus actual scout reports.
// A streamed draft or ready flag alone never changes the enemy decision.
// Cache only what can be displayed. The resolver always computes its own plan.
const recent=new Map<string,{visible:Order[];hints:ReturnType<typeof intents>}>();
function read(b:Battle){
 const id=JSON.stringify(b);
 const saved=recent.get(id);
 if(saved)return saved;
 const result=b.floor<=2?{visible:choose(b,'foes'),hints:[]}:
  {visible:[],hints:b.winner?[]:intents(b)};
 if(recent.size>=2)recent.delete(recent.keys().next().value!);
 recent.set(id,result);
 return result;
}
export function prepareOpening(b:Battle){
 if(b.floor===1&&!b.winner)read(b);
}
export function publicPreview(f:Front){
 const b=f.game!;
 const {visible,hints}=read(b);
 return {exact:b.floor<=2?visible:f.reports,hints};
}
