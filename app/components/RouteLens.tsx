'use client';
import {useRef,useState,type PointerEvent,type ReactNode} from 'react';
import {routeView,ROUTE_FIT,wheelFactor,zoomRoute,type RouteView} from '../../lib/tactical-camera';
import {useWheel} from './useBoardCamera';

export default function RouteLens({children,lanes}:{children:ReactNode;lanes:number}){
 const ref=useRef<HTMLDivElement>(null);
 const [view,setView]=useState(ROUTE_FIT);
 const [dragging,setDragging]=useState(false);
 const start=useRef<{id:number;x:number;y:number;view:RouteView}|null>(null);
 const moved=useRef(false);
 useWheel(ref,event=>{
  if(start.current)return;
  const {left,top,width,height}=ref.current!.getBoundingClientRect();
  const at={x:(event.clientX-left)/width,y:(event.clientY-top)/height};
  setView(last=>zoomRoute(last,wheelFactor(event.deltaY,event.deltaMode,height),at));
 });
 function down(event:PointerEvent<HTMLDivElement>){
  if(!event.isPrimary||event.button!==0)return;
  moved.current=false;
  if(view.zoom>1)start.current={id:event.pointerId,x:event.clientX,y:event.clientY,view};
 }
 function move(event:PointerEvent<HTMLDivElement>){
  const origin=start.current;
  if(!origin||event.pointerId!==origin.id)return;
  const dx=event.clientX-origin.x,dy=event.clientY-origin.y;
  if(!moved.current){
   if(Math.hypot(dx,dy)<5)return;
   event.currentTarget.setPointerCapture(origin.id);
   moved.current=true;setDragging(true);
  }
  const {width,height}=event.currentTarget.getBoundingClientRect();
  setView(routeView(origin.view.zoom,origin.view.x+dx/width,origin.view.y+dy/height));
 }
 function end(event:PointerEvent<HTMLDivElement>){
  if(event.pointerId!==start.current?.id)return;
  start.current=null;setDragging(false);
 }
 return <>
  <div ref={ref} className="trm-chart" data-lanes={lanes} data-zoomed={view.zoom>1} data-panning={dragging}
    role="group" aria-label={lanes+' tower paths'} aria-description="Wheel to zoom, drag to pan. Plus and minus zoom, zero resets."
    onPointerDown={down} onPointerMove={move} onPointerCancel={end} onPointerUp={end} onLostPointerCapture={end}
    onClickCapture={e=>{if(moved.current&&e.detail>0){moved.current=false;e.preventDefault();e.stopPropagation()}}}
    onFocus={e=>{
     if(view.zoom===1||!e.target.matches('.trm-node:focus-visible'))return;
     const a=e.target.getBoundingClientRect(),b=e.currentTarget.getBoundingClientRect();
     if(a.left<b.left||a.right>b.right||a.top<b.top||a.bottom>b.bottom)setView(ROUTE_FIT);
    }}
    onKeyDown={e=>{
     if(e.ctrlKey||e.altKey||e.metaKey||!['+','=','-','0'].includes(e.key))return;
     e.preventDefault();
     const a=e.target instanceof HTMLElement?e.target.getBoundingClientRect():e.currentTarget.getBoundingClientRect();
     const b=e.currentTarget.getBoundingClientRect();
     const at={x:(a.left+a.width/2-b.left)/b.width,y:(a.top+a.height/2-b.top)/b.height};
     setView(last=>e.key==='0'?ROUTE_FIT:zoomRoute(last,e.key==='-'?1.24:1/1.24,at));
    }}>
    <div className="hx-route-layer" style={{transform:'translate('+view.x*100+'%, '+view.y*100+'%) scale('+view.zoom+')'}}>{children}</div>
  </div>
  {view.zoom>1&&<button type="button" className="hx-map-fit" onClick={()=>setView(ROUTE_FIT)} data-tip="Fit all paths · Wheel to zoom, drag to pan" aria-label="Fit all paths">⊞ Fit</button>}
 </>;
}
