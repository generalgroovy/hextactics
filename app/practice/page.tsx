'use client';

import {useState} from 'react';
import DuelFight from '../components/DuelFight';
import {LESSONS, playPractice, practiceStart, type PracticeScore} from '../../lib/moontrail-practice';
import type {Trail} from '../../lib/moontrail';
import '../components/quick-duel.css';
import '../components/moontrail.css';

type Attempt={next:Trail;score:PracticeScore};

// Keep this entirely outside the saved trail and online room lifecycle.
export default function Practice(){
  const [turn,setTurn]=useState(()=>({index:0,attempt:0,...practiceStart(0)}));
  const [result,setResult]=useState<Attempt>();
  const {index,attempt,trail,intent}=turn;
  const leave=()=>window.location.assign('/');
  function go(to:number){
    if(to>=LESSONS.length){leave();return}
    setTurn({index:to,attempt:attempt+1,...practiceStart(to)});
    setResult(undefined);
  }
  const game=result?.next??trail;
  return <DuelFight key={attempt} matchId={'practice-'+attempt} state={game.battle} seat={0}
    online={false} locked={false} busy={false} rematchReady={false} notice=""
    expedition={{trail:game,intent,label:LESSONS[index].title,seed:trail.seed,charms:[],finished:false}}
    practice={{index,result:result?.score,go}}
    onCommit={plan=>setResult(playPractice(index,trail,intent,plan))}
    onRematch={()=>go(index+Number(!!result?.score.solved))} onLeave={leave}/>;
}
