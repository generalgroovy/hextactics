"use client";
import RouteLens from './RouteLens';
import {useEffect,useRef,useState,type KeyboardEvent} from 'react';
import {towerRouteGraph} from '../../lib/tower-route-map';
import {towerRoomChoices,type TowerRun,type TowerRoom} from '../../lib/tower-v23';
import {doorRisk,routeClues} from '../../lib/tower-route-view';
import type {ScoutNote,ScoutReport} from '../../lib/tower-scouting-actions';
import TowerRoomPreview from './TowerRoomPreviewV43';
import {BattleInsight} from './BattleInsightV24';
import './tower-route-map.css';
import './route-focus.css';

type Sign=TowerRoom['kind']|'boss';
// Shared map signs for the current fork and visited rooms.
function Signpost({kind}:{kind:Sign}){
 return <svg className="td-sign" data-sign={kind} aria-hidden="true" viewBox="0 0 16 16" shapeRendering="crispEdges">
  {kind==='combat'?<><path fill="#d0edeb" d="M1 1h3v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v3H9v-1H8v-1H7V9H6V8H5V7H4V6H3V5H2V4H1ZM12 1h3v3h-1v1h-1v1h-1v1h-1v1h-1V7H9V6H8V5h1V4h1V3h1V2h1ZM4 9h1V8h1v1h1v1h1v1H7v1H4Z"/><path fill="#ffb562" d="M1 13h2v-2H2V9h2v1h1v1h1v1h1v2H5v-1H3v2H1Zm12-2v2h2v2h-2v-2h-2v1H9v-2h1v-1h1v-1h1V9h2v2Z"/></>:kind==='elite'?<><path fill="#ff927c" d="M0 1h2v3h2V3h8v1h2V1h2v5h-2v5h-3v3H9v-2H7v2H5v-3H2V6H0Z"/><path fill="#532535" d="M4 6h3v3H4Zm5 0h3v3H9ZM7 9h2v2H7Z"/></>:kind==='camp'?<><path fill="#7bdbae" d="M1 12h1v-2h2V8h1V6h1V4h1V2h2v2h1v2h1v2h1v2h2v2h1v2H1Z"/><path fill="#204554" d="M7 8h2v2h1v2h1v2H5v-2h1v-2h1Z"/></>:kind==='recruit'?<path fill="#79caf4" d="M2 3h7v1h5v6H8V9H4v6H2ZM6 1h2v2H6Z"/>:kind==='boss'?<path fill="#ffcc72" d="M1 2h3v3h2V2h4v3h2V2h3v6h-2v5h2v2H9v-5H7v5H1v-2h2V8H1Z"/>:<path fill="#d5aeff" d="M4 1h8v2h2v5h-2v1h-2v2H6V8h2V7h2V4H6v2H2V3h2Zm2 12h4v3H6Z"/>}
 </svg>
}
/** Both representations move focus and preview only. Browser history and
 * assistive technology shortcuts must keep their modifier keys. */
