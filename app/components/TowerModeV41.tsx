import './tower-mode-v41.css';
import {towerSeedPath} from '../../lib/tower-seed';
/** One Tower mode, with local and shared runs kept in their original stores. */
export default function TowerMode({friends=false,seed}:{friends?:boolean;seed?:string}){
 return <nav className="t41-play-style" aria-label="Tower play style"><a href={seed?towerSeedPath(seed):"/tower"} aria-current={!friends?'page':undefined}>Solo</a><a href={seed?towerSeedPath(seed,true):"/tower?play=friends"} aria-current={friends?'page':undefined}>With friends <span>2–8</span></a></nav>;
}
