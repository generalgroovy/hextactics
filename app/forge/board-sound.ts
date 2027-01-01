import type {Beat,Element} from '../../lib/forge/model.ts';
import {clamp,flight,windup} from './projection.ts';

// One contact can stand out in an eight-player volley. Use the same
// trajectory and clock as the marker, even when the full shot is cut short.
function collision(events:Beat[],selected?:string){
 let first:Beat|undefined;
 for(const e of events)if(e.kind==='clash'){
  if(selected&&(e.actor===selected||e.target===selected))return e;
  if(!first||(e.time??1)<(first.time??1))first=e;
 }
 return first;
}

/** A small, bounded bank of one-shot foley. Cue a shared launch, then
 * one audible contact. All sources are owned by this board. */
export function battleSound(){
 let ctx:AudioContext|undefined,bus:GainNode|undefined,noise:AudioBuffer|undefined;
 const playing=new Set<AudioScheduledSourceNode>();
 let castSpeed:number|undefined;
 function unlock(){
  if(!('AudioContext' in window))return;
  try{
   if(!ctx){
    ctx=new AudioContext();
    bus=ctx.createGain();bus.gain.value=.18;bus.connect(ctx.destination);
    noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.32),ctx.sampleRate);
    const data=noise.getChannelData(0);let n=4321;
    for(let i=0;i<data.length;i++){n=Math.imul(n,1664525)+1013904223|0;data[i]=n/2147483648}
   }
   if(ctx.state==='suspended')void ctx.resume().catch(()=>{});
  }catch{ctx=undefined}
 }
 function play(source:AudioScheduledSourceNode,start:number,length:number){
  playing.add(source);
  source.onended=()=>playing.delete(source);
  source.start(start);source.stop(start+length);
 }
 function sweep(a:number,b:number,length:number,volume:number,wait=0,rough=false){
  if(!ctx||!bus)return;
  const t=ctx.currentTime+wait;
  const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.008);
  g.gain.exponentialRampToValueAtTime(.0001,t+length);g.connect(bus);
  if(rough&&noise){
   const f=ctx.createBiquadFilter();f.type='bandpass';f.Q.value=1.6;
   f.frequency.setValueAtTime(a,t);f.frequency.exponentialRampToValueAtTime(b,t+length);
   f.connect(g);const src=ctx.createBufferSource();src.buffer=noise;src.connect(f);
   src.loop=length>noise.duration;
   play(src,t,length);
  }else{
   const osc=ctx.createOscillator();osc.type='triangle';osc.frequency.setValueAtTime(a,t);
   osc.frequency.exponentialRampToValueAtTime(b,t+length);osc.connect(g);play(osc,t,length);
  }
 }
 function contact(e:Beat,rate:number,elapsed:number){
  const at=(windup+flight*(e.time??1)-elapsed)*rate/1000;
  if(at<0)return;
  const elements=e.elements??[];
  // A brief inward rush, a dry snap on contact, then one material tail.
  const lead=Math.min(.085,at*.45);
  if(lead>.01)sweep(670,4900,lead,.52,at-lead,true);
  sweep(535,83,.105,.48,at);
  if(elements.includes('fire')&&elements.includes('water'))sweep(6200,2400,.31,1,at,true);
  else if(elements.includes('earth'))sweep(1070,125,.22,1.08,at,true);
  else if(elements.includes('water'))sweep(1240,425,.17,.22,at+.016);
  else if(elements.includes('light'))sweep(2120,1460,.21,.17,at+.012);
  else if(elements.includes('dark'))sweep(218,52,.26,.43,at+.014);
  else sweep(3970,670,.23,.91,at,true);
 }
 function cue(phase:Beat['phase'],events:Beat[],speed:number,selected?:string,elapsed=0,resuming=false){
  if(!ctx||!bus||ctx.state!=='running')return;
  bus.gain.setTargetAtTime(.18,ctx.currentTime,.01);
  const rate=1/clamp(speed||1,.25,6);
  if(phase==='move'){
   sweep(290,110,.13,.43);sweep(730,170,.15,.48,.155*rate,true);
  }else if(phase==='field'&&events.some(e=>e.kind==='rally')){
   sweep(310,910,.2,.26,0,true);sweep(620,1720,.24,.21,.08*rate);
  }else if(phase==='field'&&events.some(e=>e.kind==='pickup')){
   sweep(1280,3480,.13,.31,0,true);sweep(620,1140,.2,.3,.04);
  }else if(phase==='field'&&events.some(e=>e.kind==='ringCharge')){
   sweep(510,1320,.18,.27);sweep(840,1740,.11,.21,.08*rate);
  }else if(phase==='field'&&events.some(e=>e.kind==='echo')){
   sweep(320,1480,.19,.19,0,true);sweep(500,1340,.21,.17,.025);
  }else if(phase==='cast'){
   castSpeed=speed;
   const aid=events.some(e=>e.kind==='aid'&&e.phase==='cast');
   const shield=aid||events.some(e=>e.kind==='protect');
   if(shield&&!resuming)sweep(435,1270,.16,aid ? .23 : .17,.07*rate,!aid);
   const strike=events.find(e=>e.kind==='strike'&&e.elements?.length);
   if(strike&&!resuming){
    const hz=({earth:96,dark:153,air:2290,water:830,fire:365,light:1380})[strike.elements![0]];
    sweep(hz*1.6,hz*.36,.18,.51,.23*rate,true);
   }
   const attacks=events.filter(e=>e.kind==='cast');
   if(!attacks.length){
    if(resuming)return;
    if(!strike&&events.some(e=>e.kind==='strike'))sweep(400,95,.21,.65,.1*rate,true);
    else if(!strike&&!shield&&events.some(e=>e.kind==='guard'))sweep(610,330,.09,.19,.09*rate);
    return;
   }
   const hz:Record<Element,number>={fire:270,water:720,earth:135,air:1250,light:1720,dark:190};
   const el=(attacks.find(e=>e.actor===selected)??attacks[0]).elements?.[0]??'water';
   const meet=collision(events,selected);
   const launch=(windup-elapsed)*rate/1000;
   if(!resuming&&launch>.01)sweep(hz[el]*.44,hz[el],launch,.31,0,el==='fire'||el==='air');
   const travel=flight*(meet?.time??1)*rate/1000;
   if(launch>=0&&travel>.06)sweep(5900,720,Math.min(.31,travel*.7),meet ? .64 : 1,launch,true);
   if(meet)contact(meet,rate,elapsed);
   else if(elapsed<windup+flight*.5&&events.some(e=>e.kind==='relay'&&(e.actor===selected||e.target===selected))){
    const corner=(windup+flight*.5-elapsed)*rate/1000;
    sweep(490,1460,.15,.23,corner);sweep(940,2210,.17,.13,corner+.07*rate,true);
   }
  }else if(phase==='impact'){
   if(events.some(e=>e.kind==='ring')){
    sweep(360,165,.16,.22,0,true);sweep(475,1030,.19,.26,.17*rate);
   }
   const hit=events.some(e=>e.kind==='hit');
   if(hit){
    const gain=events.some(e=>e.kind==='clash') ? .6 : 1;
    sweep(214,49,.24,.85*gain);sweep(1640,180,.21,.87*gain,0,true);
   }else if(events.some(e=>e.kind==='blocked'))sweep(880,425,.125,.23);
   if(events.some(e=>e.kind==='heal'))sweep(740,1200,.28,.2,.04);
   if(events.some(e=>e.kind==='defeat'))sweep(160,34,.43,.48,.15*rate);
  }
 }
 function silence(){
  castSpeed=undefined;
  if(!ctx||!bus||!playing.size)return;
  const t=ctx.currentTime;
  bus.gain.cancelScheduledValues(t);bus.gain.setValueAtTime(0,t);
  // Muting the bus alone lets scheduled contacts reappear on unmute.
  for(const src of playing)src.stop(t);
  playing.clear();
 }
 // Pausing silences the pending contact. On resume or a speed change
 // reschedule just the remaining flight against the current visual frame.
 function followCast(events:Beat[],speed:number,selected:string|undefined,elapsed:number){
  if(speed===castSpeed||ctx?.state!=='running')return;
  silence();
  cue('cast',events,speed,selected,elapsed,true);
 }
 return {unlock,cue,silence,followCast,close(){silence();if(ctx)void ctx.close().catch(()=>{})}};
}