function browseDoors(event:KeyboardEvent<HTMLElement>,selector:string,onSelect?:(id:string)=>void){
 if(event.altKey||event.metaKey||event.ctrlKey||event.shiftKey||event.defaultPrevented)return;
 const key=event.key;
 if(!['ArrowLeft','ArrowRight','Home','End'].includes(key))return;
 const items=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>(selector));
 const index=items.indexOf(event.target as HTMLButtonElement);
 if(index<0)return;
 event.preventDefault();
 const next=items[key==='Home'?0:key==='End'?items.length-1:(index+(key==='ArrowLeft'?-1:1)+items.length)%items.length];
 next.focus({preventScroll:true});
 onSelect?.(next.dataset.pathId!);
}
/** The entire graph fits at default zoom. The card picker remains usable when panned. */
export function routeMapLayout(lanes:number){
 const width=800,height=300,step=(width-56)/lanes,start=28+step/2;
 return {width,height,minWidth:0,position:(floor:number,lane:number)=>({x:floor===9?width/2:start+lane*step,y:18+(9-floor)*33})};
}
const roomPath=(id:string)=>String.fromCharCode(65+Number(id.match(/-(\d+)$/)?.[1]??0));
const ROOM_LEGEND=[
 {kind:'combat',label:'Battle',detail:'Defeat every enemy. Each defeated enemy type teaches its spell. Victory restores HP and lets you pick a reward.'},
 {kind:'elite',label:'Elite',detail:'A stronger fight. Training rewards, when offered, give up to 2 affinity. Inspect or scout the room before committing.'},
 {kind:'camp',label:'Rest',detail:'No fight or entry cost. Choose one available benefit; recovery restores up to 4 HP to each fighter.'},
 {kind:'recruit',label:'Recruit',detail:'Choose a champion or creature. Keep up to three fighters; at capacity, replace a recruit or creature. Starting champions stay.'},
 {kind:'event',label:'Event',detail:'The first fighter pays 2 HP and must have at least 3 HP. Choose one offered benefit; the exact choices stay hidden until entry.'},
] as const;
export function previewRoomId(rooms:readonly Pick<TowerRoom,'id'>[],preview:string|undefined,committed?:string|null):string|undefined{
 return rooms.some(room=>room.id===preview)?preview:rooms.some(room=>room.id===committed)?committed!:rooms[0]?.id;
}
export function committedPreviewId(rooms:readonly Pick<TowerRoom,'id'>[],preview:string|undefined,previous?:string|null,committed?:string|null):string|undefined{
 return committed&&committed!==previous&&rooms.some(room=>room.id===committed)?committed:preview;
}
export function TowerRouteMap({run,choices,encounterCount,selected,committed,onSelect,roomPlayers={},disabled=false,scoutedIds=new Set(run.scouting?.reports.map(report=>report.roomId))}:{choices?:readonly TowerRoom[];encounterCount?:(id:string)=>number|undefined;scoutedIds?:ReadonlySet<string>;run:TowerRun;selected?:string;committed?:string|null;onSelect?:(id:string)=>void;roomPlayers?:Record<string,string[]>;disabled?:boolean}){
 const graph=towerRouteGraph(run.seed,run.routePlayers),lanes=graph.filter(node=>node.floor===1).length,{width,height,position}=routeMapLayout(lanes);
 // Hidden floors need connectivity only. Do not construct future enemies,
 // terrain and prize data on each mouse or network update.
 const reachable=choices??towerRoomChoices({...run,phase:'route'});
 const rooms=[...run.history,...reachable];
 const byId=new Map(rooms.map(room=>[room.id,room]));
 const available=new Set(reachable.map(room=>room.id)),visited=new Set(run.history.map(room=>room.id));
 const branch=graph.find(n=>n.id===selected);
 // A player's own committed marker stays put while they inspect another
 // path. It must not be counted as a friend when calculating a reunion.
 const friends=graph.filter(n=>n.floor===run.floor&&n.id!==selected&&(roomPlayers[n.id]?.length??0)>Number(committed===n.id));
 const meeting=new Set(friends.length?branch?.next.filter(id=>friends.every(n=>n.next.includes(id))):[]);
 const routes=new Set([...visited,...available,...friends.map(n=>n.id)]);
 for(const n of graph)if(n.floor>=run.floor&&routes.has(n.id))for(const id of n.next)routes.add(id);
 return <section className="trm-map" aria-label="Tower route map" onKeyDown={event=>{if(!disabled)browseDoors(event,'.trm-node[data-current=true]',onSelect)}}>
  <header><strong>Route</strong><span>Floor {run.floor} / 9</span></header>
  <RouteLens key={run.floor} lanes={lanes}>
   <div className="trm-active-floor" style={{top:`${position(run.floor,0).y/height*100}%`}} aria-hidden="true"/>
   {Array.from({length:9},(_,index)=>index+1).map(floor=><span className="trm-floor" data-active={floor===run.floor} key={floor} style={{top:`${position(floor,0).y/height*100}%`}} aria-hidden="true">{floor}</span>)}
   <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true" className="trm-paths">
    {graph.flatMap(node=>node.next.map(id=>{
     if(!routes.has(node.id)||!routes.has(id))return null;
     const next=graph.find(entry=>entry.id===id)!,a=position(node.floor,node.lane),b=position(next.floor,next.lane),taken=visited.has(node.id)&&(visited.has(next.id)||run.currentRoom?.id===next.id);
     return <path key={`${node.id}:${id}`} d={`M${a.x} ${a.y} C${a.x} ${a.y-15} ${b.x} ${b.y+15} ${b.x} ${b.y}`} data-friend={meeting.has(id)&&friends.includes(node)||undefined} data-distant={node.floor>run.floor||undefined} data-past={node.floor<run.floor-1||undefined} data-to-choice={next.id===selected&&visited.has(node.id)||undefined} className={taken?'is-travelled':selected===node.id?'is-option':node.floor===run.floor-1&&visited.has(node.id)?'is-next':''}/>;
    }))}
   </svg>
   {graph.map(node=>{
    const room=byId.get(node.id)!,point=position(node.floor,node.lane),canChoose=node.floor===run.floor&&available.has(node.id),done=visited.has(node.id),people=roomPlayers[node.id]??[],revealed=!!room&&(done||scoutedIds.has(node.id)),name=revealed?room.name:'Unscouted',path=node.floor===9?'Final room':`Path ${roomPath(node.id)}`,chosen=committed===node.id;
    const risk=revealed?doorRisk(run,room,canChoose?encounterCount?.(room.id):undefined):undefined;
    const hint=meeting.has(node.id)?'Routes can meet here':risk?.detail;
    const party=people.length?people[0]:chosen?'Chosen':undefined;
    return <button type="button" key={node.id} className="trm-node" data-path-id={node.id} data-meet={meeting.has(node.id)||undefined} data-unreachable={!routes.has(node.id)||undefined} data-mark={!revealed?'hidden':node.floor===9?'boss':room.kind} style={{left:`${point.x/width*100}%`,top:`${point.y/height*100}%`}} data-current={canChoose} data-visited={done} data-chosen={selected===node.id} data-committed={chosen} data-forward={node.floor===run.floor+1&&graph.some(a=>a.id===selected&&a.next.includes(node.id))||undefined} data-future={node.floor>run.floor} data-company={people.length>0} aria-label={`Floor ${node.floor}, ${path}, ${name}${hint?', '+hint:''}${chosen?', chosen destination':''}${canChoose?', preview available':done?', visited':', not reachable now'}${people.length?`, ${people.join(', ')}`:''}`} aria-pressed={canChoose?selected===node.id:undefined} aria-disabled={!canChoose||disabled} tabIndex={canChoose?0:-1} onClick={()=>canChoose&&!disabled&&onSelect?.(node.id)} data-tip={`${path} · ${name}${chosen?' · Chosen':''}${hint?` · ${hint}`:''}${people.length?` · ${people.join(', ')}`:''}`}>
     <span aria-hidden="true">{meeting.has(node.id)?'◆':done?'✓':canChoose?<strong className="trm-path-letter">{node.floor===9?'9':roomPath(node.id)}</strong>:!revealed?<span className="trm-mystery">?</span>:<Signpost kind={room.floor===9?'boss':room.kind}/>}</span>
     {meeting.has(node.id)&&<strong className="hx-meet-name" aria-hidden="true">Meet</strong>}
     {people.length>=1&&<b aria-hidden="true" data-path-party={chosen?'mine':'ally'}>{people.length}</b>}
     {canChoose&&<em className="fx-path" aria-hidden="true">
       {risk&&<Signpost kind={node.floor===9?'boss':room.kind}/>}
       {risk?<span className="hx-door-lines"><span>{risk.label}</span>{party&&<span>{party}</span>}</span>:party&&<span>{party}</span>}
     </em>}
    </button>;
   })}
  </RouteLens>
  <footer aria-label="Room types">{ROOM_LEGEND.filter(entry=>rooms.some(room=>(visited.has(room.id)||scoutedIds.has(room.id))&&(room.floor===9?'boss':room.kind)===entry.kind)).map(entry=><BattleInsight key={entry.kind} title={`${entry.label} room`} label={<><Signpost kind={entry.kind}/>{entry.label}</>}><p>{entry.detail}</p></BattleInsight>)}</footer>
 </section>;
}
export default function TowerRouteChoices({run,doubleScout,regroupSeats,roomSeats,onChoose,onScout,scoutReports=[],scoutFeed=[],roomPlayers={},lockedChoice,cooperative=false,disabled=false,roomActionLabel,encounterCount}:{run:TowerRun;doubleScout?:boolean;regroupSeats?:number[];roomSeats?:Record<string,number[]>;onChoose:(id:string)=>void;onScout?:(actorId:string,roomId:string)=>void;scoutReports?:readonly ScoutReport[];scoutFeed?:readonly ScoutNote[];roomPlayers?:Record<string,string[]>;lockedChoice?:string|null;cooperative?:boolean;disabled?:boolean;roomActionLabel?:(id:string)=>string;encounterCount?:(id:string)=>number|undefined}){
 const rooms=towerRoomChoices(run),[preview,setPreview]=useState<string|undefined>(lockedChoice??rooms[0]?.id),previousCommit=useRef(lockedChoice),selected=previewRoomId(rooms,preview,lockedChoice),room=rooms.find(room=>room.id===selected);
 useEffect(()=>{const previous=previousCommit.current;previousCommit.current=lockedChoice;if(previous!==lockedChoice)setPreview(current=>committedPreviewId(rooms,current,previous,lockedChoice));},[lockedChoice,rooms]);
 const clues=new Map(rooms.map(item=>[item.id,routeClues(run,item,scoutReports,scoutFeed)]));
 const scoutedIds=new Set(rooms.filter(item=>clues.get(item.id)?.known).map(item=>item.id));
 const latest=scoutFeed.findLast(note=>clues.get(note.report.roomId)?.notes.includes(note)),latestId=latest?.report.roomId;
 const previewPanel=useRef<HTMLElement>(null);
 const pendingScout=useRef<{button:HTMLElement;actorId:string;roomId:string}|null>(null);
 // A spent scout becomes disabled or disappears. Keep keyboard focus beside
 // the new clue without selecting a destination or interrupting other edits.
 useEffect(()=>{
  if(disabled||!pendingScout.current)return;
  const {button,actorId,roomId}=pendingScout.current;
  pendingScout.current=null;
  if(roomId!==selected||!run.scouting?.usedActorIds.includes(actorId))return;
  if(document.activeElement===document.body||document.activeElement===button)
   previewPanel.current?.querySelector<HTMLElement>('.trp43')?.focus();
 });
 const scout=onScout&&((actorId:string,roomId:string)=>{
  const button=document.activeElement;
  if(button instanceof HTMLElement&&button.matches('.trp43-scouts button:focus-visible'))
   pendingScout.current={button,actorId,roomId};
  onScout(actorId,roomId);
 });
 return <div id="route" className="trm-route" data-compact={rooms.length<=4}>
  <TowerRouteMap run={run} choices={rooms} encounterCount={encounterCount} scoutedIds={scoutedIds} selected={selected} committed={lockedChoice} onSelect={setPreview} roomPlayers={roomPlayers} disabled={disabled}/>
  <div className="trm-decisions" data-room-count={rooms.length}>
   <nav className="trm-doors" aria-label="Available rooms" onKeyDown={event=>{if(!disabled)browseDoors(event,'button',setPreview)}}>{rooms.map(choice=>{
    const known=scoutedIds.has(choice.id),people=roomPlayers[choice.id]??[],chosen=lockedChoice===choice.id,total=known?encounterCount?.(choice.id):undefined,enemies=total??choice.enemies.length;
    const risk=known?doorRisk(run,choice,enemies):undefined;
    return <button type="button" key={choice.id} data-path-id={choice.id} data-scouted={known} aria-pressed={selected===choice.id} data-committed={chosen} disabled={disabled} onClick={()=>setPreview(choice.id)} aria-label={`Preview ${choice.floor===9?'final room':`Path ${roomPath(choice.id)}`}: ${risk?choice.name+' · '+risk.detail:'Unscouted'}${chosen?'. Chosen destination':''}${people.length?`. ${people.join(', ')}`:''}`}>
     <span className="trm-door-path" aria-hidden="true">{choice.floor===9?(known?<Signpost kind="boss"/>:'9'):roomPath(choice.id)}</span>
     {!known?<span className="trm-door-copy"><strong>{people.length>Number(chosen)?'Together':'Unscouted'}</strong></span>:<span className="trm-door-copy"><strong>{risk?.label}</strong><small><Signpost kind={choice.floor===9?'boss':choice.kind}/>{choice.enemies.length?`${enemies} ${enemies===1?'enemy':'enemies'}${cooperative&&!run.fixedRooms&&total===undefined?' + allies’ foes':''}`:choice.name}</small></span>}
     {chosen&&<b className="trm-committed">✓ Chosen</b>}
     {people.length>0&&<span className="trm-door-company" title={people.join(' · ')}>{people.map((name,index)=><span key={`${index}:${name}`}>{name}</span>)}</span>}
    </button>;
   })}</nav>
   <section ref={previewPanel} className="trm-room" aria-label="Selected room">
    <div className="trm-shared" role="status" aria-live="polite" aria-atomic="true">{latest&&latestId&&latestId!==selected&&<button type="button" disabled={disabled||!rooms.some(item=>item.id===latestId)} aria-label={'View '+latest.name+'’s clue for path '+roomPath(latestId)} onClick={()=>setPreview(latestId)} data-tip={latest.report.label+' · '+latest.report.detail}><b>{roomPath(latestId)}</b> {latest.name} · {latest.report.kind==='environment'?'Terrain':latest.report.detail}</button>}</div>{room&&<TowerRoomPreview run={run} room={room} clues={clues.get(room.id)} doubleScout={doubleScout} regroup={!!roomSeats?.[room.id]?.some(seat=>regroupSeats?.includes(seat))} splitOption={cooperative&&!!run.variation&&rooms.length>1&&Object.entries(roomSeats??{}).some(([id,seats])=>id!==room.id&&seats.length>Number(lockedChoice===id))} onChoose={onChoose} onScout={scout} cooperative={cooperative} disabled={disabled} chosen={lockedChoice===room.id} scoutingLocked={!!lockedChoice} actionLabel={roomActionLabel?.(room.id)} encounterCount={encounterCount?.(room.id)} partyNames={roomPlayers[room.id]}/>}</section>
  </div>
 </div>;
}
