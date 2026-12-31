import type {Battle,Beat,Fighter} from '../../lib/forge/model.ts';
import type {Front} from '../../lib/forge/run.ts';
import {scoutPrice,signs} from '../../lib/forge/schools.ts';
import {cap} from './terms.ts';

// Scouting takes effect before Ready. A spent Owl alone cannot tell us
// which turn it was used on, so only credit this turn's recorded read.
export function signCue(b:Battle,u:Fighter,events?:Beat[],reads?:Front['freeReads'],replay=false){
 if(!u.sign)return;
 const sign=signs[u.sign];
 const read=u.sign==='owl'&&reads?.find(a=>a.unit===u.id);
 const scouted=read&&b.units.find(a=>a.id===read.target);
 const effect=events?.find(e=>e.kind==='sign'&&e.actor===u.id);
 const trigger=scouted?'Owl · scouted '+scouted.name+' for free':effect?.text;
 const unlock=u.sign==='owl'?3:u.sign==='comet'?2:1;
 const state=u.signUsed?'Used':trigger?replay?'Activated':'Preview':b.floor<unlock?'Floor '+unlock:'Available';
 const detail=trigger?trigger+'\n'+sign.detail:sign.name+' · '+sign.detail;
 const reunion=b.reunion&&b.round===1&&u.sign==='comet'&&!u.signUsed;
 return {id:u.sign,trigger,tip:state+' · '+detail+(reunion?'\nBend is free this turn without using Comet.':'')};
}

export function echoCue(u:Fighter,b?:Battle){
 if(!u.echo)return;
 const keep=u.sign==='moth'&&!u.signUsed,name=cap(u.echo);
 const reunion=b?.reunion&&b.round===1;
 return {keep,
  prompt:reunion?'Reunited · '+name+' echo · Bend free this turn':name+' echo · '+(keep?'Moth keeps it on Blend'+(u.charge<3?' (+1 charge)':''):'save it or Blend'),
  tip:'E · Blend '+name+' for free. '+(keep?'Moth keeps this echo and adds 1 charge, up to 3.':'This uses the echo.')};
}

export function scoutCue(u:Fighter,unread:number){
 const cost=scoutPrice(u);
 const price=cost?'1 AP':'Free with Owl';
 return {cost,price,tip:unread?price+' · Reveal a rival’s move and aim for everyone. Scouting is final.':
  'All rival plans are visible.'+(!cost?' Your free Owl scout is still available.':'')};
}
