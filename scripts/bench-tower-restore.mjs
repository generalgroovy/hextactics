// A save restore checks every room in the route. Exercise the exact same
// persisted records before and after a change. No network or player profiles.
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import * as T from '../lib/tower-v23.ts';

function tower(seed) {
 let run=T.createTowerRun(seed,T.towerHeroStart());
 run.party.push(T.towerChampion('steezo','ally'));
 run.learnedSpells=[...new Set([...run.learnedSpells,...run.party[1].loadout])].sort();
 for(let floor=1;floor<9;floor++){
  run.history.push(T.towerRoomChoices(run)[0]);
  run.floor++;
 }
 return T.validateTowerRun(run);
}
const fixtures=['FIRE','MOSS','OXIDE','SHALE','BIRCH','SNOW','TIDE','PEARL'].map(tower);
const passes=Number(process.argv[2]??15);
assert.ok(Number.isInteger(passes)&&passes>0&&passes<=1000);
function sample(){
 const begin=performance.now();
 for(let i=0;i<passes;i++) for(const run of fixtures)T.validateTowerRun(run);
 return (performance.now()-begin)/(passes*fixtures.length);
}
sample();
const ms=Array.from({length:5},sample).sort((a,b)=>a-b);
console.log(JSON.stringify({version:process.version,records:fixtures.length*passes,medianMsPerRecord:ms[2],ms}));
