import {eventDelayMs,phaseAt,type ResolutionPhase} from './feedback-v16.ts';
import type {SimEvent} from './tactics-v18.ts';

export type ArenaResolutionSlice={visible:SimEvent[];all:SimEvent[];hidden:number;scope:'phase'|'exchange'};
const consequencePriority:Record<SimEvent['kind'],number>={
 move:25,bounce:70,cast:35,clash:100,reaction:95,damage:85,heal:80,push:75,
 defeat:110,respawn:60,score:90,guard:20,fizzle:105,surface:65,inhabitant:55,
};

/**
 * Choose a few important events for the live phase panel without changing
 * their playback order. The complete, timing-ordered phase remains available
 * for inspection so a large six-player exchange is never silently truncated.
 */
export function arenaResolutionSlice(events:readonly SimEvent[],phase:ResolutionPhase|'all',limit=4):ArenaResolutionSlice{
 const source=[...events];
 // The shared playback clock needs only these fields. Arena ownership spans
 // six seats, so it must not be narrowed to the legacy two-player event type.
 const clockEvents=source.map(event=>({kind:event.kind,text:event.text,flightFraction:event.flightFraction})) satisfies Parameters<typeof eventDelayMs>[0][];
 const timed=source.map((event,index)=>({event,index,at:eventDelayMs(clockEvents[index],clockEvents)}))
  .filter(item=>phase==='all'||phaseAt(item.at)===phase)
  .sort((a,b)=>a.at-b.at||a.index-b.index);
 const ranked=[...timed].sort((a,b)=>consequencePriority[b.event.kind]-consequencePriority[a.event.kind]||a.at-b.at||a.index-b.index).slice(0,Math.max(0,limit));
 const selected=new Set(ranked.map(item=>item.index)),visible=timed.filter(item=>selected.has(item.index)).map(item=>item.event),all=timed.map(item=>item.event);
 return {visible,all,hidden:all.length-visible.length,scope:phase==='all'?'exchange':'phase'};
}
