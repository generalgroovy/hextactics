import type {towerIntent} from '../../lib/tower-intent';
import type {Point} from '../../lib/tactics-v22';

type Forecast=ReturnType<typeof towerIntent>;
export default function AlliedOrders({preview,names,hover,focus,highlight,trace,tentative,selectedId}:{selectedId?:string|null;trace:(points:Point[])=>void;tentative:boolean;preview:Forecast;names:Record<string,string>;hover:Point|null;focus:string|null;highlight:(id:string|null)=>void}){
 const {marks,rows,headline,warning}=preview;
 const tile=hover?marks.get(hover.q+','+hover.r):null;
 const selected=rows.find(row=>row.id===focus);
 const effect=tile??selected?.effect;
 const allies=rows.filter(row=>row.id!==selectedId);
 const partner=allies.find(row=>!!row.effect?.combo)??allies.find(row=>row.effect)??allies[0];
 const message=warning||!partner?headline:(names[partner.id]??partner.name)+' · '+partner.brief+
   (partner.effect?.combo?' · Combo +1':partner.effect?.meeting?' · Intercept':'');
 return <details className="t8-intents" onToggle={event=>{if(!event.currentTarget.open)highlight(null)}}>
  <summary><strong>{tentative?'Preview':'Team plan'}</strong><span data-warning={tile?tile.danger:warning}
   data-tip={effect?.rule??message}>{effect?(effect.meeting?'Intercept · ':'')+effect.name+(effect.combo?' · Combo +1':'')+(effect.danger?' · Ally at risk':''):message}</span></summary>
  <div className="t8-orders">
   <small>Select a plan to follow its path.</small>
   {rows.map(row=><button type="button" key={row.id} aria-pressed={focus===row.id}
    onPointerEnter={()=>highlight(row.id)} onPointerLeave={()=>highlight(null)} onFocus={()=>highlight(row.id)} onBlur={()=>highlight(null)}
    onClick={event=>{
     const list=event.currentTarget.closest('details');
     if(list){list.open=false;list.querySelector('summary')?.focus()}
     highlight(null);trace(row.trace);
    }}>
    <span><b>{row.name}</b> · {names[row.id]??'Ally'}</span>
    <span>{row.action}{row.risk&&<b className="t8-warning"> · {row.risk}</b>}</span>
    {row.effect&&<small><i style={{background:row.effect.color}}/>{row.effect.name} · {row.effect.rule}</small>}
   </button>)}
  </div>
 </details>;
}
