import type {Beat,Element} from '../../lib/forge/model.ts';
/** A small, bounded bank of one-shot foley. Cue a shared launch, then
 * the first audible contact, so eight players never sum to eight voices. */
export function battleSound(){
 let ctx:AudioContext|undefined,bus:GainNode|undefined,noise:AudioBuffer|undefined;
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
 function sweep(a:number,b:number,length:number,volume:number,wait=0,rough=false){
  if(!ctx||!bus)return;
  const t=ctx.currentTime+wait;
  const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.008);
  g.gain.exponentialRampToValueAtTime(.0001,t+length);g.connect(bus);
  if(rough&&noise){
   const f=ctx.createBiquadFilter();f.type='bandpass';f.Q.value=1.6;
   f.frequency.setValueAtTime(a,t);f.frequency.exponentialRampToValueAtTime(b,t+length);
   f.connect(g);const src=ctx.createBufferSource();src.buffer=noise;src.connect(f);
   src.start(t);src.stop(t+length);
  }else{
   const osc=ctx.createOscillator();osc.type='triangle';osc.frequency.setValueAtTime(a,t);
   osc.frequency.exponentialRampToValueAtTime(b,t+length);osc.connect(g);osc.start(t);osc.stop(t+length);
  }
 }
 function cue(phase:Beat['phase'],events:Beat[],speed:number,selected?:string){
  if(!ctx||!bus||ctx.state!=='running')return;
  bus.gain.setTargetAtTime(.18,ctx.currentTime,.01);
  const rate=1/Math.max(.5,speed||1);
  if(phase==='move'){
   sweep(290,110,.13,.43);sweep(730,170,.15,.48,.155*rate,true);
  }else if(phase==='field'&&events.some(e=>e.kind==='pickup')){
   sweep(1280,3480,.13,.31,0,true);sweep(620,1140,.2,.3,.04);
  }else if(phase==='field'&&events.some(e=>e.kind==='ringCharge')){
   sweep(510,1320,.18,.27);sweep(840,1740,.11,.21,.08*rate);
  }else if(phase==='field'&&events.some(e=>e.kind==='echo')){
   sweep(320,1480,.19,.19,0,true);sweep(500,1340,.21,.17,.025);
  }else if(phase==='cast'){
   if(events.some(e=>e.kind==='protect'))sweep(435,1270,.16,.22,.07*rate,true);
   const strike=events.find(e=>e.kind==='strike'&&e.elements?.length);
   if(strike){
    const hz=({earth:96,dark:153,air:2290,water:830,fire:365,light:1380})[strike.elements![0]];
    sweep(hz*1.6,hz*.36,.18,.51,.23*rate,true);
   }
   const attacks=events.filter(e=>e.kind==='cast');
   if(!attacks.length){sweep(400,95,.21,.65,.1,true);return}
   const hz:Record<Element,number>={fire:270,water:720,earth:135,air:1250,light:1720,dark:190};
   const el=(attacks.find(e=>e.actor===selected)??attacks[0]).elements?.[0]??'water';
   sweep(hz[el]*.44,hz[el],.34*rate,.31,0,el==='fire'||el==='air');
   sweep(5900,720,.31,1,.325*rate,true);
   const contact=events.find(e=>e.kind==='clash'&&(e.actor===selected||e.target===selected))??events.find(e=>e.kind==='clash');
   if(events.some(e=>e.kind==='relay'&&(e.actor===selected||e.target===selected))){
    sweep(490,1460,.15,.23,.81*rate);sweep(940,2210,.17,.13,.88*rate,true);
   }
   if(contact){
    const t=(.33+1.04*(contact.time??.5))*rate;
    sweep(144,48,.19,.82,t);sweep(3400,640,.31,1,t,true);
   }
  }else if(phase==='impact'){
   if(events.some(e=>e.kind==='ring')){
    sweep(360,165,.16,.22,0,true);sweep(475,1030,.19,.26,.17*rate);
   }
   if(events.some(e=>e.kind==='hit'||e.kind==='strike')){
    sweep(214,49,.24,.85);sweep(1640,180,.21,.87,0,true);
   }
   if(events.some(e=>e.kind==='heal'))sweep(740,1200,.28,.2,.04);
   if(events.some(e=>e.kind==='defeat'))sweep(160,34,.43,.48,.15*rate);
  }
 }
 return {unlock,cue,silence(){if(bus&&ctx&&bus.gain.value>0){bus.gain.cancelScheduledValues(ctx.currentTime);bus.gain.setValueAtTime(0,ctx.currentTime)}},
  close(){if(ctx)void ctx.close().catch(()=>{})}};
}
